import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import { generateId, generateSessionToken, hashPassword, hashToken } from '../../server/security.ts';
import { V10_SCENE_SPATIAL_CONFIGS, isWalkablePoint } from '../heritage/core/scenes/WorldScaleSystem';
import { computeNavigationGuidance, sampleGuidanceMarkers } from '../world/NavigationGuidance';
import { TransitionController } from '../world/TransitionController';

async function startTestServer() {
  const db = createDatabase(':memory:');
  const app = createApiApp(db, { loginMaxAttempts: 50, registerMaxAttempts: 50 });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Failed to bind port');
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return {
    db,
    baseUrl,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      db.close();
    },
  };
}

async function apiJson(baseUrl: string, p: string, method = 'GET', body?: unknown, token?: string) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${p}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('V15.0 T03 & T12: NavigationGuidance avoids obstacles & auto-dismisses on arrival; TransitionController fires once per key', () => {
  const spatial = V10_SCENE_SPATIAL_CONFIGS.hue03NgoMonPlaza;
  const guidance = computeNavigationGuidance({
    playerFoot: { x: 48, y: 88 },
    targetPoint: { x: 50, y: 66 },
    targetLabel: 'Cô Minh Khuê',
    spatial,
    enabled: true,
  });
  assert.equal(guidance.active, true);
  assert.equal(guidance.arrived, false);
  for (const pt of guidance.waypoints) {
    assert.equal(isWalkablePoint(pt, spatial), true, 'Every guidance waypoint must avoid lotus ponds & obstacles');
  }
  const markers = sampleGuidanceMarkers(guidance.waypoints, 4.5);
  assert.ok(markers.length >= 2, 'Should produce glowing footstep/arrow markers along path');

  // Auto-dismiss on arrival
  const arrived = computeNavigationGuidance({
    playerFoot: { x: 50, y: 67 },
    targetPoint: { x: 50, y: 66 },
    spatial,
    enabled: true,
  });
  assert.equal(arrived.arrived, true);
  assert.equal(arrived.active, false);

  // TransitionController single-fire guard
  const tc = new TransitionController();
  const first = tc.triggerOnce('VIETNAM_TO_HUE', 'trip-001');
  assert.ok(first && first.durationMs >= 250 && first.durationMs <= 600);
  assert.equal(tc.triggerOnce('VIETNAM_TO_HUE', 'trip-001'), null, 'Must never replay same transition key');
});

