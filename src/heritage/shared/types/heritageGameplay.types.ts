/**
 * Phase 09 — Shared Heritage Gameplay Engine Canonical Type System.
 *
 * Designed as the single reusable foundation for all 8 Huế Heritage Stations
 * and 45 independent Canvas learning games (Phase 10+).
 * Strictly separates engine contracts from future educational content (`CONTENT_REQUIRED`).
 */

export type FiveKStageCode = 'K1' | 'K2' | 'K3' | 'K4' | 'K5';

export type GameplayEventType =
  | 'STATION_ENTERED'
  | 'SCENE_LOADED'
  | 'NPC_INTERACTED'
  | 'DIALOGUE_COMPLETED'
  | 'QUEST_ACCEPTED'
  | 'OBJECT_OBSERVED'
  | 'CLUE_DISCOVERED'
  | 'RESOURCE_VIEWED'
  | 'OBJECTIVE_COMPLETED'
  | 'MINIGAME_STARTED'
  | 'MINIGAME_FINISHED'
  | 'LEARNING_RESPONSE_SUBMITTED'
  | 'QUEST_COMPLETED'
  | 'STATION_COMPLETED'
  | 'STAMP_GRANTED'
  | 'PROGRESS_SAVED';

export interface GameplayEvent<TPayload = Record<string, unknown>> {
  eventId: string;
  type: GameplayEventType;
  stationId: string;
  sceneId?: string;
  timestamp: string;
  source: string;
  payload: TPayload;
}

export type QuestType =
  | 'MAIN'
  | 'SIDE'
  | 'EXPLORATION'
  | 'OBSERVATION'
  | 'CLUE_COLLECTION'
  | 'NPC_INTERACTION'
  | 'RESOURCE_STUDY'
  | 'PROBLEM_SOLVING'
  | 'MINIGAME'
  | 'REFLECTION';

export type QuestState =
  | 'NOT_STARTED'
  | 'AVAILABLE'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'READY_TO_COMPLETE'
  | 'COMPLETED';

export type ObjectiveType =
  | 'VISIT_LOCATION'
  | 'TALK_TO_NPC'
  | 'OBSERVE_OBJECT'
  | 'COLLECT_CLUE'
  | 'READ_RESOURCE'
  | 'COMPARE_EVIDENCE'
  | 'COMPLETE_MINIGAME'
  | 'REACH_SCORE'
  | 'SUBMIT_RESPONSE'
  | 'REFLECT_ON_LEARNING';

export interface QuestObjectiveDefinition {
  objectiveId: string;
  type: ObjectiveType;
  title: string;
  description: string;
  targetId: string;
  requiredCount?: number;
  minScore?: number;
  optional?: boolean;
  /** Allows completing objectives in flexible non-linear order when true */
  flexibleOrder?: boolean;
}

export interface QuestCompletionConditions {
  requireAllMandatoryObjectives: boolean;
  minCompletedObjectives?: number;
  minScore?: number;
  requiresReflection?: boolean;
}

export interface QuestFeedbackRules {
  onAccept?: string;
  onProgress?: string;
  onComplete: string;
  onRetryHint?: string;
}

export interface QuestRewardRules {
  unlocksJournalEntryId?: string;
  unlocksQuestIds?: string[];
  contributesToStationStamp: boolean;
  /** Strictly NEVER grants real stamps directly for sandbox/demo quests */
  isSandboxOnly?: boolean;
}

export interface QuestDefinition {
  questId: string;
  stationId: string;
  questTitle: string;
  questNarrative: string;
  learningObjective: string;
  curriculumReference: string;
  fiveKCompetencies: readonly FiveKStageCode[];
  questType: QuestType;
  required: boolean;
  prerequisites: readonly string[];
  objectives: readonly QuestObjectiveDefinition[];
  interactionTargets: readonly string[];
  associatedGameId?: string;
  completionConditions: QuestCompletionConditions;
  feedbackRules: QuestFeedbackRules;
  rewardRules: QuestRewardRules;
}

export interface ObjectiveRuntimeState {
  objectiveId: string;
  currentCount: number;
  requiredCount: number;
  bestScore: number | null;
  completed: boolean;
  completedAt: string | null;
}

