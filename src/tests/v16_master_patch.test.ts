import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import { generateId, generateSessionToken, hashPassword, hashToken } from '../../server/security.ts';
import {
  REAL_HUE_JOURNEY_ROUTE_HUE03,
  REAL_HUE_ROUTE_H02,
  REAL_HUE_ROUTE_H05,
} from '../world/travel/RouteRegistry.ts';
import { TravelController } from '../world/travel/TravelController.ts';
import {
  validateRouteNavigation,
  VehicleNavigationController,
} from '../world/travel/VehicleNavigationController.ts';

async function startServer() {
  const db = createDatabase(':memory:');
  const app = createApiApp(db, { loginMaxAttempts: 50, registerMaxAttempts: 50 });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Port bind failed');
  return {
    db,
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      db.close();
    },
  };
}

async function reqJson(baseUrl: string, p: string, method = 'GET', body?: unknown, token?: string) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${p}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

function seedUser(
  db: ReturnType<typeof createDatabase>,
  opts: {
    loginId: string;
    email: string;
    displayName: string;
    role: 'STUDENT' | 'TEACHER';
    classCode?: string;
    explorerCode?: string;
  },
) {
  const nowIso = new Date().toISOString();
  const userId = generateId('usr');
  const token = generateSessionToken();
  db.prepare(
    `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, class_code, account_status, character_created, school_intro_completed, passport_received, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 1, 1, 1, ?, ?)`,
  ).run(
    userId,
    opts.loginId,
    opts.email,
    opts.displayName,
    hashPassword('Heritage@2027'),
    opts.role,
    opts.classCode ?? null,
    nowIso,
    nowIso,
  );
  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, role, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    generateId('ses'),
    userId,
    hashToken(token),
    opts.role,
    new Date(Date.now() + 3600_000).toISOString(),
    nowIso,
  );
  if (opts.explorerCode) {
    db.prepare(
      `INSERT INTO passports (passport_id, user_id, explorer_code, status, issued_at, updated_at)
       VALUES (?, ?, ?, 'ISSUED', ?, ?)`,
    ).run(generateId('psp'), userId, opts.explorerCode, nowIso, nowIso);
  }
  return { userId, token };
}

test('V16.0 Phase A & D: VehicleNavigationController enforces zero OBB road/obstacle violations across all segments of H03, H02, and H05', () => {
  const routes = [REAL_HUE_JOURNEY_ROUTE_HUE03, REAL_HUE_ROUTE_H02, REAL_HUE_ROUTE_H05];
  const vehicleKinds = ['BICYCLE', 'TAXI', 'SCHOOL_SHUTTLE', 'BUS'] as const;

  for (const route of routes) {
    for (const kind of vehicleKinds) {
      const report = validateRouteNavigation(route, kind, 40);
      assert.equal(
        report.valid,
        true,
        `${route.routeId} (${kind}) must have 0 navigation violations, got: ${JSON.stringify(report.violations.slice(0, 3))}`,
      );
      assert.ok(report.totalSamples > 0);
    }
  }

  // Verify H02 turns LEFT on Võ Chí Công while H05 turns RIGHT on Võ Chí Công
  const h02First = REAL_HUE_ROUTE_H02.scenes[0].worldGeometry!;
  const h05First = REAL_HUE_ROUTE_H05.scenes[0].worldGeometry!;
  const h02Dx = h02First.vehicleLanePath[h02First.vehicleLanePath.length - 1].x - h02First.vehicleLanePath[0].x;
  const h05Dx = h05First.vehicleLanePath[h05First.vehicleLanePath.length - 1].x - h05First.vehicleLanePath[0].x;
  assert.ok(h02Dx < -200, `H02 Võ Chí Công must move LEFT (negative dx), got ${h02Dx}`);
  assert.ok(h05Dx > 200, `H05 Võ Chí Công must move RIGHT (positive dx), got ${h05Dx}`);

  // Verify H05 roundabout segment wraps smoothly around central island (multiple heading angles, 0 collisions)
  const roundaboutScene = REAL_HUE_ROUTE_H05.scenes.find((s) =>
    s.worldGeometry?.obstaclePolygons.some((o) => o.id === 'h05-roundabout-central-island'),
  )!;
  assert.ok(roundaboutScene?.worldGeometry, 'H05 must have a roundabout orbit scene around central island');
  const nav = new VehicleNavigationController(roundaboutScene.worldGeometry);
  const headings = [0.05, 0.25, 0.5, 0.75, 0.95].map((p) => nav.samplePose(p, 'SCHOOL_SHUTTLE').headingRad);
  const distinctQuadrants = new Set(headings.map((h) => Math.floor(((h + Math.PI) / (Math.PI / 2)) % 4)));
  assert.ok(distinctQuadrants.size >= 3, 'H05 3rd-exit roundabout orbit must sweep through at least 3 quadrants');

  // Verify TravelController pause/resume freezes progress cleanly
  const ctrl = new TravelController({
    travelId: 'v16_pause_check',
    stationId: 'HUE-02',
    mode: 'SCHOOL_SHUTTLE',
    totalDurationSec: 50,
  });
  let s1 = ctrl.tick(0.05);
  for (let i = 0; i < 30; i += 1) s1 = ctrl.tick(0.05);
  assert.ok(s1.elapsedSec > 1.0);
  ctrl.pause();
  const sPaused = ctrl.tick(0.05);
  assert.equal(sPaused.isPaused, true);
  assert.equal(sPaused.elapsedSec, s1.elapsedSec, 'Paused TravelController must not advance elapsedSec');
  ctrl.resume();
  const sResumed = ctrl.tick(0.05);
  assert.equal(sResumed.isPaused, false);
  assert.ok(sResumed.elapsedSec > s1.elapsedSec);
});

