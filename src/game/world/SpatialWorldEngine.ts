/**
 * MASTER PROMPT V24.0 §04, §09, §10, §12 — Pure-Logic 2D Spatial World Engine.
 *
 * Strictly decouples world geometry, swept circle-vs-AABB collision, depth projection,
 * and autonomous NPC state machines from React UI so simulation runs deterministically
 * at 60 FPS inside requestAnimationFrame and can be unit-tested via `node:test`.
 *
 * Coordinate convention (meters):
 * - X: 0 .. widthM (left -> right across room/courtyard/street)
 * - Z: 0 .. depthM (0 = back architectural wall / distant landmark; depthM = foreground entry)
 * - Player yaw = -PI/2 looks straight toward Z=0 (forward into the scene)
 */

export interface Vec2M {
  x: number;
  z: number;
}

export type WorldObstacleKind =
  | 'WALL'
  | 'DESK'
  | 'BOOKSHELF'
  | 'COUNTER'
  | 'WATER'
  | 'FENCE'
  | 'TREE'
  | 'SHOP_STALL'
  | 'ARCH_PILLAR'
  | 'DISPLAY_CASE'
  | 'WORKBENCH'
  | 'BENCH'
  | 'BOAT_EDGE';

export interface WorldObjectBlueprint {
  id: string;
  label: string;
  kind: WorldObstacleKind;
  /** Center X and Z in meters */
  x: number;
  z: number;
  /** Footprint width (X) and depth (Z) in meters */
  widthM: number;
  depthM: number;
  /** Visual extruded height in meters */
  heightM: number;
  /** Solid collision blocks player and NPCs */
  solid: boolean;
  /** Visual material palette */
  primaryColor: string;
  accentColor: string;
  roofColor?: string;
  /** Optional interactive hotspot binding */
  hotspotId?: string;
  interactionRadiusM?: number;
  badgeText?: string;
}

export interface WorldPortalBlueprint {
  id: string;
  label: string;
  subtitle?: string;
  x: number;
  z: number;
  widthM: number;
  heightM: number;
  hotspotId: string;
  kind: 'DOOR' | 'ARCHWAY' | 'TRANSPORT' | 'SHOP_ENTRY' | 'EXIT';
  accentColor: string;
}

export type LivingNpcBehaviorState =
  | 'IDLE'
  | 'PATROL'
  | 'WALK_TO'
  | 'WAIT'
  | 'TALK'
  | 'BROWSE'
  | 'SIT'
  | 'WORK'
  | 'INTERACT'
  | 'RETURN';

export interface LivingNpcBlueprint {
  id: string;
  name: string;
  roleLabel: string;
  spawn: Vec2M;
  waypoints: readonly Vec2M[];
  defaultState: LivingNpcBehaviorState;
  speedMps: number;
  pauseSec: number;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  skinColor: string;
  hasAoDai?: boolean;
  hasConicalHat?: boolean;
  hotspotId?: string;
  speechLines: readonly string[];
}

export interface RuntimeLivingNpc extends LivingNpcBlueprint {
  x: number;
  z: number;
  yawRad: number;
  state: LivingNpcBehaviorState;
  waypointIndex: number;
  waitTimer: number;
  walkPhase: number;
  speechTimer: number;
  activeSpeech: string | null;
}

export interface WorldSceneTheme {
  skyTop: string;
  skyBottom: string;
  floorBase: string;
  floorTileAlt: string;
  wallColor: string;
  wallTrim: string;
  ambientLight: string;
  isIndoor: boolean;
  hasWaterHorizon?: boolean;
  hasMangroves?: boolean;
  hasArchwayCenter?: boolean;
}

export interface WorldSceneBlueprint {
  sceneKey: string;
  title: string;
  subtitle: string;
  widthM: number;
  depthM: number;
  walkablePaddingM: number;
  spawn: Vec2M;
  spawnYawRad: number;
  theme: WorldSceneTheme;
  /** Optional real verified archival vista framed into architectural windows / horizon */
  referenceVistaUrl?: string;
  objects: readonly WorldObjectBlueprint[];
  portals: readonly WorldPortalBlueprint[];
  npcs: readonly LivingNpcBlueprint[];
}

export interface SpatialPlayerState {
  x: number;
  z: number;
  yawRad: number;
  eyeHeightM: number;
  speedMps: number;
  isMoving: boolean;
  walkDistanceM: number;
  bobOffsetPx: number;
  walkTarget: Vec2M | null;
}

