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
  framing?: 'full' | 'bust';
  className?: string;
}

/**
 * High-Craft Cinematic 2.5D Articulated Human Character Rig (Total Visual Recovery 2.0 §11 & §12).
 * - True parent-child anatomical SVG skeleton (pelvis -> legs -> knees; chest -> shoulders -> elbows; neck -> head).
 * - Zero detached limbs, zero sphere/box 3D primitives, zero CSS-pasted garment overlays.
 * - Full support for all 5 outfits, 8 bone-anchored accessories, Teacher & Librarian distinct archetypes,
 *   natural blinking, speaking lip motion, and 360° studio inspection (Front / 3/4 / Back).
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

  // Adaptive kinematics cadence: gentle ~7Hz breathing when idle/listening, ~16Hz when walking/gesturing
  useEffect(() => {
    if (reducedMotion) {
      setTimeSec(0);
      return;
    }
    const isCalmPose = animationState === 'IDLE' || animationState === 'LISTEN';
    const intervalMs = isCalmPose ? 140 : 60;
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

  // Autonomous natural blinking every 3.2–5.8 seconds
  useEffect(() => {
    if (!enableBlink || reducedMotion) {
      setIsBlinking(false);
      return;
    }
    let timeoutId = 0;
    let closeId = 0;
    const schedule = () => {
      const wait = 3200 + Math.random() * 2600;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        closeId = window.setTimeout(() => {
          setIsBlinking(false);
          schedule();
        }, 135);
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
    roleArchetype === 'TEACHER'
      ? 'hair_dark_espresso'
      : roleArchetype === 'LIBRARIAN'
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

  // Outfit Palette & Tailoring Definitions (Zero logo on uniforms, authentic cultural styling)
  const outfitStyle = useMemo(() => {
    switch (effectiveOutfitId) {
      case 'teacher_ao_dai':
        return {
          topMain: '#f9ecd2',
          topShade: '#e5cfa3',
          collar: '#efe0be',
          sleeve: '#f9ecd2',
          sleeveLong: true,
          bottomMain: '#2b7d6b',
          bottomShade: '#1d5d4f',
          shoe: '#dfd1b4',
          isAoDai: true,
          aoDaiAccent: '#d66e85',
          hasLotusArt: true,
          isPleatedSkirt: false,
        };
      case 'librarian_uniform':
        return {
          topMain: '#eb6c24',
          topShade: '#c75112',
          collar: '#f48642',
          sleeve: '#eb6c24',
          sleeveLong: false,
          bottomMain: '#383d46',
          bottomShade: '#23272e',
          shoe: '#4b3629',
          isAoDai: false,
          aoDaiAccent: '#f2b749',
          hasLotusArt: false,
          isPleatedSkirt: false,
          hasCardiganVest: false,
        };
      case 'outfit_white_shirt':
        return {
          topMain: '#f9fbfd',
          topShade: '#dde5ee',
          collar: '#ffffff',
          sleeve: '#f9fbfd',
          sleeveLong: false,
          bottomMain: '#242933',
          bottomShade: '#15181f',
          shoe: '#262930',
          isAoDai: false,
          aoDaiAccent: '#cbd5e1',
          hasLotusArt: false,
          isPleatedSkirt: false,
        };
      case 'outfit_ao_dai_white':
        return {
          topMain: '#fdfbf5',
          topShade: '#e8e0cf',
          collar: '#ffffff',
          sleeve: '#fdfbf5',
          sleeveLong: true,
          bottomMain: '#f6f2e8',
          bottomShade: '#ded6c3',
          shoe: '#e8dcc2',
          isAoDai: true,
          aoDaiAccent: '#d4b876',
          hasLotusArt: false,
          isPleatedSkirt: false,
        };
      case 'outfit_ao_dai_hue':
        return isFemale
          ? {
              topMain: '#713a86',
              topShade: '#532564',
              collar: '#87499e',
              sleeve: '#713a86',
              sleeveLong: true,
              bottomMain: '#f7f1e1',
              bottomShade: '#ddd3bc',
              shoe: '#5e2c6e',
              isAoDai: true,
              aoDaiAccent: '#e5a237',
              hasLotusArt: true,
              isPleatedSkirt: false,
            }
          : {
              topMain: '#27465c',
              topShade: '#1a3142',
              collar: '#345a75',
              sleeve: '#27465c',
              sleeveLong: true,
              bottomMain: '#f5efe1',
              bottomShade: '#dbd1bc',
              shoe: '#3d2a1d',
              isAoDai: true,
              aoDaiAccent: '#e5a237',
              hasLotusArt: false,
              isPleatedSkirt: false,
            };
      case 'outfit_explorer':
        return {
          topMain: '#ede3cb',
          topShade: '#d4c49f',
          collar: '#f4ecd8',
          sleeve: '#ede3cb',
          sleeveLong: false,
          bottomMain: '#7a5a3a',
          bottomShade: '#5c4128',
          shoe: '#5c3c24',
          isAoDai: false,
          aoDaiAccent: '#b88635',
          hasLotusArt: false,
          isPleatedSkirt: false,
        };
      case 'uniform_default':
      default:
        return {
          topMain: '#f2701f',
          topShade: '#cf530c',
          collar: '#fa883c',
          sleeve: '#f2701f',
          sleeveLong: false,
          bottomMain: isFemale ? '#c7ab88' : '#3a424e',
          bottomShade: isFemale ? '#a88a67' : '#252b34',
          shoe: '#e86f22',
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

  // Framing viewBox: 'full' shows complete head-to-shoe character + pedestal, 'bust' frames portrait for Passport!
  const viewBox = framing === 'bust' ? '26 12 148 164' : '0 0 200 320';

  const outline = '#3a2416';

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
          <linearGradient id={`${uid}-skin`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={skin.base} />
            <stop offset="100%" stopColor={skin.shadow} />
          </linearGradient>
          <linearGradient id={`${uid}-hair`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor={hair.highlight} />
            <stop offset="48%" stopColor={hair.base} />
            <stop offset="100%" stopColor={hair.dark} />
          </linearGradient>
          <linearGradient id={`${uid}-top`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={outfitStyle.topMain} />
            <stop offset="100%" stopColor={outfitStyle.topShade} />
          </linearGradient>
          <linearGradient id={`${uid}-bottom`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={outfitStyle.bottomMain} />
            <stop offset="100%" stopColor={outfitStyle.bottomShade} />
          </linearGradient>
          <radialGradient id={`${uid}-pedestal`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f5e6c3" />
            <stop offset="70%" stopColor="#d9be8a" />
            <stop offset="100%" stopColor="#9f7f48" />
          </radialGradient>
        </defs>

        {/* Optional Studio Turntable Pedestal */}
        {showPedestal && framing === 'full' && (
          <g>
            <ellipse cx="100" cy="300" rx="64" ry="13" fill="#714b32" opacity="0.24" />
            <ellipse
              cx="100"
              cy="294"
              rx="58"
              ry="11"
              fill={`url(#${uid}-pedestal)`}
              stroke="#b48a3e"
              strokeWidth="1.5"
            />
            <ellipse cx="100" cy="292" rx="46" ry="7.5" fill="#fff7e2" opacity="0.45" />
          </g>
        )}

        {/* Ground Contact Shadow */}
        {showShadow && framing === 'full' && (
          <ellipse
            cx="100"
            cy="293"
            rx={34 * pose.shadowScaleX}
            ry="7"
            fill="#1f2c25"
            opacity="0.28"
          />
        )}

        {/* MASTER CHARACTER SKELETON ROOT (handles directional facing flip cleanly) */}
        <g transform={flipX ? 'translate(200 0) scale(-1 1)' : undefined}>
          <g transform={`translate(0 ${pose.pelvisY.toFixed(2)}) rotate(${pose.pelvisTiltDeg.toFixed(2)} 100 185)`}>
            {/* REAR BACKPACK LAYER (visible behind shoulders in front view; foreground in back view) */}
            {hasAcc('acc_backpack') && !isBackView && (
              <g transform={`rotate(${pose.chestTiltDeg.toFixed(2)} 100 165)`}>
                <rect
                  x="68"
                  y="116"
                  width="64"
                  height="68"
                  rx="16"
                  fill="#8c6438"
                  stroke={outline}
                  strokeWidth="2.2"
                />
                <rect x="74" y="122" width="52" height="18" rx="8" fill="#a87d4b" />
                <rect x="78" y="109" width="44" height="11" rx="5" fill="#c79e63" stroke={outline} strokeWidth="1.6" />
              </g>
            )}

            {/* BACK HAIR (for long female hair behind torso) */}
            {isFemale && roleArchetype !== 'LIBRARIAN' && !isBackView && (
              <g transform={`translate(0 ${pose.headNodY.toFixed(2)}) rotate(${pose.headTiltDeg.toFixed(2)} 100 96)`}>
                <path
                  d="M64 76 C52 104, 52 142, 62 162 C70 168, 82 166, 86 154 L114 154 C118 166, 130 168, 138 162 C148 142, 148 104, 136 76 Z"
                  fill={`url(#${uid}-hair)`}
                  stroke={outline}
                  strokeWidth="2"
                />
              </g>
            )}

            {/* REAR ÁO DÀI BACK PANEL */}
            {outfitStyle.isAoDai && (
              <g transform={`rotate(${(pose.skirtSwayDeg * 0.7).toFixed(2)} 100 176)`}>
                <path
                  d="M78 176 L72 260 Q100 268 128 260 L122 176 Z"
                  fill={outfitStyle.topShade}
                  stroke={outline}
                  strokeWidth="1.8"
                />
              </g>
            )}

            {/* ==================== LEGS (HIP -> KNEE -> SHOE) ==================== */}
            {/* LEFT LEG */}
            <g transform={`rotate(${pose.leftHipDeg.toFixed(2)} 88 186)`}>
              {/* Thigh */}
              <path
                d={
                  outfitStyle.isPleatedSkirt
                    ? 'M78 186 L96 186 L95 234 L80 234 Z'
                    : 'M76 184 L98 184 L96 238 L78 238 Z'
                }
                fill={outfitStyle.isPleatedSkirt ? `url(#${uid}-skin)` : `url(#${uid}-bottom)`}
                stroke={outline}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Knee & Lower Leg */}
              <g transform={`rotate(${pose.leftKneeDeg.toFixed(2)} 87 234)`}>
                <path
                  d={
                    outfitStyle.isPleatedSkirt
                      ? 'M80 230 L94 230 L92 276 L81 276 Z'
                      : 'M78 232 L96 232 L95 276 L78 276 Z'
                  }
                  fill={outfitStyle.isPleatedSkirt ? `url(#${uid}-skin)` : `url(#${uid}-bottom)`}
                  stroke={outline}
                  strokeWidth="2"
                />
                {outfitStyle.isPleatedSkirt && (
                  <rect x="80.5" y="256" width="12" height="20" rx="3" fill="#ffffff" stroke={outline} strokeWidth="1.4" />
                )}
                {/* Shoe */}
                <path
                  d="M75 274 Q87 271 96 276 L98 286 Q84 291 71 286 Q70 278 75 274 Z"
                  fill={outfitStyle.shoe}
                  stroke={outline}
                  strokeWidth="2"
                />
                <path d="M72 285 Q85 289 97 285" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            </g>

            {/* RIGHT LEG */}
            <g transform={`rotate(${pose.rightHipDeg.toFixed(2)} 112 186)`}>
              <path
                d={
                  outfitStyle.isPleatedSkirt
                    ? 'M104 186 L122 186 L120 234 L105 234 Z'
                    : 'M102 184 L124 184 L122 238 L104 238 Z'
                }
                fill={outfitStyle.isPleatedSkirt ? `url(#${uid}-skin)` : `url(#${uid}-bottom)`}
                stroke={outline}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <g transform={`rotate(${pose.rightKneeDeg.toFixed(2)} 113 234)`}>
                <path
                  d={
                    outfitStyle.isPleatedSkirt
                      ? 'M106 230 L120 230 L119 276 L108 276 Z'
                      : 'M104 232 L122 232 L122 276 L105 276 Z'
                  }
                  fill={outfitStyle.isPleatedSkirt ? `url(#${uid}-skin)` : `url(#${uid}-bottom)`}
                  stroke={outline}
                  strokeWidth="2"
                />
                {outfitStyle.isPleatedSkirt && (
                  <rect x="107.5" y="256" width="12" height="20" rx="3" fill="#ffffff" stroke={outline} strokeWidth="1.4" />
                )}
                <path
                  d="M104 276 Q113 271 125 274 Q130 278 129 286 Q116 291 102 286 Z"
                  fill={outfitStyle.shoe}
                  stroke={outline}
                  strokeWidth="2"
                />
                <path d="M103 285 Q115 289 128 285" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            </g>

            {/* PLEATED SKIRT (Female default uniform) */}
            {outfitStyle.isPleatedSkirt && (
              <g transform={`rotate(${(pose.skirtSwayDeg * 0.6).toFixed(2)} 100 176)`}>
                <path
                  d="M78 175 L122 175 L133 222 Q100 228 67 222 Z"
                  fill={`url(#${uid}-bottom)`}
                  stroke={outline}
                  strokeWidth="2"
                />
                <line x1="86" y1="178" x2="80" y2="222" stroke={outfitStyle.bottomShade} strokeWidth="1.5" />
                <line x1="95" y1="178" x2="93" y2="224" stroke={outfitStyle.bottomShade} strokeWidth="1.5" />
                <line x1="105" y1="178" x2="107" y2="224" stroke={outfitStyle.bottomShade} strokeWidth="1.5" />
                <line x1="114" y1="178" x2="120" y2="222" stroke={outfitStyle.bottomShade} strokeWidth="1.5" />
              </g>
            )}

            {/* ==================== CHEST / TORSO / ARMS ==================== */}
            <g transform={`rotate(${pose.chestTiltDeg.toFixed(2)} 100 175) scale(1 ${pose.chestScaleY.toFixed(3)})`}>
              {/* LEFT ARM (Shoulder Pivot at 73, 126) */}
              <g transform={`rotate(${pose.leftShoulderDeg.toFixed(2)} 73 126)`}>
                {/* Upper Arm */}
                <path
                  d="M67 124 Q74 118 81 124 L78 164 Q71 168 65 163 Z"
                  fill={outfitStyle.sleeveLong ? `url(#${uid}-top)` : `url(#${uid}-skin)`}
                  stroke={outline}
                  strokeWidth="2"
                />
                {/* Short Sleeve Cap */}
                {!outfitStyle.sleeveLong && (
                  <path
                    d="M65 123 Q74 115 83 123 L82 145 Q73 148 64 144 Z"
                    fill={`url(#${uid}-top)`}
                    stroke={outline}
                    strokeWidth="2"
                  />
                )}
                {/* Forearm & Hand (Elbow Pivot at 71, 162) */}
                <g transform={`rotate(${pose.leftElbowDeg.toFixed(2)} 71 162)`}>
                  <path
                    d="M66 158 L77 158 L76 196 Q71 200 66 195 Z"
                    fill={outfitStyle.sleeveLong ? `url(#${uid}-top)` : `url(#${uid}-skin)`}
                    stroke={outline}
                    strokeWidth="2"
                  />
                  {/* Hand */}
                  <ellipse cx="71" cy="201" rx="6.5" ry="7.5" fill={`url(#${uid}-skin)`} stroke={outline} strokeWidth="1.8" />
                </g>
              </g>

              {/* RIGHT ARM (Shoulder Pivot at 127, 126) */}
              <g transform={`rotate(${pose.rightShoulderDeg.toFixed(2)} 127 126)`}>
                <path
                  d="M119 124 Q126 118 133 124 L135 163 Q129 168 122 164 Z"
                  fill={outfitStyle.sleeveLong ? `url(#${uid}-top)` : `url(#${uid}-skin)`}
                  stroke={outline}
                  strokeWidth="2"
                />
                {!outfitStyle.sleeveLong && (
                  <path
                    d="M117 123 Q126 115 135 123 L136 144 Q127 148 118 145 Z"
                    fill={`url(#${uid}-top)`}
                    stroke={outline}
                    strokeWidth="2"
                  />
                )}
                <g transform={`rotate(${pose.rightElbowDeg.toFixed(2)} 129 162)`}>
                  <path
                    d="M123 158 L134 158 L134 195 Q129 200 124 196 Z"
                    fill={outfitStyle.sleeveLong ? `url(#${uid}-top)` : `url(#${uid}-skin)`}
                    stroke={outline}
                    strokeWidth="2"
                  />
                  <ellipse cx="129" cy="201" rx="6.5" ry="7.5" fill={`url(#${uid}-skin)`} stroke={outline} strokeWidth="1.8" />
                </g>
              </g>

              {/* MAIN TORSO GARMENT */}
              <path
                d="M75 122 Q100 112 125 122 L122 182 Q100 188 78 182 Z"
                fill={`url(#${uid}-top)`}
                stroke={outline}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />

              {/* Belt / Waistband for non-AoDai trousers */}
              {!outfitStyle.isAoDai && !outfitStyle.isPleatedSkirt && (
                <g>
                  <rect x="77" y="177" width="46" height="8" rx="3" fill="#4f3523" stroke={outline} strokeWidth="1.5" />
                  <rect x="95" y="177.5" width="10" height="7" rx="2" fill="#d9b46c" stroke={outline} strokeWidth="1.2" />
                </g>
              )}

              {/* Collar & Tailoring Details (Front View) */}
              {!isBackView && (
                <>
                  {outfitStyle.isAoDai ? (
                    <>
                      {/* Traditional Mandarin Stand Collar */}
                      <path
                        d="M90 114 Q100 118 110 114 L110 122 Q100 126 90 122 Z"
                        fill={outfitStyle.collar}
                        stroke={outline}
                        strokeWidth="1.6"
                      />
                      {/* Subtle Diagonal Raglan Seam */}
                      <path d="M107 122 Q116 130 121 142" fill="none" stroke={outfitStyle.aoDaiAccent} strokeWidth="1.4" opacity="0.8" />
                    </>
                  ) : (
                    <>
                      {/* Clean Polo / White Shirt Collar (Zero Logo) */}
                      <path
                        d="M89 115 L100 128 L111 115"
                        fill="none"
                        stroke={outline}
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M88 115 L99 127 L91 128 Z"
                        fill={outfitStyle.collar}
                        stroke={outline}
                        strokeWidth="1.4"
                      />
                      <path
                        d="M112 115 L101 127 L109 128 Z"
                        fill={outfitStyle.collar}
                        stroke={outline}
                        strokeWidth="1.4"
                      />
                      {/* Placket & Buttons */}
                      <line x1="100" y1="127" x2="100" y2="146" stroke={outline} strokeWidth="1.4" opacity="0.65" />
                      <circle cx="100" cy="134" r="1.6" fill="#fffdf6" stroke={outline} strokeWidth="0.8" />
                      <circle cx="100" cy="142" r="1.6" fill="#fffdf6" stroke={outline} strokeWidth="0.8" />
                      {/* Explorer Chest Pockets */}
                      {effectiveOutfitId === 'outfit_explorer' && (
                        <>
                          <rect x="82" y="138" width="12" height="12" rx="2" fill={outfitStyle.topShade} stroke={outline} strokeWidth="1.2" />
                          <rect x="106" y="138" width="12" height="12" rx="2" fill={outfitStyle.topShade} stroke={outline} strokeWidth="1.2" />
                        </>
                      )}
                    </>
                  )}
                </>
              )}

              {/* FRONT ÁO DÀI FLOWING FLAP (moves cleanly with skirtSwayDeg) */}
              {outfitStyle.isAoDai && (
                <g transform={`rotate(${pose.skirtSwayDeg.toFixed(2)} 100 176)`}>
                  <path
                    d="M78 178 L122 178 L125 258 Q100 266 75 258 Z"
                    fill={`url(#${uid}-top)`}
                    stroke={outline}
                    strokeWidth="2"
                  />
                  {/* Imperial Gold Hem Trim */}
                  <path
                    d="M77 253 Q100 260 123 253"
                    fill="none"
                    stroke={outfitStyle.aoDaiAccent}
                    strokeWidth="2.2"
                  />
                  {/* Lotus Motif for Teacher & Hue Áo Dài */}
                  {outfitStyle.hasLotusArt && !isBackView && (
                    <g opacity="0.9">
                      <path d="M100 245 C100 226, 102 214, 105 204" fill="none" stroke="#4f8c5b" strokeWidth="2" strokeLinecap="round" />
                      <ellipse cx="94" cy="236" rx="9" ry="5" fill="#5e9c68" />
                      <ellipse cx="106" cy="240" rx="7" ry="4" fill="#4f8c5b" />
                      <path d="M105 204 Q98 197 105 190 Q112 197 105 204 Z" fill="#ec8299" />
                      <path d="M105 204 Q94 202 96 194 Q102 198 105 204 Z" fill="#f5a5b8" />
                      <path d="M105 204 Q116 202 114 194 Q108 198 105 204 Z" fill="#f5a5b8" />
                    </g>
                  )}
                </g>
              )}

              {/* ==================== TORSO-ANCHORED ACCESSORIES ==================== */}
              {/* Backpack Straps (Front) OR Full Backpack (Back View) */}
              {hasAcc('acc_backpack') && !isBackView && (
                <g>
                  <path d="M81 120 Q82 146 79 175" fill="none" stroke="#6c4926" strokeWidth="5.2" strokeLinecap="round" />
                  <path d="M119 120 Q118 146 121 175" fill="none" stroke="#6c4926" strokeWidth="5.2" strokeLinecap="round" />
                </g>
              )}
              {hasAcc('acc_backpack') && isBackView && (
                <g>
                  <rect x="72" y="122" width="56" height="62" rx="14" fill="#8c6438" stroke={outline} strokeWidth="2.2" />
                  <rect x="78" y="152" width="44" height="24" rx="8" fill="#a87d4b" stroke={outline} strokeWidth="1.6" />
                  <path d="M82 128 L118 128" stroke="#e5a237" strokeWidth="2.4" strokeLinecap="round" />
                </g>
              )}

              {/* Crossbody Heritage Bag */}
              {hasAcc('acc_crossbody_bag') && (
                <g>
                  <line x1="82" y1="120" x2="122" y2="178" stroke="#184d3f" strokeWidth="4.2" strokeLinecap="round" />
                  <rect x="115" y="174" width="22" height="20" rx="5" fill="#284e40" stroke={outline} strokeWidth="1.8" />
                  <path d="M115 182 Q126 187 137 182" fill="none" stroke="#e5a237" strokeWidth="2" />
                </g>
              )}

              {/* Red Pioneer Scarf (Khăn quàng đỏ) */}
              {hasAcc('acc_scarf') && !isBackView && (
                <g>
                  <path
                    d="M86 118 Q100 130 114 118 L106 132 L100 156 L94 132 Z"
                    fill="#dc2626"
                    stroke="#8f1717"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path d="M100 132 L107 151 L101 154 L97 135 Z" fill="#ef4444" />
                  <circle cx="100" cy="129" r="3.6" fill="#b91c1c" />
                </g>
              )}

              {/* Heritage Camera */}
              {hasAcc('acc_camera') && !isBackView && (
                <g>
                  <path d="M88 121 L94 148 M112 121 L106 148" stroke="#362c24" strokeWidth="1.8" />
                  <rect x="89" y="146" width="22" height="15" rx="3.5" fill="#3a4048" stroke={outline} strokeWidth="1.6" />
                  <rect x="95" y="143" width="9" height="3.5" rx="1.2" fill="#d9d2c5" stroke={outline} strokeWidth="1.2" />
                  <circle cx="100" cy="153.5" r="4.8" fill="#1e242b" stroke="#e2d9c8" strokeWidth="1.5" />
                  <circle cx="99" cy="152.5" r="1.6" fill="#91aeb4" />
                </g>
              )}

              {/* Brass Compass on Waist */}
              {hasAcc('acc_compass') && !isBackView && (
                <g>
                  <circle cx="82" cy="183" r="6.5" fill="#e5a237" stroke={outline} strokeWidth="1.5" />
                  <circle cx="82" cy="183" r="4.3" fill="#fdf6e3" />
                  <polygon points="82,179.5 83.6,183 82,186.5 80.4,183" fill="#b91c1c" />
                </g>
              )}

              {/* HELD PROPS (Book or Heritage Passport) */}
              {pose.holdItem === 'book' && (
                <g>
                  <rect x="82" y="162" width="36" height="28" rx="4" fill="#284e40" stroke={outline} strokeWidth="2" />
                  <rect x="86" y="166" width="28" height="20" rx="2" fill="none" stroke="#e5a237" strokeWidth="1.4" />
                  <circle cx="100" cy="176" r="4" fill="#e5a237" />
                </g>
              )}
              {pose.holdItem === 'passport' && (
                <g>
                  <rect x="86" y="158" width="28" height="36" rx="4" fill="#7a1c1c" stroke={outline} strokeWidth="2" />
                  <rect x="90" y="162" width="20" height="28" rx="2" fill="none" stroke="#e5a237" strokeWidth="1.3" />
                  <circle cx="100" cy="175" r="4.5" fill="none" stroke="#e5a237" strokeWidth="1.4" />
                </g>
              )}

              {/* ==================== NECK & HEAD ==================== */}
              <g transform={`translate(0 ${pose.headNodY.toFixed(2)}) rotate(${pose.headTiltDeg.toFixed(2)} 100 112)`}>
                {/* Neck */}
                <rect x="92" y="102" width="16" height="19" rx="7" fill={`url(#${uid}-skin)`} stroke={outline} strokeWidth="1.8" />

                {/* Ears */}
                <ellipse cx="66" cy="78" rx="6" ry="8" fill={skin.base} stroke={outline} strokeWidth="1.8" />
                <ellipse cx="134" cy="78" rx="6" ry="8" fill={skin.base} stroke={outline} strokeWidth="1.8" />

                {/* Librarian Hair Bun Behind Head */}
                {roleArchetype === 'LIBRARIAN' && (
                  <g>
                    <circle cx="130" cy="88" r="14" fill={`url(#${uid}-hair)`} stroke={outline} strokeWidth="2" />
                    <line x1="122" y1="80" x2="146" y2="94" stroke="#714b32" strokeWidth="3.2" strokeLinecap="round" />
                  </g>
                )}

                {/* Head Shape */}
                <path
                  d="M68 72 C68 44, 82 34, 100 34 C118 34, 132 44, 132 72 C132 95, 118 109, 100 109 C82 109, 68 95, 68 72 Z"
                  fill={`url(#${uid}-skin)`}
                  stroke={outline}
                  strokeWidth="2.2"
                />

                {/* FRONT FACE FEATURES */}
                {!isBackView && (
                  <g>
                    {/* Soft Cheeks */}
                    <ellipse cx="80" cy="88" rx="7" ry="4" fill={skin.blush} opacity="0.34" />
                    <ellipse cx="120" cy="88" rx="7" ry="4" fill={skin.blush} opacity="0.34" />

                    {/* Eyebrows */}
                    <path
                      d={
                        faceId === 'face_determined'
                          ? 'M78 65 Q85 64 91 67'
                          : faceId === 'face_curious'
                            ? 'M78 63 Q85 59 91 63'
                            : 'M78 65 Q85 61 91 64'
                      }
                      fill="none"
                      stroke={hair.dark}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <path
                      d={
                        faceId === 'face_determined'
                          ? 'M109 67 Q115 64 122 65'
                          : faceId === 'face_curious'
                            ? 'M109 64 Q115 61 122 65'
                            : 'M109 64 Q115 61 122 65'
                      }
                      fill="none"
                      stroke={hair.dark}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />

                    {/* Expressive Eyes + Natural Blink */}
                    {isBlinking ? (
                      <>
                        <path d="M78 76 Q85 80 92 76" fill="none" stroke={outline} strokeWidth="2.5" strokeLinecap="round" />
                        <path d="M108 76 Q115 80 122 76" fill="none" stroke={outline} strokeWidth="2.5" strokeLinecap="round" />
                      </>
                    ) : (
                      <>
                        {/* Left Eye */}
                        <ellipse cx="85" cy="76" rx="6.2" ry="6.8" fill="#ffffff" />
                        <circle cx="85.8" cy="76.5" r="4.6" fill="#2c1b10" />
                        <circle cx="87.5" cy="74.4" r="1.7" fill="#ffffff" />
                        <circle cx="84.1" cy="78.8" r="0.9" fill="#ffffff" opacity="0.7" />
                        <path d="M78 73 Q85 68 92 73" fill="none" stroke={outline} strokeWidth="2.1" strokeLinecap="round" />

                        {/* Right Eye */}
                        <ellipse cx="115" cy="76" rx="6.2" ry="6.8" fill="#ffffff" />
                        <circle cx="114.2" cy="76.5" r="4.6" fill="#2c1b10" />
                        <circle cx="116" cy="74.4" r="1.7" fill="#ffffff" />
                        <circle cx="112.5" cy="78.8" r="0.9" fill="#ffffff" opacity="0.7" />
                        <path d="M108 73 Q115 68 122 73" fill="none" stroke={outline} strokeWidth="2.1" strokeLinecap="round" />
                      </>
                    )}

                    {/* Delicate Nose */}
                    <path d="M99 81 Q101 84 99 86" fill="none" stroke={skin.shadow} strokeWidth="1.8" strokeLinecap="round" />

                    {/* Expressive Mouth (Animated during TALK / CELEBRATE) */}
                    {pose.mouthOpen > 0.25 ? (
                      <path
                        d={`M92 92 Q100 ${(94 + pose.mouthOpen * 9).toFixed(1)} 108 92 Q100 94 92 92 Z`}
                        fill="#b84a48"
                        stroke={outline}
                        strokeWidth="1.5"
                      />
                    ) : (
                      <path
                        d={
                          faceId === 'face_determined'
                            ? 'M93 93 Q100 96 107 92'
                            : 'M92 92 Q100 98 108 92'
                        }
                        fill="none"
                        stroke="#a6483e"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                )}

                {/* HAIR CAP & BANGS (Cohesive Sculpted Silhouette) */}
                {isBackView ? (
                  <path
                    d={
                      isFemale
                        ? 'M64 76 C60 40, 80 28, 100 28 C120 28, 140 40, 136 76 C142 108, 140 144, 134 162 L66 162 C60 144, 58 108, 64 76 Z'
                        : 'M65 76 C63 40, 80 28, 100 28 C120 28, 137 40, 135 76 C133 94, 122 104, 100 104 C78 104, 67 94, 65 76 Z'
                    }
                    fill={`url(#${uid}-hair)`}
                    stroke={outline}
                    strokeWidth="2.2"
                  />
                ) : isFemale ? (
                  <path
                    d="M64 78 C60 42, 78 28, 100 28 C122 28, 140 42, 136 78 C132 62, 124 54, 114 52 C108 59, 104 60, 100 50 C95 60, 88 60, 84 52 C74 56, 68 64, 64 78 Z"
                    fill={`url(#${uid}-hair)`}
                    stroke={outline}
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                ) : (
                  <path
                    d="M65 76 C62 42, 78 28, 100 27 C124 27, 138 42, 135 75 C130 60, 123 53, 115 53 C112 60, 106 60, 102 52 C97 62, 88 62, 84 54 C76 58, 70 64, 65 76 Z"
                    fill={`url(#${uid}-hair)`}
                    stroke={outline}
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                )}

                {/* HEAD-ANCHORED ACCESSORIES */}
                {/* Glasses */}
                {hasAcc('acc_glasses') && !isBackView && (
                  <g fill="none" stroke="#4f3622" strokeWidth="2.1">
                    <circle cx="85" cy="76" r="10.2" fill="#ffffff" fillOpacity="0.14" />
                    <circle cx="115" cy="76" r="10.2" fill="#ffffff" fillOpacity="0.14" />
                    <path d="M95.2 76 Q100 73.5 104.8 76" />
                    <line x1="74.8" y1="75" x2="68" y2="73" />
                    <line x1="125.2" y1="75" x2="132" y2="73" />
                  </g>
                )}

                {/* Hair Ribbon (auto-suppressed when wearing Hat) */}
                {hasAcc('acc_hair_ribbon') && (
                  <g transform="translate(124 44) rotate(18)">
                    <path d="M0 0 L-11 -7 L-11 7 Z" fill="#dc2626" stroke={outline} strokeWidth="1.4" />
                    <path d="M0 0 L11 -7 L11 7 Z" fill="#ef4444" stroke={outline} strokeWidth="1.4" />
                    <circle cx="0" cy="0" r="3.4" fill="#991b1b" />
                  </g>
                )}

                {/* Explorer Pith Hat */}
                {hasAcc('acc_pith_hat') && (
                  <g>
                    <ellipse cx="100" cy="40" rx="46" ry="10.5" fill="#d9b471" stroke={outline} strokeWidth="2" />
                    <path
                      d="M69 39 C71 15, 129 15, 131 39 Q100 45 69 39 Z"
                      fill="#e8ca8a"
                      stroke={outline}
                      strokeWidth="2"
                    />
                    <path d="M70 35 Q100 41 130 35" fill="none" stroke="#714b32" strokeWidth="4.2" />
                  </g>
                )}
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
