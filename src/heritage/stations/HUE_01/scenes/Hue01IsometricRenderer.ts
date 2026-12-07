import type { CharacterConfigModel } from '../../../../features/character';
import { getCachedHue01Image, HUE01_ASSETS } from '../station.assets';
import {
  evaluateNpcPositionAtTime,
  HUE01_LIVING_NPCS,
  HUE01_ZONES,
  type Hue01NpcSpec,
  type Hue01ZoneAnchor,
  type WorldPoint,
} from '../station.navigation';

/**
 * Phase 10 §07–§13: 2.5D Hand-Painted Orthographic Isometric Renderer for Station 01 (`HUE-01`).
 *
 * - True orthographic isometric projection + inverse click unprojection.
 * - Multi-layer architecture (Ground, Footpaths, Shadows, Depth-Sorted Monument/Workstations/
 *   Vegetation/Player/Archaeologist/Living NPCs, Interaction Prompts, Ambient Sunbeams).
 * - Pre-feathers `phu_dien_tower_iso.jpg` onto an offscreen canvas once so the tower merges
 *   organically into the warm coastal sand mound with ZERO rectangular box borders.
 * - Zero `backdrop-blur` or full-res per-frame tiling loops for silky-smooth rendering.
 */

export interface Hue01RenderState {
  width: number;
  height: number;
  elapsedSec: number;
  reducedMotion: boolean;
  camera: {
    x: number;
    y: number;
    zoom: number;
  };
  player: {
    x: number;
    y: number;
    facingX: number;
    facingY: number;
    isWalking: boolean;
    config: CharacterConfigModel;
  };
  pathPreview: readonly WorldPoint[];
  completedMissions: ReadonlySet<string>;
  activeZoneId: string | null;
  hoveredZoneId: string | null;
  clickRipple: { x: number; y: number; startedAt: number } | null;
}

const ISO_TILE_W = 19;
const ISO_TILE_H = 10.5;

export function projectHue01Iso(
  wx: number,
  wy: number,
  wz: number,
  camera: { x: number; y: number; zoom: number },
  viewportW: number,
  viewportH: number,
): { sx: number; sy: number } {
  const dx = wx - camera.x;
  const dy = wy - camera.y;
  const isoX = (dx - dy) * ISO_TILE_W * 0.5 * camera.zoom;
  const isoY = ((dx + dy) * ISO_TILE_H * 0.5 - wz * 9.5) * camera.zoom;
  return {
    sx: viewportW * 0.5 + isoX,
    sy: viewportH * 0.54 + isoY,
  };
}

export function unprojectHue01Iso(
  sx: number,
  sy: number,
  camera: { x: number; y: number; zoom: number },
  viewportW: number,
  viewportH: number,
): WorldPoint {
  const rx = (sx - viewportW * 0.5) / (ISO_TILE_W * 0.5 * camera.zoom);
  const ry = (sy - viewportH * 0.54) / (ISO_TILE_H * 0.5 * camera.zoom);
  return {
    x: camera.x + (rx + ry) * 0.5,
    y: camera.y + (ry - rx) * 0.5,
  };
}

// Pre-masked offscreen tower sprite cache (avoids per-frame pixel masking & hard rectangular edges)
let featheredTowerCanvas: HTMLCanvasElement | null = null;
let featheredTowerSource: HTMLImageElement | null = null;

function getFeatheredPhuDienTowerSprite(): HTMLCanvasElement | null {
  const img = getCachedHue01Image(HUE01_ASSETS.environments.phuDienTowerIso);
  if (!img) return null;
  if (featheredTowerCanvas && featheredTowerSource === img) {
    return featheredTowerCanvas;
  }
  const w = 520;
  const h = 390;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.drawImage(img, 0, 0, w, h);

  // Tight soft elliptical vignette so pale edges vanish cleanly into warm coastal sand
  octx.globalCompositeOperation = 'destination-in';
  const grad = octx.createRadialGradient(w * 0.5, h * 0.54, w * 0.14, w * 0.5, h * 0.52, w * 0.43);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(0.54, 'rgba(0,0,0,0.95)');
  grad.addColorStop(0.78, 'rgba(0,0,0,0.34)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  octx.fillStyle = grad;
  octx.fillRect(0, 0, w, h);

  featheredTowerCanvas = off;
  featheredTowerSource = img;
  return off;
}

function getSkinColor(skinToneId: string): string {
  switch (skinToneId) {
    case 'SKIN_FAIR':
      return '#f6d6be';
    case 'SKIN_WARM_TAN':
      return '#dba67c';
    case 'SKIN_DEEP':
      return '#c18960';
    default:
      return '#ecc19f';
  }
}

function getHairColor(hairColorId: string): string {
  switch (hairColorId) {
    case 'HAIR_BROWN':
      return '#5c3c28';
    case 'HAIR_CHESTNUT':
      return '#7a452b';
    default:
      return '#221c18';
  }
}

function getOutfitPalette(outfitId: string): { top: string; trim: string; bottom: string } {
  if (outfitId.includes('AO_DAI') || outfitId.includes('HERITAGE')) {
    return { top: '#205d4e', trim: '#e0b354', bottom: '#f5efe0' };
  }
  if (outfitId.includes('EXPLORER') || outfitId.includes('KHAKI')) {
    return { top: '#c98a4a', trim: '#f5e4c2', bottom: '#4d463a' };
  }
  // Default FPT School Huế uniform palette (white polo with orange collar/cuffs + navy trousers)
  return { top: '#f4f4f6', trim: '#e66c24', bottom: '#273552' };
}

interface DepthSortableItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

/**
 * Draws a closed isometric polygon from world-space `(x, y)` coordinates.
 */
function traceIsoPolygon(
  ctx: CanvasRenderingContext2D,
  pts: readonly [number, number][],
  z: number,
  state: Hue01RenderState,
): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    const p = projectHue01Iso(x, y, z, state.camera, state.width, state.height);
    if (i === 0) ctx.moveTo(p.sx, p.sy);
    else ctx.lineTo(p.sx, p.sy);
  });
  ctx.closePath();
}

