import type { CharacterAnimationState } from '../types/character.types';

export type CharacterRoleArchetype = 'STUDENT' | 'TEACHER' | 'LIBRARIAN';
export type CharacterViewAngle = 'front' | 'left' | 'right' | 'back';

export const REQUIRED_ANIMATION_STATES: readonly CharacterAnimationState[] = [
  'IDLE',
  'WALK',
  'TURN',
  'STOP',
  'WAVE',
  'TALK',
  'LISTEN',
  'POINT',
  'HOLD_BOOK',
  'RECEIVE',
  'CELEBRATE',
] as const;

export interface CharacterKinematicsPose {
  /** Vertical pelvis bob in SVG units (positive = down) */
  pelvisY: number;
  pelvisTiltDeg: number;
  chestScaleY: number;
  chestTiltDeg: number;
  headTiltDeg: number;
  headNodY: number;
  leftShoulderDeg: number;
  leftElbowDeg: number;
  rightShoulderDeg: number;
  rightElbowDeg: number;
  leftHipDeg: number;
  leftKneeDeg: number;
  rightHipDeg: number;
  rightKneeDeg: number;
  skirtSwayDeg: number;
  shadowScaleX: number;
  mouthOpen: number;
  holdItem: 'none' | 'book' | 'passport';
}

export interface AccessoryCompatibilityResult {
  active: string[];
  suppressed: Array<{ id: string; reason: string }>;
}

/**
 * Pure accessory compatibility resolver (§12.3).
 * Prevents clipping combinations by cleanly yielding conflicting items with an explanation.
 */
export function resolveCompatibleAccessories(
  accessoryIds: readonly string[],
  outfitId?: string,
): AccessoryCompatibilityResult {
  const unique = Array.from(new Set(accessoryIds));
  const active: string[] = [];
  const suppressed: Array<{ id: string; reason: string }> = [];

  const hasHat = unique.includes('acc_pith_hat');
  const hasBackpack = unique.includes('acc_backpack');
  const isAoDai = outfitId === 'outfit_ao_dai_white' || outfitId === 'outfit_ao_dai_hue';

  for (const id of unique) {
    if (id === 'acc_hair_ribbon' && hasHat) {
      suppressed.push({
        id,
        reason: 'Phụ kiện tóc tạm ẩn khi đội Mũ khám phá để tránh xuyên qua vành mũ.',
      });
      continue;
    }
    if (id === 'acc_scarf' && isAoDai) {
      suppressed.push({
        id,
        reason: 'Khăn quàng đỏ tạm ẩn khi mặc Áo dài cổ cao để giữ form cổ áo trang nhã.',
      });
      continue;
    }
    if (id === 'acc_crossbody_bag' && hasBackpack && unique.includes('acc_camera')) {
      suppressed.push({
        id,
        reason: 'Túi đeo chéo tạm ẩn khi đã đeo đồng thời Ba lô và Máy ảnh để tránh chồng dây đeo.',
      });
      continue;
    }
    active.push(id);
  }

  return { active, suppressed };
}

/**
 * Maps turntable yaw angle (radians) to discrete artistic facing view
 * so studio 360° preview shows front, 3/4 left, 3/4 right, and rear cleanly.
 */
export function resolveViewAngleFromYaw(
  yaw: number | undefined,
  facing: 'left' | 'right' = 'right',
): { view: CharacterViewAngle; flipX: boolean } {
  if (yaw === undefined) {
    return { view: 'front', flipX: facing === 'left' };
  }
  // Normalize into [-PI, PI]
  const norm = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  const abs = Math.abs(norm);
  if (abs > 2.15) {
    return { view: 'back', flipX: norm < 0 };
  }
  if (abs > 0.72) {
    return { view: norm < 0 ? 'left' : 'right', flipX: norm < 0 };
  }
  return { view: 'front', flipX: norm < -0.15 };
}

/**
 * Pure bone kinematics evaluator for all 11 animation states (§11.3).
 * Guarantees continuous anatomical pivots with zero limb detachment.
 */
