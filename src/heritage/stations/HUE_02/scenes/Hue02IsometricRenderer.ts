import type { CharacterConfigModel } from '../../../../features/character';
import { getHairPalette, getSkinPalette } from '../../../../features/character/utils/characterKinematics';
import {
  drawIsometricActor,
  drawPainterlyHeritageTree,
} from '../../../../features/character/utils/isometricActorPainter';
import { vectorToCardinal8 } from '../../../../features/school/isometric/LivingNpcSystem';
import type { Hue02MissionId } from '../station.config';

/**
 * Phase 11 — 2.5D Hand-Painted Orthographic Isometric Space for Station 02 (`HUE-02`: Theo dòng lịch sử).
 * Inspired by Núi Bân terraced pine slope & Thuận Hóa – Phú Xuân Chronicle Archive (pedagogical simulation).
 * - 6 interactive zones (1 Guide + 5 Mission Workbenches).
 * - 4 independent living NPCs walking along stone terrace paths with occlusion sorting.
 * - Full player avatar outfit, skin, hair, and accessory persistence.
 */

export interface Hue02Point {
  x: number;
  y: number;
}

export interface Hue02ZoneSpec {
  zoneId: string;
  label: string;
  shortLabel: string;
  description: string;
  center: Hue02Point;
  interactPoint: Hue02Point;
  interactRadius: number;
  missionId?: Hue02MissionId;
  isGuide?: boolean;
  accentColor: string;
}

export const HUE02_PLAYER_SPAWN: Hue02Point = { x: 24, y: 78 };

export const HUE02_ZONES: readonly Hue02ZoneSpec[] = [
  {
    zoneId: 'Z_GUIDE',
    label: 'Điểm đón · Người giữ sử liệu',
    shortLabel: 'Người giữ sử liệu',
    description: 'Lối lên đồi thông mô phỏng Núi Bân, nơi Người giữ sử liệu đón học sinh và mở lộ trình 5 nhiệm vụ.',
    center: { x: 28, y: 69 },
    interactPoint: { x: 28, y: 73 },
    interactRadius: 11,
    isGuide: true,
    accentColor: '#9c2824',
  },
  {
    zoneId: 'Z_M01',
    label: 'Bàn Dòng thời gian · H02_M01',
    shortLabel: 'M01 · Cỗ máy thời gian',
    description: 'Bàn trục thời gian khắc mốc 1306–1601 (Lớp 7) và 1687–1788 (Lớp 8).',
    center: { x: 24, y: 40 },
    interactPoint: { x: 26, y: 48 },
    interactRadius: 12,
    missionId: 'H02_M01',
    accentColor: '#b45309',
  },
  {
    zoneId: 'Z_M02',
    label: 'Bàn Ghép tư liệu · H02_M02',
    shortLabel: 'M02 · Mảnh ghép Thuận Hóa',
    description: 'Bàn bản đồ học tập sắp xếp 4 chặng lịch sử hình thành Thuận Hóa (Lớp 7 chính khóa · Lớp 8 mở rộng).',
    center: { x: 48, y: 62 },
    interactPoint: { x: 48, y: 70 },
    interactRadius: 12,
    missionId: 'H02_M02',
    accentColor: '#0f766e',
  },
  {
    zoneId: 'Z_M03',
    label: 'Tủ Hồ sơ nhân vật · H02_M03',
    shortLabel: 'M03 · Nhân vật bí ẩn',
    description: 'Tủ gỗ lưu trữ hồ sơ nhân vật lịch sử Thuận Hóa – Phú Xuân.',
    center: { x: 52, y: 34 },
    interactPoint: { x: 52, y: 43 },
    interactRadius: 12,
    missionId: 'H02_M03',
    accentColor: '#7c2d12',
  },
  {
    zoneId: 'Z_M04',
    label: 'Bàn Nghiên cứu sử liệu · H02_M04',
    shortLabel: 'M04 · Sử liệu biết nói',
    description: 'Khu phân tích bằng chứng lịch sử và viết lập luận ngắn theo Rubric 0–2.',
    center: { x: 74, y: 58 },
    interactPoint: { x: 72, y: 67 },
    interactRadius: 12,
    missionId: 'H02_M04',
    accentColor: '#1d4ed8',
  },
  {
    zoneId: 'Z_M05',
    label: 'Bàn Sử ký · H02_M05',
    shortLabel: 'M05 · Khôi phục sử ký',
    description: 'Đình Sử ký trên bậc cao nơi ghép trọn Mốc – Sự kiện – Ý nghĩa và lưu Trang sử ký điện tử.',
    center: { x: 74, y: 28 },
    interactPoint: { x: 71, y: 37 },
    interactRadius: 13,
    missionId: 'H02_M05',
    accentColor: '#9c2824',
  },
];