/**
 * Draws an isometric 3D extruded prism (tables, pit frames, stone pedestals, signboards).
 */
function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  baseZ: number,
  heightZ: number,
  colors: { top: string; left: string; right: string; stroke?: string },
  state: Hue01RenderState,
): void {
  const p = (x: number, y: number, z: number) =>
    projectHue01Iso(x, y, z, state.camera, state.width, state.height);

  const tNW = p(minX, minY, baseZ + heightZ);
  const tNE = p(maxX, minY, baseZ + heightZ);
  const tSE = p(maxX, maxY, baseZ + heightZ);
  const tSW = p(minX, maxY, baseZ + heightZ);
  const bNE = p(maxX, minY, baseZ);
  const bSE = p(maxX, maxY, baseZ);
  const bSW = p(minX, maxY, baseZ);

  // Left-facing front wall (South side: SW -> SE)
  ctx.fillStyle = colors.left;
  ctx.beginPath();
  ctx.moveTo(tSW.sx, tSW.sy);
  ctx.lineTo(tSE.sx, tSE.sy);
  ctx.lineTo(bSE.sx, bSE.sy);
  ctx.lineTo(bSW.sx, bSW.sy);
  ctx.closePath();
  ctx.fill();

  // Right-facing front wall (East side: NE -> SE)
  ctx.fillStyle = colors.right;
  ctx.beginPath();
  ctx.moveTo(tNE.sx, tNE.sy);
  ctx.lineTo(tSE.sx, tSE.sy);
  ctx.lineTo(bSE.sx, bSE.sy);
  ctx.lineTo(bNE.sx, bNE.sy);
  ctx.closePath();
  ctx.fill();

  // Top face
  ctx.fillStyle = colors.top;
  ctx.beginPath();
  ctx.moveTo(tNW.sx, tNW.sy);
  ctx.lineTo(tNE.sx, tNE.sy);
  ctx.lineTo(tSE.sx, tSE.sy);
  ctx.lineTo(tSW.sx, tSW.sy);
  ctx.closePath();
  ctx.fill();

  if (colors.stroke) {
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = Math.max(0.8, 1.1 * state.camera.zoom);
    ctx.stroke();
  }
}

/**
 * Draws an articulated hand-painted isometric character anchored accurately at their feet.
 * Keeps character height around 10–13% of viewport height (§11).
 */
