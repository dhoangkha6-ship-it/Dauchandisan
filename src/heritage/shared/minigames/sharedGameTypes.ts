import type { CurriculumGradeLevel } from '../../curriculum/curriculumTypes';

export type SharedMinigameType =
  | 'HOTSPOT_MATCH'
  | 'CATEGORY_SORT'
  | 'SEQUENCE_TIMELINE'
  | 'CHART_DATA_LAB'
  | 'SCENARIO_DECISION'
  | 'PAINTING_WORKSHOP'
  | 'CULTURAL_CARD_EDITOR'
  | 'CITY_BUILDER';

export interface HotspotCardItem {
  id: string;
  label: string;
  tag: string;
  summary: string;
  detail: string;
  emoji?: string;
}

export interface MatchPairItem {
  id: string;
  left: string;
  right: string;
  hint: string;
}

export interface SortGroupSpec {
  id: string;
  title: string;
  subtitle?: string;
  accentColor: string;
}

export interface SortCardItem {
  id: string;
  label: string;
  description: string;
  correctGroupId: string; // '__DISTRACTOR__' for distractors
  hint: string;
  iconKey?: string;
}

export interface SequenceStepItem {
  id: string;
  orderIndex: number;
  label: string;
  eraOrZone: string;
  description: string;
  color: string;
}

export interface FollowUpQuestionSpec {
  id: string;
  prompt: string;
  options: Array<{ id: string; label: string; isCorrect: boolean; feedback: string }>;
}

export interface ChartSeriesSpec {
  kind: 'DUAL_CLIMATE' | 'GROUPED_BAR';
  title: string;
  subtitle: string;
  sourceYearNote: string;
  labels: string[];
  barSeriesLabel: string;
  barUnit: string;
  barValues: number[];
  lineOrSecondLabel?: string;
  lineOrSecondUnit?: string;
  lineOrSecondValues?: number[];
  thirdLabel?: string;
  thirdValues?: number[];
}

export interface DecisionScenarioSpec {
  id: string;
  title: string;
  situation: string;
  options: Array<{ id: string; label: string; isRecommended: boolean; feedback: string }>;
}

export interface RubricCriterionSpec {
  criterion: string;
  maxScore: number;
  levels: string;
}

export interface GradeVariantPayload {
  gradeLabel: string;
  hotspots?: HotspotCardItem[];
  matchPairs?: MatchPairItem[];
  sortGroups?: SortGroupSpec[];
  sortItems?: SortCardItem[];
  followUpQuestions?: FollowUpQuestionSpec[];
}

export interface SharedMissionSpec {
  missionId: string;
  stationId: 'HUE-04' | 'HUE-05' | 'HUE-06' | 'HUE-07' | 'HUE-08';
  zoneId: string;
  zoneLabel: string;
  zonePos: { x: number; y: number }; // 0..100 normalized isometric stage coords
  title: string;
  subtitle: string;
  gameType: SharedMinigameType;
  gradeLevels: CurriculumGradeLevel[];
  requiredGrades: CurriculumGradeLevel[];
  sourceRef: string;
  printedPage: string;
  pdfPage: string;
  contentVersion: string;
  reviewStatus: 'extracted' | 'needs_verification' | 'approved' | 'published';
  learningObjectives: string[];
  npcIntro: string;
  staticHints: string[];
  simulationDisclaimer?: string;
  // Data-driven payload fields
  hotspots?: HotspotCardItem[];
  matchPairs?: MatchPairItem[];
  sortGroups?: SortGroupSpec[];
  sortItems?: SortCardItem[];
  sequenceSteps?: SequenceStepItem[];
  sequenceVisualMode?: 'TIMELINE' | 'TERRAIN_SLOPE' | 'WATER_JOURNEY';
  chartSpec?: ChartSeriesSpec;
  scenarios?: DecisionScenarioSpec[];
  followUpQuestions?: FollowUpQuestionSpec[];
  gradeVariants?: Partial<Record<CurriculumGradeLevel, GradeVariantPayload>>;
  openPrompt?: {
    title: string;
    placeholder: string;
    minChars: number;
    recommendedWordRange?: string;
    rubric: RubricCriterionSpec[];
  };
}

export interface MissionCompletionResult {
  missionId: string;
  score: number;
  maxScore: number;
  correctActions: number;
  incorrectActions: number;
  reviewStatus: 'AUTO_PASSED' | 'PENDING_REVIEW';
  summaryText: string;
  artifactType?:
    | 'LANG_SINH_PAINTING'
    | 'CULTURAL_CARD'
    | 'CLIMATE_LAB'
    | 'POPULATION_LAB'
    | 'FUTURE_HUE_CITY'
    | 'OPEN_REFLECTION'
    | 'VOCABULARY_NOTE';
  artifactPayload?: Record<string, unknown>;
}

export interface IsometricStationThemeSpec {
  stationId: 'HUE-04' | 'HUE-05' | 'HUE-06' | 'HUE-07' | 'HUE-08';
  stationNumber: '04' | '05' | '06' | '07' | '08';
  stationTitle: string;
  stationSubtitle: string;
  stampId: string;
  stampName: string;
  stampColors: { primary: string; secondary: string; accent: string };
  worldTheme:
    | 'HISTORICAL_ARCHIVE'
    | 'CRAFT_WORKSHOP'
    | 'CULTURAL_NHA_RUONG'
    | 'NATURE_RESERVE'
    | 'HERITAGE_CITY';
  disclaimerBanner: string;
  npc: {
    id: string;
    name: string;
    role: string;
    greeting: string;
    x: number;
    y: number;
  };
  gradeRequiredMissions: Record<CurriculumGradeLevel, string[]>;
  missions: SharedMissionSpec[];
}