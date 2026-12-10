import { vectorToDirection8 } from './CharacterController';
import type { CollisionManager } from './CollisionManager';
import type {
  RuntimeNpcEntity,
  SceneNpcBlueprint,
  Vec2,
  WorldSceneDefinition,
} from './types';

/**
 * NPCController
 * Manages autonomous living NPCs across all 9 archetypes with distinct routes, speeds,
 * pause cycles, non-overlapping spacing, polite yielding near the player, and ambient bubbles.
 */
export class NPCController {
  public entities: RuntimeNpcEntity[] = [];
  private readonly collision: CollisionManager;

  constructor(collision: CollisionManager) {
    this.collision = collision;
  }

  public loadSceneNpcs(blueprints: readonly SceneNpcBlueprint[]): void {
    this.entities = blueprints.map((bp, idx) => ({
      ...bp,
      position: { ...bp.spawnPosition },
      facing: bp.defaultFacing,
      activity: bp.defaultActivity,
      waypointIndex: bp.patrolWaypoints && bp.patrolWaypoints.length > 1 ? 1 : 0,
      pauseTimer: (bp.pauseSeconds ?? 2.4) * (0.25 + ((idx * 37) % 10) * 0.05),
      walkCyclePhase: idx * 1.1,
      speechTimer: 3.5 + idx * 2.1,
      activeSpeechBubble: null,
      inConversationWithPlayer: false,
    }));
  }

  public findByIdOrInteraction(idOrInteractionId: string): RuntimeNpcEntity | null {
    return (
      this.entities.find(
        (n) => n.id === idOrInteractionId || n.interactionId === idOrInteractionId,
      ) ?? null
    );
  }

  /**
   * V11.3.1 §8 — Turns the NPC directly toward the student and locks TALK pose
   * so neither character ever turns away or faces the same direction during dialogue.
   */
  public engageConversation(idOrInteractionId: string, playerPos: Vec2): RuntimeNpcEntity | null {
    const npc = this.findByIdOrInteraction(idOrInteractionId);
    if (!npc) return null;
    npc.inConversationWithPlayer = true;
    npc.activity = 'TALK';
    npc.facing = vectorToDirection8(
      playerPos.x - npc.position.x,
      playerPos.y - npc.position.y,
      npc.facing,
    );
    return npc;
  }

  public releaseConversation(idOrInteractionId?: string): void {
    for (const npc of this.entities) {
      if (
        !idOrInteractionId ||
        npc.id === idOrInteractionId ||
        npc.interactionId === idOrInteractionId
      ) {
        if (npc.inConversationWithPlayer) {
          npc.inConversationWithPlayer = false;
          npc.activity = npc.defaultActivity;
          npc.facing = npc.defaultFacing;
        }
      }
    }
  }

  public update(
    dt: number,
    playerPos: Vec2,
    scene: WorldSceneDefinition,
  ): void {
    for (let i = 0; i < this.entities.length; i++) {
      const npc = this.entities[i];

      // Active conversation lock: always face the player cleanly and stay in TALK animation
      if (npc.inConversationWithPlayer) {
        npc.activity = 'TALK';
        npc.facing = vectorToDirection8(
          playerPos.x - npc.position.x,
          playerPos.y - npc.position.y,
          npc.facing,
        );
        continue;
      }

      // Ambient speech bubble cycle (subtle, never noisy)
      if (npc.speechLines && npc.speechLines.length > 0) {
        npc.speechTimer -= dt;
        if (npc.speechTimer <= 0) {
          if (npc.activeSpeechBubble) {
            npc.activeSpeechBubble = null;
            npc.speechTimer = 6.5 + (i % 4) * 1.8;
          } else {
            const lineIdx = Math.floor((performance.now() * 0.001 + i) % npc.speechLines.length);
            npc.activeSpeechBubble = npc.speechLines[lineIdx];
            npc.speechTimer = 3.6;
          }
        }
      }

      // Stationary NPCs (reading, counter staff, guards, guides) face player politely when nearby
      if (!npc.patrolWaypoints || npc.patrolWaypoints.length < 2) {
        const distPlayer = Math.hypot(
          playerPos.x - npc.position.x,
          playerPos.y - npc.position.y,
        );
        if (distPlayer < 135 && npc.defaultActivity !== 'READ') {
          npc.facing = vectorToDirection8(
            playerPos.x - npc.position.x,
            playerPos.y - npc.position.y,
            npc.facing,
          );
          if (npc.archetype === 'LIBRARIAN' || npc.archetype === 'GUIDE') {
            npc.activity = 'WAVE';
          }
        } else {
          npc.activity = npc.defaultActivity;
          npc.facing = npc.defaultFacing;
        }
        continue;
      }

      // Polite pause if player stands directly in front of walking NPC
      const distToPlayer = Math.hypot(
        playerPos.x - npc.position.x,
        playerPos.y - npc.position.y,
      );
      if (distToPlayer < 56) {
        npc.activity = 'IDLE';
        npc.facing = vectorToDirection8(
          playerPos.x - npc.position.x,
          playerPos.y - npc.position.y,
          npc.facing,
        );
        continue;
      }

      if (npc.pauseTimer > 0) {
        npc.pauseTimer -= dt;
        npc.activity = npc.defaultActivity === 'READ' ? 'READ' : 'IDLE';
        continue;
      }

      const target = npc.patrolWaypoints[npc.waypointIndex];
      const dx = target.x - npc.position.x;
      const dy = target.y - npc.position.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 10) {
        npc.waypointIndex = (npc.waypointIndex + 1) % npc.patrolWaypoints.length;
        npc.pauseTimer = (npc.pauseSeconds ?? 2.6) + ((i * 19) % 10) * 0.14;
        npc.activity = 'IDLE';
        continue;
      }

      // Maintain non-overlapping personal space with other NPCs
      const otherBlockers = this.entities
        .filter((_, j) => j !== i)
        .map((o) => ({ x: o.position.x, y: o.position.y, r: 18 }));

      const speed = npc.walkSpeed ?? 68;
      const nx = dx / dist;
      const ny = dy / dist;
      const desired: Vec2 = {
        x: npc.position.x + nx * speed * dt,
        y: npc.position.y + ny * speed * dt,
      };
      const resolved = this.collision.resolveSweptMovement(
        npc.position,
        desired,
        scene,
        11,
        otherBlockers,
      );

      if (Math.hypot(resolved.x - npc.position.x, resolved.y - npc.position.y) < 0.2) {
        npc.pauseTimer = 1.2;
        npc.activity = 'IDLE';
      } else {
        npc.position = resolved;
        npc.facing = vectorToDirection8(nx, ny, npc.facing);
        npc.activity = 'WALK';
        npc.walkCyclePhase += dt * 7.2;
      }
    }
  }
}