function drawArticulatedCharacter(
  ctx: CanvasRenderingContext2D,
  params: {
    wx: number;
    wy: number;
    facingX: number;
    facingY: number;
    isWalking: boolean;
    label: string;
    sublabel?: string;
    isPlayer?: boolean;
    isGuide?: boolean;
    skinColor: string;
    hairColor: string;
    shirtColor: string;
    trimColor: string;
    pantsColor: string;
    hasHat?: boolean;
    hasBackpack?: boolean;
    hasNotebook?: boolean;
    gender?: 'MALE' | 'FEMALE';
  },
  state: Hue01RenderState,
): void {
  const foot = projectHue01Iso(params.wx, params.wy, 0, state.camera, state.width, state.height);
  const s = state.camera.zoom * 1.12;
  const t = state.elapsedSec;
  const stride = params.isWalking && !state.reducedMotion ? Math.sin(t * 10.5) : 0;
  const bob = params.isWalking && !state.reducedMotion ? Math.abs(Math.sin(t * 10.5)) * 2.5 * s : Math.sin(t * 2.2 + params.wx) * 0.7 * s;
  const flip = params.facingX - params.facingY < -0.15 ? -1 : 1;

  ctx.save();
  ctx.translate(foot.sx, foot.sy);

  // Grounded elliptical contact shadow
  ctx.fillStyle = 'rgba(62, 42, 24, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5 * s, 14 * s, 6.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle player / guide ground ring
  if (params.isPlayer) {
    ctx.strokeStyle = 'rgba(230, 118, 44, 0.75)';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * s, 18 * s, 8.2 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (params.isGuide) {
    ctx.strokeStyle = 'rgba(212, 164, 70, 0.85)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * s, 19 * s, 8.6 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(0, -bob);
  ctx.scale(flip, 1);

  // Legs with natural stride articulation
  const leftLegSwing = stride * 5 * s;
  const rightLegSwing = -stride * 5 * s;

  // Back leg
  ctx.strokeStyle = params.pantsColor;
  ctx.lineWidth = 5.4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3.2 * s, -22 * s);
  ctx.lineTo(-4 * s + rightLegSwing * 0.6, -4 * s);
  ctx.stroke();

  // Front leg
  ctx.beginPath();
  ctx.moveTo(3.2 * s, -22 * s);
  ctx.lineTo(4 * s + leftLegSwing * 0.6, -4 * s);
  ctx.stroke();

  // Shoes
  ctx.fillStyle = params.isPlayer ? '#f3f1ec' : '#5e432c';
  ctx.beginPath();
  ctx.ellipse(-3.5 * s + rightLegSwing * 0.6, -2.5 * s, 4.4 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(4.4 * s + leftLegSwing * 0.6, -2.5 * s, 4.4 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional Backpack (player orange explorer pack)
  if (params.hasBackpack) {
    ctx.fillStyle = '#df6a26';
    ctx.strokeStyle = '#6c3416';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.roundRect(-12.5 * s, -44 * s, 9 * s, 18 * s, 4 * s);
    ctx.fill();
    ctx.stroke();
  }

  // Torso (tapered shirt/vest)
  ctx.fillStyle = params.shirtColor;
  ctx.strokeStyle = '#473628';
  ctx.lineWidth = 1.15 * s;
  ctx.beginPath();
  ctx.roundRect(-8.8 * s, -46 * s, 17.6 * s, 24.5 * s, 6 * s);
  ctx.fill();
  ctx.stroke();

  // Collar / trim detail
  ctx.fillStyle = params.trimColor;
  ctx.beginPath();
  ctx.roundRect(-6.5 * s, -46 * s, 13 * s, 4.5 * s, 2 * s);
  ctx.fill();

  // Archaeologist crossbody field strap / satchel
  if (params.isGuide) {
    ctx.strokeStyle = '#6d4727';
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(-7 * s, -44 * s);
    ctx.lineTo(7 * s, -25 * s);
    ctx.stroke();
  }

  // Arms
  const armSwing = -stride * 5.5 * s;
  ctx.strokeStyle = params.skinColor;
  ctx.lineWidth = 4.4 * s;
  ctx.beginPath();
  ctx.moveTo(7.5 * s, -41 * s);
  ctx.lineTo(10.5 * s + armSwing * 0.5, -26 * s);
  ctx.stroke();

  // Optional field notebook held in hand
  if (params.hasNotebook) {
    ctx.fillStyle = '#8b4a26';
    ctx.strokeStyle = '#f3e5c7';
    ctx.lineWidth = 1 * s;
    ctx.fillRect(8 * s, -30 * s, 7.5 * s, 9 * s);
    ctx.strokeRect(8 * s, -30 * s, 7.5 * s, 9 * s);
  }

  // Head
  ctx.fillStyle = params.skinColor;
  ctx.strokeStyle = '#5c4130';
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath();
  ctx.arc(0, -56 * s, 11 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair
  ctx.fillStyle = params.hairColor;
  ctx.beginPath();
  ctx.arc(0, -58.5 * s, 11.4 * s, Math.PI * 0.92, Math.PI * 2.08);
  ctx.closePath();
  ctx.fill();
  if (params.gender === 'FEMALE') {
    ctx.beginPath();
    ctx.ellipse(-9 * s, -54 * s, 4 * s, 8.5 * s, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blinking expressive eyes
  const blinkPhase = (t + params.wx * 0.3) % 4.6;
  const isBlinking = blinkPhase > 4.45;
  ctx.fillStyle = '#241a14';
  if (isBlinking) {
    ctx.fillRect(2 * s, -56 * s, 3 * s, 1 * s);
    ctx.fillRect(6.5 * s, -56 * s, 2.5 * s, 1 * s);
  } else {
    ctx.beginPath();
    ctx.arc(3.5 * s, -56 * s, 1.5 * s, 0, Math.PI * 2);
    ctx.arc(7.6 * s, -56 * s, 1.35 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gentle smile
  ctx.strokeStyle = '#7b4938';
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath();
  ctx.arc(5 * s, -52.5 * s, 2.8 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Optional wide-brim archaeologist sun hat
  if (params.hasHat) {
    ctx.fillStyle = '#c9a672';
    ctx.strokeStyle = '#6f502a';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.ellipse(0, -64.5 * s, 17.5 * s, 5.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -65.5 * s, 10 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Terracotta hat band
    ctx.strokeStyle = '#9c3424';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(-9.5 * s, -65 * s);
    ctx.lineTo(9.5 * s, -65 * s);
    ctx.stroke();
  }

  ctx.restore();

  // Crisp readable Vietnamese nameplate (unflipped)
  if (params.isPlayer || params.isGuide) {
    ctx.save();
    ctx.font = `800 ${Math.max(10, Math.round(11 * Math.min(1.15, state.camera.zoom)))}px "Be Vietnam Pro", system-ui, sans-serif`;
    const textW = ctx.measureText(params.label).width;
    const padX = 8;
    const boxW = textW + padX * 2;
    const boxH = 20;
    const labelY = foot.sy - (params.hasHat ? 88 : 78) * s;

    ctx.fillStyle = params.isGuide ? 'rgba(139, 44, 30, 0.92)' : 'rgba(22, 66, 54, 0.92)';
    ctx.strokeStyle = '#e5be67';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(foot.sx - boxW * 0.5, labelY, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff9eb';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(params.label, foot.sx, labelY + boxH * 0.5 + 0.5);
    ctx.restore();
  }
}

function drawHandPaintedTree(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  scale: number,
  variant: 'PALM' | 'BANYAN' | 'SHRUB',
  state: Hue01RenderState,
): void {
  const base = projectHue01Iso(wx, wy, 0, state.camera, state.width, state.height);
  const s = state.camera.zoom * scale;
  const sway = state.reducedMotion ? 0 : Math.sin(state.elapsedSec * 1.4 + wx * 0.25) * 2.2 * s;

  ctx.save();
  ctx.translate(base.sx, base.sy);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(65, 48, 28, 0.22)';
  ctx.beginPath();
  ctx.ellipse(4 * s, 2 * s, 22 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (variant === 'SHRUB') {
    const blobs = [
      { x: -9, y: -9, r: 10, c: '#5c844a' },
      { x: 7, y: -8, r: 9, c: '#6e9a54' },
      { x: 0, y: -14, r: 10.5, c: '#7fb061' },
    ];
    for (const b of blobs) {
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.arc(b.x * s, b.y * s, b.r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Curved painterly trunk
  ctx.strokeStyle = '#7c5a3c';
  ctx.lineWidth = (variant === 'PALM' ? 5.5 : 8) * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(3 * s, -26 * s, sway, -(variant === 'PALM' ? 58 : 44) * s);
  ctx.stroke();

  if (variant === 'PALM') {
    const topY = -58 * s;
    const fronds = [-2.5, -1.7, -0.8, 0.1, 0.9, 1.9, 2.7];
    for (const angle of fronds) {
      ctx.strokeStyle = angle > 0 ? '#5c8b47' : '#74a857';
      ctx.lineWidth = 4.2 * s;
      ctx.beginPath();
      ctx.moveTo(sway, topY);
      ctx.quadraticCurveTo(
        sway + Math.cos(angle) * 20 * s,
        topY + Math.sin(angle) * 8 * s - 8 * s,
        sway + Math.cos(angle) * 34 * s,
        topY + Math.sin(angle) * 14 * s + 9 * s,
      );
      ctx.stroke();
    }
  } else {
    const crown = [
      { x: -16, y: -44, r: 18, c: '#4c753f' },
      { x: 15, y: -42, r: 17, c: '#5a8849' },
      { x: -6, y: -58, r: 19, c: '#6e9f54' },
      { x: 9, y: -55, r: 16, c: '#86b565' },
    ];
    for (const c of crown) {
      ctx.fillStyle = c.c;
      ctx.beginPath();
      ctx.arc(sway + c.x * s, c.y * s, c.r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawZoneLabelPill(
  ctx: CanvasRenderingContext2D,
  zone: Hue01ZoneAnchor,
  completed: boolean,
  isNear: boolean,
  isHovered: boolean,
  state: Hue01RenderState,
): void {
  const labelX = zone.zoneId === 'ZONE_A' ? zone.center.x + 3.8 : zone.center.x;
  const labelZ = zone.zoneId === 'ZONE_F' ? 19.5 : zone.zoneId === 'ZONE_A' ? 9.2 : 7.5;
  const anchor = projectHue01Iso(
    labelX,
    zone.center.y,
    labelZ,
    state.camera,
    state.width,
    state.height,
  );
  const label = completed ? `✓ ${zone.shortLabel}` : zone.shortLabel;

  ctx.save();
  ctx.font = `800 11.5px "Be Vietnam Pro", system-ui, sans-serif`;
  const tw = ctx.measureText(label).width;
  const w = tw + 22;
  const h = 25;
  const x = anchor.sx - w * 0.5;
  const y = anchor.sy - h * 0.5;

  ctx.fillStyle = completed
    ? 'rgba(24, 92, 74, 0.94)'
    : isNear || isHovered
      ? 'rgba(154, 49, 32, 0.95)'
      : 'rgba(250, 243, 224, 0.94)';
  ctx.strokeStyle = completed ? '#a3e1c4' : '#d4a446';
  ctx.lineWidth = isNear || isHovered ? 2.2 : 1.5;

  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = completed || isNear || isHovered ? '#fff9ea' : '#2c241b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, anchor.sx, anchor.sy + 0.5);

  // Subtle subtitle classification tag for active/hovered zone
  if (isNear || isHovered) {
    ctx.font = `700 10px "Be Vietnam Pro", system-ui, sans-serif`;
    const sub = zone.classificationLabel;
    const sw = ctx.measureText(sub).width + 16;
    ctx.fillStyle = 'rgba(28, 43, 37, 0.92)';
    ctx.beginPath();
    ctx.roundRect(anchor.sx - sw * 0.5, y + h + 4, sw, 19, 6);
    ctx.fill();
    ctx.fillStyle = '#f5da94';
    ctx.fillText(sub, anchor.sx, y + h + 13.5);
  }
  ctx.restore();
}

export function renderHue01IsometricScene(
  ctx: CanvasRenderingContext2D,
  state: Hue01RenderState,
): void {
  const { width, height, camera } = state;

  // 1. Warm Sunlit Coastal Hue Sky & Atmospheric Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#d9ecdf');
  bgGrad.addColorStop(0.28, '#f4ebd4');
  bgGrad.addColorStop(1, '#e4cfa5');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Distant coastal sea strip beyond the northern edge of the isometric plateau
  const northCorner = projectHue01Iso(4, 4, 0, camera, width, height);
  const seaBandY = Math.max(0, northCorner.sy - 40);
  const seaGrad = ctx.createLinearGradient(0, Math.max(0, seaBandY - 90), 0, seaBandY + 45);
  seaGrad.addColorStop(0, 'rgba(130, 184, 204, 0.52)');
  seaGrad.addColorStop(0.7, 'rgba(167, 208, 214, 0.35)');
  seaGrad.addColorStop(1, 'rgba(244, 235, 212, 0)');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, Math.max(0, seaBandY - 90), width, 145);

  // 2. Isometric Island Plateau (Ground Layer + Layered Earth Cliff Edge)
  // Earth cutaway thickness along South & East edges
  drawIsoBox(
    ctx,
    4,
    96,
    4,
    96,
    -3.2,
    3.2,
    {
      top: '#ead9b1',
      left: '#b68957',
      right: '#9c7144',
      stroke: '#8a6239',
    },
    state,
  );

  // Soft painterly grassy meadow margins & coastal sandy dunes
  traceIsoPolygon(
    ctx,
    [
      [6, 6],
      [94, 6],
      [94, 94],
      [6, 94],
    ],
    0.05,
    state,
  );
  const groundGrad = ctx.createLinearGradient(0, height * 0.15, width, height * 0.85);
  groundGrad.addColorStop(0, '#ecdab0');
  groundGrad.addColorStop(0.45, '#e7d2a3');
  groundGrad.addColorStop(1, '#d8c594');
  ctx.fillStyle = groundGrad;
  ctx.fill();

  // Lush mossy grass patches along West, South, and East edges
  const grassPatches: ReadonlyArray<readonly [number, number][]> = [
    [
      [6, 6],
      [34, 6],
      [30, 26],
      [14, 30],
      [6, 25],
    ],
    [
      [68, 6],
      [94, 6],
      [94, 32],
      [74, 28],
    ],
    [
      [6, 56],
      [20, 56],
      [24, 94],
      [6, 94],
    ],
    [
      [76, 74],
      [94, 70],
      [94, 94],
      [70, 94],
    ],
  ];
  for (const patch of grassPatches) {
    traceIsoPolygon(ctx, patch, 0.08, state);
    ctx.fillStyle = 'rgba(131, 166, 97, 0.42)';
    ctx.fill();
  }

  // 3. Organic Flagstone & Sandy Footpaths connecting all 6 Zones (A ↔ B ↔ C ↔ D ↔ E ↔ F)
  const paths: ReadonlyArray<readonly [number, number][]> = [
    // Arrival A → Central Plaza C → Monument Observatory F
    [
      [24, 82],
      [34, 78],
      [52, 72],
      [53, 40],
      [47, 40],
      [46, 68],
      [28, 72],
    ],
    // Central Plaza → Zone B Excavation Pit
    [
      [47, 54],
      [28, 54],
      [24, 48],
      [29, 46],
      [48, 49],
    ],
    // Central Plaza → Zone D Restoration → Zone E Timeline
    [
      [52, 70],
      [69, 73],
      [70, 44],
      [52, 42],
      [52, 47],
      [64, 48],
      [64, 68],
    ],
  ];
  for (const path of paths) {
    traceIsoPolygon(ctx, path, 0.1, state);
    ctx.fillStyle = 'rgba(247, 236, 206, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(181, 146, 95, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Click-to-move A* path breadcrumbs & ripple feedback
  if (state.pathPreview.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(202, 108, 44, 0.65)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    state.pathPreview.forEach((pt, idx) => {
      const p = projectHue01Iso(pt.x, pt.y, 0.25, camera, width, height);
      if (idx === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    const dest = state.pathPreview[state.pathPreview.length - 1];
    const dp = projectHue01Iso(dest.x, dest.y, 0.25, camera, width, height);
    ctx.fillStyle = '#c85a28';
    ctx.beginPath();
    ctx.arc(dp.sx, dp.sy, 4.5 * camera.zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (state.clickRipple && !state.reducedMotion) {
    const age = state.elapsedSec - state.clickRipple.startedAt;
    if (age >= 0 && age < 0.75) {
      const rp = projectHue01Iso(state.clickRipple.x, state.clickRipple.y, 0.2, camera, width, height);
      ctx.save();
      ctx.strokeStyle = `rgba(209, 104, 38, ${Math.max(0, 1 - age / 0.75)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rp.sx, rp.sy, (8 + age * 28) * camera.zoom, (4 + age * 14) * camera.zoom, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Build Depth-Sorted 2.5D World Entities (Painter's Algorithm by `wx + wy`)
  const sortList: DepthSortableItem[] = [];

  // ---- ZONE F: THÁP PHÚ DIÊN REPRESENTATIVE MONUMENT SANCTUARY ----
  sortList.push({
    depth: 50 + 24,
    draw: (c) => {
      // Protective stone terrace under Tháp Phú Diên
      traceIsoPolygon(
        c,
        [
          [38, 12],
          [62, 12],
          [62, 34],
          [38, 34],
        ],
        0.15,
        state,
      );
      c.fillStyle = 'rgba(229, 206, 160, 0.9)';
      c.fill();
      c.strokeStyle = '#b48a57';
      c.lineWidth = 1.6;
      c.stroke();

      // Hand-painted feathered 2.5D Isometric Tháp Phú Diên illustration
      const towerCenter = projectHue01Iso(50, 22, 0.3, camera, width, height);
      const sprite = getFeatheredPhuDienTowerSprite();
      const drawW = 310 * camera.zoom;
      const drawH = 232 * camera.zoom;
      // Soft warm coastal sand ground halo blending terrace & monument base
      const baseGlow = c.createRadialGradient(
        towerCenter.sx,
        towerCenter.sy - 10 * camera.zoom,
        18 * camera.zoom,
        towerCenter.sx,
        towerCenter.sy - 10 * camera.zoom,
        118 * camera.zoom,
      );
      baseGlow.addColorStop(0, 'rgba(218, 187, 134, 0.55)');
      baseGlow.addColorStop(0.65, 'rgba(229, 206, 160, 0.25)');
      baseGlow.addColorStop(1, 'rgba(229, 206, 160, 0)');
      c.fillStyle = baseGlow;
      c.beginPath();
      c.ellipse(towerCenter.sx, towerCenter.sy - 6 * camera.zoom, 120 * camera.zoom, 54 * camera.zoom, 0, 0, Math.PI * 2);
      c.fill();
      if (sprite) {
        c.drawImage(sprite, towerCenter.sx - drawW * 0.5, towerCenter.sy - drawH * 0.74, drawW, drawH);
      } else {
        // Brief progressive fallback before image finishes loading
        drawIsoBox(
          c,
          44,
          56,
          17,
          29,
          0.3,
          11,
          { top: '#c4643f', left: '#9c4529', right: '#80341e', stroke: '#5c2313' },
          state,
        );
      }

      // Respectful visitor wooden posts & preservation rope barrier along front of Zone F
      const posts: readonly [number, number][] = [
        [38, 34.5],
        [44, 34.5],
        [50, 34.5],
        [56, 34.5],
        [62, 34.5],
      ];
      c.strokeStyle = '#a33524';
      c.lineWidth = 2.1 * camera.zoom;
      c.beginPath();
      posts.forEach(([px, py], i) => {
        const pt = projectHue01Iso(px, py, 2.0, camera, width, height);
        if (i === 0) c.moveTo(pt.sx, pt.sy);
        else c.lineTo(pt.sx, pt.sy);
      });
      c.stroke();
      for (const [px, py] of posts) {
        const b = projectHue01Iso(px, py, 0.2, camera, width, height);
        const top = projectHue01Iso(px, py, 2.5, camera, width, height);
        c.strokeStyle = '#6d4b2d';
        c.lineWidth = 3 * camera.zoom;
        c.beginPath();
        c.moveTo(b.sx, b.sy);
        c.lineTo(top.sx, top.sy);
        c.stroke();
      }

      // Documentary Cham Album Display Board beside observatory front
      drawIsoBox(
        c,
        58,
        62.5,
        33.5,
        35.5,
        0.2,
        4.2,
        { top: '#f7eed7', left: '#784e2e', right: '#5e3c22', stroke: '#4c301a' },
        state,
      );
    },
  });

  // ---- ZONE B: SIMULATED ARCHAEOLOGICAL EXCAVATION PIT (H01_M01) ----
  sortList.push({
    depth: 23 + 38,
    draw: (c) => {
      // Outer wooden safety frame
      drawIsoBox(
        c,
        13.5,
        32.5,
        29.5,
        44.5,
        0.1,
        1.4,
        { top: '#8f643c', left: '#6d4a2b', right: '#593b21', stroke: '#4a311a' },
        state,
      );
      // 4 gridded layered soil excavation squares
      const cells: readonly [number, number, number, number, string][] = [
        [15, 22.5, 31, 36.5, '#c49058'],
        [23.5, 31, 31, 36.5, '#b8824c'],
        [15, 22.5, 37.5, 43, '#b57e4a'],
        [23.5, 31, 37.5, 43, '#c8955d'],
      ];
      for (const [x1, x2, y1, y2, col] of cells) {
        traceIsoPolygon(
          c,
          [
            [x1, y1],
            [x2, y1],
            [x2, y2],
            [x1, y2],
          ],
          1.52,
          state,
        );
        c.fillStyle = col;
        c.fill();
        c.strokeStyle = '#efe2c6';
        c.lineWidth = 1.2;
        c.stroke();
      }
      // Small wooden tool table beside pit
      drawIsoBox(
        c,
        14,
        19,
        44.5,
        47.5,
        0.1,
        2.6,
        { top: '#caa26c', left: '#8b633c', right: '#704d2c', stroke: '#573a1f' },
        state,
      );
    },
  });

  // ---- ZONE C: ARCHAEOLOGICAL ANALYSIS LAB & CANOPY (H01_M02) ----
  sortList.push({
    depth: 50 + 62,
    draw: (c) => {
      // Wooden research table
      drawIsoBox(
        c,
        43.5,
        56.5,
        58,
        65,
        0.1,
        2.8,
        { top: '#b98852', left: '#7e5632', right: '#664324', stroke: '#4d321a' },
        state,
      );
      // 3 miniature museum classification trays on tabletop
      const trayColors = ['#6b7e53', '#b86238', '#9e3b2e'];
      trayColors.forEach((tc, idx) => {
        const x1 = 44.8 + idx * 3.8;
        drawIsoBox(
          c,
          x1,
          x1 + 3.1,
          59.2,
          63.8,
          2.9,
          0.6,
          { top: '#f7efe0', left: tc, right: tc, stroke: tc },
          state,
        );
      });
      // Sunlit cream canvas field canopy overhead on 4 wooden poles
      const poleCoords: readonly [number, number][] = [
        [43, 57],
        [57, 57],
        [57, 66],
        [43, 66],
      ];
      c.strokeStyle = '#7b5836';
      c.lineWidth = 2.4 * camera.zoom;
      for (const [px, py] of poleCoords) {
        const b = projectHue01Iso(px, py, 0.1, camera, width, height);
        const top = projectHue01Iso(px, py, 8.2, camera, width, height);
        c.beginPath();
        c.moveTo(b.sx, b.sy);
        c.lineTo(top.sx, top.sy);
        c.stroke();
      }
      traceIsoPolygon(
        c,
        [
          [42, 56],
          [58, 56],
          [58, 67],
          [42, 67],
        ],
        8.3,
        state,
      );
      c.fillStyle = 'rgba(247, 238, 214, 0.86)';
      c.fill();
      c.strokeStyle = '#c49752';
      c.lineWidth = 1.8;
      c.stroke();
    },
  });

  // ---- ZONE D: CERAMIC RESTORATION WORKBENCH (H01_M03) ----
  sortList.push({
    depth: 76 + 65,
    draw: (c) => {
      drawIsoBox(
        c,
        70.5,
        83.5,
        60.5,
        69.5,
        0.1,
        2.9,
        { top: '#f3ead6', left: '#8a603a', right: '#6e4a2b', stroke: '#593b21' },
        state,
      );
      // Stylized jar-burial model centerpiece on restoration cloth
      const jarPos = projectHue01Iso(77, 65, 3.6, camera, width, height);
      c.fillStyle = '#b45c34';
      c.strokeStyle = '#6c3219';
      c.lineWidth = 1.4;
      c.beginPath();
      c.ellipse(jarPos.sx, jarPos.sy - 6 * camera.zoom, 11 * camera.zoom, 12.5 * camera.zoom, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#cf7446';
      c.beginPath();
      c.ellipse(jarPos.sx, jarPos.sy - 16 * camera.zoom, 7 * camera.zoom, 3 * camera.zoom, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    },
  });

  // ---- ZONE E: HISTORICAL TIMELINE SCROLL PAVILION (H01_M04) ----
  sortList.push({
    depth: 77 + 37,
    draw: (c) => {
      drawIsoBox(
        c,
        71.5,
        84.5,
        32.5,
        41.5,
        0.1,
        2.8,
        { top: '#fbf2dc', left: '#7b5332', right: '#5e3e23', stroke: '#4a311a' },
        state,
      );
      // Decorative vermilion scroll rollers on ends of timeline desk
      drawIsoBox(
        c,
        72.3,
        73.6,
        33.5,
        40.5,
        2.9,
        0.9,
        { top: '#a83424', left: '#842619', right: '#6e1e13' },
        state,
      );
      drawIsoBox(
        c,
        82.4,
        83.7,
        33.5,
        40.5,
        2.9,
        0.9,
        { top: '#a83424', left: '#842619', right: '#6e1e13' },
        state,
      );
      // 3 era medallions painted along scroll
      const eraCols = ['#6c7e52', '#b96537', '#9b3428'];
      eraCols.forEach((col, i) => {
        const mp = projectHue01Iso(75 + i * 3, 37, 3.1, camera, width, height);
        c.fillStyle = col;
        c.beginPath();
        c.arc(mp.sx, mp.sy, 4.5 * camera.zoom, 0, Math.PI * 2);
        c.fill();
      });
    },
  });

  // ---- ZONE A: ARRIVAL HERITAGE SIGNBOARD ----
  sortList.push({
    depth: 18 + 69,
    draw: (c) => {
      drawIsoBox(
        c,
        15,
        21.5,
        67,
        70.5,
        0.1,
        5.2,
        { top: '#8c5d36', left: '#694426', right: '#54351c', stroke: '#3f2814' },
        state,
      );
      const signFace = projectHue01Iso(18.2, 69.5, 3.2, camera, width, height);
      c.fillStyle = '#fcf4df';
      c.strokeStyle = '#d4a446';
      c.lineWidth = 1.4;
      c.beginPath();
      c.roundRect(signFace.sx - 24 * camera.zoom, signFace.sy - 14 * camera.zoom, 48 * camera.zoom, 24 * camera.zoom, 5);
      c.fill();
      c.stroke();
      c.fillStyle = '#8b2d1f';
      c.font = `900 ${Math.max(8, Math.round(9 * camera.zoom))}px "Be Vietnam Pro", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('TRẠM 01', signFace.sx, signFace.sy - 2 * camera.zoom);
    },
  });

  // ---- HAND-PAINTED VEGETATION (DEPTH-SORTED) ----
  const trees: readonly [number, number, number, 'PALM' | 'BANYAN' | 'SHRUB'][] = [
    [10, 14, 1.08, 'PALM'],
    [18, 12, 0.95, 'BANYAN'],
    [88, 14, 1.1, 'PALM'],
    [82, 16, 0.92, 'BANYAN'],
    [10, 56, 1.0, 'BANYAN'],
    [11, 83, 1.02, 'PALM'],
    [88, 84, 1.05, 'PALM'],
    [34, 15, 0.82, 'SHRUB'],
    [66, 16, 0.85, 'SHRUB'],
    [35, 86, 0.78, 'SHRUB'],
    [64, 86, 0.8, 'SHRUB'],
    [90, 50, 0.88, 'BANYAN'],
  ];
  for (const [tx, ty, sc, kind] of trees) {
    sortList.push({
      depth: tx + ty,
      draw: (c) => drawHandPaintedTree(c, tx, ty, sc, kind, state),
    });
  }

  // ---- MAIN GUIDE (NHÀ KHẢO CỔ HỌC) + 5 INDEPENDENT LIVING HERITAGE NPCS ----
  for (const npc of HUE01_LIVING_NPCS) {
    const dyn = evaluateNpcPositionAtTime(npc, state.reducedMotion ? 0 : state.elapsedSec);
    sortList.push({
      depth: dyn.x + dyn.y,
      draw: (c) =>
        drawArticulatedCharacter(
          c,
          {
            wx: dyn.x,
            wy: dyn.y,
            facingX: dyn.facingX,
            facingY: dyn.facingY,
            isWalking: dyn.isWalking,
            label: npc.name,
            isGuide: npc.roleKind === 'ARCHAEOLOGIST_GUIDE',
            skinColor: '#e7ba95',
            hairColor: '#251e19',
            shirtColor: npc.shirtColor,
            trimColor: npc.accentColor,
            pantsColor: npc.pantsColor,
            hasHat: npc.hasHat,
            hasNotebook: npc.hasNotebook,
            gender: npc.name.startsWith('Cô') || npc.name.startsWith('Chị') ? 'FEMALE' : 'MALE',
          },
          state,
        ),
    });
  }

  // ---- PLAYER CHARACTER (REUSING SQLITE PROFILE & UNIFORM) ----
  const outfit = getOutfitPalette(state.player.config.outfitId);
  sortList.push({
    depth: state.player.x + state.player.y,
    draw: (c) => {
      drawArticulatedCharacter(
        c,
        {
          wx: state.player.x,
          wy: state.player.y,
          facingX: state.player.facingX,
          facingY: state.player.facingY,
          isWalking: state.player.isWalking,
          label: state.player.config.displayName || 'Nhà thám hiểm',
          isPlayer: true,
          skinColor: getSkinColor(state.player.config.skinToneId),
          hairColor: getHairColor(state.player.config.hairColorId),
          shirtColor: outfit.top,
          trimColor: outfit.trim,
          pantsColor: outfit.bottom,
          hasBackpack: true,
          gender: state.player.config.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
        },
        state,
      );

      // Gentle hovering Robot AI DẤU beside the player
      const dauHover = state.reducedMotion ? 0 : Math.sin(state.elapsedSec * 3.1) * 4;
      const dp = projectHue01Iso(state.player.x - 4.2, state.player.y + 1.5, 4.2, camera, width, height);
      const rs = camera.zoom;
      c.save();
      c.translate(dp.sx, dp.sy + dauHover);
      c.fillStyle = '#f8f2e1';
      c.strokeStyle = '#1d5849';
      c.lineWidth = 1.6 * rs;
      c.beginPath();
      c.roundRect(-8 * rs, -8 * rs, 16 * rs, 14 * rs, 6 * rs);
      c.fill();
      c.stroke();
      c.fillStyle = '#183e34';
      c.beginPath();
      c.roundRect(-5.5 * rs, -4.5 * rs, 11 * rs, 6 * rs, 2.5 * rs);
      c.fill();
      c.fillStyle = '#f5cb69';
      c.beginPath();
      c.arc(-2.2 * rs, -1.5 * rs, 1.3 * rs, 0, Math.PI * 2);
      c.arc(2.2 * rs, -1.5 * rs, 1.3 * rs, 0, Math.PI * 2);
      c.fill();
      c.restore();
    },
  });

  // Sort back-to-front by isometric depth (`wx + wy`)
  sortList.sort((a, b) => a.depth - b.depth);
  for (const item of sortList) {
    item.draw(ctx);
  }

  // 5. Interaction Zone Labels & Completion Checkmarks
  for (const zone of HUE01_ZONES) {
    const completed = Boolean(
      zone.associatedMissionId && state.completedMissions.has(zone.associatedMissionId),
    );
    drawZoneLabelPill(
      ctx,
      zone,
      completed,
      state.activeZoneId === zone.zoneId,
      state.hoveredZoneId === zone.zoneId,
      state,
    );
  }

  // 6. Soft Morning Sunlight Rays (Atmospheric Warmth — Non-Obstructive)
  const sunGrad = ctx.createRadialGradient(width * 0.86, height * 0.08, 10, width * 0.86, height * 0.08, width * 0.52);
  sunGrad.addColorStop(0, 'rgba(255, 245, 206, 0.28)');
  sunGrad.addColorStop(0.55, 'rgba(255, 236, 180, 0.08)');
  sunGrad.addColorStop(1, 'rgba(255, 236, 180, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Hit-tests whether a screen pointer position falls near one of the 6 zone anchors.
 */
export function hitTestHue01Zone(
  sx: number,
  sy: number,
  camera: { x: number; y: number; zoom: number },
  viewportW: number,
  viewportH: number,
): Hue01ZoneAnchor | null {
  for (const zone of HUE01_ZONES) {
    const p = projectHue01Iso(zone.center.x, zone.center.y, 3.5, camera, viewportW, viewportH);
    const radius = (zone.zoneId === 'ZONE_F' ? 95 : 64) * camera.zoom;
    if (Math.hypot(sx - p.sx, sy - p.sy) <= radius) {
      return zone;
    }
  }
  return null;
}

export function getHue01NpcById(npcId: string): Hue01NpcSpec | null {
  return HUE01_LIVING_NPCS.find((n) => n.id === npcId) ?? null;
}
