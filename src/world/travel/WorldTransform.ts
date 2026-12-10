import type {
  CameraBoundsRect,
  IsometricLaneWaypoint,
  WorldPoint2D,
  WorldPolygon2D,
} from './travelTypes';

export interface LaneSamplePose {
  x: number;
  y: number;
  headingRad: number;
  perspectiveScale: number;
  progress: number;
}

export interface WorldTransformViewport {
  cssWidth: number;
  cssHeight: number;
  worldWidth: number;
  worldHeight: number;
  projOffsetX: number;
  projOffsetY: number;
  projScale: number;
}

/**
 * V13.3 — Unified WorldTransform Engine.
 *
 * Establishes ONE shared logical world coordinate space (1600×900) for:
 * - Background isometric environment plate
 * - Road surface & vehicleLanePath
 * - Vehicle chassis, wheels, shadows, and mounted student avatar
 * - Camera follow & clamping within cameraBounds
 * - Obstacle polygon collision guards
 */
export class WorldTransform {
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly worldScale: number;
  readonly cameraBounds: CameraBoundsRect;

  cameraX: number;
  cameraY: number;
  cameraZoom: number;

  constructor(opts: {
    worldWidth?: number;
    worldHeight?: number;
    worldScale?: number;
    cameraBounds?: CameraBoundsRect;
    initialZoom?: number;
  } = {}) {
    this.worldWidth = opts.worldWidth ?? 1600;
    this.worldHeight = opts.worldHeight ?? 900;
    this.worldScale = opts.worldScale ?? 0.065;
    this.cameraBounds = opts.cameraBounds ?? {
      minX: 0,
      minY: 0,
      maxX: this.worldWidth,
      maxY: this.worldHeight,
    };
    this.cameraZoom = opts.initialZoom ?? 1.08;
    this.cameraX = this.worldWidth * 0.5;
    this.cameraY = this.worldHeight * 0.5;
  }

  /**
   * Clamps camera center so the viewport never exposes empty margins outside cameraBounds.
   */
  clampCamera(targetX: number, targetY: number, zoom = this.cameraZoom): WorldPoint2D {
    const safeZoom = Math.max(1.0, Math.min(2.0, zoom));
    const halfVisW = this.worldWidth / (2 * safeZoom);
    const halfVisH = this.worldHeight / (2 * safeZoom);

    const minCenterX = this.cameraBounds.minX + halfVisW;
    const maxCenterX = this.cameraBounds.maxX - halfVisW;
    const minCenterY = this.cameraBounds.minY + halfVisH;
    const maxCenterY = this.cameraBounds.maxY - halfVisH;

    const cx =
      minCenterX > maxCenterX
        ? (this.cameraBounds.minX + this.cameraBounds.maxX) * 0.5
        : Math.max(minCenterX, Math.min(maxCenterX, targetX));
    const cy =
      minCenterY > maxCenterY
        ? (this.cameraBounds.minY + this.cameraBounds.maxY) * 0.5
        : Math.max(minCenterY, Math.min(maxCenterY, targetY));

    return { x: cx, y: cy };
  }

  /**
   * Smoothly follows a moving vehicle/character target in world coordinates.
   */
  followTarget(target: WorldPoint2D, targetZoom: number, dtSec: number): void {
    const clampedZoom = Math.max(1.0, Math.min(1.6, targetZoom));
    const clamped = this.clampCamera(target.x, target.y, clampedZoom);
    const alpha = Math.min(1, Math.max(0.04, dtSec * 4.2));
    this.cameraZoom += (clampedZoom - this.cameraZoom) * alpha;
    this.cameraX += (clamped.x - this.cameraX) * alpha;
    this.cameraY += (clamped.y - this.cameraY) * alpha;
  }

  /**
   * Directly sets camera position (useful for deterministic frame rendering from progress t).
   */
  setCameraTargetImmediate(target: WorldPoint2D, zoom: number): void {
    const clampedZoom = Math.max(1.0, Math.min(1.6, zoom));
    const clamped = this.clampCamera(target.x, target.y, clampedZoom);
    this.cameraZoom = clampedZoom;
    this.cameraX = clamped.x;
    this.cameraY = clamped.y;
  }

  /**
   * Applies the unified camera transform onto a CanvasRenderingContext2D already scaled to logical world space.
   */
  applyToCanvas(ctx: CanvasRenderingContext2D): void {
    ctx.translate(this.worldWidth * 0.5, this.worldHeight * 0.5);
    ctx.scale(this.cameraZoom, this.cameraZoom);
    ctx.translate(-this.cameraX, -this.cameraY);
  }

