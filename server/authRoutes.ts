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
    res.json({
      backendConnected: true,
      superAdminInitialized: superAdminCount > 0,
      bootstrapLocked: isBootstrapLocked(db),
      bootstrapTokenRequired: Boolean((process.env.SUPER_ADMIN_BOOTSTRAP_TOKEN ?? '').trim()),
      settings: {
        recentActivityMinutes: getNumericSetting(db, 'recent_activity_minutes', 5),
        heartbeatSeconds: getNumericSetting(db, 'heartbeat_seconds', 60),
      },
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

    if (requestedRole === 'STUDENT') {
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
      const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
      const classCode = typeof body.classCode === 'string' ? body.classCode.trim() : '';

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
          message: 'Mã lớp học chưa đúng định dạng (4–16 ký tự chữ, số hoặc dấu gạch ngang).',
        });
        return;
      }

      const normalized = normalizeIdentifier(rawIdentifier);
      const email = isValidEmail(normalized) ? normalized : null;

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

        recordLoginEvent(db, {
          userId,
          identifier: normalized,
          role: 'STUDENT',
          eventType: 'ACCOUNT_CREATED',
          ipAddress: ip,
          userAgent: ua,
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

    // TEACHER registration -> PENDING_VERIFICATION (no active teacher session until approved)
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const rawWorkEmail = typeof body.workEmail === 'string' ? body.workEmail.trim() : '';
    const organization = typeof body.organization === 'string' ? body.organization.trim() : '';
    const inviteCode = typeof body.inviteCode === 'string' ? body.inviteCode.trim() : '';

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
      ).run(generateId('TVR'), userId, normalizedEmail, organization, inviteCode || null, now, now);

      db.prepare(
        `INSERT INTO user_activity (user_id, last_login_at, last_seen_at, last_route, updated_at) VALUES (?, NULL, NULL, NULL, ?)`,
      ).run(userId, now);

      recordLoginEvent(db, {
        userId,
        identifier: normalizedEmail,
        role: 'TEACHER',
        eventType: 'ACCOUNT_CREATED',
        ipAddress: ip,
        userAgent: ua,
        metadata: { verificationStatus: 'PENDING_VERIFICATION' },
        createdAt: now,
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const createdTeacher = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as unknown as DbUserRow;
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

  router.post('/forgot-password', (req: Request, res: Response) => {
    const ip = extractClientIp(req);
    const ua = sanitizeUserAgent(req);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';

    if (!rawIdentifier || !isValidLoginIdentifier(rawIdentifier)) {
      res.status(400).json({
        ok: false,
        status: 'ERROR',
        message: 'Vui lòng nhập tên tài khoản hoặc email hợp lệ.',
      });
      return;
    }

    const normalized = normalizeIdentifier(rawIdentifier);
    const user = db
      .prepare(`SELECT id, login_identifier, role FROM users WHERE login_identifier = ? OR email = ?`)
      .get(normalized, normalized) as
      | { id: string; login_identifier: string; role: ServerUserRole }
      | undefined;

    if (user) {
      recordLoginEvent(db, {
        userId: user.id,
        identifier: user.login_identifier,
        role: user.role,
        eventType: 'PASSWORD_RESET_REQUESTED',
        ipAddress: ip,
        userAgent: ua,
        metadata: { source: 'SELF_SERVICE_REQUEST' },
      });
    }

    // Never reveal whether an account exists
    res.json({
      ok: true,
      status: 'SUCCESS',
      message:
        'Yêu cầu hỗ trợ đặt lại mật khẩu đã được ghi nhận. Nếu tài khoản tồn tại, quản trị viên hệ thống sẽ hỗ trợ cấp liên kết đặt lại an toàn.',
    });
  });

  return router;
}
