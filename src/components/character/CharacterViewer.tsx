import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AlertTriangle, FileUp, Loader2, RefreshCw } from 'lucide-react';
import {
  MALE_CHARACTER_3D_CONFIG,
  type Character3DAnimationState,
} from '../../config/characterConfig';
import {
  CHIBI_CHARACTER_3D_REGISTRY,
  CHIBI_INSPECTION_CAMERA_PRESETS,
  CHIBI_OFFICIAL_REFERENCE_VIEWS,
  type CanonicalChibiCharacterId,
  type ChibiInspectionAngleId,
} from '../../config/chibiCharacter3dConfig';
import {
  characterLoader,
  type AnimationControllerStatus,
  type CanonicalAssetProbeResult,
  type ChibiAssetProbeResult,
  type LoadedCharacterAsset,
} from '../../systems/character';
import { CharacterModelHandle } from './CharacterModel';

export type CharacterViewerStatus = 'loading' | 'ready' | 'missing_glb' | 'error';

export interface CharacterViewerProps {
  characterId?: CanonicalChibiCharacterId;
  activeState?: Character3DAnimationState;
  cameraPresetId?: ChibiInspectionAngleId;
  cameraPresetNonce?: number;
  showSkeleton?: boolean;
  enableOrbit?: boolean;
  enablePointerLook?: boolean;
  transparentBackground?: boolean;
  /** Optional external local File dropped or picked in parent */
  localModelFile?: File | null;
  /** Optional extra animation GLB files loaded in parent */
  localAnimationFiles?: ReadonlyArray<{ file: File; tag?: Character3DAnimationState }>;
  onStatusChange?: (status: CharacterViewerStatus) => void;
  onAssetLoaded?: (asset: LoadedCharacterAsset, animStatus: AnimationControllerStatus) => void;
  onAnimationStatusChange?: (animStatus: AnimationControllerStatus) => void;
  onProbeResult?: (probe: CanonicalAssetProbeResult) => void;
  onChibiProbeResult?: (probe: ChibiAssetProbeResult) => void;
  onRequestLocalFile?: (file: File) => void;
  className?: string;
}

