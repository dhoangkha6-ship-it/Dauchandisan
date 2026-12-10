import { WORLD_SCENE_CATALOG } from './sceneCatalog';
import type { SpawnPoint, WorldSceneDefinition, WorldSceneId } from './types';

/**
 * SceneManager
 * Manages loading of multi-layer 2D orthographic scenes and deterministic spawn transitions.
 */
export class SceneManager {
  private currentSceneId: WorldSceneId;

  constructor(initialSceneId: WorldSceneId = 'fpt_library') {
    this.currentSceneId = initialSceneId;
  }

  public getCurrentSceneId(): WorldSceneId {
    return this.currentSceneId;
  }

  public getSceneDefinition(sceneId: WorldSceneId): WorldSceneDefinition {
    return WORLD_SCENE_CATALOG[sceneId];
  }

  public getCurrentScene(): WorldSceneDefinition {
    return WORLD_SCENE_CATALOG[this.currentSceneId];
  }

  public transitionTo(
    targetSceneId: WorldSceneId,
    spawnId?: string,
  ): { scene: WorldSceneDefinition; spawn: SpawnPoint } {
    this.currentSceneId = targetSceneId;
    const scene = WORLD_SCENE_CATALOG[targetSceneId];
    const spawn =
      (spawnId ? scene.spawnPoints[spawnId] : undefined) ??
      scene.spawnPoints[scene.defaultSpawnId] ?? {
        id: 'fallback',
        position: { x: scene.worldWidth * 0.5, y: scene.worldHeight * 0.6 },
        facing: 'S',
      };
    return { scene, spawn };
  }
}
