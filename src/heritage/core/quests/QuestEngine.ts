import type {
  GameplayEvent,
  MinigameAttemptResult,
  ObjectiveRuntimeState,
  ObjectiveType,
  QuestDefinition,
  QuestObjectiveDefinition,
  QuestRuntimeState,
  QuestState,
} from '../../shared/types/heritageGameplay.types';
import { GameplayEventBus, createEventId } from '../gameplay/GameplayEventBus';

/**
 * Phase 09 §17 & §18: Unified Quest Engine & Multi-Objective System.
 *
 * Enforces strict educational integrity:
 * - Never marks a quest complete merely because a modal/activity was opened.
 * - Evaluates every mandatory objective & minimum score criteria before READY_TO_COMPLETE/COMPLETED.
 * - Supports flexible non-linear objective order when configured.
 * - Integrates seamlessly with GameplayEventBus.
 */
export class QuestEngine {
  private readonly definitions = new Map<string, QuestDefinition>();
  private readonly states = new Map<string, QuestRuntimeState>();
  private readonly eventBus: GameplayEventBus;
  private unsubscribeBus: (() => void) | null = null;

  constructor(eventBus: GameplayEventBus) {
    this.eventBus = eventBus;
    this.unsubscribeBus = this.eventBus.subscribe('*', (event) => this.handleGameplayEvent(event));
  }

  public registerQuests(quests: readonly QuestDefinition[]): void {
    for (const q of quests) {
      this.definitions.set(q.questId, q);
      if (!this.states.has(q.questId)) {
        this.states.set(q.questId, this.createInitialRuntimeState(q));
      }
    }
    this.refreshAvailability();
  }

  public hydrateStates(savedStates: Record<string, QuestRuntimeState>): void {
    for (const [questId, saved] of Object.entries(savedStates)) {
      if (!this.definitions.has(questId)) continue;
      this.states.set(questId, {
        ...saved,
        objectives: { ...saved.objectives },
      });
    }
    this.refreshAvailability();
  }

  public getDefinition(questId: string): QuestDefinition | null {
    return this.definitions.get(questId) ?? null;
  }

  public listDefinitions(stationId?: string): QuestDefinition[] {
    const all = Array.from(this.definitions.values());
    return stationId ? all.filter((q) => q.stationId === stationId) : all;
  }

  public getState(questId: string): QuestRuntimeState | null {
    return this.states.get(questId) ?? null;
  }

  public getAllStates(): Record<string, QuestRuntimeState> {
    const out: Record<string, QuestRuntimeState> = {};
    for (const [id, st] of this.states.entries()) {
      out[id] = st;
    }
    return out;
  }

  public acceptQuest(questId: string): boolean {
    const def = this.definitions.get(questId);
    const runtime = this.states.get(questId);
    if (!def || !runtime) return false;
    if (runtime.state !== 'AVAILABLE' && runtime.state !== 'NOT_STARTED') return false;
    if (!this.arePrerequisitesMet(def)) return false;

    const now = new Date().toISOString();
    runtime.state = 'ACCEPTED';
    runtime.acceptedAt = now;

    this.eventBus.emit({
      eventId: createEventId(`quest-accept-${questId}`),
      type: 'QUEST_ACCEPTED',
      stationId: def.stationId,
      source: 'QuestEngine',
      payload: { questId },
    });

    return true;
  }

  /**
   * Explicitly attempts to finalize a quest only when ALL configured completion conditions pass.
   */
  public completeQuestIfEligible(questId: string): boolean {
    const def = this.definitions.get(questId);
    const runtime = this.states.get(questId);
    if (!def || !runtime) return false;
    if (runtime.state === 'COMPLETED') return true;
    if (!this.checkCompletionConditions(def, runtime)) return false;

    runtime.state = 'COMPLETED';
    runtime.completedAt = new Date().toISOString();
    this.refreshAvailability();

    this.eventBus.emit({
      eventId: createEventId(`quest-complete-${questId}`),
      type: 'QUEST_COMPLETED',
      stationId: def.stationId,
      source: 'QuestEngine',
      payload: {
        questId,
        isSandboxOnly: Boolean(def.rewardRules.isSandboxOnly),
        contributesToStationStamp: def.rewardRules.contributesToStationStamp,
      },
    });

    return true;
  }

