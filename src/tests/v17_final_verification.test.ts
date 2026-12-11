import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { createApiApp } from '../../server/app.ts';
import { validateCharacterPayload } from '../../server/characterSchema.ts';
import { createDatabase } from '../../server/db.ts';
import { generateId, generateSessionToken, hashPassword, hashToken } from '../../server/security.ts';
import {
  COSTUME_REFERENCES,
  encodeDauChanAssetUrl,
  FPT_CAMPUS_REFERENCES,
  GEOGRAPHIC_MAP_REFERENCES,
  HUE03_SERVICE_REFERENCES,
  STATION_EDUCATIONAL_GALLERIES,
  STATION_VERIFIED_BACKDROPS,
  VEHICLE_REFERENCES,
} from '../world/assets/dauChanAssetCatalog.ts';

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
    role: 'STUDENT' | 'TEACHER' | 'SUPER_ADMIN';
    classCode?: string;
    coins?: number;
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
  if (opts.coins !== undefined) {
    db.prepare(
      `INSERT OR REPLACE INTO user_wallets (user_id, heritage_coins, total_coins_earned, total_coins_spent, updated_at)
       VALUES (?, ?, ?, 0, ?)`,
    ).run(userId, opts.coins, opts.coins, nowIso);
  }
  return { userId, token };
}

test('V17.0 — GitHub 320 assets, manifest V17.0 metadata, and single-encoded catalog paths resolve on disk', () => {
  const rootDir = process.cwd();
  const manifestPath = path.join(rootDir, 'asset-manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'asset-manifest.json must exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
    schemaVersion: string;
    summary: { githubTargetFileCount: number; syncedSuccessCount: number };
    assets: Array<{
      assetId: string;
      originalPath: string;
      publicUrl: string;
      functionalType: string;
      contentDescription: string;
      source: string;
      usageRights: string;
      verificationStatus: string;
    }>;
  };

  assert.equal(manifest.schemaVersion, 'V17.0');
  assert.equal(manifest.summary.githubTargetFileCount, 320);
  assert.equal(manifest.summary.syncedSuccessCount, 320);

  const githubEntries = manifest.assets.filter((a) => a.originalPath.startsWith('src/dauchandisan/'));
  assert.equal(githubEntries.length, 320, 'Manifest must index all 320 GitHub assets');

  for (const entry of githubEntries) {
    const absPath = path.join(rootDir, entry.originalPath);
    assert.ok(fs.existsSync(absPath), `Missing synced file: ${entry.originalPath}`);
    assert.ok(fs.statSync(absPath).size > 0, `Zero-byte synced file: ${entry.originalPath}`);
    assert.ok(!entry.publicUrl.includes('%25'), `Double-encoded URL detected: ${entry.publicUrl}`);
    assert.ok(Boolean(entry.functionalType), `Missing functionalType for ${entry.assetId}`);
    assert.ok(Boolean(entry.contentDescription), `Missing contentDescription for ${entry.assetId}`);
    assert.ok(Boolean(entry.source), `Missing source for ${entry.assetId}`);
    assert.ok(Boolean(entry.usageRights), `Missing usageRights for ${entry.assetId}`);
  }

  // Verify exact 7-folder counts match asset-manifest.json folderSummary (12/10/119/137/25/7/10 = 320)
  const expectedFolderCounts: Record<string, number> = {
    '00 ban do': 12,
    '01 truong fpt': 10,
    '03 boi canh 8 tram': 119,
    '04 hoc lieu 45 nhiem vu': 137,
    '05 dich vu tham quan': 25,
    '07 phuong tien': 7,
    '08 trang phuc phu kien': 10,
  };
  for (const [folder, expectedCount] of Object.entries(expectedFolderCounts)) {
    const actualCount = githubEntries.filter((e) =>
      e.originalPath.startsWith(`src/dauchandisan/${folder}/`),
    ).length;
    assert.equal(actualCount, expectedCount, `Exact file count mismatch for ${folder}`);
  }

  // Verify every curated asset in dauChanAssetCatalog.ts resolves to an existing non-zero file
  const curatedEntries = [
    ...Object.values(STATION_VERIFIED_BACKDROPS),
    ...Object.values(HUE03_SERVICE_REFERENCES).flat(),
    ...Object.values(STATION_EDUCATIONAL_GALLERIES).flat(),
    ...FPT_CAMPUS_REFERENCES,
    ...Object.values(VEHICLE_REFERENCES),
    ...Object.values(COSTUME_REFERENCES),
  ];
  assert.ok(curatedEntries.length >= 45, 'Catalog must expose curated verified assets across stations, FPT campus, vehicles, costumes & services');
  assert.equal(STATION_EDUCATIONAL_GALLERIES['HUE-08'].length, 6, 'HUE-08 must expose 6 verified Thương Bạc site references');
  for (const item of curatedEntries) {
    assert.equal(item.publicUrl, encodeDauChanAssetUrl(item.originalPath));
    assert.ok(!item.publicUrl.includes('%25'), `Double-encoded curated URL: ${item.publicUrl}`);
    const abs = path.join(rootDir, item.originalPath);
    assert.ok(fs.existsSync(abs) && fs.statSync(abs).size > 0, `Curated file missing on disk: ${item.originalPath}`);
  }

  for (const mapUrl of Object.values(GEOGRAPHIC_MAP_REFERENCES)) {
    assert.ok(!mapUrl.includes('%25'), `Double-encoded map URL: ${mapUrl}`);
    const rel = mapUrl
      .replace(/^\/+/, '')
      .split('/')
      .map((s) => decodeURIComponent(s))
      .join('/');
    const abs = path.join(rootDir, rel);
    assert.ok(fs.existsSync(abs) && fs.statSync(abs).size > 0, `Map file missing on disk: ${rel}`);
  }
});