  /**
   * Projects a logical world coordinate into viewport CSS pixels.
   */
  worldToScreen(point: WorldPoint2D, vp: WorldTransformViewport): WorldPoint2D {
    const camLocalX = (point.x - this.cameraX) * this.cameraZoom + this.worldWidth * 0.5;
    const camLocalY = (point.y - this.cameraY) * this.cameraZoom + this.worldHeight * 0.5;
    return {
      x: vp.projOffsetX + camLocalX * vp.projScale,
      y: vp.projOffsetY + camLocalY * vp.projScale,
    };
  }

  /**
   * Inverse-projects viewport CSS pixels back into logical world coordinates.
   */
  screenToWorld(point: WorldPoint2D, vp: WorldTransformViewport): WorldPoint2D {
    const camLocalX = (point.x - vp.projOffsetX) / Math.max(0.0001, vp.projScale);
    const camLocalY = (point.y - vp.projOffsetY) / Math.max(0.0001, vp.projScale);
    return {
      x: (camLocalX - this.worldWidth * 0.5) / this.cameraZoom + this.cameraX,
      y: (camLocalY - this.worldHeight * 0.5) / this.cameraZoom + this.cameraY,
    };
  }
}

/**
 * Samples a continuous position, tangent heading angle, and perspective scale
 * along an isometric vehicleLanePath at normalized progress t in [0, 1].
 */
export function sampleIsometricLanePath(
  waypoints: readonly IsometricLaneWaypoint[],
  t: number,
): LaneSamplePose {
  if (waypoints.length === 0) {
    return { x: 800, y: 450, headingRad: 0, perspectiveScale: 1, progress: 0 };
  }
  if (waypoints.length === 1) {
    return {
      x: waypoints[0].x,
      y: waypoints[0].y,
      headingRad: 0,
      perspectiveScale: waypoints[0].perspectiveScale,
      progress: 0,
    };
  }

  const clampedT = Math.max(0, Math.min(1, t));

  // Compute cumulative arc length so vehicle travels at uniform visual ground speed
  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < waypoints.length - 1; i += 1) {
    const dx = waypoints[i + 1].x - waypoints[i].x;
    const dy = waypoints[i + 1].y - waypoints[i].y;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    totalLen += len;
  }

  if (totalLen <= 0.0001) {
    return {
      x: waypoints[0].x,
      y: waypoints[0].y,
      headingRad: 0,
      perspectiveScale: waypoints[0].perspectiveScale,
      progress: clampedT,
    };
  }

  const targetDist = clampedT * totalLen;
  let accum = 0;
  for (let i = 0; i < segLengths.length; i += 1) {
    const segLen = segLengths[i];
    if (accum + segLen >= targetDist || i === segLengths.length - 1) {
      const localT = segLen > 0.0001 ? Math.max(0, Math.min(1, (targetDist - accum) / segLen)) : 0;
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const x = a.x + (b.x - a.x) * localT;
      const y = a.y + (b.y - a.y) * localT;
      const perspectiveScale = a.perspectiveScale + (b.perspectiveScale - a.perspectiveScale) * localT;
      const headingRad = Math.atan2(b.y - a.y, b.x - a.x);
      return { x, y, headingRad, perspectiveScale, progress: clampedT };
    }
    accum += segLen;
  }

  const last = waypoints[waypoints.length - 1];
  const prev = waypoints[waypoints.length - 2];
  return {
    x: last.x,
    y: last.y,
    headingRad: Math.atan2(last.y - prev.y, last.x - prev.x),
    perspectiveScale: last.perspectiveScale,
    progress: 1,
  };
}

/**
 * Ray-casting point-in-polygon test in shared logical world coordinates.
 */
export function isPointInWorldPolygon(
  point: WorldPoint2D,
  polygon: readonly WorldPoint2D[],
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

/**
 * Returns the first colliding obstacle polygon if a vehicle/character point penetrates any obstacle.
 */
export function findCollidingObstaclePolygon(
  point: WorldPoint2D,
  obstacles: readonly WorldPolygon2D[],
): WorldPolygon2D | null {
  for (const poly of obstacles) {
    if (isPointInWorldPolygon(point, poly.points)) {
      return poly;
    }
  }
  return null;
}