export interface ProjectedScreenPoint {
  screenX: number;
  screenY: number;
  scale: number;
  forwardDistM: number;
  rightDistM: number;
  visible: boolean;
}

/**
 * Pure circle-vs-AABB collision test in meters.
 */
export function circleIntersectsObject(
  pos: Vec2M,
  radiusM: number,
  obj: WorldObjectBlueprint,
): boolean {
  if (!obj.solid) return false;
  const halfW = obj.widthM * 0.5;
  const halfD = obj.depthM * 0.5;
  const minX = obj.x - halfW;
  const maxX = obj.x + halfW;
  const minZ = obj.z - halfD;
  const maxZ = obj.z + halfD;
  const closestX = Math.max(minX, Math.min(pos.x, maxX));
  const closestZ = Math.max(minZ, Math.min(pos.z, maxZ));
  const dx = pos.x - closestX;
  const dz = pos.z - closestZ;
  return dx * dx + dz * dz < radiusM * radiusM;
}

/**
 * Checks whether a point is strictly inside walkable room/plaza bounds and clear of all solid obstacles.
 */
export function isSpatialPointWalkable(
  pos: Vec2M,
  scene: WorldSceneBlueprint,
  radiusM = 0.42,
): boolean {
  const pad = scene.walkablePaddingM + radiusM;
  if (pos.x < pad || pos.x > scene.widthM - pad) return false;
  if (pos.z < pad || pos.z > scene.depthM - pad) return false;

  for (const obj of scene.objects) {
    if (circleIntersectsObject(pos, radiusM, obj)) {
      return false;
    }
  }
  return true;
}

/**
 * Substepped swept movement with X/Z axis sliding so players and NPCs slide smoothly
 * along walls, bookshelves, desks, fences, and lotus ponds without ever tunneling through.
 */
export function resolveSpatialMovement(
  from: Vec2M,
  desired: Vec2M,
  scene: WorldSceneBlueprint,
  radiusM = 0.42,
): { pos: Vec2M; blocked: boolean; hitObstacleId: string | null } {
  const totalDx = desired.x - from.x;
  const totalDz = desired.z - from.z;
  const dist = Math.hypot(totalDx, totalDz);
  if (dist < 1e-5) {
    return { pos: { ...from }, blocked: false, hitObstacleId: null };
  }

  const steps = Math.max(1, Math.ceil(dist / 0.14));
  let curX = from.x;
  let curZ = from.z;
  let blocked = false;
  let hitObstacleId: string | null = null;

  const findHitId = (candidate: Vec2M): string | null => {
    for (const obj of scene.objects) {
      if (circleIntersectsObject(candidate, radiusM, obj)) return obj.id;
    }
    return 'WORLD_BOUNDARY';
  };

  for (let s = 0; s < steps; s += 1) {
    const stepX = totalDx / steps;
    const stepZ = totalDz / steps;
    const fullNext = { x: curX + stepX, z: curZ + stepZ };

    if (isSpatialPointWalkable(fullNext, scene, radiusM)) {
      curX = fullNext.x;
      curZ = fullNext.z;
      continue;
    }

    blocked = true;
    hitObstacleId = findHitId(fullNext);

    // Try sliding along X only
    const slideX = { x: curX + stepX, z: curZ };
    if (Math.abs(stepX) > 1e-5 && isSpatialPointWalkable(slideX, scene, radiusM)) {
      curX = slideX.x;
      continue;
    }

    // Try sliding along Z only
    const slideZ = { x: curX, z: curZ + stepZ };
    if (Math.abs(stepZ) > 1e-5 && isSpatialPointWalkable(slideZ, scene, radiusM)) {
      curZ = slideZ.z;
      continue;
    }

    break;
  }

  return { pos: { x: curX, z: curZ }, blocked, hitObstacleId };
}

/**
 * First-Person 2.5D Perspective Projection from world meters (x, heightY, z) into Canvas screen space.
 */
