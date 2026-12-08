import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let cachedSoftwareGl: boolean | null = null;

/**
 * Detects CPU/software WebGL renderers (SwiftShader, llvmpipe, WARP) from the GPU string.
 * Used strictly for rendering cost tuning (pixel ratio, shadows, frame pacing) so scene content,
 * layout, and visual styling remain identical across GPU and software environments.
 */
export function isSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = true;
    return true;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export interface ThreeRuntimeContext {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  isSoftwareGl: boolean;
  isSoftware: boolean;
  maxAnisotropy: number;
  dispose: () => void;
}

export interface CreateThreeRuntimeOptions {
  container: HTMLElement;
  alpha?: boolean;
  antialias?: boolean;
  background?: number | null;
  fogColor?: number;
  fogNear?: number;
  fogFar?: number;
  exposure?: number;
  shadows?: boolean;
}

/**
 * Initializes a calibrated Three.js WebGLRenderer + RoomEnvironment PMREM scene
 * attached to an isolated DOM container.
 */
export function createThreeRuntime(
  containerOrOptions: HTMLElement | CreateThreeRuntimeOptions,
  extraOptions?: Omit<CreateThreeRuntimeOptions, 'container'>,
): ThreeRuntimeContext {
  const opts: CreateThreeRuntimeOptions =
    typeof HTMLElement !== 'undefined' && containerOrOptions instanceof HTMLElement
      ? { container: containerOrOptions, ...(extraOptions ?? {}) }
      : (containerOrOptions as CreateThreeRuntimeOptions);

  const {
    container,
    alpha = false,
    antialias = true,
    background = 0xdff3ff,
    fogColor,
    fogNear = 48,
    fogFar = 148,
    exposure = 1.12,
    shadows = true,
  } = opts;

  const softwareGl = isSoftwareWebGL();
  const width = Math.max(container.clientWidth || 320, 1);
  const height = Math.max(container.clientHeight || 240, 1);

  const renderer = new THREE.WebGLRenderer({
    antialias: antialias && !softwareGl,
    alpha,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.shadowMap.enabled = shadows && !softwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  if (!alpha && background !== null) {
    scene.background = new THREE.Color(background);
  }
  if (typeof fogColor === 'number') {
    scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);
  }

  // Zero-dependency procedural studio reflections calibrated so daylight walls stay crisp & dimensional
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();

  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy() || 1, 8);

  const dispose = () => {
    disposeSceneResources(scene);
    envTarget.dispose();
    renderer.dispose();
    if (renderer.domElement.parentElement === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    renderer,
    scene,
    isSoftwareGl: softwareGl,
    isSoftware: softwareGl,
    maxAnisotropy,
    dispose,
  };
}

/**
 * Software-WebGL safe frame pacer: waits for GPU/CPU draw completion via WebGL2 sync fence
 * before scheduling the next tick, preventing main-thread starvation on SwiftShader.
 * Returns a cancellation callback for clean React effect teardown.
 */
export function scheduleNextFrame(
  runtime: ThreeRuntimeContext,
  cb: () => void,
  softwarePauseMs = 80,
): () => void {
  let cancelled = false;
  let rafId: number | null = null;
  let timerId: number | null = null;
  let activeSync: WebGLSync | null = null;
  const gl = runtime.renderer.getContext() as WebGL2RenderingContext;

  const cancel = () => {
    cancelled = true;
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (timerId !== null) window.clearTimeout(timerId);
    if (activeSync && gl && typeof gl.deleteSync === 'function') {
      try {
        gl.deleteSync(activeSync);
      } catch {
        // ignore lost context
      }
      activeSync = null;
    }
  };

  if (!runtime.isSoftwareGl) {
    rafId = window.requestAnimationFrame(() => {
      if (!cancelled) cb();
    });
    return cancel;
  }

  const pauseMs = Math.max(60, softwarePauseMs);

  try {
    if (gl && typeof gl.fenceSync === 'function') {
      activeSync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (cancelled) return;
        const status = activeSync ? gl.getSyncParameter(activeSync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 5);
        } else {
          if (activeSync) {
            gl.deleteSync(activeSync);
            activeSync = null;
          }
          timerId = window.setTimeout(() => {
            if (!cancelled) cb();
          }, pauseMs);
        }
      };
      timerId = window.setTimeout(poll, 5);
      return cancel;
    }
  } catch {
    // Fallback if WebGL2 sync unavailable
  }

  rafId = window.requestAnimationFrame(() => {
    if (cancelled) return;
    timerId = window.setTimeout(() => {
      if (!cancelled) cb();
    }, pauseMs);
  });
  return cancel;
}

/**
 * Balanced 3-point warm/cool Hue morning daylight lighting rig with <= 1 shadow-casting sun.
 */
