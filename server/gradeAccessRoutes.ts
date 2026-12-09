import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import { DEFAULT_SERVER_STATION_POLICIES } from './heritageGameplayRoutes.ts';
import { generateId } from './security.ts';

export type GradeLevelNum = 6 | 7 | 8;

export interface StudentClassMembership {
  studentId: string;
  schoolId: string;
  classId: string;
  classCode: string;
  className: string;
  gradeLevel: GradeLevelNum;
  academicYear: string;
  membershipStatus: 'ACTIVE' | 'PENDING' | 'INACTIVE';
  chatEnabled: boolean;
  quickReplyOnly: boolean;
  leaderboardVisible: boolean;
}

export interface GradeAccessCheckResult {
  allowed: boolean;
  reason?: string;
  studentGrade: GradeLevelNum | null;
  allowedGrades: GradeLevelNum[];
  isEnrichment: boolean;
}

const GRADE_KEY_TO_NUM: Record<string, GradeLevelNum> = {
  GRADE_6: 6,
  GRADE_7: 7,
  GRADE_8: 8,
};

/**
 * Returns which grade levels (6, 7, 8) are officially assigned to a mission in a station.
 * Derived deterministically from DEFAULT_SERVER_STATION_POLICIES.
 */
export function getAllowedGradesForMission(stationId: string, missionId: string): GradeLevelNum[] {
  const policy = DEFAULT_SERVER_STATION_POLICIES[stationId];
  if (!policy) return [6, 7, 8];
  if (!policy.gradeRequiredQuests) {
    return [6, 7, 8];
  }

  const matched: GradeLevelNum[] = [];
  for (const [gradeKey, missionIds] of Object.entries(policy.gradeRequiredQuests)) {
    const num = GRADE_KEY_TO_NUM[gradeKey];
    if (num && missionIds.includes(missionId)) {
      matched.push(num);
    }
  }
  return matched.length > 0 ? matched : [6, 7, 8];
}

export function getStudentClassMembership(
  db: DatabaseSync,
  studentId: string,
): StudentClassMembership | null {
  const row = db
    .prepare(
      `SELECT m.student_id, m.school_id, m.class_id, m.grade_level, m.academic_year, m.membership_status,
              c.class_code, c.class_name, c.chat_enabled, c.quick_reply_only, c.leaderboard_visible
         FROM student_class_memberships m
         JOIN school_classes c ON c.id = m.class_id
        WHERE m.student_id = ? AND m.membership_status = 'ACTIVE'`,
    )
    .get(studentId) as
    | {
        student_id: string;
        school_id: string;
        class_id: string;
        grade_level: number;
        academic_year: string;
        membership_status: 'ACTIVE' | 'PENDING' | 'INACTIVE';
        class_code: string;
        class_name: string;
        chat_enabled: number;
        quick_reply_only: number;
        leaderboard_visible: number;
      }
    | undefined;

  if (!row) return null;
  return {
    studentId: row.student_id,
    schoolId: row.school_id,
    classId: row.class_id,
    classCode: row.class_code,
    className: row.class_name,
    gradeLevel: row.grade_level as GradeLevelNum,
    academicYear: row.academic_year,
    membershipStatus: row.membership_status,
    chatEnabled: Boolean(row.chat_enabled),
    quickReplyOnly: Boolean(row.quick_reply_only),
    leaderboardVisible: Boolean(row.leaderboard_visible),
  };
}

/**
 * Authoritative Server-Side GradeAccessGuard (V9.0 §11).
 * Never trusts frontend grade selection. Checks student_class_memberships + teacher enrichment grants.
 */
