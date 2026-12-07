import * as THREE from 'three';

export type RobotCompanionMood = 'IDLE_HOVER' | 'GREET' | 'HAPPY' | 'THINK' | 'POINT';

/**
 * 3D AI Heritage Companion Robot "DẤU" (Module 03).
 * Friendly rounded silhouette in ivory-white ceramic, jade-green heritage accents,
 * and antique bronze-gold trim with animated LED eyes and floating bobbing motion.
 */
export class RobotCompanion3D {
  public readonly root: THREE.Group;
  private readonly bodyGroup: THREE.Group;
  private readonly leftEye: THREE.Mesh;
  private readonly rightEye: THREE.Mesh;
  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly haloRing: THREE.Mesh;
  private readonly eyeMat: THREE.MeshStandardMaterial;

  private mood: RobotCompanionMood = 'IDLE_HOVER';
  private time = 0;
  private blinkTimer = 3.2;
  private blinkProgress = 0;
  private isBlinking = false;

  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'RobotCompanion3D_DAU';

    this.bodyGroup = new THREE.Group();
    this.bodyGroup.position.y = 1.28;
    this.root.add(this.bodyGroup);

    const ceramicMat = new THREE.MeshStandardMaterial({
      color: 0xfbf7ee,
      roughness: 0.28,
      metalness: 0.08,
    });
    const jadeMat = new THREE.MeshStandardMaterial({
      color: 0x186651,
      roughness: 0.36,
      metalness: 0.22,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xdfb152,
      roughness: 0.26,
      metalness: 0.72,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x122620,
      roughness: 0.16,
      metalness: 0.45,
    });
    this.eyeMat = new THREE.MeshStandardMaterial({
      color: 0x6ff5d0,
      emissive: 0x3be8b9,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });

