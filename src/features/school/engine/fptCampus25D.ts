import { CharacterGender } from '../../../domain/types/enums';
import type { Campus25DZoneId } from '../config/environmentAssetRegistry';

export type { Campus25DZoneId };

export type Campus25DTargetId =
  | 'teacher'
  | 'librarian'
  | 'piano_corner'
  | 'fstar_wall'
  | 'fstar_photos'
  | 'library_glass_poster'
  | 'bookshelf_1'
  | 'bookshelf_2'
  | 'reading_booth'
  | 'discovery_map';

export interface RectBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface PortalTrigger {
  id: string;
  targetZone: Campus25DZoneId;
  bounds: RectBox;
  spawnPoint: { x: number; y: number; facing: 'left' | 'right' };
  hintLabel: string;
}

export interface InteractiveZonePoint {
  id: Campus25DTargetId;
  zone: Campus25DZoneId;
  x: number;
  y: number;
  radius: number;
  label: string;
  actionPrompt: string;
}

export interface AmbientStudentNpcDef {
  id: string;
  zone: Campus25DZoneId;
  gender: CharacterGender;
  outfitId: string;
  hairColorId: 'hair_chestnut' | 'hair_dark_espresso' | 'hair_warm_amber';
  skinToneId: 'skin_bright' | 'skin_natural' | 'skin_warm';
  waypoints: ReadonlyArray<{ x: number; y: number }>;
  speed: number;
  phaseOffsetSec: number;
  pauseDurationSec: number;
}

export interface ZoneLayout25D {
  id: Campus25DZoneId;
  title: string;
  walkBounds: RectBox;
  obstacles: readonly RectBox[];
  portals: readonly PortalTrigger[];
  defaultSpawn: { x: number; y: number; facing: 'left' | 'right' };
  /** Depth perspective scale range [at minY (far), at maxY (near)] */
  scaleRange: [number, number];
  /** Optional viewport-Y floor projection [farFloorY%, nearFloorY%] for photographic scenes with tall upper facades */
  visualYRange?: [number, number];
}

