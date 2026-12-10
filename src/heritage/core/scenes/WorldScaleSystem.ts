/**
 * V10.0 §05 — GLOBAL SCENE SCALE & WALKABLE POLYGON SYSTEM.
 * Single architectural engine guaranteeing realistic character proportions, floor grounding,
 * collision avoidance (never standing on tables, books, artifacts, or pigment bowls),
 * perspective depth scaling, and Y-sorted foreground occlusion across ALL 2D scenes.
 */

export interface Point2D {
  /** Normalized horizontal coordinate in percent (0..100) relative to scene artwork width */
  x: number;
  /** Normalized vertical foot-anchor coordinate in percent (0..100) relative to scene artwork height */
  y: number;
}

export type Polygon2D = readonly Point2D[];

export interface PerspectiveScaleConfig {
  /** Top-most walkable Y% (farther from camera) */
  minY: number;
  /** Bottom-most walkable Y% (closest to camera) */
  maxY: number;
  /** Character height as fraction of stage height at minY (e.g., 0.19) */
  minHeightRatio: number;
  /** Character height as fraction of stage height at maxY (e.g., 0.27) */
  maxHeightRatio: number;
  /** Minimum clamped sprite height in pixels */
  minPx?: number;
  /** Maximum clamped sprite height in pixels */
  maxPx?: number;
  /** V11.3.1 calibrated scene scale metadata */
  baseCharacterScale?: number;
  nearScale?: number;
  farScale?: number;
  perspectiveDepth?: number;
  referenceHeight?: number;
  feetAnchor?: { x: number; y: number };
}

export interface OcclusionZone2D {
  id: string;
  label: string;
  /** Character foot Y% threshold: when character.y < splitY, this prop occludes the character */
  splitY: number;
  /** Bounding box in percent */
  bounds: { x: number; y: number; width: number; height: number };
}

export interface SceneSpatialMetadata {
  sceneId: string;
  sceneName: string;
  backgroundAspectRatio: number;
  /** Primary walkable floor polygon(s) in 0..100% coordinates */
  walkablePolygons: readonly Polygon2D[];
  /** Non-walkable collision obstacles (tables, shelves, vitrines, glass walls, excavation pits) */
  collisionPolygons: readonly Polygon2D[];
  /** Perspective scaling anchors along Y axis */
  perspective: PerspectiveScaleConfig;
  /** Canonical student spawn point (feet anchor) */
  spawnPoint: Point2D;
  /** Foreground props capable of Y-sorting occlusion */
  occlusionZones?: readonly OcclusionZone2D[];
}

/**
 * Canonical real-world metric height references (V10.0 §05).
 */
export const WORLD_REFERENCE_HEIGHTS_METERS = {
  studentMin: 1.4,
  studentDefault: 1.54,
  studentMax: 1.65,
  adultMin: 1.6,
  adultDefault: 1.72,
  adultMax: 1.85,
  doorDefault: 2.25,
  deskDefault: 0.78,
  bookshelfDefault: 2.05,
} as const;

export const ADULT_TO_STUDENT_HEIGHT_RATIO =
  WORLD_REFERENCE_HEIGHTS_METERS.adultDefault / WORLD_REFERENCE_HEIGHTS_METERS.studentDefault;

/**
 * Standard even-odd ray-casting point-in-polygon check.
 */
export function isPointInPolygon(point: Point2D, polygon: Polygon2D): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Finds the nearest point on segment AB to P.
 */
function closestPointOnSegment(p: Point2D, a: Point2D, b: Point2D): Point2D {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-9) return { x: a.x, y: a.y };
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return { x: a.x + t * dx, y: a.y + t * dy };
}

/**
 * Projects any outside point onto the closest edge of a polygon, nudged slightly inward.
 */
export function clampPointToPolygon(point: Point2D, polygon: Polygon2D): Point2D {
  if (isPointInPolygon(point, polygon)) return point;
  if (polygon.length === 0) return point;

  let best: Point2D = polygon[0];
  let bestDistSq = Infinity;
  let cx = 0;
  let cy = 0;

  for (let i = 0; i < polygon.length; i += 1) {
    cx += polygon[i].x;
    cy += polygon[i].y;
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const proj = closestPointOnSegment(point, a, b);
    const dSq = (proj.x - point.x) ** 2 + (proj.y - point.y) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = proj;
    }
  }
  cx /= polygon.length;
  cy /= polygon.length;

  // Gently nudge 0.35% toward polygon centroid so edge precision never fails next inside check
  const vx = cx - best.x;
  const vy = cy - best.y;
  const vLen = Math.hypot(vx, vy) || 1;
  return {
    x: best.x + (vx / vLen) * 0.35,
    y: best.y + (vy / vLen) * 0.35,
  };
}

