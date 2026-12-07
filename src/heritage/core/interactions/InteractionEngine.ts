import type {
  InteractiveObjectConfig,
  QuestRuntimeState,
  QuestState,
  SceneNpcConfig,
} from '../../shared/types/heritageGameplay.types';
import { GameplayEventBus, createEventId } from '../gameplay/GameplayEventBus';

const QUEST_STATE_ORDER: Record<QuestState, number> = {
  NOT_STARTED: 0,
  AVAILABLE: 1,
  ACCEPTED: 2,
  IN_PROGRESS: 3,
  READY_TO_COMPLETE: 4,
  COMPLETED: 5,
};

export interface NearbyInteractableMatch {
  kind: 'NPC' | 'OBJECT';
  id: string;
  label: string;
  distance: number;
  npc?: SceneNpcConfig;
  object?: InteractiveObjectConfig;
}

/**
 * Phase 09 §13: Unified Interaction Engine.
 * Detects proximity naturally without spamming labels or auto-triggering learning modals on walk-by.
 */
export function findNearestInteractable(params: {
  playerPos: { x: number; y: number };
  npcs: readonly SceneNpcConfig[];
  objects: readonly InteractiveObjectConfig[];
  questStates: Record<string, QuestRuntimeState>;
}): NearbyInteractableMatch | null {
  let best: NearbyInteractableMatch | null = null;

  for (const npc of params.npcs) {
    const dist = Math.hypot(params.playerPos.x - npc.position.x, params.playerPos.y - npc.position.y);
    if (dist <= npc.interactionRadius && (!best || dist < best.distance)) {
      best = {
        kind: 'NPC',
        id: npc.npcId,
        label: npc.displayName,
        distance: dist,
        npc,
      };
    }
  }

  for (const obj of params.objects) {
    if (!isObjectConditionMet(obj, params.questStates)) continue;
    const dist = Math.hypot(params.playerPos.x - obj.position.x, params.playerPos.y - obj.position.y);
    if (dist <= obj.interactionRadius && (!best || dist < best.distance)) {
      best = {
        kind: 'OBJECT',
        id: obj.objectId,
        label: obj.label,
        distance: dist,
        object: obj,
      };
    }
  }

  return best;
}

export function isObjectConditionMet(
  obj: InteractiveObjectConfig,
  questStates: Record<string, QuestRuntimeState>,
): boolean {
  const cond = obj.requiredCondition;
  if (!cond || !cond.questId) return true;
  const runtime = questStates[cond.questId];
  if (!runtime) return false;
  if (!cond.minQuestState) return true;
  return QUEST_STATE_ORDER[runtime.state] >= QUEST_STATE_ORDER[cond.minQuestState];
}

export function triggerObjectInteraction(params: {
  eventBus: GameplayEventBus;
  stationId: string;
  object: InteractiveObjectConfig;
  interactionInstanceId?: string;
}): boolean {
  const { eventBus, stationId, object, interactionInstanceId } = params;
  return eventBus.emit({
    eventId:
      interactionInstanceId ??
      createEventId(`interact-${object.objectId}-${object.completionEvent}`),
    type: object.completionEvent,
    stationId,
    sceneId: object.sceneId,
    source: 'InteractionEngine',
    payload: {
      objectId: object.objectId,
      objectType: object.objectType,
      actionKind: object.actionKind,
      questId: object.associatedQuestId,
      minigameId: object.associatedMinigameId,
      targetSceneId: object.targetSceneId,
    },
  });
}

export function triggerNpcInteraction(params: {
  eventBus: GameplayEventBus;
  stationId: string;
  npc: SceneNpcConfig;
  interactionInstanceId?: string;
}): boolean {
  return params.eventBus.emit({
    eventId: params.interactionInstanceId ?? createEventId(`npc-${params.npc.npcId}`),
    type: 'NPC_INTERACTED',
    stationId: params.stationId,
    sceneId: params.npc.sceneId,
    source: 'InteractionEngine',
    payload: {
      npcId: params.npc.npcId,
      dialogueScriptId: params.npc.dialogueScriptId,
    },
  });
}