test('V17.0 — All 8 facial expressions validate and persist via /api/character/me', async () => {
  const srv = await startServer();
  try {
    const student = seedUser(srv.db, {
      loginId: 'v17_face_student',
      email: 'v17.face@student.fpt.edu.vn',
      displayName: 'Minh Khôi V17',
      role: 'STUDENT',
      classCode: '6A1',
    });

    const expressions = [
      'face_neutral',
      'face_cheerful',
      'face_smiling',
      'face_surprised',
      'face_focused',
      'face_thinking',
      'face_confused',
      'face_proud',
    ] as const;

    for (const faceId of expressions) {
      const payload = {
        displayName: 'Minh Khôi',
        baseCharacterId: 'student_boy_default',
        gender: 'MALE',
        skinToneId: 'skin_warm',
        hairStyleId: 'hair_short_neat',
        hairColorId: 'hair_chestnut',
        faceId,
        outfitId: 'uniform_default',
        accessoryIds: [],
        animationProfileId: 'student_idle_v1',
      };
      const checked = validateCharacterPayload(payload);
      assert.equal(checked.ok, true, `Schema must accept ${faceId}`);

      const saveRes = await reqJson(
        srv.baseUrl,
        '/api/character/me',
        'POST',
        payload,
        student.token,
      );
      assert.ok(saveRes.status === 200 || saveRes.status === 201, `Save must succeed for ${faceId}`);

      const getRes = await reqJson(srv.baseUrl, '/api/character/me', 'GET', undefined, student.token);
      assert.equal(getRes.status, 200);
      assert.equal(getRes.data.character?.faceId, faceId, `Persisted faceId must match ${faceId}`);
    }

    const hairStyles = [
      'hair_default',
      'hair_short_neat',
      'hair_side_part',
      'hair_layer_soft',
      'hair_comma_bangs',
      'hair_wavy_medium',
      'hair_ponytail_high',
      'hair_low_ponytail',
      'hair_bob_classic',
      'hair_twin_braids',
      'hair_sporty_spiky',
      'hair_long_straight',
    ] as const;

    for (const hairStyleId of hairStyles) {
      const payload = {
        displayName: 'Minh Khôi',
        baseCharacterId: 'student_girl_default',
        gender: 'FEMALE',
        skinToneId: 'skin_natural',
        hairStyleId,
        hairColorId: 'hair_dark_espresso',
        faceId: 'face_proud',
        outfitId: 'uniform_default',
        accessoryIds: [],
        animationProfileId: 'student_idle_v1',
      };
      const checked = validateCharacterPayload(payload);
      assert.equal(checked.ok, true, `Schema must accept ${hairStyleId}`);

      const saveRes = await reqJson(
        srv.baseUrl,
        '/api/character/me',
        'POST',
        payload,
        student.token,
      );
      assert.ok(saveRes.status === 200 || saveRes.status === 201, `Save must succeed for ${hairStyleId}`);

      const getRes = await reqJson(srv.baseUrl, '/api/character/me', 'GET', undefined, student.token);
      assert.equal(getRes.status, 200);
      assert.equal(
        getRes.data.character?.hairStyleId,
        hairStyleId,
        `Persisted hairStyleId must match ${hairStyleId}`,
      );
    }
  } finally {
    await srv.close();
  }
});

