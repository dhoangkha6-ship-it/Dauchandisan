export { UnifiedAuthPage } from './pages/UnifiedAuthPage';
export { RoleSelectionPage } from './pages/RoleSelectionPage';
export { LoginPage } from './pages/LoginPage';
export { RegisterPage } from './pages/RegisterPage';
export { SessionProvider } from './components/SessionProvider';
export { useAuth } from './hooks/useAuth';
export { authService, AuthService } from './services/auth.service';
export { ApiAuthAdapter } from './services/apiAuth.adapter';
export { AUTH_CONFIG, parseAuthPortalRole } from './config/auth.config';
export {
  validateLoginInput,
  validateStudentRegisterInput,
  validateTeacherRegisterInput,
  validateOwnerBootstrapInput,
  sanitizeReturnPath,
  resolvePostAuthRedirect,
} from './validation/auth.validation';
export type {
  AuthBackendStatus,
  AuthPageMode,
  AuthPortalRole,
  AuthTabMode,
  AuthUiStatus,
  AuthOperationResult,
  AuthSessionModel,
  AuthUserModel,
  LoginInput,
  OwnerBootstrapInput,
  StudentRegisterInput,
  TeacherRegisterInput,
} from './types/auth.types';
