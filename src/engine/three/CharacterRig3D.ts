import * as THREE from 'three';
import { createContactShadowTexture } from './threeRuntime';

/**
 * Full 12-animation state vocabulary required by Module 01 Section 4.4.
 */
export type Rig3DAnimationState =
  | 'IDLE'
  | 'WALK'
  | 'TURN'
  | 'STOP'
  | 'WAVE'
  | 'TALK'
  | 'LISTEN'
  | 'POINT'
  | 'RECEIVE'
  | 'HOLD_BOOK'
  | 'SIT'
  | 'CELEBRATE';

export type Rig3DOutfitId =
  | 'uniform_default'
  | 'outfit_white_shirt'
  | 'outfit_ao_dai_white'
  | 'outfit_ao_dai_hue'
  | 'outfit_explorer';

export type Rig3DRoleArchetype = 'STUDENT' | 'TEACHER' | 'LIBRARIAN';

export interface CharacterRig3DAppearance {
  gender: 'MALE' | 'FEMALE';
  skinToneId?: string;
  hairColorId?: string;
  faceId?: string;
  outfitId?: string;
  accessoryIds?: string[];
  roleArchetype?: Rig3DRoleArchetype;
  /** Subtle real-world metric height multiplier (e.g. 0.94..1.06 for student variety) */
  heightScale?: number;
}

export interface CharacterRig3DJoints {
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftWrist: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightWrist: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  aoDaiFrontFlap: THREE.Group;
  aoDaiBackFlap: THREE.Group;
  handPropSocket: THREE.Group;
}

const SKIN_HEX: Record<string, number> = {
  skin_natural: 0xf6cfb0,
  skin_warm: 0xe6b58b,
  skin_bright: 0xfde2cc,
};

const HAIR_HEX: Record<string, number> = {
  hair_chestnut: 0x5b3520,
  hair_dark_espresso: 0x291a12,
  hair_warm_amber: 0x8d5324,
};

/**
 * Compatibility rule engine (Module 02 Section 5.3):
 * Prevents clipping combinations (e.g. Pith Hat vs Hair Ribbon, or Backpack vs Crossbody Bag).
 */
export function resolveCompatibleAccessories(rawIds: readonly string[]): {
  active: string[];
  suppressed: Array<{ id: string; reason: string }>;
} {
  const unique = Array.from(new Set(rawIds));
  const suppressed: Array<{ id: string; reason: string }> = [];
  const active: string[] = [];

  const hasHat = unique.includes('acc_pith_hat');
  const hasBackpack = unique.includes('acc_backpack');

  for (const id of unique) {
    if (id === 'acc_hair_ribbon' && hasHat) {
      suppressed.push({
        id,
        reason: 'Phụ kiện tóc tự ẩn khi đội mũ để tránh xuyên vật thể.',
      });
      continue;
    }
    if (id === 'acc_crossbody_bag' && hasBackpack) {
      suppressed.push({
        id,
        reason: 'Túi đeo chéo nhường vị trí cho ba lô để tránh chồng dây đeo.',
      });
      continue;
    }
    active.push(id);
  }

  return { active, suppressed };
}

/**
 * Pure joint-name checklist exported for automated unit verification of Module 01 Section 4.3.
 */
export const REQUIRED_SKELETAL_JOINTS = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'leftShoulder',
  'leftElbow',
  'leftWrist',
  'rightShoulder',
  'rightElbow',
  'rightWrist',
  'leftHip',
  'leftKnee',
  'leftAnkle',
  'rightHip',
  'rightKnee',
  'rightAnkle',
] as const;

export const REQUIRED_ANIMATION_STATES: readonly Rig3DAnimationState[] = [
  'IDLE',
  'WALK',
  'TURN',
  'STOP',
  'WAVE',
  'TALK',
  'LISTEN',
  'POINT',
  'RECEIVE',
  'HOLD_BOOK',
  'CELEBRATE',
] as const;

interface OutfitPalette {
  topColor: number;
  collarColor: number;
  sleeveLength: 'short' | 'long';
  pantsColor: number;
  shoeColor: number;
  soleColor: number;
  hasAoDaiFlaps: boolean;
  aoDaiColor: number;
  aoDaiTrimColor: number;
  beltColor: number | null;
}

