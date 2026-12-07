import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { UserRole } from '../../../domain/types/enums';
import { usePassportStore } from '../../../stores/passportStore';
import { useSessionStore } from '../../../stores/sessionStore';
import { hydrateCharacterStoreFromServer } from '../../character/services/character.service';
import { authService } from '../services/auth.service';

export interface SessionProviderProps {
  children: ReactNode;
}

const HEARTBEAT_INTERVAL_MS = 60_000;

/**
 * Restores server-verified session from HttpOnly cookie on full page reload
 * (zero localStorage/sessionStorage secret storage) and sends periodic 60s activity heartbeats.
 */
export function SessionProvider({ children }: SessionProviderProps) {
  const authStatus = useSessionStore((s) => s.authStatus);
  const accessToken = useSessionStore((s) => s.accessToken);
  const sessionHydrated = useSessionStore((s) => s.sessionHydrated);
  const setSession = useSessionStore((s) => s.setSession);
  const setSessionHydrated = useSessionStore((s) => s.setSessionHydrated);
  const isSessionExpired = useSessionStore((s) => s.isSessionExpired);
  const clearSession = useSessionStore((s) => s.clearSession);
  const location = useLocation();

  // Initial server-verified HttpOnly cookie hydration on page load / F5 refresh
  useEffect(() => {
    if (sessionHydrated) return;
    if (authStatus === 'AUTHENTICATED' && accessToken) {
      setSessionHydrated(true);
      return;
    }

    let active = true;
    async function restoreSessionFromServer() {
      try {
        const res = await fetch('/api/auth/session', {
          method: 'GET',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        });
        if (!active) return;
        if (!res.ok) {
          setSessionHydrated(true);
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          authenticated?: boolean;
          user?: {
            id: string;
            displayName: string;
            loginIdentifier: string;
            role: string;
            accountStatus: 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED' | 'REJECTED';
          };
          session?: { expiresAt: string };
          accessToken?: string;
          studentProfile?: {
            passportReceived?: boolean;
            passportId?: string | null;
            explorerCode?: string | null;
            passportIssuedAt?: string | null;
            worldMapUnlocked?: boolean;
          };
          studentCharacter?: Parameters<typeof hydrateCharacterStoreFromServer>[0];
        };

        if (data.ok && data.user && data.accessToken) {
          const roleMap: Record<string, UserRole> = {
            STUDENT: UserRole.STUDENT,
            TEACHER: UserRole.TEACHER,
            SUPER_ADMIN: UserRole.SUPER_ADMIN,
          };
          const role = roleMap[data.user.role] ?? UserRole.STUDENT;
          setSession({
            authStatus: 'AUTHENTICATED',
            userId: data.user.id,
            displayName: data.user.displayName,
            loginIdentifier: data.user.loginIdentifier,
            role,
            accountStatus: data.user.accountStatus,
            expiresAt: data.session?.expiresAt ?? null,
            accessToken: data.accessToken,
            isDevelopmentSession: false,
          });
          if (data.studentCharacter) {
            hydrateCharacterStoreFromServer(data.studentCharacter);
          }
          if (data.studentProfile?.passportReceived) {
            const pStore = usePassportStore.getState();
            pStore.issuePrimaryPassport(
              data.studentProfile.passportId ?? `PASSPORT-${data.user.id}`,
              data.studentProfile.explorerCode ?? null,
              data.studentProfile.passportIssuedAt ?? null,
            );
            if (data.studentProfile.worldMapUnlocked) {
              pStore.setWorldMapUnlocked(true);
            }
          }
        } else {
          setSessionHydrated(true);
        }
      } catch {
        if (active) setSessionHydrated(true);
      }
    }

    void restoreSessionFromServer();
    return () => {
      active = false;
    };
  }, [accessToken, authStatus, sessionHydrated, setSession, setSessionHydrated]);

  useEffect(() => {
    if (authStatus !== 'UNAUTHENTICATED' && (!accessToken || isSessionExpired())) {
      clearSession();
    }
  }, [authStatus, accessToken, isSessionExpired, clearSession]);

  useEffect(() => {
    if (authStatus !== 'AUTHENTICATED' || !accessToken) {
      return;
    }

    let cancelled = false;

    const ping = () => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      void authService.sendHeartbeat(location.pathname);
    };

    const intervalId = window.setInterval(ping, HEARTBEAT_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        ping();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [authStatus, accessToken, location.pathname]);

  return <>{children}</>;
}
