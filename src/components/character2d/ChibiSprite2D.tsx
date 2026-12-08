import type { CSSProperties } from 'react';
import { CharacterGender } from '../../domain/types/enums';

export type Chibi2DPose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'wave'
  | 'talk'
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
  hairColorId?: string;
  faceId?: string;
  pose?: Chibi2DPose;
  animState?: string;
  direction?: SpriteDirection2D;
  /** Height of the character sprite in px (width scales cleanly at 0.78x) */
  sizePx?: number;
  /** Whether to show soft ground contact shadow below feet */
  showGroundShadow?: boolean;
  showShadow?: boolean;
  /** Optional static mode (disables all motion — used on static homepage / reduced motion) */
  reducedMotion?: boolean;
  staticPose?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const SKIN_PALETTES: Record<string, { base: string; shade: string; blush: string }> = {
  skin_natural: { base: '#FCE0C8', shade: '#E8BC9B', blush: '#F49797' },
  skin_warm: { base: '#F1C59C', shade: '#D69E70', blush: '#E9877C' },
  skin_bright: { base: '#FFEBD9', shade: '#F0C7AC', blush: '#F7A4A4' },
};

const HAIR_PALETTES: Record<string, { base: string; shade: string; highlight: string }> = {
  hair_chestnut: { base: '#8E5835', shade: '#5E361E', highlight: '#C28658' },
  hair_dark_espresso: { base: '#3C271E', shade: '#21140E', highlight: '#69493A' },
  hair_warm_amber: { base: '#B57335', shade: '#7E4A1B', highlight: '#DDA362' },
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
        trim: '#E5483A',
        bottomMain: '#283A5E',
        bottomShade: '#1B2844',
        shoeMain: isFemale ? '#F07596' : '#3C93E6',
        shoeSole: '#FFFFFF',
        isAoDai: false,
        hasTie: true,
        hasExplorerPockets: false,
      };
    case 'outfit_ao_dai_white':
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
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_ao_dai_hue':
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
        hasTie: false,
        hasExplorerPockets: false,
      };
    case 'outfit_explorer':
      return {
        topMain: '#D7B780',
        topShade: '#B69156',
        topCollar: '#C7A266',
        trim: '#357D68',
        bottomMain: '#4B654E',
        bottomShade: '#344937',
        shoeMain: '#7E5536',
        shoeSole: '#E8D9BE',
        isAoDai: false,
        hasTie: false,
        hasExplorerPockets: true,
      };
    case 'uniform_default':
    default:
      // V6.0 DEFAULT: ĐỒNG PHỤC FPT SCHOOL HUẾ — Orange polo (#F58220, ZERO logo), navy pants/skirt, sneakers
      return {
        topMain: '#F58220',
        topShade: '#D8670C',
        topCollar: '#FF9838',
        trim: '#FFFFFF',
        bottomMain: '#1E2E4A',
        bottomShade: '#132036',
        shoeMain: isFemale ? '#F58220' : '#263B5E',
        shoeSole: '#FFFFFF',
        isAoDai: false,
        hasTie: false,
        hasExplorerPockets: false,
      };
  }
}

const INK = '#3B251B';

/**
 * Unified Multi-Part 2D Animated Chibi Student Character (Single Source of Truth).
 * - Preserves canonical storybook chibi proportions (big glossy eyes, rosy cheeks, crisp warm-brown lineart).
 * - True 4 directional poses: FRONT, BACK (full rear hair + full backpack), LEFT, RIGHT (true side profile).
 * - True articulated animations: IDLE (breathe + blink), WALK/RUN (alternating legs & arms), WAVE, SMILE, CELEBRATE, TALK, SIT, PICKUP, POINT.
 * - Real-time outfit & accessory attachment (FPT orange polo default — ZERO logo).
 */
