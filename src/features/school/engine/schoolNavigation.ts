export interface WorldPoint {
  x: number;
  y: number;
}

export interface ObstacleCircle {
  id: string;
  label: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/**
 * Calibrated Walkable Courtyard Polygon in normalized 0..100 scene coordinates
 * matched to public/assets/school/school-backdrop.webp stone plaza.
 * Excludes sky, campus buildings, left pavilion, flower planters, and benches.
 */
export const SCHOOL_WALKABLE_POLYGON: readonly WorldPoint[] = [
  { x: 25.5, y: 63.0 },
  { x: 39.5, y: 63.0 },
  { x: 48.0, y: 67.5 },
  { x: 64.0, y: 70.0 },
  { x: 74.5, y: 71.0 },
  { x: 78.5, y: 76.0 },
  { x: 88.0, y: 89.0 },
  { x: 92.0, y: 95.5 },
  { x: 22.0, y: 95.5 },
  { x: 26.0, y: 76.0 },
] as const;

/**
 * Solid environmental obstacles inside/adjacent to the courtyard.
 * Characters cannot walk through the shade tree trunk or ceramic planter.
 */
export const SCHOOL_OBSTACLES: readonly ObstacleCircle[] = [
  {
    id: 'courtyard_shade_tree',
    label: 'Cây bóng mát sân trường',
    x: 38.0,
    y: 76.5,
    rx: 4.2,
    ry: 2.5,
  },
  {
    id: 'library_ceramic_pot',
    label: 'Chậu hoa trước thư viện',
    x: 71.2,
    y: 73.2,
    rx: 3.1,
    ry: 2.1,
  },
] as const;

/**
 * Calibrated landmarks for FPT School Huế scene (normalized 0..100 coordinates).
 */
export const SCHOOL_LANDMARKS = {
  playerSpawn: { x: 29.5, y: 86.5 } as WorldPoint,
  teacherNpc: { x: 56.5, y: 76.0 } as WorldPoint,
  teacherInteractRadius: 12.0,
  shadeTreeAnchor: { x: 38.0, y: 76.5 } as WorldPoint,
  libraryDoorSignpost: { x: 71.5, y: 67.0 } as WorldPoint,
  libraryInteractPoint: { x: 67.5, y: 73.5 } as WorldPoint,
  libraryInteractRadius: 13.5,
} as const;

/**
 * Standard ray-casting point-in-polygon check.
 */
export function isPointInPolygon(
  point: WorldPoint,
  polygon: readonly WorldPoint[] = SCHOOL_WALKABLE_POLYGON,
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

export function isInsideObstacle(
  point: WorldPoint,
  obstacles: readonly ObstacleCircle[] = SCHOOL_OBSTACLES,
): boolean {
  for (const obs of obstacles) {
    const dx = (point.x - obs.x) / obs.rx;
    const dy = (point.y - obs.y) / obs.ry;
    if (dx * dx + dy * dy < 1) {
      return true;
    }
  }
  return false;
}

export function isPointWalkable(point: WorldPoint): boolean {
  return isPointInPolygon(point) && !isInsideObstacle(point);
}

/**
 * Projects an invalid/out-of-bounds click onto the nearest valid walkable point
 * along the segment from `from` to `target` (or nearest polygon boundary), ensuring
 * characters NEVER teleport across walls, trees, or planters.
 */
export function resolveWalkableTarget(
  from: WorldPoint,
  requested: WorldPoint,
): { target: WorldPoint; blocked: boolean } {
  if (isPointWalkable(requested)) {
    return { target: requested, blocked: false };
  }

  // Binary / stepped ray march from `from` toward `requested` to stop cleanly at boundary/obstacle
  const steps = 32;
  let lastValid = isPointWalkable(from) ? { ...from } : { ...SCHOOL_LANDMARKS.playerSpawn };
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const candidate: WorldPoint = {
      x: from.x + (requested.x - from.x) * t,
      y: from.y + (requested.y - from.y) * t,
    };
    if (isPointWalkable(candidate)) {
      lastValid = candidate;
    } else {
      break;
    }
  }

  return { target: lastValid, blocked: true };
}

/**
 * Advances character smoothly from `current` toward `target` with obstacle collision slide
 * (tries full step -> X-only slide -> Y-only slide so walking around the tree feels fluid).
 */
export function stepCharacterMovement(
  current: WorldPoint,
  target: WorldPoint,
  speedUnitsPerSec: number,
  dtSeconds: number,
): { position: WorldPoint; arrived: boolean; dx: number; dy: number } {
  const dx = target.x - current.x;
  const dy = target.y - current.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 0.45) {
    return { position: current, arrived: true, dx: 0, dy: 0 };
  }

  const maxStep = Math.min(dist, speedUnitsPerSec * Math.max(0, Math.min(dtSeconds, 0.1)));
  const nx = (dx / dist) * maxStep;
  const ny = (dy / dist) * maxStep;

  const fullNext: WorldPoint = { x: current.x + nx, y: current.y + ny };
  if (isPointWalkable(fullNext)) {
    return { position: fullNext, arrived: dist - maxStep < 0.45, dx: nx, dy: ny };
  }

  // Attempt smooth horizontal or vertical wall/tree slide
  const slideX: WorldPoint = { x: current.x + nx, y: current.y };
  if (Math.abs(nx) > 0.02 && isPointWalkable(slideX)) {
    return { position: slideX, arrived: false, dx: nx, dy: 0 };
  }

  const slideY: WorldPoint = { x: current.x, y: current.y + ny };
  if (Math.abs(ny) > 0.02 && isPointWalkable(slideY)) {
    return { position: slideY, arrived: false, dx: 0, dy: ny };
  }

  return { position: current, arrived: true, dx: 0, dy: 0 };
}

/**
 * Continuous Perspective Scaling based on courtyard depth Y (63 = far back .. 96 = foreground).
 * Farther characters appear naturally smaller (~0.58x); closer characters scale smoothly up (~1.04x).
 */
export function computePerspectiveScale(y: number): number {
  const minY = 63;
  const maxY = 96;
  const minScale = 0.58;
  const maxScale = 1.04;
  const t = Math.max(0, Math.min(1, (y - minY) / (maxY - minY)));
  return Number((minScale + t * (maxScale - minScale)).toFixed(3));
}

/**
 * Real Y-based Depth Sorting for Layer 05–07 (Shade Tree, NPC Teacher, Player Character).
 * Lower Y (farther back) renders behind higher Y (closer to viewer).
 */
export function computeDepthZIndex(y: number): number {
  return Math.round(20 + Math.max(0, Math.min(100, y)) * 0.6);
}

export function distanceBetween(a: WorldPoint, b: WorldPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function isWithinInteractionZone(
  player: WorldPoint,
  target: WorldPoint,
  radius: number,
): boolean {
  return distanceBetween(player, target) <= radius;
}
