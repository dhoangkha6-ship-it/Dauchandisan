import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createDatabase } from '../../server/db';
import { createApiApp } from '../../server/app';
import { PassportStatus, UserRole } from '../domain/types/enums';
import {
  clampPointToLibraryWalkable,
  computeLibraryDepthZ,
  computeLibraryPerspectiveScale,
  evaluateLibraryDoorPortal,
  findLibraryWalkPath,
  isLibraryLineClear,
  isNearLibraryPoint,
  isPointInsideObstacle,
  isPointWalkableInLibrary,
  LIBRARY_DOOR_PORTAL,
  LIBRARY_OBSTACLES,
  resolveLibraryMovementStep,
} from '../features/library/LibraryCollisionMap';
import {
  DEFAULT_LIBRARY_PROGRESS,
  deriveLibraryMissionObjectives,
  LIBRARY_DIALOGUE_SCRIPT,
  LIBRARY_LANDMARKS,
  LIBRARY_MISSION_CONFIG,
  LIBRARY_SECONDARY_OBJECTS,
} from '../features/library/LibrarySceneConfig';
import { PASSPORT_REVEAL_COPY } from '../features/passport/PassportConfig';
import {
  evaluatePassportIssuanceEligibility,
  isValidExplorerCode,
  validateInitialHueStampSlots,
} from '../features/passport/PassportValidation';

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
  options: {
    method?: string;
    token?: string;
    cookie?: string;
    origin?: string;
    body?: unknown;
  } = {},
) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(options.cookie ? { Cookie: options.cookie } : {}),
      ...(options.origin ? { Origin: options.origin } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = (await res.json()) as Record<string, any>;
  const setCookie = res.headers.get('set-cookie');
  return { status: res.status, data, setCookie };
}

