import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  CharacterRig3D,
  type CharacterRig3DAppearance,
  type Rig3DAnimationState,
} from '../../../engine/three/CharacterRig3D';
import {
  addBalancedDaylightRig,
  createThreeRuntime,
  disposeSceneResources,
  scheduleNextFrame,
} from '../../../engine/three/threeRuntime';

export interface Character3DCanvasProps {
  appearance: CharacterRig3DAppearance;
  animationState?: Rig3DAnimationState;
  /** Initial or externally controlled yaw rotation in radians */
  yaw?: number;
  /** Notify parent when user drags to rotate */
  onYawChange?: (yaw: number) => void;
  /** Allow horizontal 360° pointer drag rotation */
  interactiveRotate?: boolean;
  /** Subtle pedestal ring beneath feet (great for fitting studio) */
  showPedestal?: boolean;
  /** Camera framing preset */
  framing?: 'full' | 'bust';
  reducedMotion?: boolean;
  className?: string;
}

/**
 * Reusable Stylized 3D Character Viewport built on the unified CharacterRig3D engine.
 * Supports 360° pointer drag rotation, smooth turntable damping, SwiftShader pacing,
 * and complete GPU disposal on unmount.
 */
export function Character3DCanvas({
  appearance,
  animationState = 'IDLE',
  yaw = 0.24,
  onYawChange,
  interactiveRotate = false,
  showPedestal = false,
  framing = 'full',
  reducedMotion = false,
  className = '',
}: Character3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CharacterRig3D | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);
  const targetYawRef = useRef<number>(yaw);
  const currentYawRef = useRef<number>(yaw);
  const draggingRef = useRef<boolean>(false);
  const lastClientXRef = useRef<number>(0);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const onYawChangeRef = useRef(onYawChange);

  useEffect(() => {
    targetYawRef.current = yaw;
  }, [yaw]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onYawChangeRef.current = onYawChange;
  }, [onYawChange]);

  // Serialize appearance for stable live updates without recreating WebGL context
  const appearanceKey = JSON.stringify({
    gender: appearance.gender,
    skinToneId: appearance.skinToneId ?? 'skin_natural',
    hairColorId: appearance.hairColorId ?? 'hair_chestnut',
    faceId: appearance.faceId ?? 'face_cheerful',
    outfitId: appearance.outfitId ?? 'uniform_default',
    accessoryIds: [...(appearance.accessoryIds ?? [])].sort(),
    roleArchetype: appearance.roleArchetype ?? 'STUDENT',
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const runtime = createThreeRuntime(container, { alpha: true, antialias: true });
    const { renderer, scene, dispose: disposeRuntime } = runtime;

    const width = Math.max(container.clientWidth, 180);
    const height = Math.max(container.clientHeight, 220);

    const camera = new THREE.PerspectiveCamera(
      framing === 'bust' ? 30 : 34,
      width / height,
      0.1,
      40,
    );
    if (framing === 'bust') {
      camera.position.set(0, 1.44, 1.95);
      camera.lookAt(0, 1.36, 0);
    } else {
      camera.position.set(0, 1.24, 3.35);
      camera.lookAt(0, 0.96, 0);
    }

    addBalancedDaylightRig(scene, {
      sunPosition: [3.5, 6.2, 4.4],
      sunIntensity: 1.55,
      hemiIntensity: 1.0,
      castShadow: !runtime.isSoftware,
    });

    // Optional studio pedestal
    if (showPedestal) {
      const pedestalGroup = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.76, 0.09, 32),
        new THREE.MeshStandardMaterial({ color: 0xe9d7b3, roughness: 0.72, metalness: 0.08 }),
      );
      base.position.y = -0.045;
      base.receiveShadow = true;
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.018, 8, 36),
        new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.36, metalness: 0.58 }),
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.002;
      pedestalGroup.add(base, rim);
      scene.add(pedestalGroup);
    }

    const rig = new CharacterRig3D(appearance, { includeShadow: framing === 'full' });
    rig.setState(animationState);
    rig.root.rotation.y = currentYawRef.current;
    scene.add(rig.root);
    rigRef.current = rig;

    const renderNow = () => {
      rig.root.rotation.y = currentYawRef.current;
      rig.update(0.016, rig.getState() === 'WALK' ? 2.6 : 0, reducedMotionRef.current);
      renderer.render(scene, camera);
    };
    renderNowRef.current = renderNow;

    const handleResize = () => {
      const w = Math.max(container.clientWidth, 120);
      const h = Math.max(container.clientHeight, 120);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderNow();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let cancelled = false;
    let cancelFrame = () => {};
    let lastTs = performance.now();

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      currentYawRef.current = THREE.MathUtils.damp(
        currentYawRef.current,
        targetYawRef.current,
        10,
        dt,
      );
      rig.root.rotation.y = currentYawRef.current;
      rig.update(dt, rig.getState() === 'WALK' ? 2.6 : 0, reducedMotionRef.current);

      renderer.render(scene, camera);

      cancelFrame = scheduleNextFrame(
        runtime,
        () => {
          if (!cancelled) tick(performance.now());
        },
        24,
      );
    };

    // Initial synchronous draw so screenshots & immediate renders are crisp
    renderNow();
    cancelFrame = scheduleNextFrame(
      runtime,
      () => {
        if (!cancelled) tick(performance.now());
      },
      24,
    );

    return () => {
      cancelled = true;
      cancelFrame();
      resizeObserver.disconnect();
      renderNowRef.current = null;
      rigRef.current = null;
      disposeSceneResources(scene);
      disposeRuntime();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [framing, showPedestal]);

  // Live update appearance without destroying WebGL context
  useEffect(() => {
    if (!rigRef.current) return;
    rigRef.current.rebuildAppearance(appearance);
    renderNowRef.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appearanceKey]);

  // Live update animation state
  useEffect(() => {
    if (!rigRef.current) return;
    rigRef.current.setState(animationState);
    renderNowRef.current?.();
  }, [animationState]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveRotate) return;
    draggingRef.current = true;
    lastClientXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveRotate || !draggingRef.current) return;
    const dx = e.clientX - lastClientXRef.current;
    lastClientXRef.current = e.clientX;
    targetYawRef.current += dx * 0.013;
    onYawChangeRef.current?.(targetYawRef.current);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid="character-3d-canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative h-full w-full overflow-hidden select-none ${
        interactiveRotate ? 'cursor-grab active:cursor-grabbing touch-none' : ''
      } ${className}`}
    />
  );
}
