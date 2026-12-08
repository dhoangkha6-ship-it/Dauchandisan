import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Footprints,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { BrandIdentity } from '../../../components/brand/BrandIdentity';
import { Modal } from '../../../components/ui/Modal';
import { ROUTES } from '../../../constants/routes';
import { CharacterGender, UserRole } from '../../../domain/types/enums';
import scenicVietnamBackdrop from '../../../assets/images/vietnam_heritage_hero_v2_1796725436901.jpg';
import { CharacterRenderer } from '../../character/components/CharacterRenderer';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import { AUTH_CONFIG, parseAuthPortalRole } from '../config/auth.config';
import { authService } from '../services/auth.service';
import type {
  AuthBackendStatus,
  AuthPageMode,
  AuthPortalRole,
  AuthTabMode,
  ValidationErrors,
} from '../types/auth.types';
import {
  resolvePostAuthRedirect,
  validateLoginInput,
  validateOwnerBootstrapInput,
  validateStudentRegisterInput,
  validateTeacherRegisterInput,
} from '../validation/auth.validation';
import '../styles/auth.css';

export interface UnifiedAuthPageProps {
  mode?: AuthPageMode;
  initialTab?: AuthTabMode;
  lockedRole?: AuthPortalRole;
}

interface RouteLocationState {
  from?: string;
  reason?: string;
}

