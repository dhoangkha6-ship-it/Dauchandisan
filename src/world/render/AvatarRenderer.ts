import {
  HAIR_COLOR_CATALOG,
  OUTFIT_CATALOG,
  SKIN_TONE_CATALOG,
} from '../../features/character/config/characterCatalog';
import type { CharacterConfigModel } from '../../features/character/types/character.types';
import type { CharacterAnimState, Direction8 } from '../types';
import { drawCharacter2D } from './drawCharacter2D';

export interface UnifiedAvatarProfile {
  displayName: string;
  isFemale: boolean;
  outfitId: string;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  skinTone: string;
  isAoDai: boolean;
  hasBackpack: boolean;
  hasHat: boolean;
  hasGlasses: boolean;
  hasScarf: boolean;
  hasRibbon: boolean;
}

const DEFAULT_AVATAR_PROFILE: UnifiedAvatarProfile = {
  displayName: 'Nhà khám phá',
  isFemale: false,
  outfitId: 'uniform_default',
  shirtColor: '#F26F1D',
  pantsColor: '#1E3A5F',
  hairColor: '#3B261C',
  skinTone: '#FADAC0',
  isAoDai: false,
  hasBackpack: true,
  hasHat: false,
  hasGlasses: false,
  hasScarf: false,
  hasRibbon: false,
};

/**
 * Single source of truth resolving a student's saved CharacterConfigModel into
 * a deterministic UnifiedAvatarProfile shared by:
 * - Playable 2D scenes (Library, Lobby, Campus, Dai Noi)
 * - Exterior vehicles (Bicycle pedaling pose, Bus/Shuttle/Taxi window passenger)
 * - Interior Hue Street Transit cabin view
 */
export function resolveUnifiedAvatarProfile(
  config?: CharacterConfigModel | null,
): UnifiedAvatarProfile {
  if (!config) return { ...DEFAULT_AVATAR_PROFILE };

  const outfitSpec = OUTFIT_CATALOG.find((o) => o.id === config.outfitId);
  const skinSpec = SKIN_TONE_CATALOG.find((s) => s.id === config.skinToneId);
  const hairSpec = HAIR_COLOR_CATALOG.find((h) => h.id === config.hairColorId);

  const isAoDai =
    config.outfitId === 'outfit_ao_dai_white' ||
    config.outfitId === 'outfit_ao_dai_hue' ||
    config.outfitId === 'outfit_ao_dai_purple' ||
    config.outfitId === 'outfit_ao_dai_red' ||
    config.outfitId === 'outfit_festival';
  const shirtColor =
    config.outfitId === 'uniform_default' || !outfitSpec?.swatchColor
      ? '#F26F1D'
      : outfitSpec.swatchColor;
  const pantsColor =
    config.outfitId === 'outfit_ao_dai_white'
      ? '#F8FAFC'
      : config.outfitId === 'outfit_ao_dai_hue' || config.outfitId === 'outfit_ao_dai_purple'
        ? '#F5F0FF'
        : config.outfitId === 'outfit_festival' || config.outfitId === 'outfit_ao_dai_red'
          ? '#FEF3C7'
          : config.outfitId === 'outfit_explorer'
            ? '#4A5D4E'
            : config.outfitId === 'outfit_field_trip'
              ? '#1E293B'
              : config.outfitId === 'outfit_museum'
                ? '#312E81'
                : '#1E3A5F';

  const accessories = config.accessoryIds ?? [];

  return {
    displayName: config.displayName?.trim() || 'Nhà khám phá',
    isFemale: config.gender === 'FEMALE' || config.baseCharacterId === 'student_girl_default',
    outfitId: config.outfitId,
    shirtColor,
    pantsColor,
    hairColor: hairSpec?.swatchColor ?? DEFAULT_AVATAR_PROFILE.hairColor,
    skinTone: skinSpec?.swatchColor ?? DEFAULT_AVATAR_PROFILE.skinTone,
    isAoDai,
    hasBackpack: accessories.includes('acc_backpack') || accessories.includes('acc_storage_bag'),
    hasHat:
      accessories.includes('acc_non_la') ||
      accessories.includes('acc_conical_hat') ||
      accessories.includes('acc_pith_hat'),
    hasGlasses: accessories.includes('acc_glasses'),
    hasScarf: accessories.includes('acc_scarf'),
    hasRibbon: accessories.includes('acc_hair_ribbon'),
  };
}

