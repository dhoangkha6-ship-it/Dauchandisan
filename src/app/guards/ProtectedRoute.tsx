import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useSessionStore } from '../../stores/sessionStore';

export interface ProtectedRouteProps {
  children: ReactNode;
}

/**
 * Verifies an active, non-expired session exists before rendering protected layouts.
 * Note: Without backend (PHASE 03 UI-only), only Development Mode sessions satisfy this check;
 * production server-side session verification will be connected in PHASE 14.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const authStatus = useSessionStore((s) => s.authStatus);
  const accessToken = useSessionStore((s) => s.accessToken);
  const sessionHydrated = useSessionStore((s) => s.sessionHydrated);
  const isSessionExpired = useSessionStore((s) => s.isSessionExpired);
  const clearSession = useSessionStore((s) => s.clearSession);
  const location = useLocation();

  const isAdminAttempt = location.pathname.startsWith('/admin');
  const loginTarget = isAdminAttempt ? ROUTES.ADMIN_LOGIN : ROUTES.AUTH;

  if (!sessionHydrated && authStatus === 'UNAUTHENTICATED') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f6eedb] px-4">
        <p className="font-display text-sm font-extrabold text-[#4c280b]">
          Đang khôi phục phiên làm việc...
        </p>
      </div>
    );
  }

  if (authStatus === 'UNAUTHENTICATED' || !accessToken) {
    return (
      <Navigate
        to={loginTarget}
        replace
        state={{ from: location.pathname, reason: 'AUTH_REQUIRED' }}
      />
    );
  }

  if (isSessionExpired()) {
    clearSession();
    return (
      <Navigate
        to={`${loginTarget}?reason=session_expired`}
        replace
        state={{ from: location.pathname, reason: 'SESSION_EXPIRED' }}
      />
    );
  }

  return <>{children}</>;
}
