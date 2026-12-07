import type { AttachmentPointId, BoneId, RigCharacterId } from '../rigging/characterRigConfig';

export interface EquipmentBindingRule {
  accessoryId: string;
  label: string;
  attachmentPoints: AttachmentPointId[];
  parentBone: BoneId;
  compatibleRigs: RigCharacterId[];
  conflictsWith: string[];
  layerDescription: string;
  verified: boolean;
}

/**
 * EquipmentManager binding table — every accessory is bound to a real bone & attachment point
 * rather than pasted onto arbitrary screen coordinates.
 * Backpack cleanly splits into BACK (behind torso) + FRONT_STRAPS (in front of shoulders).
 * Compass binds to RIGHT_HAND so it moves organically during WAVE and WALK.
 */
export const EQUIPMENT_BINDING_RULES: readonly EquipmentBindingRule[] = [
  {
    accessoryId: 'acc_pith_hat',
    label: 'Mũ thám hiểm',
    attachmentPoints: ['HEAD_TOP'],
    parentBone: 'head',
    compatibleRigs: ['boy', 'girl'],
    conflictsWith: [],
    layerDescription: 'Layer 11 Front Accessories (gắn bone Head — xoay theo đầu)',
    verified: true,
  },
  {
    accessoryId: 'acc_glasses',
    label: 'Kính trí thức',
    attachmentPoints: ['FACE_EYES'],
    parentBone: 'head',
    compatibleRigs: ['boy', 'girl'],
    conflictsWith: [],
    layerDescription: 'Layer 11 Front Accessories (gắn bone Head — khớp tâm mắt & sống mũi)',
    verified: true,
  },
  {
    accessoryId: 'acc_backpack',
    label: 'Balo hành trình',
    attachmentPoints: ['BACK', 'FRONT_STRAPS'],
    parentBone: 'chest',
    compatibleRigs: ['boy', 'girl'],
    conflictsWith: [],
    layerDescription: 'Tách 2 lớp: Layer 01 Rear Accessories (thân balo) + Layer 10 Front Straps (dây đeo vai)',
    verified: true,
  },
  {
    accessoryId: 'acc_scarf',
    label: 'Khăn quàng đỏ',
    attachmentPoints: ['NECK'],
    parentBone: 'chest',
    compatibleRigs: ['boy', 'girl'],
    conflictsWith: [],
    layerDescription: 'Layer 11 Front Accessories (gắn bone Chest/Neck — ôm cổ áo polo)',
    verified: true,
  },
  {
    accessoryId: 'acc_camera',
    label: 'Máy ảnh di sản',
    attachmentPoints: ['CHEST_FRONT'],
    parentBone: 'chest',
    compatibleRigs: ['boy', 'girl'],
    conflictsWith: [],
    layerDescription: 'Layer 11 Front Accessories (gắn bone Chest — dây đeo cổ cố định trước ngực)',
    verified: true,
  },
  {
    accessoryId: 'acc_compass',
    label: 'La bàn định hướng',
    attachmentPoints: ['RIGHT_HAND'],
    parentBone: 'rightShoulder',
    compatibleRigs: ['boy', 'girl'],
    conflictsWith: [],
    layerDescription: 'Layer 12 Handheld Items (gắn khớp bàn tay phải — vẫy & vung cùng cánh tay)',
    verified: true,
  },
] as const;

export interface CharacterAssetManifestEntry {
  assetId: string;
  filePath: string;
  compatibleCharacter: RigCharacterId;
  supportedAnimations: string[];
  canvasDimensions: string;
  layerOrder: number;
  status: 'READY' | 'PENDING';
}