export function ChibiSprite2D({
  gender,
  archetype,
  outfitId,
  accessoryIds = [],
  skinToneId = 'skin_natural',
  hairColorId = 'hair_chestnut',
  faceId = 'face_cheerful',
  pose,
  animState,
  direction = 'front',
  sizePx = 180,
  showGroundShadow,
  showShadow,
  reducedMotion = false,
  staticPose = false,
  label,
  className = '',
  style,
}: ChibiSprite2DProps) {
  const archetypeLower = (archetype ?? '').toLowerCase();
  const isArchetypeFemale =
    archetypeLower.includes('girl') ||
    archetypeLower.includes('teacher') ||
    archetypeLower.includes('librarian') ||
    archetypeLower.includes('royal') ||
    archetypeLower.includes('musician') ||
    archetypeLower.includes('curator') ||
    archetypeLower.includes('historian');

  const isFemale =
    gender !== undefined
      ? String(gender).toUpperCase() === 'FEMALE'
      : isArchetypeFemale;

  const resolvedOutfitId =
    outfitId ??
    (archetypeLower.includes('royal') || archetypeLower.includes('musician')
      ? 'outfit_ao_dai_hue'
      : archetypeLower.includes('teacher') || archetypeLower.includes('librarian')
        ? 'outfit_ao_dai_white'
        : archetypeLower.includes('archaeologist') ||
            archetypeLower.includes('ecologist') ||
            archetypeLower.includes('artisan') ||
            archetypeLower.includes('architect')
          ? 'outfit_explorer'
          : 'uniform_default');

  const skin = SKIN_PALETTES[skinToneId] ?? SKIN_PALETTES.skin_natural;
  const hair = HAIR_PALETTES[hairColorId] ?? HAIR_PALETTES.hair_chestnut;
  const outfit = getOutfitPalette(resolvedOutfitId, isFemale);

  const hasBackpack = accessoryIds.includes('acc_backpack');
  const hasGlasses = accessoryIds.includes('acc_glasses') || archetypeLower.includes('scholar') || archetypeLower.includes('curator');
  const hasHat = accessoryIds.includes('acc_pith_hat') || archetypeLower.includes('archaeologist') || archetypeLower.includes('ecologist');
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
  const derivedPose: Chibi2DPose =
    pose ??
    (normalizedAnimState === 'walk' ||
    normalizedAnimState === 'run' ||
    normalizedAnimState === 'wave' ||
    normalizedAnimState === 'talk' ||
    normalizedAnimState === 'smile' ||
    normalizedAnimState === 'celebrate' ||
    normalizedAnimState === 'sit' ||
    normalizedAnimState === 'pickup' ||
    normalizedAnimState === 'point'
      ? (normalizedAnimState as Chibi2DPose)
      : 'idle');

  const isStatic = reducedMotion || staticPose;
  const effectiveGroundShadow = showGroundShadow ?? showShadow ?? true;

  const widthPx = Math.round(sizePx * 0.78);
  const activePose: Chibi2DPose = isStatic ? 'idle' : derivedPose;
  const animClass = isStatic ? '' : `chibi2d-pose-${activePose}`;

  const isBack = safeDirection === 'back';
  const isSide = safeDirection === 'left' || safeDirection === 'right';
  const sideFlip = safeDirection === 'left' ? -1 : 1;

  // Dynamic facial expression adjustments
  const isHappySquint = activePose === 'smile' || activePose === 'celebrate';
  const isTalking = activePose === 'talk';
  const isCurious = faceId === 'face_curious';
  const isDetermined = faceId === 'face_determined';

  return (
    <div
      data-testid="chibi-sprite-2d"
      data-gender={isFemale ? 'FEMALE' : 'MALE'}
      data-outfit={resolvedOutfitId}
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
      {/* Inline scoped keyframes for articulated 2D limb & facial animations */}
      <style>{`
        @keyframes chibi2d-breathe {
          0%, 100% { transform: translateY(0px) scaleY(1); }
          50% { transform: translateY(-2.4px) scaleY(1.012); }
        }
        @keyframes chibi2d-blink {
          0%, 44%, 48%, 94%, 100% { transform: scaleY(1); }
          46%, 96% { transform: scaleY(0.08); }
        }
        @keyframes chibi2d-walk-bob {
          0%, 100% { transform: translateY(0px); }
          25% { transform: translateY(-4px); }
          50% { transform: translateY(0px); }
          75% { transform: translateY(-4px); }
        }
        @keyframes chibi2d-leg-l {
          0%, 100% { transform: rotate(-16deg); }
          50% { transform: rotate(16deg); }
        }
        @keyframes chibi2d-leg-r {
          0%, 100% { transform: rotate(16deg); }
          50% { transform: rotate(-16deg); }
        }
        @keyframes chibi2d-arm-l {
          0%, 100% { transform: rotate(14deg); }
          50% { transform: rotate(-16deg); }
        }
        @keyframes chibi2d-arm-r {
          0%, 100% { transform: rotate(-14deg); }
          50% { transform: rotate(16deg); }
        }
        @keyframes chibi2d-wave-arm {
          0%, 100% { transform: rotate(-122deg); }
          35% { transform: rotate(-148deg); }
          70% { transform: rotate(-112deg); }
        }
        @keyframes chibi2d-celebrate-jump {
          0%, 100% { transform: translateY(0px) scale(1); }
          40% { transform: translateY(-10px) scale(1.03); }
          65% { transform: translateY(-2px) scale(0.98); }
        }
        @keyframes chibi2d-talk-mouth {
          0%, 100% { transform: scaleY(0.7); }
          50% { transform: scaleY(1.18); }
        }
        @keyframes chibi2d-sparkle {
          0%, 100% { opacity: 0.35; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.18); }
        }
        .chibi2d-pose-idle .chibi2d-body { animation: chibi2d-breathe 2.9s ease-in-out infinite; }
        .chibi2d-pose-idle .chibi2d-eyes { transform-box: fill-box; transform-origin: center; animation: chibi2d-blink 4.2s ease-in-out infinite; }
        .chibi2d-pose-smile .chibi2d-body { animation: chibi2d-breathe 2.2s ease-in-out infinite; }
        .chibi2d-pose-walk .chibi2d-body { animation: chibi2d-walk-bob 0.62s ease-in-out infinite; }
        .chibi2d-pose-walk .chibi2d-leg-l { transform-box: fill-box; transform-origin: 50% 8%; animation: chibi2d-leg-l 0.62s ease-in-out infinite; }
        .chibi2d-pose-walk .chibi2d-leg-r { transform-box: fill-box; transform-origin: 50% 8%; animation: chibi2d-leg-r 0.62s ease-in-out infinite; }
        .chibi2d-pose-walk .chibi2d-arm-l { transform-box: fill-box; transform-origin: 50% 10%; animation: chibi2d-arm-l 0.62s ease-in-out infinite; }
        .chibi2d-pose-walk .chibi2d-arm-r { transform-box: fill-box; transform-origin: 50% 10%; animation: chibi2d-arm-r 0.62s ease-in-out infinite; }
        .chibi2d-pose-run .chibi2d-body { animation: chibi2d-walk-bob 0.42s ease-in-out infinite; }
        .chibi2d-pose-run .chibi2d-leg-l { transform-box: fill-box; transform-origin: 50% 8%; animation: chibi2d-leg-l 0.42s ease-in-out infinite; }
        .chibi2d-pose-run .chibi2d-leg-r { transform-box: fill-box; transform-origin: 50% 8%; animation: chibi2d-leg-r 0.42s ease-in-out infinite; }
        .chibi2d-pose-run .chibi2d-arm-l { transform-box: fill-box; transform-origin: 50% 10%; animation: chibi2d-arm-l 0.42s ease-in-out infinite; }
        .chibi2d-pose-run .chibi2d-arm-r { transform-box: fill-box; transform-origin: 50% 10%; animation: chibi2d-arm-r 0.42s ease-in-out infinite; }
        .chibi2d-pose-wave .chibi2d-body { animation: chibi2d-breathe 2.2s ease-in-out infinite; }
        .chibi2d-pose-wave .chibi2d-arm-r { transform-box: fill-box; transform-origin: 35% 15%; animation: chibi2d-wave-arm 0.72s ease-in-out infinite; }
        .chibi2d-pose-point .chibi2d-arm-r { transform-box: fill-box; transform-origin: 35% 15%; transform: rotate(-68deg); }
        .chibi2d-pose-celebrate .chibi2d-body { animation: chibi2d-celebrate-jump 0.85s ease-in-out infinite; }
        .chibi2d-pose-celebrate .chibi2d-arm-l { transform-box: fill-box; transform-origin: 65% 15%; transform: rotate(138deg); }
        .chibi2d-pose-celebrate .chibi2d-arm-r { transform-box: fill-box; transform-origin: 35% 15%; transform: rotate(-138deg); }
        .chibi2d-pose-talk .chibi2d-body { animation: chibi2d-breathe 2.1s ease-in-out infinite; }
        .chibi2d-pose-talk .chibi2d-arm-r { transform-box: fill-box; transform-origin: 35% 15%; animation: chibi2d-arm-r 1.1s ease-in-out infinite; }
        .chibi2d-pose-talk .chibi2d-mouth { transform-box: fill-box; transform-origin: center; animation: chibi2d-talk-mouth 0.36s ease-in-out infinite; }
        .chibi2d-pose-sit .chibi2d-body { transform: translateY(12px); }
        .chibi2d-pose-pickup .chibi2d-body { transform: translateY(6px) rotate(4deg); }
        .chibi2d-spark { transform-box: fill-box; transform-origin: center; animation: chibi2d-sparkle 1.1s ease-in-out infinite; }
      `}</style>

      {/* Soft grounded contact shadow under feet */}
      {effectiveGroundShadow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[3%] left-1/2 -translate-x-1/2 rounded-full"
          style={{
            width: `${Math.round(widthPx * 0.62)}px`,
            height: `${Math.max(8, Math.round(sizePx * 0.065))}px`,
            background:
              'radial-gradient(ellipse at center, rgba(35,28,20,0.34) 0%, rgba(35,28,20,0.12) 58%, rgba(35,28,20,0) 100%)',
          }}
        />
      )}

      {/* Multi-part articulated vector chibi SVG */}
      <svg
        viewBox="0 0 160 206"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={isFemale ? 'Nhân vật nữ sinh 2D' : 'Nhân vật nam sinh 2D'}
      >
        <g
          className="chibi2d-body"
          transform={isSide ? `translate(80 0) scale(${sideFlip} 1) translate(-80 0)` : undefined}
        >
          {/* Celebration / Wave Sparkles */}
          {(activePose === 'celebrate' || activePose === 'wave') && !reducedMotion && (
            <g className="chibi2d-spark">
              <path
                d="M28 42 L31 35 L34 42 L41 45 L34 48 L31 55 L28 48 L21 45 Z"
                fill="#F7C948"
                stroke="#B8760A"
                strokeWidth="1.2"
              />
              <path
                d="M132 36 L134 31 L136 36 L141 38 L136 40 L134 45 L132 40 L127 38 Z"
                fill="#FF9F43"
                stroke="#B8560A"
                strokeWidth="1.1"
              />
            </g>
          )}

          {/* ================= BACKPACK (behind torso in FRONT / SIDE views) ================= */}
          {hasBackpack && !isBack && (
            <g>
              {isSide ? (
                <g>
                  <rect
                    x="37"
                    y="111"
                    width="24"
                    height="36"
                    rx="10"
                    fill={isFemale ? '#EB789A' : '#2E7CC9'}
                    stroke={INK}
                    strokeWidth="3"
                  />
                  <rect
                    x="41"
                    y="128"
                    width="15"
                    height="14"
                    rx="5"
                    fill={isFemale ? '#FFD166' : '#53A6F2'}
                    stroke={INK}
                    strokeWidth="2.2"
                  />
                </g>
              ) : (
                <g>
                  <rect
                    x="46"
                    y="112"
                    width="68"
                    height="34"
                    rx="12"
                    fill={isFemale ? '#EB789A' : '#2E7CC9'}
                    stroke={INK}
                    strokeWidth="3"
                  />
                </g>
              )}
            </g>
          )}

          {/* ================= GIRL BACK PIGTAILS (behind head in FRONT/SIDE) ================= */}
          {isFemale && !isBack && (
            <g>
              {!isSide ? (
                <>
                  {/* Left pigtail */}
                  <path
                    d="M35 58 C18 52, 16 78, 28 89 C37 94, 44 84, 42 71 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <ellipse cx="38" cy="59" rx="5" ry="6" fill="#F26D8A" stroke={INK} strokeWidth="2.2" />
                  {/* Right pigtail */}
                  <path
                    d="M125 58 C142 52, 144 78, 132 89 C123 94, 116 84, 118 71 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <ellipse cx="122" cy="59" rx="5" ry="6" fill="#F26D8A" stroke={INK} strokeWidth="2.2" />
                </>
              ) : (
                <>
                  {/* Side view rear pigtail */}
                  <path
                    d="M42 58 C23 55, 22 83, 35 92 C44 96, 50 86, 48 73 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <ellipse cx="44" cy="60" rx="5" ry="6" fill="#F26D8A" stroke={INK} strokeWidth="2.2" />
                </>
              )}
            </g>
          )}

          {/* ================= LEGS & SHOES ================= */}
          <g>
            {/* Left Leg */}
            <g className="chibi2d-leg-l">
              <rect
                x={isSide ? '68' : '60'}
                y="153"
                width="14"
                height="26"
                rx="6"
                fill={outfit.isAoDai ? outfit.bottomMain : skin.base}
                stroke={INK}
                strokeWidth="2.8"
              />
              {!outfit.isAoDai && (
                <rect
                  x={isSide ? '68' : '60'}
                  y="169"
                  width="14"
                  height="11"
                  rx="3"
                  fill="#FFFFFF"
                  stroke={INK}
                  strokeWidth="2.4"
                />
              )}
              {/* Shoe */}
              <path
                d={
                  isSide
                    ? 'M64 180 C64 175, 86 175, 90 183 C91 187, 86 190, 74 190 L66 190 C62 190, 62 184, 64 180 Z'
                    : 'M55 181 C55 175, 76 175, 77 183 C77 188, 73 190, 65 190 C58 190, 54 187, 55 181 Z'
                }
                fill={outfit.shoeMain}
                stroke={INK}
                strokeWidth="2.8"
              />
              <path
                d={isSide ? 'M65 187 H88' : 'M56 187 H75'}
                stroke={outfit.shoeSole}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>

            {/* Right Leg */}
            <g className="chibi2d-leg-r">
              <rect
                x={isSide ? '78' : '86'}
                y="153"
                width="14"
                height="26"
                rx="6"
                fill={outfit.isAoDai ? outfit.bottomMain : skin.base}
                stroke={INK}
                strokeWidth="2.8"
              />
              {!outfit.isAoDai && (
                <rect
                  x={isSide ? '78' : '86'}
                  y="169"
                  width="14"
                  height="11"
                  rx="3"
                  fill="#FFFFFF"
                  stroke={INK}
                  strokeWidth="2.4"
                />
              )}
              {/* Shoe */}
              <path
                d={
                  isSide
                    ? 'M75 180 C75 175, 97 175, 101 183 C102 187, 97 190, 85 190 L77 190 C73 190, 73 184, 75 180 Z'
                    : 'M83 183 C84 175, 105 175, 105 181 C106 187, 102 190, 95 190 C87 190, 83 188, 83 183 Z'
                }
                fill={outfit.shoeMain}
                stroke={INK}
                strokeWidth="2.8"
              />
              <path
                d={isSide ? 'M76 187 H99' : 'M85 187 H104'}
                stroke={outfit.shoeSole}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* ================= LEFT ARM (far arm in side view) ================= */}
          <g className="chibi2d-arm-l">
            <path
              d={
                isSide
                  ? 'M73 116 C66 125, 65 136, 70 143 C74 147, 81 144, 82 138 L83 122 Z'
                  : 'M55 114 C44 122, 41 135, 46 144 C50 148, 57 145, 58 139 L62 124 Z'
              }
              fill={outfit.isAoDai ? outfit.topMain : skin.base}
              stroke={INK}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Short sleeve cuff */}
            {!outfit.isAoDai && (
              <path
                d={
                  isSide
                    ? 'M70 112 C65 117, 65 126, 73 129 L83 125 L82 112 Z'
                    : 'M56 111 C46 114, 42 123, 47 129 L60 126 L61 112 Z'
                }
                fill={outfit.topMain}
                stroke={INK}
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
            )}
            {/* Hand */}
            <circle
              cx={isSide ? '74' : '49'}
              cy="143"
              r="5.5"
              fill={skin.base}
              stroke={INK}
              strokeWidth="2.5"
            />
          </g>

          {/* ================= TORSO & OUTFIT ================= */}
          <g>
            {/* Torso base */}
            <path
              d={
                isSide
                  ? 'M59 112 C59 107, 99 107, 100 113 L103 147 C103 151, 57 151, 57 147 Z'
                  : 'M56 112 C57 107, 103 107, 104 112 L106 146 C106 151, 54 151, 54 146 Z'
              }
              fill={outfit.topMain}
              stroke={INK}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Subtle shading hem on torso */}
            <path
              d={isSide ? 'M60 141 H101 L101 147 H59 Z' : 'M56 141 H104 L104 147 H56 Z'}
              fill={outfit.topShade}
              opacity="0.45"
            />

            {/* Bottom garment: Trousers / Pleated Skirt / Áo Dài Panels */}
            {outfit.isAoDai ? (
              <g>
                {/* Flowing Áo dài front/back flap */}
                <path
                  d={
                    isSide
                      ? 'M60 144 L56 173 C70 177, 94 177, 105 172 L101 144 Z'
                      : 'M56 144 L51 174 C67 178, 93 178, 109 174 L104 144 Z'
                  }
                  fill={outfit.topMain}
                  stroke={INK}
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                {/* Heritage border trim on Áo dài */}
                <path
                  d={isSide ? 'M58 168 Q80 172 103 167' : 'M53 169 Q80 173 107 169'}
                  fill="none"
                  stroke={outfit.trim}
                  strokeWidth="3"
                />
              </g>
            ) : isFemale ? (
              <g>
                {/* Navy pleated school skirt */}
                <path
                  d={
                    isSide
                      ? 'M58 144 L53 165 C68 170, 95 170, 107 164 L101 144 Z'
                      : 'M55 144 L48 165 C65 170, 95 170, 112 165 L105 144 Z'
                  }
                  fill={outfit.bottomMain}
                  stroke={INK}
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                {/* Skirt pleats */}
                <line x1="68" y1="146" x2="64" y2="166" stroke={outfit.bottomShade} strokeWidth="2" />
                <line x1="80" y1="146" x2="80" y2="167" stroke={outfit.bottomShade} strokeWidth="2" />
                <line x1="92" y1="146" x2="96" y2="166" stroke={outfit.bottomShade} strokeWidth="2" />
              </g>
            ) : (
              <g>
                {/* Navy school trousers/shorts */}
                <path
                  d={
                    isSide
                      ? 'M58 144 H102 L101 166 H81 L80 158 L79 166 H59 Z'
                      : 'M55 144 H105 L104 166 H84 L80 156 L76 166 H56 Z'
                  }
                  fill={outfit.bottomMain}
                  stroke={INK}
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                {/* Belt detail */}
                <rect x="60" y="143" width="40" height="4.5" fill={outfit.bottomShade} />
                {!isBack && <rect x="76" y="143" width="8" height="4.5" rx="1" fill="#DCE5F2" stroke={INK} strokeWidth="1.2" />}
              </g>
            )}

            {/* Collar & Placket details (Front & Side — clean plain FPT orange polo, ZERO logo!) */}
            {!isBack && (
              <g>
                {outfit.isAoDai ? (
                  <rect
                    x={isSide ? '74' : '70'}
                    y="107"
                    width={isSide ? '15' : '20'}
                    height="7"
                    rx="3"
                    fill={outfit.topCollar}
                    stroke={INK}
                    strokeWidth="2.2"
                  />
                ) : (
                  <>
                    {/* Crisp folded polo / shirt collar */}
                    <path
                      d={
                        isSide
                          ? 'M71 108 L85 117 L93 108 Z'
                          : 'M65 108 L79 118 L80 112 L81 118 L95 108 Z'
                      }
                      fill={outfit.topCollar}
                      stroke={INK}
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                    {/* Polo placket (FPT Orange Uniform — crisp clean 2-button polo, NO logo) */}
                    {outfitId === 'uniform_default' && !isSide && (
                      <g>
                        <rect
                          x="76.5"
                          y="115"
                          width="7"
                          height="16"
                          rx="2"
                          fill={outfit.topCollar}
                          stroke={INK}
                          strokeWidth="1.6"
                        />
                        <circle cx="80" cy="120" r="1.4" fill="#FFF8EC" />
                        <circle cx="80" cy="126" r="1.4" fill="#FFF8EC" />
                      </g>
                    )}
                    {/* White shirt tie */}
                    {outfit.hasTie && (
                      <path
                        d={
                          isSide
                            ? 'M83 116 L88 136 L84 140 L80 136 Z'
                            : 'M77 115 H83 L85 137 L80 142 L75 137 Z'
                        }
                        fill="#E5483A"
                        stroke={INK}
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    )}
                    {/* Explorer twin pockets & teal neckerchief */}
                    {outfit.hasExplorerPockets && !isSide && (
                      <g>
                        <rect x="61" y="124" width="12" height="11" rx="2" fill={outfit.topShade} stroke={INK} strokeWidth="1.6" />
                        <rect x="87" y="124" width="12" height="11" rx="2" fill={outfit.topShade} stroke={INK} strokeWidth="1.6" />
                      </g>
                    )}
                  </>
                )}

                {/* Backpack shoulder straps visible on front */}
                {hasBackpack && !isSide && (
                  <g>
                    <path d="M62 110 C60 122, 60 134, 62 144" fill="none" stroke={isFemale ? '#F2799B' : '#2E7CC9'} strokeWidth="5.5" strokeLinecap="round" />
                    <path d="M98 110 C100 122, 100 134, 98 144" fill="none" stroke={isFemale ? '#F2799B' : '#2E7CC9'} strokeWidth="5.5" strokeLinecap="round" />
                  </g>
                )}

                {/* Crossbody bag */}
                {hasCrossbody && (
                  <g>
                    <path d="M64 111 L96 144" stroke="#7A4824" strokeWidth="4" strokeLinecap="round" />
                    <rect x="91" y="139" width="16" height="14" rx="4" fill="#B56E3D" stroke={INK} strokeWidth="2.2" />
                    <path d="M91 144 H107" stroke="#F4C76A" strokeWidth="2" />
                  </g>
                )}

                {/* Red scarf accessory */}
                {hasScarf && (
                  <path
                    d={
                      isSide
                        ? 'M72 111 L92 114 L84 128 Z'
                        : 'M64 111 L96 111 L80 128 Z'
                    }
                    fill="#D9382E"
                    stroke={INK}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                )}

                {/* Camera accessory */}
                {hasCamera && (
                  <g>
                    <path d="M71 112 L75 129 M89 112 L85 129" stroke={INK} strokeWidth="1.8" />
                    <rect x="70" y="127" width="20" height="13" rx="3.5" fill="#3B4252" stroke={INK} strokeWidth="2" />
                    <circle cx="80" cy="133.5" r="4.2" fill="#88C0D0" stroke="#ECEFF4" strokeWidth="1.5" />
                  </g>
                )}

                {/* Compass accessory */}
                {hasCompass && (
                  <g>
                    <circle cx="67" cy="138" r="6" fill="#F4C76A" stroke={INK} strokeWidth="2" />
                    <path d="M67 134 L69 138 L67 142 L65 138 Z" fill="#C9302C" />
                  </g>
                )}
              </g>
            )}

            {/* Back view collar & full backpack */}
            {isBack && (
              <g>
                <path
                  d="M67 109 Q80 116 93 109"
                  fill={outfit.topCollar}
                  stroke={INK}
                  strokeWidth="2.2"
                />
                {hasBackpack && (
                  <g>
                    <rect
                      x="54"
                      y="113"
                      width="52"
                      height="40"
                      rx="13"
                      fill={isFemale ? '#EB789A' : '#2E7CC9'}
                      stroke={INK}
                      strokeWidth="3"
                    />
                    <rect
                      x="62"
                      y="131"
                      width="36"
                      height="16"
                      rx="6"
                      fill={isFemale ? '#FBD17A' : '#53A6F2'}
                      stroke={INK}
                      strokeWidth="2.2"
                    />
                    <path d="M72 113 C72 106, 88 106, 88 113" fill="none" stroke={INK} strokeWidth="2.6" />
                  </g>
                )}
              </g>
            )}
          </g>

          {/* ================= RIGHT ARM (near arm — waves / points / swings) ================= */}
          <g className="chibi2d-arm-r">
            <path
              d={
                isSide
                  ? 'M82 116 C89 125, 92 135, 88 144 C84 148, 77 145, 76 139 L74 123 Z'
                  : 'M105 114 C116 122, 119 135, 114 144 C110 148, 103 145, 102 139 L98 124 Z'
              }
              fill={outfit.isAoDai ? outfit.topMain : skin.base}
              stroke={INK}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {!outfit.isAoDai && (
              <path
                d={
                  isSide
                    ? 'M78 112 C88 114, 92 123, 87 129 L75 126 L75 112 Z'
                    : 'M104 111 C114 114, 118 123, 113 129 L100 126 L99 112 Z'
                }
                fill={outfit.topMain}
                stroke={INK}
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
            )}
            <circle
              cx={isSide ? '84' : '111'}
              cy="143"
              r="5.5"
              fill={skin.base}
              stroke={INK}
              strokeWidth="2.5"
            />
          </g>

          {/* ================= NECK ================= */}
          <rect x="74" y="100" width="12" height="12" rx="5" fill={skin.shade} stroke={INK} strokeWidth="2.2" />

          {/* ================= HEAD ================= */}
          <g>
            {/* Ears */}
            {!isSide ? (
              <>
                <circle cx="37" cy="75" r="7.5" fill={skin.base} stroke={INK} strokeWidth="2.8" />
                <circle cx="123" cy="75" r="7.5" fill={skin.base} stroke={INK} strokeWidth="2.8" />
              </>
            ) : (
              <circle cx="52" cy="75" r="7.5" fill={skin.base} stroke={INK} strokeWidth="2.8" />
            )}

            {/* Rounded cute chibi face / skull */}
            <ellipse
              cx="80"
              cy="67"
              rx={isSide ? '39' : '43'}
              ry="39"
              fill={skin.base}
              stroke={INK}
              strokeWidth="3.2"
            />

            {/* Soft warm cheek shadow along chin */}
            {!isBack && (
              <path
                d="M45 83 C56 102, 104 102, 115 83 C103 97, 57 97, 45 83 Z"
                fill={skin.shade}
                opacity="0.35"
              />
            )}

            {/* ================= FACIAL FEATURES (FRONT & SIDE) ================= */}
            {!isBack && (
              <g transform={isSide ? 'translate(10 0)' : undefined}>
                {/* Rosy chibi cheeks */}
                <ellipse cx={isSide ? '62' : '53'} cy="83" rx="7.5" ry="4.5" fill={skin.blush} opacity="0.58" />
                {!isSide && (
                  <ellipse cx="107" cy="83" rx="7.5" ry="4.5" fill={skin.blush} opacity="0.58" />
                )}
                {isSide && (
                  <ellipse cx="100" cy="83" rx="6" ry="4" fill={skin.blush} opacity="0.55" />
                )}

                {/* Eyes */}
                <g className="chibi2d-eyes">
                  {isHappySquint ? (
                    <>
                      <path
                        d={isSide ? 'M64 73 Q71 65 78 73' : 'M54 73 Q62 64 70 73'}
                        fill="none"
                        stroke={INK}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                      />
                      <path
                        d={isSide ? 'M88 73 Q94 65 100 73' : 'M90 73 Q98 64 106 73'}
                        fill="none"
                        stroke={INK}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                      />
                    </>
                  ) : (
                    <>
                      {/* Left eye */}
                      <ellipse
                        cx={isSide ? '70' : '61'}
                        cy="72"
                        rx={isSide ? '7.5' : '8.5'}
                        ry={isCurious ? '10.2' : '9.4'}
                        fill="#2E1B12"
                      />
                      <ellipse
                        cx={isSide ? '70' : '61'}
                        cy="74"
                        rx={isSide ? '5.2' : '6'}
                        ry="5.5"
                        fill="#6B4027"
                      />
                      <circle cx={isSide ? '73' : '64'} cy="68.5" r="3.1" fill="#FFFFFF" />
                      <circle cx={isSide ? '67' : '58'} cy="75.5" r="1.5" fill="#FFFFFF" />

                      {/* Right eye */}
                      <ellipse
                        cx={isSide ? '95' : '99'}
                        cy="72"
                        rx={isSide ? '6.6' : '8.5'}
                        ry={isCurious ? '10.2' : '9.4'}
                        fill="#2E1B12"
                      />
                      <ellipse
                        cx={isSide ? '95' : '99'}
                        cy="74"
                        rx={isSide ? '4.5' : '6'}
                        ry="5.5"
                        fill="#6B4027"
                      />
                      <circle cx={isSide ? '97' : '102'} cy="68.5" r="3.1" fill="#FFFFFF" />
                      <circle cx={isSide ? '93' : '96'} cy="75.5" r="1.5" fill="#FFFFFF" />
                    </>
                  )}
                </g>

                {/* Eyebrows */}
                <path
                  d={
                    isDetermined
                      ? isSide
                        ? 'M63 59 L77 61'
                        : 'M53 59 L69 61'
                      : isSide
                        ? 'M63 60 Q70 56 76 59'
                        : 'M54 60 Q62 56 69 59'
                  }
                  fill="none"
                  stroke={hair.shade}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d={
                    isDetermined
                      ? isSide
                        ? 'M88 61 L101 59'
                        : 'M91 61 L107 59'
                      : isSide
                        ? 'M89 59 Q95 56 101 60'
                        : 'M91 59 Q98 56 106 60'
                  }
                  fill="none"
                  stroke={hair.shade}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />

                {/* Mouth */}
                <g className="chibi2d-mouth">
                  {isTalking ? (
                    <ellipse
                      cx={isSide ? '84' : '80'}
                      cy="87"
                      rx="6.2"
                      ry="5.6"
                      fill="#E56B6F"
                      stroke={INK}
                      strokeWidth="2.2"
                    />
                  ) : isCurious ? (
                    <circle
                      cx={isSide ? '84' : '80'}
                      cy="87"
                      r="4.5"
                      fill="#E56B6F"
                      stroke={INK}
                      strokeWidth="2.2"
                    />
                  ) : (
                    <path
                      d={
                        isSide
                          ? 'M76 84 Q84 95 92 84 Z'
                          : 'M71 83 Q80 96 89 83 Z'
                      }
                      fill="#E56B6F"
                      stroke={INK}
                      strokeWidth="2.3"
                      strokeLinejoin="round"
                    />
                  )}
                </g>

                {/* Glasses accessory */}
                {hasGlasses && (
                  <g>
                    <circle
                      cx={isSide ? '70' : '61'}
                      cy="72"
                      r="11.5"
                      fill="rgba(255,255,255,0.22)"
                      stroke="#344054"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={isSide ? '95' : '99'}
                      cy="72"
                      r="11.5"
                      fill="rgba(255,255,255,0.22)"
                      stroke="#344054"
                      strokeWidth="2.5"
                    />
                    <line
                      x1={isSide ? '81.5' : '72.5'}
                      y1="72"
                      x2={isSide ? '83.5' : '87.5'}
                      y2="72"
                      stroke="#344054"
                      strokeWidth="2.5"
                    />
                  </g>
                )}
              </g>
            )}

            {/* ================= HAIR CAP & BANGS ================= */}
            {isBack ? (
              <g>
                {/* Full back-of-head hair dome */}
                <path
                  d="M35 74 C32 36, 56 22, 80 22 C104 22, 128 36, 125 74 C124 94, 108 103, 80 103 C52 103, 36 94, 35 74 Z"
                  fill={hair.base}
                  stroke={INK}
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                {/* Glossy hair crown highlight arc */}
                <path
                  d="M52 44 Q80 32 108 44"
                  fill="none"
                  stroke={hair.highlight}
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                {/* Girl twin pigtails from behind */}
                {isFemale && (
                  <>
                    <path
                      d="M37 56 C16 52, 14 82, 28 94 C39 99, 46 86, 42 71 Z"
                      fill={hair.base}
                      stroke={INK}
                      strokeWidth="3"
                    />
                    <ellipse cx="38" cy="58" rx="5.5" ry="6.5" fill="#F26D8A" stroke={INK} strokeWidth="2.2" />
                    <path
                      d="M123 56 C144 52, 146 82, 132 94 C121 99, 114 86, 118 71 Z"
                      fill={hair.base}
                      stroke={INK}
                      strokeWidth="3"
                    />
                    <ellipse cx="122" cy="58" rx="5.5" ry="6.5" fill="#F26D8A" stroke={INK} strokeWidth="2.2" />
                  </>
                )}
              </g>
            ) : (
              <g>
                {/* Front / Side fluffy bangs + crown */}
                {isFemale ? (
                  <path
                    d="M35 67 C33 34, 57 22, 80 22 C103 22, 127 34, 125 67 C121 56, 114 55, 112 63 C106 54, 96 54, 92 64 C85 52, 75 52, 68 64 C63 54, 53 54, 48 63 C45 55, 39 57, 35 67 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                  />
                ) : (
                  <path
                    d="M34 69 C28 45, 44 25, 67 22 L73 16 L82 22 C104 22, 128 36, 126 67 C121 55, 113 55, 108 64 C102 52, 92 52, 86 63 C79 51, 69 51, 63 63 C57 53, 47 54, 43 64 C40 57, 37 61, 34 69 Z"
                    fill={hair.base}
                    stroke={INK}
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                  />
                )}
                {/* Soft storybook hair shine */}
                <path
                  d="M52 40 Q68 33 84 37 M94 39 Q104 42 110 47"
                  fill="none"
                  stroke={hair.highlight}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  opacity="0.72"
                />
              </g>
            )}

            {/* Hair ribbon accessory */}
            {hasRibbon && (
              <g transform={isSide ? 'translate(8 0)' : undefined}>
                <path
                  d="M96 31 L111 24 L108 38 Z M96 31 L84 22 L86 36 Z"
                  fill="#E4577A"
                  stroke={INK}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <circle cx="96" cy="31" r="4" fill="#FF9EB5" stroke={INK} strokeWidth="2" />
              </g>
            )}

            {/* Heritage explorer sun hat accessory */}
            {hasHat && (
              <g>
                <ellipse cx="80" cy="30" rx="46" ry="10.5" fill="#C9A86A" stroke={INK} strokeWidth="2.8" />
                <path
                  d="M52 29 C54 11, 106 11, 108 29 Z"
                  fill="#DEC187"
                  stroke={INK}
                  strokeWidth="2.8"
                />
                <path d="M53 26 Q80 31 107 26" fill="none" stroke="#357D68" strokeWidth="4.5" />
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
}