function getInspectionPreset(id: ChibiInspectionAngleId) {
  return (
    CHIBI_INSPECTION_CAMERA_PRESETS.find((p) => p.id === id) ??
    CHIBI_INSPECTION_CAMERA_PRESETS[0]
  );
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(34, 26, 16, 0.42)');
    grad.addColorStop(0.55, 'rgba(34, 26, 16, 0.16)');
    grad.addColorStop(1, 'rgba(34, 26, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Production Three.js WebGL 3D Character Viewer (GLB / GLTF 2.0 only).
 * - Strictly NEVER fabricates human bodies with spheres/cylinders/boxes or 2D cards.
 * - Uses RoomEnvironment PBR IBL, ACESFilmicToneMapping, 3-point lighting, soft radial contact shadow,
 *   OrbitControls (360° orbit + zoom), smooth damped camera presets, and software-WebGL pacing.
 * - Shows an honest, actionable Missing-GLB state when binary GLB files are not yet placed in
 *   public/assets/characters/male/models/, with instant local .glb file testing.
 */
export function CharacterViewer({
  characterId = 'student_male_chibi',
  activeState = 'idle',
  cameraPresetId = 'front_0',
  cameraPresetNonce = 0,
  showSkeleton = false,
  enableOrbit = true,
  enablePointerLook = false,
  transparentBackground = false,
  localModelFile = null,
  localAnimationFiles,
  onStatusChange,
  onAssetLoaded,
  onAnimationStatusChange,
  onProbeResult,
  onChibiProbeResult,
  onRequestLocalFile,
  className = '',
}: CharacterViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [status, setStatus] = useState<CharacterViewerStatus>('loading');
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [chibiProbe, setChibiProbe] = useState<ChibiAssetProbeResult | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const activeSpec = CHIBI_CHARACTER_3D_REGISTRY[characterId];

  // Mutable refs so React prop changes never tear down the WebGLRenderer
  const callbacksRef = useRef({
    onStatusChange,
    onAssetLoaded,
    onAnimationStatusChange,
    onProbeResult,
    onChibiProbeResult,
  });
  callbacksRef.current = {
    onStatusChange,
    onAssetLoaded,
    onAnimationStatusChange,
    onProbeResult,
    onChibiProbeResult,
  };

  const runtimeRef = useRef<{
    modelHandle: CharacterModelHandle | null;
    renderer: THREE.WebGLRenderer | null;
    camera: THREE.PerspectiveCamera | null;
    controls: OrbitControls | null;
    targetCamPos: THREE.Vector3 | null;
    targetLookAt: THREE.Vector3 | null;
    requestRender: () => void;
    isAnimatingClip: boolean;
  }>({
    modelHandle: null,
    renderer: null,
    camera: null,
    controls: null,
    targetCamPos: null,
    targetLookAt: null,
    requestRender: () => {},
    isAnimatingClip: false,
  });

  const updateStatus = useCallback((next: CharacterViewerStatus) => {
    setStatus(next);
    callbacksRef.current.onStatusChange?.(next);
  }, []);

  // 1. Mount Three.js WebGLRenderer, Studio Lighting, RoomEnvironment & OrbitControls ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const cfg = MALE_CHARACTER_3D_CONFIG;

    const scene = new THREE.Scene();
    if (!transparentBackground) {
      scene.background = new THREE.Color(cfg.lighting.backgroundHex);
      scene.fog = new THREE.Fog(cfg.lighting.backgroundHex, 10, 28);
    }

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const camera = new THREE.PerspectiveCamera(
      cfg.camera.fov,
      width / height,
      cfg.camera.near,
      cfg.camera.far,
    );
    const initialPreset = getInspectionPreset('front_0');
    camera.position.set(...initialPreset.position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: transparentBackground,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = cfg.lighting.toneMappingExposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Mandatory studio environment reflection via RoomEnvironment + PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Balanced 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(
      cfg.lighting.hemiSkyHex,
      cfg.lighting.hemiGroundHex,
      cfg.lighting.hemiIntensity,
    );
    hemi.position.set(0, 8, 0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(cfg.lighting.keyHex, cfg.lighting.keyIntensity);
    keyLight.position.set(...cfg.lighting.keyPosition);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -0.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(cfg.lighting.rimHex, cfg.lighting.rimIntensity);
    rimLight.position.set(...cfg.lighting.rimPosition);
    scene.add(rimLight);

    // Neutral studio ground + soft radial contact shadow disc (never coplanar Z-fighting)
    const disposables: Array<{ dispose: () => void }> = [envTarget];
    if (!transparentBackground) {
      const groundGeo = new THREE.CircleGeometry(14, 48);
      const groundMat = new THREE.MeshStandardMaterial({
        color: cfg.lighting.groundHex,
        roughness: 0.94,
        metalness: 0.02,
      });
      const groundMesh = new THREE.Mesh(groundGeo, groundMat);
      groundMesh.rotation.x = -Math.PI / 2;
      groundMesh.position.y = -0.02;
      groundMesh.receiveShadow = true;
      scene.add(groundMesh);

      const pedestalGeo = new THREE.CylinderGeometry(0.95, 1.02, 0.02, 48);
      const pedestalMat = new THREE.MeshStandardMaterial({
        color: '#dfd0b4',
        roughness: 0.85,
        metalness: 0.05,
      });
      const pedestalMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
      pedestalMesh.position.y = -0.01;
      pedestalMesh.receiveShadow = true;
      scene.add(pedestalMesh);

      const ringGeo = new THREE.RingGeometry(0.94, 0.98, 48);
      const ringMat = new THREE.MeshStandardMaterial({
        color: '#c99335',
        roughness: 0.45,
        metalness: 0.45,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.002;
      scene.add(ringMesh);

      disposables.push(groundGeo, groundMat, pedestalGeo, pedestalMat, ringGeo, ringMat);
    }

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.35, 1.35);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.005;
    scene.add(shadowDisc);
    disposables.push(shadowTex, shadowGeo, shadowMat);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enabled = enableOrbit;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = cfg.camera.minDistance;
    controls.maxDistance = cfg.camera.maxDistance;
    controls.maxPolarAngle = Math.PI / 2;
    controls.target.set(...initialPreset.target);
    controls.update();

    const modelHandle = new CharacterModelHandle(scene);
    let lastFrameTimeMs = performance.now();

    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const syncState = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (syncState === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const stepAndRender = () => {
      if (disposed) return;
      const nowMs = performance.now();
      const dt = Math.min(Math.max((nowMs - lastFrameTimeMs) / 1000, 0), 0.05);
      lastFrameTimeMs = nowMs;

      // Smooth damped camera preset transition
      const tPos = runtimeRef.current.targetCamPos;
      const tLook = runtimeRef.current.targetLookAt;
      let cameraMoving = false;
      if (tPos && tLook) {
        const lambda = isSoftwareGl ? 18 : 7.5;
        const alpha = 1 - Math.exp(-lambda * Math.max(dt, 0.016));
        camera.position.lerp(tPos, alpha);
        controls.target.lerp(tLook, alpha);
        if (
          camera.position.distanceTo(tPos) < 0.015 &&
          controls.target.distanceTo(tLook) < 0.015
        ) {
          camera.position.copy(tPos);
          controls.target.copy(tLook);
          runtimeRef.current.targetCamPos = null;
          runtimeRef.current.targetLookAt = null;
        } else {
          cameraMoving = true;
        }
      }

      controls.update();
      modelHandle.update(dt);
      renderer.render(scene, camera);

      const keepRunning = cameraMoving || runtimeRef.current.isAnimatingClip;
      const finish = () => {
        renderBusy = false;
        if (!disposed && (renderDirty || keepRunning)) {
          requestRender();
        }
      };

      if (isSoftwareGl) {
        afterDraw(finish);
      } else {
        finish();
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        renderDirty = false;
        stepAndRender();
      });
    };

    controls.addEventListener('start', () => {
      runtimeRef.current.targetCamPos = null;
      runtimeRef.current.targetLookAt = null;
    });
    controls.addEventListener('change', requestRender);

    const onPointerMove = (ev: PointerEvent) => {
      if (!enablePointerLook) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((ev.clientY - rect.top) / rect.height) * 2 - 1;
      modelHandle.setPointerLook(nx, ny);
      requestRender();
    };
    if (enablePointerLook) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    const resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender();
    });
    resizeObserver.observe(container);

    runtimeRef.current = {
      modelHandle,
      renderer,
      camera,
      controls,
      targetCamPos: null,
      targetLookAt: null,
      requestRender,
      isAnimatingClip: false,
    };

    // Initial draw of neutral studio stage
    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      if (enablePointerLook) {
        window.removeEventListener('pointermove', onPointerMove);
      }
      controls.dispose();
      modelHandle.unmount();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      runtimeRef.current.modelHandle = null;
      runtimeRef.current.renderer = null;
    };
  }, [enableOrbit, enablePointerLook, transparentBackground]);

  // 2. Load canonical GLB OR user-supplied local GLB file
  useEffect(() => {
    let cancelled = false;
    const handle = runtimeRef.current.modelHandle;
    const renderer = runtimeRef.current.renderer;
    if (!handle || !renderer) return;

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const runLoad = async () => {
      updateStatus('loading');
      setErrorDetail(null);

      try {
        if (localModelFile) {
          const asset = await characterLoader.loadFromLocalFile(localModelFile, maxAnisotropy);
          if (cancelled) return;
          const animStatus = handle.mount(asset);
          runtimeRef.current.isAnimatingClip = animStatus.availableStates.length > 0;
          updateStatus('ready');
          callbacksRef.current.onAssetLoaded?.(asset, animStatus);
          callbacksRef.current.onAnimationStatusChange?.(animStatus);
          runtimeRef.current.requestRender();
          return;
        }

        const [maleProbe, targetChibiProbe] = await Promise.all([
          characterLoader.probeCanonicalMaleAssets(reloadNonce > 0),
          characterLoader.probeChibiCharacterAssets(characterId, reloadNonce > 0),
        ]);
        if (cancelled) return;
        setChibiProbe(targetChibiProbe);
        callbacksRef.current.onProbeResult?.(maleProbe);
        callbacksRef.current.onChibiProbeResult?.(targetChibiProbe);

        if (!targetChibiProbe.anyModelAvailable) {
          handle.unmount();
          runtimeRef.current.isAnimatingClip = false;
          updateStatus('missing_glb');
          runtimeRef.current.requestRender();
          return;
        }

        const asset = await characterLoader.loadChibiCharacterAsset(characterId, maxAnisotropy);
        if (cancelled) return;
        const animStatus = handle.mount(asset);
        runtimeRef.current.isAnimatingClip = animStatus.availableStates.length > 0;
        updateStatus('ready');
        callbacksRef.current.onAssetLoaded?.(asset, animStatus);
        callbacksRef.current.onAnimationStatusChange?.(animStatus);
        runtimeRef.current.requestRender();
      } catch (err) {
        if (cancelled) return;
        handle.unmount();
        runtimeRef.current.isAnimatingClip = false;
        setErrorDetail(err instanceof Error ? err.message : 'Lỗi tải mô hình 3D GLB.');
        updateStatus('error');
        runtimeRef.current.requestRender();
      }
    };

    void runLoad();

    return () => {
      cancelled = true;
    };
  }, [characterId, localModelFile, reloadNonce, updateStatus]);

  // 3. Attach extra local animation GLB files when supplied
  useEffect(() => {
    if (!localAnimationFiles || localAnimationFiles.length === 0) return;
    const handle = runtimeRef.current.modelHandle;
    if (!handle || !handle.getAsset()) return;

    let cancelled = false;
    (async () => {
      const clips: THREE.AnimationClip[] = [];
      for (const entry of localAnimationFiles) {
        try {
          const loaded = await characterLoader.loadAnimationClipsFromFile(entry.file, entry.tag);
          clips.push(...loaded);
        } catch {
          // Ignore invalid extra animation files silently
        }
      }
      if (cancelled || clips.length === 0) return;
      const animStatus = handle.addClips(clips);
      if (animStatus) {
        runtimeRef.current.isAnimatingClip = animStatus.availableStates.length > 0;
        callbacksRef.current.onAnimationStatusChange?.(animStatus);
        runtimeRef.current.requestRender();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [localAnimationFiles]);

  // 4. Sync active skeletal animation state
  useEffect(() => {
    const handle = runtimeRef.current.modelHandle;
    if (!handle || status !== 'ready') return;
    handle.playState(activeState, activeState === 'run' ? 3.6 : activeState === 'walk' ? 1.55 : 0);
    const animStatus = handle.getAnimationStatus();
    if (animStatus) {
      callbacksRef.current.onAnimationStatusChange?.(animStatus);
    }
    runtimeRef.current.requestRender();
  }, [activeState, status]);

  // 5. Sync SkeletonHelper visibility
  useEffect(() => {
    const handle = runtimeRef.current.modelHandle;
    if (!handle) return;
    handle.setShowSkeleton(showSkeleton);
    runtimeRef.current.requestRender();
  }, [showSkeleton]);

  // 6. Smooth camera preset transitions (all 7 angles: 0°, 45°, 90°, 180°, 225°, 270°, Top-Down)
  useEffect(() => {
    const preset = getInspectionPreset(cameraPresetId);
    runtimeRef.current.targetCamPos = new THREE.Vector3(...preset.position);
    runtimeRef.current.targetLookAt = new THREE.Vector3(...preset.target);
    runtimeRef.current.requestRender();
  }, [cameraPresetId, cameraPresetNonce]);

  const handleLocalInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onRequestLocalFile) {
      onRequestLocalFile(file);
    }
    e.target.value = '';
  };

  return (
    <div
      data-testid="character-3d-viewer"
      data-viewer-status={status}
      className={`relative h-full w-full overflow-hidden ${className}`}
    >
      {/* Dedicated empty WebGL mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Loading Indicator (Solid surface — zero backdrop-filter over WebGL) */}
      {status === 'loading' && (
        <div
          data-testid="character-3d-loading"
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#efe6d5]/75"
        >
          <div className="flex items-center gap-2.5 rounded-2xl border border-[#d6c29f] bg-[#fffdf7] px-5 py-3 text-sm font-semibold text-[#284E40] shadow-lg">
            <Loader2 className="h-4 w-4 animate-spin text-[#E5A237]" aria-hidden="true" />
            <span>Đang kiểm tra & tải mô hình 3D GLB…</span>
          </div>
        </div>
      )}

      {/* Honest Missing-GLB State — Zero fake spheres/boxes/2D-card-as-3D! */}
      {status === 'missing_glb' && (
        <div
          data-testid="character-3d-missing-glb"
          className="absolute inset-0 z-10 flex items-center justify-center p-4 pb-28 sm:p-6 sm:pb-36"
        >
          <div className="w-full max-w-2xl rounded-3xl border border-[#d7c097] bg-[#fffbf2]/96 p-5 text-[#22332c] shadow-2xl sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="w-28 shrink-0 overflow-hidden rounded-2xl border border-[#d7c097] bg-[#6d8094] shadow-inner">
                <img
                  src={CHIBI_OFFICIAL_REFERENCE_VIEWS[0].imageUrl}
                  alt="Ảnh mẫu 3D Chibi chính thức (chỉ dùng đối chiếu)"
                  className="h-28 w-full object-cover"
                />
                <p className="bg-[#284E40] px-1.5 py-1 text-center text-[9px] font-bold tracking-wider text-[#F8F1DD] uppercase">
                  Ảnh mẫu đối chiếu
                </p>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[#9b5b10] uppercase">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ASSET REQUIRED · {activeSpec.id}</span>
                </div>
                <h2 className="mt-0.5 font-display text-lg font-bold text-[#284E40]">
                  {activeSpec.displayName} — Chưa có tệp GLB thật
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4f5d57]">
                  Tuân thủ tuyệt đối <strong>Visual Lock</strong>: hệ thống không dựng nhân vật giả bằng
                  khối hộp, hình cầu, hình trụ hay xoay ảnh PNG. Khi đặt đúng tệp{' '}
                  <code className="font-mono font-bold text-[#714B32]">{activeSpec.primaryGlbUrl}</code>{' '}
                  (15k–35k tris, có Skeleton + Morph Targets), nhân vật 3D Chibi sẽ kích hoạt ngay lập tức.
                </p>
              </div>
            </div>

            {/* Required Dual Chibi GLB Checklist */}
            <div className="mt-4 grid grid-cols-1 gap-2 rounded-2xl border border-[#e6d6b8] bg-[#f8f1dd] p-3 text-xs sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#e3d1af] bg-[#fffdf8] px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-mono text-[11px] font-bold text-[#284E40]">
                    public/assets/characters/student_male.glb
                  </p>
                  <p className="truncate text-[10px] text-[#6d746d]">
                    Nam Chibi · Sơ mi trắng, cà vạt đỏ, short navy, ba lô xanh
                  </p>
                </div>
                <span className="shrink-0 rounded-md bg-[#f5e3c2] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8c4e0c]">
                  {characterId === 'student_male_chibi' ? (chibiProbe?.primaryStatus ?? 'MISSING') : 'REQUIRED'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#e3d1af] bg-[#fffdf8] px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-mono text-[11px] font-bold text-[#284E40]">
                    public/assets/characters/student_female.glb
                  </p>
                  <p className="truncate text-[10px] text-[#6d746d]">
                    Nữ Chibi · Búi tóc buộc hồng, váy xếp ly navy, ba lô hồng
                  </p>
                </div>
                <span className="shrink-0 rounded-md bg-[#f5e3c2] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8c4e0c]">
                  {characterId === 'student_female_chibi' ? (chibiProbe?.primaryStatus ?? 'MISSING') : 'REQUIRED'}
                </span>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-[#e6d6b8] bg-[#fffdf8] px-3 py-2 text-[11px] text-[#554733]">
              <strong>Đường dẫn đang kiểm tra:</strong>{' '}
              <code className="font-mono font-bold text-[#284E40]">public{activeSpec.primaryGlbUrl}</code> ·{' '}
              <span>Tỷ lệ: {activeSpec.headToBodyRatio} · Cao {activeSpec.targetHeightMeters}m</span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              {onRequestLocalFile && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".glb,.gltf"
                    className="hidden"
                    onChange={handleLocalInputChange}
                  />
                  <button
                    type="button"
                    data-testid="load-local-glb-btn"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#284E40] px-4 py-2 text-xs font-bold text-[#F8F1DD] shadow-sm transition-colors hover:bg-[#326150]"
                  >
                    <FileUp className="h-4 w-4 text-[#E5A237]" aria-hidden="true" />
                    <span>Nạp thử file .GLB từ máy</span>
                  </button>
                </>
              )}

              <button
                type="button"
                data-testid="retry-probe-glb-btn"
                onClick={() => {
                  characterLoader.clearCache();
                  setReloadNonce((n) => n + 1);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d6c29f] bg-[#fffdf7] px-3.5 py-2 text-xs font-bold text-[#3f3524] transition-colors hover:bg-[#f4e9d3]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quét lại public/assets/characters/</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Load/Parse Error State */}
      {status === 'error' && (
        <div
          data-testid="character-3d-error"
          className="absolute inset-0 z-10 flex items-center justify-center bg-[#efe6d5]/85 p-4"
        >
          <div className="max-w-md rounded-2xl border border-red-300 bg-white p-5 text-center shadow-xl">
            <AlertTriangle className="mx-auto h-7 w-7 text-red-600" aria-hidden="true" />
            <h3 className="mt-2 font-display text-base font-bold text-[#22332c]">
              Không thể đọc mô hình 3D GLB
            </h3>
            <p className="mt-1 text-xs text-[#59655f]">{errorDetail}</p>
            <button
              type="button"
              onClick={() => {
                characterLoader.clearCache();
                setReloadNonce((n) => n + 1);
              }}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#284E40] px-4 py-2 text-xs font-bold text-[#F8F1DD]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thử tải lại</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
