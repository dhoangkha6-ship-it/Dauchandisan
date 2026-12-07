import { FLOORPLAN_V2, resolveFloorPlanCollision } from './FloorPlanNavigation';
import type { FloorPoint } from './IsometricProjection';

export type Cardinal8 = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export type IsoActorAnimState =
  | 'IDLE'
  | 'WALK'
  | 'WAVE'
  | 'TALK'
  | 'SIT_READ'
  | 'HOLD_BOOK'
  | 'RECEIVE_PASSPORT';

export interface LivingIsoNpc {
  id: string;
  name: string;
  role: 'TEACHER' | 'LIBRARIAN' | 'STUDENT';
  zone: string;
  behavior: string;
  gender: 'MALE' | 'FEMALE';
  skinColor: string;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  outfitId: string;
  hasGlasses: boolean;
  pos: FloorPoint;
  facing: Cardinal8;
  animState: IsoActorAnimState;
  animPhase: number;
  blinkTimer: number;
  isBlinking: boolean;
  lookTimer: number;
  waypoints: readonly FloorPoint[];
  waypointIndex: number;
  pauseTimer: number;
  speed: number;
  seatTableId?: string;
}

const SKIN_PALETTE = ['#f4cfb0', '#e9b88e', '#fbe2cb', '#e5b58b'] as const;
const HAIR_PALETTE = ['#3b2416', '#56341f', '#261812', '#6a3f23'] as const;
const IDLE_LOOK_DIRECTIONS: readonly Cardinal8[] = ['S', 'SW', 'SE', 'W', 'E'] as const;

export function vectorToCardinal8(dx: number, dy: number, fallback: Cardinal8 = 'S'): Cardinal8 {
  if (Math.hypot(dx, dy) < 0.01) return fallback;
  const angle = Math.atan2(dy, dx); // 0 = East, +PI/2 = South, -PI/2 = North
  const octant = Math.round(angle / (Math.PI / 4)) & 7;
  const map: Cardinal8[] = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return map[octant] ?? fallback;
}

export function createLivingIsoNpcs(): LivingIsoNpc[] {
  return FLOORPLAN_V2.npcSpawns.map((raw, idx) => {
    const role = raw.role as 'TEACHER' | 'LIBRARIAN' | 'STUDENT';
    const gender = raw.gender as 'MALE' | 'FEMALE';
    const waypoints = (raw.waypoints ?? []) as FloorPoint[];

    const initialAnim: IsoActorAnimState =
      raw.behavior === 'SIT_READ'
        ? 'SIT_READ'
        : raw.behavior === 'BROWSE_SHELF'
          ? 'HOLD_BOOK'
          : raw.behavior === 'TALK_PAIR'
            ? 'TALK'
            : 'IDLE';

    const studentOutfitId = idx % 3 === 0 ? 'outfit_white_shirt' : 'uniform_default';

    return {
      id: raw.id,
      name: raw.name,
      role,
      zone: raw.zone,
      behavior: raw.behavior,
      gender,
      skinColor: SKIN_PALETTE[idx % SKIN_PALETTE.length],
      hairColor: HAIR_PALETTE[idx % HAIR_PALETTE.length],
      shirtColor:
        role === 'TEACHER'
          ? '#faf0db'
          : role === 'LIBRARIAN'
            ? '#eb6c24'
            : studentOutfitId === 'outfit_white_shirt'
              ? '#f7f9fc'
              : '#f06e1e',
      pantsColor:
        role === 'TEACHER'
          ? '#287766'
          : role === 'STUDENT' && gender === 'FEMALE' && studentOutfitId === 'uniform_default'
            ? '#c8ad8a'
            : '#283140',
      outfitId:
        role === 'TEACHER'
          ? 'teacher_ao_dai'
          : role === 'LIBRARIAN'
            ? 'librarian_uniform'
            : studentOutfitId,
      hasGlasses: role === 'LIBRARIAN' || role === 'TEACHER' || idx % 4 === 2,
      pos: { x: raw.pos.x, y: raw.pos.y },
      facing: ((raw as { facing?: Cardinal8 }).facing ?? 'S') as Cardinal8,
      animState: initialAnim,
      // Staggered starting phases prevent synchronized robotic motion across NPCs
      animPhase: idx * 1.73 + 0.41,
      blinkTimer: 1.1 + ((idx * 1.37) % 3.6),
      isBlinking: false,
      lookTimer: 2.2 + ((idx * 1.19) % 4.0),
      waypoints,
      waypointIndex: 0,
      pauseTimer: ((idx * 0.93) % 2.8),
      speed: 4.9 + (idx % 4) * 0.55,
      seatTableId: (raw as { seatTableId?: string }).seatTableId,
    };
  });
}

/**
 * Updates all independent NPCs with asynchronous blinking, idle look-around,
 * courtesy player avoidance, seated reading, browsing, and Teacher/Librarian greeting.
 */
