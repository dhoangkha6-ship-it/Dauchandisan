import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createDatabase } from '../../server/db';
import { createApiApp } from '../../server/app';
import {
  computeDepthZIndex,
  computePerspectiveScale,
  isInsideObstacle,
  isPointWalkable,
  resolveWalkableTarget,
  SCHOOL_LANDMARKS,
  stepCharacterMovement,
} from '../features/school/engine/schoolNavigation';
import {
  deriveSchoolMissionStatus,
  INTRO_SCHOOL_MISSION,
  TEACHER_INTRO_DIALOGUES,
} from '../features/school/config/schoolSceneConfig';
import {
  CHARACTER_RIG_REGISTRY,
  getAttachmentPoint,
} from '../features/character/rigging/characterRigConfig';
import {
  getBlinkCycleDurationMs,
  sampleNextBlinkDelayMs,
} from '../features/character/expressions/FacialExpressionController';
import { resolveNextCharacterAnimationState } from '../features/character/animations/CharacterStateMachine';
import { EQUIPMENT_BINDING_RULES } from '../features/character/equipment/EquipmentManager';

async function startTestServer() {
  const db = createDatabase(':memory:');
  const app = createApiApp(db, { loginMaxAttempts: 50, registerMaxAttempts: 50 });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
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
  options: { method?: string; token?: string; body?: unknown } = {},
) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = (await res.json()) as Record<string, any>;
  return { status: res.status, data };
}

test('Phase 04.1 Character Engine: articulated rigs, bone attachments, natural blink bounds & state machine', () => {
  // All 3 rigs (boy, girl, teacher) have complete 6-part hierarchies & calibrated face sockets
  for (const rigId of ['boy', 'girl', 'teacher'] as const) {
    const rig = CHARACTER_RIG_REGISTRY[rigId];
    assert.equal(rig.canvasWidth, 768);
    assert.equal(rig.canvasHeight, 1024);
    assert.ok(rig.parts.head.endsWith('/head.png'));
    assert.ok(rig.parts.rightArm.endsWith('/right-arm.png'));
    assert.ok(rig.bones.head.parent === 'neck');
    assert.ok(rig.bones.rightShoulder.parent === 'chest');
    assert.ok(rig.face.leftEye.cx < rig.face.rightEye.cx);
  }

  // Hat & Glasses attach to head bone; Backpack splits into BACK + FRONT_STRAPS on chest; Compass binds to RIGHT_HAND
  assert.equal(getAttachmentPoint('boy', 'HEAD_TOP').parentBone, 'head');
  assert.equal(getAttachmentPoint('girl', 'FACE_EYES').parentBone, 'head');
  assert.equal(getAttachmentPoint('boy', 'BACK').parentBone, 'chest');
  assert.equal(getAttachmentPoint('boy', 'FRONT_STRAPS').parentBone, 'chest');
  assert.equal(getAttachmentPoint('boy', 'RIGHT_HAND').parentBone, 'rightShoulder');
  assert.equal(EQUIPMENT_BINDING_RULES.length, 6);
  assert.ok(EQUIPMENT_BINDING_RULES.every((r) => r.verified));

  // Blink timing sits strictly inside natural human envelope (3-7s interval, 120-250ms blink duration)
  assert.ok(sampleNextBlinkDelayMs(() => 0) >= 3000);
  assert.ok(sampleNextBlinkDelayMs(() => 1) <= 7000);
  const cycleMs = getBlinkCycleDurationMs();
  assert.ok(cycleMs >= 120 && cycleMs <= 250);

  // State machine enforces TALK > WALK > IDLE priorities
  assert.equal(
    resolveNextCharacterAnimationState({ current: 'IDLE', isMoving: true, isTalking: false }),
    'WALK',
  );
  assert.equal(
    resolveNextCharacterAnimationState({ current: 'WALK', isMoving: true, isTalking: true }),
    'TALK',
  );
  assert.equal(
    resolveNextCharacterAnimationState({ current: 'WALK', isMoving: false, isTalking: false }),
    'IDLE',
  );
});