export interface QuestRuntimeState {
  questId: string;
  stationId: string;
  state: QuestState;
  acceptedAt: string | null;
  completedAt: string | null;
  objectives: Record<string, ObjectiveRuntimeState>;
}

export type DiscoveryCategory =
  | 'VISUAL_OBSERVATION'
  | 'HISTORICAL_EVIDENCE'
  | 'ARTIFACT_DISCOVERY'
  | 'SPATIAL_EXPLORATION'
  | 'CULTURAL_ENCOUNTER'
  | 'HIDDEN_CLUE'
  | 'KNOWLEDGE_COMPARISON';

export interface DiscoveryRecord {
  discoveryId: string;
  stationId: string;
  sceneId: string;
  objectId: string;
  category: DiscoveryCategory;
  title: string;
  summary: string;
  sourceReference: string;
  questId?: string;
  discoveredAt: string;
  completed: boolean;
  imageAssetPath?: string;
}

export interface KnowledgeResourceRecord {
  resourceId: string;
  documentTitle: string;
  gradeLevel: 'GRADE_6' | 'GRADE_7' | 'GRADE_8' | 'TEACHER_APPROVED';
  topic: string;
  sourceReference: string;
  pageReference?: string;
  approvedContent: string;
  associatedStations: readonly string[];
  associatedMissions: readonly string[];
  verificationStatus: 'APPROVED' | 'CONTENT_REQUIRED';
}

export interface LearningReflectionRecord {
  reflectionId: string;
  stationId: string;
  questId?: string;
  impression: string;
  questionOrWonder: string;
  conservationAction: string;
  createdAt: string;
}

export interface JournalEntry {
  entryId: string;
  stationId: string;
  kind: 'DISCOVERY' | 'RESOURCE' | 'REFLECTION' | 'NOTE';
  title: string;
  body: string;
  sourceReference?: string;
  createdAt: string;
}

export type InteractiveObjectType =
  | 'NPC'
  | 'ARTIFACT'
  | 'PAINTING'
  | 'STELE'
  | 'MAP'
  | 'BOOK'
  | 'DOCUMENT'
  | 'ARCHITECTURE'
  | 'TOOL'
  | 'CRAFT_ITEM'
  | 'CLUE'
  | 'GATE'
  | 'DOOR'
  | 'KNOWLEDGE_ZONE';

export interface InteractiveObjectConfig {
  objectId: string;
  objectType: InteractiveObjectType;
  sceneId: string;
  label: string;
  position: { x: number; y: number; z?: number };
  interactionRadius: number;
  actionKind: 'TALK' | 'OBSERVE' | 'COLLECT_CLUE' | 'READ_RESOURCE' | 'LAUNCH_MINIGAME' | 'TRANSITION_SCENE';
  requiredCondition?: {
    questId?: string;
    minQuestState?: QuestState;
  };
  associatedLearningContent?: {
    title: string;
    summary: string;
    sourceReference: string;
    category: DiscoveryCategory;
  };
  associatedQuestId?: string;
  associatedMinigameId?: string;
  targetSceneId?: string;
  completionEvent: GameplayEventType;
  repeatable: boolean;
}

export interface SceneNpcConfig {
  npcId: string;
  displayName: string;
  roleTitle: string;
  sceneId: string;
  position: { x: number; y: number; z?: number };
  interactionRadius: number;
  behavior: 'GUIDE_STATIONARY' | 'PATROL_WAYPOINTS' | 'ARTISAN_WORK' | 'VISITOR_OBSERVE';
  waypoints?: ReadonlyArray<{ x: number; y: number; pauseSec: number }>;
  dialogueScriptId: string;
  assetStatus: 'APPROVED_RIG' | 'ASSET_REQUIRED';
}

export interface DialogueChoice {
  choiceId: string;
  label: string;
  nextNodeId?: string;
  emitEvent?: {
    type: GameplayEventType;
    payload: Record<string, unknown>;
  };
  launchMinigameId?: string;
  openReflection?: boolean;
}

