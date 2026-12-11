import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import {
  countSuperAdmins,
  getNumericSetting,
  isBootstrapLocked,
  recordLoginEvent,
  type DbSessionRow,
  type DbUserRow,
  type ServerUserRole,
} from './db.ts';
import {
  extractBearerToken,
  extractClientIp,
  generateId,
  generateSessionToken,
  hashPassword,
  hashToken,
  isStrongPassword,
  isValidClassCode,
  isValidEmail,
  isValidInviteCode,
  isValidLoginIdentifier,
  normalizeIdentifier,
  sanitizeUserAgent,
  verifyPassword,
  type SlidingWindowRateLimiter,
} from './security.ts';
import {
  checkUserAccessGrant,
  createNotification,
  getAccessPolicySettings,
  notifyAllSuperAdmins,
  redeemAccessCodeInTransaction,
  validateAccessCodeOnly,
} from './accessControlService.ts';
import { sendPasswordResetEmail } from './emailService.ts';

function resolveAppBaseUrl(req: Request): string {
  const envUrl = (process.env.APP_BASE_URL ?? '').trim().replace(/\/+$/, '');
  if (envUrl) return envUrl;
  const host = req.headers.host || 'localhost:3000';
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  return `${proto}://${host}`;
}

export interface AuthContext {
  user: DbUserRow;
  session: DbSessionRow;
}

export function formatAuthResponsePayload(
  db: DatabaseSync,
  user: DbUserRow,
  session?: { expiresAt: string; accessToken: string },
) {
  const baseUser = {
    id: user.id,
    displayName: user.display_name,
    loginIdentifier: user.login_identifier,
    email: user.email,
    role: user.role,
    accountStatus: user.account_status,
    organization: user.organization,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };

  const characterRow =
    user.role === 'STUDENT'
      ? (db.prepare(`SELECT * FROM characters WHERE user_id = ?`).get(user.id) as
          | {
              id: string;
              user_id: string;
              display_name: string;
              base_character_id: string;
              gender: 'MALE' | 'FEMALE';
              skin_tone_id: string;
              hair_style_id: string;
              hair_color_id: string;
              face_id: string;
              outfit_id: string;
              accessory_ids_json: string;
              animation_profile_id: string;
              version: number;
              created_at: string;
              updated_at: string;
            }
          | undefined)
      : undefined;

  let studentCharacter:
    | {
        id: string;
        userId: string;
        displayName: string;
        baseCharacterId: string;
        gender: 'MALE' | 'FEMALE';
        skinToneId: string;
        hairStyleId: string;
        hairColorId: string;
        faceId: string;
        outfitId: string;
        accessoryIds: string[];
        animationProfileId: string;
        version: number;
        createdAt: string;
        updatedAt: string;
      }
    | undefined;

  if (characterRow) {
    let accessoryIds: string[] = [];
    try {
      const parsed = JSON.parse(characterRow.accessory_ids_json);
      if (Array.isArray(parsed)) accessoryIds = parsed.map(String);
    } catch {
      accessoryIds = [];
    }
    studentCharacter = {
      id: characterRow.id,
      userId: characterRow.user_id,
      displayName: characterRow.display_name,
      baseCharacterId: characterRow.base_character_id,
      gender: characterRow.gender,
      skinToneId: characterRow.skin_tone_id,
      hairStyleId: characterRow.hair_style_id,
      hairColorId: characterRow.hair_color_id,
      faceId: characterRow.face_id,
      outfitId: characterRow.outfit_id,
      accessoryIds,
      animationProfileId: characterRow.animation_profile_id,
      version: Number(characterRow.version ?? 1),
      createdAt: characterRow.created_at,
      updatedAt: characterRow.updated_at,
    };
  }

  const passportRow =
    user.role === 'STUDENT'
      ? (db
          .prepare(
            `SELECT passport_id, explorer_code, status, issued_at FROM passports WHERE user_id = ?`,
          )
          .get(user.id) as
          | {
              passport_id: string;
              explorer_code: string;
              status: 'NOT_ISSUED' | 'ISSUING' | 'ISSUED';
              issued_at: string;
            }
          | undefined)
      : undefined;

  const libraryProgressRow =
    user.role === 'STUDENT'
      ? (db
          .prepare(
            `SELECT library_intro_completed, world_map_unlocked FROM library_progress WHERE user_id = ?`,
          )
          .get(user.id) as
          | {
              library_intro_completed: number;
              world_map_unlocked: number;
            }
          | undefined)
      : undefined;

  const hasPassport = Boolean(passportRow);
  const studentProfile =
    user.role === 'STUDENT'
      ? {
          userId: user.id,
          characterCreated: Boolean(user.character_created || studentCharacter),
          schoolIntroCompleted: Boolean(user.school_intro_completed),
          passportReceived: hasPassport,
          passportId: passportRow?.passport_id ?? null,
          explorerCode: passportRow?.explorer_code ?? null,
          passportIssuedAt: passportRow?.issued_at ?? null,
          libraryIntroCompleted: Boolean(hasPassport && libraryProgressRow?.library_intro_completed),
          worldMapUnlocked: Boolean(hasPassport && libraryProgressRow?.world_map_unlocked),
          lastVisitedRoute: user.last_visited_route,
          activeJourneyId: null,
        }
      : undefined;

  let teacherProfile:
    | {
        userId: string;
        verificationStatus: DbUserRow['account_status'];
        organization: string;
        authorizedClassIds: string[];
      }
    | undefined;

  if (user.role === 'TEACHER') {
    const verification = db
      .prepare(`SELECT organization FROM teacher_verifications WHERE user_id = ?`)
      .get(user.id) as { organization: string } | undefined;
    teacherProfile = {
      userId: user.id,
      verificationStatus: user.account_status,
      organization: verification?.organization ?? user.organization ?? '',
      authorizedClassIds: [],
    };
  }

  const grantRow =
    user.role === 'SUPER_ADMIN'
      ? null
      : (db
          .prepare(`SELECT access_status, expires_at, source_type, source_code_id FROM user_access_grants WHERE user_id = ?`)
          .get(user.id) as
          | { access_status: string; expires_at: string | null; source_type: string; source_code_id: string | null }
          | undefined);

  return {
    user: baseUser,
    session: session
      ? {
          authenticationStatus: 'AUTHENTICATED' as const,
          userId: user.id,
          verifiedRole: user.role,
          accountStatus: user.account_status,
          expiresAt: session.expiresAt,
        }
      : undefined,
    accessToken: session?.accessToken,
    accessGrant:
      user.role === 'SUPER_ADMIN'
        ? { status: 'GRANTED', expiresAt: null, sourceType: 'SUPER_ADMIN' }
        : grantRow
          ? {
              status: grantRow.access_status,
              expiresAt: grantRow.expires_at,
              sourceType: grantRow.source_type,
            }
          : { status: 'GRANTED', expiresAt: null, sourceType: 'LEGACY' },
    studentProfile,
    studentCharacter,
    teacherProfile,
  };
}

