import type { CharacterAnimState, Direction8 } from '../types';

export interface DrawCharacter2DOptions {
  x: number;
  y: number;
  facing: Direction8;
  animState: CharacterAnimState;
  walkPhase: number;
  isAdult: boolean;
  isFemale: boolean;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  skinTone: string;
  /** Continuous perspective/scene scale multiplier computed from feet anchor Y */
  scaleOverride?: number;
  isAoDai?: boolean;
  hasBackpack?: boolean;
  hasHat?: boolean;
  hasGlasses?: boolean;
  hasScarf?: boolean;
  hasRibbon?: boolean;
  label?: string;
  roleTag?: string;
  isPlayer?: boolean;
  highlightRing?: boolean;
  speechBubble?: string | null;
}

/**
 * Hand-painted 2D semi-realistic third-person RPG character renderer (V11.3.1 §2).
 * Calibrated to genuine 5.5-head THCS middle-school student proportions:
 * - At scale 1.0, total height from feet sole (y=0) to head crown (y=-138) is ~138 world px
 *   (~68–76% of doorway height; waist/hip sits at y=-68, matching desk/table surfaces!).
 * - Supports 8 facing directions (N, NE, E, SE, S, SW, W, NW), 12 animation states,
 *   grounded contact shadows anchored strictly at (0, 0), and clean nameplates.
 */
