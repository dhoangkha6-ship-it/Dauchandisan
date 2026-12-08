import type { CharacterConfigModel } from '../../../../features/character';
import { getHairPalette, getSkinPalette } from '../../../../features/character/utils/characterKinematics';
import {
  drawIsometricActor,
  drawPainterlyHeritageTree,
} from '../../../../features/character/utils/isometricActorPainter';
import { vectorToCardinal8 } from '../../../../features/school/isometric/LivingNpcSystem';
import type { Hue03MissionId } from '../station.config';

/**
 * Phase 12 — 2.5D Hand-Painted Orthographic Isometric Space for Station 03 (`HUE-03`: Giải mã Hoàng thành).
 * Simplified educational spatial representation of Đại Nội Huế (Ngọ Môn – Lầu Ngũ Phụng – Hồ Thái Dịch – Cầu Trung Đạo – Điện Thái Hòa).
 * - Authentic Vietnamese Nguyen Dynasty palette: limestone bastion, vermilion timber columns, yellow & green glazed tile roofs.
 * - Zero Chinese/Japanese architectural clichés; clearly labeled as simplified educational diagram.
 * - 7 interactive zones (1 Guide + 6 Missions) and 5 independent living NPCs.
 */

export interface Hue03Point {
  x: number;
  y: number;
}

export interface Hue03ZoneSpec {
  zoneId: string;
  label: string;
  shortLabel: string;
  description: string;
  center: Hue03Point;
  interactPoint: Hue03Point;
  interactRadius: number;
  missionId?: Hue03MissionId;
  isGuide?: boolean;
  accentColor: string;
}

export const HUE03_PLAYER_SPAWN: Hue03Point = { x: 50, y: 86 };

export const HUE03_ZONES: readonly Hue03ZoneSpec[] = [
  {
    zoneId: 'Z_GUIDE',
    label: 'Quảng trường Ngọ Môn · Hướng dẫn viên di sản',
    shortLabel: 'Hướng dẫn viên di sản',
    description: 'Trước cửa chính phía Nam Hoàng thành Huế, nơi Hướng dẫn viên đón chào đoàn học sinh.',
    center: { x: 50, y: 78 },
    interactPoint: { x: 50, y: 82 },
    interactRadius: 11,
    isGuide: true,
    accentColor: '#9c2824',
  },
  {
    zoneId: 'Z_M01',
    label: 'Bàn Kiến trúc 3 vòng thành · H03_M01',
    shortLabel: 'M01 · Kiến trúc sư kinh đô',
    description: 'Sa bàn học tập giản lược 3 vòng Kinh thành – Hoàng thành – Tử Cấm Thành (Lớp 7 chính khóa).',
    center: { x: 24, y: 66 },
    interactPoint: { x: 26, y: 74 },
    interactRadius: 12,
    missionId: 'H03_M01',
    accentColor: '#b45309',
  },
  {
    zoneId: 'Z_M02',
    label: 'Xưởng Hoa văn cung đình · H03_M02',
    shortLabel: 'M02 · Truy tìm hoa văn',
    description: 'Khu quan sát 4 nhóm hình tượng Rồng, Phụng, Hoa–lá–quả và Tượng quan (Lớp 7 chính khóa).',
    center: { x: 22, y: 40 },
    interactPoint: { x: 26, y: 48 },
    interactRadius: 12,
    missionId: 'H03_M02',
    accentColor: '#9c2824',
  },
  {
    zoneId: 'Z_M03',
    label: 'Nhà trưng bày Hiện vật · H03_M03',
    shortLabel: 'M03 · Giám định hiện vật',
    description: 'Phòng trưng bày 5 hồ sơ hiện vật Cố đô Huế có nhãn xuất xứ minh bạch (Lớp 7 chính khóa).',
    center: { x: 78, y: 40 },
    interactPoint: { x: 74, y: 48 },
    interactRadius: 12,
    missionId: 'H03_M03',
    accentColor: '#0f766e',
  },
  {
    zoneId: 'Z_M04',
    label: 'Bàn Thư tịch Triều đình · H03_M04',
    shortLabel: 'M04 · Bộ máy triều đình',
    description: 'Bàn thư tịch sắp xếp Vua, Lục bộ, Quốc sử quán, Quốc Tử Giám & mốc 1802–1832 (Lớp 8 chính khóa).',
    center: { x: 76, y: 66 },
    interactPoint: { x: 72, y: 74 },
    interactRadius: 12,
    missionId: 'H03_M04',
    accentColor: '#1d4ed8',
  },
  {
    zoneId: 'Z_M05',
    label: 'Xưởng Nhã nhạc cung đình · H03_M05',
    shortLabel: 'M05 · Người nhạc công',
    description: 'Không gian phân biệt dàn Đại nhạc và Tiểu nhạc với 8 nhạc cụ truyền thống (Lớp 6 chính khóa).',
    center: { x: 30, y: 20 },
    interactPoint: { x: 34, y: 28 },
    interactRadius: 12,
    missionId: 'H03_M05',
    accentColor: '#7c2d12',
  },
  {
    zoneId: 'Z_M06',
    label: 'Sân Đại Triều Nghi · H03_M06',
    shortLabel: 'M06 · Bảo vệ di sản',
    description: '4 tình huống ứng xử thực tế cùng NPC và lời cam kết gìn giữ Cố đô (Lớp 6, 7, 8 chính khóa).',
    center: { x: 70, y: 20 },
    interactPoint: { x: 66, y: 28 },
    interactRadius: 12,
    missionId: 'H03_M06',
    accentColor: '#15803d',
  },
];