/**
 * Checks whether a point is strictly valid (inside at least one walkable polygon AND outside all collision polygons).
 */
export function isWalkablePoint(point: Point2D, metadata: SceneSpatialMetadata): boolean {
  const insideFloor = metadata.walkablePolygons.some((poly) => isPointInPolygon(point, poly));
  if (!insideFloor) return false;
  const hitsObstacle = metadata.collisionPolygons.some((obs) => isPointInPolygon(point, obs));
  return !hitsObstacle;
}

/**
 * Authoritative movement resolver:
 * 1. If candidate is valid, returns candidate.
 * 2. Tries sliding along X-only or Y-only axes (smooth wall/table sliding for keyboard controls).
 * 3. If still blocked (e.g. click directly on a craft table or shelf), clamps to nearest valid floor point outside obstacles.
 * 4. Guarantees character feet NEVER rest on tables, books, artifacts, pigment bowls, or open air.
 */
export function resolveWalkablePosition(
  candidate: Point2D,
  prevValid: Point2D,
  metadata: SceneSpatialMetadata,
): Point2D {
  const bounded: Point2D = {
    x: Math.max(2, Math.min(98, candidate.x)),
    y: Math.max(10, Math.min(98, candidate.y)),
  };

  if (isWalkablePoint(bounded, metadata)) return bounded;

  // Axis-slide for smooth movement along tables/glass walls
  const slideX: Point2D = { x: bounded.x, y: prevValid.y };
  if (isWalkablePoint(slideX, metadata)) return slideX;

  const slideY: Point2D = { x: prevValid.x, y: bounded.y };
  if (isWalkablePoint(slideY, metadata)) return slideY;

  // If clicking/moving into an obstacle, project onto obstacle perimeter and nudge outward onto walkable floor
  for (const obs of metadata.collisionPolygons) {
    if (isPointInPolygon(bounded, obs)) {
      let bestEdge: Point2D = prevValid;
      let bestDistSq = Infinity;
      let ox = 0;
      let oy = 0;
      for (let i = 0; i < obs.length; i += 1) {
        ox += obs[i].x;
        oy += obs[i].y;
        const a = obs[i];
        const b = obs[(i + 1) % obs.length];
        const proj = closestPointOnSegment(bounded, a, b);
        const dSq = (proj.x - bounded.x) ** 2 + (proj.y - bounded.y) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestEdge = proj;
        }
      }
      ox /= obs.length;
      oy /= obs.length;
      const vx = bestEdge.x - ox;
      const vy = bestEdge.y - oy;
      const vLen = Math.hypot(vx, vy) || 1;
      const nudged: Point2D = {
        x: bestEdge.x + (vx / vLen) * 1.2,
        y: bestEdge.y + (vy / vLen) * 1.2,
      };
      if (isWalkablePoint(nudged, metadata)) return nudged;
    }
  }

  // Clamp to nearest walkable polygon boundary if outside floor
  let bestFloor: Point2D = prevValid;
  let bestFloorDist = Infinity;
  for (const poly of metadata.walkablePolygons) {
    const clamped = clampPointToPolygon(bounded, poly);
    if (isWalkablePoint(clamped, metadata)) {
      const d = (clamped.x - bounded.x) ** 2 + (clamped.y - bounded.y) ** 2;
      if (d < bestFloorDist) {
        bestFloorDist = d;
        bestFloor = clamped;
      }
    }
  }

  return isWalkablePoint(bestFloor, metadata) ? bestFloor : prevValid;
}

/**
 * Checks that the entire straight segment AB stays on walkable floor and never tunnels
 * through tables, vitrines, glass walls, excavation pits, or water.
 */
export function isSegmentWalkable(
  a: Point2D,
  b: Point2D,
  metadata: SceneSpatialMetadata,
  stepSize = 0.85,
): boolean {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(2, Math.ceil(dist / Math.max(0.25, stepSize)));
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const p: Point2D = {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    };
    if (!isWalkablePoint(p, metadata)) return false;
  }
  return true;
}

/**
 * V11.3.1 §4 — Substep swept movement resolver in 0..100% scene coordinates.
 * Advances in small <= 0.6% increments with per-substep axis sliding so fast keyboard
 * locomotion can NEVER tunnel through thin tables, display vitrines, glass walls, or water.
 */