export function addBalancedDaylightRig(
  scene: THREE.Scene,
  options?: {
    keyPosition?: [number, number, number];
    sunPosition?: [number, number, number];
    shadowBounds?: number;
    keyIntensity?: number;
    sunIntensity?: number;
    hemiIntensity?: number;
    castShadow?: boolean;
    shadowMapSize?: number;
  },
) {
  const keyPos = options?.sunPosition ?? options?.keyPosition ?? [26, 36, 24];
  const bounds = options?.shadowBounds ?? 34;
  const mapSize = options?.shadowMapSize ?? 2048;

  // Bright clear sky-blue overhead + warm sandstone/grass ground bounce
  const hemi = new THREE.HemisphereLight(0xe8f7ff, 0xddcaa9, options?.hemiIntensity ?? 1.24);
  scene.add(hemi);

  // Warm joyful morning Hue sunlight
  const keyLight = new THREE.DirectionalLight(
    0xfff7e2,
    options?.sunIntensity ?? options?.keyIntensity ?? 1.92,
  );
  keyLight.position.set(keyPos[0], keyPos[1], keyPos[2]);
  if (options?.castShadow !== false) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(mapSize, mapSize);
    keyLight.shadow.camera.left = -bounds;
    keyLight.shadow.camera.right = bounds;
    keyLight.shadow.camera.top = bounds;
    keyLight.shadow.camera.bottom = -bounds;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 120;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  scene.add(keyLight);

  // Gentle cool sky rim fill from opposite horizon so shaded walls remain airy & readable
  const rimLight = new THREE.DirectionalLight(0xd9f0ff, 0.72);
  rimLight.position.set(-22, 18, -24);
  scene.add(rimLight);

  return { hemi, keyLight, rimLight };
}

/**
 * Creates a bright, sunlit Vietnamese morning sky dome with warm horizon glow and soft clouds.
 */
export function createSunlitSkyDome(radius = 128): THREE.Mesh {
  if (typeof document === 'undefined') {
    return new THREE.Mesh(
      new THREE.SphereGeometry(radius, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xcbe8ff, side: THREE.BackSide }),
    );
  }
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#78C5F0');
  grad.addColorStop(0.28, '#AEE0FA');
  grad.addColorStop(0.5, '#E4F5FF');
  grad.addColorStop(0.6, '#FFF9EB');
  grad.addColorStop(0.78, '#F6ECD8');
  grad.addColorStop(1.0, '#E6DEC9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Warm morning sun halo
  const sunGlow = ctx.createRadialGradient(w * 0.28, h * 0.32, 8, w * 0.28, h * 0.32, 165);
  sunGlow.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
  sunGlow.addColorStop(0.24, 'rgba(255, 240, 198, 0.55)');
  sunGlow.addColorStop(0.6, 'rgba(255, 236, 192, 0.14)');
  sunGlow.addColorStop(1, 'rgba(255, 236, 192, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit cumulus clouds along upper sky
  const clouds = [
    { x: 140, y: 150, rx: 95, ry: 24 },
    { x: 430, y: 120, rx: 110, ry: 26 },
    { x: 690, y: 162, rx: 105, ry: 22 },
    { x: 890, y: 134, rx: 88, ry: 21 },
    { x: 280, y: 192, rx: 75, ry: 17 },
    { x: 560, y: 196, rx: 84, ry: 18 },
  ];
  for (const c of clouds) {
    const cg = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.rx);
    cg.addColorStop(0, 'rgba(255, 254, 248, 0.72)');
    cg.addColorStop(0.55, 'rgba(255, 252, 245, 0.34)');
    cg.addColorStop(1, 'rgba(255, 252, 245, 0)');
    ctx.fillStyle = cg;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(1, c.ry / c.rx);
    ctx.beginPath();
    ctx.arc(0, 0, c.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 20),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  dome.renderOrder = -10;
  return dome;
}

/**
 * Recursively disposes all geometries, materials, and maps inside a Three.js scene/group.
 */
export function disposeSceneResources(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => materials.add(m));
    } else if (mat) {
      materials.add(mat);
    }
  });

  materials.forEach((m) => {
    const std = m as THREE.MeshStandardMaterial;
    if (std.map) textures.add(std.map);
    if (std.bumpMap) textures.add(std.bumpMap);
    if (std.roughnessMap) textures.add(std.roughnessMap);
    if (std.normalMap) textures.add(std.normalMap);
    if (std.emissiveMap) textures.add(std.emissiveMap);
    m.dispose();
  });
  textures.forEach((t) => t.dispose());
  geometries.forEach((g) => g.dispose());
}

