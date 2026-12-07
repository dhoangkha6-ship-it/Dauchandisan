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
  /** Subtle horizontal weight-shift sway (natural standing balance) */
  pelvisShiftX: number;
  pelvisTiltDeg: number;
  /** Always 1 — zero full-body Y-scaling for breathing; use shoulderLiftY instead */
  chestScaleY: number;
  /** Subtle anatomical ribcage & shoulder breathing lift in SVG units */
  shoulderLiftY: number;
  chestTiltDeg: number;
  headTiltDeg: number;
  headNodY: number;
  /** Subtle horizontal eye/head look-around offset during idle */
  eyeGazeX: number;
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
 * Pure bone kinematics evaluator for all character animation states (Visual Upgrade V2.0 §VI).
 * - Guarantees continuous anatomical pivots with zero limb detachment.
 * - Replaces whole-body scale breathing with ribcage/shoulder micro-lift, subtle weight shift,
 *   and gentle idle look-around eye gaze.
 */
export function evaluateCharacterPose(
  state: CharacterAnimationState,
  timeSec: number,
  isTalking = false,
): CharacterKinematicsPose {
  const breathe = Math.sin(timeSec * 1.9);
  const weightShift = Math.sin(timeSec * 0.62);
  const lookWave = Math.sin(timeSec * 0.48);
  const lookHold = Math.abs(lookWave) > 0.68 ? Math.sign(lookWave) * ((Math.abs(lookWave) - 0.68) / 0.32) : 0;
  const talkPulse = isTalking || state === 'TALK' ? Math.max(0, Math.sin(timeSec * 12.2)) : 0;

  const base: CharacterKinematicsPose = {
    pelvisY: 0,
    pelvisShiftX: weightShift * 1.15,
    pelvisTiltDeg: weightShift * 0.65,
    chestScaleY: 1,
    shoulderLiftY: -breathe * 0.9,
    chestTiltDeg: -weightShift * 0.85,
    headTiltDeg: lookHold * 2.4 + Math.sin(timeSec * 1.1) * 0.8,
    headNodY: -breathe * 0.45,
    eyeGazeX: lookHold * 1.35,
    leftShoulderDeg: 5 + breathe * 1.4,
    leftElbowDeg: -7 - breathe * 0.8,
    rightShoulderDeg: -5 - breathe * 1.4,
    rightElbowDeg: 7 + breathe * 0.8,
    leftHipDeg: -weightShift * 0.6,
    leftKneeDeg: 0,
    rightHipDeg: -weightShift * 0.6,
    rightKneeDeg: 0,
    skirtSwayDeg: weightShift * 0.9,
    shadowScaleX: 1,
    mouthOpen: talkPulse * 0.78,
    holdItem: 'none',
  };

  switch (state) {
    case 'WALK':
    case 'RUN': {
      const freq = state === 'RUN' ? 9.4 : 6.4;
      const stride = Math.sin(timeSec * freq);
      const liftL = Math.max(0, Math.cos(timeSec * freq));
      const liftR = Math.max(0, -Math.cos(timeSec * freq));
      const amp = state === 'RUN' ? 1.25 : 1.0;
      return {
        ...base,
        pelvisY: -Math.abs(stride) * 2.4 * amp,
        pelvisShiftX: stride * 0.9,
        pelvisTiltDeg: stride * 1.6,
        shoulderLiftY: -Math.abs(stride) * 0.6,
        chestTiltDeg: -stride * 2.0,
        headTiltDeg: stride * 1.1,
        headNodY: Math.abs(stride) * 0.75,
        eyeGazeX: 0,
        leftShoulderDeg: -stride * 21 * amp,
        leftElbowDeg: -10 - Math.max(0, -stride) * 16 * amp,
        rightShoulderDeg: stride * 21 * amp,
        rightElbowDeg: 10 + Math.max(0, stride) * 16 * amp,
        leftHipDeg: stride * 18 * amp,
        leftKneeDeg: -liftL * 20 * amp,
        rightHipDeg: -stride * 18 * amp,
        rightKneeDeg: -liftR * 20 * amp,
        skirtSwayDeg: -stride * 4.8 * amp,
        shadowScaleX: 0.95 + Math.abs(stride) * 0.11,
      };
    }

    case 'TURN': {
      const sway = Math.sin(timeSec * 4.2);
      return {
        ...base,
        pelvisShiftX: sway * 1.6,
        pelvisTiltDeg: sway * 2.2,
        chestTiltDeg: sway * 2.8,
        headTiltDeg: sway * 3.8,
        eyeGazeX: sway * 1.5,
        leftShoulderDeg: 9 + sway * 7,
        rightShoulderDeg: -9 + sway * 7,
        leftHipDeg: sway * 5,
        rightHipDeg: -sway * 5,
      };
    }

    case 'STOP': {
      return {
        ...base,
        pelvisY: 0.6,
        pelvisShiftX: 0,
        chestTiltDeg: 1.1,
        eyeGazeX: 0,
        leftShoulderDeg: 7,
        rightShoulderDeg: -7,
      };
    }

    case 'WAVE': {
      const waveOsc = Math.sin(timeSec * 6.8);
      return {
        ...base,
        pelvisShiftX: -0.9,
        chestTiltDeg: -2.2,
        headTiltDeg: -3.6 + waveOsc * 1.2,
        eyeGazeX: 0.3,
        leftShoulderDeg: 7,
        leftElbowDeg: -9,
        // Right upper arm raised smoothly from shoulder socket, elbow bent & waving cleanly
        rightShoulderDeg: -112 + waveOsc * 7,
        rightElbowDeg: -36 + waveOsc * 20,
      };
    }

    case 'TALK': {
      const gest = Math.sin(timeSec * 4.0);
      return {
        ...base,
        headTiltDeg: Math.sin(timeSec * 2.6) * 3.4,
        headNodY: Math.sin(timeSec * 5.2) * 0.85,
        eyeGazeX: Math.sin(timeSec * 1.8) * 0.6,
        leftShoulderDeg: 15 + gest * 6.5,
        leftElbowDeg: -26 - gest * 7,
        rightShoulderDeg: -22 - gest * 9,
        rightElbowDeg: 30 + gest * 9,
        mouthOpen: 0.24 + Math.max(0, Math.sin(timeSec * 12.2)) * 0.72,
      };
    }

    case 'LISTEN':
    case 'THINK': {
      return {
        ...base,
        headTiltDeg: 4.8 + Math.sin(timeSec * 1.7) * 1.4,
        headNodY: Math.sin(timeSec * 2.2) * 0.9,
        eyeGazeX: 0.4,
        rightShoulderDeg: -24,
        rightElbowDeg: 44,
      };
    }

    case 'POINT': {
      return {
        ...base,
        chestTiltDeg: 2.2,
        headTiltDeg: 2.4,
        eyeGazeX: 1.2,
        leftShoulderDeg: 9,
        rightShoulderDeg: -74 + Math.sin(timeSec * 2.8) * 2.6,
        rightElbowDeg: 7,
      };
    }

    case 'HOLD_BOOK':
    case 'READ': {
      return {
        ...base,
        headTiltDeg: state === 'READ' ? 4.5 : 2.2,
        headNodY: state === 'READ' ? 1.8 : 0.4,
        eyeGazeX: 0,
        leftShoulderDeg: 22,
        leftElbowDeg: -44,
        rightShoulderDeg: -22,
        rightElbowDeg: 44,
        holdItem: 'book',
      };
    }

    case 'SIT': {
      return {
        ...base,
        pelvisY: 16,
        leftHipDeg: -28,
        leftKneeDeg: 34,
        rightHipDeg: 28,
        rightKneeDeg: -34,
        leftShoulderDeg: 14,
        leftElbowDeg: -24,
        rightShoulderDeg: -14,
        rightElbowDeg: 24,
      };
    }

    case 'RECEIVE': {
      return {
        ...base,
        chestTiltDeg: -1.4,
        headTiltDeg: -1.8,
        eyeGazeX: 0,
        leftShoulderDeg: 30,
        leftElbowDeg: -50,
        rightShoulderDeg: -30,
        rightElbowDeg: 50,
        holdItem: 'passport',
      };
    }

    case 'CELEBRATE': {
      const hop = Math.abs(Math.sin(timeSec * 5.2));
      return {
        ...base,
        pelvisY: -hop * 6.0,
        pelvisShiftX: 0,
        headTiltDeg: Math.sin(timeSec * 5.2) * 4.0,
        eyeGazeX: 0,
        leftShoulderDeg: 118 + Math.sin(timeSec * 10.4) * 7,
        leftElbowDeg: -16,
        rightShoulderDeg: -118 - Math.sin(timeSec * 10.4) * 7,
        rightElbowDeg: 16,
        shadowScaleX: 1 - hop * 0.14,
        mouthOpen: 0.62,
      };
    }

    case 'IDLE':
    default:
      return base;
  }
}

export function getSkinPalette(skinToneId?: string): {
  base: string;
  highlight: string;
  shadow: string;
  blush: string;
} {
  switch (skinToneId) {
    case 'skin_warm':
      return { base: '#e9b88e', highlight: '#f6d2b2', shadow: '#c98e62', blush: '#de836f' };
    case 'skin_bright':
      return { base: '#fbe2cb', highlight: '#fff1e4', shadow: '#dfba9b', blush: '#f09a90' };
    case 'skin_natural':
    default:
      return { base: '#f4cfb0', highlight: '#fde4cd', shadow: '#d4a17c', blush: '#e98d82' };
  }
}

export function getHairPalette(hairColorId?: string): {
  base: string;
  dark: string;
  highlight: string;
} {
  switch (hairColorId) {
    case 'hair_dark_espresso':
      return { base: '#2a1d16', dark: '#160f0b', highlight: '#523b2d' };
    case 'hair_warm_amber':
      return { base: '#8d5024', dark: '#5a3013', highlight: '#c27f48' };
    case 'hair_chestnut':
    default:
      return { base: '#57331f', dark: '#361d10', highlight: '#8a583b' };
  }
}
