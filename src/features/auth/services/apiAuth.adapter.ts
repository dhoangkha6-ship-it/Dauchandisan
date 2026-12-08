import type {
  AuthBackendStatus,
  AuthOperationResult,
  AuthServiceAdapter,
  LoginInput,
  OwnerBootstrapInput,
  StudentRegisterInput,
  TeacherRegisterInput,
} from '../types/auth.types';

async function parseJsonSafe(response: Response): Promise<Record<string, unknown>> {
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export class ApiAuthAdapter implements AuthServiceAdapter {
  public readonly mode = 'BACKEND_CONNECTED' as const;

  public async getStatus(): Promise<AuthBackendStatus> {
    try {
      const response = await fetch('/api/auth/status', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error('Status request failed');
      }
      const data = await parseJsonSafe(response);
      return {
        backendConnected: Boolean(data.backendConnected),
        superAdminInitialized: Boolean(data.superAdminInitialized),
        bootstrapLocked: Boolean(data.bootstrapLocked),
        bootstrapTokenRequired: Boolean(data.bootstrapTokenRequired),
        settings: {
          recentActivityMinutes: Number(
            (data.settings as Record<string, unknown> | undefined)?.recentActivityMinutes ?? 5,
          ),
          heartbeatSeconds: Number(
            (data.settings as Record<string, unknown> | undefined)?.heartbeatSeconds ?? 60,
          ),
        },
      };
    } catch {
      return {
        backendConnected: false,
        superAdminInitialized: false,
        bootstrapLocked: false,
        bootstrapTokenRequired: false,
        settings: { recentActivityMinutes: 5, heartbeatSeconds: 60 },
      };
    }
  }

  public async signIn(input: LoginInput): Promise<AuthOperationResult> {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          identifier: input.identifier.trim(),
          password: input.password,
          portalRole: input.portalRole,
          portalMode: input.portalMode ?? 'standard',
          sessionAccessCode: (input.sessionAccessCode ?? '').trim() || undefined,
        }),
      });
      const data = await parseJsonSafe(response);
      return {
        ok: Boolean(data.ok) && response.ok,
        status: (data.status as AuthOperationResult['status']) ?? (response.ok ? 'SUCCESS' : 'ERROR'),
        code: typeof data.code === 'string' ? data.code : undefined,
        requiresActivation: Boolean(data.requiresActivation),
        message:
          typeof data.message === 'string'
            ? data.message
            : response.ok
              ? 'Đăng nhập thành công.'
              : 'Không thể đăng nhập. Vui lòng kiểm tra lại thông tin.',
        user: data.user as AuthOperationResult['user'],
        session: data.session as AuthOperationResult['session'],
        accessToken: typeof data.accessToken === 'string' ? data.accessToken : undefined,
        studentProfile: data.studentProfile as AuthOperationResult['studentProfile'],
        studentCharacter: (data.studentCharacter ?? null) as AuthOperationResult['studentCharacter'],
        teacherProfile: data.teacherProfile as AuthOperationResult['teacherProfile'],
      };
    } catch {
      return {
        ok: false,
        status: 'SERVICE_UNAVAILABLE',
        message: 'Không thể kết nối máy chủ xác thực. Vui lòng thử lại sau ít phút.',
      };
    }
  }

  public async signUpStudent(input: StudentRegisterInput): Promise<AuthOperationResult> {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          role: 'STUDENT',
          displayName: input.displayName.trim(),
          identifier: input.identifier.trim(),
          password: input.password,
          confirmPassword: input.confirmPassword,
          classCode: (input.classCode ?? '').trim() || undefined,
          accessCode: (input.accessCode ?? '').trim() || undefined,
        }),
      });
      const data = await parseJsonSafe(response);
      return {
        ok: Boolean(data.ok) && response.ok,
        status: (data.status as AuthOperationResult['status']) ?? (response.ok ? 'SUCCESS' : 'ERROR'),
        code: typeof data.code === 'string' ? data.code : undefined,
        message:
          typeof data.message === 'string'
            ? data.message
            : response.ok
              ? 'Đăng ký học sinh thành công.'
              : 'Không thể tạo tài khoản học sinh.',
        user: data.user as AuthOperationResult['user'],
        session: data.session as AuthOperationResult['session'],
        accessToken: typeof data.accessToken === 'string' ? data.accessToken : undefined,
        studentProfile: data.studentProfile as AuthOperationResult['studentProfile'],
      };
    } catch {
      return {
        ok: false,
        status: 'SERVICE_UNAVAILABLE',
        message: 'Không thể kết nối máy chủ đăng ký. Vui lòng thử lại sau.',
      };
    }
  }

  public async signUpTeacher(input: TeacherRegisterInput): Promise<AuthOperationResult> {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          role: 'TEACHER',
          fullName: input.fullName.trim(),
          workEmail: input.workEmail.trim(),
          organization: input.organization.trim(),
          password: input.password,
          confirmPassword: input.confirmPassword,
          inviteCode: (input.inviteCode ?? '').trim() || undefined,
          accessCode: (input.accessCode ?? '').trim() || undefined,
        }),
      });
      const data = await parseJsonSafe(response);
      return {
        ok: Boolean(data.ok) && response.ok,
        status:
          (data.status as AuthOperationResult['status']) ??
          (response.ok ? 'PENDING_VERIFICATION' : 'ERROR'),
        code: typeof data.code === 'string' ? data.code : undefined,
        message:
          typeof data.message === 'string'
            ? data.message
            : response.ok
              ? 'Đăng ký thành công. Tài khoản đang chờ xác nhận.'
              : 'Không thể gửi yêu cầu đăng ký giáo viên.',
        user: data.user as AuthOperationResult['user'],
        teacherProfile: data.teacherProfile as AuthOperationResult['teacherProfile'],
      };
    } catch {
      return {
        ok: false,
        status: 'SERVICE_UNAVAILABLE',
        message: 'Không thể kết nối máy chủ đăng ký. Vui lòng thử lại sau.',
      };
    }
  }

  public async bootstrapSuperAdmin(input: OwnerBootstrapInput): Promise<AuthOperationResult> {
    try {
      const response = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: input.email.trim(),
          displayName: (input.displayName ?? '').trim() || undefined,
          password: input.password,
          confirmPassword: input.confirmPassword,
          bootstrapToken: (input.bootstrapToken ?? '').trim() || undefined,
        }),
      });
      const data = await parseJsonSafe(response);
      return {
        ok: Boolean(data.ok) && response.ok,
        status: (data.status as AuthOperationResult['status']) ?? (response.ok ? 'SUCCESS' : 'ERROR'),
        code: typeof data.code === 'string' ? data.code : undefined,
        message:
          typeof data.message === 'string'
            ? data.message
            : response.ok
              ? 'Khởi tạo Super Admin thành công.'
              : 'Không thể khởi tạo tài khoản Super Admin.',
        user: data.user as AuthOperationResult['user'],
        session: data.session as AuthOperationResult['session'],
        accessToken: typeof data.accessToken === 'string' ? data.accessToken : undefined,
      };
    } catch {
      return {
        ok: false,
        status: 'SERVICE_UNAVAILABLE',
        message: 'Không thể kết nối máy chủ khởi tạo quản trị.',
      };
    }
  }

  public async getCurrentSession(accessToken: string): Promise<AuthOperationResult> {
    try {
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const data = await parseJsonSafe(response);
      return {
        ok: Boolean(data.ok) && response.ok,
        status: (data.status as AuthOperationResult['status']) ?? (response.ok ? 'SUCCESS' : 'ERROR'),
        code: typeof data.code === 'string' ? data.code : undefined,
        message: typeof data.message === 'string' ? data.message : '',
        user: data.user as AuthOperationResult['user'],
        session: data.session as AuthOperationResult['session'],
        accessToken: typeof data.accessToken === 'string' ? data.accessToken : accessToken,
        studentProfile: data.studentProfile as AuthOperationResult['studentProfile'],
        studentCharacter: (data.studentCharacter ?? null) as AuthOperationResult['studentCharacter'],
        teacherProfile: data.teacherProfile as AuthOperationResult['teacherProfile'],
      };
    } catch {
      return {
        ok: false,
        status: 'SERVICE_UNAVAILABLE',
        message: 'Không thể xác minh phiên đăng nhập.',
      };
    }
  }

  public async sendHeartbeat(accessToken: string, route?: string): Promise<boolean> {
    try {
      const response = await fetch('/api/auth/heartbeat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ route }),
      });
      return response.ok;
    } catch {
      return true; // Network glitch should not immediately destroy an in-memory session
    }
  }

  public async requestPasswordReset(identifier: string): Promise<AuthOperationResult> {
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      const data = await parseJsonSafe(response);
      return {
        ok: Boolean(data.ok) && response.ok,
        status: response.ok ? 'SUCCESS' : 'ERROR',
        message:
          typeof data.message === 'string'
            ? data.message
            : 'Yêu cầu đặt lại mật khẩu đã được ghi nhận.',
      };
    } catch {
      return {
        ok: false,
        status: 'SERVICE_UNAVAILABLE',
        message: 'Không thể gửi yêu cầu khôi phục mật khẩu lúc này.',
      };
    }
  }

  public async signOut(accessToken: string | null): Promise<void> {
    if (!accessToken) return;
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });
    } catch {
      // Clear local session regardless of network failure
    }
  }
}