export function resolveSweptWalkableMove(
  from: Point2D,
  to: Point2D,
  metadata: SceneSpatialMetadata,
  maxSubstepPct = 0.6,
): Point2D {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.01) return from;

  const steps = Math.max(1, Math.ceil(dist / Math.max(0.2, maxSubstepPct)));
  const stepX = dx / steps;
  const stepY = dy / steps;

  let cur: Point2D = { x: from.x, y: from.y };
  for (let i = 0; i < steps; i += 1) {
    const next: Point2D = {
      x: Math.max(2, Math.min(98, cur.x + stepX)),
      y: Math.max(10, Math.min(98, cur.y + stepY)),
    };
    if (isWalkablePoint(next, metadata)) {
      cur = next;
      continue;
    }
    const slideX: Point2D = { x: next.x, y: cur.y };
    if (Math.abs(stepX) > 0.005 && isWalkablePoint(slideX, metadata)) {
      cur = slideX;
      continue;
    }
    const slideY: Point2D = { x: cur.x, y: next.y };
    if (Math.abs(stepY) > 0.005 && isWalkablePoint(slideY, metadata)) {
      cur = slideY;
      continue;
    }
    break;
  }
  return cur;
}

export type CardinalDirection2D = 'front' | 'back' | 'left' | 'right';

/**
 * V11.3.1 §7 & §8 — Computes exact 4-direction sprite facing vector from `from` -> `to`.
 * Used for both movement facing and face-to-face NPC dialogue orientation.
 */
export function computeFacingDirection2D(
  from: Point2D,
  to: Point2D,
  fallback: CardinalDirection2D = 'front',
): CardinalDirection2D {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.hypot(dx, dy) < 0.15) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'back' : 'front';
}

export function computeOppositeDirection2D(dir: CardinalDirection2D): CardinalDirection2D {
  if (dir === 'left') return 'right';
  if (dir === 'right') return 'left';
  if (dir === 'front') return 'back';
  return 'front';
}

/**
 * V11.3 — 2D Grid A* Pathfinding with Line-of-Sight String Pulling.
 * Guarantees click-to-move and NPC/hotspot navigation smoothly routes AROUND
 * reading tables, glass walls, museum vitrines, craft tables, and water bodies.
 */