export const CHARACTER_ASSET_REGISTRY: readonly CharacterAssetManifestEntry[] = [
  // Boy base + 6 articulated body parts
  { assetId: 'CHAR-BOY-BASE', filePath: '/assets/characters/boy-base.png', compatibleCharacter: 'boy', supportedAnimations: ['IDLE', 'BLINK', 'WAVE', 'WALK', 'TALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 4, status: 'READY' },
  { assetId: 'CHAR-BOY-HEAD', filePath: '/assets/characters/body-parts/boy/head.png', compatibleCharacter: 'boy', supportedAnimations: ['IDLE', 'BLINK', 'WAVE', 'WALK', 'TALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 8, status: 'READY' },
  { assetId: 'CHAR-BOY-TORSO', filePath: '/assets/characters/body-parts/boy/torso.png', compatibleCharacter: 'boy', supportedAnimations: ['IDLE', 'WAVE', 'WALK', 'TALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 6, status: 'READY' },
  { assetId: 'CHAR-BOY-LARM', filePath: '/assets/characters/body-parts/boy/left-arm.png', compatibleCharacter: 'boy', supportedAnimations: ['IDLE', 'WAVE', 'WALK', 'TALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 7, status: 'READY' },
  { assetId: 'CHAR-BOY-RARM', filePath: '/assets/characters/body-parts/boy/right-arm.png', compatibleCharacter: 'boy', supportedAnimations: ['IDLE', 'WAVE', 'WALK', 'TALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 7, status: 'READY' },
  { assetId: 'CHAR-BOY-LLEG', filePath: '/assets/characters/body-parts/boy/left-leg.png', compatibleCharacter: 'boy', supportedAnimations: ['IDLE', 'WALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 5, status: 'READY' },
  { assetId: 'CHAR-BOY-RLEG', filePath: '/assets/characters/body-parts/boy/right-leg.png', compatibleCharacter: 'boy', supportedAnimations: ['IDLE', 'WALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 5, status: 'READY' },
  // Girl base + 6 articulated body parts
  { assetId: 'CHAR-GIRL-BASE', filePath: '/assets/characters/girl-base.png', compatibleCharacter: 'girl', supportedAnimations: ['IDLE', 'BLINK', 'WAVE', 'WALK', 'TALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 4, status: 'READY' },
  { assetId: 'CHAR-GIRL-HEAD', filePath: '/assets/characters/body-parts/girl/head.png', compatibleCharacter: 'girl', supportedAnimations: ['IDLE', 'BLINK', 'WAVE', 'WALK', 'TALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 8, status: 'READY' },
  { assetId: 'CHAR-GIRL-TORSO', filePath: '/assets/characters/body-parts/girl/torso.png', compatibleCharacter: 'girl', supportedAnimations: ['IDLE', 'WAVE', 'WALK', 'TALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 6, status: 'READY' },
  { assetId: 'CHAR-GIRL-LARM', filePath: '/assets/characters/body-parts/girl/left-arm.png', compatibleCharacter: 'girl', supportedAnimations: ['IDLE', 'WAVE', 'WALK', 'TALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 7, status: 'READY' },
  { assetId: 'CHAR-GIRL-RARM', filePath: '/assets/characters/body-parts/girl/right-arm.png', compatibleCharacter: 'girl', supportedAnimations: ['IDLE', 'WAVE', 'WALK', 'TALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 7, status: 'READY' },
  { assetId: 'CHAR-GIRL-LLEG', filePath: '/assets/characters/body-parts/girl/left-leg.png', compatibleCharacter: 'girl', supportedAnimations: ['IDLE', 'WALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 5, status: 'READY' },
  { assetId: 'CHAR-GIRL-RLEG', filePath: '/assets/characters/body-parts/girl/right-leg.png', compatibleCharacter: 'girl', supportedAnimations: ['IDLE', 'WALK', 'CELEBRATE'], canvasDimensions: '768x1024', layerOrder: 5, status: 'READY' },
  // Teacher NPC base + 6 articulated body parts
  { assetId: 'NPC-TEACHER-BASE', filePath: '/assets/characters/npc/teacher-base.png', compatibleCharacter: 'teacher', supportedAnimations: ['IDLE', 'BLINK', 'WAVE', 'TALK'], canvasDimensions: '768x1024', layerOrder: 4, status: 'READY' },
  { assetId: 'NPC-TEACHER-HEAD', filePath: '/assets/characters/body-parts/teacher/head.png', compatibleCharacter: 'teacher', supportedAnimations: ['IDLE', 'BLINK', 'WAVE', 'TALK'], canvasDimensions: '768x1024', layerOrder: 8, status: 'READY' },
  { assetId: 'NPC-TEACHER-TORSO', filePath: '/assets/characters/body-parts/teacher/torso.png', compatibleCharacter: 'teacher', supportedAnimations: ['IDLE', 'WAVE', 'TALK'], canvasDimensions: '768x1024', layerOrder: 6, status: 'READY' },
  { assetId: 'NPC-TEACHER-LARM', filePath: '/assets/characters/body-parts/teacher/left-arm.png', compatibleCharacter: 'teacher', supportedAnimations: ['IDLE', 'WAVE', 'TALK'], canvasDimensions: '768x1024', layerOrder: 7, status: 'READY' },
  { assetId: 'NPC-TEACHER-RARM', filePath: '/assets/characters/body-parts/teacher/right-arm.png', compatibleCharacter: 'teacher', supportedAnimations: ['IDLE', 'WAVE', 'TALK'], canvasDimensions: '768x1024', layerOrder: 7, status: 'READY' },
  { assetId: 'NPC-TEACHER-LLEG', filePath: '/assets/characters/body-parts/teacher/left-leg.png', compatibleCharacter: 'teacher', supportedAnimations: ['IDLE'], canvasDimensions: '768x1024', layerOrder: 5, status: 'READY' },
  { assetId: 'NPC-TEACHER-RLEG', filePath: '/assets/characters/body-parts/teacher/right-leg.png', compatibleCharacter: 'teacher', supportedAnimations: ['IDLE'], canvasDimensions: '768x1024', layerOrder: 5, status: 'READY' },
] as const;

export function getEquipmentBinding(accessoryId: string): EquipmentBindingRule | undefined {
  return EQUIPMENT_BINDING_RULES.find((rule) => rule.accessoryId === accessoryId);
}

export function filterCompatibleAccessories(
  accessoryIds: string[],
  rigId: RigCharacterId,
): string[] {
  return accessoryIds.filter((id) => {
    const rule = getEquipmentBinding(id);
    return Boolean(rule && rule.verified && rule.compatibleRigs.includes(rigId));
  });
}