test('LibraryCollisionMap: walkable floor, solid furniture obstacles, clamping, sliding & 2.5D depth', () => {
  // Spawn point and librarian interaction point are strictly walkable
  assert.equal(isPointWalkableInLibrary(LIBRARY_LANDMARKS.spawnPoint), true);
  assert.equal(isPointWalkableInLibrary(LIBRARY_LANDMARKS.librarianInteractPoint), true);

  // Back bookshelves / ceiling wall / outside room are rejected
  assert.equal(isPointWalkableInLibrary({ x: 50, y: 30 }), false);
  assert.equal(isPointWalkableInLibrary({ x: 5, y: 80 }), false);
  assert.equal(isPointWalkableInLibrary({ x: 96, y: 80 }), false);

  // Centers of solid furniture obstacles (Passport Counter & Reading Table) are blocked
  for (const box of LIBRARY_OBSTACLES) {
    const center = { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2 };
    assert.equal(isPointInsideObstacle(center), true, `Expected ${box.id} center to be blocked`);
    assert.equal(isPointWalkableInLibrary(center), false);

    const clamped = clampPointToLibraryWalkable(center);
    assert.equal(
      isPointWalkableInLibrary(clamped),
      true,
      `Expected clamped point from ${box.id} to be walkable`,
    );
  }

  // Clamping out-of-bounds wall click resolves inside walkable polygon
  const clampedWall = clampPointToLibraryWalkable({ x: 50, y: 20 });
  assert.equal(isPointWalkableInLibrary(clampedWall), true);

  // Sliding along obstacle edge allows movement along the free axis
  const belowDesk = { x: 60, y: 73.6 };
  assert.equal(isPointWalkableInLibrary(belowDesk), true);
  const slideResult = resolveLibraryMovementStep(belowDesk, 1.5, -1.5);
  assert.equal(slideResult.moved, true);
  assert.equal(isPointWalkableInLibrary(slideResult.next), true);

  // Perspective scale & Y-depth sorting are monotonically increasing toward foreground
  assert.ok(computeLibraryPerspectiveScale(62) < computeLibraryPerspectiveScale(75));
  assert.ok(computeLibraryPerspectiveScale(75) < computeLibraryPerspectiveScale(90));
  assert.ok(computeLibraryDepthZ(65) < computeLibraryDepthZ(72));
  assert.ok(computeLibraryDepthZ(72) < computeLibraryDepthZ(85));

  // Proximity check
  assert.equal(
    isNearLibraryPoint(LIBRARY_LANDMARKS.librarianInteractPoint, LIBRARY_LANDMARKS.librarianNpc, 18),
    true,
  );
  assert.equal(
    isNearLibraryPoint(LIBRARY_LANDMARKS.spawnPoint, LIBRARY_LANDMARKS.librarianNpc, 18),
    false,
  );

  // A* pathfinding routes cleanly around the Reading Table when straight line is obstructed
  const pathFrom = { x: 32, y: 85 };
  const pathTo = { x: 42, y: 69 };
  assert.equal(isLibraryLineClear(pathFrom, pathTo), false);
  const path = findLibraryWalkPath(pathFrom, pathTo);
  assert.ok(path.length >= 2, 'Expected multi-waypoint path around Reading Table');
  let prev = pathFrom;
  for (const wp of path) {
    assert.equal(isPointWalkableInLibrary(wp), true);
    assert.equal(isLibraryLineClear(prev, wp), true, 'Each path segment must stay obstacle-free');
    prev = wp;
  }

  // Khu vực A doorway portal anti-loop hysteresis
  const atDoor = evaluateLibraryDoorPortal(LIBRARY_DOOR_PORTAL.center, false);
  assert.equal(atDoor.triggered, false, 'Disarmed portal must never loop immediately on arrival');
  assert.equal(atDoor.nextArmed, false);

  const walkedAway = evaluateLibraryDoorPortal({ x: 50, y: 80 }, atDoor.nextArmed);
  assert.equal(walkedAway.triggered, false);
  assert.equal(walkedAway.nextArmed, true, 'Stepping into room must re-arm doorway portal');

  const walkedBackIn = evaluateLibraryDoorPortal(LIBRARY_DOOR_PORTAL.center, walkedAway.nextArmed);
  assert.equal(walkedBackIn.triggered, true, 'Walking back into armed doorway triggers return portal');
  assert.equal(walkedBackIn.nextArmed, false);
});

