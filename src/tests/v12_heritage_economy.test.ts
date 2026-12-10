import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import { generateId, generateSessionToken, hashPassword, hashToken } from '../../server/security.ts';
import { travelRouteManager } from '../world/TravelRouteManager';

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

function seedUserWithSession(
  db: ReturnType<typeof createDatabase>,
  opts: {
    loginIdentifier: string;
    email: string;
    displayName: string;
    role: 'STUDENT' | 'TEACHER' | 'SUPER_ADMIN';
    classCode?: string | null;
  },
) {
  const nowIso = new Date().toISOString();
  const userId = generateId('usr');
  const token = generateSessionToken();
  db.prepare(
    `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, class_code, character_created, school_intro_completed, passport_received, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?, 1, 1, 0, ?, ?)`,
  ).run(
    userId,
    opts.loginIdentifier,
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
  if (opts.role === 'STUDENT') {
    db.prepare(
      `INSERT INTO characters (id, user_id, display_name, base_character_id, gender, skin_tone_id, hair_style_id, hair_color_id, face_id, outfit_id, accessory_ids_json, animation_profile_id, version, created_at, updated_at)
       VALUES (?, ?, ?, 'char_female_base', 'FEMALE', 'skin_warm', 'hair_long', 'hair_black', 'face_smile', 'uniform_default', '[]', 'student_default', 1, ?, ?)`,
    ).run(generateId('chr'), userId, opts.displayName, nowIso, nowIso);
  }
  return { userId, token };
}

test('V12.0 Economy: Three independent resources, one-time welcome bonus, idempotent rewards, side quests, and anti-farm daily cap', async () => {
  const srv = await startTestServer();
  try {
    const student = seedUserWithSession(srv.db, {
      loginIdentifier: 'hs_v12_01',
      email: 'hs_v12_01@fpt.edu.vn',
      displayName: 'Trần Gia Hân',
      role: 'STUDENT',
      classCode: 'HUE7A1',
    });

    // 1. Initial wallet grants 200 xu once and 0 points
    const w0 = await apiJson(srv.baseUrl, '/api/economy/wallet', 'GET', undefined, student.token);
    assert.equal(w0.status, 200);
    assert.equal(w0.data.wallet.heritageCoins, 200);
    assert.equal(w0.data.wallet.heritagePoints, 0);
    assert.equal(w0.data.wallet.stampCount, 0);

    // Calling WELCOME_BONUS manually cannot re-grant
    const dupWelcome = await apiJson(
      srv.baseUrl,
      '/api/economy/reward',
      'POST',
      { txId: 'manual_welcome_hack', eventType: 'WELCOME_BONUS' },
      student.token,
    );
    assert.equal(dupWelcome.data.applied, false);
    assert.equal(dupWelcome.data.wallet.heritageCoins, 200);

    // 2. First Passport Claim grants +20 points, +50 coins (idempotent)
    const nowIso = new Date().toISOString();
    srv.db
      .prepare(
        `INSERT INTO library_progress (
           user_id, active_scene_id, current_mission_id, mission_status,
           library_intro_started, librarian_met, dialogue_completed,
           passport_received, rules_reviewed, library_intro_completed,
           world_map_unlocked, last_valid_x, last_valid_y, updated_at
         ) VALUES (?, 'SC-05', 'INTRO-LIBRARY-001', 'IN_PROGRESS', 1, 1, 0, 0, 0, 0, 0, 56.0, 74.0, ?)`,
      )
      .run(student.userId, nowIso);
    const issue1 = await apiJson(srv.baseUrl, '/api/passport/issue', 'POST', {}, student.token);
    assert.equal(issue1.status, 201);
    const wAfterPassport = await apiJson(srv.baseUrl, '/api/economy/wallet', 'GET', undefined, student.token);
    assert.equal(wAfterPassport.data.wallet.heritagePoints, 20);
    assert.equal(wAfterPassport.data.wallet.heritageCoins, 250);

    // Repeat passport claim does NOT grant again
    const issue2 = await apiJson(srv.baseUrl, '/api/passport/issue', 'POST', {}, student.token);
    assert.equal(issue2.status, 200);
    const wAfterPassport2 = await apiJson(srv.baseUrl, '/api/economy/wallet', 'GET', undefined, student.token);
    assert.equal(wAfterPassport2.data.wallet.heritageCoins, 250);

    // 3. Educational Side Quest: 7 seeded quests, wrong answer = 0 xu, correct = +20 pts / +15 xu, replay = 0 extra xu
    const sqList = await apiJson(srv.baseUrl, '/api/economy/side-quests', 'GET', undefined, student.token);
    assert.equal(sqList.status, 200);
    assert.equal(sqList.data.quests.length, 7);
    assert.equal(sqList.data.quests[0].prompt.correctIndex, undefined, 'Must never leak correctIndex');

    const sqWrong = await apiJson(
      srv.baseUrl,
      '/api/economy/side-quests/sq_heritage_riddle/submit',
      'POST',
      { selectedIndex: 0 },
      student.token,
    );
    assert.equal(sqWrong.status, 200);
    assert.equal(sqWrong.data.correct, false);
    assert.equal(sqWrong.data.wallet.heritageCoins, 250);

    const sqRight = await apiJson(
      srv.baseUrl,
      '/api/economy/side-quests/sq_heritage_riddle/submit',
      'POST',
      { selectedIndex: 1 },
      student.token,
    );
    assert.equal(sqRight.status, 200);
    assert.equal(sqRight.data.correct, true);
    assert.equal(sqRight.data.rewardApplied, true);
    assert.equal(sqRight.data.wallet.heritagePoints, 40); // 20 + 20
    assert.equal(sqRight.data.wallet.heritageCoins, 265); // 250 + 15

    // Replay same side quest for review -> allowed, 0 extra coins
    const sqReplay = await apiJson(
      srv.baseUrl,
      '/api/economy/side-quests/sq_heritage_riddle/submit',
      'POST',
      { selectedIndex: 1 },
      student.token,
    );
    assert.equal(sqReplay.data.correct, true);
    assert.equal(sqReplay.data.alreadyCompleted, true);
    assert.equal(sqReplay.data.rewardApplied, false);
    assert.equal(sqReplay.data.wallet.heritageCoins, 265);

    // 4. Arena Match Daily Cap (default 5/day)
    for (let i = 1; i <= 5; i++) {
      const r = await apiJson(
        srv.baseUrl,
        '/api/economy/reward',
        'POST',
        { txId: `arena_cap_test_${i}`, eventType: 'ARENA_MATCH_COMPLETE' },
        student.token,
      );
      assert.equal(r.data.applied, true);
    }
    const capped = await apiJson(
      srv.baseUrl,
      '/api/economy/reward',
      'POST',
      { txId: 'arena_cap_test_6', eventType: 'ARENA_MATCH_COMPLETE' },
      student.token,
    );
    assert.equal(capped.data.applied, false);
    assert.equal(capped.data.capped, true);
  } finally {
    await srv.close();
  }
});

test('V12.0 Economy: Transport route validation, atomic single charge, refund once, free fallback at 0 xu, Shop purchase & avatar equip persistence', async () => {
  const srv = await startTestServer();
  try {
    const student = seedUserWithSession(srv.db, {
      loginIdentifier: 'hs_v12_02',
      email: 'hs_v12_02@fpt.edu.vn',
      displayName: 'Lê Minh Khôi',
      role: 'STUDENT',
    });

    // Ensure wallet initialized (200 xu)
    const w0 = await apiJson(srv.baseUrl, '/api/economy/wallet', 'GET', undefined, student.token);
    assert.equal(w0.data.wallet.heritageCoins, 200);

    // Verify client route manager distinguishes land vs waterway routes
    const hue03Route = travelRouteManager.getRouteToStation('HUE-03');
    const hue03Opts = travelRouteManager.getTransportOptionsForRoute(hue03Route, 200);
    assert.equal(hue03Opts.some((o) => o.mode === 'DRAGON_BOAT'), false, 'HUE-03 must NOT show Dragon Boat');
    assert.equal(hue03Opts.find((o) => o.mode === 'CYCLO')?.pointCost, 25);
    assert.equal(hue03Opts.find((o) => o.mode === 'ELECTRIC_CAR')?.pointCost, 35);

    const hue02Route = travelRouteManager.getRouteToStation('HUE-02');
    const hue02Opts = travelRouteManager.getTransportOptionsForRoute(hue02Route, 200);
    assert.equal(hue02Opts.find((o) => o.mode === 'DRAGON_BOAT')?.pointCost, 50);

    // Server strictly blocks Dragon Boat on non-waterway HUE-03
    const badBoat = await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'trip_bad_boat_01', kind: 'TRANSPORT_TICKET', transportMode: 'DRAGON_BOAT', stationId: 'HUE-03' },
      student.token,
    );
    assert.equal(badBoat.status, 400);
    assert.equal(badBoat.data.code, 'ROUTE_VEHICLE_MISMATCH');

    // Server allows Dragon Boat on waterway HUE-02 (-50 xu -> 150 xu)
    const okBoat = await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'trip_ok_boat_01', kind: 'TRANSPORT_TICKET', transportMode: 'DRAGON_BOAT', stationId: 'HUE-02' },
      student.token,
    );
    assert.equal(okBoat.status, 200);
    assert.equal(okBoat.data.wallet.heritageCoins, 150);

    // Duplicate retry with same txId does NOT double charge
    const dupBoat = await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'trip_ok_boat_01', kind: 'TRANSPORT_TICKET', transportMode: 'DRAGON_BOAT', stationId: 'HUE-02' },
      student.token,
    );
    assert.equal(dupBoat.status, 200);
    assert.equal(dupBoat.data.applied, false);
    assert.equal(dupBoat.data.wallet.heritageCoins, 150);

    // Single refund restores 50 xu back to 200 xu
    const refund1 = await apiJson(
      srv.baseUrl,
      '/api/economy/refund',
      'POST',
      { originalTxId: 'trip_ok_boat_01' },
      student.token,
    );
    assert.equal(refund1.data.refunded, true);
    assert.equal(refund1.data.wallet.heritageCoins, 200);

    const refund2 = await apiJson(
      srv.baseUrl,
      '/api/economy/refund',
      'POST',
      { originalTxId: 'trip_ok_boat_01' },
      student.token,
    );
    assert.equal(refund2.data.refunded, false);
    assert.equal(refund2.data.wallet.heritageCoins, 200);

    // Shop: Equip before owning is blocked (403)
    const equipUnowned = await apiJson(
      srv.baseUrl,
      '/api/economy/equip',
      'POST',
      { itemId: 'shop_trang_phuc_da_ngoai', equip: true },
      student.token,
    );
    assert.equal(equipUnowned.status, 403);
    assert.equal(equipUnowned.data.code, 'ITEM_NOT_OWNED');

    // Buy Trang phục dã ngoại (180 xu -> 20 xu left; points remain unchanged at 0!)
    const buyOutfit = await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'buy_fieldtrip_01', kind: 'SHOP_ITEM', itemId: 'shop_trang_phuc_da_ngoai', priceCoins: 1 }, // fake client price ignored
      student.token,
    );
    assert.equal(buyOutfit.status, 200);
    assert.equal(buyOutfit.data.wallet.heritageCoins, 20);
    assert.equal(buyOutfit.data.wallet.heritagePoints, 0);

    // Buying duplicate permanent item rejected (409)
    const buyOutfitAgain = await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'buy_fieldtrip_02', kind: 'SHOP_ITEM', itemId: 'shop_trang_phuc_da_ngoai' },
      student.token,
    );
    assert.equal(buyOutfitAgain.status, 409);
    assert.equal(buyOutfitAgain.data.code, 'ALREADY_OWNED');

    // Buying item exceeding balance (250 xu > 20 xu) rejected cleanly without negative balance
    const tooExpensive = await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'buy_aodai_01', kind: 'SHOP_ITEM', itemId: 'shop_ao_dai_hue' },
      student.token,
    );
    assert.equal(tooExpensive.status, 400);
    assert.equal(tooExpensive.data.code, 'INSUFFICIENT_COINS');

    // Never auto-equipped on purchase; explicit equip persists to characters table
    const charBefore = await apiJson(srv.baseUrl, '/api/character/me', 'GET', undefined, student.token);
    assert.equal(charBefore.data.character.outfitId, 'uniform_default');

    const equipOk = await apiJson(
      srv.baseUrl,
      '/api/economy/equip',
      'POST',
      { itemId: 'shop_trang_phuc_da_ngoai', equip: true },
      student.token,
    );
    assert.equal(equipOk.status, 200);
    assert.equal(equipOk.data.character.outfitId, 'outfit_field_trip');

    // Drain remaining 20 xu (BUS ticket 20 xu) -> 0 xu balance, free SCHOOL_SHUTTLE still works!
    await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'trip_bus_drain', kind: 'TRANSPORT_TICKET', transportMode: 'BUS', stationId: 'HUE-03' },
      student.token,
    );

    const freeShuttle = await apiJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'trip_free_shuttle_0xu', kind: 'TRANSPORT_TICKET', transportMode: 'SCHOOL_SHUTTLE', stationId: 'HUE-03' },
      student.token,
    );
    assert.equal(freeShuttle.status, 200);
    assert.equal(freeShuttle.data.wallet.heritageCoins, 0);
  } finally {
    await srv.close();
  }
});

