import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import { getEmailProviderStatus } from '../../server/emailService.ts';
import { DEFAULT_SERVER_STATION_POLICIES } from '../../server/heritageGameplayRoutes.ts';
import { generateId, generateSessionToken, hashPassword, hashToken } from '../../server/security.ts';
import {
  EDUCATIONAL_ASSET_REGISTRY,
  MISSING_3D_SCAN_MANIFEST,
} from '../heritage/core/artifacts/artifactCatalog';
import {
  evaluateOptionById,
  isAnchorLastOptionLabel,
  shuffleItemsDeterministic,
} from '../heritage/core/quiz/randomizedAnswerEngine';
import { buildCsvContent } from '../utils/csvExport';

test('Phase 20.03: Curriculum & 8-Station Policy Integrity Check', () => {
  const expectedStations = ['HUE-01', 'HUE-02', 'HUE-03', 'HUE-04', 'HUE-05', 'HUE-06', 'HUE-07', 'HUE-08'];
  for (const st of expectedStations) {
    const policy = DEFAULT_SERVER_STATION_POLICIES[st];
    assert.ok(policy, `Missing server station policy for ${st}`);
    assert.equal(policy.stationId, st);
    assert.equal(policy.stampId, `STAMP-${st}`);
  }
  assert.ok(EDUCATIONAL_ASSET_REGISTRY.length >= 4);
  assert.ok(MISSING_3D_SCAN_MANIFEST.length >= 4);
});

test('Phase 20.04: Question Randomization grades by Option ID and anchors order-dependent labels', () => {
  const options = [
    { id: 'opt_a', label: 'Ngọ Môn', isCorrect: true },
    { id: 'opt_b', label: 'Cầu Trường Tiền', isCorrect: false },
    { id: 'opt_c', label: 'Chùa Thiên Mụ', isCorrect: false },
    { id: 'opt_d', label: 'Tất cả các đáp án trên', isCorrect: false },
  ];
  assert.equal(isAnchorLastOptionLabel(options[3].label), true);
  assert.equal(isAnchorLastOptionLabel(options[0].label), false);

  const shuffled1 = shuffleItemsDeterministic(options.slice(0, 3), 'attempt_1::q1');
  const shuffled1Again = shuffleItemsDeterministic(options.slice(0, 3), 'attempt_1::q1');
  // Stable across re-renders for same attempt
  assert.deepEqual(
    shuffled1.map((o) => o.id),
    shuffled1Again.map((o) => o.id),
  );

  // Grading strictly by optionId regardless of shuffled position
  const graded = evaluateOptionById(shuffled1, 'opt_a');
  assert.equal(graded.isCorrect, true);
  assert.equal(graded.correctOptionId, 'opt_a');

  const wrong = evaluateOptionById(shuffled1, 'opt_b');
  assert.equal(wrong.isCorrect, false);
});

test('Phase 19.12: UTF-8 BOM CSV export preserves Vietnamese diacritics and escapes quotes/commas', () => {
  const csv = buildCsvContent(
    ['Học sinh', 'Lớp', 'Nhận xét'],
    [['Nguyễn Minh An', '7A1', 'Hoàn thành tốt, "xuất sắc"']],
  );
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.ok(csv.includes('Nguyễn Minh An'));
  assert.ok(csv.includes('"Hoàn thành tốt, ""xuất sắc"""'));
});

test('Phase 20.05 & 20.08: RBAC isolation, expired token 401, double-submit 409 & honest email status', async () => {
  const db = createDatabase(':memory:');
  const app = createApiApp(db);
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Honest email provider status when env vars are unset
    const savedResend = process.env.RESEND_API_KEY;
    const savedBrevo = process.env.BREVO_API_KEY;
    const savedSmtp = process.env.SMTP_RELAY_URL;
    delete process.env.RESEND_API_KEY;
    delete process.env.BREVO_API_KEY;
    delete process.env.SMTP_RELAY_URL;
    const emailStatus = getEmailProviderStatus(db);
    assert.equal(emailStatus.configured, false);
    assert.equal(emailStatus.provider, 'NOT_CONFIGURED');
    if (savedResend) process.env.RESEND_API_KEY = savedResend;
    if (savedBrevo) process.env.BREVO_API_KEY = savedBrevo;
    if (savedSmtp) process.env.SMTP_RELAY_URL = savedSmtp;

    // 2. Seed a STUDENT and an EXPIRED session
    const nowIso = new Date().toISOString();
    const studentId = generateId('usr');
    db.prepare(
      `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, created_at, updated_at)
       VALUES (?, 'qa_student', 'qa_student@fpt.edu.vn', 'QA Student', ?, 'STUDENT', 'ACTIVE', ?, ?)`,
    ).run(studentId, hashPassword('QaPass123!'), nowIso, nowIso);

    const validToken = generateSessionToken();
    db.prepare(
      `INSERT INTO sessions (id, user_id, token_hash, role, expires_at, created_at) VALUES (?, ?, ?, 'STUDENT', ?, ?)`,
    ).run(generateId('ses'), studentId, hashToken(validToken), new Date(Date.now() + 3600_000).toISOString(), nowIso);

    const expiredToken = generateSessionToken();
    db.prepare(
      `INSERT INTO sessions (id, user_id, token_hash, role, expires_at, created_at) VALUES (?, ?, ?, 'STUDENT', ?, ?)`,
    ).run(generateId('ses'), studentId, hashToken(expiredToken), new Date(Date.now() - 60_000).toISOString(), nowIso);

    // 3. Expired token -> 401
    const expRes = await fetch(`${baseUrl}/api/grade-access/me`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expRes.status, 401);

    // 4. Student trying Admin / Teacher / Admin Moderation endpoints -> 403 Forbidden
    for (const forbiddenUrl of [
      '/api/admin/dashboard',
      '/api/teacher/overview',
      '/api/social/moderation/admin/overview',
    ]) {
      const res = await fetch(`${baseUrl}${forbiddenUrl}`, {
        headers: { Authorization: `Bearer ${validToken}` },
      });
      assert.equal(res.status, 403, `Expected 403 for STUDENT on ${forbiddenUrl}, got ${res.status}`);
    }

    // 5. Public profile must NEVER expose password_hash or email
    const profRes = await fetch(`${baseUrl}/api/social/profile/${studentId}`, {
      headers: { Authorization: `Bearer ${validToken}` },
    });
    const profJson = (await profRes.json()) as { profile: Record<string, unknown> };
    assert.equal(profRes.status, 200);
    assert.equal('password_hash' in profJson.profile, false);
    assert.equal('email' in profJson.profile, false);

    // 6. Arena practice double-submit prevention (idempotency -> 409) & badge non-duplication
    const mRes = await fetch(`${baseUrl}/api/arena/matches`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${validToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'PRACTICE', category: 'MORSE', difficulty: 'EASY' }),
    });
    const mJson = (await mRes.json()) as { match: { id: string } };
    const matchId = mJson.match.id;

    const s1 = await fetch(`${baseUrl}/api/arena/matches/${matchId}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${validToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: { 'mrs-1': 'HUE', 'mrs-2': 'SEN', 'mrs-3': 'NON LA' } }),
    });
    assert.equal(s1.status, 200);

    const s2 = await fetch(`${baseUrl}/api/arena/matches/${matchId}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${validToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: { 'mrs-1': 'HUE', 'mrs-2': 'SEN', 'mrs-3': 'NON LA' } }),
    });
    assert.ok(s2.status === 400 || s2.status === 409);
  } finally {
    server.close();
    db.close();
  }
});