interface RectCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const HUE03_COLLIDERS: readonly RectCollider[] = [
  // Điện Thái Hòa plinth (north axis)
  { minX: 40, maxX: 60, minY: 6, maxY: 16 },
  // Hồ Thái Dịch left & right water basins (keep Cầu Trung Đạo bridge x∈[45..55] walkable!)
  { minX: 28, maxX: 44, minY: 32, maxY: 42 },
  { minX: 56, maxX: 72, minY: 32, maxY: 42 },
  // Ngọ Môn left & right bastion wings (keep center archway x∈[45..55] walkable!)
  { minX: 30, maxX: 44, minY: 56, maxY: 64 },
  { minX: 56, maxX: 70, minY: 56, maxY: 64 },
];

export function clampHue03Movement(from: Hue03Point, to: Hue03Point): Hue03Point {
  const cx = Math.max(8, Math.min(92, to.x));
  const cy = Math.max(14, Math.min(92, to.y));
  const hits = (x: number, y: number) =>
    HUE03_COLLIDERS.some((c) => x >= c.minX && x <= c.maxX && y >= c.minY && y <= c.maxY);

  if (!hits(cx, cy)) return { x: cx, y: cy };
  if (!hits(cx, from.y)) return { x: cx, y: from.y };
  if (!hits(from.x, cy)) return { x: from.x, y: cy };
  return from;
}

interface LivingCitadelNpc {
  id: string;
  name: string;
  isGuide?: boolean;
  isFemale?: boolean;
  isStudent?: boolean;
  shirtColor: string;
  pantsColor: string;
  trimColor: string;
  waypoints: readonly Hue03Point[];
  phaseOffset: number;
}

const HUE03_NPCS: readonly LivingCitadelNpc[] = [
  {
    id: 'NPC_H03_GUIDE',
    name: 'Hướng dẫn viên di sản',
    isGuide: true,
    isFemale: true,
    shirtColor: '#8f2521',
    pantsColor: '#f5efe2',
    trimColor: '#eab308',
    waypoints: [
      { x: 50, y: 76 },
      { x: 53, y: 74 },
      { x: 48, y: 76 },
    ],
    phaseOffset: 0,
  },
  {
    id: 'NPC_H03_ARTISAN',
    name: 'Nghệ nhân hoa văn',
    shirtColor: '#4b382a',
    pantsColor: '#29221d',
    trimColor: '#d9a441',
    waypoints: [
      { x: 24, y: 50 },
      { x: 30, y: 46 },
      { x: 22, y: 48 },
    ],
    phaseOffset: 1.8,
  },
  {
    id: 'NPC_H03_CURATOR',
    name: 'Quản lý hiện vật',
    isFemale: true,
    shirtColor: '#1f5349',
    pantsColor: '#1f2937',
    trimColor: '#e5b75a',
    waypoints: [
      { x: 75, y: 50 },
      { x: 70, y: 46 },
      { x: 76, y: 48 },
    ],
    phaseOffset: 3.5,
  },
  {
    id: 'NPC_H03_ARCHIVIST',
    name: 'Người giữ thư tịch',
    shirtColor: '#374151',
    pantsColor: '#1f2937',
    trimColor: '#f59e0b',
    waypoints: [
      { x: 72, y: 72 },
      { x: 66, y: 70 },
      { x: 74, y: 74 },
    ],
    phaseOffset: 5.1,
  },
  {
    id: 'NPC_H03_VISITOR_STU',
    name: 'Học sinh tham quan',
    isStudent: true,
    shirtColor: '#ffffff',
    pantsColor: '#1e2f4d',
    trimColor: '#f37021',
    waypoints: [
      { x: 50, y: 50 },
      { x: 50, y: 26 },
      { x: 46, y: 48 },
    ],
    phaseOffset: 2.9,
  },
];

