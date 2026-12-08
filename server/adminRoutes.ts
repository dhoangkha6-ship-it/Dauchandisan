import { Router, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import {
  authenticateBearerRequest,
  formatAuthResponsePayload,
  issueUserSession,
  type AuthContext,
} from './authRoutes.ts';
import { getStudentCharacterByUserId, serializeCharacterRow } from './characterRoutes.ts';
import { getStudentLibraryProgress } from './libraryRoutes.ts';
import { getStudentPassportSummary } from './passportRoutes.ts';
import { getStudentSchoolProgress } from './schoolRoutes.ts';
import type { DbCharacterRow } from './db.ts';
import {
  countSuperAdmins,
  getNumericSetting,
  isBootstrapLocked,
  recordAdminAuditLog,
  recordLoginEvent,
  setSetting,
  type DbUserRow,
  type ServerAccountStatus,
  type ServerUserRole,
} from './db.ts';
import {
  extractClientIp,
  generateId,
  generateSessionToken,
  hashPassword,
  hashToken,
  isStrongPassword,
  isValidEmail,
  normalizeIdentifier,
  sanitizeUserAgent,
  timingSafeEqualString,
} from './security.ts';
import { createNotification } from './accessControlService.ts';
import { sendAccountLifecycleEmail, sendPasswordResetEmail } from './emailService.ts';

interface AdminAuthedRequest extends Request {
  adminContext?: AuthContext;
}

export type ActivityClassification =
  | 'RECENTLY_ACTIVE'
  | 'INACTIVE'
  | 'NEVER_LOGGED_IN'
  | 'SUSPENDED';

export function classifyUserActivity(params: {
  accountStatus: ServerAccountStatus;
  lastLoginAt: string | null;
  lastSeenAt: string | null;
  recentActivityMinutes: number;
  nowMs?: number;
}): ActivityClassification {
  if (params.accountStatus === 'SUSPENDED') {
    return 'SUSPENDED';
  }
  const reference = params.lastSeenAt ?? params.lastLoginAt;
  if (!reference) {
    return 'NEVER_LOGGED_IN';
  }
  const parsed = Date.parse(reference);
  if (Number.isNaN(parsed)) {
    return 'NEVER_LOGGED_IN';
  }
  const nowMs = params.nowMs ?? Date.now();
  const thresholdMs = params.recentActivityMinutes * 60 * 1000;
  return nowMs - parsed <= thresholdMs ? 'RECENTLY_ACTIVE' : 'INACTIVE';
}

function buildDateBuckets(fromIso: string, toIso: string): string[] {
  const start = new Date(`${fromIso.slice(0, 10)}T00:00:00.000Z`);
  const end = new Date(`${toIso.slice(0, 10)}T00:00:00.000Z`);
  const dates: string[] = [];
  const cursor = new Date(start);
  let guard = 0;
  while (cursor <= end && guard < 95) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard += 1;
  }
  return dates;
}

function resolveDashboardRange(query: Request['query']): {
  range: 'today' | '7d' | '30d' | 'custom';
  fromDate: string;
  toDate: string;
  fromIso: string;
  toIso: string;
} {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const rawRange = String(query.range ?? '7d').toLowerCase();

  if (rawRange === 'today') {
    return {
      range: 'today',
      fromDate: todayStr,
      toDate: todayStr,
      fromIso: `${todayStr}T00:00:00.000Z`,
      toIso: `${todayStr}T23:59:59.999Z`,
    };
  }

  if (rawRange === '30d') {
    const from = new Date(now);
    from.setUTCDate(from.getUTCDate() - 29);
    const fromStr = from.toISOString().slice(0, 10);
    return {
      range: '30d',
      fromDate: fromStr,
      toDate: todayStr,
      fromIso: `${fromStr}T00:00:00.000Z`,
      toIso: `${todayStr}T23:59:59.999Z`,
    };
  }

  if (rawRange === 'custom') {
    const rawFrom = typeof query.from === 'string' ? query.from.trim() : '';
    const rawTo = typeof query.to === 'string' ? query.to.trim() : '';
    const dateRe = /^\d{4}-\d{2}-\d{2}$/;
    if (dateRe.test(rawFrom) && dateRe.test(rawTo) && rawFrom <= rawTo) {
      return {
        range: 'custom',
        fromDate: rawFrom,
        toDate: rawTo,
        fromIso: `${rawFrom}T00:00:00.000Z`,
        toIso: `${rawTo}T23:59:59.999Z`,
      };
    }
  }

  const from = new Date(now);
  from.setUTCDate(from.getUTCDate() - 6);
  const fromStr = from.toISOString().slice(0, 10);
  return {
    range: '7d',
    fromDate: fromStr,
    toDate: todayStr,
    fromIso: `${fromStr}T00:00:00.000Z`,
    toIso: `${todayStr}T23:59:59.999Z`,
  };
}