export const CAMPUS_25D_ZONES: Record<Campus25DZoneId, ZoneLayout25D> = {
  // ENV_01: Mặt tiền & Cửa chính FPT School Huế (school-entrance.webp)
  courtyard: {
    id: 'courtyard',
    title: 'FPT School Huế · Cổng chính',
    walkBounds: { minX: 20, maxX: 82, minY: 63, maxY: 91 },
    obstacles: [
      // Left painted steps & shrub area (keeps actors off painted students on far-left steps)
      { minX: 10, maxX: 28, minY: 60, maxY: 75 },
      // Right glass facade planter & painted student standing near far-right glass
      { minX: 72, maxX: 92, minY: 60, maxY: 75 },
      // Teacher personal space collider (prevents walking through Teacher)
      { minX: 35.5, maxX: 41.5, minY: 69, maxY: 74.5 },
    ],
    portals: [
      {
        id: 'portal-courtyard-to-lobby',
        targetZone: 'lobby',
        bounds: { minX: 43, maxX: 57, minY: 62.5, maxY: 66.2 },
        spawnPoint: { x: 46, y: 84, facing: 'right' },
        hintLabel: 'Cửa kính chính vào Sảnh trường',
      },
    ],
    defaultSpawn: { x: 52, y: 86, facing: 'left' },
    scaleRange: [0.58, 0.92],
    visualYRange: [82, 96],
  },

  // ENV_02: Sảnh lớn FPT School Huế với tiểu cảnh 20/11 & đàn piano (school-lobby.webp)
  lobby: {
    id: 'lobby',
    title: 'Sảnh chính FPT School Huế',
    walkBounds: { minX: 12, maxX: 88, minY: 60, maxY: 91 },
    obstacles: [
      // Black upright piano along mid-left wall
      { minX: 20, maxX: 31, minY: 59, maxY: 68.5 },
      // Center 20/11 floral podium & chessboard display (plus painted background teacher at ~x:69%)
      { minX: 36, maxX: 62, minY: 58, maxY: 66.5 },
      { minX: 65, maxX: 73, minY: 59, maxY: 67.5 },
    ],
    portals: [
      {
        id: 'portal-lobby-to-courtyard',
        targetZone: 'courtyard',
        bounds: { minX: 36, maxX: 58, minY: 89.2, maxY: 92 },
        spawnPoint: { x: 50, y: 69, facing: 'right' },
        hintLabel: 'Trở ra Cổng chính FPT School Huế',
      },
      {
        id: 'portal-lobby-to-fstar',
        targetZone: 'fstar_corner',
        bounds: { minX: 11.5, maxX: 18.5, minY: 63, maxY: 76 },
        spawnPoint: { x: 48, y: 86, facing: 'right' },
        hintLabel: 'Góc vinh danh F-STAR CORNER',
      },
      {
        id: 'portal-lobby-to-glass-corridor',
        targetZone: 'library_glass_view',
        bounds: { minX: 83, maxX: 89, minY: 73, maxY: 88 },
        spawnPoint: { x: 22, y: 82, facing: 'right' },
        hintLabel: 'Hành lang Vách kính Thư viện',
      },
      {
        id: 'portal-lobby-to-library',
        targetZone: 'library',
        bounds: { minX: 73.5, maxX: 87.5, minY: 60, maxY: 71 },
        spawnPoint: { x: 76, y: 70, facing: 'left' },
        hintLabel: 'Lối thẳng vào Thư viện FPT School Huế',
      },
    ],
    defaultSpawn: { x: 44, y: 84, facing: 'right' },
    scaleRange: [0.6, 1.04],
    visualYRange: [68, 95],
  },

  // ENV_03: Khu vực F-STAR CORNER (fstar-corner.webp)
  fstar_corner: {
    id: 'fstar_corner',
    title: 'Khu vực F-STAR CORNER',
    walkBounds: { minX: 18, maxX: 82, minY: 73, maxY: 92 },
    obstacles: [
      // Curved blue/red/green display shelves along back wall
      { minX: 18, maxX: 82, minY: 68, maxY: 73.5 },
    ],
    portals: [
      {
        id: 'portal-fstar-to-lobby',
        targetZone: 'lobby',
        bounds: { minX: 34, maxX: 66, minY: 89.5, maxY: 92.5 },
        spawnPoint: { x: 24, y: 76, facing: 'right' },
        hintLabel: 'Quay lại Sảnh chính',
      },
    ],
    defaultSpawn: { x: 48, y: 86, facing: 'right' },
    scaleRange: [0.76, 1.04],
  },

  // ENV_08: Hành lang nhìn qua vách kính Thư viện Thân Thiện (library-glass-view.webp)
  library_glass_view: {
    id: 'library_glass_view',
    title: 'Hành lang Vách kính Thư viện',
    walkBounds: { minX: 12, maxX: 88, minY: 72, maxY: 92 },
    obstacles: [
      // Solid transparent glass partition wall along upper side
      { minX: 10, maxX: 90, minY: 65, maxY: 72.5 },
    ],
    portals: [
      {
        id: 'portal-glass-to-lobby',
        targetZone: 'lobby',
        bounds: { minX: 11.5, maxX: 18, minY: 73, maxY: 91 },
        spawnPoint: { x: 76, y: 80, facing: 'left' },
        hintLabel: 'Trở về Sảnh chính',
      },
      {
        id: 'portal-glass-to-entrance',
        targetZone: 'library_entrance',
        bounds: { minX: 82, maxX: 89, minY: 73, maxY: 91 },
        spawnPoint: { x: 28, y: 84, facing: 'right' },
        hintLabel: 'Tới Cửa kính Phòng Đọc GAMMA 1.01',
      },
    ],
    defaultSpawn: { x: 24, y: 83, facing: 'right' },
    scaleRange: [0.74, 1.04],
  },

  // ENV_04: Cửa kính Phòng Đọc GAMMA 1.01 (library-entrance.webp)
  library_entrance: {
    id: 'library_entrance',
    title: 'Cửa Thư viện · GAMMA 1.01 Phòng Đọc',
    walkBounds: { minX: 18, maxX: 86, minY: 69, maxY: 92 },
    obstacles: [
      // Potted green plants along left side of hallway
      { minX: 12, maxX: 36, minY: 68, maxY: 77 },
      // Solid glass wall to the right of double doors
      { minX: 68, maxX: 90, minY: 68, maxY: 73.5 },
      // Solid glass wall to the left of double doors
      { minX: 36, maxX: 50, minY: 68, maxY: 72.5 },
    ],
    portals: [
      {
        id: 'portal-entrance-to-library',
        targetZone: 'library',
        bounds: { minX: 50.5, maxX: 67.5, minY: 68.5, maxY: 73.5 },
        spawnPoint: { x: 75, y: 72, facing: 'left' },
        hintLabel: 'Bước qua cửa kính vào Thư viện',
      },
      {
        id: 'portal-entrance-to-glass',
        targetZone: 'library_glass_view',
        bounds: { minX: 17.5, maxX: 34, minY: 88.5, maxY: 92.5 },
        spawnPoint: { x: 76, y: 82, facing: 'left' },
        hintLabel: 'Quay lại Hành lang Vách kính',
      },
    ],
    defaultSpawn: { x: 46, y: 85, facing: 'right' },
    scaleRange: [0.68, 1.04],
  },

  // ENV_05: Toàn cảnh Thư viện FPT School Huế (library-main.webp)
  library: {
    id: 'library',
    title: 'Thư viện FPT School Huế',
    walkBounds: { minX: 16, maxX: 87, minY: 61, maxY: 91 },
    obstacles: [
      // Curved white & orange INFORMATION reception desk on front-left (librarian sits behind desk)
      { minX: 4, maxX: 31, minY: 66, maxY: 92 },
      // Round white table & sky-blue chairs on mid-left
      { minX: 32, maxX: 47, minY: 61, maxY: 69 },
      // Central white-orange bookshelf island
      { minX: 58, maxX: 76, minY: 59, maxY: 65.5 },
      // Foreground right bookshelf end-cap
      { minX: 83, maxX: 96, minY: 74, maxY: 92 },
    ],
    portals: [
      {
        id: 'portal-library-to-entrance',
        targetZone: 'library_entrance',
        bounds: { minX: 83.5, maxX: 89, minY: 61, maxY: 71 },
        spawnPoint: { x: 58, y: 78, facing: 'left' },
        hintLabel: 'Cửa kính ra Hành lang Phòng Đọc',
      },
      {
        id: 'portal-library-to-bookshelves',
        targetZone: 'library_bookshelves',
        bounds: { minX: 73, maxX: 83, minY: 70, maxY: 77 },
        spawnPoint: { x: 32, y: 84, facing: 'right' },
        hintLabel: 'Khu giá sách số 1 & số 2',
      },
    ],
    defaultSpawn: { x: 74, y: 72, facing: 'left' },
    scaleRange: [0.62, 1.04],
  },

  // ENV_07: Khu giá sách số 2 và số 1 (library-bookshelves.webp)
  library_bookshelves: {
    id: 'library_bookshelves',
    title: 'Thư viện · Khu Kệ sách số 1 & 2',
    walkBounds: { minX: 16, maxX: 54, minY: 66, maxY: 92 },
    obstacles: [
      // Numbered white-and-orange bookshelves 2 & 1 on the right half
      { minX: 51, maxX: 96, minY: 60, maxY: 94 },
    ],
    portals: [
      {
        id: 'portal-bookshelves-to-library',
        targetZone: 'library',
        bounds: { minX: 16, maxX: 46, minY: 89, maxY: 92.5 },
        spawnPoint: { x: 66, y: 77, facing: 'left' },
        hintLabel: 'Quay lại Không gian Thư viện chính',
      },
    ],
    defaultSpawn: { x: 32, y: 84, facing: 'right' },
    scaleRange: [0.68, 1.04],
  },
};

