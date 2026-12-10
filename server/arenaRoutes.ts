import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import {
  evaluateAndAwardArenaBadges,
  generateArenaChallengeSet,
  gradeArenaSubmission,
  ITU_MORSE_TABLE,
  type ArenaAnswerKeyEntry,
  type ArenaCategory,
  type ArenaDifficulty,
  type ArenaQuestionPrompt,
} from './arenaEngine.ts';
import { getStudentClassMembership } from './gradeAccessRoutes.ts';
import { grantEconomyReward } from './economyService.ts';
import { multiplayerHub } from './multiplayerService.ts';
import { generateId } from './security.ts';

const VALID_MODES = new Set(['PRACTICE', 'DUEL_1V1', 'TEAM', 'CLASS', 'INTERCLASS', 'TOURNAMENT']);
const VALID_CATEGORIES = new Set<ArenaCategory>(['CIPHER', 'MORSE', 'MAP', 'MEMORY', 'LOGIC', 'SKILLS']);
const VALID_DIFFICULTIES = new Set<ArenaDifficulty>(['EASY', 'STANDARD', 'HARD']);

const matchCreateRateMap = new Map<string, number[]>();

function checkMatchCreateSpam(userId: string): boolean {
  const now = Date.now();
  const recent = (matchCreateRateMap.get(userId) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 10) return false;
  recent.push(now);
  matchCreateRateMap.set(userId, recent);
  return true;
}

