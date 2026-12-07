/**
 * Pure decoupled 3D spatial navigation, A* pathfinding, obstacle collision,
 * zone tracking, and automatic sliding door triggers for the unified FPT School Huế world.
 * 100% pure TypeScript — unit testable directly in Node (`node:test`).
 */

export type CampusZoneId = 'courtyard' | 'lobby' | 'corridor' | 'library';

export interface Vec2XZ {
  x: number;
  z: number;
}

export interface ObstacleAABB {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const CAMPUS_WORLD_BOUNDS = {
  minX: -17.0,
  maxX: 17.0,
  minZ: -32.6,
  maxZ: 22.0,
} as const;

export const CAMPUS_LANDMARKS = {
  playerCourtyardSpawn: { x: 0.0, z: 15.8 },
  playerLibrarySpawn: { x: -0.6, z: -18.2 },
  teacherPos: { x: 2.45, z: 11.4 },
  teacherInteractPoint: { x: 1.5, z: 12.4 },
  mainDoorCenter: { x: 0.0, z: 7.4 },
  // Phase 06.4 §05: F-STAR CORNER sits across the Library transparent glass wall (x > +6.2) opposite the INFORMATION counter
  fStarCornerPos: { x: 11.4, z: -21.2 },
  pianoPos: { x: -8.6, z: 2.2 },
  libraryDoorCenter: { x: 0.0, z: -14.8 },
  // Phase 06.4 §05: Curved white & orange INFORMATION counter sits on the LEFT side of the Library (x < 0)
  librarianPos: { x: -8.5, z: -19.2 },
  librarianInteractPoint: { x: -4.8, z: -19.2 },
  passportDeskPropPos: { x: -6.9, z: -19.0 },
  discoveryMapPos: { x: 4.5, z: -29.2 },
  discoveryMapInteractPoint: { x: 3.1, z: -28.4 },
  // Phase 06.4 §05: White orange-trimmed Bookshelves #2 & #1 sit on the RIGHT side near the glass partition (x > 0)
  bookshelf2InteractPoint: { x: 2.8, z: -17.6 },
  bookshelf1InteractPoint: { x: 2.8, z: -21.6 },
  readingBoothInteractPoint: { x: -2.8, z: -29.2 },
} as const;

/**
 * Physical obstacle AABBs matching the exact Phase 06.4 3D geometry in CampusWorld3D.
 * - Main Door (x ∈ [-1.75, 1.75], z = 7.4) & Library Door (x ∈ [-1.85, 1.85], z = -14.8) stay passable.
 * - Transparent Glass Partition Wall (x = +6.2, z ∈ [-32.6, -14.6]) is a SOLID impassable collider:
 *   students MUST exit through the Library Double Glass Door and walk around the glass corner to reach F-STAR CORNER!
 */
export const CAMPUS_OBSTACLES: readonly ObstacleAABB[] = [
  // Exterior side building wings framing courtyard
  { id: 'ext_wing_left', minX: -24, maxX: -11.4, minZ: 7.2, maxZ: 22.5 },
  { id: 'ext_wing_right', minX: 11.4, maxX: 24, minZ: 7.2, maxZ: 22.5 },
  // Courtyard flower planters flanking entrance plaza
  { id: 'courtyard_planter_left', minX: -9.8, maxX: -4.6, minZ: 12.2, maxZ: 15.0 },
  { id: 'courtyard_planter_right', minX: 4.6, maxX: 9.8, minZ: 12.2, maxZ: 15.0 },
  // Front facade walls leaving open main glass doorway [-1.75, 1.75]
  { id: 'front_facade_left', minX: -17.5, maxX: -1.85, minZ: 6.95, maxZ: 7.9 },
  { id: 'front_facade_right', minX: 1.85, maxX: 17.5, minZ: 6.95, maxZ: 7.9 },

  // Lobby outer walls
  { id: 'lobby_wall_left', minX: -17.5, maxX: -11.3, minZ: -6.2, maxZ: 7.2 },
  { id: 'lobby_wall_right', minX: 11.3, maxX: 17.5, minZ: -6.2, maxZ: 7.2 },
  // Lobby furniture: upright piano (left), center 20/11 floral stage, white planters
  { id: 'lobby_piano', minX: -11.0, maxX: -8.6, minZ: 1.0, maxZ: 3.6 },
  { id: 'lobby_2011_stage', minX: -2.2, maxX: 2.2, minZ: -1.6, maxZ: 0.2 },
  { id: 'lobby_planter_left', minX: -6.8, maxX: -4.2, minZ: -1.4, maxZ: 0.4 },
  { id: 'lobby_planter_right', minX: 4.2, maxX: 6.8, minZ: 2.2, maxZ: 4.0 },

  // Corridor side walls narrowing smoothly from lobby (-6.0) toward Library Door (-14.8)
  // East corridor opens at z ∈ [-14.4, -10.8] so students can walk around the glass corner into Exterior F-STAR Hallway!
  { id: 'corridor_wall_left', minX: -17.5, maxX: -4.15, minZ: -14.6, maxZ: -5.9 },
  { id: 'corridor_wall_right_south', minX: 4.15, maxX: 17.5, minZ: -10.6, maxZ: -5.9 },

  // Library front glass facade partition (z = -14.8) leaving double sliding glass doors open [-1.85, 1.85]
  // Stops at x = +6.45 so the exterior hallway east of x = +6.45 flows smoothly north to F-STAR CORNER!
  { id: 'lib_glass_left', minX: -17.5, maxX: -1.9, minZ: -15.25, maxZ: -14.4 },
  { id: 'lib_glass_right', minX: 1.9, maxX: 6.45, minZ: -15.25, maxZ: -14.4 },

  // CRITICAL PHASE 06.4 COLLIDER: Full-height Transparent Glass Partition Wall separating Library Interior (x < 6.2)
  // from Exterior Sunlit Hallway & F-STAR CORNER (x > 6.2). ZERO walkthrough allowed!
  { id: 'lib_glass_side_wall', minX: 5.95, maxX: 6.45, minZ: -32.6, maxZ: -14.5 },

  // Library interior perimeter walls (West sunlit window wall & North back wall)
  { id: 'lib_wall_left', minX: -17.5, maxX: -11.4, minZ: -33.5, maxZ: -14.8 },
  { id: 'lib_wall_back', minX: -17.5, maxX: 17.5, minZ: -34.0, maxZ: -32.2 },

  // Exterior F-STAR Hallway outer walls & trophy display shelves (East of glass wall)
  { id: 'fstar_hallway_wall_east', minX: 14.4, maxX: 17.5, minZ: -33.5, maxZ: -10.5 },
  { id: 'fstar_hallway_wall_north', minX: 6.2, maxX: 17.5, minZ: -33.5, maxZ: -31.2 },
  { id: 'fstar_trophy_shelves', minX: 12.9, maxX: 14.5, minZ: -25.1, maxZ: -17.3 },

  // Library interior furniture (EXACT Phase 06.4 video & photo spatial orientation)
  // LEFT: Curved INFORMATION counter + reception back wall + 2 sunlit round reading tables
  { id: 'lib_info_counter', minX: -8.2, maxX: -6.1, minZ: -21.3, maxZ: -17.1 },
  { id: 'lib_reception_credenza', minX: -11.5, maxX: -10.1, minZ: -22.2, maxZ: -16.0 },
  { id: 'lib_round_table_left_1', minX: -8.6, maxX: -6.6, minZ: -25.8, maxZ: -23.8 },
  { id: 'lib_round_table_left_2', minX: -8.4, maxX: -6.4, minZ: -29.4, maxZ: -27.4 },

  // RIGHT: Low orange-trimmed Bookshelves #2 & #1 near glass partition + Center-right double-sided bookcase
  { id: 'lib_bookshelf_2', minX: 3.9, maxX: 5.5, minZ: -19.2, maxZ: -16.2 },
  { id: 'lib_bookshelf_1', minX: 3.9, maxX: 5.5, minZ: -23.2, maxZ: -20.2 },
  { id: 'lib_bookshelf_center', minX: -0.2, maxX: 3.0, minZ: -26.2, maxZ: -25.0 },

  // BACK: 3 wooden house-shaped reading booths + Discovery Map stand
  { id: 'lib_booths_back', minX: -10.6, maxX: 3.0, minZ: -32.6, maxZ: -30.3 },
  { id: 'lib_discovery_stand', minX: 3.8, maxX: 5.4, minZ: -30.1, maxZ: -28.3 },
];

export function isInsideFStarHallway(pos: Vec2XZ): boolean {
  return pos.x > 6.2 && pos.z <= -13.5;
}

export function getCampusZone(pos: Vec2XZ): CampusZoneId {
  if (pos.z > 7.4) return 'courtyard';
  if (pos.z > -6.0) return 'lobby';
  if (pos.z > -14.8 || pos.x > 6.2) return 'corridor';
  return 'library';
}

export function getZoneDisplayLabel(zone: CampusZoneId, pos?: Vec2XZ): string {
  if (pos && isInsideFStarHallway(pos)) {
    return 'Hành lang ngoài · F-STAR CORNER & Bảng Vinh Danh';
  }
  switch (zone) {
    case 'courtyard':
      return 'Sân trước FPT School Huế';
    case 'lobby':
      return 'Sảnh chính FPT School Huế (20/11 & Piano)';
    case 'corridor':
      return 'Hành lang 5 Giá Trị & Lối ra F-STAR CORNER';
    case 'library':
      return 'Thư viện FPT School Huế (GAMMA 1.01)';
  }
}

export function isPointWalkable(x: number, z: number, radius = 0.4): boolean {
  if (
    x < CAMPUS_WORLD_BOUNDS.minX + radius ||
    x > CAMPUS_WORLD_BOUNDS.maxX - radius ||
    z < CAMPUS_WORLD_BOUNDS.minZ + radius ||
    z > CAMPUS_WORLD_BOUNDS.maxZ - radius
  ) {
    return false;
  }

  for (const box of CAMPUS_OBSTACLES) {
    if (
      x + radius > box.minX &&
      x - radius < box.maxX &&
      z + radius > box.minZ &&
      z - radius < box.maxZ
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Swept sub-stepped collision resolver: slides smoothly along AABB walls and guarantees
 * zero tunneling through thin partitions (such as the Library transparent glass wall at x = +6.2m).
 */
export function resolveCampusCollision(
  prev: Vec2XZ,
  nextX: number,
  nextZ: number,
  radius = 0.4,
): Vec2XZ {
  const clampedX = Math.min(
    CAMPUS_WORLD_BOUNDS.maxX - radius,
    Math.max(CAMPUS_WORLD_BOUNDS.minX + radius, nextX),
  );
  const clampedZ = Math.min(
    CAMPUS_WORLD_BOUNDS.maxZ - radius,
    Math.max(CAMPUS_WORLD_BOUNDS.minZ + radius, nextZ),
  );

  const dist = Math.hypot(clampedX - prev.x, clampedZ - prev.z);
  const steps = Math.max(1, Math.ceil(dist / 0.22));
  let curX = prev.x;
  let curZ = prev.z;
  const stepX = (clampedX - prev.x) / steps;
  const stepZ = (clampedZ - prev.z) / steps;

  for (let i = 0; i < steps; i++) {
    const candX = curX + stepX;
    const candZ = curZ + stepZ;
    if (isPointWalkable(candX, candZ, radius)) {
      curX = candX;
      curZ = candZ;
    } else if (isPointWalkable(candX, curZ, radius)) {
      curX = candX;
    } else if (isPointWalkable(curX, candZ, radius)) {
      curZ = candZ;
    } else {
      break;
    }
  }

  return { x: curX, z: curZ };
}

/**
 * Computes automatic sliding door open progress [0..1] based on closest actor distance.
 */
export function computeDoorOpenFactors(actorPositions: readonly Vec2XZ[]): {
  mainEntranceOpen: number;
  libraryDoorOpen: number;
} {
  let minMain = Infinity;
  let minLib = Infinity;

  for (const p of actorPositions) {
    const dm = Math.hypot(
      p.x - CAMPUS_LANDMARKS.mainDoorCenter.x,
      p.z - CAMPUS_LANDMARKS.mainDoorCenter.z,
    );
    if (dm < minMain) minMain = dm;

    const dl = Math.hypot(
      p.x - CAMPUS_LANDMARKS.libraryDoorCenter.x,
      p.z - CAMPUS_LANDMARKS.libraryDoorCenter.z,
    );
    if (dl < minLib) minLib = dl;
  }

  return {
    mainEntranceOpen: minMain < 4.2 ? 1 : 0,
    libraryDoorOpen: minLib < 4.0 ? 1 : 0,
  };
}

// ============================================================================
// Lightweight Grid A* Pathfinder (0.8m cell resolution) for Click-to-Move & NPCs
// ============================================================================
const GRID_STEP = 0.8;
const GRID_COLS = Math.ceil((CAMPUS_WORLD_BOUNDS.maxX - CAMPUS_WORLD_BOUNDS.minX) / GRID_STEP) + 1;
const GRID_ROWS = Math.ceil((CAMPUS_WORLD_BOUNDS.maxZ - CAMPUS_WORLD_BOUNDS.minZ) / GRID_STEP) + 1;

function worldToGrid(x: number, z: number): { gx: number; gz: number } {
  const gx = Math.max(
    0,
    Math.min(GRID_COLS - 1, Math.round((x - CAMPUS_WORLD_BOUNDS.minX) / GRID_STEP)),
  );
  const gz = Math.max(
    0,
    Math.min(GRID_ROWS - 1, Math.round((z - CAMPUS_WORLD_BOUNDS.minZ) / GRID_STEP)),
  );
  return { gx, gz };
}

function gridToWorld(gx: number, gz: number): Vec2XZ {
  return {
    x: CAMPUS_WORLD_BOUNDS.minX + gx * GRID_STEP,
    z: CAMPUS_WORLD_BOUNDS.minZ + gz * GRID_STEP,
  };
}

const ASTAR_CLEARANCE = 0.48;

function nearestWalkableCell(gx: number, gz: number): { gx: number; gz: number } {
  const base = gridToWorld(gx, gz);
  if (isPointWalkable(base.x, base.z, ASTAR_CLEARANCE)) return { gx, gz };
  for (let r = 1; r <= 6; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const nx = gx + dx;
        const nz = gz + dz;
        if (nx < 0 || nx >= GRID_COLS || nz < 0 || nz >= GRID_ROWS) continue;
        const wp = gridToWorld(nx, nz);
        if (isPointWalkable(wp.x, wp.z, ASTAR_CLEARANCE)) return { gx: nx, gz: nz };
      }
    }
  }
  return { gx, gz };
}

const NEIGHBORS = [
  { dx: 1, dz: 0, cost: 1 },
  { dx: -1, dz: 0, cost: 1 },
  { dx: 0, dz: 1, cost: 1 },
  { dx: 0, dz: -1, cost: 1 },
  { dx: 1, dz: 1, cost: 1.414 },
  { dx: -1, dz: 1, cost: 1.414 },
  { dx: 1, dz: -1, cost: 1.414 },
  { dx: -1, dz: -1, cost: 1.414 },
] as const;

export function findCampusPath(start: Vec2XZ, goal: Vec2XZ): Vec2XZ[] {
  const sCell = nearestWalkableCell(worldToGrid(start.x, start.z).gx, worldToGrid(start.x, start.z).gz);
  const gCell = nearestWalkableCell(worldToGrid(goal.x, goal.z).gx, worldToGrid(goal.x, goal.z).gz);

  if (sCell.gx === gCell.gx && sCell.gz === gCell.gz) {
    return [gridToWorld(gCell.gx, gCell.gz)];
  }

  const key = (gx: number, gz: number) => gz * GRID_COLS + gx;
  const startKey = key(sCell.gx, sCell.gz);
  const goalKey = key(gCell.gx, gCell.gz);

  const gScore = new Float32Array(GRID_COLS * GRID_ROWS).fill(Infinity);
  const cameFrom = new Int32Array(GRID_COLS * GRID_ROWS).fill(-1);
  const closed = new Uint8Array(GRID_COLS * GRID_ROWS);

  gScore[startKey] = 0;
  const open: Array<{ k: number; gx: number; gz: number; f: number }> = [
    {
      k: startKey,
      gx: sCell.gx,
      gz: sCell.gz,
      f: Math.hypot(gCell.gx - sCell.gx, gCell.gz - sCell.gz),
    },
  ];

  let found = false;
  let iterations = 0;

  while (open.length > 0 && iterations < 2400) {
    iterations++;
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const curr = open[bestIdx];
    open.splice(bestIdx, 1);

    if (curr.k === goalKey) {
      found = true;
      break;
    }
    if (closed[curr.k]) continue;
    closed[curr.k] = 1;

    for (const n of NEIGHBORS) {
      const nx = curr.gx + n.dx;
      const nz = curr.gz + n.dz;
      if (nx < 0 || nx >= GRID_COLS || nz < 0 || nz >= GRID_ROWS) continue;
      const nk = key(nx, nz);
      if (closed[nk]) continue;

      const wp = gridToWorld(nx, nz);
      if (!isPointWalkable(wp.x, wp.z, ASTAR_CLEARANCE)) continue;

      // Prevent corner cutting on diagonals with full clearance
      if (n.dx !== 0 && n.dz !== 0) {
        const w1 = gridToWorld(curr.gx + n.dx, curr.gz);
        const w2 = gridToWorld(curr.gx, curr.gz + n.dz);
        if (
          !isPointWalkable(w1.x, w1.z, ASTAR_CLEARANCE) ||
          !isPointWalkable(w2.x, w2.z, ASTAR_CLEARANCE)
        ) {
          continue;
        }
      }

      const tentativeG = gScore[curr.k] + n.cost;
      if (tentativeG < gScore[nk]) {
        cameFrom[nk] = curr.k;
        gScore[nk] = tentativeG;
        const h = Math.hypot(gCell.gx - nx, gCell.gz - nz);
        open.push({ k: nk, gx: nx, gz: nz, f: tentativeG + h });
      }
    }
  }

  if (!found) {
    return [resolveCampusCollision(start, goal.x, goal.z)];
  }

  const rawPoints: Vec2XZ[] = [];
  let cursor = goalKey;
  while (cursor !== -1 && cursor !== startKey) {
    const gx = cursor % GRID_COLS;
    const gz = Math.floor(cursor / GRID_COLS);
    rawPoints.push(gridToWorld(gx, gz));
    cursor = cameFrom[cursor];
  }
  rawPoints.reverse();

  // Strictly collinear simplification: removes redundant mid-points along straight lines
  // while preserving every corner turn so click-to-move never clips an obstacle.
  const simplified: Vec2XZ[] = [];
  for (let i = 0; i < rawPoints.length; i++) {
    if (i === 0 || i === rawPoints.length - 1) {
      simplified.push(rawPoints[i]);
      continue;
    }
    const prev = rawPoints[i - 1];
    const curr = rawPoints[i];
    const next = rawPoints[i + 1];
    const dx1 = Math.round((curr.x - prev.x) * 10);
    const dz1 = Math.round((curr.z - prev.z) * 10);
    const dx2 = Math.round((next.x - curr.x) * 10);
    const dz2 = Math.round((next.z - curr.z) * 10);
    if (dx1 !== dx2 || dz1 !== dz2) {
      simplified.push(curr);
    }
  }
  return simplified.length > 0 ? simplified : [gridToWorld(gCell.gx, gCell.gz)];
}

export type CampusInteractiveTargetId =
  | 'teacher'
  | 'librarian'
  | 'piano_corner'
  | 'fstar_corner'
  | 'bookshelf_1'
  | 'bookshelf_2'
  | 'reading_booth'
  | 'discovery_map';

export interface NearbyInteraction {
  id: CampusInteractiveTargetId;
  label: string;
  actionPrompt: string;
  distance: number;
}

const INTERACTIVE_ANCHORS: ReadonlyArray<{
  id: CampusInteractiveTargetId;
  pos: Vec2XZ;
  radius: number;
  label: string;
  actionPrompt: string;
}> = [
  {
    id: 'teacher',
    pos: CAMPUS_LANDMARKS.teacherPos,
    radius: 3.1,
    label: 'Cô giáo hướng dẫn',
    actionPrompt: 'Trò chuyện (E)',
  },
  {
    id: 'librarian',
    pos: CAMPUS_LANDMARKS.librarianInteractPoint,
    radius: 3.0,
    label: 'Quầy Thư viện · Cô quản thủ',
    actionPrompt: 'Trò chuyện & Nhận Hộ chiếu (E)',
  },
  {
    id: 'piano_corner',
    pos: CAMPUS_LANDMARKS.pianoPos,
    radius: 2.9,
    label: 'Góc Âm nhạc & Tiểu cảnh 20/11',
    actionPrompt: 'Quan sát sảnh chính (E)',
  },
  {
    id: 'fstar_corner',
    pos: CAMPUS_LANDMARKS.fStarCornerPos,
    radius: 2.8,
    label: 'F-Star Corner',
    actionPrompt: 'Khám phá góc sáng tạo (E)',
  },
  {
    id: 'bookshelf_1',
    pos: CAMPUS_LANDMARKS.bookshelf1InteractPoint,
    radius: 2.2,
    label: 'Kệ sách Lịch sử & Địa lí (Kệ 1)',
    actionPrompt: 'Xem tư liệu di sản (E)',
  },
  {
    id: 'bookshelf_2',
    pos: CAMPUS_LANDMARKS.bookshelf2InteractPoint,
    radius: 2.2,
    label: 'Kệ sách Văn hóa Huế (Kệ 2)',
    actionPrompt: 'Xem tư liệu di sản (E)',
  },
  {
    id: 'reading_booth',
    pos: CAMPUS_LANDMARKS.readingBoothInteractPoint,
    radius: 2.4,
    label: 'Góc đọc sách Nhà gỗ',
    actionPrompt: 'Đọc sổ tay hành trình (E)',
  },
  {
    id: 'discovery_map',
    pos: CAMPUS_LANDMARKS.discoveryMapInteractPoint,
    radius: 2.7,
    label: 'Góc Bản đồ Khám phá Việt Nam',
    actionPrompt: 'Mở Bản đồ Việt Nam (E)',
  },
];

export function findNearestCampusInteraction(pos: Vec2XZ): NearbyInteraction | null {
  let best: NearbyInteraction | null = null;
  for (const anchor of INTERACTIVE_ANCHORS) {
    const dist = Math.hypot(pos.x - anchor.pos.x, pos.z - anchor.pos.z);
    if (dist <= anchor.radius && (!best || dist < best.distance)) {
      best = {
        id: anchor.id,
        label: anchor.label,
        actionPrompt: anchor.actionPrompt,
        distance: dist,
      };
    }
  }
  return best;
}
