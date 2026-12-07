import type {
  ContentPublishStatus,
  ContentReviewStatus,
  LearningStageId,
  MissionStatus,
  MissionType,
  StageProgressStatus,
} from '../types/enums';

export interface RubricCriterion {
  id: string;
  title: string;
  description: string;
  maxPoints: number;
  levels: Array<{
    label: string;
    score: number;
    descriptor: string;
  }>;
}

export interface AssessmentRubric {
  id: string;
  title: string;
  maxScore: number;
  criteria: RubricCriterion[];
}

export interface FeedbackConfig {
  onPassMessage: string | null;
  onNeedsRevisionMessage: string | null;
  onPendingReviewMessage: string | null;
  showCorrectExplanationAfterSubmit: boolean;
  hintPolicy: 'none' | 'progressive' | 'always_available';
}

export interface CompletionPolicy {
  requiredStages: LearningStageId[];
  minimumAutoScore: number | null;
  requiresTeacherReview: boolean;
  allowRetry: boolean;
  maxAttempts: number | null;
}

export interface MissionConfig {
  id: string;
  heritageId: string;
  stageId: LearningStageId;
  order: number;
  title: string;
  type: MissionType;
  prompt: string | null;
  instructions: string | null;
  learningObjectives: string[];
  resourceIds: string[];
  payload: Record<string, unknown>;
  autoGradable: boolean;
  requiresTeacherReview: boolean;
  passingScore: number | null;
  rubric?: AssessmentRubric;
  feedbackConfig: FeedbackConfig;
  publishStatus: ContentPublishStatus;
  reviewStatus: ContentReviewStatus;
}

export interface MissionAttempt {
  id: string;
  userId: string;
  missionId: string;
  heritageId: string;
  stageId: LearningStageId;
  assignmentId: string | null;
  attemptNumber: number;
  status: MissionStatus;
  submittedPayload: Record<string, unknown>;
  autoScore: number | null;
  teacherScore: number | null;
  teacherComment: string | null;
  startedAt: string;
  submittedAt: string | null;
  evaluatedAt: string | null;
}

export interface MissionResult {
  missionId: string;
  attemptId: string;
  status: MissionStatus;
  autoScore: number | null;
  finalScore: number | null;
  passed: boolean;
  awaitingTeacherReview: boolean;
  feedback: string | null;
  evaluatedAt: string;
}

export interface LearningStageConfig {
  id: LearningStageId;
  name: string;
  englishName: string;
  pedagogicalRole: string;
  objectives: string[];
  guidance: string | null;
  resourceIds: string[];
  missions: MissionConfig[];
  interactionTypes: MissionType[];
  completionCondition: string | null;
  assessmentMode: 'auto' | 'teacher_review' | 'hybrid' | 'unconfigured';
  expectedArtifact: string | null;
  progressStatus: StageProgressStatus;
}

export interface HeritageAssetSlots {
  coverImage: string | null;
  background: string | null;
  midground?: string | null;
  foreground?: string | null;
  guideCharacter: string | null;
  ambientSound: string | null;
}

export interface HistoricalReference {
  id: string;
  title: string;
  authorOrSource: string;
  year?: string;
  url?: string;
  verifiedBy?: string;
}

export interface HeritageModule {
  id: string;
  name: string;
  regionId: string;
  mapOrder: number;
  status: ContentPublishStatus;
  journeyTitle: string;
  targetGrades: number[];
  learningObjectives: string[];
  assets: HeritageAssetSlots;
  stages: LearningStageConfig[];
  completionPolicy: CompletionPolicy;
  reward: {
    stampId: string;
  };
  references: HistoricalReference[];
  reviewStatus: ContentReviewStatus;
}