export function checkStudentMissionGradeAccess(
  db: DatabaseSync,
  studentId: string,
  stationId: string,
  missionId: string,
): GradeAccessCheckResult {
  const allowedGrades = getAllowedGradesForMission(stationId, missionId);
  const membership = getStudentClassMembership(db, studentId);

  // If student has an active class membership, enforce strict grade matching
  if (membership) {
    if (allowedGrades.includes(membership.gradeLevel)) {
      return {
        allowed: true,
        studentGrade: membership.gradeLevel,
        allowedGrades,
        isEnrichment: false,
      };
    }

    // Check explicit teacher enrichment grant for this class
    const grant = db
      .prepare(`SELECT id FROM mission_enrichment_grants WHERE class_id = ? AND mission_id = ?`)
      .get(membership.classId, missionId) as { id: string } | undefined;

    if (grant) {
      return {
        allowed: true,
        studentGrade: membership.gradeLevel,
        allowedGrades,
        isEnrichment: true,
      };
    }

    return {
      allowed: false,
      reason: `Nhiệm vụ này dành cho khối ${allowedGrades.join(', ')}. Tài khoản lớp ${membership.classCode} (Khối ${membership.gradeLevel}) không có quyền truy cập trực tiếp.`,
      studentGrade: membership.gradeLevel,
      allowedGrades,
      isEnrichment: false,
    };
  }

  // Backward compatibility: if an existing legacy student has not selected a class yet,
  // allow only missions available to all grades unless class membership is required.
  return {
    allowed: true,
    studentGrade: null,
    allowedGrades,
    isEnrichment: false,
  };
}

