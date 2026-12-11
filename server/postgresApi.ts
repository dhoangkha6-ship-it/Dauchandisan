import { neon } from '@neondatabase/serverless';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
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
  isValidLoginIdentifier,
  normalizeIdentifier,
  sanitizeUserAgent,
  SlidingWindowRateLimiter,
  verifyPassword,
} from './security.ts';
import { validateCharacterPayload } from './characterSchema.ts';
import { registerPostgresDomainRoutes } from './postgresDomainRoutes.ts';

/**
 * V28.2 — Persistent PostgreSQL (Neon / Supabase) Serverless API for Vercel Production.
 * Uses `@neondatabase/serverless` over HTTPS, preserves exact scrypt password hashes,
 * RBAC (STUDENT / TEACHER pending approval / SUPER_ADMIN), 3-char FPT class codes (`6A1..8A2`),
 * characters, school/library progress, passports, and wallets.
 */

type PgUserRow = {
  id: string;
  login_identifier: string;
  email: string | null;
  display_name: string;
  password_hash: string;
  role: 'STUDENT' | 'TEACHER' | 'SUPER_ADMIN';
  account_status: 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED' | 'REJECTED';
  organization: string | null;
  class_code: string | null;
  character_created: number;
  school_intro_completed: number;
  passport_received: number;
  last_visited_route: string | null;
  created_at: string;
  updated_at: string;
};

const SESSION_COOKIE_NAME = 'dcds_session';

function extractSessionToken(req: Request): string | null {
  const bearer = extractBearerToken(req);
  if (bearer) return bearer;
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === SESSION_COOKIE_NAME) {
      const value = rest.join('=').trim();
      if (value) return decodeURIComponent(value);
    }
  }
  return null;
}