const ISO_TILE_W = 18.2;
const ISO_TILE_H = 10.0;

export function projectHue03Iso(
  wx: number,
  wy: number,
  wz: number,
  camera: { x: number; y: number; zoom: number },
  viewportW: number,
  viewportH: number,
): { sx: number; sy: number } {
  const dx = wx - camera.x;
  const dy = wy - camera.y;
  const isoX = (dx - dy) * (ISO_TILE_W * 0.5) * camera.zoom;
  const isoY = ((dx + dy) * (ISO_TILE_H * 0.5) - wz * 11.5) * camera.zoom;
  return {
    sx: viewportW * 0.5 + isoX,
    sy: viewportH * 0.55 + isoY,
  };
}

export function unprojectHue03Iso(
  sx: number,
  sy: number,
  camera: { x: number; y: number; zoom: number },
  viewportW: number,
  viewportH: number,
): Hue03Point {
  const rx = (sx - viewportW * 0.5) / (ISO_TILE_W * 0.5 * camera.zoom);
  const ry = (sy - viewportH * 0.55) / (ISO_TILE_H * 0.5 * camera.zoom);
  return {
    x: camera.x + (rx + ry) * 0.5,
    y: camera.y + (ry - rx) * 0.5,
  };
}

function evalNpc(npc: LivingCitadelNpc, elapsedSec: number, reducedMotion: boolean) {
  if (reducedMotion || npc.waypoints.length < 2) {
    return { x: npc.waypoints[0].x, y: npc.waypoints[0].y, fx: 0, fy: 1, walking: false };
  }
  const seg = 5.2;
  const pause = 3.0;
  const cycle = seg + pause;
  const total = cycle * npc.waypoints.length;
  const t = ((elapsedSec + npc.phaseOffset) % total + total) % total;
  const idx = Math.floor(t / cycle);
  const local = t - idx * cycle;
  const a = npc.waypoints[idx];
  const b = npc.waypoints[(idx + 1) % npc.waypoints.length];
  if (local > seg) return { x: b.x, y: b.y, fx: b.x - a.x, fy: b.y - a.y, walking: false };
  const p = local / seg;
  const s = p * p * (3 - 2 * p);
  return {
    x: a.x + (b.x - a.x) * s,
    y: a.y + (b.y - a.y) * s,
    fx: b.x - a.x,
    fy: b.y - a.y,
    walking: true,
  };
}

