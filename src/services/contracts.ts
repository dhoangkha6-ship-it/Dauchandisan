import type {
  AssessmentEntity,
  AssignmentEntity,
  ClassEntity,
  JournalEntity,
  ProgressEntity,
  UserEntity,
  UserInventoryEntity,
  UserStampEntity,
} from '../domain/models/databaseEntities';
import type {
  HeritageModule,
  MissionAttempt,
  MissionConfig,
  MissionResult,
} from '../domain/models/learningEngine';
import type { JourneyMode, UserRole } from '../domain/types/enums';

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthSession {
  user: UserEntity;
  accessTokenExpiresAt: string;
}

/** 1. Authentication Service Contract */
export interface IAuthenticationService {
  signIn(credentials: AuthCredentials): Promise<AuthSession>;
  register(payload: AuthCredentials & { displayName: string; requestedRole: UserRole }): Promise<AuthSession>;
  signOut(): Promise<void>;
  getCurrentSession(): Promise<AuthSession | null>;
}

/** 2. Heritage Service Contract */
export interface IHeritageService {
  listByRegion(regionId: string): Promise<HeritageModule[]>;
  getById(heritageId: string): Promise<HeritageModule | null>;
  saveDraft(module: HeritageModule): Promise<HeritageModule>;
}

/** 3. Mission Service Contract */
export interface IMissionService {
  listByHeritage(heritageId: string): Promise<MissionConfig[]>;
  getById(missionId: string): Promise<MissionConfig | null>;
  submitAttempt(attempt: Omit<MissionAttempt, 'id' | 'evaluatedAt'>): Promise<MissionResult>;
}

/** 4. Progress Service Contract */
export interface IProgressService {
  getStudentProgress(userId: string, mode?: JourneyMode): Promise<ProgressEntity[]>;
  saveCheckpoint(progress: ProgressEntity): Promise<ProgressEntity>;
}

/** 5. Reward Service Contract */
export interface IRewardService {
  listUserStamps(userId: string): Promise<UserStampEntity[]>;
  awardStampIfEligible(params: {
    userId: string;
    heritageId: string;
    stampId: string;
    journeyMode: JourneyMode;
    assignmentId: string | null;
  }): Promise<UserStampEntity>;
  listUserInventory(userId: string): Promise<UserInventoryEntity[]>;
}

/** 6. Classroom Service Contract */
export interface IClassroomService {
  listTeacherClasses(teacherId: string): Promise<ClassEntity[]>;
  createClass(payload: Omit<ClassEntity, 'id' | 'createdAt' | 'updatedAt'>): Promise<ClassEntity>;
  assignJourney(payload: Omit<AssignmentEntity, 'id' | 'createdAt' | 'updatedAt'>): Promise<AssignmentEntity>;
}

/** 7. Assessment Service Contract */
export interface IAssessmentService {
  listPendingReviews(teacherId: string): Promise<MissionAttempt[]>;
  submitTeacherAssessment(
    assessment: Omit<AssessmentEntity, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<AssessmentEntity>;
  listStudentJournals(studentId: string): Promise<JournalEntity[]>;
}

/** 8. Storage Service Contract */
export interface IStorageService {
  resolveAssetUrl(relativeAssetPath: string): string;
  uploadApprovedAsset(path: string, file: Blob): Promise<{ publicPath: string }>;
}

export class ServiceNotImplementedError extends Error {
  constructor(serviceName: string, methodName: string) {
    super(
      `[PHASE 01] ${serviceName}.${methodName} chưa được tích hợp backend (dự kiến PHASE 14).`,
    );
    this.name = 'ServiceNotImplementedError';
  }
}
