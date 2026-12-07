import { Router, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';

export interface DbHueMapProgressRow {
  user_id: string;
  current_station_id: string | null;
  visited_stations_json: string;
  in_progress_stations_json: string;
  camera_state_json: string | null;
  intro_seen: number;
  last_activity_at: string;
  updated_at: string;
}

export interface SerializedHueCameraState {
  targetX: number;
  targetZ: number;
  distance: number;
  polarAngle: number;
  azimuthAngle: number;
}

export interface SerializedHueMapProgress {
  userId: string;
  passportId: string | null;
  passportIssued: boolean;
  currentStationId: string | null;
  visitedStations: string[];
  inProgressStations: string[];
  /** Strictly derived from authoritative server stamp/heritage completion records — NEVER client-writable */
  completedStations: string[];
  earnedStamps: string[];
  introSeen: boolean;
  mapCameraState: SerializedHueCameraState | null;
  lastActivityAt: string | null;
  storageBackend: 'SQLITE_SERVER';
}

export interface TeacherHueProgressSnapshot {
  userId: string;
  journeyStarted: boolean;
  visitedCount: number;
  inProgressCount: number;
  completedCount: number;
  earnedStampsCount: number;
  totalStations: number;
  lastActivityAt: string | null;
}

interface HueMapAuthedRequest extends Request {
  studentContext?: AuthContext;
}

const VALID_STATION_IDS = new Set([
  'HUE-01',
  'HUE-02',
  'HUE-03',
  'HUE-04',
  'HUE-05',
  'HUE-06',
  'HUE-07',
  'HUE-08',
]);

function safeParseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter(
          (item): item is string => typeof item === 'string' && VALID_STATION_IDS.has(item),
        ),
      ),
    );
  } catch {
    return [];
  }
}

function sanitizeCameraState(raw: unknown): SerializedHueCameraState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const targetX = Number(obj.targetX);
  const targetZ = Number(obj.targetZ);
  const distance = Number(obj.distance);
  const polarAngle = Number(obj.polarAngle);
  const azimuthAngle = Number(obj.azimuthAngle);

  if (
    !Number.isFinite(targetX) ||
    !Number.isFinite(targetZ) ||
    !Number.isFinite(distance) ||
    !Number.isFinite(polarAngle) ||
    !Number.isFinite(azimuthAngle)
  ) {
    return null;
  }

  return {
    targetX: Number(Math.max(-38, Math.min(38, targetX)).toFixed(2)),
    targetZ: Number(Math.max(-26, Math.min(28, targetZ)).toFixed(2)),
    distance: Number(Math.max(16, Math.min(78, distance)).toFixed(2)),
    polarAngle: Number(Math.max(0.42, Math.min(1.18, polarAngle)).toFixed(3)),
    azimuthAngle: Number(Math.max(-0.95, Math.min(0.95, azimuthAngle)).toFixed(3)),
  };
}