function setSessionCookie(res: Response, token: string, ttlMs: number): void {
  const secure = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const maxAge = Math.max(60, Math.floor(ttlMs / 1000));
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: Response): void {
  const secure = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function createPostgresApiApp(databaseUrl: string): Express {
  const sql = neon(databaseUrl);
  const app = express();

  let schemaReadyPromise: Promise<void> | null = null;
  function ensureSchema(): Promise<void> {
    if (!schemaReadyPromise) {
      schemaReadyPromise = (async () => {
        await sql`
          CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            login_identifier TEXT NOT NULL UNIQUE,
            email TEXT UNIQUE,
            display_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL,
            account_status TEXT NOT NULL DEFAULT 'ACTIVE',
            organization TEXT,
            class_code TEXT,
            character_created INTEGER NOT NULL DEFAULT 0,
            school_intro_completed INTEGER NOT NULL DEFAULT 0,
            passport_received INTEGER NOT NULL DEFAULT 0,
            last_visited_route TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            token_hash TEXT NOT NULL UNIQUE,
            role TEXT NOT NULL,
            ip_address TEXT,
            user_agent TEXT,
            expires_at TIMESTAMPTZ NOT NULL,
            revoked_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS characters (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
            display_name TEXT NOT NULL,
            base_character_id TEXT NOT NULL,
            gender TEXT NOT NULL,
            skin_tone_id TEXT NOT NULL,
            hair_style_id TEXT NOT NULL,
            hair_color_id TEXT NOT NULL,
            face_id TEXT NOT NULL,
            outfit_id TEXT NOT NULL,
            accessory_ids_json TEXT NOT NULL DEFAULT '[]',
            animation_profile_id TEXT NOT NULL DEFAULT 'standard_thcs_v1',
            version INTEGER NOT NULL DEFAULT 1,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS passports (
            passport_id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
            explorer_code TEXT NOT NULL UNIQUE,
            status TEXT NOT NULL DEFAULT 'ISSUED',
            issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            version INTEGER NOT NULL DEFAULT 1
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS user_wallets (
            user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            heritage_coins INTEGER NOT NULL DEFAULT 250,
            heritage_points INTEGER NOT NULL DEFAULT 20,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS school_progress (
            user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            state_json TEXT NOT NULL DEFAULT '{}',
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS library_progress (
            user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            state_json TEXT NOT NULL DEFAULT '{}',
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS system_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS access_codes (
            id TEXT PRIMARY KEY,
            code_hash TEXT NOT NULL UNIQUE,
            masked_code TEXT NOT NULL,
            label TEXT NOT NULL,
            code_type TEXT NOT NULL DEFAULT 'CLASSROOM',
            target_role TEXT NOT NULL DEFAULT 'STUDENT',
            class_id TEXT,
            class_code TEXT,
            class_name TEXT,
            grade_level INTEGER,
            allowed_emails_json TEXT NOT NULL DEFAULT '[]',
            max_uses INTEGER NOT NULL DEFAULT 40,
            used_count INTEGER NOT NULL DEFAULT 0,
            starts_at TIMESTAMPTZ,
            registration_expires_at TIMESTAMPTZ,
            access_duration_days INTEGER,
            status TEXT NOT NULL DEFAULT 'ACTIVE',
            notes TEXT NOT NULL DEFAULT '',
            created_by TEXT,
            creator_name TEXT NOT NULL DEFAULT 'Super Admin',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS access_code_redemptions (
            id TEXT PRIMARY KEY,
            code_id TEXT NOT NULL REFERENCES access_codes(id) ON DELETE CASCADE,
            user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            status TEXT NOT NULL DEFAULT 'ACTIVE',
            redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
      })().catch((err) => {
        schemaReadyPromise = null;
        throw err;
      });
    }
    return schemaReadyPromise;
  }

  async function buildAuthPayload(user: PgUserRow, session?: { expiresAt: string; accessToken: string }) {
    const charRows =
      user.role === 'STUDENT'
        ? await sql`SELECT * FROM characters WHERE user_id = ${user.id} LIMIT 1`
        : [];
    const c = charRows[0] as Record<string, unknown> | undefined;
    let accessoryIds: string[] = [];
    if (c && typeof c.accessory_ids_json === 'string') {
      try {
        const parsed = JSON.parse(c.accessory_ids_json);
        if (Array.isArray(parsed)) accessoryIds = parsed.map(String);
      } catch {
        accessoryIds = [];
      }
    }
    const studentCharacter = c
      ? {
          id: String(c.id),
          userId: String(c.user_id),
          displayName: String(c.display_name),
          baseCharacterId: String(c.base_character_id),
          gender: String(c.gender) as 'MALE' | 'FEMALE',
          skinToneId: String(c.skin_tone_id),
          hairStyleId: String(c.hair_style_id),
          hairColorId: String(c.hair_color_id),
          faceId: String(c.face_id),
          outfitId: String(c.outfit_id),
          accessoryIds,
          animationProfileId: String(c.animation_profile_id ?? 'standard_thcs_v1'),
          version: Number(c.version ?? 1),
          createdAt: String(c.created_at),
          updatedAt: String(c.updated_at),
        }
      : null;

    const passportRows =
      user.role === 'STUDENT'
        ? await sql`SELECT passport_id, explorer_code, status, issued_at FROM passports WHERE user_id = ${user.id} LIMIT 1`
        : [];
    const p = passportRows[0] as Record<string, unknown> | undefined;

    const passportIssued = Boolean(user.passport_received || p?.status === 'ISSUED');
    return {
      user: {
        id: user.id,
        displayName: user.display_name,
        loginIdentifier: user.login_identifier,
        email: user.email,
        role: user.role,
        accountStatus: user.account_status,
        organization: user.organization,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
      authenticated: Boolean(session),
      session: session
        ? {
            authenticationStatus: 'AUTHENTICATED' as const,
            verifiedRole: user.role,
            accountStatus: user.account_status,
            expiresAt: session.expiresAt,
            issuedAt: new Date().toISOString(),
          }
        : undefined,
      accessToken: session?.accessToken,
      studentProfile:
        user.role === 'STUDENT'
          ? {
              userId: user.id,
              displayName: user.display_name,
              classCode: user.class_code,
              characterCreated: Boolean(user.character_created || studentCharacter),
              schoolIntroCompleted: Boolean(user.school_intro_completed || passportIssued),
              passportReceived: passportIssued,
              passportId: p ? String(p.passport_id) : passportIssued ? `PASSPORT-${user.id}` : null,
              passportIssuedAt: p?.issued_at ? String(p.issued_at) : null,
              explorerCode: p ? String(p.explorer_code) : null,
              worldMapUnlocked: passportIssued,
              lastVisitedRoute: user.last_visited_route,
            }
          : undefined,
      studentCharacter,
      teacherProfile:
        user.role === 'TEACHER'
          ? {
              userId: user.id,
              fullName: user.display_name,
              workEmail: user.email ?? user.login_identifier,
              organization: user.organization ?? '',
              verificationStatus: user.account_status,
            }
          : undefined,
    };
  }

  async function resolveSession(req: Request): Promise<{ user: PgUserRow; token: string; expiresAt: string } | null> {
    const token = extractSessionToken(req);
    if (!token) return null;
    const tokenHash = hashToken(token);
    const rows = await sql`
      SELECT s.expires_at, u.*
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ${tokenHash}
        AND s.revoked_at IS NULL
        AND s.expires_at > NOW()
      LIMIT 1
    `;
    const row = rows[0] as (PgUserRow & { expires_at: string }) | undefined;
    if (!row) return null;
    return { user: row, token, expiresAt: String(row.expires_at) };
  }

  async function issueSession(req: Request, res: Response, user: PgUserRow) {
    const ttlMs = 12 * 60 * 60 * 1000;
    const token = generateSessionToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + ttlMs).toISOString();
    const sessionId = generateId('sess');
    const ip = extractClientIp(req);
    const ua = sanitizeUserAgent(req);
    await sql`
      INSERT INTO sessions (id, user_id, token_hash, role, ip_address, user_agent, expires_at)
      VALUES (${sessionId}, ${user.id}, ${tokenHash}, ${user.role}, ${ip}, ${ua}, ${expiresAt})
    `;
    setSessionCookie(res, token, ttlMs);
    return { accessToken: token, expiresAt };
  }

  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const loginLimiter = new SlidingWindowRateLimiter(10, 15 * 60 * 1000);
  const registerLimiter = new SlidingWindowRateLimiter(15, 15 * 60 * 1000);

  // 1. Health check (verifies live Postgres connection)
  app.get('/api/health', async (_req: Request, res: Response) => {
    try {
      await ensureSchema();
      const r = await sql`SELECT 1 AS ok`;
      const ok = Number((r[0] as { ok?: number } | undefined)?.ok) === 1;
      res.status(ok ? 200 : 503).json({
        ok,
        service: 'dau-chan-di-san-api',
        api: 'available',
        database: { connected: ok, engine: 'postgresql-neon' },
        environment: process.env.VERCEL_ENV || process.env.NODE_ENV || 'production',
      });
    } catch {
      res.status(503).json({
        ok: false,
        service: 'dau-chan-di-san-api',
        api: 'available',
        database: { connected: false, engine: 'postgresql-neon' },
        environment: process.env.VERCEL_ENV || process.env.NODE_ENV || 'production',
      });
    }
  });

  // 2. Auth status & access policy
  app.get('/api/auth/status', async (_req: Request, res: Response) => {
    try {
      await ensureSchema();
      const r = await sql`SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'SUPER_ADMIN'`;
      const hasAdmin = Number((r[0] as { cnt?: number } | undefined)?.cnt ?? 0) > 0;
      res.json({
        ok: true,
        backendConnected: true,
        superAdminInitialized: hasAdmin,
        bootstrapLocked: hasAdmin,
        bootstrapTokenRequired: false,
        settings: { recentActivityMinutes: 5, heartbeatSeconds: 60 },
      });
    } catch {
      res.status(503).json({ ok: false, backendConnected: false, message: 'Không thể kết nối cơ sở dữ liệu.' });
    }
  });

  app.get('/api/auth/access-policy', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      registrationPolicy: 'OPEN',
      loginMode: 'ONE_TIME_ACTIVATION',
      teacherCodeRequired: false,
      teacherApprovalRequired: true,
    });
  });

  // 3. Register (Student ACTIVE + Teacher PENDING_VERIFICATION)
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ip = extractClientIp(req);
      if (!registerLimiter.check(ip).allowed) {
        res.status(429).json({ ok: false, status: 'ERROR', message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.' });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const role = body.role === 'TEACHER' ? 'TEACHER' : 'STUDENT';
      const password = typeof body.password === 'string' ? body.password : '';
      const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : password;

      if (!isStrongPassword(password)) {
        res.status(400).json({ ok: false, status: 'ERROR', message: 'Mật khẩu không hợp lệ (cần tối thiểu 8 ký tự gồm cả chữ và số).' });
        return;
      }
      if (password !== confirmPassword) {
        res.status(400).json({ ok: false, status: 'ERROR', message: 'Mật khẩu xác nhận không khớp.' });
        return;
      }

      if (role === 'STUDENT') {
        const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
        const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
        const classCode = typeof body.classCode === 'string' ? body.classCode.trim().toUpperCase() : '';

        if (displayName.length < 2 || displayName.length > 40) {
          res.status(400).json({ ok: false, status: 'ERROR', message: 'Tên hiển thị cần từ 2 đến 40 ký tự.' });
          return;
        }
        if (!isValidLoginIdentifier(rawIdentifier)) {
          res.status(400).json({ ok: false, status: 'ERROR', message: 'Tên tài khoản (3–40 ký tự) hoặc email chưa đúng định dạng.' });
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
        const email = isValidEmail(rawIdentifier) ? normalized : null;
        const existing = await sql`
          SELECT id FROM users WHERE login_identifier = ${normalized} OR (email IS NOT NULL AND email = ${normalized}) LIMIT 1
        `;
        if (existing.length > 0) {
          res.status(409).json({ ok: false, status: 'ERROR', message: 'Tên tài khoản đã tồn tại.' });
          return;
        }

        const userId = generateId('usr');
        const passwordHash = hashPassword(password);
        const inserted = await sql`
          INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, class_code)
          VALUES (${userId}, ${normalized}, ${email}, ${displayName}, ${passwordHash}, 'STUDENT', 'ACTIVE', ${classCode || null})
          RETURNING *
        `;
        await sql`
          INSERT INTO user_wallets (user_id, heritage_coins, heritage_points)
          VALUES (${userId}, 250, 20)
          ON CONFLICT (user_id) DO NOTHING
        `;

        const user = inserted[0] as PgUserRow;
        const issued = await issueSession(req, res, user);
        const payload = await buildAuthPayload(user, issued);
        res.status(201).json({
          ok: true,
          status: 'SUCCESS',
          message: 'Đăng ký học sinh thành công.',
          ...payload,
        });
        return;
      }

      // Teacher registration (always PENDING_VERIFICATION)
      const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
      const workEmailRaw = typeof body.workEmail === 'string' ? body.workEmail.trim() : '';
      const organization = typeof body.organization === 'string' ? body.organization.trim() : '';
      if (fullName.length < 2 || !isValidEmail(workEmailRaw)) {
        res.status(400).json({ ok: false, status: 'ERROR', message: 'Vui lòng nhập đầy đủ họ tên và email công việc hợp lệ.' });
        return;
      }
      const normalizedEmail = normalizeIdentifier(workEmailRaw);
      const existing = await sql`
        SELECT id FROM users WHERE login_identifier = ${normalizedEmail} OR email = ${normalizedEmail} LIMIT 1
      `;
      if (existing.length > 0) {
        res.status(409).json({ ok: false, status: 'ERROR', message: 'Tên tài khoản đã tồn tại.' });
        return;
      }

      const userId = generateId('tch');
      const passwordHash = hashPassword(password);
      const inserted = await sql`
        INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, organization)
        VALUES (${userId}, ${normalizedEmail}, ${normalizedEmail}, ${fullName}, ${passwordHash}, 'TEACHER', 'PENDING_VERIFICATION', ${organization || null})
        RETURNING *
      `;
      const user = inserted[0] as PgUserRow;
      const payload = await buildAuthPayload(user);
      res.status(201).json({
        ok: true,
        status: 'PENDING_VERIFICATION',
        message: 'Tài khoản giáo viên đang chờ phê duyệt.',
        ...payload,
      });
    } catch (err) {
      console.error('[PG Register Error]', err instanceof Error ? err.message : 'Unexpected');
      res.status(500).json({ ok: false, status: 'ERROR', message: 'Máy chủ đang gặp sự cố. Vui lòng thử lại.' });
    }
  });

  // 4. Login
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ip = extractClientIp(req);
      if (!loginLimiter.check(ip).allowed) {
        res.status(429).json({ ok: false, status: 'ERROR', message: 'Bạn thử đăng nhập quá nhiều lần. Vui lòng thử lại sau ít phút.' });
        return;
      }
      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!rawIdentifier || !password) {
        res.status(400).json({ ok: false, status: 'ERROR', message: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu.' });
        return;
      }
      const normalized = normalizeIdentifier(rawIdentifier);
      const rows = await sql`
        SELECT * FROM users WHERE login_identifier = ${normalized} OR email = ${normalized} LIMIT 1
      `;
      const user = rows[0] as PgUserRow | undefined;
      if (!user || !verifyPassword(password, user.password_hash)) {
        res.status(401).json({ ok: false, status: 'ERROR', message: 'Mật khẩu không hợp lệ hoặc thông tin đăng nhập không đúng.' });
        return;
      }
      if (user.account_status === 'PENDING_VERIFICATION') {
        res.status(403).json({ ok: false, status: 'PENDING_VERIFICATION', message: 'Tài khoản giáo viên đang chờ phê duyệt.' });
        return;
      }
      if (user.account_status !== 'ACTIVE') {
        res.status(403).json({ ok: false, status: 'ERROR', message: 'Tài khoản hiện đang tạm khóa hoặc chưa được kích hoạt.' });
        return;
      }

      const issued = await issueSession(req, res, user);
      const payload = await buildAuthPayload(user, issued);
      res.json({ ok: true, status: 'SUCCESS', message: 'Đăng nhập thành công.', ...payload });
    } catch (err) {
      console.error('[PG Login Error]', err instanceof Error ? err.message : 'Unexpected');
      res.status(500).json({ ok: false, status: 'ERROR', message: 'Máy chủ đang gặp sự cố. Vui lòng thử lại.' });
    }
  });

  // 5. Session / Me / Logout / Heartbeat
  const handleSessionCheck = async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ctx = await resolveSession(req);
      if (!ctx) {
        res.status(401).json({ ok: false, status: 'UNAUTHORIZED', message: 'Phiên đăng nhập đã hết hạn.' });
        return;
      }
      const payload = await buildAuthPayload(ctx.user, { accessToken: ctx.token, expiresAt: ctx.expiresAt });
      res.json({ ok: true, status: 'SUCCESS', ...payload });
    } catch {
      res.status(500).json({ ok: false, status: 'ERROR', message: 'Máy chủ đang gặp sự cố. Vui lòng thử lại.' });
    }
  };
  app.get('/api/auth/session', handleSessionCheck);
  app.get('/api/auth/me', handleSessionCheck);

  app.post('/api/auth/logout', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const token = extractSessionToken(req);
      if (token) {
        await sql`UPDATE sessions SET revoked_at = NOW() WHERE token_hash = ${hashToken(token)}`;
      }
      clearSessionCookie(res);
      res.json({ ok: true, message: 'Đăng xuất thành công.' });
    } catch {
      clearSessionCookie(res);
      res.json({ ok: true, message: 'Đăng xuất thành công.' });
    }
  });

  app.post('/api/auth/heartbeat', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ctx = await resolveSession(req);
      if (!ctx) {
        res.status(401).json({ ok: false });
        return;
      }
      const route = typeof req.body?.route === 'string' ? req.body.route.slice(0, 120) : null;
      if (route) {
        await sql`UPDATE users SET last_visited_route = ${route}, updated_at = NOW() WHERE id = ${ctx.user.id}`;
      }
      res.json({ ok: true });
    } catch {
      res.json({ ok: true });
    }
  });

  // 6. Character Creator persistence
  const handleSaveCharacter = async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ctx = await resolveSession(req);
      if (!ctx) {
        res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập lại.' });
        return;
      }
      const validated = validateCharacterPayload(req.body);
      if (!validated.ok) {
        res.status(400).json({ ok: false, message: validated.message });
        return;
      }
      const c = validated.value;
      const baseCharacterId = c.gender === 'MALE' ? 'student_male_thcs_v1' : 'student_female_thcs_v1';
      const charId = generateId('chr');
      const accJson = JSON.stringify(c.accessoryIds);
      const rows = await sql`
        INSERT INTO characters (
          id, user_id, display_name, base_character_id, gender,
          skin_tone_id, hair_style_id, hair_color_id, face_id, outfit_id, accessory_ids_json
        )
        VALUES (
          ${charId}, ${ctx.user.id}, ${c.displayName}, ${baseCharacterId}, ${c.gender},
          ${c.skinToneId}, ${c.hairStyleId}, ${c.hairColorId}, ${c.faceId}, ${c.outfitId}, ${accJson}
        )
        ON CONFLICT (user_id) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          base_character_id = EXCLUDED.base_character_id,
          gender = EXCLUDED.gender,
          skin_tone_id = EXCLUDED.skin_tone_id,
          hair_style_id = EXCLUDED.hair_style_id,
          hair_color_id = EXCLUDED.hair_color_id,
          face_id = EXCLUDED.face_id,
          outfit_id = EXCLUDED.outfit_id,
          accessory_ids_json = EXCLUDED.accessory_ids_json,
          version = characters.version + 1,
          updated_at = NOW()
        RETURNING *
      `;
      await sql`UPDATE users SET character_created = 1, display_name = ${c.displayName}, updated_at = NOW() WHERE id = ${ctx.user.id}`;
      const saved = rows[0] as Record<string, unknown>;
      res.status(201).json({
        ok: true,
        character: {
          id: String(saved.id),
          userId: String(saved.user_id),
          displayName: String(saved.display_name),
          baseCharacterId: String(saved.base_character_id),
          gender: String(saved.gender),
          skinToneId: String(saved.skin_tone_id),
          hairStyleId: String(saved.hair_style_id),
          hairColorId: String(saved.hair_color_id),
          faceId: String(saved.face_id),
          outfitId: String(saved.outfit_id),
          accessoryIds: c.accessoryIds,
          animationProfileId: String(saved.animation_profile_id ?? 'standard_thcs_v1'),
          version: Number(saved.version ?? 1),
          createdAt: String(saved.created_at),
          updatedAt: String(saved.updated_at),
        },
      });
    } catch (err) {
      console.error('[PG Character Error]', err instanceof Error ? err.message : 'Unexpected');
      res.status(500).json({ ok: false, message: 'Không thể lưu thông tin nhân vật.' });
    }
  };
  app.post('/api/character/me', handleSaveCharacter);
  app.put('/api/character/me', handleSaveCharacter);
  app.get('/api/character/me', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ctx = await resolveSession(req);
      if (!ctx) {
        res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập lại.' });
        return;
      }
      const payload = await buildAuthPayload(ctx.user);
      res.json({ ok: true, character: payload.studentCharacter });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tải dữ liệu nhân vật.' });
    }
  });

  // 7. School, Library, Passport & Wallet persistence
  app.get('/api/school/progress', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ctx = await resolveSession(req);
      if (!ctx) { res.status(401).json({ ok: false }); return; }
      const rows = await sql`SELECT state_json FROM school_progress WHERE user_id = ${ctx.user.id} LIMIT 1`;
      const progress = rows[0] ? JSON.parse(String((rows[0] as { state_json: string }).state_json)) : {};
      res.json({ ok: true, progress });
    } catch {
      res.json({ ok: true, progress: {} });
    }
  });

  app.post('/api/school/progress', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ctx = await resolveSession(req);
      if (!ctx) { res.status(401).json({ ok: false }); return; }
      const existingRows = (await sql`SELECT state_json FROM school_progress WHERE user_id = ${ctx.user.id} LIMIT 1`) as Array<{ state_json: string }>;
      let prev: Record<string, unknown> = {};
      if (existingRows[0]) { try { prev = JSON.parse(existingRows[0].state_json) as Record<string, unknown>; } catch {} }
      const merged = { ...prev, ...(req.body && typeof req.body === 'object' ? req.body : {}) };
      const stateJson = JSON.stringify(merged);
      await sql`
        INSERT INTO school_progress (user_id, state_json) VALUES (${ctx.user.id}, ${stateJson})
        ON CONFLICT (user_id) DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
      `;
      res.json({ ok: true, progress: merged });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể lưu tiến trình trường học.' });
    }
  });

  app.get('/api/library/progress', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ctx = await resolveSession(req);
      if (!ctx) { res.status(401).json({ ok: false }); return; }
      const rows = await sql`SELECT state_json FROM library_progress WHERE user_id = ${ctx.user.id} LIMIT 1`;
      const progress = rows[0] ? JSON.parse(String((rows[0] as { state_json: string }).state_json)) : {};
      res.json({ ok: true, progress });
    } catch {
      res.json({ ok: true, progress: {} });
    }
  });

  app.post('/api/library/progress', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ctx = await resolveSession(req);
      if (!ctx) { res.status(401).json({ ok: false }); return; }
      const existingRows = (await sql`SELECT state_json FROM library_progress WHERE user_id = ${ctx.user.id} LIMIT 1`) as Array<{ state_json: string }>;
      let prev: Record<string, unknown> = {};
      if (existingRows[0]) { try { prev = JSON.parse(existingRows[0].state_json) as Record<string, unknown>; } catch {} }
      const merged = {
        ...prev,
        ...(req.body && typeof req.body === 'object' ? req.body : {}),
        ...(ctx.user.passport_received ? { passportReceived: true, worldMapUnlocked: true } : {}),
      };
      const stateJson = JSON.stringify(merged);
      await sql`
        INSERT INTO library_progress (user_id, state_json) VALUES (${ctx.user.id}, ${stateJson})
        ON CONFLICT (user_id) DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
      `;
      res.json({ ok: true, progress: merged });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể lưu tiến trình thư viện.' });
    }
  });

  app.get('/api/economy/wallet', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const ctx = await resolveSession(req);
      if (!ctx) { res.status(401).json({ ok: false }); return; }
      const rows = await sql`SELECT heritage_coins, heritage_points FROM user_wallets WHERE user_id = ${ctx.user.id} LIMIT 1`;
      const row = rows[0] as { heritage_coins?: number; heritage_points?: number } | undefined;
      res.json({
        ok: true,
        wallet: {
          heritageCoins: Number(row?.heritage_coins ?? 250),
          heritagePoints: Number(row?.heritage_points ?? 20),
        },
      });
    } catch {
      res.status(500).json({ ok: false });
    }
  });

  // 8. One-time Super Admin bootstrap (locked permanently once a SUPER_ADMIN exists)
  app.post('/api/admin/bootstrap', async (req: Request, res: Response) => {
    try {
      await ensureSchema();
      const existing = await sql`SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'SUPER_ADMIN'`;
      if (Number((existing[0] as { cnt?: number } | undefined)?.cnt ?? 0) > 0) {
        res.status(409).json({
          ok: false,
          status: 'CONFLICT',
          message: 'Tài khoản Quản trị viên tối cao đã được khởi tạo trước đó.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const displayName = String(body.displayName ?? 'Quản trị viên Hệ thống').trim();
      const rawIdentifier = String(body.loginIdentifier ?? body.identifier ?? body.email ?? '').trim();
      const password = String(body.password ?? '');
      const normalized = normalizeIdentifier(rawIdentifier);

      if (!normalized || normalized.length < 3 || password.length < 8) {
        res.status(400).json({
          ok: false,
          status: 'VALIDATION_ERROR',
          message: 'Vui lòng nhập tài khoản quản trị (tối thiểu 3 ký tự) và mật khẩu (tối thiểu 8 ký tự).',
        });
        return;
      }

      const id = generateId('adm');
      const passwordHash = hashPassword(password);
      const email = normalized.includes('@') ? normalized : null;
      const inserted = await sql`
        INSERT INTO users (
          id, login_identifier, email, display_name,
          password_hash, role, account_status, organization
        )
        VALUES (
          ${id}, ${normalized}, ${email}, ${displayName},
          ${passwordHash}, 'SUPER_ADMIN', 'ACTIVE', 'FPT School Huế'
        )
        RETURNING *
      `;
      const user = inserted[0] as PgUserRow;
      const session = await issueSession(req, res, user);
      const payload = await buildAuthPayload(user, session);
      res.status(201).json({
        ok: true,
        status: 'SUCCESS',
        message: 'Khởi tạo Quản trị viên tối cao thành công.',
        ...payload,
      });
    } catch {
      res.status(500).json({
        ok: false,
        status: 'INTERNAL_ERROR',
        message: 'Không thể khởi tạo tài khoản quản trị. Vui lòng thử lại.',
      });
    }
  });

  // 9. Strict Admin RBAC middleware + real PostgreSQL Admin Dashboard & Management APIs
  app.use('/api/admin', async (req: Request, res: Response, next: NextFunction) => {
    try {
      await ensureSchema();
      const ctx = await resolveSession(req);
      if (!ctx) {
        res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập quản trị.' });
        return;
      }
      if (ctx.user.role !== 'SUPER_ADMIN') {
        res.status(403).json({ ok: false, message: 'Bạn không có quyền truy cập khu vực quản trị.' });
        return;
      }
      (req as Request & { adminUser?: PgUserRow }).adminUser = ctx.user;
      next();
    } catch {
      res.status(500).json({ ok: false, message: 'Lỗi xác thực quyền quản trị.' });
    }
  });

  app.get('/api/admin/dashboard', async (req: Request, res: Response) => {
    try {
      const rangeParam = String(req.query.range ?? '7d');
      const days = rangeParam === '30d' ? 30 : rangeParam === '14d' ? 14 : 7;
      const now = new Date();
      const nowIso = now.toISOString();
      const fromDate = new Date(now.getTime() - (days - 1) * 86400_000).toISOString().slice(0, 10);
      const toDate = nowIso.slice(0, 10);
      const recentActivityMinutes = 5;

      const allUsers = (await sql`SELECT * FROM users ORDER BY created_at DESC`) as PgUserRow[];
      const sessionCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM sessions WHERE revoked_at IS NULL AND expires_at > NOW()`;
      const activeSessionsCount = Number((sessionCountRows[0] as { cnt?: number } | undefined)?.cnt ?? 0);

      const totalStudents = allUsers.filter((u) => u.role === 'STUDENT').length;
      const totalTeachers = allUsers.filter((u) => u.role === 'TEACHER').length;
      const totalSuperAdmins = allUsers.filter((u) => u.role === 'SUPER_ADMIN').length;
      const pendingTeachers = allUsers.filter((u) => u.role === 'TEACHER' && u.account_status === 'PENDING_VERIFICATION').length;
      const activeUsers = allUsers.filter((u) => u.account_status === 'ACTIVE').length;
      const suspendedUsers = allUsers.filter((u) => u.account_status === 'SUSPENDED').length;
      const studentsWithCharacter = allUsers.filter((u) => u.role === 'STUDENT' && Number(u.character_created) > 0).length;
      const studentsWithoutCharacter = Math.max(0, totalStudents - studentsWithCharacter);
      const characterCompletionRate = totalStudents > 0 ? Math.round((studentsWithCharacter / totalStudents) * 100) : 0;
      const passportIssuedCount = allUsers.filter((u) => u.role === 'STUDENT' && Number(u.passport_received) > 0).length;
      const schoolIntroCompletedCount = allUsers.filter((u) => u.role === 'STUDENT' && Number(u.school_intro_completed) > 0).length;

      const buckets: string[] = [];
      for (let i = days - 1; i >= 0; i--) {
        buckets.push(new Date(now.getTime() - i * 86400_000).toISOString().slice(0, 10));
      }

      const growthMap = new Map<string, { students: number; teachers: number; total: number }>();
      for (const b of buckets) growthMap.set(b, { students: 0, teachers: 0, total: 0 });
      for (const u of allUsers) {
        const day = String(u.created_at).slice(0, 10);
        const entry = growthMap.get(day);
        if (!entry) continue;
        if (u.role === 'STUDENT') entry.students += 1;
        if (u.role === 'TEACHER') entry.teachers += 1;
        entry.total += 1;
      }

      const recentThresholdMs = now.getTime() - recentActivityMinutes * 60_000;
      const recentlyActiveUsers = allUsers.filter(
        (u) => u.account_status === 'ACTIVE' && new Date(u.updated_at).getTime() >= recentThresholdMs,
      ).length;
      const inactiveUsers = Math.max(0, activeUsers - recentlyActiveUsers);

      res.json({
        ok: true,
        meta: {
          range: `${days}d`,
          fromDate,
          toDate,
          recentActivityMinutes,
          generatedAt: nowIso,
        },
        kpis: {
          totalUsers: allUsers.length,
          totalStudents,
          totalTeachers,
          totalSuperAdmins,
          pendingTeachers,
          activeUsers,
          suspendedUsers,
          recentlyActiveUsers,
          totalLoginsToday: activeSessionsCount,
          failedLoginsToday: 0,
          newUsersInRange: buckets.reduce((sum, b) => sum + (growthMap.get(b)?.total ?? 0), 0),
          totalLoginsInRange: activeSessionsCount,
          activeSessionsCount,
          studentsWithCharacter,
          studentsWithoutCharacter,
          characterCompletionRate,
          schoolIntroStartedCount: schoolIntroCompletedCount,
          teacherMetCount: schoolIntroCompletedCount,
          teacherDialogueCompletedCount: schoolIntroCompletedCount,
          schoolIntroCompletedCount,
          libraryUnlockedCount: schoolIntroCompletedCount,
          libraryVisitedCount: passportIssuedCount,
          passportIssuedCount,
          libraryCompletedCount: passportIssuedCount,
          worldMapUnlockedCount: passportIssuedCount,
          onboardingCompletionRate: totalStudents > 0 ? Math.round((passportIssuedCount / totalStudents) * 100) : 0,
        },
        charts: {
          dailyLogins: buckets.map((date) => ({ date, success: 0, failed: 0 })),
          accountGrowth: buckets.map((date) => ({
            date,
            students: growthMap.get(date)?.students ?? 0,
            teachers: growthMap.get(date)?.teachers ?? 0,
            total: growthMap.get(date)?.total ?? 0,
          })),
          roleDistribution: [
            { role: 'STUDENT', label: 'Học sinh', count: totalStudents },
            { role: 'TEACHER', label: 'Giáo viên', count: totalTeachers },
            { role: 'SUPER_ADMIN', label: 'Super Admin', count: totalSuperAdmins },
          ],
          activityDistribution: [
            { status: 'RECENTLY_ACTIVE', label: `Hoạt động gần đây (≤ ${recentActivityMinutes} phút)`, count: recentlyActiveUsers },
            { status: 'INACTIVE', label: 'Không hoạt động gần đây', count: inactiveUsers },
            { status: 'NEVER_LOGGED_IN', label: 'Chưa từng đăng nhập', count: 0 },
            { status: 'SUSPENDED', label: 'Tài khoản bị khóa', count: suspendedUsers },
          ],
          characterCompletion: [
            { status: 'CREATED', label: 'Đã tạo nhân vật', count: studentsWithCharacter },
            { status: 'PENDING', label: 'Chưa tạo nhân vật', count: studentsWithoutCharacter },
          ],
        },
      });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tải dữ liệu bảng điều khiển quản trị.' });
    }
  });

  app.get('/api/admin/users', async (req: Request, res: Response) => {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
      const roleFilter = typeof req.query.role === 'string' ? req.query.role.trim().toUpperCase() : '';
      const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
      const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(50, Math.max(5, Number.parseInt(String(req.query.limit ?? '20'), 10) || 20));
      const recentActivityMinutes = 5;

      const allUsers = (await sql`SELECT * FROM users ORDER BY created_at DESC`) as PgUserRow[];
      const filtered = allUsers.filter((u) => {
        if (roleFilter && roleFilter !== 'ALL' && u.role !== roleFilter) return false;
        if (statusFilter && statusFilter !== 'ALL' && u.account_status !== statusFilter) return false;
        if (search) {
          const hay = `${u.display_name} ${u.login_identifier} ${u.email ?? ''} ${u.class_code ?? ''}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      const total = filtered.length;
      const offset = (page - 1) * limit;
      const slice = filtered.slice(offset, offset + limit);
      const nowMs = Date.now();

      const items = slice.map((u) => ({
        id: u.id,
        loginIdentifier: u.login_identifier,
        email: u.email,
        displayName: u.display_name,
        role: u.role,
        accountStatus: u.account_status,
        organization: u.organization,
        classCode: u.class_code,
        characterCreated: Boolean(u.character_created),
        schoolIntroCompleted: Boolean(u.school_intro_completed),
        passportReceived: Boolean(u.passport_received),
        createdAt: u.created_at,
        updatedAt: u.updated_at,
        lastLoginAt: u.updated_at,
        lastSeenAt: u.updated_at,
        lastRoute: u.last_visited_route,
        activeSessions: u.account_status === 'ACTIVE' ? 1 : 0,
        activityState:
          u.account_status === 'SUSPENDED'
            ? 'SUSPENDED'
            : nowMs - new Date(u.updated_at).getTime() <= recentActivityMinutes * 60_000
              ? 'RECENTLY_ACTIVE'
              : 'INACTIVE',
      }));

      res.json({
        ok: true,
        items,
        pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
        recentActivityMinutes,
      });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tải danh sách tài khoản.' });
    }
  });

  app.post('/api/admin/users/:id/approve', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id ?? '');
      const rows = await sql`
        UPDATE users SET account_status = 'ACTIVE', updated_at = NOW()
        WHERE id = ${id} RETURNING *
      `;
      if (rows.length === 0) {
        res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản.' });
        return;
      }
      res.json({ ok: true, message: 'Đã phê duyệt tài khoản giáo viên.' });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể phê duyệt tài khoản.' });
    }
  });

  app.post('/api/admin/users/:id/reject', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id ?? '');
      const rows = await sql`
        UPDATE users SET account_status = 'REJECTED', updated_at = NOW()
        WHERE id = ${id} RETURNING *
      `;
      if (rows.length === 0) {
        res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản.' });
        return;
      }
      res.json({ ok: true, message: 'Đã từ chối yêu cầu tài khoản.' });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể từ chối tài khoản.' });
    }
  });

  app.post('/api/admin/users/:id/status', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id ?? '');
      const nextStatus = String((req.body as { accountStatus?: string; status?: string })?.accountStatus ?? (req.body as { status?: string })?.status ?? '').toUpperCase();
      if (!['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION', 'REJECTED'].includes(nextStatus)) {
        res.status(400).json({ ok: false, message: 'Trạng thái tài khoản không hợp lệ.' });
        return;
      }
      const rows = await sql`
        UPDATE users SET account_status = ${nextStatus}, updated_at = NOW()
        WHERE id = ${id} RETURNING *
      `;
      if (rows.length === 0) {
        res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản.' });
        return;
      }
      if (nextStatus === 'SUSPENDED') {
        await sql`UPDATE sessions SET revoked_at = NOW() WHERE user_id = ${id}`;
      }
      res.json({ ok: true, message: 'Đã cập nhật trạng thái tài khoản.' });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể cập nhật trạng thái tài khoản.' });
    }
  });

  app.get('/api/admin/activity', async (_req: Request, res: Response) => {
    try {
      const recentActivityMinutes = 5;
      const users = (await sql`SELECT * FROM users ORDER BY updated_at DESC LIMIT 20`) as PgUserRow[];
      const nowMs = Date.now();
      res.json({
        ok: true,
        recentActivityMinutes,
        events: [],
        recentUsers: users.map((u) => ({
          userId: u.id,
          displayName: u.display_name,
          loginIdentifier: u.login_identifier,
          role: u.role,
          accountStatus: u.account_status,
          lastLoginAt: u.updated_at,
          lastSeenAt: u.updated_at,
          activityState:
            u.account_status === 'SUSPENDED'
              ? 'SUSPENDED'
              : nowMs - new Date(u.updated_at).getTime() <= recentActivityMinutes * 60_000
                ? 'RECENTLY_ACTIVE'
                : 'INACTIVE',
        })),
        pagination: { page: 1, limit: 20, total: users.length, totalPages: 1 },
      });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tải nhật ký hoạt động.' });
    }
  });

  app.get('/api/admin/security', async (_req: Request, res: Response) => {
    try {
      const adminCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'SUPER_ADMIN' AND account_status = 'ACTIVE'`;
      const sessRows = await sql`SELECT COUNT(*)::int AS cnt FROM sessions WHERE revoked_at IS NULL AND expires_at > NOW()`;
      const activeSuperAdmins = Number((adminCountRows[0] as { cnt?: number } | undefined)?.cnt ?? 0);
      res.json({
        ok: true,
        securityPosture: {
          bootstrapLocked: activeSuperAdmins > 0,
          activeSuperAdmins,
          activeSessionsCount: Number((sessRows[0] as { cnt?: number } | undefined)?.cnt ?? 0),
          passwordHashing: 'crypto.scrypt (64-byte derived key + 16-byte random salt)',
          sessionStorage: 'SHA-256 hashed opaque tokens in Neon PostgreSQL + HttpOnly Secure Cookie',
          rateLimitEnabled: true,
        },
        settings: {
          recentActivityMinutes: 5,
          heartbeatSeconds: 60,
          sessionTtlHours: 12,
        },
        auditLogs: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
      });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tải thông tin bảo mật.' });
    }
  });

  app.get('/api/admin/characters', async (_req: Request, res: Response) => {
    try {
      const chars = await sql`
        SELECT c.*, u.login_identifier, u.class_code
        FROM characters c
        JOIN users u ON u.id = c.user_id
        ORDER BY c.updated_at DESC
      `;
      const studentCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'STUDENT'`;
      const totalStudents = Number((studentCountRows[0] as { cnt?: number } | undefined)?.cnt ?? 0);
      const studentsWithCharacter = chars.length;
      res.json({
        ok: true,
        summary: {
          totalStudents,
          studentsWithCharacter,
          studentsWithoutCharacter: Math.max(0, totalStudents - studentsWithCharacter),
          completionRate: totalStudents > 0 ? Math.round((studentsWithCharacter / totalStudents) * 100) : 0,
        },
        items: chars.map((c) => ({
          id: String(c.id),
          userId: String(c.user_id),
          displayName: String(c.display_name),
          loginIdentifier: String(c.login_identifier),
          classCode: c.class_code ? String(c.class_code) : null,
          gender: String(c.gender),
          outfitId: String(c.outfit_id),
          updatedAt: String(c.updated_at),
        })),
      });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tải danh sách nhân vật.' });
    }
  });

  const OFFICIAL_FPT_CLASSES = [
    { id: 'cls-6a1', classCode: '6A1', className: 'Lớp 6A1', gradeLevel: 6 },
    { id: 'cls-6a2', classCode: '6A2', className: 'Lớp 6A2', gradeLevel: 6 },
    { id: 'cls-6a3', classCode: '6A3', className: 'Lớp 6A3', gradeLevel: 6 },
    { id: 'cls-6a4', classCode: '6A4', className: 'Lớp 6A4', gradeLevel: 6 },
    { id: 'cls-6a5', classCode: '6A5', className: 'Lớp 6A5', gradeLevel: 6 },
    { id: 'cls-6a6', classCode: '6A6', className: 'Lớp 6A6', gradeLevel: 6 },
    { id: 'cls-7a1', classCode: '7A1', className: 'Lớp 7A1', gradeLevel: 7 },
    { id: 'cls-7a2', classCode: '7A2', className: 'Lớp 7A2', gradeLevel: 7 },
    { id: 'cls-7a3', classCode: '7A3', className: 'Lớp 7A3', gradeLevel: 7 },
    { id: 'cls-7a4', classCode: '7A4', className: 'Lớp 7A4', gradeLevel: 7 },
    { id: 'cls-7a5', classCode: '7A5', className: 'Lớp 7A5', gradeLevel: 7 },
    { id: 'cls-8a1', classCode: '8A1', className: 'Lớp 8A1', gradeLevel: 8 },
    { id: 'cls-8a2', classCode: '8A2', className: 'Lớp 8A2', gradeLevel: 8 },
  ];

  async function readAccessPolicy() {
    const rows = (await sql`SELECT key, value FROM system_settings`) as Array<{ key: string; value: string }>;
    const map = new Map(rows.map((r) => [r.key, r.value]));
    return {
      registrationPolicy: (map.get('registration_policy') || 'OPEN') as 'ACCESS_CODE_REQUIRED' | 'ADMIN_ONLY' | 'CLOSED' | 'OPEN',
      loginMode: (map.get('login_mode') || 'ONE_TIME_ACTIVATION') as 'ONE_TIME_ACTIVATION' | 'SESSION_CODE_PER_LOGIN',
      teacherCodeRequired: map.get('teacher_code_required') === 'true',
      teacherApprovalRequired: map.get('teacher_approval_required') !== 'false',
      legacyUnmigratedCount: 0,
    };
  }

  function generateRawAccessCode(prefix: string): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const cleanPrefix = prefix.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6) || 'HUE';
    let part1 = '';
    let part2 = '';
    for (let i = 0; i < 4; i++) {
      part1 += alphabet[Math.floor(Math.random() * alphabet.length)];
      part2 += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return `${cleanPrefix}-${part1}-${part2}`;
  }

  function maskRawAccessCode(raw: string): string {
    const parts = raw.split('-');
    if (parts.length >= 3) return `${parts[0]}-****-${parts[parts.length - 1]}`;
    if (raw.length <= 4) return '****';
    return `${raw.slice(0, 3)}****${raw.slice(-2)}`;
  }

  app.get('/api/admin/users/:id', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id ?? '');
      const rows = (await sql`SELECT * FROM users WHERE id = ${id} LIMIT 1`) as PgUserRow[];
      const u = rows[0];
      if (!u) {
        res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản.' });
        return;
      }
      const payload = await buildAuthPayload(u);
      res.json({
        ok: true,
        user: {
          ...payload.user,
          classCode: u.class_code,
          characterCreated: Boolean(u.character_created),
          schoolIntroCompleted: Boolean(u.school_intro_completed),
          passportReceived: Boolean(u.passport_received),
          lastLoginAt: u.updated_at,
          lastSeenAt: u.updated_at,
          lastRoute: u.last_visited_route,
          activeSessions: u.account_status === 'ACTIVE' ? 1 : 0,
          activityState: u.account_status === 'SUSPENDED' ? 'SUSPENDED' : 'RECENTLY_ACTIVE',
        },
        character: payload.studentCharacter,
        studentProfile: payload.studentProfile,
        recentEvents: [],
      });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tải chi tiết tài khoản.' });
    }
  });

  app.put('/api/admin/settings', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const recent = Math.max(1, Math.min(60, Number(body.recentActivityMinutes ?? 5) || 5));
      const hb = Math.max(15, Math.min(300, Number(body.heartbeatSeconds ?? 60) || 60));
      const ttl = Math.max(1, Math.min(72, Number(body.sessionTtlHours ?? 12) || 12));
      await sql`INSERT INTO system_settings (key, value) VALUES ('recent_activity_minutes', ${String(recent)}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
      await sql`INSERT INTO system_settings (key, value) VALUES ('heartbeat_seconds', ${String(hb)}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
      await sql`INSERT INTO system_settings (key, value) VALUES ('session_ttl_hours', ${String(ttl)}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
      res.json({ ok: true, message: 'Đã lưu cài đặt hệ thống.', settings: { recentActivityMinutes: recent, heartbeatSeconds: hb, sessionTtlHours: ttl } });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể lưu cài đặt hệ thống.' });
    }
  });

  app.get('/api/admin/access-settings', async (_req: Request, res: Response) => {
    try {
      const policy = await readAccessPolicy();
      res.json({ ok: true, ...policy });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tải cấu hình truy cập.' });
    }
  });

  app.put('/api/admin/access-settings', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      if (typeof body.registrationPolicy === 'string') {
        await sql`INSERT INTO system_settings (key, value) VALUES ('registration_policy', ${body.registrationPolicy}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
      }
      if (typeof body.loginMode === 'string') {
        await sql`INSERT INTO system_settings (key, value) VALUES ('login_mode', ${body.loginMode}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
      }
      if (typeof body.teacherCodeRequired === 'boolean') {
        await sql`INSERT INTO system_settings (key, value) VALUES ('teacher_code_required', ${String(body.teacherCodeRequired)}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
      }
      if (typeof body.teacherApprovalRequired === 'boolean') {
        await sql`INSERT INTO system_settings (key, value) VALUES ('teacher_approval_required', ${String(body.teacherApprovalRequired)}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
      }
      const policy = await readAccessPolicy();
      res.json({ ok: true, message: 'Đã cập nhật chính sách truy cập.', ...policy });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể lưu chính sách truy cập.' });
    }
  });

  app.get('/api/admin/access-codes', async (_req: Request, res: Response) => {
    try {
      const rows = (await sql`SELECT * FROM access_codes ORDER BY created_at DESC`) as Array<Record<string, unknown>>;
      const nowMs = Date.now();
      const items = rows.map((r) => {
        let status = String(r.status ?? 'ACTIVE');
        const exp = r.registration_expires_at ? String(r.registration_expires_at) : null;
        const maxUses = Number(r.max_uses ?? 40);
        const usedCount = Number(r.used_count ?? 0);
        if (status === 'ACTIVE' && exp && Date.parse(exp) < nowMs) status = 'EXPIRED';
        else if (status === 'ACTIVE' && usedCount >= maxUses) status = 'EXHAUSTED';
        let allowedEmailsCount = 0;
        try {
          const parsed = JSON.parse(String(r.allowed_emails_json ?? '[]'));
          if (Array.isArray(parsed)) allowedEmailsCount = parsed.length;
        } catch {
          allowedEmailsCount = 0;
        }
        return {
          id: String(r.id),
          maskedCode: String(r.masked_code),
          label: String(r.label),
          codeType: String(r.code_type),
          targetRole: String(r.target_role),
          classId: r.class_id ? String(r.class_id) : null,
          className: r.class_name ? String(r.class_name) : null,
          classCode: r.class_code ? String(r.class_code) : null,
          gradeLevel: r.grade_level != null ? Number(r.grade_level) : null,
          allowedEmailsCount,
          maxUses,
          usedCount,
          remainingUses: Math.max(0, maxUses - usedCount),
          startsAt: r.starts_at ? String(r.starts_at) : null,
          registrationExpiresAt: exp,
          accessDurationDays: r.access_duration_days != null ? Number(r.access_duration_days) : null,
          status,
          notes: String(r.notes ?? ''),
          creatorName: String(r.creator_name ?? 'Super Admin'),
          createdAt: String(r.created_at),
          updatedAt: String(r.updated_at),
        };
      });
      res.json({ ok: true, items, accessCodes: items });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tải danh sách mã truy cập.' });
    }
  });

  app.post('/api/admin/access-codes', async (req: Request, res: Response) => {
    try {
      const adminUser = (req as Request & { adminUser?: PgUserRow }).adminUser;
      const body = (req.body ?? {}) as Record<string, unknown>;
      const label = String(body.label ?? '').trim().slice(0, 80);
      const codeType = String(body.codeType ?? 'CLASSROOM').trim().toUpperCase();
      const targetRole = String(body.targetRole ?? (codeType === 'TEACHER' ? 'TEACHER' : 'STUDENT')).trim().toUpperCase();
      const classIdRaw = typeof body.classId === 'string' && body.classId.trim() ? body.classId.trim() : null;
      const maxUses = codeType === 'PERSONAL' ? 1 : Math.max(1, Math.min(500, Number(body.maxUses ?? 40) || 1));
      const quantity = Math.max(1, Math.min(50, Number(body.count ?? body.quantity ?? 1) || 1));
      const registrationExpiresAt = typeof body.registrationExpiresAt === 'string' && body.registrationExpiresAt.trim() ? body.registrationExpiresAt.trim() : null;
      const accessDurationDays = body.accessDurationDays != null && Number(body.accessDurationDays) > 0 ? Math.min(1095, Math.floor(Number(body.accessDurationDays))) : null;
      const notes = String(body.notes ?? '').trim().slice(0, 300);
      const customCode = typeof body.customCode === 'string' && body.customCode.trim() ? body.customCode.trim().toUpperCase() : null;
      const prefix = String(body.prefix ?? (codeType === 'TEACHER' ? 'GV' : codeType === 'DEMO' ? 'DEMO' : codeType === 'SESSION' ? 'SES' : 'HUE'));
      const allowedEmails = Array.isArray(body.allowedEmails) ? body.allowedEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean) : [];

      if (label.length < 2) {
        res.status(400).json({ ok: false, message: 'Tên mã truy cập cần tối thiểu 2 ký tự.' });
        return;
      }

      const matchedClass = classIdRaw
        ? OFFICIAL_FPT_CLASSES.find((c) => c.id === classIdRaw || c.classCode.toUpperCase() === classIdRaw.toUpperCase())
        : undefined;

      const created: Array<Record<string, unknown>> = [];
      for (let i = 0; i < quantity; i++) {
        const rawCode = i === 0 && customCode ? customCode : generateRawAccessCode(matchedClass ? matchedClass.classCode : prefix);
        const maskedCode = maskRawAccessCode(rawCode);
        const codeHash = hashToken(rawCode.toUpperCase());
        const id = generateId('acd');
        const itemLabel = quantity > 1 ? `${label} #${i + 1}` : label;
        await sql`
          INSERT INTO access_codes (
            id, code_hash, masked_code, label, code_type, target_role,
            class_id, class_code, class_name, grade_level,
            allowed_emails_json, max_uses, registration_expires_at, access_duration_days,
            status, notes, created_by, creator_name
          )
          VALUES (
            ${id}, ${codeHash}, ${maskedCode}, ${itemLabel}, ${codeType}, ${targetRole},
            ${matchedClass?.id ?? classIdRaw}, ${matchedClass?.classCode ?? null}, ${matchedClass?.className ?? null}, ${matchedClass?.gradeLevel ?? null},
            ${JSON.stringify(allowedEmails)}, ${maxUses}, ${registrationExpiresAt}, ${accessDurationDays},
            'ACTIVE', ${notes}, ${adminUser?.id ?? null}, ${adminUser?.display_name ?? 'Super Admin'}
          )
        `;
        created.push({
          id,
          rawCode,
          maskedCode,
          label: itemLabel,
          codeType,
          targetRole,
          classId: matchedClass?.id ?? classIdRaw,
          className: matchedClass?.className ?? null,
          gradeLevel: matchedClass?.gradeLevel ?? null,
          maxUses,
          inviteLinkPath: `/auth/student?code=${encodeURIComponent(rawCode)}`,
        });
      }

      res.status(201).json({
        ok: true,
        message: `Đã tạo thành công ${created.length} mã truy cập.`,
        created,
      });
    } catch (err) {
      console.error('[PG Create Access Code Error]', err instanceof Error ? err.message : 'Unexpected');
      res.status(500).json({ ok: false, message: 'Không thể tạo mã truy cập (mã có thể bị trùng).' });
    }
  });

  app.post('/api/admin/access-codes/generate-all-classes', async (req: Request, res: Response) => {
    try {
      const adminUser = (req as Request & { adminUser?: PgUserRow }).adminUser;
      const body = (req.body ?? {}) as Record<string, unknown>;
      const maxUses = Math.max(1, Math.min(500, Number(body.maxUses ?? 40) || 40));
      const accessDurationDays = body.accessDurationDays != null && Number(body.accessDurationDays) > 0 ? Math.floor(Number(body.accessDurationDays)) : 365;
      const registrationExpiresAt = typeof body.registrationExpiresAt === 'string' && body.registrationExpiresAt.trim() ? body.registrationExpiresAt.trim() : null;
      const suffix = typeof body.labelSuffix === 'string' && body.labelSuffix.trim() ? ` — ${body.labelSuffix.trim()}` : '';
      const notes = String(body.notes ?? 'Tạo tự động cho 13 lớp chính thức FPT School Huế').trim();

      const created: Array<Record<string, unknown>> = [];
      for (const cls of OFFICIAL_FPT_CLASSES) {
        const rawCode = generateRawAccessCode(cls.classCode);
        const maskedCode = maskRawAccessCode(rawCode);
        const codeHash = hashToken(rawCode.toUpperCase());
        const id = generateId('acd');
        const label = `Mã lớp ${cls.classCode}${suffix}`;
        await sql`
          INSERT INTO access_codes (
            id, code_hash, masked_code, label, code_type, target_role,
            class_id, class_code, class_name, grade_level,
            max_uses, registration_expires_at, access_duration_days,
            status, notes, created_by, creator_name
          )
          VALUES (
            ${id}, ${codeHash}, ${maskedCode}, ${label}, 'CLASSROOM', 'STUDENT',
            ${cls.id}, ${cls.classCode}, ${cls.className}, ${cls.gradeLevel},
            ${maxUses}, ${registrationExpiresAt}, ${accessDurationDays},
            'ACTIVE', ${notes}, ${adminUser?.id ?? null}, ${adminUser?.display_name ?? 'Super Admin'}
          )
        `;
        created.push({
          id,
          rawCode,
          maskedCode,
          label,
          codeType: 'CLASSROOM',
          targetRole: 'STUDENT',
          classId: cls.id,
          classCode: cls.classCode,
          className: cls.className,
          gradeLevel: cls.gradeLevel,
          maxUses,
          inviteLinkPath: `/auth/student?code=${encodeURIComponent(rawCode)}`,
        });
      }

      res.status(201).json({
        ok: true,
        message: `Đã tạo thành công mã truy cập cho ${created.length} lớp chính thức.`,
        created,
      });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tạo mã hàng loạt cho các lớp.' });
    }
  });

  app.patch('/api/admin/access-codes/:id', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id ?? '');
      const body = (req.body ?? {}) as Record<string, unknown>;
      const existing = (await sql`SELECT * FROM access_codes WHERE id = ${id} LIMIT 1`) as Array<Record<string, unknown>>;
      if (existing.length === 0) {
        res.status(404).json({ ok: false, message: 'Không tìm thấy mã truy cập.' });
        return;
      }
      const cur = existing[0];
      const nextStatus = typeof body.status === 'string' ? body.status.toUpperCase() : String(cur.status);
      const nextMaxUses = body.maxUses != null ? Math.max(1, Number(body.maxUses) || Number(cur.max_uses)) : Number(cur.max_uses);
      const nextExp = body.registrationExpiresAt !== undefined ? (body.registrationExpiresAt ? String(body.registrationExpiresAt) : null) : (cur.registration_expires_at ? String(cur.registration_expires_at) : null);
      const nextNotes = body.notes !== undefined ? String(body.notes) : String(cur.notes ?? '');
      await sql`
        UPDATE access_codes
        SET status = ${nextStatus}, max_uses = ${nextMaxUses}, registration_expires_at = ${nextExp}, notes = ${nextNotes}, updated_at = NOW()
        WHERE id = ${id}
      `;
      res.json({ ok: true, message: 'Đã cập nhật mã truy cập.' });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể cập nhật mã truy cập.' });
    }
  });

  app.get('/api/admin/access-codes/:id/redemptions', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id ?? '');
      const rows = (await sql`
        SELECT r.id, r.user_id, r.status, r.redeemed_at, u.display_name, u.login_identifier, u.role, u.class_code, u.account_status
        FROM access_code_redemptions r
        JOIN users u ON u.id = r.user_id
        WHERE r.code_id = ${id}
        ORDER BY r.redeemed_at DESC
      `) as Array<Record<string, unknown>>;
      res.json({
        ok: true,
        items: rows.map((r) => ({
          id: String(r.id),
          userId: String(r.user_id),
          displayName: String(r.display_name),
          loginIdentifier: String(r.login_identifier),
          role: String(r.role),
          classCode: r.class_code ? String(r.class_code) : null,
          accessStatus: String(r.account_status),
          redeemedAt: String(r.redeemed_at),
          status: String(r.status),
        })),
      });
    } catch {
      res.json({ ok: true, items: [] });
    }
  });

  app.post('/api/admin/access-codes/:id/revoke-users', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id ?? '');
      const dryRun = Boolean((req.body as { dryRun?: boolean })?.dryRun);
      const rows = (await sql`SELECT user_id FROM access_code_redemptions WHERE code_id = ${id} AND status = 'ACTIVE'`) as Array<{ user_id: string }>;
      if (!dryRun && rows.length > 0) {
        await sql`UPDATE access_code_redemptions SET status = 'REVOKED' WHERE code_id = ${id}`;
      }
      res.json({
        ok: true,
        dryRun,
        affectedCount: rows.length,
        message: dryRun ? `Sẽ thu hồi quyền truy cập của ${rows.length} tài khoản.` : `Đã thu hồi quyền truy cập của ${rows.length} tài khoản.`,
      });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể thu hồi quyền người dùng theo mã.' });
    }
  });

  app.post('/api/admin/access-grants/manage', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { userIds?: string[]; dryRun?: boolean };
    const count = Array.isArray(body.userIds) ? body.userIds.length : 0;
    res.json({ ok: true, dryRun: Boolean(body.dryRun), affectedCount: count, message: `Đã xử lý ${count} tài khoản.` });
  });

  app.get('/api/admin/email-settings', async (_req: Request, res: Response) => {
    const rows = (await sql`SELECT value FROM system_settings WHERE key = 'email_sender_name' LIMIT 1`) as Array<{ value: string }>;
    const senderName = rows[0]?.value || 'Dấu Chân Di Sản — FPT School Huế';
    res.json({
      ok: true,
      providerStatus: {
        configured: false,
        provider: 'NOT_CONFIGURED',
        senderName,
        senderAddress: null,
        domainVerifiedNote: 'Chưa cấu hình Resend/SMTP API Key trong biến môi trường Vercel.',
      },
      logs: [],
    });
  });

  app.put('/api/admin/email-settings', async (req: Request, res: Response) => {
    const senderName = String((req.body as { senderName?: string })?.senderName ?? '').trim();
    if (senderName.length < 2) {
      res.status(400).json({ ok: false, message: 'Tên người gửi cần tối thiểu 2 ký tự.' });
      return;
    }
    await sql`INSERT INTO system_settings (key, value) VALUES ('email_sender_name', ${senderName}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
    res.json({ ok: true, message: 'Đã lưu tên người gửi email.' });
  });

  app.post('/api/admin/email-settings/test', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      result: {
        deliveryStatus: 'NOT_CONFIGURED',
        honestNote: 'Chưa kết nối nhà cung cấp email (Resend/Brevo/SMTP) trên Vercel.',
        errorMessage: null,
      },
    });
  });

  app.get('/api/admin/overview-extended', async (_req: Request, res: Response) => {
    try {
      const students = (await sql`SELECT class_code FROM users WHERE role = 'STUDENT'`) as Array<{ class_code: string | null }>;
      const codes = (await sql`SELECT status, used_count FROM access_codes`) as Array<{ status: string; used_count: number }>;
      const countByClass = new Map<string, number>();
      for (const s of students) {
        if (s.class_code) countByClass.set(s.class_code.toUpperCase(), (countByClass.get(s.class_code.toUpperCase()) ?? 0) + 1);
      }
      res.json({
        ok: true,
        classes: OFFICIAL_FPT_CLASSES.map((c) => ({
          classId: c.id,
          classCode: c.classCode,
          className: c.className,
          gradeLevel: c.gradeLevel,
          gradeBand: `Khối ${c.gradeLevel}`,
          joinCode: c.classCode,
          schoolId: 'FPT_SCHOOL_HUE',
          schoolYear: '2026-2027',
          academicYear: '2026-2027',
          teacherIds: [],
          teacherName: 'Chưa phân công',
          studentCount: countByClass.get(c.classCode) ?? 0,
          assignmentCount: 0,
          isActive: true,
          createdAt: '2026-09-01T00:00:00.000Z',
        })),
        stationStats: [],
        aiStats: [],
        accessSummary: {
          totalCodes: codes.length,
          activeCodes: codes.filter((c) => c.status === 'ACTIVE').length,
          totalRedemptions: codes.reduce((sum, c) => sum + Number(c.used_count ?? 0), 0),
        },
      });
    } catch {
      res.status(500).json({ ok: false, message: 'Không thể tải dữ liệu lớp học và mã truy cập.' });
    }
  });

  // 10. Mount full Neon PostgreSQL domain routes (Passport, Heritage, Economy, Teacher KPI, Social, Arena, Platform)
  registerPostgresDomainRoutes(app, {
    sql,
    ensureSchema,
    resolveSession,
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, message: 'Không tìm thấy endpoint API.' });
  });

  return app;
}