// ============================================================================
// PROCEDURAL CANVAS TEXTURES (ZERO EXTERNAL 404 DEPENDENCIES)
// ============================================================================

export interface TileGridTextureOptions {
  colorA: string;
  colorB: string;
  groutColor?: string;
  size?: number;
  repeatX?: number;
  repeatY?: number;
  checker?: boolean;
  anisotropy?: number;
}

export function createTileGridTexture(
  colorOrOptions: string | TileGridTextureOptions,
  colorBArg?: string,
  sizeArg?: number,
  repeatArg?: number,
): THREE.CanvasTexture {
  const options: TileGridTextureOptions =
    typeof colorOrOptions === 'string'
      ? {
          colorA: colorOrOptions,
          colorB: colorBArg ?? colorOrOptions,
          groutColor: '#b9c0c8',
          size: sizeArg ?? 256,
          repeatX: repeatArg ?? 6,
          repeatY: repeatArg ?? 6,
          checker: colorOrOptions !== (colorBArg ?? colorOrOptions),
        }
      : colorOrOptions;

  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }

  const size = options.size ?? 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const half = size / 2;
  if (options.checker) {
    ctx.fillStyle = options.colorA;
    ctx.fillRect(0, 0, half, half);
    ctx.fillRect(half, half, half, half);
    ctx.fillStyle = options.colorB;
    ctx.fillRect(half, 0, half, half);
    ctx.fillRect(0, half, half, half);
  } else {
    ctx.fillStyle = options.colorA;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = options.colorB;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 53) % size;
      const ry = (i * 97) % size;
      ctx.globalAlpha = 0.08;
      ctx.fillRect(rx, ry, 26, 18);
    }
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = options.groutColor ?? '#aeb7c1';
  ctx.lineWidth = Math.max(2, Math.round(size / 96));
  ctx.strokeRect(1.5, 1.5, half - 3, half - 3);
  ctx.strokeRect(half + 1.5, 1.5, half - 3, half - 3);
  ctx.strokeRect(1.5, half + 1.5, half - 3, half - 3);
  ctx.strokeRect(half + 1.5, half + 1.5, half - 3, half - 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(options.repeatX ?? 8, options.repeatY ?? 8);
  tex.anisotropy = options.anisotropy ?? 8;
  return tex;
}

/**
 * Warm natural oak wood grain texture for library reading booths, shelving, and desks.
 */