test('V17.0 — Admin Email Settings local API RBAC & config status check', async () => {
  const srv = await startServer();
  try {
    const student = seedUser(srv.db, {
      loginId: 'v17_email_stu',
      email: 'v17.email.stu@student.fpt.edu.vn',
      displayName: 'Học sinh thử RBAC',
      role: 'STUDENT',
      classCode: '7A1',
    });
    const admin = seedUser(srv.db, {
      loginId: 'v17_email_admin',
      email: 'v17.email.admin@fpt.edu.vn',
      displayName: 'Quản trị hệ thống',
      role: 'SUPER_ADMIN',
    });

    const denied = await reqJson(srv.baseUrl, '/api/admin/email-settings', 'GET', undefined, student.token);
    assert.equal(denied.status, 403, 'Students must not access admin email settings');

    const ok = await reqJson(srv.baseUrl, '/api/admin/email-settings', 'GET', undefined, admin.token);
    assert.equal(ok.status, 200, 'Admin must be able to read local email settings');
    assert.equal(ok.data.ok, true);
    assert.ok(ok.data.providerStatus, 'Admin email settings payload must include providerStatus');
    assert.ok(Array.isArray(ok.data.logs), 'Admin email settings payload must include logs array');

    const badPut = await reqJson(srv.baseUrl, '/api/admin/email-settings', 'PUT', { senderName: 'X' }, admin.token);
    assert.equal(badPut.status, 400, 'Short senderName must be rejected');

    const goodPut = await reqJson(
      srv.baseUrl,
      '/api/admin/email-settings',
      'PUT',
      { senderName: 'Dấu Chân Di Sản FPT Huế' },
      admin.token,
    );
    assert.equal(goodPut.status, 200, 'Valid senderName update must succeed');
  } finally {
    await srv.close();
  }
});