  public areAllMandatoryStationQuestsCompleted(
    stationId: string,
    requiredQuestIds: readonly string[],
  ): boolean {
    if (requiredQuestIds.length === 0) return false;
    return requiredQuestIds.every((qid) => {
      const st = this.states.get(qid);
      return Boolean(st && st.stationId === stationId && st.state === 'COMPLETED');
    });
  }

  public destroy(): void {
    this.unsubscribeBus?.();
    this.unsubscribeBus = null;
  }

  private createInitialRuntimeState(def: QuestDefinition): QuestRuntimeState {
    const objectives: Record<string, ObjectiveRuntimeState> = {};
    for (const obj of def.objectives) {
      objectives[obj.objectiveId] = {
        objectiveId: obj.objectiveId,
        currentCount: 0,
        requiredCount: obj.requiredCount ?? 1,
        bestScore: null,
        completed: false,
        completedAt: null,
      };
    }
    return {
      questId: def.questId,
      stationId: def.stationId,
      state: def.prerequisites.length === 0 ? 'AVAILABLE' : 'NOT_STARTED',
      acceptedAt: null,
      completedAt: null,
      objectives,
    };
  }

  private arePrerequisitesMet(def: QuestDefinition): boolean {
    return def.prerequisites.every((preId) => this.states.get(preId)?.state === 'COMPLETED');
  }

  private refreshAvailability(): void {
    for (const def of this.definitions.values()) {
      const runtime = this.states.get(def.questId);
      if (!runtime) continue;
      if (runtime.state === 'NOT_STARTED' && this.arePrerequisitesMet(def)) {
        runtime.state = 'AVAILABLE';
      }
    }
  }

  private handleGameplayEvent(event: GameplayEvent): void {
    if (event.type === 'QUEST_ACCEPTED') {
      const qid = typeof event.payload.questId === 'string' ? event.payload.questId : null;
      if (qid) {
        const runtime = this.states.get(qid);
        if (runtime && (runtime.state === 'AVAILABLE' || runtime.state === 'NOT_STARTED')) {
          runtime.state = 'ACCEPTED';
          runtime.acceptedAt = event.timestamp;
        }
      }
      return;
    }

    for (const def of this.definitions.values()) {
      if (def.stationId !== event.stationId) continue;
      const runtime = this.states.get(def.questId);
      if (!runtime) continue;
      if (runtime.state !== 'ACCEPTED' && runtime.state !== 'IN_PROGRESS' && runtime.state !== 'READY_TO_COMPLETE') {
        continue;
      }

      let anyChanged = false;
      for (const objDef of def.objectives) {
        const objState = runtime.objectives[objDef.objectiveId];
        if (!objState || objState.completed) continue;

        // Enforce sequential ordering only when objective explicitly disables flexibleOrder
        if (objDef.flexibleOrder === false) {
          const idx = def.objectives.findIndex((o) => o.objectiveId === objDef.objectiveId);
          const prevIncomplete = def.objectives
            .slice(0, idx)
            .some((prev) => !prev.optional && !runtime.objectives[prev.objectiveId]?.completed);
          if (prevIncomplete) continue;
        }

        if (this.doesEventSatisfyObjective(event, objDef, objState)) {
          anyChanged = true;
          if (objState.completed) {
            this.eventBus.emit({
              eventId: createEventId(`obj-complete-${def.questId}-${objDef.objectiveId}`),
              type: 'OBJECTIVE_COMPLETED',
              stationId: def.stationId,
              sceneId: event.sceneId,
              source: 'QuestEngine',
              payload: {
                questId: def.questId,
                objectiveId: objDef.objectiveId,
                objectiveType: objDef.type,
              },
            });
          }
        }
      }

      if (anyChanged) {
        if (this.checkCompletionConditions(def, runtime)) {
          runtime.state = 'READY_TO_COMPLETE';
        } else if (runtime.state === 'ACCEPTED') {
          runtime.state = 'IN_PROGRESS';
        }
      }
    }
  }