interface RectCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const HUE02_COLLIDERS: readonly RectCollider[] = [
  { minX: 19, maxX: 29, minY: 36, maxY: 44 }, // Bàn M01
  { minX: 43, maxX: 53, minY: 58, maxY: 66 }, // Bàn M02
  { minX: 47, maxX: 57, minY: 30, maxY: 38 }, // Tủ M03
  { minX: 69, maxX: 79, minY: 54, maxY: 62 }, // Bàn M04
  { minX: 68, maxX: 80, minY: 22, maxY: 32 }, // Đình Sử ký M05
];

export function clampHue02Movement(from: Hue02Point, to: Hue02Point): Hue02Point {
  const clampedX = Math.max(8, Math.min(92, to.x));
  const clampedY = Math.max(12, Math.min(90, to.y));
  const collides = (x: number, y: number) =>
    HUE02_COLLIDERS.some((c) => x >= c.minX && x <= c.maxX && y >= c.minY && y <= c.maxY);

  if (!collides(clampedX, clampedY)) return { x: clampedX, y: clampedY };
  if (!collides(clampedX, from.y)) return { x: clampedX, y: from.y };
  if (!collides(from.x, clampedY)) return { x: from.x, y: clampedY };
  return from;
}

interface LivingArchiveNpc {
  id: string;
  name: string;
  isGuide?: boolean;
  isFemale?: boolean;
  isStudent?: boolean;
  shirtColor: string;
  pantsColor: string;
  trimColor: string;
  waypoints: readonly Hue02Point[];
  speed: number;
  phaseOffset: number;
}

const HUE02_NPCS: readonly LivingArchiveNpc[] = [
  {
    id: 'NPC_H02_ARCHIVIST',
    name: 'Người giữ sử liệu',
    isGuide: true,
    shirtColor: '#7c2d23',
    pantsColor: '#2c221d',
    trimColor: '#d9a441',
    waypoints: [
      { x: 29, y: 67 },
      { x: 32, y: 65 },
      { x: 28, y: 68 },
    ],
    speed: 3.4,
    phaseOffset: 0,
  },
  {
    id: 'NPC_H02_RESEARCHER',
    name: 'Cô Lan · Cán bộ lưu trữ',
    isFemale: true,
    shirtColor: '#264f47',
    pantsColor: '#1f2937',
    trimColor: '#e5b75a',
    waypoints: [
      { x: 42, y: 44 },
      { x: 60, y: 45 },
      { x: 54, y: 50 },
    ],
    speed: 4.8,
    phaseOffset: 2.1,
  },
  {
    id: 'NPC_H02_STU_1',
    name: 'Bạn Nam · Lớp 7',
    isStudent: true,
    shirtColor: '#ffffff',
    pantsColor: '#1e2f4d',
    trimColor: '#f37021',
    waypoints: [
      { x: 34, y: 56 },
      { x: 40, y: 68 },
      { x: 32, y: 61 },
    ],
    speed: 5.2,
    phaseOffset: 4.3,
  },
  {
    id: 'NPC_H02_STU_2',
    name: 'Bạn Linh · Lớp 8',
    isFemale: true,
    isStudent: true,
    shirtColor: '#ffffff',
    pantsColor: '#1e2f4d',
    trimColor: '#f37021',
    waypoints: [
      { x: 62, y: 50 },
      { x: 66, y: 64 },
      { x: 60, y: 58 },
    ],
    speed: 4.9,
    phaseOffset: 6.4,
  },
];