export function issueUserSession(
  db: DatabaseSync,
  user: DbUserRow,
  req: Request,
): { accessToken: string; expiresAt: string; sessionId: string } {
  const ttlHours = getNumericSetting(db, 'session_ttl_hours', 12);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlHours * 60 * 60 * 1000).toISOString();
  const accessToken = generateSessionToken();
  const tokenHash = hashToken(accessToken);
  const sessionId = generateId('SES');

  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, role, ip_address, user_agent, expires_at, revoked_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
  ).run(
    sessionId,
    user.id,
    tokenHash,
    user.role,
    extractClientIp(req),
    sanitizeUserAgent(req),
    expiresAt,
    now.toISOString(),
  );

  return { accessToken, expiresAt, sessionId };
}

const SESSION_COOKIE_NAME = 'dcds_session';

export function extractSessionToken(req: Request): string | null {
  const bearer = extractBearerToken(req);
  if (bearer) return bearer;
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    if (key === SESSION_COOKIE_NAME) {
      const val = part.slice(idx + 1).trim();
      return val ? decodeURIComponent(val) : null;
    }
  }
  return null;
}

export function setSessionCookie(res: Response, accessToken: string, expiresAt: string): void {
  const maxAgeSec = Math.max(60, Math.floor((Date.parse(expiresAt) - Date.now()) / 1000));
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(accessToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
  );
}

export function authenticateBearerRequest(
  db: DatabaseSync,
  req: Request,
  options?: { allowUnactivatedAccess?: boolean },
): { ok: true; context: AuthContext } | { ok: false; status: number; code: string; message: string } {
  const token = extractSessionToken(req);
  if (!token) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHENTICATED',
      message: 'Phiên đăng nhập không tồn tại hoặc đã kết thúc.',
    };
  }

  const tokenHash = hashToken(token);
  const session = db
    .prepare(`SELECT * FROM sessions WHERE token_hash = ?`)
    .get(tokenHash) as DbSessionRow | undefined;

  if (!session || session.revoked_at) {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_SESSION',
      message: 'Phiên đăng nhập không còn hiệu lực. Vui lòng đăng nhập lại.',
    };
  }

  const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(session.user_id) as
    | DbUserRow
    | undefined;

  if (!user) {
    return {
      ok: false,
      status: 401,
      code: 'USER_NOT_FOUND',
      message: 'Không tìm thấy thông tin tài khoản hợp lệ.',
    };
  }

  const nowIso = new Date().toISOString();
  if (Date.parse(session.expires_at) <= Date.now()) {
    db.prepare(`UPDATE sessions SET revoked_at = ? WHERE id = ?`).run(nowIso, session.id);
    recordLoginEvent(db, {
      userId: user.id,
      identifier: user.login_identifier,
      role: user.role,
      eventType: 'SESSION_EXPIRED',
      ipAddress: extractClientIp(req),
      userAgent: sanitizeUserAgent(req),
    });
    return {
      ok: false,
      status: 401,
      code: 'SESSION_EXPIRED',
      message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.',
    };
  }

  if (user.account_status === 'SUSPENDED') {
    db.prepare(`UPDATE sessions SET revoked_at = ? WHERE id = ?`).run(nowIso, session.id);
    return {
      ok: false,
      status: 403,
      code: 'ACCOUNT_SUSPENDED',
      message: 'Tài khoản đang bị tạm khóa. Vui lòng liên hệ quản trị viên.',
    };
  }

  if (!options?.allowUnactivatedAccess && user.role !== 'SUPER_ADMIN') {
    const grantCheck = checkUserAccessGrant(db, user.id, user.role);
    if (!grantCheck.allowed) {
      if (grantCheck.code === 'ACCESS_REVOKED' || grantCheck.code === 'ACCESS_EXPIRED' || grantCheck.code === 'ACCESS_LOCKED') {
        db.prepare(`UPDATE sessions SET revoked_at = ? WHERE id = ?`).run(nowIso, session.id);
      }
      return {
        ok: false,
        status: 403,
        code: grantCheck.code ?? 'ACCESS_DENIED',
        message: grantCheck.message ?? 'Tài khoản chưa có quyền truy cập hợp lệ.',
      };
    }
  }

  return { ok: true, context: { user, session } };
}

