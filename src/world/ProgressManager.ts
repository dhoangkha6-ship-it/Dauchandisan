import type {
  ActiveTransportSession,
  Direction8,
  PersistedWorldProgress,
  Vec2,
  WorldSceneId,
} from './types';

const STORAGE_PREFIX = 'dcds_world_exploration_v1:';
const DEFAULT_JOURNEY_POINTS = 100;

function safeStorageGet(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Ignore storage quota / SSR errors
  }
  return null;
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota / SSR errors
  }
}

/**
 * ProgressManager
 * Reload-safe persistence of player scene, exact position, facing direction,
 * Heritage Passport flag, journey points, visited scenes, and active transport session.
 */
export class ProgressManager {
  private memoryStore = new Map<string, PersistedWorldProgress>();

  private keyFor(userId: string): string {
    return `${STORAGE_PREFIX}${userId || 'guest'}`;
  }

  public createDefault(userId: string): PersistedWorldProgress {
    return {
      userId: userId || 'guest',
      currentSceneId: 'fpt_library',
      playerPosition: { x: 640, y: 560 },
      playerFacing: 'S',
      journeyPoints: DEFAULT_JOURNEY_POINTS,
      passportIssued: false,
      visitedScenes: ['fpt_library'],
      interactedIds: [],
      activeTransport: null,
      updatedAtIso: new Date().toISOString(),
    };
  }

  public load(userId: string): PersistedWorldProgress {
    const key = this.keyFor(userId);
    const raw = safeStorageGet(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<PersistedWorldProgress>;
        const base = this.createDefault(userId);
        const merged: PersistedWorldProgress = {
          ...base,
          ...parsed,
          userId: userId || 'guest',
          visitedScenes: Array.isArray(parsed.visitedScenes)
            ? parsed.visitedScenes
            : base.visitedScenes,
          interactedIds: Array.isArray(parsed.interactedIds)
            ? parsed.interactedIds
            : base.interactedIds,
          journeyPoints:
            typeof parsed.journeyPoints === 'number' && Number.isFinite(parsed.journeyPoints)
              ? parsed.journeyPoints
              : base.journeyPoints,
        };
        this.memoryStore.set(key, merged);
        return merged;
      } catch {
        // Fall through to memory/default
      }
    }
    const existing = this.memoryStore.get(key);
    if (existing) return existing;
    const fresh = this.createDefault(userId);
    this.memoryStore.set(key, fresh);
    return fresh;
  }

  public save(progress: PersistedWorldProgress): PersistedWorldProgress {
    const updated: PersistedWorldProgress = {
      ...progress,
      updatedAtIso: new Date().toISOString(),
    };
    const key = this.keyFor(updated.userId);
    this.memoryStore.set(key, updated);
    safeStorageSet(key, JSON.stringify(updated));
    return updated;
  }

  public updatePosition(
    userId: string,
    sceneId: WorldSceneId,
    position: Vec2,
    facing: Direction8,
  ): PersistedWorldProgress {
    const current = this.load(userId);
    const visitedScenes = current.visitedScenes.includes(sceneId)
      ? current.visitedScenes
      : [...current.visitedScenes, sceneId];
    return this.save({
      ...current,
      currentSceneId: sceneId,
      playerPosition: { x: Math.round(position.x), y: Math.round(position.y) },
      playerFacing: facing,
      visitedScenes,
    });
  }

  public markPassportIssued(userId: string): PersistedWorldProgress {
    const current = this.load(userId);
    return this.save({
      ...current,
      passportIssued: true,
    });
  }

  public recordInteraction(userId: string, interactableId: string): PersistedWorldProgress {
    const current = this.load(userId);
    if (current.interactedIds.includes(interactableId)) return current;
    return this.save({
      ...current,
      interactedIds: [...current.interactedIds, interactableId],
    });
  }

  public saveTransportSession(
    userId: string,
    session: ActiveTransportSession | null,
    pointDelta = 0,
  ): PersistedWorldProgress {
    const current = this.load(userId);
    return this.save({
      ...current,
      journeyPoints: Math.max(0, current.journeyPoints + pointDelta),
      activeTransport: session,
    });
  }
}

export const progressManager = new ProgressManager();