test('Phase 05 SchoolNavigation: walkable polygon, obstacle blocking, perspective scale & Y depth sorting', () => {
  // Spawn point and courtyard center are walkable
  assert.equal(isPointWalkable(SCHOOL_LANDMARKS.playerSpawn), true);
  assert.equal(isPointWalkable({ x: 52, y: 84 }), true);

  // Sky, upper building roof, left bench, and tree trunk center are NOT walkable
  assert.equal(isPointWalkable({ x: 50, y: 20 }), false);
  assert.equal(isPointWalkable({ x: 85, y: 40 }), false);
  assert.equal(isInsideObstacle(SCHOOL_LANDMARKS.shadeTreeAnchor), true);
  assert.equal(isPointWalkable(SCHOOL_LANDMARKS.shadeTreeAnchor), false);

  // Invalid click resolves to a valid boundary point without teleporting into the wall
  const resolved = resolveWalkableTarget(SCHOOL_LANDMARKS.playerSpawn, { x: 50, y: 12 });
  assert.equal(resolved.blocked, true);
  assert.equal(isPointWalkable(resolved.target), true);

  // Step movement moves smoothly toward valid target
  const step = stepCharacterMovement(SCHOOL_LANDMARKS.playerSpawn, { x: 50, y: 84 }, 18, 0.05);
  assert.equal(step.arrived, false);
  assert.ok(step.position.x > SCHOOL_LANDMARKS.playerSpawn.x);
  assert.equal(isPointWalkable(step.position), true);

  // Perspective scaling increases continuously from far courtyard (y=63) to near foreground (y=95)
  const farScale = computePerspectiveScale(63);
  const midScale = computePerspectiveScale(79);
  const nearScale = computePerspectiveScale(95);
  assert.ok(farScale < midScale && midScale < nearScale);

  // Y-based depth sorting puts characters with lower Y behind objects with higher Y
  assert.ok(computeDepthZIndex(70) < computeDepthZIndex(SCHOOL_LANDMARKS.shadeTreeAnchor.y));
  assert.ok(computeDepthZIndex(88) > computeDepthZIndex(SCHOOL_LANDMARKS.shadeTreeAnchor.y));
});

test('Phase 05 Script & Mission: exact Section 24 Vietnamese dialogues and INTRO-SCHOOL-001 status transitions', () => {
  assert.equal(INTRO_SCHOOL_MISSION.id, 'INTRO-SCHOOL-001');
  assert.equal(INTRO_SCHOOL_MISSION.title, 'KHỞI ĐẦU HÀNH TRÌNH');
  assert.equal(TEACHER_INTRO_DIALOGUES.length, 3);
  assert.ok(TEACHER_INTRO_DIALOGUES[0].text.includes('Chào mừng em đến với Dấu chân di sản!'));
  assert.ok(TEACHER_INTRO_DIALOGUES[1].text.includes('cuốn hộ chiếu di sản'));
  assert.ok(TEACHER_INTRO_DIALOGUES[2].text.includes('lưu lại dấu chân của mình'));
  assert.equal(TEACHER_INTRO_DIALOGUES[2].ctaLabel, 'Nhận nhiệm vụ');

  assert.equal(
    deriveSchoolMissionStatus({
      schoolIntroStarted: false,
      dialogueCompleted: false,
      libraryUnlocked: false,
      schoolIntroCompleted: false,
    }),
    'NOT_STARTED',
  );
  assert.equal(
    deriveSchoolMissionStatus({
      schoolIntroStarted: true,
      dialogueCompleted: false,
      libraryUnlocked: false,
      schoolIntroCompleted: false,
    }),
    'IN_PROGRESS',
  );
  assert.equal(
    deriveSchoolMissionStatus({
      schoolIntroStarted: true,
      dialogueCompleted: true,
      libraryUnlocked: true,
      schoolIntroCompleted: false,
    }),
    'READY_TO_ENTER_LIBRARY',
  );
  assert.equal(
    deriveSchoolMissionStatus({
      schoolIntroStarted: true,
      dialogueCompleted: true,
      libraryUnlocked: true,
      schoolIntroCompleted: true,
    }),
    'COMPLETED',
  );
});

