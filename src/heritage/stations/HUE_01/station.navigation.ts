/**
 * Phase 10 §08, §09, §13 & §21: Authoritative 2.5D Isometric Navigation, Zones,
 * Collision Footprints, A* Pathfinding, and Independent Living NPCs for Station 01 (`HUE-01`).
 *
 * WORLD COORDINATE SYSTEM:
 *   x ∈ [4 .. 96]  (West → East, isometric down-right axis)
 *   y ∈ [4 .. 96]  (North → South, isometric down-left axis)
 *
 * LAYOUT DESIGN (§08):
 * - Clearly distinguishes:
 *   (1) Representative Heritage Zone (Zone F: Tháp Phú Diên fenced monument + observatory deck)
 *   (2) Simulated Educational Archaeology Zones (Zone B Excavation Pit, Zone C Lab, Zone D Restoration)
 *   (3) Educational Exhibition & Orientation Zones (Zone A Arrival, Zone E Timeline Pavilion)
 * - NEVER places Liễu Cốc, Thành Lồi, or Vân Trạch Hòa physically beside Tháp Phú Diên!
 * - Blocks walking through Tháp Phú Diên, wooden pit frames, lab canopies, and rock/tree props.
 */

export interface WorldPoint {
  x: number;
  y: number;
}

export interface RectCollider {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export type Hue01ZoneId = 'ZONE_A' | 'ZONE_B' | 'ZONE_C' | 'ZONE_D' | 'ZONE_E' | 'ZONE_F';

export interface Hue01ZoneAnchor {
  zoneId: Hue01ZoneId;
  title: string;
  shortLabel: string;
  classification: 'DI_TICH_TAI_HIEN' | 'KHAO_CO_MO_PHONG' | 'TRUNG_BAY_HOC_TAP';
  classificationLabel: string;
  description: string;
  /** Center visual prop position */
  center: WorldPoint;
  /** Guaranteed walkable interaction stand point */
  interactPoint: WorldPoint;
  interactRadius: number;
  associatedMissionId?: 'H01_M01' | 'H01_M02' | 'H01_M03' | 'H01_M04' | 'H01_M05';
  isMainGuideZone?: boolean;
}

export const HUE01_WORLD_BOUNDS = {
  minX: 6,
  maxX: 94,
  minY: 6,
  maxY: 94,
} as const;

export const HUE01_PLAYER_SPAWN: WorldPoint = { x: 24, y: 78 };

export const HUE01_ZONES: readonly Hue01ZoneAnchor[] = [
  {
    zoneId: 'ZONE_A',
    title: 'Khu vực A · Điểm đến & Nhà khảo cổ học',
    shortLabel: 'Điểm đến · Nhà khảo cổ',
    classification: 'TRUNG_BAY_HOC_TAP',
    classificationLabel: 'Lối tiếp cận & Hướng dẫn học tập',
    description:
      'Lối vào khu di sản rợp bóng cây xanh, nơi Nhà khảo cổ học đón tiếp và giao lộ trình 5 nhiệm vụ khám phá.',
    center: { x: 28, y: 69 },
    interactPoint: { x: 28, y: 72 },
    interactRadius: 11,
    isMainGuideZone: true,
  },
  {
    zoneId: 'ZONE_B',
    title: 'Khu vực B · Hố khai quật mô phỏng',
    shortLabel: 'M01 · Khai quật',
    classification: 'KHAO_CO_MO_PHONG',
    classificationLabel: 'Khu trải nghiệm khảo cổ mô phỏng',
    description:
      'Hố khảo cổ giáo dục chia 4 ô đất cát cùng bàn dụng cụ chổi, khay hiện vật và sổ ghi chép (H01_M01).',
    center: { x: 23, y: 38 },
    interactPoint: { x: 25, y: 50 },
    interactRadius: 12,
    associatedMissionId: 'H01_M01',
  },
  {
    zoneId: 'ZONE_C',
    title: 'Khu vực C · Khu kiểm kê hiện vật',
    shortLabel: 'M02 · Phân loại',
    classification: 'KHAO_CO_MO_PHONG',
    classificationLabel: 'Khu trải nghiệm khảo cổ mô phỏng',
    description:
      'Mái che dã chiến đặt bàn phân tích gỗ, kính lúp, thẻ xuất xứ và 3 khay lưu trữ hiện vật (H01_M02).',
    center: { x: 50, y: 62 },
    interactPoint: { x: 50, y: 72 },
    interactRadius: 12,
    associatedMissionId: 'H01_M02',
  },
  {
    zoneId: 'ZONE_D',
    title: 'Khu vực D · Xưởng phục dựng',
    shortLabel: 'M03 · Phục dựng',
    classification: 'KHAO_CO_MO_PHONG',
    classificationLabel: 'Khu trải nghiệm khảo cổ mô phỏng',
    description:
      'Bàn phục dựng trải vải lanh trưng bày mảnh gốm và mô hình mộ chum văn hóa Sa Huỳnh (H01_M03).',
    center: { x: 75, y: 66 },
    interactPoint: { x: 67, y: 72 },
    interactRadius: 12,
    associatedMissionId: 'H01_M03',
  },
  {
    zoneId: 'ZONE_E',
    title: 'Khu vực E · Không gian dòng thời gian',
    shortLabel: 'M04 · Thời gian',
    classification: 'TRUNG_BAY_HOC_TAP',
    classificationLabel: 'Khu trưng bày & học tập theo kịch bản giáo dục',
    description:
      'Gian trưng bày ngoài trời với bàn cuộn giấy cổ và 3 cụm hồ sơ dấu mốc lịch sử Huế cổ (H01_M04).',
    center: { x: 77, y: 38 },
    interactPoint: { x: 68, y: 45 },
    interactRadius: 12,
    associatedMissionId: 'H01_M04',
  },
  {
    zoneId: 'ZONE_F',
    title: 'Khu vực F · Tháp Phú Diên & Album Chăm-pa',
    shortLabel: 'M05 · Tháp Phú Diên',
    classification: 'DI_TICH_TAI_HIEN',
    classificationLabel: 'Tái hiện di tích đại diện + Album tư liệu',
    description:
      'Khu bảo vệ di tích Tháp Phú Diên có dây rào tôn trọng và bảng album tư liệu về Liễu Cốc, Thành Lồi, Vân Trạch Hòa (H01_M05).',
    center: { x: 50, y: 24 },
    interactPoint: { x: 50, y: 40 },
    interactRadius: 13,
    associatedMissionId: 'H01_M05',
  },
];

/**
 * Solid physical footprints — player & NPCs NEVER walk through Tháp Phú Diên,
 * excavation wooden frames, research tables, or signage boards (§21).
 */
export const HUE01_COLLIDERS: readonly RectCollider[] = [
  // Zone F: Tháp Phú Diên fenced monument sanctuary (no climbing or walking through!)
  { id: 'col_phu_dien_tower', label: 'Khu bảo vệ Tháp Phú Diên', minX: 37, maxX: 63, minY: 11, maxY: 35 },
  // Zone B: Wooden gridded simulated excavation pit
  { id: 'col_excavation_pit', label: 'Khung hố khai quật mô phỏng', minX: 13, maxX: 33, minY: 29, maxY: 45 },
  // Zone C: Archaeological lab table & trays
  { id: 'col_lab_table', label: 'Bàn kiểm kê hiện vật', minX: 43, maxX: 57, minY: 57, maxY: 66 },
  // Zone D: Ceramic restoration workbench
  { id: 'col_restoration_bench', label: 'Bàn xưởng phục dựng', minX: 70, maxX: 84, minY: 60, maxY: 70 },
  // Zone E: Timeline scroll pavilion table
  { id: 'col_timeline_table', label: 'Bàn trục thời gian', minX: 71, maxX: 85, minY: 32, maxY: 42 },
  // Zone A: Heritage welcome signboard
  { id: 'col_welcome_sign', label: 'Biển giới thiệu địa điểm', minX: 14, maxX: 22, minY: 66, maxY: 72 },
  // Decorative perimeter vegetation / coastal dune boulders
  { id: 'col_palm_nw', label: 'Cụm cây ven cát Tây Bắc', minX: 7, maxX: 13, minY: 10, maxY: 18 },
  { id: 'col_palm_ne', label: 'Cụm cây ven cát Đông Bắc', minX: 85, maxX: 93, minY: 10, maxY: 19 },
];

export type LivingNpcRole =
  | 'ARCHAEOLOGIST_GUIDE'
  | 'RESEARCHER'
  | 'SITE_STAFF'
  | 'VISITING_STUDENT'
  | 'VISITOR'
  | 'EXPERIENCE_COORDINATOR';

export interface Hue01NpcSpec {
  id: string;
  name: string;
  roleTitle: string;
  roleKind: LivingNpcRole;
  shirtColor: string;
  pantsColor: string;
  accentColor: string;
  hasHat?: boolean;
  hasNotebook?: boolean;
  waypoints: readonly { x: number; y: number; pauseSec: number; action: 'WAIT' | 'OBSERVE' | 'NOTE' | 'TALK' }[];
  phaseOffsetSec: number;
  speed: number;
  ambientLine: string;
}

/**
 * Main Guide + 6 independent living heritage NPCs (§12–§13).
 * Every NPC respects monument rope barriers — ZERO touching, climbing, or digging real heritage!
 */
export const HUE01_LIVING_NPCS: readonly Hue01NpcSpec[] = [
  {
    id: 'NPC_H01_ARCHAEOLOGIST',
    name: 'Nhà khảo cổ học',
    roleTitle: 'Hướng dẫn viên khảo cổ',
    roleKind: 'ARCHAEOLOGIST_GUIDE',
    shirtColor: '#e6d7b9',
    pantsColor: '#8d7352',
    accentColor: '#b34b2b',
    hasHat: true,
    hasNotebook: true,
    waypoints: [
      { x: 29, y: 67, pauseSec: 6.5, action: 'WAIT' },
      { x: 32, y: 64, pauseSec: 4.0, action: 'NOTE' },
      { x: 29, y: 67, pauseSec: 5.5, action: 'OBSERVE' },
    ],
    phaseOffsetSec: 0,
    speed: 5.5,
    ambientLine: 'Chào em! Hãy lại gần trò chuyện để bắt đầu hành trình khám phá Trạm 01 nhé.',
  },
  {
    id: 'NPC_H01_RESEARCHER',
    name: 'Chị Minh · Nghiên cứu viên',
    roleTitle: 'Cán bộ ghi chép tư liệu',
    roleKind: 'RESEARCHER',
    shirtColor: '#d9e3dc',
    pantsColor: '#3f524c',
    accentColor: '#c9973b',
    hasNotebook: true,
    waypoints: [
      { x: 40, y: 40, pauseSec: 5.2, action: 'OBSERVE' },
      { x: 58, y: 41, pauseSec: 4.8, action: 'NOTE' },
      { x: 49, y: 43, pauseSec: 4.4, action: 'OBSERVE' },
    ],
    phaseOffsetSec: 1.7,
    speed: 6.4,
    ambientLine: 'Chúng mình quan sát Tháp Phú Diên từ ngoài dây bảo vệ và ghi chép kết cấu gạch cổ.',
  },
  {
    id: 'NPC_H01_SITE_STAFF',
    name: 'Anh Hùng · Nhân viên di tích',
    roleTitle: 'Bảo vệ & hướng dẫn tham quan',
    roleKind: 'SITE_STAFF',
    shirtColor: '#2d6355',
    pantsColor: '#273834',
    accentColor: '#e4b85b',
    hasHat: true,
    waypoints: [
      { x: 64, y: 34, pauseSec: 5.0, action: 'OBSERVE' },
      { x: 65, y: 46, pauseSec: 4.2, action: 'WAIT' },
      { x: 56, y: 45, pauseSec: 4.6, action: 'OBSERVE' },
    ],
    phaseOffsetSec: 3.1,
    speed: 6.8,
    ambientLine: 'Xin chào các em học sinh! Nhớ giữ gìn vệ sinh và không chạm tay vào gạch tháp cổ nhé.',
  },
  {
    id: 'NPC_H01_COORDINATOR',
    name: 'Cô Lan · Phụ trách khu trải nghiệm',
    roleTitle: 'Điều phối khu mô phỏng khảo cổ',
    roleKind: 'EXPERIENCE_COORDINATOR',
    shirtColor: '#d98a4e',
    pantsColor: '#4c463d',
    accentColor: '#f4e3c1',
    hasNotebook: true,
    waypoints: [
      { x: 35, y: 50, pauseSec: 4.5, action: 'TALK' },
      { x: 42, y: 69, pauseSec: 5.4, action: 'NOTE' },
      { x: 38, y: 58, pauseSec: 3.8, action: 'WAIT' },
    ],
    phaseOffsetSec: 2.3,
    speed: 6.2,
    ambientLine: 'Khu B, C và D là khu mô phỏng giáo dục để các em thực hành kỹ năng khảo cổ an toàn.',
  },
  {
    id: 'NPC_H01_STUDENT_A',
    name: 'Bạn Nam · Học sinh tham quan',
    roleTitle: 'Học sinh THCS tham quan',
    roleKind: 'VISITING_STUDENT',
    shirtColor: '#f3f5f7',
    pantsColor: '#2c3d59',
    accentColor: '#e8762c',
    hasNotebook: true,
    waypoints: [
      { x: 66, y: 50, pauseSec: 4.8, action: 'OBSERVE' },
      { x: 66, y: 68, pauseSec: 4.0, action: 'NOTE' },
      { x: 58, y: 74, pauseSec: 3.9, action: 'TALK' },
    ],
    phaseOffsetSec: 4.5,
    speed: 7.4,
    ambientLine: 'Mình đang xem lại bảng dòng thời gian để phân biệt văn hóa Sa Huỳnh và Chăm-pa!',
  },
  {
    id: 'NPC_H01_VISITOR_B',
    name: 'Cô Hoa · Khách tham quan',
    roleTitle: 'Khách tìm hiểu di sản Huế',
    roleKind: 'VISITOR',
    shirtColor: '#91b4a0',
    pantsColor: '#4a4037',
    accentColor: '#e5c17d',
    hasHat: true,
    waypoints: [
      { x: 36, y: 82, pauseSec: 5.1, action: 'OBSERVE' },
      { x: 52, y: 82, pauseSec: 4.6, action: 'WAIT' },
      { x: 44, y: 76, pauseSec: 4.2, action: 'OBSERVE' },
    ],
    phaseOffsetSec: 5.8,
    speed: 5.8,
    ambientLine: 'Khung cảnh di tích ven cát yên bình quá, rất phù hợp cho học sinh trải nghiệm lịch sử.',
  },
];

export function isHue01PointWalkable(x: number, y: number, padding = 1.6): boolean {
  if (
    x < HUE01_WORLD_BOUNDS.minX + padding ||
    x > HUE01_WORLD_BOUNDS.maxX - padding ||
    y < HUE01_WORLD_BOUNDS.minY + padding ||
    y > HUE01_WORLD_BOUNDS.maxY - padding
  ) {
    return false;
  }
  for (const c of HUE01_COLLIDERS) {
    if (
      x >= c.minX - padding &&
      x <= c.maxX + padding &&
      y >= c.minY - padding &&
      y <= c.maxY + padding
    ) {
      return false;
    }
  }
  return true;
}

export function resolveHue01Movement(
  current: WorldPoint,
  dx: number,
  dy: number,
): WorldPoint {
  const nextX = current.x + dx;
  const nextY = current.y + dy;
  if (isHue01PointWalkable(nextX, nextY)) {
    return { x: nextX, y: nextY };
  }
  if (isHue01PointWalkable(nextX, current.y)) {
    return { x: nextX, y: current.y };
  }
  if (isHue01PointWalkable(current.x, nextY)) {
    return { x: current.x, y: nextY };
  }
  return current;
}

/**
 * Finds nearest walkable point if a student clicks on a monument or table collider.
 */
export function clampToNearestWalkable(target: WorldPoint): WorldPoint {
  const clamped = {
    x: Math.max(HUE01_WORLD_BOUNDS.minX + 2, Math.min(HUE01_WORLD_BOUNDS.maxX - 2, target.x)),
    y: Math.max(HUE01_WORLD_BOUNDS.minY + 2, Math.min(HUE01_WORLD_BOUNDS.maxY - 2, target.y)),
  };
  if (isHue01PointWalkable(clamped.x, clamped.y)) return clamped;

  for (let r = 2; r <= 28; r += 2) {
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      const cand = {
        x: clamped.x + Math.cos(rad) * r,
        y: clamped.y + Math.sin(rad) * r,
      };
      if (isHue01PointWalkable(cand.x, cand.y)) return cand;
    }
  }
  return { ...HUE01_PLAYER_SPAWN };
}