export function projectWorldPointToScreen(
  worldX: number,
  worldHeightM: number,
  worldZ: number,
  player: Pick<SpatialPlayerState, 'x' | 'z' | 'yawRad' | 'eyeHeightM' | 'bobOffsetPx'>,
  viewportW: number,
  viewportH: number,
): ProjectedScreenPoint {
  const dx = worldX - player.x;
  const dz = worldZ - player.z;
  const cos = Math.cos(player.yawRad);
  const sin = Math.sin(player.yawRad);

  // Forward along camera heading; right perpendicular to heading
  const forwardDistM = dx * cos + dz * sin;
  const rightDistM = -dx * sin + dz * cos;

  if (forwardDistM <= 0.35) {
    return {
      screenX: viewportW * 0.5,
      screenY: viewportH * 0.5,
      scale: 0,
      forwardDistM,
      rightDistM,
      visible: false,
    };
  }

  const focalPx = viewportW * 0.68;
  const horizonY = viewportH * 0.44 + player.bobOffsetPx;
  const scale = focalPx / forwardDistM;
  const screenX = viewportW * 0.5 + rightDistM * scale;
  const screenY = horizonY + (player.eyeHeightM - worldHeightM) * scale;

  return {
    screenX,
    screenY,
    scale,
    forwardDistM,
    rightDistM,
    visible: screenX > -viewportW * 0.6 && screenX < viewportW * 1.6,
  };
}

/**
 * Unprojects a ground-plane click (screenX, screenY below horizon) back into world (x, z) meters
 * so clicking on the floor lets the student walk naturally to that exact spot!
 */
export function unprojectFloorClickToWorld(
  screenX: number,
  screenY: number,
  player: Pick<SpatialPlayerState, 'x' | 'z' | 'yawRad' | 'eyeHeightM' | 'bobOffsetPx'>,
  viewportW: number,
  viewportH: number,
): Vec2M | null {
  const focalPx = viewportW * 0.68;
  const horizonY = viewportH * 0.44 + player.bobOffsetPx;
  const dy = screenY - horizonY;
  if (dy <= 14) return null; // Clicked in sky/ceiling above horizon

  const forwardDistM = Math.min(20, Math.max(0.9, (player.eyeHeightM * focalPx) / dy));
  const rightDistM = ((screenX - viewportW * 0.5) * forwardDistM) / focalPx;

  const cos = Math.cos(player.yawRad);
  const sin = Math.sin(player.yawRad);
  return {
    x: player.x + forwardDistM * cos - rightDistM * sin,
    z: player.z + forwardDistM * sin + rightDistM * cos,
  };
}

/**
 * Autonomous Living NPC State Machine (V24.0 §12).
 * Supports Idle, Patrol, WalkTo, Wait, Talk, Browse, Sit, Work, Interact, Return,
 * obeys world collision boxes, avoids overlaps, and turns to face the student during conversation.
 */
export class LivingNPCStateMachine {
  public npcs: RuntimeLivingNpc[] = [];

  public loadFromScene(scene: WorldSceneBlueprint): void {
    this.npcs = scene.npcs.map((bp, idx) => ({
      ...bp,
      x: bp.spawn.x,
      z: bp.spawn.z,
      yawRad: Math.PI / 2, // Facing toward player entry initially
      state: bp.waypoints.length > 1 ? 'PATROL' : bp.defaultState,
      waypointIndex: bp.waypoints.length > 1 ? 1 : 0,
      waitTimer: (bp.pauseSec || 2.2) * (0.3 + ((idx * 17) % 7) * 0.1),
      walkPhase: idx * 1.3,
      speechTimer: 2.5 + idx * 2.4,
      activeSpeech: null,
    }));
  }

  public setTalkingNpc(hotspotOrNpcId: string | null, playerPos: Vec2M): void {
    for (const npc of this.npcs) {
      if (hotspotOrNpcId && (npc.id === hotspotOrNpcId || npc.hotspotId === hotspotOrNpcId)) {
        npc.state = 'TALK';
        npc.yawRad = Math.atan2(playerPos.z - npc.z, playerPos.x - npc.x);
      } else if (npc.state === 'TALK') {
        npc.state = npc.waypoints.length > 1 ? 'PATROL' : npc.defaultState;
      }
    }
  }