export function createArenaRouter(db: DatabaseSync): Router {
  const router = Router();

  const requireAuth = (req: Request, res: Response): AuthContext | null => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return null;
    }
    return auth.context;
  };

  /** GET /api/arena/catalog — Public Arena rules, 6 challenge templates, Morse reference */
  router.get('/catalog', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      scoringFormula: 'Điểm trận = Điểm chính xác (tối đa 800) + Điểm thời gian (tối đa 200, chỉ cộng cho câu trả lời đúng).',
      categories: [
        { id: 'CIPHER', name: 'Giải mã mật thư', desc: 'Caesar, mật thư số, ghép từ khóa lịch sử.' },
        { id: 'MORSE', name: 'Giải mã Morse', desc: 'Tín hiệu âm thanh & ánh sáng theo chuẩn ITU.' },
        { id: 'MAP', name: 'Giải mã bản đồ', desc: 'Tọa độ, phương hướng và tuyến địa lí di sản.' },
        { id: 'MEMORY', name: 'Trí nhớ di sản', desc: 'Ghép hiện vật, làng nghề và đặc trưng kiến trúc.' },
        { id: 'LOGIC', name: 'Tư duy logic', desc: 'Quy luật, trình tự thời gian và suy luận.' },
        { id: 'SKILLS', name: 'Thử thách kỹ năng', desc: 'An toàn số, phản biện, bảo vệ di sản.' },
      ],
      morseTable: ITU_MORSE_TABLE,
    });
  });

  /** POST /api/arena/matches — Create a real match room (Practice / 1v1 / Team / Class / Interclass / Tournament) */
  router.post('/matches', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    if (!checkMatchCreateSpam(auth.user.id)) {
      res.status(429).json({ ok: false, message: 'Bạn tạo phòng thi đấu quá nhanh. Vui lòng chờ một lát.' });
      return;
    }

    const mode = String(req.body?.mode ?? 'DUEL_1V1').toUpperCase();
    const category = String(req.body?.category ?? 'CIPHER').toUpperCase() as ArenaCategory;
    const difficulty = String(req.body?.difficulty ?? 'STANDARD').toUpperCase() as ArenaDifficulty;
    const tournamentId = req.body?.tournamentId ? String(req.body.tournamentId).trim() : null;
    const invitedUserId = req.body?.invitedUserId ? String(req.body.invitedUserId).trim() : null;

    if (!VALID_MODES.has(mode) || !VALID_CATEGORIES.has(category) || !VALID_DIFFICULTIES.has(difficulty)) {
      res.status(400).json({ ok: false, message: 'Cấu hình chế độ, chủ đề hoặc độ khó không hợp lệ.' });
      return;
    }

    const membership = getStudentClassMembership(db, auth.user.id);
    const schoolId = membership?.schoolId ?? 'FPT-SCHOOL-HUE';
    const gradeScope =
      mode === 'INTERCLASS' ? 'CROSS_GRADE' : membership ? `GRADE_${membership.gradeLevel}` : 'CROSS_GRADE';

    const matchId = generateId('mat');
    const isPractice = mode === 'PRACTICE';
    const generated = isPractice ? generateArenaChallengeSet(category, difficulty) : null;
    const nowIso = new Date().toISOString();
    const expiresIso = new Date(Date.now() + 180_000).toISOString();

    db.prepare(
      `INSERT INTO arena_matches
        (id, mode, category, difficulty, school_id, grade_scope, tournament_id, status, challenge_payload_json, answer_key_json, started_at, expires_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      matchId,
      mode,
      category,
      difficulty,
      schoolId,
      gradeScope,
      tournamentId,
      isPractice ? 'IN_PROGRESS' : 'WAITING',
      JSON.stringify(generated?.prompts ?? []),
      JSON.stringify(generated?.answerKey ?? []),
      isPractice ? nowIso : null,
      isPractice ? expiresIso : null,
      auth.user.id,
    );

    db.prepare(
      `INSERT INTO arena_match_players (match_id, user_id, class_id, grade_level, is_ready)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(matchId, auth.user.id, membership?.classId ?? null, membership?.gradeLevel ?? null, isPractice ? 1 : 0);

    if (invitedUserId && invitedUserId !== auth.user.id) {
      multiplayerHub.sendToUser(invitedUserId, 'ARENA_EVENT', {
        type: 'CHALLENGE_INVITE',
        matchId,
        mode,
        category,
        difficulty,
        fromUserId: auth.user.id,
        fromNickname: auth.user.display_name,
      });
    }

    res.status(201).json({
      ok: true,
      match: {
        id: matchId,
        mode,
        category,
        difficulty,
        gradeScope,
        status: isPractice ? 'IN_PROGRESS' : 'WAITING',
        prompts: generated?.prompts ?? [],
      },
    });
  });

  /** GET /api/arena/matches/open — List joinable lobby/waiting matches */
  router.get('/matches/open', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const rows = db
      .prepare(
        `SELECT m.id, m.mode, m.category, m.difficulty, m.grade_scope, m.status, m.created_at,
                u.display_name AS host_name,
                (SELECT COUNT(*) FROM arena_match_players p WHERE p.match_id = m.id) AS player_count
           FROM arena_matches m
           JOIN users u ON u.id = m.created_by
          WHERE m.status IN ('LOBBY', 'WAITING', 'READY') AND m.mode != 'PRACTICE'
          ORDER BY m.created_at DESC
          LIMIT 30`,
      )
      .all();

    res.json({ ok: true, matches: rows });
  });

  /** POST /api/arena/matches/:matchId/join — Opponent joins a real match room */
  router.post('/matches/:matchId/join', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const matchId = String(req.params.matchId ?? '').trim();
    const match = db
      .prepare(`SELECT id, mode, status, grade_scope FROM arena_matches WHERE id = ?`)
      .get(matchId) as { id: string; mode: string; status: string; grade_scope: string } | undefined;

    if (!match || !['LOBBY', 'WAITING', 'READY'].includes(match.status)) {
      res.status(404).json({ ok: false, message: 'Phòng thi đấu không tồn tại hoặc đã bắt đầu.' });
      return;
    }

    const membership = getStudentClassMembership(db, auth.user.id);
    const existingPlayers = db
      .prepare(`SELECT user_id, grade_level FROM arena_match_players WHERE match_id = ?`)
      .all(matchId) as Array<{ user_id: string; grade_level: number | null }>;

    if (!existingPlayers.some((p) => p.user_id === auth.user.id)) {
      const maxPlayers = match.mode === 'DUEL_1V1' ? 2 : 8;
      if (existingPlayers.length >= maxPlayers) {
        res.status(409).json({ ok: false, message: 'Phòng thi đấu đã đủ người chơi.' });
        return;
      }

      db.prepare(
        `INSERT INTO arena_match_players (match_id, user_id, class_id, grade_level, is_ready)
         VALUES (?, ?, ?, ?, 0)`,
      ).run(matchId, auth.user.id, membership?.classId ?? null, membership?.gradeLevel ?? null);

      // Cross-grade fairness guard: if players are from different grades, force CROSS_GRADE scope
      const allGrades = new Set(
        [...existingPlayers.map((p) => p.grade_level), membership?.gradeLevel ?? null].filter(Boolean),
      );
      if (allGrades.size > 1) {
        db.prepare(`UPDATE arena_matches SET grade_scope = 'CROSS_GRADE' WHERE id = ?`).run(matchId);
      }
    }

    for (const p of existingPlayers) {
      multiplayerHub.sendToUser(p.user_id, 'ARENA_EVENT', {
        type: 'PLAYER_JOINED_MATCH',
        matchId,
        userId: auth.user.id,
        nickname: auth.user.display_name,
      });
    }

    res.json({ ok: true, matchId, status: match.status });
  });

  /** POST /api/arena/matches/:matchId/ready — Mark ready; server starts match when all players are ready */
  router.post('/matches/:matchId/ready', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const matchId = String(req.params.matchId ?? '').trim();
    const match = db
      .prepare(`SELECT id, mode, category, difficulty, status FROM arena_matches WHERE id = ?`)
      .get(matchId) as
      | { id: string; mode: string; category: ArenaCategory; difficulty: ArenaDifficulty; status: string }
      | undefined;

    if (!match || !['LOBBY', 'WAITING', 'READY'].includes(match.status)) {
      res.status(400).json({ ok: false, message: 'Trận đấu không ở trạng thái sẵn sàng.' });
      return;
    }

    const updated = db
      .prepare(`UPDATE arena_match_players SET is_ready = 1 WHERE match_id = ? AND user_id = ?`)
      .run(matchId, auth.user.id);
    if (updated.changes === 0) {
      res.status(403).json({ ok: false, message: 'Bạn chưa tham gia phòng thi đấu này.' });
      return;
    }

    const players = db
      .prepare(`SELECT user_id, is_ready FROM arena_match_players WHERE match_id = ?`)
      .all(matchId) as Array<{ user_id: string; is_ready: number }>;

    const minPlayers = match.mode === 'PRACTICE' ? 1 : 2;
    const allReady = players.length >= minPlayers && players.every((p) => p.is_ready === 1);

    if (allReady) {
      const generated = generateArenaChallengeSet(match.category, match.difficulty);
      const startedAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 180_000).toISOString();

      db.prepare(
        `UPDATE arena_matches
            SET status = 'IN_PROGRESS',
                challenge_payload_json = ?,
                answer_key_json = ?,
                started_at = ?,
                expires_at = ?
          WHERE id = ?`,
      ).run(
        JSON.stringify(generated.prompts),
        JSON.stringify(generated.answerKey),
        startedAt,
        expiresAt,
        matchId,
      );

      for (const p of players) {
        multiplayerHub.sendToUser(p.user_id, 'ARENA_EVENT', {
          type: 'MATCH_STARTED',
          matchId,
          startedAt,
          expiresAt,
          prompts: generated.prompts,
        });
      }

      res.json({
        ok: true,
        matchId,
        status: 'IN_PROGRESS',
        startedAt,
        expiresAt,
        prompts: generated.prompts,
      });
      return;
    }

    db.prepare(`UPDATE arena_matches SET status = 'READY' WHERE id = ?`).run(matchId);
    res.json({ ok: true, matchId, status: 'READY', waitingForPlayers: true });
  });

  /** GET /api/arena/matches/:matchId — Never leaks answer_key_json before completion */
  router.get('/matches/:matchId', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const matchId = String(req.params.matchId ?? '').trim();
    const match = db.prepare(`SELECT * FROM arena_matches WHERE id = ?`).get(matchId) as
      | Record<string, unknown>
      | undefined;

    if (!match) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy trận đấu.' });
      return;
    }

    const players = db
      .prepare(
        `SELECT p.user_id, p.class_id, p.grade_level, p.is_ready, p.accuracy_score, p.time_bonus,
                p.total_score, p.submitted_at, p.outcome, u.display_name AS nickname
           FROM arena_match_players p
           JOIN users u ON u.id = p.user_id
          WHERE p.match_id = ?`,
      )
      .all(matchId);

    const prompts = JSON.parse(String(match.challenge_payload_json ?? '[]')) as ArenaQuestionPrompt[];

    res.json({
      ok: true,
      match: {
        id: match.id,
        mode: match.mode,
        category: match.category,
        difficulty: match.difficulty,
        gradeScope: match.grade_scope,
        status: match.status,
        startedAt: match.started_at,
        expiresAt: match.expires_at,
        completedAt: match.completed_at,
        prompts,
        // STRICTLY never expose answerKey while match is still IN_PROGRESS
        players,
      },
    });
  });

  /** POST /api/arena/matches/:matchId/submit — Authoritative server-side grading (ignores any client score!) */
  router.post('/matches/:matchId/submit', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const matchId = String(req.params.matchId ?? '').trim();
    const submittedAnswers =
      req.body?.answers && typeof req.body.answers === 'object'
        ? (req.body.answers as Record<string, string>)
        : {};

    const match = db
      .prepare(`SELECT id, mode, category, status, started_at, answer_key_json FROM arena_matches WHERE id = ?`)
      .get(matchId) as
      | {
          id: string;
          mode: string;
          category: ArenaCategory;
          status: string;
          started_at: string | null;
          answer_key_json: string;
        }
      | undefined;

    if (!match || match.status !== 'IN_PROGRESS') {
      res.status(400).json({ ok: false, message: 'Trận đấu không trong trạng thái nhận bài.' });
      return;
    }

    const playerRow = db
      .prepare(`SELECT submitted_at FROM arena_match_players WHERE match_id = ? AND user_id = ?`)
      .get(matchId, auth.user.id) as { submitted_at: string | null } | undefined;

    if (!playerRow) {
      res.status(403).json({ ok: false, message: 'Bạn không thuộc trận đấu này.' });
      return;
    }
    if (playerRow.submitted_at) {
      res.status(409).json({ ok: false, message: 'Bạn đã nộp bài cho trận đấu này rồi.' });
      return;
    }

    const answerKey = JSON.parse(match.answer_key_json || '[]') as ArenaAnswerKeyEntry[];
    const startedMs = match.started_at ? new Date(match.started_at).getTime() : Date.now();
    const elapsedSec = Math.max(0, (Date.now() - startedMs) / 1000);
    const graded = gradeArenaSubmission(answerKey, submittedAnswers, elapsedSec, 180);

    const submittedAt = new Date().toISOString();
    db.prepare(
      `UPDATE arena_match_players
          SET submitted_answers_json = ?,
              accuracy_score = ?,
              time_bonus = ?,
              total_score = ?,
              submitted_at = ?
        WHERE match_id = ? AND user_id = ?`,
    ).run(
      JSON.stringify(submittedAnswers),
      graded.accuracyScore,
      graded.timeBonus,
      graded.totalScore,
      submittedAt,
      matchId,
      auth.user.id,
    );

    const newlyAwardedBadges = evaluateAndAwardArenaBadges(
      db,
      auth.user.id,
      match.category,
      graded.correctCount,
      graded.totalQuestions,
    );

    // Check if all participants have submitted -> finalize outcomes (WIN / LOSS / DRAW)
    const allPlayers = db
      .prepare(`SELECT user_id, total_score, submitted_at FROM arena_match_players WHERE match_id = ?`)
      .all(matchId) as Array<{ user_id: string; total_score: number; submitted_at: string | null }>;

    const allSubmitted = allPlayers.every((p) => Boolean(p.submitted_at));
    let matchStatus = 'IN_PROGRESS';

    if (allSubmitted) {
      matchStatus = 'COMPLETED';
      const maxScore = Math.max(...allPlayers.map((p) => p.total_score));
      const winners = allPlayers.filter((p) => p.total_score === maxScore);

      for (const p of allPlayers) {
        const outcome =
          allPlayers.length === 1
            ? 'WIN'
            : winners.length > 1 && p.total_score === maxScore
              ? 'DRAW'
              : p.total_score === maxScore
                ? 'WIN'
                : 'LOSS';
        db.prepare(`UPDATE arena_match_players SET outcome = ? WHERE match_id = ? AND user_id = ?`).run(
          outcome,
          matchId,
          p.user_id,
        );
      }

      db.prepare(`UPDATE arena_matches SET status = 'COMPLETED', completed_at = datetime('now') WHERE id = ?`).run(
        matchId,
      );

      // Server-side anti-cheat reward grant (minimum 1 answer submitted & >= 2s elapsed, subject to daily cap)
      const answeredCount = Object.keys(submittedAnswers).length;
      if (answeredCount > 0 && elapsedSec >= 2) {
        for (const p of allPlayers) {
          try {
            grantEconomyReward(db, {
              userId: p.user_id,
              txId: `arena_match_${matchId}_${p.user_id}`,
              eventType: 'ARENA_MATCH_COMPLETE',
              customReason: `Hoàn thành trận Đấu trường Di sản (${match.category})`,
              metadata: { matchId, mode: match.mode, category: match.category },
            });
            const isTournamentWin =
              match.mode === 'TOURNAMENT' &&
              p.total_score === maxScore &&
              p.total_score > 0;
            if (isTournamentWin) {
              grantEconomyReward(db, {
                userId: p.user_id,
                txId: `tournament_win_${matchId}_${p.user_id}`,
                eventType: 'TOURNAMENT_WIN',
                customReason: `Chiến thắng giải đấu Đấu trường Di sản (${match.category})`,
                metadata: { matchId, category: match.category },
              });
            }
          } catch {
            // non-blocking
          }
        }
      }

      for (const p of allPlayers) {
        multiplayerHub.sendToUser(p.user_id, 'ARENA_EVENT', {
          type: 'MATCH_COMPLETED',
          matchId,
        });
      }
    }

    res.json({
      ok: true,
      matchId,
      matchStatus,
      result: {
        correctCount: graded.correctCount,
        totalQuestions: graded.totalQuestions,
        accuracyScore: graded.accuracyScore,
        timeBonus: graded.timeBonus,
        totalScore: graded.totalScore,
        breakdown: graded.breakdown,
      },
      newlyAwardedBadges,
    });
  });

  /** GET /api/arena/leaderboard — Fair, safe, paginated leaderboards (Personal / Class / Grade / Tournament) */
  router.get('/leaderboard', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const scope = String(req.query.scope ?? 'PERSONAL').toUpperCase();
    const category = req.query.category ? String(req.query.category).toUpperCase() : null;
    const limit = Math.max(1, Math.min(50, Number(req.query.limit ?? 20)));

    // Respect teacher's class leaderboard visibility setting for student viewers
    const membership = getStudentClassMembership(db, auth.user.id);
    if (auth.user.role === 'STUDENT' && membership && !membership.leaderboardVisible) {
      res.json({
        ok: true,
        hiddenByTeacher: true,
        scope,
        entries: [],
        message: 'Giáo viên đang chọn chế độ chỉ hiển thị thành tích cá nhân cho lớp.',
      });
      return;
    }

    const categoryFilter = category && VALID_CATEGORIES.has(category as ArenaCategory) ? `AND m.category = ?` : '';
    const params: (string | number)[] = categoryFilter ? [category!] : [];

    if (scope === 'CLASS') {
      // Fair class ranking: average score per match so larger classes do NOT automatically win by headcount
      const rows = db
        .prepare(
          `SELECT c.id AS class_id, c.class_code, c.class_name, c.grade_level,
                  COUNT(DISTINCT p.user_id) AS active_students,
                  COUNT(p.match_id) AS matches_played,
                  ROUND(AVG(p.total_score), 1) AS avg_score
             FROM arena_match_players p
             JOIN arena_matches m ON m.id = p.match_id
             JOIN school_classes c ON c.id = p.class_id
            WHERE p.submitted_at IS NOT NULL ${categoryFilter}
            GROUP BY c.id
            ORDER BY avg_score DESC, matches_played DESC
            LIMIT ?`,
        )
        .all(...params, limit);

      res.json({ ok: true, scope: 'CLASS', method: 'AVERAGE_SCORE_PER_MATCH', entries: rows });
      return;
    }

    // PERSONAL (or GRADE filtered) — strictly public nickname & avatar only (zero email/loginIdentifier!)
    const gradeFilter = scope === 'GRADE' && membership ? `AND p.grade_level = ?` : '';
    if (gradeFilter && membership) params.push(membership.gradeLevel);

    const rows = db
      .prepare(
        `SELECT p.user_id AS player_id, u.display_name AS nickname, u.class_code, p.grade_level,
                COUNT(p.match_id) AS matches_played,
                SUM(p.total_score) AS total_arena_points,
                SUM(CASE WHEN p.outcome = 'WIN' THEN 1 ELSE 0 END) AS wins
           FROM arena_match_players p
           JOIN arena_matches m ON m.id = p.match_id
           JOIN users u ON u.id = p.user_id
          WHERE p.submitted_at IS NOT NULL ${categoryFilter} ${gradeFilter}
          GROUP BY p.user_id
          ORDER BY total_arena_points DESC, wins DESC
          LIMIT ?`,
      )
      .all(...params, limit) as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      scope,
      entries: rows.map((r, idx) => ({
        rank: idx + 1,
        playerId: r.player_id,
        nickname: r.nickname,
        classCode: r.class_code,
        gradeLevel: r.grade_level,
        matchesPlayed: r.matches_played,
        totalArenaPoints: r.total_arena_points,
        wins: r.wins,
      })),
    });
  });

  /** GET /api/arena/badges/my — Student's earned arena & skill badges */
  router.get('/badges/my', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const badges = db
      .prepare(`SELECT id, badge_code, badge_name, category, awarded_at FROM student_badges WHERE user_id = ? ORDER BY awarded_at DESC`)
      .all(auth.user.id);

    res.json({ ok: true, badges });
  });

  /** POST /api/arena/tournaments — Teacher/Admin creates an interclass tournament */
  router.post('/tournaments', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'TEACHER' && auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Chỉ giáo viên hoặc quản trị viên được tạo giải đấu.' });
      return;
    }

    const title = String(req.body?.title ?? '').trim().slice(0, 120);
    const category = String(req.body?.category ?? 'MIXED').toUpperCase();
    const allowedClassIds = Array.isArray(req.body?.allowedClassIds) ? req.body.allowedClassIds.map(String) : [];
    const allowedGrades = Array.isArray(req.body?.allowedGrades) ? req.body.allowedGrades.map(Number) : [6, 7, 8];
    const rules = req.body?.rules && typeof req.body.rules === 'object' ? req.body.rules : {};

    if (!title) {
      res.status(400).json({ ok: false, message: 'Tên giải đấu là bắt buộc.' });
      return;
    }

    const id = generateId('trn');
    db.prepare(
      `INSERT INTO arena_tournaments (id, title, teacher_id, category, allowed_class_ids_json, allowed_grades_json, rules_json, status, starts_at, ends_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`,
    ).run(
      id,
      title,
      auth.user.id,
      category,
      JSON.stringify(allowedClassIds),
      JSON.stringify(allowedGrades),
      JSON.stringify(rules),
      req.body?.startsAt ? String(req.body.startsAt) : new Date().toISOString(),
      req.body?.endsAt ? String(req.body.endsAt) : null,
    );

    res.status(201).json({ ok: true, tournamentId: id, title, status: 'ACTIVE' });
  });

  router.get('/tournaments', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const rows = db
      .prepare(`SELECT * FROM arena_tournaments ORDER BY created_at DESC LIMIT 30`)
      .all();
    res.json({ ok: true, tournaments: rows });
  });

  router.post('/tournaments/:tournamentId/end', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'TEACHER' && auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Không có quyền kết thúc giải đấu.' });
      return;
    }
    const tournamentId = String(req.params.tournamentId ?? '').trim();
    db.prepare(`UPDATE arena_tournaments SET status = 'ENDED', ends_at = datetime('now') WHERE id = ?`).run(
      tournamentId,
    );
    res.json({ ok: true, tournamentId, status: 'ENDED' });
  });

  // ============================================================================
  // V15.0 §17 — THỬ THÁCH VƯỢT GIỚI HẠN (Cross-Grade Challenge)
  // Strictly isolated from official grade profile & 45-mission curriculum locks.
  // ============================================================================
  db.exec(`
    CREATE TABLE IF NOT EXISTS cross_grade_approvals (
      user_id TEXT NOT NULL,
      target_grade INTEGER NOT NULL,
      approved_by TEXT NOT NULL,
      approved_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, target_grade)
    );
  `);

  const evaluateCrossGradeEligibility = (userId: string, requestedTargetGrade?: number) => {
    const membership = getStudentClassMembership(db, userId);
    const currentGrade = membership?.gradeLevel ?? 6;
    const targetGrade = requestedTargetGrade ?? (currentGrade < 8 ? currentGrade + 1 : 8);

    // Count verified completed quests & average score in heritage_quest_states / heritage_minigame_attempts
    let completedFoundations = 0;
    let avgAccuracyPct = 0;
    try {
      const qRow = db
        .prepare(`SELECT COUNT(*) AS cnt FROM heritage_quest_states WHERE user_id = ? AND state = 'COMPLETED'`)
        .get(userId) as { cnt: number } | undefined;
      completedFoundations = Number(qRow?.cnt ?? 0);

      const aRow = db
        .prepare(
          `SELECT AVG(CASE WHEN maximum_score > 0 THEN (score * 100.0 / maximum_score) ELSE 0 END) AS avg_pct
           FROM heritage_minigame_attempts WHERE user_id = ?`,
        )
        .get(userId) as { avg_pct: number | null } | undefined;
      avgAccuracyPct = Math.round(Number(aRow?.avg_pct ?? 0));
    } catch {
      completedFoundations = 0;
      avgAccuracyPct = 0;
    }

    const teacherApproval = db
      .prepare('SELECT approved_by FROM cross_grade_approvals WHERE user_id = ? AND target_grade = ?')
      .get(userId, targetGrade) as { approved_by: string } | undefined;

    const meetsCriteria =
      Boolean(teacherApproval) || (completedFoundations >= 2 && avgAccuracyPct >= 80);

    return {
      currentGrade,
      targetGrade,
      completedFoundations,
      avgAccuracyPct,
      teacherApproved: Boolean(teacherApproval),
      eligible: meetsCriteria,
      preservesOfficialGrade: true,
    };
  };

  /** GET /api/arena/cross-grade/eligibility — Checks whether student qualifies for Thử thách Vượt Giới Hạn */
  router.get('/cross-grade/eligibility', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const targetGrade = req.query.targetGrade ? Number(req.query.targetGrade) : undefined;
    const info = evaluateCrossGradeEligibility(auth.user.id, targetGrade);
    res.json({ ok: true, ...info });
  });

  /** POST /api/arena/cross-grade/approve — Teacher/Admin grants cross-grade challenge permission */
  router.post('/cross-grade/approve', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'TEACHER' && auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Chỉ giáo viên hoặc quản trị viên được phê duyệt vượt lớp.' });
      return;
    }
    const studentUserId = String(req.body?.studentUserId ?? '').trim();
    const targetGrade = Number(req.body?.targetGrade ?? 7);
    if (!studentUserId || ![7, 8].includes(targetGrade)) {
      res.status(400).json({ ok: false, message: 'Thông tin học sinh hoặc cấp độ thử thách không hợp lệ.' });
      return;
    }
    db.prepare(
      `INSERT OR REPLACE INTO cross_grade_approvals (user_id, target_grade, approved_by, approved_at)
       VALUES (?, ?, ?, datetime('now'))`,
    ).run(studentUserId, targetGrade, auth.user.id);
    res.json({ ok: true, studentUserId, targetGrade, approvedBy: auth.user.id });
  });

  /** POST /api/arena/cross-grade/start — Starts an isolated Thử thách Vượt Giới Hạn session (403 if ineligible) */
  router.post('/cross-grade/start', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const targetGrade = req.body?.targetGrade ? Number(req.body.targetGrade) : undefined;
    const category = String(req.body?.category ?? 'LOGIC').toUpperCase() as ArenaCategory;
    if (!VALID_CATEGORIES.has(category)) {
      res.status(400).json({ ok: false, message: 'Chủ đề thử thách không hợp lệ.' });
      return;
    }

    const eligibility = evaluateCrossGradeEligibility(auth.user.id, targetGrade);
    if (!eligibility.eligible) {
      res.status(403).json({
        ok: false,
        code: 'CROSS_GRADE_NOT_ELIGIBLE',
        message: 'Chưa đủ điều kiện mở Thử thách Vượt Giới Hạn (cần hoàn thành nhiệm vụ nền tảng đạt ≥80% hoặc được giáo viên phê duyệt).',
        eligibility,
      });
      return;
    }

    const challengeId = generateId('cgc');
    const generated = generateArenaChallengeSet(category, 'HARD');
    res.status(201).json({
      ok: true,
      challengeId,
      mode: 'CROSS_GRADE_CHALLENGE',
      title: 'Thử thách Vượt Giới Hạn',
      currentGrade: eligibility.currentGrade,
      targetGrade: eligibility.targetGrade,
      preservesOfficialGrade: true,
      prompts: generated.prompts,
    });
  });

  return router;
}