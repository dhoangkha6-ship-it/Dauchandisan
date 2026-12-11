import type {
  AuthBackendStatus,
  AuthOperationResult,
  AuthServiceAdapter,
  LoginInput,
  OwnerBootstrapInput,
  StudentRegisterInput,
  TeacherRegisterInput,
} from '../types/auth.types';

const API_TIMEOUT_MS = 15_000;

function resolveApiUrl(endpoint: string): string {
  const base = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '');
  return base ? `${base}${endpoint}` : endpoint;
}

async function fetchApiWithTimeout(endpoint: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    return await fetch(resolveApiUrl(endpoint), {
      ...init,
      credentials: 'include',
      signal: controller.signal,
    });
  } finally {
    globalThis.clearTimeout(timer);
  }
}

async function parseJsonSafe(response: Response): Promise<{ isJson: boolean; data: Record<string, unknown> }> {
  const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return { isJson: false, data: {} };
  }
  try {
    return { isJson: true, data: (await response.json()) as Record<string, unknown> };
  } catch {
    return { isJson: false, data: {} };
  }
}

function resolveFriendlyHttpError(response: Response, fallback: string): string {
  if (response.status === 409) return 'Tên tài khoản đã tồn tại.';
  if (response.status === 401) return 'Mật khẩu không hợp lệ hoặc thông tin đăng nhập không đúng.';
  if (response.status === 403) return 'Tài khoản chưa được kích hoạt hoặc đang chờ phê duyệt.';
  if (response.status === 429) return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.';
  if (response.status >= 500) return 'Máy chủ đang gặp sự cố. Vui lòng thử lại.';
  return fallback;
}

export class ApiAuthAdapter implements AuthServiceAdapter {
  public readonly mode = 'BACKEND_CONNECTED' as const;

