import type { CSSProperties } from 'react';
import { CharacterGender } from '../../domain/types/enums';

export type Chibi2DPose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'wave'
  | 'talk'
  | 'observe'
  | 'read'
  | 'interact'
  | 'smile'
  | 'celebrate'
  | 'sit'
  | 'pickup'
  | 'point';

export type Chibi2DDirection = 'front' | 'back' | 'left' | 'right';
export type SpriteDirection2D = Chibi2DDirection | 'FRONT' | 'BACK' | 'LEFT' | 'RIGHT';
export type SpriteArchetype2D =
  | 'student_boy'
  | 'student_girl'
  | 'teacher'
  | 'teacher_male'
  | 'teacher_female'
  | 'librarian'
  | 'guide_scholar'
  | 'guide_archaeologist'
  | 'guide_historian'
  | 'guide_royal'
  | 'guide_curator'
  | 'guide_artisan'
  | 'guide_musician'
  | 'guide_ecologist'
  | 'guide_architect'
  | 'guide_modern'
  | (string & {});

export interface ChibiSprite2DProps {
  gender?: CharacterGender | 'MALE' | 'FEMALE';
  archetype?: SpriteArchetype2D;
  outfitId?: string;
  accessoryIds?: string[];
  skinToneId?: string;
  hairStyleId?: string;
  hairColorId?: string;
  faceId?: string;
  pose?: Chibi2DPose;
  animState?: string;
  direction?: SpriteDirection2D;
  /** Height of the character sprite in px (width scales cleanly to THCS proportions) */
  sizePx?: number;
  /** Whether to show soft ground contact shadow below feet */
  showGroundShadow?: boolean;
  showShadow?: boolean;
  /** Optional static mode (disables motion for reducedMotion or print portraits) */
  reducedMotion?: boolean;
  staticPose?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const SKIN_PALETTES: Record<string, { base: string; shade: string; blush: string }> = {
  skin_natural: { base: '#FCE0C8', shade: '#E6B997', blush: '#F49A9A' },
  skin_warm: { base: '#F1C59C', shade: '#D49B6B', blush: '#E78A7F' },
  skin_bright: { base: '#FFEBD9', shade: '#EDC4A6', blush: '#F6A5A5' },
};

const HAIR_PALETTES: Record<string, { base: string; shade: string; highlight: string }> = {
  hair_chestnut: { base: '#7B4B2D', shade: '#4D2D18', highlight: '#B0754D' },
  hair_dark_espresso: { base: '#34241D', shade: '#1E1410', highlight: '#63483B' },
  hair_warm_amber: { base: '#A96B32', shade: '#744419', highlight: '#D59A5B' },
};

interface OutfitColors {
  topMain: string;
  topShade: string;
  topCollar: string;
  trim: string;
  bottomMain: string;
  bottomShade: string;
  shoeMain: string;
  shoeSole: string;
  isAoDai: boolean;
  isVest: boolean;
  hasTie: boolean;
  hasExplorerPockets: boolean;
}

function getOutfitPalette(outfitId: string | undefined, isFemale: boolean): OutfitColors {
  switch (outfitId) {
    case 'outfit_white_shirt':
      return {
        topMain: '#FFFFFF',
        topShade: '#E4EAF0',
        topCollar: '#FFFFFF',
        trim: '#D94336',
        bottomMain: '#233454',
        bottomShade: '#16233B',
        shoeMain: isFemale ? '#2B364B' : '#26344B',
        shoeSole: '#FFFFFF',
        isAoDai: false,
        isVest: false,
        hasTie: true,
        hasExplorerPockets: false,
      };
    case 'outfit_ao_dai_mint':
      return {
        topMain: '#A6DFC5',
        topShade: '#7CC4A5',
        topCollar: '#BCEAD5',
        trim: '#F7FAF8',
        bottomMain: '#F8F9FA',
        bottomShade: '#DEE4EA',
        shoeMain: '#F3EDE3',
        shoeSole: '#DFD5C5',
        isAoDai: true,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_teacher_male':
      return {
        topMain: '#D8B78C',
        topShade: '#BC9668',
        topCollar: '#A8D0F0',
        trim: '#8FBDE6',
        bottomMain: '#273D63',
        bottomShade: '#1A2B48',
        shoeMain: '#5C3B28',
        shoeSole: '#3D2518',
        isAoDai: false,
        isVest: true,
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_ao_dai_white':
    case 'aodai_trang':
      return {
        topMain: '#FCFCF9',
        topShade: '#E5E9EF',
        topCollar: '#F4F6F9',
        trim: '#D9C28B',
        bottomMain: '#F1F4F8',
        bottomShade: '#D7DFE8',
        shoeMain: '#D8B78C',
        shoeSole: '#FFF8EC',
        isAoDai: true,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_ao_dai_hue':
    case 'outfit_ao_dai_purple':
    case 'aodai_tim_hue':
      return {
        topMain: '#7653A8',
        topShade: '#563982',
        topCollar: '#8B67BE',
        trim: '#F4C76A',
        bottomMain: '#FAF3DF',
        bottomShade: '#E5D5B0',
        shoeMain: '#5C3B88',
        shoeSole: '#F7E7C2',
        isAoDai: true,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_ao_dai_pink':
    case 'aodai_nu_truyen_thong':
      return {
        topMain: '#F48FB1',
        topShade: '#D8678F',
        topCollar: '#F9B4CB',
        trim: '#FFF3D6',
        bottomMain: '#FFFDF8',
        bottomShade: '#E8E0D4',
        shoeMain: '#C75B80',
        shoeSole: '#FFF8EC',
        isAoDai: true,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_ao_dai_navy':
    case 'aodai_nam_truyen_thong':
      return {
        topMain: '#23408C',
        topShade: '#182C66',
        topCollar: '#3054AE',
        trim: '#F0C667',
        bottomMain: '#F7F3E7',
        bottomShade: '#DFD6C0',
        shoeMain: '#303946',
        shoeSole: '#E8E2D4',
        isAoDai: true,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_ao_dai_jade':
    case 'aodai_xanh_ngoc':
      return {
        topMain: '#1B9C7C',
        topShade: '#12735B',
        topCollar: '#2FB996',
        trim: '#F7E3A8',
        bottomMain: '#F8FAF8',
        bottomShade: '#DCE7E3',
        shoeMain: '#1E5B4D',
        shoeSole: '#F7F3E7',
        isAoDai: true,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_ao_dai_red':
    case 'aodai_do':
      return {
        topMain: '#C82D2B',
        topShade: '#971D1B',
        topCollar: '#DC413E',
        trim: '#F6CC67',
        bottomMain: '#FBF2DC',
        bottomShade: '#E6D4AE',
        shoeMain: '#8A1C1A',
        shoeSole: '#F8E7BF',
        isAoDai: true,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_ao_dai_gold':
    case 'aodai_vang_nhat':
      return {
        topMain: '#EAB646',
        topShade: '#C78E23',
        topCollar: '#F6CB69',
        trim: '#9C2824',
        bottomMain: '#FFFDF6',
        bottomShade: '#E8DEC6',
        shoeMain: '#9E6F1A',
        shoeSole: '#FFF7E3',
        isAoDai: true,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_field_trip':
      return {
        topMain: '#1E88B8',
        topShade: '#15678E',
        topCollar: '#4FB0DA',
        trim: '#F4C76A',
        bottomMain: '#294059',
        bottomShade: '#1B2D40',
        shoeMain: '#384654',
        shoeSole: '#F7F8FA',
        isAoDai: false,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: true,
      };
    case 'outfit_explorer':
      return {
        topMain: '#D7B780',
        topShade: '#B69156',
        topCollar: '#C7A266',
        trim: '#357D68',
        bottomMain: '#475F4A',
        bottomShade: '#314434',
        shoeMain: '#744D31',
        shoeSole: '#E8D9BE',
        isAoDai: false,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: true,
      };
    case 'uniform_default':
    default:
      // V10.0 LOCKED DEFAULT: ĐỒNG PHỤC THCS FPT SCHOOL HUẾ — Orange polo (#F58220, ZERO logo), navy trousers / pleated skirt
      return {
        topMain: '#F58220',
        topShade: '#D8690D',
        topCollar: '#FF9A3E',
        trim: '#FFFFFF',
        bottomMain: '#233554',
        bottomShade: '#17253D',
        shoeMain: '#303946',
        shoeSole: '#F7F8FA',
        isAoDai: false,
        isVest: false,
        hasTie: false,
        hasExplorerPockets: false,
      };
  }
}

/** Refined warm-brown storybook ink matching welcome_hero_keyart_v8.jpg (no harsh black outlines) */
const INK = '#4A3123';

/**
 * V10.0 Unified Multi-Part 2D Animated THCS Character System (Single Source of Truth).
 * - Matches homepage visual reference (`welcome_hero_keyart_v8.jpg`): natural 5-to-5.5 head THCS middle-school proportions,
 *   warm delicate brown lineart, expressive anime/Ghibli eyes, FPT School Huế orange polo (ZERO logo), navy trousers / pleated skirt.
 * - Full 4-directional rendering: front, back, left, right.
 * - All 8 V10.0 animation states: idle, walk, talk, wave, observe, read, interact, celebrate (plus run, smile, sit, pickup, point).
 * - Supports student_boy, student_girl, teacher_male, teacher_female, librarian, and all heritage NPC archetypes.
 */
export function ChibiSprite2D({
  gender,
  archetype,
  outfitId,
  accessoryIds = [],
  skinToneId = 'skin_natural',
  hairStyleId = 'hair_default',
  hairColorId = 'hair_dark_espresso',
  faceId = 'face_cheerful',
  pose,
  animState,
  direction = 'front',
  sizePx = 190,
  showGroundShadow,
  showShadow,
  reducedMotion = false,
  staticPose = false,
  label,
  className = '',
  style,
}: ChibiSprite2DProps) {
  const archetypeLower = (archetype ?? '').toLowerCase();
  const isMaleTeacher =
    archetypeLower === 'teacher_male' ||
    archetypeLower.includes('archaeologist') ||
    archetypeLower.includes('artisan') ||
    archetypeLower.includes('ecologist') ||
    archetypeLower.includes('guard');
  const isArchetypeFemale =
    !isMaleTeacher &&
    (archetypeLower.includes('girl') ||
      archetypeLower === 'teacher' ||
      archetypeLower === 'teacher_female' ||
      archetypeLower.includes('librarian') ||
      archetypeLower.includes('imperial') ||
      archetypeLower.includes('royal') ||
      archetypeLower.includes('musician') ||
      archetypeLower.includes('curator') ||
      archetypeLower.includes('historian') ||
      archetypeLower.includes('planner') ||
      archetypeLower.includes('modern'));

  const isFemale =
    gender !== undefined ? String(gender).toUpperCase() === 'FEMALE' : isArchetypeFemale;

  const isAdult =
    archetypeLower.includes('teacher') ||
    archetypeLower.includes('librarian') ||
    archetypeLower.includes('guide_') ||
    archetypeLower.includes('guard');

  const resolvedOutfitId =
    outfitId ??
    (archetypeLower === 'teacher_male' || archetypeLower.includes('guard')
      ? 'outfit_teacher_male'
      : archetypeLower.includes('imperial') ||
          archetypeLower.includes('royal') ||
          archetypeLower.includes('musician') ||
          archetypeLower.includes('historian') ||
          archetypeLower.includes('curator')
        ? 'outfit_ao_dai_hue'
        : archetypeLower.includes('teacher') ||
            archetypeLower.includes('librarian') ||
            archetypeLower.includes('planner') ||
            archetypeLower.includes('modern')
          ? 'outfit_ao_dai_mint'
          : archetypeLower.includes('archaeologist') ||
              archetypeLower.includes('ecologist') ||
              archetypeLower.includes('artisan') ||
              archetypeLower.includes('architect')
            ? 'outfit_explorer'
            : 'uniform_default');

  const skin = SKIN_PALETTES[skinToneId] ?? SKIN_PALETTES.skin_natural;
  const hair = HAIR_PALETTES[hairColorId] ?? HAIR_PALETTES.hair_dark_espresso;
  const outfit = getOutfitPalette(resolvedOutfitId, isFemale);

  const hasBackpack = accessoryIds.includes('acc_backpack');
  const hasGlasses =
    accessoryIds.includes('acc_glasses') ||
    archetypeLower === 'teacher_male' ||
    archetypeLower.includes('scholar') ||
    archetypeLower.includes('curator');
  const hasNonLa = accessoryIds.some((id) => id === 'acc_non_la' || id.startsWith('hat_non_'));
  const nonLaVariant: 'CLASSIC' | 'POEM' | 'ART' = accessoryIds.includes('hat_non_la_nghe_thuat')
    ? 'ART'
    : accessoryIds.includes('hat_non_bai_tho')
      ? 'POEM'
      : 'CLASSIC';
  const hasHat =
    !hasNonLa &&
    (accessoryIds.includes('acc_pith_hat') ||
      archetypeLower.includes('archaeologist') ||
      archetypeLower.includes('ecologist'));
  const hasCamera = accessoryIds.includes('acc_camera');
  const hasCompass = accessoryIds.includes('acc_compass');
  const hasCrossbody = accessoryIds.includes('acc_crossbody_bag');
  const hasRibbon = accessoryIds.includes('acc_hair_ribbon');
  const hasScarf = accessoryIds.includes('acc_scarf');

  const normalizedDir = String(direction).toLowerCase() as Chibi2DDirection;
  const safeDirection: Chibi2DDirection =
    normalizedDir === 'back' || normalizedDir === 'left' || normalizedDir === 'right'
      ? normalizedDir
      : 'front';

  const normalizedAnimState = (animState ?? '').toLowerCase();
  const VALID_POSES: readonly Chibi2DPose[] = [
    'idle',
    'walk',
    'run',
    'wave',
    'talk',
    'observe',
    'read',
    'interact',
    'smile',
    'celebrate',
    'sit',
    'pickup',
    'point',
  ];
  const derivedPose: Chibi2DPose =
    pose ??
    (VALID_POSES.includes(normalizedAnimState as Chibi2DPose)
      ? (normalizedAnimState as Chibi2DPose)
      : 'idle');

  const isStatic = reducedMotion || staticPose;
  const effectiveGroundShadow = showGroundShadow ?? showShadow ?? true;

  // THCS natural aspect ratio (slender teen silhouette matching welcome_hero_keyart_v8.jpg)
  const widthPx = Math.round(sizePx * 0.64);
  const activePose: Chibi2DPose = isStatic ? 'idle' : derivedPose;
  const animClass = isStatic ? '' : `chibi2d-pose-${activePose}`;

  const isBack = safeDirection === 'back';
  const isSide = safeDirection === 'left' || safeDirection === 'right';
  const sideFlip = safeDirection === 'left' ? -1 : 1;

  const isHappySquint = activePose === 'smile' || activePose === 'celebrate' || faceId === 'face_gentle';
  const isTalking = activePose === 'talk';
  const isReading = activePose === 'read';
  const isObserving = activePose === 'observe';
  const isInteracting = activePose === 'interact' || activePose === 'pickup' || activePose === 'point';
  const isCurious = faceId === 'face_curious' || isObserving;
  const isDetermined = faceId === 'face_determined';
  const isScholarly = faceId === 'face_scholarly';
  const isPlayful = faceId === 'face_playful';
  const isProud = faceId === 'face_proud';
  const isCalm = faceId === 'face_calm';

  const resolvedHairStyle = hairStyleId || 'hair_default';
  const hasLongBackHair =
    resolvedHairStyle === 'hair_long_straight' ||
    resolvedHairStyle === 'hair_wavy_medium' ||
    resolvedHairStyle === 'hair_twin_braids' ||
    resolvedHairStyle === 'hair_bob_classic' ||
    resolvedHairStyle === 'hair_ponytail_high' ||
    resolvedHairStyle === 'hair_low_ponytail' ||
    (isFemale && resolvedHairStyle === 'hair_default');

  return (
    <div
      data-testid="chibi-sprite-2d"
      data-gender={isFemale ? 'FEMALE' : 'MALE'}
      data-outfit={resolvedOutfitId}
      data-hair-style={resolvedHairStyle}
      data-face={faceId}
      data-pose={activePose}
      data-direction={safeDirection}
      aria-label={label}
      className={`chibi2d-root relative inline-flex select-none flex-col items-center justify-end ${animClass} ${className}`}
      style={{
        width: `${widthPx}px`,
        height: `${sizePx}px`,
        ...style,
      }}
    >
      <style>{`
        @keyframes chibi2d-breathe {
          0%, 100% { transform: translateY(0px) scaleY(1); }
          50% { transform: translateY(-1.8px) scaleY(1.009); }
        }
        @keyframes chibi2d-blink {
          0%, 44%, 48%, 94%, 100% { transform: scaleY(1); }
          46%, 96% { transform: scaleY(0.08); }
        }
        @keyframes chibi2d-walk-bob {
          0%, 100% { transform: translateY(0px); }
          25% { transform: translateY(-3.5px); }
          50% { transform: translateY(0px); }
          75% { transform: translateY(-3.5px); }
        }
        @keyframes chibi2d-leg-l {
          0%, 100% { transform: rotate(-15deg); }
          50% { transform: rotate(15deg); }
        }
        @keyframes chibi2d-leg-r {
          0%, 100% { transform: rotate(15deg); }
          50% { transform: rotate(-15deg); }
        }
        @keyframes chibi2d-arm-l {
          0%, 100% { transform: rotate(13deg); }
          50% { transform: rotate(-14deg); }
        }
        @keyframes chibi2d-arm-r {
          0%, 100% { transform: rotate(-13deg); }
          50% { transform: rotate(14deg); }
        }
        @keyframes chibi2d-wave-arm {
          0%, 100% { transform: rotate(-122deg); }
          35% { transform: rotate(-146deg); }
          70% { transform: rotate(-112deg); }
        }
        @keyframes chibi2d-celebrate-jump {
          0%, 100% { transform: translateY(0px) scale(1); }
          40% { transform: translateY(-9px) scale(1.025); }
          65% { transform: translateY(-1.5px) scale(0.99); }
        }
        @keyframes chibi2d-talk-mouth {
          0%, 100% { transform: scaleY(0.65); }
          50% { transform: scaleY(1.18); }
        }
        @keyframes chibi2d-observe-lean {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-1.5px) rotate(2.2deg); }
        }
        @keyframes chibi2d-interact-reach {
          0%, 100% { transform: rotate(-42deg); }
          50% { transform: rotate(-64deg); }
        }
        @keyframes chibi2d-sparkle {
          0%, 100% { opacity: 0.35; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.15); }
        }
        .chibi2d-pose-idle .chibi2d-body { animation: chibi2d-breathe 3s ease-in-out infinite; }
        .chibi2d-pose-idle .chibi2d-eyes { transform-box: fill-box; transform-origin: center; animation: chibi2d-blink 4.4s ease-in-out infinite; }
        .chibi2d-pose-smile .chibi2d-body { animation: chibi2d-breathe 2.4s ease-in-out infinite; }
        .chibi2d-pose-walk .chibi2d-body { animation: chibi2d-walk-bob 0.58s ease-in-out infinite; }
        .chibi2d-pose-walk .chibi2d-leg-l { transform-box: fill-box; transform-origin: 50% 6%; animation: chibi2d-leg-l 0.58s ease-in-out infinite; }
        .chibi2d-pose-walk .chibi2d-leg-r { transform-box: fill-box; transform-origin: 50% 6%; animation: chibi2d-leg-r 0.58s ease-in-out infinite; }
        .chibi2d-pose-walk .chibi2d-arm-l { transform-box: fill-box; transform-origin: 50% 10%; animation: chibi2d-arm-l 0.58s ease-in-out infinite; }
        .chibi2d-pose-walk .chibi2d-arm-r { transform-box: fill-box; transform-origin: 50% 10%; animation: chibi2d-arm-r 0.58s ease-in-out infinite; }
        .chibi2d-pose-run .chibi2d-body { animation: chibi2d-walk-bob 0.4s ease-in-out infinite; }
        .chibi2d-pose-run .chibi2d-leg-l { transform-box: fill-box; transform-origin: 50% 6%; animation: chibi2d-leg-l 0.4s ease-in-out infinite; }
        .chibi2d-pose-run .chibi2d-leg-r { transform-box: fill-box; transform-origin: 50% 6%; animation: chibi2d-leg-r 0.4s ease-in-out infinite; }
        .chibi2d-pose-run .chibi2d-arm-l { transform-box: fill-box; transform-origin: 50% 10%; animation: chibi2d-arm-l 0.4s ease-in-out infinite; }
        .chibi2d-pose-run .chibi2d-arm-r { transform-box: fill-box; transform-origin: 50% 10%; animation: chibi2d-arm-r 0.4s ease-in-out infinite; }
        .chibi2d-pose-wave .chibi2d-body { animation: chibi2d-breathe 2.2s ease-in-out infinite; }
        .chibi2d-pose-wave .chibi2d-arm-r { transform-box: fill-box; transform-origin: 30% 12%; animation: chibi2d-wave-arm 0.72s ease-in-out infinite; }
        .chibi2d-pose-observe .chibi2d-body { animation: chibi2d-observe-lean 2.6s ease-in-out infinite; }
        .chibi2d-pose-observe .chibi2d-arm-r { transform-box: fill-box; transform-origin: 30% 12%; transform: rotate(-108deg); }
        .chibi2d-pose-read .chibi2d-body { animation: chibi2d-breathe 3.2s ease-in-out infinite; }
        .chibi2d-pose-read .chibi2d-arm-l { transform-box: fill-box; transform-origin: 65% 12%; transform: rotate(-28deg); }
        .chibi2d-pose-read .chibi2d-arm-r { transform-box: fill-box; transform-origin: 35% 12%; transform: rotate(28deg); }
        .chibi2d-pose-interact .chibi2d-arm-r { transform-box: fill-box; transform-origin: 30% 12%; animation: chibi2d-interact-reach 0.9s ease-in-out infinite; }
        .chibi2d-pose-point .chibi2d-arm-r { transform-box: fill-box; transform-origin: 30% 12%; transform: rotate(-68deg); }
        .chibi2d-pose-celebrate .chibi2d-body { animation: chibi2d-celebrate-jump 0.85s ease-in-out infinite; }
        .chibi2d-pose-celebrate .chibi2d-arm-l { transform-box: fill-box; transform-origin: 68% 12%; transform: rotate(135deg); }
        .chibi2d-pose-celebrate .chibi2d-arm-r { transform-box: fill-box; transform-origin: 32% 12%; transform: rotate(-135deg); }
        .chibi2d-pose-talk .chibi2d-body { animation: chibi2d-breathe 2.2s ease-in-out infinite; }
        .chibi2d-pose-talk .chibi2d-arm-r { transform-box: fill-box; transform-origin: 30% 12%; animation: chibi2d-arm-r 1.1s ease-in-out infinite; }
        .chibi2d-pose-talk .chibi2d-mouth { transform-box: fill-box; transform-origin: center; animation: chibi2d-talk-mouth 0.36s ease-in-out infinite; }
        .chibi2d-pose-sit .chibi2d-body { transform: translateY(12px); }
        .chibi2d-pose-pickup .chibi2d-body { transform: translateY(5px) rotate(3deg); }
        .chibi2d-spark { transform-box: fill-box; transform-origin: center; animation: chibi2d-sparkle 1.1s ease-in-out infinite; }
      `}</style>

      {/* Grounded perspective contact shadow directly at feet */}
      {effectiveGroundShadow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[2%] left-1/2 -translate-x-1/2 rounded-full"
          style={{
            width: `${Math.round(widthPx * 0.68)}px`,
            height: `${Math.max(7, Math.round(sizePx * 0.052))}px`,
            background:
              'radial-gradient(ellipse at center, rgba(35,24,14,0.34) 0%, rgba(35,24,14,0.12) 58%, rgba(35,24,14,0) 100%)',
          }}
        />
      )}

      {/* Articulated 2D THCS Storybook Anime SVG (~5.5-head ratio matching welcome_hero_keyart_v8.jpg) */}
      <svg
        viewBox="0 0 160 250"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={
          isAdult
            ? isFemale
              ? 'Nhân vật cô giáo / hướng dẫn viên 2D'
              : 'Nhân vật thầy giáo / chuyên gia 2D'
            : isFemale
              ? 'Nhân vật nữ sinh THCS 2D'
              : 'Nhân vật nam sinh THCS 2D'
        }
      >
        <g
          className="chibi2d-body"
          transform={isSide ? `translate(80 0) scale(${sideFlip} 1) translate(-80 0)` : undefined}
        >
          {/* Celebration / Wave / Interact Sparkles */}
          {(activePose === 'celebrate' || activePose === 'wave' || isInteracting) && !reducedMotion && (
            <g className="chibi2d-spark">
              <path
                d="M28 34 L31 27 L34 34 L41 37 L34 40 L31 47 L28 40 L21 37 Z"
                fill="#F7C948"
                stroke="#B8760A"
                strokeWidth="1.1"
              />
              <path
                d="M132 28 L134 23 L136 28 L141 30 L136 32 L134 37 L132 32 L127 30 Z"
                fill="#FF9F43"
                stroke="#B8560A"
                strokeWidth="1"
              />
            </g>
          )}

          {/* ================= BACKPACK (behind torso in FRONT / SIDE views) ================= */}
          {hasBackpack && !isBack && (
            <g>
              {isSide ? (
                <g>
                  <rect
                    x="41"
                    y="102"
                    width="22"
                    height="46"
                    rx="9"
                    fill={isFemale ? '#D97B93' : '#3E6A9C'}
                    stroke={INK}
                    strokeWidth="2.1"
                  />
                  <rect
                    x="44"
                    y="122"
                    width="15"
                    height="18"
                    rx="4"
                    fill={isFemale ? '#F3C77C' : '#5F8EC2'}
                    stroke={INK}
                    strokeWidth="1.8"
                  />
                </g>
              ) : (
                <rect
                  x="48"
                  y="102"
                  width="64"
                  height="44"
                  rx="11"
                  fill={isFemale ? '#D97B93' : '#3E6A9C'}
                  stroke={INK}
                  strokeWidth="2.1"
                />
              )}
            </g>
          )}

          {/* ================= REAR HAIR SILHOUETTE (12 Hairstyles Unified) ================= */}
          {hasLongBackHair && !isBack && (
            <g>
              {resolvedHairStyle === 'hair_long_straight' ? (
                <path
                  d={
                    isSide
                      ? 'M52 54 C42 74, 42 118, 49 144 L76 144 C78 118, 76 74, 72 54 Z'
                      : 'M46 54 C42 82, 43 122, 48 145 L112 145 C117 122, 118 82, 114 54 Z'
                  }
                  fill={hair.base}
                  stroke={INK}
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
              ) : resolvedHairStyle === 'hair_wavy_medium' ? (
                <path
                  d={
                    isSide
                      ? 'M52 56 C41 72, 47 92, 41 112 C49 124, 62 124, 70 116 L74 58 Z'
                      : 'M45 58 C38 76, 46 92, 42 114 C50 124, 64 123, 72 118 L88 118 C96 123, 110 124, 118 114 C114 92, 122 76, 115 58 Z'
                  }
                  fill={hair.base}
                  stroke={INK}
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
              ) : resolvedHairStyle === 'hair_bob_classic' ? (
                <path
                  d={
                    isSide
                      ? 'M50 54 C43 72, 45 92, 56 98 L78 96 L76 54 Z'
                      : 'M44 54 C39 74, 43 92, 56 97 L104 97 C117 92, 121 74, 116 54 Z'
                  }
                  fill={hair.base}
                  stroke={INK}
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
              ) : resolvedHairStyle === 'hair_twin_braids' ? (
                <g>
                  <path
                    d="M52 68 C44 82, 48 96, 44 114 C48 122, 54 122, 56 114 C58 98, 56 82, 58 68 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2"
                  />
                  {!isSide && (
                    <path
                      d="M108 68 C116 82, 112 96, 116 114 C112 122, 106 122, 104 114 C102 98, 104 82, 102 68 Z"
                      fill={hair.base}
                      stroke={INK}
                      strokeWidth="2"
                    />
                  )}
                  <circle cx="50" cy="114" r="3.4" fill="#F58220" stroke={INK} strokeWidth="1.4" />
                  {!isSide && <circle cx="110" cy="114" r="3.4" fill="#F58220" stroke={INK} strokeWidth="1.4" />}
                </g>
              ) : resolvedHairStyle === 'hair_ponytail_high' ? (
                <g>
                  <path
                    d={
                      isSide
                        ? 'M52 36 C32 34, 28 66, 42 84 C52 78, 56 60, 56 44 Z'
                        : 'M98 30 C118 28, 125 56, 115 76 C106 72, 102 58, 98 42 Z'
                    }
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                  <ellipse
                    cx={isSide ? '53' : '100'}
                    cy={isSide ? '39' : '34'}
                    rx="4.8"
                    ry="3.6"
                    fill="#E4577A"
                    stroke={INK}
                    strokeWidth="1.6"
                  />
                </g>
              ) : !isSide ? (
                <>
                  {/* Sleek THCS low ponytail / softly flowing rear hair */}
                  <path
                    d="M95 66 C113 70, 118 92, 108 106 C100 104, 96 92, 95 78 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                  <ellipse cx="99" cy="70" rx="4.5" ry="3.5" fill="#F58220" stroke={INK} strokeWidth="1.6" />
                  <path
                    d="M52 60 C48 76, 51 89, 57 94 L103 94 C109 89, 112 76, 108 60 Z"
                    fill={hair.shade}
                    opacity="0.85"
                  />
                </>
              ) : (
                <>
                  <path
                    d="M53 64 C36 69, 34 94, 46 108 C54 105, 58 92, 58 76 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                  <ellipse cx="55" cy="68" rx="4" ry="4.5" fill="#F58220" stroke={INK} strokeWidth="1.6" />
                </>
              )}
            </g>
          )}

          {/* ================= LEGS & SHOES (Natural THCS length!) ================= */}
          <g>
            {/* Left Leg */}
            <g className="chibi2d-leg-l">
              {outfit.isAoDai || !isFemale ? (
                /* Full-length trousers (Boy / Male Teacher / Áo Dài silk trousers) */
                <path
                  d={
                    isSide
                      ? 'M68 156 H84 L82 224 H67 Z'
                      : 'M59 156 H78 L75 224 H61 Z'
                  }
                  fill={outfit.bottomMain}
                  stroke={INK}
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
              ) : (
                /* THCS Girl leg below pleated skirt + white school socks */
                <>
                  <path
                    d={isSide ? 'M70 176 H82 L80 223 H69 Z' : 'M62 176 H75 L73 223 H63 Z'}
                    fill={skin.base}
                    stroke={INK}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <rect
                    x={isSide ? '69' : '62.5'}
                    y="206"
                    width={isSide ? '12' : '11.5'}
                    height="18"
                    rx="2"
                    fill="#FFFFFF"
                    stroke={INK}
                    strokeWidth="1.8"
                  />
                </>
              )}
              {/* Sneaker / Shoe */}
              <path
                d={
                  isSide
                    ? 'M64 224 C64 219, 88 219, 92 227 C93 231, 88 234, 74 234 L66 234 C62 234, 62 228, 64 224 Z'
                    : 'M56 225 C56 219, 76 219, 77 227 C77 232, 73 234, 65 234 C58 234, 55 231, 56 225 Z'
                }
                fill={outfit.shoeMain}
                stroke={INK}
                strokeWidth="2.1"
              />
              <path
                d={isSide ? 'M65 231.5 H90' : 'M57 231.5 H75'}
                stroke={outfit.shoeSole}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>

            {/* Right Leg */}
            <g className="chibi2d-leg-r">
              {outfit.isAoDai || !isFemale ? (
                <path
                  d={
                    isSide
                      ? 'M76 156 H92 L91 224 H76 Z'
                      : 'M82 156 H101 L99 224 H85 Z'
                  }
                  fill={outfit.bottomMain}
                  stroke={INK}
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
              ) : (
                <>
                  <path
                    d={isSide ? 'M78 176 H90 L89 223 H78 Z' : 'M85 176 H98 L97 223 H87 Z'}
                    fill={skin.base}
                    stroke={INK}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <rect
                    x={isSide ? '78' : '86'}
                    y="206"
                    width={isSide ? '12' : '11.5'}
                    height="18"
                    rx="2"
                    fill="#FFFFFF"
                    stroke={INK}
                    strokeWidth="1.8"
                  />
                </>
              )}
              <path
                d={
                  isSide
                    ? 'M74 224 C74 219, 98 219, 102 227 C103 231, 98 234, 84 234 L76 234 C72 234, 72 228, 74 224 Z'
                    : 'M83 227 C84 219, 104 219, 104 225 C105 231, 101 234, 94 234 C87 234, 83 232, 83 227 Z'
                }
                fill={outfit.shoeMain}
                stroke={INK}
                strokeWidth="2.1"
              />
              <path
                d={isSide ? 'M75 231.5 H100' : 'M85 231.5 H103'}
                stroke={outfit.shoeSole}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* ================= LEFT ARM ================= */}
          <g className="chibi2d-arm-l">
            <path
              d={
                isSide
                  ? 'M73 106 C67 120, 66 138, 70 152 C74 156, 80 153, 81 146 L83 118 Z'
                  : 'M55 104 C44 117, 41 136, 45 152 C49 156, 55 153, 57 146 L61 119 Z'
              }
              fill={outfit.isAoDai ? outfit.topMain : outfit.isVest ? outfit.topCollar : skin.base}
              stroke={INK}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            {!outfit.isAoDai && !outfit.isVest && (
              <path
                d={
                  isSide
                    ? 'M70 100 C65 106, 65 120, 73 124 L83 120 L82 101 Z'
                    : 'M57 99 C47 103, 43 116, 47 125 L59 121 L61 101 Z'
                }
                fill={outfit.topMain}
                stroke={INK}
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
            )}
            <circle
              cx={isSide ? '74' : '49'}
              cy="154"
              r="5.2"
              fill={skin.base}
              stroke={INK}
              strokeWidth="1.9"
            />
          </g>

          {/* ================= TORSO & UNIFORM ================= */}
          <g>
            {outfit.isAoDai ? (
              /* V28.3 §07 — Authentic Seamless Áo Dài (Collar -> Shoulder -> Fitted Waist -> Flowing Tà, ZERO waist cut!) */
              <g>
                {/* Wide silk trousers (quần lụa) visible cleanly at ankles & side slits */}
                <path
                  d={
                    isSide
                      ? 'M63 158 L58 219 H101 L96 158 Z'
                      : 'M59 158 L54 220 H76 L80 186 L84 220 H106 L101 158 Z'
                  }
                  fill={outfit.bottomMain}
                  stroke={INK}
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                {/* Soft inner trouser fold shade */}
                <path
                  d={isSide ? 'M76 164 V217' : 'M66 164 L64 218 M94 164 L96 218'}
                  fill="none"
                  stroke={outfit.bottomShade}
                  strokeWidth="1.5"
                  opacity="0.65"
                />
                {/* Back flowing tà áo dài peeking behind side slit */}
                <path
                  d={
                    isSide
                      ? isFemale
                        ? 'M62 146 C59 168, 56 190, 54 210 C62 213, 72 213, 79 209 L77 146 Z'
                        : 'M62 146 C60 164, 59 178, 58 190 C65 192, 74 192, 80 189 L78 146 Z'
                      : isFemale
                        ? 'M61 146 C57 170, 55 192, 53 211 C67 215, 93 215, 107 211 C105 192, 103 170, 99 146 Z'
                        : 'M60 146 C58 164, 57 178, 56 191 C69 194, 91 194, 104 191 C103 178, 102 164, 100 146 Z'
                  }
                  fill={outfit.topShade}
                  stroke={INK}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                {/* SINGLE CONTINUOUS SEAMLESS BODICE + FRONT TÀ (Zero horizontal waist seam!) */}
                <path
                  d={
                    isSide
                      ? isFemale
                        ? 'M61 100 C63 95, 96 95, 98 100 C100 116, 97 132, 98 146 C100 168, 103 189, 105 206 C95 212, 82 212, 73 207 C72 188, 70 167, 68 148 C65 133, 60 118, 61 100 Z'
                        : 'M60 100 C62 95, 98 95, 100 100 C101 118, 101 136, 101 150 C102 164, 103 178, 103 188 C93 192, 78 192, 68 188 C67 176, 66 162, 65 148 C62 134, 59 118, 60 100 Z'
                      : isFemale
                        ? 'M58 100 C61 95, 99 95, 102 100 C103 116, 99 131, 98 145 C100 167, 102 189, 104 208 C89 213, 71 213, 56 208 C58 189, 60 167, 62 145 C61 131, 57 116, 58 100 Z'
                        : 'M56 100 C59 95, 101 95, 104 100 C105 118, 104 134, 103 148 C104 163, 104 176, 105 189 C90 193, 70 193, 55 189 C56 176, 56 163, 57 148 C56 134, 55 118, 56 100 Z'
                  }
                  fill={outfit.topMain}
                  stroke={INK}
                  strokeWidth="2.15"
                  strokeLinejoin="round"
                />
                {/* Soft vertical silk drape shading (no horizontal waist bar!) */}
                <path
                  d={
                    isSide
                      ? isFemale
                        ? 'M78 122 C79 152, 81 180, 82 204 M92 126 C94 154, 96 180, 98 202'
                        : 'M78 122 C79 148, 80 168, 80 185 M92 124 C93 148, 94 168, 95 184'
                      : isFemale
                        ? 'M68 124 C66 154, 64 182, 63 204 M92 124 C94 154, 96 182, 97 204'
                        : 'M68 124 C67 148, 66 168, 66 185 M92 124 C93 148, 94 168, 94 185'
                  }
                  fill="none"
                  stroke={outfit.topShade}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.48"
                />
                {/* Standing mandarin collar (cổ trụ áo dài) */}
                <path
                  d={isSide ? 'M70 94 H88 V101 C83 103, 75 103, 70 101 Z' : 'M69 93 H91 V100 C85 103, 75 103, 69 100 Z'}
                  fill={outfit.topCollar}
                  stroke={INK}
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                {/* Delicate imperial/lotus hem embroidery trim */}
                <path
                  d={
                    isSide
                      ? isFemale
                        ? 'M76 201 Q89 205 102 200'
                        : 'M70 182 Q85 186 101 182'
                      : isFemale
                        ? 'M59 202 Q80 207 101 202'
                        : 'M58 183 Q80 187 102 183'
                  }
                  fill="none"
                  stroke={outfit.trim}
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
                {/* Traditional diagonal placket clasp (khuy áo dài chéo) on front view */}
                {!isBack && !isSide && (
                  <path
                    d="M74 100 Q89 108 98 124"
                    fill="none"
                    stroke={outfit.trim}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
              </g>
            ) : (
              <>
                {/* Torso base (Polo / Shirt / Explorer / Festival) */}
                <path
                  d={
                    isSide
                      ? 'M61 100 C62 96, 97 96, 98 101 L101 154 C101 158, 59 158, 59 154 Z'
                      : 'M57 100 C59 95, 101 95, 103 100 L103 153 C103 158, 57 158, 57 153 Z'
                  }
                  fill={outfit.topMain}
                  stroke={INK}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                {/* Soft fabric shade along hem */}
                <path
                  d={isSide ? 'M61 145 H99 L99 154 H61 Z' : 'M58 145 H102 L102 154 H58 Z'}
                  fill={outfit.topShade}
                  opacity="0.38"
                />
                {/* Bottom garment: Pleated knee-length skirt (Female) or Trousers waistband (Male) */}
                {isFemale ? (
                  <g>
                    {/* Navy pleated THCS knee-length skirt */}
                    <path
                      d={
                        isSide
                          ? 'M59 151 L52 184 C68 189, 95 189, 108 183 L100 151 Z'
                          : 'M57 151 L48 184 C65 189, 95 189, 112 184 L103 151 Z'
                      }
                      fill={outfit.bottomMain}
                      stroke={INK}
                      strokeWidth="2.1"
                      strokeLinejoin="round"
                    />
                    {/* Crisp skirt pleats */}
                    <line x1="65" y1="153" x2="60" y2="185" stroke={outfit.bottomShade} strokeWidth="1.8" />
                    <line x1="74" y1="153" x2="72" y2="186" stroke={outfit.bottomShade} strokeWidth="1.8" />
                    <line x1="86" y1="153" x2="88" y2="186" stroke={outfit.bottomShade} strokeWidth="1.8" />
                    <line x1="95" y1="153" x2="100" y2="185" stroke={outfit.bottomShade} strokeWidth="1.8" />
                  </g>
                ) : (
                  <g>
                    {/* Waistband & hip block for trousers */}
                    <path
                      d={
                        isSide
                          ? 'M60 151 H100 L99 167 H61 Z'
                          : 'M57 151 H103 L102 167 H58 Z'
                      }
                      fill={outfit.bottomMain}
                      stroke={INK}
                      strokeWidth="2.1"
                      strokeLinejoin="round"
                    />
                    <rect x="60" y="150" width="40" height="4.5" fill={outfit.bottomShade} />
                    {!isBack && (
                      <rect x="76" y="150" width="8" height="4.5" rx="1" fill="#DCE5F2" stroke={INK} strokeWidth="1.1" />
                    )}
                  </g>
                )}
              </>
            )}

            {/* Collar & Placket details (Front & Side — clean plain FPT orange polo, ZERO logo!) */}
            {!isBack && (
              <g>
                {outfit.isAoDai ? (
                  <rect
                    x={isSide ? '74' : '71'}
                    y="95"
                    width={isSide ? '14' : '18'}
                    height="7"
                    rx="3"
                    fill={outfit.topCollar}
                    stroke={INK}
                    strokeWidth="1.8"
                  />
                ) : outfit.isVest ? (
                  /* Male teacher V-neck knit vest over crisp collared sky-blue shirt */
                  <g>
                    <path
                      d="M68 96 L80 118 L92 96 Z"
                      fill={outfit.topCollar}
                      stroke={INK}
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M66 96 L78 106 L80 101 L82 106 L94 96"
                      fill="none"
                      stroke={INK}
                      strokeWidth="1.8"
                    />
                  </g>
                ) : (
                  <>
                    <path
                      d={
                        isSide
                          ? 'M72 96 L85 105 L92 96 Z'
                          : 'M66 96 L79 107 L80 101 L81 107 L94 96 Z'
                      }
                      fill={outfit.topCollar}
                      stroke={INK}
                      strokeWidth="1.9"
                      strokeLinejoin="round"
                    />
                    {/* Clean FPT Orange Polo 2-button placket — ZERO logo */}
                    {resolvedOutfitId === 'uniform_default' && !isSide && (
                      <g>
                        <rect
                          x="77"
                          y="104"
                          width="6"
                          height="16"
                          rx="1.8"
                          fill={outfit.topCollar}
                          stroke={INK}
                          strokeWidth="1.4"
                        />
                        <circle cx="80" cy="109" r="1.2" fill="#FFF8EC" />
                        <circle cx="80" cy="115" r="1.2" fill="#FFF8EC" />
                      </g>
                    )}
                    {outfit.hasTie && (
                      <path
                        d={
                          isSide
                            ? 'M83 105 L88 128 L84 132 L80 128 Z'
                            : 'M77 104 H83 L85 129 L80 134 L75 129 Z'
                        }
                        fill="#D94336"
                        stroke={INK}
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      />
                    )}
                    {outfit.hasExplorerPockets && !isSide && (
                      <g>
                        <rect x="62" y="116" width="11" height="10" rx="2" fill={outfit.topShade} stroke={INK} strokeWidth="1.4" />
                        <rect x="87" y="116" width="11" height="10" rx="2" fill={outfit.topShade} stroke={INK} strokeWidth="1.4" />
                      </g>
                    )}
                  </>
                )}

                {hasBackpack && !isSide && (
                  <g>
                    <path d="M62 98 C60 115, 60 132, 62 148" fill="none" stroke={isFemale ? '#D97B93' : '#3E6A9C'} strokeWidth="4.8" strokeLinecap="round" />
                    <path d="M98 98 C100 115, 100 132, 98 148" fill="none" stroke={isFemale ? '#D97B93' : '#3E6A9C'} strokeWidth="4.8" strokeLinecap="round" />
                  </g>
                )}

                {hasCrossbody && (
                  <g>
                    <path d="M65 99 L98 148" stroke="#7A4824" strokeWidth="3.8" strokeLinecap="round" />
                    <rect x="92" y="143" width="18" height="16" rx="4" fill="#B57B46" stroke={INK} strokeWidth="1.9" />
                    <path d="M92 149 H110" stroke="#F4C76A" strokeWidth="1.8" />
                  </g>
                )}

                {hasScarf && (
                  <path
                    d={isSide ? 'M72 99 L92 103 L84 118 Z' : 'M65 99 L95 99 L80 118 Z'}
                    fill="#D9382E"
                    stroke={INK}
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                )}

                {hasCamera && (
                  <g>
                    <path d="M71 100 L75 121 M89 100 L85 121" stroke={INK} strokeWidth="1.5" />
                    <rect x="70" y="119" width="20" height="13" rx="3" fill="#3B4252" stroke={INK} strokeWidth="1.8" />
                    <circle cx="80" cy="125.5" r="4" fill="#88C0D0" stroke="#ECEFF4" strokeWidth="1.4" />
                  </g>
                )}

                {hasCompass && (
                  <g>
                    <circle cx="67" cy="133" r="5.5" fill="#F4C76A" stroke={INK} strokeWidth="1.8" />
                    <path d="M67 129.5 L69 133 L67 136.5 L65 133 Z" fill="#C9302C" />
                  </g>
                )}
              </g>
            )}

            {/* Back view collar & backpack */}
            {isBack && (
              <g>
                <path d="M68 97 Q80 103 92 97" fill={outfit.topCollar} stroke={INK} strokeWidth="1.9" />
                {hasBackpack && (
                  <g>
                    <rect x="55" y="102" width="50" height="48" rx="11" fill={isFemale ? '#D97B93' : '#3E6A9C'} stroke={INK} strokeWidth="2.1" />
                    <rect x="63" y="124" width="34" height="18" rx="5" fill={isFemale ? '#F3C77C' : '#5F8EC2'} stroke={INK} strokeWidth="1.8" />
                    <path d="M72 102 C72 95, 88 95, 88 102" fill="none" stroke={INK} strokeWidth="2.1" />
                  </g>
                )}
              </g>
            )}
          </g>

          {/* ================= RIGHT ARM ================= */}
          <g className="chibi2d-arm-r">
            <path
              d={
                isSide
                  ? 'M82 106 C88 120, 91 138, 87 152 C83 156, 77 153, 76 146 L74 118 Z'
                  : 'M105 104 C116 117, 119 136, 115 152 C111 156, 105 153, 103 146 L99 119 Z'
              }
              fill={outfit.isAoDai ? outfit.topMain : outfit.isVest ? outfit.topCollar : skin.base}
              stroke={INK}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            {!outfit.isAoDai && !outfit.isVest && (
              <path
                d={
                  isSide
                    ? 'M78 100 C88 103, 92 116, 87 124 L75 120 L75 101 Z'
                    : 'M103 99 C113 103, 117 116, 113 125 L101 121 L99 101 Z'
                }
                fill={outfit.topMain}
                stroke={INK}
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
            )}
            <circle
              cx={isSide ? '84' : '111'}
              cy="154"
              r="5.2"
              fill={skin.base}
              stroke={INK}
              strokeWidth="1.9"
            />
          </g>

          {/* ================= READ POSE OPEN HERITAGE BOOK ================= */}
          {isReading && !isBack && (
            <g>
              <path
                d="M57 125 L80 131 L103 125 L100 147 L80 152 L60 147 Z"
                fill="#357D68"
                stroke={INK}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M60 123 L80 128 L100 123 L98 143 L80 148 L62 143 Z"
                fill="#FFF8E8"
                stroke={INK}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <line x1="80" y1="128" x2="80" y2="148" stroke={INK} strokeWidth="1.5" />
            </g>
          )}

          {/* ================= NECK ================= */}
          <rect x="74" y="84" width="12" height="14" rx="5" fill={skin.shade} stroke={INK} strokeWidth="1.9" />

          {/* ================= HEAD (Natural THCS proportion ~31px radius vs 235px tall) ================= */}
          <g>
            {/* Ears */}
            {!isSide ? (
              <>
                <ellipse cx="48" cy="60" rx="5.5" ry="7" fill={skin.base} stroke={INK} strokeWidth="2" />
                <ellipse cx="112" cy="60" rx="5.5" ry="7" fill={skin.base} stroke={INK} strokeWidth="2" />
              </>
            ) : (
              <ellipse cx="59" cy="60" rx="5.5" ry="7" fill={skin.base} stroke={INK} strokeWidth="2" />
            )}

            {/* Refined oval teen face shape */}
            <path
              d={
                isSide
                  ? 'M52 54 C52 28, 66 20, 81 20 C99 20, 110 34, 110 56 C110 73, 98 89, 82 89 C65 89, 52 74, 52 54 Z'
                  : 'M50 53 C50 28, 63 20, 80 20 C97 20, 110 28, 110 53 C110 73, 97 89, 80 89 C63 89, 50 73, 50 53 Z'
              }
              fill={skin.base}
              stroke={INK}
              strokeWidth="2.2"
            />

            {/* Soft chin shading */}
            {!isBack && (
              <path
                d="M58 75 C66 87, 94 87, 102 75 C94 84, 66 84, 58 75 Z"
                fill={skin.shade}
                opacity="0.32"
              />
            )}

            {/* ================= FACIAL FEATURES (Ghibli/Anime warmth) ================= */}
            {!isBack && (
              <g transform={isSide ? 'translate(8 0)' : undefined}>
                {/* Subtle blush */}
                <ellipse cx={isSide ? '68' : '61'} cy="68" rx="5.2" ry="3" fill={skin.blush} opacity="0.48" />
                {!isSide && <ellipse cx="99" cy="68" rx="5.2" ry="3" fill={skin.blush} opacity="0.48" />}

                {/* Eyes — 8 Distinct Facial Expressions */}
                <g className="chibi2d-eyes">
                  {isHappySquint ? (
                    <>
                      <path
                        d={isSide ? 'M67 59 Q73 53 79 59' : 'M61 59 Q67 52 73 59'}
                        fill="none"
                        stroke={INK}
                        strokeWidth="2.7"
                        strokeLinecap="round"
                      />
                      <path
                        d={isSide ? 'M86 59 Q91 53 96 59' : 'M87 59 Q93 52 99 59'}
                        fill="none"
                        stroke={INK}
                        strokeWidth="2.7"
                        strokeLinecap="round"
                      />
                    </>
                  ) : isPlayful ? (
                    <>
                      {/* Playful wink (right eye winking arc, left eye sparkling) */}
                      <ellipse cx={isSide ? '72' : '67'} cy="58" rx={isSide ? '4.8' : '5.4'} ry="6.1" fill="#2E1D15" />
                      <ellipse cx={isSide ? '72' : '67'} cy="59.5" rx={isSide ? '3.3' : '3.8'} ry="3.6" fill="#633D26" />
                      <circle cx={isSide ? '73.8' : '69'} cy="55.5" r="2.1" fill="#FFFFFF" />
                      <path
                        d={isSide ? 'M86 58 Q91 53 96 58' : 'M87 58 Q93 53 99 58'}
                        fill="none"
                        stroke={INK}
                        strokeWidth="2.7"
                        strokeLinecap="round"
                      />
                    </>
                  ) : (
                    <>
                      {/* Left eye */}
                      <ellipse
                        cx={isSide ? '72' : '67'}
                        cy={isCalm ? '59' : '58'}
                        rx={isSide ? '4.8' : '5.4'}
                        ry={isCurious ? '6.8' : isCalm || isScholarly ? '4.9' : isProud ? '5.4' : '6.1'}
                        fill="#2E1D15"
                      />
                      <ellipse cx={isSide ? '72' : '67'} cy="59.5" rx={isSide ? '3.3' : '3.8'} ry={isCalm ? '2.8' : '3.6'} fill="#633D26" />
                      <circle cx={isSide ? '73.8' : '69'} cy="55.5" r={isCurious || isProud ? '2.2' : '1.9'} fill="#FFFFFF" />
                      <circle cx={isSide ? '70.5' : '65.3'} cy="60.5" r="1" fill="#FFFFFF" />

                      {/* Right eye */}
                      <ellipse
                        cx={isSide ? '92' : '93'}
                        cy={isCalm ? '59' : '58'}
                        rx={isSide ? '4.3' : '5.4'}
                        ry={isCurious ? '6.8' : isCalm || isScholarly ? '4.9' : isProud ? '5.4' : '6.1'}
                        fill="#2E1D15"
                      />
                      <ellipse cx={isSide ? '92' : '93'} cy="59.5" rx={isSide ? '3' : '3.8'} ry={isCalm ? '2.8' : '3.6'} fill="#633D26" />
                      <circle cx={isSide ? '93.5' : '95'} cy="55.5" r={isCurious || isProud ? '2.2' : '1.9'} fill="#FFFFFF" />
                      <circle cx={isSide ? '90.8' : '91.3'} cy="60.5" r="1" fill="#FFFFFF" />
                    </>
                  )}
                </g>

                {/* Subtle anime nose dot */}
                <path
                  d={isSide ? 'M84 64 L86 67 L83 68' : 'M79.5 64 L80.5 66.5'}
                  fill="none"
                  stroke={INK}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />

                {/* Eyebrows — tailored to all 8 expressions */}
                <path
                  d={
                    isDetermined
                      ? isSide ? 'M67 49 L77 51.5' : 'M61 49 L73 51.5'
                      : isCurious
                        ? isSide ? 'M66 47.5 Q72 44 77 47.5' : 'M61 47.5 Q67 44 73 47.5'
                        : isScholarly
                          ? isSide ? 'M67 50 L77 50.5' : 'M61 50 L73 50.5'
                          : isProud
                            ? isSide ? 'M66 48 Q72 45 77 49' : 'M60 48.5 Q67 45 73 49'
                            : isSide ? 'M67 50 Q72 47 77 49' : 'M61 50 Q67 47 73 49'
                  }
                  fill="none"
                  stroke={hair.shade}
                  strokeWidth={isDetermined ? '2.4' : '2'}
                  strokeLinecap="round"
                />
                <path
                  d={
                    isDetermined
                      ? isSide ? 'M87 51.5 L96 49' : 'M87 51.5 L99 49'
                      : isCurious
                        ? isSide ? 'M87 48 Q92 45 96 48' : 'M87 48 Q93 45 99 48'
                        : isScholarly
                          ? isSide ? 'M87 50.5 L96 50' : 'M87 50.5 L99 50'
                          : isProud
                            ? isSide ? 'M87 49 Q92 45 97 48' : 'M87 49 Q93 45 100 48.5'
                            : isSide ? 'M87 49 Q92 47 96 50' : 'M87 49 Q93 47 99 50'
                  }
                  fill="none"
                  stroke={hair.shade}
                  strokeWidth={isDetermined ? '2.4' : '2'}
                  strokeLinecap="round"
                />

                {/* Warm expressive mouth — 8 Distinct Expressions */}
                <g className="chibi2d-mouth">
                  {isTalking ? (
                    <ellipse cx={isSide ? '82' : '80'} cy="74.5" rx="4.6" ry="4.1" fill="#DF7275" stroke={INK} strokeWidth="1.7" />
                  ) : isCurious ? (
                    <circle cx={isSide ? '82' : '80'} cy="74.5" r="3.4" fill="#DF7275" stroke={INK} strokeWidth="1.7" />
                  ) : isProud ? (
                    <path
                      d={isSide ? 'M75 72 Q82 81.5 89 72 Z' : 'M72 72 Q80 82 88 72 Z'}
                      fill="#E57373"
                      stroke={INK}
                      strokeWidth="1.9"
                      strokeLinejoin="round"
                    />
                  ) : isPlayful ? (
                    <path
                      d={isSide ? 'M76 73 Q82 78.5 89 71.5' : 'M73 73.5 Q80 79 88 71.5'}
                      fill="none"
                      stroke={INK}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  ) : isScholarly ? (
                    <path
                      d={isSide ? 'M77 74.5 Q82 75.5 87 74.2' : 'M75 74.5 Q80 75.8 85 74.2'}
                      fill="none"
                      stroke={INK}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  ) : isCalm ? (
                    <path
                      d={isSide ? 'M77 73.5 Q82 76.5 87 73.5' : 'M75 73.5 Q80 76.5 85 73.5'}
                      fill="none"
                      stroke={INK}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  ) : isDetermined ? (
                    <path
                      d={isSide ? 'M76 74 Q83 74.5 88 71.8' : 'M74 74.2 Q81 74.5 87 71.8'}
                      fill="none"
                      stroke={INK}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  ) : (
                    <path
                      d={isSide ? 'M76 72 Q82 80 88 72' : 'M73 72 Q80 81 87 72'}
                      fill="none"
                      stroke={INK}
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                  )}
                </g>

                {/* Glasses */}
                {hasGlasses && (
                  <g>
                    <circle cx={isSide ? '72' : '67'} cy="58" r="8.5" fill="rgba(255,255,255,0.2)" stroke="#3D312A" strokeWidth="1.9" />
                    <circle cx={isSide ? '92' : '93'} cy="58" r="8.5" fill="rgba(255,255,255,0.2)" stroke="#3D312A" strokeWidth="1.9" />
                    <line x1={isSide ? '80.5' : '75.5'} y1="58" x2={isSide ? '83.5' : '84.5'} y2="58" stroke="#3D312A" strokeWidth="1.9" />
                  </g>
                )}
              </g>
            )}

            {/* ================= FRONT HAIR (12 Distinct Hairstyles!) ================= */}
            {isBack ? (
              <g>
                <path
                  d="M48 58 C46 28, 62 17, 80 17 C98 17, 114 28, 112 58 C111 77, 99 88, 80 88 C61 88, 49 77, 48 58 Z"
                  fill={hair.base}
                  stroke={INK}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path d="M58 35 Q80 26 102 35" fill="none" stroke={hair.highlight} strokeWidth="3.8" strokeLinecap="round" opacity="0.65" />
                {hasLongBackHair && (
                  <>
                    <path
                      d="M72 78 C66 95, 70 112, 80 116 C90 112, 94 95, 88 78 Z"
                      fill={hair.base}
                      stroke={INK}
                      strokeWidth="2.1"
                    />
                    <ellipse cx="80" cy="79" rx="6" ry="3.8" fill="#F58220" stroke={INK} strokeWidth="1.6" />
                  </>
                )}
              </g>
            ) : (
              <g>
                {resolvedHairStyle === 'hair_sporty_spiky' ? (
                  <path
                    d="M46 56 C44 36, 52 20, 64 16 L69 9 L77 15 L84 8 L90 16 L101 13 L103 22 C112 29, 115 41, 113 56 C108 45, 100 44, 95 50 C88 41, 79 42, 74 49 C67 41, 56 44, 46 56 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : resolvedHairStyle === 'hair_short_neat' ? (
                  <path
                    d="M48 54 C46 31, 61 18, 80 18 C99 18, 114 31, 112 54 C107 43, 98 41, 90 44 C84 40, 74 40, 68 44 C60 41, 53 44, 48 54 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : resolvedHairStyle === 'hair_side_part' ? (
                  <path
                    d="M47 58 C45 30, 60 17, 82 17 C101 17, 115 30, 113 57 C108 44, 96 40, 86 46 C77 36, 65 40, 56 50 C52 52, 49 54, 47 58 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : resolvedHairStyle === 'hair_comma_bangs' ? (
                  <path
                    d="M47 58 C44 30, 61 16, 80 16 C99 16, 116 30, 113 58 C108 48, 102 45, 96 52 C91 40, 84 40, 80 48 C77 38, 66 38, 61 53 C56 47, 51 48, 47 58 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : resolvedHairStyle === 'hair_layer_soft' ? (
                  <path
                    d="M46 62 C44 32, 60 17, 80 17 C100 17, 116 32, 114 62 C110 50, 104 47, 98 55 C92 46, 84 46, 80 54 C76 46, 68 46, 62 55 C56 47, 50 50, 46 62 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : resolvedHairStyle === 'hair_bob_classic' ? (
                  <path
                    d="M45 64 C44 29, 60 17, 80 17 C100 17, 116 29, 115 64 C112 50, 104 44, 97 46 L63 46 C56 44, 48 50, 45 64 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : resolvedHairStyle === 'hair_wavy_medium' ? (
                  <path
                    d="M46 61 C42 32, 58 16, 80 16 C102 16, 118 32, 114 61 C109 49, 102 46, 95 54 C89 44, 82 46, 77 52 C70 43, 62 45, 57 54 C52 47, 49 52, 46 61 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : resolvedHairStyle === 'hair_twin_braids' ||
                  resolvedHairStyle === 'hair_ponytail_high' ||
                  resolvedHairStyle === 'hair_low_ponytail' ||
                  resolvedHairStyle === 'hair_long_straight' ||
                  isFemale ? (
                  <path
                    d="M48 57 C46 28, 62 17, 80 17 C98 17, 114 28, 112 57 C110 47, 104 45, 101 52 C96 43, 89 44, 86 52 C81 42, 74 43, 70 52 C65 44, 58 45, 55 53 C52 47, 49 50, 48 57 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : (
                  <path
                    d="M47 58 C43 38, 55 19, 75 17 L81 14 L86 18 C103 19, 115 31, 113 57 C109 46, 102 45, 98 53 C93 43, 85 43, 81 52 C75 42, 68 43, 63 52 C58 44, 52 46, 47 58 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                )}
                <path
                  d="M60 32 Q72 26 84 29 M91 31 Q98 33 103 37"
                  fill="none"
                  stroke={hair.highlight}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.65"
                />
              </g>
            )}

            {hasRibbon && (
              <g transform={isSide ? 'translate(6 0)' : undefined}>
                <path
                  d="M92 25 L104 19 L102 31 Z M92 25 L82 18 L84 29 Z"
                  fill="#E4577A"
                  stroke={INK}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <circle cx="92" cy="25" r="3.4" fill="#FF9EB5" stroke={INK} strokeWidth="1.6" />
              </g>
            )}

            {hasNonLa && (
              <g data-accessory="non-la-hue">
                {/* Authentic Vietnamese Nón lá Huế — silk chin strap (quai nón tím Huế / lụa hồng) */}
                {!isBack && (
                  <path
                    d={
                      isSide
                        ? 'M64 38 Q71 84 82 88 Q91 84 95 40'
                        : 'M56 37 Q62 84 80 90 Q98 84 104 37'
                    }
                    fill="none"
                    stroke={nonLaVariant === 'ART' ? '#D95B7A' : nonLaVariant === 'POEM' ? '#7C3AED' : '#8B4F9E'}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                )}
                {/* Inner shadow underside of conical brim */}
                <ellipse
                  cx="80"
                  cy="31"
                  rx="48"
                  ry="9.5"
                  fill="#C8A262"
                  stroke={INK}
                  strokeWidth="2"
                />
                {/* Main conical palm-leaf silhouette */}
                <path
                  d="M32 30 L80 -4 L128 30 Q80 39 32 30 Z"
                  fill={
                    nonLaVariant === 'POEM'
                      ? '#FBE6A2'
                      : nonLaVariant === 'ART'
                        ? '#F8E4BE'
                        : '#F3DCAA'
                  }
                  stroke={INK}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                {/* Subtle woven bamboo ring ribs (vành nón lá Huế) */}
                <path d="M44 22 Q80 29 116 22" fill="none" stroke="#C9A25B" strokeWidth="1.2" opacity="0.8" />
                <path d="M56 14 Q80 20 104 14" fill="none" stroke="#C9A25B" strokeWidth="1.2" opacity="0.8" />
                <path d="M68 6 Q80 10 92 6" fill="none" stroke="#C9A25B" strokeWidth="1.1" opacity="0.75" />
                {/* Variant accent: Nón bài thơ silhouette OR Nón lá vẽ hoa sen nghệ thuật */}
                {nonLaVariant === 'POEM' && (
                  <path
                    d="M62 23 Q71 17 80 23 Q89 17 98 23"
                    fill="none"
                    stroke="#7C3AED"
                    strokeWidth="1.7"
                    opacity="0.65"
                  />
                )}
                {nonLaVariant === 'ART' && (
                  <g opacity="0.9">
                    <path d="M96 22 C93 15, 99 13, 102 18 C105 13, 111 16, 106 23 Z" fill="#E86A8A" />
                    <path d="M95 23 Q101 26 108 23" fill="none" stroke="#2D8A68" strokeWidth="1.8" strokeLinecap="round" />
                  </g>
                )}
              </g>
            )}

            {hasHat && (
              <g>
                <ellipse cx="80" cy="24" rx="38" ry="8.5" fill="#C9A86A" stroke={INK} strokeWidth="2.1" />
                <path d="M56 23 C58 8, 102 8, 104 23 Z" fill="#DEC187" stroke={INK} strokeWidth="2.1" />
                <path d="M57 20 Q80 24 103 20" fill="none" stroke="#357D68" strokeWidth="3.5" />
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
}