test('Phase 05 Backend SQLite /api/school/progress RBAC, milestone persistence, zero premature passport & Admin funnel', async () => {
  const srv = await startTestServer();
  try {
    // 1. Unauthenticated blocked
    const unauth = await apiJson(srv.baseUrl, '/api/school/progress');
    assert.equal(unauth.status, 401);

    // 2. Bootstrap Super Admin
    const adminBoot = await apiJson(srv.baseUrl, '/api/admin/bootstrap', {
      method: 'POST',
      body: {
        email: 'owner@dauchandisan.vn',
        password: 'AdminPassword123',
        confirmPassword: 'AdminPassword123',
        displayName: 'Chủ sở hữu hệ thống',
      },
    });
    assert.equal(adminBoot.status, 201);
    const adminToken = String(adminBoot.data.accessToken);

    // Super Admin cannot access student school progress endpoint (strict STUDENT RBAC)
    const adminForbidden = await apiJson(srv.baseUrl, '/api/school/progress', {
      token: adminToken,
    });
    assert.equal(adminForbidden.status, 403);

    // 3. Register Student + Create Character
    const studentReg = await apiJson(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'STUDENT',
        identifier: 'hs_hue_phase05',
        displayName: 'Nguyễn Minh An',
        password: 'StudentPass123',
        confirmPassword: 'StudentPass123',
      },
    });
    assert.equal(studentReg.status, 201);
    const studentToken = String(studentReg.data.accessToken);
    const studentId = studentReg.data.user.id;

    // 4. Attempting to unlock library BEFORE completing teacher dialogue is denied cleanly by server
    const premature = await apiJson(srv.baseUrl, '/api/school/progress', {
      method: 'POST',
      token: studentToken,
      body: {
        schoolIntroStarted: true,
        libraryUnlocked: true,
        schoolIntroCompleted: true,
      },
    });
    assert.equal(premature.status, 200);
    assert.equal(premature.data.progress.schoolIntroStarted, true);
    assert.equal(premature.data.progress.libraryUnlocked, false);
    assert.equal(premature.data.progress.missionStatus, 'IN_PROGRESS');

    // 5. Complete Teacher dialogue -> accept mission -> unlock library
    const accepted = await apiJson(srv.baseUrl, '/api/school/progress', {
      method: 'POST',
      token: studentToken,
      body: {
        teacherMet: true,
        dialogueCompleted: true,
        libraryUnlocked: true,
        lastValidPosition: { x: 54.2, y: 78.4 },
      },
    });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.data.progress.missionStatus, 'READY_TO_ENTER_LIBRARY');
    assert.equal(accepted.data.progress.libraryUnlocked, true);

    // 6. Enter Library -> mark intro completed (passport MUST remain false!)
    const entered = await apiJson(srv.baseUrl, '/api/school/progress', {
      method: 'POST',
      token: studentToken,
      body: {
        schoolIntroCompleted: true,
        lastVisitedRoute: '/student/library',
      },
    });
    assert.equal(entered.status, 200);
    assert.equal(entered.data.progress.missionStatus, 'COMPLETED');
    assert.equal(entered.data.progress.schoolIntroCompleted, true);

    // Verify reload persistence via GET /api/school/progress
    const reloaded = await apiJson(srv.baseUrl, '/api/school/progress', {
      token: studentToken,
    });
    assert.equal(reloaded.status, 200);
    assert.equal(reloaded.data.progress.libraryUnlocked, true);
    assert.equal(reloaded.data.progress.lastValidPosition.x, 54.2);

    // 7. Verify Super Admin dashboard & user detail receive real Phase 05 funnel data & passportReceived === false
    const dash = await apiJson(srv.baseUrl, '/api/admin/dashboard?range=7d', {
      token: adminToken,
    });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.kpis.schoolIntroStartedCount, 1);
    assert.equal(dash.data.kpis.teacherMetCount, 1);
    assert.equal(dash.data.kpis.teacherDialogueCompletedCount, 1);
    assert.equal(dash.data.kpis.schoolIntroCompletedCount, 1);
    assert.equal(dash.data.kpis.libraryUnlockedCount, 1);

    const detail = await apiJson(srv.baseUrl, `/api/admin/users/${studentId}`, {
      token: adminToken,
    });
    assert.equal(detail.status, 200);
    assert.equal(detail.data.user.onboarding.schoolIntroStarted, true);
    assert.equal(detail.data.user.onboarding.dialogueCompleted, true);
    assert.equal(detail.data.user.onboarding.libraryUnlocked, true);
    assert.equal(detail.data.user.onboarding.schoolIntroCompleted, true);
    assert.equal(detail.data.user.onboarding.passportReceived, false);
  } finally {
    await srv.close();
  }
});
