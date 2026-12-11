import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Compass,
  Hand,
  Map as MapIcon,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  computePanoramaOffset,
  FirstPersonCamera2D,
  type FirstPersonHandItem,
} from './FirstPersonCamera2D';
import type {
  FirstPersonSceneDefinition,
  FirstPersonWorldEntity,
} from './v21FirstPersonScenes';

export interface LayeredFirstPerson2DViewportProps {
  scene: FirstPersonSceneDefinition;
  /** Optional first-person held item overlay (Passport, Water Bottle, Drinking animation, Ticket) */
  handItem?: FirstPersonHandItem;
  /** Disables keyboard/mouse movement while dialogue, shop, or mission modals are open */
  controlsDisabled?: boolean;
  /** Reduced motion preference */
  reducedMotion?: boolean;
  /** Optional muted audio indicator */
  audioMuted?: boolean;
  onToggleAudio?: () => void;
  /** Called when the player interacts with any NPC, kiosk, exhibit, portal, archway, or mission pedestal */
  onInteractEntity: (entity: FirstPersonWorldEntity) => void;
  /** Optional callback when player walks directly through an archway/portal threshold */
  onPortalWalkThrough?: (entity: FirstPersonWorldEntity) => void;
  /** Compact action buttons placed cleanly in top-right perimeter cluster */
  topRightSlot?: ReactNode;
  /** Optional quick bottom-left action slot (e.g., quick zone jump or objective CTA) */
  bottomLeftSlot?: ReactNode;
  /** Optional custom objective text overriding scene.objectiveHint */
  objectiveOverride?: string;
  /** Optional extra data attributes for QA & accessibility */
  testId?: string;
}

interface ProjectedHitbox {
  entity: FirstPersonWorldEntity;
  x: number;
  y: number;
  w: number;
  h: number;
  dist: number;
}

const IMAGE_CACHE = new Map<string, HTMLImageElement>();