export interface DrawUnifiedPlayerOptions {
  x: number;
  y: number;
  facing: Direction8;
  animState: CharacterAnimState;
  walkPhase: number;
  scaleOverride?: number;
  highlightRing?: boolean;
  speechBubble?: string | null;
}

/**
 * Renders the player's unified avatar on foot inside any playable 2D RPG scene.
 */
export function drawUnifiedAvatar2D(
  ctx: CanvasRenderingContext2D,
  profile: UnifiedAvatarProfile,
  opts: DrawUnifiedPlayerOptions,
): void {
  drawCharacter2D(ctx, {
    x: opts.x,
    y: opts.y,
    facing: opts.facing,
    animState: opts.animState,
    walkPhase: opts.walkPhase,
    isAdult: false,
    isFemale: profile.isFemale,
    shirtColor: profile.shirtColor,
    pantsColor: profile.pantsColor,
    hairColor: profile.hairColor,
    skinTone: profile.skinTone,
    scaleOverride: opts.scaleOverride,
    isAoDai: profile.isAoDai,
    hasBackpack: profile.hasBackpack,
    hasHat: profile.hasHat,
    hasGlasses: profile.hasGlasses,
    hasScarf: profile.hasScarf,
    hasRibbon: profile.hasRibbon,
    label: profile.displayName,
    isPlayer: true,
    highlightRing: opts.highlightRing,
    speechBubble: opts.speechBubble,
  });
}

/**
 * Renders the student seated and pedaling on the bicycle (hands gripping handlebars,
 * knees/feet cycling in phase with wheelAngleRad, preserving exact saved outfit, hair, skin & accessories).
 * Drawn in bicycle local coordinates (facing right).
 */