export const INTERACTIVE_POINTS_25D: readonly InteractiveZonePoint[] = [
  {
    id: 'teacher',
    zone: 'courtyard',
    x: 38.5,
    y: 72,
    radius: 13.5,
    label: 'Cô giáo hướng dẫn',
    actionPrompt: 'Trò chuyện',
  },
  {
    id: 'piano_corner',
    zone: 'lobby',
    x: 26,
    y: 71,
    radius: 11,
    label: 'Góc Âm nhạc & Tiểu cảnh 20/11',
    actionPrompt: 'Quan sát',
  },
  {
    id: 'fstar_wall',
    zone: 'fstar_corner',
    x: 50,
    y: 75,
    radius: 13,
    label: 'Bảng vinh danh F-STAR & Oxford Quality',
    actionPrompt: 'Khám phá',
  },
  {
    id: 'fstar_photos',
    zone: 'fstar_corner',
    x: 24,
    y: 80,
    radius: 11,
    label: 'Tường ảnh Hoạt động FPT School Huế',
    actionPrompt: 'Xem ảnh',
  },
  {
    id: 'library_glass_poster',
    zone: 'library_glass_view',
    x: 42,
    y: 75,
    radius: 12,
    label: 'Vách kính Thư viện Thân Thiện',
    actionPrompt: 'Quan sát',
  },
  {
    id: 'librarian',
    zone: 'library',
    x: 28,
    y: 72,
    radius: 15,
    label: 'Cô thủ thư · Quầy INFORMATION',
    actionPrompt: 'Trò chuyện & Nhận hộ chiếu',
  },
  {
    id: 'bookshelf_1',
    zone: 'library_bookshelves',
    x: 49,
    y: 69,
    radius: 11,
    label: 'Kệ sách số 1 · Lịch sử Việt Nam',
    actionPrompt: 'Xem sách',
  },
  {
    id: 'bookshelf_2',
    zone: 'library_bookshelves',
    x: 49,
    y: 79,
    radius: 11,
    label: 'Kệ sách số 2 · Di sản Huế',
    actionPrompt: 'Xem sách',
  },
  {
    id: 'reading_booth',
    zone: 'library',
    x: 48,
    y: 63,
    radius: 10.5,
    label: 'Góc đọc sách Nhà gỗ',
    actionPrompt: 'Khám phá',
  },
  {
    id: 'discovery_map',
    zone: 'library',
    x: 52,
    y: 80,
    radius: 10,
    label: 'Bản đồ Khám phá Việt Nam',
    actionPrompt: 'Mở bản đồ',
  },
];