export function drawCharacter2D(
  ctx: CanvasRenderingContext2D,
  opts: DrawCharacter2DOptions,
): void {
  if (opts.animState === 'RIDE_VEHICLE') {
    return;
  }

  const { x, y, facing, animState, walkPhase, isAdult, isFemale } = opts;
  const scale = opts.scaleOverride ?? (isAdult ? 1.12 : 1.0);
  const isMoving =
    animState === 'WALK' ||
    animState === 'JOG' ||
    animState === 'BOARD_VEHICLE' ||
    animState === 'ALIGHT_VEHICLE';
  const isSitting = animState === 'SIT_READ';
  const isBackFacing = facing === 'N' || facing === 'NE' || facing === 'NW';
  const sideDir =
    facing === 'E' || facing === 'NE' || facing === 'SE'
      ? 1
      : facing === 'W' || facing === 'NW' || facing === 'SW'
        ? -1
        : 0;
  const isProfile = facing === 'E' || facing === 'W';

  const stride = isMoving ? Math.sin(walkPhase) : 0;
  const bob = isMoving
    ? Math.abs(Math.cos(walkPhase)) * (animState === 'JOG' ? 6.5 : 3.8)
    : Math.sin(performance.now() * 0.0032) * 1.1;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.translate(x, y);

  // Subtle interactive highlight ring under key NPCs or player feet anchor (0, 0)
  if (opts.highlightRing) {
    const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.08;
    ctx.save();
    ctx.strokeStyle = '#F59E0B';
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 1, 30 * scale * pulse, 11 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (opts.isPlayer) {
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 111, 29, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 1, 24 * scale, 9 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Dual-layer grounded contact shadow directly beneath feet sole (y = 0)
  ctx.fillStyle = 'rgba(18, 32, 26, 0.14)';
  ctx.beginPath();
  ctx.ellipse(2, 2, 27 * scale, 10 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(18, 32, 26, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 19 * scale, 6.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(0, -bob + (isSitting ? 16 : 0));

  // Optional Backpack (drawn behind torso when facing front/side)
  if (opts.hasBackpack && !isBackFacing) {
    ctx.fillStyle = '#1E5646';
    ctx.strokeStyle = '#12362C';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-20 - sideDir * 6, -98, 40, 36, 9);
    ctx.fill();
    ctx.stroke();
  }

  // ==================== LEGS & SHOES (y = -58 .. 0) ====================
  // 5.5-head THCS ratio: head height ~23px, total height ~136px (136 / 24 ≈ 5.6 heads)
  const legSpread = isProfile ? 4 : 9.5;
  const leftStrideY = isSitting ? -14 : stride * 8.5;
  const rightStrideY = isSitting ? -14 : -stride * 8.5;
  const leftFootX = -legSpread + (isProfile ? stride * 7 : 0);
  const rightFootX = legSpread - (isProfile ? stride * 7 : 0);

  ctx.strokeStyle = '#1D242B';
  ctx.lineWidth = 1.6;
  ctx.fillStyle = opts.pantsColor;

  // Left trouser leg
  ctx.beginPath();
  ctx.roundRect(leftFootX - 6.5, -56, 13, isSitting ? 28 : 48 + leftStrideY * 0.45, 5);
  ctx.fill();
  ctx.stroke();

  // Right trouser leg
  ctx.beginPath();
  ctx.roundRect(rightFootX - 6.5, -56, 13, isSitting ? 28 : 48 + rightStrideY * 0.45, 5);
  ctx.fill();
  ctx.stroke();

  // Sneakers / Shoes grounded at y = 0
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.ellipse(leftFootX + sideDir * 2, isSitting ? -24 : -4 + Math.min(4, leftStrideY * 0.4), 9.5, 4.8, 0, 0, Math.PI * 2);
  ctx.ellipse(rightFootX + sideDir * 2, isSitting ? -24 : -4 + Math.min(4, rightStrideY * 0.4), 9.5, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ==================== TORSO (y = -102 .. -52) ====================
  // Waist/hip is at y = -60..-68 (matches standard school desk & reading table height!)
  const torsoHalfW = isProfile ? 14 : 18.5;
  ctx.fillStyle = opts.shirtColor;
  ctx.beginPath();
  if ((isFemale && isAdult) || opts.isAoDai) {
    // Graceful Vietnamese áo dài / librarian tunic silhouette
    ctx.moveTo(-torsoHalfW + 1, -102);
    ctx.lineTo(torsoHalfW - 1, -102);
    ctx.lineTo(torsoHalfW + 5, -34);
    ctx.lineTo(-torsoHalfW - 5, -34);
    ctx.closePath();
  } else {
    ctx.roundRect(-torsoHalfW, -102, torsoHalfW * 2, 50, 9);
  }
  ctx.fill();
  ctx.stroke();

  // Crisp FPT Polo white collar accent for students (ZERO logo)
  if (!isAdult && !opts.isAoDai && opts.shirtColor === '#F26F1D' && !isBackFacing) {
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.moveTo(-8 + sideDir * 2, -102);
    ctx.lineTo(sideDir * 2, -91);
    ctx.lineTo(8 + sideDir * 2, -102);
    ctx.closePath();
    ctx.fill();
  }

  // Optional Red Scarf (Khăn quàng đỏ)
  if (opts.hasScarf && !isBackFacing) {
    ctx.fillStyle = '#C9302C';
    ctx.beginPath();
    ctx.moveTo(-9 + sideDir * 2, -101);
    ctx.lineTo(9 + sideDir * 2, -101);
    ctx.lineTo(sideDir * 2, -84);
    ctx.closePath();
    ctx.fill();
  }

  // ==================== ARMS (Swing / Wave / Talk / Reading) ====================
  const armSwing = isMoving ? stride * 0.42 : 0;
  const waveAngle =
    animState === 'WAVE'
      ? -1.15 + Math.sin(performance.now() * 0.011) * 0.35
      : animState === 'TALK'
        ? -0.42 + Math.sin(performance.now() * 0.009) * 0.22
        : 0;

  // Left arm
  ctx.save();
  ctx.translate(-torsoHalfW - 1, -96);
  ctx.rotate(armSwing + (isSitting ? -0.45 : 0.08));
  ctx.fillStyle = opts.shirtColor;
  ctx.beginPath();
  ctx.roundRect(-5.5, 0, 10, 26, 4.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = opts.skinTone;
  ctx.beginPath();
  ctx.roundRect(-4.5, 24, 8, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Right arm
  ctx.save();
  ctx.translate(torsoHalfW + 1, -96);
  ctx.rotate(waveAngle !== 0 ? waveAngle : -armSwing + (isSitting ? 0.45 : -0.08));
  ctx.fillStyle = opts.shirtColor;
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 10, 26, 4.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = opts.skinTone;
  ctx.beginPath();
  ctx.roundRect(-3.5, 24, 8, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Open book when seated reading
  if (isSitting) {
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-18, -72, 36, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(0, -54);
    ctx.stroke();
  }

  // Backpack drawn cleanly on back when facing away (N/NE/NW)
  if (opts.hasBackpack && isBackFacing) {
    ctx.fillStyle = '#1E5646';
    ctx.strokeStyle = '#12362C';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-16, -98, 32, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-10, -88, 20, 5);
  }

  // ==================== NECK & HEAD (5.5-head ratio: radius ~13px, crown y = -134) ====================
  ctx.fillStyle = opts.skinTone;
  ctx.strokeStyle = '#3B281B';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-4.5, -109, 9, 9);

  ctx.beginPath();
  ctx.arc(sideDir * 1.2, -120, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair cap & directional fringe/ponytail with warm sunlit crown highlight
  ctx.fillStyle = opts.hairColor;
  ctx.beginPath();
  ctx.arc(sideDir * 1.2, -122.5, 14.2, Math.PI * 0.9, Math.PI * 2.1);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 246, 224, 0.24)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(sideDir * 1.2, -123.5, 10.2, Math.PI * 1.15, Math.PI * 1.72);
  ctx.stroke();

  if (isFemale) {
    ctx.fillStyle = opts.hairColor;
    ctx.beginPath();
    ctx.roundRect(-14.5 + sideDir * 1.2, -122, 5.5, 24, 3);
    ctx.roundRect(9 + sideDir * 1.2, -122, 5.5, 24, 3);
    ctx.fill();
  }

  if (isBackFacing) {
    ctx.beginPath();
    ctx.arc(sideDir * 1.2, -120, 13.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const eyeShift = sideDir * 4.2;
    ctx.fillStyle = '#1E1A18';
    ctx.beginPath();
    ctx.arc(-4.6 + eyeShift, -119.5, 1.8, 0, Math.PI * 2);
    ctx.arc(4.6 + eyeShift, -119.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Subtle specular eye glint
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-4.1 + eyeShift, -120.1, 0.65, 0, Math.PI * 2);
    ctx.arc(5.1 + eyeShift, -120.1, 0.65, 0, Math.PI * 2);
    ctx.fill();

    // Warm cheeks
    ctx.fillStyle = 'rgba(239, 115, 115, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-7.2 + eyeShift, -116, 2.5, 1.3, 0, 0, Math.PI * 2);
    ctx.ellipse(7.2 + eyeShift, -116, 2.5, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Optional round glasses
    if (opts.hasGlasses) {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-4.6 + eyeShift, -119.5, 3.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4.6 + eyeShift, -119.5, 3.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-1 + eyeShift, -119.5);
      ctx.lineTo(1 + eyeShift, -119.5);
      ctx.stroke();
    }

    // Friendly smile / talking mouth
    ctx.strokeStyle = '#6B3422';
    ctx.lineWidth = 1.5;
    if (animState === 'TALK') {
      ctx.fillStyle = '#9C3D32';
      ctx.beginPath();
      ctx.ellipse(eyeShift, -114.2, 2.6, 1.6 + Math.abs(Math.sin(performance.now() * 0.015)), 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(eyeShift, -115.2, 3.4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  // Optional Hair Ribbon (Nơ di sản)
  if (opts.hasRibbon) {
    ctx.fillStyle = '#D95D78';
    ctx.beginPath();
    ctx.ellipse(-9 + sideDir * 1.2, -131, 4.2, 2.4, -0.3, 0, Math.PI * 2);
    ctx.ellipse(-3 + sideDir * 1.2, -131, 4.2, 2.4, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional Conical Hat (Nón lá Huế)
  if (opts.hasHat) {
    ctx.fillStyle = '#F5E1A4';
    ctx.strokeStyle = '#A67C37';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sideDir * 1.2, -148);
    ctx.lineTo(-24 + sideDir * 1.2, -126);
    ctx.lineTo(24 + sideDir * 1.2, -126);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Crisp high-contrast Nameplate directly above crown
  if (opts.label) {
    ctx.save();
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    const textW = ctx.measureText(opts.label).width;
    const tagW = textW + 18;
    const tagY = -146 * scale - 16;
    ctx.fillStyle = opts.isPlayer ? '#164E3F' : '#FFFDF8';
    ctx.strokeStyle = opts.isPlayer ? '#F5C451' : '#C9B896';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-tagW / 2, tagY, tagW, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = opts.isPlayer ? '#FFFDF5' : '#1E352D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.label, 0, tagY + 11);
    ctx.restore();
  }

  // Ambient NPC speech bubble
  if (opts.speechBubble) {
    ctx.save();
    ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
    const bw = Math.min(270, ctx.measureText(opts.speechBubble).width + 22);
    const by = -176 * scale - 18;
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#195645';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, by, bw, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E352D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.speechBubble, 0, by + 13, bw - 14);
    ctx.restore();
  }

  ctx.restore();
}
