import floorplanData from './library-floorplan.v2.json';
import type { FloorPoint } from './IsometricProjection';

export type FloorZoneId = 'MAIN_ENTRANCE' | 'MAIN_LOBBY' | 'FSTAR_CORNER' | 'LIBRARY';

export type IsoInteractionTargetId =
  | 'teacher'
  | 'nov20_stage'
  | 'fstar_corner'
  | 'lobby_piano'
  | 'librarian'
  | 'bookshelf_1'
  | 'bookshelf_2'
  | 'bookshelf_3'
  | 'bookshelf_4';

export interface FloorCollider {
  id: string;
  kind: 'WALL' | 'GLASS_WALL' | 'FURNITURE' | 'PROP';
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface FloorFurnitureItem {
  id: string;
  kind: 'READING_TABLE' | 'BOOKSHELF' | 'LIBRARIAN_DESK' | 'DECORATION_BOARD' | 'FSTAR_CORNER' | 'PIANO';
  zone: string;
  label: string;
  order?: number;
  numberLabel?: string;
  orientation: string;
  rect: { x: number; y: number; w: number; h: number };
  height: number;
  seatPoint?: FloorPoint;
  interactPoint: FloorPoint;
}

export interface FloorInteractionAnchor {
  id: IsoInteractionTargetId;
  label: string;
  actionPrompt: string;
  pos: FloorPoint;
  radius: number;
}

export interface NearbyFloorInteraction {
  id: IsoInteractionTargetId;
  label: string;
  actionPrompt: string;
  distance: number;
}

export const FLOORPLAN_V2 = floorplanData;
export const FLOORPLAN_COLLIDERS: readonly FloorCollider[] =
  floorplanData.colliders as readonly FloorCollider[];
export const FLOORPLAN_FURNITURE: readonly FloorFurnitureItem[] =
  floorplanData.furniture as readonly FloorFurnitureItem[];
export const FLOORPLAN_ANCHORS: readonly FloorInteractionAnchor[] =
  floorplanData.interactionAnchors as readonly FloorInteractionAnchor[];

export const FLOORPLAN_BOUNDS = floorplanData.mapBounds;

/**
 * Determines the authoritative logical zone of any floorplan point (X left->right, Y top->bottom).
 * Zero Hallway #5: Library is strictly lower-left (X < 39, Y >= 38), F-STAR is upper-left (X < 39, Y < 31),
 * Main Lobby is the entire right area (X >= 39, Y <= 100), Entrance is outside Y > 100.
 */
export function getFloorPlanZone(pos: FloorPoint): FloorZoneId {
  if (pos.y > 100.2) return 'MAIN_ENTRANCE';
  if (pos.x < 39 && pos.y >= 37.5) return 'LIBRARY';
  if (pos.x < 42.5 && pos.y < 31.0) return 'FSTAR_CORNER';
  return 'MAIN_LOBBY';
}

export function getFloorZoneDisplayMeta(zone: FloorZoneId): { title: string; subtitle: string } {
  switch (zone) {
    case 'MAIN_ENTRANCE':
      return {
        title: 'Cổng chính FPT School Huế',
        subtitle: 'Sân đón nắng sớm · Bước qua cửa kính vào sảnh',
      };
    case 'MAIN_LOBBY':
      return {
        title: 'Sảnh chính FPT School Huế',
        subtitle: 'Bảng 20/11 phía trước · Cửa kính Thư viện bên trái',
      };
    case 'FSTAR_CORNER':
      return {
        title: 'F-STAR CORNER · Góc Vinh Danh',
        subtitle: 'Khu vực vinh danh phía trên vách kính Thư viện',
      };
    case 'LIBRARY':
      return {
        title: 'Thư viện FPT School Huế',
        subtitle: '4 Bàn đọc sách · Tủ sách 1–4 · Quầy INFORMATION',
      };
  }
}

/**
 * Checks whether a character foot circle (radius in floorplan units) is free of ALL colliders
 * (outer walls, solid upper glass partition, fixed right library glass panels, tables, bookshelves, desk, etc.).
 */
export function isWalkableOnFloorPlan(x: number, y: number, radius = 1.2): boolean {
  if (
    x < FLOORPLAN_BOUNDS.minX + radius ||
    x > FLOORPLAN_BOUNDS.maxX - radius ||
    y < FLOORPLAN_BOUNDS.minY + radius ||
    y > FLOORPLAN_BOUNDS.maxY - radius
  ) {
    return false;
  }

  // Keep exterior courtyard nicely bounded near the school entrance plaza
  if (y > 100.5 && (x < 48 || x > 92)) {
    return false;
  }

  for (const col of FLOORPLAN_COLLIDERS) {
    if (
      x + radius > col.minX &&
      x - radius < col.maxX &&
      y + radius > col.minY &&
      y - radius < col.maxY
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Swept sub-stepped collision resolver: silky wall sliding and 100% tunnel-proof across
 * thin glass walls (`glass_upper_partition`, `glass_library_right_top`, `glass_library_right_bottom`).
 */
export function resolveFloorPlanCollision(
  prev: FloorPoint,
  nextX: number,
  nextY: number,
  radius = 1.2,
): FloorPoint {
  const clampedX = Math.max(
    FLOORPLAN_BOUNDS.minX + radius,
    Math.min(FLOORPLAN_BOUNDS.maxX - radius, nextX),
  );
  const clampedY = Math.max(
    FLOORPLAN_BOUNDS.minY + radius,
    Math.min(FLOORPLAN_BOUNDS.maxY - radius, nextY),
  );

  const dist = Math.hypot(clampedX - prev.x, clampedY - prev.y);
  const steps = Math.max(1, Math.ceil(dist / 0.55));
  let curX = prev.x;
  let curY = prev.y;
  const dx = (clampedX - prev.x) / steps;
  const dy = (clampedY - prev.y) / steps;

  for (let i = 0; i < steps; i++) {
    const cx = curX + dx;
    const cy = curY + dy;
    if (isWalkableOnFloorPlan(cx, cy, radius)) {
      curX = cx;
      curY = cy;
    } else if (isWalkableOnFloorPlan(cx, curY, radius)) {
      curX = cx;
    } else if (isWalkableOnFloorPlan(curX, cy, radius)) {
      curY = cy;
    } else {
      break;
    }
  }
  return { x: curX, y: curY };
}

/**
 * Computes automatic sliding door open progress [0..1] for Main Entrance & Library Glass Entrance.
 */
export function computeIsometricDoorStates(actorPositions: readonly FloorPoint[]): {
  mainDoorOpen: number;
  libraryDoorOpen: number;
} {
  let minMain = Infinity;
  let minLib = Infinity;
  const mainDoor = floorplanData.doorways[0];
  const libDoor = floorplanData.doorways[1];

  for (const p of actorPositions) {
    const dm = Math.hypot(p.x - mainDoor.center.x, p.y - mainDoor.center.y);
    if (dm < minMain) minMain = dm;

    // Library door spans Y ∈ [56.5..84.5] along X = 39 — measure distance to nearest point on doorway segment!
    const clampedY = Math.max(libDoor.minY, Math.min(libDoor.maxY, p.y));
    const dl = Math.hypot(p.x - libDoor.center.x, p.y - clampedY);
    if (dl < minLib) minLib = dl;
  }

  return {
    mainDoorOpen: minMain < mainDoor.triggerRadius ? 1 : 0,
    libraryDoorOpen: minLib < libDoor.triggerRadius ? 1 : 0,
  };
}

/**
 * Returns the nearest valid interactive anchor within reach of the player.
 */
export function findNearestFloorPlanInteraction(pos: FloorPoint): NearbyFloorInteraction | null {
  const playerZone = getFloorPlanZone(pos);
  let best: NearbyFloorInteraction | null = null;

  for (const anchor of FLOORPLAN_ANCHORS) {
    // Prevent interacting through the solid upper glass partition between Library and F-STAR CORNER!
    if (anchor.id === 'fstar_corner' && playerZone === 'LIBRARY') continue;
    if (
      (anchor.id === 'librarian' ||
        anchor.id === 'bookshelf_1' ||
        anchor.id === 'bookshelf_2' ||
        anchor.id === 'bookshelf_3' ||
        anchor.id === 'bookshelf_4') &&
      playerZone !== 'LIBRARY'
    ) {
      continue;
    }

    const d = Math.hypot(pos.x - anchor.pos.x, pos.y - anchor.pos.y);
    if (d <= anchor.radius && (!best || d < best.distance)) {
      best = {
        id: anchor.id,
        label: anchor.label,
        actionPrompt: anchor.actionPrompt,
        distance: d,
      };
    }
  }
  return best;
}

/**
 * Checks whether a furniture item visually occludes a standing character (for dynamic cutaway clarity).
 */
export function isFurnitureOccludingCharacter(
  charPos: FloorPoint,
  item: FloorFurnitureItem,
): boolean {
  // Character is "behind" the item if their Y is slightly less than the item's front Y and X overlaps
  const frontY = item.rect.y + item.rect.h;
  const inX = charPos.x >= item.rect.x - 1.5 && charPos.x <= item.rect.x + item.rect.w + 1.5;
  const behindY = charPos.y < frontY && charPos.y >= item.rect.y - 4.5;
  return inX && behindY && item.height >= 4.2;
}

// ============================================================================
// High-Resolution A* Pathfinder (1.5-unit grid) with Anti-Corner-Cutting
// ============================================================================
const GRID_STEP = 1.5;
const GRID_COLS = Math.ceil((FLOORPLAN_BOUNDS.maxX - FLOORPLAN_BOUNDS.minX) / GRID_STEP) + 1;
const GRID_ROWS = Math.ceil((FLOORPLAN_BOUNDS.maxY - FLOORPLAN_BOUNDS.minY) / GRID_STEP) + 1;
const ASTAR_RADIUS = 1.15;

function worldToCell(x: number, y: number): { gx: number; gy: number } {
  return {
    gx: Math.max(0, Math.min(GRID_COLS - 1, Math.round((x - FLOORPLAN_BOUNDS.minX) / GRID_STEP))),
    gy: Math.max(0, Math.min(GRID_ROWS - 1, Math.round((y - FLOORPLAN_BOUNDS.minY) / GRID_STEP))),
  };
}

function cellToWorld(gx: number, gy: number): FloorPoint {
  return {
    x: FLOORPLAN_BOUNDS.minX + gx * GRID_STEP,
    y: FLOORPLAN_BOUNDS.minY + gy * GRID_STEP,
  };
}

let cachedWalkableGrid: Uint8Array | null = null;
function getWalkableGrid(): Uint8Array {
  if (cachedWalkableGrid) return cachedWalkableGrid;
  const grid = new Uint8Array(GRID_COLS * GRID_ROWS);
  for (let gy = 0; gy < GRID_ROWS; gy++) {
    for (let gx = 0; gx < GRID_COLS; gx++) {
      const wp = cellToWorld(gx, gy);
      grid[gy * GRID_COLS + gx] = isWalkableOnFloorPlan(wp.x, wp.y, ASTAR_RADIUS) ? 1 : 0;
    }
  }
  cachedWalkableGrid = grid;
  return grid;
}

function nearestWalkableCell(gx: number, gy: number): { gx: number; gy: number } {
  const grid = getWalkableGrid();
  if (grid[gy * GRID_COLS + gx] === 1) return { gx, gy };
  for (let r = 1; r <= 8; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) continue;
        if (grid[ny * GRID_COLS + nx] === 1) return { gx: nx, gy: ny };
      }
    }
  }
  return { gx, gy };
}

function hasClearSegment(a: FloorPoint, b: FloorPoint, radius = ASTAR_RADIUS): boolean {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(2, Math.ceil(dist / 0.65));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!isWalkableOnFloorPlan(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, radius)) {
      return false;
    }
  }
  return true;
}

