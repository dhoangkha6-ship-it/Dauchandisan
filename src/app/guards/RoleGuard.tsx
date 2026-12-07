import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import type { UserRole } from '../../domain/types/enums';
import { canAccessRoleScope } from '../../domain/policies/journeyPolicies';
import { useSessionStore } from '../../stores/sessionStore';

export interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

/**
 * Enforces Role-Based Access Control (RBAC) on client route groups.
 * Redirects unauthorized roles to /error/403 instead of silently changing layout.
 */
export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const role = useSessionStore((s) => s.role);
  const location = useLocation();

  if (!canAccessRoleScope(role, allowedRoles)) {
    return (
      <Navigate
        to={ROUTES.ERROR_FORBIDDEN}
        replace
        state={{
          attemptedPath: location.pathname,
          currentRole: role,
          allowedRoles,
        }}
      />
    );
  }

  return <>{children}</>;
}
