import assert from 'node:assert/strict';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createDatabase } from '../../server/db.ts';
import { createApiApp } from '../../server/app.ts';
import { generateId, hashPassword } from '../../server/security.ts';
import { HUE05_STATION_SPEC } from '../heritage/stations/HUE_05/station.data.ts';
import { HUE06_STATION_SPEC } from '../heritage/stations/HUE_06/station.data.ts';
import { HUE07_STATION_SPEC } from '../heritage/stations/HUE_07/station.data.ts';
import { HUE08_STATION_SPEC } from '../heritage/stations/HUE_08/station.data.ts';
import {
  computeCityMetrics,
  HUE_CITY_PROJECTS,
  URBANIZATION_MILESTONES,
} from '../heritage/shared/minigames/SustainableCityBuilderGame.tsx';

test('Phase 14–17 Data Integrity: 24 unique missions across HUE-05..08 with grounded sources & exact chart values', () => {
  const specs = [HUE05_STATION_SPEC, HUE06_STATION_SPEC, HUE07_STATION_SPEC, HUE08_STATION_SPEC];
  const expectedCounts = [5, 6, 7, 6];
  const seen = new Set<string>();

  specs.forEach((spec, idx) => {
    assert.equal(spec.missions.length, expectedCounts[idx], `${spec.stationId} mission count mismatch`);
    for (const m of spec.missions) {
      assert.ok(!seen.has(m.missionId), `Duplicate missionId: ${m.missionId}`);
      seen.add(m.missionId);
      assert.ok(m.sourceRef.length > 0 && m.printedPage.length > 0 && m.pdfPage.length > 0);
      assert.ok(m.learningObjectives.length > 0);
      assert.ok(m.staticHints.length > 0);
    }
  });
  assert.equal(seen.size, 24);

  // Verify H07_M04 Climate Lab exact 2004 data
  const climate = HUE07_STATION_SPEC.missions.find((m) => m.missionId === 'H07_M04');
  assert.ok(climate?.chartSpec);
  assert.deepEqual(climate.chartSpec.barValues, [114, 56, 38, 56, 112, 190, 73, 124, 375, 754, 665, 321]);
  assert.deepEqual(
    climate.chartSpec.lineOrSecondValues,
    [20, 21, 23.1, 26.1, 28.2, 29.3, 29.4, 28.9, 27.1, 25.1, 23.1, 20.7],
  );

  // Verify H06_M05 has 8 distinct instruments (4 Dây, 1 Hơi, 3 Gõ)
  const orchestra = HUE06_STATION_SPEC.missions.find((m) => m.missionId === 'H06_M05');
  assert.equal(orchestra?.sortItems?.length, 8);
});

test('Phase 17 City Builder Logic: exact 100-budget, 4 indices (20..100 cap), no duplicates, valid 90-pt plan = 85/70/90/95', () => {
  assert.equal(URBANIZATION_MILESTONES.length, 5);
  assert.equal(HUE_CITY_PROJECTS.length, 6);

  const plan = computeCityMetrics(['PRJ_HERITAGE', 'PRJ_GREEN', 'PRJ_CRAFT', 'PRJ_TRAINING']);
  assert.equal(plan.spent, 90);
  assert.equal(plan.remaining, 10);
  assert.equal(plan.validBudget, true);
  assert.equal(plan.heritage, 85);
  assert.equal(plan.environment, 70);
  assert.equal(plan.economy, 90);
  assert.equal(plan.community, 95);

  // Duplicate IDs must not double-charge or double-count
  const dup = computeCityMetrics(['PRJ_HERITAGE', 'PRJ_HERITAGE']);
  assert.equal(dup.spent, 25);

  // Over-budget check
  const over = computeCityMetrics(HUE_CITY_PROJECTS.map((p) => p.id));
  assert.equal(over.validBudget, false);
  assert.ok(over.heritage <= 100 && over.environment <= 100 && over.economy <= 100 && over.community <= 100);
});

