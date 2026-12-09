import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import { generateId, generateSessionToken, hashPassword, hashToken } from '../../server/security.ts';
import { LIBRARY_SCENE_METADATA } from '../features/library/LibrarySceneConfig';
import { HERITAGE_ARTIFACT_CATALOG } from '../heritage/core/artifacts/artifactCatalog';
import { computeSequentialMissionStatuses } from '../heritage/core/journey/missionSequenceController';

test('V11.1 §5: All 13 official FPT School Huế classes (6A1..6A6, 7A1..7A5, 8A1..8A2) are seeded idempotently', () => {
  const db = createDatabase(':memory:');
  try {
    const rows = db.prepare(`SELECT class_code, grade_level FROM school_classes ORDER BY grade_level, class_code`).all() as Array<{
      class_code: string;
      grade_level: number;
    }>;
    assert.equal(rows.length, 13);
    const codes = rows.map((r) => r.class_code);
    for (const expected of ['6A1', '6A2', '6A3', '6A4', '6A5', '6A6', '7A1', '7A2', '7A3', '7A4', '7A5', '8A1', '8A2']) {
      assert.ok(codes.includes(expected), `Missing official class ${expected}`);
    }
  } finally {
    db.close();
  }
});

test('V11.1 §7: Sequential mission lock enforces NPC-first and strict step-by-step progression', () => {
  const track = ['H08_M02', 'H08_M03', 'H08_M05'];

  // Before meeting NPC -> all LOCKED
  const beforeNpc = computeSequentialMissionStatuses(track, [], false);
  assert.deepEqual(beforeNpc, { H08_M02: 'LOCKED', H08_M03: 'LOCKED', H08_M05: 'LOCKED' });

  // After meeting NPC -> only first mission AVAILABLE
  const afterNpc = computeSequentialMissionStatuses(track, [], true);
  assert.deepEqual(afterNpc, { H08_M02: 'AVAILABLE', H08_M03: 'LOCKED', H08_M05: 'LOCKED' });

  // After completing M1 -> M1 COMPLETED (reviewable), M2 AVAILABLE, M3 LOCKED
  const afterM1 = computeSequentialMissionStatuses(track, ['H08_M02'], true);
  assert.deepEqual(afterM1, { H08_M02: 'COMPLETED', H08_M03: 'AVAILABLE', H08_M05: 'LOCKED' });
});

test('V11.1 §11 & §14: Verified modern FPT Library photo & real heritage photos exist on disk and in catalog', () => {
  assert.equal(LIBRARY_SCENE_METADATA.assets.interiorBg, '/assets/verified/fpt_hue_library_modern.jpg');

  const verifiedDir = path.resolve(process.cwd(), 'public', 'assets', 'verified');
  const requiredPhotos = [
    'fpt_hue_library_modern.jpg',
    'fpt_hue_lobby_modern.jpg',
    'artifact_cuu_dinh_real.jpg',
    'hue_ngo_mon_real.jpg',
    'hue_ceramic_mosaic_real.jpg',
    'artifact_sa_huynh_jar_real.jpg',
    'artifact_stone_tools_real.jpg',
    'hue_phu_dien_tower_real.jpg',
    'hue_ho_quyen_real.jpg',
  ];
  for (const file of requiredPhotos) {
    assert.equal(fs.existsSync(path.join(verifiedDir, file)), true, `Missing verified photo ${file}`);
  }

  const catalogIds = HERITAGE_ARTIFACT_CATALOG.map((a) => a.id);
  for (const id of ['ART_CUU_DINH', 'ART_SA_HUYNH_JAR_REAL', 'ART_PHU_DIEN_TOWER_REAL', 'ART_NGO_MON_REAL', 'ART_HO_QUYEN_REAL']) {
    assert.ok(catalogIds.includes(id), `Missing artifact ${id} in HERITAGE_ARTIFACT_CATALOG`);
  }
});

