import { Router, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import {
  createNotification,
  generateClassFormattedAccessCode,
  generateSecureAccessCode,
  getAccessPolicySettings,
  maskAccessCode,
  normalizeAccessCode,
  type AccessCodeStatus,
  type AccessCodeType,
  type DbAccessCodeRow,
} from './accessControlService.ts';
import { recordAdminAuditLog, setSetting } from './db.ts';
import {
  getEmailProviderStatus,
  sendAccountLifecycleEmail,
  sendTransactionalEmail,
} from './emailService.ts';
import { extractClientIp, generateId, hashToken } from './security.ts';

interface AdminAccessReq extends Request {
  adminContext?: AuthContext;
}

const VALID_CODE_TYPES = new Set<AccessCodeType>(['PERSONAL', 'CLASSROOM', 'TEACHER', 'DEMO', 'SESSION']);
const VALID_REG_POLICIES = new Set(['ACCESS_CODE_REQUIRED', 'ADMIN_ONLY', 'CLOSED', 'OPEN']);
const VALID_LOGIN_MODES = new Set(['ONE_TIME_ACTIVATION', 'SESSION_CODE_PER_LOGIN']);

function requireSuperAdmin(db: DatabaseSync) {
  return (req: AdminAccessReq, res: Response, next: NextFunction) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return;
    }
    if (auth.context.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({
        ok: false,
        code: 'SUPER_ADMIN_REQUIRED',
        message: 'Chỉ tài khoản Super Admin mới có quyền quản lý mã truy cập và cấu hình hệ thống.',
      });
      return;
    }
    req.adminContext = auth.context;
    next();
  };
}

/**
 * V3.0 Admin Access Control, Email Admin Center & Extended Management API (`/api/admin/*`).
 */
