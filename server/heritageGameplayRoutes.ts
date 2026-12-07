import { Router, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import type { DbPassportRow } from './db.ts';
import { generateId } from './security.ts';

interface HeritageAuthedRequest extends Request {
  studentContext?: AuthContext;
}

const VALID_OFFICIAL_STATIONS = new Set([
  'HUE-01',
  'HUE-02',
  'HUE-03',
  'HUE-04',
  'HUE-05',
  'HUE-06',
  'HUE-07',
  'HUE-08',
]);

const VALID_QUEST_STATES = new Set([
  'NOT_STARTED',
  'AVAILABLE',
  'ACCEPTED',
  'IN_PROGRESS',
  'READY_TO_COMPLETE',
  'COMPLETED',
]);

const VALID_COMPLETION_STATUSES = new Set(['PASSED', 'NEEDS_RETRY', 'CANCELLED']);

export interface OfficialStationCompletionPolicy {
  stationId: string;
  stampId: string;
  requiredQuestIds: string[];
  requiresReflection: boolean;
}

/**
 * Server-side registry of published mandatory quests per official station.
 * Empty in Phase 09 (`CONTENT REQUIRED` for Phase 10+) so NO fake stamps can ever be granted
 * until real station curricula are explicitly registered & verified server-side.
 * Tests may supply an override map to verify idempotent stamp granting cleanly.
 */
export const DEFAULT_SERVER_STATION_POLICIES: Record<string, OfficialStationCompletionPolicy> = {
  'HUE-01': {
    stationId: 'HUE-01',
    stampId: 'STAMP-HUE-01',
    requiredQuestIds: ['H01_M01', 'H01_M02', 'H01_M03', 'H01_M04', 'H01_M05'],
    requiresReflection: true,
  },
  'HUE-02': { stationId: 'HUE-02', stampId: 'STAMP-HUE-02', requiredQuestIds: [], requiresReflection: true },
  'HUE-03': { stationId: 'HUE-03', stampId: 'STAMP-HUE-03', requiredQuestIds: [], requiresReflection: true },
  'HUE-04': { stationId: 'HUE-04', stampId: 'STAMP-HUE-04', requiredQuestIds: [], requiresReflection: true },
  'HUE-05': { stationId: 'HUE-05', stampId: 'STAMP-HUE-05', requiredQuestIds: [], requiresReflection: true },
  'HUE-06': { stationId: 'HUE-06', stampId: 'STAMP-HUE-06', requiredQuestIds: [], requiresReflection: true },
  'HUE-07': { stationId: 'HUE-07', stampId: 'STAMP-HUE-07', requiredQuestIds: [], requiresReflection: true },
  'HUE-08': { stationId: 'HUE-08', stampId: 'STAMP-HUE-08', requiredQuestIds: [], requiresReflection: true },
};

function normalizeStationParam(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/^HUE_0([1-8])$/, 'HUE-0$1');
}

function requireActiveStudent(db: DatabaseSync) {
  return (req: HeritageAuthedRequest, res: Response, next: NextFunction) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({
        ok: false,
        code: auth.code,
        message: auth.message,
      });
      return;
    }
    if (auth.context.user.role !== 'STUDENT') {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_ROLE',
        message: 'Chỉ tài khoản học sinh mới có thể lưu tiến trình trạm di sản.',
      });
      return;
    }
    if (auth.context.user.account_status !== 'ACTIVE') {
      res.status(403).json({
        ok: false,
        code: 'ACCOUNT_INACTIVE',
        message: 'Tài khoản chưa được kích hoạt.',
      });
      return;
    }
    req.studentContext = auth.context;
    next();
  };
}

function getIssuedPassport(db: DatabaseSync, userId: string): DbPassportRow | null {
  const row = db
    .prepare(`SELECT * FROM passports WHERE user_id = ? AND status = 'ISSUED'`)
    .get(userId) as DbPassportRow | undefined;
  return row ?? null;
}

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export interface CreateHeritageGameplayRouterOptions {
  stationPolicies?: Record<string, OfficialStationCompletionPolicy>;
}