const ISO_TILE_W = 18.5;
const ISO_TILE_H = 10.2;

export function projectHue02Iso(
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

export function unprojectHue02Iso(
  sx: number,
  sy: number,
  camera: { x: number; y: number; zoom: number },
  viewportW: number,
  viewportH: number,
): Hue02Point {
  const rx = (sx - viewportW * 0.5) / (ISO_TILE_W * 0.5 * camera.zoom);
  const ry = (sy - viewportH * 0.55) / (ISO_TILE_H * 0.5 * camera.zoom);
  return {
    x: camera.x + (rx + ry) * 0.5,
    y: camera.y + (ry - rx) * 0.5,
  };
}

function evalNpcAt(npc: LivingArchiveNpc, elapsedSec: number, reducedMotion: boolean) {
  if (reducedMotion || npc.waypoints.length < 2) {
    return { x: npc.waypoints[0].x, y: npc.waypoints[0].y, fx: 0, fy: 1, walking: false };
  }
  const segDuration = 5.5;
  const pauseDuration = 3.2;
  const cycle = segDuration + pauseDuration;
  const total = cycle * npc.waypoints.length;
  const t = ((elapsedSec + npc.phaseOffset) % total + total) % total;
  const segIdx = Math.floor(t / cycle);
  const localT = t - segIdx * cycle;
  const from = npc.waypoints[segIdx];
  const to = npc.waypoints[(segIdx + 1) % npc.waypoints.length];
  if (localT > segDuration) {
    return { x: to.x, y: to.y, fx: to.x - from.x, fy: to.y - from.y, walking: false };
  }
  const p = localT / segDuration;
  const smooth = p * p * (3 - 2 * p);
  return {
    x: from.x + (to.x - from.x) * smooth,
    y: from.y + (to.y - from.y) * smooth,
    fx: to.x - from.x,
    fy: to.y - from.y,
    walking: true,
  };
}

export interface Hue02RenderState {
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
  hoveredZoneId: string | null;
  clickRipple: { x: number; y: number; startedAt: number } | null;
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  h: number,
  topFill: string,
  leftFill: string,
  rightFill: string,
  camera: { x: number; y: number; zoom: number },
  w: number,
  vh: number,
) {
  const b0 = projectHue02Iso(x0, y0, 0, camera, w, vh);
  const b1 = projectHue02Iso(x1, y0, 0, camera, w, vh);
  const b2 = projectHue02Iso(x1, y1, 0, camera, w, vh);
  const b3 = projectHue02Iso(x0, y1, 0, camera, w, vh);

  const t0 = projectHue02Iso(x0, y0, h, camera, w, vh);
  const t1 = projectHue02Iso(x1, y0, h, camera, w, vh);
  const t2 = projectHue02Iso(x1, y1, h, camera, w, vh);
  const t3 = projectHue02Iso(x0, y1, h, camera, w, vh);

  // Left face
  ctx.fillStyle = leftFill;
  ctx.beginPath();
  ctx.moveTo(b3.sx, b3.sy);
  ctx.lineTo(b2.sx, b2.sy);
  ctx.lineTo(t2.sx, t2.sy);
  ctx.lineTo(t3.sx, t3.sy);
  ctx.closePath();
  ctx.fill();

  // Right face
  ctx.fillStyle = rightFill;
  ctx.beginPath();
  ctx.moveTo(b1.sx, b1.sy);
  ctx.lineTo(b2.sx, b2.sy);
  ctx.lineTo(t2.sx, t2.sy);
  ctx.lineTo(t1.sx, t1.sy);
  ctx.closePath();
  ctx.fill();

  // Top face
  ctx.fillStyle = topFill;
  ctx.beginPath();
  ctx.moveTo(t0.sx, t0.sy);
  ctx.lineTo(t1.sx, t1.sy);
  ctx.lineTo(t2.sx, t2.sy);
  ctx.lineTo(t3.sx, t3.sy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(42, 28, 18, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function renderHue02IsometricScene(
  ctx: CanvasRenderingContext2D,
  state: Hue02RenderState,
): void {
  const { width, height, camera } = state;

  // Warm late-afternoon Huế sky gradient over Núi Bân pine hills
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#c8d9e6');
  sky.addColorStop(0.38, '#ebd9be');
  sky.addColorStop(1, '#d8c5a0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Distant painterly pine hills (Núi Bân inspired backdrop)
  ctx.fillStyle = 'rgba(72, 99, 82, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.42);
  ctx.quadraticCurveTo(width * 0.22, height * 0.24, width * 0.5, height * 0.36);
  ctx.quadraticCurveTo(width * 0.78, height * 0.2, width, height * 0.34);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Main isometric terraced grass & stone ground diamond
  const c0 = projectHue02Iso(4, 4, 0, camera, width, height);
  const c1 = projectHue02Iso(96, 4, 0, camera, width, height);
  const c2 = projectHue02Iso(96, 96, 0, camera, width, height);
  const c3 = projectHue02Iso(4, 96, 0, camera, width, height);

  const groundGrad = ctx.createLinearGradient(c0.sx, c0.sy, c2.sx, c2.sy);
  groundGrad.addColorStop(0, '#9cb17c');
  groundGrad.addColorStop(0.5, '#b6be8c');
  groundGrad.addColorStop(1, '#a2b07d');
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.moveTo(c0.sx, c0.sy);
  ctx.lineTo(c1.sx, c1.sy);
  ctx.lineTo(c2.sx, c2.sy);
  ctx.lineTo(c3.sx, c3.sy);
  ctx.closePath();
  ctx.fill();

  // Warm limestone courtyard terrace (upper chronicle plateau)
  const p0 = projectHue02Iso(14, 18, 0.1, camera, width, height);
  const p1 = projectHue02Iso(86, 18, 0.1, camera, width, height);
  const p2 = projectHue02Iso(86, 82, 0.1, camera, width, height);
  const p3 = projectHue02Iso(14, 82, 0.1, camera, width, height);
  ctx.fillStyle = '#e5d5b5';
  ctx.beginPath();
  ctx.moveTo(p0.sx, p0.sy);
  ctx.lineTo(p1.sx, p1.sy);
  ctx.lineTo(p2.sx, p2.sy);
  ctx.lineTo(p3.sx, p3.sy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#bfa67a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle paved pathways connecting all 6 zones
  ctx.strokeStyle = 'rgba(139, 111, 71, 0.34)';
  ctx.lineWidth = 10 * camera.zoom;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const pathOrder = ['Z_GUIDE', 'Z_M01', 'Z_M03', 'Z_M05', 'Z_M04', 'Z_M02', 'Z_GUIDE'];
  pathOrder.forEach((zid, idx) => {
    const z = HUE02_ZONES.find((item) => item.zoneId === zid)!;
    const pt = projectHue02Iso(z.interactPoint.x, z.interactPoint.y, 0.12, camera, width, height);
    if (idx === 0) ctx.moveTo(pt.sx, pt.sy);
    else ctx.lineTo(pt.sx, pt.sy);
  });
  ctx.stroke();

  // Subtle zone interaction rings
  for (const zone of HUE02_ZONES) {
    const isCompleted = zone.missionId ? state.completedMissions.has(zone.missionId) : false;
    const isActive = state.activeZoneId === zone.zoneId || state.hoveredZoneId === zone.zoneId;
    const pt = projectHue02Iso(zone.interactPoint.x, zone.interactPoint.y, 0.15, camera, width, height);
    const pulse = state.reducedMotion ? 1 : 1 + Math.sin(state.elapsedSec * 2.8) * 0.08;
    ctx.save();
    ctx.strokeStyle = isCompleted
      ? 'rgba(22, 133, 95, 0.72)'
      : isActive
        ? zone.accentColor
        : 'rgba(156, 40, 36, 0.42)';
    ctx.lineWidth = isActive ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(pt.sx, pt.sy, 22 * camera.zoom * pulse, 12 * camera.zoom * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Click ripple
  if (state.clickRipple) {
    const age = state.elapsedSec - state.clickRipple.startedAt;
    if (age >= 0 && age < 0.7) {
      const rp = projectHue02Iso(state.clickRipple.x, state.clickRipple.y, 0.15, camera, width, height);
      ctx.strokeStyle = `rgba(156, 40, 36, ${Math.max(0, 0.65 - age)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rp.sx, rp.sy, (10 + age * 28) * camera.zoom, (6 + age * 15) * camera.zoom, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Depth-sorted entities (workbenches, pavilion, trees, NPCs, player)
  const sortList: Array<{ depth: number; draw: (c: CanvasRenderingContext2D) => void }> = [];

  // Pine / Heritage trees around Núi Bân perimeter
  const trees: Array<{ x: number; y: number; s: number; kind: 'BANYAN' | 'PALM' | 'SHRUB' }> = [
    { x: 10, y: 20, s: 1.15, kind: 'BANYAN' },
    { x: 12, y: 54, s: 0.95, kind: 'SHRUB' },
    { x: 16, y: 86, s: 1.05, kind: 'BANYAN' },
    { x: 88, y: 16, s: 1.2, kind: 'BANYAN' },
    { x: 90, y: 46, s: 1.05, kind: 'SHRUB' },
    { x: 86, y: 82, s: 1.0, kind: 'BANYAN' },
    { x: 40, y: 12, s: 1.1, kind: 'BANYAN' },
    { x: 60, y: 12, s: 1.15, kind: 'BANYAN' },
  ];
  for (const t of trees) {
    sortList.push({
      depth: t.x + t.y,
      draw: (c) => {
        const p = projectHue02Iso(t.x, t.y, 0, camera, width, height);
        drawPainterlyHeritageTree(c, p.sx, p.sy, t.s * camera.zoom, t.kind, state.elapsedSec, state.reducedMotion);
      },
    });
  }

  // 5 Pedagogical Archive Stations (hand-painted wood tables, cabinet, Chronicle Pavilion)
  const structures = [
    {
      zone: HUE02_ZONES[1], // M01 Bàn Dòng thời gian
      box: [19, 36, 29, 44, 2.2] as const,
      colors: ['#d9b88c', '#8c5a34', '#6d4323'] as const,
      hasCanopy: false,
    },
    {
      zone: HUE02_ZONES[2], // M02 Bàn Ghép tư liệu
      box: [43, 58, 53, 66, 2.1] as const,
      colors: ['#d8c59e', '#7d5636', '#5e3f25'] as const,
      hasCanopy: false,
    },
    {
      zone: HUE02_ZONES[3], // M03 Tủ Hồ sơ
      box: [47, 30, 57, 38, 4.2] as const,
      colors: ['#9b5b33', '#6b381b', '#4d2611'] as const,
      hasCanopy: false,
    },
    {
      zone: HUE02_ZONES[4], // M04 Bàn Nghiên cứu
      box: [69, 54, 79, 62, 2.2] as const,
      colors: ['#dfd1b2', '#825736', '#613e22'] as const,
      hasCanopy: false,
    },
    {
      zone: HUE02_ZONES[5], // M05 Đình Sử ký (Núi Bân terraced platform)
      box: [68, 22, 80, 32, 3.0] as const,
      colors: ['#ceb084', '#7a3428', '#5c231a'] as const,
      hasCanopy: true,
    },
  ];

  for (const st of structures) {
    const [x0, y0, x1, y1, h] = st.box;
    sortList.push({
      depth: (x0 + x1) * 0.5 + (y0 + y1) * 0.5,
      draw: (c) => {
        drawIsoBox(c, x0, y0, x1, y1, h, st.colors[0], st.colors[1], st.colors[2], camera, width, height);
        if (st.hasCanopy) {
          // Traditional tiered dark-crimson tile roof for Chronicle Pavilion
          drawIsoBox(c, x0 - 1, y0 - 1, x1 + 1, y1 + 1, h + 2.8, '#9b2c25', '#781f1a', '#591612', camera, width, height);
        }
        // Subtle floating label above table
        const top = projectHue02Iso((x0 + x1) * 0.5, (y0 + y1) * 0.5, h + (st.hasCanopy ? 4.4 : 2.1), camera, width, height);
        const done = st.zone.missionId ? state.completedMissions.has(st.zone.missionId) : false;
        c.save();
        c.font = `700 ${Math.max(10, Math.round(11 * camera.zoom))}px system-ui, sans-serif`;
        const text = `${done ? '✓ ' : ''}${st.zone.shortLabel}`;
        const tw = c.measureText(text).width + 14;
        c.fillStyle = done ? 'rgba(20, 83, 65, 0.92)' : 'rgba(255, 250, 238, 0.94)';
        c.strokeStyle = done ? '#34d399' : '#c69943';
        c.lineWidth = 1.4;
        c.beginPath();
        c.roundRect(top.sx - tw / 2, top.sy - 11, tw, 22, 8);
        c.fill();
        c.stroke();
        c.fillStyle = done ? '#f0fdf4' : '#2b1e16';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(text, top.sx, top.sy);
        c.restore();
      },
    });
  }

  // Independent Living NPCs
  HUE02_NPCS.forEach((npc, idx) => {
    const pos = evalNpcAt(npc, state.elapsedSec, state.reducedMotion);
    const blink = !state.reducedMotion && ((state.elapsedSec + idx * 1.3) % 4.3) > 4.15;
    sortList.push({
      depth: pos.x + pos.y,
      draw: (c) => {
        const foot = projectHue02Iso(pos.x, pos.y, 0.1, camera, width, height);
        drawIsometricActor(c, {
          footX: foot.sx,
          footY: foot.sy,
          scale: camera.zoom * 0.92,
          facing: vectorToCardinal8(pos.fx, pos.fy, 'S'),
          animState: pos.walking ? 'WALK' : npc.isGuide ? 'WAVE' : 'IDLE',
          animPhase: state.elapsedSec + idx * 1.4,
          isBlinking: blink,
          displayName: npc.isGuide ? npc.name : undefined,
          gender: npc.isFemale ? 'FEMALE' : 'MALE',
          roleArchetype: npc.isStudent ? 'STUDENT' : npc.isGuide ? 'LIBRARIAN' : 'TEACHER',
          isAdult: !npc.isStudent,
          isGuide: npc.isGuide,
          skinColor: '#eab990',
          hairColor: '#261b15',
          shirtColor: npc.shirtColor,
          trimColor: npc.trimColor,
          pantsColor: npc.pantsColor,
          hasNotebook: true,
          reducedMotion: state.reducedMotion,
        });
      },
    });
  });

  // Player character with true persisted outfit/skin/hair/accessories
  const playerSkin = getSkinPalette(state.player.config.skinToneId).base;
  const playerHair = getHairPalette(state.player.config.hairColorId).base;
  const playerBlink = !state.reducedMotion && (state.elapsedSec % 4.1) > 3.96;

  sortList.push({
    depth: state.player.x + state.player.y,
    draw: (c) => {
      const foot = projectHue02Iso(state.player.x, state.player.y, 0.1, camera, width, height);
      drawIsometricActor(c, {
        footX: foot.sx,
        footY: foot.sy,
        scale: camera.zoom * 0.96,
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