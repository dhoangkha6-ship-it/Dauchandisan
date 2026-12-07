import type { GameplayEvent, GameplayEventType } from '../../shared/types/heritageGameplay.types';

export type GameplayEventListener = (event: GameplayEvent) => void;

const MAX_REENTRANCY_DEPTH = 12;

/**
 * Phase 09 §19: Unified Event-Driven Gameplay Bus.
 * - Deduplicates events by `eventId` to prevent double objective/reward triggers.
 * - Guards against infinite re-entrant event loops.
 * - Keeps a bounded in-memory trace for debugging and deterministic unit tests.
 */
export class GameplayEventBus {
  private readonly listeners = new Map<GameplayEventType | '*', Set<GameplayEventListener>>();
  private readonly processedIds = new Set<string>();
  private readonly history: GameplayEvent[] = [];
  private dispatchDepth = 0;

  public subscribe(
    type: GameplayEventType | '*',
    listener: GameplayEventListener,
  ): () => void {
    let bucket = this.listeners.get(type);
    if (!bucket) {
      bucket = new Set();
      this.listeners.set(type, bucket);
    }
    bucket.add(listener);
    return () => {
      bucket?.delete(listener);
    };
  }

  public emit<TPayload extends Record<string, unknown>>(
    event: Omit<GameplayEvent<TPayload>, 'timestamp'> & { timestamp?: string },
  ): boolean {
    if (!event.eventId || this.processedIds.has(event.eventId)) {
      return false;
    }
    if (this.dispatchDepth >= MAX_REENTRANCY_DEPTH) {
      return false;
    }

    const fullEvent: GameplayEvent<TPayload> = {
      ...event,
      timestamp: event.timestamp ?? new Date().toISOString(),
    };

    this.processedIds.add(fullEvent.eventId);
    this.history.push(fullEvent);
    if (this.history.length > 200) {
      this.history.shift();
    }

    this.dispatchDepth += 1;
    try {
      const typed = this.listeners.get(fullEvent.type);
      if (typed) {
        for (const fn of Array.from(typed)) {
          fn(fullEvent);
        }
      }
      const wildcard = this.listeners.get('*');
      if (wildcard) {
        for (const fn of Array.from(wildcard)) {
          fn(fullEvent);
        }
      }
    } finally {
      this.dispatchDepth -= 1;
    }

    return true;
  }

  public getHistory(): readonly GameplayEvent[] {
    return this.history;
  }

  public hasProcessed(eventId: string): boolean {
    return this.processedIds.has(eventId);
  }

  public clear(): void {
    this.listeners.clear();
    this.processedIds.clear();
    this.history.length = 0;
    this.dispatchDepth = 0;
  }
}

export function createEventId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