test('V16.0 Phase G E2E: Real Friend Center lifecycle + Real 1v1 Duel between 2 student accounts + Leaderboard & History', async () => {
  const srv = await startServer();
  try {
    const stuA = seedUser(srv.db, {
      loginId: 'v16_stu_a',
      email: 'v16_a@fpt.edu.vn',
      displayName: 'Nguyễn Minh Khang',
      role: 'STUDENT',
      classCode: '6A1',
      explorerCode: 'EXP-6A1-001',
    });
    const stuB = seedUser(srv.db, {
      loginId: 'v16_stu_b',
      email: 'v16_b@fpt.edu.vn',
      displayName: 'Lê Bảo Ngọc',
      role: 'STUDENT',
      classCode: '6A1',
      explorerCode: 'EXP-6A1-002',
    });

    // 1. Search by Explorer Code
    const search = await reqJson(srv.baseUrl, '/api/social/friends/search?q=EXP-6A1-002', 'GET', undefined, stuA.token);
    assert.equal(search.status, 200);
    assert.equal(search.data.students.length, 1);
    assert.equal(search.data.students[0].playerId, stuB.userId);
    assert.equal(search.data.students[0].friendshipStatus, 'NONE');

    // 2. Send request -> Cancel outgoing request -> Re-send -> Accept
    const send1 = await reqJson(
      srv.baseUrl,
      '/api/social/friends/request',
      'POST',
      { targetUserId: stuB.userId },
      stuA.token,
    );
    assert.equal(send1.status, 201);

    const cancel1 = await reqJson(
      srv.baseUrl,
      '/api/social/friends/cancel',
      'POST',
      { friendshipId: send1.data.friendshipId },
      stuA.token,
    );
    assert.equal(cancel1.status, 200);
    assert.equal(cancel1.data.status, 'CANCELLED');

    const send2 = await reqJson(
      srv.baseUrl,
      '/api/social/friends/request',
      'POST',
      { targetUserId: stuB.userId },
      stuA.token,
    );
    assert.equal(send2.status, 201);

    const accept = await reqJson(
      srv.baseUrl,
      '/api/social/friends/respond',
      'POST',
      { friendshipId: send2.data.friendshipId, action: 'ACCEPTED' },
      stuB.token,
    );
    assert.equal(accept.status, 200);
    assert.equal(accept.data.status, 'ACCEPTED');

    const listA = await reqJson(srv.baseUrl, '/api/social/friends', 'GET', undefined, stuA.token);
    assert.equal(listA.status, 200);
    assert.equal(listA.data.friends[0].explorerCode, 'EXP-6A1-002');
    assert.equal(listA.data.friends[0].status, 'ACCEPTED');

    // 3. Real 1v1 Duel Invitation -> Accept -> Ready -> Both Submit -> Server Graded
    const createDuel = await reqJson(
      srv.baseUrl,
      '/api/arena/matches',
      'POST',
      { mode: 'DUEL_1V1', category: 'MAP', difficulty: 'STANDARD', invitedUserId: stuB.userId },
      stuA.token,
    );
    assert.equal(createDuel.status, 201);
    assert.ok(createDuel.data.invitationId);
    const matchId = createDuel.data.match.id as string;

    const invB = await reqJson(srv.baseUrl, '/api/arena/invitations', 'GET', undefined, stuB.token);
    assert.equal(invB.status, 200);
    assert.equal(invB.data.invitations[0].id, createDuel.data.invitationId);
    assert.equal(invB.data.invitations[0].direction, 'INCOMING');

    const acceptDuel = await reqJson(
      srv.baseUrl,
      `/api/arena/invitations/${createDuel.data.invitationId}/respond`,
      'POST',
      { action: 'ACCEPTED' },
      stuB.token,
    );
    assert.equal(acceptDuel.status, 200);
    assert.equal(acceptDuel.data.matchId, matchId);

    const rA = await reqJson(srv.baseUrl, `/api/arena/matches/${matchId}/ready`, 'POST', {}, stuA.token);
    assert.equal(rA.status, 200);
    assert.equal(rA.data.status, 'READY');

    const rB = await reqJson(srv.baseUrl, `/api/arena/matches/${matchId}/ready`, 'POST', {}, stuB.token);
    assert.equal(rB.status, 200);
    assert.equal(rB.data.status, 'IN_PROGRESS');
    assert.equal(rB.data.prompts.length, 3);

    // Ensure answer key is never leaked in GET /matches/:matchId
    const peek = await reqJson(srv.baseUrl, `/api/arena/matches/${matchId}`, 'GET', undefined, stuA.token);
    assert.equal(peek.status, 200);
    assert.equal('answerKey' in peek.data.match, false);
    assert.equal('answer_key_json' in peek.data.match, false);

    // Account A submits all 3 correct MAP answers; Account B submits 1 correct
    const subA = await reqJson(
      srv.baseUrl,
      `/api/arena/matches/${matchId}/submit`,
      'POST',
      {
        answers: {
          'map-1': 'Hướng Nam (nhìn ra Sông Hương)',
          'map-2': 'Núi Bạch Mã → Sông Hương → Đầm phá Tam Giang → Biển Đông',
          'map-3': 'Vùng ven biển Phú Vang (phía Đông)',
        },
      },
      stuA.token,
    );
    assert.equal(subA.status, 200);
    assert.equal(subA.data.result.correctCount, 3);
    assert.ok(subA.data.result.breakdown[0].explanation.length > 10);

    const subB = await reqJson(
      srv.baseUrl,
      `/api/arena/matches/${matchId}/submit`,
      'POST',
      { answers: { 'map-1': 'Hướng Nam (nhìn ra Sông Hương)', 'map-2': 'Sai', 'map-3': 'Sai' } },
      stuB.token,
    );
    assert.equal(subB.status, 200);
    assert.equal(subB.data.matchStatus, 'COMPLETED');
    assert.equal(subB.data.result.correctCount, 1);

    // Verify history & leaderboard reflect real graded result
    const histA = await reqJson(srv.baseUrl, '/api/arena/matches/my-history', 'GET', undefined, stuA.token);
    assert.equal(histA.status, 200);
    assert.equal(histA.data.history[0].outcome, 'WIN');

    const lb = await reqJson(
      srv.baseUrl,
      '/api/arena/leaderboard?scope=PERSONAL&period=WEEK',
      'GET',
      undefined,
      stuA.token,
    );
    assert.equal(lb.status, 200);
    assert.equal(lb.data.entries[0].playerId, stuA.userId);
  } finally {
    await srv.close();
  }
});