export function findWalkablePath(
  from: Point2D,
  to: Point2D,
  metadata: SceneSpatialMetadata,
): Point2D[] {
  const start = isWalkablePoint(from, metadata)
    ? from
    : resolveWalkablePosition(from, metadata.spawnPoint, metadata);
  const goal = resolveWalkablePosition(to, start, metadata);

  if (Math.hypot(goal.x - start.x, goal.y - start.y) < 1.2) {
    return [goal];
  }

  // Fast path: clear line of sight along walkable floor
  if (isSegmentWalkable(start, goal, metadata)) {
    return [goal];
  }

  const CELL = 2; // 2% grid spacing (51x51 = 2601 cells max — sub-millisecond A*)
  const COLS = 51;
  const ROWS = 51;
  const toGrid = (v: number) => Math.max(0, Math.min(50, Math.round(v / CELL)));
  const toWorld = (c: number, r: number): Point2D => ({ x: c * CELL, y: r * CELL });
  const keyOf = (c: number, r: number) => r * COLS + c;

  // Precompute walkable grid mask
  const walkable = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      if (isWalkablePoint(toWorld(c, r), metadata)) {
        walkable[keyOf(c, r)] = 1;
      }
    }
  }

  const findNearestWalkableCell = (pt: Point2D): [number, number] | null => {
    const bc = toGrid(pt.x);
    const br = toGrid(pt.y);
    if (walkable[keyOf(bc, br)]) return [bc, br];
    for (let rad = 1; rad <= 5; rad += 1) {
      let best: [number, number] | null = null;
      let bestDist = Infinity;
      for (let dr = -rad; dr <= rad; dr += 1) {
        for (let dc = -rad; dc <= rad; dc += 1) {
          const nc = bc + dc;
          const nr = br + dr;
          if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
          if (!walkable[keyOf(nc, nr)]) continue;
          const wp = toWorld(nc, nr);
          const d = (wp.x - pt.x) ** 2 + (wp.y - pt.y) ** 2;
          if (d < bestDist) {
            bestDist = d;
            best = [nc, nr];
          }
        }
      }
      if (best) return best;
    }
    return null;
  };

  const startCell = findNearestWalkableCell(start);
  const goalCell = findNearestWalkableCell(goal);
  if (!startCell || !goalCell) return [goal];

  const startKey = keyOf(startCell[0], startCell[1]);
  const goalKey = keyOf(goalCell[0], goalCell[1]);
  if (startKey === goalKey) return [goal];

  const gScore = new Float32Array(COLS * ROWS).fill(Infinity);
  const fScore = new Float32Array(COLS * ROWS).fill(Infinity);
  const cameFrom = new Int32Array(COLS * ROWS).fill(-1);
  const closed = new Uint8Array(COLS * ROWS);
  const openSet: number[] = [startKey];
  const inOpen = new Uint8Array(COLS * ROWS);
  inOpen[startKey] = 1;

  const heuristic = (c: number, r: number) =>
    Math.hypot(c - goalCell[0], r - goalCell[1]);

  gScore[startKey] = 0;
  fScore[startKey] = heuristic(startCell[0], startCell[1]);

  const DIRS: readonly [number, number, number][] = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];

  let found = false;
  let closestReachedKey = startKey;
  let closestReachedDist = heuristic(startCell[0], startCell[1]);

  while (openSet.length > 0) {
    let bestIdx = 0;
    let current = openSet[0];
    let bestF = fScore[current];
    for (let i = 1; i < openSet.length; i += 1) {
      const k = openSet[i];
      if (fScore[k] < bestF) {
        bestF = fScore[k];
        bestIdx = i;
        current = k;
      }
    }

    if (current === goalKey) {
      found = true;
      break;
    }

    openSet.splice(bestIdx, 1);
    inOpen[current] = 0;
    closed[current] = 1;

    const cc = current % COLS;
    const cr = Math.floor(current / COLS);
    const hCur = heuristic(cc, cr);
    if (hCur < closestReachedDist) {
      closestReachedDist = hCur;
      closestReachedKey = current;
    }

    for (const [dc, dr, cost] of DIRS) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const nk = keyOf(nc, nr);
      if (closed[nk] || !walkable[nk]) continue;
      // Prevent cutting diagonally across obstacle corners
      if (dc !== 0 && dr !== 0) {
        if (!walkable[keyOf(cc + dc, cr)] || !walkable[keyOf(cc, cr + dr)]) continue;
      }
      const tentativeG = gScore[current] + cost;
      if (tentativeG < gScore[nk]) {
        cameFrom[nk] = current;
        gScore[nk] = tentativeG;
        fScore[nk] = tentativeG + heuristic(nc, nr);
        if (!inOpen[nk]) {
          openSet.push(nk);
          inOpen[nk] = 1;
        }
      }
    }
  }

  const endKey = found ? goalKey : closestReachedKey;
  const rawPoints: Point2D[] = [];
  let trace = endKey;
  while (trace !== -1 && trace !== startKey) {
    const tc = trace % COLS;
    const tr = Math.floor(trace / COLS);
    rawPoints.push(toWorld(tc, tr));
    trace = cameFrom[trace];
  }
  rawPoints.reverse();
  if (found) {
    rawPoints.push(goal);
  }
  if (rawPoints.length === 0) return [goal];

  // String-pulling simplification for crisp, natural straight-segment movement
  const smoothed: Point2D[] = [];
  let anchor: Point2D = start;
  let idx = 0;
  while (idx < rawPoints.length) {
    let furthest = idx;
    for (let j = rawPoints.length - 1; j > idx; j -= 1) {
      if (isSegmentWalkable(anchor, rawPoints[j], metadata)) {
        furthest = j;
        break;
      }
    }
    smoothed.push(rawPoints[furthest]);
    anchor = rawPoints[furthest];
    idx = furthest + 1;
  }

  return smoothed;
}

/**
 * Computes normalized perspective scale factor (0..1 interpolation between minHeightRatio and maxHeightRatio),
 * optionally modulated by Admin/Dev SceneDebug scale overrides.
 */
export function computePerspectiveHeightRatio(
  footYPercent: number,
  config: PerspectiveScaleConfig,
  isAdult = false,
  scaleOverride?: { baseCharacterScale?: number; farScale?: number; nearScale?: number } | null,
): number {
  const span = Math.max(1, config.maxY - config.minY);
  const t = Math.max(0, Math.min(1, (footYPercent - config.minY) / span));
  const baseMult = scaleOverride?.baseCharacterScale ?? config.baseCharacterScale ?? 1;
  const farMult = scaleOverride?.farScale ?? config.farScale ?? 1;
  const nearMult = scaleOverride?.nearScale ?? config.nearScale ?? 1;

  const minR = config.minHeightRatio * farMult;
  const maxR = config.maxHeightRatio * nearMult;
  const studentRatio = (minR + t * (maxR - minR)) * baseMult;
  return isAdult ? studentRatio * ADULT_TO_STUDENT_HEIGHT_RATIO : studentRatio;
}

/**
 * Computes pixel height of a character sprite grounded at footYPercent inside a stage of containerHeightPx.
 */