    // Rounded hover torso (soft egg-capsule)
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.14, 12, 20), ceramicMat);
    torso.castShadow = true;
    this.bodyGroup.add(torso);

    // Jade-green heritage waist band + gold lotus crest pin
    const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.022, 8, 24), jadeMat);
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = -0.05;
    this.bodyGroup.add(waistRing);

    const chestCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 16), goldMat);
    chestCrest.rotation.x = Math.PI / 2;
    chestCrest.position.set(0, -0.04, 0.165);
    this.bodyGroup.add(chestCrest);

    // Smooth dark glass face visor on upper front dome
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.148, 20, 16, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.24, Math.PI * 0.42), visorMat);
    visor.rotation.y = Math.PI / 2;
    visor.position.set(0, 0.08, 0.035);
    this.bodyGroup.add(visor);

    // Expressive LED Eyes
    const eyeGeo = new THREE.CapsuleGeometry(0.016, 0.024, 6, 10);
    this.leftEye = new THREE.Mesh(eyeGeo, this.eyeMat);
    this.leftEye.position.set(-0.056, 0.095, 0.178);

    this.rightEye = new THREE.Mesh(eyeGeo, this.eyeMat);
    this.rightEye.position.set(0.056, 0.095, 0.178);
    this.bodyGroup.add(this.leftEye, this.rightEye);

    // Earpods / antenna buds in antique bronze-gold
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 14), goldMat);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(side * 0.175, 0.09, 0);
      this.bodyGroup.add(ear);
    }

    // Floating bronze-gold heritage halo above crown
    this.haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 8, 24), goldMat);
    this.haloRing.rotation.x = Math.PI / 2;
    this.haloRing.position.y = 0.29;
    this.bodyGroup.add(this.haloRing);

    // Articulated floating mini-arms for GREET / POINT / HAPPY gestures
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.21, 0.0, 0.02);
    const lArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.085, 6, 10), ceramicMat);
    lArmMesh.position.y = -0.05;
    const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 12), jadeMat);
    lCuff.rotation.x = Math.PI / 2;
    lCuff.position.y = -0.08;
    this.leftArm.add(lArmMesh, lCuff);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.21, 0.0, 0.02);
    const rArmMesh = lArmMesh.clone();
    const rCuff = lCuff.clone();
    this.rightArm.add(rArmMesh, rCuff);

    this.bodyGroup.add(this.leftArm, this.rightArm);

    // Subtle soft glowing thrusters underneath
    const hoverCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.032, 0.04, 14),
      new THREE.MeshBasicMaterial({ color: 0x5de8c1, transparent: true, opacity: 0.72 }),
    );
    hoverCore.position.y = -0.22;
    this.bodyGroup.add(hoverCore);
  }

  public setMood(nextMood: RobotCompanionMood) {
    this.mood = nextMood;
    if (nextMood === 'HAPPY') {
      this.eyeMat.color.setHex(0xffe178);
      this.eyeMat.emissive.setHex(0xf5b833);
    } else if (nextMood === 'THINK') {
      this.eyeMat.color.setHex(0x9bd7ff);
      this.eyeMat.emissive.setHex(0x4eb4f5);
    } else {
      this.eyeMat.color.setHex(0x6ff5d0);
      this.eyeMat.emissive.setHex(0x3be8b9);
    }
  }

  public getMood(): RobotCompanionMood {
    return this.mood;
  }

  /**
   * Smoothly follows a target world point (typically beside the player's right shoulder)
   * and animates hover bob, eye blink, halo spin, and expressive gestures.
   */
  public update(
    dt: number,
    targetX: number,
    targetZ: number,
    lookAtX: number,
    lookAtZ: number,
    reducedMotion = false,
  ) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
    this.time += safeDt;

    // Smooth lag-follow position
    this.root.position.x = THREE.MathUtils.damp(this.root.position.x, targetX, 4.2, safeDt);
    this.root.position.z = THREE.MathUtils.damp(this.root.position.z, targetZ, 4.2, safeDt);

    // Smoothly turn toward focal point
    const dx = lookAtX - this.root.position.x;
    const dz = lookAtZ - this.root.position.z;
    if (dx * dx + dz * dz > 0.0025) {
      const targetYaw = Math.atan2(dx, dz);
      const diff = Math.atan2(
        Math.sin(targetYaw - this.root.rotation.y),
        Math.cos(targetYaw - this.root.rotation.y),
      );
      this.root.rotation.y += diff * Math.min(1, safeDt * 6.5);
    }

    // Hover bobbing
    const bob = reducedMotion ? 0 : Math.sin(this.time * 3.1) * 0.08;
    this.bodyGroup.position.y = 1.32 + bob;
    this.haloRing.rotation.z += safeDt * (reducedMotion ? 0 : 1.4);

    // Blink LED eyes
    if (!reducedMotion) {
      if (this.isBlinking) {
        this.blinkProgress += safeDt / 0.14;
        const sy = Math.max(0.14, 1 - Math.sin(Math.min(1, this.blinkProgress) * Math.PI));
        this.leftEye.scale.y = sy;
        this.rightEye.scale.y = sy;
        if (this.blinkProgress >= 1) {
          this.isBlinking = false;
          this.blinkProgress = 0;
          this.leftEye.scale.y = 1;
          this.rightEye.scale.y = 1;
          this.blinkTimer = 2.6 + Math.random() * 2.8;
        }
      } else {
        this.blinkTimer -= safeDt;
        if (this.blinkTimer <= 0) {
          this.isBlinking = true;
          this.blinkProgress = 0;
        }
      }
    }

    // Gesture animations
    let lZ = 0.2;
    let rZ = -0.2;
    let rX = 0;
    let bodyTiltZ = 0;

    if (this.mood === 'GREET') {
      rZ = -2.2 + Math.sin(this.time * 8.5) * 0.35;
      bodyTiltZ = -0.08;
    } else if (this.mood === 'HAPPY') {
      lZ = 2.1 + Math.sin(this.time * 7.5) * 0.25;
      rZ = -2.1 - Math.sin(this.time * 7.5) * 0.25;
    } else if (this.mood === 'POINT') {
      rX = -1.25;
      rZ = -0.35;
      bodyTiltZ = 0.06;
    } else if (this.mood === 'THINK') {
      bodyTiltZ = 0.16;
      rX = -0.65;
      rZ = -0.4;
    }

    this.leftArm.rotation.z = THREE.MathUtils.damp(this.leftArm.rotation.z, lZ, 10, safeDt);
    this.rightArm.rotation.z = THREE.MathUtils.damp(this.rightArm.rotation.z, rZ, 10, safeDt);
    this.rightArm.rotation.x = THREE.MathUtils.damp(this.rightArm.rotation.x, rX, 10, safeDt);
    this.bodyGroup.rotation.z = THREE.MathUtils.damp(this.bodyGroup.rotation.z, bodyTiltZ, 8, safeDt);
  }
}
