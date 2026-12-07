import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import { validateCharacterPayload } from '../../server/characterSchema.ts';
import {
  ACCESSORY_CATALOG,
  BASE_CHARACTER_CATALOG,
  OUTFIT_CATALOG,
  createDefaultCharacterDraft,
  isAccessoryAllowedInPhase04,
  isOutfitAllowedInPhase04,
  validateCharacterDisplayNameClient,
} from '../features/character/config/characterCatalog';
import { getPhase04PlayableAnimations } from '../features/character/components/AnimationController';
import { resolvePostAuthRedirect } from '../features/auth/validation/auth.validation';
import { ROUTES } from '../constants/routes';
import { UserRole } from '../domain/types/enums';

async function startTestServer() {
  const db = createDatabase(':memory:');
  const app = createApiApp(db, { loginMaxAttempts: 20, registerMaxAttempts: 50 });
  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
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

async function apiJson(
  baseUrl: string,
  path: string,
  init: { method?: string; token?: string; body?: Record<string, unknown> } = {},
) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const data = (await response.json()) as Record<string, unknown>;
  return { status: response.status, data };
}

test('Character catalog enforces Phase 06.1 outfits/accessories policy and valid Vietnamese display names', () => {
  assert.equal(BASE_CHARACTER_CATALOG.length, 2);
  assert.equal(ACCESSORY_CATALOG.length, 8);
  assert.equal(OUTFIT_CATALOG.length, 5);

  assert.equal(isOutfitAllowedInPhase04('uniform_default'), true);
  assert.equal(isOutfitAllowedInPhase04('outfit_white_shirt'), true);
  assert.equal(isOutfitAllowedInPhase04('outfit_ao_dai_white'), true);
  assert.equal(isOutfitAllowedInPhase04('outfit_ao_dai_hue'), true);
  assert.equal(isOutfitAllowedInPhase04('outfit_explorer'), true);
  assert.equal(isOutfitAllowedInPhase04('outfit_hacked_item'), false);

  for (const acc of ACCESSORY_CATALOG) {
    assert.equal(isAccessoryAllowedInPhase04(acc.id), true);
  }
  assert.equal(isAccessoryAllowedInPhase04('acc_hacked_item'), false);

  assert.equal(validateCharacterDisplayNameClient('Minh Khang 7A'), null);
  assert.equal(validateCharacterDisplayNameClient('Thảo Vy Huế'), null);
  assert.notEqual(validateCharacterDisplayNameClient('A'), null);
  assert.notEqual(validateCharacterDisplayNameClient('Super Admin'), null);
  assert.notEqual(validateCharacterDisplayNameClient('<script>'), null);

  const previewAnims = getPhase04PlayableAnimations();
  assert.deepEqual(
    previewAnims.map((a) => a.state),
    ['IDLE', 'WALK', 'WAVE', 'HOLD_BOOK', 'RECEIVE', 'CELEBRATE'],
  );

  const draft = createDefaultCharacterDraft('USR-1', 'Minh Khang');
  assert.equal(draft.outfitId, 'uniform_default');
  assert.equal(draft.displayName, 'Minh Khang');
});

test('Server characterSchema accepts all 5 Phase 06.1 outfits and rejects unknown outfits/accessories strictly', () => {
  const okPayload = validateCharacterPayload({
    displayName: 'Thảo Vy',
    baseCharacterId: 'student_girl_default',
    gender: 'FEMALE',
    skinToneId: 'skin_warm',
    hairStyleId: 'hair_default',
    hairColorId: 'hair_chestnut',
    faceId: 'face_curious',
    outfitId: 'outfit_ao_dai_hue',
    accessoryIds: ['acc_pith_hat', 'acc_camera', 'acc_camera'],
    animationProfileId: 'student_idle_v1',
  });
  assert.equal(okPayload.ok, true);
  if (okPayload.ok) {
    assert.equal(okPayload.value.outfitId, 'outfit_ao_dai_hue');
    assert.deepEqual(okPayload.value.accessoryIds, ['acc_pith_hat', 'acc_camera']);
  }

  const badOutfit = validateCharacterPayload({
    displayName: 'Thảo Vy',
    baseCharacterId: 'student_girl_default',
    gender: 'FEMALE',
    outfitId: 'outfit_unknown_royal',
    accessoryIds: [],
  });
  assert.equal(badOutfit.ok, false);

  const badAcc = validateCharacterPayload({
    displayName: 'Thảo Vy',
    baseCharacterId: 'student_girl_default',
    gender: 'FEMALE',
    outfitId: 'uniform_default',
    accessoryIds: ['acc_unknown_secret'],
  });
  assert.equal(badAcc.ok, false);
});