test('V17.0 — Teacher Tournament schedule + standings and 5-state Cross-Grade Request & Approval workflow', async () => {
  const srv = await startServer();
  try {
    const teacher = seedUser(srv.db, {
      loginId: 'v17_teacher',
      email: 'v17.teacher@fpt.edu.vn',
      displayName: 'Cô Lan Di Sản',
      role: 'TEACHER',
    });
    const student = seedUser(srv.db, {
      loginId: 'v17_student_g6',
      email: 'v17.g6@student.fpt.edu.vn',
      displayName: 'Gia Bảo 6A1',
      role: 'STUDENT',
      classCode: '6A1',
    });

    // 1. Teacher creates a scheduled tournament and queries standings
    const trnRes = await reqJson(
      srv.baseUrl,
      '/api/arena/tournaments',
      'POST',
      {
        title: 'Giải Giải Mã Di Sản V17',
        category: 'LOGIC',
        allowedGrades: [6, 7, 8],
        startsAt: '2026-12-10T08:00:00.000Z',
        endsAt: '2026-12-20T17:00:00.000Z',
      },
      teacher.token,
    );
    assert.equal(trnRes.status, 201);
    const tournamentId = trnRes.data.tournamentId as string;

    const standingsRes = await reqJson(
      srv.baseUrl,
      `/api/arena/tournaments/${tournamentId}/standings`,
      'GET',
      undefined,
      teacher.token,
    );
    assert.equal(standingsRes.status, 200);
    assert.equal(standingsRes.data.ok, true);
    assert.ok(Array.isArray(standingsRes.data.standings));

    // 2. Student initial cross-grade status is NOT_ELIGIBLE
    const elig0 = await reqJson(
      srv.baseUrl,
      '/api/arena/cross-grade/eligibility?targetGrade=7',
      'GET',
      undefined,
      student.token,
    );
    assert.equal(elig0.status, 200);
    assert.equal(elig0.data.status, 'NOT_ELIGIBLE');
    assert.equal(elig0.data.eligible, false);

    // 3. Student submits teacher approval request -> status becomes PENDING_APPROVAL
    const reqRes = await reqJson(
      srv.baseUrl,
      '/api/arena/cross-grade/request',
      'POST',
      { targetGrade: 7, note: 'Em muốn thử sức kiến thức lịch sử lớp 7 ạ!' },
      student.token,
    );
    assert.equal(reqRes.status, 201);
    assert.equal(reqRes.data.status, 'PENDING_APPROVAL');
    const requestId = reqRes.data.requestId as string;

    const eligPending = await reqJson(
      srv.baseUrl,
      '/api/arena/cross-grade/eligibility?targetGrade=7',
      'GET',
      undefined,
      student.token,
    );
    assert.equal(eligPending.data.status, 'PENDING_APPROVAL');
    assert.equal(eligPending.data.eligible, false);

    // 4. Teacher views queue and approves request -> status becomes APPROVED
    const listRes = await reqJson(
      srv.baseUrl,
      '/api/arena/teacher/cross-grade-requests',
      'GET',
      undefined,
      teacher.token,
    );
    assert.equal(listRes.status, 200);
    assert.ok(listRes.data.requests.some((r: { id: string }) => r.id === requestId));

    const reviewRes = await reqJson(
      srv.baseUrl,
      `/api/arena/teacher/cross-grade-requests/${requestId}/review`,
      'POST',
      { decision: 'APPROVE', reviewNote: 'Đồng ý cho em thử sức.' },
      teacher.token,
    );
    assert.equal(reviewRes.status, 200);
    assert.equal(reviewRes.data.status, 'APPROVED');
    assert.equal(reviewRes.data.preservesOfficialGrade, true);

    const eligApproved = await reqJson(
      srv.baseUrl,
      '/api/arena/cross-grade/eligibility?targetGrade=7',
      'GET',
      undefined,
      student.token,
    );
    assert.equal(eligApproved.data.status, 'APPROVED');
    assert.equal(eligApproved.data.eligible, true);

    // 5. Student starts & submits cross-grade challenge -> official grade preserved
    const startRes = await reqJson(
      srv.baseUrl,
      '/api/arena/cross-grade/start',
      'POST',
      { targetGrade: 7, category: 'LOGIC' },
      student.token,
    );
    assert.equal(startRes.status, 201);
    assert.equal(startRes.data.preservesOfficialGrade, true);
    assert.equal(startRes.data.currentGrade, 6);
    assert.equal(startRes.data.targetGrade, 7);
  } finally {
    await srv.close();
  }
});

test('V17.0 — HUE-03 vending drink purchase + consume and transport fare invariants', async () => {
  const srv = await startServer();
  try {
    const student = seedUser(srv.db, {
      loginId: 'v17_drink_student',
      email: 'v17.drink@student.fpt.edu.vn',
      displayName: 'An Nhiên',
      role: 'STUDENT',
      classCode: '6A1',
      coins: 120,
    });

    const state0 = await reqJson(srv.baseUrl, '/api/economy/hue03/tour-state', 'GET', undefined, student.token);
    assert.equal(state0.status, 200);
    const drinks = state0.data.catalog.filter((i: { category: string }) => i.category === 'DRINK');
    assert.equal(drinks.length, 3, 'Vending catalog must include 3 Hue drinks');
    const firstDrink = drinks[0] as { itemId: string; priceCoins: number };

    const buyRes = await reqJson(
      srv.baseUrl,
      '/api/economy/hue03/buy-drink',
      'POST',
      { txId: 'v17_test_drink_1', itemId: firstDrink.itemId },
      student.token,
    );
    assert.equal(buyRes.status, 200);
    assert.equal(buyRes.data.ok, true);

    const drinkRes = await reqJson(
      srv.baseUrl,
      '/api/economy/hue03/use-drink',
      'POST',
      { itemId: firstDrink.itemId },
      student.token,
    );
    assert.equal(drinkRes.status, 200);
    assert.equal(drinkRes.data.ok, true);

    const walletRes = await reqJson(srv.baseUrl, '/api/economy/wallet', 'GET', undefined, student.token);
    assert.equal(walletRes.status, 200);
    const fares = walletRes.data.transportFares as Array<{ modeKey: string; coinCost: number }>;
    assert.equal(fares.find((f) => f.modeKey === 'WALK')?.coinCost, 0);
    assert.equal(fares.find((f) => f.modeKey === 'SCHOOL_SHUTTLE')?.coinCost, 0);
    assert.equal(fares.find((f) => f.modeKey === 'BICYCLE')?.coinCost, 10);
  } finally {
    await srv.close();
  }
});
