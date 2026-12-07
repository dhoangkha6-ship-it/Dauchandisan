import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CharacterAnimationState } from '../types/character.types';
import {
  evaluateCharacterPose,
  getHairPalette,
  getSkinPalette,
  resolveCompatibleAccessories,
  resolveViewAngleFromYaw,
  type CharacterRoleArchetype,
} from '../utils/characterKinematics';

export type CharacterFramingMode = 'full' | 'bust' | 'face' | 'outfit';

export interface StylizedCharacter25DProps {
  gender: 'MALE' | 'FEMALE';
  roleArchetype?: CharacterRoleArchetype;
  skinToneId?: string;
  hairColorId?: string;
  faceId?: string;
  outfitId?: string;
  accessoryIds?: readonly string[];
  animationState?: CharacterAnimationState;
  facing?: 'left' | 'right';
  yaw?: number;
  onYawChange?: (yaw: number) => void;
  interactiveRotate?: boolean;
  showPedestal?: boolean;
  showShadow?: boolean;
  enableBlink?: boolean;
  isTalking?: boolean;
  reducedMotion?: boolean;
  framing?: CharacterFramingMode;
  className?: string;
}

/**
 * Stylized Semi-Realistic 2.5D Articulated Human Character Rig (Visual Upgrade V2.0 §V & §VI).
 * - Calibrated THCS student proportions (~5.6 heads tall) & Adult Teacher/Librarian (~6.3 heads tall).
 * - Continuous anatomical skeleton (pelvis -> thighs -> knees -> calves -> shoes; chest -> shoulders -> elbows -> hands; neck -> sculpted head).
 * - Zero chibi big-head ratios, zero oval-mitten hands, zero whole-body scaleY breathing.
 * - Supports full / face / outfit / bust camera framing + 360° studio rotation + natural blinking & look-around gaze.
 */
