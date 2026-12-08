import * as THREE from 'three';
import {
  addBalancedDaylightRig,
  createSunlitSkyDome,
  createThreeRuntime,
  scheduleNextFrame,
  type ThreeRuntimeContext,
} from '../../../../engine/three/threeRuntime';
import {
  buildHue03ImperialCityWorld,
  buildStylized3DActor,
  type BuiltHotspotMarker,
} from './hue03ArchitecturalBuilder';
import {
  clampHue033DPosition,
  clampHue03CameraPosition,
  evaluateHue03CinematicPose,
  HUE03_HOTSPOTS_3D,
  HUE03_INSPECT_PRESETS,
  HUE03_PLAYER_SPAWN_3D,
  type Hue03CameraKeyframe,
  type Hue03CameraMode,
  type Hue03Hotspot3D,
  type Hue03InspectTargetId,
} from './hue03ReferenceManifest';

export interface Hue03CinematicStatus {
  active: boolean;
  sceneIndex: number;
  totalScenes: number;
  scene: Hue03CameraKeyframe;
  progress: number;
}

export interface Hue03EngineCallbacks {
  onCinematicChange?: (status: Hue03CinematicStatus) => void;
  onNearestHotspotChange?: (hotspot: Hue03Hotspot3D | null) => void;
  onHotspotActivated?: (hotspot: Hue03Hotspot3D) => void;
  onCameraModeChange?: (mode: Hue03CameraMode) => void;
}

export interface Hue03EngineOptions {
  container: HTMLElement;
  reducedMotion: boolean;
  startWithCinematic: boolean;
  shortRevisitCinematic?: boolean;
  playerColors?: {
    shirtColor?: number;
    pantsColor?: number;
    skinColor?: number;
    hairColor?: number;
  };
  callbacks?: Hue03EngineCallbacks;
}

/**
 * Real-time Three.js 3D Architectural Reconstruction Engine for Station HUE-03 (Đại Nội Huế).
 * - Multi-part Ngọ Môn & Lầu Ngũ Phụng with curved yellow/green tiled roofs, moat, bridges & Điện Thái Hòa.
 * - Real 3D XYZ 6-scene arrival cinematic (skippable, short on revisit).
 * - Smooth damped Third-Person Follow, Free Orbit, and Architectural Inspection cameras.
 * - Software-WebGL safe via `createThreeRuntime` + `scheduleNextFrame` pacing.
 */
export class Hue03ImperialCity3DEngine {
  private runtime: ThreeRuntimeContext;
  private camera: THREE.PerspectiveCamera;
  private resizeObserver: ResizeObserver | null = null;
  private cancelNextFrame: (() => void) | null = null;
  private disposed = false;

  private groundPickMeshes: THREE.Object3D[] = [];
  private hotspotMarkers: BuiltHotspotMarker[] = [];
  private waterTexture: THREE.CanvasTexture;

  // Player & NPC state
  private playerActor: ReturnType<typeof buildStylized3DActor>;
  private guideActor: ReturnType<typeof buildStylized3DActor>;
  private visitorActors: Array<{
    actor: ReturnType<typeof buildStylized3DActor>;
    baseX: number;
    baseZ: number;
    ampX: number;
    ampZ: number;
    phase: number;
  }> = [];

  private playerPos = { x: HUE03_PLAYER_SPAWN_3D.x, z: HUE03_PLAYER_SPAWN_3D.z };
  private playerYaw = Math.PI; // Facing North (-Z) toward Ngọ Môn
  private walkTarget: { x: number; z: number } | null = null;
  private isWalking = false;

  // Input state
  private keys = new Set<string>();
  private inputLocked = false;
  private reducedMotion: boolean;
  private completedMissions = new Set<string>();
  private nearestHotspotId: string | null = null;

  // Camera & Cinematic state
  private cinematicActive: boolean;
  private shortRevisit: boolean;
  private cinematicElapsed = 0;
  private lastReportedSceneIdx = -1;
  private cameraMode: Hue03CameraMode = 'THIRD_PERSON';
  private inspectTarget: Hue03InspectTargetId = 'LAU_NGU_PHUNG';
  private orbitYaw = 0; // 0 = behind player looking North (-Z)
  private orbitPitch = 0.42;
  private followDistance = 12.2;
  private orbitDistance = 28.0;
  private orbitCenter = new THREE.Vector3(0, 5.5, 1.5);
  private currentLookAt = new THREE.Vector3(0, 4.5, 0);

