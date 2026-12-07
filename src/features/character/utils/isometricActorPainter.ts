import { resolveCompatibleAccessories } from './characterKinematics';
import type { Cardinal8, IsoActorAnimState } from '../../school/isometric/LivingNpcSystem';

export {
  drawPainterlyHeritageTree,
  drawPainterlyIndoorPlant,
} from './isometricFoliagePainter';

export interface IsometricActorDrawOptions {
  /** Projected ground-contact foot position in canvas pixels */
  footX: number;
  footY: number;
  /** Scale multiplier calibrated to camera zoom (~1.0 at standard zoom) */
  scale: number;
  facing: Cardinal8;
  animState: IsoActorAnimState;
  animPhase: number;
  isBlinking: boolean;
  displayName?: string;
  gender: 'MALE' | 'FEMALE';
  roleArchetype?: 'STUDENT' | 'TEACHER' | 'LIBRARIAN' | 'ARCHAEOLOGIST';
  isAdult?: boolean;
  isPlayer?: boolean;
  isGuide?: boolean;
  skinColor: string;
  hairColor: string;
  outfitId?: string;
  shirtColor?: string;
  pantsColor?: string;
  trimColor?: string;
  accessoryIds?: readonly string[];
  hasBackpack?: boolean;
  hasCamera?: boolean;
  hasGlasses?: boolean;
  hasHat?: boolean;
  hasNotebook?: boolean;
  holdingPassport?: boolean;
  reducedMotion?: boolean;
}