export function drawUnifiedBicycleRider2D(
  ctx: CanvasRenderingContext2D,
  profile: UnifiedAvatarProfile,
  wheelAngleRad: number,
): void {
  const pedalX = Math.cos(wheelAngleRad) * 6;
  const pedalY = Math.sin(wheelAngleRad) * 5;
  const oppPedalX = -pedalX;
  const oppPedalY = -pedalY;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Far leg pedaling
  ctx.strokeStyle = '#1D242B';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-4, -24);
  ctx.lineTo(2 + oppPedalX * 0.5, -10 + oppPedalY * 0.4);
  ctx.lineTo(oppPedalX, 4 + oppPedalY);
  ctx.stroke();
  ctx.strokeStyle = profile.pantsColor;
  ctx.lineWidth = 3.6;
  ctx.stroke();

  // Optional backpack resting behind rider
  if (profile.hasBackpack) {
    ctx.fillStyle = '#1E5646';
    ctx.strokeStyle = '#12362C';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-19, -50, 12, 20, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Torso leaning gently forward toward handlebars
  ctx.save();
  ctx.translate(-3, -24);
  ctx.rotate(0.24);
  ctx.fillStyle = profile.shirtColor;
  ctx.strokeStyle = '#1D242B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (profile.isAoDai) {
    ctx.moveTo(-8, -28);
    ctx.lineTo(8, -28);
    ctx.lineTo(10, 4);
    ctx.lineTo(-12, 8);
    ctx.closePath();
  } else {
    ctx.roundRect(-8.5, -28, 17, 29, 5);
  }
  ctx.fill();
  ctx.stroke();

  // Red scarf accent if equipped
  if (profile.hasScarf) {
    ctx.fillStyle = '#C9302C';
    ctx.beginPath();
    ctx.moveTo(-4, -26);
    ctx.lineTo(6, -24);
    ctx.lineTo(2, -16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Near leg & sneaker synced with crank pedal
  ctx.strokeStyle = '#1D242B';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-4, -23);
  ctx.lineTo(4 + pedalX * 0.6, -9 + pedalY * 0.45);
  ctx.lineTo(pedalX, 4 + pedalY);
  ctx.stroke();
  ctx.strokeStyle = profile.pantsColor;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Sneaker on pedal
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#1D242B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(pedalX + 2, 5 + pedalY, 5.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Arms reaching forward and gripping handlebars at (21, -32)
  ctx.strokeStyle = '#1D242B';
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(2, -46);
  ctx.lineTo(12, -37);
  ctx.lineTo(21, -32);
  ctx.stroke();
  ctx.strokeStyle = profile.shirtColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(2, -46);
  ctx.lineTo(12, -37);
  ctx.stroke();
  ctx.strokeStyle = profile.skinTone;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(12, -37);
  ctx.lineTo(21, -32);
  ctx.stroke();

  // Head & Neck
  const headX = 4;
  const headY = -60;
  ctx.fillStyle = profile.skinTone;
  ctx.strokeStyle = '#3B281B';
  ctx.lineWidth = 1.4;
  ctx.fillRect(headX - 3, headY + 6, 6, 6);
  ctx.beginPath();
  ctx.arc(headX, headY, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair cap & female flowing lock
  ctx.fillStyle = profile.hairColor;
  ctx.beginPath();
  ctx.arc(headX - 0.5, headY - 1.5, 10, Math.PI * 0.72, Math.PI * 2.05);
  ctx.fill();
  if (profile.isFemale) {
    ctx.beginPath();
    ctx.roundRect(headX - 10.5, headY - 1, 5.5, 16, 3);
    ctx.fill();
  }

  // Face profile details (eye & cheerful smile)
  ctx.fillStyle = '#1E1A18';
  ctx.beginPath();
  ctx.arc(headX + 4.5, headY - 0.5, 1.4, 0, Math.PI * 2);
  ctx.fill();
  if (profile.hasGlasses) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(headX + 4.5, headY - 0.5, 3.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hair ribbon or bicycle safety helmet
  if (profile.hasRibbon) {
    ctx.fillStyle = '#D95D78';
    ctx.beginPath();
    ctx.arc(headX - 7, headY - 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Light breathable safety helmet above hair crown so hair stays clearly recognizable
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(headX, headY - 3, 10.2, Math.PI * 1.05, Math.PI * 1.98);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders the student seated inside a Bus, School Shuttle, or Taxi cabin window,
 * strictly clipped behind the window glass pane with unified appearance.
 */
export function drawUnifiedCabinWindowPassenger2D(
  ctx: CanvasRenderingContext2D,
  profile: UnifiedAvatarProfile,
  windowRect: { x: number; y: number; w: number; h: number },
): void {
  const cx = windowRect.x + windowRect.w * 0.5;
  const bottomY = windowRect.y + windowRect.h;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(windowRect.x + 1, windowRect.y + 1, windowRect.w - 2, windowRect.h - 2, 4);
  ctx.clip();

  // Seated shoulders/torso
  ctx.fillStyle = profile.shirtColor;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(cx - 10, bottomY - 12, 20, 15, [6, 6, 0, 0]);
  ctx.fill();
  ctx.stroke();

  if (profile.hasScarf) {
    ctx.fillStyle = '#C9302C';
    ctx.beginPath();
    ctx.moveTo(cx - 4, bottomY - 11);
    ctx.lineTo(cx + 4, bottomY - 11);
    ctx.lineTo(cx, bottomY - 5);
    ctx.closePath();
    ctx.fill();
  }

  // Head
  const headY = bottomY - 18.5;
  ctx.fillStyle = profile.skinTone;
  ctx.strokeStyle = '#3B281B';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx, headY, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair
  ctx.fillStyle = profile.hairColor;
  ctx.beginPath();
  ctx.arc(cx, headY - 1.2, 6.8, Math.PI * 0.85, Math.PI * 2.15);
  ctx.fill();
  if (profile.isFemale) {
    ctx.beginPath();
    ctx.roundRect(cx - 7, headY - 1, 3, 10, 1.5);
    ctx.roundRect(cx + 4, headY - 1, 3, 10, 1.5);
    ctx.fill();
  }

  // Eyes / Glasses looking forward
  ctx.fillStyle = '#1E1A18';
  ctx.beginPath();
  ctx.arc(cx + 2.2, headY - 0.3, 1.0, 0, Math.PI * 2);
  ctx.fill();
  if (profile.hasGlasses) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx + 2.2, headY - 0.3, 2.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (profile.hasRibbon) {
    ctx.fillStyle = '#D95D78';
    ctx.beginPath();
    ctx.arc(cx - 4.5, headY - 4.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Foreground glass sheen over passenger (reinforces seated-inside-cabin layering)
  ctx.fillStyle = 'rgba(224, 242, 254, 0.24)';
  ctx.beginPath();
  ctx.moveTo(windowRect.x + 3, windowRect.y + 2);
  ctx.lineTo(windowRect.x + windowRect.w * 0.45, windowRect.y + 2);
  ctx.lineTo(windowRect.x + windowRect.w * 0.2, bottomY - 2);
  ctx.lineTo(windowRect.x + 2, bottomY - 2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * V13.3 — Renders the unified student avatar seated inside a 3/4 isometric vehicle
 * using explicit seatAnchor / handAnchor / footAnchor offsets and optional beveled glass occlusion.
 */
export function drawUnifiedIsometricPassenger2D(
  ctx: CanvasRenderingContext2D,
  profile: UnifiedAvatarProfile,
  opts: {
    seatX: number;
    seatY: number;
    scale?: number;
    clipGlass?: { x: number; y: number; w: number; h: number } | null;
  },
): void {
  const s = opts.scale ?? 1;
  ctx.save();
  if (opts.clipGlass) {
    const g = opts.clipGlass;
    ctx.beginPath();
    ctx.roundRect(g.x, g.y, g.w, g.h, 4);
    ctx.clip();
  }
  ctx.translate(opts.seatX, opts.seatY);
  ctx.scale(s, s);

  // Shoulders & student outfit
  ctx.fillStyle = profile.shirtColor;
  ctx.strokeStyle = '#2A3338';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-8.5, -9, 17, 14, [6, 6, 2, 2]);
  ctx.fill();
  ctx.stroke();

  if (profile.hasScarf) {
    ctx.fillStyle = '#C9302C';
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(4, -8);
    ctx.lineTo(0, -2.5);
    ctx.closePath();
    ctx.fill();
  }

  // Head
  const headY = -15.5;
  ctx.fillStyle = profile.skinTone;
  ctx.strokeStyle = '#4A3324';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, headY, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair matching saved student profile
  ctx.fillStyle = profile.hairColor;
  ctx.beginPath();
  ctx.arc(-0.3, headY - 1.2, 6.6, Math.PI * 0.82, Math.PI * 2.15);
  ctx.fill();
  if (profile.isFemale) {
    ctx.beginPath();
    ctx.roundRect(-6.8, headY - 1, 3.2, 10.5, 1.5);
    ctx.roundRect(3.6, headY - 1, 3.2, 9.5, 1.5);
    ctx.fill();
  }

  // Eye & optional glasses / ribbon
  ctx.fillStyle = '#1E1A18';
  ctx.beginPath();
  ctx.arc(2.2, headY - 0.3, 1.0, 0, Math.PI * 2);
  ctx.fill();
  if (profile.hasGlasses) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(2.2, headY - 0.3, 2.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (profile.hasRibbon) {
    ctx.fillStyle = '#D95D78';
    ctx.beginPath();
    ctx.arc(-4.2, headY - 4.4, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * V13.3 Upgraded — Complete Hand-Painted Illustrated Cabin Interior View
 * (replaces flat dark rectangles with sculpted window frame, overhead handrail,
 * warm cream/emerald interior trim, contoured seat, glass reflections & unified student avatar).
 */
export function drawUnifiedCabinBackView2D(
  ctx: CanvasRenderingContext2D,
  profile: UnifiedAvatarProfile,
  canvasWidth: number,
  canvasHeight: number,
): void {
  ctx.save();

  const topTrimH = 74;
  const bottomSillY = canvasHeight - 168;
  const leftPillarW = 86;
  const rightPillarW = 86;

  // 1. Soft sunlit glass reflection across the panoramic window opening
  const glassSheen = ctx.createLinearGradient(leftPillarW, topTrimH, canvasWidth - rightPillarW, bottomSillY);
  glassSheen.addColorStop(0, 'rgba(255, 252, 240, 0.12)');
  glassSheen.addColorStop(0.28, 'rgba(255, 255, 255, 0.02)');
  glassSheen.addColorStop(0.55, 'rgba(186, 230, 253, 0.08)');
  glassSheen.addColorStop(1, 'rgba(255, 252, 240, 0.03)');
  ctx.fillStyle = glassSheen;
  ctx.fillRect(leftPillarW, topTrimH, canvasWidth - leftPillarW - rightPillarW, bottomSillY - topTrimH);

  // Diagonal sunlight streak on window glass
  ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.beginPath();
  ctx.moveTo(210, topTrimH);
  ctx.lineTo(390, topTrimH);
  ctx.lineTo(250, bottomSillY);
  ctx.lineTo(130, bottomSillY);
  ctx.closePath();
  ctx.fill();

  // 2. Illustrated Vehicle Interior Ceiling & Side Pillars (Warm Cream + Slate Trim, NOT flat black boxes)
  const ceilingGrad = ctx.createLinearGradient(0, 0, 0, topTrimH);
  ceilingGrad.addColorStop(0, '#2B423D');
  ceilingGrad.addColorStop(0.65, '#3E5A53');
  ceilingGrad.addColorStop(1, '#58746C');
  ctx.fillStyle = ceilingGrad;
  ctx.fillRect(0, 0, canvasWidth, topTrimH);

  // Side pillars with warm interior bevel
  const pillarGradL = ctx.createLinearGradient(0, 0, leftPillarW, 0);
  pillarGradL.addColorStop(0, '#253A35');
  pillarGradL.addColorStop(0.75, '#3B564F');
  pillarGradL.addColorStop(1, '#263934');
  ctx.fillStyle = pillarGradL;
  ctx.fillRect(0, 0, leftPillarW, canvasHeight);

  const pillarGradR = ctx.createLinearGradient(canvasWidth - rightPillarW, 0, canvasWidth, 0);
  pillarGradR.addColorStop(0, '#263934');
  pillarGradR.addColorStop(0.25, '#3B564F');
  pillarGradR.addColorStop(1, '#253A35');
  ctx.fillStyle = pillarGradR;
  ctx.fillRect(canvasWidth - rightPillarW, 0, rightPillarW, canvasHeight);

  // Slim center window mullion with rounded metallic edge
  const mullionX = Math.round(canvasWidth * 0.52);
  const mullionGrad = ctx.createLinearGradient(mullionX, 0, mullionX + 20, 0);
  mullionGrad.addColorStop(0, '#2D413C');
  mullionGrad.addColorStop(0.5, '#58736C');
  mullionGrad.addColorStop(1, '#233430');
  ctx.fillStyle = mullionGrad;
  ctx.fillRect(mullionX, topTrimH - 4, 20, bottomSillY - topTrimH + 8);

  // Curved rubber window gasket inner frame
  ctx.strokeStyle = '#1E2D29';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(leftPillarW - 2, topTrimH - 2, canvasWidth - leftPillarW - rightPillarW + 4, bottomSillY - topTrimH + 4, 26);
  ctx.stroke();

  // 3. Brushed Aluminium Overhead Handrail & Hanging Grab Straps
  const railGrad = ctx.createLinearGradient(0, topTrimH + 22, 0, topTrimH + 34);
  railGrad.addColorStop(0, '#F1F5F9');
  railGrad.addColorStop(0.5, '#CBD5E1');
  railGrad.addColorStop(1, '#64748B');
  ctx.fillStyle = railGrad;
  ctx.fillRect(leftPillarW, topTrimH + 24, canvasWidth - leftPillarW - rightPillarW, 10);

  for (const strapX of [canvasWidth * 0.34, canvasWidth * 0.74]) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(strapX, topTrimH + 32);
    ctx.lineTo(strapX, topTrimH + 62);
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(strapX, topTrimH + 74, 13, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 4. Lower Interior Side Panel & Warm Wood-Cream Window Sill
  const lowerGrad = ctx.createLinearGradient(0, bottomSillY, 0, canvasHeight);
  lowerGrad.addColorStop(0, '#E8DEC8');
  lowerGrad.addColorStop(0.18, '#CBBFA6');
  lowerGrad.addColorStop(0.22, '#324B44');
  lowerGrad.addColorStop(1, '#1E312C');
  ctx.fillStyle = lowerGrad;
  ctx.fillRect(0, bottomSillY, canvasWidth, canvasHeight - bottomSillY);

  // Subtle metallic window sill highlight
  ctx.fillStyle = '#FFFDF5';
  ctx.fillRect(leftPillarW, bottomSillY, canvasWidth - leftPillarW - rightPillarW, 4);

  // 5. Contoured Padded Passenger Seat Backrest & Cushion Stitch
  const seatGrad = ctx.createLinearGradient(125, canvasHeight - 265, 365, canvasHeight);
  seatGrad.addColorStop(0, '#1D6450');
  seatGrad.addColorStop(0.55, '#164E3F');
  seatGrad.addColorStop(1, '#0F362B');
  ctx.fillStyle = seatGrad;
  ctx.strokeStyle = '#0B2820';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(128, canvasHeight - 258, 240, 260, [42, 42, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Cream leather headrest accent
  ctx.fillStyle = '#F5EBD6';
  ctx.beginPath();
  ctx.roundRect(164, canvasHeight - 246, 168, 42, 18);
  ctx.fill();

  // 6. Unified Student Seated Looking Out the Window (Exact Saved Outfit, Hair, Skin & Accessories)
  ctx.fillStyle = profile.shirtColor;
  ctx.strokeStyle = '#243038';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(198, canvasHeight - 172, 148, 174, [44, 44, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Optional red scarf collar on back
  if (profile.hasScarf) {
    ctx.fillStyle = '#C9302C';
    ctx.beginPath();
    ctx.moveTo(244, canvasHeight - 170);
    ctx.lineTo(302, canvasHeight - 170);
    ctx.lineTo(273, canvasHeight - 122);
    ctx.closePath();
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = profile.skinTone;
  ctx.fillRect(260, canvasHeight - 194, 26, 26);

  // Head & hair matching saved profile
  const headX = 273;
  const headY = canvasHeight - 226;
  ctx.fillStyle = profile.hairColor;
  ctx.strokeStyle = '#2B221D';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(headX, headY, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (profile.isFemale) {
    ctx.beginPath();
    ctx.roundRect(headX - 46, headY - 4, 92, 66, [12, 12, 26, 26]);
    ctx.fill();
    ctx.stroke();
  }

  // Sunlit hair sheen
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.24)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(headX, headY - 4, 32, Math.PI * 1.15, Math.PI * 1.78);
  ctx.stroke();

  if (profile.hasRibbon) {
    ctx.fillStyle = '#D95D78';
    ctx.beginPath();
    ctx.ellipse(headX - 14, headY + 18, 12, 7, -0.25, 0, Math.PI * 2);
    ctx.ellipse(headX + 14, headY + 18, 12, 7, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF1F2';
    ctx.beginPath();
    ctx.arc(headX, headY + 18, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (profile.hasHat) {
    ctx.fillStyle = '#F5E1A4';
    ctx.strokeStyle = '#A67C37';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(headX, headY - 74);
    ctx.lineTo(headX - 70, headY - 22);
    ctx.lineTo(headX + 70, headY - 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