test('V12.0 Economy RBAC: Admin configuration + audited manual adjustment, Student forbidden, Teacher read-only overview', async () => {
  const srv = await startTestServer();
  try {
    const admin = seedUserWithSession(srv.db, {
      loginIdentifier: 'admin_v12',
      email: 'admin_v12@fpt.edu.vn',
      displayName: 'Quản trị Di sản',
      role: 'SUPER_ADMIN',
    });
    const teacher = seedUserWithSession(srv.db, {
      loginIdentifier: 'gv_v12',
      email: 'gv_v12@fpt.edu.vn',
      displayName: 'Thầy Quốc Bảo',
      role: 'TEACHER',
    });
    const student = seedUserWithSession(srv.db, {
      loginIdentifier: 'hs_v12_03',
      email: 'hs_v12_03@fpt.edu.vn',
      displayName: 'Phạm Bảo Ngọc',
      role: 'STUDENT',
      classCode: 'HUE8B1',
    });

    // Seed teacher class matching student's class_code
    const nowIso = new Date().toISOString();
    srv.db
      .prepare(
        `INSERT INTO teacher_classes (class_id, teacher_user_id, class_name, grade_band, join_code, school_year, created_at, updated_at)
         VALUES (?, ?, 'Lớp 8B1', 'GRADE_8', 'HUE8B1', '2026-2027', ?, ?)`,
      )
      .run(generateId('cls'), teacher.userId, nowIso, nowIso);

    // Student & Teacher cannot access Admin Economy endpoints
    const studentAdminAttempt = await apiJson(srv.baseUrl, '/api/economy/admin/overview', 'GET', undefined, student.token);
    assert.equal(studentAdminAttempt.status, 403);
    const teacherAdminAttempt = await apiJson(srv.baseUrl, '/api/economy/admin/overview', 'GET', undefined, teacher.token);
    assert.equal(teacherAdminAttempt.status, 403);

    // Admin updates CYCLO fare to 30 xu; WALK stays locked at 0 xu
    const fareUpdate = await apiJson(
      srv.baseUrl,
      '/api/economy/admin/fares',
      'PUT',
      { modeKey: 'CYCLO', coinCost: 30, enabled: true },
      admin.token,
    );
    assert.equal(fareUpdate.status, 200);
    assert.equal(fareUpdate.data.fare.coinCost, 30);

    const walkLock = await apiJson(
      srv.baseUrl,
      '/api/economy/admin/fares',
      'PUT',
      { modeKey: 'WALK', coinCost: 99, enabled: false },
      admin.token,
    );
    assert.equal(walkLock.data.fare.coinCost, 0);
    assert.equal(walkLock.data.fare.enabled, true);

    // Admin adjusts student balance (+75 xu) with mandatory reason -> logged in admin_audit_logs
    const badAdjust = await apiJson(
      srv.baseUrl,
      '/api/economy/admin/adjust-balance',
      'POST',
      { targetUserId: student.userId, coinsDelta: 75, reason: 'ok' },
      admin.token,
    );
    assert.equal(badAdjust.status, 400);

    const okAdjust = await apiJson(
      srv.baseUrl,
      '/api/economy/admin/adjust-balance',
      'POST',
      { targetUserId: student.userId, coinsDelta: 75, reason: 'Hoàn bù xu do lỗi kết nối phòng tin học' },
      admin.token,
    );
    assert.equal(okAdjust.status, 200);
    assert.equal(okAdjust.data.wallet.heritageCoins, 275);

    const auditRow = srv.db
      .prepare(`SELECT action_type, summary FROM admin_audit_logs WHERE action_type = 'ECONOMY_BALANCE_ADJUSTED'`)
      .get() as { action_type: string; summary: string } | undefined;
    assert.ok(auditRow && auditRow.summary.includes('+75'));

    // Teacher read-only overview returns explicit non-grading policyNotice & scoped class student
    const teacherOverview = await apiJson(srv.baseUrl, '/api/economy/teacher/overview', 'GET', undefined, teacher.token);
    assert.equal(teacherOverview.status, 200);
    assert.ok(teacherOverview.data.policyNotice.includes('KHÔNG dùng để đánh giá'));
    assert.equal(teacherOverview.data.students.length, 1);
    assert.equal(teacherOverview.data.students[0].heritageCoins, 275);
  } finally {
    await srv.close();
  }
});