/**
 * Grid-based A* pathfinding over the 2.5D Station 01 exploration world (step = 2 world units).
 * Guarantees smooth obstacle avoidance around Tháp Phú Diên and all archaeological workstations.
 */
export function findHue01PathAStar(start: WorldPoint, rawGoal: WorldPoint): WorldPoint[] {
  const goal = clampToNearestWalkable(rawGoal);
  const STEP = 2;
  const toGrid = (v: number) => Math.round(v / STEP);
  const toWorld = (g: number) => g * STEP;

  const sx = toGrid(start.x);
  const sy = toGrid(start.y);
  const gx = toGrid(goal.x);
  const gy = toGrid(goal.y);

  if (sx === gx && sy === gy) return [goal];

  const key = (x: number, y: number) => `${x},${y}`;
  const open: Array<{ x: number; y: number; f: number }> = [{ x: sx, y: sy, f: 0 }];
  const cameFrom = new Map<string, { x: number; y: number }>();
  const gScore = new Map<string, number>([[key(sx, sy), 0]]);
  const closed = new Set<string>();

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [1, -1, 1.414],
    [-1, 1, 1.414],
    [-1, -1, 1.414],
  ] as const;

  let iterations = 0;
  const MAX_ITER = 1600;

  while (open.length > 0 && iterations < MAX_ITER) {
    iterations++;
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];
    const cKey = key(cur.x, cur.y);

    if (Math.abs(cur.x - gx) <= 1 && Math.abs(cur.y - gy) <= 1) {
      const path: WorldPoint[] = [goal];
      let trace: { x: number; y: number } | undefined = cur;
      while (trace && !(trace.x === sx && trace.y === sy)) {
        path.push({ x: toWorld(trace.x), y: toWorld(trace.y) });
        trace = cameFrom.get(key(trace.x, trace.y));
      }
      path.reverse();
      return path;
    }

    closed.add(cKey);
    const curG = gScore.get(cKey) ?? 0;

    for (const [ox, oy, cost] of dirs) {
      const nx = cur.x + ox;
      const ny = cur.y + oy;
      const nKey = key(nx, ny);
      if (closed.has(nKey)) continue;
      if (!isHue01PointWalkable(toWorld(nx), toWorld(ny), 1.4)) continue;

      const tentativeG = curG + cost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, { x: cur.x, y: cur.y });
        gScore.set(nKey, tentativeG);
        const h = Math.hypot(gx - nx, gy - ny);
        open.push({ x: nx, y: ny, f: tentativeG + h });
      }
    }
  }

  return [goal];
}