  // Pointer drag / click picking state
  private pointerDown = false;
  private dragMoved = false;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  private callbacks: Hue03EngineCallbacks;
  private lastFrameTs = 0;
  private elapsedSec = 0;

  // Bound event listeners for guaranteed cleanup
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onWheelBound: (e: WheelEvent) => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;

  constructor(options: Hue03EngineOptions) {
    this.reducedMotion = options.reducedMotion;
    this.cinematicActive = options.startWithCinematic && !options.reducedMotion;
    this.shortRevisit = Boolean(options.shortRevisitCinematic);
    this.callbacks = options.callbacks ?? {};

    // Initialize calibrated daylight Three.js runtime (handles software WebGL safely)
    this.runtime = createThreeRuntime({
      container: options.container,
      background: 0xd4eefc,
      fogColor: 0xe4f3fb,
      fogNear: 92,
      fogFar: 225,
      exposure: 1.1,
      shadows: true,
    });

    const w = Math.max(options.container.clientWidth || 960, 1);
    const h = Math.max(options.container.clientHeight || 540, 1);
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.25, 280);

    // Bright Hue morning sky dome + warm directional sunlight + cool sky fill
    const skyDome = createSunlitSkyDome(170);
    this.runtime.scene.add(skyDome);
    addBalancedDaylightRig(this.runtime.scene, {
      sunPosition: [36, 46, 30],
      shadowBounds: 54,
      sunIntensity: 2.15,
      hemiIntensity: 1.32,
      castShadow: !this.runtime.isSoftwareGl,
      shadowMapSize: 2048,
    });

    // Build authentic multi-part Imperial City 3D architecture
    const world = buildHue03ImperialCityWorld(this.runtime.maxAnisotropy);
    this.runtime.scene.add(world.root);
    this.groundPickMeshes = world.groundPickMeshes;
    this.hotspotMarkers = world.hotspotMarkers;
    this.waterTexture = world.waterTexture;

    // Grounded 3D Player Explorer
    this.playerActor = buildStylized3DActor({
      shirtColor: options.playerColors?.shirtColor ?? 0xf9fafb,
      pantsColor: options.playerColors?.pantsColor ?? 0x1e3a5f,
      skinColor: options.playerColors?.skinColor ?? 0xf2c8a4,
      hairColor: options.playerColors?.hairColor ?? 0x2b1e17,
      trimColor: 0xf37021,
      scale: 1.02,
    });
    this.playerActor.group.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.playerActor.group.rotation.y = this.playerYaw;
    this.runtime.scene.add(this.playerActor.group);

    // Grounded 3D Heritage Guide NPC (Ao Dai red/gold welcoming students on South Plaza)
    const guideSpot = HUE03_HOTSPOTS_3D.find((z) => z.isGuide)!;
    this.guideActor = buildStylized3DActor({
      shirtColor: 0x9c2824,
      pantsColor: 0xfff8e8,
      trimColor: 0xf5bf53,
      isGuide: true,
      scale: 1.08,
    });
    this.guideActor.group.position.set(guideSpot.position.x, 0, guideSpot.position.z);
    this.guideActor.group.rotation.y = -0.3;
    this.runtime.scene.add(this.guideActor.group);

    // Living Imperial Courtyard Visitors (strolling students & cultural curators)
    const visitorSpecs = [
      { baseX: -6.5, baseZ: 28.5, ampX: 3.2, ampZ: 1.4, shirt: 0x28584c, pants: 0x22303c, phase: 0.4 },
      { baseX: 7.2, baseZ: -6.8, ampX: 2.8, ampZ: 1.0, shirt: 0xffffff, pants: 0x1e3a5f, phase: 2.1 },
      { baseX: -7.5, baseZ: -25.5, ampX: 3.0, ampZ: 1.5, shirt: 0x8f3a22, pants: 0x2b2520, phase: 4.0 },
    ];
    for (const vs of visitorSpecs) {
      const actor = buildStylized3DActor({
        shirtColor: vs.shirt,
        pantsColor: vs.pants,
        trimColor: 0xe6b53c,
        scale: 0.96,
      });
      actor.group.position.set(vs.baseX, 0, vs.baseZ);
      this.runtime.scene.add(actor.group);
      this.visitorActors.push({
        actor,
        baseX: vs.baseX,
        baseZ: vs.baseZ,
        ampX: vs.ampX,
        ampZ: vs.ampZ,
        phase: vs.phase,
      });
    }