function safeParseCameraState(raw: string | null | undefined): SerializedHueCameraState | null {
  if (!raw) return null;
  try {
    return sanitizeCameraState(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * Reads authoritative Hue World Map progress synchronized with the student's real
 * SQLite `passports` and `user_stamps` records.
 */
export function getStudentHueMapProgress(
  db: DatabaseSync,
  userId: string,
): SerializedHueMapProgress {
  const row = db
    .prepare(`SELECT * FROM hue_map_progress WHERE user_id = ?`)
    .get(userId) as DbHueMapProgressRow | undefined;

  const passportRow = db
    .prepare(`SELECT passport_id, status FROM passports WHERE user_id = ?`)
    .get(userId) as { passport_id: string; status: string } | undefined;

  const stampRows = db
    .prepare(`SELECT stamp_id, heritage_id FROM user_stamps WHERE user_id = ? ORDER BY awarded_at ASC`)
    .all(userId) as { stamp_id: string; heritage_id: string }[];

  const earnedStamps = stampRows.map((s) => s.stamp_id);
  const completedStations = Array.from(
    new Set(
      stampRows
        .map((s) => s.heritage_id)
        .filter((id) => VALID_STATION_IDS.has(id)),
    ),
  );

  const visitedStations = safeParseStringArray(row?.visited_stations_json);
  const rawInProgress = safeParseStringArray(row?.in_progress_stations_json);
  // A completed station is never simultaneously listed as in-progress
  const inProgressStations = rawInProgress.filter((id) => !completedStations.includes(id));

  return {
    userId,
    passportId: passportRow?.passport_id ?? null,
    passportIssued: passportRow?.status === 'ISSUED',
    currentStationId:
      row?.current_station_id && VALID_STATION_IDS.has(row.current_station_id)
        ? row.current_station_id
        : null,
    visitedStations,
    inProgressStations,
    completedStations,
    earnedStamps,
    introSeen: Boolean(row?.intro_seen),
    mapCameraState: safeParseCameraState(row?.camera_state_json),
    lastActivityAt: row?.last_activity_at ?? null,
    storageBackend: 'SQLITE_SERVER',
  };
}

/**
 * Read-only summary helper for Teacher Dashboard integration (Phase 08 §25).
 * Returns ONLY real database metrics — never fabricated demo numbers.
 */
export function getTeacherHueProgressSnapshot(
  db: DatabaseSync,
  userId: string,
): TeacherHueProgressSnapshot {
  const progress = getStudentHueMapProgress(db, userId);
  return {
    userId,
    journeyStarted:
      progress.introSeen ||
      progress.visitedStations.length > 0 ||
      progress.inProgressStations.length > 0 ||
      progress.completedStations.length > 0,
    visitedCount: progress.visitedStations.length,
    inProgressCount: progress.inProgressStations.length,
    completedCount: progress.completedStations.length,
    earnedStampsCount: progress.earnedStamps.length,
    totalStations: 8,
    lastActivityAt: progress.lastActivityAt,
  };
}

/**
 * Phase 08 Huế World Map Progress Router (`/api/maps/hue/*`).
 *
 * Security invariants:
 * - Requires active authenticated STUDENT session (owner = verified `user.id`).
 * - Parameterized SQLite queries only.
 * - STRICTLY NEVER awards passport stamps or marks stations completed on visit/selection!
 */
export function createHueMapRouter(db: DatabaseSync): Router {
  const router = Router();

  const requireActiveStudent = (req: HueMapAuthedRequest, res: Response, next: NextFunction) => {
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
        message: 'Chỉ tài khoản Học sinh đang hoạt động mới có thể truy cập tiến trình bản đồ Huế.',
      });
      return;
    }

    req.studentContext = auth.context;
    next();
  };

  router.use(requireActiveStudent);

  router.get('/progress', (req: HueMapAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;
    const progress = getStudentHueMapProgress(db, user.id);
    res.json({ ok: true, progress });
  });

  router.put('/progress', (req: HueMapAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;
    const body = (req.body ?? {}) as Record<string, unknown>;

    // Enforce Passport Access Guard (§26): only students with an issued passport can mutate Hue exploration state
    const passportRow = db
      .prepare(`SELECT passport_id, status FROM passports WHERE user_id = ?`)
      .get(user.id) as { passport_id: string; status: string } | undefined;

    if (!passportRow || passportRow.status !== 'ISSUED') {
      res.status(403).json({
        ok: false,
        code: 'PASSPORT_REQUIRED',
        message: 'Bạn cần nhận Hộ chiếu Di sản tại Thư viện trước khi lưu tiến trình bản đồ Huế.',
      });
      return;
    }

    const existing = db
      .prepare(`SELECT * FROM hue_map_progress WHERE user_id = ?`)
      .get(user.id) as DbHueMapProgressRow | undefined;

    const existingVisited = safeParseStringArray(existing?.visited_stations_json);
    const existingInProgress = safeParseStringArray(existing?.in_progress_stations_json);

    let currentStationId = existing?.current_station_id ?? null;
    if (body.currentStationId === null) {
      currentStationId = null;
    } else if (typeof body.currentStationId === 'string') {
      if (!VALID_STATION_IDS.has(body.currentStationId)) {
        res.status(400).json({
          ok: false,
          code: 'INVALID_STATION_ID',
          message: 'Mã trạm di sản không hợp lệ (chỉ chấp nhận HUE-01 đến HUE-08).',
        });
        return;
      }
      currentStationId = body.currentStationId;
    }

    // Monotonically merge visited stations (never lose a station once explored)
    const visitedSet = new Set<string>(existingVisited);
    if (typeof body.visitStationId === 'string' && VALID_STATION_IDS.has(body.visitStationId)) {
      visitedSet.add(body.visitStationId);
    }
    if (Array.isArray(body.visitedStations)) {
      for (const item of body.visitedStations) {
        if (typeof item === 'string' && VALID_STATION_IDS.has(item)) {
          visitedSet.add(item);
        }
      }
    }

    const inProgressSet = new Set<string>(existingInProgress);
    if (
      typeof body.markInProgressStationId === 'string' &&
      VALID_STATION_IDS.has(body.markInProgressStationId)
    ) {
      inProgressSet.add(body.markInProgressStationId);
      visitedSet.add(body.markInProgressStationId);
    }

    const introSeen = Boolean(existing?.intro_seen) || Boolean(body.introSeen) ? 1 : 0;
    const nextCamera =
      body.mapCameraState !== undefined
        ? sanitizeCameraState(body.mapCameraState)
        : safeParseCameraState(existing?.camera_state_json);

    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO hue_map_progress (
         user_id, current_station_id, visited_stations_json, in_progress_stations_json,
         camera_state_json, intro_seen, last_activity_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         current_station_id = excluded.current_station_id,
         visited_stations_json = excluded.visited_stations_json,
         in_progress_stations_json = excluded.in_progress_stations_json,
         camera_state_json = excluded.camera_state_json,
         intro_seen = excluded.intro_seen,
         last_activity_at = excluded.last_activity_at,
         updated_at = excluded.updated_at`,
    ).run(
      user.id,
      currentStationId,
      JSON.stringify(Array.from(visitedSet)),
      JSON.stringify(Array.from(inProgressSet)),
      nextCamera ? JSON.stringify(nextCamera) : null,
      introSeen,
      now,
      now,
    );

    db.prepare(
      `UPDATE users SET last_visited_route = '/student/map/hue', updated_at = ? WHERE id = ?`,
    ).run(now, user.id);

    const progress = getStudentHueMapProgress(db, user.id);
    res.json({
      ok: true,
      progress,
    });
  });

  return router;
}
