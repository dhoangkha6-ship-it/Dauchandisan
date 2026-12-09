import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { getSetting } from './db.ts';
import { generateId, hashToken } from './security.ts';

export type AccessCodeType = 'PERSONAL' | 'CLASSROOM' | 'TEACHER' | 'DEMO' | 'SESSION';
export type AccessCodeStatus = 'DRAFT' | 'ACTIVE' | 'EXHAUSTED' | 'EXPIRED' | 'LOCKED' | 'REVOKED';
export type UserAccessStatus = 'GRANTED' | 'UNACTIVATED' | 'EXPIRED' | 'LOCKED' | 'REVOKED';
export type RegistrationAccessPolicy = 'ACCESS_CODE_REQUIRED' | 'ADMIN_ONLY' | 'CLOSED' | 'OPEN';
export type LoginAccessMode = 'ONE_TIME_ACTIVATION' | 'SESSION_CODE_PER_LOGIN';

export interface DbAccessCodeRow {
  id: string;
  code_hash: string;
  masked_code: string;
  label: string;
  code_type: AccessCodeType;
  target_role: 'STUDENT' | 'TEACHER';
  class_id: string | null;
  allowed_emails_json: string;
  max_uses: number;
  used_count: number;
  starts_at: string | null;
  registration_expires_at: string | null;
  access_duration_days: number | null;
  status: AccessCodeStatus;
  notes: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeAccessCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function generateSecureAccessCode(prefix = 'HUE'): string {
  const safePrefix = prefix
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'HUE';
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `DCDS-${safePrefix}-${suffix}`;
}

/**
 * Generates classroom-bound CSPRNG access code in standard HUE-<CLASS>-<RANDOM6> format
 * (e.g., HUE-6A1-K8P4M2, HUE-7A2-X9N3Q7, HUE-8A2-W5T2R8).
 */
export function generateClassFormattedAccessCode(classCode: string): string {
  const safeClass = classCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'CLASS';
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `HUE-${safeClass}-${suffix}`;
}

export function maskAccessCode(rawCode: string): string {
  const clean = normalizeAccessCode(rawCode);
  if (clean.length <= 6) return '***';
  return `${clean.slice(0, Math.min(8, clean.length - 4))}***${clean.slice(-2)}`;
}

export function getAccessPolicySettings(db: DatabaseSync): {
  registrationPolicy: RegistrationAccessPolicy;
  loginMode: LoginAccessMode;
  teacherCodeRequired: boolean;
  teacherApprovalRequired: boolean;
} {
  const regRaw = getSetting(db, 'registration_access_policy').toUpperCase();
  const registrationPolicy: RegistrationAccessPolicy =
    regRaw === 'ACCESS_CODE_REQUIRED' || regRaw === 'ADMIN_ONLY' || regRaw === 'CLOSED' || regRaw === 'OPEN'
      ? regRaw
      : 'OPEN';

  const loginRaw = getSetting(db, 'login_access_mode').toUpperCase();
  const loginMode: LoginAccessMode =
    loginRaw === 'SESSION_CODE_PER_LOGIN' ? 'SESSION_CODE_PER_LOGIN' : 'ONE_TIME_ACTIVATION';

  return {
    registrationPolicy,
    loginMode,
    teacherCodeRequired: getSetting(db, 'teacher_code_required') === 'true',
    teacherApprovalRequired: getSetting(db, 'teacher_approval_required') !== 'false',
  };
}

export interface AccessCodeValidationResult {
  ok: boolean;
  code?: string;
  message: string;
  row?: DbAccessCodeRow;
}

/**
 * Validates an access code WITHOUT decrementing used_count (Section 17).
 */
export function validateAccessCodeOnly(
  db: DatabaseSync,
  params: {
    rawCode: string;
    expectedRole: 'STUDENT' | 'TEACHER';
    email?: string | null;
    requireSessionType?: boolean;
  },
): AccessCodeValidationResult {
  const normalized = normalizeAccessCode(params.rawCode);
  if (normalized.length < 6 || normalized.length > 36) {
    return { ok: false, code: 'INVALID_ACCESS_CODE', message: 'Mã truy cập không hợp lệ.' };
  }

  const codeHash = hashToken(normalized);
  const row = db
    .prepare(`SELECT * FROM access_codes WHERE code_hash = ?`)
    .get(codeHash) as DbAccessCodeRow | undefined;

  if (!row) {
    return { ok: false, code: 'ACCESS_CODE_NOT_FOUND', message: 'Mã truy cập không tồn tại hoặc đã nhập sai.' };
  }

  if (row.target_role !== params.expectedRole) {
    return {
      ok: false,
      code: 'ACCESS_CODE_ROLE_MISMATCH',
      message:
        params.expectedRole === 'TEACHER'
          ? 'Mã này không dành cho tài khoản giáo viên.'
          : 'Mã này không dành cho tài khoản học sinh.',
    };
  }

  if (params.requireSessionType && row.code_type !== 'SESSION') {
    return {
      ok: false,
      code: 'SESSION_CODE_REQUIRED',
      message: 'Chế độ đăng nhập hiện tại yêu cầu Mã phiên truy cập (SESSION), không dùng mã đăng ký một lần.',
    };
  }

  if (row.status === 'REVOKED') {
    return { ok: false, code: 'ACCESS_CODE_REVOKED', message: 'Mã truy cập đã bị quản trị viên thu hồi.' };
  }
  if (row.status === 'LOCKED' || row.status === 'DRAFT') {
    return { ok: false, code: 'ACCESS_CODE_LOCKED', message: 'Mã truy cập hiện đang tạm khóa hoặc chưa mở đăng ký.' };
  }

  const nowMs = Date.now();
  if (row.starts_at && Date.parse(row.starts_at) > nowMs) {
    return { ok: false, code: 'ACCESS_CODE_NOT_STARTED', message: 'Mã truy cập chưa đến thời gian sử dụng.' };
  }

  if (row.registration_expires_at && Date.parse(row.registration_expires_at) < nowMs) {
    db.prepare(`UPDATE access_codes SET status = 'EXPIRED', updated_at = ? WHERE id = ? AND status = 'ACTIVE'`).run(
      new Date().toISOString(),
      row.id,
    );
    return { ok: false, code: 'ACCESS_CODE_EXPIRED', message: 'Mã truy cập đã hết hạn sử dụng.' };
  }

  if (!params.requireSessionType && (row.status === 'EXHAUSTED' || row.used_count >= row.max_uses)) {
    return { ok: false, code: 'ACCESS_CODE_EXHAUSTED', message: 'Mã truy cập đã đạt giới hạn số lượt sử dụng.' };
  }

  // Optional allowed emails restriction
  let allowedEmails: string[] = [];
  try {
    const parsed = JSON.parse(row.allowed_emails_json || '[]');
    if (Array.isArray(parsed)) allowedEmails = parsed.map((e) => String(e).trim().toLowerCase()).filter(Boolean);
  } catch {
    allowedEmails = [];
  }

  if (allowedEmails.length > 0) {
    const candidate = (params.email ?? '').trim().toLowerCase();
    if (!candidate || !allowedEmails.includes(candidate)) {
      return {
        ok: false,
        code: 'ACCESS_CODE_EMAIL_RESTRICTED',
        message: 'Mã truy cập này chỉ cấp riêng cho danh sách email được phê duyệt.',
      };
    }
  }

  return { ok: true, message: 'Mã truy cập hợp lệ.', row };
}

/**
 * Atomically redeems an access code for a user inside an existing or new SQLite transaction.
 * Guarantees concurrent requests NEVER exceed max_uses and a single-use personal code never activates two accounts.
 */
export function redeemAccessCodeInTransaction(
  db: DatabaseSync,
  params: {
    rawCode: string;
    userId: string;
    expectedRole: 'STUDENT' | 'TEACHER';
    email?: string | null;
  },
): {
  ok: boolean;
  code?: string;
  message: string;
  linkedClassCode?: string | null;
  linkedClassId?: string | null;
  linkedGradeLevel?: number | null;
  accessCodeId?: string;
} {
  const check = validateAccessCodeOnly(db, {
    rawCode: params.rawCode,
    expectedRole: params.expectedRole,
    email: params.email,
  });
  if (!check.ok || !check.row) {
    return { ok: false, code: check.code, message: check.message };
  }

  const row = check.row;
  const now = new Date().toISOString();

  // Check if this user already redeemed this exact code (idempotent against double-submit/reload)
  const existingRedemption = db
    .prepare(`SELECT id FROM access_code_redemptions WHERE access_code_id = ? AND user_id = ?`)
    .get(row.id, params.userId) as { id: string } | undefined;

  if (!existingRedemption) {
    // Atomic increment guarding used_count < max_uses
    const updateRes = db
      .prepare(
        `UPDATE access_codes
         SET used_count = used_count + 1,
             status = CASE WHEN used_count + 1 >= max_uses THEN 'EXHAUSTED' ELSE status END,
             updated_at = ?
         WHERE id = ? AND status = 'ACTIVE' AND used_count < max_uses`,
      )
      .run(now, row.id);

    if (Number(updateRes.changes ?? 0) === 0) {
      return {
        ok: false,
        code: 'ACCESS_CODE_EXHAUSTED',
        message: 'Mã truy cập vừa hết lượt sử dụng. Vui lòng liên hệ quản trị viên.',
      };
    }

    db.prepare(
      `INSERT INTO access_code_redemptions (id, access_code_id, user_id, redeemed_at, status)
       VALUES (?, ?, ?, ?, 'ACTIVE')`,
    ).run(generateId('RDM'), row.id, params.userId, now);
  }

  const expiresAt =
    row.access_duration_days && row.access_duration_days > 0
      ? new Date(Date.now() + row.access_duration_days * 24 * 60 * 60 * 1000).toISOString()
      : null;

  db.prepare(
    `INSERT INTO user_access_grants
      (user_id, access_status, source_type, source_code_id, granted_by, granted_at, expires_at, revoked_at, revoke_reason, updated_at)
     VALUES (?, 'GRANTED', 'ACCESS_CODE', ?, ?, ?, ?, NULL, NULL, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       access_status = 'GRANTED',
       source_type = 'ACCESS_CODE',
       source_code_id = excluded.source_code_id,
       granted_by = excluded.granted_by,
       granted_at = excluded.granted_at,
       expires_at = excluded.expires_at,
       revoked_at = NULL,
       revoke_reason = NULL,
       updated_at = excluded.updated_at`,
  ).run(params.userId, row.id, row.created_by ?? 'ACCESS_CODE', now, expiresAt, now);

  // Auto-link classroom & grade membership atomically if access code is bound to a class
  let linkedClassCode: string | null = null;
  let linkedClassId: string | null = null;
  let linkedGradeLevel: number | null = null;
  if (row.class_id) {
    // 1. Check authoritative school_classes table first (includes all 13 seeded classes)
    const schoolCls = db
      .prepare(
        `SELECT id, school_id, class_code, class_name, grade_level, academic_year
           FROM school_classes
          WHERE id = ? OR UPPER(class_code) = UPPER(?)`,
      )
      .get(row.class_id, row.class_id) as
      | {
          id: string;
          school_id: string;
          class_code: string;
          class_name: string;
          grade_level: number;
          academic_year: string;
        }
      | undefined;

    if (schoolCls) {
      linkedClassCode = schoolCls.class_code.toUpperCase();
      linkedClassId = schoolCls.id;
      linkedGradeLevel = schoolCls.grade_level;
      db.prepare(`UPDATE users SET class_code = ?, updated_at = ? WHERE id = ?`).run(
        linkedClassCode,
        now,
        params.userId,
      );
      if (params.expectedRole === 'STUDENT') {
        db.prepare(
          `INSERT INTO student_class_memberships
            (student_id, school_id, class_id, grade_level, academic_year, membership_status, selected_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
           ON CONFLICT(student_id) DO UPDATE SET
             school_id = excluded.school_id,
             class_id = excluded.class_id,
             grade_level = excluded.grade_level,
             academic_year = excluded.academic_year,
             membership_status = 'ACTIVE',
             updated_at = excluded.updated_at`,
        ).run(
          params.userId,
          schoolCls.school_id,
          schoolCls.id,
          schoolCls.grade_level,
          schoolCls.academic_year,
          now,
          now,
        );
      }
    } else {
      // 2. Fallback to teacher_classes (legacy compatibility)
      const cls = db
        .prepare(`SELECT join_code, class_name FROM teacher_classes WHERE class_id = ?`)
        .get(row.class_id) as { join_code: string; class_name: string } | undefined;
      if (cls?.join_code) {
        linkedClassCode = cls.join_code;
        db.prepare(`UPDATE users SET class_code = ?, updated_at = ? WHERE id = ?`).run(
          cls.join_code,
          now,
          params.userId,
        );
        // Also link to matching school_class if class_name/join_code aligns
        const matchingSchoolCls = db
          .prepare(
            `SELECT id, school_id, class_code, grade_level, academic_year
               FROM school_classes
              WHERE UPPER(class_code) = UPPER(?) OR UPPER(class_name) = UPPER(?)`,
          )
          .get(cls.join_code, cls.class_name) as
          | { id: string; school_id: string; class_code: string; grade_level: number; academic_year: string }
          | undefined;
        if (matchingSchoolCls && params.expectedRole === 'STUDENT') {
          linkedClassId = matchingSchoolCls.id;
          linkedGradeLevel = matchingSchoolCls.grade_level;
          db.prepare(
            `INSERT INTO student_class_memberships
              (student_id, school_id, class_id, grade_level, academic_year, membership_status, selected_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
             ON CONFLICT(student_id) DO UPDATE SET
               school_id = excluded.school_id,
               class_id = excluded.class_id,
               grade_level = excluded.grade_level,
               academic_year = excluded.academic_year,
               membership_status = 'ACTIVE',
               updated_at = excluded.updated_at`,
          ).run(
            params.userId,
            matchingSchoolCls.school_id,
            matchingSchoolCls.id,
            matchingSchoolCls.grade_level,
            matchingSchoolCls.academic_year,
            now,
            now,
          );
        }
      }
    }
  }

  return {
    ok: true,
    message: 'Kích hoạt mã truy cập thành công.',
    linkedClassCode,
    linkedClassId,
    linkedGradeLevel,
    accessCodeId: row.id,
  };
}

/**
 * Checks whether an authenticated user currently holds an active access grant (Section 20).
 * Enforced on EVERY protected backend request so live session revocation takes effect immediately!
 */
export function checkUserAccessGrant(
  db: DatabaseSync,
  userId: string,
  role: string,
): { allowed: boolean; status: UserAccessStatus; code?: string; message?: string; expiresAt?: string | null } {
  if (role === 'SUPER_ADMIN') {
    return { allowed: true, status: 'GRANTED', expiresAt: null };
  }

  const grant = db
    .prepare(`SELECT * FROM user_access_grants WHERE user_id = ?`)
    .get(userId) as
    | {
        access_status: UserAccessStatus;
        expires_at: string | null;
        revoke_reason: string | null;
      }
    | undefined;

  // Legacy accounts without an explicit grant row remain allowed until admin migrates them (Section 19)
  if (!grant) {
    return { allowed: true, status: 'GRANTED', expiresAt: null };
  }

  if (grant.access_status === 'REVOKED') {
    return {
      allowed: false,
      status: 'REVOKED',
      code: 'ACCESS_REVOKED',
      message:
        grant.revoke_reason ||
        'Quyền truy cập của tài khoản đã bị quản trị viên thu hồi. Dữ liệu học tập của bạn vẫn được bảo toàn.',
    };
  }
  if (grant.access_status === 'LOCKED') {
    return {
      allowed: false,
      status: 'LOCKED',
      code: 'ACCESS_LOCKED',
      message: 'Quyền truy cập của tài khoản hiện đang tạm khóa. Vui lòng liên hệ quản trị viên.',
    };
  }
  if (grant.access_status === 'UNACTIVATED') {
    return {
      allowed: false,
      status: 'UNACTIVATED',
      code: 'ACCESS_UNACTIVATED',
      message: 'Tài khoản cần nhập mã truy cập để mở khóa hành trình di sản.',
    };
  }
  if (grant.access_status === 'EXPIRED' || (grant.expires_at && Date.parse(grant.expires_at) < Date.now())) {
    if (grant.access_status !== 'EXPIRED') {
      db.prepare(`UPDATE user_access_grants SET access_status = 'EXPIRED', updated_at = ? WHERE user_id = ?`).run(
        new Date().toISOString(),
        userId,
      );
    }
    return {
      allowed: false,
      status: 'EXPIRED',
      code: 'ACCESS_EXPIRED',
      message: 'Thời hạn quyền truy cập đã hết. Vui lòng liên hệ quản trị viên để gia hạn hoặc nhập mã mới.',
      expiresAt: grant.expires_at,
    };
  }

  return { allowed: true, status: 'GRANTED', expiresAt: grant.expires_at };
}

/**
 * Deduplicated notification helper (Section 50 — zero duplicate alerts on reload).
 */
export function createNotification(
  db: DatabaseSync,
  params: {
    userId: string;
    category: string;
    title: string;
    message: string;
    linkRoute?: string | null;
    dedupeKey?: string | null;
  },
): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT OR IGNORE INTO notifications
      (id, user_id, category, title, message, link_route, dedupe_key, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
  ).run(
    generateId('NTF'),
    params.userId,
    params.category,
    params.title.slice(0, 120),
    params.message.slice(0, 400),
    params.linkRoute ?? null,
    params.dedupeKey ?? null,
    now,
  );
}

export function notifyAllSuperAdmins(
  db: DatabaseSync,
  params: { category: string; title: string; message: string; linkRoute?: string; dedupeKeyPrefix?: string },
): void {
  const admins = db
    .prepare(`SELECT id FROM users WHERE role = 'SUPER_ADMIN' AND account_status = 'ACTIVE'`)
    .all() as Array<{ id: string }>;
  for (const adm of admins) {
    createNotification(db, {
      userId: adm.id,
      category: params.category,
      title: params.title,
      message: params.message,
      linkRoute: params.linkRoute ?? '/admin/dashboard',
      dedupeKey: params.dedupeKeyPrefix ? `${params.dedupeKeyPrefix}:${adm.id}` : null,
    });
  }
}
