import type {
  HeritageStatus,
  JourneyMode,
  LearningStageId,
  PassportStatus,
  UserRole,
} from '../types/enums';
import type {
  AssessmentEntity,
  AssignmentEntity,
  CharacterEntity,
  ClassEntity,
  HeritageEntity,
  InventoryItemEntity,
  MissionEntity,
  ProgressEntity,
  StampEntity,
  UserEntity,
  UserInventoryEntity,
  UserStampEntity,
} from './databaseEntities';
import type {
  HeritageModule,
  LearningStageConfig,
  MissionAttempt,
  MissionConfig,
  MissionResult,
} from './learningEngine';

/**
 * Unified Priority-2 Domain Model Barrel (14 Core Domain Contracts).
 * Single Source of Truth across Presentation, Application, Data, and Service layers.
 */

export type UserModel = UserEntity;

export interface RoleModel {
  role: UserRole;
  displayName: string;
  canAccessStudentPortal: boolean;
  canAccessTeacherPortal: boolean;
  canApproveHeritagePublication: boolean;
}

export type CharacterModel = CharacterEntity;
export type HeritageModel = HeritageModule;
export type HeritageRecordModel = HeritageEntity;
export type LearningStageModel = LearningStageConfig;
export type MissionModel = MissionConfig;
export type MissionRecordModel = MissionEntity;

export interface JourneyModel {
  userId: string;
  regionId: string;
  heritageId: string;
  mode: JourneyMode;
  assignmentId: string | null;
  heritageStatus: HeritageStatus;
  currentStageId: LearningStageId | null;
  completedStages: LearningStageId[];
  lastVisitedRoute: string | null;
}

export type ProgressModel = ProgressEntity;

export interface PassportModel {
  passportId: string | null;
  userId: string;
  status: PassportStatus;
  earnedStamps: UserStampEntity[];
  completedHeritageIds: string[];
}

export type StampModel = StampEntity;

export interface InventoryModel {
  userId: string;
  ownedItems: UserInventoryEntity[];
  catalogItems?: InventoryItemEntity[];
  equippedOutfitId: string | null;
  equippedAccessoryIds: string[];
}

export type ClassroomModel = ClassEntity;
export type AssignmentModel = AssignmentEntity;
export type AssessmentModel = AssessmentEntity;

export type { MissionAttempt, MissionResult };
export * from './databaseEntities';
export * from './learningEngine';