function getOutfitPalette(
  outfitId: string | undefined,
  gender: 'MALE' | 'FEMALE',
  roleArchetype: Rig3DRoleArchetype,
): OutfitPalette {
  if (roleArchetype === 'TEACHER') {
    return {
      topColor: 0xf7e7c8,
      collarColor: 0xe6cb97,
      sleeveLength: 'long',
      pantsColor: 0x1e6051,
      shoeColor: 0x4f3524,
      soleColor: 0x3b2619,
      hasAoDaiFlaps: true,
      aoDaiColor: 0xf7e7c8,
      aoDaiTrimColor: 0xd4a446,
      beltColor: null,
    };
  }
  if (roleArchetype === 'LIBRARIAN') {
    // Faithful to real FPT School Hue reference photos: orange polo + dark trousers
    return {
      topColor: 0xf0651d,
      collarColor: 0xd95111,
      sleeveLength: 'short',
      pantsColor: 0x262d38,
      shoeColor: 0xf2f4f7,
      soleColor: 0xd4dae3,
      hasAoDaiFlaps: false,
      aoDaiColor: 0xf0651d,
      aoDaiTrimColor: 0xffffff,
      beltColor: 0x1f232b,
    };
  }

  switch (outfitId) {
    case 'outfit_white_shirt':
      return {
        topColor: 0xf8fafc,
        collarColor: 0xe8edf3,
        sleeveLength: 'short',
        pantsColor: 0x1f242c,
        shoeColor: 0x262a33,
        soleColor: 0xf1f5f9,
        hasAoDaiFlaps: false,
        aoDaiColor: 0xf8fafc,
        aoDaiTrimColor: 0xd1d5db,
        beltColor: 0x2c221b,
      };
    case 'outfit_ao_dai_white':
      return {
        topColor: 0xfcfaf5,
        collarColor: 0xf0e9dc,
        sleeveLength: 'long',
        pantsColor: 0xfaf7f0,
        shoeColor: 0xe7dfd1,
        soleColor: 0xcabfa9,
        hasAoDaiFlaps: true,
        aoDaiColor: 0xfcfaf5,
        aoDaiTrimColor: 0xdfcfa8,
        beltColor: null,
      };
    case 'outfit_ao_dai_hue':
      return gender === 'FEMALE'
        ? {
            topColor: 0x6f3982, // Imperial Hue violet
            collarColor: 0xd9ad53,
            sleeveLength: 'long',
            pantsColor: 0xf8f1df,
            shoeColor: 0x5c3621,
            soleColor: 0x422616,
            hasAoDaiFlaps: true,
            aoDaiColor: 0x6f3982,
            aoDaiTrimColor: 0xe3be6b,
            beltColor: null,
          }
        : {
            topColor: 0x1f4e6d, // Traditional Hue indigo Ao Dai Ngu Than
            collarColor: 0xd4a44a,
            sleeveLength: 'long',
            pantsColor: 0xf7f0de,
            shoeColor: 0x3b281c,
            soleColor: 0x291b12,
            hasAoDaiFlaps: true,
            aoDaiColor: 0x1f4e6d,
            aoDaiTrimColor: 0xd8b05c,
            beltColor: null,
          };
    case 'outfit_explorer':
      return {
        topColor: 0xe9e0c8,
        collarColor: 0xcab991,
        sleeveLength: 'short',
        pantsColor: 0x5f513d,
        shoeColor: 0x7a4f2d,
        soleColor: 0x3b2718,
        hasAoDaiFlaps: false,
        aoDaiColor: 0xe9e0c8,
        aoDaiTrimColor: 0x9b8255,
        beltColor: 0x5c3b1e,
      };
    case 'uniform_default':
    default:
      return {
        topColor: 0xf26f1d, // Clean orange polo (no third-party logo)
        collarColor: 0xd85b0f,
        sleeveLength: 'short',
        pantsColor: 0x28313f,
        shoeColor: 0xf8fafc,
        soleColor: 0xe2e8f0,
        hasAoDaiFlaps: false,
        aoDaiColor: 0xf26f1d,
        aoDaiTrimColor: 0xffffff,
        beltColor: 0x2a2420,
      };
  }
}

/**
 * Unified Stylized 3D Articulated Character Rig (Module 01 & Module 02).
 * Every limb connects via continuous rounded anatomical joints (shoulder, elbow, wrist, hip, knee, ankle)
 * so arms/hands/legs NEVER detach, skate, or clip during any of the 12 smoothly blended animations.
 */
export class CharacterRig3D {
  public readonly root: THREE.Group;
  public readonly joints: CharacterRig3DJoints;

  private appearance: CharacterRig3DAppearance;
  private state: Rig3DAnimationState = 'IDLE';
  private walkPhase = 0;
  private animTime = 0;
  private blinkTimer = 2.6 + Math.random() * 2.5;
  private blinkProgress = 0;
  private isBlinking = false;
  private turnTilt = 0;
  private stopBlend = 0;

  private leftEyeLid!: THREE.Mesh;
  private rightEyeLid!: THREE.Mesh;
  private handBookMesh!: THREE.Group;
  private handPassportMesh!: THREE.Group;
  private rigContentGroup!: THREE.Group;
  private contactShadow!: THREE.Mesh;

