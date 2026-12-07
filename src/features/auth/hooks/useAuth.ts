import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import { useSessionStore } from '../../../stores/sessionStore';
import { authService } from '../services/auth.service';

export function useAuth() {
  const navigate = useNavigate();
  const authStatus = useSessionStore((s) => s.authStatus);
  const userId = useSessionStore((s) => s.userId);
  const displayName = useSessionStore((s) => s.displayName);
  const role = useSessionStore((s) => s.role);
  const accountStatus = useSessionStore((s) => s.accountStatus);
  const isDevelopmentSession = useSessionStore((s) => s.isDevelopmentSession);

  const signOut = useCallback(async () => {
    const wasAdmin = role === 'SUPER_ADMIN';
    await authService.logout();
    navigate(wasAdmin ? ROUTES.ADMIN_LOGIN : ROUTES.AUTH, { replace: true });
  }, [navigate, role]);

  return {
    authStatus,
    userId,
    displayName,
    role,
    accountStatus,
    isDevelopmentSession,
    isAuthenticated: authStatus !== 'UNAUTHENTICATED',
    backendMode: authService.backendMode,
    signOut,
  };
}
