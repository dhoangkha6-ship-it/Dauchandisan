export interface ColliderBox3D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface WorldBounds3D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface GroundedTransform3D {
  x: number;
  y: number;
  z: number;
  collided: boolean;
}

/**
 * Pure collision & terrain grounding solver for 3D exploration scenes (§8).
 * Guarantees the character sits strictly flush at groundHeightAt(x, z) — never sinking or floating —
 * and slides smoothly around AABB obstacles (walls, desks, doors, architecture).
 */
export function resolveCharacterMovement3D(params: {
  x: number;
  z: number;
  dx: number;
  dz: number;
  radius: number;
  bounds: WorldBounds3D;
  obstacles: readonly ColliderBox3D[];
  groundHeightAt?: (x: number, z: number) => number;
}): GroundedTransform3D {
  const { radius, bounds, obstacles, groundHeightAt } = params;

  let nextX = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, params.x + params.dx));
  let nextZ = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, params.z + params.dz));
  let collided = nextX !== params.x + params.dx || nextZ !== params.z + params.dz;

  for (const box of obstacles) {
    const closestX = Math.max(box.minX, Math.min(nextX, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(nextZ, box.maxZ));
    const distX = nextX - closestX;
    const distZ = nextZ - closestZ;
    const distSq = distX * distX + distZ * distZ;

    if (distSq < radius * radius) {
      collided = true;
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        nextX += (distX / dist) * push;
        nextZ += (distZ / dist) * push;
      } else {
        // Inside AABB center fallback: push out along nearest edge
        const toLeft = Math.abs(nextX - box.minX);
        const toRight = Math.abs(box.maxX - nextX);
        const toBack = Math.abs(nextZ - box.minZ);
        const toFront = Math.abs(box.maxZ - nextZ);
        const minEdge = Math.min(toLeft, toRight, toBack, toFront);
        if (minEdge === toLeft) nextX = box.minX - radius;
        else if (minEdge === toRight) nextX = box.maxX + radius;
        else if (minEdge === toBack) nextZ = box.minZ - radius;
        else nextZ = box.maxZ + radius;
      }
    }
  }

  nextX = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, nextX));
  nextZ = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, nextZ));
  const y = groundHeightAt ? groundHeightAt(nextX, nextZ) : 0;

  return { x: nextX, y, z: nextZ, collided };
}