  public async getStatus(): Promise<AuthBackendStatus> {
    try {
      const response = await fetchApiWithTimeout('/api/auth/status', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error('Status request failed');
      }
      const { isJson, data } = await parseJsonSafe(response);
      if (!isJson) {
        throw new Error('Non-JSON status response');
      }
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
      const response = await fetchApiWithTimeout('/api/auth/login', {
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
      const { isJson, data } = await parseJsonSafe(response);
      if (!isJson) {
        return {
          ok: false,
          status: 'SERVICE_UNAVAILABLE',
          message: 'Không thể kết nối máy chủ. Máy chủ API chưa sẵn sàng hoặc đang gặp sự cố.',
        };
      }
      const ok = Boolean(data.ok) && response.ok;
      return {
        ok,
        status: (data.status as AuthOperationResult['status']) ?? (ok ? 'SUCCESS' : 'ERROR'),
        code: typeof data.code === 'string' ? data.code : undefined,
        requiresActivation: Boolean(data.requiresActivation),
        message:
          typeof data.message === 'string' && data.message.trim()
            ? data.message
            : ok
              ? 'Đăng nhập thành công.'
              : resolveFriendlyHttpError(response, 'Mật khẩu không hợp lệ hoặc thông tin đăng nhập không đúng.'),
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
        message: 'Không thể kết nối máy chủ.',
      };
    }
  }

  public async signUpStudent(input: StudentRegisterInput): Promise<AuthOperationResult> {
    try {
      const response = await fetchApiWithTimeout('/api/auth/register', {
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
      const { isJson, data } = await parseJsonSafe(response);
      if (!isJson) {
        return {
          ok: false,
          status: 'SERVICE_UNAVAILABLE',
          message: 'Không thể kết nối máy chủ. Máy chủ API chưa sẵn sàng hoặc đang gặp sự cố.',
        };
      }
      const ok = Boolean(data.ok) && response.ok;
      return {
        ok,
        status: (data.status as AuthOperationResult['status']) ?? (ok ? 'SUCCESS' : 'ERROR'),
        code: typeof data.code === 'string' ? data.code : undefined,
        message:
          typeof data.message === 'string' && data.message.trim()
            ? data.message
            : ok
              ? 'Đăng ký học sinh thành công.'
              : resolveFriendlyHttpError(response, 'Không thể tạo tài khoản học sinh. Vui lòng kiểm tra lại thông tin.'),
        user: data.user as AuthOperationResult['user'],
        session: data.session as AuthOperationResult['session'],
        accessToken: typeof data.accessToken === 'string' ? data.accessToken : undefined,
        studentProfile: data.studentProfile as AuthOperationResult['studentProfile'],
      };
    } catch {
      return {
        ok: false,
        status: 'SERVICE_UNAVAILABLE',
        message: 'Không thể kết nối máy chủ.',
      };
    }
  }

  public async signUpTeacher(input: TeacherRegisterInput): Promise<AuthOperationResult> {
    try {
      const response = await fetchApiWithTimeout('/api/auth/register', {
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
      const { isJson, data } = await parseJsonSafe(response);
      if (!isJson) {
        return {
          ok: false,
          status: 'SERVICE_UNAVAILABLE',
          message: 'Không thể kết nối máy chủ. Máy chủ API chưa sẵn sàng hoặc đang gặp sự cố.',
        };
      }
      const ok = Boolean(data.ok) && response.ok;
      return {
        ok,
        status:
          (data.status as AuthOperationResult['status']) ??
          (ok ? 'PENDING_VERIFICATION' : 'ERROR'),
        code: typeof data.code === 'string' ? data.code : undefined,
        message:
          typeof data.message === 'string' && data.message.trim()
            ? data.message
            : ok
              ? 'Tài khoản giáo viên đang chờ phê duyệt.'
              : resolveFriendlyHttpError(response, 'Không thể gửi yêu cầu đăng ký giáo viên.'),
        user: data.user as AuthOperationResult['user'],
        teacherProfile: data.teacherProfile as AuthOperationResult['teacherProfile'],
      };
    } catch {
      return {
        ok: false,
        status: 'SERVICE_UNAVAILABLE',
        message: 'Không thể kết nối máy chủ.',
      };
    }
  }

  public async bootstrapSuperAdmin(input: OwnerBootstrapInput): Promise<AuthOperationResult> {
    try {
      const response = await fetchApiWithTimeout('/api/admin/bootstrap', {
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
      const { isJson, data } = await parseJsonSafe(response);
      if (!isJson) {
        return {
          ok: false,
          status: 'SERVICE_UNAVAILABLE',
          message: 'Không thể kết nối máy chủ.',
        };
      }
      const ok = Boolean(data.ok) && response.ok;
      return {
        ok,
        status: (data.status as AuthOperationResult['status']) ?? (ok ? 'SUCCESS' : 'ERROR'),
        code: typeof data.code === 'string' ? data.code : undefined,
        message:
          typeof data.message === 'string' && data.message.trim()
            ? data.message
            : ok
              ? 'Khởi tạo Super Admin thành công.'
              : resolveFriendlyHttpError(response, 'Không thể khởi tạo tài khoản Super Admin.'),
        user: data.user as AuthOperationResult['user'],
        session: data.session as AuthOperationResult['session'],
        accessToken: typeof data.accessToken === 'string' ? data.accessToken : undefined,
      };
    } catch {
      return {
        ok: false,
        status: 'SERVICE_UNAVAILABLE',
        message: 'Không thể kết nối máy chủ.',
      };
    }
  }

  public async getCurrentSession(accessToken: string): Promise<AuthOperationResult> {
    try {
      const response = await fetchApiWithTimeout('/api/auth/me', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const { isJson, data } = await parseJsonSafe(response);
      if (!isJson) {
        return {
          ok: false,
          status: 'SERVICE_UNAVAILABLE',
          message: 'Không thể kết nối máy chủ.',
        };
      }
      const ok = Boolean(data.ok) && response.ok;
      return {
        ok,
        status: (data.status as AuthOperationResult['status']) ?? (ok ? 'SUCCESS' : 'ERROR'),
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
        message: 'Không thể kết nối máy chủ.',
      };
    }
  }

  public async sendHeartbeat(accessToken: string, route?: string): Promise<boolean> {
    try {
      const response = await fetchApiWithTimeout('/api/auth/heartbeat', {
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
      return true;
    }
  }

  public async requestPasswordReset(identifier: string): Promise<AuthOperationResult> {
    try {
      const response = await fetchApiWithTimeout('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      const { isJson, data } = await parseJsonSafe(response);
      if (!isJson) {
        return {
          ok: false,
          status: 'SERVICE_UNAVAILABLE',
          message: 'Không thể kết nối máy chủ.',
        };
      }
      return {
        ok: Boolean(data.ok) && response.ok,
        status: response.ok ? 'SUCCESS' : 'ERROR',
        message:
          typeof data.message === 'string' && data.message.trim()
            ? data.message
            : 'Yêu cầu đặt lại mật khẩu đã được ghi nhận.',
      };
    } catch {
      return {
        ok: false,
        status: 'SERVICE_UNAVAILABLE',
        message: 'Không thể kết nối máy chủ.',
      };
    }
  }

  public async signOut(accessToken: string | null): Promise<void> {
    if (!accessToken) return;
    try {
      await fetchApiWithTimeout('/api/auth/logout', {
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