export function createWoodGrainTexture(
  baseHex = '#dfb986',
  grainHex = '#c5985f',
  anisotropy = 8,
): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 42; i++) {
    ctx.globalAlpha = 0.14 + (i % 4) * 0.05;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    const y0 = (i / 42) * h;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(w * 0.33, y0 + Math.sin(i) * 5, w * 0.66, y0 - Math.cos(i) * 5, w, y0);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Colorful floral mosaic pattern for the iconic Lobby 20/11 sculpture (faithful to ENV_02).
 */
export function createFloral2011Texture(anisotropy = 8): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fff5e4';
  ctx.fillRect(0, 0, size, size);

  const petals = ['#f45d48', '#f7b32b', '#2ec4b6', '#e76f51', '#8ecae6', '#ff8fab', '#52b788'];
  for (let i = 0; i < 110; i++) {
    const cx = ((i * 67 + 19) % size);
    const cy = ((i * 91 + 31) % size);
    const r = 8 + (i % 5) * 3;
    ctx.fillStyle = petals[i % petals.length];
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Clean FPT Education / FPT Schools reception back wall mural (faithful to ENV_06 — ZERO baked human).
 */
export function createFptReceptionWallTexture(anisotropy = 8): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fbf9f4';
  ctx.fillRect(0, 0, w, h);

  // Subtle sunlit warm gradient across white reception backdrop
  const sunWash = ctx.createLinearGradient(0, 0, w, h);
  sunWash.addColorStop(0, 'rgba(255, 241, 210, 0.42)');
  sunWash.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
  sunWash.addColorStop(1, 'rgba(232, 242, 252, 0.25)');
  ctx.fillStyle = sunWash;
  ctx.fillRect(0, 0, w, h);

  // Three iconic rounded color tiles: Blue F, Orange P, Green T
  const pills = [
    { label: 'F', bg: '#0c5eb8', x: 255 },
    { label: 'P', bg: '#f26f1d', x: 340 },
    { label: 'T', bg: '#1d9b4b', x: 425 },
  ];
  for (const p of pills) {
    ctx.fillStyle = p.bg;
    ctx.beginPath();
    ctx.roundRect(p.x, 110, 72, 92, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 58px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.label, p.x + 36, 158);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0c5eb8';
  ctx.font = '800 56px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText('Education', 515, 164);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8521a';
  ctx.font = '900 72px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText('FPT SCHOOLS', w / 2, 294);

  ctx.fillStyle = '#177c43';
  ctx.font = 'italic 700 42px Georgia, serif';
  ctx.fillText('Trải Nghiệm Để Trưởng Thành', w / 2, 378);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export interface SignCanvasTextureOptions {
  width?: number;
  height?: number;
  bg?: string;
  bgEnd?: string;
  fg?: string;
  accent?: string;
  border?: string;
  title?: string;
  subtitle?: string;
  titleColor?: string;
  subtitleColor?: string;
  titleFont?: string;
  subtitleFont?: string;
  accentStripColor?: string;
  anisotropy?: number;
}

export function createSignCanvasTexture(
  titleOrOptions: string | SignCanvasTextureOptions,
  subtitleArg?: string,
  extraOptions?: SignCanvasTextureOptions,
): THREE.CanvasTexture {
  const options: SignCanvasTextureOptions =
    typeof titleOrOptions === 'string'
      ? {
          ...(extraOptions ?? {}),
          title: titleOrOptions,
          subtitle: subtitleArg,
        }
      : titleOrOptions;

  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }

  const w = options.width ?? 1024;
  const h = options.height ?? 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = options.bg ?? '#0d68c4';
  if (options.bgEnd) {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, options.bgEnd);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = bg;
  }
  ctx.fillRect(0, 0, w, h);

  const stripColor = options.accentStripColor ?? options.accent;
  if (stripColor) {
    ctx.fillStyle = stripColor;
    ctx.fillRect(0, h - Math.max(10, Math.round(h * 0.08)), w, Math.max(10, Math.round(h * 0.08)));
  }

  if (options.border) {
    ctx.strokeStyle = options.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  }

  const title = options.title ?? '';
  const subtitle = options.subtitle;
  const titleSize = Math.round(Math.min(h * (subtitle ? 0.31 : 0.42), w / Math.max(title.length * 0.65, 8)));

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = options.titleColor ?? options.fg ?? '#ffffff';
  ctx.font = options.titleFont ?? `800 ${Math.max(22, titleSize)}px "Be Vietnam Pro", system-ui, sans-serif`;
  ctx.fillText(title, w / 2, subtitle ? h * 0.39 : h * 0.5);

  if (subtitle) {
    const subSize = Math.max(16, Math.round(titleSize * 0.55));
    ctx.fillStyle = options.subtitleColor ?? options.fg ?? '#e6f1ff';
    ctx.globalAlpha = 0.92;
    ctx.font = options.subtitleFont ?? `600 ${subSize}px "Be Vietnam Pro", system-ui, sans-serif`;
    ctx.fillText(subtitle, w / 2, h * 0.72);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = options.anisotropy ?? 8;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(26, 30, 34, 0.44)');
  grad.addColorStop(0.55, 'rgba(26, 30, 34, 0.16)');
  grad.addColorStop(1, 'rgba(26, 30, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFStarCornerTexture(anisotropy = 8): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#0f1844');
  grad.addColorStop(0.48, '#2d1a5e');
  grad.addColorStop(0.8, '#5a1e6e');
  grad.addColorStop(1, '#141c46');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const neb = ctx.createRadialGradient(w * 0.52, h * 0.58, 12, w * 0.52, h * 0.58, 290);
  neb.addColorStop(0, 'rgba(255, 206, 102, 0.52)');
  neb.addColorStop(0.45, 'rgba(218, 72, 168, 0.30)');
  neb.addColorStop(1, 'rgba(13, 20, 56, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, w, h);

  const drawStar = (cx: number, cy: number, r: number, color: string) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI / 5) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.46;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  for (let row = 0; row < 3; row++) {
    const count = 9 - row;
    for (let i = 0; i < count; i++) {
      const sx = w * 0.22 + (i / (count - 1)) * (w * 0.56);
      const sy = h * 0.48 + row * 68 + Math.sin((i / count) * Math.PI) * -18;
      drawStar(sx, sy, 17, '#f9d87c');
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 56px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText('F-STAR CORNER', w / 2, h * 0.23);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createCorridorFiveValuesTexture(anisotropy = 8): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#16a352';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 280px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('5', 22, 260);

  ctx.font = '800 34px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText('GIÁ TRỊ', 215, 145);

  ctx.font = '600 24px "Be Vietnam Pro", system-ui, sans-serif';
  const values = [
    '• CÔNG NGHỆ',
    '• SÁNG TẠO',
    '• ĐA DẠNG TRẢI NGHIỆM',
    '• TỰ LẬP',
    '• TÔN TRỌNG CÁ NHÂN',
  ];
  values.forEach((v, idx) => {
    ctx.fillText(v, 215, 205 + idx * 42);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}
