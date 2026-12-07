import { Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';

/**
 * Compatibility redirect from legacy /login to the dedicated role selection or role-locked auth route.
 */
export function LoginPage() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const role = params.get('role');
  if (role === 'student') {
    return <Navigate to={ROUTES.AUTH_STUDENT} replace state={location.state} />;
  }
  if (role === 'teacher') {
    return <Navigate to={ROUTES.AUTH_TEACHER} replace state={location.state} />;
  }
  return <Navigate to={`${ROUTES.AUTH}${location.search}`} replace state={location.state} />;
}