  constructor(appearance: CharacterRig3DAppearance, options?: { includeShadow?: boolean }) {
    this.appearance = { ...appearance };
    this.root = new THREE.Group();
    this.root.name = 'CharacterRig3D';

    if (options?.includeShadow !== false) {
      const shadowGeo = new THREE.CircleGeometry(0.42, 24);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      });
      this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
      this.contactShadow.rotation.x = -Math.PI / 2;
      this.contactShadow.position.y = 0.015;
      this.root.add(this.contactShadow);
    }

    this.joints = this.createEmptyJointHierarchy();
    this.rigContentGroup = new THREE.Group();
    this.root.add(this.rigContentGroup);
    this.rigContentGroup.add(this.joints.hips);

    this.rebuildAppearance(this.appearance);
  }

  private createEmptyJointHierarchy(): CharacterRig3DJoints {
    const hips = new THREE.Group();
    hips.name = 'hips';
    hips.position.set(0, 0.78, 0);

    const spine = new THREE.Group();
    spine.name = 'spine';
    spine.position.set(0, 0.12, 0);
    hips.add(spine);

    const chest = new THREE.Group();
    chest.name = 'chest';
    chest.position.set(0, 0.24, 0);
    spine.add(chest);

    const neck = new THREE.Group();
    neck.name = 'neck';
    neck.position.set(0, 0.23, 0);
    chest.add(neck);

    const head = new THREE.Group();
    head.name = 'head';
    head.position.set(0, 0.08, 0);
    neck.add(head);

    // Left Arm chain
    const leftShoulder = new THREE.Group();
    leftShoulder.name = 'leftShoulder';
    leftShoulder.position.set(-0.195, 0.16, 0);
    chest.add(leftShoulder);

    const leftElbow = new THREE.Group();
    leftElbow.name = 'leftElbow';
    leftElbow.position.set(0, -0.22, 0);
    leftShoulder.add(leftElbow);

    const leftWrist = new THREE.Group();
    leftWrist.name = 'leftWrist';
    leftWrist.position.set(0, -0.2, 0);
    leftElbow.add(leftWrist);

    // Right Arm chain
    const rightShoulder = new THREE.Group();
    rightShoulder.name = 'rightShoulder';
    rightShoulder.position.set(0.195, 0.16, 0);
    chest.add(rightShoulder);

    const rightElbow = new THREE.Group();
    rightElbow.name = 'rightElbow';
    rightElbow.position.set(0, -0.22, 0);
    rightShoulder.add(rightElbow);

    const rightWrist = new THREE.Group();
    rightWrist.name = 'rightWrist';
    rightWrist.position.set(0, -0.2, 0);
    rightElbow.add(rightWrist);

    const handPropSocket = new THREE.Group();
    handPropSocket.name = 'handPropSocket';
    handPropSocket.position.set(0, -0.06, 0.05);
    rightWrist.add(handPropSocket);

    // Left Leg chain
    const leftHip = new THREE.Group();
    leftHip.name = 'leftHip';
    leftHip.position.set(-0.1, -0.04, 0);
    hips.add(leftHip);

    const leftKnee = new THREE.Group();
    leftKnee.name = 'leftKnee';
    leftKnee.position.set(0, -0.34, 0);
    leftHip.add(leftKnee);

    const leftAnkle = new THREE.Group();
    leftAnkle.name = 'leftAnkle';
    leftAnkle.position.set(0, -0.32, 0);
    leftKnee.add(leftAnkle);

    // Right Leg chain
    const rightHip = new THREE.Group();
    rightHip.name = 'rightHip';
    rightHip.position.set(0.1, -0.04, 0);
    hips.add(rightHip);

    const rightKnee = new THREE.Group();
    rightKnee.name = 'rightKnee';
    rightKnee.position.set(0, -0.34, 0);
    rightHip.add(rightKnee);

    const rightAnkle = new THREE.Group();
    rightAnkle.name = 'rightAnkle';
    rightAnkle.position.set(0, -0.32, 0);
    rightKnee.add(rightAnkle);

    // Articulated Ao Dai front & back panels anchored at waist/hips
    const aoDaiFrontFlap = new THREE.Group();
    aoDaiFrontFlap.name = 'aoDaiFrontFlap';
    aoDaiFrontFlap.position.set(0, 0.03, 0.11);
    hips.add(aoDaiFrontFlap);

    const aoDaiBackFlap = new THREE.Group();
    aoDaiBackFlap.name = 'aoDaiBackFlap';
    aoDaiBackFlap.position.set(0, 0.03, -0.11);
    hips.add(aoDaiBackFlap);

    return {
      hips,
      spine,
      chest,
      neck,
      head,
      leftShoulder,
      leftElbow,
      leftWrist,
      rightShoulder,
      rightElbow,
      rightWrist,
      leftHip,
      leftKnee,
      leftAnkle,
      rightHip,
      rightKnee,
      rightAnkle,
      aoDaiFrontFlap,
      aoDaiBackFlap,
      handPropSocket,
    };
  }

  private clearMeshesFromJoint(joint: THREE.Group) {
    const keepChildren = new Set<THREE.Object3D>(Object.values(this.joints));
    for (let i = joint.children.length - 1; i >= 0; i--) {
      const child = joint.children[i];
      if (!keepChildren.has(child)) {
        joint.remove(child);
      }
    }
  }

  public rebuildAppearance(nextAppearance: CharacterRig3DAppearance) {
    this.appearance = { ...nextAppearance };
    Object.values(this.joints).forEach((j) => this.clearMeshesFromJoint(j));

    const role = this.appearance.roleArchetype ?? 'STUDENT';
    const gender = this.appearance.gender ?? 'MALE';
    const isFemale = gender === 'FEMALE';
    const baseRoleScale = role === 'TEACHER' ? 1.08 : role === 'LIBRARIAN' ? 1.05 : 1.0;
    const scaleHeight = baseRoleScale * (this.appearance.heightScale ?? 1.0);
    this.rigContentGroup.scale.setScalar(scaleHeight);

    const skinColor = SKIN_HEX[this.appearance.skinToneId ?? 'skin_natural'] ?? 0xf6cfb0;
    const hairColor =
      role === 'TEACHER'
        ? 0x3b2316
        : role === 'LIBRARIAN'
          ? 0x261a14
          : HAIR_HEX[this.appearance.hairColorId ?? 'hair_chestnut'] ?? 0x5b3520;
    const palette = getOutfitPalette(this.appearance.outfitId, gender, role);
    const { active: activeAcc } = resolveCompatibleAccessories(this.appearance.accessoryIds ?? []);

    // Shared PBR materials with calibrated roughness separation
    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.48, metalness: 0.06 });
    const topMat = new THREE.MeshStandardMaterial({ color: palette.topColor, roughness: 0.76, metalness: 0.04 });
    const collarMat = new THREE.MeshStandardMaterial({ color: palette.collarColor, roughness: 0.72, metalness: 0.04 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: palette.pantsColor, roughness: 0.82, metalness: 0.03 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: palette.shoeColor, roughness: 0.52, metalness: 0.06 });
    const soleMat = new THREE.MeshStandardMaterial({ color: palette.soleColor, roughness: 0.88, metalness: 0.02 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xdfb152, roughness: 0.3, metalness: 0.72 });

    // --- HIPS & PELVIS ---
    const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.06, 8, 14), pantsMat);
    pelvis.rotation.z = Math.PI / 2;
    pelvis.scale.set(1, 0.88, 0.82);
    pelvis.castShadow = true;
    this.joints.hips.add(pelvis);

    if (palette.beltColor !== null) {
      const belt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.156, 0.16, 0.038, 16),
        new THREE.MeshStandardMaterial({ color: palette.beltColor, roughness: 0.45, metalness: 0.18 }),
      );
      belt.scale.set(1.06, 1, 0.8);
      belt.position.y = 0.06;
      this.joints.hips.add(belt);
    }

    // --- TORSO (SPINE + CHEST) ---
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.152, 0.2, 16), topMat);
    waist.scale.set(1.08, 1, 0.78);
    waist.position.y = 0.07;
    waist.castShadow = true;
    this.joints.spine.add(waist);

    const upperTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.14, 10, 16), topMat);
    upperTorso.scale.set(isFemale ? 1.05 : 1.15, 1.05, 0.78);
    upperTorso.position.y = 0.08;
    upperTorso.castShadow = true;
    this.joints.chest.add(upperTorso);

    // Shirt collar detail
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 8, 18), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.215, 0.01);
    this.joints.chest.add(collar);

    // Polo placket or white shirt buttons
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.016), collarMat);
    placket.position.set(0, 0.14, 0.125);
    this.joints.chest.add(placket);

    // --- AO DAI ARTICULATED FRONT & BACK FLAPS ---
    if (palette.hasAoDaiFlaps) {
      const flapMat = new THREE.MeshStandardMaterial({
        color: palette.aoDaiColor,
        roughness: 0.62,
        metalness: 0.08,
        side: THREE.DoubleSide,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: palette.aoDaiTrimColor,
        roughness: 0.4,
        metalness: 0.35,
      });

      const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.56, 0.024), flapMat);
      frontPanel.position.set(0, -0.28, 0);
      frontPanel.castShadow = true;
      this.joints.aoDaiFrontFlap.add(frontPanel);

      const frontHem = new THREE.Mesh(new THREE.BoxGeometry(0.274, 0.028, 0.028), trimMat);
      frontHem.position.set(0, -0.55, 0);
      this.joints.aoDaiFrontFlap.add(frontHem);

      const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.58, 0.024), flapMat);
      backPanel.position.set(0, -0.29, 0);
      backPanel.castShadow = true;
      this.joints.aoDaiBackFlap.add(backPanel);

      const backHem = new THREE.Mesh(new THREE.BoxGeometry(0.284, 0.028, 0.028), trimMat);
      backHem.position.set(0, -0.57, 0);
      this.joints.aoDaiBackFlap.add(backHem);
    }

    // --- NECK & HEAD ---
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.1, 12), skinMat);
    neckMesh.position.y = 0.04;
    this.joints.neck.add(neckMesh);

    // Harmonious stylized 2.5D head (rounded sphere + soft jaw)
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.215, 22, 18), skinMat);
    headMesh.scale.set(1.0, 1.04, 0.96);
    headMesh.position.y = 0.2;
    headMesh.castShadow = true;
    this.joints.head.add(headMesh);

    // Ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), skinMat);
      ear.scale.set(0.65, 1.0, 0.8);
      ear.position.set(side * 0.21, 0.19, -0.01);
      this.joints.head.add(ear);
    }

    // Facial Features (Eyes + Blinking Eyelids + Brows + Cheeks + Friendly Smile)
    const eyeDarkMat = new THREE.MeshStandardMaterial({ color: 0x241710, roughness: 0.16, metalness: 0.1 });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blushMat = new THREE.MeshStandardMaterial({
      color: 0xf29688,
      roughness: 0.9,
      transparent: true,
      opacity: 0.48,
    });

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.033, 12, 10), eyeDarkMat);
      eye.scale.set(0.95, 1.12, 0.55);
      eye.position.set(side * 0.075, 0.205, 0.188);
      this.joints.head.add(eye);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), glintMat);
      glint.position.set(side * 0.075 + 0.01, 0.218, 0.204);
      this.joints.head.add(glint);

      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
      lid.scale.set(1.02, 0.08, 0.65);
      lid.position.set(side * 0.075, 0.236, 0.191);
      this.joints.head.add(lid);
      if (side === -1) this.leftEyeLid = lid;
      else this.rightEyeLid = lid;

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.042, 4, 6), hairMat);
      brow.rotation.z = Math.PI / 2 + side * (this.appearance.faceId === 'face_determined' ? 0.14 : -0.05);
      brow.position.set(side * 0.075, 0.258, 0.192);
      this.joints.head.add(brow);

      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), blushMat);
      blush.position.set(side * 0.118, 0.162, 0.184);
      blush.rotation.y = side * 0.42;
      this.joints.head.add(blush);
    }

    // Small nose & warm smile
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), skinMat);
    nose.position.set(0, 0.175, 0.208);
    this.joints.head.add(nose);

    const smileCurve = new THREE.TorusGeometry(0.036, 0.008, 6, 14, Math.PI);
    const smile = new THREE.Mesh(
      smileCurve,
      new THREE.MeshStandardMaterial({ color: 0xb85046, roughness: 0.5 }),
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, 0.148, 0.195);
    this.joints.head.add(smile);

    // --- SCULPTED MULTI-PART HAIR (tilted back so entire face & eyes sit cleanly on warm skin) ---
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.228, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    hairCap.position.set(0, 0.212, -0.022);
    hairCap.rotation.x = -0.58;
    hairCap.castShadow = true;
    this.joints.head.add(hairCap);

    // Soft forehead bangs curving strictly ABOVE eyebrows
    for (let i = -2; i <= 2; i++) {
      const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.045, 6, 8), hairMat);
      tuft.position.set(i * 0.056, 0.348 - Math.abs(i) * 0.014, 0.142 - Math.abs(i) * 0.018);
      tuft.rotation.set(0.24, 0, -i * 0.14);
      this.joints.head.add(tuft);
    }

    if (role === 'TEACHER') {
      // Elegant low bun + soft side locks
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), hairMat);
      bun.position.set(0, 0.18, -0.23);
      this.joints.head.add(bun);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 8), goldMat);
      pin.rotation.z = Math.PI / 3;
      pin.position.set(0, 0.2, -0.24);
      this.joints.head.add(pin);
    } else if (role === 'LIBRARIAN') {
      // Neat ponytail matching real FPT School Hue Librarian reference
      const pony = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.16, 8, 12), hairMat);
      pony.position.set(0, 0.15, -0.23);
      pony.rotation.x = 0.28;
      this.joints.head.add(pony);
    } else if (isFemale) {
      // Soft shoulder-length female student hair
      const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.2, 8, 14), hairMat);
      backHair.scale.set(1.18, 1.05, 0.7);
      backHair.position.set(0, 0.11, -0.11);
      backHair.castShadow = true;
      this.joints.head.add(backHair);

      for (const side of [-1, 1]) {
        const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 6, 10), hairMat);
        sideLock.position.set(side * 0.185, 0.15, 0.05);
        sideLock.rotation.z = side * 0.1;
        this.joints.head.add(sideLock);
      }
    } else {
      // Clean layered male student back/top volume
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hairMat);
      crown.scale.set(1.25, 0.6, 1.05);
      crown.position.set(0.02, 0.39, 0.01);
      this.joints.head.add(crown);
    }

    // --- ARMS (CONTINUOUS SHOULDER -> UPPER ARM -> ELBOW -> FOREARM -> WRIST -> HAND) ---
    const buildArm = (
      shoulderJoint: THREE.Group,
      elbowJoint: THREE.Group,
      wristJoint: THREE.Group,
      side: -1 | 1,
    ) => {
      // Smooth proportional shoulder ball cap (eliminates any detachment gap!)
      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), topMat);
      shoulderCap.castShadow = true;
      shoulderJoint.add(shoulderCap);

      // Sleeve + Upper Arm
      const sleeveLen = palette.sleeveLength === 'long' ? 0.18 : 0.105;
      const sleeve = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.05, sleeveLen, 8, 12),
        topMat,
      );
      sleeve.position.y = -sleeveLen * 0.55 - 0.01;
      sleeve.castShadow = true;
      shoulderJoint.add(sleeve);

      if (palette.sleeveLength === 'short') {
        const lowerUpperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.09, 8, 10), skinMat);
        lowerUpperArm.position.y = -0.165;
        lowerUpperArm.castShadow = true;
        shoulderJoint.add(lowerUpperArm);
      }

      // Elbow joint ball
      const elbowMat = palette.sleeveLength === 'long' ? topMat : skinMat;
      const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), elbowMat);
      elbowJoint.add(elbowBall);

      // Forearm
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.14, 8, 10), elbowMat);
      forearm.position.y = -0.1;
      forearm.castShadow = true;
      elbowJoint.add(forearm);

      // Wrist + Hand (palm + thumb silhouette)
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), skinMat);
      palm.scale.set(0.95, 1.15, 0.72);
      palm.position.y = -0.04;
      wristJoint.add(palm);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.025, 4, 6), skinMat);
      thumb.position.set(-side * 0.036, -0.03, 0.02);
      thumb.rotation.z = side * 0.55;
      wristJoint.add(thumb);
    };

    buildArm(this.joints.leftShoulder, this.joints.leftElbow, this.joints.leftWrist, -1);
    buildArm(this.joints.rightShoulder, this.joints.rightElbow, this.joints.rightWrist, 1);

    // --- LEGS (CONTINUOUS HIP -> THIGH -> KNEE -> SHIN -> ANKLE -> SHOE) ---
    const buildLeg = (hipJoint: THREE.Group, kneeJoint: THREE.Group, ankleJoint: THREE.Group) => {
      const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), pantsMat);
      hipJoint.add(hipCap);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.24, 8, 12), pantsMat);
      thigh.position.y = -0.17;
      thigh.castShadow = true;
      hipJoint.add(thigh);

      const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), pantsMat);
      kneeJoint.add(kneeBall);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.23, 8, 12), pantsMat);
      shin.position.y = -0.16;
      shin.castShadow = true;
      kneeJoint.add(shin);

      // Multi-part sneaker / shoe grounded at bottom-center
      const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.1, 8, 10), shoeMat);
      shoeUpper.rotation.x = Math.PI / 2;
      shoeUpper.position.set(0, -0.045, 0.045);
      shoeUpper.castShadow = true;
      ankleJoint.add(shoeUpper);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.032, 0.22), soleMat);
      sole.position.set(0, -0.088, 0.045);
      ankleJoint.add(sole);
    };

    buildLeg(this.joints.leftHip, this.joints.leftKnee, this.joints.leftAnkle);
    buildLeg(this.joints.rightHip, this.joints.rightKnee, this.joints.rightAnkle);

    // --- INTEGRATED JOINT-ATTACHED ACCESSORIES ---
    const wantsGlasses = activeAcc.includes('acc_glasses') || role === 'TEACHER' || role === 'LIBRARIAN';
    if (wantsGlasses) {
      const frameMat = new THREE.MeshStandardMaterial({
        color: role === 'LIBRARIAN' ? 0x3b2c25 : 0x4b3827,
        roughness: 0.25,
        metalness: 0.72,
      });
      const lensMat = new THREE.MeshStandardMaterial({
        color: 0xdff4ff,
        roughness: 0.1,
        metalness: 0.1,
        transparent: true,
        opacity: 0.34,
      });
      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.006, 6, 18), frameMat);
        rim.position.set(side * 0.075, 0.205, 0.214);
        this.joints.head.add(rim);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), lensMat);
        lens.position.set(side * 0.075, 0.205, 0.213);
        this.joints.head.add(lens);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.008, 0.008), frameMat);
      bridge.position.set(0, 0.212, 0.214);
      this.joints.head.add(bridge);
    }

    if (activeAcc.includes('acc_pith_hat')) {
      const hatMat = new THREE.MeshStandardMaterial({ color: 0xdab979, roughness: 0.78, metalness: 0.04 });
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x7a4822, roughness: 0.6, metalness: 0.08 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.025, 22), hatMat);
      brim.position.set(0, 0.365, 0.01);
      brim.rotation.x = -0.06;
      brim.castShadow = true;
      this.joints.head.add(brim);

      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.215, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hatMat);
      crown.position.set(0, 0.365, 0.0);
      crown.castShadow = true;
      this.joints.head.add(crown);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.222, 0.036, 18), bandMat);
      band.position.set(0, 0.39, 0.0);
      this.joints.head.add(band);
    }

    if (activeAcc.includes('acc_hair_ribbon')) {
      const ribMat = new THREE.MeshStandardMaterial({ color: 0xd93f4c, roughness: 0.52, metalness: 0.08 });
      const bowGroup = new THREE.Group();
      bowGroup.position.set(-0.18, 0.34, 0.08);
      bowGroup.rotation.set(0.1, -0.35, 0.4);
      const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), ribMat);
      wingL.scale.set(1.2, 0.7, 0.45);
      wingL.position.x = -0.036;
      const wingR = wingL.clone();
      wingR.position.x = 0.036;
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), goldMat);
      bowGroup.add(wingL, wingR, knot);
      this.joints.head.add(bowGroup);
    }

    if (activeAcc.includes('acc_scarf')) {
      const scarfMat = new THREE.MeshStandardMaterial({ color: 0xcf2424, roughness: 0.65, metalness: 0.05 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.025, 8, 16), scarfMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.21, 0.015);
      this.joints.chest.add(ring);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), scarfMat);
      tail.rotation.z = Math.PI;
      tail.scale.set(1, 1, 0.32);
      tail.position.set(0, 0.12, 0.13);
      this.joints.chest.add(tail);
    }

    if (activeAcc.includes('acc_backpack')) {
      const packMat = new THREE.MeshStandardMaterial({ color: 0x865d35, roughness: 0.78, metalness: 0.05 });
      const pocketMat = new THREE.MeshStandardMaterial({ color: 0xa77848, roughness: 0.75, metalness: 0.05 });

      const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.14), packMat);
      packBody.position.set(0, 0.06, -0.19);
      packBody.castShadow = true;
      this.joints.chest.add(packBody);

      const frontPocket = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.15, 0.045), pocketMat);
      frontPocket.position.set(0, -0.01, -0.265);
      this.joints.chest.add(frontPocket);

      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 0.02), goldMat);
      buckle.position.set(0, 0.06, -0.27);
      this.joints.chest.add(buckle);

      // Twin contoured front shoulder straps hugging chest cleanly
      for (const side of [-1, 1]) {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 16), pocketMat);
        strap.rotation.y = Math.PI / 2;
        strap.scale.set(1.15, 1.05, 0.55);
        strap.position.set(side * 0.115, 0.08, -0.015);
        this.joints.chest.add(strap);
      }
    }

    if (activeAcc.includes('acc_crossbody_bag')) {
      const bagMat = new THREE.MeshStandardMaterial({ color: 0x1d6352, roughness: 0.68, metalness: 0.06 });
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 6, 22), bagMat);
      strap.scale.set(0.85, 1.2, 0.62);
      strap.rotation.z = 0.55;
      strap.position.set(0, 0.02, 0.01);
      this.joints.chest.add(strap);

      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.07), bagMat);
      pouch.position.set(0.18, -0.03, 0.05);
      pouch.rotation.z = -0.1;
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.02), goldMat);
      clasp.position.set(0.23, -0.02, 0.06);
      this.joints.hips.add(pouch, clasp);
    }

    if (activeAcc.includes('acc_camera')) {
      const camMat = new THREE.MeshStandardMaterial({ color: 0x2c323b, roughness: 0.38, metalness: 0.45 });
      const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.078, 0.055), camMat);
      camBody.position.set(0, 0.04, 0.155);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.04, 14), goldMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 0.04, 0.19);
      this.joints.chest.add(camBody, lens);
    }

    if (activeAcc.includes('acc_compass')) {
      const compassCase = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 16), goldMat);
      compassCase.rotation.z = Math.PI / 2;
      compassCase.position.set(-0.175, -0.01, 0.06);
      this.joints.hips.add(compassCase);
    }

    // --- HELD PROPS ATTACHED STRICTLY TO RIGHT HAND SOCKET ---
    this.handBookMesh = new THREE.Group();
    const bookCover = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.22, 0.034),
      new THREE.MeshStandardMaterial({ color: 0x1d5b49, roughness: 0.6 }),
    );
    const bookPages = new THREE.Mesh(
      new THREE.BoxGeometry(0.156, 0.205, 0.026),
      new THREE.MeshStandardMaterial({ color: 0xf9f1dc, roughness: 0.85 }),
    );
    bookPages.position.x = 0.008;
    this.handBookMesh.add(bookCover, bookPages);
    this.handBookMesh.visible = false;
    this.joints.handPropSocket.add(this.handBookMesh);

    this.handPassportMesh = new THREE.Group();
    const passCover = new THREE.Mesh(
      new THREE.BoxGeometry(0.135, 0.185, 0.024),
      new THREE.MeshStandardMaterial({ color: 0x7b1d1d, roughness: 0.45, metalness: 0.14 }),
    );
    const passEmblem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.027, 16),
      goldMat,
    );
    passEmblem.rotation.x = Math.PI / 2;
    this.handPassportMesh.add(passCover, passEmblem);
    this.handPassportMesh.visible = false;
    this.joints.handPropSocket.add(this.handPassportMesh);
  }

  public setState(nextState: Rig3DAnimationState) {
    if (this.state === 'WALK' && nextState === 'IDLE') {
      this.stopBlend = 1.0;
    }
    this.state = nextState;
    if (nextState === 'HOLD_BOOK' || nextState === 'SIT') {
      this.setHeldProp('book');
    } else if (nextState === 'RECEIVE') {
      this.setHeldProp('passport');
    } else if (this.handBookMesh?.visible) {
      this.setHeldProp('none');
    }
  }

  public getState(): Rig3DAnimationState {
    return this.state;
  }

  public setHeldProp(prop: 'none' | 'book' | 'passport') {
    if (this.handBookMesh) this.handBookMesh.visible = prop === 'book';
    if (this.handPassportMesh) this.handPassportMesh.visible = prop === 'passport';
  }

  public setTurnVelocity(angularVel: number) {
    this.turnTilt = THREE.MathUtils.clamp(angularVel * 0.18, -0.22, 0.22);
  }

  /**
   * Advances skeletal animation with smooth exponential blending and distance-synced walk cadence.
   * Zero per-frame allocations.
   */
  public update(dt: number, moveSpeedUnitsPerSec = 0, reducedMotion = false) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
    this.animTime += safeDt;

    // 1. Autonomous natural blinking (randomized 2.8s - 6.0s interval)
    if (!reducedMotion && this.leftEyeLid && this.rightEyeLid) {
      if (this.isBlinking) {
        this.blinkProgress += safeDt / 0.15;
        const closeFactor = Math.sin(Math.min(1, this.blinkProgress) * Math.PI);
        const sy = 0.08 + closeFactor * 1.15;
        this.leftEyeLid.scale.y = sy;
        this.rightEyeLid.scale.y = sy;
        if (this.blinkProgress >= 1) {
          this.isBlinking = false;
          this.blinkProgress = 0;
          this.leftEyeLid.scale.y = 0.08;
          this.rightEyeLid.scale.y = 0.08;
          this.blinkTimer = 2.8 + Math.random() * 3.2;
        }
      } else {
        this.blinkTimer -= safeDt;
        if (this.blinkTimer <= 0) {
          this.isBlinking = true;
          this.blinkProgress = 0;
        }
      }
    }

    // 2. Smooth pose target calculation for all 12 states
    const dampLambda = reducedMotion ? 18 : 11;
    let hipY = 0.78;
    let hipRotY = 0;
    let spineRotX = 0;
    let spineRotZ = 0;
    let headRotX = 0;
    let headRotY = 0;

    let lShoulderX = 0;
    let lShoulderZ = 0.12;
    let lElbowX = -0.14;
    let lWristZ = 0;

    let rShoulderX = 0;
    let rShoulderZ = -0.12;
    let rElbowX = -0.14;
    let rWristZ = 0;

    let lHipX = 0;
    let lKneeX = 0;
    let lAnkleX = 0;
    let rHipX = 0;
    let rKneeX = 0;
    let rAnkleX = 0;

    let flapFrontX = -0.03;
    let flapBackX = 0.03;

    const t = this.animTime;
    const breath = reducedMotion ? 0 : Math.sin(t * 2.1);

    if (this.state === 'WALK') {
      // Stride frequency synced to real world velocity so feet NEVER slide/skate
      const effectiveSpeed = moveSpeedUnitsPerSec > 0.1 ? moveSpeedUnitsPerSec : 3.2;
      this.walkPhase += safeDt * effectiveSpeed * 2.65;
      const s = Math.sin(this.walkPhase);
      const c = Math.cos(this.walkPhase);

      hipY = 0.78 + Math.abs(c) * 0.042;
      hipRotY = s * 0.08;
      spineRotX = 0.06;
      spineRotZ = -this.turnTilt;

      // Alternating natural leg lift & knee bend
      lHipX = s * 0.54;
      lKneeX = Math.max(0, -c) * 0.62 + 0.06;
      lAnkleX = -lHipX * 0.25;

      rHipX = -s * 0.54;
      rKneeX = Math.max(0, c) * 0.62 + 0.06;
      rAnkleX = -rHipX * 0.25;

      // Counter-swinging arms with natural elbow flex
      lShoulderX = -s * 0.48;
      lElbowX = -0.22 - Math.max(0, s) * 0.22;
      rShoulderX = s * 0.48;
      rElbowX = -0.22 - Math.max(0, -s) * 0.22;

      // Flowing Ao Dai panels react naturally to walking cadence
      flapFrontX = -0.12 - Math.abs(s) * 0.14;
      flapBackX = 0.16 + Math.abs(s) * 0.18;
    } else if (this.state === 'WAVE') {
      // Full anatomical shoulder -> elbow -> wrist greeting wave!
      hipY = 0.78 + breath * 0.008;
      spineRotZ = -0.05;
      headRotY = Math.sin(t * 2.2) * 0.08;
      rShoulderX = -0.28;
      rShoulderZ = -2.35;
      rElbowX = -0.55 + Math.sin(t * 7.2) * 0.28;
      rWristZ = Math.sin(t * 7.2) * 0.34;
      lShoulderZ = 0.16;
      lElbowX = -0.18;
    } else if (this.state === 'TALK') {
      hipY = 0.78 + breath * 0.008;
      headRotX = Math.sin(t * 3.8) * 0.07;
      headRotY = Math.sin(t * 1.9) * 0.1;
      lShoulderX = -0.35 + Math.sin(t * 3.2) * 0.14;
      lElbowX = -0.68 + Math.cos(t * 3.2) * 0.18;
      rShoulderX = -0.42 + Math.cos(t * 2.8) * 0.16;
      rElbowX = -0.74 + Math.sin(t * 2.8) * 0.2;
    } else if (this.state === 'LISTEN') {
      hipY = 0.78 + breath * 0.006;
      headRotX = 0.06 + Math.max(0, Math.sin(t * 2.1)) * 0.11;
      spineRotX = 0.04;
      lShoulderZ = 0.12;
      rShoulderZ = -0.12;
      lElbowX = -0.25;
      rElbowX = -0.25;
    } else if (this.state === 'POINT') {
      // Natural directional pointing gesture (e.g., Teacher pointing to main entrance)
      hipY = 0.78 + breath * 0.007;
      hipRotY = -0.14;
      headRotY = 0.16;
      rShoulderX = -1.25;
      rShoulderZ = -0.32;
      rElbowX = -0.12;
      lShoulderZ = 0.16;
      lElbowX = -0.2;
    } else if (this.state === 'RECEIVE') {
      // Reaching forward smoothly with both hands to receive Heritage Passport
      hipY = 0.78 + breath * 0.006;
      spineRotX = 0.08;
      headRotX = 0.1;
      rShoulderX = -0.92;
      rShoulderZ = -0.12;
      rElbowX = -0.52;
      lShoulderX = -0.82;
      lShoulderZ = 0.14;
      lElbowX = -0.58;
    } else if (this.state === 'HOLD_BOOK') {
      hipY = 0.78 + breath * 0.006;
      headRotX = 0.12;
      rShoulderX = -0.78;
      rShoulderZ = -0.15;
      rElbowX = -0.92;
      lShoulderX = -0.65;
      lShoulderZ = 0.22;
      lElbowX = -0.85;
    } else if (this.state === 'SIT') {
      // Natural seated reading posture on 0.44m chair/booth bench holding a book
      hipY = 0.50 + breath * 0.004;
      spineRotX = 0.06;
      headRotX = 0.16 + Math.sin(t * 1.1) * 0.03;
      headRotY = Math.sin(t * 0.7) * 0.08;
      lHipX = -1.42;
      lKneeX = 1.38;
      rHipX = -1.42;
      rKneeX = 1.38;
      rShoulderX = -0.68;
      rShoulderZ = -0.14;
      rElbowX = -0.92;
      lShoulderX = -0.62;
      lShoulderZ = 0.18;
      lElbowX = -0.88;
      flapFrontX = -1.15;
    } else if (this.state === 'CELEBRATE') {
      const hop = reducedMotion ? 0 : Math.abs(Math.sin(t * 5.2));
      hipY = 0.78 + hop * 0.11;
      lShoulderZ = 2.45;
      lElbowX = -0.35 + Math.sin(t * 6.5) * 0.18;
      rShoulderZ = -2.45;
      rElbowX = -0.35 - Math.sin(t * 6.5) * 0.18;
      headRotX = -0.1;
    } else if (this.state === 'TURN') {
      hipY = 0.78 + breath * 0.008;
      spineRotZ = -this.turnTilt;
      lHipX = 0.12;
      rHipX = -0.12;
    } else {
      // IDLE or STOP (gentle natural weight shift + breathing)
      if (this.stopBlend > 0) {
        this.stopBlend = Math.max(0, this.stopBlend - safeDt * 3.5);
        spineRotX = this.stopBlend * 0.05;
      }
      hipY = 0.78 + breath * 0.01;
      spineRotZ = reducedMotion ? 0 : Math.sin(t * 0.9) * 0.025;
      headRotY = reducedMotion ? 0 : Math.sin(t * 0.65) * 0.07;
      lShoulderZ = 0.11 + breath * 0.015;
      rShoulderZ = -0.11 - breath * 0.015;
      lElbowX = -0.16;
      rElbowX = -0.16;
      flapFrontX = -0.03 - breath * 0.015;
      flapBackX = 0.03 + breath * 0.015;
    }

    // 3. Apply smooth damped interpolation to every joint
    const j = this.joints;
    j.hips.position.y = THREE.MathUtils.damp(j.hips.position.y, hipY, dampLambda, safeDt);
    j.hips.rotation.y = THREE.MathUtils.damp(j.hips.rotation.y, hipRotY, dampLambda, safeDt);
    j.spine.rotation.x = THREE.MathUtils.damp(j.spine.rotation.x, spineRotX, dampLambda, safeDt);
    j.spine.rotation.z = THREE.MathUtils.damp(j.spine.rotation.z, spineRotZ, dampLambda, safeDt);
    j.head.rotation.x = THREE.MathUtils.damp(j.head.rotation.x, headRotX, dampLambda, safeDt);
    j.head.rotation.y = THREE.MathUtils.damp(j.head.rotation.y, headRotY, dampLambda, safeDt);

    j.leftShoulder.rotation.x = THREE.MathUtils.damp(j.leftShoulder.rotation.x, lShoulderX, dampLambda, safeDt);
    j.leftShoulder.rotation.z = THREE.MathUtils.damp(j.leftShoulder.rotation.z, lShoulderZ, dampLambda, safeDt);
    j.leftElbow.rotation.x = THREE.MathUtils.damp(j.leftElbow.rotation.x, lElbowX, dampLambda, safeDt);
    j.leftWrist.rotation.z = THREE.MathUtils.damp(j.leftWrist.rotation.z, lWristZ, dampLambda, safeDt);

    j.rightShoulder.rotation.x = THREE.MathUtils.damp(j.rightShoulder.rotation.x, rShoulderX, dampLambda, safeDt);
    j.rightShoulder.rotation.z = THREE.MathUtils.damp(j.rightShoulder.rotation.z, rShoulderZ, dampLambda, safeDt);
    j.rightElbow.rotation.x = THREE.MathUtils.damp(j.rightElbow.rotation.x, rElbowX, dampLambda, safeDt);
    j.rightWrist.rotation.z = THREE.MathUtils.damp(j.rightWrist.rotation.z, rWristZ, dampLambda, safeDt);

    j.leftHip.rotation.x = THREE.MathUtils.damp(j.leftHip.rotation.x, lHipX, dampLambda, safeDt);
    j.leftKnee.rotation.x = THREE.MathUtils.damp(j.leftKnee.rotation.x, lKneeX, dampLambda, safeDt);
    j.leftAnkle.rotation.x = THREE.MathUtils.damp(j.leftAnkle.rotation.x, lAnkleX, dampLambda, safeDt);

    j.rightHip.rotation.x = THREE.MathUtils.damp(j.rightHip.rotation.x, rHipX, dampLambda, safeDt);
    j.rightKnee.rotation.x = THREE.MathUtils.damp(j.rightKnee.rotation.x, rKneeX, dampLambda, safeDt);
    j.rightAnkle.rotation.x = THREE.MathUtils.damp(j.rightAnkle.rotation.x, rAnkleX, dampLambda, safeDt);

    j.aoDaiFrontFlap.rotation.x = THREE.MathUtils.damp(j.aoDaiFrontFlap.rotation.x, flapFrontX, dampLambda, safeDt);
    j.aoDaiBackFlap.rotation.x = THREE.MathUtils.damp(j.aoDaiBackFlap.rotation.x, flapBackX, dampLambda, safeDt);
  }
}
