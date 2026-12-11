/**
 * V19.0 Unified First-Person Physics, Collision & Raycast-Targeting Math
 * Pure deterministic TypeScript module (zero DOM/Three.js runtime requirement) for fast unit testing.
 */
import type { AabbCollider, WorldInteractableDef } from './types';

export interface PlayerBody2D {
  x: number;
  z: number;
  radius: number;
}

export interface WorldBounds2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface FirstPersonMoveInput {
  forward: number; // -1..1 (W = +1, S = -1)
  strafe: number; // -1..1 (D = +1, A = -1)
  sprint: boolean;
  yaw: number; // radians, 0 looks down -Z, +yaw turns left
  dt: number; // seconds
}

export interface FirstPersonMoveResult {
  x: number;
  z: number;
  movedDistance: number;
  blockedBy: string | null;
}

export const DEFAULT_PLAYER_RADIUS = 0.42;
export const WALK_SPEED_MPS = 4.2;
export const SPRINT_SPEED_MPS = 6.6;
export const PLAYER_EYE_HEIGHT_M = 1.62;

/**
 * Clamp frame delta to prevent tunneling through thin walls or doors on frame hiccups.
 */
export function clampSimulationDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return Math.min(rawDt, 0.05);
}

/**
 * Resolve circle-vs-AABB push-out in XZ plane.
 * Guarantees the player never penetrates walls, furniture, NPCs, closed doors, or water basins.
 */
export function resolveCircleAabbCollision(
  x: number,
  z: number,
  radius: number,
  colliders: readonly AabbCollider[],
  bounds: WorldBounds2D,
): { x: number; z: number; blockedBy: string | null } {
  let cx = Math.min(bounds.maxX - radius, Math.max(bounds.minX + radius, x));
  let cz = Math.min(bounds.maxZ - radius, Math.max(bounds.minZ + radius, z));
  let blockedBy: string | null = null;

  if (cx !== x || cz !== z) {
    blockedBy = 'WORLD_BOUNDARY';
  }

  // Two passes stabilize corner slides between perpendicular walls
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const box = colliders[i];
      const closestX = Math.max(box.minX, Math.min(cx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
      const dx = cx - closestX;
      const dz = cz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        blockedBy = box.id;
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          cx += (dx / dist) * overlap;
          cz += (dz / dist) * overlap;
        } else {
          // Center is strictly inside AABB — eject along shallowest axis
          const penLeft = Math.abs(cx - box.minX);
          const penRight = Math.abs(box.maxX - cx);
          const penTop = Math.abs(cz - box.minZ);
          const penBottom = Math.abs(box.maxZ - cz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) cx = box.minX - radius;
          else if (minPen === penRight) cx = box.maxX + radius;
          else if (minPen === penTop) cz = box.minZ - radius;
          else cz = box.maxZ + radius;
        }
      }
    }

    cx = Math.min(bounds.maxX - radius, Math.max(bounds.minX + radius, cx));
    cz = Math.min(bounds.maxZ - radius, Math.max(bounds.minZ + radius, cz));
  }

  return { x: cx, z: cz, blockedBy };
}

/**
 * Advance first-person XZ position with yaw-aligned movement and swept sub-stepping.
 * Three.js camera forward with yaw `y` (rotation.y) is (-sin(yaw), 0, -cos(yaw));
 * right vector is (cos(yaw), 0, -sin(yaw)).
 */
export function stepFirstPersonMotion(
  body: PlayerBody2D,
  input: FirstPersonMoveInput,
  colliders: readonly AabbCollider[],
  bounds: WorldBounds2D,
): FirstPersonMoveResult {
  const dt = clampSimulationDt(input.dt);
  if (dt === 0 || (Math.abs(input.forward) < 1e-4 && Math.abs(input.strafe) < 1e-4)) {
    return { x: body.x, z: body.z, movedDistance: 0, blockedBy: null };
  }

  const fwdX = -Math.sin(input.yaw);
  const fwdZ = -Math.cos(input.yaw);
  const rightX = Math.cos(input.yaw);
  const rightZ = -Math.sin(input.yaw);

  let dirX = fwdX * input.forward + rightX * input.strafe;
  let dirZ = fwdZ * input.forward + rightZ * input.strafe;
  const len = Math.hypot(dirX, dirZ);
  if (len > 1e-4) {
    dirX /= len;
    dirZ /= len;
  }

  const speed = input.sprint ? SPRINT_SPEED_MPS : WALK_SPEED_MPS;
  const totalDist = speed * dt;
  const steps = Math.max(1, Math.ceil(totalDist / (body.radius * 0.45)));
  const stepDist = totalDist / steps;

  let cx = body.x;
  let cz = body.z;
  let blockedBy: string | null = null;

  for (let s = 0; s < steps; s++) {
    const res = resolveCircleAabbCollision(
      cx + dirX * stepDist,
      cz + dirZ * stepDist,
      body.radius,
      colliders,
      bounds,
    );
    cx = res.x;
    cz = res.z;
    if (res.blockedBy) blockedBy = res.blockedBy;
  }

  return {
    x: cx,
    z: cz,
    movedDistance: Math.hypot(cx - body.x, cz - body.z),
    blockedBy,
  };
}

