import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import { generateId, generateSessionToken, hashPassword, hashToken } from '../../server/security.ts';
import {
  encodeCaesar,
  encodeToMorse,
  gradeArenaSubmission,
  normalizeVietnameseAnswer,
} from '../../server/arenaEngine.ts';
import { EDUCATIONAL_ASSET_REGISTRY } from '../heritage/core/artifacts/artifactCatalog';

interface SeededActor {
  id: string;
  token: string;
}

function seedUserWithSession(
  db: ReturnType<typeof createDatabase>,
  opts: { login: string; displayName: string; role: 'STUDENT' | 'TEACHER' | 'SUPER_ADMIN'; issuePassport?: boolean },
): SeededActor {
  const id = generateId('usr');
  const pwHash = hashPassword('TestPass123!');
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, character_created, school_intro_completed, passport_received, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', 1, 1, ?, ?, ?)`,
  ).run(
    id,
    opts.login,
    `${opts.login}@fpt.edu.vn`,
    opts.displayName,
    pwHash,
    opts.role,
    opts.issuePassport ? 1 : 0,
    nowIso,
    nowIso,
  );

  const rawToken = generateSessionToken();
  const expiresAt = new Date(Date.now() + 3600_000).toISOString();
  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, role, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(generateId('ses'), id, hashToken(rawToken), opts.role, expiresAt, nowIso);

  if (opts.issuePassport) {
    db.prepare(
      `INSERT INTO passports (passport_id, user_id, explorer_code, status, issued_at, updated_at, version)
       VALUES (?, ?, ?, 'ISSUED', datetime('now'), datetime('now'), 1)`,
    ).run(generateId('psp'), id, `EXP-${id.slice(-6).toUpperCase()}`);
  }

  return { id, token: rawToken };
}

test('Batch A: EducationalAssetRegistry exposes verified provenance metadata for stations', () => {
  assert.ok(EDUCATIONAL_ASSET_REGISTRY.length >= 4);
  for (const item of EDUCATIONAL_ASSET_REGISTRY) {
    assert.ok(item.assetId.length > 0);
    assert.ok(item.imageUrl.length > 0);
    assert.ok(item.source.length > 0);
    assert.ok(item.license.length > 0);
    assert.ok(item.gradeLevels.length > 0);
  }
});

test('Batch D Unit: Deterministic Caesar cipher, ITU Morse & anti-tamper scoring work accurately', () => {
  assert.equal(normalizeVietnameseAnswer('Sông Hương!'), 'SONG HUONG');
  assert.equal(encodeCaesar('HUE', 3), 'KXH');
  assert.equal(encodeToMorse('HUE'), '.... ..- .');

  const key = [
    { id: 'q1', expectedNormalized: 'HUE', displayAnswer: 'HUE', explanation: 'ok' },
    { id: 'q2', expectedNormalized: 'SEN', displayAnswer: 'SEN', explanation: 'ok' },
  ];
  const zeroCorrect = gradeArenaSubmission(key, { q1: 'WRONG', q2: 'WRONG' }, 10, 180);
  assert.equal(zeroCorrect.accuracyScore, 0);
  assert.equal(zeroCorrect.timeBonus, 0); // Time bonus ONLY on correct answers!

  const allCorrect = gradeArenaSubmission(key, { q1: 'Huế', q2: 'sen' }, 18, 180);
  assert.equal(allCorrect.accuracyScore, 800);
  assert.ok(allCorrect.timeBonus > 0 && allCorrect.timeBonus <= 200);
  assert.equal(allCorrect.totalScore, allCorrect.accuracyScore + allCorrect.timeBonus);
});

