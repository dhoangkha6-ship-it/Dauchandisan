import {
  Compass,
  Eye,
  HelpCircle,
  Pause,
  Play,
  Settings,
  Sliders,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { CharacterConfigModel } from '../features/character/types/character.types';
import { createMaterialBank, disposeMaterialBank } from './materials';
import {
  DEFAULT_PLAYER_RADIUS,
  findAimedInteractable,
  PLAYER_EYE_HEIGHT_M,
  stepFirstPersonMotion,
} from './physics';
import { createFirstPersonHandRig } from './proceduralModels';
import type { BuiltWorldScene } from './sceneBuilders';
import {
  type FirstPersonHandItem,
  type FirstPersonSettings,
  type GameWorldSceneDef,
  loadFirstPersonSettings,
  saveFirstPersonSettings,
  type WorldInteractableDef,
} from './types';

export interface FirstPersonWorldViewportProps {
  /** Unique key that triggers a clean scene rebuild & resource disposal when changed */
  sceneKey: string;
  /** Scene builder callback invoked inside the Three.js mount effect */
  buildScene: (
    mats: ReturnType<typeof createMaterialBank>,
    textureLoader: THREE.TextureLoader,
    anisotropy: number,
    onTextureLoaded: () => void,
  ) => BuiltWorldScene;
  /** Active student character config (drives first-person hand skin tone & uniform sleeve) */
  playerConfig?: CharacterConfigModel | null;
  /** First-person held item animation ('PASSPORT', 'WATER_BOTTLE', 'DRINKING_WATER', 'NONE') */
  activeHandItem?: FirstPersonHandItem;
  /** Suppress keyboard movement & pointer lock when a modal/mission/dialogue is open */
  inputSuspended?: boolean;
  /** Called when player presses [E] or clicks the centered prompt on an interactable */
  onInteract: (item: WorldInteractableDef) => void;
  /** Optional custom top-right action buttons (Wallet, Map, Authentic Photos, 2D Toggle) */
  slotTopRight?: ReactNode;
  /** Optional custom bottom-left badge or mission progress pill */
  slotBottomLeft?: ReactNode;
  /** Optional custom return/exit action inside Pause menu */
  onExitToMap?: () => void;
}

const SKIN_HEX_MAP: Record<string, number> = {
  skin_light: 0xf6d8c0,
  skin_warm: 0xedc09a,
  skin_tan: 0xd9a176,
  skin_deep: 0xb67b52,
};

const OUTFIT_SLEEVE_HEX_MAP: Record<string, number> = {
  fpt_polo: 0xef6c21,
  ao_dai_white: 0xf7f5ef,
  ao_dai_purple: 0x6b3a82,
  ao_dai_gold: 0xd99b26,
  ao_dai_jade: 0x1d5e4d,
  explorer_vest: 0x5c6e46,
};

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function disposeSceneResources(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (const m of mat) {
        if (m && typeof m.dispose === 'function') m.dispose();
      }
    } else if (mat && typeof mat.dispose === 'function') {
      mat.dispose();
    }
  });
}

/**
 * Unified First-Person 3D WebGL Game Viewport (V19.0)
 * - Runs FPT School Huế (`fpt_lobby`, `fpt_library`, `fpt_campus`) and all 8 Heritage Stations
 *   inside one cohesive Three.js renderer with PBR materials, warm Hue lighting, strict collision,
 *   reticle targeting, first-person hand rig, minimap, pause/settings menu, and SwiftShader pacing.
 */
