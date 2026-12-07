export * from './shared/types/heritageGameplay.types';
export { GameplayEventBus, createEventId } from './core/gameplay/GameplayEventBus';
export { HeritageSceneManager } from './core/scenes/HeritageSceneManager';
export {
  findNearestInteractable,
  isObjectConditionMet,
  triggerNpcInteraction,
  triggerObjectInteraction,
} from './core/interactions/InteractionEngine';
export { DialogueEngine } from './core/dialogue/DialogueEngine';
export { QuestEngine } from './core/quests/QuestEngine';
export {
  DiscoveryAndKnowledgeSystem,
  DISCOVERY_CATEGORY_LABELS,
} from './core/discovery/DiscoverySystem';
export {
  MINIGAME_ARCHETYPE_CATALOG,
  MinigameRegistry,
} from './core/minigames/MinigameFramework';
export { CanvasMinigameHost } from './core/minigames/CanvasMinigameHost';
export {
  evaluateMinigameAttempt,
  summarizeLearningProcess,
} from './core/assessment/AssessmentEngine';
export { AiLearningCompanion } from './core/ai/AiLearningCompanion';
export {
  HeritageAudioEngine,
  DEFAULT_AUDIO_CHANNELS,
} from './core/audio/HeritageAudioEngine';
export { heritageProgressService } from './core/progress/HeritageProgressService';
export { KnowledgeJournalModal } from './core/discovery/KnowledgeJournalModal';
export { ReflectionModal } from './core/assessment/ReflectionModal';
export { DauCompanionDrawer } from './core/ai/DauCompanionDrawer';
export { HeritageGameplayHUD } from './shared/components/HeritageGameplayHUD';
export { StampRewardCinematic } from './shared/components/StampRewardCinematic';
export { HeritageStationShell } from './shared/components/HeritageStationShell';
export { GameplaySandboxScene } from './sandbox/GameplaySandboxScene';
export { createSandboxTestMinigame } from './sandbox/SandboxTestMinigame';