/**
 * Asynchronous living student NPCs — placed strictly in open floor corridors
 * so they never overlap painted background figures in ENV_01, ENV_02, or ENV_05.
 */
export const AMBIENT_STUDENT_NPCS: readonly AmbientStudentNpcDef[] = [
  {
    id: 'npc-yard-1',
    zone: 'courtyard',
    gender: CharacterGender.FEMALE,
    outfitId: 'uniform_default',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_bright',
    waypoints: [
      { x: 63, y: 78 },
      { x: 74, y: 83 },
      { x: 66, y: 88 },
    ],
    speed: 5.8,
    phaseOffsetSec: 0,
    pauseDurationSec: 2.8,
  },
  {
    id: 'npc-lobby-1',
    zone: 'lobby',
    gender: CharacterGender.MALE,
    outfitId: 'uniform_default',
    hairColorId: 'hair_chestnut',
    skinToneId: 'skin_warm',
    waypoints: [
      { x: 30, y: 74 },
      { x: 54, y: 74 },
      { x: 46, y: 81 },
    ],
    speed: 5.4,
    phaseOffsetSec: 1.7,
    pauseDurationSec: 3.0,
  },
  {
    id: 'npc-lobby-2',
    zone: 'lobby',
    gender: CharacterGender.FEMALE,
    outfitId: 'outfit_ao_dai_white',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_natural',
    waypoints: [
      { x: 64, y: 75 },
      { x: 74, y: 82 },
    ],
    speed: 4.6,
    phaseOffsetSec: 4.5,
    pauseDurationSec: 3.8,
  },
  {
    id: 'npc-fstar-1',
    zone: 'fstar_corner',
    gender: CharacterGender.FEMALE,
    outfitId: 'uniform_default',
    hairColorId: 'hair_warm_amber',
    skinToneId: 'skin_bright',
    waypoints: [
      { x: 62, y: 79 },
      { x: 71, y: 83 },
    ],
    speed: 4.0,
    phaseOffsetSec: 2.2,
    pauseDurationSec: 4.5,
  },
  {
    id: 'npc-lib-1',
    zone: 'library',
    gender: CharacterGender.MALE,
    outfitId: 'uniform_default',
    hairColorId: 'hair_chestnut',
    skinToneId: 'skin_natural',
    waypoints: [
      { x: 54, y: 69 },
      { x: 62, y: 72 },
    ],
    speed: 3.6,
    phaseOffsetSec: 2.3,
    pauseDurationSec: 5.2,
  },
];