export function FirstPersonWorldViewport({
  sceneKey,
  buildScene,
  playerConfig = null,
  activeHandItem = 'NONE',
  inputSuspended = false,
  onInteract,
  slotTopRight,
  slotBottomLeft,
  onExitToMap,
}: FirstPersonWorldViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [settings, setSettings] = useState<FirstPersonSettings>(() => loadFirstPersonSettings());
  const [isPaused, setIsPaused] = useState(false);
  const [showControlsHelp, setShowControlsHelp] = useState(false);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [sceneDef, setSceneDef] = useState<GameWorldSceneDef | null>(null);
  const [hudState, setHudState] = useState<{
    x: number;
    z: number;
    yaw: number;
    aimed: WorldInteractableDef | null;
    aimedDist: number | null;
    nearby: WorldInteractableDef[];
  }>({
    x: 0,
    z: 0,
    yaw: 0,
    aimed: null,
    aimedDist: null,
    nearby: [],
  });

  // Refs synced cleanly into the WebGL loop without recreating the renderer
  const buildSceneRef = useRef(buildScene);
  buildSceneRef.current = buildScene;
  const onInteractRef = useRef(onInteract);
  onInteractRef.current = onInteract;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const activeHandItemRef = useRef<FirstPersonHandItem>(activeHandItem);
  activeHandItemRef.current = activeHandItem;
  const inputSuspendedRef = useRef(inputSuspended || isPaused);
  inputSuspendedRef.current = inputSuspended || isPaused;

  // Player spatial state shared with controls & touch pad
  const playerRef = useRef({
    x: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    walkPhase: 0,
    handAnimTime: 0,
    lastHandItem: 'NONE' as FirstPersonHandItem,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const touchInputRef = useRef({ forward: 0, strafe: 0, turn: 0 });
  const dragLookRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const requestRedrawRef = useRef<() => void>(() => {});

  // Persist user settings immediately and live-update FOV
  const updateSettings = useCallback((patch: Partial<FirstPersonSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveFirstPersonSettings(next);
      if (cameraRef.current && cameraRef.current.fov !== next.fov) {
        cameraRef.current.fov = next.fov;
        cameraRef.current.updateProjectionMatrix();
      }
      requestRedrawRef.current();
      return next;
    });
  }, []);

  // Release pointer lock automatically when a modal or pause menu opens
  useEffect(() => {
    if ((inputSuspended || isPaused) && typeof document !== 'undefined' && document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
    if (inputSuspended || isPaused) {
      keysRef.current = {};
      touchInputRef.current = { forward: 0, strafe: 0, turn: 0 };
    }
  }, [inputSuspended, isPaused]);

  // Trigger interaction on currently aimed object (or explicit fallback item)
  const triggerInteract = useCallback((explicitItem?: WorldInteractableDef) => {
    const target = explicitItem ?? hudState.aimed;
    if (!target) return;
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
    onInteractRef.current(target);
  }, [hudState.aimed]);

  // Derived hand rig colors from student's customized avatar
  const handColors = useMemo(() => {
    const skinHex = SKIN_HEX_MAP[playerConfig?.skinToneId || 'skin_warm'] ?? 0xedc09a;
    const sleeveHex = OUTFIT_SLEEVE_HEX_MAP[playerConfig?.outfitId || 'fpt_polo'] ?? 0xef6c21;
    return { skinHex, sleeveHex };
  }, [playerConfig?.outfitId, playerConfig?.skinToneId]);

  // Core Three.js renderer + scene lifecycle (rebuilds cleanly on `sceneKey` change)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    document.body.dataset.state = 'playing';

    const quality = settingsRef.current.graphicsQuality;
    const renderer = new THREE.WebGLRenderer({
      antialias: quality !== 'LOW',
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = detectSoftwareWebGL(renderer.getContext());
    const useShadows = !isSoftwareGl && quality !== 'LOW';
    const dpr = isSoftwareGl
      ? 1
      : quality === 'HIGH'
        ? Math.min(window.devicePixelRatio || 1, 2)
        : Math.min(window.devicePixelRatio || 1, 1.5);

    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = useShadows;
    if (useShadows) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Procedural IBL via RoomEnvironment (runs cleanly on both GPU & SwiftShader)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const anisotropy = isSoftwareGl ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const mats = createMaterialBank(renderer, isSoftwareGl);
    const textureLoader = new THREE.TextureLoader();

    let dirty = true;
    const markDirty = () => {
      dirty = true;
    };
    requestRedrawRef.current = markDirty;

    const built = buildSceneRef.current(mats, textureLoader, anisotropy, markDirty);
    scene.add(built.root);
    scene.background = new THREE.Color(built.def.skyColor);
    scene.fog = new THREE.Fog(built.def.fogColor, built.def.fogNear, built.def.fogFar);

    // Three-point / Hue Sunlight + Cool Sky Hemisphere lighting
    const hemi = new THREE.HemisphereLight(
      built.def.hemiSkyColor,
      built.def.hemiGroundColor,
      built.def.hemiIntensity,
    );
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(built.def.sunColor, built.def.sunIntensity);
    sun.position.set(18, 28, 16);
    if (useShadows) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 95;
      const d = 32;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0008;
    }
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xcbe2f5, 0.35);
    fill.position.set(-16, 12, -14);
    scene.add(fill);

    // First-person camera with YXZ rotation order (yaw around Y, pitch around local X)
    const aspect = Math.max(0.5, (container.clientWidth || 1280) / Math.max(1, container.clientHeight || 720));
    const camera = new THREE.PerspectiveCamera(settingsRef.current.fov, aspect, 0.08, 180);
    camera.rotation.order = 'YXZ';
    cameraRef.current = camera;
    scene.add(camera);

    // Camera-attached first-person hand rig (skin tone + uniform sleeve + Passport / Water Bottle)
    const handRig = createFirstPersonHandRig(handColors.skinHex, handColors.sleeveHex);
    camera.add(handRig.group);

    // Initialize player pose from scene spawn point
    playerRef.current = {
      x: built.def.spawnPoint.x,
      z: built.def.spawnPoint.z,
      yaw: built.def.spawnPoint.yaw,
      pitch: built.def.spawnPoint.pitch ?? -0.02,
      walkPhase: 0,
      handAnimTime: 0,
      lastHandItem: activeHandItemRef.current,
    };

    setSceneDef(built.def);
    const initialAim = findAimedInteractable(
      playerRef.current.x,
      playerRef.current.z,
      playerRef.current.yaw,
      built.def.interactables,
    );
    setHudState({
      x: playerRef.current.x,
      z: playerRef.current.z,
      yaw: playerRef.current.yaw,
      aimed: initialAim?.item ?? null,
      aimedDist: initialAim?.distance ?? null,
      nearby: built.def.interactables.slice(0, 6),
    });

    // ResizeObserver for clean responsive fit
    const handleResize = () => {
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      dirty = true;
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Pointer lock & click-drag look handlers
    const canvasEl = renderer.domElement;
    const onMouseDown = (e: MouseEvent) => {
      if (inputSuspendedRef.current) return;
      if (e.button === 0) {
        dragLookRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
        canvasEl.style.cursor = 'grabbing';
      }
    };
    const onDoubleClick = () => {
      if (inputSuspendedRef.current) return;
      if (document.pointerLockElement !== canvasEl && typeof canvasEl.requestPointerLock === 'function') {
        try {
          canvasEl.requestPointerLock();
        } catch {
          // Ignore if browser blocks pointer lock in iframe
        }
      }
    };
    const onMouseUp = () => {
      dragLookRef.current.active = false;
      canvasEl.style.cursor = 'grab';
    };
    const onMouseMove = (e: MouseEvent) => {
      if (inputSuspendedRef.current) return;
      const sens = 0.0024 * settingsRef.current.mouseSensitivity;
      if (document.pointerLockElement === canvasEl) {
        playerRef.current.yaw -= e.movementX * sens;
        playerRef.current.pitch = Math.max(
          -0.68,
          Math.min(0.68, playerRef.current.pitch - e.movementY * sens),
        );
        dirty = true;
      } else if (dragLookRef.current.active) {
        const dx = e.clientX - dragLookRef.current.lastX;
        const dy = e.clientY - dragLookRef.current.lastY;
        dragLookRef.current.lastX = e.clientX;
        dragLookRef.current.lastY = e.clientY;
        playerRef.current.yaw -= dx * sens * 1.45;
        playerRef.current.pitch = Math.max(
          -0.68,
          Math.min(0.68, playerRef.current.pitch - dy * sens * 1.25),
        );
        dirty = true;
      }
    };
    const onPointerLockChange = () => {
      setIsPointerLocked(document.pointerLockElement === canvasEl);
    };

    canvasEl.addEventListener('mousedown', onMouseDown);
    canvasEl.addEventListener('dblclick', onDoubleClick);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    // Keyboard bindings (WASD, Arrows, Shift sprint, Q/E interact, Esc/P pause)
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const code = e.code;
      if (code === 'KeyP' || (code === 'Escape' && !inputSuspended && !document.pointerLockElement)) {
        e.preventDefault();
        setIsPaused((prev) => !prev);
        return;
      }
      if (inputSuspendedRef.current) return;

      keysRef.current[code] = true;
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
        dirty = true;
      }

      if (code === 'KeyE' || code === 'Enter') {
        const aimed = findAimedInteractable(
          playerRef.current.x,
          playerRef.current.z,
          playerRef.current.yaw,
          built.def.interactables,
        );
        if (aimed) {
          e.preventDefault();
          if (document.pointerLockElement) {
            try {
              document.exitPointerLock();
            } catch {
              // Ignore
            }
          }
          onInteractRef.current(aimed.item);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Main render & simulation loop with SwiftShader fence-sync pacing
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastNow = performance.now();
    let lastHudUpdateMs = 0;
    let elapsedSec = 0;

    const afterDraw = (next: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        rafId = window.requestAnimationFrame(next);
        return;
      }
      // Clean deterministic timer pacing on software WebGL (SwiftShader) so textures,
      // WASD input, and React HUD never deadlock on clientWaitSync.
      timerId = window.setTimeout(next, 64);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      const dt = Math.min(0.05, Math.max(0.004, rawDt));
      elapsedSec += dt;

      const p = playerRef.current;

      // 1. Update movement & yaw turning
      if (!inputSuspendedRef.current) {
        const k = keysRef.current;
        const forward =
          (k.KeyW || k.ArrowUp ? 1 : 0) -
          (k.KeyS || k.ArrowDown ? 1 : 0) +
          touchInputRef.current.forward;
        const strafe =
          (k.KeyD ? 1 : 0) -
          (k.KeyA ? 1 : 0) +
          touchInputRef.current.strafe;
        const turn =
          (k.ArrowLeft || k.KeyQ ? 1 : 0) -
          (k.ArrowRight ? 1 : 0) +
          touchInputRef.current.turn;

        if (Math.abs(turn) > 1e-4) {
          p.yaw += turn * 1.95 * dt;
          dirty = true;
        }

        const sprint = Boolean(k.ShiftLeft || k.ShiftRight);
        const moved = stepFirstPersonMotion(
          { x: p.x, z: p.z, radius: DEFAULT_PLAYER_RADIUS },
          { forward, strafe, sprint, yaw: p.yaw, dt },
          built.def.colliders,
          built.def.bounds,
        );
        p.x = moved.x;
        p.z = moved.z;

        if (moved.movedDistance > 1e-4) {
          p.walkPhase += moved.movedDistance * (sprint ? 2.8 : 2.3);
          dirty = true;
        }
      }

      // 2. Subtle camera eye-bob (suppressed when reducedMotion is enabled)
      const bobOffset = settingsRef.current.reducedMotion
        ? 0
        : Math.sin(p.walkPhase * 2) * 0.028;

      camera.position.set(p.x, PLAYER_EYE_HEIGHT_M + bobOffset, p.z);
      camera.rotation.y = p.yaw;
      camera.rotation.x = p.pitch;

      // 3. First-person hand rig animation (Passport presentation / Drinking Water bottle raise)
      const desiredHand = activeHandItemRef.current;
      if (desiredHand !== p.lastHandItem) {
        p.lastHandItem = desiredHand;
        p.handAnimTime = 0;
        dirty = true;
      }

      if (desiredHand === 'NONE') {
        handRig.group.visible = false;
      } else {
        handRig.group.visible = true;
        p.handAnimTime += dt;
        handRig.passportGroup.visible = desiredHand === 'PASSPORT';
        handRig.bottleGroup.visible = desiredHand === 'WATER_BOTTLE' || desiredHand === 'DRINKING_WATER';

        if (desiredHand === 'PASSPORT') {
          const lift = Math.min(1, p.handAnimTime * 2.4);
          handRig.group.position.set(0, -0.18 + lift * 0.16, 0);
          handRig.passportGroup.rotation.y = -0.32 + Math.sin(elapsedSec * 1.6) * 0.08;
        } else if (desiredHand === 'DRINKING_WATER') {
          const phase = Math.min(1, p.handAnimTime / 1.4);
          const raise = Math.sin(phase * Math.PI);
          handRig.group.position.set(-raise * 0.14, raise * 0.16, raise * 0.12);
          handRig.bottleGroup.rotation.z = raise * 0.72;
          handRig.bottleGroup.rotation.x = -raise * 0.35;
        } else {
          handRig.group.position.set(0, Math.sin(p.walkPhase) * 0.012, 0);
          handRig.bottleGroup.rotation.set(0, 0, 0);
        }
      }

      // 4. Subtle ambient world animation (beacons & NPC gentle breathing)
      if (!settingsRef.current.reducedMotion) {
        for (let i = 0; i < built.animatedBeacons.length; i++) {
          const b = built.animatedBeacons[i];
          b.rotation.y += dt * 1.3;
          b.position.y = 1.68 + Math.sin(elapsedSec * 2.2 + i) * 0.07;
        }
        built.npcGroups.forEach((npcGroup) => {
          const body = npcGroup.getObjectByName('npcBody');
          if (body) {
            body.position.y = Math.sin(elapsedSec * 1.9 + npcGroup.position.x) * 0.015;
          }
        });
      }

      // 5. Render frame (always render on hardware; on SwiftShader render every paced tick cleanly)
      if (dirty || !isSoftwareGl || elapsedSec < 0.6) {
        renderer.render(scene, camera);
        dirty = false;
      }

      // 6. Commit HUD reticle targeting & minimap snapshot at ~10Hz
      if (now - lastHudUpdateMs >= 100) {
        lastHudUpdateMs = now;
        const aimed = findAimedInteractable(p.x, p.z, p.yaw, built.def.interactables);
        const nearby = built.def.interactables
          .map((item) => ({
            item,
            dist: Math.hypot(item.position.x - p.x, item.position.z - p.z),
          }))
          .sort((a, b) => a.dist - b.dist)
          .slice(0, 4)
          .map((entry) => entry.item);

        setHudState({
          x: p.x,
          z: p.z,
          yaw: p.yaw,
          aimed: aimed?.item ?? null,
          aimedDist: aimed?.distance ?? null,
          nearby,
        });
      }

      afterDraw(tick);
    };

    // Set initial camera pose to spawn point BEFORE frame 1 so the viewport never flashes at (0,0,0)
    camera.position.set(playerRef.current.x, PLAYER_EYE_HEIGHT_M, playerRef.current.z);
    camera.rotation.y = playerRef.current.yaw;
    camera.rotation.x = playerRef.current.pitch;

    // Initial synchronous draw so frame 1 is immediately populated at player eye height
    renderer.render(scene, camera);
    afterDraw(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      canvasEl.removeEventListener('mousedown', onMouseDown);
      canvasEl.removeEventListener('dblclick', onDoubleClick);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (document.pointerLockElement === canvasEl) {
        try {
          document.exitPointerLock();
        } catch {
          // Ignore
        }
      }
      disposeSceneResources(built.root);
      disposeSceneResources(handRig.group);
      disposeMaterialBank(mats);
      envTarget.dispose();
      renderer.dispose();
      cameraRef.current = null;
    };
  }, [sceneKey, handColors.skinHex, handColors.sleeveHex]);

  // Minimap coordinate projector
  const minimapProject = useCallback(
    (wx: number, wz: number) => {
      if (!sceneDef) return { mx: 60, my: 60 };
      const { minX, maxX, minZ, maxZ } = sceneDef.bounds;
      const spanX = Math.max(1, maxX - minX);
      const spanZ = Math.max(1, maxZ - minZ);
      const mx = 10 + ((wx - minX) / spanX) * 100;
      const my = 10 + ((wz - minZ) / spanZ) * 100;
      return { mx, my };
    },
    [sceneDef],
  );

  const playerMini = minimapProject(hudState.x, hudState.z);
  const facingDeg = (-hudState.yaw * 180) / Math.PI;

  return (
    <div
      data-testid="fp-world-viewport"
      data-scene-id={sceneDef?.sceneId || sceneKey}
      data-player-x={hudState.x.toFixed(2)}
      data-player-z={hudState.z.toFixed(2)}
      data-aimed-id={hudState.aimed?.id || ''}
      className="relative h-full w-full overflow-hidden bg-[#182722] select-none"
    >
      {/* Dedicated isolated WebGL mount node — never mixed with React HUD children */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* PERIMETER GAME HUD OVERLAY (>= 85% unobstructed center canvas, zero backdrop-filter) */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
        {/* TOP ROW: Compact Location Crest (left) + Actions & Minimap (right) */}
        <div className="flex items-start justify-between gap-3">
          {/* Top-Left Location Plate */}
          <div className="pointer-events-auto max-w-[360px] rounded-xl border border-[#D8B464]/55 bg-[#122923]/90 px-3.5 py-2 text-[#FFF8EA] shadow-md">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 shrink-0 text-[#F2BD4B]" aria-hidden="true" />
              <span className="truncate text-xs font-bold tracking-wide uppercase text-[#F5D27E]">
                {sceneDef?.title || 'Đang tải không gian 3D...'}
              </span>
            </div>
            {sceneDef?.subtitle && (
              <p className="mt-0.5 truncate text-[11px] font-medium text-[#D9EAE3]">
                {sceneDef.subtitle}
              </p>
            )}
          </div>

          {/* Top-Right Compact Controls + Live Spatial Minimap */}
          <div className="pointer-events-auto flex items-start gap-2.5">
            {slotTopRight}

            <button
              type="button"
              onClick={() => setIsPaused(true)}
              aria-label="Tạm dừng và Cài đặt"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#D8B464]/50 bg-[#122923]/90 text-[#FFF4DA] shadow-md hover:bg-[#1B3D34]"
            >
              <Settings className="h-4 w-4" />
            </button>

            {/* Compact SVG Minimap (116x116) */}
            {sceneDef && (
              <div
                aria-label="Bản đồ nhỏ"
                className="hidden h-[116px] w-[116px] overflow-hidden rounded-xl border border-[#D8B464]/55 bg-[#10241E]/92 p-1 shadow-md sm:block"
              >
                <svg viewBox="0 0 120 120" className="h-full w-full">
                  <rect x="6" y="6" width="108" height="108" rx="8" fill="#17342B" stroke="#2D5A4B" strokeWidth="1" />
                  {/* Colliders / walls / water */}
                  {sceneDef.colliders.map((c) => {
                    const p1 = minimapProject(c.minX, c.minZ);
                    const p2 = minimapProject(c.maxX, c.maxZ);
                    const fill =
                      c.kind === 'WATER'
                        ? '#287496'
                        : c.kind === 'BUILDING'
                          ? '#7A4230'
                          : '#2E5649';
                    return (
                      <rect
                        key={c.id}
                        x={Math.min(p1.mx, p2.mx)}
                        y={Math.min(p1.my, p2.my)}
                        width={Math.max(2, Math.abs(p2.mx - p1.mx))}
                        height={Math.max(2, Math.abs(p2.my - p1.my))}
                        fill={fill}
                        opacity={0.78}
                      />
                    );
                  })}
                  {/* Interactables */}
                  {sceneDef.interactables.map((item) => {
                    const pt = minimapProject(item.position.x, item.position.z);
                    const isAimed = hudState.aimed?.id === item.id;
                    const color =
                      item.kind === 'DOOR'
                        ? '#5EC49E'
                        : item.kind === 'MISSION'
                          ? item.completed
                            ? '#34D399'
                            : '#F5B83D'
                          : item.kind === 'SERVICE'
                            ? '#F28B30'
                            : '#9AD4F5';
                    return (
                      <circle
                        key={item.id}
                        cx={pt.mx}
                        cy={pt.my}
                        r={isAimed ? 4.2 : 2.8}
                        fill={color}
                        stroke={isAimed ? '#FFFFFF' : 'none'}
                        strokeWidth={isAimed ? 1.2 : 0}
                      />
                    );
                  })}
                  {/* Player cone & dot */}
                  <g transform={`translate(${playerMini.mx}, ${playerMini.my}) rotate(${facingDeg})`}>
                    <path d="M0 0 L-7 -15 L7 -15 Z" fill="#F8D277" opacity={0.35} />
                    <circle cx="0" cy="0" r="3.4" fill="#FFFDF6" stroke="#D88A1A" strokeWidth="1.4" />
                  </g>
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* EXACT CENTER (0, 0) RETICLE + SINGLE DIEGETIC INTERACTION PROMPT */}
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div className="relative flex flex-col items-center">
            {/* Crisp 8px Reticle Ring */}
            <div
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full border-2 transition-transform duration-100 ${
                hudState.aimed
                  ? 'scale-125 border-[#F9CE67] bg-[#F9CE67]/50'
                  : 'border-[#FFFDF7]/85 bg-[#112620]/45'
              }`}
            />

            {/* Single Centered Prompt (ONLY visible when aiming within range) */}
            {hudState.aimed && !inputSuspended && !isPaused && (
              <button
                type="button"
                data-testid="fp-aimed-prompt"
                onClick={() => triggerInteract(hudState.aimed ?? undefined)}
                className="pointer-events-auto mt-4 flex cursor-pointer items-center gap-2 rounded-xl border border-[#F3C663]/80 bg-[#122923]/94 px-3.5 py-2 text-left text-xs font-bold text-[#FFF9EC] shadow-lg hover:bg-[#193B32]"
              >
                <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-[#E69A28] px-1.5 text-[11px] font-extrabold text-[#142620]">
                  E
                </span>
                <span className="flex flex-col leading-tight">
                  <span>{hudState.aimed.promptText}</span>
                  <span className="text-[10px] font-medium text-[#CBE3DA]">
                    {hudState.aimed.label}
                  </span>
                </span>
              </button>
            )}
          </div>
        </div>

        {/* BOTTOM ROW: Slot Bottom-Left + Quick Nearby Actions + Subtle 1-line Control Hint */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="pointer-events-auto flex flex-col gap-2">
            {slotBottomLeft}

            {/* Mobile / Touch Virtual Controls (visible on touch / narrow screens) */}
            <div className="flex items-center gap-1.5 sm:hidden">
              <button
                type="button"
                onTouchStart={() => (touchInputRef.current.turn = 1)}
                onTouchEnd={() => (touchInputRef.current.turn = 0)}
                className="rounded-lg border border-[#D8B464]/50 bg-[#122923]/90 px-3 py-2 text-xs font-bold text-[#FFF8EA]"
              >
                ↺
              </button>
              <button
                type="button"
                onTouchStart={() => (touchInputRef.current.forward = 1)}
                onTouchEnd={() => (touchInputRef.current.forward = 0)}
                className="rounded-lg border border-[#D8B464]/50 bg-[#122923]/90 px-3.5 py-2 text-xs font-bold text-[#FFF8EA]"
              >
                ↑ Đi
              </button>
              <button
                type="button"
                onTouchStart={() => (touchInputRef.current.forward = -1)}
                onTouchEnd={() => (touchInputRef.current.forward = 0)}
                className="rounded-lg border border-[#D8B464]/50 bg-[#122923]/90 px-3 py-2 text-xs font-bold text-[#FFF8EA]"
              >
                ↓
              </button>
              <button
                type="button"
                onTouchStart={() => (touchInputRef.current.turn = -1)}
                onTouchEnd={() => (touchInputRef.current.turn = 0)}
                className="rounded-lg border border-[#D8B464]/50 bg-[#122923]/90 px-3 py-2 text-xs font-bold text-[#FFF8EA]"
              >
                ↻
              </button>
            </div>
          </div>

          {/* Compact Quick-Interact Nearby Dock (max 3 nearest items so trackpad/accessible users never get stuck) */}
          <div className="pointer-events-auto flex flex-col items-end gap-1.5">
            {hudState.nearby.length > 0 && (
              <div className="hidden flex-wrap justify-end gap-1.5 md:flex">
                {hudState.nearby.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`fp-quick-${item.id}`}
                    onClick={() => triggerInteract(item)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold shadow-xs transition-colors ${
                      hudState.aimed?.id === item.id
                        ? 'border-[#F5C55C] bg-[#D98A1E] text-[#11251F]'
                        : 'border-[#D8B464]/45 bg-[#122923]/88 text-[#EAF4F0] hover:bg-[#1C3D34]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}

            {/* Flat 1-line Control Hint */}
            <div className="flex items-center gap-2 rounded-lg border border-[#D8B464]/35 bg-[#10241E]/86 px-3 py-1 text-[11px] font-medium text-[#D6EAE2]">
              <span>
                WASD / Mũi tên: Di chuyển · Kéo chuột{isPointerLocked ? ' (Đang khóa)' : ' / Nhấp đúp'}: Nhìn quanh · E: Tương tác · P: Tạm dừng
              </span>
              <button
                type="button"
                onClick={() => setShowControlsHelp((prev) => !prev)}
                aria-label="Xem hướng dẫn điều khiển"
                className="ml-1 cursor-pointer text-[#F3C663] hover:text-[#FFE39C]"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK CONTROLS HELP POPOVER */}
      {showControlsHelp && !isPaused && (
        <div className="pointer-events-auto absolute right-4 bottom-14 z-30 w-80 rounded-xl border border-[#D8B464]/60 bg-[#122923]/96 p-4 text-xs text-[#EDF5F2] shadow-xl">
          <div className="flex items-center justify-between border-b border-[#295146] pb-2">
            <span className="font-bold text-[#F6CC72]">Điều khiển góc nhìn thứ nhất</span>
            <button
              type="button"
              onClick={() => setShowControlsHelp(false)}
              className="cursor-pointer rounded p-0.5 hover:bg-[#1E443A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-[11px] leading-relaxed">
            <li>• <strong>W / A / S / D</strong> hoặc <strong>Phím mũi tên</strong>: Đi bộ tự do trong không gian 3D.</li>
            <li>• <strong>Shift</strong>: Chạy nhanh hơn khi di chuyển trên sân trường hoặc quảng trường.</li>
            <li>• <strong>Kéo chuột</strong> hoặc <strong>Nhấp đúp vào màn hình</strong>: Xoay góc nhìn 360° quanh nhân vật.</li>
            <li>• <strong>E</strong> (hoặc bấm vào nhãn ở tâm ngắm): Mở cửa, trò chuyện NPC, làm nhiệm vụ hoặc sử dụng dịch vụ.</li>
          </ul>
        </div>
      )}

      {/* PAUSE & FIRST-PERSON SETTINGS MODAL (FOV 70-85°, Reduced Motion, Graphics Quality, Audio) */}
      {isPaused && (
        <div
          data-testid="fp-pause-modal"
          className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[#0C1B17]/82 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#D8B464]/65 bg-[#132B24] p-6 text-[#FFF9EC] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#295246] pb-3">
              <div className="flex items-center gap-2">
                <Pause className="h-5 w-5 text-[#F4C459]" />
                <h2 className="text-lg font-bold tracking-wide">Tạm dừng & Cài đặt 3D</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="cursor-pointer rounded-lg p-1 text-[#C5DDD4] hover:bg-[#1E4238]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              {/* FOV Slider (70 - 85 degrees) */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#E5EFEA]">
                  <span className="flex items-center gap-1.5">
                    <Eye className="h-4 w-4 text-[#F2BD4B]" />
                    Góc nhìn Camera (FOV)
                  </span>
                  <span className="font-bold text-[#F5CB6E]">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={85}
                  step={1}
                  value={settings.fov}
                  onChange={(e) => updateSettings({ fov: Number(e.target.value) })}
                  className="mt-1.5 w-full accent-[#E89C24]"
                />
              </div>

              {/* Graphics Quality */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E5EFEA]">
                  <Sliders className="h-4 w-4 text-[#F2BD4B]" />
                  Chất lượng đồ họa
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(['LOW', 'MEDIUM', 'HIGH'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => updateSettings({ graphicsQuality: tier })}
                      className={`cursor-pointer rounded-lg border py-1.5 text-xs font-bold ${
                        settings.graphicsQuality === tier
                          ? 'border-[#F5C55C] bg-[#D98B1E] text-[#11241E]'
                          : 'border-[#2D5A4D] bg-[#18382F] text-[#DCEBE5] hover:bg-[#214B3F]'
                      }`}
                    >
                      {tier === 'LOW' ? 'Nhẹ' : tier === 'MEDIUM' ? 'Tiêu chuẩn' : 'Cao'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reduced Motion & Audio toggles */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => updateSettings({ reducedMotion: !settings.reducedMotion })}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                    settings.reducedMotion
                      ? 'border-[#F5C55C] bg-[#244E41] text-[#FFE8AA]'
                      : 'border-[#2D5A4D] bg-[#18382F] text-[#DCEBE5]'
                  }`}
                >
                  Giảm lắc bước chân: {settings.reducedMotion ? 'BẬT' : 'TẮT'}
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ audioMuted: !settings.audioMuted })}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#2D5A4D] bg-[#18382F] px-3 py-2 text-xs font-semibold text-[#DCEBE5] hover:bg-[#214B3F]"
                >
                  {settings.audioMuted ? <VolumeX className="h-4 w-4 text-[#F59E0B]" /> : <Volume2 className="h-4 w-4 text-[#34D399]" />}
                  <span>{settings.audioMuted ? 'Âm thanh: TẮT' : 'Âm thanh: BẬT'}</span>
                </button>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              {onExitToMap && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPaused(false);
                    onExitToMap();
                  }}
                  className="cursor-pointer rounded-xl border border-[#346456] bg-[#193A30] px-4 py-2 text-xs font-bold text-[#E6F1EC] hover:bg-[#234E41]"
                >
                  Về Bản đồ Huế
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#E59822] px-5 py-2 text-xs font-extrabold text-[#122620] hover:bg-[#F1A936]"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Tiếp tục khám phá</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
