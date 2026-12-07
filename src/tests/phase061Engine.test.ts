import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REQUIRED_ANIMATION_STATES,
  evaluateCharacterPose,
  resolveCompatibleAccessories,
  resolveViewAngleFromYaw,
} from '../features/character/utils/characterKinematics';
import {
  AMBIENT_STUDENT_NPCS,
  CAMPUS_25D_ZONES,
  checkPortalTrigger25D,
  computeDepthScale25D,
  findNearestInteraction25D,
  resolveMovement25D,
} from '../features/school/engine/fptCampus25D';
import {
  DAU_COMPANION_IDENTITY,
  DAU_INTRO_SCRIPT,
  getDauContextualHint,
} from '../features/companion/dauCompanionConfig';
import {
  PASSPORT_IDENTITY,
  createDefaultHueStampSlots,
} from '../features/passport/PassportConfig';
import {
  HOANG_SA_CENTER,
  HOANG_SA_ISLANDS,
  HUE_EXPLORATION_PINS,
  HUE_STARTING_POINT,
  TRUONG_SA_CENTER,
  TRUONG_SA_ISLANDS,
  VIETNAM_MAINLAND_GEO,
  VIETNAM_MAP_REGIONS,
  canAccessHueExploration,
  clampMapTransform,
  computeHuePinFocusTransform,
  projectVietnamGeo,
} from '../features/maps/vietnamMapData';

test('Character Kinematics 2.5D: evaluates all 11 animation states, enforces accessory compatibility, and maps studio yaw angles', () => {
  assert.equal(REQUIRED_ANIMATION_STATES.length, 11);

  for (const state of REQUIRED_ANIMATION_STATES) {
    const pose = evaluateCharacterPose(state, 1.25, state === 'TALK');
    assert.ok(Number.isFinite(pose.pelvisY));
    assert.ok(Number.isFinite(pose.leftHipDeg));
    assert.ok(Number.isFinite(pose.rightKneeDeg));
    assert.ok(Number.isFinite(pose.leftShoulderDeg));
    assert.ok(Number.isFinite(pose.headTiltDeg));
  }

  // Accessory compatibility: explorer hat suppresses hair ribbon; scarf suppresses on Ao Dai; 3-way bag conflict resolves cleanly
  const compat = resolveCompatibleAccessories(
    [
      'acc_pith_hat',
      'acc_hair_ribbon',
      'acc_backpack',
      'acc_crossbody_bag',
      'acc_camera',
      'acc_glasses',
      'acc_scarf',
    ],
    'outfit_ao_dai_hue',
  );
  assert.ok(compat.active.includes('acc_pith_hat'));
  assert.ok(compat.active.includes('acc_backpack'));
  assert.ok(compat.active.includes('acc_glasses'));
  const suppressedIds = compat.suppressed.map((s) => s.id);
  assert.ok(suppressedIds.includes('acc_hair_ribbon'));
  assert.ok(suppressedIds.includes('acc_crossbody_bag'));
  assert.ok(suppressedIds.includes('acc_scarf'));

  // Studio inspection yaw angle resolution
  assert.equal(resolveViewAngleFromYaw(0).view, 'front');
  assert.equal(resolveViewAngleFromYaw(Math.PI).view, 'back');
  assert.equal(resolveViewAngleFromYaw(Math.PI / 2).view, 'right');
  assert.equal(resolveViewAngleFromYaw(-Math.PI / 2).view, 'left');
});

test('DẤU Companion: exposes exact 4-line Total Visual Recovery 2.0 intro script and contextual hints', () => {
  assert.equal(DAU_COMPANION_IDENTITY.name, 'DẤU');
  assert.equal(DAU_INTRO_SCRIPT.length, 4);
  assert.equal(DAU_INTRO_SCRIPT[0].text, 'Xin chào! Mình là DẤU, người bạn đồng hành của bạn.');
  assert.equal(
    DAU_INTRO_SCRIPT[1].text,
    'Chúng ta sẽ bắt đầu hành trình khám phá di sản từ FPT School Huế.',
  );
  assert.equal(
    DAU_INTRO_SCRIPT[2].text,
    'Trước tiên, hãy gặp thầy cô ở phía trước trường để nhận nhiệm vụ.',
  );
  assert.equal(
    DAU_INTRO_SCRIPT[3].text,
    'Sau đó, chúng ta sẽ đến thư viện để nhận Hộ chiếu di sản.',
  );

  const hintCourtyard = getDauContextualHint({
    zone: 'courtyard',
    teacherMet: false,
    schoolIntroCompleted: false,
    librarianMet: false,
    passportReceived: false,
    worldMapUnlocked: false,
  });
  assert.ok(hintCourtyard.message.length > 10);

  const hintAfterTeacher = getDauContextualHint({
    zone: 'courtyard',
    teacherMet: true,
    schoolIntroCompleted: true,
    librarianMet: false,
    passportReceived: false,
    worldMapUnlocked: false,
  });
  assert.ok(hintAfterTeacher.message.length > 10);

  const hintLibrary = getDauContextualHint({
    zone: 'library',
    teacherMet: true,
    schoolIntroCompleted: true,
    librarianMet: false,
    passportReceived: false,
    worldMapUnlocked: false,
  });
  assert.ok(hintLibrary.message.length > 10);
});