export interface DialogueNode {
  dialogueId: string;
  speakerId: string;
  speakerName: string;
  speakerRole: string;
  text: string;
  expression?: 'NEUTRAL' | 'SMILE' | 'THINK' | 'ENCOURAGE' | 'CELEBRATE';
  portraitRef?: string;
  animationRef?: string;
  optionalAudioRef?: string;
  skippable?: boolean;
  nextDialogueId?: string;
  choices?: readonly DialogueChoice[];
  onEnterEvent?: {
    type: GameplayEventType;
    payload: Record<string, unknown>;
  };
}

export interface DialogueScript {
  scriptId: string;
  stationId: string;
  npcId: string;
  defaultEntryNodeId: string;
  /** Optional state-based entry selector (e.g. different line when quest is IN_PROGRESS or COMPLETED) */
  stateEntryNodes?: Partial<Record<QuestState, string>>;
  associatedQuestId?: string;
  nodes: Record<string, DialogueNode>;
}

export interface SceneDefinition {
  sceneId: string;
  stationId: string;
  title: string;
  subtitle: string;
  renderMode: 'AUTHENTIC_3D_PERSPECTIVE' | 'TRUE_3D_THREEJS' | 'CONTENT_PENDING';
  environmentAssetPath: string;
  environmentAssetStatus: 'APPROVED' | 'ASSET_REQUIRED';
  spawnPoint: { x: number; y: number; z?: number };
  walkBounds: { minX: number; maxX: number; minY: number; maxY: number };
  cameraConfig: {
    fovOrPerspective: number;
    characterHeightPercentRange: [number, number]; // e.g. [25, 35] per §11
  };
  npcs: readonly SceneNpcConfig[];
  interactiveObjects: readonly InteractiveObjectConfig[];
  connectedScenes: readonly string[];
  requiredAssets: readonly string[];
  entryConditions: {
    requiresPassport: boolean;
    requiredSceneId?: string;
  };
}

export interface StationCompletionPolicy {
  requiredQuestIds: readonly string[];
  minScoreRatio?: number;
  requiresReflection: boolean;
  stampEligibleOnCompletionOnly: true;
  isSandboxOnly?: boolean;
}

export interface StationDefinition {
  stationId: string;
  stationNumber: string;
  title: string;
  description: string;
  sourceReferences: readonly string[];
  mapPosition: { x: number; z: number };
  entrySceneId: string;
  scenes: Record<string, SceneDefinition>;
  dialogueScripts: Record<string, DialogueScript>;
  quests: readonly QuestDefinition[];
  minigameIds: readonly string[];
  completionPolicy: StationCompletionPolicy;
  stampDefinition: {
    stampId: string;
    slotNumber: number;
    designStatus: 'APPROVED' | 'ASSET_REQUIRED' | 'SANDBOX_PREVIEW_ONLY';
    label: string;
  };
  availabilityStatus: 'AVAILABLE' | 'CONTENT_PENDING' | 'SANDBOX_INTERNAL';
}

export type MinigameArchetypeId =
  | 'GAME_TYPE_01_ARTIFACT_RECONSTRUCTION'
  | 'GAME_TYPE_02_HISTORICAL_TIMELINE'
  | 'GAME_TYPE_03_HERITAGE_RESTORATION'
  | 'GAME_TYPE_04_HIDDEN_OBJECT_DISCOVERY'
  | 'GAME_TYPE_05_EVIDENCE_INVESTIGATION'
  | 'GAME_TYPE_06_GEOGRAPHIC_MAPPING'
  | 'GAME_TYPE_07_TRADITIONAL_CRAFT_SIMULATION'
  | 'GAME_TYPE_08_ARCHITECTURE_ASSEMBLY'
  | 'GAME_TYPE_09_CLASSIFICATION_CHALLENGE'
  | 'GAME_TYPE_10_HISTORICAL_DECISION'
  | 'GAME_TYPE_11_PATTERN_RECOGNITION'
  | 'GAME_TYPE_12_CULTURAL_MEMORY'
  | 'GAME_TYPE_13_HERITAGE_CONSERVATION'
  | 'GAME_TYPE_14_RESOURCE_MANAGEMENT'
  | 'GAME_TYPE_15_CREATIVE_CHALLENGE';

