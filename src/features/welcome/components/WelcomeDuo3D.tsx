import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CharacterRig3D } from '../../../engine/three/CharacterRig3D';
import {
  addBalancedDaylightRig,
  createThreeRuntime,
  disposeSceneResources,
  scheduleNextFrame,
} from '../../../engine/three/threeRuntime';

interface WelcomeDuo3DProps {
  reducedMotion?: boolean;
  className?: string;
}

/**
 * Single shared WebGL canvas rendering the boy & girl 3D game characters on the Homepage
 * (Module 11 Section 14.3): natural blinking, breathing, subtle head turn, and periodic wave.
 */
export function WelcomeDuo3D({ reducedMotion = false, className = '' }: WelcomeDuo3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const runtime = createThreeRuntime(container, { alpha: true, antialias: true });
    const { renderer, scene, dispose: disposeRuntime } = runtime;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);
    camera.position.set(0, 1.32, 4.15);
    camera.lookAt(0, 1.02, 0);

    addBalancedDaylightRig(scene, {
      sunPosition: [4.2, 6.5, 4.6],
      sunIntensity: 1.55,
      hemiIntensity: 1.05,
      castShadow: false,
    });

    const boy = new CharacterRig3D(
      {
        gender: 'MALE',
        skinToneId: 'skin_natural',
        hairColorId: 'hair_chestnut',
        faceId: 'face_cheerful',
        outfitId: 'uniform_default',
        accessoryIds: ['acc_backpack', 'acc_camera'],
      },
      { includeShadow: true },
    );
    boy.root.position.set(-0.62, 0, 0.08);
    boy.root.rotation.y = 0.24;
    boy.setState('IDLE');

    const girl = new CharacterRig3D(
      {
        gender: 'FEMALE',
        skinToneId: 'skin_bright',
        hairColorId: 'hair_dark_espresso',
        faceId: 'face_cheerful',
        outfitId: 'outfit_ao_dai_white',
        accessoryIds: ['acc_hair_ribbon', 'acc_crossbody_bag'],
      },
      { includeShadow: true },
    );
    girl.root.position.set(0.62, 0, -0.05);
    girl.root.rotation.y = -0.22;
    girl.setState('WAVE');

    scene.add(boy.root, girl.root);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 200);
      const h = Math.max(container.clientHeight, 180);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    resizeObserver.observe(container);

    let cancelled = false;
    let cancelFrame = () => {};
    let lastTs = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      elapsed += dt;

      // Alternate gentle friendly wave every ~5.5 seconds
      const cycle = elapsed % 11;
      if (reducedMotionRef.current) {
        boy.setState('IDLE');
        girl.setState('IDLE');
      } else if (cycle < 3.0) {
        girl.setState('WAVE');
        boy.setState('IDLE');
      } else if (cycle > 5.5 && cycle < 8.5) {
        girl.setState('IDLE');
        boy.setState('WAVE');
      } else {
        girl.setState('IDLE');
        boy.setState('IDLE');
      }

      boy.update(dt, 0, reducedMotionRef.current);
      girl.update(dt, 0, reducedMotionRef.current);
      renderer.render(scene, camera);

      cancelFrame = scheduleNextFrame(
        runtime,
        () => {
          if (!cancelled) tick(performance.now());
        },
        20,
      );
    };

    // Immediate first frame so above-the-fold capture always shows both characters
    boy.update(0.016, 0, reducedMotionRef.current);
    girl.update(0.016, 0, reducedMotionRef.current);
    renderer.render(scene, camera);
    cancelFrame = scheduleNextFrame(
      runtime,
      () => {
        if (!cancelled) tick(performance.now());
      },
      20,
    );

    return () => {
      cancelled = true;
      cancelFrame();
      resizeObserver.disconnect();
      disposeSceneResources(scene);
      disposeRuntime();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="welcome-duo-3d"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
