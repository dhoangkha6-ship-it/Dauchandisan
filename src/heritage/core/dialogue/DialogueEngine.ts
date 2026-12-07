import type {
  DialogueChoice,
  DialogueNode,
  DialogueScript,
  QuestRuntimeState,
} from '../../shared/types/heritageGameplay.types';
import { GameplayEventBus, createEventId } from '../gameplay/GameplayEventBus';

export interface ActiveDialogueSession {
  scriptId: string;
  stationId: string;
  npcId: string;
  currentNode: DialogueNode;
  visitedNodeIds: string[];
  finished: boolean;
}

/**
 * Phase 09 §16: Shared NPC Dialogue Engine.
 * Supports linear, branching choices, and quest-state-aware dialogues while emitting
 * clean GameplayEventBus events on enter/choice/completion.
 */
export class DialogueEngine {
  private readonly eventBus: GameplayEventBus;
  private activeScript: DialogueScript | null = null;
  private session: ActiveDialogueSession | null = null;

  constructor(eventBus: GameplayEventBus) {
    this.eventBus = eventBus;
  }

  public startDialogue(
    script: DialogueScript,
    questStates: Record<string, QuestRuntimeState>,
  ): ActiveDialogueSession | null {
    let entryId = script.defaultEntryNodeId;
    if (script.associatedQuestId && script.stateEntryNodes) {
      const qState = questStates[script.associatedQuestId]?.state;
      if (qState && script.stateEntryNodes[qState]) {
        entryId = script.stateEntryNodes[qState]!;
      }
    }

    const firstNode = script.nodes[entryId];
    if (!firstNode) return null;

    this.activeScript = script;
    this.session = {
      scriptId: script.scriptId,
      stationId: script.stationId,
      npcId: script.npcId,
      currentNode: firstNode,
      visitedNodeIds: [firstNode.dialogueId],
      finished: false,
    };

    if (firstNode.onEnterEvent) {
      this.eventBus.emit({
        eventId: createEventId(`dlg-enter-${firstNode.dialogueId}`),
        type: firstNode.onEnterEvent.type,
        stationId: script.stationId,
        source: 'DialogueEngine',
        payload: { ...firstNode.onEnterEvent.payload, npcId: script.npcId },
      });
    }

    return this.session;
  }

  public selectChoice(choice: DialogueChoice): {
    session: ActiveDialogueSession | null;
    launchMinigameId?: string;
    openReflection?: boolean;
  } {
    if (!this.activeScript || !this.session) {
      return { session: null };
    }

    if (choice.emitEvent) {
      this.eventBus.emit({
        eventId: createEventId(`dlg-choice-${choice.choiceId}`),
        type: choice.emitEvent.type,
        stationId: this.activeScript.stationId,
        source: 'DialogueEngine',
        payload: { ...choice.emitEvent.payload, npcId: this.activeScript.npcId },
      });
    }

    if (choice.nextNodeId && this.activeScript.nodes[choice.nextNodeId]) {
      const nextNode = this.activeScript.nodes[choice.nextNodeId];
      this.session = {
        ...this.session,
        currentNode: nextNode,
        visitedNodeIds: [...this.session.visitedNodeIds, nextNode.dialogueId],
      };
      if (nextNode.onEnterEvent) {
        this.eventBus.emit({
          eventId: createEventId(`dlg-enter-${nextNode.dialogueId}`),
          type: nextNode.onEnterEvent.type,
          stationId: this.activeScript.stationId,
          source: 'DialogueEngine',
          payload: { ...nextNode.onEnterEvent.payload, npcId: this.activeScript.npcId },
        });
      }
      return {
        session: this.session,
        launchMinigameId: choice.launchMinigameId,
        openReflection: choice.openReflection,
      };
    }

    this.completeDialogue();
    return {
      session: null,
      launchMinigameId: choice.launchMinigameId,
      openReflection: choice.openReflection,
    };
  }

  public advanceLinear(): ActiveDialogueSession | null {
    if (!this.activeScript || !this.session) return null;
    const nextId = this.session.currentNode.nextDialogueId;
    if (nextId && this.activeScript.nodes[nextId]) {
      const nextNode = this.activeScript.nodes[nextId];
      this.session = {
        ...this.session,
        currentNode: nextNode,
        visitedNodeIds: [...this.session.visitedNodeIds, nextNode.dialogueId],
      };
      if (nextNode.onEnterEvent) {
        this.eventBus.emit({
          eventId: createEventId(`dlg-enter-${nextNode.dialogueId}`),
          type: nextNode.onEnterEvent.type,
          stationId: this.activeScript.stationId,
          source: 'DialogueEngine',
          payload: { ...nextNode.onEnterEvent.payload, npcId: this.activeScript.npcId },
        });
      }
      return this.session;
    }

    this.completeDialogue();
    return null;
  }

  public skipIfAllowed(): boolean {
    if (!this.session?.currentNode.skippable) return false;
    this.completeDialogue();
    return true;
  }

  public completeDialogue(): void {
    if (!this.activeScript || !this.session) return;
    const { stationId, scriptId, npcId } = this.activeScript;
    this.activeScript = null;
    this.session = null;
    this.eventBus.emit({
      eventId: createEventId(`dlg-complete-${scriptId}`),
      type: 'DIALOGUE_COMPLETED',
      stationId,
      source: 'DialogueEngine',
      payload: { scriptId, npcId },
    });
  }

  public getSession(): ActiveDialogueSession | null {
    return this.session;
  }
}
