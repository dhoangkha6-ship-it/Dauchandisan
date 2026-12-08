export type CurriculumGradeLevel = 'GRADE_6' | 'GRADE_7' | 'GRADE_8';

export type CurriculumReviewStatus =
  | 'extracted'
  | 'needs_verification'
  | 'draft'
  | 'approved'
  | 'published';

export type TeacherDisplayStatus =
  | 'Đã kiểm chứng'
  | 'Chờ kiểm duyệt'
  | 'Có mâu thuẫn'
  | 'Thiếu nguồn'
  | 'Thiếu tài nguyên'
  | 'Đã xuất bản';

export type CurriculumContentType =
  | '1_VERBATIM_QUOTE'
  | '2_PARAPHRASED_SUMMARY'
  | '3_LEARNING_QUESTION'
  | '4_GAME_SIMULATION'
  | '5_ILLUSTRATION_RECONSTRUCTION'
  | '6_TEACHER_EXTENSION'
  | '7_AI_SCAFFOLDING';

export interface KnowledgeTerminologyEntry {
  term: string;
  definition: string;
}

export interface KnowledgeSourceEvidence {
  type: 'VERBATIM' | 'PARAPHRASE' | 'TABLE_DATA' | 'FIGURE_CAPTION';
  printedPage: string;
  pdfPage: string;
  excerpt: string;
}

export interface CurriculumKnowledgeItem {
  knowledgeId: string;
  sourceId: 'GDDP_HUE_06' | 'GDDP_HUE_07' | 'GDDP_HUE_08';
  gradeLevel: CurriculumGradeLevel;
  topic: string;
  lessonTitle: string;
  sectionTitle: string;
  printedPage: string;
  pdfPage: string;
  category: string;
  contentType: CurriculumContentType;
  contentSummary: string;
  keyFacts: string[];
  historicalFigures: string[];
  historicalEvents: string[];
  geographicalLocations: string[];
  terminology: KnowledgeTerminologyEntry[];
  learningObjectives: string[];
  suggestedActivities: string[];
  relatedStationIds: string[];
  relatedMissionIds: string[];
  sourceEvidence: KnowledgeSourceEvidence[];
  reviewStatus: CurriculumReviewStatus;
  sourceVerified: boolean;
  teacherApproved: boolean;
  reviewNotes?: string;
  version: string;
}

export interface SourceCitationRecord {
  knowledgeId: string;
  sourceId: string;
  documentTitle: string;
  gradeLevel: CurriculumGradeLevel;
  topic: string;
  lessonTitle: string;
  printedPage: string;
  pdfPage: string;
  excerpt: string;
  reviewStatus: CurriculumReviewStatus;
  teacherApproved: boolean;
  version: string;
}

export interface MissionCurriculumMapping {
  missionId: string;
  stationId: string;
  title: string;
  gradeLevels: CurriculumGradeLevel[];
  requiredGrades: CurriculumGradeLevel[];
  optionalGrades: CurriculumGradeLevel[];
  prerequisite: string | null;
  completionRule: string;
  linkedKnowledgeIds: string[];
  primarySourceId: string;
  printedPage: string;
  pdfPage: string;
  reviewStatus: CurriculumReviewStatus;
  gradedOfficial: boolean;
}

export interface GradeLearningResolution {
  studentGrade: CurriculumGradeLevel | null;
  mode: 'CORE_REQUIRED' | 'EXTENDED_EXPLORATION' | 'ALL_GRADES';
  badgeLabel: string;
  countsTowardCoreScore: boolean;
  explanation: string;
}

export interface GroundedKnowledgeHit {
  item: CurriculumKnowledgeItem;
  documentTitle: string;
  score: number;
  matchedTerms: string[];
}

export const GRADE_LABELS: Record<CurriculumGradeLevel, string> = {
  GRADE_6: 'Lớp 6',
  GRADE_7: 'Lớp 7',
  GRADE_8: 'Lớp 8',
};

export const EXACT_UNVERIFIED_FALLBACK_MESSAGE =
  'Thông tin này chưa có trong kho học liệu đã được kiểm chứng. Em có thể hỏi giáo viên để tìm hiểu thêm.';