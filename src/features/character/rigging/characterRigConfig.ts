import { CharacterGender } from '../../../domain/types/enums';

export type RigCharacterId = 'boy' | 'girl' | 'teacher';

export type BoneId =
  | 'root'
  | 'pelvis'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | 'leftShoulder'
  | 'rightShoulder'
  | 'leftHip'
  | 'rightHip';

export type AttachmentPointId =
  | 'HEAD_TOP'
  | 'FACE_EYES'
  | 'NECK'
  | 'CHEST_FRONT'
  | 'BACK'
  | 'FRONT_STRAPS'
  | 'LEFT_HAND'
  | 'RIGHT_HAND'
  | 'WAIST';

export interface BoneDefinition {
  id: BoneId;
  parent: BoneId | null;
  /** Pivot in normalized 768x1024 space */
  pivotX: number;
  pivotY: number;
  minRotationDeg: number;
  maxRotationDeg: number;
}

export interface EyeSocketRect {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface AttachmentTransform {
  pointId: AttachmentPointId;
  parentBone: BoneId;
  x: number;
  y: number;
  rotationDeg: number;
  scale: number;
  layerOrder: number;
}

export interface CharacterRigDefinition {
  rigId: RigCharacterId;
  canvasWidth: 768;
  canvasHeight: 1024;
  footAnchorY: number;
  baseSpritePath: string;
  parts: {
    head: string;
    torso: string;
    leftArm: string;
    rightArm: string;
    leftLeg: string;
    rightLeg: string;
  };
  bones: Record<BoneId, BoneDefinition>;
  face: {
    leftEye: EyeSocketRect;
    rightEye: EyeSocketRect;
    mouthX: number;
    mouthY: number;
    eyelidSkinHex: string;
    lashHex: string;
    cheekBlushHex: string;
  };
  attachments: Record<AttachmentPointId, AttachmentTransform>;
}

/**
 * Calibrated 2.5D Articulated Rig Configurations measured directly from the 768x1024
 * approved boy-base.png, girl-base.png, and teacher-base.png sprites.
 */
export const CHARACTER_RIG_REGISTRY: Record<RigCharacterId, CharacterRigDefinition> = {
  boy: {
    rigId: 'boy',
    canvasWidth: 768,
    canvasHeight: 1024,
    footAnchorY: 1012,
    baseSpritePath: '/assets/characters/boy-base.png',
    parts: {
      head: '/assets/characters/body-parts/boy/head.png',
      torso: '/assets/characters/body-parts/boy/torso.png',
      leftArm: '/assets/characters/body-parts/boy/left-arm.png',
      rightArm: '/assets/characters/body-parts/boy/right-arm.png',
      leftLeg: '/assets/characters/body-parts/boy/left-leg.png',
      rightLeg: '/assets/characters/body-parts/boy/right-leg.png',
    },
    bones: {
      root: { id: 'root', parent: null, pivotX: 384, pivotY: 1012, minRotationDeg: -10, maxRotationDeg: 10 },
      pelvis: { id: 'pelvis', parent: 'root', pivotX: 384, pivotY: 675, minRotationDeg: -8, maxRotationDeg: 8 },
      spine: { id: 'spine', parent: 'pelvis', pivotX: 384, pivotY: 590, minRotationDeg: -10, maxRotationDeg: 10 },
      chest: { id: 'chest', parent: 'spine', pivotX: 384, pivotY: 495, minRotationDeg: -10, maxRotationDeg: 10 },
      neck: { id: 'neck', parent: 'chest', pivotX: 382, pivotY: 396, minRotationDeg: -12, maxRotationDeg: 12 },
      head: { id: 'head', parent: 'neck', pivotX: 382, pivotY: 386, minRotationDeg: -14, maxRotationDeg: 14 },
      leftShoulder: { id: 'leftShoulder', parent: 'chest', pivotX: 304, pivotY: 434, minRotationDeg: -45, maxRotationDeg: 135 },
      rightShoulder: { id: 'rightShoulder', parent: 'chest', pivotX: 464, pivotY: 434, minRotationDeg: -135, maxRotationDeg: 45 },
      leftHip: { id: 'leftHip', parent: 'pelvis', pivotX: 340, pivotY: 685, minRotationDeg: -32, maxRotationDeg: 32 },
      rightHip: { id: 'rightHip', parent: 'pelvis', pivotX: 428, pivotY: 685, minRotationDeg: -32, maxRotationDeg: 32 },
    },
    face: {
      leftEye: { cx: 336, cy: 294, rx: 22, ry: 18 },
      rightEye: { cx: 418, cy: 293, rx: 22, ry: 18 },
      mouthX: 378,
      mouthY: 339,
      eyelidSkinHex: '#fccda9',
      lashHex: '#3a1e13',
      cheekBlushHex: '#f79c84',
    },
    attachments: {
      HEAD_TOP: { pointId: 'HEAD_TOP', parentBone: 'head', x: 382, y: 158, rotationDeg: -1, scale: 1.0, layerOrder: 95 },
      FACE_EYES: { pointId: 'FACE_EYES', parentBone: 'head', x: 377, y: 294, rotationDeg: 0, scale: 1.0, layerOrder: 90 },
      NECK: { pointId: 'NECK', parentBone: 'chest', x: 384, y: 404, rotationDeg: 0, scale: 1.0, layerOrder: 62 },
      CHEST_FRONT: { pointId: 'CHEST_FRONT', parentBone: 'chest', x: 384, y: 486, rotationDeg: 0, scale: 0.94, layerOrder: 66 },
      BACK: { pointId: 'BACK', parentBone: 'chest', x: 384, y: 492, rotationDeg: 0, scale: 0.96, layerOrder: 8 },
      FRONT_STRAPS: { pointId: 'FRONT_STRAPS', parentBone: 'chest', x: 384, y: 472, rotationDeg: 0, scale: 1.0, layerOrder: 58 },
      LEFT_HAND: { pointId: 'LEFT_HAND', parentBone: 'leftShoulder', x: 260, y: 696, rotationDeg: 0, scale: 1.0, layerOrder: 76 },
      RIGHT_HAND: { pointId: 'RIGHT_HAND', parentBone: 'rightShoulder', x: 506, y: 694, rotationDeg: -6, scale: 0.96, layerOrder: 76 },
      WAIST: { pointId: 'WAIST', parentBone: 'pelvis', x: 452, y: 604, rotationDeg: 0, scale: 0.9, layerOrder: 68 },
    },
  },
  girl: {
    rigId: 'girl',
    canvasWidth: 768,
    canvasHeight: 1024,
    footAnchorY: 1012,
    baseSpritePath: '/assets/characters/girl-base.png',
    parts: {
      head: '/assets/characters/body-parts/girl/head.png',
      torso: '/assets/characters/body-parts/girl/torso.png',
      leftArm: '/assets/characters/body-parts/girl/left-arm.png',
      rightArm: '/assets/characters/body-parts/girl/right-arm.png',
      leftLeg: '/assets/characters/body-parts/girl/left-leg.png',
      rightLeg: '/assets/characters/body-parts/girl/right-leg.png',
    },
    bones: {
      root: { id: 'root', parent: null, pivotX: 392, pivotY: 1012, minRotationDeg: -10, maxRotationDeg: 10 },
      pelvis: { id: 'pelvis', parent: 'root', pivotX: 392, pivotY: 665, minRotationDeg: -8, maxRotationDeg: 8 },
      spine: { id: 'spine', parent: 'pelvis', pivotX: 392, pivotY: 545, minRotationDeg: -10, maxRotationDeg: 10 },
      chest: { id: 'chest', parent: 'spine', pivotX: 392, pivotY: 465, minRotationDeg: -10, maxRotationDeg: 10 },
      neck: { id: 'neck', parent: 'chest', pivotX: 392, pivotY: 374, minRotationDeg: -12, maxRotationDeg: 12 },
      head: { id: 'head', parent: 'neck', pivotX: 394, pivotY: 364, minRotationDeg: -14, maxRotationDeg: 14 },
      leftShoulder: { id: 'leftShoulder', parent: 'chest', pivotX: 312, pivotY: 412, minRotationDeg: -45, maxRotationDeg: 135 },
      rightShoulder: { id: 'rightShoulder', parent: 'chest', pivotX: 454, pivotY: 412, minRotationDeg: -135, maxRotationDeg: 45 },
      leftHip: { id: 'leftHip', parent: 'pelvis', pivotX: 352, pivotY: 705, minRotationDeg: -30, maxRotationDeg: 30 },
      rightHip: { id: 'rightHip', parent: 'pelvis', pivotX: 428, pivotY: 705, minRotationDeg: -30, maxRotationDeg: 30 },
    },
    face: {
      leftEye: { cx: 372, cy: 263, rx: 20, ry: 16 },
      rightEye: { cx: 444, cy: 263, rx: 18, ry: 16 },
      mouthX: 412,
      mouthY: 308,
      eyelidSkinHex: '#fad0b5',
      lashHex: '#3a1e13',
      cheekBlushHex: '#fa9d86',
    },
    attachments: {
      HEAD_TOP: { pointId: 'HEAD_TOP', parentBone: 'head', x: 394, y: 152, rotationDeg: 2, scale: 0.96, layerOrder: 95 },
      FACE_EYES: { pointId: 'FACE_EYES', parentBone: 'head', x: 408, y: 263, rotationDeg: 0, scale: 0.94, layerOrder: 90 },
      NECK: { pointId: 'NECK', parentBone: 'chest', x: 392, y: 382, rotationDeg: 0, scale: 0.95, layerOrder: 62 },
      CHEST_FRONT: { pointId: 'CHEST_FRONT', parentBone: 'chest', x: 392, y: 456, rotationDeg: 0, scale: 0.9, layerOrder: 66 },
      BACK: { pointId: 'BACK', parentBone: 'chest', x: 388, y: 468, rotationDeg: 0, scale: 0.92, layerOrder: 8 },
      FRONT_STRAPS: { pointId: 'FRONT_STRAPS', parentBone: 'chest', x: 390, y: 448, rotationDeg: 0, scale: 0.95, layerOrder: 58 },
      LEFT_HAND: { pointId: 'LEFT_HAND', parentBone: 'leftShoulder', x: 266, y: 652, rotationDeg: 0, scale: 0.95, layerOrder: 76 },
      RIGHT_HAND: { pointId: 'RIGHT_HAND', parentBone: 'rightShoulder', x: 514, y: 650, rotationDeg: -8, scale: 0.92, layerOrder: 76 },
      WAIST: { pointId: 'WAIST', parentBone: 'pelvis', x: 448, y: 546, rotationDeg: 0, scale: 0.88, layerOrder: 68 },
    },
  },
  teacher: {
    rigId: 'teacher',
    canvasWidth: 768,
    canvasHeight: 1024,
    footAnchorY: 1012,
    baseSpritePath: '/assets/characters/npc/teacher-base.png',
    parts: {
      head: '/assets/characters/body-parts/teacher/head.png',
      torso: '/assets/characters/body-parts/teacher/torso.png',
      leftArm: '/assets/characters/body-parts/teacher/left-arm.png',
      rightArm: '/assets/characters/body-parts/teacher/right-arm.png',
      leftLeg: '/assets/characters/body-parts/teacher/left-leg.png',
      rightLeg: '/assets/characters/body-parts/teacher/right-leg.png',
    },
    bones: {
      root: { id: 'root', parent: null, pivotX: 384, pivotY: 1012, minRotationDeg: -8, maxRotationDeg: 8 },
      pelvis: { id: 'pelvis', parent: 'root', pivotX: 384, pivotY: 850, minRotationDeg: -6, maxRotationDeg: 6 },
      spine: { id: 'spine', parent: 'pelvis', pivotX: 384, pivotY: 560, minRotationDeg: -8, maxRotationDeg: 8 },
      chest: { id: 'chest', parent: 'spine', pivotX: 384, pivotY: 455, minRotationDeg: -8, maxRotationDeg: 8 },
      neck: { id: 'neck', parent: 'chest', pivotX: 384, pivotY: 356, minRotationDeg: -10, maxRotationDeg: 10 },
      head: { id: 'head', parent: 'neck', pivotX: 384, pivotY: 344, minRotationDeg: -12, maxRotationDeg: 12 },
      leftShoulder: { id: 'leftShoulder', parent: 'chest', pivotX: 304, pivotY: 386, minRotationDeg: -35, maxRotationDeg: 120 },
      rightShoulder: { id: 'rightShoulder', parent: 'chest', pivotX: 464, pivotY: 386, minRotationDeg: -120, maxRotationDeg: 35 },
      leftHip: { id: 'leftHip', parent: 'pelvis', pivotX: 344, pivotY: 875, minRotationDeg: -16, maxRotationDeg: 16 },
      rightHip: { id: 'rightHip', parent: 'pelvis', pivotX: 424, pivotY: 875, minRotationDeg: -16, maxRotationDeg: 16 },
    },
    face: {
      leftEye: { cx: 344, cy: 248, rx: 20, ry: 17 },
      rightEye: { cx: 423, cy: 247, rx: 20, ry: 17 },
      mouthX: 384,
      mouthY: 287,
      eyelidSkinHex: '#fad4b6',
      lashHex: '#3c2215',
      cheekBlushHex: '#f6a28f',
    },
    attachments: {
      HEAD_TOP: { pointId: 'HEAD_TOP', parentBone: 'head', x: 384, y: 132, rotationDeg: 0, scale: 1.0, layerOrder: 95 },
      FACE_EYES: { pointId: 'FACE_EYES', parentBone: 'head', x: 384, y: 248, rotationDeg: 0, scale: 1.0, layerOrder: 90 },
      NECK: { pointId: 'NECK', parentBone: 'chest', x: 384, y: 360, rotationDeg: 0, scale: 1.0, layerOrder: 62 },
      CHEST_FRONT: { pointId: 'CHEST_FRONT', parentBone: 'chest', x: 384, y: 430, rotationDeg: 0, scale: 1.0, layerOrder: 66 },
      BACK: { pointId: 'BACK', parentBone: 'chest', x: 384, y: 450, rotationDeg: 0, scale: 1.0, layerOrder: 8 },
      FRONT_STRAPS: { pointId: 'FRONT_STRAPS', parentBone: 'chest', x: 384, y: 420, rotationDeg: 0, scale: 1.0, layerOrder: 58 },
      LEFT_HAND: { pointId: 'LEFT_HAND', parentBone: 'leftShoulder', x: 204, y: 604, rotationDeg: 0, scale: 1.0, layerOrder: 76 },
      RIGHT_HAND: { pointId: 'RIGHT_HAND', parentBone: 'rightShoulder', x: 564, y: 604, rotationDeg: 0, scale: 1.0, layerOrder: 76 },
      WAIST: { pointId: 'WAIST', parentBone: 'pelvis', x: 446, y: 540, rotationDeg: 0, scale: 1.0, layerOrder: 68 },
    },
  },
};

export function resolveRigId(
  gender: CharacterGender,
  overrideRig?: RigCharacterId,
): RigCharacterId {
  if (overrideRig) return overrideRig;
  return gender === CharacterGender.FEMALE ? 'girl' : 'boy';
}

export function getRigDefinition(rigId: RigCharacterId): CharacterRigDefinition {
  return CHARACTER_RIG_REGISTRY[rigId];
}

export function getAttachmentPoint(
  rigId: RigCharacterId,
  pointId: AttachmentPointId,
): AttachmentTransform {
  return CHARACTER_RIG_REGISTRY[rigId].attachments[pointId];
}

export function toOriginPercent(pivotX: number, pivotY: number): string {
  return `${((pivotX / 768) * 100).toFixed(2)}% ${((pivotY / 1024) * 100).toFixed(2)}%`;
}
