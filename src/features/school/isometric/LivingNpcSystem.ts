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
  hasGlasses: boolean;
  pos: FloorPoint;
  facing: Cardinal8;
  animState: IsoActorAnimState;
  animPhase: number;
  blinkTimer: number;
  isBlinking: boolean;
  waypoints: readonly FloorPoint[];
  waypointIndex: number;
  pauseTimer: number;
  speed: number;
  seatTableId?: string;
}

const SKIN_PALETTE = ['#f5cfa8', '#f0c49a', '#fce0c5', '#e8ba8f'] as const;
const HAIR_PALETTE = ['#3b2416', '#56341f', '#261812', '#6a3f23'] as const;

export function vectorToCardinal8(dx: number, dy: number, fallback: Cardinal8 = 'S'): Cardinal8 {
  if (Math.hypot(dx, dy) < 0.01) return fallback;
  const angle = Math.atan2(dy, dx); // 0 = East, +PI/2 = South, -PI/2 = North
  const octant = Math.round((angle / (Math.PI / 4))) & 7;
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
          ? '#fff6eb'
          : role === 'LIBRARIAN'
            ? '#f26f1d'
            : idx % 3 === 0
              ? '#f7f8fb'
              : '#f47b25',
      pantsColor: role === 'TEACHER' ? '#2c4c40' : '#243046',
      hasGlasses: role === 'LIBRARIAN' || idx % 4 === 2,
      pos: { x: raw.pos.x, y: raw.pos.y },
      facing: ((raw as { facing?: Cardinal8 }).facing ?? 'S') as Cardinal8,
      animState: initialAnim,
      animPhase: idx * 1.17,
      blinkTimer: 1.5 + (idx % 5) * 0.7,
      isBlinking: false,
      waypoints,
      waypointIndex: 0,
      pauseTimer: (idx % 3) * 0.8,
      speed: 5.2 + (idx % 3) * 0.65,
      seatTableId: (raw as { seatTableId?: string }).seatTableId,
    };
  });
}

/**
 * Updates all independent NPCs with natural walking, seated book-reading, browsing, blinking,
 * and Teacher/Librarian awareness when the student approaches.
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

  for (const npc of npcs) {
    // Natural blink timer
    npc.blinkTimer -= safeDt;
    if (npc.blinkTimer <= 0) {
      if (npc.isBlinking) {
        npc.isBlinking = false;
        npc.blinkTimer = 2.6 + ((npc.animPhase * 13) % 2.4);
      } else {
        npc.isBlinking = true;
        npc.blinkTimer = 0.14;
      }
    }

    if (overrides.reducedMotion) {
      npc.animPhase += safeDt * 0.4;
      continue;
    }

    npc.animPhase += safeDt;

    if (npc.role === 'TEACHER') {
      const dx = playerPos.x - npc.pos.x;
      const dy = playerPos.y - npc.pos.y;
      const d = Math.hypot(dx, dy);
      npc.facing = d < 18 ? vectorToCardinal8(dx, dy, 'SW') : 'SW';
      npc.animState = overrides.teacherTalking ? 'TALK' : d < 14 ? 'WAVE' : 'IDLE';
      continue;
    }

    if (npc.role === 'LIBRARIAN') {
      const dx = playerPos.x - npc.pos.x;
      const dy = playerPos.y - npc.pos.y;
      const d = Math.hypot(dx, dy);
      npc.facing = d < 18 ? vectorToCardinal8(dx, dy, 'N') : 'N';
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
      npc.animState = Math.sin(npc.animPhase * 1.1) > -0.2 ? 'TALK' : 'IDLE';
      continue;
    }

    if (npc.behavior === 'PATROL' && npc.waypoints.length >= 2) {
      if (npc.pauseTimer > 0) {
        npc.pauseTimer -= safeDt;
        npc.animState = 'IDLE';
        continue;
      }
      const target = npc.waypoints[npc.waypointIndex];
      const dx = target.x - npc.pos.x;
      const dy = target.y - npc.pos.y;
      const dist = Math.hypot(dx, dy);

      // Gentle courtesy pause if player stands right in front of an NPC
      const playerDist = Math.hypot(playerPos.x - npc.pos.x, playerPos.y - npc.pos.y);
      if (playerDist < 3.6) {
        npc.animState = 'IDLE';
        npc.facing = vectorToCardinal8(playerPos.x - npc.pos.x, playerPos.y - npc.pos.y, npc.facing);
        continue;
      }

      if (dist < 1.0) {
        npc.waypointIndex = (npc.waypointIndex + 1) % npc.waypoints.length;
        npc.pauseTimer = 1.6 + (npc.waypointIndex % 3) * 0.9;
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
