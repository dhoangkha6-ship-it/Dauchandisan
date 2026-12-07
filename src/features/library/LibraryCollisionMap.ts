export interface LibraryPoint2D {
  x: number;
  y: number;
}

export interface LibraryObstacleBox {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface LibraryPortalZone {
  id: 'school_door';
  label: string;
  center: LibraryPoint2D;
  triggerRadius: number;
  rearmRadius: number;
}

/**
 * Walkable wooden floor polygon calibrated strictly to library-interior-bg.webp (16:9).
 * Keeps player off back bookshelves, left window ledges/potted plants, right bookshelf wall,
 * and foreground bottom-right wooden book display ledge.
 */
export const LIBRARY_WALKABLE_POLYGON: readonly LibraryPoint2D[] = [
  { x: 40, y: 63.5 }, // Back-left corner by reading alcove
  { x: 74, y: 63.5 }, // Back-right corner in front of back bookshelves
  { x: 84, y: 70 },   // Mid-right before right wall shelves (Khu vực F – Góc khám phá)
  { x: 82, y: 81.5 }, // Lower-right before foreground book ledge
  { x: 54, y: 87 },   // Lower-center foreground open floor
  { x: 47, y: 92 },   // Front-center open walkway
  { x: 24, y: 92 },   // Khu vực A – Entrance doorway floor threshold
  { x: 25, y: 83 },   // Mid-left open floor right of left stool/plants
  { x: 35, y: 71 },   // Left-mid wooden floor narrowing toward back
];

/**
 * Solid furniture obstacle colliders inside the library walkable floor.
 * Player NEVER walks through the Reading Table or the Librarian Passport Counter Desk.
 */
export const LIBRARY_OBSTACLES: readonly LibraryObstacleBox[] = [
  {
    id: 'passport_desk',
    label: 'Quầy hộ chiếu',
    minX: 55.5,
    maxX: 73.5,
    minY: 65.5,
    maxY: 73.2,
  },
  {
    id: 'reading_table',
    label: 'Bàn đọc sách',
    minX: 29.0,
    maxX: 44.5,
    minY: 74.0,
    maxY: 81.2,
  },
];

/**
 * Khu vực A – Cửa thư viện (physical walk-through portal back to FPT School Huế).
 * Includes an explicit re-arm hysteresis radius so arriving from School never loops immediately.
 */
export const LIBRARY_DOOR_PORTAL: LibraryPortalZone = {
  id: 'school_door',
  label: 'Cửa ra sân trường',
  center: { x: 27.5, y: 90.2 },
  triggerRadius: 3.8,
  rearmRadius: 7.2,
};

export function isPointInPolygon(
  point: LibraryPoint2D,
  polygon: readonly LibraryPoint2D[],
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isPointInsideObstacle(
  point: LibraryPoint2D,
  obstacles: readonly LibraryObstacleBox[] = LIBRARY_OBSTACLES,
): boolean {
  for (const box of obstacles) {
    if (
      point.x >= box.minX &&
      point.x <= box.maxX &&
      point.y >= box.minY &&
      point.y <= box.maxY
    ) {
      return true;
    }
  }
  return false;
}

export function isPointWalkableInLibrary(point: LibraryPoint2D): boolean {
  if (!isPointInPolygon(point, LIBRARY_WALKABLE_POLYGON)) return false;
  if (isPointInsideObstacle(point, LIBRARY_OBSTACLES)) return false;
  return true;
}

function closestPointOnSegment(
  p: LibraryPoint2D,
  a: LibraryPoint2D,
  b: LibraryPoint2D,
): LibraryPoint2D {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return { x: a.x, y: a.y };
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return { x: a.x + t * dx, y: a.y + t * dy };
}

function pushOutOfObstacle(point: LibraryPoint2D, box: LibraryObstacleBox): LibraryPoint2D {
  const distLeft = Math.abs(point.x - box.minX);
  const distRight = Math.abs(box.maxX - point.x);
  const distTop = Math.abs(point.y - box.minY);
  const distBottom = Math.abs(box.maxY - point.y);
  const minDist = Math.min(distLeft, distRight, distTop, distBottom);

  const margin = 0.65;
  if (minDist === distBottom) return { x: point.x, y: box.maxY + margin };
  if (minDist === distTop) return { x: point.x, y: box.minY - margin };
  if (minDist === distLeft) return { x: box.minX - margin, y: point.y };
  return { x: box.maxX + margin, y: point.y };
}

/**
 * Clamps any clicked or saved point cleanly into the valid walkable library floor
 * and outside all solid furniture obstacles.
 */
export function clampPointToLibraryWalkable(point: LibraryPoint2D): LibraryPoint2D {
  let candidate: LibraryPoint2D = {
    x: Number(point.x.toFixed(2)),
    y: Number(point.y.toFixed(2)),
  };

  if (!isPointInPolygon(candidate, LIBRARY_WALKABLE_POLYGON)) {
    let best: LibraryPoint2D = { x: 32, y: 86 };
    let bestDistSq = Number.POSITIVE_INFINITY;
    for (let i = 0; i < LIBRARY_WALKABLE_POLYGON.length; i += 1) {
      const a = LIBRARY_WALKABLE_POLYGON[i];
      const b = LIBRARY_WALKABLE_POLYGON[(i + 1) % LIBRARY_WALKABLE_POLYGON.length];
      const proj = closestPointOnSegment(candidate, a, b);
      const dSq = (proj.x - candidate.x) ** 2 + (proj.y - candidate.y) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = proj;
      }
    }
    const center = { x: 52, y: 78 };
    candidate = {
      x: Number((best.x + (center.x - best.x) * 0.04).toFixed(2)),
      y: Number((best.y + (center.y - best.y) * 0.04).toFixed(2)),
    };
  }

  for (const box of LIBRARY_OBSTACLES) {
    if (isPointInsideObstacle(candidate, [box])) {
      const pushed = pushOutOfObstacle(candidate, box);
      if (isPointInPolygon(pushed, LIBRARY_WALKABLE_POLYGON)) {
        candidate = {
          x: Number(pushed.x.toFixed(2)),
          y: Number(pushed.y.toFixed(2)),
        };
      } else {
        candidate = { x: box.minX - 1.2, y: box.maxY + 1.5 };
      }
    }
  }

  return candidate;
}

/**
 * Checks whether a straight line segment stays completely inside the walkable floor
 * and clear of all furniture obstacles.
 */
export function isLibraryLineClear(a: LibraryPoint2D, b: LibraryPoint2D): boolean {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(2, Math.ceil(dist / 1.1));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const sample = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    if (!isPointWalkableInLibrary(sample)) return false;
  }
  return true;
}

