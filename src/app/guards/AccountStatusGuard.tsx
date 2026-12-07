import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { UserRole } from '../../domain/types/enums';
import { useSessionStore } from '../../stores/sessionStore';

export interface AccountStatusGuardProps {
  children: ReactNode;
}

/**
 * Blocks PENDING_VERIFICATION, SUSPENDED, and REJECTED accounts from accessing
 * protected Student or Teacher routes even when entered directly via URL.
 */
export function AccountStatusGuard({ children }: AccountStatusGuardProps) {
  const accountStatus = useSessionStore((s) => s.accountStatus);
  const role = useSessionStore((s) => s.role);
  const location = useLocation();

  if (accountStatus === 'PENDING_VERIFICATION') {
    const roleParam = role === UserRole.TEACHER ? 'teacher' : 'student';
    return (
      <Navigate
        to={`${ROUTES.AUTH}?role=${roleParam}&status=pending`}
        replace
        state={{ from: location.pathname, reason: 'PENDING_VERIFICATION' }}
      />
    );
  }

  if (accountStatus === 'SUSPENDED' || accountStatus === 'REJECTED') {
    return (
      <Navigate
        to={ROUTES.ERROR_FORBIDDEN}
        replace
        state={{
          attemptedPath: location.pathname,
          reason: accountStatus,
        }}
      />
    );
  }

  return <>{children}</>;
}