  private doesEventSatisfyObjective(
    event: GameplayEvent,
    objDef: QuestObjectiveDefinition,
    objState: ObjectiveRuntimeState,
  ): boolean {
    const targetMatches = (candidate: unknown) =>
      objDef.targetId === '*' || (typeof candidate === 'string' && candidate === objDef.targetId);

    const markProgress = (score?: number) => {
      objState.currentCount = Math.min(objState.requiredCount, objState.currentCount + 1);
      if (typeof score === 'number') {
        objState.bestScore = objState.bestScore === null ? score : Math.max(objState.bestScore, score);
      }
      const scoreOk = objDef.minScore === undefined || (objState.bestScore ?? 0) >= objDef.minScore;
      if (objState.currentCount >= objState.requiredCount && scoreOk) {
        objState.completed = true;
        objState.completedAt = event.timestamp;
      }
      return true;
    };

    const eventToObjectiveMap: Partial<Record<ObjectiveType, () => boolean>> = {
      VISIT_LOCATION: () =>
        event.type === 'SCENE_LOADED' && targetMatches(event.payload.sceneId ?? event.sceneId)
          ? markProgress()
          : false,
      TALK_TO_NPC: () =>
        (event.type === 'NPC_INTERACTED' || event.type === 'DIALOGUE_COMPLETED') &&
        targetMatches(event.payload.npcId)
          ? markProgress()
          : false,
      OBSERVE_OBJECT: () =>
        event.type === 'OBJECT_OBSERVED' && targetMatches(event.payload.objectId)
          ? markProgress()
          : false,
      COLLECT_CLUE: () =>
        event.type === 'CLUE_DISCOVERED' && targetMatches(event.payload.objectId ?? event.payload.clueId)
          ? markProgress()
          : false,
      READ_RESOURCE: () =>
        event.type === 'RESOURCE_VIEWED' && targetMatches(event.payload.resourceId ?? event.payload.objectId)
          ? markProgress()
          : false,
      COMPARE_EVIDENCE: () =>
        event.type === 'LEARNING_RESPONSE_SUBMITTED' &&
        targetMatches(event.payload.activityId) &&
        Boolean(event.payload.passed)
          ? markProgress()
          : false,
      COMPLETE_MINIGAME: () => {
        if (event.type !== 'MINIGAME_FINISHED') return false;
        const result = event.payload.result as MinigameAttemptResult | undefined;
        if (!result || !targetMatches(result.gameId)) return false;
        if (result.completionStatus !== 'PASSED') return false;
        return markProgress(result.score);
      },
      REACH_SCORE: () => {
        if (event.type !== 'MINIGAME_FINISHED') return false;
        const result = event.payload.result as MinigameAttemptResult | undefined;
        if (!result || !targetMatches(result.gameId)) return false;
        const minReq = objDef.minScore ?? 1;
        if (result.score < minReq) return false;
        return markProgress(result.score);
      },
      SUBMIT_RESPONSE: () =>
        event.type === 'LEARNING_RESPONSE_SUBMITTED' && targetMatches(event.payload.activityId)
          ? markProgress()
          : false,
      REFLECT_ON_LEARNING: () =>
        event.type === 'LEARNING_RESPONSE_SUBMITTED' &&
        event.payload.kind === 'REFLECTION' &&
        targetMatches(event.payload.stationId ?? event.stationId)
          ? markProgress()
          : false,
    };

    const handler = eventToObjectiveMap[objDef.type];
    return handler ? handler() : false;
  }

  private checkCompletionConditions(def: QuestDefinition, runtime: QuestRuntimeState): boolean {
    const mandatory = def.objectives.filter((o) => !o.optional);
    const completedMandatory = mandatory.filter((o) => runtime.objectives[o.objectiveId]?.completed);

    if (def.completionConditions.requireAllMandatoryObjectives) {
      if (completedMandatory.length < mandatory.length) return false;
    }

    if (def.completionConditions.minCompletedObjectives !== undefined) {
      const totalCompleted = Object.values(runtime.objectives).filter((o) => o.completed).length;
      if (totalCompleted < def.completionConditions.minCompletedObjectives) return false;
    }

    if (def.completionConditions.minScore !== undefined) {
      const bestScores = Object.values(runtime.objectives)
        .map((o) => o.bestScore)
        .filter((s): s is number => s !== null);
      const topScore = bestScores.length > 0 ? Math.max(...bestScores) : 0;
      if (topScore < def.completionConditions.minScore) return false;
    }

    return true;
  }
}

export function getQuestStateLabelVi(state: QuestState): string {
  const labels: Record<QuestState, string> = {
    NOT_STARTED: 'Chưa mở khóa',
    AVAILABLE: 'Sẵn sàng tiếp nhận',
    ACCEPTED: 'Đã tiếp nhận',
    IN_PROGRESS: 'Đang thực hiện',
    READY_TO_COMPLETE: 'Đủ điều kiện hoàn thành',
    COMPLETED: 'Đã hoàn thành',
  };
  return labels[state];
}
