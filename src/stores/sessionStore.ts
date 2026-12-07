import { create } from 'zustand';
import { UserRole } from '../domain/types/enums';

export type SessionAuthStatus = 'UNAUTHENTICATED' | 'DEV_SESSION' | 'AUTHENTICATED';

export type AccountStatus = 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED' | 'REJECTED';

export interface SessionPayload {
  authStatus: SessionAuthStatus;
  userId: string;
  displayName: string;
  loginIdentifier: string;
  role: UserRole;
  accountStatus: AccountStatus;
  expiresAt: string | null;
  accessToken: string | null;
  isDevelopmentSession?: boolean;
}

export interface SessionState {
  authStatus: SessionAuthStatus;
  userId: string | null;
  displayName: string | null;
  loginIdentifier: string | null;
  role: UserRole | null;
  accountStatus: AccountStatus | null;
  expiresAt: string | null;
  /** Strictly in-memory opaque session token (NEVER persisted to localStorage or sessionStorage). */
  accessToken: string | null;
  isDevelopmentSession: boolean;
  /** True once initial server HttpOnly cookie check (/api/auth/me) has completed. */
  sessionHydrated: boolean;

  setSession: (payload: SessionPayload) => void;
  setSessionHydrated: (hydrated: boolean) => void;
  isSessionExpired: (nowMs?: number) => boolean;
  clearSession: () => void;
}

const INITIAL_SESSION = {
  authStatus: 'UNAUTHENTICATED' as SessionAuthStatus,
  userId: null as string | null,
  displayName: null as string | null,
  loginIdentifier: null as string | null,
  role: null as UserRole | null,
  accountStatus: null as AccountStatus | null,
  expiresAt: null as string | null,
  accessToken: null as string | null,
  isDevelopmentSession: false,
};

/**
 * In-memory session store.
 * Security policy (PHASE 03.2):
 * - NEVER stores passwords, session tokens, or trusted user roles in localStorage/sessionStorage.
 * - Server remains the sole source of truth for authentication and RBAC (restored via HttpOnly cookie).
 */
export const useSessionStore = create<SessionState>()((set, get) => ({
  ...INITIAL_SESSION,
  sessionHydrated: false,

  setSession: (payload) => {
    set({
      authStatus: payload.authStatus,
      userId: payload.userId,
      displayName: payload.displayName,
      loginIdentifier: payload.loginIdentifier,
      role: payload.role,
      accountStatus: payload.accountStatus,
      expiresAt: payload.expiresAt,
      accessToken: payload.accessToken,
      isDevelopmentSession: Boolean(payload.isDevelopmentSession),
      sessionHydrated: true,
    });
  },

  setSessionHydrated: (hydrated) => set({ sessionHydrated: hydrated }),

  isSessionExpired: (nowMs = Date.now()) => {
    const exp = get().expiresAt;
    if (!exp) return false;
    const parsed = Date.parse(exp);
    if (Number.isNaN(parsed)) return true;
    return parsed <= nowMs;
  },

  clearSession: () => set({ ...INITIAL_SESSION, sessionHydrated: true }),
}));
