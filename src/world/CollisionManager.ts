import type { Vec2, WorldSceneDefinition, WorldZonePolygon } from './types';

/**
 * CollisionManager
 * Enforces polygon-based walkable bounds, impassable architectural/furniture/water zones,
 * smooth wall sliding, NPC separation, vehicle chassis exclusion, and transition triggers.
 */
export class CollisionManager {
  public pointInPolygon(pt: Vec2, polygon: readonly Vec2[]): boolean {
    if (polygon.length < 3) return false;
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x;
      const yi = polygon[i].y;
      const xj = polygon[j].x;
      const yj = polygon[j].y;
      const intersects =
        yi > pt.y !== yj > pt.y &&
        pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
      if (intersects) inside = !inside;
    }
    return inside;
  }

  public isPointWalkable(
    pt: Vec2,
    scene: WorldSceneDefinition,
    radius = 12,
  ): boolean {
    if (
      pt.x < radius ||
      pt.x > scene.worldWidth - radius ||
      pt.y < radius ||
      pt.y > scene.worldHeight - radius
    ) {
      return false;
    }

    const inAnyWalkable = scene.walkableZones.some((z) =>
      this.pointInPolygon(pt, z.polygon),
    );
    if (!inAnyWalkable) return false;

    const sampleOffsets: readonly Vec2[] =
      radius > 0
        ? [
            { x: 0, y: 0 },
            { x: radius, y: 0 },
            { x: -radius, y: 0 },
            { x: 0, y: radius * 0.65 },
            { x: 0, y: -radius * 0.65 },
          ]
        : [{ x: 0, y: 0 }];

    for (const blocker of scene.collisionZones) {
      for (const off of sampleOffsets) {
        if (
          this.pointInPolygon(
            { x: pt.x + off.x, y: pt.y + off.y },
            blocker.polygon,
          )
        ) {
          return false;
        }
      }
    }

    return true;
  }

  public isSegmentWalkable(
    a: Vec2,
    b: Vec2,
    scene: WorldSceneDefinition,
    radius = 12,
    maxStepPx = 6,
  ): boolean {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(dist / Math.max(2, maxStepPx)));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sample: Vec2 = {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
      if (!this.isPointWalkable(sample, scene, radius)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Substep swept movement resolver (V11.3.1 §4):
   * Advances in small <= 6px increments from current -> desired with per-substep axis sliding
   * so high speed (Shift jog) or frame drops can NEVER tunnel across thin glass walls, tables, or water.
   */
  public resolveSweptMovement(
    current: Vec2,
    desired: Vec2,
    scene: WorldSceneDefinition,
    radius = 12,
    blockingCircles: ReadonlyArray<{ x: number; y: number; r: number }> = [],
    maxSubstepPx = 6,
  ): Vec2 {
    const blockedByCircle = (pt: Vec2): boolean =>
      blockingCircles.some((c) => Math.hypot(pt.x - c.x, pt.y - c.y) < c.r + radius);

    const canOccupy = (pt: Vec2): boolean =>
      this.isPointWalkable(pt, scene, radius) && !blockedByCircle(pt);

    const totalDx = desired.x - current.x;
    const totalDy = desired.y - current.y;
    const totalDist = Math.hypot(totalDx, totalDy);
    if (totalDist < 0.01) return current;

    const steps = Math.max(1, Math.ceil(totalDist / Math.max(2, maxSubstepPx)));
    const stepDx = totalDx / steps;
    const stepDy = totalDy / steps;

    let cursor: Vec2 = { x: current.x, y: current.y };

    for (let i = 0; i < steps; i++) {
      const next: Vec2 = { x: cursor.x + stepDx, y: cursor.y + stepDy };
      if (canOccupy(next)) {
        cursor = next;
        continue;
      }
      const slideX: Vec2 = { x: cursor.x + stepDx, y: cursor.y };
      if (Math.abs(stepDx) > 0.01 && canOccupy(slideX)) {
        cursor = slideX;
        continue;
      }
      const slideY: Vec2 = { x: cursor.x, y: cursor.y + stepDy };
      if (Math.abs(stepDy) > 0.01 && canOccupy(slideY)) {
        cursor = slideY;
        continue;
      }
      // Blocked on both axes at this substep — stop right at obstacle boundary
      break;
    }

    return cursor;
  }

  public resolveMovementWithSlide(
    current: Vec2,
    desired: Vec2,
    scene: WorldSceneDefinition,
    radius = 12,
    blockingCircles: ReadonlyArray<{ x: number; y: number; r: number }> = [],
  ): Vec2 {
    return this.resolveSweptMovement(current, desired, scene, radius, blockingCircles, 6);
  }

  public findNearestWalkablePoint(
    target: Vec2,
    scene: WorldSceneDefinition,
    fallback: Vec2,
    radius = 12,
  ): Vec2 {
    if (this.isPointWalkable(target, scene, radius)) {
      return target;
    }

    const maxSteps = 22;
    const angles = 20;
    for (let step = 1; step <= maxSteps; step++) {
      const dist = step * 14;
      for (let a = 0; a < angles; a++) {
        const theta = (a / angles) * Math.PI * 2;
        const candidate: Vec2 = {
          x: target.x + Math.cos(theta) * dist,
          y: target.y + Math.sin(theta) * dist,
        };
        if (this.isPointWalkable(candidate, scene, radius)) {
          return candidate;
        }
      }
    }
    return fallback;
  }

  public findTransitionAtPoint(
    pt: Vec2,
    scene: WorldSceneDefinition,
  ): WorldZonePolygon | null {
    for (const tz of scene.transitionZones) {
      if (this.pointInPolygon(pt, tz.polygon)) {
        return tz;
      }
    }
    return null;
  }
}
