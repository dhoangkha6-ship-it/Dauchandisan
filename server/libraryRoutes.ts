import { Router, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import type { DbLibraryProgressRow, DbPassportRow } from './db.ts';

interface LibraryAuthedRequest extends Request {
  studentContext?: AuthContext;
}

export interface SerializedLibraryProgress {
  activeSceneId: string;
  currentMissionId: string;
  missionStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'PASSPORT_ISSUED' | 'COMPLETED';
  libraryIntroStarted: boolean;
  librarianMet: boolean;
  dialogueCompleted: boolean;
  passportReceived: boolean;
  rulesReviewed: boolean;
  libraryIntroCompleted: boolean;
  worldMapUnlocked: boolean;
  lastValidPosition: { x: number; y: number };
  lastVisitedRoute: string;
  updatedAt: string | null;
}

const ALLOWED_LIBRARY_ROUTES = new Set([
  '/student/library',
  '/student/passport',
  '/student/world-map',
  '/student/school',
]);

function clampCoord(val: unknown, fallback: number, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Number(Math.max(min, Math.min(max, num)).toFixed(2));
}

export function serializeLibraryProgressRow(
  row: DbLibraryProgressRow | undefined,
  hasPassportRow: boolean,
  lastVisitedRoute: string | null,
): SerializedLibraryProgress {
  if (!row) {
    return {
      activeSceneId: 'SC-05',
      currentMissionId: 'INTRO-LIBRARY-001',
      missionStatus: hasPassportRow ? 'PASSPORT_ISSUED' : 'NOT_STARTED',
      libraryIntroStarted: hasPassportRow,
      librarianMet: hasPassportRow,
      dialogueCompleted: false,
      passportReceived: hasPassportRow,
      rulesReviewed: false,
      libraryIntroCompleted: false,
      worldMapUnlocked: false,
      lastValidPosition: { x: 30.0, y: 88.0 },
      lastVisitedRoute: lastVisitedRoute || '/student/library',
      updatedAt: null,
    };
  }

  const passportReceived = Boolean(hasPassportRow);
  const libraryIntroCompleted = Boolean(passportReceived && row.library_intro_completed);
  const worldMapUnlocked = Boolean(passportReceived && libraryIntroCompleted && row.world_map_unlocked);

  return {
    activeSceneId: row.active_scene_id,
    currentMissionId: row.current_mission_id,
    missionStatus: row.mission_status,
    libraryIntroStarted: Boolean(row.library_intro_started),
    librarianMet: Boolean(row.librarian_met),
    dialogueCompleted: Boolean(row.dialogue_completed),
    passportReceived,
    rulesReviewed: Boolean(row.rules_reviewed),
    libraryIntroCompleted,
    worldMapUnlocked,
    lastValidPosition: {
      x: Number(row.last_valid_x),
      y: Number(row.last_valid_y),
    },
    lastVisitedRoute: lastVisitedRoute || '/student/library',
    updatedAt: row.updated_at,
  };
}

export function getStudentLibraryProgress(
  db: DatabaseSync,
  userId: string,
): SerializedLibraryProgress {
  const row = db
    .prepare(`SELECT * FROM library_progress WHERE user_id = ?`)
    .get(userId) as DbLibraryProgressRow | undefined;
  const passportRow = db
    .prepare(`SELECT passport_id FROM passports WHERE user_id = ?`)
    .get(userId) as Pick<DbPassportRow, 'passport_id'> | undefined;
  const userRow = db
    .prepare(`SELECT last_visited_route FROM users WHERE id = ?`)
    .get(userId) as { last_visited_route: string | null } | undefined;

  return serializeLibraryProgressRow(row, Boolean(passportRow), userRow?.last_visited_route ?? null);
}

/**
 * Phase 06 Library Progress Router (`/api/library/*`).
 * Strictly enforces STUDENT ACTIVE RBAC, monotonic milestone tracking,
 * server-verified passport check before unlocking World Map, and safe route updates.
 */
export function createLibraryRouter(db: DatabaseSync): Router {
  const router = Router();

  const requireActiveStudent = (req: LibraryAuthedRequest, res: Response, next: NextFunction) => {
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
        message: 'Chỉ tài khoản Học sinh đang hoạt động mới có thể truy cập tiến độ phân cảnh thư viện.',
      });
      return;
    }

    req.studentContext = auth.context;
    next();
  };

  router.use(requireActiveStudent);

  router.get('/progress', (req: LibraryAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;
    const progress = getStudentLibraryProgress(db, user.id);
    res.json({
      ok: true,
      progress,
    });
  });

  router.post('/progress', (req: LibraryAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;

    const existing = db
      .prepare(`SELECT * FROM library_progress WHERE user_id = ?`)
      .get(user.id) as DbLibraryProgressRow | undefined;

    const passportRow = db
      .prepare(`SELECT passport_id FROM passports WHERE user_id = ?`)
      .get(user.id) as Pick<DbPassportRow, 'passport_id'> | undefined;

    const hasPassport = Boolean(passportRow);

    // Monotonic flags — never downgrade completed milestones
    const libraryIntroStarted =
      Boolean(existing?.library_intro_started) || Boolean(body.libraryIntroStarted) ? 1 : 0;
    const librarianMet =
      Boolean(existing?.librarian_met) || Boolean(body.librarianMet) ? 1 : 0;
    const dialogueCompleted =
      Boolean(existing?.dialogue_completed) || Boolean(body.dialogueCompleted) ? 1 : 0;
    const rulesReviewed =
      Boolean(existing?.rules_reviewed) || Boolean(body.rulesReviewed) ? 1 : 0;

    // Authoritative server check: passportReceived ONLY true if passport exists in passports table
    const passportReceived = hasPassport ? 1 : 0;

    // Authoritative server check: libraryIntroCompleted & worldMapUnlocked require real passport
    const libraryIntroCompleted =
      passportReceived &&
      (Boolean(existing?.library_intro_completed) || Boolean(body.libraryIntroCompleted))
        ? 1
        : 0;
    const worldMapUnlocked =
      passportReceived &&
      libraryIntroCompleted &&
      (Boolean(existing?.world_map_unlocked) || Boolean(body.worldMapUnlocked))
        ? 1
        : 0;

    let missionStatus: DbLibraryProgressRow['mission_status'] = 'NOT_STARTED';
    if (libraryIntroCompleted && worldMapUnlocked) {
      missionStatus = 'COMPLETED';
    } else if (passportReceived) {
      missionStatus = 'PASSPORT_ISSUED';
    } else if (libraryIntroStarted || librarianMet || dialogueCompleted) {
      missionStatus = 'IN_PROGRESS';
    }

    const posObj =
      body.lastValidPosition && typeof body.lastValidPosition === 'object'
        ? (body.lastValidPosition as Record<string, unknown>)
        : null;

    const lastValidX = clampCoord(posObj?.x, existing?.last_valid_x ?? 24.0, 12.0, 88.0);
    const lastValidY = clampCoord(posObj?.y, existing?.last_valid_y ?? 82.0, 56.0, 93.5);

    const activeSceneId =
      typeof body.activeSceneId === 'string' && body.activeSceneId.trim().length > 0
        ? body.activeSceneId.trim().slice(0, 32)
        : existing?.active_scene_id ?? 'SC-05';

    const requestedRoute =
      typeof body.lastVisitedRoute === 'string' && ALLOWED_LIBRARY_ROUTES.has(body.lastVisitedRoute)
        ? body.lastVisitedRoute
        : '/student/library';

    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `INSERT INTO library_progress (
           user_id, active_scene_id, current_mission_id, mission_status,
           library_intro_started, librarian_met, dialogue_completed,
           passport_received, rules_reviewed, library_intro_completed,
           world_map_unlocked, last_valid_x, last_valid_y, updated_at
         ) VALUES (?, ?, 'INTRO-LIBRARY-001', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           active_scene_id = excluded.active_scene_id,
           mission_status = excluded.mission_status,
           library_intro_started = excluded.library_intro_started,
           librarian_met = excluded.librarian_met,
           dialogue_completed = excluded.dialogue_completed,
           passport_received = excluded.passport_received,
           rules_reviewed = excluded.rules_reviewed,
           library_intro_completed = excluded.library_intro_completed,
           world_map_unlocked = excluded.world_map_unlocked,
           last_valid_x = excluded.last_valid_x,
           last_valid_y = excluded.last_valid_y,
           updated_at = excluded.updated_at`,
      ).run(
        user.id,
        activeSceneId,
        missionStatus,
        libraryIntroStarted,
        librarianMet,
        dialogueCompleted,
        passportReceived,
        rulesReviewed,
        libraryIntroCompleted,
        worldMapUnlocked,
        lastValidX,
        lastValidY,
        now,
      );

      db.prepare(
        `UPDATE users
         SET passport_received = ?, last_visited_route = ?, updated_at = ?
         WHERE id = ?`,
      ).run(passportReceived, requestedRoute, now, user.id);

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const progress = getStudentLibraryProgress(db, user.id);
    res.json({
      ok: true,
      message: 'Đã lưu tiến độ phân cảnh Thư viện.',
      progress,
    });
  });

  return router;
}