test('End-to-end Phase 04 Character Creation API, RBAC, reload persistence, returning login routing, and Super Admin tracking', async () => {
  const ctx = await startTestServer();
  try {
    // 1. Bootstrap Super Admin
    const boot = await apiJson(ctx.baseUrl, '/api/admin/bootstrap', {
      method: 'POST',
      body: {
        email: 'owner@dauchandisan.edu.vn',
        password: 'OwnerPassword2026',
        confirmPassword: 'OwnerPassword2026',
      },
    });
    assert.equal(boot.status, 201);
    const adminToken = String(boot.data.accessToken);

    // 2. Super Admin cannot create a student character (403 STUDENT_ROLE_REQUIRED)
    const adminCharTry = await apiJson(ctx.baseUrl, '/api/character/me', {
      method: 'POST',
      token: adminToken,
      body: {
        displayName: 'Admin Char',
        gender: 'MALE',
        baseCharacterId: 'student_boy_default',
      },
    });
    assert.equal(adminCharTry.status, 403);

    // 3. Unauthenticated cannot access /api/character/me (401)
    const unauthTry = await apiJson(ctx.baseUrl, '/api/character/me');
    assert.equal(unauthTry.status, 401);

    // 4. Register 2 students: Student 1 creates character, Student 2 leaves pending
    const stu1Reg = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'STUDENT',
        displayName: 'Nguyễn Minh Khang',
        identifier: 'minhkhang.7a',
        password: 'StudentPass2026',
        confirmPassword: 'StudentPass2026',
        classCode: 'HUE-7A1',
      },
    });
    assert.equal(stu1Reg.status, 201);
    const stu1Token = String(stu1Reg.data.accessToken);
    const stu1Id = (stu1Reg.data.user as { id: string }).id;

    const stu2Reg = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'STUDENT',
        displayName: 'Lê Thảo Vy',
        identifier: 'thaovy.7b',
        password: 'StudentPass2026',
        confirmPassword: 'StudentPass2026',
        classCode: 'HUE-7B2',
      },
    });
    assert.equal(stu2Reg.status, 201);

    // Before creation: GET /api/character/me returns null
    const beforeChar = await apiJson(ctx.baseUrl, '/api/character/me', { token: stu1Token });
    assert.equal(beforeChar.status, 200);
    assert.equal(beforeChar.data.character, null);

    // Locked outfit rejected with 400
    const badSave = await apiJson(ctx.baseUrl, '/api/character/me', {
      method: 'POST',
      token: stu1Token,
      body: {
        displayName: 'Khang Khám Phá',
        baseCharacterId: 'student_boy_default',
        gender: 'MALE',
        outfitId: 'outfit_traditional',
        accessoryIds: ['acc_pith_hat'],
      },
    });
    assert.equal(badSave.status, 400);

    // Valid character creation succeeds and routes to /student/school
    const saved = await apiJson(ctx.baseUrl, '/api/character/me', {
      method: 'POST',
      token: stu1Token,
      body: {
        displayName: 'Khang Cố Đô',
        baseCharacterId: 'student_boy_default',
        gender: 'MALE',
        skinToneId: 'skin_warm',
        hairStyleId: 'hair_default',
        hairColorId: 'hair_dark_espresso',
        faceId: 'face_determined',
        outfitId: 'uniform_default',
        accessoryIds: ['acc_pith_hat', 'acc_backpack', 'acc_camera', 'acc_scarf'],
        animationProfileId: 'student_idle_v1',
      },
    });
    assert.equal(saved.status, 201);
    assert.equal(saved.data.ok, true);
    assert.equal(saved.data.nextRoute, ROUTES.STUDENT_SCHOOL);

    // Returning student re-login hydrates studentCharacter & marks characterCreated = true
    const reLogin = await apiJson(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        identifier: 'minhkhang.7a',
        password: 'StudentPass2026',
        portalRole: 'student',
      },
    });
    assert.equal(reLogin.status, 200);
    const reProfile = reLogin.data.studentProfile as { characterCreated: boolean; schoolIntroCompleted: boolean; passportReceived: boolean; lastVisitedRoute: string | null; activeJourneyId: string | null; userId: string };
    assert.equal(reProfile.characterCreated, true);
    const reChar = reLogin.data.studentCharacter as { displayName: string; accessoryIds: string[] };
    assert.equal(reChar.displayName, 'Khang Cố Đô');
    assert.deepEqual(reChar.accessoryIds, ['acc_pith_hat', 'acc_backpack', 'acc_camera', 'acc_scarf']);

    // Post-auth redirect for returning student routes directly to /student/school (skips /student/character)
    assert.equal(
      resolvePostAuthRedirect({
        verifiedRole: UserRole.STUDENT,
        studentProfile: reProfile,
      }),
      ROUTES.STUDENT_SCHOOL,
    );

    // Super Admin Dashboard KPIs accurately track 1/2 students (50%)
    const dash = await apiJson(ctx.baseUrl, '/api/admin/dashboard?range=7d', { token: adminToken });
    assert.equal(dash.status, 200);
    const kpis = dash.data.kpis as Record<string, number>;
    assert.equal(kpis.totalStudents, 2);
    assert.equal(kpis.studentsWithCharacter, 1);
    assert.equal(kpis.studentsWithoutCharacter, 1);
    assert.equal(kpis.characterCompletionRate, 50);

    // Super Admin /api/admin/characters returns real list + summary
    const adminChars = await apiJson(ctx.baseUrl, '/api/admin/characters', { token: adminToken });
    assert.equal(adminChars.status, 200);
    const summary = adminChars.data.summary as Record<string, number>;
    assert.equal(summary.totalStudents, 2);
    assert.equal(summary.createdCount, 1);
    assert.equal(summary.pendingCount, 1);
    assert.equal(summary.maleCount, 1);
    assert.equal(summary.femaleCount, 0);

    // Super Admin /api/admin/users/:id includes full student character
    const userDetail = await apiJson(ctx.baseUrl, `/api/admin/users/${stu1Id}`, {
      token: adminToken,
    });
    assert.equal(userDetail.status, 200);
    const detailChar = userDetail.data.character as { displayName: string; gender: string } | null;
    assert.equal(detailChar?.displayName, 'Khang Cố Đô');
    assert.equal(detailChar?.gender, 'MALE');
  } finally {
    await ctx.close();
  }
});