const DIRS = [
  { dx: 1, dy: 0, cost: 1 },
  { dx: -1, dy: 0, cost: 1 },
  { dx: 0, dy: 1, cost: 1 },
  { dx: 0, dy: -1, cost: 1 },
  { dx: 1, dy: 1, cost: 1.414 },
  { dx: -1, dy: 1, cost: 1.414 },
  { dx: 1, dy: -1, cost: 1.414 },
  { dx: -1, dy: -1, cost: 1.414 },
] as const;

/**
 * Computes a collision-free, non-clipping path between two floorplan points.
 * Strictly honors the Authoritative Floor Plan:
 *   - Enters Library ONLY through the Right Library Glass Entrance (X = 39, Y ∈ [55..86]).
 *   - Routes Library <-> F-STAR CORNER out the Library Glass Door -> Main Lobby -> External Upper Walkway (NEVER through upper glass!).
 */
export function findFloorPlanPath(from: FloorPoint, to: FloorPoint): FloorPoint[] {
  const grid = getWalkableGrid();
  const s0 = worldToCell(from.x, from.y);
  const g0 = worldToCell(to.x, to.y);
  const start = nearestWalkableCell(s0.gx, s0.gy);
  const goal = nearestWalkableCell(g0.gx, g0.gy);

  const startIdx = start.gy * GRID_COLS + start.gx;
  const goalIdx = goal.gy * GRID_COLS + goal.gx;
  if (startIdx === goalIdx) {
    return isWalkableOnFloorPlan(to.x, to.y, ASTAR_RADIUS) ? [{ ...to }] : [cellToWorld(goal.gx, goal.gy)];
  }

  const total = GRID_COLS * GRID_ROWS;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);
  const openList: number[] = [startIdx];

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(goal.gx - start.gx, goal.gy - start.gy);
  inOpen[startIdx] = 1;

  while (openList.length > 0) {
    let bestPos = 0;
    let bestF = fScore[openList[0]];
    for (let i = 1; i < openList.length; i++) {
      const f = fScore[openList[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }

    const current = openList[bestPos];
    openList.splice(bestPos, 1);
    inOpen[current] = 0;

    if (current === goalIdx) {
      const raw: FloorPoint[] = [];
      let cur = current;
      while (cur !== -1 && cur !== startIdx) {
        const cx = cur % GRID_COLS;
        const cy = Math.floor(cur / GRID_COLS);
        raw.push(cellToWorld(cx, cy));
        cur = cameFrom[cur];
      }
      raw.reverse();
      if (isWalkableOnFloorPlan(to.x, to.y, ASTAR_RADIUS)) {
        raw[raw.length - 1] = { ...to };
      }
      return smoothPath(from, raw);
    }

    closed[current] = 1;
    const cx = current % GRID_COLS;
    const cy = Math.floor(current / GRID_COLS);

    for (const d of DIRS) {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) continue;
      const nIdx = ny * GRID_COLS + nx;
      if (closed[nIdx] || grid[nIdx] === 0) continue;

      // Prevent diagonal corner-cutting across bookshelves or glass walls!
      if (d.dx !== 0 && d.dy !== 0) {
        if (grid[cy * GRID_COLS + nx] === 0 || grid[ny * GRID_COLS + cx] === 0) continue;
      }

      const tentative = gScore[current] + d.cost;
      if (tentative < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentative;
        fScore[nIdx] = tentative + Math.hypot(goal.gx - nx, goal.gy - ny);
        if (!inOpen[nIdx]) {
          openList.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  return [];
}

function smoothPath(origin: FloorPoint, points: FloorPoint[]): FloorPoint[] {
  if (points.length <= 2) return points;
  const result: FloorPoint[] = [];
  let anchor = origin;
  let i = 0;
  while (i < points.length) {
    let farthest = i;
    for (let j = points.length - 1; j > i; j--) {
      if (hasClearSegment(anchor, points[j], ASTAR_RADIUS + 0.15)) {
        farthest = j;
        break;
      }
    }
    result.push(points[farthest]);
    anchor = points[farthest];
    i = farthest + 1;
  }
  return result;
}
