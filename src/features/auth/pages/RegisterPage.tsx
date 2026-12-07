import { Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';

/**
 * Compatibility redirect from legacy /register to role-locked auth register tab or role selection.
 */
export function RegisterPage() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const role = params.get('role');
  if (role === 'student') {
    return <Navigate to={`${ROUTES.AUTH_STUDENT}?tab=register`} replace state={location.state} />;
  }
  if (role === 'teacher') {
    return <Navigate to={`${ROUTES.AUTH_TEACHER}?tab=register`} replace state={location.state} />;
  }
  params.set('tab', 'register');
  return <Navigate to={`${ROUTES.AUTH}?${params.toString()}`} replace state={location.state} />;
}