export interface MinigameAttemptResult {
  attemptId: string;
  userId: string;
  gameId: string;
  questId: string;
  stationId: string;
  startedAt: string;
  finishedAt: string;
  durationSec: number;
  completedObjectives: string[];
  correctActions: number;
  incorrectActions: number;
  hintsUsed: number;
  score: number;
  maximumScore: number;
  completionStatus: 'PASSED' | 'NEEDS_RETRY' | 'CANCELLED';
  learningEvidence: Record<string, unknown>;
}

export interface MinigameRuntimeCallbacks {
  onScoreChange: (score: number, maxScore: number) => void;
  onHintRequested: (level: HintLevel) => void;
  onFinish: (result: MinigameAttemptResult) => void;
}

export interface MinigameModule {
  gameId: string;
  gameTitle: string;
  archetype: MinigameArchetypeId;
  stationId: string;
  questId: string;
  isTechnicalSandboxGame?: boolean;
  learningObjectives: readonly string[];
  requiredAssets: readonly string[];
  instructions: string;
  difficultyConfig: {
    level: 'STANDARD' | 'ADAPTIVE';
    timed: boolean;
    timeLimitSec?: number;
  };
  scoringConfig: {
    mode: 'OBJECTIVE_COMPLETION' | 'ACCURACY_SCORE' | 'RUBRIC';
    maximumScore: number;
    passingScore: number;
  };
  completionRules: {
    requiredObjectives: readonly string[];
    allowUnlimitedRetry: true;
  };
  accessibilityConfig: {
    keyboardSupported: boolean;
    touchSupported: boolean;
    reducedMotionSafe: boolean;
    nonColorDependent: boolean;
  };
  initialize: (
    canvas: HTMLCanvasElement,
    context: {
      userId: string;
      reducedMotion: boolean;
      callbacks: MinigameRuntimeCallbacks;
    },
  ) => void;
  preload: () => Promise<void>;
  start: () => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  finish: () => MinigameAttemptResult;
  destroy: () => void;
}

export type HintLevel = 'HINT_L1' | 'HINT_L2' | 'HINT_L3' | 'HINT_L4';

export interface AiCompanionContext {
  stationId: string;
  stationTitle: string;
  sceneId: string;
  activeQuest: QuestDefinition | null;
  questState: QuestRuntimeState | null;
  unlockedDiscoveries: readonly DiscoveryRecord[];
  recentAttempts: readonly MinigameAttemptResult[];
  hintsUsed: number;
  isSandbox: boolean;
}

export interface AiCompanionResponse {
  level: HintLevel;
  levelLabel: string;
  message: string;
  guidingQuestion?: string;
  suggestedResource?: string;
  connectionStatus: 'SCRIPTED_STATE_FALLBACK' | 'AI_CONNECTED';
  disclosureBadge: string;
}

export interface AssessmentFeedback {
  passed: boolean;
  headline: string;
  strengths: string[];
  improvements: string[];
  recommendedReview: string[];
  nextHintLevel: HintLevel;
  canRetry: true;
}

export interface AudioChannelSettings {
  muted: boolean;
  music: number; // 0..1
  environment: number; // 0..1
  effects: number; // 0..1
  voice: number; // 0..1
}

export interface StationProgressSnapshot {
  stationId: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  activeSceneId: string;
  quests: Record<string, QuestRuntimeState>;
  discoveries: DiscoveryRecord[];
  attempts: MinigameAttemptResult[];
  reflections: LearningReflectionRecord[];
  hintsUsed: number;
  stampGranted: boolean;
  stampAwardedAt: string | null;
  updatedAt: string | null;
}

export interface TeacherHeritageAnalyticsRecord {
  userId: string;
  displayName: string;
  stationId: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  completedQuestsCount: number;
  attemptsCount: number;
  discoveriesCount: number;
  reflectionsCount: number;
  hintsUsed: number;
  stampEarned: boolean;
  lastActivityAt: string | null;
}