test('V16.0 Phase G E2E: Teacher Tournament eligibility + Cross-Grade Challenge preserves official grade & persists advanced_learning_progress', async () => {
  const srv = await startServer();
  try {
    const teacher = seedUser(srv.db, {
      loginId: 'v16_teacher',
      email: 'v16_gv@fpt.edu.vn',
      displayName: 'Cô Nguyễn Thị Lan',
      role: 'TEACHER',
    });
    const stu6 = seedUser(srv.db, {
      loginId: 'v16_stu6',
      email: 'v16_stu6@fpt.edu.vn',
      displayName: 'Phạm Hoàng Nam',
      role: 'STUDENT',
      classCode: '6A2',
    });

    // Attach student to Grade 6 class
    const cls6 = generateId('cls');
    srv.db
      .prepare(
        `INSERT INTO school_classes (id, school_id, class_code, class_name, grade_level, teacher_id, is_active)
         VALUES (?, 'FPT-SCHOOL-HUE', '6A9', 'Lớp 6A9', 6, ?, 1)`,
      )
      .run(cls6, teacher.userId);
    srv.db
      .prepare(`INSERT INTO student_class_memberships (student_id, class_id, grade_level) VALUES (?, ?, 6)`)
      .run(stu6.userId, cls6);

    // 1. Teacher creates Grade-7-only tournament -> Grade 6 student gets 403
    const trn = await reqJson(
      srv.baseUrl,
      '/api/arena/tournaments',
      'POST',
      { title: 'Giải Đấu Khối 7', category: 'MAP', allowedGrades: [7] },
      teacher.token,
    );
    assert.equal(trn.status, 201);

    const blockedJoin = await reqJson(
      srv.baseUrl,
      '/api/arena/matches',
      'POST',
      { mode: 'TOURNAMENT', category: 'MAP', tournamentId: trn.data.tournamentId },
      stu6.token,
    );
    assert.equal(blockedJoin.status, 403);
    assert.equal(blockedJoin.data.code, 'TOURNAMENT_NOT_ELIGIBLE');

    // 2. Cross-grade challenge blocked before qualification
    const cgBlocked = await reqJson(
      srv.baseUrl,
      '/api/arena/cross-grade/start',
      'POST',
      { targetGrade: 7, category: 'MAP' },
      stu6.token,
    );
    assert.equal(cgBlocked.status, 403);
    assert.equal(cgBlocked.data.code, 'CROSS_GRADE_NOT_ELIGIBLE');

    // 3. Teacher approves student -> start -> submit -> advanced_learning_progress persisted & official grade stays 6
    const approve = await reqJson(
      srv.baseUrl,
      '/api/arena/cross-grade/approve',
      'POST',
      { studentUserId: stu6.userId, targetGrade: 7 },
      teacher.token,
    );
    assert.equal(approve.status, 200);

    const cgStart = await reqJson(
      srv.baseUrl,
      '/api/arena/cross-grade/start',
      'POST',
      { targetGrade: 7, category: 'MAP' },
      stu6.token,
    );
    assert.equal(cgStart.status, 201);
    assert.equal(cgStart.data.currentGrade, 6);
    assert.equal(cgStart.data.targetGrade, 7);
    assert.equal(cgStart.data.preservesOfficialGrade, true);

    const cgSub = await reqJson(
      srv.baseUrl,
      '/api/arena/cross-grade/submit',
      'POST',
      {
        challengeId: cgStart.data.challengeId,
        answers: {
          'map-1': 'Hướng Nam (nhìn ra Sông Hương)',
          'map-2': 'Núi Bạch Mã → Sông Hương → Đầm phá Tam Giang → Biển Đông',
          'map-3': 'Vùng ven biển Phú Vang (phía Đông)',
        },
      },
      stu6.token,
    );
    assert.equal(cgSub.status, 200);
    assert.equal(cgSub.data.passed, true);
    assert.equal(cgSub.data.officialGrade, 6);
    assert.equal(cgSub.data.preservesOfficialGrade, true);
    assert.ok(cgSub.data.newlyAwardedBadges.length >= 1);

    const cgHist = await reqJson(srv.baseUrl, '/api/arena/cross-grade/history', 'GET', undefined, stu6.token);
    assert.equal(cgHist.status, 200);
    assert.equal(cgHist.data.records.length, 1);
    assert.equal(cgHist.data.records[0].officialGrade, 6);
    assert.equal(cgHist.data.records[0].targetGrade, 7);

    const cgLb = await reqJson(
      srv.baseUrl,
      '/api/arena/leaderboard?scope=CROSS_GRADE&period=ALL',
      'GET',
      undefined,
      stu6.token,
    );
    assert.equal(cgLb.status, 200);
    assert.equal(cgLb.data.entries[0].playerId, stu6.userId);
  } finally {
    await srv.close();
  }
});