/**
 * Lightweight A* grid pathfinder over the 2.5D library floor (Section 10).
 * Automatically routes the student cleanly around the Reading Table and Reception Desk
 * whenever the direct line of sight is blocked, then smooths redundant intermediate waypoints.
 */
export function findLibraryWalkPath(
  rawFrom: LibraryPoint2D,
  rawTo: LibraryPoint2D,
): LibraryPoint2D[] {
  const start = clampPointToLibraryWalkable(rawFrom);
  const goal = clampPointToLibraryWalkable(rawTo);

  if (Math.hypot(goal.x - start.x, goal.y - start.y) < 0.6) {
    return [goal];
  }

  if (isLibraryLineClear(start, goal)) {
    return [goal];
  }

  const minX = 23;
  const maxX = 85;
  const minY = 63;
  const maxY = 93;
  const stepX = 2.0;
  const stepY = 1.5;
  const cols = Math.floor((maxX - minX) / stepX) + 1;
  const rows = Math.floor((maxY - minY) / stepY) + 1;

  const toCell = (p: LibraryPoint2D) => ({
    c: Math.max(0, Math.min(cols - 1, Math.round((p.x - minX) / stepX))),
    r: Math.max(0, Math.min(rows - 1, Math.round((p.y - minY) / stepY))),
  });
  const toPoint = (c: number, r: number): LibraryPoint2D => ({
    x: Number((minX + c * stepX).toFixed(2)),
    y: Number((minY + r * stepY).toFixed(2)),
  });

  const walkableGrid: boolean[] = new Array(cols * rows).fill(false);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      walkableGrid[r * cols + c] = isPointWalkableInLibrary(toPoint(c, r));
    }
  }

  const nearestWalkableCell = (p: LibraryPoint2D) => {
    const base = toCell(p);
    if (walkableGrid[base.r * cols + base.c]) return base;
    let best = base;
    let bestD = Number.POSITIVE_INFINITY;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (!walkableGrid[r * cols + c]) continue;
        const pt = toPoint(c, r);
        const d = (pt.x - p.x) ** 2 + (pt.y - p.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = { c, r };
        }
      }
    }
    return best;
  };

  const sCell = nearestWalkableCell(start);
  const gCell = nearestWalkableCell(goal);
  const startIdx = sCell.r * cols + sCell.c;
  const goalIdx = gCell.r * cols + gCell.c;

  const gScore = new Float32Array(cols * rows).fill(Number.POSITIVE_INFINITY);
  const fScore = new Float32Array(cols * rows).fill(Number.POSITIVE_INFINITY);
  const cameFrom = new Int32Array(cols * rows).fill(-1);
  const closed = new Uint8Array(cols * rows);
  const openSet = new Set<number>([startIdx]);

  const heuristic = (idx: number) => {
    const c = idx % cols;
    const r = Math.floor(idx / cols);
    return Math.hypot((c - gCell.c) * stepX, (r - gCell.r) * stepY);
  };

  gScore[startIdx] = 0;
  fScore[startIdx] = heuristic(startIdx);

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  let reached = false;
  while (openSet.size > 0) {
    let current = -1;
    let bestF = Number.POSITIVE_INFINITY;
    for (const idx of openSet) {
      if (fScore[idx] < bestF) {
        bestF = fScore[idx];
        current = idx;
      }
    }
    if (current === -1) break;
    if (current === goalIdx) {
      reached = true;
      break;
    }

    openSet.delete(current);
    closed[current] = 1;

    const cc = current % cols;
    const cr = Math.floor(current / cols);

    for (const [dc, dr] of dirs) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nIdx = nr * cols + nc;
      if (closed[nIdx] || !walkableGrid[nIdx]) continue;
      // Prevent corner-cutting across obstacles on diagonal moves
      if (dc !== 0 && dr !== 0) {
        if (!walkableGrid[cr * cols + nc] || !walkableGrid[nr * cols + cc]) continue;
      }
      const stepCost = Math.hypot(dc * stepX, dr * stepY);
      const tentativeG = gScore[current] + stepCost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + heuristic(nIdx);
        openSet.add(nIdx);
      }
    }
  }

  if (!reached) {
    return [goal];
  }

  // Reconstruct cell path
  const rawNodes: LibraryPoint2D[] = [];
  let cursor = goalIdx;
  while (cursor !== -1 && cursor !== startIdx) {
    rawNodes.push(toPoint(cursor % cols, Math.floor(cursor / cols)));
    cursor = cameFrom[cursor];
  }
  rawNodes.reverse();
  rawNodes.push(goal);

  // String-pull / line-of-sight smoothing for natural straight diagonals
  const smoothed: LibraryPoint2D[] = [];
  let anchor = start;
  let i = 0;
  while (i < rawNodes.length) {
    let furthest = i;
    for (let j = rawNodes.length - 1; j > i; j -= 1) {
      if (isLibraryLineClear(anchor, rawNodes[j])) {
        furthest = j;
        break;
      }
    }
    smoothed.push(rawNodes[furthest]);
    anchor = rawNodes[furthest];
    i = furthest + 1;
  }

  return smoothed.length > 0 ? smoothed : [goal];
}