export function UnifiedAuthPage({
  mode = 'standard',
  initialTab,
  lockedRole,
}: UnifiedAuthPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const authStatus = useSessionStore((s) => s.authStatus);
  const currentRole = useSessionStore((s) => s.role);
  const currentAccountStatus = useSessionStore((s) => s.accountStatus);

  const locationState = (location.state as RouteLocationState | null) ?? null;
  const requestedReturnPath = locationState?.from ?? null;

  const queryTab = searchParams.get('tab') === 'register' ? 'register' : 'login';
  const parsedRole = parseAuthPortalRole(searchParams.get('role'));
  const queryStatus = searchParams.get('status');
  const queryReason = searchParams.get('reason');

  const [tab, setTab] = useState<AuthTabMode>(initialTab ?? queryTab);
  const [role, setRole] = useState<AuthPortalRole>(
    lockedRole ?? (parsedRole === 'teacher' ? 'teacher' : 'student'),
  );

  useEffect(() => {
    if (lockedRole) {
      setRole(lockedRole);
    }
  }, [lockedRole]);

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginSessionCode, setLoginSessionCode] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Student register state
  const [stuDisplayName, setStuDisplayName] = useState('');
  const [stuIdentifier, setStuIdentifier] = useState('');
  const [stuPassword, setStuPassword] = useState('');
  const [stuConfirmPassword, setStuConfirmPassword] = useState('');
  const [stuClassCode, setStuClassCode] = useState('');
  const [stuAccessCode, setStuAccessCode] = useState((searchParams.get('code') ?? '').trim().toUpperCase());
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Teacher register state
  const [tchFullName, setTchFullName] = useState('');
  const [tchWorkEmail, setTchWorkEmail] = useState('');
  const [tchOrganization, setTchOrganization] = useState('');
  const [tchPassword, setTchPassword] = useState('');
  const [tchConfirmPassword, setTchConfirmPassword] = useState('');
  const [tchInviteCode, setTchInviteCode] = useState((searchParams.get('code') ?? '').trim().toUpperCase());

  // Access Policy & live code validator state
  const [accessPolicy, setAccessPolicy] = useState<{
    registrationPolicy: 'ACCESS_CODE_REQUIRED' | 'ADMIN_ONLY' | 'CLOSED' | 'OPEN';
    loginMode: 'ONE_TIME_ACTIVATION' | 'SESSION_CODE_PER_LOGIN';
    teacherCodeRequired: boolean;
    teacherApprovalRequired: boolean;
  }>({
    registrationPolicy: 'OPEN',
    loginMode: 'ONE_TIME_ACTIVATION',
    teacherCodeRequired: false,
    teacherApprovalRequired: true,
  });
  const [codeCheckResult, setCodeCheckResult] = useState<{ valid: boolean; message: string } | null>(null);
  const [codeChecking, setCodeChecking] = useState(false);

  // Admin one-time owner bootstrap state (ONLY shown on /admin/login when superAdminInitialized === false)
  const [backendStatus, setBackendStatus] = useState<AuthBackendStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(mode === 'admin');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerDisplayName, setOwnerDisplayName] = useState('Quản trị viên Dấu chân di sản');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [ownerConfirmPassword, setOwnerConfirmPassword] = useState('');
  const [ownerBootstrapToken, setOwnerBootstrapToken] = useState('');
  const [showOwnerPassword, setShowOwnerPassword] = useState(false);

  // Shared submission & feedback state
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<{
    tone: 'error' | 'warning' | 'success' | 'info';
    text: string;
  } | null>(() => {
    if (queryReason === 'session_expired') {
      return { tone: 'warning', text: AUTH_CONFIG.messages.sessionExpired };
    }
    if (queryStatus === 'pending') {
      return {
        tone: 'warning',
        text: 'Tài khoản giáo viên đang chờ quản trị viên xác nhận trước khi kích hoạt quyền truy cập.',
      };
    }
    return null;
  });

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [forgotMessage, setForgotMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  // Already-authenticated redirect (prevents unnecessary login loop)
  useEffect(() => {
    if (authStatus === 'AUTHENTICATED' && currentRole && currentAccountStatus === 'ACTIVE') {
      if (mode === 'admin' && currentRole === UserRole.SUPER_ADMIN) {
        navigate(ROUTES.ADMIN_DASHBOARD, { replace: true });
      } else if (mode === 'standard') {
        const dest = resolvePostAuthRedirect({
          verifiedRole: currentRole,
          requestedReturnPath,
        });
        navigate(dest, { replace: true });
      }
    }
  }, [authStatus, currentRole, currentAccountStatus, mode, navigate, requestedReturnPath]);

  // Fetch access policy on standard auth pages
  useEffect(() => {
    if (mode !== 'standard') return;
    let active = true;
    fetch('/api/auth/access-policy', { headers: { Accept: 'application/json' } })
      .then((r) => r.json())
      .then((data: { ok?: boolean; policy?: typeof accessPolicy }) => {
        if (active && data.ok && data.policy) {
          setAccessPolicy(data.policy);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [mode]);

  const handleValidateCode = async (rawCode: string, targetRole: 'STUDENT' | 'TEACHER') => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) {
      setCodeCheckResult({ valid: false, message: 'Vui lòng nhập mã truy cập trước khi kiểm tra.' });
      return;
    }
    setCodeChecking(true);
    setCodeCheckResult(null);
    try {
      const resp = await fetch('/api/auth/validate-access-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          accessCode: clean,
          role: targetRole,
          email: (targetRole === 'TEACHER' ? tchWorkEmail : stuIdentifier).trim() || undefined,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { valid?: boolean; message?: string };
      setCodeCheckResult({
        valid: Boolean(data.valid),
        message: data.message || (data.valid ? 'Mã truy cập hợp lệ!' : 'Mã truy cập không hợp lệ.'),
      });
    } catch {
      setCodeCheckResult({ valid: false, message: 'Không thể kiểm tra mã lúc này.' });
    } finally {
      setCodeChecking(false);
    }
  };

  // Fetch backend status on admin login to determine whether one-time owner bootstrap is needed
  useEffect(() => {
    if (mode !== 'admin') return;
    let active = true;
    setStatusLoading(true);
    authService.getStatus().then((st) => {
      if (!active) return;
      setBackendStatus(st);
      setStatusLoading(false);
    });
    return () => {
      active = false;
    };
  }, [mode]);

  const handleTabChange = (nextTab: AuthTabMode) => {
    if (submitting) return;
    setTab(nextTab);
    setFieldErrors({});
    setBanner(null);
    if (mode === 'standard') {
      const nextParams = new URLSearchParams(searchParams);
      if (nextTab === 'register') {
        nextParams.set('tab', 'register');
      } else {
        nextParams.delete('tab');
      }
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleRoleChange = (nextRole: AuthPortalRole) => {
    if (submitting) return;
    setRole(nextRole);
    setFieldErrors({});
    setBanner(null);
    if (mode === 'standard') {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('role', nextRole);
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setBanner(null);

    const payload = {
      portalRole: role,
      portalMode: mode,
      identifier: loginIdentifier,
      password: loginPassword,
      sessionAccessCode: loginSessionCode || undefined,
    };
    const errors = validateLoginInput(payload);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    const result = await authService.login(payload, requestedReturnPath);
    setSubmitting(false);

    if (result.ok && result.redirectTo) {
      navigate(result.redirectTo, { replace: true });
      return;
    }

    if (result.requiresActivation) {
      navigate(
        `${ROUTES.AUTH_ACTIVATE}?identifier=${encodeURIComponent(loginIdentifier.trim())}&role=${role}`,
      );
      return;
    }

    setBanner({
      tone: result.status === 'PENDING_VERIFICATION' ? 'warning' : 'error',
      text: result.message,
    });
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setBanner(null);

    if (role === 'student') {
      const payload = {
        displayName: stuDisplayName,
        identifier: stuIdentifier,
        password: stuPassword,
        confirmPassword: stuConfirmPassword,
        classCode: stuClassCode,
        accessCode: stuAccessCode || undefined,
      };
      const errors = validateStudentRegisterInput(payload);
      setFieldErrors(errors);
      if (Object.keys(errors).length > 0) return;

      setSubmitting(true);
      const result = await authService.registerStudent(payload);
      setSubmitting(false);

      if (result.ok && result.redirectTo) {
        navigate(result.redirectTo, { replace: true });
        return;
      }

      setBanner({ tone: 'error', text: result.message });
      return;
    }

    const payload = {
      fullName: tchFullName,
      workEmail: tchWorkEmail,
      organization: tchOrganization,
      password: tchPassword,
      confirmPassword: tchConfirmPassword,
      inviteCode: tchInviteCode,
      accessCode: tchInviteCode || undefined,
    };
    const errors = validateTeacherRegisterInput(payload);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    const result = await authService.registerTeacher(payload);
    setSubmitting(false);

    if (result.ok) {
      setBanner({
        tone: 'success',
        text: result.message,
      });
      setTchPassword('');
      setTchConfirmPassword('');
      setTab('login');
      setLoginIdentifier(tchWorkEmail.trim());
      return;
    }

    setBanner({ tone: 'error', text: result.message });
  };

  const handleOwnerBootstrapSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setBanner(null);

    const payload = {
      email: ownerEmail,
      displayName: ownerDisplayName,
      password: ownerPassword,
      confirmPassword: ownerConfirmPassword,
      bootstrapToken: ownerBootstrapToken || undefined,
    };
    const errors = validateOwnerBootstrapInput(payload);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    const result = await authService.bootstrapSuperAdmin(payload);
    setSubmitting(false);

    if (result.ok && result.redirectTo) {
      navigate(result.redirectTo, { replace: true });
      return;
    }

    setBanner({ tone: 'error', text: result.message });
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (forgotSubmitting) return;
    setForgotSubmitting(true);
    setForgotMessage(null);
    const res = await authService.requestPasswordReset(forgotIdentifier);
    setForgotSubmitting(false);
    setForgotMessage({
      tone: res.ok ? 'success' : 'error',
      text: res.message,
    });
  };

  // ============================================================================
  // ADMIN LOGIN & ONE-TIME OWNER BOOTSTRAP VIEW (/admin/login)
  // ============================================================================
  if (mode === 'admin') {
    const showBootstrap =
      !statusLoading &&
      backendStatus !== null &&
      backendStatus.backendConnected &&
      !backendStatus.superAdminInitialized &&
      !backendStatus.bootstrapLocked;

    return (
      <main
        data-scene-id="ADMIN-AUTH"
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
        className="relative flex min-h-dvh w-full items-center justify-center bg-[#f4efe4] px-4 py-8 text-[#1f2924]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(26,77,58,0.12),_transparent_50%),radial-gradient(circle_at_bottom_right,_rgba(196,154,69,0.14),_transparent_50%)]"
        />

        <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#dfd5be] bg-white p-6 shadow-xl sm:p-8">
          <div className="mb-6 flex items-center gap-3 border-b border-[#efe7d6] pb-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1a4d3a] text-[#f4cf74] shadow-sm">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-heritage-gold-dark">
                Dấu Chân Di Sản · Super Admin
              </p>
              <h1 className="font-display text-xl font-bold text-heritage-green">
                {showBootstrap ? 'Thiết lập Quản trị viên Chủ sở hữu' : 'Cổng Quản trị Hệ thống'}
              </h1>
            </div>
          </div>

          {statusLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#5b6961]">
              <Loader2 className="h-4 w-4 animate-spin text-heritage-green" />
              <span>Đang kiểm tra trạng thái hệ thống...</span>
            </div>
          ) : backendStatus && !backendStatus.backendConnected ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              Không thể kết nối máy chủ xác thực. Vui lòng kiểm tra máy chủ API trước khi đăng nhập.
            </div>
          ) : (
            <>
              {banner && (
                <div
                  role="alert"
                  className={`mb-5 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${
                    banner.tone === 'error'
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : banner.tone === 'warning'
                        ? 'border-amber-200 bg-amber-50 text-amber-900'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{banner.text}</span>
                </div>
              )}

              {showBootstrap ? (
                <form onSubmit={handleOwnerBootstrapSubmit} noValidate className="space-y-4">
                  <div className="rounded-xl border border-[#e3d2a8] bg-[#fcf7ea] p-3.5 text-xs leading-relaxed text-[#6b4f1d]">
                    <strong className="block font-semibold text-[#4e3811]">
                      Khởi tạo một lần dành riêng cho chủ sở hữu sản phẩm
                    </strong>
                    Hệ thống chưa có tài khoản Super Admin. Thiết lập email và mật khẩu mạnh của
                    riêng bạn bên dưới — cơ chế này sẽ tự động khóa vĩnh viễn ngay sau khi hoàn tất.
                  </div>

                  <div>
                    <label
                      htmlFor="owner-display-name"
                      className="mb-1 block text-xs font-semibold text-[#2d3b34]"
                    >
                      Tên hiển thị quản trị
                    </label>
                    <input
                      id="owner-display-name"
                      type="text"
                      value={ownerDisplayName}
                      onChange={(e) => setOwnerDisplayName(e.target.value)}
                      className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3.5 py-2.5 text-sm text-[#1f2924] outline-none transition focus:border-heritage-green focus:ring-2 focus:ring-heritage-green/15"
                    />
                    {fieldErrors.displayName && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.displayName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="owner-email"
                      className="mb-1 block text-xs font-semibold text-[#2d3b34]"
                    >
                      Email chủ sở hữu (Super Admin)
                    </label>
                    <input
                      id="owner-email"
                      type="email"
                      autoComplete="email"
                      placeholder="owner@domain.edu.vn"
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                      className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3.5 py-2.5 text-sm text-[#1f2924] outline-none transition focus:border-heritage-green focus:ring-2 focus:ring-heritage-green/15"
                    />
                    {fieldErrors.email && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="owner-password"
                      className="mb-1 block text-xs font-semibold text-[#2d3b34]"
                    >
                      Mật khẩu mạnh (tối thiểu 8 ký tự, gồm chữ và số)
                    </label>
                    <div className="relative">
                      <input
                        id="owner-password"
                        type={showOwnerPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Nhập mật khẩu bảo mật cao"
                        value={ownerPassword}
                        onChange={(e) => setOwnerPassword(e.target.value)}
                        className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] py-2.5 pr-10 pl-3.5 text-sm text-[#1f2924] outline-none transition focus:border-heritage-green focus:ring-2 focus:ring-heritage-green/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowOwnerPassword((v) => !v)}
                        aria-label={showOwnerPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-[#64736b] hover:text-heritage-green cursor-pointer"
                      >
                        {showOwnerPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="owner-confirm-password"
                      className="mb-1 block text-xs font-semibold text-[#2d3b34]"
                    >
                      Xác nhận mật khẩu
                    </label>
                    <input
                      id="owner-confirm-password"
                      type={showOwnerPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Nhập lại mật khẩu"
                      value={ownerConfirmPassword}
                      onChange={(e) => setOwnerConfirmPassword(e.target.value)}
                      className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3.5 py-2.5 text-sm text-[#1f2924] outline-none transition focus:border-heritage-green focus:ring-2 focus:ring-heritage-green/15"
                    />
                    {fieldErrors.confirmPassword && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
                    )}
                  </div>

                  {backendStatus?.bootstrapTokenRequired && (
                    <div>
                      <label
                        htmlFor="owner-bootstrap-token"
                        className="mb-1 block text-xs font-semibold text-[#2d3b34]"
                      >
                        Mã kích hoạt máy chủ (Bootstrap Token)
                      </label>
                      <input
                        id="owner-bootstrap-token"
                        type="password"
                        value={ownerBootstrapToken}
                        onChange={(e) => setOwnerBootstrapToken(e.target.value)}
                        className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3.5 py-2.5 text-sm text-[#1f2924] outline-none transition focus:border-heritage-green focus:ring-2 focus:ring-heritage-green/15"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-heritage-green px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-heritage-green-light disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-4 w-4" />
                    )}
                    <span>Khởi tạo Super Admin &amp; Khóa thiết lập</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                  <div>
                    <label
                      htmlFor="admin-identifier"
                      className="mb-1 block text-xs font-semibold text-[#2d3b34]"
                    >
                      Email quản trị Super Admin
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#738079]" />
                      <input
                        id="admin-identifier"
                        type="email"
                        autoComplete="username"
                        placeholder="Nhập email quản trị"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] py-2.5 pr-3.5 pl-10 text-sm text-[#1f2924] outline-none transition focus:border-heritage-green focus:ring-2 focus:ring-heritage-green/15"
                      />
                    </div>
                    {fieldErrors.identifier && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.identifier}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="admin-password"
                      className="mb-1 block text-xs font-semibold text-[#2d3b34]"
                    >
                      Mật khẩu
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#738079]" />
                      <input
                        id="admin-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Nhập mật khẩu"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] py-2.5 pr-10 pl-10 text-sm text-[#1f2924] outline-none transition focus:border-heritage-green focus:ring-2 focus:ring-heritage-green/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((v) => !v)}
                        aria-label={showLoginPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-[#64736b] hover:text-heritage-green cursor-pointer"
                      >
                        {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-heritage-green px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-heritage-green-light disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                    <span>Đăng nhập Quản trị viên</span>
                  </button>
                </form>
              )}
            </>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-[#efe7d6] pt-4 text-xs text-[#5d6b63]">
            <Link
              to={ROUTES.HOME}
              className="inline-flex items-center gap-1.5 font-medium text-heritage-green hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Quay lại trang chủ</span>
            </Link>
            <Link to={ROUTES.AUTH} className="font-medium text-[#6c5531] hover:underline">
              Đăng nhập người dùng
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // ============================================================================
  // STANDARD GAME AUTHENTICATION SCREEN (/auth/student, /auth/teacher) — V4.0
  // ============================================================================
  const isTeacher = role === 'teacher';
  const isRegister = tab === 'register';

  const authHeading = isTeacher
    ? 'Đồng hành cùng những nhà khám phá!'
    : isRegister
      ? 'Bắt đầu câu chuyện của riêng em!'
      : 'Chào mừng nhà khám phá trở lại!';

  const authSubheading = isTeacher
    ? isRegister
      ? 'Đăng ký tài khoản giáo viên (chờ quản trị viên xác nhận) để tổ chức hành trình di sản.'
      : 'Đăng nhập không gian giảng dạy để theo dõi lớp học và đánh giá Rubric 0–2.'
    : isRegister
      ? 'Tạo tài khoản học sinh để thiết lập nhân vật và mở Hộ chiếu Di sản của riêng em.'
      : 'Đăng nhập để tiếp tục hành trình khám phá các trạm di sản xứ Huế.';

  const submitLabel = isRegister
    ? isTeacher
      ? 'Gửi yêu cầu đăng ký'
      : 'Đăng ký tài khoản'
    : 'Đăng nhập';

  const authBoyConfig = {
    gender: CharacterGender.MALE,
    skinToneId: 'skin_natural' as const,
    hairColorId: 'hair_dark_espresso' as const,
    faceId: 'face_cheerful' as const,
    outfitId: 'uniform_default' as const,
    accessoryIds: ['acc_backpack'],
    displayName: 'Nam sinh',
  };

  const authGirlConfig = {
    gender: CharacterGender.FEMALE,
    skinToneId: 'skin_bright' as const,
    hairColorId: 'hair_dark_espresso' as const,
    faceId: 'face_curious' as const,
    outfitId: 'uniform_default' as const,
    accessoryIds: ['acc_crossbody_bag'],
    displayName: 'Nữ sinh',
  };

  const authTeacherConfig = {
    gender: CharacterGender.FEMALE,
    skinToneId: 'skin_natural' as const,
    hairColorId: 'hair_dark_espresso' as const,
    faceId: 'face_cheerful' as const,
    outfitId: 'outfit_ao_dai_white' as const,
    accessoryIds: ['acc_glasses'],
    displayName: 'Giáo viên',
  };

  return (
    <main
      id="unified-auth-scene"
      data-scene-id="SC-02"
      data-auth-tab={tab}
      data-auth-role={role}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-hidden bg-[#FFF8E8] px-4 py-4 sm:px-6 lg:px-8"
    >
      {/* Unified Bright Scenic Nature Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src={scenicVietnamBackdrop}
          alt=""
          className="h-full w-full scale-105 object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#DFF3FF]/82 via-[#FFF8E8]/85 to-[#FFF8E8]/94" />
      </div>

      {/* Clean Single Top Bar (No duplicate navigation links) */}
      <header className="relative z-10 mx-auto mb-4 flex w-full max-w-[1180px] items-center justify-between gap-3 rounded-2xl border border-[#EBD9B5] bg-[#FFFCF5]/94 px-4 py-2.5 shadow-[0_8px_20px_rgba(36,58,54,0.08)]">
        <Link to={ROUTES.HOME} className="transition hover:opacity-95">
          <BrandIdentity variant="compact" tone="dark" />
        </Link>
        <Link
          to={ROUTES.AUTH}
          data-testid="auth-back-role-btn"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] px-3.5 py-1.5 text-xs font-bold text-[#28584C] transition hover:border-[#28584C] hover:bg-[#E5F3EC]"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#E98B59]" aria-hidden="true" />
          <span>Quay lại chọn vai trò</span>
        </Link>
      </header>

      {/* Main Two-Zone Game Auth Stage (~56% Visual Stage on Desktop | Form FIRST on Mobile) */}
      <div className="hf-auth-enter relative z-10 mx-auto my-auto grid w-full max-w-[1180px] grid-cols-1 items-stretch gap-5 lg:grid-cols-[1.28fr_1fr] lg:gap-6">
        {/* GRAPHIC STAGE (Desktop Left ~56%, Mobile Secondary Below Form) */}
        <section
          aria-label="Không gian nhân vật Dấu Chân Di Sản"
          className="order-2 relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#EBD9B5] bg-gradient-to-b from-[#DFF3FF] via-[#FFF8E8] to-[#F4E6C8] p-6 text-[#243A36] shadow-[0_18px_40px_rgba(36,58,54,0.12)] lg:order-1 lg:min-h-[560px]"
        >
          {/* Soft Scenic Backdrop Hint Inside Stage */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src={scenicVietnamBackdrop}
              alt=""
              className="h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#FFF8E8]/92 via-[#FFFCF5]/45 to-[#DFF3FF]/78" />
          </div>

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#28584C]/20 bg-[#FFFCF5]/92 px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#28584C] uppercase shadow-xs">
              {isTeacher ? 'Cổng Giáo viên · LMS 5K' : 'Cổng Học sinh THCS · Hành trình Huế'}
            </span>
            <h2
              className="mt-3 text-2xl font-bold leading-snug text-[#243A36] sm:text-3xl"
              style={{ fontFamily: "'Lora', 'Noto Serif', Georgia, serif" }}
            >
              {authHeading}
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#48635C] sm:text-sm">
              {authSubheading}
            </p>
          </div>

          {/* Unified Articulated Character Showcase (100% Art-Consistent with Welcome & Character Studio) */}
          <div className="relative z-10 my-2 flex flex-1 items-end justify-center">
            <div className="relative flex h-[240px] w-full max-w-[380px] items-end justify-center sm:h-[290px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 h-7 w-52 rounded-[100%] bg-[#28584C]/22 blur-md"
              />
              {isTeacher ? (
                <div className="relative z-10 h-[245px] w-[178px] sm:h-[285px] sm:w-[205px]">
                  <CharacterRenderer
                    config={authTeacherConfig}
                    rigOverride="teacher"
                    animationState={isRegister ? 'WAVE' : 'IDLE'}
                    yaw={-0.16}
                    reducedMotion={reducedMotion}
                    showShadow
                    size="fill"
                    className="h-full w-full"
                  />
                </div>
              ) : (
                <div className="relative z-10 flex items-end justify-center">
                  <div className="-mr-8 h-[230px] w-[154px] sm:-mr-9 sm:h-[275px] sm:w-[182px]">
                    <CharacterRenderer
                      config={authBoyConfig}
                      rigOverride="boy"
                      animationState={isRegister ? 'WAVE' : 'IDLE'}
                      yaw={0.22}
                      reducedMotion={reducedMotion}
                      showShadow
                      size="fill"
                      className="h-full w-full"
                    />
                  </div>
                  <div className="-ml-3 h-[222px] w-[148px] sm:h-[264px] sm:w-[174px]">
                    <CharacterRenderer
                      config={authGirlConfig}
                      rigOverride="girl"
                      animationState={isRegister ? 'IDLE' : 'WAVE'}
                      yaw={-0.2}
                      reducedMotion={reducedMotion}
                      showShadow
                      size="fill"
                      className="h-full w-full"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Concise Story Flow Reminder */}
          <div className="relative z-10 rounded-2xl border border-[#EBD9B5] bg-[#FFFCF5]/92 px-4 py-3 text-xs leading-relaxed text-[#243A36] shadow-xs">
            {isTeacher
              ? 'Giáo viên mới đăng ký sẽ ở trạng thái chờ phê duyệt từ Quản trị viên để bảo đảm an toàn dữ liệu lớp học.'
              : 'Sau khi đăng nhập, em sẽ thiết lập nhân vật của riêng mình, ghé FPT School Huế và nhận Hộ chiếu Di sản tại thư viện.'}
          </div>
        </section>

        {/* FORM PANEL (Desktop Right ~44%, Mobile FIRST!) */}
        <section
          aria-label="Biểu mẫu xác thực tài khoản"
          className="order-1 flex flex-col justify-between rounded-[26px] border border-[#EBD9B5] bg-[#FFFCF5] p-5 text-[#243A36] shadow-[0_18px_40px_rgba(36,58,54,0.12)] sm:p-7 lg:order-2"
        >
          <div>
            {/* 1. Role Heading & Mode Switcher */}
            <div className="mb-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-[#1d4b3c] px-2.5 py-1 text-[11px] font-extrabold text-[#fff8e8]">
                  {isTeacher ? 'Giáo viên' : 'Học sinh'}
                </span>
                <span className="text-[11px] font-semibold text-[#6e5a3b]">
                  {isRegister ? 'Đăng ký mới' : 'Đăng nhập tài khoản'}
                </span>
              </div>
              <h1
                className="mt-2.5 text-xl font-bold text-[#17322b] sm:text-2xl"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                {authHeading}
              </h1>
            </div>

            {/* 2. Smooth Tab Toggle: Đăng nhập | Đăng ký (zero page reload, preserves typed fields) */}
            <div
              role="tablist"
              aria-label="Chế độ xác thực"
              className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl border border-[#e0cca5] bg-[#f2e6cc] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'login'}
                data-testid="auth-tab-login"
                onClick={() => handleTabChange('login')}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition sm:text-sm ${
                  tab === 'login'
                    ? 'bg-white text-[#184f40] shadow-xs'
                    : 'text-[#6c5534] hover:text-[#2c1e0d]'
                }`}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Đăng nhập</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'register'}
                data-testid="auth-tab-register"
                onClick={() => handleTabChange('register')}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition sm:text-sm ${
                  tab === 'register'
                    ? 'bg-white text-[#184f40] shadow-xs'
                    : 'text-[#6c5534] hover:text-[#2c1e0d]'
                }`}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Đăng ký</span>
              </button>
            </div>

            {/* 3. Role Switcher shown ONLY if role is not locked via /auth/student or /auth/teacher */}
            {!lockedRole && (
              <div
                role="radiogroup"
                aria-label="Chọn vai trò"
                className="mb-4 grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === 'student'}
                  data-testid="auth-role-student"
                  onClick={() => handleRoleChange('student')}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-bold transition cursor-pointer sm:text-sm ${
                    role === 'student'
                      ? 'border-[#e98123] bg-[#fff1d6] text-[#733419] shadow-xs'
                      : 'border-[#e8d5b3] bg-white/70 text-[#7d5e42] hover:border-[#dfb574] hover:bg-white'
                  }`}
                >
                  <User className="h-4 w-4 text-[#e98123]" aria-hidden="true" />
                  <span>Học sinh</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === 'teacher'}
                  data-testid="auth-role-teacher"
                  onClick={() => handleRoleChange('teacher')}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-bold transition cursor-pointer sm:text-sm ${
                    role === 'teacher'
                      ? 'border-[#186651] bg-[#e9f5f0] text-[#174a3b] shadow-xs'
                      : 'border-[#e8d5b3] bg-white/70 text-[#7d5e42] hover:border-[#dfb574] hover:bg-white'
                  }`}
                >
                  <GraduationCap className="h-4 w-4 text-[#186651]" aria-hidden="true" />
                  <span>Giáo viên</span>
                </button>
              </div>
            )}

            {/* Feedback Banner */}
            {banner && (
              <div
                role="alert"
                data-testid="auth-feedback-banner"
                className={`mb-4 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${
                  banner.tone === 'error'
                    ? 'border-red-300 bg-red-50 text-red-800'
                    : banner.tone === 'warning'
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                }`}
              >
                {banner.tone === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : banner.tone === 'warning' ? (
                  <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{banner.text}</span>
              </div>
            )}

            {/* 4. Dynamic Inputs (Tight natural rhythm, zero awkward vertical void) */}
            <form
              onSubmit={isRegister ? handleRegisterSubmit : handleLoginSubmit}
              noValidate
              className="flex flex-col"
            >
              <div className="space-y-3">
                {!isRegister ? (
                  <>
                    <div>
                      <label
                        htmlFor="auth-login-identifier"
                        className="mb-1 block text-xs font-bold text-[#5d371e]"
                      >
                        {isTeacher
                          ? 'Email công việc hoặc tên tài khoản'
                          : 'Tên đăng nhập hoặc email'}
                      </label>
                      <div className="relative">
                        {isTeacher ? (
                          <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9b6c43]" />
                        ) : (
                          <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9b6c43]" />
                        )}
                        <input
                          id="auth-login-identifier"
                          type="text"
                          autoComplete="username"
                          placeholder={
                            isTeacher ? 'Email hoặc tên tài khoản' : 'Tên tài khoản hoặc email'
                          }
                          value={loginIdentifier}
                          onChange={(e) => setLoginIdentifier(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#e3cca4] bg-white py-2.5 pr-3.5 pl-10 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#e98123] focus:ring-2 focus:ring-[#ffca43]/35"
                        />
                      </div>
                      {fieldErrors.identifier && (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          {fieldErrors.identifier}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="auth-login-password"
                        className="mb-1 block text-xs font-bold text-[#5d371e]"
                      >
                        Mật khẩu
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9b6c43]" />
                        <input
                          id="auth-login-password"
                          type={showLoginPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Nhập mật khẩu"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#e3cca4] bg-white py-2.5 pr-10 pl-10 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#e98123] focus:ring-2 focus:ring-[#ffca43]/35"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword((v) => !v)}
                          aria-label={showLoginPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8f6743] hover:text-[#733419] cursor-pointer"
                        >
                          {showLoginPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {fieldErrors.password && (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>

                    {accessPolicy.loginMode === 'SESSION_CODE_PER_LOGIN' && (
                      <div>
                        <label
                          htmlFor="auth-session-code"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Mã phiên truy cập (bắt buộc cho mỗi lần đăng nhập)
                        </label>
                        <input
                          id="auth-session-code"
                          type="text"
                          placeholder="VD: DCDS-SES-XXXXXX"
                          value={loginSessionCode}
                          onChange={(e) => setLoginSessionCode(e.target.value.toUpperCase())}
                          className="w-full rounded-xl border-2 border-[#d6b267] bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-[#422417] placeholder:font-sans placeholder:font-normal placeholder:text-[#ab8f74] outline-none focus:border-[#28483E]"
                        />
                      </div>
                    )}

                    <div className="rounded-xl border border-[#ebd7b4] bg-[#fff5e2]/85 px-3.5 py-2.5 text-xs leading-relaxed text-[#724e2d]">
                      {isTeacher ? (
                        <span>
                          Tài khoản giáo viên mới đăng ký cần được quản trị viên hệ thống phê duyệt
                          trước khi mở Bảng điều khiển giảng dạy.
                        </span>
                      ) : (
                        <span>
                          Học sinh đăng nhập lần đầu sẽ vào bước tạo nhân vật và nhận Hộ chiếu Di
                          sản theo đúng hành trình khám phá.
                        </span>
                      )}
                    </div>
                  </>
                ) : role === 'student' ? (
                  <>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="stu-display-name"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Biệt danh / Tên hiển thị
                        </label>
                        <input
                          id="stu-display-name"
                          type="text"
                          placeholder="VD: Minh Anh 7A"
                          value={stuDisplayName}
                          onChange={(e) => setStuDisplayName(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#e3cca4] bg-white px-3 py-2 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#e98123]"
                        />
                        {fieldErrors.displayName && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.displayName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="stu-identifier"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Tên đăng nhập hoặc email
                        </label>
                        <input
                          id="stu-identifier"
                          type="text"
                          autoComplete="username"
                          placeholder="minhanh.7a"
                          value={stuIdentifier}
                          onChange={(e) => setStuIdentifier(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#e3cca4] bg-white px-3 py-2 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#e98123]"
                        />
                        {fieldErrors.identifier && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.identifier}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="stu-password"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Mật khẩu
                        </label>
                        <div className="relative">
                          <input
                            id="stu-password"
                            type={showRegPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="≥ 8 ký tự, chữ & số"
                            value={stuPassword}
                            onChange={(e) => setStuPassword(e.target.value)}
                            className="w-full rounded-xl border-2 border-[#e3cca4] bg-white py-2 pr-9 pl-3 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#e98123]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword((v) => !v)}
                            aria-label={showRegPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#8f6743] cursor-pointer"
                          >
                            {showRegPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        {fieldErrors.password && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.password}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="stu-confirm-password"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Xác nhận mật khẩu
                        </label>
                        <input
                          id="stu-confirm-password"
                          type={showRegPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Nhập lại mật khẩu"
                          value={stuConfirmPassword}
                          onChange={(e) => setStuConfirmPassword(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#e3cca4] bg-white px-3 py-2 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#e98123]"
                        />
                        {fieldErrors.confirmPassword && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.confirmPassword}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="stu-access-code"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Mã truy cập{' '}
                          <span className="font-normal text-[#967252]">
                            {accessPolicy.registrationPolicy === 'ACCESS_CODE_REQUIRED'
                              ? '(bắt buộc)'
                              : '(nếu có)'}
                          </span>
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            id="stu-access-code"
                            type="text"
                            placeholder="DCDS-7A1-XXXXXX"
                            value={stuAccessCode}
                            onChange={(e) => {
                              setStuAccessCode(e.target.value.toUpperCase());
                              setCodeCheckResult(null);
                            }}
                            className="flex-1 min-w-0 rounded-xl border-2 border-[#d6b267] bg-white px-3 py-2 font-mono text-xs font-bold text-[#422417] placeholder:font-sans placeholder:font-normal placeholder:text-[#ab8f74] outline-none focus:border-[#28483E]"
                          />
                          <button
                            type="button"
                            onClick={() => handleValidateCode(stuAccessCode, 'STUDENT')}
                            disabled={codeChecking}
                            className="rounded-xl border border-[#28483E]/30 bg-[#EFE6D2] px-2.5 py-1.5 text-[11px] font-bold text-[#28483E] hover:bg-[#E4D5B5] cursor-pointer shrink-0"
                          >
                            {codeChecking ? '...' : 'Kiểm tra'}
                          </button>
                        </div>
                        {codeCheckResult && (
                          <p
                            className={`mt-1 text-[11px] font-semibold ${
                              codeCheckResult.valid ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {codeCheckResult.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="stu-class-code"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Mã lớp học <span className="font-normal text-[#967252]">(nếu không dùng mã lớp)</span>
                        </label>
                        <input
                          id="stu-class-code"
                          type="text"
                          placeholder="VD: HUE7-A1B2"
                          value={stuClassCode}
                          onChange={(e) => setStuClassCode(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#e3cca4] bg-white px-3 py-2 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#e98123]"
                        />
                        {fieldErrors.classCode && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.classCode}
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="tch-full-name"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Họ và tên
                        </label>
                        <input
                          id="tch-full-name"
                          type="text"
                          placeholder="Nguyễn Thị Lan"
                          value={tchFullName}
                          onChange={(e) => setTchFullName(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#e3cca4] bg-white px-3 py-2 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#b85617]"
                        />
                        {fieldErrors.fullName && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.fullName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="tch-work-email"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Email công việc
                        </label>
                        <input
                          id="tch-work-email"
                          type="email"
                          autoComplete="email"
                          placeholder="giaovien@fpt.edu.vn"
                          value={tchWorkEmail}
                          onChange={(e) => setTchWorkEmail(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#e3cca4] bg-white px-3 py-2 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#b85617]"
                        />
                        {fieldErrors.workEmail && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.workEmail}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="tch-organization"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Đơn vị công tác
                        </label>
                        <div className="relative">
                          <Building2 className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#9b6c43]" />
                          <input
                            id="tch-organization"
                            type="text"
                            placeholder="FPT School Huế"
                            value={tchOrganization}
                            onChange={(e) => setTchOrganization(e.target.value)}
                            className="w-full rounded-xl border-2 border-[#e3cca4] bg-white py-2 pr-3 pl-8 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#b85617]"
                          />
                        </div>
                        {fieldErrors.organization && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.organization}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="tch-invite-code"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Mã mời <span className="font-normal text-[#967252]">(không bắt buộc)</span>
                        </label>
                        <input
                          id="tch-invite-code"
                          type="text"
                          placeholder="VD: HUE-2026"
                          value={tchInviteCode}
                          onChange={(e) => setTchInviteCode(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#e3cca4] bg-white px-3 py-2 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#b85617]"
                        />
                        {fieldErrors.inviteCode && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.inviteCode}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="tch-password"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Mật khẩu
                        </label>
                        <div className="relative">
                          <input
                            id="tch-password"
                            type={showRegPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="≥ 8 ký tự, chữ & số"
                            value={tchPassword}
                            onChange={(e) => setTchPassword(e.target.value)}
                            className="w-full rounded-xl border-2 border-[#e3cca4] bg-white py-2 pr-9 pl-3 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#b85617]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword((v) => !v)}
                            aria-label={showRegPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#8f6743] cursor-pointer"
                          >
                            {showRegPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        {fieldErrors.password && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.password}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="tch-confirm-password"
                          className="mb-1 block text-xs font-bold text-[#5d371e]"
                        >
                          Xác nhận mật khẩu
                        </label>
                        <input
                          id="tch-confirm-password"
                          type={showRegPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Nhập lại mật khẩu"
                          value={tchConfirmPassword}
                          onChange={(e) => setTchConfirmPassword(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#e3cca4] bg-white px-3 py-2 text-sm text-[#422417] placeholder:text-[#ab8f74] outline-none transition focus:border-[#b85617]"
                        />
                        {fieldErrors.confirmPassword && (
                          <p className="mt-0.5 text-[11px] font-medium text-red-600">
                            {fieldErrors.confirmPassword}
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* 5. Primary Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                data-testid="auth-submit-btn"
                className="hf-auth-primary-btn mt-4 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold tracking-wide uppercase transition disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : isRegister ? (
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{submitting ? 'Đang xử lý...' : submitLabel}</span>
              </button>
            </form>
          </div>

          {/* 6. Compact Footer Helpers (Zero redundant role links) */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#e5d4b2] pt-4 text-xs">
            <div className="flex items-center gap-3">
              <Link
                to={ROUTES.AUTH_FORGOT_PASSWORD}
                className="inline-flex items-center gap-1.5 font-semibold text-[#1d5e50] hover:underline"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quên mật khẩu?</span>
              </Link>
              <Link
                to={ROUTES.AUTH_ACTIVATE}
                className="font-semibold text-[#8c5a18] hover:underline"
              >
                Nhập mã kích hoạt
              </Link>
            </div>

            <button
              type="button"
              onClick={() => handleTabChange(isRegister ? 'login' : 'register')}
              className="cursor-pointer font-bold text-[#7c3d19] hover:underline"
            >
              {isRegister ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký ngay'}
            </button>
          </div>
        </section>
      </div>

      {/* Clean High-Contrast Daylight Footer Bar */}
      <footer className="relative z-10 mx-auto mt-4 flex w-full max-w-[1180px] items-center justify-between rounded-2xl border border-[#EBD9B5]/80 bg-[#FFFCF5]/90 px-4 py-2 text-xs font-semibold text-[#243A36] shadow-xs">
        <Link to={ROUTES.HOME} className="text-[#28584C] hover:underline">
          ← Về trang chủ Dấu Chân Di Sản
        </Link>
        <Link
          to={ROUTES.ADMIN_LOGIN}
          className="inline-flex items-center gap-1.5 text-[#7C4B10] hover:text-[#28584C] hover:underline"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#E98B59]" aria-hidden="true" />
          <span>Quản trị viên</span>
        </Link>
      </footer>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Hỗ trợ khôi phục mật khẩu"
        description="Nhập tên tài khoản hoặc email đã đăng ký để gửi yêu cầu hỗ trợ đặt lại mật khẩu an toàn."
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          {forgotMessage && (
            <div
              className={`rounded-xl border px-3 py-2.5 text-xs ${
                forgotMessage.tone === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {forgotMessage.text}
            </div>
          )}

          <div>
            <label
              htmlFor="forgot-identifier-input"
              className="mb-1 block text-xs font-semibold text-[#2d3b34]"
            >
              Tên tài khoản hoặc email
            </label>
            <input
              id="forgot-identifier-input"
              type="text"
              value={forgotIdentifier}
              onChange={(e) => setForgotIdentifier(e.target.value)}
              placeholder="Nhập tên tài khoản hoặc email"
              className="w-full rounded-xl border border-[#d6ccb6] bg-white px-3.5 py-2.5 text-sm text-[#1f2924] outline-none focus:border-heritage-green"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="rounded-xl border border-[#d6ccb6] px-4 py-2 text-xs font-semibold text-[#4b5952] hover:bg-[#f7f2e8] cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={forgotSubmitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-heritage-green px-4 py-2 text-xs font-semibold text-white hover:bg-heritage-green-light disabled:opacity-60 cursor-pointer"
            >
              {forgotSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Gửi yêu cầu</span>
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
