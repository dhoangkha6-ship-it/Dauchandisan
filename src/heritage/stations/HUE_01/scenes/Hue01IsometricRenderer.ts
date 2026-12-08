import type { CharacterConfigModel } from '../../../../features/character';
import { getHairPalette, getSkinPalette } from '../../../../features/character/utils/characterKinematics';
import {
  drawIsometricActor,
  drawPainterlyHeritageTree,
} from '../../../../features/character/utils/isometricActorPainter';
import { vectorToCardinal8 } from '../../../../features/school/isometric/LivingNpcSystem';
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
 * Visual Upgrade V2.0 — 2.5D Hand-Painted Orthographic Isometric Renderer for Station 01 (`HUE-01`).
 *
 * - True orthographic isometric projection + inverse click unprojection.
 * - Integrates unified 5.6–6.3 head articulated isometric characters (`drawIsometricActor`) with full
 *   player outfit/skin/hair/accessory persistence (fixes previous uppercase ID mismatch bug!).
 * - Replaces flat-circle trees & stick-line palm fronds with multi-cluster painterly vegetation.
 * - Pre-feathers `phu_dien_tower_iso.jpg` onto an offscreen canvas once for seamless ground blending.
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

// Pre-masked offscreen tower sprite cache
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

interface DepthSortableItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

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

  ctx.fillStyle = colors.left;
  ctx.beginPath();
  ctx.moveTo(tSW.sx, tSW.sy);
  ctx.lineTo(tSE.sx, tSE.sy);
  ctx.lineTo(bSE.sx, bSE.sy);
  ctx.lineTo(bSW.sx, bSW.sy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colors.right;
  ctx.beginPath();
  ctx.moveTo(tNE.sx, tNE.sy);
  ctx.lineTo(tSE.sx, tSE.sy);
  ctx.lineTo(bSE.sx, bSE.sy);
  ctx.lineTo(bNE.sx, bNE.sy);
  ctx.closePath();
  ctx.fill();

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
  bgGrad.addColorStop(0, '#d5eae0');
  bgGrad.addColorStop(0.28, '#f4ebd4');
  bgGrad.addColorStop(1, '#e1caa0');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Distant coastal sea strip with subtle wave shimmer beyond northern plateau edge
  const northCorner = projectHue01Iso(4, 4, 0, camera, width, height);
  const seaBandY = Math.max(0, northCorner.sy - 40);
  const seaGrad = ctx.createLinearGradient(0, Math.max(0, seaBandY - 90), 0, seaBandY + 45);
  seaGrad.addColorStop(0, 'rgba(116, 174, 198, 0.58)');
  seaGrad.addColorStop(0.65, 'rgba(154, 202, 210, 0.36)');
  seaGrad.addColorStop(1, 'rgba(244, 235, 212, 0)');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, Math.max(0, seaBandY - 90), width, 145);

  if (!state.reducedMotion) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 251, 236, 0.42)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 6; i++) {
      const wx = ((i * 230 + state.elapsedSec * 14) % (width + 120)) - 60;
      const wy = Math.max(12, seaBandY - 46 + (i % 3) * 18);
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 22, wy - 2.5, wx + 44, wy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Isometric Island Plateau (Ground Layer + Layered Earth Cutaway)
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
  groundGrad.addColorStop(1, '#d6c28f');
  ctx.fillStyle = groundGrad;
  ctx.fill();

  // Layered meadow grass patches with natural multi-tone variation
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
    ctx.fillStyle = 'rgba(122, 160, 88, 0.44)';
    ctx.fill();
  }

  // 3. Organic Flagstone & Sandy Footpaths connecting all 6 Zones (A ↔ B ↔ C ↔ D ↔ E ↔ F)
  const paths: ReadonlyArray<readonly [number, number][]> = [
    [
      [24, 82],
      [34, 78],
      [52, 72],
      [53, 40],
      [47, 40],
      [46, 68],
      [28, 72],
    ],
    [
      [47, 54],
      [28, 54],
      [24, 48],
      [29, 46],
      [48, 49],
    ],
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
    ctx.fillStyle = 'rgba(247, 236, 206, 0.74)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(176, 140, 88, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Subtle flagstone stepping tiles along central heritage walkway
  for (let sy = 44; sy <= 68; sy += 4.5) {
    traceIsoPolygon(
      ctx,
      [
        [48.2, sy],
        [51.4, sy],
        [51.4, sy + 2.4],
        [48.2, sy + 2.4],
      ],
      0.12,
      state,
    );
    ctx.fillStyle = 'rgba(218, 194, 152, 0.45)';
    ctx.fill();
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

  // 4. Depth-Sorted 2.5D World Entities (Painter's Algorithm by `wx + wy`)
  const sortList: DepthSortableItem[] = [];

  // ---- ZONE F: THÁP PHÚ DIÊN REPRESENTATIVE MONUMENT SANCTUARY ----
  sortList.push({
    depth: 50 + 24,
    draw: (c) => {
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

      const towerCenter = projectHue01Iso(50, 22, 0.3, camera, width, height);
      const sprite = getFeatheredPhuDienTowerSprite();
      const drawW = 310 * camera.zoom;
      const drawH = 232 * camera.zoom;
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
      c.fillStyle = 'rgba(247, 238, 214, 0.88)';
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

  // ---- MULTI-CLUSTER PAINTERLY VEGETATION (ZERO FLAT CIRCLES!) ----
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
      draw: (c) => {
        const base = projectHue01Iso(tx, ty, 0, camera, width, height);
        drawPainterlyHeritageTree(
          c,
          base.sx,
          base.sy,
          camera.zoom * sc,
          kind,
          state.elapsedSec,
          state.reducedMotion,
        );
      },
    });
  }

  // ---- MAIN GUIDE (NHÀ KHẢO CỔ HỌC) + 5 INDEPENDENT LIVING HERITAGE NPCS ----
  for (let idx = 0; idx < HUE01_LIVING_NPCS.length; idx++) {
    const npc = HUE01_LIVING_NPCS[idx];
    const dyn = evaluateNpcPositionAtTime(npc, state.reducedMotion ? 0 : state.elapsedSec);
    const isGuide = npc.roleKind === 'ARCHAEOLOGIST_GUIDE';
    const isFemaleNpc = npc.name.startsWith('Cô') || npc.name.startsWith('Chị');
    const blinkCycle = (state.elapsedSec + idx * 1.47) % 4.4;
    const isBlinking = !state.reducedMotion && blinkCycle > 4.26;
    const distToPlayer = Math.hypot(state.player.x - dyn.x, state.player.y - dyn.y);

    sortList.push({
      depth: dyn.x + dyn.y,
      draw: (c) => {
        const foot = projectHue01Iso(dyn.x, dyn.y, 0, camera, width, height);
        drawIsometricActor(c, {
          footX: foot.sx,
          footY: foot.sy,
          scale: camera.zoom * 0.92,
          facing: vectorToCardinal8(dyn.facingX, dyn.facingY, 'S'),
          animState: dyn.isWalking ? 'WALK' : isGuide && distToPlayer < 13 ? 'WAVE' : 'IDLE',
          animPhase: state.elapsedSec + idx * 1.31,
          isBlinking,
          displayName: isGuide ? npc.name : undefined,
          gender: isFemaleNpc ? 'FEMALE' : 'MALE',
          roleArchetype: isGuide ? 'ARCHAEOLOGIST' : npc.roleKind === 'VISITING_STUDENT' ? 'STUDENT' : 'TEACHER',
          isAdult: isGuide || npc.roleKind !== 'VISITING_STUDENT',
          isGuide,
          skinColor: '#eab990',
          hairColor: '#2a1d16',
          shirtColor: npc.shirtColor,
          trimColor: npc.accentColor,
          pantsColor: npc.pantsColor,
          hasHat: npc.hasHat,
          hasNotebook: npc.hasNotebook,
          reducedMotion: state.reducedMotion,
        });
      },
    });
  }

  // ---- PLAYER CHARACTER (TRUE OUTFIT, SKIN, HAIR & ACCESSORY PERSISTENCE) ----
  const playerSkin = getSkinPalette(state.player.config.skinToneId).base;
  const playerHair = getHairPalette(state.player.config.hairColorId).base;
  const playerBlink = !state.reducedMotion && (state.elapsedSec % 4.1) > 3.96;

  sortList.push({
    depth: state.player.x + state.player.y,
    draw: (c) => {
      const foot = projectHue01Iso(state.player.x, state.player.y, 0, camera, width, height);
      drawIsometricActor(c, {
        footX: foot.sx,
        footY: foot.sy,
        scale: camera.zoom * 0.94,
        facing: vectorToCardinal8(state.player.facingX, state.player.facingY, 'S'),
        animState: state.player.isWalking ? 'WALK' : 'IDLE',
        animPhase: state.elapsedSec * 1.15,
        isBlinking: playerBlink,
        displayName: state.player.config.displayName || 'Nhà thám hiểm',
        gender: state.player.config.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
        roleArchetype: 'STUDENT',
        isPlayer: true,
        skinColor: playerSkin,
        hairColor: playerHair,
        outfitId: state.player.config.outfitId,
        accessoryIds: state.player.config.accessoryIds,
        reducedMotion: state.reducedMotion,
      });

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

  // 6. Soft Warm Daylight Atmosphere (Subtle, Non-Obstructive)
  const sunGrad = ctx.createRadialGradient(
    width * 0.86,
    height * 0.08,
    10,
    width * 0.86,
    height * 0.08,
    width * 0.48,
  );
  sunGrad.addColorStop(0, 'rgba(255, 245, 210, 0.22)');
  sunGrad.addColorStop(0.55, 'rgba(255, 236, 184, 0.06)');
  sunGrad.addColorStop(1, 'rgba(255, 236, 184, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, width, height);
}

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