export function updateLivingIsoNpcs(
  npcs: LivingIsoNpc[],
  playerPos: FloorPoint,
  dt: number,
  overrides: {
    teacherTalking?: boolean;
    librarianTalking?: boolean;
    reducedMotion?: boolean;
  } = {},
): void {
  const safeDt = Math.min(Math.max(dt, 0.001), 0.1);

  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];

    // Asynchronous natural blink timer per NPC
    npc.blinkTimer -= safeDt;
    if (npc.blinkTimer <= 0) {
      if (npc.isBlinking) {
        npc.isBlinking = false;
        npc.blinkTimer = 2.4 + (((npc.animPhase + i * 0.71) * 7.3) % 2.9);
      } else {
        npc.isBlinking = true;
        npc.blinkTimer = 0.13;
      }
    }

    if (overrides.reducedMotion) {
      npc.animPhase += safeDt * 0.35;
      continue;
    }

    npc.animPhase += safeDt;

    if (npc.role === 'TEACHER') {
      const dx = playerPos.x - npc.pos.x;
      const dy = playerPos.y - npc.pos.y;
      const d = Math.hypot(dx, dy);
      npc.facing = d < 19 ? vectorToCardinal8(dx, dy, 'SW') : 'SW';
      npc.animState = overrides.teacherTalking ? 'TALK' : d < 14 ? 'WAVE' : 'IDLE';
      continue;
    }

    if (npc.role === 'LIBRARIAN') {
      const dx = playerPos.x - npc.pos.x;
      const dy = playerPos.y - npc.pos.y;
      const d = Math.hypot(dx, dy);
      npc.facing = d < 19 ? vectorToCardinal8(dx, dy, 'N') : 'N';
      npc.animState = overrides.librarianTalking ? 'TALK' : d < 14 ? 'WAVE' : 'IDLE';
      continue;
    }

    if (npc.behavior === 'SIT_READ') {
      npc.animState = 'SIT_READ';
      continue;
    }

    if (npc.behavior === 'BROWSE_SHELF') {
      npc.animState = 'HOLD_BOOK';
      continue;
    }

    if (npc.behavior === 'TALK_PAIR') {
      npc.animState = Math.sin(npc.animPhase * 1.05 + i) > -0.15 ? 'TALK' : 'IDLE';
      continue;
    }

    if (npc.behavior === 'PATROL' && npc.waypoints.length >= 2) {
      if (npc.pauseTimer > 0) {
        npc.pauseTimer -= safeDt;
        npc.animState = 'IDLE';
        // Subtle idle look-around while paused
        npc.lookTimer -= safeDt;
        if (npc.lookTimer <= 0) {
          npc.lookTimer = 2.6 + ((i * 0.83) % 2.2);
          const dirIdx = Math.floor(npc.animPhase + i) % IDLE_LOOK_DIRECTIONS.length;
          npc.facing = IDLE_LOOK_DIRECTIONS[dirIdx] ?? npc.facing;
        }
        continue;
      }

      const target = npc.waypoints[npc.waypointIndex];
      const dx = target.x - npc.pos.x;
      const dy = target.y - npc.pos.y;
      const dist = Math.hypot(dx, dy);

      // Courtesy pause & look when player is directly in front
      const playerDist = Math.hypot(playerPos.x - npc.pos.x, playerPos.y - npc.pos.y);
      if (playerDist < 3.8) {
        npc.animState = 'IDLE';
        npc.facing = vectorToCardinal8(playerPos.x - npc.pos.x, playerPos.y - npc.pos.y, npc.facing);
        continue;
      }

      // Soft NPC-to-NPC spacing yield
      let crowded = false;
      for (let j = 0; j < npcs.length; j++) {
        if (i === j) continue;
        const other = npcs[j];
        if (other.behavior === 'SIT_READ') continue;
        const od = Math.hypot(other.pos.x - npc.pos.x, other.pos.y - npc.pos.y);
        if (od < 2.6 && i > j) {
          crowded = true;
          break;
        }
      }
      if (crowded) {
        npc.animState = 'IDLE';
        continue;
      }

      if (dist < 1.0) {
        npc.waypointIndex = (npc.waypointIndex + 1) % npc.waypoints.length;
        npc.pauseTimer = 1.8 + ((npc.waypointIndex + i) % 4) * 0.85;
        npc.animState = 'IDLE';
      } else {
        const step = Math.min(dist, npc.speed * safeDt);
        const resolved = resolveFloorPlanCollision(
          npc.pos,
          npc.pos.x + (dx / dist) * step,
          npc.pos.y + (dy / dist) * step,
          1.1,
        );
        npc.pos.x = resolved.x;
        npc.pos.y = resolved.y;
        npc.facing = vectorToCardinal8(dx, dy, npc.facing);
        npc.animState = 'WALK';
      }
    }
  }
}
