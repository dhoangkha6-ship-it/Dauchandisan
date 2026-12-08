import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  addBalancedDaylightRig,
  createContactShadowTexture,
  createThreeRuntime,
  scheduleNextFrame,
} from '../../../engine/three/threeRuntime';
import type { Artifact3DProfile } from './artifactCatalog';

export type ArtifactCameraPreset = 'FRONT' | 'BACK' | 'SIDE' | 'TOP';

interface Artifact3DViewportProps {
  profile: Artifact3DProfile;
  cameraPreset: ArtifactCameraPreset;
  zoomLevel: number;
  resetSignal: number;
  reducedMotion?: boolean;
}

function buildSculptedArtifactGroup(profile: Artifact3DProfile): THREE.Group {
  const group = new THREE.Group();

  if (profile === 'CUU_DINH_CAULDRON') {
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0x5c4a35,
      metalness: 0.62,
      roughness: 0.36,
    });
    const patinaGoldMat = new THREE.MeshStandardMaterial({
      color: 0xb68d40,
      metalness: 0.58,
      roughness: 0.42,
    });

    // Smooth Lathe body of the royal bronze cauldron (zero primitive blocks!)
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.01, 0.52),
      new THREE.Vector2(0.45, 0.56),
      new THREE.Vector2(0.76, 0.78),
      new THREE.Vector2(0.92, 1.18),
      new THREE.Vector2(0.86, 1.56),
      new THREE.Vector2(0.74, 1.72),
      new THREE.Vector2(0.84, 1.84),
      new THREE.Vector2(0.72, 1.88),
    ];
    const bodyGeo = new THREE.LatheGeometry(pts, 36);
    const bodyMesh = new THREE.Mesh(bodyGeo, bronzeMat);
    bodyMesh.castShadow = true;
    group.add(bodyMesh);

    // Decorative embossed bronze collar bands
    for (const y of [1.02, 1.44]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.032, 12, 36), patinaGoldMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      group.add(band);
    }

    // Two arched royal cauldron handles (ears)
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.055, 12, 24, Math.PI * 1.15),
        bronzeMat,
      );
      ear.position.set(side * 0.78, 1.88, 0);
      ear.rotation.z = side * -0.18;
      group.add(ear);
    }

    // Three curved tripod legs
    for (let i = 0; i < 3; i += 1) {
      const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.68, 14), bronzeMat);
      leg.position.set(Math.cos(ang) * 0.56, 0.34, Math.sin(ang) * 0.56);
      leg.rotation.z = -Math.cos(ang) * 0.14;
      leg.rotation.x = Math.sin(ang) * 0.14;
      group.add(leg);
    }
  } else if (profile === 'CERAMIC_JAR') {
    const clayMat = new THREE.MeshStandardMaterial({
      color: 0xb77752,
      roughness: 0.78,
      metalness: 0.04,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x8f5538,
      roughness: 0.72,
      metalness: 0.05,
    });

    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.01, 0.06),
      new THREE.Vector2(0.42, 0.1),
      new THREE.Vector2(0.76, 0.45),
      new THREE.Vector2(0.88, 0.96),
      new THREE.Vector2(0.76, 1.48),
      new THREE.Vector2(0.56, 1.72),
      new THREE.Vector2(0.68, 1.86),
      new THREE.Vector2(0.62, 1.9),
      new THREE.Vector2(0.5, 1.72),
    ];
    const jar = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), clayMat);
    jar.castShadow = true;
    group.add(jar);

    for (const y of [0.85, 1.15, 1.42]) {
      const cordMark = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.014, 8, 36), rimMat);
      cordMark.rotation.x = Math.PI / 2;
      cordMark.position.y = y;
      group.add(cordMark);
    }
  } else if (profile === 'COURT_DRUM') {
    const redLacquer = new THREE.MeshStandardMaterial({
      color: 0x9c2824,
      roughness: 0.36,
      metalness: 0.14,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf0deb7,
      roughness: 0.7,
      metalness: 0.02,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe6b53c,
      roughness: 0.32,
      metalness: 0.65,
    });

    // Barrel-curved drum shell via LatheGeometry
    const barrelPts: THREE.Vector2[] = [
      new THREE.Vector2(0.68, -0.52),
      new THREE.Vector2(0.82, -0.25),
      new THREE.Vector2(0.88, 0),
      new THREE.Vector2(0.82, 0.25),
      new THREE.Vector2(0.68, 0.52),
    ];
    const barrel = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, 36), redLacquer);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.y = 1.05;
    group.add(barrel);

    // Drumheads
    for (const side of [-1, 1]) {
      const head = new THREE.Mesh(new THREE.CircleGeometry(0.68, 32), skinMat);
      head.position.set(0, 1.05, side * 0.53);
      if (side < 0) head.rotation.y = Math.PI;
      group.add(head);

      const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.032, 10, 32), goldMat);
      brassRing.position.set(0, 1.05, side * 0.52);
      group.add(brassRing);
    }

    // Wooden carved cradle stand
    const standLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 12), redLacquer);
    standLeft.position.set(-0.66, 0.45, 0);
    standLeft.rotation.z = 0.22;
    group.add(standLeft);

    const standRight = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 12), redLacquer);
    standRight.position.set(0.66, 0.45, 0);
    standRight.rotation.z = -0.22;
    group.add(standRight);
  } else {
    // CARVED_RELIEF — Imperial Ceramic Mosaic Medallion Plaque
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xd9cdb6,
      roughness: 0.72,
      metalness: 0.05,
    });
    const goldRelief = new THREE.MeshStandardMaterial({
      color: 0xe2b243,
      roughness: 0.34,
      metalness: 0.52,
    });
    const jadeMosaic = new THREE.MeshStandardMaterial({
      color: 0x2c8b78,
      roughness: 0.28,
      metalness: 0.18,
    });

    const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 0.18, 36), stoneMat);
    medallion.rotation.x = Math.PI / 2;
    medallion.position.y = 1.08;
    group.add(medallion);

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.06, 14, 36), goldRelief);
    outerRing.position.set(0, 1.08, 0.1);
    group.add(outerRing);

    const innerScroll = new THREE.Mesh(new THREE.TorusKnotGeometry(0.36, 0.07, 64, 12, 2, 3), jadeMosaic);
    innerScroll.position.set(0, 1.08, 0.13);
    innerScroll.scale.set(1, 1, 0.42);
    group.add(innerScroll);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.74, 0.2, 24), stoneMat);
    plinth.position.y = 0.1;
    group.add(plinth);
  }

  return group;
}