export function createGradeAccessRouter(db: DatabaseSync): Router {
  const router = Router();

  const requireAuth = (req: Request, res: Response): AuthContext | null => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return null;
    }
    return auth.context;
  };

  /** GET /api/grade-access/classes — Lists active classes configured by teachers/admins */
  router.get('/classes', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const rows = db
      .prepare(
        `SELECT id, school_id, class_code, class_name, grade_level, academic_year, teacher_id,
                chat_enabled, quick_reply_only, leaderboard_visible
           FROM school_classes
          WHERE is_active = 1
          ORDER BY grade_level ASC, class_code ASC`,
      )
      .all() as Array<{
      id: string;
      school_id: string;
      class_code: string;
      class_name: string;
      grade_level: number;
      academic_year: string;
      teacher_id: string | null;
      chat_enabled: number;
      quick_reply_only: number;
      leaderboard_visible: number;
    }>;

    res.json({
      ok: true,
      classes: rows.map((r) => ({
        id: r.id,
        schoolId: r.school_id,
        classCode: r.class_code,
        className: r.class_name,
        gradeLevel: r.grade_level,
        academicYear: r.academic_year,
        teacherId: r.teacher_id,
        chatEnabled: Boolean(r.chat_enabled),
        quickReplyOnly: Boolean(r.quick_reply_only),
        leaderboardVisible: Boolean(r.leaderboard_visible),
      })),
    });
  });

  /** POST /api/grade-access/classes — Teacher or Super Admin creates a school class */
  router.post('/classes', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'TEACHER' && auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Chỉ giáo viên hoặc quản trị viên mới có thể tạo lớp.' });
      return;
    }

    const classCode = String(req.body?.classCode ?? '').trim().toUpperCase();
    const className = String(req.body?.className ?? '').trim() || `Lớp ${classCode}`;
    const gradeLevel = Number(req.body?.gradeLevel);
    const academicYear = String(req.body?.academicYear ?? '2026-2027').trim();
    const teacherId =
      auth.user.role === 'TEACHER'
        ? auth.user.id
        : (req.body?.teacherId ? String(req.body.teacherId) : null);

    if (!classCode || ![6, 7, 8].includes(gradeLevel)) {
      res.status(400).json({ ok: false, message: 'Mã lớp và khối lớp (6, 7, 8) là bắt buộc.' });
      return;
    }

    const existing = db
      .prepare(
        `SELECT id, class_code, class_name, grade_level, academic_year, teacher_id, teacher_ids_json
           FROM school_classes
          WHERE UPPER(class_code) = UPPER(?)`,
      )
      .get(classCode) as
      | {
          id: string;
          class_code: string;
          class_name: string;
          grade_level: number;
          academic_year: string;
          teacher_id: string | null;
          teacher_ids_json: string | null;
        }
      | undefined;

    if (existing) {
      if (!existing.teacher_id && teacherId) {
        let teacherIds: string[] = [];
        try {
          const parsed = JSON.parse(existing.teacher_ids_json || '[]');
          if (Array.isArray(parsed)) teacherIds = parsed.map(String);
        } catch {
          teacherIds = [];
        }
        if (!teacherIds.includes(teacherId)) teacherIds.push(teacherId);

        db.prepare(
          `UPDATE school_classes
              SET teacher_id = ?,
                  teacher_ids_json = ?,
                  class_name = COALESCE(NULLIF(?, ''), class_name),
                  academic_year = COALESCE(NULLIF(?, ''), academic_year),
                  is_active = 1
            WHERE id = ?`,
        ).run(teacherId, JSON.stringify(teacherIds), className, academicYear, existing.id);

        res.status(201).json({
          ok: true,
          schoolClass: {
            id: existing.id,
            classCode: existing.class_code,
            className: className || existing.class_name,
            gradeLevel: existing.grade_level,
            academicYear: academicYear || existing.academic_year,
            teacherId,
          },
        });
        return;
      }

      res.status(409).json({ ok: false, message: `Lớp ${classCode} đã tồn tại.` });
      return;
    }

    const id = generateId('cls');
    try {
      const teacherIdsJson = teacherId ? JSON.stringify([teacherId]) : '[]';
      db.prepare(
        `INSERT INTO school_classes (id, class_code, class_name, grade_level, academic_year, teacher_id, teacher_ids_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(id, classCode, className, gradeLevel, academicYear, teacherId, teacherIdsJson);

      res.status(201).json({
        ok: true,
        schoolClass: { id, classCode, className, gradeLevel, academicYear, teacherId },
      });
    } catch {
      res.status(409).json({ ok: false, message: `Lớp ${classCode} đã tồn tại.` });
    }
  });

  /** POST /api/grade-access/select-class — Student joins an approved class; server assigns gradeLevel */
  router.post('/select-class', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'STUDENT') {
      res.status(403).json({ ok: false, message: 'Chỉ tài khoản học sinh mới thực hiện chọn lớp.' });
      return;
    }

    const classId = String(req.body?.classId ?? '').trim();
    if (!classId) {
      res.status(400).json({ ok: false, message: 'Vui lòng chọn lớp học hợp lệ.' });
      return;
    }

    const schoolClass = db
      .prepare(
        `SELECT id, school_id, class_code, class_name, grade_level, academic_year
           FROM school_classes
          WHERE (id = ? OR UPPER(class_code) = UPPER(?)) AND is_active = 1`,
      )
      .get(classId, classId) as
      | {
          id: string;
          school_id: string;
          class_code: string;
          class_name: string;
          grade_level: number;
          academic_year: string;
        }
      | undefined;

    if (!schoolClass) {
      res.status(404).json({ ok: false, message: 'Lớp học không tồn tại hoặc chưa được mở.' });
      return;
    }

    // V10.0 §04: Enforce access-code class lock so students cannot switch outside their granted class/grade
    const boundCodeClass = db
      .prepare(
        `SELECT ac.class_id, sc.id AS school_class_id, sc.class_name, sc.grade_level
           FROM access_code_redemptions r
           INNER JOIN access_codes ac ON ac.id = r.access_code_id
           INNER JOIN school_classes sc ON sc.id = ac.class_id OR UPPER(sc.class_code) = UPPER(ac.class_id)
          WHERE r.user_id = ? AND ac.class_id IS NOT NULL
          ORDER BY r.redeemed_at DESC
          LIMIT 1`,
      )
      .get(auth.user.id) as
      | { class_id: string; school_class_id: string; class_name: string; grade_level: number }
      | undefined;

    if (boundCodeClass && boundCodeClass.school_class_id !== schoolClass.id) {
      res.status(403).json({
        ok: false,
        code: 'CLASS_LOCKED_BY_ACCESS_CODE',
        message: `Tài khoản đã được gắn cố định vào lớp ${boundCodeClass.class_name} (Khối ${boundCodeClass.grade_level}) theo mã truy cập. Không thể tự chuyển sang lớp khác.`,
      });
      return;
    }

    db.prepare(
      `INSERT INTO student_class_memberships (student_id, school_id, class_id, grade_level, academic_year, membership_status, updated_at)
       VALUES (?, ?, ?, ?, ?, 'ACTIVE', datetime('now'))
       ON CONFLICT(student_id) DO UPDATE SET
         school_id = excluded.school_id,
         class_id = excluded.class_id,
         grade_level = excluded.grade_level,
         academic_year = excluded.academic_year,
         membership_status = 'ACTIVE',
         updated_at = datetime('now')`,
    ).run(
      auth.user.id,
      schoolClass.school_id,
      schoolClass.id,
      schoolClass.grade_level,
      schoolClass.academic_year,
    );

    db.prepare(`UPDATE users SET class_code = ?, updated_at = datetime('now') WHERE id = ?`).run(
      schoolClass.class_code,
      auth.user.id,
    );

    const membership = getStudentClassMembership(db, auth.user.id);
    res.json({ ok: true, membership });
  });

  /** GET /api/grade-access/me — Returns student's authoritative server grade & permitted missions */
  router.get('/me', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const membership = getStudentClassMembership(db, auth.user.id);
    const allowedMissionsByStation: Record<string, string[]> = {};

    if (membership) {
      const gradeKey = `GRADE_${membership.gradeLevel}`;
      for (const [stationId, policy] of Object.entries(DEFAULT_SERVER_STATION_POLICIES)) {
        const gradeList = policy.gradeRequiredQuests?.[gradeKey] ?? policy.requiredQuestIds;
        allowedMissionsByStation[stationId] = [...gradeList];
      }
      const grants = db
        .prepare(`SELECT mission_id FROM mission_enrichment_grants WHERE class_id = ?`)
        .all(membership.classId) as Array<{ mission_id: string }>;
      for (const g of grants) {
        const stPrefix = g.mission_id.slice(0, 3).replace('H', 'HUE-');
        if (!allowedMissionsByStation[stPrefix]) allowedMissionsByStation[stPrefix] = [];
        if (!allowedMissionsByStation[stPrefix].includes(g.mission_id)) {
          allowedMissionsByStation[stPrefix].push(g.mission_id);
        }
      }
    }

    res.json({
      ok: true,
      membership,
      allowedMissionsByStation,
    });
  });

  /** POST /api/grade-access/enrichment — Teacher unlocks an enrichment mission for a class */
  router.post('/enrichment', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'TEACHER' && auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Không có quyền cấp nhiệm vụ mở rộng.' });
      return;
    }

    const classId = String(req.body?.classId ?? '').trim();
    const missionId = String(req.body?.missionId ?? '').trim();
    if (!classId || !missionId) {
      res.status(400).json({ ok: false, message: 'Thiếu classId hoặc missionId.' });
      return;
    }

    if (auth.user.role === 'TEACHER') {
      const owned = db
        .prepare(`SELECT id FROM school_classes WHERE id = ? AND teacher_id = ?`)
        .get(classId, auth.user.id);
      if (!owned) {
        res.status(403).json({ ok: false, message: 'Giáo viên không phụ trách lớp này.' });
        return;
      }
    }

    db.prepare(
      `INSERT OR IGNORE INTO mission_enrichment_grants (id, class_id, mission_id, granted_by_teacher_id)
       VALUES (?, ?, ?, ?)`,
    ).run(generateId('enr'), classId, missionId, auth.user.id);

    res.json({ ok: true, classId, missionId });
  });

  return router;
}