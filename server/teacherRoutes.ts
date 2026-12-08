import { Router, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import { getTeacherHeritageAnalyticsSnapshot } from './heritageGameplayRoutes.ts';
import { createNotification } from './accessControlService.ts';
import { generateId } from './security.ts';

function getTeacherOwnedJoinCodes(db: DatabaseSync, teacherUserId: string): string[] {
  const rows = db
    .prepare(`SELECT join_code FROM teacher_classes WHERE teacher_user_id = ?`)
    .all(teacherUserId) as Array<{ join_code: string }>;
  return rows.map((r) => String(r.join_code).toUpperCase());
}

function canTeacherAccessStudent(db: DatabaseSync, actor: { id: string; role: string }, studentClassCode: string | null): boolean {
  if (actor.role === 'SUPER_ADMIN') return true;
  if (!studentClassCode) return false;
  const owned = getTeacherOwnedJoinCodes(db, actor.id);
  return owned.includes(studentClassCode.toUpperCase());
}

interface TeacherAuthedRequest extends Request {
  teacherContext?: AuthContext;
}

const VALID_GRADES = new Set(['GRADE_6', 'GRADE_7', 'GRADE_8']);
const VALID_STATIONS = new Set([
  'HUE-01',
  'HUE-02',
  'HUE-03',
  'HUE-04',
  'HUE-05',
  'HUE-06',
  'HUE-07',
  'HUE-08',
]);

function requireActiveTeacherOrAdmin(db: DatabaseSync) {
  return (req: TeacherAuthedRequest, res: Response, next: NextFunction) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({
        ok: false,
        code: auth.code,
        message: auth.message,
      });
      return;
    }
    const { role, account_status } = auth.context.user;
    if (role !== 'TEACHER' && role !== 'SUPER_ADMIN') {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_ROLE',
        message: 'Chỉ tài khoản giáo viên đã duyệt hoặc quản trị viên mới có thể truy cập Teacher LMS.',
      });
      return;
    }
    if (account_status !== 'ACTIVE') {
      res.status(403).json({
        ok: false,
        code: 'TEACHER_NOT_ACTIVE',
        message: 'Tài khoản giáo viên đang chờ quản trị viên phê duyệt.',
      });
      return;
    }
    req.teacherContext = auth.context;
    next();
  };
}