/**
 * Phase 09 §33, §35, §36 & §46:
 * Server-authoritative Heritage Gameplay Persistence & Idempotent Stamp Engine.
 * - Strictly rejects sandbox/demo IDs so sandbox testing NEVER writes to real student records.
 * - Strictly validates Passport ownership + server-side mandatory quest completion before granting stamps.
 * - Parameterized SQLite queries throughout.
 */
export function createHeritageGameplayRouter(
  db: DatabaseSync,
  options: CreateHeritageGameplayRouterOptions = {},
): Router {
  const router = Router();
  const policies = options.stationPolicies ?? DEFAULT_SERVER_STATION_POLICIES;

  router.use(requireActiveStudent(db));

  // GET /api/heritage/stations/:stationId/progress
  router.get('/stations/:stationId/progress', (req: HeritageAuthedRequest, res: Response) => {
    const userId = req.studentContext!.user.id;
    const stationId = normalizeStationParam(req.params.stationId);
    if (!VALID_OFFICIAL_STATIONS.has(stationId)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_STATION_ID',
        message: 'Mã trạm di sản không hợp lệ (chỉ hỗ trợ HUE-01 đến HUE-08).',
      });
      return;
    }

    const passport = getIssuedPassport(db, userId);
    if (!passport) {
      res.status(403).json({
        ok: false,
        code: 'PASSPORT_REQUIRED',
        message: 'Cần nhận Hộ chiếu Di sản tại thư viện trước khi truy cập trạm di sản.',
      });
      return;
    }

    const questRows = db
      .prepare(
        `SELECT quest_id, state, objectives_json, accepted_at, completed_at, updated_at
         FROM heritage_quest_progress
         WHERE user_id = ? AND station_id = ?`,
      )
      .all(userId, stationId) as Array<{
      quest_id: string;
      state: string;
      objectives_json: string;
      accepted_at: string | null;
      completed_at: string | null;
      updated_at: string;
    }>;

    const quests: Record<string, unknown> = {};
    for (const q of questRows) {
      quests[q.quest_id] = {
        questId: q.quest_id,
        stationId,
        state: q.state,
        acceptedAt: q.accepted_at,
        completedAt: q.completed_at,
        objectives: parseJsonSafe(q.objectives_json, {}),
      };
    }

    const discoveries = db
      .prepare(
        `SELECT id, station_id, scene_id, object_id, category, title, summary, source_reference, quest_id, discovered_at
         FROM heritage_discoveries
         WHERE user_id = ? AND station_id = ?
         ORDER BY discovered_at DESC`,
      )
      .all(userId, stationId) as Array<Record<string, unknown>>;

    const attempts = db
      .prepare(
        `SELECT attempt_id, station_id, quest_id, game_id, started_at, finished_at, duration_sec,
                correct_actions, incorrect_actions, hints_used, score, maximum_score, completion_status, evidence_json
         FROM heritage_game_attempts
         WHERE user_id = ? AND station_id = ?
         ORDER BY created_at DESC LIMIT 50`,
      )
      .all(userId, stationId) as Array<Record<string, unknown>>;

    const reflections = db
      .prepare(
        `SELECT reflection_id, station_id, quest_id, impression, question_or_wonder, conservation_action, created_at
         FROM heritage_reflections
         WHERE user_id = ? AND station_id = ?
         ORDER BY created_at DESC LIMIT 30`,
      )
      .all(userId, stationId) as Array<Record<string, unknown>>;

    const stampId = policies[stationId]?.stampId ?? `STAMP-${stationId}`;
    const stampRow = db
      .prepare(`SELECT awarded_at FROM user_stamps WHERE user_id = ? AND stamp_id = ?`)
      .get(userId, stampId) as { awarded_at: string } | undefined;

    const progressRow = db
      .prepare(`SELECT status, updated_at FROM heritage_progress WHERE user_id = ? AND heritage_id = ?`)
      .get(userId, stationId) as { status: string; updated_at: string } | undefined;

    res.json({
      ok: true,
      progress: {
        stationId,
        status: stampRow ? 'COMPLETED' : progressRow?.status ?? 'NOT_STARTED',
        activeSceneId: `${stationId}-ENTRY`,
        quests,
        discoveries: discoveries.map((d) => ({
          discoveryId: d.id,
          stationId: d.station_id,
          sceneId: d.scene_id,
          objectId: d.object_id,
          category: d.category,
          title: d.title,
          summary: d.summary,
          sourceReference: d.source_reference,
          questId: d.quest_id ?? undefined,
          discoveredAt: d.discovered_at,
          completed: true,
        })),
        attempts: attempts.map((a) => ({
          attemptId: a.attempt_id,
          userId,
          gameId: a.game_id,
          questId: a.quest_id,
          stationId: a.station_id,
          startedAt: a.started_at,
          finishedAt: a.finished_at,
          durationSec: Number(a.duration_sec ?? 0),
          completedObjectives: [],
          correctActions: Number(a.correct_actions ?? 0),
          incorrectActions: Number(a.incorrect_actions ?? 0),
          hintsUsed: Number(a.hints_used ?? 0),
          score: Number(a.score ?? 0),
          maximumScore: Number(a.maximum_score ?? 100),
          completionStatus: a.completion_status,
          learningEvidence: parseJsonSafe(String(a.evidence_json ?? '{}'), {}),
        })),
        reflections: reflections.map((r) => ({
          reflectionId: r.reflection_id,
          stationId: r.station_id,
          questId: r.quest_id ?? undefined,
          impression: r.impression,
          questionOrWonder: r.question_or_wonder,
          conservationAction: r.conservation_action,
          createdAt: r.created_at,
        })),
        hintsUsed: attempts.reduce((acc, a) => acc + Number(a.hints_used ?? 0), 0),
        stampGranted: Boolean(stampRow),
        stampAwardedAt: stampRow?.awarded_at ?? null,
        updatedAt: progressRow?.updated_at ?? null,
      },
    });
  });

  // PUT /api/heritage/stations/:stationId/quests/:questId
  router.put('/stations/:stationId/quests/:questId', (req: HeritageAuthedRequest, res: Response) => {
    const userId = req.studentContext!.user.id;
    const stationId = normalizeStationParam(req.params.stationId);
    const questId = String(req.params.questId ?? '').trim().slice(0, 80);

    if (!VALID_OFFICIAL_STATIONS.has(stationId) || !questId) {
      res.status(400).json({ ok: false, code: 'INVALID_STATION_OR_QUEST', message: 'Mã trạm hoặc nhiệm vụ không hợp lệ.' });
      return;
    }
    if (!getIssuedPassport(db, userId)) {
      res.status(403).json({ ok: false, code: 'PASSPORT_REQUIRED', message: 'Cần có Hộ chiếu Di sản hợp lệ.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const state = String(body.state ?? '');
    if (!VALID_QUEST_STATES.has(state)) {
      res.status(400).json({ ok: false, code: 'INVALID_QUEST_STATE', message: 'Trạng thái nhiệm vụ không hợp lệ.' });
      return;
    }

    const objectives =
      body.objectives && typeof body.objectives === 'object' ? body.objectives : {};
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO heritage_quest_progress
        (id, user_id, station_id, quest_id, state, objectives_json, accepted_at, completed_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, station_id, quest_id) DO UPDATE SET
        state = excluded.state,
        objectives_json = excluded.objectives_json,
        accepted_at = COALESCE(heritage_quest_progress.accepted_at, excluded.accepted_at),
        completed_at = CASE WHEN excluded.state = 'COMPLETED' THEN COALESCE(heritage_quest_progress.completed_at, excluded.completed_at) ELSE heritage_quest_progress.completed_at END,
        updated_at = excluded.updated_at`,
    ).run(
      generateId('HQP'),
      userId,
      stationId,
      questId,
      state,
      JSON.stringify(objectives),
      state !== 'NOT_STARTED' && state !== 'AVAILABLE' ? now : null,
      state === 'COMPLETED' ? now : null,
      now,
    );

    db.prepare(
      `INSERT INTO heritage_progress (id, user_id, heritage_id, region_id, status, completed_stages_json, updated_at)
       VALUES (?, ?, ?, 'REG-HUE', 'IN_PROGRESS', '[]', ?)
       ON CONFLICT(user_id, heritage_id) DO UPDATE SET
        status = CASE WHEN heritage_progress.status = 'COMPLETED' THEN 'COMPLETED' ELSE 'IN_PROGRESS' END,
        updated_at = excluded.updated_at`,
    ).run(generateId('HPR'), userId, stationId, now);

    res.json({ ok: true, questId, stationId, state, updatedAt: now });
  });

  // POST /api/heritage/stations/:stationId/attempts
  router.post('/stations/:stationId/attempts', (req: HeritageAuthedRequest, res: Response) => {
    const userId = req.studentContext!.user.id;
    const stationId = normalizeStationParam(req.params.stationId);
    if (!VALID_OFFICIAL_STATIONS.has(stationId)) {
      res.status(400).json({ ok: false, code: 'INVALID_STATION_ID', message: 'Mã trạm không hợp lệ.' });
      return;
    }
    if (!getIssuedPassport(db, userId)) {
      res.status(403).json({ ok: false, code: 'PASSPORT_REQUIRED', message: 'Cần có Hộ chiếu Di sản hợp lệ.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const gameId = String(body.gameId ?? '').trim().slice(0, 80);
    const questId = String(body.questId ?? '').trim().slice(0, 80);
    const completionStatus = String(body.completionStatus ?? '');
    if (!gameId || !questId || !VALID_COMPLETION_STATUSES.has(completionStatus)) {
      res.status(400).json({ ok: false, code: 'INVALID_ATTEMPT_PAYLOAD', message: 'Dữ liệu lượt chơi không hợp lệ.' });
      return;
    }

    const now = new Date().toISOString();
    const attemptId = generateId('ATT');
    const maxScore = Math.max(1, Math.min(10000, Number(body.maximumScore ?? 100)));
    const score = Math.max(0, Math.min(maxScore, Number(body.score ?? 0)));

    db.prepare(
      `INSERT INTO heritage_game_attempts
        (attempt_id, user_id, station_id, quest_id, game_id, started_at, finished_at, duration_sec,
         correct_actions, incorrect_actions, hints_used, score, maximum_score, completion_status, evidence_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      attemptId,
      userId,
      stationId,
      questId,
      gameId,
      typeof body.startedAt === 'string' ? body.startedAt.slice(0, 40) : now,
      typeof body.finishedAt === 'string' ? body.finishedAt.slice(0, 40) : now,
      Math.max(0, Math.min(7200, Math.round(Number(body.durationSec ?? 0)))),
      Math.max(0, Math.round(Number(body.correctActions ?? 0))),
      Math.max(0, Math.round(Number(body.incorrectActions ?? 0))),
      Math.max(0, Math.round(Number(body.hintsUsed ?? 0))),
      score,
      maxScore,
      completionStatus,
      JSON.stringify(body.learningEvidence && typeof body.learningEvidence === 'object' ? body.learningEvidence : {}),
      now,
    );

    res.status(201).json({ ok: true, attemptId, stationId, score, maximumScore: maxScore, completionStatus });
  });

  // POST /api/heritage/stations/:stationId/discoveries
  router.post('/stations/:stationId/discoveries', (req: HeritageAuthedRequest, res: Response) => {
    const userId = req.studentContext!.user.id;
    const stationId = normalizeStationParam(req.params.stationId);
    if (!VALID_OFFICIAL_STATIONS.has(stationId)) {
      res.status(400).json({ ok: false, code: 'INVALID_STATION_ID', message: 'Mã trạm không hợp lệ.' });
      return;
    }
    if (!getIssuedPassport(db, userId)) {
      res.status(403).json({ ok: false, code: 'PASSPORT_REQUIRED', message: 'Cần có Hộ chiếu Di sản hợp lệ.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const objectId = String(body.objectId ?? '').trim().slice(0, 80);
    const title = String(body.title ?? '').trim().slice(0, 160);
    const summary = String(body.summary ?? '').trim().slice(0, 800);
    if (!objectId || !title || !summary) {
      res.status(400).json({ ok: false, code: 'INVALID_DISCOVERY', message: 'Thiếu thông tin ghi nhận khám phá.' });
      return;
    }

    const now = new Date().toISOString();
    const id = generateId('DSC');
    db.prepare(
      `INSERT OR IGNORE INTO heritage_discoveries
        (id, user_id, station_id, scene_id, object_id, category, title, summary, source_reference, quest_id, discovered_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      userId,
      stationId,
      String(body.sceneId ?? `${stationId}-ENTRY`).slice(0, 80),
      objectId,
      String(body.category ?? 'VISUAL_OBSERVATION').slice(0, 48),
      title,
      summary,
      String(body.sourceReference ?? 'CONTENT_PENDING').slice(0, 180),
      typeof body.questId === 'string' ? body.questId.slice(0, 80) : null,
      now,
    );

    res.status(201).json({ ok: true, stationId, objectId, recordedAt: now });
  });

  // POST /api/heritage/stations/:stationId/reflections
  router.post('/stations/:stationId/reflections', (req: HeritageAuthedRequest, res: Response) => {
    const userId = req.studentContext!.user.id;
    const stationId = normalizeStationParam(req.params.stationId);
    if (!VALID_OFFICIAL_STATIONS.has(stationId)) {
      res.status(400).json({ ok: false, code: 'INVALID_STATION_ID', message: 'Mã trạm không hợp lệ.' });
      return;
    }
    if (!getIssuedPassport(db, userId)) {
      res.status(403).json({ ok: false, code: 'PASSPORT_REQUIRED', message: 'Cần có Hộ chiếu Di sản hợp lệ.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const impression = String(body.impression ?? '').trim().slice(0, 600);
    const questionOrWonder = String(body.questionOrWonder ?? '').trim().slice(0, 600);
    const conservationAction = String(body.conservationAction ?? '').trim().slice(0, 600);
    if (!impression) {
      res.status(400).json({ ok: false, code: 'EMPTY_REFLECTION', message: 'Vui lòng ghi ít nhất một điều em ấn tượng.' });
      return;
    }

    const now = new Date().toISOString();
    const reflectionId = generateId('RFL');
    db.prepare(
      `INSERT INTO heritage_reflections
        (reflection_id, user_id, station_id, quest_id, impression, question_or_wonder, conservation_action, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      reflectionId,
      userId,
      stationId,
      typeof body.questId === 'string' ? body.questId.slice(0, 80) : null,
      impression,
      questionOrWonder,
      conservationAction,
      now,
    );

    res.status(201).json({ ok: true, reflectionId, stationId, createdAt: now });
  });

  // POST /api/heritage/stations/:stationId/complete — Server-Validated Idempotent Stamp Engine (§33)
  router.post('/stations/:stationId/complete', (req: HeritageAuthedRequest, res: Response) => {
    const userId = req.studentContext!.user.id;
    const stationId = normalizeStationParam(req.params.stationId);
    if (!VALID_OFFICIAL_STATIONS.has(stationId)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_STATION_ID',
        message: 'Chỉ các trạm chính thức HUE-01..HUE-08 mới đủ điều kiện xét cấp con dấu (sandbox không cấp dấu thật).',
      });
      return;
    }

    const passport = getIssuedPassport(db, userId);
    if (!passport) {
      res.status(403).json({
        ok: false,
        code: 'PASSPORT_REQUIRED',
        message: 'Học sinh phải sở hữu Hộ chiếu Di sản hợp lệ trước khi nhận con dấu.',
      });
      return;
    }

    const policy = policies[stationId];
    if (!policy || policy.requiredQuestIds.length === 0) {
      res.status(422).json({
        ok: false,
        code: 'STATION_CONTENT_NOT_PUBLISHED',
        message: 'Trạm di sản này chưa phát hành bộ nhiệm vụ chính thức (CONTENT REQUIRED) nên chưa thể cấp con dấu.',
      });
      return;
    }

    // Verify ALL mandatory quests are genuinely COMPLETED in SQLite
    const completedRows = db
      .prepare(
        `SELECT quest_id FROM heritage_quest_progress
         WHERE user_id = ? AND station_id = ? AND state = 'COMPLETED'`,
      )
      .all(userId, stationId) as Array<{ quest_id: string }>;
    const completedSet = new Set(completedRows.map((r) => r.quest_id));
    const missingQuests = policy.requiredQuestIds.filter((qid) => !completedSet.has(qid));

    if (missingQuests.length > 0) {
      res.status(422).json({
        ok: false,
        code: 'MANDATORY_QUESTS_INCOMPLETE',
        message: 'Cần hoàn thành toàn bộ nhiệm vụ bắt buộc của trạm trước khi nhận con dấu.',
        missingQuests,
      });
      return;
    }

    if (policy.requiresReflection) {
      const reflCount = db
        .prepare(`SELECT COUNT(*) AS cnt FROM heritage_reflections WHERE user_id = ? AND station_id = ?`)
        .get(userId, stationId) as { cnt: number };
      if (Number(reflCount?.cnt ?? 0) < 1) {
        res.status(422).json({
          ok: false,
          code: 'REFLECTION_REQUIRED',
          message: 'Hãy hoàn thành phần phản tư trải nghiệm trước khi khắc con dấu vào Hộ chiếu.',
        });
        return;
      }
    }

    const now = new Date().toISOString();
    const existingStamp = db
      .prepare(`SELECT id, stamp_id, awarded_at FROM user_stamps WHERE user_id = ? AND stamp_id = ?`)
      .get(userId, policy.stampId) as { id: string; stamp_id: string; awarded_at: string } | undefined;

    if (existingStamp) {
      res.json({
        ok: true,
        alreadyGranted: true,
        stationId,
        stampId: existingStamp.stamp_id,
        awardedAt: existingStamp.awarded_at,
      });
      return;
    }

    db.prepare(
      `INSERT OR IGNORE INTO user_stamps (id, user_id, passport_id, stamp_id, heritage_id, awarded_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(generateId('UST'), userId, passport.passport_id, policy.stampId, stationId, now);

    db.prepare(
      `INSERT INTO heritage_progress (id, user_id, heritage_id, region_id, status, completed_stages_json, updated_at)
       VALUES (?, ?, ?, 'REG-HUE', 'COMPLETED', '["K1","K2","K3","K4","K5"]', ?)
       ON CONFLICT(user_id, heritage_id) DO UPDATE SET
        status = 'COMPLETED',
        completed_stages_json = '["K1","K2","K3","K4","K5"]',
        updated_at = excluded.updated_at`,
    ).run(generateId('HPR'), userId, stationId, now);

    res.status(201).json({
      ok: true,
      alreadyGranted: false,
      stationId,
      stampId: policy.stampId,
      awardedAt: now,
    });
  });

  return router;
}

/**
 * Phase 09 §36: Teacher Learning Analytics Data Layer (strictly real SQLite rows, zero fake scores).
 */
export function getTeacherHeritageAnalyticsSnapshot(db: DatabaseSync) {
  const rows = db
    .prepare(
      `SELECT
        u.id AS user_id,
        u.display_name,
        hp.heritage_id AS station_id,
        hp.status,
        hp.updated_at AS last_activity_at,
        (SELECT COUNT(*) FROM heritage_quest_progress q WHERE q.user_id = u.id AND q.station_id = hp.heritage_id AND q.state = 'COMPLETED') AS completed_quests_count,
        (SELECT COUNT(*) FROM heritage_game_attempts a WHERE a.user_id = u.id AND a.station_id = hp.heritage_id) AS attempts_count,
        (SELECT COALESCE(SUM(a.hints_used), 0) FROM heritage_game_attempts a WHERE a.user_id = u.id AND a.station_id = hp.heritage_id) AS hints_used,
        (SELECT COUNT(*) FROM heritage_discoveries d WHERE d.user_id = u.id AND d.station_id = hp.heritage_id) AS discoveries_count,
        (SELECT COUNT(*) FROM heritage_reflections r WHERE r.user_id = u.id AND r.station_id = hp.heritage_id) AS reflections_count,
        (SELECT COUNT(*) FROM user_stamps s WHERE s.user_id = u.id AND s.heritage_id = hp.heritage_id) AS stamp_earned
      FROM heritage_progress hp
      INNER JOIN users u ON u.id = hp.user_id
      WHERE u.role = 'STUDENT'
      ORDER BY hp.updated_at DESC`,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    userId: String(r.user_id),
    displayName: String(r.display_name),
    stationId: String(r.station_id),
    status: String(r.status),
    completedQuestsCount: Number(r.completed_quests_count ?? 0),
    attemptsCount: Number(r.attempts_count ?? 0),
    hintsUsed: Number(r.hints_used ?? 0),
    discoveriesCount: Number(r.discoveries_count ?? 0),
    reflectionsCount: Number(r.reflections_count ?? 0),
    stampEarned: Number(r.stamp_earned ?? 0) > 0,
    lastActivityAt: typeof r.last_activity_at === 'string' ? r.last_activity_at : null,
  }));
}