  public update(dtSec: number, playerPos: Vec2M, scene: WorldSceneBlueprint): void {
    const dt = Math.min(0.05, Math.max(0, dtSec));

    for (let i = 0; i < this.npcs.length; i += 1) {
      const npc = this.npcs[i];

      // Ambient speech cycle
      if (npc.speechLines.length > 0) {
        npc.speechTimer -= dt;
        if (npc.speechTimer <= 0) {
          if (npc.activeSpeech) {
            npc.activeSpeech = null;
            npc.speechTimer = 5.5 + (i % 3) * 1.6;
          } else {
            const lineIdx = Math.floor(Math.abs(npc.walkPhase + i)) % npc.speechLines.length;
            npc.activeSpeech = npc.speechLines[lineIdx];
            npc.speechTimer = 3.2;
          }
        }
      }

      const distToPlayer = Math.hypot(playerPos.x - npc.x, playerPos.z - npc.z);

      // Active conversation: stay facing the player
      if (npc.state === 'TALK') {
        npc.yawRad = Math.atan2(playerPos.z - npc.z, playerPos.x - npc.x);
        continue;
      }

      // Stationary role NPCs (Work / Sit / Browse / Idle) turn politely toward nearby student
      if (npc.waypoints.length < 2) {
        if (distToPlayer < 3.4 && npc.defaultState !== 'SIT') {
          npc.yawRad = Math.atan2(playerPos.z - npc.z, playerPos.x - npc.x);
          npc.state = 'INTERACT';
        } else {
          npc.state = npc.defaultState;
        }
        npc.walkPhase += dt * 1.4;
        continue;
      }

      // Polite pause and turn to player if student is directly nearby
      if (distToPlayer < 1.55) {
        npc.state = 'WAIT';
        npc.yawRad = Math.atan2(playerPos.z - npc.z, playerPos.x - npc.x);
        continue;
      }

      if (npc.waitTimer > 0) {
        npc.waitTimer -= dt;
        npc.state = npc.defaultState === 'BROWSE' ? 'BROWSE' : 'WAIT';
        continue;
      }

      const target = npc.waypoints[npc.waypointIndex];
      const dx = target.x - npc.x;
      const dz = target.z - npc.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.25) {
        const nextIdx = (npc.waypointIndex + 1) % npc.waypoints.length;
        npc.waypointIndex = nextIdx;
        npc.waitTimer = npc.pauseSec + ((i * 13) % 5) * 0.25;
        npc.state = nextIdx === 0 ? 'RETURN' : 'WAIT';
        continue;
      }

      const stepDist = npc.speedMps * dt;
      const desired = {
        x: npc.x + (dx / dist) * stepDist,
        z: npc.z + (dz / dist) * stepDist,
      };
      const resolved = resolveSpatialMovement({ x: npc.x, z: npc.z }, desired, scene, 0.36);

      if (Math.hypot(resolved.pos.x - npc.x, resolved.pos.z - npc.z) < 0.005) {
        npc.waitTimer = 0.8;
        npc.waypointIndex = (npc.waypointIndex + 1) % npc.waypoints.length;
        npc.state = 'WAIT';
      } else {
        npc.x = resolved.pos.x;
        npc.z = resolved.pos.z;
        npc.yawRad = Math.atan2(dz, dx);
        npc.state = npc.waypointIndex === 0 ? 'RETURN' : 'PATROL';
        npc.walkPhase += dt * 6.5;
      }
    }
  }
}

export interface NearbyInteractiveMatch {
  id: string;
  hotspotId: string;
  label: string;
  subtitle?: string;
  distanceM: number;
  kind: 'NPC' | 'OBJECT' | 'PORTAL';
}

/**
 * Finds the nearest interactive object, portal, or NPC within interaction range of the student.
 */
export function findNearestSpatialInteractable(
  player: Vec2M,
  scene: WorldSceneBlueprint,
  npcs: readonly RuntimeLivingNpc[],
  maxRangeM = 3.2,
): NearbyInteractiveMatch | null {
  let best: NearbyInteractiveMatch | null = null;

  for (const npc of npcs) {
    if (!npc.hotspotId) continue;
    const d = Math.hypot(npc.x - player.x, npc.z - player.z);
    if (d <= maxRangeM && (!best || d < best.distanceM)) {
      best = {
        id: npc.id,
        hotspotId: npc.hotspotId,
        label: npc.name,
        subtitle: npc.roleLabel,
        distanceM: d,
        kind: 'NPC',
      };
    }
  }

  for (const portal of scene.portals) {
    const d = Math.hypot(portal.x - player.x, portal.z - player.z);
    if (d <= maxRangeM + 0.6 && (!best || d < best.distanceM)) {
      best = {
        id: portal.id,
        hotspotId: portal.hotspotId,
        label: portal.label,
        subtitle: portal.subtitle,
        distanceM: d,
        kind: 'PORTAL',
      };
    }
  }

  for (const obj of scene.objects) {
    if (!obj.hotspotId) continue;
    const r = obj.interactionRadiusM ?? maxRangeM;
    const d = Math.hypot(obj.x - player.x, obj.z - player.z);
    if (d <= r && (!best || d < best.distanceM)) {
      best = {
        id: obj.id,
        hotspotId: obj.hotspotId,
        label: obj.label,
        subtitle: obj.badgeText,
        distanceM: d,
        kind: 'OBJECT',
      };
    }
  }

  return best;
}
