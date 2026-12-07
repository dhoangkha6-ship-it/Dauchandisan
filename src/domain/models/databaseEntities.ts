import type {
  AssetCategory,
  CharacterGender,
  ContentPublishStatus,
  ContentReviewStatus,
  HeritageStatus,
  JourneyMode,
  LearningStageId,
  MissionStatus,
  MissionType,
  TimestampedEntity,
  UserRole,
} from '../types/enums';

/** 1. users */
export interface UserEntity extends TimestampedEntity {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  schoolName: string | null;
  isActive: boolean;
}

/** 2. characters */
export interface CharacterEntity extends TimestampedEntity {
  id: string;
  userId: string;
  displayName: string;
  gender: CharacterGender;
  appearanceConfig: Record<string, string>;
  equippedOutfitId: string | null;
  equippedAccessoryIds: string[];
}

/** 3. classes */
export interface ClassEntity extends TimestampedEntity {
  id: string;
  teacherId: string;
  name: string;
  gradeLevel: number;
  academicYear: string;
  joinCode: string;
  isArchived: boolean;
}

/** 4. class_members */
export interface ClassMemberEntity extends TimestampedEntity {
  id: string;
  classId: string;
  studentId: string;
  joinedAt: string;
  membershipStatus: 'active' | 'removed';
}

/** 5. regions */
export interface RegionEntity extends TimestampedEntity {
  id: string;
  code: string;
  name: string;
  mapAssetPath: string | null;
  isUnlocked: boolean;
  displayOrder: number;
  publishStatus: ContentPublishStatus;
}

/** 6. heritages */
export interface HeritageEntity extends TimestampedEntity {
  id: string;
  regionId: string;
  name: string;
  journeyTitle: string;
  mapOrder: number;
  targetGrades: number[];
  learningObjectives: string[];
  completionPolicyJson: string;
  rewardStampId: string;
  publishStatus: ContentPublishStatus;
  reviewStatus: ContentReviewStatus;
  createdBy: string | null;
}

/** 7. resources */
export interface ResourceEntity extends TimestampedEntity {
  id: string;
  heritageId: string;
  stageId: LearningStageId | null;
  title: string;
  category: AssetCategory | 'document' | 'citation';
  assetPath: string | null;
  sourceCitation: string | null;
  publishStatus: ContentPublishStatus;
  reviewStatus: ContentReviewStatus;
}

/** 8. missions */
export interface MissionEntity extends TimestampedEntity {
  id: string;
  heritageId: string;
  stageId: LearningStageId;
  orderIndex: number;
  title: string;
  missionType: MissionType;
  configJson: string;
  requiresTeacherReview: boolean;
  passingScore: number | null;
  publishStatus: ContentPublishStatus;
  reviewStatus: ContentReviewStatus;
}

/** 9. assignments */
export interface AssignmentEntity extends TimestampedEntity {
  id: string;
  classId: string;
  teacherId: string;
  title: string;
  heritageIds: string[];
  requiredMissionIds: string[];
  dueAt: string | null;
  publishStatus: ContentPublishStatus;
}

/** 10. mission_attempts */
export interface MissionAttemptEntity extends TimestampedEntity {
  id: string;
  userId: string;
  missionId: string;
  heritageId: string;
  assignmentId: string | null;
  journeyMode: JourneyMode;
  attemptNumber: number;
  status: MissionStatus;
  responseJson: string;
  autoScore: number | null;
  submittedAt: string | null;
}

/** 11. progress */
export interface ProgressEntity extends TimestampedEntity {
  id: string;
  userId: string;
  heritageId: string;
  missionId: string | null;
  assignmentId: string | null;
  journeyMode: JourneyMode;
  heritageStatus: HeritageStatus;
  currentStageId: LearningStageId | null;
  completedStageIds: LearningStageId[];
  lastVisitedRoute: string | null;
}

/** 12. stamps */
export interface StampEntity extends TimestampedEntity {
  id: string;
  heritageId: string;
  name: string;
  assetPath: string | null;
  publishStatus: ContentPublishStatus;
}

/** 13. user_stamps (Unique constraint on [userId, stampId] & [userId, heritageId]) */
export interface UserStampEntity extends TimestampedEntity {
  id: string;
  userId: string;
  stampId: string;
  heritageId: string;
  journeyMode: JourneyMode;
  assignmentId: string | null;
  awardedAt: string;
}

/** 14. inventory_items */
export interface InventoryItemEntity extends TimestampedEntity {
  id: string;
  code: string;
  name: string;
  itemType: 'outfit' | 'accessory' | 'collectible' | 'badge';
  assetPath: string | null;
  publishStatus: ContentPublishStatus;
}

/** 15. user_inventory */
export interface UserInventoryEntity extends TimestampedEntity {
  id: string;
  userId: string;
  itemId: string;
  isEquipped: boolean;
  acquiredAt: string;
}

/** 16. journals */
export interface JournalEntity extends TimestampedEntity {
  id: string;
  userId: string;
  heritageId: string | null;
  assignmentId: string | null;
  title: string;
  content: string;
  isSubmittedToTeacher: boolean;
}

/** 17. assessments */
export interface AssessmentEntity extends TimestampedEntity {
  id: string;
  attemptId: string;
  studentId: string;
  teacherId: string;
  assignmentId: string | null;
  score: number | null;
  rubricScoresJson: string | null;
  decision: 'APPROVED' | 'NEEDS_REVISION';
  feedback: string;
  evaluatedAt: string;
}

/** 18. teacher_verifications */
export interface TeacherVerificationEntity extends TimestampedEntity {
  id: string;
  userId: string;
  workEmail: string;
  organization: string;
  inviteCode: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
}

/** 19. sessions */
export interface SessionEntity {
  id: string;
  userId: string;
  role: UserRole;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

/** 20. login_events */
export interface LoginEventEntity {
  id: string;
  userId: string | null;
  identifier: string;
  role: UserRole | null;
  eventType:
    | 'LOGIN_SUCCESS'
    | 'LOGIN_FAILED'
    | 'LOGOUT'
    | 'SESSION_EXPIRED'
    | 'ACCOUNT_CREATED'
    | 'ACCOUNT_APPROVED'
    | 'ACCOUNT_SUSPENDED'
    | 'ACCOUNT_REACTIVATED'
    | 'ACCOUNT_REJECTED'
    | 'PASSWORD_RESET_REQUESTED';
  ipAddress: string | null;
  userAgent: string | null;
  errorCode: string | null;
  createdAt: string;
}

/** 21. user_activity */
export interface UserActivityEntity {
  userId: string;
  lastLoginAt: string | null;
  lastSeenAt: string | null;
  lastRoute: string | null;
  updatedAt: string;
}

/** 22. admin_audit_logs */
export interface AdminAuditLogEntity {
  id: string;
  actorUserId: string;
  actorDisplayName: string;
  actionType: string;
  targetUserId: string | null;
  targetIdentifier: string | null;
  summary: string;
  details: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

/** 23. system_settings */
export interface SystemSettingEntity {
  key: string;
  value: string;
  updatedBy: string | null;
  updatedAt: string;
}

