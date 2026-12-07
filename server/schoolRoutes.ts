import { Router, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import type { DbSchoolProgressRow } from './db.ts';

interface SchoolAuthedRequest extends Request {
  studentContext?: AuthContext;
}

export interface SerializedSchoolProgress {
  activeSceneId: string;
  currentMissionId: string;
  missionStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'READY_TO_ENTER_LIBRARY' | 'COMPLETED';
  schoolIntroStarted: boolean;
  teacherMet: boolean;
  dialogueCompleted: boolean;
  schoolIntroCompleted: boolean;
  libraryUnlocked: boolean;
  lastValidPosition: { x: number; y: number };
  lastVisitedRoute: string;
  updatedAt: string | null;
}

const VALID_MISSION_STATUSES = new Set([
  'NOT_STARTED',
  'IN_PROGRESS',
  'READY_TO_ENTER_LIBRARY',
  'COMPLETED',
]);

const ALLOWED_SCHOOL_ROUTES = new Set(['/student/school', '/student/library', '/student/character']);

function clampCoord(val: unknown, fallback: number, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Number(Math.max(min, Math.min(max, num)).toFixed(2));
}

export function serializeSchoolProgressRow(
  row: DbSchoolProgressRow | undefined,
  lastVisitedRoute: string | null,
): SerializedSchoolProgress {
  if (!row) {
    return {
      activeSceneId: 'SC-04',
      currentMissionId: 'INTRO-SCHOOL-001',
      missionStatus: 'NOT_STARTED',
      schoolIntroStarted: false,
      teacherMet: false,
      dialogueCompleted: false,
      schoolIntroCompleted: false,
      libraryUnlocked: false,
      lastValidPosition: { x: 31.0, y: 86.5 },
      lastVisitedRoute: lastVisitedRoute || '/student/school',
      updatedAt: null,
    };
  }

  return {
    activeSceneId: row.active_scene_id,
    currentMissionId: row.current_mission_id,
    missionStatus: row.mission_status,
    schoolIntroStarted: Boolean(row.school_intro_started),
    teacherMet: Boolean(row.teacher_met),
    dialogueCompleted: Boolean(row.dialogue_completed),
    schoolIntroCompleted: Boolean(row.school_intro_completed),
    libraryUnlocked: Boolean(row.library_unlocked),
    lastValidPosition: {
      x: Number(row.last_valid_x),
      y: Number(row.last_valid_y),
    },
    lastVisitedRoute: lastVisitedRoute || '/student/school',
    updatedAt: row.updated_at,
  };
}

export function getStudentSchoolProgress(
  db: DatabaseSync,
  userId: string,
): SerializedSchoolProgress {
  const row = db
    .prepare(`SELECT * FROM school_progress WHERE user_id = ?`)
    .get(userId) as DbSchoolProgressRow | undefined;
  const userRow = db
    .prepare(`SELECT last_visited_route FROM users WHERE id = ?`)
    .get(userId) as { last_visited_route: string | null } | undefined;

  return serializeSchoolProgressRow(row, userRow?.last_visited_route ?? null);
}

/**
 * Phase 05 FPT School Huế Progress Router (`/api/school/*`).
 * Strictly enforces STUDENT RBAC, validates coordinates & milestone transitions,
 * and NEVER issues passports or heritage stamps (strict Phase 05 boundary).
 */
export function createSchoolRouter(db: DatabaseSync): Router {
  const router = Router();

  const requireActiveStudent = (req: SchoolAuthedRequest, res: Response, next: NextFunction) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({
        ok: false,
        code: auth.code,
        message: auth.message,
      });
      return;
    }

    if (auth.context.user.role !== 'STUDENT' || auth.context.user.account_status !== 'ACTIVE') {
      res.status(403).json({
        ok: false,
        code: 'STUDENT_ROLE_REQUIRED',
        message: 'Chỉ tài khoản Học sinh đang hoạt động mới có thể truy cập tiến độ phân cảnh trường học.',
      });
      return;
    }

    req.studentContext = auth.context;
    next();
  };

  router.use(requireActiveStudent);

  router.get('/progress', (req: SchoolAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;
    const progress = getStudentSchoolProgress(db, user.id);
    res.json({ ok: true, progress });
  });

  router.post('/progress', (req: SchoolAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const existing = db
      .prepare(`SELECT * FROM school_progress WHERE user_id = ?`)
      .get(user.id) as DbSchoolProgressRow | undefined;

    // Monotonic milestone flags (once achieved, never accidentally downgraded)
    const schoolIntroStarted =
      Boolean(existing?.school_intro_started) || Boolean(body.schoolIntroStarted) ? 1 : 0;
    const teacherMet = Boolean(existing?.teacher_met) || Boolean(body.teacherMet) ? 1 : 0;
    const dialogueCompleted =
      Boolean(existing?.dialogue_completed) || Boolean(body.dialogueCompleted) ? 1 : 0;

    // Library can only be unlocked once teacher dialogue has been completed
    const libraryUnlocked =
      dialogueCompleted && (Boolean(existing?.library_unlocked) || Boolean(body.libraryUnlocked))
        ? 1
        : 0;
    const schoolIntroCompleted =
      libraryUnlocked &&
      (Boolean(existing?.school_intro_completed) || Boolean(body.schoolIntroCompleted))
        ? 1
        : 0;

    // Derive authoritative server-side mission status
    let missionStatus: DbSchoolProgressRow['mission_status'] = 'NOT_STARTED';
    if (schoolIntroCompleted && libraryUnlocked) {
      missionStatus = 'COMPLETED';
    } else if (dialogueCompleted && libraryUnlocked) {
      missionStatus = 'READY_TO_ENTER_LIBRARY';
    } else if (schoolIntroStarted || teacherMet) {
      missionStatus = 'IN_PROGRESS';
    } else if (
      typeof body.missionStatus === 'string' &&
      VALID_MISSION_STATUSES.has(body.missionStatus)
    ) {
      missionStatus = body.missionStatus as DbSchoolProgressRow['mission_status'];
    }

    const posObj =
      body.lastValidPosition && typeof body.lastValidPosition === 'object'
        ? (body.lastValidPosition as Record<string, unknown>)
        : null;

    const lastValidX = clampCoord(posObj?.x, existing?.last_valid_x ?? 31.0, 20.0, 94.0);
    const lastValidY = clampCoord(posObj?.y, existing?.last_valid_y ?? 86.5, 62.0, 96.5);

    const activeSceneId =
      typeof body.activeSceneId === 'string' && body.activeSceneId.trim().length > 0
        ? body.activeSceneId.trim().slice(0, 32)
        : existing?.active_scene_id ?? 'SC-04';
    const currentMissionId = 'INTRO-SCHOOL-001';

    const requestedRoute =
      typeof body.lastVisitedRoute === 'string' && ALLOWED_SCHOOL_ROUTES.has(body.lastVisitedRoute)
        ? body.lastVisitedRoute
        : '/student/school';

    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `INSERT INTO school_progress (
           user_id, active_scene_id, current_mission_id, mission_status,
           school_intro_started, teacher_met, dialogue_completed,
           school_intro_completed, library_unlocked, last_valid_x, last_valid_y, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           active_scene_id = excluded.active_scene_id,
           current_mission_id = excluded.current_mission_id,
           mission_status = excluded.mission_status,
           school_intro_started = excluded.school_intro_started,
           teacher_met = excluded.teacher_met,
           dialogue_completed = excluded.dialogue_completed,
           school_intro_completed = excluded.school_intro_completed,
           library_unlocked = excluded.library_unlocked,
           last_valid_x = excluded.last_valid_x,
           last_valid_y = excluded.last_valid_y,
           updated_at = excluded.updated_at`,
      ).run(
        user.id,
        activeSceneId,
        currentMissionId,
        missionStatus,
        schoolIntroStarted,
        teacherMet,
        dialogueCompleted,
        schoolIntroCompleted,
        libraryUnlocked,
        lastValidX,
        lastValidY,
        now,
      );

      // Update user summary columns (STRICTLY never touch passport_received in Phase 05!)
      db.prepare(
        `UPDATE users
         SET school_intro_completed = ?, last_visited_route = ?, updated_at = ?
         WHERE id = ?`,
      ).run(schoolIntroCompleted, requestedRoute, now, user.id);

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const progress = getStudentSchoolProgress(db, user.id);
    res.json({
      ok: true,
      message: 'Đã lưu tiến độ phân cảnh FPT School Huế.',
      progress,
    });
  });

  return router;
}