export function isPointInBox(x: number, y: number, box: RectBox): boolean {
  return x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY;
}

export function isWalkablePosition25D(zoneId: Campus25DZoneId, x: number, y: number): boolean {
  const layout = CAMPUS_25D_ZONES[zoneId];
  if (!isPointInBox(x, y, layout.walkBounds)) return false;
  for (const obs of layout.obstacles) {
    if (isPointInBox(x, y, obs)) return false;
  }
  return true;
}

/**
 * Slides movement smoothly along walls/obstacles so the player never clips through
 * desks, glass walls, bookshelves, piano, or NPCs.
 */
export function resolveMovement25D(
  zoneId: Campus25DZoneId,
  fromX: number,
  fromY: number,
  dx: number,
  dy: number,
): { x: number; y: number; moved: boolean } {
  const layout = CAMPUS_25D_ZONES[zoneId];
  const clampX = (v: number) => Math.max(layout.walkBounds.minX, Math.min(layout.walkBounds.maxX, v));
  const clampY = (v: number) => Math.max(layout.walkBounds.minY, Math.min(layout.walkBounds.maxY, v));

  const tryX = clampX(fromX + dx);
  const tryY = clampY(fromY + dy);

  if (isWalkablePosition25D(zoneId, tryX, tryY)) {
    return { x: tryX, y: tryY, moved: Math.hypot(tryX - fromX, tryY - fromY) > 0.001 };
  }
  if (isWalkablePosition25D(zoneId, tryX, fromY)) {
    return { x: tryX, y: fromY, moved: Math.abs(tryX - fromX) > 0.001 };
  }
  if (isWalkablePosition25D(zoneId, fromX, tryY)) {
    return { x: fromX, y: tryY, moved: Math.abs(tryY - fromY) > 0.001 };
  }
  return { x: fromX, y: fromY, moved: false };
}

export function checkPortalTrigger25D(
  zoneId: Campus25DZoneId,
  x: number,
  y: number,
): PortalTrigger | null {
  const layout = CAMPUS_25D_ZONES[zoneId];
  for (const portal of layout.portals) {
    if (isPointInBox(x, y, portal.bounds)) {
      return portal;
    }
  }
  return null;
}

export function findNearestInteraction25D(
  zoneId: Campus25DZoneId,
  x: number,
  y: number,
): InteractiveZonePoint | null {
  let closest: InteractiveZonePoint | null = null;
  let bestDist = Infinity;

  for (const pt of INTERACTIVE_POINTS_25D) {
    if (pt.zone !== zoneId) continue;
    const dist = Math.hypot(pt.x - x, pt.y - y);
    if (dist <= pt.radius && dist < bestDist) {
      bestDist = dist;
      closest = pt;
    }
  }
  return closest;
}