function getCachedImage(url: string | undefined): HTMLImageElement | null {
  if (!url) return null;
  const safeUrl = url.startsWith('http') || url.startsWith('data:') || url.includes('%20')
    ? url
    : encodeURI(url);
  let img = IMAGE_CACHE.get(safeUrl);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = safeUrl;
    IMAGE_CACHE.set(safeUrl, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function preloadSceneImages(scene: FirstPersonSceneDefinition): void {
  getCachedImage(scene.backdropUrl);
  if (scene.secondaryBackdropUrl) getCachedImage(scene.secondaryBackdropUrl);
  for (const e of scene.entities) {
    if (e.photoUrl) getCachedImage(e.photoUrl);
  }
}

function formatCompassHeading(yawRad: number): string {
  // -PI/2 is North (forward into scene)
  const deg = (((yawRad + Math.PI / 2) * 180) / Math.PI + 360) % 360;
  const dirs = ['B', 'ĐB', 'Đ', 'ĐN', 'N', 'TN', 'T', 'TB'];
  return dirs[Math.round(deg / 45) % 8];
}

function drawRoundedPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Draws an illustrated 2D eye-level NPC with grounded shadow, periodic blinking,
 * natural breathing sway, garment detail, and camera-facing posture (ZERO stick figures!).
 */
function drawIllustratedNpc2D(
  ctx: CanvasRenderingContext2D,
  entity: FirstPersonWorldEntity,
  cx: number,
  footY: number,
  scale: number,
  nowMs: number,
  reducedMotion: boolean,
): { x: number; y: number; w: number; h: number } {
  const height = 165 * scale;
  const width = 76 * scale;
  const breath = reducedMotion ? 0 : Math.sin(nowMs * 0.0028 + entity.x) * 1.8 * scale;
  const blinkPhase = (nowMs + entity.x * 130) % 4200;
  const isBlinking = !reducedMotion && blinkPhase > 4060;

  ctx.save();

  // Grounded elliptical contact shadow
  ctx.fillStyle = 'rgba(20, 32, 26, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, footY + 2 * scale, width * 0.44, 10 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (entity.npcStyle === 'ROBOT_DAU') {
    const hover = reducedMotion ? 0 : Math.sin(nowMs * 0.0045) * 4 * scale;
    const bodyW = 54 * scale;
    const bodyH = 66 * scale;
    const topY = footY - 96 * scale + hover;

    // Robot torso
    const grad = ctx.createLinearGradient(cx - bodyW / 2, topY, cx + bodyW / 2, topY + bodyH);
    grad.addColorStop(0, '#FFFDF8');
    grad.addColorStop(1, '#E6DFD0');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    drawRoundedPanel(ctx, cx - bodyW / 2, topY + 22 * scale, bodyW, bodyH, 16 * scale);
    ctx.fill();
    ctx.stroke();

    // Orange FPT heritage chest band
    ctx.fillStyle = '#F26F1D';
    drawRoundedPanel(ctx, cx - bodyW * 0.36, topY + 46 * scale, bodyW * 0.72, 14 * scale, 5 * scale);
    ctx.fill();

    // Visor head
    ctx.fillStyle = '#164E3F';
    drawRoundedPanel(ctx, cx - 26 * scale, topY - 8 * scale, 52 * scale, 34 * scale, 12 * scale);
    ctx.fill();
    ctx.stroke();

    // Glowing friendly amber eyes
    ctx.fillStyle = '#F8CC65';
    const eyeH = isBlinking ? 2 * scale : 7 * scale;
    ctx.beginPath();
    ctx.ellipse(cx - 10 * scale, topY + 9 * scale, 5 * scale, eyeH, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 10 * scale, topY + 9 * scale, 5 * scale, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Antenna
    ctx.strokeStyle = '#F26F1D';
    ctx.lineWidth = Math.max(1.5, 2.4 * scale);
    ctx.beginPath();
    ctx.moveTo(cx, topY - 8 * scale);
    ctx.lineTo(cx, topY - 22 * scale);
    ctx.stroke();
    ctx.fillStyle = '#F5C451';
    ctx.beginPath();
    ctx.arc(cx, topY - 24 * scale, 4.5 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return { x: cx - bodyW * 0.65, y: topY - 26 * scale, w: bodyW * 1.3, h: 122 * scale };
  }

  // Palette per NPC archetype
  const garmentMap: Record<
    string,
    { top: string; topShade: string; bottom: string; trim: string; hair: string; isAoDai: boolean; hat?: string }
  > = {
    TEACHER: { top: '#FAF0DC', topShade: '#DFC79C', bottom: '#1E5B4C', trim: '#D66D85', hair: '#2D1E17', isAoDai: true },
    LIBRARIAN: { top: '#F26F1D', topShade: '#C84E0B', bottom: '#233146', trim: '#FFF7ED', hair: '#2A1B14', isAoDai: false },
    GUARD: { top: '#60A5FA', topShade: '#2563EB', bottom: '#1E293B', trim: '#FACC15', hair: '#1E293B', isAoDai: false, hat: '#1E3A8A' },
    GUIDE_IMPERIAL: { top: '#784BA0', topShade: '#543076', bottom: '#FBF5E6', trim: '#F4C76A', hair: '#231712', isAoDai: true },
    GUIDE_SCHOLAR: { top: '#8C3B2B', topShade: '#62261A', bottom: '#243447', trim: '#EAB308', hair: '#2C1E18', isAoDai: false },
    GUIDE_ARTISAN: { top: '#A8562C', topShade: '#7C3A19', bottom: '#2F2620', trim: '#F5C451', hair: '#3B2B22', isAoDai: false },
    GUIDE_ECOLOGIST: { top: '#2E7D5C', topShade: '#1D5940', bottom: '#374151', trim: '#E5DEC9', hair: '#241812', isAoDai: false },
    GUIDE_PLANNER: { top: '#1E5B52', topShade: '#133F39', bottom: '#1F2937', trim: '#F5C451', hair: '#261A14', isAoDai: false },
    VISITOR: { top: entity.accentColor || '#3B82F6', topShade: '#1E3A8A', bottom: '#334155', trim: '#FFF8EB', hair: '#2A1D16', isAoDai: false },
  };
  const g = garmentMap[entity.npcStyle ?? 'GUIDE_IMPERIAL'] ?? garmentMap.GUIDE_IMPERIAL;

  const outline = '#2B201A';
  ctx.lineWidth = Math.max(1.2, 2.0 * scale);
  ctx.strokeStyle = outline;

  // Legs / shoes
  ctx.fillStyle = g.bottom;
  drawRoundedPanel(ctx, cx - 15 * scale, footY - 56 * scale, 12 * scale, 52 * scale, 5 * scale);
  ctx.fill();
  ctx.stroke();
  drawRoundedPanel(ctx, cx + 3 * scale, footY - 56 * scale, 12 * scale, 52 * scale, 5 * scale);
  ctx.fill();
  ctx.stroke();

  // Shoes
  ctx.fillStyle = '#3B2B22';
  ctx.beginPath();
  ctx.ellipse(cx - 9 * scale, footY - 3 * scale, 8 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 9 * scale, footY - 3 * scale, 8 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso / Flowing Áo Dài
  const torsoTop = footY - 116 * scale + breath;
  const torsoGrad = ctx.createLinearGradient(cx - 24 * scale, torsoTop, cx + 24 * scale, footY - 24 * scale);
  torsoGrad.addColorStop(0, g.top);
  torsoGrad.addColorStop(1, g.topShade);
  ctx.fillStyle = torsoGrad;

  if (g.isAoDai) {
    ctx.beginPath();
    ctx.moveTo(cx - 18 * scale, torsoTop);
    ctx.quadraticCurveTo(cx, torsoTop - 6 * scale, cx + 18 * scale, torsoTop);
    ctx.lineTo(cx + 24 * scale, footY - 22 * scale);
    ctx.quadraticCurveTo(cx, footY - 14 * scale, cx - 24 * scale, footY - 22 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Decorative lotus/gold trim sash
    ctx.strokeStyle = g.trim;
    ctx.lineWidth = Math.max(1.5, 2.5 * scale);
    ctx.beginPath();
    ctx.moveTo(cx - 10 * scale, torsoTop + 8 * scale);
    ctx.quadraticCurveTo(cx + 2 * scale, torsoTop + 26 * scale, cx + 10 * scale, torsoTop + 56 * scale);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1.2, 2.0 * scale);
  } else {
    drawRoundedPanel(ctx, cx - 21 * scale, torsoTop, 42 * scale, 64 * scale, 12 * scale);
    ctx.fill();
    ctx.stroke();
    // Collar accent
    ctx.fillStyle = g.trim;
    ctx.beginPath();
    ctx.moveTo(cx - 9 * scale, torsoTop);
    ctx.lineTo(cx, torsoTop + 12 * scale);
    ctx.lineTo(cx + 9 * scale, torsoTop);
    ctx.closePath();
    ctx.fill();
  }

  // Arms gently resting/welcoming
  ctx.fillStyle = g.top;
  drawRoundedPanel(ctx, cx - 29 * scale, torsoTop + 4 * scale, 10 * scale, 42 * scale, 5 * scale);
  ctx.fill();
  ctx.stroke();
  drawRoundedPanel(ctx, cx + 19 * scale, torsoTop + 4 * scale, 10 * scale, 42 * scale, 5 * scale);
  ctx.fill();
  ctx.stroke();

  // Neck & sculpted oval head
  const headCy = torsoTop - 22 * scale;
  ctx.fillStyle = '#F7D2B3';
  ctx.fillRect(cx - 5 * scale, torsoTop - 8 * scale, 10 * scale, 10 * scale);

  // Back hair for female/ao dai characters
  if (g.isAoDai || entity.npcStyle === 'LIBRARIAN') {
    ctx.fillStyle = g.hair;
    ctx.beginPath();
    ctx.ellipse(cx, headCy + 6 * scale, 22 * scale, 24 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Face oval
  ctx.fillStyle = '#FCE0C6';
  ctx.beginPath();
  ctx.ellipse(cx, headCy, 17 * scale, 20 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair crown
  ctx.fillStyle = g.hair;
  ctx.beginPath();
  ctx.arc(cx, headCy - 4 * scale, 18 * scale, Math.PI * 1.05, Math.PI * -0.05);
  ctx.quadraticCurveTo(cx + 6 * scale, headCy - 9 * scale, cx - 4 * scale, headCy - 12 * scale);
  ctx.quadraticCurveTo(cx - 12 * scale, headCy - 7 * scale, cx - 18 * scale, headCy - 4 * scale);
  ctx.fill();

  if (g.hat) {
    ctx.fillStyle = g.hat;
    drawRoundedPanel(ctx, cx - 20 * scale, headCy - 24 * scale, 40 * scale, 12 * scale, 5 * scale);
    ctx.fill();
    ctx.stroke();
  }

  // Expressive eyes & warm smile (only when close enough to read cleanly)
  if (scale >= 0.42) {
    ctx.fillStyle = '#241712';
    if (isBlinking) {
      ctx.lineWidth = Math.max(1.2, 1.8 * scale);
      ctx.beginPath();
      ctx.moveTo(cx - 10 * scale, headCy - 1 * scale);
      ctx.lineTo(cx - 4 * scale, headCy - 1 * scale);
      ctx.moveTo(cx + 4 * scale, headCy - 1 * scale);
      ctx.lineTo(cx + 10 * scale, headCy - 1 * scale);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx - 6.5 * scale, headCy - 1 * scale, 2.3 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 6.5 * scale, headCy - 1 * scale, 2.3 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - 5.8 * scale, headCy - 1.8 * scale, 0.8 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 7.2 * scale, headCy - 1.8 * scale, 0.8 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rosy cheek blush
    ctx.fillStyle = 'rgba(235, 130, 120, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx - 10 * scale, headCy + 4 * scale, 3.2 * scale, 1.8 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 10 * scale, headCy + 4 * scale, 3.2 * scale, 1.8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    // Friendly smile
    ctx.strokeStyle = '#9E4B3E';
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.beginPath();
    ctx.arc(cx, headCy + 5 * scale, 5.2 * scale, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
  return {
    x: cx - width * 0.65,
    y: footY - height,
    w: width * 1.3,
    h: height,
  };
}

/**
 * Draws an architectural Kiosk, Photo Exhibit, Portal Gateway, or Heritage Mission Pedestal in eye-level perspective.
 */
function drawWorldProp2D(
  ctx: CanvasRenderingContext2D,
  entity: FirstPersonWorldEntity,
  cx: number,
  footY: number,
  scale: number,
  nowMs: number,
  isFocused: boolean,
  reducedMotion: boolean,
): { x: number; y: number; w: number; h: number } {
  const pulse = reducedMotion ? 0 : Math.sin(nowMs * 0.005 + entity.x) * 3.5 * scale;
  ctx.save();

  // Contact ground shadow
  ctx.fillStyle = 'rgba(18, 28, 22, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, footY + 3 * scale, 58 * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (entity.kind === 'MISSION_PEDESTAL') {
    const pw = 68 * scale;
    const ph = 86 * scale;
    const topY = footY - ph;

    // Carved imperial wood/stone plinth
    const grad = ctx.createLinearGradient(cx - pw / 2, topY, cx + pw / 2, footY);
    grad.addColorStop(0, '#6F2A22');
    grad.addColorStop(1, '#441612');
    ctx.fillStyle = grad;
    ctx.strokeStyle = isFocused || entity.highlighted ? '#F8CC65' : '#D4AF6A';
    ctx.lineWidth = Math.max(1.8, (isFocused ? 3.5 : 2.2) * scale);
    drawRoundedPanel(ctx, cx - pw / 2, topY + 24 * scale, pw, ph - 24 * scale, 8 * scale);
    ctx.fill();
    ctx.stroke();

    // Gold top molding
    ctx.fillStyle = '#D9A441';
    drawRoundedPanel(ctx, cx - pw * 0.56, topY + 18 * scale, pw * 1.12, 10 * scale, 4 * scale);
    ctx.fill();

    // Floating Heritage Seal / Lotus Beacon above plinth
    const orbY = topY - 12 * scale + pulse;
    const orbR = 22 * scale;
    ctx.fillStyle = entity.completed
      ? '#1E9E5A'
      : entity.locked
        ? '#64748B'
        : isFocused || entity.highlighted
          ? '#F5B82E'
          : entity.accentColor;
    ctx.beginPath();
    ctx.arc(cx, orbY, orbR, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(2, 3 * scale);
    ctx.strokeStyle = '#FFFDF5';
    ctx.stroke();

    // Inner emblem glyph (checkmark or lotus star)
    ctx.fillStyle = '#FFFDF5';
    ctx.font = `bold ${Math.max(10, Math.round(18 * scale))}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(entity.completed ? '✓' : entity.locked ? '•' : '✦', cx, orbY + 1);

    ctx.restore();
    return { x: cx - pw * 0.65, y: orbY - orbR - 8, w: pw * 1.3, h: footY - (orbY - orbR) + 12 };
  }

  if (entity.kind === 'ARCHWAY' || entity.kind === 'PORTAL' || entity.kind === 'VEHICLE_STOP') {
    const gw = (entity.kind === 'ARCHWAY' ? 168 : 126) * scale;
    const gh = (entity.kind === 'ARCHWAY' ? 166 : 140) * scale;
    const topY = footY - gh;

    // Outer architectural frame / brick gate
    ctx.fillStyle = entity.kind === 'ARCHWAY' ? '#8C583F' : entity.accentColor;
    ctx.strokeStyle = isFocused || entity.highlighted ? '#F8CC65' : '#E7D4AF';
    ctx.lineWidth = Math.max(2, (isFocused ? 4 : 2.5) * scale);
    drawRoundedPanel(ctx, cx - gw / 2, topY, gw, gh, 14 * scale);
    ctx.fill();
    ctx.stroke();

    // Inner arched or framed photo portal opening
    const innerW = gw * 0.72;
    const innerH = gh * 0.76;
    const innerX = cx - innerW / 2;
    const innerY = footY - innerH;
    ctx.save();
    ctx.beginPath();
    if (entity.kind === 'ARCHWAY') {
      ctx.moveTo(innerX, footY);
      ctx.lineTo(innerX, innerY + innerW * 0.42);
      ctx.arc(cx, innerY + innerW * 0.42, innerW / 2, Math.PI, 0);
      ctx.lineTo(innerX + innerW, footY);
      ctx.closePath();
    } else {
      ctx.roundRect(innerX, innerY, innerW, innerH, [10 * scale, 10 * scale, 2 * scale, 2 * scale]);
    }
    ctx.clip();

    const photo = getCachedImage(entity.photoUrl);
    if (photo) {
      ctx.drawImage(photo, innerX, innerY, innerW, innerH);
      // Warm sunlit destination glow
      ctx.fillStyle = 'rgba(255, 244, 214, 0.14)';
      ctx.fillRect(innerX, innerY, innerW, innerH);
    } else {
      const tunnelGrad = ctx.createLinearGradient(cx, innerY, cx, footY);
      tunnelGrad.addColorStop(0, '#2B2118');
      tunnelGrad.addColorStop(0.6, '#5A412C');
      tunnelGrad.addColorStop(1, '#F6E6C2');
      ctx.fillStyle = tunnelGrad;
      ctx.fillRect(innerX, innerY, innerW, innerH);
    }
    ctx.restore();

    // Signboard header above gateway
    ctx.fillStyle = '#164E3F';
    drawRoundedPanel(ctx, cx - gw * 0.48, topY + 6 * scale, gw * 0.96, 22 * scale, 6 * scale);
    ctx.fill();
    ctx.fillStyle = '#F8CC65';
    ctx.font = `700 ${Math.max(9, Math.round(11.5 * scale))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const shortTitle = entity.label.length > 26 ? `${entity.label.slice(0, 24)}…` : entity.label;
    ctx.fillText(shortTitle, cx, topY + 17 * scale);

    ctx.restore();
    return { x: cx - gw / 2, y: topY, w: gw, h: gh };
  }

  // KIOSK or EXHIBIT: Hand-painted wooden heritage stall / framed exhibit with real photo inset
  const kw = 132 * scale;
  const kh = 118 * scale;
  const topY = footY - kh;

  // Stall body
  ctx.fillStyle = '#FFF9EC';
  ctx.strokeStyle = isFocused || entity.highlighted ? '#F5B82E' : '#8C6239';
  ctx.lineWidth = Math.max(1.8, (isFocused ? 3.6 : 2.2) * scale);
  drawRoundedPanel(ctx, cx - kw / 2, topY + 14 * scale, kw, kh - 14 * scale, 10 * scale);
  ctx.fill();
  ctx.stroke();

  // Traditional curved/striped awning top
  ctx.fillStyle = entity.accentColor;
  drawRoundedPanel(ctx, cx - kw * 0.54, topY, kw * 1.08, 22 * scale, 8 * scale);
  ctx.fill();
  ctx.strokeStyle = '#F8CC65';
  ctx.lineWidth = Math.max(1.2, 2 * scale);
  ctx.stroke();

  // Real verified V16.4 photo inset inside the stall window
  const imgX = cx - kw * 0.43;
  const imgY = topY + 26 * scale;
  const imgW = kw * 0.86;
  const imgH = kh - 46 * scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(imgX, imgY, imgW, imgH, 6 * scale);
  ctx.clip();
  const photo = getCachedImage(entity.photoUrl);
  if (photo) {
    ctx.drawImage(photo, imgX, imgY, imgW, imgH);
  } else {
    ctx.fillStyle = entity.secondaryColor ?? '#EFE4CC';
    ctx.fillRect(imgX, imgY, imgW, imgH);
  }
  ctx.restore();

  // Wooden counter ledge
  ctx.fillStyle = '#7C4A22';
  drawRoundedPanel(ctx, cx - kw * 0.52, footY - 16 * scale, kw * 1.04, 16 * scale, 4 * scale);
  ctx.fill();

  ctx.restore();
  return { x: cx - kw * 0.54, y: topY, w: kw * 1.08, h: kh };
}

/**
 * Draws the dynamic Cửa Ngăn brick archway foreground occlusion mask when the student
 * approaches the gate — frames left, right, and upper vault edges cleanly as you walk through!
 */
function drawArchwayOcclusion2D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  closeness: number, // 0..1 as player gets close to archway
  brickColor: string,
  trimColor: string,
): void {
  if (closeness <= 0.04) return;
  const jambW = Math.min(w * 0.24, w * 0.06 + closeness * w * 0.16);
  const archTopH = Math.min(h * 0.24, h * 0.05 + closeness * h * 0.17);

  ctx.save();
  ctx.globalAlpha = Math.min(0.95, 0.28 + closeness * 0.67);

  // Left & Right ancient brick piers
  const pierGradL = ctx.createLinearGradient(0, 0, jambW, 0);
  pierGradL.addColorStop(0, '#4E2C1D');
  pierGradL.addColorStop(1, brickColor);
  ctx.fillStyle = pierGradL;
  ctx.fillRect(0, 0, jambW, h);

  const pierGradR = ctx.createLinearGradient(w - jambW, 0, w, 0);
  pierGradR.addColorStop(0, brickColor);
  pierGradR.addColorStop(1, '#4E2C1D');
  ctx.fillStyle = pierGradR;
  ctx.fillRect(w - jambW, 0, jambW, h);

  // Curved top vaulted arch spanning the viewport
  ctx.fillStyle = brickColor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, archTopH + 56);
  ctx.quadraticCurveTo(w * 0.5, archTopH - 36, 0, archTopH + 56);
  ctx.closePath();
  ctx.fill();

  // Lime-mortar stone trim rim along the arch curve
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(jambW, h);
  ctx.lineTo(jambW, archTopH + 56);
  ctx.quadraticCurveTo(w * 0.5, archTopH - 34, w - jambW, archTopH + 56);
  ctx.lineTo(w - jambW, h);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the First-Person Student Hand Overlay (Passport booklet, Water Bottle, Drinking animation, or Entry Ticket).
 */
function drawFirstPersonHandOverlay2D(
  ctx: CanvasRenderingContext2D,
  item: FirstPersonHandItem,
  w: number,
  h: number,
  nowMs: number,
): void {
  if (item === 'NONE') return;
  const bob = Math.sin(nowMs * 0.005) * 4;

  ctx.save();

  if (item === 'PASSPORT') {
    const cx = w * 0.78;
    const cy = h - 118 + bob;
    // FPT Orange sleeve & forearm
    ctx.fillStyle = '#F26F1D';
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + 34, h + 20);
    ctx.lineTo(cx + 12, cy + 44);
    ctx.lineTo(cx + 68, cy + 56);
    ctx.lineTo(cx + 96, h + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Open crimson & gold Heritage Passport booklet
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#7C1D1B';
    ctx.strokeStyle = '#F5C451';
    ctx.lineWidth = 3;
    drawRoundedPanel(ctx, -64, -46, 128, 92, 10);
    ctx.fill();
    ctx.stroke();

    // Inner parchment spread
    ctx.fillStyle = '#FFF9EC';
    drawRoundedPanel(ctx, -56, -38, 52, 76, 4);
    ctx.fill();
    drawRoundedPanel(ctx, 4, -38, 52, 76, 4);
    ctx.fill();

    // Gold crest & stamp ink marks
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.arc(-30, -8, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9C2824';
    ctx.beginPath();
    ctx.arc(30, 6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#164E3F';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HỘ CHIẾU', -30, 22);
    ctx.fillText('DI SẢN', 30, -14);
    ctx.restore();

    // Hand thumb gripping booklet edge
    ctx.fillStyle = '#F7CFAF';
    ctx.strokeStyle = '#8C5A3C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx + 42, cy + 36, 18, 12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item === 'WATER_BOTTLE' || item === 'DRINKING_WATER') {
    const drinking = item === 'DRINKING_WATER';
    const sipWave = drinking ? (Math.sin(nowMs * 0.008) * 0.5 + 0.5) : 0;
    const cx = w * (drinking ? 0.62 - sipWave * 0.07 : 0.8);
    const cy = h - (drinking ? 156 + sipWave * 68 : 112) + bob;
    const tilt = drinking ? -0.45 - sipWave * 0.45 : -0.14;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    // Chilled clear water bottle
    const botGrad = ctx.createLinearGradient(-18, -48, 18, 48);
    botGrad.addColorStop(0, 'rgba(186, 230, 253, 0.92)');
    botGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.86)');
    botGrad.addColorStop(1, 'rgba(14, 116, 144, 0.92)');
    ctx.fillStyle = botGrad;
    ctx.strokeStyle = '#075985';
    ctx.lineWidth = 2.4;
    drawRoundedPanel(ctx, -20, -34, 40, 86, 12);
    ctx.fill();
    ctx.stroke();

    // Bottle neck & blue cap
    ctx.fillStyle = '#E0F2FE';
    drawRoundedPanel(ctx, -10, -52, 20, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0284C7';
    drawRoundedPanel(ctx, -12, -60, 24, 10, 3);
    ctx.fill();

    // Hue Lotus water label
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(-19, -4, 38, 22);
    ctx.fillStyle = '#0369A1';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HUẾ', 0, 10);

    // Hand wrapping the bottle
    ctx.fillStyle = '#F7CFAF';
    ctx.strokeStyle = '#8C5A3C';
    ctx.lineWidth = 2;
    drawRoundedPanel(ctx, -24, 16, 48, 28, 11);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Refreshing sparkle droplets while drinking!
    if (drinking) {
      ctx.fillStyle = '#BAE6FD';
      for (let i = 0; i < 4; i += 1) {
        const sx = cx - 44 - i * 16;
        const sy = cy - 40 + Math.sin(nowMs * 0.012 + i * 1.4) * 14;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5 + (i % 2) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (item === 'TICKET') {
    const cx = w * 0.79;
    const cy = h - 104 + bob;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 2.6;
    drawRoundedPanel(ctx, -64, -30, 128, 60, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9C2824';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VÉ THAM QUAN', 0, -6);
    ctx.fillStyle = '#164E3F';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('ĐẠI NỘI HUẾ', 0, 12);
    ctx.restore();
  }

  ctx.restore();
}

export function LayeredFirstPerson2DViewport({
  scene,
  handItem = 'NONE',
  controlsDisabled = false,
  reducedMotion = false,
  audioMuted = true,
  onToggleAudio,
  onInteractEntity,
  onPortalWalkThrough,
  topRightSlot,
  bottomLeftSlot,
  objectiveOverride,
  testId = 'v21-first-person-viewport',
}: LayeredFirstPerson2DViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const cameraRef = useRef<FirstPersonCamera2D>(
    new FirstPersonCamera2D({
      x: scene.defaultSpawn.x,
      y: scene.defaultSpawn.y,
      yawRad: scene.defaultSpawn.yawRad,
      reducedMotion,
    }),
  );
  const sceneRef = useRef(scene);
  sceneRef.current = scene;

  const handItemRef = useRef<FirstPersonHandItem>(handItem);
  handItemRef.current = handItem;
  const controlsDisabledRef = useRef(controlsDisabled);
  controlsDisabledRef.current = controlsDisabled;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const callbacksRef = useRef({ onInteractEntity, onPortalWalkThrough });
  callbacksRef.current = { onInteractEntity, onPortalWalkThrough };

  const keysRef = useRef<Set<string>>(new Set());
  const touchMoveRef = useRef<{ forward: number; turn: number }>({ forward: 0, turn: 0 });
  const dragRef = useRef<{ active: boolean; lastX: number; movedPx: number }>({
    active: false,
    lastX: 0,
    movedPx: 0,
  });
  const hitboxesRef = useRef<ProjectedHitbox[]>([]);
  const lastPortalTriggerRef = useRef<string | null>(null);

  // Settings modal state (accessible via Esc / P or top-right button)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bobEnabled, setBobEnabled] = useState(!reducedMotion);
  const [lookSensitivity, setLookSensitivity] = useState(1.0);
  const [minimapOpen, setMinimapOpen] = useState(true);

  const settingsOpenRef = useRef(settingsOpen);
  settingsOpenRef.current = settingsOpen;
  const lookSensitivityRef = useRef(lookSensitivity);
  lookSensitivityRef.current = lookSensitivity;

  // Throttled HUD snapshot (NEVER updates at 60Hz!)
  const [hudState, setHudState] = useState<{
    headingLabel: string;
    playerX: number;
    playerY: number;
    yawRad: number;
    nearestEntity: FirstPersonWorldEntity | null;
  }>({
    headingLabel: formatCompassHeading(scene.defaultSpawn.yawRad),
    playerX: scene.defaultSpawn.x,
    playerY: scene.defaultSpawn.y,
    yawRad: scene.defaultSpawn.yawRad,
    nearestEntity: null,
  });

  // Reset camera pose whenever sceneId changes
  useEffect(() => {
    preloadSceneImages(scene);
    cameraRef.current.setPose(scene.defaultSpawn.x, scene.defaultSpawn.y, scene.defaultSpawn.yawRad);
    lastPortalTriggerRef.current = null;
    keysRef.current.clear();
    setHudState({
      headingLabel: formatCompassHeading(scene.defaultSpawn.yawRad),
      playerX: scene.defaultSpawn.x,
      playerY: scene.defaultSpawn.y,
      yawRad: scene.defaultSpawn.yawRad,
      nearestEntity: null,
    });
  }, [scene.sceneId]);

  useEffect(() => {
    cameraRef.current.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    cameraRef.current.setBobEnabled(bobEnabled);
  }, [bobEnabled]);

  const computeNearestEntity = useCallback(
    (eyeX: number, eyeY: number, yawRad: number): FirstPersonWorldEntity | null => {
      let best: FirstPersonWorldEntity | null = null;
      let bestScore = Infinity;
      const cos = Math.cos(yawRad);
      const sin = Math.sin(yawRad);

      for (const e of sceneRef.current.entities) {
        if (e.interactionRadius <= 0) continue;
        const dx = e.x - eyeX;
        const dy = e.y - eyeY;
        const dist = Math.hypot(dx, dy);
        if (dist > e.interactionRadius) continue;
        const forward = dx * cos + dy * sin;
        if (forward < -4) continue; // Ignore objects strictly behind player unless touching
        const score = dist - (forward > 0 ? 4 : 0);
        if (score < bestScore) {
          bestScore = score;
          best = e;
        }
      }
      return best;
    },
    [],
  );

  // Unified keyboard listener (WASD / Arrows / Q-E turn / E-Enter interact / Esc settings)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Escape') {
        if (settingsOpenRef.current) {
          setSettingsOpen(false);
          e.preventDefault();
        }
        return;
      }

      if (controlsDisabledRef.current || settingsOpenRef.current) return;

      const lower = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'q', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(lower)) {
        keysRef.current.add(lower);
        e.preventDefault();
        return;
      }

      if (lower === 'e' || e.key === 'Enter') {
        const st = cameraRef.current.getState();
        const nearest = computeNearestEntity(st.eyeX, st.eyeY, st.yawRad);
        if (nearest) {
          e.preventDefault();
          callbacksRef.current.onInteractEntity(nearest);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const clearAll = () => {
      keysRef.current.clear();
      touchMoveRef.current = { forward: 0, turn: 0 };
      dragRef.current.active = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAll);
    document.addEventListener('visibilitychange', clearAll);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAll);
      document.removeEventListener('visibilitychange', clearAll);
    };
  }, [computeNearestEntity]);

  // Locked DPR-aware Canvas ResizeObserver
  const sizeRef = useRef({ cssW: 1280, cssH: 720, dpr: 1 });
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const cssW = Math.max(320, Math.round(rect.width));
      const cssH = Math.max(240, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      sizeRef.current = { cssW, cssH, dpr };
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Single 60 FPS requestAnimationFrame delta-time render + movement loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHudSyncTs = 0;

    const tick = (nowMs: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastTs) / 1000));
      lastTs = nowMs;

      const curScene = sceneRef.current;
      const cam = cameraRef.current;

      // 1. Apply continuous movement & turning when active
      if (!controlsDisabledRef.current && !settingsOpenRef.current) {
        const keys = keysRef.current;
        let forward = touchMoveRef.current.forward;
        let strafe = 0;
        let turn = touchMoveRef.current.turn;

        if (keys.has('w') || keys.has('arrowup')) forward += 1;
        if (keys.has('s') || keys.has('arrowdown')) forward -= 1;
        if (keys.has('a')) strafe -= 1;
        if (keys.has('d')) strafe += 1;
        if (keys.has('arrowleft') || keys.has('q')) turn -= 1;
        if (keys.has('arrowright')) turn += 1;

        if (Math.abs(turn) > 0.01) {
          cam.turn(turn * 1.55 * lookSensitivityRef.current * dtSec);
        }

        if (Math.abs(forward) > 0.01 || Math.abs(strafe) > 0.01) {
          const speedPctPerSec = 26;
          cam.moveLocal(forward * speedPctPerSec * dtSec, strafe * speedPctPerSec * 0.72 * dtSec, curScene.spatial, dtSec);
        } else {
          cam.decayBob(dtSec);
        }
      } else {
        cam.decayBob(dtSec);
      }

      const camState = cam.getState();

      // Check automatic archway walk-through portal trigger (e.g. walking straight through Cửa Ngăn!)
      if (curScene.archwayOcclusion && callbacksRef.current.onPortalWalkThrough && !controlsDisabledRef.current) {
        const arch = curScene.archwayOcclusion;
        const distArch = Math.hypot(camState.eyeX - arch.anchorX, camState.eyeY - arch.anchorY);
        if (distArch < 6.5 && lastPortalTriggerRef.current !== arch.portalId) {
          const archEntity = curScene.entities.find((e) => e.id === arch.portalId);
          if (archEntity) {
            lastPortalTriggerRef.current = arch.portalId;
            callbacksRef.current.onPortalWalkThrough(archEntity);
          }
        }
      }

      // 2. Render Multi-Layer 2D First-Person Frame
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const { cssW: w, cssH: h, dpr } = sizeRef.current;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const horizonY = h * 0.54 + camState.footstepBobPx * 0.65;

        // LAYER 1: Sunlit Sky / Atmosphere base fill (shown briefly while backdrop decodes)
        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, curScene.skyTopColor);
        skyGrad.addColorStop(0.55, curScene.skyBottomColor);
        skyGrad.addColorStop(1, curScene.floorNearColor);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);

        // LAYER 2: Full-Bleed Authentic 2D Panoramic Scene (100% viewport height, yaw pan + forward dolly zoom!)
        const bgImg = getCachedImage(curScene.backdropUrl);
        if (bgImg) {
          const panRatio = computePanoramaOffset(camState.yawRad);
          // Subtle forward dolly zoom (1.0 -> 1.15) as the student walks deeper into the scene
          const walkProgress = Math.max(0, Math.min(1, (86 - camState.eyeY) / 62));
          const dollyZoom = 1.04 + walkProgress * 0.14;
          const targetAspect = w / Math.max(240, h);
          const natW = bgImg.naturalWidth;
          const natH = bgImg.naturalHeight;

          // Cover-crop zoomed slightly so turning pans smoothly across the real architecture with ZERO stretch
          let sw = natW / dollyZoom;
          let sh = sw / targetAspect;
          if (sh > natH) {
            sh = natH / Math.min(1.12, dollyZoom);
            sw = Math.min(natW, sh * targetAspect);
          }
          const maxPanX = Math.max(0, natW - sw);
          const sx = maxPanX * panRatio;
          const bobShiftY = Math.max(-18, Math.min(18, camState.footstepBobPx * 1.4));
          const maxPanY = Math.max(0, natH - sh);
          const sy = Math.max(0, Math.min(maxPanY, maxPanY * 0.48 + bobShiftY));
          ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, w, h);
        }

        // LAYER 3: Subtle Cinematic Atmospheric Depth & Ground Contact Framing (preserves 100% of real artwork!)
        const topWash = ctx.createLinearGradient(0, 0, 0, h * 0.22);
        topWash.addColorStop(0, 'rgba(18, 34, 28, 0.22)');
        topWash.addColorStop(1, 'rgba(18, 34, 28, 0)');
        ctx.fillStyle = topWash;
        ctx.fillRect(0, 0, w, h * 0.22);

        const groundVignette = ctx.createLinearGradient(0, h * 0.64, 0, h);
        groundVignette.addColorStop(0, 'rgba(20, 28, 22, 0)');
        groundVignette.addColorStop(0.65, 'rgba(20, 28, 22, 0.16)');
        groundVignette.addColorStop(1, 'rgba(16, 24, 20, 0.38)');
        ctx.fillStyle = groundVignette;
        ctx.fillRect(0, h * 0.64, w, h * 0.36);

        // Subtle sunlit floating dust / golden ambiance motes for living 2D atmosphere
        if (!reducedMotionRef.current) {
          ctx.fillStyle = 'rgba(255, 246, 214, 0.28)';
          for (let m = 0; m < 10; m += 1) {
            const mx = ((m * 197 + nowMs * (0.012 + (m % 3) * 0.004)) % (w + 40)) - 20;
            const my = ((m * 113 + Math.sin(nowMs * 0.0011 + m) * 28) % (h * 0.72)) + h * 0.08;
            ctx.beginPath();
            ctx.arc(mx, my, 1.5 + (m % 2), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // LAYER 4: Depth-Sorted 2D Entities (Back-to-Front!)
        const nearest = computeNearestEntity(camState.eyeX, camState.eyeY, camState.yawRad);
        const projectedList = curScene.entities
          .map((entity) => {
            const proj = cam.projectWorldPoint({ x: entity.x, y: entity.y }, w, h);
            return { entity, proj };
          })
          .filter((item) => item.proj.inFront && item.proj.screenX > -160 && item.proj.screenX < w + 160)
          .sort((a, b) => b.proj.forwardDist - a.proj.forwardDist);

        const nextHitboxes: ProjectedHitbox[] = [];

        for (const { entity, proj } of projectedList) {
          const isFocused = nearest?.id === entity.id;
          // Foot baseline smoothly rises toward horizon as forwardDist increases
          const tDepth = Math.max(0.08, Math.min(1, 14 / Math.max(4, proj.forwardDist)));
          const footY = horizonY + Math.pow(tDepth, 0.85) * (h - horizonY - 46) + camState.footstepBobPx;
          const scale = Math.max(0.36, Math.min(1.42, proj.depthScale * 0.88));

          // Soft diegetic golden ground ring under interactive waypoints/NPCs
          if (entity.interactionRadius > 0) {
            const ringPulse = reducedMotionRef.current ? 1 : 0.92 + Math.sin(nowMs * 0.005 + entity.x) * 0.08;
            ctx.save();
            ctx.strokeStyle = isFocused || entity.highlighted ? 'rgba(248, 204, 101, 0.9)' : 'rgba(255, 250, 232, 0.45)';
            ctx.lineWidth = isFocused ? 2.6 : 1.6;
            ctx.beginPath();
            ctx.ellipse(proj.screenX, footY + 3 * scale, 42 * scale * ringPulse, 9 * scale * ringPulse, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          let box: { x: number; y: number; w: number; h: number };
          if (entity.kind === 'NPC' || entity.kind === 'QUEUE_NPC') {
            box = drawIllustratedNpc2D(ctx, entity, proj.screenX, footY, scale, nowMs, reducedMotionRef.current);
          } else {
            box = drawWorldProp2D(
              ctx,
              entity,
              proj.screenX,
              footY,
              scale,
              nowMs,
              isFocused,
              reducedMotionRef.current,
            );
          }

          // Clean floating nameplate above entity — strictly clamped inside viewport edges (zero clipping!)
          if (entity.interactionRadius > 0 && proj.forwardDist < 72 && proj.screenX > 36 && proj.screenX < w - 36) {
            const labelText = entity.label;
            ctx.font = `700 ${Math.max(11, Math.min(13.5, Math.round(12.2 * Math.min(1.1, scale))))}px sans-serif`;
            const tw = ctx.measureText(labelText).width;
            const padX = 11;
            const badgeW = tw + padX * 2;
            const badgeH = 26;
            const bx = Math.max(14, Math.min(w - badgeW - 14, proj.screenX - badgeW / 2));
            const by = Math.max(76, Math.min(h - 92, box.y - badgeH - 8));

            ctx.fillStyle = isFocused
              ? '#164E3F'
              : entity.highlighted
                ? '#FEF3C7'
                : 'rgba(255, 252, 244, 0.95)';
            ctx.strokeStyle = isFocused || entity.highlighted ? '#F5B82E' : '#C8B084';
            ctx.lineWidth = isFocused ? 2.2 : 1.5;
            drawRoundedPanel(ctx, bx, by, badgeW, badgeH, 9);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isFocused ? '#FFFDF5' : '#1B332B';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(labelText, bx + badgeW / 2, by + badgeH / 2 + 0.5);
          }

          if (entity.interactionRadius > 0) {
            nextHitboxes.push({
              entity,
              x: box.x,
              y: box.y,
              w: box.w,
              h: box.h,
              dist: proj.forwardDist,
            });
          }
        }
        hitboxesRef.current = nextHitboxes;

        // LAYER 5: Dynamic Foreground Archway Occlusion (e.g. Cửa Ngăn brick vault framing!)
        if (curScene.archwayOcclusion) {
          const arch = curScene.archwayOcclusion;
          const dist = Math.hypot(camState.eyeX - arch.anchorX, camState.eyeY - arch.anchorY);
          const closeness = Math.max(0, Math.min(1, 1 - (dist - 8) / 34));
          drawArchwayOcclusion2D(ctx, w, h, closeness, arch.brickColor, arch.trimColor);
        }

        // LAYER 6: First-Person Foreground Hand Overlay (Passport / Water Bottle / Drinking / Ticket)
        drawFirstPersonHandOverlay2D(ctx, handItemRef.current, w, h, nowMs);

        ctx.restore();

        // Throttled HUD sync (~8 Hz or when nearest interactable changes)
        if (nowMs - lastHudSyncTs > 120) {
          lastHudSyncTs = nowMs;
          const headingLabel = formatCompassHeading(camState.yawRad);
          setHudState((prev) => {
            if (
              prev.headingLabel === headingLabel &&
              prev.nearestEntity?.id === nearest?.id &&
              Math.abs(prev.playerX - camState.eyeX) < 0.8 &&
              Math.abs(prev.playerY - camState.eyeY) < 0.8 &&
              Math.abs(prev.yawRad - camState.yawRad) < 0.06
            ) {
              return prev;
            }
            return {
              headingLabel,
              playerX: camState.eyeX,
              playerY: camState.eyeY,
              yawRad: camState.yawRad,
              nearestEntity: nearest,
            };
          });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [computeNearestEntity]);

  // Pointer drag look + click-to-interact directly on projected 2D props/NPCs
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (controlsDisabled || settingsOpen) return;
    dragRef.current = { active: true, lastX: e.clientX, movedPx: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active || controlsDisabled || settingsOpen) return;
    const dx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    dragRef.current.movedPx += Math.abs(dx);
    cameraRef.current.turn(dx * 0.0042 * lookSensitivity);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const moved = dragRef.current.movedPx;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    // If tap/click (not drag), check front-to-back entity hitboxes
    if (moved < 8 && canvasRef.current && !controlsDisabled && !settingsOpen) {
      const rect = canvasRef.current.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const boxes = [...hitboxesRef.current].reverse(); // Closest first
      for (const box of boxes) {
        if (px >= box.x - 16 && px <= box.x + box.w + 16 && py >= box.y - 34 && py <= box.y + box.h + 12) {
          // Smoothly face & interact with clicked entity!
          onInteractEntity(box.entity);
          return;
        }
      }
    }
  };

  const objectiveLine = objectiveOverride || scene.objectiveHint;
  const activeFocused = hudState.nearestEntity;

  // Quick interactive list for minimap
  const minimapEntities = useMemo(
    () => scene.entities.filter((e) => e.interactionRadius > 0),
    [scene.entities],
  );

  return (
    <div
      ref={containerRef}
      data-testid={testId}
      data-scene-id={scene.sceneId}
      data-camera-mode="FIRST_PERSON_2D"
      className="relative h-full w-full overflow-hidden bg-[#1D3B32] select-none"
    >
      {/* Full-Bleed Locked 2D First-Person Exploration Canvas */}
      <canvas
        ref={canvasRef}
        data-testid={`${testId}-canvas`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="block h-full w-full cursor-grab active:cursor-grabbing touch-none"
      />

      {/* ==================== FIXED PERIMETER HERITAGE HUD (>= 85% UNOBSTRUCTED CENTER) ==================== */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
        {/* TOP ROW: Compact Location & Compass (Left) | Actions + Minimap + Settings (Right) */}
        <div className="flex items-start justify-between gap-3">
          {/* Top-Left Plaque (Compact <= 340px width so NEVER collides at 1024px / 1366px!) */}
          <div className="pointer-events-auto max-w-[320px] rounded-2xl border-2 border-[#D5A64A] bg-[#FFFDF8]/95 px-3.5 py-2.5 text-[#1B332B] shadow-lg sm:max-w-[360px]">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-black text-[#164E3F] sm:text-sm">
                  {scene.title}
                </p>
                <p className="truncate text-[11px] font-semibold text-[#5E7068]">
                  {scene.subtitle}
                </p>
              </div>
              <span
                title="La bàn hướng nhìn"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D5C39E] bg-[#F5EFE0] px-2 py-1 text-[11px] font-black text-[#164E3F] tabular-nums"
              >
                <Compass className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                <span>{hudState.headingLabel}</span>
              </span>
            </div>
            <p className="mt-1.5 border-t border-[#EAE0CA] pt-1.5 text-[11px] leading-snug font-medium text-[#2A4239]">
              <span className="font-extrabold text-[#B45309]">Mục tiêu: </span>
              {objectiveLine}
            </p>
          </div>

          {/* Top-Right Perimeter Cluster */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {topRightSlot}

              {onToggleAudio && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleAudio();
                  }}
                  aria-label={audioMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#D5A64A] bg-[#FFFDF8]/95 text-[#164E3F] shadow-sm hover:bg-[#F5ECD6]"
                >
                  {audioMuted ? <VolumeX className="h-4 w-4 text-[#9C2824]" /> : <Volume2 className="h-4 w-4" />}
                </button>
              )}

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMinimapOpen((v) => !v);
                }}
                aria-label={minimapOpen ? 'Thu gọn bản đồ nhỏ' : 'Mở bản đồ nhỏ'}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#D5A64A] bg-[#FFFDF8]/95 text-[#164E3F] shadow-sm hover:bg-[#F5ECD6]"
              >
                <MapIcon className="h-4 w-4" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-testid={`${testId}-settings-btn`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setSettingsOpen(true);
                }}
                aria-label="Cài đặt góc nhìn"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#D5A64A] bg-[#FFFDF8]/95 text-[#164E3F] shadow-sm hover:bg-[#F5ECD6]"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>

            {/* Compact Live Spatial Minimap (shows walkable zone, obstacles, pins & player FOV cone!) */}
            {minimapOpen && (
              <div
                data-testid={`${testId}-minimap`}
                className="w-[144px] rounded-2xl border-2 border-[#D5A64A] bg-[#FFFDF8]/95 p-1.5 shadow-lg"
              >
                <svg
                  viewBox="0 0 100 100"
                  className="block h-[96px] w-full rounded-xl bg-[#E8F1EB]"
                  role="img"
                  aria-label="Bản đồ nhỏ vị trí hiện tại"
                >
                  {/* Walkable polygons */}
                  {scene.spatial.walkablePolygons.map((poly, i) => (
                    <polygon
                      key={`w-${i}`}
                      points={poly.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="#FDF6E5"
                      stroke="#C5B084"
                      strokeWidth="1.2"
                    />
                  ))}
                  {/* Obstacle polygons */}
                  {scene.spatial.collisionPolygons.map((poly, i) => (
                    <polygon
                      key={`o-${i}`}
                      points={poly.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="#D6C4A4"
                      stroke="#9C8462"
                      strokeWidth="1"
                    />
                  ))}
                  {/* Entity dots */}
                  {minimapEntities.map((e) => (
                    <circle
                      key={e.id}
                      cx={e.x}
                      cy={e.y}
                      r={e.highlighted ? 4.2 : 3.2}
                      fill={e.completed ? '#1E9E5A' : e.accentColor}
                      stroke="#FFFDF5"
                      strokeWidth="1"
                    />
                  ))}
                  {/* Player view cone */}
                  <path
                    d={`M ${hudState.playerX} ${hudState.playerY} L ${hudState.playerX + Math.cos(hudState.yawRad - 0.42) * 18} ${hudState.playerY + Math.sin(hudState.yawRad - 0.42) * 18} L ${hudState.playerX + Math.cos(hudState.yawRad + 0.42) * 18} ${hudState.playerY + Math.sin(hudState.yawRad + 0.42) * 18} Z`}
                    fill="rgba(242, 111, 29, 0.28)"
                  />
                  {/* Player marker */}
                  <circle
                    cx={hudState.playerX}
                    cy={hudState.playerY}
                    r="4"
                    fill="#F26F1D"
                    stroke="#FFFDF5"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM AREA: Proximity Interaction Prompt + Quick Slot + Touch/Keyboard Hint */}
        <div className="flex flex-col items-center gap-2">
          {/* Context-Sensitive Proximity [E] Interaction Prompt */}
          {activeFocused && !controlsDisabled && (
            <button
              type="button"
              data-testid={`${testId}-interact-btn`}
              onClick={() => onInteractEntity(activeFocused)}
              className="pointer-events-auto inline-flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-[#F8CC65] bg-[#164E3F]/95 px-5 py-2.5 text-sm font-extrabold text-[#FFFDF5] shadow-xl transition hover:scale-[1.02] hover:bg-[#1E6350]"
            >
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#F8CC65] px-1.5 text-xs font-black text-[#16382E]">
                E
              </span>
              <Hand className="h-4 w-4 text-[#F8CC65]" aria-hidden="true" />
              <span>{activeFocused.actionLabel || activeFocused.label}</span>
            </button>
          )}

          {/* Bottom Bar: Left Quick Slot | Center Control Hint | Right Touch Pad (Tablet/Compact) */}
          <div className="flex w-full items-end justify-between gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {bottomLeftSlot}
            </div>

            <div className="hidden rounded-xl bg-[#132C24]/82 px-3.5 py-1.5 text-[11px] font-semibold text-[#F4ECDC] md:block">
              WASD / Mũi tên Di chuyển · Kéo chuột Xoay góc nhìn · Chạm vật thể hoặc nhấn [E] Tương tác
            </div>

            {/* Compact On-Screen Controls for Landscape Tablet (1024x768) & Touch */}
            <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-[#D5A64A]/80 bg-[#132C24]/86 p-1 text-xs font-black text-[#FFFDF5] lg:hidden">
              <button
                type="button"
                aria-label="Xoay trái"
                onPointerDown={() => { touchMoveRef.current.turn = -1; }}
                onPointerUp={() => { touchMoveRef.current.turn = 0; }}
                onPointerLeave={() => { touchMoveRef.current.turn = 0; }}
                className="h-9 w-9 cursor-pointer rounded-xl bg-[#1E5646] active:bg-[#F26F1D]"
              >
                ↺
              </button>
              <button
                type="button"
                aria-label="Đi tới"
                onPointerDown={() => { touchMoveRef.current.forward = 1; }}
                onPointerUp={() => { touchMoveRef.current.forward = 0; }}
                onPointerLeave={() => { touchMoveRef.current.forward = 0; }}
                className="h-9 w-9 cursor-pointer rounded-xl bg-[#F26F1D] active:bg-[#D95B0E]"
              >
                ↑
              </button>
              <button
                type="button"
                aria-label="Đi lùi"
                onPointerDown={() => { touchMoveRef.current.forward = -1; }}
                onPointerUp={() => { touchMoveRef.current.forward = 0; }}
                onPointerLeave={() => { touchMoveRef.current.forward = 0; }}
                className="h-9 w-9 cursor-pointer rounded-xl bg-[#1E5646] active:bg-[#F26F1D]"
              >
                ↓
              </button>
              <button
                type="button"
                aria-label="Xoay phải"
                onPointerDown={() => { touchMoveRef.current.turn = 1; }}
                onPointerUp={() => { touchMoveRef.current.turn = 0; }}
                onPointerLeave={() => { touchMoveRef.current.turn = 0; }}
                className="h-9 w-9 cursor-pointer rounded-xl bg-[#1E5646] active:bg-[#F26F1D]"
              >
                ↻
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== CAMERA & MOTION SETTINGS MODAL ==================== */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cài đặt điều khiển góc nhìn thứ nhất"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1E18]/65 p-4"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border-2 border-[#D5A64A] bg-[#FFFDF8] p-5 text-[#1B332B] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE0CA] pb-3">
              <h2 className="font-display text-lg font-black text-[#164E3F]">
                Cài đặt góc nhìn 2D
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Đóng cài đặt"
                className="cursor-pointer rounded-xl p-1.5 text-[#5E4E37] hover:bg-[#F0E6CE]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="font-bold">Nhịp bước chân nhẹ khi đi bộ</span>
                <input
                  type="checkbox"
                  checked={bobEnabled}
                  onChange={(e) => setBobEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#164E3F]"
                />
              </label>

              <div>
                <div className="mb-1 flex justify-between font-bold">
                  <span>Độ nhạy xoay góc nhìn</span>
                  <span className="tabular-nums text-[#B45309]">{lookSensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.8}
                  step={0.1}
                  value={lookSensitivity}
                  onChange={(e) => setLookSensitivity(Number(e.target.value))}
                  className="w-full accent-[#164E3F]"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="font-bold">Hiển thị bản đồ nhỏ (Minimap)</span>
                <input
                  type="checkbox"
                  checked={minimapOpen}
                  onChange={(e) => setMinimapOpen(e.target.checked)}
                  className="h-4 w-4 accent-[#164E3F]"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="cursor-pointer rounded-xl bg-[#164E3F] px-5 py-2 text-xs font-extrabold text-[#FFFDF5] hover:bg-[#1E6350]"
              >
                Quay lại khám phá
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