test('V15.0 T13, T14, T15, T19, T20 E2E: Server Economy (Xu/Điểm persistence, single-deduction, refund) & Cross-Grade Eligibility Guard', async () => {
  const srv = await startTestServer();
  try {
    // Seed teacher + student directly in SQLite and verify real re-login via /api/auth/login
    const nowIso = new Date().toISOString();
    const teacherId = generateId('usr');
    const teacherToken = generateSessionToken();
    srv.db
      .prepare(
        `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, character_created, school_intro_completed, passport_received, created_at, updated_at)
         VALUES (?, 'gv_v15', 'gv_v15@fpt.edu.vn', 'Cô Lan Anh', ?, 'TEACHER', 'ACTIVE', 1, 1, 1, ?, ?)`,
      )
      .run(teacherId, hashPassword('Teacher@2027'), nowIso, nowIso);
    srv.db
      .prepare(`INSERT INTO sessions (id, user_id, token_hash, role, expires_at, created_at) VALUES (?, ?, ?, 'TEACHER', ?, ?)`)
      .run(generateId('ses'), teacherId, hashToken(teacherToken), new Date(Date.now() + 3600_000).toISOString(), nowIso);

    const studentUserId = generateId('usr');
    const studentToken = generateSessionToken();
    srv.db
      .prepare(
        `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, character_created, school_intro_completed, passport_received, created_at, updated_at)
         VALUES (?, 'minhanh_v15', 'minhanh_v15@fpt.edu.vn', 'Nguyễn Minh Anh', ?, 'STUDENT', 'ACTIVE', 1, 1, 1, ?, ?)`,
      )
      .run(studentUserId, hashPassword('Student@2027'), nowIso, nowIso);
    srv.db
      .prepare(`INSERT INTO sessions (id, user_id, token_hash, role, expires_at, created_at) VALUES (?, ?, ?, 'STUDENT', ?, ?)`)
      .run(generateId('ses'), studentUserId, hashToken(studentToken), new Date(Date.now() + 3600_000).toISOString(), nowIso);
    srv.db
      .prepare(
        `INSERT INTO student_class_memberships (student_id, school_id, class_id, grade_level, academic_year, membership_status)
         VALUES (?, 'FPT-SCHOOL-HUE', 'CLS-6A1', 6, '2026-2027', 'ACTIVE')`,
      )
      .run(studentUserId);

    // T13: New account starts with 0 Điểm Di sản and 200 Xu Di sản
    const w0 = await apiJson(srv.baseUrl, '/api/economy/wallet', 'GET', undefined, studentToken);
    assert.equal(w0.status, 200);
    assert.equal(w0.data.wallet.heritagePoints, 0);
    assert.equal(w0.data.wallet.heritageCoins, 200);

    // Reward mission first completion (+50 points, +30 coins) — duplicate txId must NOT double-reward
    const r1 = await apiJson(
      srv.baseUrl,
      '/api/economy/reward',
      'POST',
      { txId: 'mission_H01_M01_first', eventType: 'MISSION_FIRST_COMPLETE' },
      studentToken,
    );
    assert.equal(r1.data.applied, true);
    assert.equal(r1.data.wallet.heritagePoints, 50);
    assert.equal(r1.data.wallet.heritageCoins, 230);

    const r1Dup = await apiJson(
      srv.baseUrl,
      '/api/economy/reward',
      'POST',
      { txId: 'mission_H01_M01_first', eventType: 'MISSION_FIRST_COMPLETE' },
      studentToken,
    );
    assert.equal(r1Dup.data.applied, false);
    assert.equal(r1Dup.data.wallet.heritageCoins, 230);

    // T14: Buy shop item & transport ticket — single deduction per txId + single refund on failure
    const buyItem = await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'buy_non_la_01', kind: 'SHOP_ITEM', itemId: 'item_non_la_hue' },
      studentToken,
    );
    assert.equal(buyItem.status, 200);
    assert.equal(buyItem.data.wallet.heritageCoins, 195); // 230 - 35
    assert.ok(buyItem.data.wallet.ownedItemIds.includes('item_non_la_hue'));

    const buyTicket = await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'trip_taxi_01', kind: 'TRANSPORT_TICKET', transportMode: 'TAXI' },
      studentToken,
    );
    assert.equal(buyTicket.status, 200);
    assert.equal(buyTicket.data.wallet.heritageCoins, 155); // 195 - 40

    // Duplicate ticket charge with same txId must NOT deduct again
    const buyTicketDup = await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'trip_taxi_01', kind: 'TRANSPORT_TICKET', transportMode: 'TAXI' },
      studentToken,
    );
    assert.equal(buyTicketDup.data.applied, false);
    assert.equal(buyTicketDup.data.wallet.heritageCoins, 155);

    // Refund failed transport strictly once
    const ref1 = await apiJson(
      srv.baseUrl,
      '/api/economy/refund',
      'POST',
      { originalTxId: 'trip_taxi_01' },
      studentToken,
    );
    assert.equal(ref1.data.refunded, true);
    assert.equal(ref1.data.wallet.heritageCoins, 195);

    const ref2 = await apiJson(
      srv.baseUrl,
      '/api/economy/refund',
      'POST',
      { originalTxId: 'trip_taxi_01' },
      studentToken,
    );
    assert.equal(ref2.data.refunded, false);
    assert.equal(ref2.data.wallet.heritageCoins, 195);

    // T15: Re-login via /api/auth/login persists exact wallet balance & owned items from SQLite
    const reLogin = await apiJson(srv.baseUrl, '/api/auth/login', 'POST', {
      identifier: 'minhanh_v15',
      password: 'Student@2027',
    });
    assert.equal(reLogin.status, 200);
    const wAfter = await apiJson(
      srv.baseUrl,
      '/api/economy/wallet',
      'GET',
      undefined,
      reLogin.data.accessToken as string,
    );
    assert.equal(wAfter.data.wallet.heritageCoins, 195);
    assert.equal(wAfter.data.wallet.heritagePoints, 50);

    // T20: Ineligible student is strictly blocked (403) from Thử thách Vượt Giới Hạn
    const blockedStart = await apiJson(
      srv.baseUrl,
      '/api/arena/cross-grade/start',
      'POST',
      { targetGrade: 7, category: 'LOGIC' },
      studentToken,
    );
    assert.equal(blockedStart.status, 403);
    assert.equal(blockedStart.data.code, 'CROSS_GRADE_NOT_ELIGIBLE');

    // T19: Teacher approves student -> student can start isolated Thử thách Vượt Giới Hạn
    const approveRes = await apiJson(
      srv.baseUrl,
      '/api/arena/cross-grade/approve',
      'POST',
      { studentUserId, targetGrade: 7 },
      teacherToken,
    );
    assert.equal(approveRes.status, 200);

    const allowedStart = await apiJson(
      srv.baseUrl,
      '/api/arena/cross-grade/start',
      'POST',
      { targetGrade: 7, category: 'LOGIC' },
      studentToken,
    );
    assert.equal(allowedStart.status, 201);
    assert.equal(allowedStart.data.mode, 'CROSS_GRADE_CHALLENGE');
    assert.equal(allowedStart.data.preservesOfficialGrade, true);
    assert.ok(Array.isArray(allowedStart.data.prompts) && allowedStart.data.prompts.length > 0);
  } finally {
    await srv.close();
  }
});