export function evaluateCharacterPose(
  state: CharacterAnimationState,
  timeSec: number,
  isTalking = false,
): CharacterKinematicsPose {
  const breathe = Math.sin(timeSec * 2.1);
  const talkPulse = isTalking || state === 'TALK' ? Math.max(0, Math.sin(timeSec * 12.5)) : 0;

  const base: CharacterKinematicsPose = {
    pelvisY: 0,
    pelvisTiltDeg: 0,
    chestScaleY: 1 + breathe * 0.011,
    chestTiltDeg: Math.sin(timeSec * 1.1) * 0.8,
    headTiltDeg: Math.sin(timeSec * 1.35) * 1.6,
    headNodY: breathe * -0.5,
    leftShoulderDeg: 6 + breathe * 1.8,
    leftElbowDeg: -8,
    rightShoulderDeg: -6 - breathe * 1.8,
    rightElbowDeg: 8,
    leftHipDeg: 0,
    leftKneeDeg: 0,
    rightHipDeg: 0,
    rightKneeDeg: 0,
    skirtSwayDeg: Math.sin(timeSec * 1.4) * 1.1,
    shadowScaleX: 1,
    mouthOpen: talkPulse * 0.8,
    holdItem: 'none',
  };

  switch (state) {
    case 'WALK':
    case 'RUN': {
      const freq = state === 'RUN' ? 9.5 : 6.8;
      const stride = Math.sin(timeSec * freq);
      const liftL = Math.max(0, Math.cos(timeSec * freq));
      const liftR = Math.max(0, -Math.cos(timeSec * freq));
      return {
        ...base,
        pelvisY: -Math.abs(stride) * 2.6,
        pelvisTiltDeg: stride * 1.8,
        chestTiltDeg: -stride * 2.1,
        headTiltDeg: stride * 1.4,
        headNodY: Math.abs(stride) * 0.8,
        leftShoulderDeg: -stride * 22,
        leftElbowDeg: -10 - Math.max(0, -stride) * 14,
        rightShoulderDeg: stride * 22,
        rightElbowDeg: 10 + Math.max(0, stride) * 14,
        leftHipDeg: stride * 19,
        leftKneeDeg: -liftL * 18,
        rightHipDeg: -stride * 19,
        rightKneeDeg: -liftR * 18,
        skirtSwayDeg: -stride * 5.2,
        shadowScaleX: 0.94 + Math.abs(stride) * 0.12,
      };
    }

    case 'TURN': {
      const sway = Math.sin(timeSec * 4.5);
      return {
        ...base,
        pelvisTiltDeg: sway * 2.4,
        chestTiltDeg: sway * 3.2,
        headTiltDeg: sway * 4.0,
        leftShoulderDeg: 10 + sway * 8,
        rightShoulderDeg: -10 + sway * 8,
        leftHipDeg: sway * 6,
        rightHipDeg: -sway * 6,
      };
    }

    case 'STOP': {
      return {
        ...base,
        pelvisY: 0.8,
        chestTiltDeg: 1.4,
        leftShoulderDeg: 8,
        rightShoulderDeg: -8,
      };
    }

    case 'WAVE': {
      const waveOsc = Math.sin(timeSec * 7.2);
      return {
        ...base,
        chestTiltDeg: -2.5,
        headTiltDeg: -4.5 + waveOsc * 1.5,
        leftShoulderDeg: 8,
        leftElbowDeg: -10,
        // Right upper arm raised smoothly from shoulder, elbow bent upward & waving
        rightShoulderDeg: -116 + waveOsc * 8,
        rightElbowDeg: -38 + waveOsc * 22,
      };
    }

    case 'TALK': {
      const gest = Math.sin(timeSec * 4.2);
      return {
        ...base,
        headTiltDeg: Math.sin(timeSec * 2.8) * 3.8,
        headNodY: Math.sin(timeSec * 5.6) * 0.9,
        leftShoulderDeg: 16 + gest * 7,
        leftElbowDeg: -28 - gest * 8,
        rightShoulderDeg: -24 - gest * 10,
        rightElbowDeg: 32 + gest * 10,
        mouthOpen: 0.25 + Math.max(0, Math.sin(timeSec * 12.5)) * 0.75,
      };
    }

    case 'LISTEN':
    case 'THINK': {
      return {
        ...base,
        headTiltDeg: 5.5 + Math.sin(timeSec * 1.8) * 1.8,
        headNodY: Math.sin(timeSec * 2.4) * 1.1,
        rightShoulderDeg: -26,
        rightElbowDeg: 46,
      };
    }

    case 'POINT': {
      return {
        ...base,
        chestTiltDeg: 2.5,
        headTiltDeg: 2.8,
        leftShoulderDeg: 10,
        rightShoulderDeg: -78 + Math.sin(timeSec * 3.0) * 3,
        rightElbowDeg: 8,
      };
    }

    case 'HOLD_BOOK': {
      return {
        ...base,
        headTiltDeg: 2.5,
        leftShoulderDeg: 24,
        leftElbowDeg: -46,
        rightShoulderDeg: -24,
        rightElbowDeg: 46,
        holdItem: 'book',
      };
    }

    case 'RECEIVE': {
      return {
        ...base,
        chestTiltDeg: -1.5,
        headTiltDeg: -2.0,
        leftShoulderDeg: 32,
        leftElbowDeg: -52,
        rightShoulderDeg: -32,
        rightElbowDeg: 52,
        holdItem: 'passport',
      };
    }

    case 'CELEBRATE': {
      const hop = Math.abs(Math.sin(timeSec * 5.4));
      return {
        ...base,
        pelvisY: -hop * 6.5,
        headTiltDeg: Math.sin(timeSec * 5.4) * 4.5,
        leftShoulderDeg: 122 + Math.sin(timeSec * 10.8) * 8,
        leftElbowDeg: -18,
        rightShoulderDeg: -122 - Math.sin(timeSec * 10.8) * 8,
        rightElbowDeg: 18,
        shadowScaleX: 1 - hop * 0.14,
        mouthOpen: 0.65,
      };
    }

    case 'IDLE':
    default:
      return base;
  }
}

export function getSkinPalette(skinToneId?: string): {
  base: string;
  shadow: string;
  blush: string;
} {
  switch (skinToneId) {
    case 'skin_warm':
      return { base: '#ebb88e', shadow: '#d1986c', blush: '#e08976' };
    case 'skin_bright':
      return { base: '#fde4ce', shadow: '#e7c2a5', blush: '#f29e96' };
    case 'skin_natural':
    default:
      return { base: '#f7d2b4', shadow: '#dfaf8a', blush: '#ec9288' };
  }
}

export function getHairPalette(hairColorId?: string): {
  base: string;
  dark: string;
  highlight: string;
} {
  switch (hairColorId) {
    case 'hair_dark_espresso':
      return { base: '#2b1d15', dark: '#18100c', highlight: '#4c3629' };
    case 'hair_warm_amber':
      return { base: '#8e5124', dark: '#5e3214', highlight: '#ba7641' };
    case 'hair_chestnut':
    default:
      return { base: '#593420', dark: '#391f12', highlight: '#825236' };
  }
}