test('Batches B, C, D E2E: Multi-session grade access, multiplayer, social chat moderation & 1v1 arena', async () => {
  const db = createDatabase(':memory:');
  const app = createApiApp(db);
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const api = async (path: string, token: string, method = 'GET', body?: unknown) => {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json()) as Record<string, unknown>;
    return { status: res.status, json };
  };

  try {
    const admin = seedUserWithSession(db, { login: 'admin_v9', displayName: 'Quản trị V9', role: 'SUPER_ADMIN' });
    const teacher6 = seedUserWithSession(db, { login: 'gv_khoi6', displayName: 'Cô Lan (K6)', role: 'TEACHER' });
    const teacher8 = seedUserWithSession(db, { login: 'gv_khoi8', displayName: 'Thầy Nam (K8)', role: 'TEACHER' });
    const student6 = seedUserWithSession(db, {
      login: 'hs_6a1',
      displayName: 'Minh An 6A1',
      role: 'STUDENT',
      issuePassport: true,
    });
    const student8 = seedUserWithSession(db, {
      login: 'hs_8a1',
      displayName: 'Gia Bảo 8A1',
      role: 'STUDENT',
      issuePassport: true,
    });

    // === BATCH B: CLASS CREATION, SELECTION & SERVER-ENFORCED GRADE ACCESS ===
    const c6 = await api('/api/grade-access/classes', teacher6.token, 'POST', {
      classCode: '6A1',
      className: 'Lớp 6A1',
      gradeLevel: 6,
    });
    assert.equal(c6.status, 201);
    const class6Id = (c6.json.schoolClass as { id: string }).id;

    const c8 = await api('/api/grade-access/classes', teacher8.token, 'POST', {
      classCode: '8A1',
      className: 'Lớp 8A1',
      gradeLevel: 8,
    });
    assert.equal(c8.status, 201);
    const class8Id = (c8.json.schoolClass as { id: string }).id;

    assert.equal((await api('/api/grade-access/select-class', student6.token, 'POST', { classId: class6Id })).status, 200);
    assert.equal((await api('/api/grade-access/select-class', student8.token, 'POST', { classId: class8Id })).status, 200);

    // Grade 6 student tries to access Grade 8-only mission H08_M02 -> MUST return 403 GRADE_ACCESS_DENIED
    const blockedGrade8 = await api('/api/heritage/stations/HUE-08/quests/H08_M02', student6.token, 'PUT', {
      state: 'COMPLETED',
    });
    assert.equal(blockedGrade8.status, 403);
    assert.equal(blockedGrade8.json.code, 'GRADE_ACCESS_DENIED');

    // Grade 6 student accesses Grade 6 mission H08_M01 -> 200 OK
    const allowedGrade6 = await api('/api/heritage/stations/HUE-08/quests/H08_M01', student6.token, 'PUT', {
      state: 'COMPLETED',
    });
    assert.equal(allowedGrade6.status, 200);

    // Grade 8 student accesses Grade 8 mission H08_M02 -> 200 OK
    const allowedGrade8 = await api('/api/heritage/stations/HUE-08/quests/H08_M02', student8.token, 'PUT', {
      state: 'COMPLETED',
    });
    assert.equal(allowedGrade8.status, 200);

    // === BATCH C: MULTIPLAYER PRESENCE, FRIENDS, COMPANIONS, MODERATED CHAT ===
    const j1 = await api('/api/social/presence/join', student6.token, 'POST', { roomId: 'station_HUE-05', x: 30, y: 70 });
    assert.equal(j1.status, 200);
    const j2 = await api('/api/social/presence/join', student8.token, 'POST', { roomId: 'station_HUE-05', x: 65, y: 72 });
    assert.equal(j2.status, 200);
    assert.equal((j2.json.players as unknown[]).length, 2);

    // Re-join must NOT duplicate player
    const j2Again = await api('/api/social/presence/join', student8.token, 'POST', { roomId: 'station_HUE-05', x: 66, y: 72 });
    assert.equal((j2Again.json.players as unknown[]).length, 2);

    // Sync movement
    const mv = await api('/api/social/presence/move', student6.token, 'POST', {
      roomId: 'station_HUE-05',
      x: 44,
      y: 68,
      direction: 'RIGHT',
      animState: 'WALK',
    });
    assert.equal(mv.status, 200);

    // Chat before friendship must be rejected (403)
    const preFriendChat = await api('/api/social/chat/send', student6.token, 'POST', {
      channelType: 'FRIEND',
      targetId: student8.id,
      content: 'Chào bạn!',
    });
    assert.equal(preFriendChat.status, 403);

    // Friend request & accept
    const frReq = await api('/api/social/friends/request', student6.token, 'POST', { targetUserId: student8.id });
    assert.equal(frReq.status, 201);
    const friendshipId = String(frReq.json.friendshipId);
    const frAcc = await api('/api/social/friends/respond', student8.token, 'POST', {
      friendshipId,
      action: 'ACCEPTED',
    });
    assert.equal(frAcc.status, 200);

    // Companion group create, invite, accept, station invite
    const grp = await api('/api/social/companions/create', student6.token, 'POST', { maxSize: 4 });
    assert.equal(grp.status, 201);
    const groupId = String(grp.json.groupId);
    assert.equal(
      (await api(`/api/social/companions/${groupId}/invite`, student6.token, 'POST', { friendUserId: student8.id })).status,
      200,
    );
    assert.equal(
      (await api(`/api/social/companions/${groupId}/respond`, student8.token, 'POST', { action: 'ACCEPTED' })).status,
      200,
    );
    assert.equal(
      (
        await api(`/api/social/companions/${groupId}/invite-station`, student6.token, 'POST', {
          targetStationId: 'HUE-06',
          meetingPoint: 'Cổng Nhà Rường',
        })
      ).status,
      200,
    );

    // Valid learning chat succeeds & records audit trail
    const okChat = await api('/api/social/chat/send', student6.token, 'POST', {
      channelType: 'FRIEND',
      targetId: student8.id,
      content: 'Mình tìm thấy một hiện vật rồi!',
      roomId: 'station_HUE-05',
    });
    assert.equal(okChat.status, 201);

    // Moderation blocks phone number & external URL
    const phoneBlocked = await api('/api/social/chat/send', student6.token, 'POST', {
      channelType: 'FRIEND',
      targetId: student8.id,
      content: 'Gọi cho mình số 0912345678 nhé',
    });
    assert.equal(phoneBlocked.status, 422);
    assert.equal(phoneBlocked.json.code, 'MESSAGE_MODERATION_BLOCKED');

    const urlBlocked = await api('/api/social/chat/send', student6.token, 'POST', {
      channelType: 'FRIEND',
      targetId: student8.id,
      content: 'Vào https://example.com chơi đi',
    });
    assert.equal(urlBlocked.status, 422);

    // Teacher 6 can view class 6A1 chat history, CANNOT view Teacher 8's class 8A1
    const t6Own = await api(`/api/social/moderation/teacher/overview?classId=${class6Id}`, teacher6.token);
    assert.equal(t6Own.status, 200);
    assert.ok((t6Own.json.messages as unknown[]).length >= 1);

    const t6Forbidden = await api(`/api/social/moderation/teacher/overview?classId=${class8Id}`, teacher6.token);
    assert.equal(t6Forbidden.status, 403);
    assert.equal(t6Forbidden.json.code, 'TEACHER_CLASS_SCOPE_DENIED');

    // Admin adds keyword rule
    assert.equal(
      (await api('/api/social/moderation/admin/keywords', admin.token, 'POST', { keyword: 'spam_test', severity: 'BLOCK' })).status,
      201,
    );

    // Block prevents further messaging
    assert.equal((await api('/api/social/friends/block', student8.token, 'POST', { targetUserId: student6.id })).status, 200);
    const afterBlockChat = await api('/api/social/chat/send', student6.token, 'POST', {
      channelType: 'FRIEND',
      targetId: student8.id,
      content: 'Bạn ơi còn đó không?',
    });
    assert.equal(afterBlockChat.status, 403);

    // === BATCH D: REAL 1v1 CROSS-GRADE ARENA MATCH, ANTI-TAMPER SCORING, LEADERBOARD, BADGES & TOURNAMENT ===
    const createdMatch = await api('/api/arena/matches', student6.token, 'POST', {
      mode: 'DUEL_1V1',
      category: 'MORSE',
      difficulty: 'EASY',
    });
    assert.equal(createdMatch.status, 201);
    const matchId = String((createdMatch.json.match as { id: string }).id);

    // Student 8 (different grade!) joins -> server switches match to CROSS_GRADE fairness
    assert.equal((await api(`/api/arena/matches/${matchId}/join`, student8.token, 'POST')).status, 200);
    assert.equal((await api(`/api/arena/matches/${matchId}/ready`, student6.token, 'POST')).status, 200);
    const ready2 = await api(`/api/arena/matches/${matchId}/ready`, student8.token, 'POST');
    assert.equal(ready2.status, 200);
    assert.equal(ready2.json.status, 'IN_PROGRESS');

    // Verify GET match does NOT leak answerKey
    const liveMatch = await api(`/api/arena/matches/${matchId}`, student6.token);
    assert.equal('answerKey' in (liveMatch.json.match as Record<string, unknown>), false);
    assert.equal((liveMatch.json.match as { gradeScope: string }).gradeScope, 'CROSS_GRADE');

    // Student 6 submits all correct EASY Morse answers + frontend score tamper attempt (must be ignored!)
    const sub6 = await api(`/api/arena/matches/${matchId}/submit`, student6.token, 'POST', {
      score: 999999,
      answers: { 'mrs-1': 'HUE', 'mrs-2': 'SEN', 'mrs-3': 'NON LA' },
    });
    assert.equal(sub6.status, 200);
    const r6 = sub6.json.result as { accuracyScore: number; totalScore: number };
    assert.equal(r6.accuracyScore, 800);
    assert.ok(r6.totalScore <= 1000);
    assert.ok((sub6.json.newlyAwardedBadges as string[]).includes('MORSE_DECODER'));

    // Student 8 submits wrong answers -> 0 points & match completes
    const sub8 = await api(`/api/arena/matches/${matchId}/submit`, student8.token, 'POST', {
      answers: { 'mrs-1': 'WRONG', 'mrs-2': 'WRONG', 'mrs-3': 'WRONG' },
    });
    assert.equal(sub8.status, 200);
    assert.equal(sub8.json.matchStatus, 'COMPLETED');
    assert.equal((sub8.json.result as { totalScore: number }).totalScore, 0);

    // Leaderboard reflects result without leaking sensitive email/login
    const lb = await api('/api/arena/leaderboard?scope=PERSONAL', student6.token);
    assert.equal(lb.status, 200);
    const entries = lb.json.entries as Array<Record<string, unknown>>;
    assert.ok(entries.length >= 2);
    assert.equal(entries[0].playerId, student6.id);
    assert.equal('email' in entries[0], false);
    assert.equal('login_identifier' in entries[0], false);

    // Teacher creates and ends interclass tournament
    const trn = await api('/api/arena/tournaments', teacher6.token, 'POST', {
      title: 'Giải Đấu Trí Tuệ Di Sản Huế 2027',
      category: 'MIXED',
      allowedClassIds: [class6Id, class8Id],
      allowedGrades: [6, 8],
    });
    assert.equal(trn.status, 201);
    const tournamentId = String(trn.json.tournamentId);
    assert.equal((await api(`/api/arena/tournaments/${tournamentId}/end`, teacher6.token, 'POST')).status, 200);
  } finally {
    server.close();
    db.close();
  }
});