test('FPT School Huế 2.5D Navigation: walkable bounds, obstacle collision sliding, physical doors, and living student NPCs', () => {
  assert.ok(CAMPUS_25D_ZONES.courtyard);
  assert.ok(CAMPUS_25D_ZONES.lobby);
  assert.ok(CAMPUS_25D_ZONES.library);
  assert.ok(AMBIENT_STUDENT_NPCS.length >= 4);

  // Perspective scale increases smoothly as character moves closer (higher Y)
  const farScale = computeDepthScale25D('courtyard', 66);
  const nearScale = computeDepthScale25D('courtyard', 88);
  assert.ok(nearScale > farScale);

  // Physical door portal from Courtyard into Lobby works by walking through entrance
  const courtyardDoor = checkPortalTrigger25D('courtyard', 50, 65);
  assert.equal(courtyardDoor?.id, 'portal-courtyard-to-lobby');
  assert.equal(courtyardDoor?.targetZone, 'lobby');

  // Physical door portal from Lobby into Library works by walking through glass library door
  const libraryDoor = checkPortalTrigger25D('lobby', 80, 67);
  assert.equal(libraryDoor?.id, 'portal-lobby-to-library');
  assert.equal(libraryDoor?.targetZone, 'library');

  // Collision keeps player outside solid curved reception desk in Library
  const moved = resolveMovement25D('library', 35, 74, -15, 0);
  assert.ok(moved.x >= 31, 'Player must not clip into curved reception desk');

  // Teacher is outside in Courtyard, Librarian is inside Library
  assert.equal(findNearestInteraction25D('courtyard', 38.5, 74)?.id, 'teacher');
  assert.equal(findNearestInteraction25D('library', 34, 72)?.id, 'librarian');
});

test('Vietnam Map & Hue Map: accurate geographic coordinates for Hoang Sa & Truong Sa, Hue-only unlock, and 8 numbered Hue pins', () => {
  assert.ok(VIETNAM_MAINLAND_GEO.length >= 40);
  assert.ok(HOANG_SA_ISLANDS.length >= 5);
  assert.ok(TRUONG_SA_ISLANDS.length >= 8);

  // Geographic sanity: Hoang Sa lies directly east of Hue (~16.5°N, ~112°E)
  const hue = VIETNAM_MAP_REGIONS.find((r) => r.id === 'region-hue');
  assert.ok(hue);
  assert.equal(hue.status, 'UNLOCKED');
  assert.equal(hue.hasNgoMonEmblem, true);

  const huePt = projectVietnamGeo(hue.geo);
  const hoangSaPt = projectVietnamGeo(HOANG_SA_CENTER);
  const truongSaPt = projectVietnamGeo(TRUONG_SA_CENTER);

  assert.ok(hoangSaPt.x > huePt.x + 150, 'Hoang Sa must project strictly east of Hue');
  assert.ok(Math.abs(hoangSaPt.y - huePt.y) < 30, 'Hoang Sa must lie at nearly the same latitude as Hue');
  assert.ok(truongSaPt.y > hoangSaPt.y + 200, 'Truong Sa must project strictly south of Hoang Sa');
  assert.ok(truongSaPt.x > huePt.x + 200, 'Truong Sa must project east into the East Sea');

  // ONLY Hue is unlocked in the current phase
  const unlockedRegions = VIETNAM_MAP_REGIONS.filter((r) => r.status === 'UNLOCKED');
  assert.equal(unlockedRegions.length, 1);
  assert.equal(unlockedRegions[0].id, 'region-hue');

  // Hue Map: FPT School Hue starting point + 8 numbered pins 01..08
  assert.equal(HUE_STARTING_POINT.label, 'FPT School Huế');
  assert.equal(HUE_EXPLORATION_PINS.length, 8);
  assert.deepEqual(
    HUE_EXPLORATION_PINS.map((p) => p.pinNumber),
    ['01', '02', '03', '04', '05', '06', '07', '08'],
  );

  // Camera focus and clamping behave deterministically
  const focus = computeHuePinFocusTransform(HUE_EXPLORATION_PINS[0], 1.65);
  assert.equal(focus.scale, 1.65);
  assert.ok(Number.isFinite(focus.translateX) && Number.isFinite(focus.translateY));

  const clamped = clampMapTransform({ scale: 99, translateX: 99999, translateY: -99999 });
  assert.equal(clamped.scale, 2.8);
  assert.ok(clamped.translateX <= 2.8 * 460);

  assert.equal(canAccessHueExploration(false), false);
  assert.equal(canAccessHueExploration(true), true);
});

test('Vietnamese Heritage Passport: defines 8 empty Hue slots with zero pre-awarded stamps', () => {
  assert.equal(PASSPORT_IDENTITY.brandName, 'DẤU CHÂN DI SẢN');
  const slots = createDefaultHueStampSlots();
  assert.equal(slots.length, 8);
  assert.ok(slots.every((s) => s.earned === false && s.awardedAt === null));
  assert.deepEqual(
    slots.map((s) => s.slotCode),
    ['HUE-01', 'HUE-02', 'HUE-03', 'HUE-04', 'HUE-05', 'HUE-06', 'HUE-07', 'HUE-08'],
  );
});