export function createAuthRouter(
  db: DatabaseSync,
  loginLimiter: SlidingWindowRateLimiter,
  registerLimiter: SlidingWindowRateLimiter,
): Router {
  const router = Router();

  router.get('/status', (_req: Request, res: Response) => {
    const superAdminCount = countSuperAdmins(db);
    const policy = getAccessPolicySettings(db);
    res.json({
      backendConnected: true,
      superAdminInitialized: superAdminCount > 0,
      bootstrapLocked: isBootstrapLocked(db),
      bootstrapTokenRequired: Boolean((process.env.SUPER_ADMIN_BOOTSTRAP_TOKEN ?? '').trim()),
      accessPolicy: policy,
      settings: {
        recentActivityMinutes: getNumericSetting(db, 'recent_activity_minutes', 5),
        heartbeatSeconds: getNumericSetting(db, 'heartbeat_seconds', 60),
      },
    });
  });

  // Public access policy check for Auth & Activation pages
  router.get('/access-policy', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      policy: getAccessPolicySettings(db),
    });
  });

  // Read-only access code validation (NEVER decrements used_count)
  router.post('/validate-access-code', (req: Request, res: Response) => {
    const ip = extractClientIp(req);
    const limit = registerLimiter.check(`validate-code:${ip}`);
    if (!limit.allowed) {
      res.status(429).json({
        ok: false,
        valid: false,
        code: 'RATE_LIMITED',
        message: `Bạn kiểm tra mã quá nhanh. Vui lòng thử lại sau ${limit.retryAfterSeconds} giây.`,
      });
      return;
    }
    registerLimiter.recordAttempt(`validate-code:${ip}`);

    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawCode = typeof body.accessCode === 'string' ? body.accessCode : '';
    const roleRaw = String(body.role ?? 'STUDENT').trim().toUpperCase();
    const expectedRole: 'STUDENT' | 'TEACHER' = roleRaw === 'TEACHER' ? 'TEACHER' : 'STUDENT';
    const email = typeof body.email === 'string' ? body.email.trim() : null;
    const requireSessionType = Boolean(body.requireSessionType);

    const check = validateAccessCodeOnly(db, {
      rawCode,
      expectedRole,
      email,
      requireSessionType,
    });

    if (!check.ok || !check.row) {
      res.status(400).json({
        ok: false,
        valid: false,
        code: check.code ?? 'INVALID_ACCESS_CODE',
        message: check.message,
      });
      return;
    }

    let className: string | null = null;
    let classCode: string | null = null;
    let gradeLevel: number | null = null;
    if (check.row.class_id) {
      const sc = db
        .prepare(
          `SELECT class_name, class_code, grade_level FROM school_classes WHERE id = ? OR UPPER(class_code) = UPPER(?)`,
        )
        .get(check.row.class_id, check.row.class_id) as
        | { class_name: string; class_code: string; grade_level: number }
        | undefined;
      if (sc) {
        className = sc.class_name;
        classCode = sc.class_code;
        gradeLevel = sc.grade_level;
      } else {
        const cls = db
          .prepare(`SELECT class_name, join_code FROM teacher_classes WHERE class_id = ?`)
          .get(check.row.class_id) as { class_name: string; join_code: string } | undefined;
        className = cls?.class_name ?? null;
        classCode = cls?.join_code ?? null;
      }
    }

    res.json({
      ok: true,
      valid: true,
      message: 'Mã truy cập hợp lệ và sẵn sàng kích hoạt.',
      details: {
        label: check.row.label,
        codeType: check.row.code_type,
        targetRole: check.row.target_role,
        className,
        classCode,
        gradeLevel,
        remainingUses: Math.max(0, check.row.max_uses - check.row.used_count),
        expiresAt: check.row.registration_expires_at,
        accessDurationDays: check.row.access_duration_days,
      },
    });
  });

  // Activate access for an existing account (supports either Bearer/cookie session OR identifier+password)
  router.post('/activate-access', (req: Request, res: Response) => {
    const ip = extractClientIp(req);
    const ua = sanitizeUserAgent(req);
    const limit = registerLimiter.check(`activate:${ip}`);
    if (!limit.allowed) {
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        message: `Thao tác quá nhanh. Vui lòng thử lại sau ${limit.retryAfterSeconds} giây.`,
      });
      return;
    }
    registerLimiter.recordAttempt(`activate:${ip}`);

    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawCode = typeof body.accessCode === 'string' ? body.accessCode.trim() : '';
    if (!rawCode) {
      res.status(400).json({ ok: false, code: 'ACCESS_CODE_REQUIRED', message: 'Vui lòng nhập mã truy cập.' });
      return;
    }

    let targetUser: DbUserRow | undefined;
    const auth = authenticateBearerRequest(db, req, { allowUnactivatedAccess: true });
    if (auth.ok) {
      targetUser = auth.context.user;
    } else {
      const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!rawIdentifier || !password) {
        res.status(401).json({
          ok: false,
          code: 'CREDENTIALS_REQUIRED',
          message: 'Vui lòng đăng nhập hoặc nhập tài khoản và mật khẩu cùng mã truy cập.',
        });
        return;
      }
      const normalized = normalizeIdentifier(rawIdentifier);
      const found = db
        .prepare(`SELECT * FROM users WHERE login_identifier = ? OR email = ?`)
        .get(normalized, normalized) as DbUserRow | undefined;
      if (!found || !verifyPassword(password, found.password_hash)) {
        res.status(401).json({
          ok: false,
          code: 'INVALID_CREDENTIALS',
          message: 'Thông tin tài khoản hoặc mật khẩu không chính xác.',
        });
        return;
      }
      targetUser = found;
    }

    if (targetUser.role === 'SUPER_ADMIN') {
      res.json({ ok: true, message: 'Tài khoản Super Admin luôn có quyền truy cập đầy đủ.' });
      return;
    }
    if (targetUser.account_status === 'SUSPENDED' || targetUser.account_status === 'REJECTED') {
      res.status(403).json({
        ok: false,
        code: 'ACCOUNT_SUSPENDED',
        message: 'Tài khoản hiện đang bị khóa. Vui lòng liên hệ quản trị viên.',
      });
      return;
    }

    const expectedRole: 'STUDENT' | 'TEACHER' = targetUser.role === 'TEACHER' ? 'TEACHER' : 'STUDENT';
    let redemptionResult: ReturnType<typeof redeemAccessCodeInTransaction>;

    db.exec('BEGIN IMMEDIATE');
    try {
      redemptionResult = redeemAccessCodeInTransaction(db, {
        rawCode,
        userId: targetUser.id,
        expectedRole,
        email: targetUser.email ?? targetUser.login_identifier,
      });
      if (!redemptionResult.ok) {
        db.exec('ROLLBACK');
        res.status(403).json({
          ok: false,
          code: redemptionResult.code ?? 'ACCESS_CODE_INVALID',
          message: redemptionResult.message,
        });
        return;
      }
      recordLoginEvent(db, {
        userId: targetUser.id,
        identifier: targetUser.login_identifier,
        role: targetUser.role,
        eventType: 'ACCOUNT_REACTIVATED',
        ipAddress: ip,
        userAgent: ua,
        metadata: { via: 'ACCESS_ACTIVATED', accessCodeId: redemptionResult.accessCodeId, linkedClassCode: redemptionResult.linkedClassCode },
      });
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const refreshedUser = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetUser.id) as unknown as DbUserRow;
    const issued = issueUserSession(db, refreshedUser, req);
    setSessionCookie(res, issued.accessToken, issued.expiresAt);
    res.json({
      ok: true,
      status: 'SUCCESS',
      message: 'Kích hoạt quyền truy cập thành công! Hành trình di sản đã được mở khóa.',
      linkedClassCode: redemptionResult.linkedClassCode ?? null,
      ...formatAuthResponsePayload(db, refreshedUser, issued),
    });
  });

  router.post('/register', (req: Request, res: Response) => {
    const ip = extractClientIp(req);
    const ua = sanitizeUserAgent(req);
    const limit = registerLimiter.check(`reg:${ip}`);
    if (!limit.allowed) {
      res.status(429).json({
        ok: false,
        status: 'ERROR',
        code: 'RATE_LIMITED',
        message: `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${limit.retryAfterSeconds} giây.`,
      });
      return;
    }
    registerLimiter.recordAttempt(`reg:${ip}`);

    const body = (req.body ?? {}) as Record<string, unknown>;
    const requestedRole = String(body.role ?? '').trim().toUpperCase();

    // Public registration strictly permits STUDENT and TEACHER only — NEVER SUPER_ADMIN
    if (requestedRole !== 'STUDENT' && requestedRole !== 'TEACHER') {
      res.status(403).json({
        ok: false,
        status: 'ERROR',
        code: 'FORBIDDEN_ROLE',
        message: 'Vai trò đăng ký không hợp lệ. Chỉ hỗ trợ đăng ký tài khoản Học sinh hoặc Giáo viên.',
      });
      return;
    }

    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

    if (!isStrongPassword(password, 8)) {
      res.status(400).json({
        ok: false,
        status: 'ERROR',
        message: 'Mật khẩu cần ít nhất 8 ký tự, gồm cả chữ cái và chữ số.',
      });
      return;
    }

    if (password !== confirmPassword) {
      res.status(400).json({
        ok: false,
        status: 'ERROR',
        message: 'Mật khẩu xác nhận chưa trùng khớp.',
      });
      return;
    }

    const now = new Date().toISOString();
    const policy = getAccessPolicySettings(db);

    if (policy.registrationPolicy === 'CLOSED' || policy.registrationPolicy === 'ADMIN_ONLY') {
      res.status(403).json({
        ok: false,
        status: 'ERROR',
        code: 'REGISTRATION_CLOSED',
        message:
          policy.registrationPolicy === 'ADMIN_ONLY'
            ? 'Hệ thống hiện chỉ mở tạo tài khoản do Quản trị viên cấp trực tiếp.'
            : 'Hệ thống đang tạm đóng đăng ký mới. Vui lòng liên hệ quản trị viên để được hỗ trợ.',
      });
      return;
    }

    if (requestedRole === 'STUDENT') {
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
      const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
      const classCode = typeof body.classCode === 'string' ? body.classCode.trim() : '';
      const accessCode = typeof body.accessCode === 'string' ? body.accessCode.trim() : '';

      if (displayName.length < 2 || displayName.length > 40) {
        res.status(400).json({
          ok: false,
          status: 'ERROR',
          message: 'Tên hiển thị học sinh cần từ 2 đến 40 ký tự.',
        });
        return;
      }

      if (!isValidLoginIdentifier(rawIdentifier)) {
        res.status(400).json({
          ok: false,
          status: 'ERROR',
          message: 'Tên đăng nhập (không dấu, 3–40 ký tự) hoặc email chưa hợp lệ.',
        });
        return;
      }

      if (classCode && !isValidClassCode(classCode)) {
        res.status(400).json({
          ok: false,
          status: 'ERROR',
          message: 'Mã lớp học chưa đúng định dạng (2–16 ký tự chữ, số hoặc dấu gạch ngang, ví dụ: 6A1, 7A1, 8A1).',
        });
        return;
      }

      const normalized = normalizeIdentifier(rawIdentifier);
      const email = isValidEmail(normalized) ? normalized : null;

      if (policy.registrationPolicy === 'ACCESS_CODE_REQUIRED' && !accessCode) {
        res.status(403).json({
          ok: false,
          status: 'ERROR',
          code: 'ACCESS_CODE_REQUIRED',
          message: 'Đăng ký hiện yêu cầu Mã truy cập hợp lệ do quản trị viên hoặc giáo viên cấp.',
        });
        return;
      }

      if (accessCode) {
        const preCheck = validateAccessCodeOnly(db, {
          rawCode: accessCode,
          expectedRole: 'STUDENT',
          email: email ?? normalized,
        });
        if (!preCheck.ok) {
          res.status(403).json({
            ok: false,
            status: 'ERROR',
            code: preCheck.code ?? 'ACCESS_CODE_INVALID',
            message: preCheck.message,
          });
          return;
        }
      }

      const existing = db
        .prepare(`SELECT id FROM users WHERE login_identifier = ? OR (email IS NOT NULL AND email = ?)`)
        .get(normalized, normalized) as { id: string } | undefined;

      if (existing) {
        res.status(409).json({
          ok: false,
          status: 'ERROR',
          code: 'IDENTIFIER_EXISTS',
          message: 'Tên đăng nhập hoặc email này đã được sử dụng.',
        });
        return;
      }

      const userId = generateId('STU');
      const passwordHash = hashPassword(password);

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(
          `INSERT INTO users
            (id, login_identifier, email, display_name, password_hash, role, account_status, class_code, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'STUDENT', 'ACTIVE', ?, ?, ?)`,
        ).run(userId, normalized, email, displayName, passwordHash, classCode || null, now, now);

        db.prepare(
          `INSERT INTO user_roles (id, user_id, role, granted_by, granted_at) VALUES (?, ?, 'STUDENT', 'SELF_REGISTER', ?)`,
        ).run(generateId('ROL'), userId, now);

        db.prepare(
          `INSERT INTO user_activity (user_id, last_login_at, last_seen_at, last_route, updated_at) VALUES (?, ?, ?, '/student/character', ?)`,
        ).run(userId, now, now, now);

        if (accessCode) {
          const redeem = redeemAccessCodeInTransaction(db, {
            rawCode: accessCode,
            userId,
            expectedRole: 'STUDENT',
            email: email ?? normalized,
          });
          if (!redeem.ok) {
            db.exec('ROLLBACK');
            res.status(403).json({
              ok: false,
              status: 'ERROR',
              code: redeem.code ?? 'ACCESS_CODE_INVALID',
              message: redeem.message,
            });
            return;
          }
        } else {
          db.prepare(
            `INSERT INTO user_access_grants
              (user_id, access_status, source_type, source_code_id, granted_by, granted_at, expires_at, revoked_at, revoke_reason, updated_at)
             VALUES (?, 'GRANTED', 'OPEN_REGISTRATION', NULL, 'SYSTEM', ?, NULL, NULL, NULL, ?)`,
          ).run(userId, now, now);
        }

        recordLoginEvent(db, {
          userId,
          identifier: normalized,
          role: 'STUDENT',
          eventType: 'ACCOUNT_CREATED',
          ipAddress: ip,
          userAgent: ua,
          metadata: { usedAccessCode: Boolean(accessCode) },
          createdAt: now,
        });

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      const createdUser = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as unknown as DbUserRow;
      const issued = issueUserSession(db, createdUser, req);

      recordLoginEvent(db, {
        userId,
        identifier: normalized,
        role: 'STUDENT',
        eventType: 'LOGIN_SUCCESS',
        ipAddress: ip,
        userAgent: ua,
        metadata: { via: 'REGISTER_AUTO_LOGIN' },
      });

      setSessionCookie(res, issued.accessToken, issued.expiresAt);
      res.status(201).json({
        ok: true,
        status: 'SUCCESS',
        message: 'Tạo tài khoản học sinh thành công! Chào mừng bạn bắt đầu hành trình di sản.',
        ...formatAuthResponsePayload(db, createdUser, issued),
      });
      return;
    }

    // TEACHER registration -> PENDING_VERIFICATION (or ACTIVE if teacher_approval_required=false with valid TEACHER code)
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const rawWorkEmail = typeof body.workEmail === 'string' ? body.workEmail.trim() : '';
    const organization = typeof body.organization === 'string' ? body.organization.trim() : '';
    const inviteCode = typeof body.inviteCode === 'string' ? body.inviteCode.trim() : '';
    const teacherAccessCode =
      (typeof body.accessCode === 'string' && body.accessCode.trim()) || inviteCode;

    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({
        ok: false,
        status: 'ERROR',
        message: 'Họ và tên giáo viên cần từ 2 đến 80 ký tự.',
      });
      return;
    }

    if (!isValidEmail(rawWorkEmail)) {
      res.status(400).json({
        ok: false,
        status: 'ERROR',
        message: 'Địa chỉ email công việc chưa đúng định dạng.',
      });
      return;
    }

    if (organization.length < 2 || organization.length > 100) {
      res.status(400).json({
        ok: false,
        status: 'ERROR',
        message: 'Đơn vị công tác cần từ 2 đến 100 ký tự.',
      });
      return;
    }

    if (inviteCode && !isValidInviteCode(inviteCode)) {
      res.status(400).json({
        ok: false,
        status: 'ERROR',
        message: 'Định dạng mã mời không hợp lệ (6–24 ký tự chữ, số hoặc dấu gạch ngang).',
      });
      return;
    }

    const normalizedEmail = normalizeIdentifier(rawWorkEmail);
    const mustRequireTeacherCode =
      policy.registrationPolicy === 'ACCESS_CODE_REQUIRED' || policy.teacherCodeRequired;

    if (mustRequireTeacherCode && !teacherAccessCode) {
      res.status(403).json({
        ok: false,
        status: 'ERROR',
        code: 'ACCESS_CODE_REQUIRED',
        message: 'Đăng ký tài khoản giáo viên hiện yêu cầu Mã truy cập giáo viên do quản trị viên cấp.',
      });
      return;
    }

    if (teacherAccessCode) {
      const checkCode = validateAccessCodeOnly(db, {
        rawCode: teacherAccessCode,
        expectedRole: 'TEACHER',
        email: normalizedEmail,
      });
      if (!checkCode.ok && mustRequireTeacherCode) {
        res.status(403).json({
          ok: false,
          status: 'ERROR',
          code: checkCode.code ?? 'ACCESS_CODE_INVALID',
          message: checkCode.message,
        });
        return;
      }
    }

    const existingTeacher = db
      .prepare(`SELECT id FROM users WHERE login_identifier = ? OR email = ?`)
      .get(normalizedEmail, normalizedEmail) as { id: string } | undefined;

    if (existingTeacher) {
      res.status(409).json({
        ok: false,
        status: 'ERROR',
        code: 'IDENTIFIER_EXISTS',
        message: 'Email công việc này đã được đăng ký trong hệ thống.',
      });
      return;
    }

    const userId = generateId('TCH');
    const passwordHash = hashPassword(password);
    let redeemedTeacherCode = false;

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `INSERT INTO users
          (id, login_identifier, email, display_name, password_hash, role, account_status, organization, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'TEACHER', 'PENDING_VERIFICATION', ?, ?, ?)`,
      ).run(userId, normalizedEmail, normalizedEmail, fullName, passwordHash, organization, now, now);

      db.prepare(
        `INSERT INTO user_roles (id, user_id, role, granted_by, granted_at) VALUES (?, ?, 'TEACHER', 'PENDING_REVIEW', ?)`,
      ).run(generateId('ROL'), userId, now);

      db.prepare(
        `INSERT INTO teacher_verifications
          (id, user_id, work_email, organization, invite_code, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'PENDING', ?, ?)`,
      ).run(generateId('TVR'), userId, normalizedEmail, organization, teacherAccessCode || null, now, now);

      db.prepare(
        `INSERT INTO user_activity (user_id, last_login_at, last_seen_at, last_route, updated_at) VALUES (?, NULL, NULL, NULL, ?)`,
      ).run(userId, now);

      if (teacherAccessCode) {
        const redeem = redeemAccessCodeInTransaction(db, {
          rawCode: teacherAccessCode,
          userId,
          expectedRole: 'TEACHER',
          email: normalizedEmail,
        });
        if (redeem.ok) {
          redeemedTeacherCode = true;
        } else if (mustRequireTeacherCode) {
          db.exec('ROLLBACK');
          res.status(403).json({
            ok: false,
            status: 'ERROR',
            code: redeem.code ?? 'ACCESS_CODE_INVALID',
            message: redeem.message,
          });
          return;
        }
      }

      if (!policy.teacherApprovalRequired && redeemedTeacherCode) {
        db.prepare(`UPDATE users SET account_status = 'ACTIVE', updated_at = ? WHERE id = ?`).run(now, userId);
        db.prepare(
          `UPDATE teacher_verifications SET status = 'APPROVED', reviewed_by = 'ACCESS_CODE_AUTO', reviewed_at = ?, updated_at = ? WHERE user_id = ?`,
        ).run(now, now, userId);
      }

      recordLoginEvent(db, {
        userId,
        identifier: normalizedEmail,
        role: 'TEACHER',
        eventType: 'ACCOUNT_CREATED',
        ipAddress: ip,
        userAgent: ua,
        metadata: {
          verificationStatus: !policy.teacherApprovalRequired && redeemedTeacherCode ? 'ACTIVE' : 'PENDING_VERIFICATION',
          usedAccessCode: redeemedTeacherCode,
        },
        createdAt: now,
      });

      notifyAllSuperAdmins(db, {
        category: 'TEACHER_APPROVAL',
        title: 'Yêu cầu xác minh giáo viên mới',
        message: `${fullName} (${organization}) vừa đăng ký tài khoản giáo viên.`,
        linkRoute: '/admin/teachers',
        dedupeKeyPrefix: `teacher-reg:${userId}`,
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const createdTeacher = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as unknown as DbUserRow;
    if (createdTeacher.account_status === 'ACTIVE') {
      const issued = issueUserSession(db, createdTeacher, req);
      setSessionCookie(res, issued.accessToken, issued.expiresAt);
      res.status(201).json({
        ok: true,
        status: 'SUCCESS',
        message: 'Đăng ký và kích hoạt tài khoản giáo viên thành công.',
        ...formatAuthResponsePayload(db, createdTeacher, issued),
      });
      return;
    }

    res.status(201).json({
      ok: true,
      status: 'PENDING_VERIFICATION',
      message:
        'Đăng ký thành công. Tài khoản giáo viên đang chờ quản trị viên xác nhận trước khi mở quyền truy cập.',
      ...formatAuthResponsePayload(db, createdTeacher),
    });
  });

  router.post('/login', (req: Request, res: Response) => {
    const ip = extractClientIp(req);
    const ua = sanitizeUserAgent(req);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const portalRole = typeof body.portalRole === 'string' ? body.portalRole.trim().toLowerCase() : '';
    const portalMode = typeof body.portalMode === 'string' ? body.portalMode.trim().toLowerCase() : 'standard';

    if (!rawIdentifier || !password) {
      res.status(400).json({
        ok: false,
        status: 'ERROR',
        message: 'Vui lòng nhập đầy đủ thông tin đăng nhập và mật khẩu.',
      });
      return;
    }

    const normalized = normalizeIdentifier(rawIdentifier);
    const rateKey = `login:${ip}:${normalized}`;
    const limit = loginLimiter.check(rateKey);
    if (!limit.allowed) {
      recordLoginEvent(db, {
        identifier: normalized,
        eventType: 'LOGIN_FAILED',
        ipAddress: ip,
        userAgent: ua,
        errorCode: 'RATE_LIMITED',
      });
      res.status(429).json({
        ok: false,
        status: 'ERROR',
        code: 'RATE_LIMITED',
        message: `Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${limit.retryAfterSeconds} giây.`,
      });
      return;
    }

    const user = db
      .prepare(`SELECT * FROM users WHERE login_identifier = ? OR email = ?`)
      .get(normalized, normalized) as DbUserRow | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      loginLimiter.recordAttempt(rateKey);
      recordLoginEvent(db, {
        userId: user?.id ?? null,
        identifier: normalized,
        role: user?.role ?? null,
        eventType: 'LOGIN_FAILED',
        ipAddress: ip,
        userAgent: ua,
        errorCode: 'INVALID_CREDENTIALS',
      });
      res.status(401).json({
        ok: false,
        status: 'ERROR',
        code: 'INVALID_CREDENTIALS',
        message: 'Thông tin đăng nhập hoặc mật khẩu không chính xác.',
      });
      return;
    }

    // Account status verification (server-authoritative)
    if (user.account_status === 'PENDING_VERIFICATION') {
      recordLoginEvent(db, {
        userId: user.id,
        identifier: normalized,
        role: user.role,
        eventType: 'LOGIN_FAILED',
        ipAddress: ip,
        userAgent: ua,
        errorCode: 'PENDING_VERIFICATION',
      });
      res.status(403).json({
        ok: false,
        status: 'PENDING_VERIFICATION',
        code: 'PENDING_VERIFICATION',
        message: 'Tài khoản đang chờ xác nhận.',
      });
      return;
    }

    if (user.account_status === 'SUSPENDED') {
      recordLoginEvent(db, {
        userId: user.id,
        identifier: normalized,
        role: user.role,
        eventType: 'LOGIN_FAILED',
        ipAddress: ip,
        userAgent: ua,
        errorCode: 'ACCOUNT_SUSPENDED',
      });
      res.status(403).json({
        ok: false,
        status: 'ERROR',
        code: 'ACCOUNT_SUSPENDED',
        message: 'Tài khoản đang bị tạm khóa. Vui lòng liên hệ quản trị viên.',
      });
      return;
    }

    if (user.account_status === 'REJECTED') {
      recordLoginEvent(db, {
        userId: user.id,
        identifier: normalized,
        role: user.role,
        eventType: 'LOGIN_FAILED',
        ipAddress: ip,
        userAgent: ua,
        errorCode: 'ACCOUNT_REJECTED',
      });
      res.status(403).json({
        ok: false,
        status: 'ERROR',
        code: 'ACCOUNT_REJECTED',
        message: 'Yêu cầu xác minh tài khoản chưa được phê duyệt.',
      });
      return;
    }

    // Portal role compatibility check
    if (portalMode === 'admin' && user.role !== 'SUPER_ADMIN') {
      recordLoginEvent(db, {
        userId: user.id,
        identifier: normalized,
        role: user.role,
        eventType: 'LOGIN_FAILED',
        ipAddress: ip,
        userAgent: ua,
        errorCode: 'ADMIN_ROLE_REQUIRED',
      });
      res.status(403).json({
        ok: false,
        status: 'ERROR',
        code: 'ADMIN_ROLE_REQUIRED',
        message: 'Tài khoản này không có quyền truy cập Cổng Quản trị Hệ thống.',
      });
      return;
    }

    if (portalMode !== 'admin' && user.role !== 'SUPER_ADMIN') {
      if (portalRole === 'teacher' && user.role !== 'TEACHER') {
        recordLoginEvent(db, {
          userId: user.id,
          identifier: normalized,
          role: user.role,
          eventType: 'LOGIN_FAILED',
          ipAddress: ip,
          userAgent: ua,
          errorCode: 'ROLE_MISMATCH',
        });
        res.status(403).json({
          ok: false,
          status: 'ERROR',
          code: 'ROLE_MISMATCH',
          message: 'Tài khoản chưa được cấp quyền giáo viên.',
        });
        return;
      }

      if (portalRole === 'student' && user.role !== 'STUDENT') {
        recordLoginEvent(db, {
          userId: user.id,
          identifier: normalized,
          role: user.role,
          eventType: 'LOGIN_FAILED',
          ipAddress: ip,
          userAgent: ua,
          errorCode: 'ROLE_MISMATCH',
        });
        res.status(403).json({
          ok: false,
          status: 'ERROR',
          code: 'ROLE_MISMATCH',
          message: 'Tài khoản này thuộc vai trò giáo viên. Vui lòng chọn vai trò Giáo viên để đăng nhập.',
        });
        return;
      }
    }

    // Access grant & Mode 2 (Session Code Per Login) enforcement for non-admin accounts
    if (user.role !== 'SUPER_ADMIN') {
      const policy = getAccessPolicySettings(db);
      const inlineAccessCode =
        (typeof body.sessionAccessCode === 'string' && body.sessionAccessCode.trim()) ||
        (typeof body.accessCode === 'string' && body.accessCode.trim()) ||
        '';

      if (policy.loginMode === 'SESSION_CODE_PER_LOGIN') {
        if (!inlineAccessCode) {
          res.status(403).json({
            ok: false,
            status: 'ERROR',
            code: 'SESSION_CODE_REQUIRED',
            message: 'Hệ thống đang bật chế độ Mã phiên truy cập. Vui lòng nhập Mã phiên hợp lệ để đăng nhập.',
          });
          return;
        }
        const sessionCheck = validateAccessCodeOnly(db, {
          rawCode: inlineAccessCode,
          expectedRole: user.role === 'TEACHER' ? 'TEACHER' : 'STUDENT',
          email: user.email ?? user.login_identifier,
          requireSessionType: true,
        });
        if (!sessionCheck.ok) {
          res.status(403).json({
            ok: false,
            status: 'ERROR',
            code: sessionCheck.code ?? 'SESSION_CODE_INVALID',
            message: sessionCheck.message,
          });
          return;
        }
      }

      const grantCheck = checkUserAccessGrant(db, user.id, user.role);
      if (!grantCheck.allowed) {
        if (grantCheck.code === 'ACCESS_UNACTIVATED' && inlineAccessCode) {
          db.exec('BEGIN IMMEDIATE');
          try {
            const redeem = redeemAccessCodeInTransaction(db, {
              rawCode: inlineAccessCode,
              userId: user.id,
              expectedRole: user.role === 'TEACHER' ? 'TEACHER' : 'STUDENT',
              email: user.email ?? user.login_identifier,
            });
            if (!redeem.ok) {
              db.exec('ROLLBACK');
              res.status(403).json({
                ok: false,
                status: 'ERROR',
                code: redeem.code ?? 'ACCESS_CODE_INVALID',
                message: redeem.message,
              });
              return;
            }
            db.exec('COMMIT');
          } catch (err) {
            db.exec('ROLLBACK');
            throw err;
          }
        } else {
          recordLoginEvent(db, {
            userId: user.id,
            identifier: normalized,
            role: user.role,
            eventType: 'LOGIN_FAILED',
            ipAddress: ip,
            userAgent: ua,
            errorCode: grantCheck.code ?? 'ACCESS_DENIED',
          });
          res.status(403).json({
            ok: false,
            status: 'ERROR',
            code: grantCheck.code ?? 'ACCESS_DENIED',
            requiresActivation: grantCheck.code === 'ACCESS_UNACTIVATED' || grantCheck.code === 'ACCESS_EXPIRED',
            message: grantCheck.message ?? 'Tài khoản chưa được kích hoạt quyền truy cập.',
          });
          return;
        }
      }
    }

    loginLimiter.reset(rateKey);
    const issued = issueUserSession(db, user, req);
    const nowIso = new Date().toISOString();

    db.prepare(
      `INSERT INTO user_activity (user_id, last_login_at, last_seen_at, last_route, updated_at)
       VALUES (?, ?, ?, NULL, ?)
       ON CONFLICT(user_id) DO UPDATE SET last_login_at = excluded.last_login_at, last_seen_at = excluded.last_seen_at, updated_at = excluded.updated_at`,
    ).run(user.id, nowIso, nowIso, nowIso);

    recordLoginEvent(db, {
      userId: user.id,
      identifier: user.login_identifier,
      role: user.role,
      eventType: 'LOGIN_SUCCESS',
      ipAddress: ip,
      userAgent: ua,
      metadata: { portalMode },
      createdAt: nowIso,
    });

    setSessionCookie(res, issued.accessToken, issued.expiresAt);
    res.json({
      ok: true,
      status: 'SUCCESS',
      message: 'Đăng nhập thành công.',
      ...formatAuthResponsePayload(db, user, issued),
    });
  });

  router.get('/session', (req: Request, res: Response) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.json({ ok: true, authenticated: false });
      return;
    }

    const token = extractSessionToken(req)!;
    res.json({
      ok: true,
      authenticated: true,
      status: 'SUCCESS',
      ...formatAuthResponsePayload(db, auth.context.user, {
        accessToken: token,
        expiresAt: auth.context.session.expires_at,
      }),
    });
  });

  router.get('/me', (req: Request, res: Response) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({
        ok: false,
        status: auth.code === 'SESSION_EXPIRED' ? 'SESSION_EXPIRED' : 'ERROR',
        code: auth.code,
        message: auth.message,
      });
      return;
    }

    const token = extractSessionToken(req)!;
    res.json({
      ok: true,
      status: 'SUCCESS',
      ...formatAuthResponsePayload(db, auth.context.user, {
        accessToken: token,
        expiresAt: auth.context.session.expires_at,
      }),
    });
  });

  router.post('/logout', (req: Request, res: Response) => {
    const token = extractSessionToken(req);
    if (token) {
      const tokenHash = hashToken(token);
      const session = db
        .prepare(`SELECT * FROM sessions WHERE token_hash = ? AND revoked_at IS NULL`)
        .get(tokenHash) as DbSessionRow | undefined;

      if (session) {
        const nowIso = new Date().toISOString();
        db.prepare(`UPDATE sessions SET revoked_at = ? WHERE id = ?`).run(nowIso, session.id);
        const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(session.user_id) as
          | DbUserRow
          | undefined;
        if (user) {
          recordLoginEvent(db, {
            userId: user.id,
            identifier: user.login_identifier,
            role: user.role as ServerUserRole,
            eventType: 'LOGOUT',
            ipAddress: extractClientIp(req),
            userAgent: sanitizeUserAgent(req),
            createdAt: nowIso,
          });
        }
      }
    }

    clearSessionCookie(res);
    res.json({ ok: true, message: 'Đã đăng xuất an toàn.' });
  });

  router.post('/heartbeat', (req: Request, res: Response) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawRoute = typeof body.route === 'string' ? body.route.trim().slice(0, 120) : null;
    const safeRoute = rawRoute && rawRoute.startsWith('/') ? rawRoute : null;
    const nowIso = new Date().toISOString();

    db.prepare(
      `INSERT INTO user_activity (user_id, last_login_at, last_seen_at, last_route, updated_at)
       VALUES (?, NULL, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         last_seen_at = excluded.last_seen_at,
         last_route = COALESCE(excluded.last_route, user_activity.last_route),
         updated_at = excluded.updated_at`,
    ).run(auth.context.user.id, nowIso, safeRoute, nowIso);

    res.json({ ok: true, lastSeenAt: nowIso });
  });

  router.post('/forgot-password', async (req: Request, res: Response) => {
    const ip = extractClientIp(req);
    const ua = sanitizeUserAgent(req);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawIdentifier =
      typeof body.email === 'string' && body.email.trim()
        ? body.email.trim()
        : typeof body.identifier === 'string'
          ? body.identifier.trim()
          : '';

    if (!rawIdentifier || !isValidLoginIdentifier(rawIdentifier)) {
      res.status(400).json({
        ok: false,
        status: 'ERROR',
        message: 'Vui lòng nhập địa chỉ email hoặc tên đăng nhập hợp lệ.',
      });
      return;
    }

    const normalized = normalizeIdentifier(rawIdentifier);
    const rateKey = `forgot:${ip}:${normalized}`;
    const limit = loginLimiter.check(rateKey);
    if (!limit.allowed) {
      res.status(429).json({
        ok: false,
        status: 'ERROR',
        code: 'RATE_LIMITED',
        message: `Bạn đã gửi quá nhiều yêu cầu đặt lại mật khẩu. Vui lòng thử lại sau ${limit.retryAfterSeconds} giây.`,
      });
      return;
    }
    loginLimiter.recordAttempt(rateKey);

    const user = db
      .prepare(`SELECT id, login_identifier, email, display_name, role FROM users WHERE login_identifier = ? OR email = ?`)
      .get(normalized, normalized) as
      | { id: string; login_identifier: string; email: string | null; display_name: string; role: ServerUserRole }
      | undefined;

    if (user) {
      const targetEmail = user.email || (isValidEmail(user.login_identifier) ? user.login_identifier : null);
      const now = new Date();
      const nowIso = now.toISOString();
      const expiryMinutes = 30;
      const expiresAt = new Date(now.getTime() + expiryMinutes * 60 * 1000).toISOString();
      const rawToken = generateSessionToken();
      const tokenHash = hashToken(rawToken);

      db.exec('BEGIN IMMEDIATE');
      try {
        // Invalidate previous unused tokens for this user
        db.prepare(`UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL`).run(
          nowIso,
          user.id,
        );
        db.prepare(
          `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, requested_ip, created_at)
           VALUES (?, ?, ?, ?, NULL, ?, ?)`,
        ).run(generateId('PRT'), user.id, tokenHash, expiresAt, ip, nowIso);
        recordLoginEvent(db, {
          userId: user.id,
          identifier: user.login_identifier,
          role: user.role,
          eventType: 'PASSWORD_RESET_REQUESTED',
          ipAddress: ip,
          userAgent: ua,
          metadata: { source: 'SELF_SERVICE_REQUEST', hasEmail: Boolean(targetEmail) },
          createdAt: nowIso,
        });
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      if (targetEmail) {
        const resetUrl = `${resolveAppBaseUrl(req)}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;
        await sendPasswordResetEmail(db, targetEmail, resetUrl, expiryMinutes);
      }
    }

    // Strict non-enumerating response (Section 09) — NEVER reveal account existence or token
    res.json({
      ok: true,
      status: 'SUCCESS',
      message:
        'Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi đến hộp thư của bạn. Vui lòng kiểm tra cả thư mục Spam hoặc Quảng cáo.',
    });
  });

  router.get('/reset-password/verify', (req: Request, res: Response) => {
    const rawToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    if (!rawToken || rawToken.length < 16) {
      res.status(400).json({
        ok: false,
        valid: false,
        code: 'TOKEN_INVALID',
        message: 'Liên kết đặt lại mật khẩu không hợp lệ.',
      });
      return;
    }

    const tokenHash = hashToken(rawToken);
    const row = db
      .prepare(`SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ?`)
      .get(tokenHash) as
      | { id: string; user_id: string; expires_at: string; used_at: string | null }
      | undefined;

    if (!row) {
      res.status(400).json({
        ok: false,
        valid: false,
        code: 'TOKEN_INVALID',
        message: 'Liên kết đặt lại mật khẩu không tồn tại hoặc đã bị hủy.',
      });
      return;
    }
    if (row.used_at) {
      res.status(400).json({
        ok: false,
        valid: false,
        code: 'TOKEN_USED',
        message: 'Liên kết đặt lại mật khẩu này đã được sử dụng. Vui lòng gửi yêu cầu mới.',
      });
      return;
    }
    if (Date.parse(row.expires_at) <= Date.now()) {
      res.status(400).json({
        ok: false,
        valid: false,
        code: 'TOKEN_EXPIRED',
        message: 'Liên kết đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu liên kết mới.',
      });
      return;
    }

    res.json({
      ok: true,
      valid: true,
      expiresAt: row.expires_at,
    });
  });

  router.post('/reset-password', (req: Request, res: Response) => {
    const ip = extractClientIp(req);
    const ua = sanitizeUserAgent(req);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

    if (!rawToken || rawToken.length < 16) {
      res.status(400).json({ ok: false, code: 'TOKEN_INVALID', message: 'Mã đặt lại mật khẩu không hợp lệ.' });
      return;
    }
    if (!isStrongPassword(password, 8)) {
      res.status(400).json({
        ok: false,
        code: 'WEAK_PASSWORD',
        message: 'Mật khẩu mới cần tối thiểu 8 ký tự, gồm cả chữ cái và chữ số.',
      });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({
        ok: false,
        code: 'PASSWORD_MISMATCH',
        message: 'Mật khẩu xác nhận chưa trùng khớp.',
      });
      return;
    }

    const tokenHash = hashToken(rawToken);
    const nowIso = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      const row = db
        .prepare(`SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ?`)
        .get(tokenHash) as
        | { id: string; user_id: string; expires_at: string; used_at: string | null }
        | undefined;

      if (!row) {
        db.exec('ROLLBACK');
        res.status(400).json({ ok: false, code: 'TOKEN_INVALID', message: 'Liên kết đặt lại mật khẩu không hợp lệ.' });
        return;
      }
      if (row.used_at) {
        db.exec('ROLLBACK');
        res.status(400).json({
          ok: false,
          code: 'TOKEN_USED',
          message: 'Liên kết đặt lại mật khẩu đã được sử dụng trước đó.',
        });
        return;
      }
      if (Date.parse(row.expires_at) <= Date.now()) {
        db.exec('ROLLBACK');
        res.status(400).json({
          ok: false,
          code: 'TOKEN_EXPIRED',
          message: 'Liên kết đặt lại mật khẩu đã hết hạn.',
        });
        return;
      }

      const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(row.user_id) as DbUserRow | undefined;
      if (!user) {
        db.exec('ROLLBACK');
        res.status(404).json({ ok: false, code: 'USER_NOT_FOUND', message: 'Không tìm thấy tài khoản.' });
        return;
      }

      // Single-use token consumption + password update + revoke ALL active sessions
      // NOTE: Does NOT alter user_access_grants or account_status, and preserves ALL learning data!
      db.prepare(`UPDATE password_reset_tokens SET used_at = ? WHERE id = ?`).run(nowIso, row.id);
      db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
        hashPassword(password),
        nowIso,
        user.id,
      );
      db.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(nowIso, user.id);

      recordLoginEvent(db, {
        userId: user.id,
        identifier: user.login_identifier,
        role: user.role,
        eventType: 'PASSWORD_RESET_REQUESTED',
        ipAddress: ip,
        userAgent: ua,
        metadata: { stage: 'PASSWORD_RESET_COMPLETED' },
        createdAt: nowIso,
      });

      createNotification(db, {
        userId: user.id,
        category: 'SECURITY',
        title: 'Mật khẩu đã được cập nhật',
        message: 'Mật khẩu tài khoản của bạn vừa được đặt lại thành công và các phiên cũ đã được đăng xuất.',
        linkRoute: '/auth',
        dedupeKey: `pwd-reset:${row.id}`,
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    clearSessionCookie(res);
    res.json({
      ok: true,
      status: 'SUCCESS',
      message: 'Đặt lại mật khẩu thành công! Tất cả phiên đăng nhập cũ đã được thu hồi. Bạn có thể đăng nhập bằng mật khẩu mới.',
    });
  });

  return router;
}