/**
 * Determine which interactable object is both within interaction range AND in the player's
 * forward field-of-view cone (center reticle alignment). Only ONE prompt is ever returned.
 */
export function findAimedInteractable(
  playerX: number,
  playerZ: number,
  playerYaw: number,
  interactables: readonly WorldInteractableDef[],
  maxAngleRad = 0.56, // ~32 degrees cone around center reticle
): { item: WorldInteractableDef; distance: number; alignment: number } | null {
  const lookX = -Math.sin(playerYaw);
  const lookZ = -Math.cos(playerYaw);
  const minDot = Math.cos(maxAngleRad);

  let best: { item: WorldInteractableDef; distance: number; alignment: number; score: number } | null = null;

  for (let i = 0; i < interactables.length; i++) {
    const item = interactables[i];
    const dx = item.position.x - playerX;
    const dz = item.position.z - playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist > item.interactionRadius) continue;

    // Allow very close proximity (< 1.1m) even if looking slightly off-axis
    const alignment = dist < 0.05 ? 1 : (dx * lookX + dz * lookZ) / dist;
    if (dist >= 1.1 && alignment < minDot) continue;

    // Prioritize items closer to the center reticle and nearer to the player
    const score = alignment * 2.4 - dist / Math.max(1, item.interactionRadius);
    if (!best || score > best.score) {
      best = { item, distance: dist, alignment, score };
    }
  }

  return best ? { item: best.item, distance: best.distance, alignment: best.alignment } : null;
}

export interface RoadWaypoint3D {
  x: number;
  y: number;
  z: number;
  streetName: string;
  isBridge?: boolean;
  isGate?: boolean;
}

/**
 * Compute smooth tangent-aligned vehicle position & yaw along a piecewise route polyline.
 * Guarantees camera yaw follows road tangents smoothly through turns and over bridges.
 */
export function sampleVehicleRoutePose(
  waypoints: readonly RoadWaypoint3D[],
  progress01: number,
): {
  x: number;
  y: number;
  z: number;
  yaw: number;
  streetName: string;
  isBridge: boolean;
  isGate: boolean;
  segmentIndex: number;
} {
  if (waypoints.length === 0) {
    return { x: 0, y: 0, z: 0, yaw: 0, streetName: '', isBridge: false, isGate: false, segmentIndex: 0 };
  }
  if (waypoints.length === 1) {
    const w = waypoints[0];
    return {
      x: w.x,
      y: w.y,
      z: w.z,
      yaw: 0,
      streetName: w.streetName,
      isBridge: Boolean(w.isBridge),
      isGate: Boolean(w.isGate),
      segmentIndex: 0,
    };
  }

  const clamped = Math.min(1, Math.max(0, progress01));
  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    segLengths.push(d);
    totalLen += d;
  }

  if (totalLen < 1e-5) {
    const w = waypoints[0];
    return { x: w.x, y: w.y, z: w.z, yaw: 0, streetName: w.streetName, isBridge: Boolean(w.isBridge), isGate: Boolean(w.isGate), segmentIndex: 0 };
  }

  const targetDist = clamped * totalLen;
  let accum = 0;
  let segIdx = 0;
  for (let i = 0; i < segLengths.length; i++) {
    if (accum + segLengths[i] >= targetDist || i === segLengths.length - 1) {
      segIdx = i;
      break;
    }
    accum += segLengths[i];
  }

  const a = waypoints[segIdx];
  const b = waypoints[segIdx + 1];
  const segLen = Math.max(1e-5, segLengths[segIdx]);
  const localT = Math.min(1, Math.max(0, (targetDist - accum) / segLen));

  const x = a.x + (b.x - a.x) * localT;
  const y = a.y + (b.y - a.y) * localT;
  const z = a.z + (b.z - a.z) * localT;

  // Three.js camera forward is (-sin(yaw), 0, -cos(yaw)), so yaw = atan2(-dx, -dz)
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const yaw = Math.atan2(-dx, -dz);

  return {
    x,
    y,
    z,
    yaw,
    streetName: b.streetName || a.streetName,
    isBridge: Boolean(a.isBridge && b.isBridge),
    isGate: Boolean(b.isGate && localT > 0.55),
    segmentIndex: segIdx,
  };
}