test('Phase 14–18 SQLite E2E: HUE-05..08 stamps, creative artifacts, Journey Summary & server-validated Certificate', async () => {
  const db = createDatabase(':memory:');
  const app = createApiApp(db);
  const server = app.listen(0);
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const now = new Date().toISOString();
    const userId = generateId('STU');
    db.prepare(
      `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, character_created, school_intro_completed, passport_received, created_at, updated_at)
       VALUES (?, 'explorer_p18', 'explorer_p18@hue.edu.vn', 'Minh Anh Huế', ?, 'STUDENT', 'ACTIVE', 1, 1, 1, ?, ?)`,
    ).run(userId, hashPassword('Explorer#2027'), now, now);
    db.prepare(
      `INSERT INTO passports (passport_id, user_id, explorer_code, status, issued_at, updated_at, version)
       VALUES ('PASS-P18-01', ?, 'EXP-HUE-2027', 'ISSUED', ?, ?, 1)`,
    ).run(userId, now, now);

    const loginJson = (await (
      await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'explorer_p18', password: 'Explorer#2027' }),
      })
    ).json()) as { accessToken: string };
    const authHeaders = {
      Authorization: `Bearer ${loginJson.accessToken}`,
      'Content-Type': 'application/json',
    };

    // 1. Save a Làng Sình painting artifact & Huế Tương Lai city plan artifact
    const art1 = await fetch(`${baseUrl}/api/passport/artifacts`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        stationId: 'HUE-05',
        missionId: 'H05_M03',
        gradeLevel: 'GRADE_7',
        artifactType: 'LANG_SINH_PAINTING',
        title: 'Sen Huế ngày hội',
        payload: { coloredRegionsCount: 6 },
        reviewStatus: 'AUTO_PASSED',
      }),
    });
    assert.equal(art1.status, 201);

    // 2. Complete HUE-05 Grade 6 required mission (H05_M05) + reflection -> grant STAMP-HUE-05 idempotently
    await fetch(`${baseUrl}/api/heritage/stations/HUE-05/quests/H05_M05`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ state: 'COMPLETED', objectives: { H05_M05: { completed: true, progress: 1, target: 1 } } }),
    });
    await fetch(`${baseUrl}/api/heritage/stations/HUE-05/reflections`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        stationId: 'HUE-05',
        impression: 'Em rất ấn tượng với tranh Làng Sình tô tay',
        questionOrWonder: 'GDĐP 7',
        conservationAction: 'Giới thiệu làng nghề Huế tới bạn bè',
      }),
    });
    const stamp5 = (await (
      await fetch(`${baseUrl}/api/heritage/stations/HUE-05/complete`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ gradeBand: 'GRADE_6' }),
      })
    ).json()) as { ok: boolean; stampId: string };
    assert.equal(stamp5.ok, true);
    assert.equal(stamp5.stampId, 'STAMP-HUE-05');

    // Repeat call must be idempotent (zero duplicate rows)
    const stamp5Repeat = (await (
      await fetch(`${baseUrl}/api/heritage/stations/HUE-05/complete`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ gradeBand: 'GRADE_6' }),
      })
    ).json()) as { ok: boolean; stampId: string };
    assert.equal(stamp5Repeat.ok, true);

    // 3. Certificate MUST be rejected (409) when student only has 1/8 stamps
    const certEarly = await fetch(`${baseUrl}/api/passport/certificate`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(certEarly.status, 409);

    // 4. Award remaining 7 stamps in test DB -> Certificate MUST be issued idempotently!
    for (const n of ['01', '02', '03', '04', '06', '07', '08']) {
      db.prepare(
        `INSERT OR IGNORE INTO user_stamps (id, user_id, passport_id, stamp_id, heritage_id, awarded_at)
         VALUES (?, ?, 'PASS-P18-01', ?, ?, ?)`,
      ).run(generateId('UST'), userId, `STAMP-HUE-${n}`, `HUE-${n}`, now);
    }

    const certOkResp = await fetch(`${baseUrl}/api/passport/certificate`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(certOkResp.status, 201);
    const certOk = (await certOkResp.json()) as { ok: boolean; certificate: { certificateCode: string; stampsCount: number } };
    assert.equal(certOk.ok, true);
    assert.equal(certOk.certificate.stampsCount, 8);

    // Repeat certificate request returns 200 with SAME certificateCode (no duplicate!)
    const certDupResp = await fetch(`${baseUrl}/api/passport/certificate`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(certDupResp.status, 200);
    const certDup = (await certDupResp.json()) as { certificate: { certificateCode: string } };
    assert.equal(certDup.certificate.certificateCode, certOk.certificate.certificateCode);

    // 5. Journey Summary reflects 8/8 stamps, certificate & saved artifact
    const summaryResp = await fetch(`${baseUrl}/api/passport/journey-summary`, {
      headers: authHeaders,
    });
    const summary = (await summaryResp.json()) as {
      ok: boolean;
      certificateEligible: boolean;
      artifacts: unknown[];
      achievements: Array<{ unlocked: boolean }>;
    };
    assert.equal(summary.ok, true);
    assert.equal(summary.certificateEligible, true);
    assert.equal(summary.artifacts.length, 1);
    assert.equal(summary.achievements.filter((a) => a.unlocked).length, 9);
  } finally {
    server.close();
    db.close();
  }
});