test('V11.1 §6, §7, §18 E2E: Grade 7 blocked from Grade 8, server blocks mission skip & friend search works safely', async () => {
  const db = createDatabase(':memory:');
  const app = createApiApp(db);
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const seedStudent = (login: string, displayName: string, classId: string, grade: 6 | 7 | 8, explorerCode: string) => {
    const id = generateId('usr');
    const nowIso = new Date().toISOString();
    db.prepare(
      `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, character_created, school_intro_completed, passport_received, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'STUDENT', 'ACTIVE', 1, 1, 1, ?, ?)`,
    ).run(id, login, `${login}@fpt.edu.vn`, displayName, hashPassword('Pass123!'), nowIso, nowIso);
    const token = generateSessionToken();
    db.prepare(`INSERT INTO sessions (id, user_id, token_hash, role, expires_at, created_at) VALUES (?, ?, ?, 'STUDENT', ?, ?)`).run(
      generateId('ses'),
      id,
      hashToken(token),
      new Date(Date.now() + 3600_000).toISOString(),
      nowIso,
    );
    db.prepare(
      `INSERT INTO passports (passport_id, user_id, explorer_code, status, issued_at, updated_at, version)
       VALUES (?, ?, ?, 'ISSUED', ?, ?, 1)`,
    ).run(generateId('psp'), id, explorerCode, nowIso, nowIso);
    db.prepare(
      `INSERT INTO student_class_memberships (student_id, school_id, class_id, grade_level, academic_year, membership_status)
       VALUES (?, 'FPT-SCHOOL-HUE', ?, ?, '2026-2027', 'ACTIVE')`,
    ).run(id, classId, grade);
    return { id, token };
  };

  try {
    const stu7 = seedStudent('v11_7a1', 'Linh Đan 7A1', 'CLS-7A1', 7, 'EXP-7A1001');
    const stu8 = seedStudent('v11_8a1', 'Hoàng Minh 8A1', 'CLS-8A1', 8, 'EXP-8A1002');

    // Grade 7 student blocked from Grade 8 mission H08_M02 -> 403 GRADE_ACCESS_DENIED
    const g7Blocked = await fetch(`${baseUrl}/api/heritage/stations/HUE-08/quests/H08_M02`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${stu7.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: 'COMPLETED' }),
    });
    assert.equal(g7Blocked.status, 403);
    assert.equal(((await g7Blocked.json()) as { code: string }).code, 'GRADE_ACCESS_DENIED');

    // Grade 8 student trying to skip H08_M02 and jump directly to H08_M03 -> 403 PREREQUISITE_MISSION_LOCKED
    const skipBlocked = await fetch(`${baseUrl}/api/heritage/stations/HUE-08/quests/H08_M03`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${stu8.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: 'COMPLETED' }),
    });
    assert.equal(skipBlocked.status, 403);
    assert.equal(((await skipBlocked.json()) as { code: string }).code, 'PREREQUISITE_MISSION_LOCKED');

    // Complete H08_M02 first -> 200 OK, then H08_M03 unlocks -> 200 OK
    const m2Ok = await fetch(`${baseUrl}/api/heritage/stations/HUE-08/quests/H08_M02`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${stu8.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: 'COMPLETED' }),
    });
    assert.equal(m2Ok.status, 200);
    const m3Ok = await fetch(`${baseUrl}/api/heritage/stations/HUE-08/quests/H08_M03`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${stu8.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: 'COMPLETED' }),
    });
    assert.equal(m3Ok.status, 200);

    // Search friends by explorerCode -> returns safe public data only (no email/password)
    const searchRes = await fetch(`${baseUrl}/api/social/friends/search?q=EXP-8A1002`, {
      headers: { Authorization: `Bearer ${stu7.token}` },
    });
    assert.equal(searchRes.status, 200);
    const searchJson = (await searchRes.json()) as { students: Array<Record<string, unknown>> };
    assert.equal(searchJson.students.length, 1);
    assert.equal(searchJson.students[0].nickname, 'Hoàng Minh 8A1');
    assert.equal('email' in searchJson.students[0], false);
  } finally {
    server.close();
    db.close();
  }
});