export function computeDepthScale25D(zoneId: Campus25DZoneId, y: number): number {
  const { walkBounds, scaleRange } = CAMPUS_25D_ZONES[zoneId];
  const t = Math.max(
    0,
    Math.min(1, (y - walkBounds.minY) / Math.max(1, walkBounds.maxY - walkBounds.minY)),
  );
  return scaleRange[0] + (scaleRange[1] - scaleRange[0]) * t;
}

/**
 * Projects logical walkable Y into viewport floor percentage so scenes with tall
 * architectural facades (such as ENV_01 school entrance) keep character feet firmly
 * grounded on the physical plaza/steps without altering logical collision bounds.
 */
export function projectZoneVisualY(zoneId: Campus25DZoneId, logicalY: number): number {
  const { walkBounds, visualYRange } = CAMPUS_25D_ZONES[zoneId];
  if (!visualYRange) return logicalY;
  const span = Math.max(1, walkBounds.maxY - walkBounds.minY);
  const t = (logicalY - walkBounds.minY) / span;
  return visualYRange[0] + (visualYRange[1] - visualYRange[0]) * t;
}

/**
 * Inverse of projectZoneVisualY for accurate click-to-move floor picking.
 */
export function unprojectZoneVisualY(zoneId: Campus25DZoneId, visualY: number): number {
  const { walkBounds, visualYRange } = CAMPUS_25D_ZONES[zoneId];
  if (!visualYRange) return visualY;
  const vSpan = Math.max(1, visualYRange[1] - visualYRange[0]);
  const t = (visualY - visualYRange[0]) / vSpan;
  return walkBounds.minY + (walkBounds.maxY - walkBounds.minY) * t;
}

/**
 * Evaluates asynchronous NPC position & walking state at a given elapsed time.
 */
export function evaluateAmbientNpcState(
  npc: AmbientStudentNpcDef,
  elapsedSec: number,
): { x: number; y: number; facing: 'left' | 'right'; walking: boolean } {
  if (npc.waypoints.length <= 1) {
    const pt = npc.waypoints[0] ?? { x: 50, y: 75 };
    return { x: pt.x, y: pt.y, facing: 'right', walking: false };
  }

  const segments: Array<{
    from: { x: number; y: number };
    to: { x: number; y: number };
    walkSec: number;
    pauseSec: number;
  }> = [];

  let cycleDuration = 0;
  for (let i = 0; i < npc.waypoints.length; i++) {
    const from = npc.waypoints[i];
    const to = npc.waypoints[(i + 1) % npc.waypoints.length];
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const walkSec = Math.max(0.4, dist / npc.speed);
    segments.push({ from, to, walkSec, pauseSec: npc.pauseDurationSec });
    cycleDuration += walkSec + npc.pauseDurationSec;
  }

  let t = (elapsedSec + npc.phaseOffsetSec) % cycleDuration;
  for (const seg of segments) {
    if (t < seg.walkSec) {
      const ratio = t / seg.walkSec;
      const x = seg.from.x + (seg.to.x - seg.from.x) * ratio;
      const y = seg.from.y + (seg.to.y - seg.from.y) * ratio;
      return {
        x,
        y,
        facing: seg.to.x >= seg.from.x ? 'right' : 'left',
        walking: true,
      };
    }
    t -= seg.walkSec;
    if (t < seg.pauseSec) {
      return {
        x: seg.to.x,
        y: seg.to.y,
        facing: seg.to.x >= seg.from.x ? 'right' : 'left',
        walking: false,
      };
    }
    t -= seg.pauseSec;
  }

  const first = npc.waypoints[0];
  return { x: first.x, y: first.y, facing: 'right', walking: false };
}

export function getZoneDisplayLabel25D(zoneId: Campus25DZoneId): string {
  return CAMPUS_25D_ZONES[zoneId].title;
}