const PRESET_ANGLES: Record<ArtifactCameraPreset, { yaw: number; pitch: number }> = {
  FRONT: { yaw: 0.25, pitch: 0.28 },
  BACK: { yaw: Math.PI + 0.2, pitch: 0.28 },
  SIDE: { yaw: Math.PI / 2, pitch: 0.24 },
  TOP: { yaw: 0.2, pitch: 1.15 },
};

/**
 * Lazy-loaded Three.js 3D Artifact Inspection Viewport.
 * ONLY mounts when a student explicitly opens the Heritage Artifact Viewer in 3D mode.
 */
export default function Artifact3DViewport({
  profile,
  cameraPreset,
  zoomLevel,
  resetSignal,
  reducedMotion = false,
}: Artifact3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    yaw: PRESET_ANGLES.FRONT.yaw,
    pitch: PRESET_ANGLES.FRONT.pitch,
    targetYaw: PRESET_ANGLES.FRONT.yaw,
    targetPitch: PRESET_ANGLES.FRONT.pitch,
    distance: 4.1,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const preset = PRESET_ANGLES[cameraPreset];
    stateRef.current.targetYaw = preset.yaw;
    stateRef.current.targetPitch = preset.pitch;
  }, [cameraPreset, resetSignal]);

  useEffect(() => {
    stateRef.current.distance = Math.max(2.4, Math.min(6.2, 4.4 - (zoomLevel - 1) * 1.1));
  }, [zoomLevel]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const runtime = createThreeRuntime({
      container,
      background: 0xfbf4e4,
      exposure: 1.08,
      shadows: false,
    });

    const w = Math.max(container.clientWidth || 560, 1);
    const h = Math.max(container.clientHeight || 420, 1);
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);

    addBalancedDaylightRig(runtime.scene, {
      sunPosition: [4.5, 6.5, 5.2],
      sunIntensity: 1.85,
      hemiIntensity: 1.25,
      castShadow: false,
    });

    // Warm museum turntable pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.28, 1.38, 0.16, 40),
      new THREE.MeshStandardMaterial({ color: 0xebd9b5, roughness: 0.72, metalness: 0.08 }),
    );
    pedestal.position.y = -0.08;
    runtime.scene.add(pedestal);

    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.1),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.01;
    runtime.scene.add(shadowPlane);

    const artifact = buildSculptedArtifactGroup(profile);
    runtime.scene.add(artifact);

    const dom = runtime.renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      stateRef.current.dragging = true;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!stateRef.current.dragging) return;
      const dx = e.clientX - stateRef.current.lastX;
      const dy = e.clientY - stateRef.current.lastY;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
      stateRef.current.targetYaw -= dx * 0.01;
      stateRef.current.targetPitch = Math.max(
        0.05,
        Math.min(1.28, stateRef.current.targetPitch + dy * 0.008),
      );
    };
    const onPointerUp = () => {
      stateRef.current.dragging = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        const cw = Math.max(container.clientWidth || 320, 1);
        const ch = Math.max(container.clientHeight || 240, 1);
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        runtime.renderer.setSize(cw, ch, false);
      });
      ro.observe(container);
    }

    let disposed = false;
    let cancelNext: (() => void) | null = null;
    let lastTs = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!stateRef.current.dragging && !reducedMotion) {
        stateRef.current.targetYaw += dt * 0.22;
      }

      stateRef.current.yaw = THREE.MathUtils.damp(stateRef.current.yaw, stateRef.current.targetYaw, 8, dt);
      stateRef.current.pitch = THREE.MathUtils.damp(stateRef.current.pitch, stateRef.current.targetPitch, 8, dt);

      const r = stateRef.current.distance;
      const { yaw, pitch } = stateRef.current;
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * r,
        1.05 + Math.sin(pitch) * r,
        Math.cos(yaw) * Math.cos(pitch) * r,
      );
      camera.lookAt(0, 1.0, 0);

      runtime.renderer.render(runtime.scene, camera);
      cancelNext = scheduleNextFrame(runtime, tick, 80);
    };

    tick();

    return () => {
      disposed = true;
      cancelNext?.();
      ro?.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      runtime.dispose();
    };
  }, [profile, reducedMotion]);

  return (
    <div
      ref={mountRef}
      data-testid="artifact-3d-viewport"
      className="h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
}