    // Set initial camera pose immediately so first painted frame is crisp & dramatic
    if (this.cinematicActive) {
      const initial = evaluateHue03CinematicPose(0, this.shortRevisit);
      this.camera.position.set(initial.position.x, initial.position.y, initial.position.z);
      this.currentLookAt.set(initial.target.x, initial.target.y, initial.target.z);
      this.camera.fov = initial.fov;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(this.currentLookAt);
      this.emitCinematicStatus(initial);
    } else {
      this.snapToThirdPerson();
    }

    // Attach DOM input listeners directly on renderer canvas
    const dom = this.runtime.renderer.domElement;
    this.onPointerDownBound = (e) => this.handlePointerDown(e);
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerUpBound = (e) => this.handlePointerUp(e);
    this.onWheelBound = (e) => this.handleWheel(e);
    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onKeyUpBound = (e) => this.handleKeyUp(e);

    dom.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    dom.addEventListener('wheel', this.onWheelBound, { passive: false });
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);

    // ResizeObserver for crisp aspect ratio
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(options.container);
    }

    // Start software-WebGL safe render loop
    this.lastFrameTs = performance.now();
    this.tick();
  }

  public setCompletedMissions(missionIds: ReadonlySet<string>): void {
    this.completedMissions = new Set(missionIds);
    for (const marker of this.hotspotMarkers) {
      if (!marker.zone.missionId) continue;
      const done = this.completedMissions.has(marker.zone.missionId);
      const color = new THREE.Color(done ? '#15803d' : marker.zone.accentColor);
      (marker.ringMesh.material as THREE.MeshBasicMaterial).color.copy(color);
      const beaconMat = marker.beaconMesh.material as THREE.MeshStandardMaterial;
      beaconMat.color.copy(color);
      beaconMat.emissive.copy(color);
    }
  }

  public setInputLocked(locked: boolean): void {
    this.inputLocked = locked;
    if (locked) {
      this.keys.clear();
    }
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced && this.cinematicActive) {
      this.skipCinematic();
    }
  }

  public skipCinematic(): void {
    if (!this.cinematicActive) return;
    this.cinematicActive = false;
    this.snapToThirdPerson();
    const last = evaluateHue03CinematicPose(999, false);
    this.callbacks.onCinematicChange?.({
      active: false,
      sceneIndex: last.sceneIndex,
      totalScenes: 6,
      scene: last.scene,
      progress: 1,
    });
  }

  public replayCinematic(shortMode = false): void {
    this.shortRevisit = shortMode;
    this.cinematicElapsed = 0;
    this.lastReportedSceneIdx = -1;
    this.cinematicActive = true;
    const pose = evaluateHue03CinematicPose(0, shortMode);
    this.emitCinematicStatus(pose);
  }

  public setCameraMode(mode: Hue03CameraMode): void {
    if (this.cinematicActive) {
      this.skipCinematic();
    }
    this.cameraMode = mode;
    if (mode === 'ORBIT') {
      this.orbitCenter.set(0, 6.2, 1.5);
      this.orbitPitch = 0.42;
      this.orbitDistance = 28;
    }
    this.callbacks.onCameraModeChange?.(mode);
  }

  public inspectLandmark(targetId: Hue03InspectTargetId): void {
    if (this.cinematicActive) {
      this.skipCinematic();
    }
    this.inspectTarget = targetId;
    this.cameraMode = 'INSPECT';
    const preset = HUE03_INSPECT_PRESETS.find((p) => p.id === targetId);
    if (preset) {
      // If switching across the Ngọ Môn bastion (South Z > 0 <-> North Z < 0),
      // transition cleanly onto the target side so the camera never clips through stone walls.
      const crossesBastion =
        (this.camera.position.z > 0 && preset.position.z < 0) ||
        (this.camera.position.z < 0 && preset.position.z > 0);
      if (crossesBastion || this.reducedMotion) {
        this.camera.position.set(preset.position.x, preset.position.y, preset.position.z);
        this.currentLookAt.set(preset.target.x, preset.target.y, preset.target.z);
        this.camera.fov = preset.fov;
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(this.currentLookAt);
      }
    }
    this.callbacks.onCameraModeChange?.('INSPECT');
  }

  public adjustZoom(delta: number): void {
    if (this.cameraMode === 'ORBIT') {
      this.orbitDistance = Math.max(12, Math.min(46, this.orbitDistance + delta * 3));
    } else {
      this.followDistance = Math.max(7.2, Math.min(22, this.followDistance + delta * 1.8));
    }
  }

  public walkToHotspot(zoneId: string): void {
    const hotspot = HUE03_HOTSPOTS_3D.find((h) => h.zoneId === zoneId);
    if (!hotspot) return;
    if (this.cinematicActive) this.skipCinematic();
    this.cameraMode = 'THIRD_PERSON';
    this.callbacks.onCameraModeChange?.('THIRD_PERSON');
    this.walkTarget = { x: hotspot.interactPoint.x, z: hotspot.interactPoint.z };
  }

  public triggerNearestInteraction(): boolean {
    if (!this.nearestHotspotId) return false;
    const hotspot = HUE03_HOTSPOTS_3D.find((h) => h.zoneId === this.nearestHotspotId);
    if (!hotspot) return false;
    this.callbacks.onHotspotActivated?.(hotspot);
    return true;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.cancelNextFrame?.();
    this.resizeObserver?.disconnect();

    const dom = this.runtime.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    dom.removeEventListener('wheel', this.onWheelBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);

    this.runtime.dispose();
  }

  private handleResize(): void {
    const parent = this.runtime.renderer.domElement.parentElement;
    if (!parent) return;
    const w = Math.max(parent.clientWidth || 320, 1);
    const h = Math.max(parent.clientHeight || 240, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.runtime.renderer.setSize(w, h, false);
  }

  private snapToThirdPerson(): void {
    this.cameraMode = 'THIRD_PERSON';
    this.orbitYaw = 0;
    this.followDistance = 12.2;
    const targetPos = clampHue03CameraPosition({
      x: this.playerPos.x,
      y: 6.4,
      z: this.playerPos.z + this.followDistance,
    });
    this.camera.position.set(targetPos.x, targetPos.y, targetPos.z);
    this.currentLookAt.set(this.playerPos.x, 2.5, this.playerPos.z - 5.5);
    this.camera.fov = 48;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.currentLookAt);
  }

  private emitCinematicStatus(evalResult: ReturnType<typeof evaluateHue03CinematicPose>): void {
    this.callbacks.onCinematicChange?.({
      active: !evalResult.finished,
      sceneIndex: evalResult.sceneIndex,
      totalScenes: 6,
      scene: evalResult.scene,
      progress: evalResult.progress,
    });
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.inputLocked || this.cinematicActive) return;
    this.pointerDown = true;
    this.dragMoved = false;
    this.pointerStartX = e.clientX;
    this.pointerStartY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.pointerDown || this.inputLocked || this.cinematicActive) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (Math.hypot(e.clientX - this.pointerStartX, e.clientY - this.pointerStartY) > 6) {
      this.dragMoved = true;
    }

    if (this.dragMoved) {
      this.orbitYaw -= dx * 0.0065;
      if (this.cameraMode === 'ORBIT') {
        this.orbitPitch = Math.max(0.16, Math.min(1.15, this.orbitPitch + dy * 0.005));
      }
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.pointerDown) return;
    const wasClick = !this.dragMoved;
    this.pointerDown = false;
    if (!wasClick || this.inputLocked || this.cinematicActive) return;
    this.performRaycastClick(e.clientX, e.clientY);
  }

  private handleWheel(e: WheelEvent): void {
    if (this.inputLocked || this.cinematicActive) return;
    e.preventDefault();
    this.adjustZoom(e.deltaY > 0 ? 1 : -1);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.inputLocked) return;
    const code = e.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'KeyQ' ||
      code === 'KeyE'
    ) {
      this.keys.add(code);
      if (this.cinematicActive) this.skipCinematic();
      this.walkTarget = null;
    } else if ((code === 'Enter' || code === 'Space') && !this.cinematicActive) {
      this.triggerNearestInteraction();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private performRaycastClick(clientX: number, clientY: number): void {
    const rect = this.runtime.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    // 1. Check 3D hotspot beacons/kiosks first
    const hitMeshes = this.hotspotMarkers.map((m) => m.hitMesh);
    const markerHits = this.raycaster.intersectObjects(hitMeshes, false);
    if (markerHits.length > 0) {
      const zoneId = markerHits[0].object.userData?.zoneId as string | undefined;
      const zone = HUE03_HOTSPOTS_3D.find((h) => h.zoneId === zoneId);
      if (zone) {
        this.walkTarget = { x: zone.interactPoint.x, z: zone.interactPoint.z };
        this.callbacks.onHotspotActivated?.(zone);
        return;
      }
    }

    // 2. Otherwise click-to-move on courtyard/bridge ground
    const groundHits = this.raycaster.intersectObjects(this.groundPickMeshes, false);
    if (groundHits.length > 0) {
      const pt = groundHits[0].point;
      const clamped = clampHue033DPosition(this.playerPos, { x: pt.x, z: pt.z });
      this.walkTarget = clamped;
      if (this.cameraMode === 'INSPECT') {
        this.cameraMode = 'THIRD_PERSON';
        this.callbacks.onCameraModeChange?.('THIRD_PERSON');
      }
    }
  }

  private updatePlayer(dt: number): void {
    if (this.inputLocked || this.cinematicActive) {
      this.isWalking = false;
      return;
    }

    // Q / E keyboard camera yaw rotation
    if (this.keys.has('KeyQ')) this.orbitYaw += dt * 1.6;
    if (this.keys.has('KeyE')) this.orbitYaw -= dt * 1.6;

    let moveForward = 0;
    let moveRight = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    const speed = 9.2;
    let dx = 0;
    let dz = 0;

    if (moveForward !== 0 || moveRight !== 0) {
      const len = Math.hypot(moveForward, moveRight);
      const nf = moveForward / len;
      const nr = moveRight / len;
      // Forward relative to orbitYaw (at yaw=0, forward is -Z)
      const fwdX = -Math.sin(this.orbitYaw);
      const fwdZ = -Math.cos(this.orbitYaw);
      const rightX = Math.cos(this.orbitYaw);
      const rightZ = -Math.sin(this.orbitYaw);
      dx = (fwdX * nf + rightX * nr) * speed * dt;
      dz = (fwdZ * nf + rightZ * nr) * speed * dt;
      this.walkTarget = null;
    } else if (this.walkTarget) {
      const tx = this.walkTarget.x - this.playerPos.x;
      const tz = this.walkTarget.z - this.playerPos.z;
      const dist = Math.hypot(tx, tz);
      if (dist < 0.35) {
        this.walkTarget = null;
      } else {
        const step = Math.min(dist, speed * dt);
        dx = (tx / dist) * step;
        dz = (tz / dist) * step;
      }
    }

    if (Math.abs(dx) > 0.0001 || Math.abs(dz) > 0.0001) {
      const next = clampHue033DPosition(this.playerPos, {
        x: this.playerPos.x + dx,
        z: this.playerPos.z + dz,
      });
      const moved = Math.hypot(next.x - this.playerPos.x, next.z - this.playerPos.z);
      this.playerPos = next;
      this.isWalking = moved > 0.001;
      if (this.isWalking) {
        this.playerYaw = Math.atan2(dx, dz);
      } else {
        this.walkTarget = null;
      }
    } else {
      this.isWalking = false;
    }

    // Apply transform & smooth limb swing
    this.playerActor.group.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.playerActor.group.rotation.y = this.playerYaw;

    const swing = this.isWalking && !this.reducedMotion ? Math.sin(this.elapsedSec * 9.5) * 0.55 : 0;
    this.playerActor.leftLeg.rotation.x = swing;
    this.playerActor.rightLeg.rotation.x = -swing;
    this.playerActor.leftArm.rotation.x = -swing * 0.7;
    this.playerActor.rightArm.rotation.x = swing * 0.7;

    // Proximity check for grounded 3D hotspots
    let best: Hue03Hotspot3D | null = null;
    let bestDist = Infinity;
    for (const h of HUE03_HOTSPOTS_3D) {
      const d = Math.hypot(this.playerPos.x - h.interactPoint.x, this.playerPos.z - h.interactPoint.z);
      if (d <= h.interactRadius && d < bestDist) {
        best = h;
        bestDist = d;
      }
    }
    const nextId = best?.zoneId ?? null;
    if (nextId !== this.nearestHotspotId) {
      this.nearestHotspotId = nextId;
      this.callbacks.onNearestHotspotChange?.(best);
    }
  }

  private updateCamera(dt: number): void {
    const dampLambda = this.reducedMotion ? 30 : this.cameraMode === 'INSPECT' ? 9.5 : 5.4;

    if (this.cinematicActive) {
      this.cinematicElapsed += dt;
      const pose = evaluateHue03CinematicPose(this.cinematicElapsed, this.shortRevisit);
      const clamped = clampHue03CameraPosition(pose.position);
      this.camera.position.set(clamped.x, clamped.y, clamped.z);
      this.currentLookAt.set(pose.target.x, pose.target.y, pose.target.z);
      if (Math.abs(this.camera.fov - pose.fov) > 0.05) {
        this.camera.fov = pose.fov;
        this.camera.updateProjectionMatrix();
      }
      this.camera.lookAt(this.currentLookAt);

      if (pose.sceneIndex !== this.lastReportedSceneIdx || pose.finished) {
        this.lastReportedSceneIdx = pose.sceneIndex;
        this.emitCinematicStatus(pose);
      }
      if (pose.finished) {
        this.cinematicActive = false;
      }
      return;
    }

    let desiredPos: { x: number; y: number; z: number };
    let desiredTarget: { x: number; y: number; z: number };
    let desiredFov = 48;

    if (this.cameraMode === 'INSPECT') {
      const preset =
        HUE03_INSPECT_PRESETS.find((p) => p.id === this.inspectTarget) ?? HUE03_INSPECT_PRESETS[1];
      desiredPos = preset.position;
      desiredTarget = preset.target;
      desiredFov = preset.fov;
    } else if (this.cameraMode === 'ORBIT') {
      const r = this.orbitDistance;
      desiredPos = {
        x: this.orbitCenter.x + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * r,
        y: this.orbitCenter.y + Math.sin(this.orbitPitch) * r,
        z: this.orbitCenter.z + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * r,
      };
      desiredTarget = {
        x: this.orbitCenter.x,
        y: this.orbitCenter.y,
        z: this.orbitCenter.z,
      };
      desiredFov = 46;
    } else {
      // THIRD_PERSON follow camera framing player + Ngọ Môn monument ahead
      desiredPos = {
        x: this.playerPos.x + Math.sin(this.orbitYaw) * this.followDistance,
        y: 5.4 + this.followDistance * 0.14,
        z: this.playerPos.z + Math.cos(this.orbitYaw) * this.followDistance,
      };
      desiredTarget = {
        x: this.playerPos.x - Math.sin(this.orbitYaw) * 5.2,
        y: 2.6,
        z: this.playerPos.z - Math.cos(this.orbitYaw) * 5.2,
      };
      desiredFov = 48;
    }

    const clamped = clampHue03CameraPosition(desiredPos);
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, clamped.x, dampLambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, clamped.y, dampLambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, clamped.z, dampLambda, dt);

    this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, desiredTarget.x, dampLambda, dt);
    this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, desiredTarget.y, dampLambda, dt);
    this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, desiredTarget.z, dampLambda, dt);

    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, dampLambda, dt);
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(this.currentLookAt);
  }

  private updateAmbientWorld(dt: number): void {
    if (this.reducedMotion) return;

    // Gentle sunlit water ripple scroll across Kim Thủy moat & Hồ Thái Dịch
    this.waterTexture.offset.x = (this.waterTexture.offset.x + dt * 0.03) % 1;
    this.waterTexture.offset.y = (this.waterTexture.offset.y + dt * 0.015) % 1;

    // Gentle rotation & hover bob on 3D hotspot crystalline beacons
    for (let i = 0; i < this.hotspotMarkers.length; i += 1) {
      const m = this.hotspotMarkers[i];
      m.beaconMesh.rotation.y += dt * 1.4;
      const baseY = m.zone.isGuide ? 2.65 : 3.95;
      m.beaconMesh.position.y = baseY + Math.sin(this.elapsedSec * 2.4 + i) * 0.16;
    }

    // Guide NPC gentle welcoming wave
    this.guideActor.rightArm.rotation.z = -0.35 + Math.sin(this.elapsedSec * 2.6) * 0.18;

    // Living imperial courtyard visitors gently strolling
    for (const v of this.visitorActors) {
      const t = this.elapsedSec * 0.36 + v.phase;
      const nx = v.baseX + Math.sin(t) * v.ampX;
      const nz = v.baseZ + Math.cos(t * 0.7) * v.ampZ;
      const vx = Math.cos(t) * v.ampX;
      const vz = -Math.sin(t * 0.7) * 0.7 * v.ampZ;
      v.actor.group.position.set(nx, 0, nz);
      v.actor.group.rotation.y = Math.atan2(vx, vz);
      const sw = Math.sin(this.elapsedSec * 5.2 + v.phase) * 0.35;
      v.actor.leftLeg.rotation.x = sw;
      v.actor.rightLeg.rotation.x = -sw;
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTs) / 1000));
    this.lastFrameTs = now;
    this.elapsedSec += dt;

    this.updatePlayer(dt);
    this.updateAmbientWorld(dt);
    this.updateCamera(dt);

    this.runtime.renderer.render(this.runtime.scene, this.camera);

    this.cancelNextFrame = scheduleNextFrame(this.runtime, this.tick, 80);
  };
}