export function createAdminAccessControlRouter(db: DatabaseSync): Router {
  const router = Router();
  router.use(requireSuperAdmin(db));

  // GET /api/admin/access-codes
  router.get('/access-codes', (_req: AdminAccessReq, res: Response) => {
    const rows = db
      .prepare(
        `SELECT ac.*,
          COALESCE(sc.class_name, c.class_name) AS resolved_class_name,
          COALESCE(sc.class_code, c.join_code) AS resolved_class_code,
          sc.grade_level AS resolved_grade_level,
          u.display_name AS creator_name
         FROM access_codes ac
         LEFT JOIN school_classes sc ON sc.id = ac.class_id OR UPPER(sc.class_code) = UPPER(ac.class_id)
         LEFT JOIN teacher_classes c ON c.class_id = ac.class_id
         LEFT JOIN users u ON u.id = ac.created_by
         ORDER BY ac.created_at DESC`,
      )
      .all() as unknown as Array<
      DbAccessCodeRow & {
        resolved_class_name?: string | null;
        resolved_class_code?: string | null;
        resolved_grade_level?: number | null;
        creator_name?: string | null;
      }
    >;

    const nowMs = Date.now();
    const items = rows.map((r) => {
      let computedStatus: AccessCodeStatus = r.status;
      if (computedStatus === 'ACTIVE' && r.registration_expires_at && Date.parse(r.registration_expires_at) < nowMs) {
        computedStatus = 'EXPIRED';
      } else if (computedStatus === 'ACTIVE' && r.used_count >= r.max_uses) {
        computedStatus = 'EXHAUSTED';
      }
      return {
        id: r.id,
        maskedCode: r.masked_code,
        label: r.label,
        codeType: r.code_type,
        targetRole: r.target_role,
        classId: r.class_id,
        className: r.resolved_class_name ?? null,
        classCode: r.resolved_class_code ?? null,
        gradeLevel: typeof r.resolved_grade_level === 'number' ? r.resolved_grade_level : null,
        maxUses: r.max_uses,
        usedCount: r.used_count,
        remainingUses: Math.max(0, r.max_uses - r.used_count),
        startsAt: r.starts_at,
        registrationExpiresAt: r.registration_expires_at,
        accessDurationDays: r.access_duration_days,
        status: computedStatus,
        notes: r.notes,
        creatorName: r.creator_name ?? 'Super Admin',
        createdAt: r.created_at,
      };
    });

    res.json({ ok: true, items, accessCodes: items });
  });

  // POST /api/admin/access-codes — Create single or bulk access codes (raw codes returned ONCE!)
  router.post('/access-codes', (req: AdminAccessReq, res: Response) => {
    const actor = req.adminContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const label = String(body.label ?? '').trim().slice(0, 80);
    const codeType = String(body.codeType ?? 'CLASSROOM').trim().toUpperCase() as AccessCodeType;
    const targetRole = String(body.targetRole ?? (codeType === 'TEACHER' ? 'TEACHER' : 'STUDENT'))
      .trim()
      .toUpperCase();
    const classId = typeof body.classId === 'string' && body.classId.trim() ? body.classId.trim() : null;
    const maxUses = codeType === 'PERSONAL' ? 1 : Math.max(1, Math.min(500, Number(body.maxUses ?? 30) || 1));
    const quantity = Math.max(1, Math.min(50, Number(body.count ?? body.quantity ?? 1) || 1));
    const startsAt = typeof body.startsAt === 'string' && body.startsAt.trim() ? body.startsAt.trim() : null;
    const registrationExpiresAt =
      typeof body.registrationExpiresAt === 'string' && body.registrationExpiresAt.trim()
        ? body.registrationExpiresAt.trim()
        : null;
    const accessDurationDays =
      body.accessDurationDays !== undefined && body.accessDurationDays !== null && Number(body.accessDurationDays) > 0
        ? Math.min(1095, Math.floor(Number(body.accessDurationDays)))
        : null;
    const notes = String(body.notes ?? '').trim().slice(0, 300);
    const rawAllowedEmails = Array.isArray(body.allowedEmails)
      ? body.allowedEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean)
      : typeof body.allowedEmails === 'string'
        ? body.allowedEmails
            .split(/[\n,;]+/)
            .map((e) => e.trim().toLowerCase())
            .filter(Boolean)
        : [];
    const customPrefix = String(body.prefix ?? (codeType === 'TEACHER' ? 'GV' : codeType === 'DEMO' ? 'DEMO' : codeType === 'SESSION' ? 'SES' : 'HUE'));
    const status: AccessCodeStatus = String(body.status ?? 'ACTIVE').toUpperCase() === 'DRAFT' ? 'DRAFT' : 'ACTIVE';

    if (label.length < 2) {
      res.status(400).json({ ok: false, message: 'Tên mã truy cập cần tối thiểu 2 ký tự.' });
      return;
    }
    if (!VALID_CODE_TYPES.has(codeType)) {
      res.status(400).json({ ok: false, message: 'Loại mã truy cập không hợp lệ.' });
      return;
    }
    if (targetRole !== 'STUDENT' && targetRole !== 'TEACHER') {
      res.status(400).json({ ok: false, message: 'Mã truy cập chỉ áp dụng cho vai trò STUDENT hoặc TEACHER (không cấp Super Admin).' });
      return;
    }

    const now = new Date().toISOString();
    let resolvedSchoolClass: { id: string; class_code: string; class_name: string; grade_level: number } | undefined;
    if (classId) {
      resolvedSchoolClass = db
        .prepare(
          `SELECT id, class_code, class_name, grade_level
             FROM school_classes
            WHERE id = ? OR UPPER(class_code) = UPPER(?)`,
        )
        .get(classId, classId) as
        | { id: string; class_code: string; class_name: string; grade_level: number }
        | undefined;
    }

    const storedClassId = resolvedSchoolClass ? resolvedSchoolClass.id : classId;
    const created: Array<{
      id: string;
      rawCode: string;
      maskedCode: string;
      label: string;
      codeType: string;
      targetRole: string;
      classId: string | null;
      className: string | null;
      gradeLevel: number | null;
      maxUses: number;
      inviteLinkPath: string;
    }> = [];

    db.exec('BEGIN IMMEDIATE');
    try {
      for (let i = 0; i < quantity; i += 1) {
        const rawCode =
          quantity === 1 && typeof body.customCode === 'string' && body.customCode.trim().length >= 8
            ? normalizeAccessCode(body.customCode)
            : resolvedSchoolClass
              ? generateClassFormattedAccessCode(resolvedSchoolClass.class_code)
              : generateSecureAccessCode(customPrefix);
        const codeHash = hashToken(rawCode);
        const maskedCode = maskAccessCode(rawCode);
        const id = generateId('ACD');
        const itemLabel = quantity > 1 ? `${label} #${i + 1}` : label;
        const perCodeEmails =
          codeType === 'PERSONAL' && rawAllowedEmails.length === quantity
            ? [rawAllowedEmails[i]]
            : rawAllowedEmails;

        db.prepare(
          `INSERT INTO access_codes
            (id, code_hash, masked_code, label, code_type, target_role, class_id, allowed_emails_json, max_uses, used_count, starts_at, registration_expires_at, access_duration_days, status, notes, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          id,
          codeHash,
          maskedCode,
          itemLabel,
          codeType,
          targetRole,
          storedClassId,
          JSON.stringify(perCodeEmails),
          maxUses,
          startsAt,
          registrationExpiresAt,
          accessDurationDays,
          status,
          notes,
          actor.id,
          now,
          now,
        );
        const inviteRolePath = targetRole === 'TEACHER' ? '/auth/teacher' : '/auth/student';
        created.push({
          id,
          rawCode,
          maskedCode,
          label: itemLabel,
          codeType,
          targetRole,
          classId: storedClassId,
          className: resolvedSchoolClass?.class_name ?? null,
          gradeLevel: resolvedSchoolClass?.grade_level ?? null,
          maxUses,
          inviteLinkPath: `${inviteRolePath}?tab=register&code=${encodeURIComponent(rawCode)}`,
        });
      }

      recordAdminAuditLog(db, {
        actorUserId: actor.id,
        actorDisplayName: actor.display_name,
        actionType: 'ACCESS_CODE_CREATED',
        summary: `Tạo ${created.length} mã truy cập (${codeType} / ${targetRole}): ${label}`,
        details: { count: created.length, codeType, targetRole, maxUses, classId: storedClassId },
        ipAddress: extractClientIp(req),
      });

      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(409).json({
        ok: false,
        message: 'Không thể tạo mã truy cập (trùng mã hoặc lỗi dữ liệu).',
      });
      return;
    }

    res.status(201).json({
      ok: true,
      message: `Đã tạo ${created.length} mã truy cập. Vui lòng sao chép ngay — hệ thống chỉ lưu bản băm bảo mật.`,
      created,
      createdCodes: created,
    });
  });

  // POST /api/admin/access-codes/generate-all-classes — V10.0 §04 One-click generator for all 13 official classes
  router.post('/access-codes/generate-all-classes', (req: AdminAccessReq, res: Response) => {
    const actor = req.adminContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const maxUses = Math.max(1, Math.min(500, Number(body.maxUses ?? 45) || 45));
    const accessDurationDays =
      body.accessDurationDays !== undefined && body.accessDurationDays !== null && Number(body.accessDurationDays) > 0
        ? Math.min(1095, Math.floor(Number(body.accessDurationDays)))
        : 180;
    const registrationExpiresAt =
      typeof body.registrationExpiresAt === 'string' && body.registrationExpiresAt.trim()
        ? body.registrationExpiresAt.trim()
        : null;
    const labelSuffix = String(body.labelSuffix ?? 'FPT School Huế (2026-2027)').trim().slice(0, 60);
    const notes = String(body.notes ?? 'Khởi tạo hàng loạt cho toàn bộ 13 lớp học FPT School Huế').trim().slice(0, 300);

    const activeClasses = db
      .prepare(
        `SELECT id, class_code, class_name, grade_level, academic_year
           FROM school_classes
          WHERE is_active = 1
          ORDER BY grade_level ASC, class_code ASC`,
      )
      .all() as Array<{
      id: string;
      class_code: string;
      class_name: string;
      grade_level: number;
      academic_year: string;
    }>;

    if (activeClasses.length === 0) {
      res.status(400).json({ ok: false, message: 'Chưa có danh sách lớp học đang hoạt động trong hệ thống.' });
      return;
    }

    const now = new Date().toISOString();
    const created: Array<{
      id: string;
      rawCode: string;
      maskedCode: string;
      label: string;
      codeType: 'CLASSROOM';
      targetRole: 'STUDENT';
      classId: string;
      classCode: string;
      className: string;
      gradeLevel: number;
      maxUses: number;
      inviteLinkPath: string;
    }> = [];

    db.exec('BEGIN IMMEDIATE');
    try {
      for (const cls of activeClasses) {
        const rawCode = generateClassFormattedAccessCode(cls.class_code);
        const codeHash = hashToken(rawCode);
        const maskedCode = maskAccessCode(rawCode);
        const id = generateId('ACD');
        const itemLabel = `Lớp ${cls.class_name} (Khối ${cls.grade_level}) – ${labelSuffix}`;

        db.prepare(
          `INSERT INTO access_codes
            (id, code_hash, masked_code, label, code_type, target_role, class_id, allowed_emails_json, max_uses, used_count, starts_at, registration_expires_at, access_duration_days, status, notes, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'CLASSROOM', 'STUDENT', ?, '[]', ?, 0, NULL, ?, ?, 'ACTIVE', ?, ?, ?, ?)`,
        ).run(
          id,
          codeHash,
          maskedCode,
          itemLabel,
          cls.id,
          maxUses,
          registrationExpiresAt,
          accessDurationDays,
          notes,
          actor.id,
          now,
          now,
        );

        created.push({
          id,
          rawCode,
          maskedCode,
          label: itemLabel,
          codeType: 'CLASSROOM',
          targetRole: 'STUDENT',
          classId: cls.id,
          classCode: cls.class_code,
          className: cls.class_name,
          gradeLevel: cls.grade_level,
          maxUses,
          inviteLinkPath: `/auth/student?tab=register&code=${encodeURIComponent(rawCode)}`,
        });
      }

      recordAdminAuditLog(db, {
        actorUserId: actor.id,
        actorDisplayName: actor.display_name,
        actionType: 'ACCESS_CODES_BULK_ALL_CLASSES',
        summary: `Tạo mã truy cập lớp học cho toàn bộ ${created.length} lớp (Khối 6–8).`,
        details: { count: created.length, maxUses, accessDurationDays },
        ipAddress: extractClientIp(req),
      });
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ ok: false, message: 'Không thể khởi tạo mã cho 13 lớp. Vui lòng thử lại.' });
      return;
    }

    res.status(201).json({
      ok: true,
      message: `Đã khởi tạo ${created.length} mã truy cập riêng cho từng lớp học. Hãy sao chép hoặc xuất CSV ngay bây giờ.`,
      created,
      createdCodes: created,
    });
  });

  // GET /api/admin/classes — List all 13 official school classes with metadata & counts
  router.get('/classes', (_req: AdminAccessReq, res: Response) => {
    const rows = db
      .prepare(
        `SELECT sc.id, sc.school_id, sc.class_code, sc.class_name, sc.grade_level, sc.academic_year,
                sc.teacher_id, sc.teacher_ids_json, sc.is_active, sc.created_at,
                u.display_name AS teacher_name,
                (SELECT COUNT(*) FROM student_class_memberships m WHERE m.class_id = sc.id AND m.membership_status = 'ACTIVE') AS member_count
           FROM school_classes sc
           LEFT JOIN users u ON u.id = sc.teacher_id
          WHERE sc.is_active = 1
          ORDER BY sc.grade_level ASC, sc.class_code ASC`,
      )
      .all() as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      classes: rows.map((c) => {
        let teacherIds: string[] = [];
        try {
          const parsed = JSON.parse(String(c.teacher_ids_json ?? '[]'));
          if (Array.isArray(parsed)) teacherIds = parsed.map(String);
        } catch {
          teacherIds = [];
        }
        if (typeof c.teacher_id === 'string' && c.teacher_id && !teacherIds.includes(c.teacher_id)) {
          teacherIds.unshift(c.teacher_id);
        }
        return {
          classId: String(c.id),
          classCode: String(c.class_code).toUpperCase(),
          className: String(c.class_name).toUpperCase(),
          gradeLevel: Number(c.grade_level),
          gradeBand: `GRADE_${Number(c.grade_level)}`,
          schoolId: String(c.school_id),
          academicYear: String(c.academic_year),
          teacherIds,
          teacherName: typeof c.teacher_name === 'string' ? c.teacher_name : 'Chưa phân công',
          studentCount: Number(c.member_count ?? 0),
          isActive: Boolean(c.is_active),
          createdAt: String(c.created_at),
        };
      }),
    });
  });

  // PATCH /api/admin/access-codes/:id — Close registration, unlock, revoke code, extend expiry, change max_uses
  router.patch('/access-codes/:id', (req: AdminAccessReq, res: Response) => {
    const actor = req.adminContext!.user;
    const id = String(req.params.id ?? '').trim();
    const existing = db.prepare(`SELECT * FROM access_codes WHERE id = ?`).get(id) as DbAccessCodeRow | undefined;
    if (!existing) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy mã truy cập.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const nextLabel = typeof body.label === 'string' && body.label.trim() ? body.label.trim().slice(0, 80) : existing.label;
    const nextMaxUses =
      body.maxUses !== undefined ? Math.max(existing.used_count, Math.min(500, Number(body.maxUses) || existing.max_uses)) : existing.max_uses;
    const nextExpires =
      body.registrationExpiresAt !== undefined
        ? body.registrationExpiresAt
          ? String(body.registrationExpiresAt)
          : null
        : existing.registration_expires_at;
    const nextStatus =
      typeof body.status === 'string' && ['DRAFT', 'ACTIVE', 'LOCKED', 'REVOKED'].includes(body.status.toUpperCase())
        ? (body.status.toUpperCase() as AccessCodeStatus)
        : existing.status;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE access_codes
       SET label = ?, max_uses = ?, registration_expires_at = ?, status = ?, updated_at = ?
       WHERE id = ?`,
    ).run(nextLabel, nextMaxUses, nextExpires, nextStatus, now, id);

    recordAdminAuditLog(db, {
      actorUserId: actor.id,
      actorDisplayName: actor.display_name,
      actionType: 'ACCESS_CODE_UPDATED',
      targetIdentifier: existing.masked_code,
      summary: `Cập nhật mã ${existing.masked_code}: trạng thái ${existing.status} → ${nextStatus}, giới hạn ${nextMaxUses}.`,
      ipAddress: extractClientIp(req),
    });

    res.json({ ok: true, id, status: nextStatus, maxUses: nextMaxUses, registrationExpiresAt: nextExpires });
  });

  // GET /api/admin/access-codes/:id/redemptions — View users who redeemed this code
  router.get('/access-codes/:id/redemptions', (req: AdminAccessReq, res: Response) => {
    const id = String(req.params.id ?? '').trim();
    const rows = db
      .prepare(
        `SELECT r.id, r.user_id, r.redeemed_at, r.status, u.display_name, u.login_identifier, u.email, u.role,
          g.access_status, g.expires_at
         FROM access_code_redemptions r
         INNER JOIN users u ON u.id = r.user_id
         LEFT JOIN user_access_grants g ON g.user_id = r.user_id
         WHERE r.access_code_id = ?
         ORDER BY r.redeemed_at DESC`,
      )
      .all(id) as Array<Record<string, unknown>>;

    const mapped = rows.map((r) => ({
      id: String(r.id),
      redemptionId: String(r.id),
      userId: String(r.user_id),
      displayName: String(r.display_name),
      loginIdentifier: String(r.login_identifier),
      identifier: String(r.login_identifier),
      role: String(r.role),
      classCode: typeof r.class_code === 'string' ? r.class_code : null,
      redeemedAt: String(r.redeemed_at),
      accessStatus: String(r.access_status ?? 'GRANTED'),
      status: String(r.status ?? 'ACTIVE'),
      expiresAt: typeof r.expires_at === 'string' ? r.expires_at : null,
    }));

    res.json({
      ok: true,
      items: mapped,
      redemptions: mapped,
    });
  });

  // POST /api/admin/access-codes/:id/revoke-users — Separate from closing code! Revokes user grants & active sessions cleanly without deleting learning data
  router.post('/access-codes/:id/revoke-users', (req: AdminAccessReq, res: Response) => {
    const actor = req.adminContext!.user;
    const id = String(req.params.id ?? '').trim();
    const body = (req.body ?? {}) as Record<string, unknown>;
    const dryRun = Boolean(body.dryRun);
    const reason = String(body.reason ?? 'Thu hồi quyền truy cập theo mã bởi Quản trị viên.').trim().slice(0, 240);

    const affected = db
      .prepare(`SELECT user_id FROM access_code_redemptions WHERE access_code_id = ?`)
      .all(id) as Array<{ user_id: string }>;

    if (dryRun) {
      res.json({
        ok: true,
        dryRun: true,
        affectedCount: affected.length,
        affectedUsersCount: affected.length,
        message: `Dự kiến ảnh hưởng ${affected.length} tài khoản.`,
      });
      return;
    }

    const now = new Date().toISOString();
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const row of affected) {
        db.prepare(
          `INSERT INTO user_access_grants
            (user_id, access_status, source_type, source_code_id, granted_by, revoked_at, revoke_reason, updated_at)
           VALUES (?, 'REVOKED', 'ACCESS_CODE', ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             access_status = 'REVOKED',
             revoked_at = excluded.revoked_at,
             revoke_reason = excluded.revoke_reason,
             updated_at = excluded.updated_at`,
        ).run(row.user_id, id, actor.id, now, reason, now);

        // Immediately revoke active sessions so access stops right away
        db.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(
          now,
          row.user_id,
        );

        createNotification(db, {
          userId: row.user_id,
          category: 'ACCESS_REVOKED',
          title: 'Quyền truy cập đã được thu hồi',
          message: `${reason} Dữ liệu nhân vật, hộ chiếu và tiến độ học tập của bạn vẫn được bảo toàn.`,
          linkRoute: '/auth/activate',
        });
      }

      recordAdminAuditLog(db, {
        actorUserId: actor.id,
        actorDisplayName: actor.display_name,
        actionType: 'BULK_ACCESS_REVOKED_BY_CODE',
        summary: `Thu hồi quyền truy cập của ${affected.length} tài khoản gắn với mã ${id}.`,
        details: { codeId: id, affectedUsersCount: affected.length, reason },
        ipAddress: extractClientIp(req),
      });
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.json({
      ok: true,
      affectedCount: affected.length,
      affectedUsersCount: affected.length,
      message: `Đã thu hồi quyền truy cập và phiên đăng nhập của ${affected.length} tài khoản (dữ liệu học tập vẫn được bảo toàn).`,
    });
  });

  // POST /api/admin/access-grants/manage — Grant / Restore / Revoke / Lock / Extend access for 1 or many users or a class (NEVER deletes learning data!)
  router.post('/access-grants/manage', async (req: AdminAccessReq, res: Response) => {
    const actor = req.adminContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawAction = String(body.action ?? '').trim().toUpperCase();
    const actionAliasMap: Record<string, string> = {
      REVOKE_USERS: 'REVOKE',
      RESTORE_USERS: 'RESTORE',
      EXTEND_USERS: 'EXTEND',
      MIGRATE_LEGACY_GRANT: 'GRANT',
      MIGRATE_LEGACY_REQUIRE_CODE: 'UNACTIVATE',
    };
    const action = actionAliasMap[rawAction] ?? rawAction;
    const reason = String(body.reason ?? '').trim().slice(0, 240);
    const extendDays = Math.max(1, Math.min(1095, Number(body.extraDays ?? body.extendDays ?? 30) || 30));
    const dryRun = Boolean(body.dryRun);
    const applyToLegacy =
      Boolean(body.applyToLegacyUngranted) ||
      rawAction === 'MIGRATE_LEGACY_GRANT' ||
      rawAction === 'MIGRATE_LEGACY_REQUIRE_CODE';

    let targetUserIds: string[] = Array.isArray(body.userIds)
      ? body.userIds.map((id) => String(id).trim()).filter(Boolean)
      : [];

    if (typeof body.classId === 'string' && body.classId.trim()) {
      const cls = db
        .prepare(`SELECT join_code FROM teacher_classes WHERE class_id = ?`)
        .get(body.classId.trim()) as { join_code: string } | undefined;
      if (cls?.join_code) {
        const classUsers = db
          .prepare(`SELECT id FROM users WHERE role = 'STUDENT' AND UPPER(COALESCE(class_code,'')) = UPPER(?)`)
          .all(cls.join_code) as Array<{ id: string }>;
        targetUserIds = Array.from(new Set([...targetUserIds, ...classUsers.map((u) => u.id)]));
      }
    }

    if (applyToLegacy) {
      const legacy = db
        .prepare(
          `SELECT u.id FROM users u
           LEFT JOIN user_access_grants g ON g.user_id = u.id
           WHERE u.role != 'SUPER_ADMIN' AND g.user_id IS NULL`,
        )
        .all() as Array<{ id: string }>;
      targetUserIds = Array.from(new Set([...targetUserIds, ...legacy.map((u) => u.id)]));
    }

    if (!['GRANT', 'RESTORE', 'REVOKE', 'LOCK', 'UNACTIVATE', 'EXTEND'].includes(action)) {
      res.status(400).json({ ok: false, message: 'Hành động quyền truy cập không hợp lệ.' });
      return;
    }

    if (dryRun) {
      res.json({
        ok: true,
        dryRun: true,
        affectedCount: targetUserIds.length,
        affectedUsersCount: targetUserIds.length,
        targetUserIds,
        message: `Dự kiến ảnh hưởng ${targetUserIds.length} tài khoản.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const nextExpires =
      action === 'EXTEND'
        ? new Date(Date.now() + extendDays * 24 * 60 * 60 * 1000).toISOString()
        : null;

    const statusMap: Record<string, string> = {
      GRANT: 'GRANTED',
      RESTORE: 'GRANTED',
      EXTEND: 'GRANTED',
      REVOKE: 'REVOKED',
      LOCK: 'LOCKED',
      UNACTIVATE: 'UNACTIVATED',
    };
    const nextStatus = statusMap[action];

    db.exec('BEGIN IMMEDIATE');
    try {
      for (const uid of targetUserIds) {
        const userRow = db
          .prepare(`SELECT id, role, email, display_name FROM users WHERE id = ?`)
          .get(uid) as { id: string; role: string; email: string | null; display_name: string } | undefined;
        if (!userRow || userRow.role === 'SUPER_ADMIN') continue;

        db.prepare(
          `INSERT INTO user_access_grants
            (user_id, access_status, source_type, granted_by, granted_at, expires_at, revoked_at, revoke_reason, updated_at)
           VALUES (?, ?, 'ADMIN_DIRECT', ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             access_status = excluded.access_status,
             granted_by = excluded.granted_by,
             granted_at = CASE WHEN excluded.access_status = 'GRANTED' THEN excluded.granted_at ELSE user_access_grants.granted_at END,
             expires_at = COALESCE(excluded.expires_at, user_access_grants.expires_at),
             revoked_at = excluded.revoked_at,
             revoke_reason = excluded.revoke_reason,
             updated_at = excluded.updated_at`,
        ).run(
          uid,
          nextStatus,
          actor.id,
          nextStatus === 'GRANTED' ? now : null,
          nextExpires,
          nextStatus === 'REVOKED' ? now : null,
          nextStatus === 'REVOKED' ? reason || 'Thu hồi bởi Quản trị viên' : null,
          now,
        );

        if (nextStatus === 'REVOKED' || nextStatus === 'LOCKED') {
          db.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(now, uid);
        }

        createNotification(db, {
          userId: uid,
          category: `ACCESS_${action}`,
          title:
            nextStatus === 'GRANTED'
              ? 'Quyền truy cập Dấu Chân Di Sản đã được kích hoạt'
              : 'Cập nhật trạng thái quyền truy cập',
          message:
            nextStatus === 'GRANTED'
              ? 'Tài khoản của bạn đã sẵn sàng truy cập đầy đủ hành trình di sản (dữ liệu cũ được giữ nguyên).'
              : reason || 'Quyền truy cập tạm thay đổi bởi quản trị viên; dữ liệu học tập của bạn vẫn được bảo toàn.',
          linkRoute: nextStatus === 'GRANTED' ? '/student/map/hue' : '/auth/activate',
        });
      }

      recordAdminAuditLog(db, {
        actorUserId: actor.id,
        actorDisplayName: actor.display_name,
        actionType: `ACCESS_GRANT_${action}`,
        summary: `Thực hiện ${action} quyền truy cập cho ${targetUserIds.length} tài khoản.`,
        details: { action, count: targetUserIds.length, reason },
        ipAddress: extractClientIp(req),
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.json({
      ok: true,
      action,
      affectedCount: targetUserIds.length,
      affectedUsersCount: targetUserIds.length,
      message: `Đã cập nhật quyền truy cập (${action}) cho ${targetUserIds.length} tài khoản.`,
    });
  });

  // GET & PUT /api/admin/access-settings
  router.get('/access-settings', (_req: AdminAccessReq, res: Response) => {
    const policy = getAccessPolicySettings(db);
    const legacyRow = db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM users u
         LEFT JOIN user_access_grants g ON g.user_id = u.id
         WHERE u.role != 'SUPER_ADMIN' AND g.user_id IS NULL`,
      )
      .get() as { cnt: number };

    const counts = db
      .prepare(
        `SELECT access_status, COUNT(*) AS cnt FROM user_access_grants GROUP BY access_status`,
      )
      .all() as Array<{ access_status: string; cnt: number }>;

    const legacyCount = Number(legacyRow?.cnt ?? 0);
    res.json({
      ok: true,
      ...policy,
      policy,
      legacyUnmigratedCount: legacyCount,
      legacyUngrantedCount: legacyCount,
      grantCounts: Object.fromEntries(counts.map((c) => [c.access_status, Number(c.cnt)])),
    });
  });

  router.put('/access-settings', (req: AdminAccessReq, res: Response) => {
    const actor = req.adminContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const regPolicy = String(body.registrationPolicy ?? '').toUpperCase();
    const loginMode = String(body.loginMode ?? '').toUpperCase();

    if (regPolicy && VALID_REG_POLICIES.has(regPolicy)) {
      setSetting(db, 'registration_access_policy', regPolicy, actor.id);
    }
    if (loginMode && VALID_LOGIN_MODES.has(loginMode)) {
      setSetting(db, 'login_access_mode', loginMode, actor.id);
    }
    if (typeof body.teacherCodeRequired === 'boolean') {
      setSetting(db, 'teacher_code_required', String(body.teacherCodeRequired), actor.id);
    }
    if (typeof body.teacherApprovalRequired === 'boolean') {
      setSetting(db, 'teacher_approval_required', String(body.teacherApprovalRequired), actor.id);
    }

    recordAdminAuditLog(db, {
      actorUserId: actor.id,
      actorDisplayName: actor.display_name,
      actionType: 'ACCESS_POLICY_UPDATED',
      summary: `Cập nhật chính sách truy cập: đăng ký=${regPolicy || 'giữ nguyên'}, đăng nhập=${loginMode || 'giữ nguyên'}.`,
      ipAddress: extractClientIp(req),
    });

    res.json({
      ok: true,
      message: 'Đã lưu chính sách kiểm soát truy cập thành công.',
      policy: getAccessPolicySettings(db),
    });
  });

  // GET / PUT /api/admin/email-settings & POST /api/admin/email-settings/test (Section 32)
  router.get('/email-settings', (_req: AdminAccessReq, res: Response) => {
    const providerStatus = getEmailProviderStatus(db);
    const logs = db
      .prepare(`SELECT * FROM email_delivery_logs ORDER BY created_at DESC LIMIT 100`)
      .all() as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      providerStatus,
      logs: logs.map((l) => ({
        id: String(l.id),
        recipientMasked: String(l.recipient_masked),
        emailType: String(l.email_type),
        subject: String(l.subject),
        provider: String(l.provider),
        deliveryStatus: String(l.delivery_status),
        providerMessageId: typeof l.provider_message_id === 'string' ? l.provider_message_id : null,
        errorMessage: typeof l.error_message === 'string' ? l.error_message : null,
        createdAt: String(l.created_at),
      })),
    });
  });

  router.put('/email-settings', (req: AdminAccessReq, res: Response) => {
    const actor = req.adminContext!.user;
    const senderName = String((req.body ?? {}).senderName ?? '').trim().slice(0, 80);
    if (senderName.length < 2) {
      res.status(400).json({ ok: false, message: 'Tên người gửi cần tối thiểu 2 ký tự.' });
      return;
    }
    setSetting(db, 'email_sender_name', senderName, actor.id);
    recordAdminAuditLog(db, {
      actorUserId: actor.id,
      actorDisplayName: actor.display_name,
      actionType: 'EMAIL_SENDER_UPDATED',
      summary: `Cập nhật tên thương hiệu người gửi email thành "${senderName}".`,
      ipAddress: extractClientIp(req),
    });
    res.json({ ok: true, message: 'Đã cập nhật tên người gửi email thành công.' });
  });

  router.post('/email-settings/test', async (req: AdminAccessReq, res: Response) => {
    const actor = req.adminContext!.user;
    const requestedTo = typeof (req.body ?? {}).toEmail === 'string' ? String((req.body ?? {}).toEmail).trim() : '';
    const toEmail = requestedTo || actor.email || actor.login_identifier;
    const result = await sendAccountLifecycleEmail(db, {
      toEmail,
      emailType: 'ADMIN_TEST',
      title: 'Kiểm tra kết nối hệ thống gửi email',
      paragraphs: [
        `Xin chào ${actor.display_name},`,
        'Đây là email kiểm tra được gửi từ Cổng Quản trị Hệ thống DẤU CHÂN DI SẢN.',
        `Thời điểm gửi yêu cầu: ${new Date().toLocaleString('vi-VN')}.`,
      ],
    });

    recordAdminAuditLog(db, {
      actorUserId: actor.id,
      actorDisplayName: actor.display_name,
      actionType: 'EMAIL_TEST_SENT',
      summary: `Gửi email kiểm tra qua ${result.provider} — trạng thái: ${result.deliveryStatus}.`,
      ipAddress: extractClientIp(req),
    });

    res.json({ ok: true, result });
  });

  // GET /api/admin/overview-extended — Real Classes (13 official school_classes + teacher_classes), Passports, AI Usage & System Report Data
  router.get('/overview-extended', (_req: AdminAccessReq, res: Response) => {
    const schoolClasses = db
      .prepare(
        `SELECT sc.id, sc.school_id, sc.class_code, sc.class_name, sc.grade_level, sc.academic_year,
                sc.teacher_id, sc.teacher_ids_json, sc.is_active, sc.created_at,
                u.display_name AS teacher_name,
                (SELECT COUNT(*) FROM student_class_memberships m WHERE m.class_id = sc.id AND m.membership_status = 'ACTIVE') AS member_count,
                (SELECT COUNT(*) FROM users s WHERE s.role = 'STUDENT' AND UPPER(COALESCE(s.class_code,'')) = UPPER(sc.class_code)) AS legacy_student_count
           FROM school_classes sc
           LEFT JOIN users u ON u.id = sc.teacher_id
          WHERE sc.is_active = 1
          ORDER BY sc.grade_level ASC, sc.class_code ASC`,
      )
      .all() as Array<Record<string, unknown>>;

    const teacherClasses = db
      .prepare(
        `SELECT c.*, u.display_name AS teacher_name,
          (SELECT COUNT(*) FROM users s WHERE s.role = 'STUDENT' AND UPPER(COALESCE(s.class_code,'')) = UPPER(c.join_code)) AS student_count,
          (SELECT COUNT(*) FROM class_assignments a WHERE a.class_id = c.class_id) AS assignment_count
         FROM teacher_classes c
         LEFT JOIN users u ON u.id = c.teacher_user_id
         ORDER BY c.created_at DESC`,
      )
      .all() as Array<Record<string, unknown>>;

    const seenCodes = new Set<string>();
    const mergedClasses: Array<{
      classId: string;
      classCode: string;
      className: string;
      gradeLevel: number | null;
      gradeBand: string;
      joinCode: string;
      schoolId: string;
      schoolYear: string;
      academicYear: string;
      teacherIds: string[];
      teacherName: string;
      studentCount: number;
      assignmentCount: number;
      isActive: boolean;
      createdAt: string;
    }> = [];

    for (const c of schoolClasses) {
      const codeUpper = String(c.class_code).toUpperCase();
      seenCodes.add(codeUpper);
      let teacherIds: string[] = [];
      try {
        const parsed = JSON.parse(String(c.teacher_ids_json ?? '[]'));
        if (Array.isArray(parsed)) teacherIds = parsed.map(String);
      } catch {
        teacherIds = [];
      }
      if (typeof c.teacher_id === 'string' && c.teacher_id && !teacherIds.includes(c.teacher_id)) {
        teacherIds.unshift(c.teacher_id);
      }
      const gradeLevel = Number(c.grade_level);
      mergedClasses.push({
        classId: String(c.id),
        classCode: codeUpper,
        className: String(c.class_name).toUpperCase(),
        gradeLevel,
        gradeBand: `GRADE_${gradeLevel}`,
        joinCode: codeUpper,
        schoolId: String(c.school_id ?? 'FPT-SCHOOL-HUE'),
        schoolYear: String(c.academic_year ?? '2026-2027'),
        academicYear: String(c.academic_year ?? '2026-2027'),
        teacherIds,
        teacherName: typeof c.teacher_name === 'string' ? c.teacher_name : 'FPT School Huế',
        studentCount: Math.max(Number(c.member_count ?? 0), Number(c.legacy_student_count ?? 0)),
        assignmentCount: 0,
        isActive: Boolean(c.is_active),
        createdAt: String(c.created_at),
      });
    }

    for (const c of teacherClasses) {
      const joinUpper = String(c.join_code ?? '').toUpperCase();
      if (seenCodes.has(joinUpper)) continue;
      mergedClasses.push({
        classId: String(c.class_id),
        classCode: joinUpper,
        className: String(c.class_name),
        gradeLevel: null,
        gradeBand: String(c.grade_band),
        joinCode: joinUpper,
        schoolId: 'FPT-SCHOOL-HUE',
        schoolYear: String(c.school_year),
        academicYear: String(c.school_year),
        teacherIds: c.teacher_user_id ? [String(c.teacher_user_id)] : [],
        teacherName: String(c.teacher_name ?? 'Giáo viên'),
        studentCount: Number(c.student_count ?? 0),
        assignmentCount: Number(c.assignment_count ?? 0),
        isActive: true,
        createdAt: String(c.created_at),
      });
    }

    const stationStats = db
      .prepare(
        `SELECT heritage_id AS station_id,
          COUNT(*) AS started_count,
          SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count
         FROM heritage_progress
         GROUP BY heritage_id
         ORDER BY heritage_id ASC`,
      )
      .all() as Array<Record<string, unknown>>;

    const aiStats = db
      .prepare(
        `SELECT feature_type, COUNT(*) AS cnt, MAX(created_at) AS last_used
         FROM ai_usage_logs
         GROUP BY feature_type`,
      )
      .all() as Array<Record<string, unknown>>;

    const accessSummary = db
      .prepare(
        `SELECT
          COUNT(*) AS total_codes,
          SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS active_codes,
          COALESCE(SUM(used_count), 0) AS total_redemptions
         FROM access_codes`,
      )
      .get() as Record<string, unknown>;

    res.json({
      ok: true,
      classes: mergedClasses,
      stationStats: stationStats.map((s) => ({
        stationId: String(s.station_id),
        startedCount: Number(s.started_count ?? 0),
        completedCount: Number(s.completed_count ?? 0),
      })),
      aiStats: aiStats.map((a) => ({
        featureType: String(a.feature_type),
        count: Number(a.cnt ?? 0),
        lastUsed: typeof a.last_used === 'string' ? a.last_used : null,
      })),
      accessSummary: {
        totalCodes: Number(accessSummary?.total_codes ?? 0),
        activeCodes: Number(accessSummary?.active_codes ?? 0),
        totalRedemptions: Number(accessSummary?.total_redemptions ?? 0),
      },
    });
  });

  // Ensure sendTransactionalEmail stays exported/reachable
  void sendTransactionalEmail;
  return router;
}