function drawIsoPrism(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z0: number,
  z1: number,
  top: string,
  left: string,
  right: string,
  camera: { x: number; y: number; zoom: number },
  w: number,
  vh: number,
) {
  const b0 = projectHue03Iso(x0, y0, z0, camera, w, vh);
  const b1 = projectHue03Iso(x1, y0, z0, camera, w, vh);
  const b2 = projectHue03Iso(x1, y1, z0, camera, w, vh);
  const b3 = projectHue03Iso(x0, y1, z0, camera, w, vh);

  const t0 = projectHue03Iso(x0, y0, z1, camera, w, vh);
  const t1 = projectHue03Iso(x1, y0, z1, camera, w, vh);
  const t2 = projectHue03Iso(x1, y1, z1, camera, w, vh);
  const t3 = projectHue03Iso(x0, y1, z1, camera, w, vh);

  ctx.fillStyle = left;
  ctx.beginPath();
  ctx.moveTo(b3.sx, b3.sy);
  ctx.lineTo(b2.sx, b2.sy);
  ctx.lineTo(t2.sx, t2.sy);
  ctx.lineTo(t3.sx, t3.sy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = right;
  ctx.beginPath();
  ctx.moveTo(b1.sx, b1.sy);
  ctx.lineTo(b2.sx, b2.sy);
  ctx.lineTo(t2.sx, t2.sy);
  ctx.lineTo(t1.sx, t1.sy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.moveTo(t0.sx, t0.sy);
  ctx.lineTo(t1.sx, t1.sy);
  ctx.lineTo(t2.sx, t2.sy);
  ctx.lineTo(t3.sx, t3.sy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40, 26, 16, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export interface Hue03RenderState {
  width: number;
  height: number;
  elapsedSec: number;
  reducedMotion: boolean;
  camera: { x: number; y: number; zoom: number };
  player: {
    x: number;
    y: number;
    facingX: number;
    facingY: number;
    isWalking: boolean;
    config: CharacterConfigModel;
  };
  completedMissions: ReadonlySet<string>;
  activeZoneId: string | null;
  clickRipple: { x: number; y: number; startedAt: number } | null;
}

export function renderHue03IsometricScene(
  ctx: CanvasRenderingContext2D,
  state: Hue03RenderState,
): void {
  const { width, height, camera } = state;

  // Golden morning Huế Imperial City sky
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#a8cbe0');
  sky.addColorStop(0.42, '#e8dcc2');
  sky.addColorStop(1, '#d2c09d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Outer Imperial Citadel lawn diamond
  const g0 = projectHue03Iso(4, 4, 0, camera, width, height);
  const g1 = projectHue03Iso(96, 4, 0, camera, width, height);
  const g2 = projectHue03Iso(96, 96, 0, camera, width, height);
  const g3 = projectHue03Iso(4, 96, 0, camera, width, height);
  ctx.fillStyle = '#8fa974';
  ctx.beginPath();
  ctx.moveTo(g0.sx, g0.sy);
  ctx.lineTo(g1.sx, g1.sy);
  ctx.lineTo(g2.sx, g2.sy);
  ctx.lineTo(g3.sx, g3.sy);
  ctx.closePath();
  ctx.fill();

  // Bat Trang terracotta & granite ceremonial courtyard (Sân Đại Triều Nghi + Quảng trường Ngọ Môn)
  const c0 = projectHue03Iso(14, 14, 0.08, camera, width, height);
  const c1 = projectHue03Iso(86, 14, 0.08, camera, width, height);
  const c2 = projectHue03Iso(86, 90, 0.08, camera, width, height);
  const c3 = projectHue03Iso(14, 90, 0.08, camera, width, height);
  ctx.fillStyle = '#dfd1b6';
  ctx.beginPath();
  ctx.moveTo(c0.sx, c0.sy);
  ctx.lineTo(c1.sx, c1.sy);
  ctx.lineTo(c2.sx, c2.sy);
  ctx.lineTo(c3.sx, c3.sy);
  ctx.closePath();
  ctx.fill();

  // Central Ceremonial Axis (Đường Ngự Đạo + Cầu Trung Đạo)
  const ax0 = projectHue03Iso(45, 14, 0.14, camera, width, height);
  const ax1 = projectHue03Iso(55, 14, 0.14, camera, width, height);
  const ax2 = projectHue03Iso(55, 90, 0.14, camera, width, height);
  const ax3 = projectHue03Iso(45, 90, 0.14, camera, width, height);
  ctx.fillStyle = '#efe5cf';
  ctx.beginPath();
  ctx.moveTo(ax0.sx, ax0.sy);
  ctx.lineTo(ax1.sx, ax1.sy);
  ctx.lineTo(ax2.sx, ax2.sy);
  ctx.lineTo(ax3.sx, ax3.sy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b99d6c';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Hồ Thái Dịch (Lotus Water Moat flanking Cầu Trung Đạo)
  const drawPond = (x0: number, x1: number) => {
    const p0 = projectHue03Iso(x0, 32, 0.09, camera, width, height);
    const p1 = projectHue03Iso(x1, 32, 0.09, camera, width, height);
    const p2 = projectHue03Iso(x1, 42, 0.09, camera, width, height);
    const p3 = projectHue03Iso(x0, 42, 0.09, camera, width, height);
    ctx.fillStyle = '#3f7c8c';
    ctx.beginPath();
    ctx.moveTo(p0.sx, p0.sy);
    ctx.lineTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.lineTo(p3.sx, p3.sy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b8aa8f';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle animated lotus ripples
    if (!state.reducedMotion) {
      const shimmer = 0.25 + 0.15 * Math.sin(state.elapsedSec * 2.2 + x0);
      ctx.fillStyle = `rgba(210, 240, 248, ${shimmer})`;
      const mid = projectHue03Iso((x0 + x1) * 0.5, 37, 0.1, camera, width, height);
      ctx.beginPath();
      ctx.ellipse(mid.sx, mid.sy, 22 * camera.zoom, 6 * camera.zoom, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawPond(28, 44);
  drawPond(56, 72);

  // Subtle zone rings
  for (const zone of HUE03_ZONES) {
    const done = zone.missionId ? state.completedMissions.has(zone.missionId) : false;
    const isActive = state.activeZoneId === zone.zoneId;
    const pt = projectHue03Iso(zone.interactPoint.x, zone.interactPoint.y, 0.15, camera, width, height);
    const pulse = state.reducedMotion ? 1 : 1 + Math.sin(state.elapsedSec * 2.5) * 0.07;
    ctx.strokeStyle = done ? 'rgba(21, 128, 61, 0.78)' : isActive ? zone.accentColor : 'rgba(156, 40, 36, 0.45)';
    ctx.lineWidth = isActive ? 3 : 1.8;
    ctx.beginPath();
    ctx.ellipse(pt.sx, pt.sy, 20 * camera.zoom * pulse, 11 * camera.zoom * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Click ripple
  if (state.clickRipple) {
    const age = state.elapsedSec - state.clickRipple.startedAt;
    if (age >= 0 && age < 0.7) {
      const rp = projectHue03Iso(state.clickRipple.x, state.clickRipple.y, 0.16, camera, width, height);
      ctx.strokeStyle = `rgba(156, 40, 36, ${Math.max(0, 0.7 - age)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rp.sx, rp.sy, (10 + age * 28) * camera.zoom, (6 + age * 15) * camera.zoom, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Depth-sorted architectural landmarks, workbenches, trees, NPCs, Player
  const sortList: Array<{ depth: number; draw: (c: CanvasRenderingContext2D) => void }> = [];

  // Perimeter Imperial Frangipani & Banyan Trees
  const trees = [
    { x: 10, y: 18, s: 1.1 },
    { x: 10, y: 50, s: 1.0 },
    { x: 12, y: 84, s: 1.1 },
    { x: 90, y: 18, s: 1.15 },
    { x: 90, y: 50, s: 1.0 },
    { x: 88, y: 84, s: 1.05 },
  ];
  for (const t of trees) {
    sortList.push({
      depth: t.x + t.y,
      draw: (c) => {
        const pt = projectHue03Iso(t.x, t.y, 0, camera, width, height);
        drawPainterlyHeritageTree(c, pt.sx, pt.sy, t.s * camera.zoom, 'BANYAN', state.elapsedSec, state.reducedMotion);
      },
    });
  }

  // 1) ĐIỆN THÁI HÒA (North Ceremonial Palace — Yellow Glazed Roof `Hoàng Lưu Ly` & Vermilion Columns)
  sortList.push({
    depth: 50 + 11,
    draw: (c) => {
      // Granite foundation terrace
      drawIsoPrism(c, 38, 6, 62, 16, 0, 1.4, '#d9d0be', '#9e9583', '#7f7767', camera, width, height);
      // Vermilion timber colonnade body
      drawIsoPrism(c, 40, 7.5, 60, 14.5, 1.4, 4.4, '#8f2521', '#7a1f1c', '#5e1614', camera, width, height);
      // Signature Nguyen Dynasty yellow glazed double-tier roof (Ngói Hoàng Lưu Ly)
      drawIsoPrism(c, 38.5, 6.5, 61.5, 15.5, 4.4, 6.2, '#d8a52c', '#b4831a', '#8f6611', camera, width, height);
      drawIsoPrism(c, 41.5, 8.2, 58.5, 13.8, 6.2, 7.6, '#e5b83b', '#c19220', '#966e13', camera, width, height);

      const lbl = projectHue03Iso(50, 11, 9.2, camera, width, height);
      c.save();
      c.font = `800 ${Math.max(10, Math.round(11 * camera.zoom))}px system-ui, sans-serif`;
      const text = 'Điện Thái Hòa (giản lược)';
      const tw = c.measureText(text).width + 14;
      c.fillStyle = 'rgba(139, 32, 28, 0.92)';
      c.beginPath();
      c.roundRect(lbl.sx - tw / 2, lbl.sy - 10, tw, 20, 7);
      c.fill();
      c.fillStyle = '#fff8e1';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, lbl.sx, lbl.sy);
      c.restore();
    },
  });

  // 2) NGỌ MÔN & LẦU NGŨ PHỤNG (Signature U-shaped Stone Bastion + Yellow Center Roof + Green Wing Roofs!)
  sortList.push({
    depth: 50 + 60,
    draw: (c) => {
      // Left bastion wing
      drawIsoPrism(c, 30, 56, 44, 64, 0, 3.6, '#a99f8e', '#7e7668', '#635c50', camera, width, height);
      // Right bastion wing
      drawIsoPrism(c, 56, 56, 70, 64, 0, 3.6, '#a99f8e', '#7e7668', '#635c50', camera, width, height);
      // Upper bridge deck spanning the center royal gate (leaving archway open visually)
      drawIsoPrism(c, 44, 56.5, 56, 63.5, 2.5, 3.6, '#b4aa97', '#7b7365', '#615a4f', camera, width, height);

      // Lầu Ngũ Phụng — Left wing (Green glazed tile roof `Ngói Thanh Lưu Ly`)
      drawIsoPrism(c, 31.5, 57.5, 42.5, 62.5, 3.6, 5.6, '#87241f', '#6b1c18', '#521411', camera, width, height);
      drawIsoPrism(c, 30.8, 57, 43.2, 63, 5.6, 6.8, '#2b6f5c', '#205748', '#174236', camera, width, height);

      // Lầu Ngũ Phụng — Right wing (Green glazed tile roof `Ngói Thanh Lưu Ly`)
      drawIsoPrism(c, 57.5, 57.5, 68.5, 62.5, 3.6, 5.6, '#87241f', '#6b1c18', '#521411', camera, width, height);
      drawIsoPrism(c, 56.8, 57, 69.2, 63, 5.6, 6.8, '#2b6f5c', '#205748', '#174236', camera, width, height);

      // Lầu Ngũ Phụng — Center Royal Pavilion (Yellow glazed tile roof `Ngói Hoàng Lưu Ly`)
      drawIsoPrism(c, 43.5, 57, 56.5, 63, 3.6, 6.2, '#962823', '#771d19', '#5c1512', camera, width, height);
      drawIsoPrism(c, 42.2, 56.2, 57.8, 63.8, 6.2, 8.2, '#e2b130', '#bc8d1e', '#946c13', camera, width, height);

      const lbl = projectHue03Iso(50, 60, 10.2, camera, width, height);
      c.save();
      c.font = `800 ${Math.max(10, Math.round(11 * camera.zoom))}px system-ui, sans-serif`;
      const text = 'Ngọ Môn · Lầu Ngũ Phụng';
      const tw = c.measureText(text).width + 14;
      c.fillStyle = 'rgba(24, 79, 64, 0.94)';
      c.beginPath();
      c.roundRect(lbl.sx - tw / 2, lbl.sy - 10, tw, 20, 7);
      c.fill();
      c.fillStyle = '#fde68a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, lbl.sx, lbl.sy);
      c.restore();
    },
  });

  // 3) 6 Mission Educational Kiosk Tables
  HUE03_ZONES.filter((z) => z.missionId).forEach((zone) => {
    const cx = zone.center.x;
    const cy = zone.center.y;
    sortList.push({
      depth: cx + cy,
      draw: (c) => {
        drawIsoPrism(c, cx - 4, cy - 3, cx + 4, cy + 3, 0, 2.0, '#d8bc8e', '#7e4a28', '#5e341a', camera, width, height);
        const top = projectHue03Iso(cx, cy, 3.8, camera, width, height);
        const done = zone.missionId ? state.completedMissions.has(zone.missionId) : false;
        c.save();
        c.font = `700 ${Math.max(10, Math.round(10.5 * camera.zoom))}px system-ui, sans-serif`;
        const text = `${done ? '✓ ' : ''}${zone.shortLabel}`;
        const tw = c.measureText(text).width + 12;
        c.fillStyle = done ? 'rgba(20, 83, 65, 0.92)' : 'rgba(255, 250, 238, 0.94)';
        c.strokeStyle = done ? '#34d399' : '#c69943';
        c.lineWidth = 1.4;
        c.beginPath();
        c.roundRect(top.sx - tw / 2, top.sy - 10, tw, 20, 7);
        c.fill();
        c.stroke();
        c.fillStyle = done ? '#f0fdf4' : '#231914';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(text, top.sx, top.sy);
        c.restore();
      },
    });
  });

  // 4) 5 Independent Living Citadel NPCs
  HUE03_NPCS.forEach((npc, idx) => {
    const pos = evalNpc(npc, state.elapsedSec, state.reducedMotion);
    const blink = !state.reducedMotion && ((state.elapsedSec + idx * 1.4) % 4.4) > 4.25;
    sortList.push({
      depth: pos.x + pos.y,
      draw: (c) => {
        const foot = projectHue03Iso(pos.x, pos.y, 0.1, camera, width, height);
        drawIsometricActor(c, {
          footX: foot.sx,
          footY: foot.sy,
          scale: camera.zoom * 0.9,
          facing: vectorToCardinal8(pos.fx, pos.fy, 'S'),
          animState: pos.walking ? 'WALK' : npc.isGuide ? 'WAVE' : 'IDLE',
          animPhase: state.elapsedSec + idx * 1.2,
          isBlinking: blink,
          displayName: npc.isGuide ? npc.name : undefined,
          gender: npc.isFemale ? 'FEMALE' : 'MALE',
          roleArchetype: npc.isStudent ? 'STUDENT' : npc.isGuide ? 'LIBRARIAN' : 'TEACHER',
          isAdult: !npc.isStudent,
          isGuide: npc.isGuide,
          skinColor: '#eab990',
          hairColor: '#241a14',
          shirtColor: npc.shirtColor,
          trimColor: npc.trimColor,
          pantsColor: npc.pantsColor,
          hasNotebook: true,
          reducedMotion: state.reducedMotion,
        });
      },
    });
  });

  // 5) Player Character with true persisted appearance
  const playerSkin = getSkinPalette(state.player.config.skinToneId).base;
  const playerHair = getHairPalette(state.player.config.hairColorId).base;
  const playerBlink = !state.reducedMotion && (state.elapsedSec % 4.1) > 3.96;

  sortList.push({
    depth: state.player.x + state.player.y,
    draw: (c) => {
      const foot = projectHue03Iso(state.player.x, state.player.y, 0.1, camera, width, height);
      drawIsometricActor(c, {
        footX: foot.sx,
        footY: foot.sy,
        scale: camera.zoom * 0.95,
        facing: vectorToCardinal8(state.player.facingX, state.player.facingY, 'S'),
        animState: state.player.isWalking ? 'WALK' : 'IDLE',
        animPhase: state.elapsedSec,
        isBlinking: playerBlink,
        displayName: state.player.config.displayName,
        gender: state.player.config.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
        roleArchetype: 'STUDENT',
        isPlayer: true,
        skinColor: playerSkin,
        hairColor: playerHair,
        outfitId: state.player.config.outfitId,
        accessoryIds: state.player.config.accessoryIds,
        reducedMotion: state.reducedMotion,
      });
    },
  });

  sortList.sort((a, b) => a.depth - b.depth);
  for (const item of sortList) {
    item.draw(ctx);
  }
}