function makeJoinCode(gradeBand: string): string {
  const num = gradeBand.replace('GRADE_', '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `HUE${num}-${rand}`;
}

/**
 * Phase 13 — Teacher Dashboard LMS API (`/api/teacher/*`).
 * Strictly backed by real SQLite tables (zero fabricated student rows, zero keyword auto-grading).
 */
export function createTeacherRouter(db: DatabaseSync): Router {
  const router = Router();
  router.use(requireActiveTeacherOrAdmin(db));

  // GET /api/teacher/overview
  router.get('/overview', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const isSuper = actor.role === 'SUPER_ADMIN';

    const classCountRow = (
      isSuper
        ? db.prepare(`SELECT COUNT(*) AS cnt FROM teacher_classes`).get()
        : db.prepare(`SELECT COUNT(*) AS cnt FROM teacher_classes WHERE teacher_user_id = ?`).get(actor.id)
    ) as { cnt: number };

    const assignmentCountRow = (
      isSuper
        ? db.prepare(`SELECT COUNT(*) AS cnt FROM class_assignments WHERE status = 'ACTIVE'`).get()
        : db
            .prepare(`SELECT COUNT(*) AS cnt FROM class_assignments WHERE teacher_user_id = ? AND status = 'ACTIVE'`)
            .get(actor.id)
    ) as { cnt: number };

    const studentsCountRow = db
      .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'STUDENT' AND account_status = 'ACTIVE'`)
      .get() as { cnt: number };

    const passportsCountRow = db
      .prepare(`SELECT COUNT(*) AS cnt FROM passports WHERE status = 'ISSUED'`)
      .get() as { cnt: number };

    const stampsCountRow = db.prepare(`SELECT COUNT(*) AS cnt FROM user_stamps`).get() as { cnt: number };

    const completedQuestsRow = db
      .prepare(`SELECT COUNT(*) AS cnt FROM heritage_quest_progress WHERE state = 'COMPLETED'`)
      .get() as { cnt: number };

    const pendingReflectionsRow = db
      .prepare(
        `SELECT COUNT(*) AS cnt
         FROM heritage_reflections r
         LEFT JOIN teacher_rubric_reviews rv ON rv.reflection_id = r.reflection_id
         WHERE rv.review_id IS NULL`,
      )
      .get() as { cnt: number };

    const analytics = getTeacherHeritageAnalyticsSnapshot(db);

    res.json({
      ok: true,
      kpis: {
        classesCount: Number(classCountRow?.cnt ?? 0),
        activeAssignmentsCount: Number(assignmentCountRow?.cnt ?? 0),
        activeStudentsCount: Number(studentsCountRow?.cnt ?? 0),
        issuedPassportsCount: Number(passportsCountRow?.cnt ?? 0),
        earnedStampsCount: Number(stampsCountRow?.cnt ?? 0),
        completedQuestsCount: Number(completedQuestsRow?.cnt ?? 0),
        pendingRubricReviewsCount: Number(pendingReflectionsRow?.cnt ?? 0),
      },
      analytics,
    });
  });

  // GET /api/teacher/classes
  router.get('/classes', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const rows = (
      actor.role === 'SUPER_ADMIN'
        ? db
            .prepare(
              `SELECT c.*,
                (SELECT COUNT(*) FROM users u WHERE u.role = 'STUDENT' AND UPPER(COALESCE(u.class_code, '')) = UPPER(c.join_code)) AS enrolled_count,
                (SELECT COUNT(*) FROM class_assignments a WHERE a.class_id = c.class_id AND a.status = 'ACTIVE') AS assignments_count
               FROM teacher_classes c
               ORDER BY c.created_at DESC`,
            )
            .all()
        : db
            .prepare(
              `SELECT c.*,
                (SELECT COUNT(*) FROM users u WHERE u.role = 'STUDENT' AND UPPER(COALESCE(u.class_code, '')) = UPPER(c.join_code)) AS enrolled_count,
                (SELECT COUNT(*) FROM class_assignments a WHERE a.class_id = c.class_id AND a.status = 'ACTIVE') AS assignments_count
               FROM teacher_classes c
               WHERE c.teacher_user_id = ?
               ORDER BY c.created_at DESC`,
            )
            .all(actor.id)
    ) as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      classes: rows.map((r) => ({
        classId: String(r.class_id),
        className: String(r.class_name),
        gradeBand: String(r.grade_band),
        joinCode: String(r.join_code),
        schoolYear: String(r.school_year),
        enrolledStudentsCount: Number(r.enrolled_count ?? 0),
        activeAssignmentsCount: Number(r.assignments_count ?? 0),
        createdAt: String(r.created_at),
      })),
    });
  });

  // POST /api/teacher/classes
  router.post('/classes', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const className = String(body.className ?? '').trim().slice(0, 80);
    const gradeBand = String(body.gradeBand ?? 'GRADE_7').trim().toUpperCase();
    const schoolYear = String(body.schoolYear ?? '2026–2027').trim().slice(0, 24);
    const customCode = String(body.joinCode ?? '').trim().toUpperCase().slice(0, 20);

    if (className.length < 2) {
      res.status(400).json({ ok: false, code: 'INVALID_CLASS_NAME', message: 'Tên lớp cần tối thiểu 2 ký tự.' });
      return;
    }
    if (!VALID_GRADES.has(gradeBand)) {
      res.status(400).json({ ok: false, code: 'INVALID_GRADE', message: 'Khối lớp chỉ hỗ trợ GRADE_6, GRADE_7 hoặc GRADE_8.' });
      return;
    }

    const classId = generateId('CLS');
    const joinCode = customCode || makeJoinCode(gradeBand);
    const now = new Date().toISOString();

    try {
      db.prepare(
        `INSERT INTO teacher_classes
          (class_id, teacher_user_id, class_name, grade_band, join_code, school_year, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(classId, actor.id, className, gradeBand, joinCode, schoolYear, now, now);
    } catch {
      res.status(409).json({
        ok: false,
        code: 'DUPLICATE_JOIN_CODE',
        message: 'Mã tham gia lớp đã tồn tại. Vui lòng chọn mã khác hoặc để hệ thống tự sinh.',
      });
      return;
    }

    res.status(201).json({
      ok: true,
      classItem: {
        classId,
        className,
        gradeBand,
        joinCode,
        schoolYear,
        enrolledStudentsCount: 0,
        activeAssignmentsCount: 0,
        createdAt: now,
      },
    });
  });

  // GET /api/teacher/classes/:classId
  router.get('/classes/:classId', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const classId = String(req.params.classId ?? '').trim();
    const cls = db
      .prepare(`SELECT * FROM teacher_classes WHERE class_id = ?`)
      .get(classId) as Record<string, unknown> | undefined;

    if (!cls) {
      res.status(404).json({ ok: false, code: 'CLASS_NOT_FOUND', message: 'Không tìm thấy lớp học.' });
      return;
    }
    if (actor.role !== 'SUPER_ADMIN' && String(cls.teacher_user_id) !== actor.id) {
      res.status(403).json({ ok: false, code: 'FORBIDDEN_CLASS', message: 'Bạn không được phân quyền xem lớp học này.' });
      return;
    }

    const students = db
      .prepare(
        `SELECT
          u.id,
          u.display_name,
          u.login_identifier,
          u.class_code,
          u.passport_received,
          u.created_at,
          (SELECT COUNT(*) FROM user_stamps s WHERE s.user_id = u.id) AS stamps_count,
          (SELECT COUNT(*) FROM heritage_quest_progress q WHERE q.user_id = u.id AND q.state = 'COMPLETED') AS completed_quests_count,
          (SELECT COUNT(*) FROM heritage_reflections r WHERE r.user_id = u.id) AS reflections_count
         FROM users u
         WHERE u.role = 'STUDENT' AND UPPER(COALESCE(u.class_code, '')) = UPPER(?)
         ORDER BY u.display_name ASC`,
      )
      .all(String(cls.join_code)) as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      classItem: {
        classId: String(cls.class_id),
        className: String(cls.class_name),
        gradeBand: String(cls.grade_band),
        joinCode: String(cls.join_code),
        schoolYear: String(cls.school_year),
        createdAt: String(cls.created_at),
      },
      students: students.map((s) => ({
        userId: String(s.id),
        displayName: String(s.display_name),
        identifier: String(s.login_identifier),
        passportReceived: Number(s.passport_received ?? 0) > 0,
        stampsCount: Number(s.stamps_count ?? 0),
        completedQuestsCount: Number(s.completed_quests_count ?? 0),
        reflectionsCount: Number(s.reflections_count ?? 0),
      })),
    });
  });

  // GET /api/teacher/assignments
  router.get('/assignments', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const rows = (
      actor.role === 'SUPER_ADMIN'
        ? db
            .prepare(
              `SELECT a.*, c.class_name, c.join_code
               FROM class_assignments a
               INNER JOIN teacher_classes c ON c.class_id = a.class_id
               ORDER BY a.created_at DESC`,
            )
            .all()
        : db
            .prepare(
              `SELECT a.*, c.class_name, c.join_code
               FROM class_assignments a
               INNER JOIN teacher_classes c ON c.class_id = a.class_id
               WHERE a.teacher_user_id = ?
               ORDER BY a.created_at DESC`,
            )
            .all(actor.id)
    ) as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      assignments: rows.map((r) => ({
        assignmentId: String(r.assignment_id),
        classId: String(r.class_id),
        className: String(r.class_name),
        joinCode: String(r.join_code),
        title: String(r.title),
        stationIds: JSON.parse(String(r.station_ids_json || '[]')) as string[],
        gradeBand: String(r.grade_band),
        dueDate: typeof r.due_date === 'string' ? r.due_date : null,
        instructions: String(r.instructions ?? ''),
        status: String(r.status),
        createdAt: String(r.created_at),
      })),
    });
  });

  // POST /api/teacher/assignments
  router.post('/assignments', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const classId = String(body.classId ?? '').trim();
    const title = String(body.title ?? '').trim().slice(0, 120);
    const gradeBand = String(body.gradeBand ?? 'GRADE_7').trim().toUpperCase();
    const dueDate = typeof body.dueDate === 'string' && body.dueDate.trim() ? body.dueDate.trim().slice(0, 32) : null;
    const instructions = String(body.instructions ?? '').trim().slice(0, 500);
    const rawStations = Array.isArray(body.stationIds) ? body.stationIds : [];
    const stationIds = rawStations
      .map((s) => String(s).trim().toUpperCase())
      .filter((s) => VALID_STATIONS.has(s));

    const cls = db
      .prepare(`SELECT class_id, teacher_user_id, class_name, join_code FROM teacher_classes WHERE class_id = ?`)
      .get(classId) as { class_id: string; teacher_user_id: string; class_name: string; join_code: string } | undefined;

    if (!cls) {
      res.status(404).json({ ok: false, code: 'CLASS_NOT_FOUND', message: 'Vui lòng chọn lớp học hợp lệ.' });
      return;
    }
    if (actor.role !== 'SUPER_ADMIN' && cls.teacher_user_id !== actor.id) {
      res.status(403).json({ ok: false, code: 'FORBIDDEN_CLASS', message: 'Bạn không có quyền giao bài cho lớp này.' });
      return;
    }
    if (title.length < 3 || stationIds.length === 0 || !VALID_GRADES.has(gradeBand)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_ASSIGNMENT',
        message: 'Cần nhập tiêu đề (>= 3 ký tự), chọn ít nhất 1 trạm di sản và khối lớp hợp lệ.',
      });
      return;
    }

    const assignmentId = generateId('ASG');
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO class_assignments
        (assignment_id, class_id, teacher_user_id, title, station_ids_json, grade_band, due_date, instructions, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)`,
    ).run(assignmentId, classId, actor.id, title, JSON.stringify(stationIds), gradeBand, dueDate, instructions, now);

    // Notify enrolled students in real time (deduplicated per assignment + student)
    const enrolled = db
      .prepare(`SELECT id FROM users WHERE role = 'STUDENT' AND UPPER(COALESCE(class_code, '')) = UPPER(?)`)
      .all(cls.join_code) as Array<{ id: string }>;
    for (const stu of enrolled) {
      createNotification(db, {
        userId: stu.id,
        category: 'ASSIGNMENT',
        title: `Bài giao mới từ lớp ${cls.class_name}`,
        message: `Thầy/cô vừa giao hành trình "${title}" (${stationIds.join(', ')}).`,
        linkRoute: '/student/assignments',
        dedupeKey: `asg:${assignmentId}:${stu.id}`,
      });
    }

    res.status(201).json({
      ok: true,
      assignment: {
        assignmentId,
        classId,
        title,
        stationIds,
        gradeBand,
        dueDate,
        instructions,
        status: 'ACTIVE',
        createdAt: now,
      },
    });
  });

  // GET /api/teacher/assessments — Real student reflections & open responses awaiting Rubric 0–2 review
  router.get('/assessments', (_req: TeacherAuthedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT
          r.reflection_id,
          r.user_id,
          u.display_name AS student_name,
          u.class_code,
          r.station_id,
          r.quest_id,
          r.impression,
          r.question_or_wonder,
          r.conservation_action,
          r.created_at,
          rv.review_id,
          rv.rubric_score,
          rv.feedback_note,
          rv.review_status,
          rv.reviewed_at
         FROM heritage_reflections r
         INNER JOIN users u ON u.id = r.user_id
         LEFT JOIN teacher_rubric_reviews rv ON rv.reflection_id = r.reflection_id
         WHERE u.role = 'STUDENT'
         ORDER BY r.created_at DESC
         LIMIT 200`,
      )
      .all() as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      submissions: rows.map((r) => ({
        reflectionId: String(r.reflection_id),
        userId: String(r.user_id),
        studentName: String(r.student_name),
        classCode: typeof r.class_code === 'string' ? r.class_code : null,
        stationId: String(r.station_id),
        questId: typeof r.quest_id === 'string' ? r.quest_id : null,
        impression: String(r.impression),
        questionOrWonder: String(r.question_or_wonder),
        conservationAction: String(r.conservation_action),
        createdAt: String(r.created_at),
        review: r.review_id
          ? {
              reviewId: String(r.review_id),
              rubricScore: Number(r.rubric_score),
              feedbackNote: String(r.feedback_note ?? ''),
              reviewStatus: String(r.review_status),
              reviewedAt: String(r.reviewed_at),
            }
          : null,
      })),
    });
  });

  // POST /api/teacher/assessments/:reflectionId/review — Authentic Teacher Rubric 0–2 grading (NO keyword scoring)
  router.post('/assessments/:reflectionId/review', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const reflectionId = String(req.params.reflectionId ?? '').trim();
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rubricScore = Number(body.rubricScore);
    const feedbackNote = String(body.feedbackNote ?? '').trim().slice(0, 600);
    const reviewStatus =
      String(body.reviewStatus ?? 'REVIEWED').trim().toUpperCase() === 'NEEDS_REVISION'
        ? 'NEEDS_REVISION'
        : 'REVIEWED';

    if (![0, 1, 2].includes(rubricScore)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_RUBRIC_SCORE',
        message: 'Điểm Rubric chỉ chấp nhận mức 0, 1 hoặc 2.',
      });
      return;
    }

    const exists = db
      .prepare(
        `SELECT r.reflection_id, r.user_id, r.station_id, u.class_code
         FROM heritage_reflections r
         INNER JOIN users u ON u.id = r.user_id
         WHERE r.reflection_id = ?`,
      )
      .get(reflectionId) as
      | { reflection_id: string; user_id: string; station_id: string; class_code: string | null }
      | undefined;
    if (!exists) {
      res.status(404).json({ ok: false, code: 'SUBMISSION_NOT_FOUND', message: 'Không tìm thấy bài phản tư/tự luận.' });
      return;
    }
    if (actor.role !== 'SUPER_ADMIN' && exists.class_code && !canTeacherAccessStudent(db, actor, exists.class_code)) {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_STUDENT',
        message: 'Bạn chỉ có thể đánh giá bài làm của học sinh thuộc lớp mình phụ trách.',
      });
      return;
    }

    const now = new Date().toISOString();
    const reviewId = generateId('RVW');
    db.prepare(
      `INSERT INTO teacher_rubric_reviews
        (review_id, reflection_id, teacher_user_id, rubric_score, feedback_note, review_status, reviewed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(reflection_id) DO UPDATE SET
        teacher_user_id = excluded.teacher_user_id,
        rubric_score = excluded.rubric_score,
        feedback_note = excluded.feedback_note,
        review_status = excluded.review_status,
        reviewed_at = excluded.reviewed_at`,
    ).run(reviewId, reflectionId, actor.id, rubricScore, feedbackNote, reviewStatus, now);

    createNotification(db, {
      userId: exists.user_id,
      category: 'RUBRIC_REVIEW',
      title: `Giáo viên đã chấm phản tư trạm ${exists.station_id}`,
      message: `Mức Rubric ${rubricScore}/2${feedbackNote ? ` — "${feedbackNote.slice(0, 120)}"` : ''}.`,
      linkRoute: '/student/journal',
      dedupeKey: `rvw:${reflectionId}:${rubricScore}:${reviewStatus}`,
    });

    res.json({
      ok: true,
      review: {
        reflectionId,
        rubricScore,
        feedbackNote,
        reviewStatus,
        reviewedAt: now,
      },
    });
  });

  // GET /api/teacher/students/:userId/profile — Strict cross-class 403 isolation
  router.get('/students/:userId/profile', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const studentId = String(req.params.userId ?? '').trim();
    const stu = db
      .prepare(
        `SELECT id, display_name, login_identifier, email, class_code, character_created, passport_received, created_at
         FROM users WHERE id = ? AND role = 'STUDENT'`,
      )
      .get(studentId) as
      | {
          id: string;
          display_name: string;
          login_identifier: string;
          email: string | null;
          class_code: string | null;
          character_created: number;
          passport_received: number;
          created_at: string;
        }
      | undefined;

    if (!stu) {
      res.status(404).json({ ok: false, code: 'STUDENT_NOT_FOUND', message: 'Không tìm thấy học sinh.' });
      return;
    }

    if (!canTeacherAccessStudent(db, actor, stu.class_code)) {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_STUDENT',
        message: 'Truy cập bị từ chối. Học sinh này không thuộc lớp học do bạn phụ trách.',
      });
      return;
    }

    const passport = db
      .prepare(`SELECT passport_id, explorer_code, status, issued_at FROM passports WHERE user_id = ?`)
      .get(stu.id) as Record<string, unknown> | undefined;
    const stamps = db
      .prepare(`SELECT stamp_id, heritage_id, awarded_at FROM user_stamps WHERE user_id = ? ORDER BY awarded_at DESC`)
      .all(stu.id) as Array<Record<string, unknown>>;
    const quests = db
      .prepare(
        `SELECT station_id, quest_id, state, accepted_at, completed_at
         FROM heritage_quest_progress WHERE user_id = ? ORDER BY updated_at DESC`,
      )
      .all(stu.id) as Array<Record<string, unknown>>;
    const reflections = db
      .prepare(
        `SELECT r.reflection_id, r.station_id, r.impression, r.question_or_wonder, r.conservation_action, r.created_at,
                rv.rubric_score, rv.feedback_note, rv.review_status
         FROM heritage_reflections r
         LEFT JOIN teacher_rubric_reviews rv ON rv.reflection_id = r.reflection_id
         WHERE r.user_id = ? ORDER BY r.created_at DESC`,
      )
      .all(stu.id) as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      student: {
        userId: stu.id,
        displayName: stu.display_name,
        identifier: stu.login_identifier,
        classCode: stu.class_code,
        characterCreated: Boolean(stu.character_created),
        passport: passport
          ? {
              passportId: String(passport.passport_id),
              explorerCode: String(passport.explorer_code),
              status: String(passport.status),
              issuedAt: String(passport.issued_at),
            }
          : null,
        stamps: stamps.map((s) => ({
          stampCode: String(s.stamp_id),
          stationId: String(s.heritage_id),
          earnedAt: String(s.awarded_at),
        })),
        quests: quests.map((q) => ({
          stationId: String(q.station_id),
          questId: String(q.quest_id),
          state: String(q.state),
          acceptedAt: q.accepted_at ? String(q.accepted_at) : null,
          completedAt: q.completed_at ? String(q.completed_at) : null,
        })),
        reflections: reflections.map((r) => ({
          reflectionId: String(r.reflection_id),
          stationId: String(r.station_id),
          impression: String(r.impression),
          questionOrWonder: String(r.question_or_wonder),
          conservationAction: String(r.conservation_action),
          createdAt: String(r.created_at),
          rubricScore: r.rubric_score !== null && r.rubric_score !== undefined ? Number(r.rubric_score) : null,
          feedbackNote: typeof r.feedback_note === 'string' ? r.feedback_note : null,
          reviewStatus: typeof r.review_status === 'string' ? r.review_status : null,
        })),
      },
    });
  });

  // GET /api/teacher/progress-heatmap — Real students × stations matrix
  router.get('/progress-heatmap', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const classIdFilter = typeof req.query.classId === 'string' ? req.query.classId.trim() : '';

    let classes: Array<{ class_id: string; class_name: string; join_code: string }>;
    if (actor.role === 'SUPER_ADMIN') {
      classes = (
        classIdFilter
          ? db.prepare(`SELECT class_id, class_name, join_code FROM teacher_classes WHERE class_id = ?`).all(classIdFilter)
          : db.prepare(`SELECT class_id, class_name, join_code FROM teacher_classes ORDER BY created_at DESC`).all()
      ) as Array<{ class_id: string; class_name: string; join_code: string }>;
    } else {
      classes = (
        classIdFilter
          ? db
              .prepare(`SELECT class_id, class_name, join_code FROM teacher_classes WHERE teacher_user_id = ? AND class_id = ?`)
              .all(actor.id, classIdFilter)
          : db
              .prepare(`SELECT class_id, class_name, join_code FROM teacher_classes WHERE teacher_user_id = ? ORDER BY created_at DESC`)
              .all(actor.id)
      ) as Array<{ class_id: string; class_name: string; join_code: string }>;
    }

    const joinCodes = classes.map((c) => c.join_code.toUpperCase());
    const stations = ['HUE-01', 'HUE-02', 'HUE-03'];

    if (joinCodes.length === 0) {
      res.json({ ok: true, stations, rows: [] });
      return;
    }

    const placeholders = joinCodes.map(() => '?').join(', ');
    const students = db
      .prepare(
        `SELECT u.id, u.display_name, u.class_code, u.passport_received
         FROM users u
         WHERE u.role = 'STUDENT' AND UPPER(COALESCE(u.class_code, '')) IN (${placeholders})
         ORDER BY u.display_name ASC`,
      )
      .all(...joinCodes) as Array<{ id: string; display_name: string; class_code: string; passport_received: number }>;

    const rows = students.map((stu) => {
      const cells = stations.map((stId) => {
        const hasStamp = Boolean(
          db.prepare(`SELECT 1 FROM user_stamps WHERE user_id = ? AND heritage_id = ?`).get(stu.id, stId),
        );
        const questStats = db
          .prepare(
            `SELECT COUNT(*) AS total, SUM(CASE WHEN state = 'COMPLETED' THEN 1 ELSE 0 END) AS done
             FROM heritage_quest_progress WHERE user_id = ? AND station_id = ?`,
          )
          .get(stu.id, stId) as { total: number; done: number | null };
        const done = Number(questStats?.done ?? 0);
        const total = Number(questStats?.total ?? 0);

        let level: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED' = 'NOT_STARTED';
        let label = 'Chưa bắt đầu';
        if (hasStamp) {
          level = 'COMPLETED';
          label = 'Đã đóng dấu hộ chiếu';
        } else if (done > 0 || total > 0) {
          level = 'IN_PROGRESS';
          label = `Đang học (${done} nhiệm vụ)`;
        }
        return { stationId: stId, level, label, completedQuests: done, hasStamp };
      });

      return {
        userId: stu.id,
        displayName: stu.display_name,
        classCode: stu.class_code,
        passportReceived: Boolean(stu.passport_received),
        cells,
      };
    });

    res.json({ ok: true, stations, rows });
  });

  // GET /api/teacher/passports — Real student passports & stamps in teacher's classes
  router.get('/passports', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const joinCodes = actor.role === 'SUPER_ADMIN' ? null : getTeacherOwnedJoinCodes(db, actor.id);

    if (joinCodes && joinCodes.length === 0) {
      res.json({ ok: true, passports: [] });
      return;
    }

    const sql = joinCodes
      ? `SELECT p.passport_id, p.explorer_code, p.status, p.issued_at, u.id AS user_id, u.display_name, u.class_code,
           (SELECT COUNT(*) FROM user_stamps s WHERE s.user_id = u.id) AS stamps_count
         FROM passports p
         INNER JOIN users u ON u.id = p.user_id
         WHERE u.role = 'STUDENT' AND UPPER(COALESCE(u.class_code, '')) IN (${joinCodes.map(() => '?').join(', ')})
         ORDER BY p.issued_at DESC`
      : `SELECT p.passport_id, p.explorer_code, p.status, p.issued_at, u.id AS user_id, u.display_name, u.class_code,
           (SELECT COUNT(*) FROM user_stamps s WHERE s.user_id = u.id) AS stamps_count
         FROM passports p
         INNER JOIN users u ON u.id = p.user_id
         WHERE u.role = 'STUDENT'
         ORDER BY p.issued_at DESC`;

    const rows = (joinCodes ? db.prepare(sql).all(...joinCodes) : db.prepare(sql).all()) as Array<
      Record<string, unknown>
    >;

    res.json({
      ok: true,
      passports: rows.map((r) => ({
        passportId: String(r.passport_id),
        explorerCode: String(r.explorer_code),
        status: String(r.status),
        issuedAt: String(r.issued_at),
        userId: String(r.user_id),
        studentName: String(r.display_name),
        classCode: typeof r.class_code === 'string' ? r.class_code : null,
        stampsCount: Number(r.stamps_count ?? 0),
      })),
    });
  });

  // Question Bank CRUD (`/api/teacher/question-bank`)
  router.get('/question-bank', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const stationFilter = typeof req.query.stationId === 'string' ? req.query.stationId.trim().toUpperCase() : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';

    const conditions: string[] = [];
    const params: string[] = [];
    if (actor.role !== 'SUPER_ADMIN') {
      conditions.push(`teacher_user_id = ?`);
      params.push(actor.id);
    }
    if (stationFilter && VALID_STATIONS.has(stationFilter)) {
      conditions.push(`station_id = ?`);
      params.push(stationFilter);
    }
    if (statusFilter === 'DRAFT' || statusFilter === 'APPROVED') {
      conditions.push(`publish_status = ?`);
      params.push(statusFilter);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db
      .prepare(`SELECT * FROM question_bank ${where} ORDER BY updated_at DESC LIMIT 200`)
      .all(...params) as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      items: rows.map((r) => ({
        id: String(r.id),
        authorUserId: String(r.teacher_user_id),
        stationId: String(r.station_id),
        gradeBand: String(r.grade_band),
        topic: String(r.topic ?? ''),
        questionType: String(r.question_type),
        cognitiveLevel: String(r.cognitive_level ?? 'UNDERSTAND'),
        prompt: String(r.prompt),
        options: JSON.parse(String(r.options_json || '[]')) as string[],
        answerKey: typeof r.answer_key === 'string' ? r.answer_key : null,
        rubricHint: String(r.explanation ?? ''),
        sourceReference: String(r.source_reference ?? ''),
        source: Number(r.ai_generated ?? 0) > 0 ? 'AI_DRAFT' : 'MANUAL',
        status: String(r.publish_status),
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
      })),
    });
  });

  router.post('/question-bank', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const stationId = String(body.stationId ?? 'HUE-01').trim().toUpperCase();
    const gradeBand = String(body.gradeBand ?? 'GRADE_7').trim().toUpperCase();
    const rawType = String(body.questionType ?? 'MCQ').trim().toUpperCase();
    const typeAlias: Record<string, string> = {
      MULTIPLE_CHOICE: 'MCQ',
      OPEN_REFLECTION: 'ESSAY',
      CASE_SCENARIO: 'SOURCE_ANALYSIS',
    };
    const mappedType = typeAlias[rawType] ?? rawType;
    const allowedTypes = new Set(['MCQ', 'TRUE_FALSE', 'MATCHING', 'ORDERING', 'FILL_BLANK', 'SOURCE_ANALYSIS', 'ESSAY']);
    const questionType = allowedTypes.has(mappedType) ? mappedType : 'ESSAY';
    const rawCog = String(body.cognitiveLevel ?? 'UNDERSTAND').trim().toUpperCase();
    const cognitiveLevel = ['REMEMBER', 'UNDERSTAND', 'APPLY'].includes(rawCog) ? rawCog : 'UNDERSTAND';
    const topic = String(body.topic ?? `Di sản ${stationId}`).trim().slice(0, 120);
    const prompt = String(body.prompt ?? '').trim().slice(0, 600);
    const options = Array.isArray(body.options) ? body.options.map((o) => String(o).trim()).filter(Boolean).slice(0, 6) : [];
    const answerKey = typeof body.answerKey === 'string' ? body.answerKey.trim().slice(0, 240) : '';
    const explanation = String(body.rubricHint ?? body.explanation ?? '').trim().slice(0, 500);
    const sourceReference = String(body.sourceReference ?? '').trim().slice(0, 200);
    const aiGenerated = String(body.source ?? 'MANUAL').trim().toUpperCase() === 'AI_DRAFT' || Boolean(body.aiGenerated) ? 1 : 0;
    // AI-generated drafts ALWAYS start as DRAFT until teacher explicitly approves
    const publishStatus =
      aiGenerated === 1
        ? 'DRAFT'
        : String(body.status ?? 'DRAFT').trim().toUpperCase() === 'APPROVED'
          ? 'APPROVED'
          : 'DRAFT';

    if (!VALID_STATIONS.has(stationId) || !VALID_GRADES.has(gradeBand) || prompt.length < 8) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_QUESTION',
        message: 'Cần chọn trạm di sản, khối lớp hợp lệ và nội dung câu hỏi tối thiểu 8 ký tự.',
      });
      return;
    }

    const id = generateId('QBK');
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO question_bank
        (id, teacher_user_id, station_id, grade_band, topic, question_type, cognitive_level, prompt, options_json, answer_key, explanation, source_reference, ai_generated, publish_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      actor.id,
      stationId,
      gradeBand,
      topic,
      questionType,
      cognitiveLevel,
      prompt,
      JSON.stringify(options),
      answerKey,
      explanation,
      sourceReference,
      aiGenerated,
      publishStatus,
      now,
      now,
    );

    res.status(201).json({
      ok: true,
      item: {
        id,
        authorUserId: actor.id,
        stationId,
        gradeBand,
        topic,
        questionType,
        cognitiveLevel,
        prompt,
        options,
        answerKey,
        rubricHint: explanation,
        source: aiGenerated ? 'AI_DRAFT' : 'MANUAL',
        status: publishStatus,
        createdAt: now,
        updatedAt: now,
      },
    });
  });

  router.put('/question-bank/:id', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const id = String(req.params.id ?? '').trim();
    const existing = db.prepare(`SELECT * FROM question_bank WHERE id = ?`).get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy câu hỏi.' });
      return;
    }
    if (actor.role !== 'SUPER_ADMIN' && String(existing.teacher_user_id) !== actor.id) {
      res.status(403).json({ ok: false, message: 'Bạn không có quyền chỉnh sửa câu hỏi này.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const prompt = typeof body.prompt === 'string' && body.prompt.trim().length >= 8 ? body.prompt.trim().slice(0, 600) : String(existing.prompt);
    const statusRaw = String(body.status ?? existing.publish_status).trim().toUpperCase();
    const publishStatus = statusRaw === 'APPROVED' ? 'APPROVED' : 'DRAFT';
    const explanation = typeof body.rubricHint === 'string' ? body.rubricHint.trim().slice(0, 500) : String(existing.explanation ?? '');
    const now = new Date().toISOString();

    db.prepare(`UPDATE question_bank SET prompt = ?, explanation = ?, publish_status = ?, updated_at = ? WHERE id = ?`).run(
      prompt,
      explanation,
      publishStatus,
      now,
      id,
    );
    res.json({ ok: true, id, status: publishStatus, updatedAt: now });
  });

  router.delete('/question-bank/:id', (req: TeacherAuthedRequest, res: Response) => {
    const actor = req.teacherContext!.user;
    const id = String(req.params.id ?? '').trim();
    const existing = db.prepare(`SELECT teacher_user_id FROM question_bank WHERE id = ?`).get(id) as
      | { teacher_user_id: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy câu hỏi.' });
      return;
    }
    if (actor.role !== 'SUPER_ADMIN' && existing.teacher_user_id !== actor.id) {
      res.status(403).json({ ok: false, message: 'Bạn không có quyền xóa câu hỏi này.' });
      return;
    }
    db.prepare(`DELETE FROM question_bank WHERE id = ?`).run(id);
    res.json({ ok: true, message: 'Đã xóa câu hỏi khỏi ngân hàng.' });
  });

  return router;
}