interface ResolvedIsoOutfit {
  topMain: string;
  topShadow: string;
  collar: string;
  sleeveTrim: string | null;
  sleeveLong: boolean;
  bottomMain: string;
  bottomShadow: string;
  shoeMain: string;
  shoeSole: string;
  isAoDai: boolean;
  aoDaiTrim: string;
  hasLotus: boolean;
  isPleatedSkirt: boolean;
  hasFieldVest: boolean;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function resolveIsoOutfit(opts: IsometricActorDrawOptions): ResolvedIsoOutfit {
  const isFemale = opts.gender === 'FEMALE';

  if (opts.roleArchetype === 'TEACHER') {
    return {
      topMain: '#f9edd6',
      topShadow: '#dec9a0',
      collar: '#f4e2bf',
      sleeveTrim: null,
      sleeveLong: true,
      bottomMain: '#297665',
      bottomShadow: '#1b5347',
      shoeMain: '#dfd0b4',
      shoeSole: '#9c8a6c',
      isAoDai: true,
      aoDaiTrim: '#d87088',
      hasLotus: true,
      isPleatedSkirt: false,
      hasFieldVest: false,
    };
  }

  if (opts.roleArchetype === 'LIBRARIAN') {
    return {
      topMain: '#eb6c24',
      topShadow: '#c14d0e',
      collar: '#f68a46',
      sleeveTrim: '#c14d0e',
      sleeveLong: false,
      bottomMain: '#2b3240',
      bottomShadow: '#1b2029',
      shoeMain: '#4d382b',
      shoeSole: '#2d2018',
      isAoDai: false,
      aoDaiTrim: '#f2b749',
      hasLotus: false,
      isPleatedSkirt: false,
      hasFieldVest: false,
    };
  }

  if (opts.roleArchetype === 'ARCHAEOLOGIST') {
    const top = opts.shirtColor || '#d7c299';
    const bottom = opts.pantsColor || '#664e36';
    return {
      topMain: top,
      topShadow: shadeHex(top, 0.84),
      collar: shadeHex(top, 1.06),
      sleeveTrim: null,
      sleeveLong: false,
      bottomMain: bottom,
      bottomShadow: shadeHex(bottom, 0.8),
      shoeMain: '#5e422b',
      shoeSole: '#382618',
      isAoDai: false,
      aoDaiTrim: opts.trimColor || '#9e3b28',
      hasLotus: false,
      isPleatedSkirt: false,
      hasFieldVest: true,
    };
  }

  switch (opts.outfitId) {
    case 'outfit_white_shirt':
      return {
        topMain: '#f7f9fc',
        topShadow: '#d8e1ec',
        collar: '#ffffff',
        sleeveTrim: null,
        sleeveLong: false,
        bottomMain: '#242b36',
        bottomShadow: '#151a22',
        shoeMain: '#282d36',
        shoeSole: '#e5e7eb',
        isAoDai: false,
        aoDaiTrim: '#cbd5e1',
        hasLotus: false,
        isPleatedSkirt: false,
        hasFieldVest: false,
      };
    case 'outfit_ao_dai_white':
      return {
        topMain: '#fcfaf3',
        topShadow: '#e4dccb',
        collar: '#ffffff',
        sleeveTrim: null,
        sleeveLong: true,
        bottomMain: '#f5f0e4',
        bottomShadow: '#dad1bc',
        shoeMain: '#e5d8bc',
        shoeSole: '#b8a88a',
        isAoDai: true,
        aoDaiTrim: '#d8bc7c',
        hasLotus: false,
        isPleatedSkirt: false,
        hasFieldVest: false,
      };
    case 'outfit_ao_dai_hue':
      return isFemale
        ? {
            topMain: '#743c8a',
            topShadow: '#512364',
            collar: '#8c4fa4',
            sleeveTrim: null,
            sleeveLong: true,
            bottomMain: '#f6f0e0',
            bottomShadow: '#dad0b7',
            shoeMain: '#5c2b6d',
            shoeSole: '#e5d7b8',
            isAoDai: true,
            aoDaiTrim: '#e5a237',
            hasLotus: true,
            isPleatedSkirt: false,
            hasFieldVest: false,
          }
        : {
            topMain: '#294960',
            topShadow: '#1a3142',
            collar: '#365e7a',
            sleeveTrim: null,
            sleeveLong: true,
            bottomMain: '#f4eee0',
            bottomShadow: '#d8ceb7',
            shoeMain: '#422e20',
            shoeSole: '#2b1d14',
            isAoDai: true,
            aoDaiTrim: '#e5a237',
            hasLotus: false,
            isPleatedSkirt: false,
            hasFieldVest: false,
          };
    case 'outfit_explorer':
      return {
        topMain: '#ede2ca',
        topShadow: '#d2c19c',
        collar: '#f6eedc',
        sleeveTrim: null,
        sleeveLong: false,
        bottomMain: '#77583a',
        bottomShadow: '#573e27',
        shoeMain: '#5e3e26',
        shoeSole: '#382517',
        isAoDai: false,
        aoDaiTrim: '#b88635',
        hasLotus: false,
        isPleatedSkirt: false,
        hasFieldVest: true,
      };
    case 'uniform_default':
    default: {
      // Official turnaround.png & FPT School Huế student uniform:
      // crisp soft-white polo + vibrant orange collar & sleeve cuffs + deep navy trousers/pleated skirt + white sneakers
      const isCustomNpcColor = Boolean(
        !opts.outfitId &&
          opts.shirtColor &&
          opts.shirtColor.toLowerCase() !== '#f26f1d' &&
          opts.shirtColor.toLowerCase() !== '#f06e1e',
      );
      const top = isCustomNpcColor ? opts.shirtColor! : '#f4f3f8';
      const bottom = isCustomNpcColor && opts.pantsColor ? opts.pantsColor : '#2a3245';
      return {
        topMain: top,
        topShadow: shadeHex(top, 0.87),
        collar: isCustomNpcColor ? shadeHex(top, 1.04) : '#eb6e1f',
        sleeveTrim: isCustomNpcColor ? null : '#eb6e1f',
        sleeveLong: false,
        bottomMain: bottom,
        bottomShadow: shadeHex(bottom, 0.72),
        shoeMain: '#f7f7fa',
        shoeSole: '#d4d8e2',
        isAoDai: false,
        aoDaiTrim: opts.trimColor || '#eb6e1f',
        hasLotus: false,
        isPleatedSkirt: Boolean((opts.outfitId === 'uniform_default' || !isCustomNpcColor) && isFemale),
        hasFieldVest: false,
      };
    }
  }
}

function drawTaperedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
  fill: string,
  stroke: string,
  lineWidth: number,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
  ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
  ctx.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
  ctx.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/**
 * Shared High-Fidelity 2.5D Stylized Semi-Realistic Isometric Character Painter (V3.0 Master Reference Aligned).
 * Matches official `turnaround.png` & `Sảnh vào FPT Schools hiện đại.png` proportions, uniform, and backpack.
 */
export function drawIsometricActor(
  ctx: CanvasRenderingContext2D,
  opts: IsometricActorDrawOptions,
): void {
  const isAdult = Boolean(
    opts.isAdult ||
      opts.roleArchetype === 'TEACHER' ||
      opts.roleArchetype === 'LIBRARIAN' ||
      opts.roleArchetype === 'ARCHAEOLOGIST',
  );

  const H = (isAdult ? 88 : 78) * opts.scale;
  const headR = isAdult ? H * 0.082 : H * 0.091;
  const strokeW = Math.max(0.85, 1.05 * opts.scale);
  const inkStroke = 'rgba(42, 29, 20, 0.68)';

  const outfit = resolveIsoOutfit(opts);
  const skinLight = shadeHex(opts.skinColor, 1.06);
  const skinDark = shadeHex(opts.skinColor, 0.86);
  const hairDark = shadeHex(opts.hairColor, 0.72);
  const hairLight = shadeHex(opts.hairColor, 1.32);

  const rawAccs = new Set<string>(opts.accessoryIds ?? []);
  if (opts.hasBackpack) rawAccs.add('acc_backpack');
  if (opts.hasCamera) rawAccs.add('acc_camera');
  if (opts.hasGlasses || opts.roleArchetype === 'LIBRARIAN') rawAccs.add('acc_glasses');
  if (opts.hasHat) rawAccs.add('acc_pith_hat');
  const { active: activeAccs } = resolveCompatibleAccessories(Array.from(rawAccs), opts.outfitId);
  const hasAcc = (id: string) => activeAccs.includes(id);

  const isWalking = opts.animState === 'WALK';
  const isSitting = opts.animState === 'SIT_READ';
  const isWaving = opts.animState === 'WAVE';
  const isTalking = opts.animState === 'TALK';
  const isHoldingBook = opts.animState === 'HOLD_BOOK' || isSitting;
  const isReceiving = opts.animState === 'RECEIVE_PASSPORT' || Boolean(opts.holdingPassport);

  const phase = opts.reducedMotion ? 0 : opts.animPhase;
  const stride = isWalking ? Math.sin(phase * 8.6) : 0;
  const liftL = isWalking ? Math.max(0, Math.cos(phase * 8.6)) : 0;
  const liftR = isWalking ? Math.max(0, -Math.cos(phase * 8.6)) : 0;
  const walkBob = isWalking ? Math.abs(stride) * H * 0.024 : 0;
  const breatheLift = opts.reducedMotion ? 0 : Math.sin(phase * 2.1) * H * 0.008;
  const idleLook =
    !isWalking && !opts.reducedMotion
      ? Math.max(-1, Math.min(1, Math.sin(phase * 0.55) * 1.4)) * 0.45
      : 0;

  const facingBack = opts.facing === 'N' || opts.facing === 'NW' || opts.facing === 'NE';
  const dirX =
    opts.facing === 'E' || opts.facing === 'NE' || opts.facing === 'SE'
      ? 1
      : opts.facing === 'W' || opts.facing === 'NW' || opts.facing === 'SW'
        ? -1
        : 0;
  const isSideProfile = opts.facing === 'E' || opts.facing === 'W';

  const fx = opts.footX;
  const fy = opts.footY;

  ctx.save();

  // 1. Directional Ground Cast Shadow + Contact Occlusion Shadow
  const shadowGrad = ctx.createRadialGradient(fx, fy + H * 0.01, H * 0.02, fx, fy + H * 0.01, H * 0.22);
  shadowGrad.addColorStop(0, opts.isPlayer ? 'rgba(20, 44, 34, 0.34)' : 'rgba(34, 27, 20, 0.28)');
  shadowGrad.addColorStop(0.65, 'rgba(34, 27, 20, 0.12)');
  shadowGrad.addColorStop(1, 'rgba(34, 27, 20, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(fx + H * 0.03, fy + H * 0.015, H * 0.22, H * 0.095, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts.isPlayer || opts.isGuide) {
    ctx.strokeStyle = opts.isGuide ? 'rgba(218, 168, 66, 0.78)' : 'rgba(229, 162, 55, 0.72)';
    ctx.lineWidth = Math.max(1.4, 1.65 * opts.scale);
    ctx.beginPath();
    ctx.ellipse(fx, fy + H * 0.01, H * 0.21, H * 0.095, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const pelvisY = fy - (isSitting ? H * 0.34 : H * 0.48) - walkBob;
  const torsoH = H * 0.285;
  const shoulderY = pelvisY - torsoH - breatheLift;
  const shoulderHalfW = H * (isSideProfile ? 0.095 : isAdult ? 0.122 : 0.114);
  const waistHalfW = shoulderHalfW * (opts.gender === 'FEMALE' ? 0.76 : 0.86);
  const hipHalfW = shoulderHalfW * (opts.gender === 'FEMALE' ? 0.94 : 0.88);
  const neckTopY = shoulderY - H * 0.038;
  const headY = neckTopY - headR * 0.96;

  // 2. Rear Backpack (Official Orange & Navy Explorer Backpack from turnaround.png)
  if (hasAcc('acc_backpack') && !facingBack) {
    const bpX = fx - dirX * shoulderHalfW * 0.55;
    const bpW = shoulderHalfW * (isSideProfile ? 1.08 : 1.78);
    const bpH = torsoH * 0.84;
    ctx.fillStyle = '#e86f1c';
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.roundRect(bpX - bpW * 0.5, shoulderY + torsoH * 0.04, bpW, bpH, H * 0.045);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#232c3d';
    ctx.beginPath();
    ctx.roundRect(bpX - bpW * 0.5, shoulderY + torsoH * 0.62, bpW, bpH * 0.3, H * 0.03);
    ctx.fill();
  }

  // 3. Back Hair Layer
  if (opts.gender === 'FEMALE' && opts.roleArchetype !== 'LIBRARIAN' && !facingBack) {
    ctx.fillStyle = hairDark;
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW * 0.9;
    ctx.beginPath();
    ctx.moveTo(fx - headR * 1.08, headY + headR * 0.15);
    ctx.quadraticCurveTo(fx - headR * 1.28, shoulderY + torsoH * 0.36, fx - headR * 0.75, shoulderY + torsoH * 0.44);
    ctx.lineTo(fx + headR * 0.75, shoulderY + torsoH * 0.44);
    ctx.quadraticCurveTo(fx + headR * 1.28, shoulderY + torsoH * 0.36, fx + headR * 1.08, headY + headR * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 4. Rear Áo Dài Flowing Back Panel
  if (outfit.isAoDai && !isSitting) {
    const swayX = -stride * H * 0.045;
    ctx.fillStyle = outfit.topShadow;
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW * 0.9;
    ctx.beginPath();
    ctx.moveTo(fx - hipHalfW * 0.88, pelvisY);
    ctx.lineTo(fx + hipHalfW * 0.88, pelvisY);
    ctx.lineTo(fx + hipHalfW * 1.12 + swayX, fy - H * 0.1);
    ctx.quadraticCurveTo(fx + swayX, fy - H * 0.06, fx - hipHalfW * 1.12 + swayX, fy - H * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 5. Articulated 2-Segment Legs
  const legFill = outfit.isPleatedSkirt ? opts.skinColor : outfit.bottomMain;
  const legShadow = outfit.isPleatedSkirt ? skinDark : outfit.bottomShadow;
  const thighR = H * 0.042;
  const kneeR = H * 0.032;
  const ankleR = H * 0.025;

  if (isSitting) {
    const hipL = fx - hipHalfW * 0.45;
    const hipR = fx + hipHalfW * 0.45;
    const kneeY = pelvisY + H * 0.11;
    drawTaperedLimb(ctx, hipL, pelvisY, hipL - H * 0.02, kneeY, thighR, kneeR, legShadow, inkStroke, strokeW);
    drawTaperedLimb(ctx, hipR, pelvisY, hipR + H * 0.02, kneeY, thighR, kneeR, legFill, inkStroke, strokeW);
    drawTaperedLimb(ctx, hipL - H * 0.02, kneeY, hipL - H * 0.01, fy - H * 0.035, kneeR, ankleR, legShadow, inkStroke, strokeW);
    drawTaperedLimb(ctx, hipR + H * 0.02, kneeY, hipR + H * 0.01, fy - H * 0.035, kneeR, ankleR, legFill, inkStroke, strokeW);
    for (const sx of [hipL - H * 0.01, hipR + H * 0.01]) {
      drawSculptedShoe(ctx, sx, fy - H * 0.02, H, dirX, outfit.shoeMain, outfit.shoeSole, inkStroke, strokeW);
    }
  } else {
    const hipSpread = isSideProfile ? H * 0.02 : hipHalfW * 0.46;
    const strideX = stride * H * 0.095;
    const lHipX = fx - hipSpread;
    const rHipX = fx + hipSpread;

    const lFootX = lHipX + strideX;
    const lFootY = fy - H * 0.025 - liftL * H * 0.048;
    const lKneeX = (lHipX + lFootX) * 0.5 + (dirX || 0.25) * liftL * H * 0.032;
    const lKneeY = (pelvisY + lFootY) * 0.5 - liftL * H * 0.02;

    const rFootX = rHipX - strideX;
    const rFootY = fy - H * 0.025 - liftR * H * 0.048;
    const rKneeX = (rHipX + rFootX) * 0.5 + (dirX || 0.25) * liftR * H * 0.032;
    const rKneeY = (pelvisY + rFootY) * 0.5 - liftR * H * 0.02;

    const drawLeg = (hx: number, kx: number, ky: number, ax: number, ay: number, col: string) => {
      drawTaperedLimb(ctx, hx, pelvisY + H * 0.01, kx, ky, thighR, kneeR, col, inkStroke, strokeW);
      drawTaperedLimb(ctx, kx, ky, ax, ay, kneeR, ankleR, col, inkStroke, strokeW);
      if (outfit.isPleatedSkirt) {
        drawTaperedLimb(ctx, ax, ay - H * 0.06, ax, ay, ankleR * 1.08, ankleR * 1.02, '#ffffff', inkStroke, strokeW * 0.8);
      }
      drawSculptedShoe(ctx, ax, ay, H, dirX, outfit.shoeMain, outfit.shoeSole, inkStroke, strokeW);
    };

    if (stride >= 0) {
      drawLeg(rHipX, rKneeX, rKneeY, rFootX, rFootY, legShadow);
      drawLeg(lHipX, lKneeX, lKneeY, lFootX, lFootY, legFill);
    } else {
      drawLeg(lHipX, lKneeX, lKneeY, lFootX, lFootY, legShadow);
      drawLeg(rHipX, rKneeX, rKneeY, rFootX, rFootY, legFill);
    }
  }

  // 6. Navy Pleated Skirt (Female default uniform)
  if (outfit.isPleatedSkirt) {
    const skirtBottomY = pelvisY + H * (isSitting ? 0.14 : 0.18);
    const sway = -stride * H * 0.025;
    ctx.fillStyle = outfit.bottomMain;
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.moveTo(fx - waistHalfW * 0.96, pelvisY - H * 0.01);
    ctx.lineTo(fx + waistHalfW * 0.96, pelvisY - H * 0.01);
    ctx.lineTo(fx + hipHalfW * 1.32 + sway, skirtBottomY);
    ctx.quadraticCurveTo(fx + sway, skirtBottomY + H * 0.025, fx - hipHalfW * 1.32 + sway, skirtBottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = outfit.bottomShadow;
    ctx.lineWidth = Math.max(0.8, 0.9 * opts.scale);
    for (const p of [-0.55, -0.18, 0.18, 0.55]) {
      ctx.beginPath();
      ctx.moveTo(fx + waistHalfW * p, pelvisY);
      ctx.lineTo(fx + hipHalfW * p * 1.35 + sway, skirtBottomY);
      ctx.stroke();
    }
  }

  // 7. Articulated 2-Segment Arms + Short Sleeve with Signature Orange Cuff Trim
  const armUpperR = H * 0.032;
  const armWristR = H * 0.022;
  const upperArmLen = H * 0.145;
  const foreArmLen = H * 0.135;
  const sleeveColor = outfit.sleeveLong ? outfit.topMain : opts.skinColor;
  const sleeveShadow = outfit.sleeveLong ? outfit.topShadow : skinDark;

  const drawArticulatedArm = (side: -1 | 1, isRaisedWave: boolean) => {
    const sx = fx + side * (shoulderHalfW * 0.94);
    const sy = shoulderY + H * 0.035;

    let elbowX = sx + side * H * 0.03;
    let elbowY = sy + upperArmLen;
    let handX = elbowX + side * H * 0.015;
    let handY = elbowY + foreArmLen;

    if (isRaisedWave) {
      const waveOsc = Math.sin(phase * 7.8);
      elbowX = sx + side * H * 0.115;
      elbowY = sy - H * 0.045;
      handX = elbowX + side * H * 0.045 + waveOsc * H * 0.045;
      handY = elbowY - H * 0.125;
    } else if (isHoldingBook || isReceiving) {
      elbowX = sx + side * H * 0.025;
      elbowY = sy + upperArmLen * 0.85;
      handX = fx + side * H * 0.055;
      handY = shoulderY + torsoH * 0.68;
    } else if (isTalking && side === 1) {
      const gest = Math.sin(phase * 5.2);
      elbowX = sx + H * 0.045;
      elbowY = sy + upperArmLen * 0.82;
      handX = elbowX + H * 0.065;
      handY = elbowY - H * 0.045 + gest * H * 0.035;
    } else {
      const swing = (side === -1 ? stride : -stride) * H * 0.085;
      elbowX = sx + side * H * 0.025 + swing * 0.45;
      elbowY = sy + upperArmLen - Math.abs(swing) * 0.12;
      handX = elbowX + swing * 0.65;
      handY = elbowY + foreArmLen - Math.abs(swing) * 0.1;
    }

    const col = side === -1 ? sleeveShadow : sleeveColor;
    drawTaperedLimb(ctx, sx, sy, elbowX, elbowY, armUpperR, armUpperR * 0.86, col, inkStroke, strokeW);
    if (!outfit.sleeveLong) {
      const midX = sx + (elbowX - sx) * 0.48;
      const midY = sy + (elbowY - sy) * 0.48;
      drawTaperedLimb(
        ctx,
        sx,
        sy,
        midX,
        midY,
        armUpperR * 1.2,
        armUpperR * 1.14,
        side === -1 ? outfit.topShadow : outfit.topMain,
        inkStroke,
        strokeW,
      );
      if (outfit.sleeveTrim) {
        const cuffStartX = sx + (elbowX - sx) * 0.36;
        const cuffStartY = sy + (elbowY - sy) * 0.36;
        drawTaperedLimb(
          ctx,
          cuffStartX,
          cuffStartY,
          midX,
          midY,
          armUpperR * 1.18,
          armUpperR * 1.15,
          outfit.sleeveTrim,
          inkStroke,
          strokeW * 0.75,
        );
      }
    }
    drawTaperedLimb(ctx, elbowX, elbowY, handX, handY, armUpperR * 0.82, armWristR, col, inkStroke, strokeW);

    ctx.fillStyle = side === -1 ? skinDark : opts.skinColor;
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW * 0.85;
    ctx.beginPath();
    ctx.ellipse(handX, handY + H * 0.01, H * 0.024, H * 0.028, side * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (opts.hasNotebook && side === 1 && !facingBack) {
      ctx.fillStyle = '#7c4524';
      ctx.strokeStyle = '#f5e8cc';
      ctx.lineWidth = strokeW * 0.8;
      ctx.beginPath();
      ctx.roundRect(handX - H * 0.03, handY - H * 0.03, H * 0.08, H * 0.1, H * 0.015);
      ctx.fill();
      ctx.stroke();
    }
  };

  drawArticulatedArm(-1, isWaving && dirX <= 0);
  drawArticulatedArm(1, isWaving && dirX > 0);

  // 8. Sculpted Tapered Torso with Directional Shading
  const torsoGrad = ctx.createLinearGradient(fx - shoulderHalfW, shoulderY, fx + shoulderHalfW, pelvisY);
  torsoGrad.addColorStop(0, outfit.topMain);
  torsoGrad.addColorStop(0.68, outfit.topMain);
  torsoGrad.addColorStop(1, outfit.topShadow);

  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = inkStroke;
  ctx.lineWidth = strokeW;
  ctx.beginPath();
  ctx.moveTo(fx - shoulderHalfW, shoulderY + H * 0.02);
  ctx.quadraticCurveTo(fx, shoulderY - H * 0.015, fx + shoulderHalfW, shoulderY + H * 0.02);
  ctx.lineTo(fx + waistHalfW, pelvisY - H * 0.015);
  ctx.quadraticCurveTo(fx, pelvisY + H * 0.025, fx - waistHalfW, pelvisY - H * 0.015);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!facingBack) {
    if (outfit.isAoDai) {
      ctx.fillStyle = outfit.collar;
      ctx.strokeStyle = inkStroke;
      ctx.lineWidth = strokeW * 0.85;
      ctx.beginPath();
      ctx.roundRect(fx - H * 0.044, shoulderY - H * 0.015, H * 0.088, H * 0.035, H * 0.01);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = outfit.collar;
      ctx.strokeStyle = inkStroke;
      ctx.lineWidth = strokeW * 0.8;
      ctx.beginPath();
      ctx.moveTo(fx - H * 0.056, shoulderY + H * 0.005);
      ctx.lineTo(fx, shoulderY + H * 0.056);
      ctx.lineTo(fx - H * 0.048, shoulderY + H * 0.062);
      ctx.closePath();
      ctx.moveTo(fx + H * 0.056, shoulderY + H * 0.005);
      ctx.lineTo(fx, shoulderY + H * 0.056);
      ctx.lineTo(fx + H * 0.048, shoulderY + H * 0.062);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (outfit.hasFieldVest) {
        ctx.fillStyle = outfit.topShadow;
        ctx.fillRect(fx - shoulderHalfW * 0.65, shoulderY + torsoH * 0.36, shoulderHalfW * 0.48, torsoH * 0.24);
        ctx.fillRect(fx + shoulderHalfW * 0.17, shoulderY + torsoH * 0.36, shoulderHalfW * 0.48, torsoH * 0.24);
        ctx.strokeStyle = '#6d4727';
        ctx.lineWidth = Math.max(1.5, 2.0 * opts.scale);
        ctx.beginPath();
        ctx.moveTo(fx - shoulderHalfW * 0.72, shoulderY + H * 0.02);
        ctx.lineTo(fx + waistHalfW * 0.76, pelvisY - H * 0.02);
        ctx.stroke();
      }
    }
  } else if (!outfit.isAoDai) {
    // Back collar accent visible when walking North
    ctx.fillStyle = outfit.collar;
    ctx.beginPath();
    ctx.roundRect(fx - H * 0.05, shoulderY - H * 0.008, H * 0.1, H * 0.03, H * 0.01);
    ctx.fill();
  }

  // Front Áo Dài flowing skirt flap
  if (outfit.isAoDai && !isSitting) {
    const swayX = -stride * H * 0.048;
    const flapGrad = ctx.createLinearGradient(fx - hipHalfW, pelvisY, fx + hipHalfW, fy - H * 0.1);
    flapGrad.addColorStop(0, outfit.topMain);
    flapGrad.addColorStop(1, outfit.topShadow);
    ctx.fillStyle = flapGrad;
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.moveTo(fx - waistHalfW * 0.92, pelvisY - H * 0.01);
    ctx.lineTo(fx + waistHalfW * 0.92, pelvisY - H * 0.01);
    ctx.lineTo(fx + hipHalfW * 1.15 + swayX, fy - H * 0.105);
    ctx.quadraticCurveTo(fx + swayX, fy - H * 0.065, fx - hipHalfW * 1.15 + swayX, fy - H * 0.105);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = outfit.aoDaiTrim;
    ctx.lineWidth = Math.max(1.2, 1.5 * opts.scale);
    ctx.beginPath();
    ctx.moveTo(fx - hipHalfW * 1.05 + swayX, fy - H * 0.118);
    ctx.quadraticCurveTo(fx + swayX, fy - H * 0.085, fx + hipHalfW * 1.05 + swayX, fy - H * 0.118);
    ctx.stroke();

    if (outfit.hasLotus && !facingBack) {
      ctx.fillStyle = '#e8829a';
      ctx.beginPath();
      ctx.ellipse(fx + swayX * 0.4, pelvisY + H * 0.16, H * 0.032, H * 0.022, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (!outfit.isAoDai && !outfit.isPleatedSkirt) {
    ctx.fillStyle = '#232a38';
    ctx.fillRect(fx - waistHalfW * 0.95, pelvisY - H * 0.025, waistHalfW * 1.9, H * 0.028);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(fx - H * 0.018, pelvisY - H * 0.024, H * 0.036, H * 0.024);
  }

  // 9. Torso-Anchored Accessories (Official Orange & Navy Backpack from turnaround.png)
  if (hasAcc('acc_backpack') && !facingBack) {
    ctx.strokeStyle = '#232c3d';
    ctx.lineWidth = Math.max(2.4, 3.0 * opts.scale);
    ctx.beginPath();
    ctx.moveTo(fx - shoulderHalfW * 0.72, shoulderY + H * 0.02);
    ctx.lineTo(fx - waistHalfW * 0.82, pelvisY - H * 0.04);
    ctx.moveTo(fx + shoulderHalfW * 0.72, shoulderY + H * 0.02);
    ctx.lineTo(fx + waistHalfW * 0.82, pelvisY - H * 0.04);
    ctx.stroke();

    ctx.strokeStyle = '#e86f1c';
    ctx.lineWidth = Math.max(1.4, 1.8 * opts.scale);
    ctx.beginPath();
    ctx.moveTo(fx - shoulderHalfW * 0.72, shoulderY + H * 0.02);
    ctx.lineTo(fx - waistHalfW * 0.82, pelvisY - H * 0.04);
    ctx.moveTo(fx + shoulderHalfW * 0.72, shoulderY + H * 0.02);
    ctx.lineTo(fx + waistHalfW * 0.82, pelvisY - H * 0.04);
    ctx.stroke();
  }
  if (hasAcc('acc_backpack') && facingBack) {
    const bpW = shoulderHalfW * 1.58;
    const bpH = torsoH * 0.84;
    ctx.fillStyle = '#e86f1c';
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.roundRect(fx - bpW * 0.5, shoulderY + torsoH * 0.08, bpW, bpH, H * 0.045);
    ctx.fill();
    ctx.stroke();
    // Deep navy lower base & side accents
    ctx.fillStyle = '#232c3d';
    ctx.beginPath();
    ctx.roundRect(fx - bpW * 0.5, shoulderY + torsoH * 0.66, bpW, bpH * 0.28, H * 0.03);
    ctx.fill();
    // Front orange zip pocket
    ctx.fillStyle = '#f28232';
    ctx.beginPath();
    ctx.roundRect(fx - bpW * 0.36, shoulderY + torsoH * 0.44, bpW * 0.72, bpH * 0.38, H * 0.025);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#232c3d';
    ctx.lineWidth = Math.max(1.1, 1.4 * opts.scale);
    ctx.beginPath();
    ctx.moveTo(fx - bpW * 0.34, shoulderY + torsoH * 0.24);
    ctx.lineTo(fx + bpW * 0.34, shoulderY + torsoH * 0.24);
    ctx.stroke();
  }

  if (hasAcc('acc_scarf') && !facingBack) {
    ctx.fillStyle = '#d92626';
    ctx.strokeStyle = '#8b1616';
    ctx.lineWidth = strokeW * 0.8;
    ctx.beginPath();
    ctx.moveTo(fx - H * 0.055, shoulderY + H * 0.015);
    ctx.quadraticCurveTo(fx, shoulderY + H * 0.058, fx + H * 0.055, shoulderY + H * 0.015);
    ctx.lineTo(fx + H * 0.02, shoulderY + H * 0.08);
    ctx.lineTo(fx, shoulderY + H * 0.14);
    ctx.lineTo(fx - H * 0.02, shoulderY + H * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (hasAcc('acc_crossbody_bag')) {
    ctx.strokeStyle = '#1b4f40';
    ctx.lineWidth = Math.max(1.5, 2.0 * opts.scale);
    ctx.beginPath();
    ctx.moveTo(fx - shoulderHalfW * 0.65, shoulderY + H * 0.02);
    ctx.lineTo(fx + hipHalfW * 0.95, pelvisY + H * 0.03);
    ctx.stroke();
    ctx.fillStyle = '#265c4b';
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW * 0.85;
    ctx.beginPath();
    ctx.roundRect(fx + hipHalfW * 0.55, pelvisY - H * 0.01, H * 0.085, H * 0.08, H * 0.02);
    ctx.fill();
    ctx.stroke();
  }

  if (hasAcc('acc_camera') && !facingBack) {
    ctx.strokeStyle = '#332920';
    ctx.lineWidth = Math.max(0.9, 1.1 * opts.scale);
    ctx.beginPath();
    ctx.moveTo(fx - H * 0.04, shoulderY + H * 0.02);
    ctx.lineTo(fx - H * 0.025, shoulderY + torsoH * 0.45);
    ctx.moveTo(fx + H * 0.04, shoulderY + H * 0.02);
    ctx.lineTo(fx + H * 0.025, shoulderY + torsoH * 0.45);
    ctx.stroke();
    ctx.fillStyle = '#333a42';
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW * 0.8;
    ctx.beginPath();
    ctx.roundRect(fx - H * 0.045, shoulderY + torsoH * 0.43, H * 0.09, H * 0.06, H * 0.015);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#91aeb4';
    ctx.beginPath();
    ctx.arc(fx, shoulderY + torsoH * 0.54, H * 0.018, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hasAcc('acc_compass') && !facingBack) {
    ctx.fillStyle = '#e5a237';
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW * 0.75;
    ctx.beginPath();
    ctx.arc(fx - waistHalfW * 0.75, pelvisY + H * 0.01, H * 0.024, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (isHoldingBook && !facingBack) {
    const flutter = opts.reducedMotion ? 0 : Math.sin(phase * 2.4) * H * 0.006;
    ctx.fillStyle = '#244e40';
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW * 0.85;
    ctx.beginPath();
    ctx.roundRect(fx - H * 0.1, shoulderY + torsoH * 0.56 + flutter, H * 0.2, H * 0.12, H * 0.016);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffdf6';
    ctx.fillRect(fx - H * 0.085, shoulderY + torsoH * 0.59 + flutter, H * 0.17, H * 0.09);
  } else if (isReceiving && !facingBack) {
    ctx.fillStyle = '#7c1d1d';
    ctx.strokeStyle = '#e5a237';
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.roundRect(fx - H * 0.055, shoulderY + torsoH * 0.52, H * 0.11, H * 0.14, H * 0.016);
    ctx.fill();
    ctx.stroke();
  }

  // 10. Neck + Anatomically Proportioned Sculpted Head & Hair
  ctx.fillStyle = skinDark;
  ctx.strokeStyle = inkStroke;
  ctx.lineWidth = strokeW * 0.85;
  ctx.beginPath();
  ctx.roundRect(fx - headR * 0.34, neckTopY - headR * 0.15, headR * 0.68, H * 0.06, headR * 0.25);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = opts.skinColor;
  ctx.beginPath();
  ctx.ellipse(fx - headR * 0.94, headY + headR * 0.1, headR * 0.18, headR * 0.26, 0, 0, Math.PI * 2);
  ctx.ellipse(fx + headR * 0.94, headY + headR * 0.1, headR * 0.18, headR * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (opts.roleArchetype === 'LIBRARIAN') {
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.arc(fx + (dirX <= 0 ? headR * 0.86 : -headR * 0.86), headY + headR * 0.22, headR * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const faceGrad = ctx.createRadialGradient(
    fx - headR * 0.3,
    headY - headR * 0.25,
    headR * 0.1,
    fx,
    headY,
    headR * 1.15,
  );
  faceGrad.addColorStop(0, skinLight);
  faceGrad.addColorStop(0.7, opts.skinColor);
  faceGrad.addColorStop(1, skinDark);

  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = inkStroke;
  ctx.lineWidth = strokeW;
  ctx.beginPath();
  ctx.moveTo(fx - headR * 0.94, headY - headR * 0.08);
  ctx.bezierCurveTo(fx - headR * 0.94, headY - headR * 1.06, fx + headR * 0.94, headY - headR * 1.06, fx + headR * 0.94, headY - headR * 0.08);
  ctx.bezierCurveTo(fx + headR * 0.92, headY + headR * 0.72, fx + headR * 0.44, headY + headR * 1.08, fx, headY + headR * 1.08);
  ctx.bezierCurveTo(fx - headR * 0.44, headY + headR * 1.08, fx - headR * 0.92, headY + headR * 0.72, fx - headR * 0.94, headY - headR * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!facingBack) {
    const gazeShift = (dirX * 0.22 + idleLook * 0.14) * headR;
    const eyeY = headY + headR * 0.1;
    const eyeSpan = headR * (isSideProfile ? 0.24 : 0.38);

    ctx.fillStyle = 'rgba(232, 134, 122, 0.26)';
    ctx.beginPath();
    ctx.ellipse(fx + gazeShift - eyeSpan * 1.08, eyeY + headR * 0.26, headR * 0.18, headR * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(fx + gazeShift + eyeSpan * 1.08, eyeY + headR * 0.26, headR * 0.18, headR * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    if (opts.isBlinking) {
      ctx.strokeStyle = '#2d1c12';
      ctx.lineWidth = Math.max(1.1, 1.3 * opts.scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx + gazeShift - eyeSpan - headR * 0.14, eyeY);
      ctx.quadraticCurveTo(fx + gazeShift - eyeSpan, eyeY + headR * 0.1, fx + gazeShift - eyeSpan + headR * 0.14, eyeY);
      ctx.moveTo(fx + gazeShift + eyeSpan - headR * 0.14, eyeY);
      ctx.quadraticCurveTo(fx + gazeShift + eyeSpan, eyeY + headR * 0.1, fx + gazeShift + eyeSpan + headR * 0.14, eyeY);
      ctx.stroke();
    } else {
      for (const ex of [fx + gazeShift - eyeSpan, fx + gazeShift + eyeSpan]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, headR * 0.15, headR * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#28180e';
        ctx.beginPath();
        ctx.arc(ex + gazeShift * 0.08, eyeY + headR * 0.01, headR * 0.105, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + headR * 0.04, eyeY - headR * 0.04, headR * 0.038, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#2d1c12';
        ctx.lineWidth = Math.max(1.0, 1.15 * opts.scale);
        ctx.beginPath();
        ctx.arc(ex, eyeY, headR * 0.16, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = skinDark;
    ctx.lineWidth = Math.max(0.9, 1.0 * opts.scale);
    ctx.beginPath();
    ctx.moveTo(fx + gazeShift, eyeY + headR * 0.14);
    ctx.quadraticCurveTo(fx + gazeShift + (dirX || 0.3) * headR * 0.08, eyeY + headR * 0.28, fx + gazeShift, eyeY + headR * 0.34);
    ctx.stroke();

    const mouthY = headY + headR * 0.62;
    if (isTalking && !opts.reducedMotion && Math.sin(phase * 12) > 0.15) {
      ctx.fillStyle = '#b44c44';
      ctx.beginPath();
      ctx.ellipse(fx + gazeShift, mouthY, headR * 0.17, headR * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#9c4c3d';
      ctx.lineWidth = Math.max(1.05, 1.2 * opts.scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(fx + gazeShift, mouthY - headR * 0.08, headR * 0.22, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
    }

    if (hasAcc('acc_glasses')) {
      ctx.strokeStyle = '#47311e';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = Math.max(1.0, 1.2 * opts.scale);
      for (const ex of [fx + gazeShift - eyeSpan, fx + gazeShift + eyeSpan]) {
        ctx.beginPath();
        ctx.arc(ex, eyeY, headR * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(fx + gazeShift - eyeSpan + headR * 0.24, eyeY);
      ctx.lineTo(fx + gazeShift + eyeSpan - headR * 0.24, eyeY);
      ctx.stroke();
    }
  }

  const hairGrad = ctx.createLinearGradient(fx - headR, headY - headR, fx + headR, headY + headR * 0.5);
  hairGrad.addColorStop(0, hairLight);
  hairGrad.addColorStop(0.45, opts.hairColor);
  hairGrad.addColorStop(1, hairDark);

  ctx.fillStyle = hairGrad;
  ctx.strokeStyle = inkStroke;
  ctx.lineWidth = strokeW;
  ctx.beginPath();
  if (facingBack) {
    ctx.arc(fx, headY - headR * 0.05, headR * 1.06, 0, Math.PI * 2);
    if (opts.gender === 'FEMALE' && opts.roleArchetype !== 'LIBRARIAN') {
      ctx.roundRect(fx - headR * 1.02, headY + headR * 0.1, headR * 2.04, headR * 1.55, headR * 0.4);
    }
  } else {
    ctx.moveTo(fx - headR * 1.04, headY + headR * 0.12);
    ctx.bezierCurveTo(fx - headR * 1.12, headY - headR * 1.15, fx + headR * 1.12, headY - headR * 1.15, fx + headR * 1.04, headY + headR * 0.12);
    ctx.quadraticCurveTo(fx + headR * 0.65, headY - headR * 0.42, fx + headR * 0.22, headY - headR * 0.26);
    ctx.quadraticCurveTo(fx - headR * 0.1, headY - headR * 0.52, fx - headR * 0.35, headY - headR * 0.24);
    ctx.quadraticCurveTo(fx - headR * 0.72, headY - headR * 0.4, fx - headR * 1.04, headY + headR * 0.12);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 246, 224, 0.26)';
  ctx.lineWidth = Math.max(1.2, 1.8 * opts.scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(fx - headR * 0.1, headY - headR * 0.12, headR * 0.72, Math.PI * 1.15, Math.PI * 1.62);
  ctx.stroke();

  if (hasAcc('acc_hair_ribbon')) {
    const rx = fx + headR * 0.72;
    const ry = headY - headR * 0.65;
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW * 0.75;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - headR * 0.32, ry - headR * 0.2);
    ctx.lineTo(rx - headR * 0.32, ry + headR * 0.2);
    ctx.closePath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + headR * 0.32, ry - headR * 0.2);
    ctx.lineTo(rx + headR * 0.32, ry + headR * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (hasAcc('acc_pith_hat')) {
    const hatY = headY - headR * 0.72;
    ctx.fillStyle = '#d4b06a';
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.ellipse(fx, hatY, headR * 1.68, headR * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e5c683';
    ctx.beginPath();
    ctx.ellipse(fx, hatY - headR * 0.1, headR * 1.05, headR * 0.74, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = opts.roleArchetype === 'ARCHAEOLOGIST' ? '#9c3424' : '#714b32';
    ctx.lineWidth = Math.max(1.8, 2.2 * opts.scale);
    ctx.beginPath();
    ctx.moveTo(fx - headR * 0.98, hatY - headR * 0.12);
    ctx.quadraticCurveTo(fx, hatY + headR * 0.05, fx + headR * 0.98, hatY - headR * 0.12);
    ctx.stroke();
  }

  if (opts.displayName) {
    const tagY = headY - headR * (hasAcc('acc_pith_hat') ? 2.1 : 1.55) - 6 * opts.scale;
    ctx.font = `700 ${Math.max(10, Math.round(10.8 * Math.min(1.18, opts.scale)))}px "Be Vietnam Pro", system-ui, sans-serif`;
    const tw = ctx.measureText(opts.displayName).width + 14;
    const th = 19;

    ctx.fillStyle = opts.isGuide
      ? 'rgba(138, 44, 30, 0.92)'
      : opts.isPlayer
        ? 'rgba(24, 58, 46, 0.92)'
        : 'rgba(252, 248, 238, 0.94)';
    ctx.strokeStyle = opts.isPlayer || opts.isGuide ? '#e8be66' : '#cfb074';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(fx - tw * 0.5, tagY - th * 0.5, tw, th, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = opts.isPlayer || opts.isGuide ? '#fffaf0' : '#24473a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.displayName, fx, tagY + 0.5);
  }

  ctx.restore();
}

function drawSculptedShoe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  H: number,
  dirX: number,
  shoeMain: string,
  shoeSole: string,
  stroke: string,
  lineWidth: number,
): void {
  const rx = H * 0.052;
  const ry = H * 0.028;
  const toeShift = dirX * H * 0.015;
  ctx.fillStyle = shoeMain;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth * 0.85;
  ctx.beginPath();
  ctx.ellipse(x + toeShift, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = shoeSole;
  ctx.lineWidth = Math.max(1.1, H * 0.014);
  ctx.beginPath();
  ctx.arc(x + toeShift, y + ry * 0.25, rx * 0.88, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}
