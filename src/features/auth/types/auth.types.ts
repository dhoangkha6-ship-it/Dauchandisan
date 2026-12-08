import type { UserRole } from '../../../domain/types/enums';
import type { AccountStatus, SessionAuthStatus } from '../../../stores/sessionStore';

export type AuthPortalRole = 'student' | 'teacher';
export type AuthTabMode = 'login' | 'register';
export type AuthPageMode = 'standard' | 'admin';

export type AuthUiStatus =
  | 'IDLE'
  | 'VALIDATING'
  | 'SUBMITTING'
  | 'SUCCESS'
  | 'ERROR'
  | 'PENDING_VERIFICATION'
  | 'SESSION_EXPIRED'
  | 'SERVICE_UNAVAILABLE';

export interface AuthBackendStatus {
  backendConnected: boolean;
  superAdminInitialized: boolean;
  bootstrapLocked: boolean;
  bootstrapTokenRequired: boolean;
  settings: {
    recentActivityMinutes: number;
    heartbeatSeconds: number;
  };
}

export interface AuthUserModel {
  id: string;
  displayName: string;
  loginIdentifier: string;
  email?: string | null;
  role: UserRole;
  accountStatus: AccountStatus;
  organization?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionModel {
  authenticationStatus: SessionAuthStatus;
  userId: string;
  verifiedRole: UserRole;
  accountStatus: AccountStatus;
  expiresAt: string | null;
}

export interface StudentProfileSnapshot {
  userId: string;
  characterCreated: boolean;
  schoolIntroCompleted: boolean;
  passportReceived: boolean;
  passportId?: string | null;
  explorerCode?: string | null;
  passportIssuedAt?: string | null;
  libraryIntroCompleted?: boolean;
  worldMapUnlocked?: boolean;
  lastVisitedRoute: string | null;
  activeJourneyId: string | null;
}

export interface TeacherProfileSnapshot {
  userId: string;
  verificationStatus: AccountStatus;
  organization: string;
  authorizedClassIds: string[];
}

export interface LoginInput {
  portalRole: AuthPortalRole;
  portalMode?: AuthPageMode;
  identifier: string;
  password: string;
  sessionAccessCode?: string;
}

export interface StudentRegisterInput {
  displayName: string;
  identifier: string;
  password: string;
  confirmPassword: string;
  classCode?: string;
  accessCode?: string;
}

export interface TeacherRegisterInput {
  fullName: string;
  workEmail: string;
  organization: string;
  password: string;
  confirmPassword: string;
  inviteCode?: string;
  accessCode?: string;
}

export interface OwnerBootstrapInput {
  email: string;
  displayName?: string;
  password: string;
  confirmPassword: string;
  bootstrapToken?: string;
}

export type ValidationErrors<T extends string = string> = Partial<Record<T, string>>;

export interface AuthOperationResult {
  ok: boolean;
  status: AuthUiStatus;
  code?: string;
  requiresActivation?: boolean;
  message: string;
  user?: AuthUserModel;
  session?: AuthSessionModel;
  accessToken?: string;
  studentProfile?: StudentProfileSnapshot;
  studentCharacter?: {
    id: string;
    userId: string;
    displayName: string;
    baseCharacterId: 'student_boy_default' | 'student_girl_default';
    gender: 'MALE' | 'FEMALE';
    skinToneId: 'skin_natural' | 'skin_warm' | 'skin_bright';
    hairStyleId: 'hair_default';
    hairColorId: 'hair_chestnut' | 'hair_dark_espresso' | 'hair_warm_amber';
    faceId: 'face_cheerful' | 'face_curious' | 'face_determined';
    outfitId: 'uniform_default';
    accessoryIds: string[];
    animationProfileId: 'student_idle_v1';
    version: number;
    createdAt: string;
    updatedAt: string;
  } | null;
  teacherProfile?: TeacherProfileSnapshot;
  redirectTo?: string;
}

export interface AuthServiceAdapter {
  readonly mode: 'BACKEND_CONNECTED' | 'BACKEND_PENDING';
  getStatus(): Promise<AuthBackendStatus>;
  signIn(input: LoginInput): Promise<AuthOperationResult>;
  signUpStudent(input: StudentRegisterInput): Promise<AuthOperationResult>;
  signUpTeacher(input: TeacherRegisterInput): Promise<AuthOperationResult>;
  bootstrapSuperAdmin(input: OwnerBootstrapInput): Promise<AuthOperationResult>;
  getCurrentSession(accessToken: string): Promise<AuthOperationResult>;
  sendHeartbeat(accessToken: string, route?: string): Promise<boolean>;
  requestPasswordReset(identifier: string): Promise<AuthOperationResult>;
  signOut(accessToken: string | null): Promise<void>;
}