export function computeCharacterHeightPx(
  footYPercent: number,
  containerHeightPx: number,
  config: PerspectiveScaleConfig,
  isAdult = false,
  scaleOverride?: { baseCharacterScale?: number; farScale?: number; nearScale?: number } | null,
): number {
  const safeStageH = Math.max(360, containerHeightPx || 620);
  const ratio = computePerspectiveHeightRatio(footYPercent, config, isAdult, scaleOverride);
  const raw = Math.round(safeStageH * ratio);
  const minPx = config.minPx ?? 96;
  const maxPx = config.maxPx ?? 245;
  return Math.max(minPx, Math.min(maxPx, raw));
}

/**
 * Deterministic Y-sorted z-index so characters closer to camera naturally render in front
 * of characters and props farther back.
 */
export function computeDepthZIndex(footYPercent: number, baseOffset = 20): number {
  return baseOffset + Math.round(Math.max(0, Math.min(100, footYPercent)));
}

/**
 * Canonical V10.0 Spatial Metadata definitions for key 2D environments.
 */
export const V10_SCENE_SPATIAL_CONFIGS = {
  /** FPT School Huế Library & Main Entrance Lobby (fpt_library_2d_scene_v10) */
  fptLibrary: {
    sceneId: 'SC-05',
    sceneName: 'Thư viện & Sảnh FPT School Huế',
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      // Right Main Entrance Lobby walkable tiled floor
      [
        { x: 56, y: 45 },
        { x: 87, y: 49 },
        { x: 92, y: 92 },
        { x: 46, y: 94 },
        { x: 52, y: 66 },
      ],
      // Left Library walkable floor + glass entrance threshold
      [
        { x: 10, y: 50 },
        { x: 56, y: 50 },
        { x: 59, y: 60 },
        { x: 44, y: 92 },
        { x: 8, y: 82 },
      ],
    ],
    collisionPolygons: [
      // Reading Table 1 (mid-left)
      [
        { x: 9, y: 58 },
        { x: 21, y: 58 },
        { x: 21, y: 72 },
        { x: 9, y: 72 },
      ],
      // Reading Table 2 (upper-center library)
      [
        { x: 22, y: 45 },
        { x: 34, y: 45 },
        { x: 34, y: 57 },
        { x: 22, y: 57 },
      ],
      // Reading Table 3 (lower-center library)
      [
        { x: 23, y: 63 },
        { x: 35, y: 63 },
        { x: 35, y: 80 },
        { x: 23, y: 80 },
      ],
      // INFORMATION desk (bottom-right of library)
      [
        { x: 44, y: 71 },
        { x: 55, y: 71 },
        { x: 55, y: 94 },
        { x: 44, y: 94 },
      ],
      // Upper solid glass wall (prevents passing through upper glass partition — MUST use glass doorway at y=50..62!)
      [
        { x: 49, y: 30 },
        { x: 56, y: 30 },
        { x: 56, y: 48 },
        { x: 49, y: 48 },
      ],
    ],
    perspective: {
      minY: 46,
      maxY: 94,
      minHeightRatio: 0.19,
      maxHeightRatio: 0.27,
      minPx: 96,
      maxPx: 195,
      baseCharacterScale: 1,
      farScale: 0.90,
      nearScale: 1.10,
      perspectiveDepth: 0.34,
      referenceHeight: 158,
      feetAnchor: { x: 0.5, y: 1.0 },
    },
    spawnPoint: { x: 76, y: 78 },
  } satisfies SceneSpatialMetadata,

  /** Station 01 — Archaeological Museum Gallery (hue01_archaeology_museum_v10) */
  hue01Museum: {
    sceneId: 'HUE-01',
    sceneName: 'Bảo tàng Khảo cổ học Sa Huỳnh & Champa',
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      [
        { x: 18, y: 56 },
        { x: 34, y: 56 },
        { x: 76, y: 66 },
        { x: 94, y: 78 },
        { x: 94, y: 96 },
        { x: 10, y: 96 },
        { x: 12, y: 75 },
      ],
    ],
    collisionPolygons: [
      // Left curatorial reception counter
      [
        { x: 4, y: 52 },
        { x: 22, y: 52 },
        { x: 22, y: 78 },
        { x: 4, y: 78 },
      ],
      // Center roped-off simulated excavation diorama pit (student walks around it, NEVER inside pit!)
      [
        { x: 32, y: 54 },
        { x: 67, y: 54 },
        { x: 67, y: 74 },
        { x: 32, y: 74 },
      ],
    ],
    perspective: {
      minY: 56,
      maxY: 96,
      minHeightRatio: 0.21,
      maxHeightRatio: 0.30,
      minPx: 108,
      maxPx: 225,
      baseCharacterScale: 1,
      farScale: 0.92,
      nearScale: 1.08,
      perspectiveDepth: 0.32,
      referenceHeight: 165,
      feetAnchor: { x: 0.5, y: 1.0 },
    },
    spawnPoint: { x: 27, y: 84 },
    occlusionZones: [
      {
        id: 'hue01-diorama-pit',
        label: 'Hố khai quật mô phỏng Sa Huỳnh',
        splitY: 75,
        bounds: { x: 32, y: 54, width: 35, height: 21 },
      },
    ],
  } satisfies SceneSpatialMetadata,

  /** Station 02 — Thuận Hóa – Phú Xuân Historical Museum (hue02_historical_museum_v10) */
  hue02Museum: {
    sceneId: 'HUE-02',
    sceneName: 'Bảo tàng Lịch sử Thuận Hóa – Phú Xuân',
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      [
        { x: 34, y: 59 },
        { x: 62, y: 59 },
        { x: 86, y: 78 },
        { x: 93, y: 95 },
        { x: 14, y: 95 },
        { x: 26, y: 76 },
      ],
    ],
    collisionPolygons: [
      // Left wooden reception desk
      [
        { x: 0, y: 62 },
        { x: 27, y: 62 },
        { x: 27, y: 96 },
        { x: 0, y: 96 },
      ],
      // Historical map vitrine table (students stand beside it, NEVER on top of glass!)
      [
        { x: 28, y: 56 },
        { x: 47, y: 56 },
        { x: 47, y: 78 },
        { x: 28, y: 78 },
      ],
    ],
    perspective: {
      minY: 59,
      maxY: 95,
      minHeightRatio: 0.21,
      maxHeightRatio: 0.30,
      minPx: 108,
      maxPx: 225,
      baseCharacterScale: 1,
      farScale: 0.92,
      nearScale: 1.08,
      perspectiveDepth: 0.32,
      referenceHeight: 168,
      feetAnchor: { x: 0.5, y: 1.0 },
    },
    spawnPoint: { x: 52, y: 87 },
    occlusionZones: [
      {
        id: 'hue02-map-vitrine',
        label: 'Tủ kính Bản đồ Thuận Hóa – Phú Xuân',
        splitY: 78,
        bounds: { x: 28, y: 56, width: 19, height: 22 },
      },
    ],
  } satisfies SceneSpatialMetadata,

  /** Station 05 — Làng Sình Folk Woodblock Painting Workshop (hue05_lang_sinh_workshop_v2) */
  hue05Workshop: {
    sceneId: 'HUE-05',
    sceneName: 'Xưởng Tranh Dân gian Làng Sình',
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      // Real wooden workshop floor surrounding the craft table (explicitly excludes tabletop!)
      [
        { x: 8, y: 74 },
        { x: 92, y: 74 },
        { x: 94, y: 96 },
        { x: 6, y: 96 },
      ],
    ],
    collisionPolygons: [
      // Central wooden craft table with pigment bowls, woodblocks & dó paper
      [
        { x: 30, y: 62 },
        { x: 70, y: 62 },
        { x: 70, y: 84 },
        { x: 30, y: 84 },
      ],
    ],
    perspective: {
      minY: 74,
      maxY: 96,
      minHeightRatio: 0.23,
      maxHeightRatio: 0.30,
      minPx: 118,
      maxPx: 222,
      baseCharacterScale: 1,
      farScale: 0.93,
      nearScale: 1.08,
      perspectiveDepth: 0.26,
      referenceHeight: 166,
      feetAnchor: { x: 0.5, y: 1.0 },
    },
    spawnPoint: { x: 22, y: 89 },
    occlusionZones: [
      {
        id: 'lang-sinh-craft-table',
        label: 'Bàn in tranh Làng Sình',
        splitY: 85,
        bounds: { x: 30, y: 62, width: 40, height: 22 },
      },
    ],
  } satisfies SceneSpatialMetadata,

  /** Station 04 — Dấu chân người đi trước (Historical & Revolutionary Archive Gallery) */
  hue04Archive: {
    sceneId: 'HUE-04',
    sceneName: 'Không gian Tư liệu & Ký ức Lịch sử xứ Huế',
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      [
        { x: 10, y: 62 },
        { x: 90, y: 62 },
        { x: 94, y: 95 },
        { x: 6, y: 95 },
      ],
    ],
    collisionPolygons: [
      // Left historical vitrine showcase
      [
        { x: 6, y: 58 },
        { x: 24, y: 58 },
        { x: 24, y: 74 },
        { x: 6, y: 74 },
      ],
      // Central archival reading & timeline display table
      [
        { x: 38, y: 64 },
        { x: 62, y: 64 },
        { x: 62, y: 79 },
        { x: 38, y: 79 },
      ],
      // Right memorial bust & document vitrine
      [
        { x: 76, y: 58 },
        { x: 94, y: 58 },
        { x: 94, y: 74 },
        { x: 76, y: 74 },
      ],
    ],
    perspective: {
      minY: 62,
      maxY: 95,
      minHeightRatio: 0.21,
      maxHeightRatio: 0.29,
      minPx: 108,
      maxPx: 215,
      baseCharacterScale: 1,
      farScale: 0.91,
      nearScale: 1.09,
      perspectiveDepth: 0.30,
      referenceHeight: 162,
      feetAnchor: { x: 0.5, y: 1.0 },
    },
    spawnPoint: { x: 20, y: 86 },
    occlusionZones: [
      {
        id: 'hue04-archive-table',
        label: 'Bàn trưng bày tư liệu lịch sử Huế',
        splitY: 79,
        bounds: { x: 38, y: 64, width: 24, height: 15 },
      },
    ],
  } satisfies SceneSpatialMetadata,

  /** Station 06 — Thanh âm xứ Huế (Nhà rường & Không gian Âm nhạc – Văn hóa) */
  hue06CulturalHouse: {
    sceneId: 'HUE-06',
    sceneName: 'Không gian Nhà rường & Thanh âm xứ Huế',
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      [
        { x: 8, y: 64 },
        { x: 92, y: 64 },
        { x: 94, y: 95 },
        { x: 6, y: 95 },
      ],
    ],
    collisionPolygons: [
      // Central carved wooden tea & traditional instrument stand
      [
        { x: 36, y: 63 },
        { x: 64, y: 63 },
        { x: 64, y: 78 },
        { x: 36, y: 78 },
      ],
    ],
    perspective: {
      minY: 64,
      maxY: 95,
      minHeightRatio: 0.21,
      maxHeightRatio: 0.30,
      minPx: 108,
      maxPx: 218,
      baseCharacterScale: 1,
      farScale: 0.92,
      nearScale: 1.08,
      perspectiveDepth: 0.28,
      referenceHeight: 164,
      feetAnchor: { x: 0.5, y: 1.0 },
    },
    spawnPoint: { x: 22, y: 87 },
    occlusionZones: [
      {
        id: 'hue06-tea-instrument-table',
        label: 'Bàn trà & Giá nhạc cụ Nhà rường Huế',
        splitY: 78,
        bounds: { x: 36, y: 63, width: 28, height: 15 },
      },
    ],
  } satisfies SceneSpatialMetadata,

  /** Station 07 — Địa lý & Thiên nhiên Huế (Bạch Mã – Sông Hương – Phá Tam Giang) */
  hue07NatureReserve: {
    sceneId: 'HUE-07',
    sceneName: 'Đài quan sát Thiên nhiên & Hệ sinh thái Huế',
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      // Wooden boardwalk & safe riverbank observation path ONLY (strictly below water & cliff)
      [
        { x: 8, y: 68 },
        { x: 92, y: 68 },
        { x: 95, y: 95 },
        { x: 5, y: 95 },
      ],
    ],
    collisionPolygons: [
      // Upper Perfume River & Lagoon water channel (character NEVER walks on water!)
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 68 },
        { x: 0, y: 68 },
      ],
      // Center hydrological measurement pillar & relief map table
      [
        { x: 43, y: 71 },
        { x: 57, y: 71 },
        { x: 57, y: 81 },
        { x: 43, y: 81 },
      ],
    ],
    perspective: {
      minY: 68,
      maxY: 95,
      minHeightRatio: 0.21,
      maxHeightRatio: 0.29,
      minPx: 106,
      maxPx: 215,
      baseCharacterScale: 1,
      farScale: 0.92,
      nearScale: 1.08,
      perspectiveDepth: 0.28,
      referenceHeight: 162,
      feetAnchor: { x: 0.5, y: 1.0 },
    },
    spawnPoint: { x: 18, y: 86 },
  } satisfies SceneSpatialMetadata,

  /** Station 08 — Đô thị Di sản & Phát triển Bền vững (Phố cổ – Sông Hương – Huế Xanh) */
  hue08HeritageCity: {
    sceneId: 'HUE-08',
    sceneName: 'Không gian Đô thị Di sản & Tương lai Xanh Huế',
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      // Pedestrian riverside promenade ONLY (excludes river water and urban scale model)
      [
        { x: 8, y: 66 },
        { x: 92, y: 66 },
        { x: 95, y: 95 },
        { x: 5, y: 95 },
      ],
    ],
    collisionPolygons: [
      // Perfume River channel & far bank (no walking on water!)
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 65 },
        { x: 0, y: 65 },
      ],
      // Central architectural urban planning model display
      [
        { x: 40, y: 68 },
        { x: 60, y: 68 },
        { x: 60, y: 80 },
        { x: 40, y: 80 },
      ],
    ],
    perspective: {
      minY: 66,
      maxY: 95,
      minHeightRatio: 0.21,
      maxHeightRatio: 0.30,
      minPx: 108,
      maxPx: 220,
      baseCharacterScale: 1,
      farScale: 0.92,
      nearScale: 1.08,
      perspectiveDepth: 0.30,
      referenceHeight: 164,
      feetAnchor: { x: 0.5, y: 1.0 },
    },
    spawnPoint: { x: 20, y: 86 },
    occlusionZones: [
      {
        id: 'hue08-urban-model',
        label: 'Sa bàn Quy hoạch Đô thị Di sản Huế',
        splitY: 80,
        bounds: { x: 40, y: 68, width: 20, height: 12 },
      },
    ],
  } satisfies SceneSpatialMetadata,

  /** Station 03 (Inner Plaza) — Quảng trường Ngọ Môn (V11.3.1 §9) */
  hue03NgoMonPlaza: {
    sceneId: 'HUE-03-PLAZA',
    sceneName: 'Quảng trường Ngọ Môn · Đại Nội Huế',
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      [
        { x: 8, y: 60 },
        { x: 92, y: 60 },
        { x: 95, y: 94 },
        { x: 5, y: 94 },
      ],
    ],
    collisionPolygons: [
      // Upper Ngọ Môn stone rampart walls & moat borders (never walk onto walls or roofs!)
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 59 },
        { x: 0, y: 59 },
      ],
      // Left Kim Thủy Moat / Lotus Pond & stone balustrade (V14.0 §14 — impassable water!)
      [
        { x: 5, y: 60 },
        { x: 36, y: 60 },
        { x: 36, y: 76 },
        { x: 5, y: 76 },
      ],
      // Right Kim Thủy Moat / Lotus Pond & stone balustrade (V14.0 §14 — impassable water!)
      [
        { x: 64, y: 60 },
        { x: 95, y: 60 },
        { x: 95, y: 76 },
        { x: 64, y: 76 },
      ],
    ],
    perspective: {
      minY: 60,
      maxY: 94,
      minHeightRatio: 0.19,
      maxHeightRatio: 0.28,
      minPx: 108,
      maxPx: 218,
      baseCharacterScale: 1,
      farScale: 0.88,
      nearScale: 1.12,
      perspectiveDepth: 0.34,
      referenceHeight: 160,
      feetAnchor: { x: 0.5, y: 1.0 },
    },
    spawnPoint: { x: 44, y: 84 },
  } satisfies SceneSpatialMetadata,

  /** Station 03 (Inner Courtyard) — Sân Đại Triều Nghi & Điện Thái Hòa (V11.3.1 §9) */
  hue03InnerCourtyard: {
    sceneId: 'HUE-03-INNER',
    sceneName: 'Sân trong Đại Nội · Cầu Trung Đạo & Điện Thái Hòa',
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      [
        { x: 10, y: 58 },
        { x: 90, y: 58 },
        { x: 94, y: 94 },
        { x: 6, y: 94 },
      ],
    ],
    collisionPolygons: [
      // Thai Hoa Palace upper terrace & roofs
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 57 },
        { x: 0, y: 57 },
      ],
      // Thái Dịch Lotus Pond — Left of Trung Đạo Bridge (impassable water!)
      [
        { x: 6, y: 64 },
        { x: 37, y: 64 },
        { x: 37, y: 78 },
        { x: 6, y: 78 },
      ],
      // Thái Dịch Lotus Pond — Right of Trung Đạo Bridge (impassable water!)
      [
        { x: 63, y: 64 },
        { x: 94, y: 64 },
        { x: 94, y: 78 },
        { x: 63, y: 78 },
      ],
    ],
    perspective: {
      minY: 58,
      maxY: 94,
      minHeightRatio: 0.18,
      maxHeightRatio: 0.27,
      minPx: 104,
      maxPx: 212,
      baseCharacterScale: 1,
      farScale: 0.86,
      nearScale: 1.12,
      perspectiveDepth: 0.36,
      referenceHeight: 156,
      feetAnchor: { x: 0.5, y: 1.0 },
    },
    spawnPoint: { x: 50, y: 84 },
  } satisfies SceneSpatialMetadata,
} as const;