/**
 * Resolves a single movement step with smooth wall & furniture sliding so the student
 * never clips through bookshelves, reading table, or librarian counter.
 */
export function resolveLibraryMovementStep(
  from: LibraryPoint2D,
  dx: number,
  dy: number,
): { next: LibraryPoint2D; moved: boolean } {
  const fullTarget = { x: from.x + dx, y: from.y + dy };
  if (isPointWalkableInLibrary(fullTarget)) {
    return { next: fullTarget, moved: Math.hypot(dx, dy) > 0.001 };
  }

  const slideX = { x: from.x + dx, y: from.y };
  if (Math.abs(dx) > 0.001 && isPointWalkableInLibrary(slideX)) {
    return { next: slideX, moved: true };
  }

  const slideY = { x: from.x, y: from.y + dy };
  if (Math.abs(dy) > 0.001 && isPointWalkableInLibrary(slideY)) {
    return { next: slideY, moved: true };
  }

  return { next: from, moved: false };
}

/**
 * Perspective scaling calibrated for interior library room depth (smaller near back shelves,
 * naturally larger toward foreground entrance).
 */
export function computeLibraryPerspectiveScale(yPercent: number): number {
  const minY = 63.5;
  const maxY = 92;
  const t = Math.max(0, Math.min(1, (yPercent - minY) / (maxY - minY)));
  return Number((0.84 + t * 0.34).toFixed(3));
}

/**
 * Y-based depth sorting z-index so player naturally walks BEHIND & IN FRONT of
 * Reading Table and Librarian Counter.
 */
export function computeLibraryDepthZ(yPercent: number): number {
  return Math.round(20 + Math.max(0, Math.min(100, yPercent)) * 0.5);
}

export function isNearLibraryPoint(
  a: LibraryPoint2D,
  b: LibraryPoint2D,
  radiusPercent: number,
): boolean {
  const dx = a.x - b.x;
  const dy = (a.y - b.y) * 1.45;
  return Math.hypot(dx, dy) <= radiusPercent;
}

/**
 * Portal hysteresis check for Khu vực A (Cửa thư viện) — prevents instant re-trigger loop.
 */
export function evaluateLibraryDoorPortal(
  pos: LibraryPoint2D,
  isArmed: boolean,
): { nextArmed: boolean; triggered: boolean } {
  const inTrigger = isNearLibraryPoint(
    pos,
    LIBRARY_DOOR_PORTAL.center,
    LIBRARY_DOOR_PORTAL.triggerRadius,
  );
  if (isArmed && inTrigger) {
    return { nextArmed: false, triggered: true };
  }
  const farEnoughToRearm = !isNearLibraryPoint(
    pos,
    LIBRARY_DOOR_PORTAL.center,
    LIBRARY_DOOR_PORTAL.rearmRadius,
  );
  return {
    nextArmed: isArmed || farEnoughToRearm,
    triggered: false,
  };
}
