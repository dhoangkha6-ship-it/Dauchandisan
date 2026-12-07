import { PassportStatus } from '../../../domain/types/enums';
import { hydrateCharacterStoreFromServer } from '../../character/services/character.service';
import { useCharacterStore } from '../../../stores/characterStore';
import { useInventoryStore } from '../../../stores/inventoryStore';
import { useJourneyStore } from '../../../stores/journeyStore';
import { usePassportStore } from '../../../stores/passportStore';
import { useSessionStore } from '../../../stores/sessionStore';
import type {
  AuthBackendStatus,
  AuthOperationResult,
  AuthServiceAdapter,
  LoginInput,
  OwnerBootstrapInput,
  StudentRegisterInput,
  TeacherRegisterInput,
} from '../types/auth.types';
import {
  resolvePostAuthRedirect,
  validateLoginInput,
  validateOwnerBootstrapInput,
  validateStudentRegisterInput,
  validateTeacherRegisterInput,
} from '../validation/auth.validation';
import { ApiAuthAdapter } from './apiAuth.adapter';

/**
 * Single unified Authentication Service shared across Student, Teacher, and Super Admin flows.
 * Communicates strictly with the server-side authentication backend and synchronizes
 * strictly in-memory session state (never storing passwords or tokens in localStorage).
 */
export class AuthService {
  private adapter: AuthServiceAdapter;

  constructor(adapter: AuthServiceAdapter = new ApiAuthAdapter()) {
    this.adapter = adapter;
  }

  public get backendMode(): AuthServiceAdapter['mode'] {
    return this.adapter.mode;
  }

  public async getStatus(): Promise<AuthBackendStatus> {
    return this.adapter.getStatus();
  }

  public async login(
    input: LoginInput,
    requestedReturnPath?: string | null,
  ): Promise<AuthOperationResult> {
    const errors = validateLoginInput(input);
    const firstError = Object.values(errors)[0];
    if (firstError) {
      return { ok: false, status: 'ERROR', message: firstError };
    }

    const result = await this.adapter.signIn(input);
    return this.applyAuthResult(result, requestedReturnPath);
  }

  public async registerStudent(input: StudentRegisterInput): Promise<AuthOperationResult> {
    const errors = validateStudentRegisterInput(input);
    const firstError = Object.values(errors)[0];
    if (firstError) {
      return { ok: false, status: 'ERROR', message: firstError };
    }
    const result = await this.adapter.signUpStudent(input);
    return this.applyAuthResult(result, null);
  }

  public async registerTeacher(input: TeacherRegisterInput): Promise<AuthOperationResult> {
    const errors = validateTeacherRegisterInput(input);
    const firstError = Object.values(errors)[0];
    if (firstError) {
      return { ok: false, status: 'ERROR', message: firstError };
    }
    // Teacher registrations stay PENDING_VERIFICATION without activating a session
    return this.adapter.signUpTeacher(input);
  }

  public async bootstrapSuperAdmin(input: OwnerBootstrapInput): Promise<AuthOperationResult> {
    const errors = validateOwnerBootstrapInput(input);
    const firstError = Object.values(errors)[0];
    if (firstError) {
      return { ok: false, status: 'ERROR', message: firstError };
    }
    const result = await this.adapter.bootstrapSuperAdmin(input);
    return this.applyAuthResult(result, null);
  }

  public async verifyCurrentSession(): Promise<boolean> {
    const token = useSessionStore.getState().accessToken;
    if (!token) return false;
    const result = await this.adapter.getCurrentSession(token);
    if (!result.ok || !result.session || !result.user) {
      this.clearAllClientState();
      return false;
    }
    this.applyAuthResult(result, null);
    return true;
  }

  public async sendHeartbeat(route?: string): Promise<boolean> {
    const token = useSessionStore.getState().accessToken;
    if (!token) return false;
    const ok = await this.adapter.sendHeartbeat(token, route);
    if (!ok) {
      this.clearAllClientState();
    }
    return ok;
  }

  public async requestPasswordReset(identifier: string): Promise<AuthOperationResult> {
    if (!identifier.trim()) {
      return {
        ok: false,
        status: 'ERROR',
        message: 'Vui lòng nhập tên tài khoản hoặc email để yêu cầu khôi phục mật khẩu.',
      };
    }
    return this.adapter.requestPasswordReset(identifier.trim());
  }

  public async logout(): Promise<void> {
    const token = useSessionStore.getState().accessToken;
    await this.adapter.signOut(token);
    this.clearAllClientState();
  }

  private clearAllClientState(): void {
    useSessionStore.getState().clearSession();
    useCharacterStore.getState().resetCharacter();
    usePassportStore.getState().resetPassport();
    useInventoryStore.getState().resetInventory();
    useJourneyStore.getState().resetJourney();
  }

  private applyAuthResult(
    result: AuthOperationResult,
    requestedReturnPath?: string | null,
  ): AuthOperationResult {
    if (!result.ok || !result.session || !result.user || !result.accessToken) {
      return result;
    }

    useSessionStore.getState().setSession({
      authStatus: result.session.authenticationStatus,
      userId: result.user.id,
      displayName: result.user.displayName,
      loginIdentifier: result.user.loginIdentifier,
      role: result.session.verifiedRole,
      accountStatus: result.session.accountStatus,
      expiresAt: result.session.expiresAt,
      accessToken: result.accessToken,
      isDevelopmentSession: false,
    });

    if (result.studentProfile) {
      const charStore = useCharacterStore.getState();
      const passportStore = usePassportStore.getState();
      const journeyStore = useJourneyStore.getState();

      charStore.resetCharacter();
      passportStore.resetPassport();
      journeyStore.resetJourney();

      if (result.studentCharacter) {
        hydrateCharacterStoreFromServer(result.studentCharacter);
      } else if (result.studentProfile.characterCreated) {
        charStore.setCharacterDraft({
          characterId: `CHAR-${result.user.id}`,
          displayName: result.user.displayName,
          isInitialized: true,
        });
      }

      if (result.studentProfile.passportReceived) {
        passportStore.issuePrimaryPassport(
          result.studentProfile.passportId ?? `PASSPORT-${result.user.id}`,
          result.studentProfile.explorerCode ?? null,
          result.studentProfile.passportIssuedAt ?? null,
        );
        if (result.studentProfile.worldMapUnlocked) {
          passportStore.setWorldMapUnlocked(true);
        }
      } else if (passportStore.passportStatus !== PassportStatus.NOT_ISSUED) {
        passportStore.resetPassport();
      }

      if (result.studentProfile.lastVisitedRoute) {
        journeyStore.recordVisitedRoute(result.studentProfile.lastVisitedRoute);
      }
    }

    const redirectTo = resolvePostAuthRedirect({
      verifiedRole: result.session.verifiedRole,
      studentProfile: result.studentProfile,
      teacherProfile: result.teacherProfile,
      requestedReturnPath,
    });

    return { ...result, redirectTo };
  }
}

export const authService = new AuthService();