test('LibrarySceneConfig & PassportValidation: exact §13 scripts, §17 reveal copy, 5 objectives & passport rules', () => {
  // Exact §13 dialogues & returning greeting
  assert.equal(
    LIBRARY_DIALOGUE_SCRIPT.welcome_01.text,
    'Chào em! Em đến để nhận hộ chiếu di sản phải không?',
  );
  assert.equal(
    LIBRARY_DIALOGUE_SCRIPT.welcome_01.choices[0]?.label,
    'Dạ vâng! Em muốn bắt đầu hành trình khám phá.',
  );
  assert.equal(
    LIBRARY_DIALOGUE_SCRIPT.passport_intro_02.text,
    'Mỗi khi khám phá một di sản và hoàn thành thử thách, em sẽ nhận được một con dấu để lưu lại trong hộ chiếu của mình.',
  );
  assert.equal(
    LIBRARY_DIALOGUE_SCRIPT.assign_passport_03.text,
    'Đây là hộ chiếu của em. Hãy giữ gìn cẩn thận và ghi lại thật nhiều dấu chân nhé!',
  );
  assert.equal(
    LIBRARY_DIALOGUE_SCRIPT.assign_passport_03.choices[0]?.label,
    'Nhận hộ chiếu',
  );
  assert.equal(
    LIBRARY_DIALOGUE_SCRIPT.post_passport_04.text,
    'Hành trình của em đã sẵn sàng rồi. Chúc em khám phá được nhiều câu chuyện thú vị về quê hương và đất nước!',
  );
  assert.equal(
    LIBRARY_DIALOGUE_SCRIPT.post_passport_04.choices[0]?.action,
    'COMPLETE_INTRO_STAY',
  );
  assert.equal(
    LIBRARY_DIALOGUE_SCRIPT.returning_greeting.text,
    'Chào mừng em trở lại! Hành trình khám phá của em thế nào rồi?',
  );
  assert.equal(PASSPORT_REVEAL_COPY.heading, 'HỘ CHIẾU DI SẢN ĐÃ SẴN SÀNG!');
  assert.equal(LIBRARY_SECONDARY_OBJECTS.length, 3);

  // Mission INTRO-LIBRARY-001 has 5 objectives
  assert.equal(LIBRARY_MISSION_CONFIG.missionId, 'INTRO-LIBRARY-001');
  assert.equal(LIBRARY_MISSION_CONFIG.title, 'HỘ CHIẾU NHÀ KHÁM PHÁ');
  assert.equal(LIBRARY_MISSION_CONFIG.objectives.length, 5);

  const initialObjectives = deriveLibraryMissionObjectives(DEFAULT_LIBRARY_PROGRESS);
  assert.ok(initialObjectives.every((o) => !o.done));

  const completedObjectives = deriveLibraryMissionObjectives({
    ...DEFAULT_LIBRARY_PROGRESS,
    libraryIntroStarted: true,
    librarianMet: true,
    dialogueCompleted: true,
    passportReceived: true,
    rulesReviewed: true,
    libraryIntroCompleted: true,
    worldMapUnlocked: true,
  });
  assert.ok(completedObjectives.every((o) => o.done));

  // Passport validation rules
  assert.equal(isValidExplorerCode('DCDS-HUE-AB12CD'), true);
  assert.equal(isValidExplorerCode('BAD-CODE'), false);

  assert.equal(
    evaluatePassportIssuanceEligibility({
      role: UserRole.TEACHER,
      accountStatus: 'ACTIVE',
      characterCreated: true,
      libraryEnteredOrUnlocked: true,
      currentStatus: PassportStatus.NOT_ISSUED,
    }).allowed,
    false,
  );
  assert.equal(
    evaluatePassportIssuanceEligibility({
      role: UserRole.STUDENT,
      accountStatus: 'ACTIVE',
      characterCreated: true,
      libraryEnteredOrUnlocked: true,
      currentStatus: PassportStatus.ISSUED,
    }).alreadyIssued,
    true,
  );
  assert.equal(
    evaluatePassportIssuanceEligibility({
      role: UserRole.STUDENT,
      accountStatus: 'ACTIVE',
      characterCreated: true,
      libraryEnteredOrUnlocked: true,
      currentStatus: PassportStatus.NOT_ISSUED,
    }).allowed,
    true,
  );

  const eightLockedSlots = Array.from({ length: 8 }, (_, idx) => ({
    stampId: `STAMP-HUE-0${idx + 1}`,
    regionId: 'REG-HUE',
    regionCode: 'VN-HUE',
    slotNumber: idx + 1,
    slotCode: `HUE-SLOT-0${idx + 1}`,
    earned: false,
    awardedAt: null,
  }));
  assert.deepEqual(validateInitialHueStampSlots(eightLockedSlots), {
    valid: true,
    hueSlotCount: 8,
    earnedCount: 0,
  });
});