export function createAdminRouter(db: DatabaseSync): Router {
  const router = Router();

  /**
   * One-time Owner Super Admin Bootstrap (Section 8).
   * Strictly permitted ONLY when zero SUPER_ADMIN accounts exist and bootstrap is unlocked.
   * Permanently locks immediately after creating the owner's Super Admin account.
   */
  router.post('/bootstrap', (req: Request, res: Response) => {
    const ip = extractClientIp(req);
    const ua = sanitizeUserAgent(req);

    if (isBootstrapLocked(db)) {
      res.status(403).json({
        ok: false,
        code: 'BOOTSTRAP_LOCKED',
        message: 'Tài khoản Super Admin đã được khởi tạo và cơ chế thiết lập ban đầu đã khóa vĩnh viễn.',
      });
      return;
    }

    const requiredToken = (process.env.SUPER_ADMIN_BOOTSTRAP_TOKEN ?? '').trim();
    const body = (req.body ?? {}) as Record<string, unknown>;

    if (requiredToken) {
      const providedToken = typeof body.bootstrapToken === 'string' ? body.bootstrapToken.trim() : '';
      if (!providedToken || !timingSafeEqualString(providedToken, requiredToken)) {
        res.status(403).json({
          ok: false,
          code: 'INVALID_BOOTSTRAP_TOKEN',
          message: 'Mã kích hoạt chủ sở hữu (Bootstrap Token) không hợp lệ.',
        });
        return;
      }
    }

    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim().length >= 2
        ? body.displayName.trim().slice(0, 80)
        : 'Quản trị viên Dấu chân di sản';

    if (!isValidEmail(rawEmail)) {
      res.status(400).json({
        ok: false,
        message: 'Vui lòng nhập email quản trị hợp lệ của chủ sở hữu sản phẩm.',
      });
      return;
    }

    if (!isStrongPassword(password, 8)) {
      res.status(400).json({
        ok: false,
        message: 'Mật khẩu Super Admin cần tối thiểu 8 ký tự, bao gồm cả chữ cái và chữ số.',
      });
      return;
    }

    if (password !== confirmPassword) {
      res.status(400).json({
        ok: false,
        message: 'Mật khẩu xác nhận chưa trùng khớp.',
      });
      return;
    }

    const normalizedEmail = normalizeIdentifier(rawEmail);
    const now = new Date().toISOString();
    const userId = generateId('ADM');

    db.exec('BEGIN IMMEDIATE');
    try {
      if (isBootstrapLocked(db)) {
        db.exec('ROLLBACK');
        res.status(403).json({
          ok: false,
          code: 'BOOTSTRAP_LOCKED',
          message: 'Tài khoản Super Admin đã được khởi tạo trước đó.',
        });
        return;
      }

      const existing = db
        .prepare(`SELECT id FROM users WHERE login_identifier = ? OR email = ?`)
        .get(normalizedEmail, normalizedEmail) as { id: string } | undefined;

      if (existing) {
        db.exec('ROLLBACK');
        res.status(409).json({
          ok: false,
          message: 'Email này đã tồn tại trong hệ thống.',
        });
        return;
      }

      db.prepare(
        `INSERT INTO users
          (id, login_identifier, email, display_name, password_hash, role, account_status, organization, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'SUPER_ADMIN', 'ACTIVE', ?, ?, ?)`,
      ).run(
        userId,
        normalizedEmail,
        normalizedEmail,
        displayName,
        hashPassword(password),
        'Ban Quản trị Dấu chân di sản',
        now,
        now,
      );

      db.prepare(
        `INSERT INTO user_roles (id, user_id, role, granted_by, granted_at) VALUES (?, ?, 'SUPER_ADMIN', 'OWNER_BOOTSTRAP', ?)`,
      ).run(generateId('ROL'), userId, now);

      db.prepare(
        `INSERT INTO user_activity (user_id, last_login_at, last_seen_at, last_route, updated_at) VALUES (?, ?, ?, '/admin/dashboard', ?)`,
      ).run(userId, now, now, now);

      setSetting(db, 'bootstrap_locked', 'true', userId);

      recordLoginEvent(db, {
        userId,
        identifier: normalizedEmail,
        role: 'SUPER_ADMIN',
        eventType: 'ACCOUNT_CREATED',
        ipAddress: ip,
        userAgent: ua,
        metadata: { source: 'OWNER_ONE_TIME_BOOTSTRAP' },
        createdAt: now,
      });

      recordAdminAuditLog(db, {
        actorUserId: userId,
        actorDisplayName: displayName,
        actionType: 'SUPER_ADMIN_BOOTSTRAPPED',
        targetUserId: userId,
        targetIdentifier: normalizedEmail,
        summary: 'Chủ sở hữu khởi tạo tài khoản Super Admin thành công và khóa vĩnh viễn cơ chế bootstrap.',
        ipAddress: ip,
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const adminUser = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as unknown as DbUserRow;
    const issued = issueUserSession(db, adminUser, req);

    recordLoginEvent(db, {
      userId,
      identifier: normalizedEmail,
      role: 'SUPER_ADMIN',
      eventType: 'LOGIN_SUCCESS',
      ipAddress: ip,
      userAgent: ua,
      metadata: { via: 'OWNER_BOOTSTRAP' },
    });

    res.status(201).json({
      ok: true,
      status: 'SUCCESS',
      message: 'Khởi tạo tài khoản Super Admin thành công. Cơ chế khởi tạo ban đầu đã được khóa.',
      ...formatAuthResponsePayload(db, adminUser, issued),
    });
  });

  // Strict server-side RBAC middleware protecting ALL remaining /api/admin/* endpoints
  const requireSuperAdmin = (req: AdminAuthedRequest, res: Response, next: NextFunction) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({
        ok: false,
        code: auth.code,
        message: auth.message,
      });
      return;
    }

    if (auth.context.user.role !== 'SUPER_ADMIN' || auth.context.user.account_status !== 'ACTIVE') {
      res.status(403).json({
        ok: false,
        code: 'SUPER_ADMIN_REQUIRED',
        message: 'Truy cập bị từ chối. Chỉ tài khoản Super Admin đang hoạt động mới có quyền truy cập.',
      });
      return;
    }

    req.adminContext = auth.context;
    next();
  };

  router.use(requireSuperAdmin);

  router.get('/dashboard', (req: AdminAuthedRequest, res: Response) => {
    const rangeInfo = resolveDashboardRange(req.query);
    const recentActivityMinutes = getNumericSetting(db, 'recent_activity_minutes', 5);
    const nowIso = new Date().toISOString();
    const todayPrefix = `${nowIso.slice(0, 10)}T00:00:00.000Z`;

    const allUsers = db
      .prepare(
        `SELECT u.id, u.role, u.account_status, u.character_created, u.created_at, a.last_login_at, a.last_seen_at
         FROM users u
         LEFT JOIN user_activity a ON a.user_id = u.id`,
      )
      .all() as Array<{
      id: string;
      role: ServerUserRole;
      account_status: ServerAccountStatus;
      character_created: number;
      created_at: string;
      last_login_at: string | null;
      last_seen_at: string | null;
    }>;

    let totalStudents = 0;
    let totalTeachers = 0;
    let totalSuperAdmins = 0;
    let pendingTeachers = 0;
    let activeUsers = 0;
    let suspendedUsers = 0;
    let recentlyActiveUsers = 0;
    let inactiveUsers = 0;
    let neverLoggedInUsers = 0;
    let newUsersInRange = 0;
    let studentsWithCharacter = 0;

    const nowMs = Date.now();
    for (const u of allUsers) {
      if (u.role === 'STUDENT') {
        totalStudents += 1;
        if (u.character_created) studentsWithCharacter += 1;
      }
      if (u.role === 'TEACHER') totalTeachers += 1;
      if (u.role === 'SUPER_ADMIN') totalSuperAdmins += 1;
      if (u.role === 'TEACHER' && u.account_status === 'PENDING_VERIFICATION') pendingTeachers += 1;
      if (u.account_status === 'ACTIVE') activeUsers += 1;
      if (u.account_status === 'SUSPENDED') suspendedUsers += 1;
      if (u.created_at >= rangeInfo.fromIso && u.created_at <= rangeInfo.toIso) {
        newUsersInRange += 1;
      }

      const cls = classifyUserActivity({
        accountStatus: u.account_status,
        lastLoginAt: u.last_login_at,
        lastSeenAt: u.last_seen_at,
        recentActivityMinutes,
        nowMs,
      });
      if (cls === 'RECENTLY_ACTIVE') recentlyActiveUsers += 1;
      else if (cls === 'INACTIVE') inactiveUsers += 1;
      else if (cls === 'NEVER_LOGGED_IN') neverLoggedInUsers += 1;
    }

    const studentsWithoutCharacter = Math.max(0, totalStudents - studentsWithCharacter);
    const characterCompletionRate =
      totalStudents > 0 ? Math.round((studentsWithCharacter / totalStudents) * 100) : 0;

    // Real Phase 05 FPT School Huế onboarding metrics queried directly from school_progress
    const schoolStatsRow = db
      .prepare(
        `SELECT
           SUM(CASE WHEN sp.school_intro_started = 1 THEN 1 ELSE 0 END) AS started_count,
           SUM(CASE WHEN sp.teacher_met = 1 THEN 1 ELSE 0 END) AS teacher_met_count,
           SUM(CASE WHEN sp.dialogue_completed = 1 THEN 1 ELSE 0 END) AS dialogue_completed_count,
           SUM(CASE WHEN sp.school_intro_completed = 1 THEN 1 ELSE 0 END) AS intro_completed_count,
           SUM(CASE WHEN sp.library_unlocked = 1 THEN 1 ELSE 0 END) AS library_unlocked_count
         FROM school_progress sp
         INNER JOIN users u ON u.id = sp.user_id
         WHERE u.role = 'STUDENT'`,
      )
      .get() as {
      started_count: number | null;
      teacher_met_count: number | null;
      dialogue_completed_count: number | null;
      intro_completed_count: number | null;
      library_unlocked_count: number | null;
    };

    const schoolIntroStartedCount = Number(schoolStatsRow?.started_count ?? 0);
    const teacherMetCount = Number(schoolStatsRow?.teacher_met_count ?? 0);
    const teacherDialogueCompletedCount = Number(schoolStatsRow?.dialogue_completed_count ?? 0);
    const schoolIntroCompletedCount = Number(schoolStatsRow?.intro_completed_count ?? 0);
    const libraryUnlockedCount = Number(schoolStatsRow?.library_unlocked_count ?? 0);

    // Real Phase 06 Library & Heritage Passport metrics queried directly from library_progress & passports
    const libraryStatsRow = db
      .prepare(
        `SELECT
           SUM(CASE WHEN lp.library_intro_started = 1 THEN 1 ELSE 0 END) AS library_visited_count,
           SUM(CASE WHEN lp.library_intro_completed = 1 THEN 1 ELSE 0 END) AS library_completed_count,
           SUM(CASE WHEN lp.world_map_unlocked = 1 THEN 1 ELSE 0 END) AS world_map_unlocked_count
         FROM library_progress lp
         INNER JOIN users u ON u.id = lp.user_id
         WHERE u.role = 'STUDENT'`,
      )
      .get() as {
      library_visited_count: number | null;
      library_completed_count: number | null;
      world_map_unlocked_count: number | null;
    };

    const passportIssuedRow = db
      .prepare(
        `SELECT COUNT(*) AS count
         FROM passports p
         INNER JOIN users u ON u.id = p.user_id
         WHERE u.role = 'STUDENT'`,
      )
      .get() as { count: number | null };

    const libraryVisitedCount = Number(libraryStatsRow?.library_visited_count ?? 0);
    const passportIssuedCount = Number(passportIssuedRow?.count ?? 0);
    const libraryCompletedCount = Number(libraryStatsRow?.library_completed_count ?? 0);
    const worldMapUnlockedCount = Number(libraryStatsRow?.world_map_unlocked_count ?? 0);
    const onboardingCompletionRate =
      totalStudents > 0 ? Math.round((worldMapUnlockedCount / totalStudents) * 100) : 0;

    const todayLoginStats = db
      .prepare(
        `SELECT event_type, COUNT(*) AS count
         FROM login_events
         WHERE created_at >= ? AND event_type IN ('LOGIN_SUCCESS', 'LOGIN_FAILED')
         GROUP BY event_type`,
      )
      .all(todayPrefix) as Array<{ event_type: string; count: number }>;

    let totalLoginsToday = 0;
    let failedLoginsToday = 0;
    for (const row of todayLoginStats) {
      if (row.event_type === 'LOGIN_SUCCESS') totalLoginsToday = Number(row.count);
      if (row.event_type === 'LOGIN_FAILED') failedLoginsToday = Number(row.count);
    }

    const activeSessionsRow = db
      .prepare(`SELECT COUNT(*) AS count FROM sessions WHERE revoked_at IS NULL AND expires_at > ?`)
      .get(nowIso) as { count: number };

    const rangeEvents = db
      .prepare(
        `SELECT substr(created_at, 1, 10) AS day, event_type, COUNT(*) AS count
         FROM login_events
         WHERE created_at >= ? AND created_at <= ?
           AND event_type IN ('LOGIN_SUCCESS', 'LOGIN_FAILED')
         GROUP BY day, event_type`,
      )
      .all(rangeInfo.fromIso, rangeInfo.toIso) as Array<{
      day: string;
      event_type: string;
      count: number;
    }>;

    const rangeUsers = db
      .prepare(
        `SELECT substr(created_at, 1, 10) AS day, role, COUNT(*) AS count
         FROM users
         WHERE created_at >= ? AND created_at <= ?
         GROUP BY day, role`,
      )
      .all(rangeInfo.fromIso, rangeInfo.toIso) as Array<{
      day: string;
      role: ServerUserRole;
      count: number;
    }>;

    const buckets = buildDateBuckets(rangeInfo.fromDate, rangeInfo.toDate);
    const loginMap = new Map<string, { success: number; failed: number }>();
    const growthMap = new Map<string, { students: number; teachers: number; total: number }>();

    for (const day of buckets) {
      loginMap.set(day, { success: 0, failed: 0 });
      growthMap.set(day, { students: 0, teachers: 0, total: 0 });
    }

    let totalLoginsInRange = 0;
    for (const row of rangeEvents) {
      const entry = loginMap.get(row.day);
      if (!entry) continue;
      if (row.event_type === 'LOGIN_SUCCESS') {
        entry.success += Number(row.count);
        totalLoginsInRange += Number(row.count);
      } else if (row.event_type === 'LOGIN_FAILED') {
        entry.failed += Number(row.count);
      }
    }

    for (const row of rangeUsers) {
      const entry = growthMap.get(row.day);
      if (!entry) continue;
      const c = Number(row.count);
      if (row.role === 'STUDENT') entry.students += c;
      if (row.role === 'TEACHER') entry.teachers += c;
      entry.total += c;
    }

    res.json({
      ok: true,
      meta: {
        range: rangeInfo.range,
        fromDate: rangeInfo.fromDate,
        toDate: rangeInfo.toDate,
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
        totalLoginsToday,
        failedLoginsToday,
        newUsersInRange,
        totalLoginsInRange,
        activeSessionsCount: Number(activeSessionsRow?.count ?? 0),
        studentsWithCharacter,
        studentsWithoutCharacter,
        characterCompletionRate,
        schoolIntroStartedCount,
        teacherMetCount,
        teacherDialogueCompletedCount,
        schoolIntroCompletedCount,
        libraryUnlockedCount,
        libraryVisitedCount,
        passportIssuedCount,
        libraryCompletedCount,
        worldMapUnlockedCount,
        onboardingCompletionRate,
      },
      charts: {
        dailyLogins: buckets.map((date) => ({
          date,
          success: loginMap.get(date)?.success ?? 0,
          failed: loginMap.get(date)?.failed ?? 0,
        })),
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
          {
            status: 'RECENTLY_ACTIVE',
            label: `Hoạt động gần đây (≤ ${recentActivityMinutes} phút)`,
            count: recentlyActiveUsers,
          },
          { status: 'INACTIVE', label: 'Không hoạt động gần đây', count: inactiveUsers },
          { status: 'NEVER_LOGGED_IN', label: 'Chưa từng đăng nhập', count: neverLoggedInUsers },
          { status: 'SUSPENDED', label: 'Tài khoản bị khóa', count: suspendedUsers },
        ],
        characterCompletion: [
          { status: 'CREATED', label: 'Đã tạo nhân vật', count: studentsWithCharacter },
          { status: 'PENDING', label: 'Chưa tạo nhân vật', count: studentsWithoutCharacter },
        ],
      },
    });
  });

  router.get('/users', (req: AdminAuthedRequest, res: Response) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const roleFilter = String(req.query.role ?? 'ALL').toUpperCase();
    const statusFilter = String(req.query.status ?? 'ALL').toUpperCase();
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const limit = Math.min(50, Math.max(5, Number.parseInt(String(req.query.limit ?? '15'), 10) || 15));
    const offset = (page - 1) * limit;
    const recentActivityMinutes = getNumericSetting(db, 'recent_activity_minutes', 5);
    const nowIso = new Date().toISOString();

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (search) {
      conditions.push(`(u.display_name LIKE ? OR u.login_identifier LIKE ? OR COALESCE(u.email, '') LIKE ? OR COALESCE(u.organization, '') LIKE ?)`);
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    if (roleFilter === 'STUDENT' || roleFilter === 'TEACHER' || roleFilter === 'SUPER_ADMIN') {
      conditions.push(`u.role = ?`);
      params.push(roleFilter);
    }

    if (
      statusFilter === 'ACTIVE' ||
      statusFilter === 'PENDING_VERIFICATION' ||
      statusFilter === 'SUSPENDED' ||
      statusFilter === 'REJECTED'
    ) {
      conditions.push(`u.account_status = ?`);
      params.push(statusFilter);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const totalRow = db
      .prepare(`SELECT COUNT(*) AS count FROM users u ${whereClause}`)
      .get(...params) as { count: number };

    const rows = db
      .prepare(
        `SELECT
           u.id, u.login_identifier, u.email, u.display_name, u.role, u.account_status,
           u.organization, u.class_code, u.character_created, u.created_at, u.updated_at,
           a.last_login_at, a.last_seen_at, a.last_route,
           c.display_name AS character_display_name, c.gender AS character_gender,
           g.access_status AS grant_status, g.expires_at AS grant_expires_at,
           (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > ?) AS active_sessions
         FROM users u
         LEFT JOIN user_activity a ON a.user_id = u.id
         LEFT JOIN characters c ON c.user_id = u.id
         LEFT JOIN user_access_grants g ON g.user_id = u.id
         ${whereClause}
         ORDER BY u.created_at DESC
         LIMIT ? OFFSET ?`,
      )
      .all(nowIso, ...params, limit, offset) as Array<{
      id: string;
      login_identifier: string;
      email: string | null;
      display_name: string;
      role: ServerUserRole;
      account_status: ServerAccountStatus;
      organization: string | null;
      class_code: string | null;
      character_created: number;
      created_at: string;
      updated_at: string;
      last_login_at: string | null;
      last_seen_at: string | null;
      last_route: string | null;
      character_display_name: string | null;
      character_gender: 'MALE' | 'FEMALE' | null;
      grant_status: string | null;
      grant_expires_at: string | null;
      active_sessions: number;
    }>;

    const nowMs = Date.now();
    const items = rows.map((row) => ({
      id: row.id,
      loginIdentifier: row.login_identifier,
      email: row.email,
      displayName: row.display_name,
      role: row.role,
      accountStatus: row.account_status,
      accessStatus: row.role === 'SUPER_ADMIN' ? 'GRANTED' : (row.grant_status ?? 'LEGACY'),
      accessExpiresAt: row.grant_expires_at ?? null,
      organization: row.organization,
      classCode: row.class_code,
      characterCreated: row.role === 'STUDENT' ? Boolean(row.character_created || row.character_display_name) : null,
      characterDisplayName: row.character_display_name,
      characterGender: row.character_gender,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastLoginAt: row.last_login_at,
      lastSeenAt: row.last_seen_at,
      lastRoute: row.last_route,
      activeSessions: Number(row.active_sessions ?? 0),
      activityState: classifyUserActivity({
        accountStatus: row.account_status,
        lastLoginAt: row.last_login_at,
        lastSeenAt: row.last_seen_at,
        recentActivityMinutes,
        nowMs,
      }),
    }));

    const total = Number(totalRow?.count ?? 0);
    res.json({
      ok: true,
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      recentActivityMinutes,
    });
  });

  router.get('/users/:id', (req: AdminAuthedRequest, res: Response) => {
    const userId = String(req.params.id ?? '');
    const nowIso = new Date().toISOString();
    const recentActivityMinutes = getNumericSetting(db, 'recent_activity_minutes', 5);

    const row = db
      .prepare(
        `SELECT
           u.id, u.login_identifier, u.email, u.display_name, u.role, u.account_status,
           u.organization, u.class_code, u.character_created, u.school_intro_completed, u.passport_received,
           u.created_at, u.updated_at,
           a.last_login_at, a.last_seen_at, a.last_route,
           (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > ?) AS active_sessions
         FROM users u
         LEFT JOIN user_activity a ON a.user_id = u.id
         WHERE u.id = ?`,
      )
      .get(nowIso, userId) as
      | {
          id: string;
          login_identifier: string;
          email: string | null;
          display_name: string;
          role: ServerUserRole;
          account_status: ServerAccountStatus;
          organization: string | null;
          class_code: string | null;
          character_created: number;
          school_intro_completed: number;
          passport_received: number;
          created_at: string;
          updated_at: string;
          last_login_at: string | null;
          last_seen_at: string | null;
          last_route: string | null;
          active_sessions: number;
        }
      | undefined;

    if (!row) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản.' });
      return;
    }

    const teacherVerification = db
      .prepare(
        `SELECT id, work_email, organization, invite_code, status, reviewed_by, review_note, reviewed_at, created_at
         FROM teacher_verifications WHERE user_id = ?`,
      )
      .get(userId);

    const recentEvents = db
      .prepare(
        `SELECT id, event_type, ip_address, user_agent, error_code, created_at
         FROM login_events WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`,
      )
      .all(userId);

    const character = row.role === 'STUDENT' ? getStudentCharacterByUserId(db, userId) : null;
    const schoolProgress = row.role === 'STUDENT' ? getStudentSchoolProgress(db, userId) : null;
    const libraryProgress = row.role === 'STUDENT' ? getStudentLibraryProgress(db, userId) : null;
    const passport = row.role === 'STUDENT' ? getStudentPassportSummary(db, userId) : null;
    const earnedStampsRow =
      row.role === 'STUDENT'
        ? (db
            .prepare(`SELECT COUNT(*) AS count FROM user_stamps WHERE user_id = ?`)
            .get(userId) as { count: number } | undefined)
        : undefined;

    res.json({
      ok: true,
      user: {
        id: row.id,
        loginIdentifier: row.login_identifier,
        email: row.email,
        displayName: row.display_name,
        role: row.role,
        accountStatus: row.account_status,
        organization: row.organization,
        classCode: row.class_code,
        characterCreated: row.role === 'STUDENT' ? Boolean(row.character_created || character) : null,
        characterDisplayName: character?.displayName ?? null,
        characterGender: character?.gender ?? null,
        onboarding:
          row.role === 'STUDENT'
            ? {
                characterCreated: Boolean(row.character_created || character),
                schoolIntroStarted: Boolean(schoolProgress?.schoolIntroStarted),
                teacherMet: Boolean(schoolProgress?.teacherMet),
                dialogueCompleted: Boolean(schoolProgress?.dialogueCompleted),
                schoolIntroCompleted: Boolean(
                  row.school_intro_completed || schoolProgress?.schoolIntroCompleted,
                ),
                libraryUnlocked: Boolean(schoolProgress?.libraryUnlocked),
                libraryIntroStarted: Boolean(libraryProgress?.libraryIntroStarted),
                passportReceived: Boolean(passport),
                libraryIntroCompleted: Boolean(libraryProgress?.libraryIntroCompleted),
                worldMapUnlocked: Boolean(libraryProgress?.worldMapUnlocked),
              }
            : null,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        lastLoginAt: row.last_login_at,
        lastSeenAt: row.last_seen_at,
        lastRoute: row.last_route,
        activeSessions: Number(row.active_sessions ?? 0),
        activityState: classifyUserActivity({
          accountStatus: row.account_status,
          lastLoginAt: row.last_login_at,
          lastSeenAt: row.last_seen_at,
          recentActivityMinutes,
        }),
      },
      character,
      schoolProgress,
      libraryProgress,
      passport: passport
        ? {
            ...passport,
            earnedStampsCount: Number(earnedStampsRow?.count ?? 0),
          }
        : null,
      teacherVerification: teacherVerification ?? null,
      recentEvents,
    });
  });

  router.post('/users/:id/approve', async (req: AdminAuthedRequest, res: Response) => {
    const actor = req.adminContext!.user;
    const targetId = String(req.params.id ?? '');
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 240) : null;
    const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId) as
      | DbUserRow
      | undefined;

    if (!target) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản cần phê duyệt.' });
      return;
    }

    if (target.role !== 'TEACHER') {
      res.status(400).json({ ok: false, message: 'Chỉ áp dụng phê duyệt xác minh cho tài khoản Giáo viên.' });
      return;
    }

    if (target.account_status === 'ACTIVE') {
      res.status(400).json({ ok: false, message: 'Tài khoản giáo viên này đã được kích hoạt trước đó.' });
      return;
    }

    const now = new Date().toISOString();
    const ip = extractClientIp(req);

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`UPDATE users SET account_status = 'ACTIVE', updated_at = ? WHERE id = ?`).run(
        now,
        target.id,
      );

      db.prepare(
        `UPDATE teacher_verifications
         SET status = 'APPROVED', reviewed_by = ?, review_note = ?, reviewed_at = ?, updated_at = ?
         WHERE user_id = ?`,
      ).run(actor.id, note, now, now, target.id);

      db.prepare(
        `INSERT INTO user_access_grants
          (user_id, access_status, source_type, source_code_id, granted_by, granted_at, expires_at, revoked_at, revoke_reason, updated_at)
         VALUES (?, 'GRANTED', 'ADMIN_DIRECT', NULL, ?, ?, NULL, NULL, NULL, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           access_status = 'GRANTED',
           revoked_at = NULL,
           revoke_reason = NULL,
           updated_at = excluded.updated_at`,
      ).run(target.id, actor.id, now, now);

      recordLoginEvent(db, {
        userId: target.id,
        identifier: target.login_identifier,
        role: target.role,
        eventType: 'ACCOUNT_APPROVED',
        ipAddress: ip,
        metadata: { approvedBy: actor.id, note },
        createdAt: now,
      });

      recordAdminAuditLog(db, {
        actorUserId: actor.id,
        actorDisplayName: actor.display_name,
        actionType: 'APPROVE_TEACHER',
        targetUserId: target.id,
        targetIdentifier: target.login_identifier,
        summary: `Phê duyệt tài khoản giáo viên ${target.display_name} (${target.login_identifier}).`,
        details: note ? { note } : null,
        ipAddress: ip,
      });

      createNotification(db, {
        userId: target.id,
        category: 'ACCOUNT',
        title: 'Tài khoản giáo viên đã được phê duyệt',
        message: 'Quản trị viên đã xác nhận tài khoản của bạn. Bạn đã có thể tạo lớp học, giao hành trình và chấm Rubric.',
        linkRoute: '/teacher/dashboard',
        dedupeKey: `teacher-approved:${target.id}`,
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const emailTarget = target.email || (isValidEmail(target.login_identifier) ? target.login_identifier : null);
    let emailDelivery = null;
    if (emailTarget) {
      const baseUrl = (process.env.APP_BASE_URL ?? '').trim().replace(/\/+$/, '') || `http://${req.headers.host || 'localhost:3000'}`;
      emailDelivery = await sendAccountLifecycleEmail(db, {
        toEmail: emailTarget,
        emailType: 'TEACHER_APPROVED',
        title: 'Tài khoản giáo viên đã được phê duyệt',
        paragraphs: [
          `Xin chào thầy/cô ${target.display_name},`,
          'Tài khoản giáo viên của bạn trên <strong>DẤU CHÂN DI SẢN</strong> đã được quản trị viên xác minh và kích hoạt.',
          note ? `Ghi chú từ quản trị viên: ${note}` : 'Bạn đã có thể đăng nhập để tạo lớp học, giao nhiệm vụ khám phá di sản và theo dõi tiến trình học sinh.',
        ],
        ctaLabel: 'VÀO KHÔNG GIAN GIÁO VIÊN',
        ctaUrl: `${baseUrl}/auth?role=teacher`,
      });
    }

    res.json({ ok: true, message: 'Đã phê duyệt và kích hoạt tài khoản giáo viên.', emailDelivery });
  });

  router.post('/users/:id/reject', async (req: AdminAuthedRequest, res: Response) => {
    const actor = req.adminContext!.user;
    const targetId = String(req.params.id ?? '');
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 240) : null;
    const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId) as
      | DbUserRow
      | undefined;

    if (!target) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản.' });
      return;
    }

    if (target.role !== 'TEACHER') {
      res.status(400).json({ ok: false, message: 'Chỉ áp dụng từ chối xác minh cho tài khoản Giáo viên.' });
      return;
    }

    const now = new Date().toISOString();
    const ip = extractClientIp(req);

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`UPDATE users SET account_status = 'REJECTED', updated_at = ? WHERE id = ?`).run(
        now,
        target.id,
      );

      db.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(
        now,
        target.id,
      );

      db.prepare(
        `UPDATE teacher_verifications
         SET status = 'REJECTED', reviewed_by = ?, review_note = ?, reviewed_at = ?, updated_at = ?
         WHERE user_id = ?`,
      ).run(actor.id, note, now, now, target.id);

      recordLoginEvent(db, {
        userId: target.id,
        identifier: target.login_identifier,
        role: target.role,
        eventType: 'ACCOUNT_REJECTED',
        ipAddress: ip,
        metadata: { rejectedBy: actor.id, note },
        createdAt: now,
      });

      recordAdminAuditLog(db, {
        actorUserId: actor.id,
        actorDisplayName: actor.display_name,
        actionType: 'REJECT_TEACHER',
        targetUserId: target.id,
        targetIdentifier: target.login_identifier,
        summary: `Từ chối xác minh tài khoản giáo viên ${target.display_name} (${target.login_identifier}).`,
        details: note ? { note } : null,
        ipAddress: ip,
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const emailTarget = target.email || (isValidEmail(target.login_identifier) ? target.login_identifier : null);
    let emailDelivery = null;
    if (emailTarget) {
      emailDelivery = await sendAccountLifecycleEmail(db, {
        toEmail: emailTarget,
        emailType: 'TEACHER_REJECTED',
        title: 'Thông báo kết quả xác minh tài khoản giáo viên',
        paragraphs: [
          `Xin chào ${target.display_name},`,
          'Rất tiếc, yêu cầu xác minh tài khoản giáo viên trên DẤU CHÂN DI SẢN chưa được phê duyệt tại thời điểm này.',
          note ? `Lý do / ghi chú: ${note}` : 'Vui lòng liên hệ Ban quản trị dự án để bổ sung thông tin đơn vị công tác.',
        ],
      });
    }

    res.json({ ok: true, message: 'Đã cập nhật trạng thái từ chối xác minh tài khoản giáo viên.', emailDelivery });
  });

  router.post('/users/:id/status', (req: AdminAuthedRequest, res: Response) => {
    const actor = req.adminContext!.user;
    const targetId = String(req.params.id ?? '');
    const nextStatus = String(req.body?.status ?? '').trim().toUpperCase();
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 240) : null;

    if (nextStatus !== 'ACTIVE' && nextStatus !== 'SUSPENDED') {
      res.status(400).json({ ok: false, message: 'Trạng thái cập nhật chỉ hỗ trợ ACTIVE hoặc SUSPENDED.' });
      return;
    }

    const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId) as
      | DbUserRow
      | undefined;

    if (!target) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản.' });
      return;
    }

    // Protect the last active SUPER_ADMIN from accidental lockout or demotion
    if (target.role === 'SUPER_ADMIN' && nextStatus === 'SUSPENDED') {
      const activeSuperAdmins = countSuperAdmins(db, true);
      if (activeSuperAdmins <= 1) {
        res.status(400).json({
          ok: false,
          code: 'LAST_SUPER_ADMIN_PROTECTED',
          message: 'Không thể khóa tài khoản Super Admin đang hoạt động duy nhất của hệ thống.',
        });
        return;
      }
    }

    const now = new Date().toISOString();
    const ip = extractClientIp(req);

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`UPDATE users SET account_status = ?, updated_at = ? WHERE id = ?`).run(
        nextStatus,
        now,
        target.id,
      );

      if (nextStatus === 'SUSPENDED') {
        db.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(
          now,
          target.id,
        );
      }

      recordLoginEvent(db, {
        userId: target.id,
        identifier: target.login_identifier,
        role: target.role,
        eventType: nextStatus === 'SUSPENDED' ? 'ACCOUNT_SUSPENDED' : 'ACCOUNT_REACTIVATED',
        ipAddress: ip,
        metadata: { actorId: actor.id, reason },
        createdAt: now,
      });

      recordAdminAuditLog(db, {
        actorUserId: actor.id,
        actorDisplayName: actor.display_name,
        actionType: nextStatus === 'SUSPENDED' ? 'SUSPEND_USER' : 'REACTIVATE_USER',
        targetUserId: target.id,
        targetIdentifier: target.login_identifier,
        summary:
          nextStatus === 'SUSPENDED'
            ? `Tạm khóa tài khoản ${target.display_name} (${target.login_identifier}) và thu hồi toàn bộ phiên đang hoạt động.`
            : `Mở khóa tài khoản ${target.display_name} (${target.login_identifier}).`,
        details: reason ? { reason } : null,
        ipAddress: ip,
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.json({
      ok: true,
      message:
        nextStatus === 'SUSPENDED'
          ? 'Đã tạm khóa tài khoản và thu hồi toàn bộ phiên đăng nhập (dữ liệu học tập vẫn được bảo toàn).'
          : 'Đã mở khóa tài khoản thành công.',
    });
  });

  router.post('/users/:id/revoke-sessions', (req: AdminAuthedRequest, res: Response) => {
    const actor = req.adminContext!.user;
    const targetId = String(req.params.id ?? '');
    const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId) as
      | DbUserRow
      | undefined;

    if (!target) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản.' });
      return;
    }

    const now = new Date().toISOString();
    const ip = extractClientIp(req);
    const result = db
      .prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`)
      .run(now, target.id);

    recordAdminAuditLog(db, {
      actorUserId: actor.id,
      actorDisplayName: actor.display_name,
      actionType: 'REVOKE_SESSIONS',
      targetUserId: target.id,
      targetIdentifier: target.login_identifier,
      summary: `Thu hồi ${Number(result.changes)} phiên đăng nhập của ${target.display_name}.`,
      ipAddress: ip,
    });

    res.json({
      ok: true,
      revokedCount: Number(result.changes),
      message: `Đã thu hồi ${Number(result.changes)} phiên đăng nhập đang hoạt động.`,
    });
  });

  router.post('/users/:id/request-password-reset', async (req: AdminAuthedRequest, res: Response) => {
    const actor = req.adminContext!.user;
    const targetId = String(req.params.id ?? '');
    const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId) as
      | DbUserRow
      | undefined;

    if (!target) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản.' });
      return;
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const ip = extractClientIp(req);
    const expiryMinutes = 30;
    const expiresAt = new Date(now.getTime() + expiryMinutes * 60 * 1000).toISOString();
    const rawToken = generateSessionToken();
    const tokenHash = hashToken(rawToken);
    const emailTarget = target.email || (isValidEmail(target.login_identifier) ? target.login_identifier : null);

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL`).run(
        nowIso,
        target.id,
      );
      db.prepare(
        `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, requested_ip, created_at)
         VALUES (?, ?, ?, ?, NULL, ?, ?)`,
      ).run(generateId('PRT'), target.id, tokenHash, expiresAt, ip, nowIso);

      recordLoginEvent(db, {
        userId: target.id,
        identifier: target.login_identifier,
        role: target.role,
        eventType: 'PASSWORD_RESET_REQUESTED',
        ipAddress: ip,
        metadata: { requestedByAdmin: actor.id, hasEmail: Boolean(emailTarget) },
        createdAt: nowIso,
      });

      recordAdminAuditLog(db, {
        actorUserId: actor.id,
        actorDisplayName: actor.display_name,
        actionType: 'REQUEST_PASSWORD_RESET',
        targetUserId: target.id,
        targetIdentifier: target.login_identifier,
        summary: `Khởi tạo liên kết đặt lại mật khẩu an toàn cho ${target.display_name} (không hiển thị mật khẩu).`,
        ipAddress: ip,
      });
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    let emailDelivery = null;
    if (emailTarget) {
      const baseUrl =
        (process.env.APP_BASE_URL ?? '').trim().replace(/\/+$/, '') || `http://${req.headers.host || 'localhost:3000'}`;
      const resetUrl = `${baseUrl}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;
      emailDelivery = await sendPasswordResetEmail(db, emailTarget, resetUrl, expiryMinutes);
    }

    res.json({
      ok: true,
      emailDelivery,
      message: emailTarget
        ? emailDelivery?.deliveryStatus === 'ACCEPTED'
          ? 'Đã tạo mã khôi phục và gửi email đặt lại mật khẩu thành công qua nhà cung cấp email.'
          : 'Đã tạo mã khôi phục an toàn (chưa gửi được email vì nhà cung cấp email chưa cấu hình hoặc báo lỗi — kiểm tra Trung tâm Email).'
        : 'Đã ghi nhận yêu cầu đặt lại mật khẩu (tài khoản này chưa gắn địa chỉ email).',
    });
  });

  router.get('/teachers', (_req: AdminAuthedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT
           tv.id AS verification_id,
           tv.user_id,
           tv.work_email,
           tv.organization,
           tv.invite_code,
           tv.status AS verification_status,
           tv.reviewed_by,
           tv.review_note,
           tv.reviewed_at,
           tv.created_at,
           u.display_name,
           u.account_status
         FROM teacher_verifications tv
         INNER JOIN users u ON u.id = tv.user_id
         ORDER BY CASE tv.status WHEN 'PENDING' THEN 0 ELSE 1 END, tv.created_at DESC`,
      )
      .all() as Array<{
      verification_id: string;
      user_id: string;
      work_email: string;
      organization: string;
      invite_code: string | null;
      verification_status: 'PENDING' | 'APPROVED' | 'REJECTED';
      reviewed_by: string | null;
      review_note: string | null;
      reviewed_at: string | null;
      created_at: string;
      display_name: string;
      account_status: ServerAccountStatus;
    }>;

    const items = rows.map((r) => ({
      verificationId: r.verification_id,
      userId: r.user_id,
      displayName: r.display_name,
      workEmail: r.work_email,
      organization: r.organization,
      inviteCode: r.invite_code,
      verificationStatus: r.verification_status,
      accountStatus: r.account_status,
      reviewedBy: r.reviewed_by,
      reviewNote: r.review_note,
      reviewedAt: r.reviewed_at,
      createdAt: r.created_at,
    }));

    res.json({
      ok: true,
      pendingCount: items.filter((item) => item.verificationStatus === 'PENDING').length,
      items,
    });
  });

  router.get('/activity', (req: AdminAuthedRequest, res: Response) => {
    const eventType = String(req.query.eventType ?? 'ALL').toUpperCase();
    const roleFilter = String(req.query.role ?? 'ALL').toUpperCase();
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const limit = Math.min(50, Math.max(5, Number.parseInt(String(req.query.limit ?? '20'), 10) || 20));
    const offset = (page - 1) * limit;
    const recentActivityMinutes = getNumericSetting(db, 'recent_activity_minutes', 5);

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (eventType !== 'ALL') {
      conditions.push(`e.event_type = ?`);
      params.push(eventType);
    }

    if (roleFilter === 'STUDENT' || roleFilter === 'TEACHER' || roleFilter === 'SUPER_ADMIN') {
      conditions.push(`e.role = ?`);
      params.push(roleFilter);
    }

    if (search) {
      conditions.push(`(e.identifier LIKE ? OR COALESCE(u.display_name, '') LIKE ? OR COALESCE(e.error_code, '') LIKE ?)`);
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const totalRow = db
      .prepare(
        `SELECT COUNT(*) AS count FROM login_events e LEFT JOIN users u ON u.id = e.user_id ${whereClause}`,
      )
      .get(...params) as { count: number };

    const events = db
      .prepare(
        `SELECT
           e.id, e.user_id, e.identifier, e.role, e.event_type, e.ip_address, e.user_agent, e.error_code, e.created_at,
           u.display_name
         FROM login_events e
         LEFT JOIN users u ON u.id = e.user_id
         ${whereClause}
         ORDER BY e.created_at DESC
         LIMIT ? OFFSET ?`,
      )
      .all(...params, limit, offset) as Array<{
      id: string;
      user_id: string | null;
      identifier: string;
      role: ServerUserRole | null;
      event_type: string;
      ip_address: string | null;
      user_agent: string | null;
      error_code: string | null;
      created_at: string;
      display_name: string | null;
    }>;

    const activityRows = db
      .prepare(
        `SELECT u.id, u.display_name, u.login_identifier, u.role, u.account_status, a.last_login_at, a.last_seen_at
         FROM users u
         LEFT JOIN user_activity a ON a.user_id = u.id
         ORDER BY COALESCE(a.last_seen_at, a.last_login_at, u.created_at) DESC
         LIMIT 25`,
      )
      .all() as Array<{
      id: string;
      display_name: string;
      login_identifier: string;
      role: ServerUserRole;
      account_status: ServerAccountStatus;
      last_login_at: string | null;
      last_seen_at: string | null;
    }>;

    const nowMs = Date.now();
    const total = Number(totalRow?.count ?? 0);

    res.json({
      ok: true,
      recentActivityMinutes,
      events: events.map((e) => ({
        id: e.id,
        userId: e.user_id,
        displayName: e.display_name,
        identifier: e.identifier,
        role: e.role,
        eventType: e.event_type,
        ipAddress: e.ip_address,
        userAgent: e.user_agent,
        errorCode: e.error_code,
        createdAt: e.created_at,
      })),
      recentUsers: activityRows.map((u) => ({
        userId: u.id,
        displayName: u.display_name,
        loginIdentifier: u.login_identifier,
        role: u.role,
        accountStatus: u.account_status,
        lastLoginAt: u.last_login_at,
        lastSeenAt: u.last_seen_at,
        activityState: classifyUserActivity({
          accountStatus: u.account_status,
          lastLoginAt: u.last_login_at,
          lastSeenAt: u.last_seen_at,
          recentActivityMinutes,
          nowMs,
        }),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  });

  router.get('/security', (req: AdminAuthedRequest, res: Response) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const limit = Math.min(50, Math.max(5, Number.parseInt(String(req.query.limit ?? '20'), 10) || 20));
    const offset = (page - 1) * limit;
    const nowIso = new Date().toISOString();

    const totalRow = db.prepare(`SELECT COUNT(*) AS count FROM admin_audit_logs`).get() as {
      count: number;
    };

    const logs = db
      .prepare(
        `SELECT id, actor_user_id, actor_display_name, action_type, target_user_id, target_identifier, summary, details_json, ip_address, created_at
         FROM admin_audit_logs
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`,
      )
      .all(limit, offset) as Array<{
      id: string;
      actor_user_id: string;
      actor_display_name: string;
      action_type: string;
      target_user_id: string | null;
      target_identifier: string | null;
      summary: string;
      details_json: string | null;
      ip_address: string | null;
      created_at: string;
    }>;

    const activeSessionsRow = db
      .prepare(`SELECT COUNT(*) AS count FROM sessions WHERE revoked_at IS NULL AND expires_at > ?`)
      .get(nowIso) as { count: number };

    const total = Number(totalRow?.count ?? 0);

    res.json({
      ok: true,
      securityPosture: {
        bootstrapLocked: isBootstrapLocked(db),
        activeSuperAdmins: countSuperAdmins(db, true),
        activeSessionsCount: Number(activeSessionsRow?.count ?? 0),
        passwordHashing: 'crypto.scrypt (64-byte derived key + 16-byte random salt)',
        sessionStorage: 'SHA-256 hashed opaque tokens (in-memory client Bearer, zero localStorage)',
        rateLimitEnabled: true,
      },
      settings: {
        recentActivityMinutes: getNumericSetting(db, 'recent_activity_minutes', 5),
        heartbeatSeconds: getNumericSetting(db, 'heartbeat_seconds', 60),
        sessionTtlHours: getNumericSetting(db, 'session_ttl_hours', 12),
      },
      auditLogs: logs.map((l) => ({
        id: l.id,
        actorUserId: l.actor_user_id,
        actorDisplayName: l.actor_display_name,
        actionType: l.action_type,
        targetUserId: l.target_user_id,
        targetIdentifier: l.target_identifier,
        summary: l.summary,
        details: l.details_json ? JSON.parse(l.details_json) : null,
        ipAddress: l.ip_address,
        createdAt: l.created_at,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  });

  router.patch('/settings', (req: AdminAuthedRequest, res: Response) => {
    const actor = req.adminContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updates: Record<string, number> = {};

    if (body.recentActivityMinutes !== undefined) {
      const val = Number(body.recentActivityMinutes);
      if (!Number.isInteger(val) || val < 1 || val > 60) {
        res.status(400).json({ ok: false, message: 'Ngưỡng hoạt động gần đây cần từ 1 đến 60 phút.' });
        return;
      }
      setSetting(db, 'recent_activity_minutes', String(val), actor.id);
      updates.recentActivityMinutes = val;
    }

    if (body.heartbeatSeconds !== undefined) {
      const val = Number(body.heartbeatSeconds);
      if (!Number.isInteger(val) || val < 15 || val > 300) {
        res.status(400).json({ ok: false, message: 'Chu kỳ heartbeat cần từ 15 đến 300 giây.' });
        return;
      }
      setSetting(db, 'heartbeat_seconds', String(val), actor.id);
      updates.heartbeatSeconds = val;
    }

    if (body.sessionTtlHours !== undefined) {
      const val = Number(body.sessionTtlHours);
      if (!Number.isInteger(val) || val < 1 || val > 72) {
        res.status(400).json({ ok: false, message: 'Thời hạn phiên đăng nhập cần từ 1 đến 72 giờ.' });
        return;
      }
      setSetting(db, 'session_ttl_hours', String(val), actor.id);
      updates.sessionTtlHours = val;
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ ok: false, message: 'Không có tham số cấu hình hợp lệ để cập nhật.' });
      return;
    }

    recordAdminAuditLog(db, {
      actorUserId: actor.id,
      actorDisplayName: actor.display_name,
      actionType: 'UPDATE_SYSTEM_SETTINGS',
      summary: 'Cập nhật tham số cấu hình bảo mật và theo dõi hoạt động.',
      details: updates,
      ipAddress: extractClientIp(req),
    });

    res.json({
      ok: true,
      message: 'Đã lưu cấu hình hệ thống.',
      settings: {
        recentActivityMinutes: getNumericSetting(db, 'recent_activity_minutes', 5),
        heartbeatSeconds: getNumericSetting(db, 'heartbeat_seconds', 60),
        sessionTtlHours: getNumericSetting(db, 'session_ttl_hours', 12),
      },
    });
  });

  router.get('/characters', (req: AdminAuthedRequest, res: Response) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const genderFilter = String(req.query.gender ?? 'ALL').toUpperCase();
    const statusFilter = String(req.query.status ?? 'ALL').toUpperCase();

    const conditions: string[] = [`u.role = 'STUDENT'`];
    const params: Array<string | number> = [];

    if (search) {
      conditions.push(`(u.display_name LIKE ? OR u.login_identifier LIKE ? OR COALESCE(c.display_name, '') LIKE ? OR COALESCE(u.class_code, '') LIKE ?)`);
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    if (genderFilter === 'MALE' || genderFilter === 'FEMALE') {
      conditions.push(`c.gender = ?`);
      params.push(genderFilter);
    }

    if (statusFilter === 'CREATED') {
      conditions.push(`c.id IS NOT NULL`);
    } else if (statusFilter === 'PENDING') {
      conditions.push(`c.id IS NULL`);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const rows = db
      .prepare(
        `SELECT
           u.id AS student_id,
           u.display_name AS student_name,
           u.login_identifier,
           u.class_code,
           u.account_status,
           u.school_intro_completed,
           u.created_at AS student_created_at,
           c.id,
           c.user_id,
           c.display_name,
           c.base_character_id,
           c.gender,
           c.skin_tone_id,
           c.hair_style_id,
           c.hair_color_id,
           c.face_id,
           c.outfit_id,
           c.accessory_ids_json,
           c.animation_profile_id,
           c.version,
           c.created_at,
           c.updated_at
         FROM users u
         LEFT JOIN characters c ON c.user_id = u.id
         ${whereClause}
         ORDER BY COALESCE(c.updated_at, u.created_at) DESC
         LIMIT 100`,
      )
      .all(...params) as Array<
      {
        student_id: string;
        student_name: string;
        login_identifier: string;
        class_code: string | null;
        account_status: ServerAccountStatus;
        school_intro_completed: number;
        student_created_at: string;
      } & Partial<DbCharacterRow>
    >;

    const summaryRow = db
      .prepare(
        `SELECT
           COUNT(*) AS total_students,
           SUM(CASE WHEN c.id IS NOT NULL THEN 1 ELSE 0 END) AS created_count,
           SUM(CASE WHEN c.gender = 'MALE' THEN 1 ELSE 0 END) AS male_count,
           SUM(CASE WHEN c.gender = 'FEMALE' THEN 1 ELSE 0 END) AS female_count
         FROM users u
         LEFT JOIN characters c ON c.user_id = u.id
         WHERE u.role = 'STUDENT'`,
      )
      .get() as {
      total_students: number;
      created_count: number | null;
      male_count: number | null;
      female_count: number | null;
    };

    const totalStudents = Number(summaryRow?.total_students ?? 0);
    const createdCount = Number(summaryRow?.created_count ?? 0);
    const pendingCount = Math.max(0, totalStudents - createdCount);

    res.json({
      ok: true,
      summary: {
        totalStudents,
        createdCount,
        pendingCount,
        completionRate: totalStudents > 0 ? Math.round((createdCount / totalStudents) * 100) : 0,
        maleCount: Number(summaryRow?.male_count ?? 0),
        femaleCount: Number(summaryRow?.female_count ?? 0),
      },
      items: rows.map((row) => ({
        studentId: row.student_id,
        studentName: row.student_name,
        loginIdentifier: row.login_identifier,
        classCode: row.class_code,
        accountStatus: row.account_status,
        schoolIntroCompleted: Boolean(row.school_intro_completed),
        studentCreatedAt: row.student_created_at,
        characterCreated: Boolean(row.id),
        character: row.id
          ? serializeCharacterRow(row as unknown as DbCharacterRow)
          : null,
      })),
    });
  });

  return router;
}
