import type { CollisionManager } from './CollisionManager';
import type { Vec2, WorldSceneDefinition } from './types';

interface GridNode {
  gx: number;
  gy: number;
  g: number;
  f: number;
  parentKey: string | null;
}

/**
 * NavigationManager
 * 8-directional Grid A* pathfinding with corner-clipping prevention and line-of-sight string pulling.
 */
export class NavigationManager {
  private readonly cellSize = 24;
  private readonly collision: CollisionManager;

  constructor(collision: CollisionManager) {
    this.collision = collision;
  }

  public findPath(
    start: Vec2,
    goal: Vec2,
    scene: WorldSceneDefinition,
    agentRadius = 11,
  ): Vec2[] {
    const safeGoal = this.collision.findNearestWalkablePoint(
      goal,
      scene,
      start,
      agentRadius,
    );

    if (this.hasLineOfSight(start, safeGoal, scene, agentRadius)) {
      return [safeGoal];
    }

    const cols = Math.ceil(scene.worldWidth / this.cellSize);
    const rows = Math.ceil(scene.worldHeight / this.cellSize);
    const toGrid = (p: Vec2) => ({
      gx: Math.max(0, Math.min(cols - 1, Math.floor(p.x / this.cellSize))),
      gy: Math.max(0, Math.min(rows - 1, Math.floor(p.y / this.cellSize))),
    });
    const toWorld = (gx: number, gy: number): Vec2 => ({
      x: (gx + 0.5) * this.cellSize,
      y: (gy + 0.5) * this.cellSize,
    });
    const keyOf = (gx: number, gy: number) => `${gx},${gy}`;

    const sGrid = toGrid(start);
    const gGrid = toGrid(safeGoal);
    const walkCache = new Map<string, boolean>();
    const isCellWalkable = (gx: number, gy: number): boolean => {
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return false;
      const k = keyOf(gx, gy);
      const cached = walkCache.get(k);
      if (cached !== undefined) return cached;
      const ok = this.collision.isPointWalkable(toWorld(gx, gy), scene, agentRadius);
      walkCache.set(k, ok);
      return ok;
    };

    const open = new Map<string, GridNode>();
    const closed = new Map<string, GridNode>();
    const startKey = keyOf(sGrid.gx, sGrid.gy);
    const goalKey = keyOf(gGrid.gx, gGrid.gy);

    const heuristic = (ax: number, ay: number) =>
      Math.hypot(ax - gGrid.gx, ay - gGrid.gy);

    open.set(startKey, {
      gx: sGrid.gx,
      gy: sGrid.gy,
      g: 0,
      f: heuristic(sGrid.gx, sGrid.gy),
      parentKey: null,
    });

    const dirs: ReadonlyArray<[number, number, number]> = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, Math.SQRT2],
      [1, -1, Math.SQRT2],
      [-1, 1, Math.SQRT2],
      [-1, -1, Math.SQRT2],
    ];

    let iterations = 0;
    const maxIterations = 2400;
    let foundNode: GridNode | null = null;

    while (open.size > 0 && iterations < maxIterations) {
      iterations++;
      let bestKey = '';
      let bestNode: GridNode | null = null;
      for (const [k, n] of open) {
        if (!bestNode || n.f < bestNode.f) {
          bestNode = n;
          bestKey = k;
        }
      }
      if (!bestNode) break;

      if (bestKey === goalKey) {
        foundNode = bestNode;
        break;
      }

      open.delete(bestKey);
      closed.set(bestKey, bestNode);

      for (const [dx, dy, stepCost] of dirs) {
        const nx = bestNode.gx + dx;
        const ny = bestNode.gy + dy;
        const nk = keyOf(nx, ny);
        if (closed.has(nk)) continue;
        if (nk !== goalKey && !isCellWalkable(nx, ny)) continue;

        // Prevent diagonal corner clipping through walls
        if (dx !== 0 && dy !== 0) {
          if (!isCellWalkable(bestNode.gx + dx, bestNode.gy) || !isCellWalkable(bestNode.gx, bestNode.gy + dy)) {
            continue;
          }
        }

        const tentativeG = bestNode.g + stepCost;
        const existing = open.get(nk);
        if (!existing || tentativeG < existing.g) {
          open.set(nk, {
            gx: nx,
            gy: ny,
            g: tentativeG,
            f: tentativeG + heuristic(nx, ny),
            parentKey: bestKey,
          });
        }
      }
    }

    if (!foundNode) {
      return [];
    }

    const rawPoints: Vec2[] = [];
    let cursor: GridNode | undefined = foundNode;
    while (cursor && cursor.parentKey !== null) {
      rawPoints.push(toWorld(cursor.gx, cursor.gy));
      cursor = closed.get(cursor.parentKey);
    }
    rawPoints.reverse();
    if (rawPoints.length > 0) {
      rawPoints[rawPoints.length - 1] = safeGoal;
    } else {
      rawPoints.push(safeGoal);
    }

    return this.smoothPath(start, rawPoints, scene, agentRadius);
  }

  private hasLineOfSight(
    a: Vec2,
    b: Vec2,
    scene: WorldSceneDefinition,
    radius: number,
  ): boolean {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(2, Math.ceil(dist / 12));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const pt: Vec2 = {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
      if (!this.collision.isPointWalkable(pt, scene, radius)) {
        return false;
      }
    }
    return true;
  }

  private smoothPath(
    start: Vec2,
    waypoints: Vec2[],
    scene: WorldSceneDefinition,
    radius: number,
  ): Vec2[] {
    if (waypoints.length <= 1) return waypoints;
    const result: Vec2[] = [];
    let anchor = start;
    let idx = 0;

    while (idx < waypoints.length) {
      let furthest = idx;
      for (let j = waypoints.length - 1; j > idx; j--) {
        if (this.hasLineOfSight(anchor, waypoints[j], scene, radius)) {
          furthest = j;
          break;
        }
      }
      result.push(waypoints[furthest]);
      anchor = waypoints[furthest];
      idx = furthest + 1;
    }
    return result;
  }
}
