import type { SceneInteractable, Vec2, WorldSceneDefinition } from './types';

export interface NearestInteractableHit {
  item: SceneInteractable;
  distance: number;
}

/**
 * InteractionManager
 * Detects nearby interactables (NPCs, exhibits, doors, seats, pickup/dropoff stops)
 * and enforces explicit user interaction before triggering any dialogue or mission.
 */
export class InteractionManager {
  public findNearestInteractable(
    playerPos: Vec2,
    scene: WorldSceneDefinition,
  ): NearestInteractableHit | null {
    let best: NearestInteractableHit | null = null;
    for (const item of scene.interactables) {
      const dist = Math.hypot(playerPos.x - item.position.x, playerPos.y - item.position.y);
      if (dist <= item.interactRadius) {
        if (!best || dist < best.distance) {
          best = { item, distance: dist };
        }
      }
    }
    return best;
  }

  public findInteractableById(
    id: string,
    scene: WorldSceneDefinition,
  ): SceneInteractable | null {
    return scene.interactables.find((it) => it.id === id) ?? null;
  }

  public canLaunchMissionFromInteractable(item: SceneInteractable): boolean {
    return item.kind === 'MISSION_TRIGGER' || item.kind === 'NPC';
  }
}