export function StylizedCharacter25D({
  gender,
  roleArchetype = 'STUDENT',
  skinToneId = 'skin_natural',
  hairColorId = 'hair_chestnut',
  faceId = 'face_cheerful',
  outfitId = 'uniform_default',
  accessoryIds = [],
  animationState = 'IDLE',
  facing = 'right',
  yaw,
  onYawChange,
  interactiveRotate = false,
  showPedestal = false,
  showShadow = true,
  enableBlink = true,
  isTalking = false,
  reducedMotion = false,
  framing = 'full',
  className = '',
}: StylizedCharacter25DProps) {
  const uid = useId().replace(/:/g, '');
  const [timeSec, setTimeSec] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);
  const dragRef = useRef<{ active: boolean; startX: number; startYaw: number }>({
    active: false,
    startX: 0,
    startYaw: yaw ?? 0,
  });

  // Smooth adaptive animation loop (~30fps for active motion, ~14fps for calm idle)
  useEffect(() => {
    if (reducedMotion) {
      setTimeSec(0);
      return;
    }
    const isCalmPose = animationState === 'IDLE' || animationState === 'LISTEN' || animationState === 'SIT';
    const intervalMs = isCalmPose ? 72 : 34;
    let rafId = 0;
    const startTs = performance.now();
    let lastEmit = 0;

    const tick = (now: number) => {
      if (now - lastEmit >= intervalMs) {
        setTimeSec((now - startTs) / 1000);
        lastEmit = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [animationState, reducedMotion]);

  // Autonomous natural blinking every 3.0–5.6 seconds
  useEffect(() => {
    if (!enableBlink || reducedMotion) {
      setIsBlinking(false);
      return;
    }
    let timeoutId = 0;
    let closeId = 0;
    const schedule = () => {
      const wait = 3000 + Math.random() * 2600;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        closeId = window.setTimeout(() => {
          setIsBlinking(false);
          schedule();
        }, 130);
      }, wait);
    };
    schedule();
    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(closeId);
    };
  }, [enableBlink, reducedMotion]);

  const pose = useMemo(
    () => evaluateCharacterPose(animationState, timeSec, isTalking),
    [animationState, timeSec, isTalking],
  );

  const skin = getSkinPalette(skinToneId);
  const hair = getHairPalette(
    roleArchetype === 'TEACHER' || roleArchetype === 'LIBRARIAN'
      ? 'hair_dark_espresso'
      : hairColorId,
  );

  const effectiveOutfitId =
    roleArchetype === 'TEACHER'
      ? 'teacher_ao_dai'
      : roleArchetype === 'LIBRARIAN'
        ? 'librarian_uniform'
        : outfitId;

  const { active: activeAcc } = useMemo(
    () =>
      roleArchetype === 'STUDENT'
        ? resolveCompatibleAccessories(accessoryIds, effectiveOutfitId)
        : { active: roleArchetype === 'TEACHER' || roleArchetype === 'LIBRARIAN' ? ['acc_glasses'] : [] },
    [accessoryIds, effectiveOutfitId, roleArchetype],
  );

  const hasAcc = (id: string) => activeAcc.includes(id);

  const { view, flipX } = resolveViewAngleFromYaw(yaw, facing);
  const isBackView = view === 'back';
  const isFemale = gender === 'FEMALE' || roleArchetype === 'TEACHER' || roleArchetype === 'LIBRARIAN';
  const isAdult = roleArchetype === 'TEACHER' || roleArchetype === 'LIBRARIAN';

  // Outfit Palette & Tailoring Definitions
  const outfitStyle = useMemo(() => {
    switch (effectiveOutfitId) {
      case 'teacher_ao_dai':
        return {
          topMain: '#faf0db',
          topLight: '#fff8ea',
          topShade: '#dfc79b',
          collar: '#f2e1bc',
          sleeveLong: true,
          bottomMain: '#287766',
          bottomShade: '#195447',
          shoe: '#e0d1b4',
          shoeSole: '#9c8a6c',
          isAoDai: true,
          aoDaiAccent: '#d66d85',
          hasLotusArt: true,
          isPleatedSkirt: false,
        };
      case 'librarian_uniform':
        return {
          topMain: '#eb6c24',
          topLight: '#f88a47',
          topShade: '#c24d0f',
          collar: '#f58845',
          sleeveLong: false,
          bottomMain: '#343a45',
          bottomShade: '#1f242c',
          shoe: '#4c372a',
          shoeSole: '#2c1f17',
          isAoDai: false,
          aoDaiAccent: '#f2b749',
          hasLotusArt: false,
          isPleatedSkirt: false,
        };
      case 'outfit_white_shirt':
        return {
          topMain: '#f8fafc',
          topLight: '#ffffff',
          topShade: '#d5dfeb',
          collar: '#ffffff',
          sleeveLong: false,
          bottomMain: '#232934',
          bottomShade: '#13171e',
          shoe: '#262b33',
          shoeSole: '#e2e8f0',
          isAoDai: false,
          aoDaiAccent: '#cbd5e1',
          hasLotusArt: false,
          isPleatedSkirt: false,
        };
      case 'outfit_ao_dai_white':
        return {
          topMain: '#fdfbf5',
          topLight: '#ffffff',
          topShade: '#e5dcc9',
          collar: '#ffffff',
          sleeveLong: true,
          bottomMain: '#f5f0e5',
          bottomShade: '#d9d0bb',
          shoe: '#e6d9be',
          shoeSole: '#baa98c',
          isAoDai: true,
          aoDaiAccent: '#d5b775',
          hasLotusArt: false,
          isPleatedSkirt: false,
        };
      case 'outfit_ao_dai_hue':
        return isFemale
          ? {
              topMain: '#723b87',
              topLight: '#8c50a3',
              topShade: '#4f2261',
              collar: '#874a9e',
              sleeveLong: true,
              bottomMain: '#f7f1e1',
              bottomShade: '#dbd0b7',
              shoe: '#5b2a6c',
              shoeSole: '#e5d6b7',
              isAoDai: true,
              aoDaiAccent: '#e5a237',
              hasLotusArt: true,
              isPleatedSkirt: false,
            }
          : {
              topMain: '#28475e',
              topLight: '#385f7c',
              topShade: '#182f40',
              collar: '#345a75',
              sleeveLong: true,
              bottomMain: '#f5efe1',
              bottomShade: '#d9ceb8',
              shoe: '#402c1e',
              shoeSole: '#281a11',
              isAoDai: true,
              aoDaiAccent: '#e5a237',
              hasLotusArt: false,
              isPleatedSkirt: false,
            };
      case 'outfit_explorer':
        return {
          topMain: '#ede3cb',
          topLight: '#f8f2e2',
          topShade: '#cfbe98',
          collar: '#f5edd9',
          sleeveLong: false,
          bottomMain: '#765738',
          bottomShade: '#543c25',
          shoe: '#5e3d25',
          shoeSole: '#382315',
          isAoDai: false,
          aoDaiAccent: '#b88635',
          hasLotusArt: false,
          isPleatedSkirt: false,
        };
      case 'uniform_default':
      default:
        return {
          topMain: '#f06e1e',
          topLight: '#fb8b42',
          topShade: '#c64f0c',
          collar: '#fa893e',
          sleeveLong: false,
          bottomMain: isFemale ? '#c8ad8a' : '#353e4b',
          bottomShade: isFemale ? '#a68863' : '#212730',
          shoe: '#f6f4ef',
          shoeSole: '#cbd5e1',
          isAoDai: false,
          aoDaiAccent: '#f7c96e',
          hasLotusArt: false,
          isPleatedSkirt: isFemale,
        };
    }
  }, [effectiveOutfitId, isFemale]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveRotate || !onYawChange) return;
    dragRef.current = { active: true, startX: e.clientX, startYaw: yaw ?? 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !onYawChange) return;
    const dx = e.clientX - dragRef.current.startX;
    onYawChange(dragRef.current.startYaw + dx * 0.015);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  // True 5.6–6.3 head human anatomy coordinate canvas (220 x 380):
  // Head sits at y=28..86 (height ~58u), full figure y=28..354 (height ~326u -> 5.62 heads tall!)
  // Adult teachers/librarians get slightly slimmer cranium scale (0.93) -> ~6.1 heads tall!
  const viewBox =
    framing === 'face'
      ? '52 14 116 116'
      : framing === 'outfit'
        ? '24 94 172 224'
        : framing === 'bust'
          ? '36 14 148 164'
          : '0 0 220 380';

  const outline = 'rgba(46, 30, 19, 0.72)';
  const headScale = isAdult ? 0.93 : 1.0;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative flex h-full w-full items-center justify-center select-none ${
        interactiveRotate ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
    >
      <svg
        viewBox={viewBox}
        className="h-full w-full overflow-visible"
        role="img"
        aria-label="Nhân vật Dấu Chân Di Sản"
      >
        <defs>
          <linearGradient id={`${uid}-skin`} x1="0.15" y1="0" x2="0.88" y2="1">
            <stop offset="0%" stopColor={skin.highlight} />
            <stop offset="56%" stopColor={skin.base} />
            <stop offset="100%" stopColor={skin.shadow} />
          </linearGradient>
          <radialGradient id={`${uid}-face`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor={skin.highlight} />
            <stop offset="62%" stopColor={skin.base} />
            <stop offset="100%" stopColor={skin.shadow} />
          </radialGradient>
          <linearGradient id={`${uid}-hair`} x1="0.18" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor={hair.highlight} />
            <stop offset="44%" stopColor={hair.base} />
            <stop offset="100%" stopColor={hair.dark} />
          </linearGradient>
          <linearGradient id={`${uid}-top`} x1="0.12" y1="0" x2="0.92" y2="1">
            <stop offset="0%" stopColor={outfitStyle.topLight} />
            <stop offset="42%" stopColor={outfitStyle.topMain} />
            <stop offset="100%" stopColor={outfitStyle.topShade} />
          </linearGradient>
          <linearGradient id={`${uid}-bottom`} x1="0.15" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor={outfitStyle.bottomMain} />
            <stop offset="100%" stopColor={outfitStyle.bottomShade} />
          </linearGradient>
          <radialGradient id={`${uid}-iris`} cx="40%" cy="36%" r="65%">
            <stop offset="0%" stopColor="#5c3922" />
            <stop offset="55%" stopColor="#2e1b10" />
            <stop offset="100%" stopColor="#160c06" />
          </radialGradient>
          <radialGradient id={`${uid}-pedestal`} cx="48%" cy="42%" r="55%">
            <stop offset="0%" stopColor="#fbf2dc" />
            <stop offset="68%" stopColor="#dfc591" />
            <stop offset="100%" stopColor="#a7864d" />
          </radialGradient>
          <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(26, 36, 30, 0.36)" />
            <stop offset="65%" stopColor="rgba(26, 36, 30, 0.14)" />
            <stop offset="100%" stopColor="rgba(26, 36, 30, 0)" />
          </radialGradient>
        </defs>

        {/* Studio Turntable Pedestal */}
        {showPedestal && framing === 'full' && (
          <g>
            <ellipse cx="110" cy="362" rx="70" ry="13.5" fill="rgba(76, 54, 28, 0.22)" />
            <path
              d="M46 352 L46 359 A64 11.5 0 0 0 174 359 L174 352 Z"
              fill="#b08c4f"
              stroke="#8b6932"
              strokeWidth="1.2"
            />
            <ellipse
              cx="110"
              cy="352"
              rx="64"
              ry="11.5"
              fill={`url(#${uid}-pedestal)`}
              stroke="#c29a4f"
              strokeWidth="1.4"
            />
            <ellipse cx="110" cy="350.5" rx="50" ry="7.2" fill="#fffaf0" opacity="0.45" />
          </g>
        )}

        {/* Grounded Contact Shadow */}
        {showShadow && framing === 'full' && (
          <ellipse
            cx={110 + pose.pelvisShiftX * 0.4}
            cy="352"
            rx={38 * pose.shadowScaleX}
            ry="8"
            fill={`url(#${uid}-shadow)`}
          />
        )}

        {/* MASTER SKELETON ROOT */}
        <g transform={flipX ? 'translate(220 0) scale(-1 1)' : undefined}>
          <g
            transform={`translate(${pose.pelvisShiftX.toFixed(2)} ${pose.pelvisY.toFixed(2)}) rotate(${pose.pelvisTiltDeg.toFixed(2)} 110 206)`}
          >
            {/* REAR BACKPACK LAYER */}
            {hasAcc('acc_backpack') && !isBackView && (
              <g transform={`translate(0 ${pose.shoulderLiftY.toFixed(2)}) rotate(${pose.chestTiltDeg.toFixed(2)} 110 186)`}>
                <rect
                  x="76"
                  y="112"
                  width="68"
                  height="78"
                  rx="16"
                  fill="#875d32"
                  stroke={outline}
                  strokeWidth="1.6"
                />
                <rect x="82" y="118" width="56" height="22" rx="8" fill="#a27442" />
                <rect x="88" y="104" width="44" height="12" rx="5" fill="#bf935a" stroke={outline} strokeWidth="1.3" />
              </g>
            )}

            {/* BACK HAIR (Long female hair flowing behind shoulders) */}
            {isFemale && roleArchetype !== 'LIBRARIAN' && !isBackView && (
              <g
                transform={`translate(0 ${(pose.shoulderLiftY + pose.headNodY).toFixed(2)}) rotate(${pose.headTiltDeg.toFixed(2)} 110 92)`}
              >
                <path
                  d="M82 64 C72 94, 71 132, 79 156 C86 164, 96 162, 100 150 L120 150 C124 162, 134 164, 141 156 C149 132, 148 94, 138 64 Z"
                  fill={`url(#${uid}-hair)`}
                  stroke={outline}
                  strokeWidth="1.5"
                />
              </g>
            )}

            {/* REAR ÁO DÀI BACK PANEL */}
            {outfitStyle.isAoDai && (
              <g transform={`rotate(${(pose.skirtSwayDeg * 0.65).toFixed(2)} 110 198)`}>
                <path
                  d="M89 198 L81 306 Q110 315 139 306 L131 198 Z"
                  fill={outfitStyle.topShade}
                  stroke={outline}
                  strokeWidth="1.4"
                />
              </g>
            )}

            {/* ==================== ARTICULATED LEGS (HIP -> KNEE -> CALF -> SHOE) ==================== */}
            {/* LEFT LEG */}
            <g transform={`rotate(${pose.leftHipDeg.toFixed(2)} 98 206)`}>
              <path
                d={
                  outfitStyle.isPleatedSkirt
                    ? 'M88 206 L106 206 L104 274 L90 274 Z'
                    : 'M86 204 L108 204 L105 276 L88 276 Z'
                }
                fill={outfitStyle.isPleatedSkirt ? `url(#${uid}-skin)` : `url(#${uid}-bottom)`}
                stroke={outline}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Subtle inner thigh crease highlight */}
              <path
                d="M92 212 L94 268"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              {/* Left Knee & Calf */}
              <g transform={`rotate(${pose.leftKneeDeg.toFixed(2)} 97 272)`}>
                <path
                  d={
                    outfitStyle.isPleatedSkirt
                      ? 'M90 270 L104 270 L101 336 L91 336 Z'
                      : 'M88 270 L105 270 L103 336 L89 336 Z'
                  }
                  fill={outfitStyle.isPleatedSkirt ? `url(#${uid}-skin)` : `url(#${uid}-bottom)`}
                  stroke={outline}
                  strokeWidth="1.5"
                />
                {outfitStyle.isPleatedSkirt && (
                  <path
                    d="M90.5 314 L101.5 314 L101 336 L91 336 Z"
                    fill="#ffffff"
                    stroke={outline}
                    strokeWidth="1.2"
                  />
                )}
                {/* Structured Left Shoe */}
                <path
                  d="M87 334 Q97 330 104 336 L105 347 Q92 352 80 347 Q79 339 87 334 Z"
                  fill={outfitStyle.shoe}
                  stroke={outline}
                  strokeWidth="1.5"
                />
                <path
                  d="M81 346 Q93 350 104 346"
                  fill="none"
                  stroke={outfitStyle.shoeSole}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* RIGHT LEG */}
            <g transform={`rotate(${pose.rightHipDeg.toFixed(2)} 122 206)`}>
              <path
                d={
                  outfitStyle.isPleatedSkirt
                    ? 'M114 206 L132 206 L130 274 L116 274 Z'
                    : 'M112 204 L134 204 L132 276 L115 276 Z'
                }
                fill={outfitStyle.isPleatedSkirt ? `url(#${uid}-skin)` : `url(#${uid}-bottom)`}
                stroke={outline}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M118 212 L119 268"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <g transform={`rotate(${pose.rightKneeDeg.toFixed(2)} 123 272)`}>
                <path
                  d={
                    outfitStyle.isPleatedSkirt
                      ? 'M116 270 L130 270 L129 336 L119 336 Z'
                      : 'M115 270 L132 270 L131 336 L117 336 Z'
                  }
                  fill={outfitStyle.isPleatedSkirt ? `url(#${uid}-skin)` : `url(#${uid}-bottom)`}
                  stroke={outline}
                  strokeWidth="1.5"
                />
                {outfitStyle.isPleatedSkirt && (
                  <path
                    d="M118.5 314 L129.5 314 L129 336 L119 336 Z"
                    fill="#ffffff"
                    stroke={outline}
                    strokeWidth="1.2"
                  />
                )}
                <path
                  d="M116 336 Q123 330 133 334 Q141 339 140 347 Q128 352 115 347 Z"
                  fill={outfitStyle.shoe}
                  stroke={outline}
                  strokeWidth="1.5"
                />
                <path
                  d="M116 346 Q127 350 139 346"
                  fill="none"
                  stroke={outfitStyle.shoeSole}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* PLEATED SKIRT */}
            {outfitStyle.isPleatedSkirt && (
              <g transform={`rotate(${(pose.skirtSwayDeg * 0.55).toFixed(2)} 110 196)`}>
                <path
                  d="M88 195 L132 195 L143 248 Q110 255 77 248 Z"
                  fill={`url(#${uid}-bottom)`}
                  stroke={outline}
                  strokeWidth="1.5"
                />
                <line x1="95" y1="198" x2="89" y2="248" stroke={outfitStyle.bottomShade} strokeWidth="1.4" />
                <line x1="104" y1="198" x2="102" y2="250" stroke={outfitStyle.bottomShade} strokeWidth="1.4" />
                <line x1="116" y1="198" x2="118" y2="250" stroke={outfitStyle.bottomShade} strokeWidth="1.4" />
                <line x1="125" y1="198" x2="131" y2="248" stroke={outfitStyle.bottomShade} strokeWidth="1.4" />
              </g>
            )}

            {/* ==================== UPPER TORSO / SHOULDERS / ARMS (Anatomical breathing lift, ZERO scaleY) ==================== */}
            <g
              transform={`translate(0 ${pose.shoulderLiftY.toFixed(2)}) rotate(${pose.chestTiltDeg.toFixed(2)} 110 194)`}
            >
              {/* LEFT ARM (Shoulder Pivot at 81, 118) */}
              <g transform={`rotate(${pose.leftShoulderDeg.toFixed(2)} 81 118)`}>
                <path
                  d="M74 118 Q81 112 88 118 L85 166 Q79 170 73 166 Z"
                  fill={outfitStyle.sleeveLong ? `url(#${uid}-top)` : `url(#${uid}-skin)`}
                  stroke={outline}
                  strokeWidth="1.5"
                />
                {!outfitStyle.sleeveLong && (
                  <path
                    d="M72 117 Q81 109 90 117 L89 143 Q80 146 71 142 Z"
                    fill={`url(#${uid}-top)`}
                    stroke={outline}
                    strokeWidth="1.5"
                  />
                )}
                <g transform={`rotate(${pose.leftElbowDeg.toFixed(2)} 79 165)`}>
                  <path
                    d="M74 162 L84 162 L82 208 Q78 212 73 208 Z"
                    fill={outfitStyle.sleeveLong ? `url(#${uid}-top)` : `url(#${uid}-skin)`}
                    stroke={outline}
                    strokeWidth="1.5"
                  />
                  {/* Sculpted Left Hand (Palm + Thumb + Curled Fingers) */}
                  <path
                    d="M73 207 L82 207 L84 214 Q84 221 79 223 Q74 223 72 218 L70 213 Q70 209 73 207 Z"
                    fill={`url(#${uid}-skin)`}
                    stroke={outline}
                    strokeWidth="1.35"
                    strokeLinejoin="round"
                  />
                </g>
              </g>

              {/* RIGHT ARM (Shoulder Pivot at 139, 118) */}
              <g transform={`rotate(${pose.rightShoulderDeg.toFixed(2)} 139 118)`}>
                <path
                  d="M132 118 Q139 112 146 118 L147 166 Q141 170 135 166 Z"
                  fill={outfitStyle.sleeveLong ? `url(#${uid}-top)` : `url(#${uid}-skin)`}
                  stroke={outline}
                  strokeWidth="1.5"
                />
                {!outfitStyle.sleeveLong && (
                  <path
                    d="M130 117 Q139 109 148 117 L149 142 Q140 146 131 143 Z"
                    fill={`url(#${uid}-top)`}
                    stroke={outline}
                    strokeWidth="1.5"
                  />
                )}
                <g transform={`rotate(${pose.rightElbowDeg.toFixed(2)} 141 165)`}>
                  <path
                    d="M136 162 L146 162 L147 208 Q142 212 138 208 Z"
                    fill={outfitStyle.sleeveLong ? `url(#${uid}-top)` : `url(#${uid}-skin)`}
                    stroke={outline}
                    strokeWidth="1.5"
                  />
                  {/* Sculpted Right Hand */}
                  <path
                    d="M138 207 L147 207 Q150 209 150 213 L148 218 Q146 223 141 223 Q136 221 136 214 Z"
                    fill={`url(#${uid}-skin)`}
                    stroke={outline}
                    strokeWidth="1.35"
                    strokeLinejoin="round"
                  />
                </g>
              </g>

              {/* SCULPTED TORSO GARMENT */}
              <path
                d={
                  isFemale
                    ? 'M82 114 Q110 105 138 114 L132 174 Q133 190 134 202 Q110 208 86 202 Q87 190 88 174 Z'
                    : 'M80 114 Q110 105 140 114 L134 202 Q110 208 86 202 Z'
                }
                fill={`url(#${uid}-top)`}
                stroke={outline}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {/* Soft cloth highlight & side crease */}
              <path
                d="M90 124 Q94 156 91 194"
                fill="none"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M130 124 Q127 156 129 194"
                fill="none"
                stroke="rgba(28,20,14,0.09)"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Belt / Waistband */}
              {!outfitStyle.isAoDai && !outfitStyle.isPleatedSkirt && (
                <g>
                  <rect x="86" y="196" width="48" height="8" rx="3" fill="#473020" stroke={outline} strokeWidth="1.3" />
                  <rect x="105" y="196.5" width="10" height="7" rx="2" fill="#dbb467" stroke={outline} strokeWidth="1.1" />
                </g>
              )}

              {/* Collar & Tailoring Details */}
              {!isBackView && (
                <>
                  {outfitStyle.isAoDai ? (
                    <>
                      <path
                        d="M100 104 Q110 108 120 104 L120 113 Q110 117 100 113 Z"
                        fill={outfitStyle.collar}
                        stroke={outline}
                        strokeWidth="1.35"
                      />
                      <path d="M117 113 Q127 123 132 138" fill="none" stroke={outfitStyle.aoDaiAccent} strokeWidth="1.3" opacity="0.85" />
                    </>
                  ) : (
                    <>
                      <path d="M98 107 L110 121 L122 107" fill="none" stroke={outline} strokeWidth="1.5" strokeLinejoin="round" />
                      <path d="M97 107 L109 120 L100 122 Z" fill={outfitStyle.collar} stroke={outline} strokeWidth="1.25" />
                      <path d="M123 107 L111 120 L120 122 Z" fill={outfitStyle.collar} stroke={outline} strokeWidth="1.25" />
                      <line x1="110" y1="120" x2="110" y2="144" stroke={outline} strokeWidth="1.2" opacity="0.55" />
                      <circle cx="110" cy="128" r="1.5" fill="#fffdf7" stroke={outline} strokeWidth="0.7" />
                      <circle cx="110" cy="138" r="1.5" fill="#fffdf7" stroke={outline} strokeWidth="0.7" />
                      {effectiveOutfitId === 'outfit_explorer' && (
                        <>
                          <rect x="91" y="132" width="13" height="14" rx="2.2" fill={outfitStyle.topShade} stroke={outline} strokeWidth="1.1" />
                          <rect x="116" y="132" width="13" height="14" rx="2.2" fill={outfitStyle.topShade} stroke={outline} strokeWidth="1.1" />
                        </>
                      )}
                    </>
                  )}
                </>
              )}

              {/* FRONT ÁO DÀI FLOWING FLAP */}
              {outfitStyle.isAoDai && (
                <g transform={`rotate(${pose.skirtSwayDeg.toFixed(2)} 110 198)`}>
                  <path
                    d="M88 198 L132 198 L137 305 Q110 314 83 305 Z"
                    fill={`url(#${uid}-top)`}
                    stroke={outline}
                    strokeWidth="1.55"
                  />
                  <path
                    d="M85 299 Q110 307 135 299"
                    fill="none"
                    stroke={outfitStyle.aoDaiAccent}
                    strokeWidth="2.2"
                  />
                  {outfitStyle.hasLotusArt && !isBackView && (
                    <g opacity="0.92">
                      <path d="M110 286 C110 264, 112 250, 115 238" fill="none" stroke="#4d8b59" strokeWidth="1.9" strokeLinecap="round" />
                      <ellipse cx="104" cy="276" rx="9" ry="4.5" fill="#5d9a67" />
                      <ellipse cx="116" cy="280" rx="7" ry="3.8" fill="#4a8556" />
                      <path d="M115 238 Q108 231 115 224 Q122 231 115 238 Z" fill="#ec8299" />
                      <path d="M115 238 Q104 236 106 228 Q112 232 115 238 Z" fill="#f5a5b8" />
                      <path d="M115 238 Q126 236 124 228 Q118 232 115 238 Z" fill="#f5a5b8" />
                    </g>
                  )}
                </g>
              )}

              {/* ==================== TORSO-ANCHORED ACCESSORIES ==================== */}
              {hasAcc('acc_backpack') && !isBackView && (
                <g>
                  <path d="M89 112 Q91 144 88 188" fill="none" stroke="#6a4522" strokeWidth="4.8" strokeLinecap="round" />
                  <path d="M131 112 Q129 144 132 188" fill="none" stroke="#6a4522" strokeWidth="4.8" strokeLinecap="round" />
                </g>
              )}
              {hasAcc('acc_backpack') && isBackView && (
                <g>
                  <rect x="82" y="116" width="56" height="72" rx="14" fill="#885e33" stroke={outline} strokeWidth="1.6" />
                  <rect x="88" y="152" width="44" height="26" rx="8" fill="#a47644" stroke={outline} strokeWidth="1.3" />
                  <path d="M92 124 L128 124" stroke="#e5a237" strokeWidth="2.4" strokeLinecap="round" />
                </g>
              )}

              {hasAcc('acc_crossbody_bag') && (
                <g>
                  <line x1="90" y1="112" x2="132" y2="194" stroke="#184d3f" strokeWidth="4" strokeLinecap="round" />
                  <rect x="124" y="190" width="24" height="22" rx="5" fill="#265445" stroke={outline} strokeWidth="1.5" />
                  <path d="M124 198 Q136 204 148 198" fill="none" stroke="#e5a237" strokeWidth="2" />
                </g>
              )}

              {hasAcc('acc_scarf') && !isBackView && (
                <g>
                  <path
                    d="M95 109 Q110 122 125 109 L116 124 L110 152 L104 124 Z"
                    fill="#d92626"
                    stroke="#8b1717"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  <path d="M110 124 L117 146 L111 150 L107 127 Z" fill="#ef4444" />
                  <circle cx="110" cy="121" r="3.4" fill="#b91c1c" />
                </g>
              )}

              {hasAcc('acc_camera') && !isBackView && (
                <g>
                  <path d="M97 113 L103 146 M123 113 L117 146" stroke="#362c24" strokeWidth="1.6" />
                  <rect x="98" y="144" width="24" height="16" rx="3.5" fill="#353c45" stroke={outline} strokeWidth="1.4" />
                  <rect x="104" y="140.5" width="10" height="3.8" rx="1.2" fill="#d9d2c5" stroke={outline} strokeWidth="1.1" />
                  <circle cx="110" cy="152" r="5" fill="#1b2128" stroke="#e2d9c8" strokeWidth="1.4" />
                  <circle cx="109" cy="151" r="1.7" fill="#91aeb4" />
                </g>
              )}

              {hasAcc('acc_compass') && !isBackView && (
                <g>
                  <circle cx="91" cy="201" r="6.5" fill="#e5a237" stroke={outline} strokeWidth="1.35" />
                  <circle cx="91" cy="201" r="4.2" fill="#fdf6e3" />
                  <polygon points="91,197.5 92.6,201 91,204.5 89.4,201" fill="#b91c1c" />
                </g>
              )}

              {/* HELD PROPS (Book or Heritage Passport) */}
              {pose.holdItem === 'book' && (
                <g>
                  <rect x="91" y="166" width="38" height="30" rx="4" fill="#254c3e" stroke={outline} strokeWidth="1.6" />
                  <rect x="95" y="170" width="30" height="22" rx="2" fill="none" stroke="#e5a237" strokeWidth="1.3" />
                  <circle cx="110" cy="181" r="4.2" fill="#e5a237" />
                </g>
              )}
              {pose.holdItem === 'passport' && (
                <g>
                  <rect x="95" y="162" width="30" height="38" rx="4" fill="#7a1c1c" stroke={outline} strokeWidth="1.6" />
                  <rect x="99" y="166" width="22" height="30" rx="2" fill="none" stroke="#e5a237" strokeWidth="1.25" />
                  <circle cx="110" cy="180" r="4.5" fill="none" stroke="#e5a237" strokeWidth="1.35" />
                </g>
              )}

              {/* ==================== NECK & SCULPTED SEMI-REALISTIC HEAD ==================== */}
              <g
                transform={`translate(0 ${pose.headNodY.toFixed(2)}) rotate(${pose.headTiltDeg.toFixed(2)} 110 104)`}
              >
                {/* Sculpted Neck with Clavicle Shadow */}
                <path
                  d="M102 90 L118 90 L119 112 Q110 116 101 112 Z"
                  fill={`url(#${uid}-skin)`}
                  stroke={outline}
                  strokeWidth="1.4"
                />
                <path d="M102 91 Q110 98 118 91" fill="rgba(120, 74, 46, 0.16)" />

                {/* Head Scale Group (5.6 heads THCS student / 6.1+ heads adult) */}
                <g transform={`translate(110 62) scale(${headScale}) translate(-110 -62)`}>
                  {/* Ears with inner fold */}
                  <ellipse cx="83" cy="64" rx="4.6" ry="7.2" fill={skin.base} stroke={outline} strokeWidth="1.35" />
                  <path d="M82.5 61 Q80.5 64 82.8 67" fill="none" stroke={skin.shadow} strokeWidth="1.1" />
                  <ellipse cx="137" cy="64" rx="4.6" ry="7.2" fill={skin.base} stroke={outline} strokeWidth="1.35" />
                  <path d="M137.5 61 Q139.5 64 137.2 67" fill="none" stroke={skin.shadow} strokeWidth="1.1" />

                  {/* Librarian Hair Bun */}
                  {roleArchetype === 'LIBRARIAN' && (
                    <g>
                      <circle cx="134" cy="70" r="12" fill={`url(#${uid}-hair)`} stroke={outline} strokeWidth="1.5" />
                      <line x1="127" y1="62" x2="147" y2="75" stroke="#714b32" strokeWidth="2.8" strokeLinecap="round" />
                    </g>
                  )}

                  {/* Sculpted Natural Cranium & Jawline */}
                  <path
                    d="M84 58 C84 36, 95 28, 110 28 C125 28, 136 36, 136 58 C136 78, 124 93, 110 94 C96 93, 84 78, 84 58 Z"
                    fill={`url(#${uid}-face)`}
                    stroke={outline}
                    strokeWidth="1.55"
                  />

                  {/* FRONT FACIAL FEATURES */}
                  {!isBackView && (
                    <g transform={`translate(${(pose.eyeGazeX * 0.55).toFixed(2)} 0)`}>
                      {/* Subtle Cheek Shading */}
                      <ellipse cx="94" cy="73" rx="6" ry="3.2" fill={skin.blush} opacity="0.28" />
                      <ellipse cx="126" cy="73" rx="6" ry="3.2" fill={skin.blush} opacity="0.28" />

                      {/* Sculpted Eyebrows */}
                      <path
                        d={
                          faceId === 'face_determined'
                            ? 'M91 53 Q97 52 103 55'
                            : faceId === 'face_curious'
                              ? 'M91 51 Q97 48 103 51'
                              : 'M91 53 Q97 50 103 52.5'
                        }
                        fill="none"
                        stroke={hair.dark}
                        strokeWidth="2.0"
                        strokeLinecap="round"
                      />
                      <path
                        d={
                          faceId === 'face_determined'
                            ? 'M117 55 Q123 52 129 53'
                            : faceId === 'face_curious'
                              ? 'M117 52 Q123 49.5 129 53'
                              : 'M117 52.5 Q123 50 129 53'
                        }
                        fill="none"
                        stroke={hair.dark}
                        strokeWidth="2.0"
                        strokeLinecap="round"
                      />

                      {/* Almond Semi-Realistic Eyes + Natural Blink */}
                      {isBlinking ? (
                        <>
                          <path d="M92 62 Q97.5 65.5 103 62" fill="none" stroke="#2d1c12" strokeWidth="2.1" strokeLinecap="round" />
                          <path d="M117 62 Q122.5 65.5 128 62" fill="none" stroke="#2d1c12" strokeWidth="2.1" strokeLinecap="round" />
                        </>
                      ) : (
                        <>
                          {/* Left Eye */}
                          <path d="M91.5 62 Q97.5 56.5 103.5 62 Q97.5 67 91.5 62 Z" fill="#ffffff" />
                          <circle cx={97.8 + pose.eyeGazeX * 0.45} cy="62.2" r="3.6" fill={`url(#${uid}-iris)`} />
                          <circle cx={99.0 + pose.eyeGazeX * 0.45} cy="60.8" r="1.25" fill="#ffffff" />
                          <circle cx={96.5 + pose.eyeGazeX * 0.45} cy="63.7" r="0.65" fill="#ffffff" opacity="0.7" />
                          <path d="M91 61.5 Q97.5 56 104 61.5" fill="none" stroke="#2a190f" strokeWidth="1.9" strokeLinecap="round" />

                          {/* Right Eye */}
                          <path d="M116.5 62 Q122.5 56.5 128.5 62 Q122.5 67 116.5 62 Z" fill="#ffffff" />
                          <circle cx={122.2 + pose.eyeGazeX * 0.45} cy="62.2" r="3.6" fill={`url(#${uid}-iris)`} />
                          <circle cx={123.4 + pose.eyeGazeX * 0.45} cy="60.8" r="1.25" fill="#ffffff" />
                          <circle cx={120.9 + pose.eyeGazeX * 0.45} cy="63.7" r="0.65" fill="#ffffff" opacity="0.7" />
                          <path d="M116 61.5 Q122.5 56 129 61.5" fill="none" stroke="#2a190f" strokeWidth="1.9" strokeLinecap="round" />
                        </>
                      )}

                      {/* Nose Bridge & Tip Shadow */}
                      <path d="M109.5 64 L109.5 70 Q111.2 72.2 109.2 73" fill="none" stroke={skin.shadow} strokeWidth="1.5" strokeLinecap="round" />

                      {/* Sculpted Mouth */}
                      {pose.mouthOpen > 0.25 ? (
                        <path
                          d={`M103 79.5 Q110 ${(81 + pose.mouthOpen * 7.5).toFixed(1)} 117 79.5 Q110 81 103 79.5 Z`}
                          fill="#b54b47"
                          stroke={outline}
                          strokeWidth="1.2"
                        />
                      ) : (
                        <>
                          <path
                            d={
                              faceId === 'face_determined'
                                ? 'M103.5 80 Q110 82.5 116.5 79.2'
                                : 'M103 79.5 Q110 84 117 79.5'
                            }
                            fill="none"
                            stroke="#a24c41"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                          />
                          <path d="M107 83.2 Q110 84.5 113 83.2" fill="none" stroke={skin.shadow} strokeWidth="0.9" opacity="0.65" />
                        </>
                      )}
                    </g>
                  )}

                  {/* LAYERED VOLUMETRIC HAIR CROWN */}
                  {isBackView ? (
                    <path
                      d={
                        isFemale
                          ? 'M81 62 C78 32, 94 22, 110 22 C126 22, 142 32, 139 62 C145 96, 143 130, 138 148 L82 148 C77 130, 75 96, 81 62 Z'
                          : 'M82 62 C80 32, 94 22, 110 22 C126 22, 140 32, 138 62 C136 78, 126 88, 110 88 C94 88, 84 78, 82 62 Z'
                      }
                      fill={`url(#${uid}-hair)`}
                      stroke={outline}
                      strokeWidth="1.6"
                    />
                  ) : isFemale ? (
                    <g>
                      <path
                        d="M81 64 C78 33, 93 22, 110 22 C127 22, 142 33, 139 64 C135 50, 129 44, 120 42 C115 48, 112 49, 108 40 C104 49, 98 49, 95 42 C87 46, 84 52, 81 64 Z"
                        fill={`url(#${uid}-hair)`}
                        stroke={outline}
                        strokeWidth="1.55"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M93 33 Q109 27 125 34"
                        fill="none"
                        stroke="rgba(255,244,224,0.28)"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                    </g>
                  ) : (
                    <g>
                      <path
                        d="M82 61 C80 32, 94 21, 110 21 C128 21, 140 33, 138 61 C133 48, 128 43, 121 43 C118 49, 113 49, 110 41 C106 50, 99 50, 95 43 C89 47, 85 52, 82 61 Z"
                        fill={`url(#${uid}-hair)`}
                        stroke={outline}
                        strokeWidth="1.55"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M94 31 Q110 26 125 32"
                        fill="none"
                        stroke="rgba(255,244,224,0.28)"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {/* HEAD-ANCHORED ACCESSORIES */}
                  {hasAcc('acc_glasses') && !isBackView && (
                    <g fill="none" stroke="#4d3521" strokeWidth="1.75">
                      <circle cx="97.5" cy="62" r="8.4" fill="#ffffff" fillOpacity="0.14" />
                      <circle cx="122.5" cy="62" r="8.4" fill="#ffffff" fillOpacity="0.14" />
                      <path d="M105.9 62 Q110 59.8 114.1 62" />
                      <line x1="89.1" y1="61" x2="84" y2="59.5" />
                      <line x1="130.9" y1="61" x2="136" y2="59.5" />
                    </g>
                  )}

                  {hasAcc('acc_hair_ribbon') && (
                    <g transform="translate(130 35) rotate(18)">
                      <path d="M0 0 L-9 -6 L-9 6 Z" fill="#dc2626" stroke={outline} strokeWidth="1.2" />
                      <path d="M0 0 L9 -6 L9 6 Z" fill="#ef4444" stroke={outline} strokeWidth="1.2" />
                      <circle cx="0" cy="0" r="2.8" fill="#991b1b" />
                    </g>
                  )}

                  {hasAcc('acc_pith_hat') && (
                    <g>
                      <ellipse cx="110" cy="32" rx="40" ry="8.8" fill="#d4af6c" stroke={outline} strokeWidth="1.5" />
                      <path
                        d="M83 31 C85 11, 135 11, 137 31 Q110 36 83 31 Z"
                        fill="#e6c785"
                        stroke={outline}
                        strokeWidth="1.5"
                      />
                      <path d="M84 28 Q110 33 136 28" fill="none" stroke="#714b32" strokeWidth="3.6" />
                    </g>
                  )}
                </g>
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