export function findNearestHue01Zone(pos: WorldPoint): { zone: Hue01ZoneAnchor; distance: number } | null {
  let best: { zone: Hue01ZoneAnchor; distance: number } | null = null;
  for (const zone of HUE01_ZONES) {
    const dist = Math.min(
      Math.hypot(pos.x - zone.interactPoint.x, pos.y - zone.interactPoint.y),
      Math.hypot(pos.x - zone.center.x, pos.y - zone.center.y),
    );
    if (dist <= zone.interactRadius && (!best || dist < best.distance)) {
      best = { zone, distance: dist };
    }
  }
  return best;
}

export function evaluateNpcPositionAtTime(
  npc: Hue01NpcSpec,
  elapsedSec: number,
): { x: number; y: number; facingX: number; facingY: number; isWalking: boolean; action: string } {
  const wps = npc.waypoints;
  if (wps.length === 1) {
    return { x: wps[0].x, y: wps[0].y, facingX: 0, facingY: 1, isWalking: false, action: wps[0].action };
  }

  const segments: Array<{
    from: (typeof wps)[number];
    to: (typeof wps)[number];
    pauseSec: number;
    walkSec: number;
  }> = [];
  let totalCycle = 0;

  for (let i = 0; i < wps.length; i++) {
    const from = wps[i];
    const to = wps[(i + 1) % wps.length];
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const walkSec = Math.max(0.4, dist / npc.speed);
    segments.push({ from, to, pauseSec: from.pauseSec, walkSec });
    totalCycle += from.pauseSec + walkSec;
  }

  let t = (elapsedSec + npc.phaseOffsetSec) % totalCycle;
  for (const seg of segments) {
    if (t < seg.pauseSec) {
      return {
        x: seg.from.x,
        y: seg.from.y,
        facingX: seg.to.x - seg.from.x,
        facingY: seg.to.y - seg.from.y,
        isWalking: false,
        action: seg.from.action,
      };
    }
    t -= seg.pauseSec;
    if (t < seg.walkSec) {
      const ratio = t / seg.walkSec;
      return {
        x: seg.from.x + (seg.to.x - seg.from.x) * ratio,
        y: seg.from.y + (seg.to.y - seg.from.y) * ratio,
        facingX: seg.to.x - seg.from.x,
        facingY: seg.to.y - seg.from.y,
        isWalking: true,
        action: 'WALK',
      };
    }
    t -= seg.walkSec;
  }

  return { x: wps[0].x, y: wps[0].y, facingX: 0, facingY: 1, isWalking: false, action: wps[0].action };
}