test('Phase 06 Scenarios 01–04 API E2E: issuance, concurrency idempotency, logout/relogin, RBAC, CSRF & Super Admin KPIs', async () => {
  const srv = await startTestServer();
  try {
    // 1. Bootstrap Super Admin (real SQLite, zero hardcoded credentials in app)
    const adminBoot = await apiJson(srv.baseUrl, '/api/admin/bootstrap', {
      method: 'POST',
      body: {
        email: 'owner@dauchandisan.edu.vn',
        password: 'AdminPassword123',
        confirmPassword: 'AdminPassword123',
        displayName: 'Chủ sở hữu hệ thống',
      },
    });
    assert.equal(adminBoot.status, 201);
    const adminToken = adminBoot.data.accessToken as string;

    // 2. Register Student A & Teacher T
    const regStudentA = await apiJson(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'STUDENT',
        displayName: 'Nguyễn Minh An',
        identifier: 'minhan_p6',
        password: 'StudentPassword123',
        confirmPassword: 'StudentPassword123',
        classCode: 'LOP-7A1',
      },
    });
    assert.equal(regStudentA.status, 201);
    const tokenA = regStudentA.data.accessToken as string;
    const studentAId = regStudentA.data.user.id as string;
    const cookieA = (regStudentA.setCookie ?? '').split(';')[0];

    const regTeacher = await apiJson(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'TEACHER',
        fullName: 'Thầy Hoàng Nam',
        workEmail: 'hoangnam@fptschool.edu.vn',
        organization: 'FPT School Huế',
        password: 'TeacherPassword123',
        confirmPassword: 'TeacherPassword123',
      },
    });
    assert.equal(regTeacher.status, 201);
    const teacherId = regTeacher.data.user.id as string;

    const approveTeacher = await apiJson(srv.baseUrl, `/api/admin/users/${teacherId}/approve`, {
      method: 'POST',
      token: adminToken,
      body: { note: 'Xác minh giáo viên test' },
    });
    assert.equal(approveTeacher.status, 200);

    const teacherLogin = await apiJson(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'TEACHER',
        identifier: 'hoangnam@fptschool.edu.vn',
        password: 'TeacherPassword123',
      },
    });
    assert.equal(teacherLogin.status, 200);
    const teacherToken = teacherLogin.data.accessToken as string;

    // 3. RBAC & Security checks BEFORE issuance (Scenario 04)
    const unauthPassport = await apiJson(srv.baseUrl, '/api/passport/me');
    assert.equal(unauthPassport.status, 401);

    const unauthIssue = await apiJson(srv.baseUrl, '/api/passport/issue', { method: 'POST' });
    assert.equal(unauthIssue.status, 401);

    const teacherIssue = await apiJson(srv.baseUrl, '/api/passport/issue', {
      method: 'POST',
      token: teacherToken,
    });
    assert.equal(teacherIssue.status, 403);

    const adminIssue = await apiJson(srv.baseUrl, '/api/passport/issue', {
      method: 'POST',
      token: adminToken,
    });
    assert.equal(adminIssue.status, 403);

    // Cross-origin CSRF attempt with cookie auth must be blocked with 403
    if (cookieA) {
      const csrfAttempt = await apiJson(srv.baseUrl, '/api/passport/issue', {
        method: 'POST',
        cookie: cookieA,
        origin: 'https://evil-site.example',
      });
      assert.equal(csrfAttempt.status, 403);
    }

    // Student A cannot issue passport before creating character
    const issueBeforeChar = await apiJson(srv.baseUrl, '/api/passport/issue', {
      method: 'POST',
      token: tokenA,
    });
    assert.equal(issueBeforeChar.status, 400);
    assert.equal(issueBeforeChar.data.code, 'CHARACTER_REQUIRED');

    // Create character for Student A
    const createChar = await apiJson(srv.baseUrl, '/api/character/me', {
      method: 'POST',
      token: tokenA,
      body: {
        displayName: 'Minh An Khám Phá',
        baseCharacterId: 'student_boy_default',
        gender: 'MALE',
        skinToneId: 'skin_natural',
        hairStyleId: 'hair_default',
        hairColorId: 'hair_chestnut',
        faceId: 'face_cheerful',
        outfitId: 'uniform_default',
        accessoryIds: ['acc_pith_hat'],
        animationProfileId: 'student_idle_v1',
      },
    });
    assert.equal(createChar.status, 201);

    // Student A still cannot issue passport before unlocking/entering library
    const issueBeforeLib = await apiJson(srv.baseUrl, '/api/passport/issue', {
      method: 'POST',
      token: tokenA,
    });
    assert.equal(issueBeforeLib.status, 400);
    assert.equal(issueBeforeLib.data.code, 'LIBRARY_ELIGIBILITY_REQUIRED');

    // Spoofing worldMapUnlocked before receiving passport stays FALSE server-side
    const spoofAttempt = await apiJson(srv.baseUrl, '/api/library/progress', {
      method: 'POST',
      token: tokenA,
      body: {
        libraryIntroStarted: true,
        librarianMet: true,
        dialogueCompleted: true,
        rulesReviewed: true,
        libraryIntroCompleted: true,
        worldMapUnlocked: true,
      },
    });
    assert.equal(spoofAttempt.status, 200);
    assert.equal(spoofAttempt.data.progress.passportReceived, false);
    assert.equal(spoofAttempt.data.progress.libraryIntroCompleted, false);
    assert.equal(spoofAttempt.data.progress.worldMapUnlocked, false);

    // 4. Scenario 01: Issue Heritage Passport for Student A
    const issueRes = await apiJson(srv.baseUrl, '/api/passport/issue', {
      method: 'POST',
      token: tokenA,
    });
    assert.equal(issueRes.status, 201);
    assert.equal(issueRes.data.alreadyIssued, false);
    assert.equal(issueRes.data.status, 'ISSUED');
    assert.ok(isValidExplorerCode(issueRes.data.passport.explorerCode));
    assert.equal(issueRes.data.stampSlots.length, 8);
    assert.equal(issueRes.data.earnedStamps.length, 0);
    assert.equal(issueRes.data.summary.earnedStampsCount, 0);
    assert.equal(issueRes.data.summary.totalSlotsCount, 8);
    // Ensure zero PII or heritage spoilers in passport payload
    assert.equal(issueRes.data.email, undefined);
    assert.equal(issueRes.data.password_hash, undefined);
    const serializedStr = JSON.stringify(issueRes.data);
    assert.ok(!serializedStr.includes('Đại Nội'), 'Locked stamp slots must NOT reveal heritage names');

    const firstPassportId = issueRes.data.passport.passportId as string;
    const firstExplorerCode = issueRes.data.passport.explorerCode as string;

    // 5. Scenario 02: Rapid concurrent & sequential duplicate issuance returns exact same passport
    const concurrentCalls = await Promise.all([
      apiJson(srv.baseUrl, '/api/passport/issue', { method: 'POST', token: tokenA }),
      apiJson(srv.baseUrl, '/api/passport/issue', { method: 'POST', token: tokenA }),
      apiJson(srv.baseUrl, '/api/passport/issue', { method: 'POST', token: tokenA }),
    ]);
    for (const res of concurrentCalls) {
      assert.equal(res.status, 200);
      assert.equal(res.data.alreadyIssued, true);
      assert.equal(res.data.passport.passportId, firstPassportId);
      assert.equal(res.data.passport.explorerCode, firstExplorerCode);
      assert.equal(res.data.earnedStamps.length, 0);
    }

    const passportRowCount = srv.db
      .prepare(`SELECT COUNT(*) AS count FROM passports WHERE user_id = ?`)
      .get(studentAId) as { count: number };
    assert.equal(Number(passportRowCount.count), 1);

    const userStampsCount = srv.db
      .prepare(`SELECT COUNT(*) AS count FROM user_stamps WHERE user_id = ?`)
      .get(studentAId) as { count: number };
    assert.equal(Number(userStampsCount.count), 0);

    // 6. Complete library intro & unlock World Map after passport is issued
    const unlockMapRes = await apiJson(srv.baseUrl, '/api/library/progress', {
      method: 'POST',
      token: tokenA,
      body: {
        rulesReviewed: true,
        libraryIntroCompleted: true,
        worldMapUnlocked: true,
        lastVisitedRoute: '/student/world-map',
      },
    });
    assert.equal(unlockMapRes.status, 200);
    assert.equal(unlockMapRes.data.progress.passportReceived, true);
    assert.equal(unlockMapRes.data.progress.libraryIntroCompleted, true);
    assert.equal(unlockMapRes.data.progress.worldMapUnlocked, true);
    assert.equal(unlockMapRes.data.progress.missionStatus, 'COMPLETED');

    // 7. Scenario 03: Logout and re-login restores exact passport & library unlock state
    const logoutRes = await apiJson(srv.baseUrl, '/api/auth/logout', {
      method: 'POST',
      token: tokenA,
    });
    assert.equal(logoutRes.status, 200);

    const reloginRes = await apiJson(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'STUDENT',
        identifier: 'minhan_p6',
        password: 'StudentPassword123',
      },
    });
    assert.equal(reloginRes.status, 200);
    const tokenA2 = reloginRes.data.accessToken as string;
    assert.equal(reloginRes.data.studentProfile.passportReceived, true);
    assert.equal(reloginRes.data.studentProfile.passportId, firstPassportId);
    assert.equal(reloginRes.data.studentProfile.explorerCode, firstExplorerCode);
    assert.equal(reloginRes.data.studentProfile.libraryIntroCompleted, true);
    assert.equal(reloginRes.data.studentProfile.worldMapUnlocked, true);

    const persistedPassport = await apiJson(srv.baseUrl, '/api/passport/me', { token: tokenA2 });
    assert.equal(persistedPassport.status, 200);
    assert.equal(persistedPassport.data.passport.passportId, firstPassportId);
    assert.equal(persistedPassport.data.passport.explorerCode, firstExplorerCode);
    assert.equal(persistedPassport.data.worldMapUnlocked, true);

    // 8. Student B isolation check (Student B sees NOT_ISSUED, never Student A's passport)
    const regStudentB = await apiJson(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'STUDENT',
        displayName: 'Trần Bảo Ngọc',
        identifier: 'baongoc_p6',
        password: 'StudentPassword123',
        confirmPassword: 'StudentPassword123',
      },
    });
    assert.equal(regStudentB.status, 201);
    const tokenB = regStudentB.data.accessToken as string;

    const studentBPassport = await apiJson(srv.baseUrl, '/api/passport/me', { token: tokenB });
    assert.equal(studentBPassport.status, 200);
    assert.equal(studentBPassport.data.status, 'NOT_ISSUED');
    assert.equal(studentBPassport.data.passport, null);

    // 9. Super Admin Dashboard & User Detail real SQLite KPIs
    const adminDash = await apiJson(srv.baseUrl, '/api/admin/dashboard?range=7d', {
      token: adminToken,
    });
    assert.equal(adminDash.status, 200);
    assert.equal(adminDash.data.kpis.totalStudents, 2);
    assert.equal(adminDash.data.kpis.libraryVisitedCount, 1);
    assert.equal(adminDash.data.kpis.passportIssuedCount, 1);
    assert.equal(adminDash.data.kpis.libraryCompletedCount, 1);
    assert.equal(adminDash.data.kpis.worldMapUnlockedCount, 1);
    assert.equal(adminDash.data.kpis.onboardingCompletionRate, 50);

    const adminStudentDetail = await apiJson(srv.baseUrl, `/api/admin/users/${studentAId}`, {
      token: adminToken,
    });
    assert.equal(adminStudentDetail.status, 200);
    assert.equal(adminStudentDetail.data.passport.passportId, firstPassportId);
    assert.equal(adminStudentDetail.data.passport.explorerCode, firstExplorerCode);
    assert.equal(adminStudentDetail.data.passport.earnedStampsCount, 0);
    assert.equal(adminStudentDetail.data.libraryProgress.worldMapUnlocked, true);
    assert.equal(adminStudentDetail.data.user.onboarding.passportReceived, true);
    assert.equal(adminStudentDetail.data.user.onboarding.worldMapUnlocked, true);
    assert.equal(adminStudentDetail.data.user.password_hash, undefined);
  } finally {
    await srv.close();
  }
});
