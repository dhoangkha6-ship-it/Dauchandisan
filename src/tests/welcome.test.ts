import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WELCOME_CONFIG,
  WELCOME_NAV_ITEMS,
  WELCOME_SCENE_LAYERS,
  getAvailableGraphicLayerAssets,
  hasApprovedAudioAssets,
} from '../features/welcome/config/welcome.config';
import { computeParallaxShift } from '../features/welcome/components/ParallaxController';
import {
  computeContainedFrameDimensions,
  resolveExploreDestination,
} from '../features/welcome/utils/welcomeNavigation';
import { resolveInitialStage } from '../features/welcome/hooks/useWelcomeAnimation';
import { ROUTES } from '../constants/routes';
import { PassportStatus, UserRole } from '../domain/types/enums';

test('WELCOME_CONFIG uses true 2.5D multi-layer environment with clean scenic assets and official Vietnamese copy', () => {
  assert.equal(WELCOME_CONFIG.mode, 'LAYERED_2_5D_ENVIRONMENT');
  assert.equal(WELCOME_CONFIG.brandName, 'Dấu Chân Di Sản');
  assert.equal(
    WELCOME_CONFIG.subtitleBanner,
    'Mỗi bước chân, một câu chuyện lịch sử.',
  );
  assert.equal(WELCOME_CONFIG.primaryCtaLabel, 'Bắt đầu hành trình');
  assert.equal(WELCOME_CONFIG.secondaryCtaLabel, 'Xem giới thiệu');
  assert.equal(WELCOME_CONFIG.loginCtaLabel, 'Đăng nhập');
  assert.equal(WELCOME_CONFIG.cleanLandscapePath, '/assets/welcome/clean-landscape.webp');
  assert.equal(WELCOME_CONFIG.defaultAuthDestination, ROUTES.AUTH);

  const visibleCopy = [
    WELCOME_CONFIG.brandName,
    WELCOME_CONFIG.subtitleBanner,
    WELCOME_CONFIG.primaryCtaLabel,
    WELCOME_CONFIG.secondaryCtaLabel,
    WELCOME_CONFIG.loginCtaLabel,
  ].join(' ');
  for (const forbidden of ['NOVA', 'GIEO', 'AI EDUCAMP']) {
    assert.equal(visibleCopy.includes(forbidden), false);
  }
});

test('WELCOME_SCENE_LAYERS defines 14 ordered depth planes (Layer 00..12 incl. 09a/09b) with strictly increasing z-index', () => {
  assert.equal(WELCOME_SCENE_LAYERS.length, 14);
  for (let i = 1; i < WELCOME_SCENE_LAYERS.length; i += 1) {
    assert.ok(
      WELCOME_SCENE_LAYERS[i].zIndex > WELCOME_SCENE_LAYERS[i - 1].zIndex,
      `Layer ${WELCOME_SCENE_LAYERS[i].id} must have strictly greater zIndex than ${WELCOME_SCENE_LAYERS[i - 1].id}`,
    );
  }

  const availableAssets = getAvailableGraphicLayerAssets();
  assert.equal(availableAssets.length, 5);
  assert.deepEqual(
    availableAssets.map((l) => l.filePath),
    [
      '/assets/welcome/clean-landscape.webp',
      '/assets/welcome/sailing-boat.png',
      '/assets/welcome/explorer-duo.png',
      '/assets/welcome/leaves-top-left.png',
      '/assets/welcome/lotus-right.png',
    ],
  );

  const uiLayers = WELCOME_SCENE_LAYERS.filter((l) => l.responsiveBehavior === 'UI_LOCKED');
  assert.equal(uiLayers.length, 2);
  assert.ok(uiLayers.every((l) => l.parallaxFactor === 0));
});

test('WELCOME_NAV_ITEMS declares real navigation buttons matching official welcome bar', () => {
  assert.equal(WELCOME_NAV_ITEMS.length, 4);
  assert.deepEqual(
    WELCOME_NAV_ITEMS.map((item) => item.id),
    ['home', 'explore', 'materials', 'leaderboard'],
  );
  assert.deepEqual(
    WELCOME_NAV_ITEMS.map((item) => item.label),
    ['Trang chủ', 'Khám phá', 'Học liệu', 'Bảng xếp hạng'],
  );
});

test('computeParallaxShift maps pointer coordinates symmetrically and clamps strictly within maxShiftPx', () => {
  // Center pointer -> (0, 0)
  assert.deepEqual(computeParallaxShift(500, 300, 1000, 600, 26), { x: 0, y: 0 });

  // Top-left corner -> positive inverse shift
  const topLeft = computeParallaxShift(0, 0, 1000, 600, 26);
  assert.equal(topLeft.x, 26);
  assert.ok(topLeft.y > 0 && topLeft.y <= 15);

  // Far out-of-bounds pointer still clamps strictly to [-maxShift, +maxShift]
  const clamped = computeParallaxShift(9999, 9999, 1000, 600, 26);
  assert.equal(clamped.x, -26);
  assert.ok(clamped.y < 0 && clamped.y >= -15);
});

test('resolveExploreDestination enforces official User Flow without skipping onboarding steps', () => {
  assert.equal(
    resolveExploreDestination({
      authStatus: 'UNAUTHENTICATED',
      role: null,
      characterInitialized: false,
      passportStatus: PassportStatus.NOT_ISSUED,
      lastVisitedRoute: null,
    }),
    ROUTES.AUTH,
  );

  assert.equal(
    resolveExploreDestination({
      authStatus: 'AUTHENTICATED',
      role: UserRole.SUPER_ADMIN,
      characterInitialized: false,
      passportStatus: PassportStatus.NOT_ISSUED,
      lastVisitedRoute: null,
    }),
    ROUTES.ADMIN_DASHBOARD,
  );

  assert.equal(
    resolveExploreDestination({
      authStatus: 'AUTHENTICATED',
      role: UserRole.TEACHER,
      characterInitialized: false,
      passportStatus: PassportStatus.NOT_ISSUED,
      lastVisitedRoute: null,
    }),
    ROUTES.TEACHER_DASHBOARD,
  );

  assert.equal(
    resolveExploreDestination({
      authStatus: 'AUTHENTICATED',
      role: UserRole.STUDENT,
      characterInitialized: false,
      passportStatus: PassportStatus.NOT_ISSUED,
      lastVisitedRoute: ROUTES.STUDENT_WORLD_MAP,
    }),
    ROUTES.STUDENT_CHARACTER,
  );

  assert.equal(
    resolveExploreDestination({
      authStatus: 'AUTHENTICATED',
      role: UserRole.STUDENT,
      characterInitialized: true,
      passportStatus: PassportStatus.NOT_ISSUED,
      lastVisitedRoute: null,
    }),
    ROUTES.STUDENT_SCHOOL,
  );

  assert.equal(
    resolveExploreDestination({
      authStatus: 'AUTHENTICATED',
      role: UserRole.STUDENT,
      characterInitialized: true,
      passportStatus: PassportStatus.ISSUED,
      lastVisitedRoute: ROUTES.STUDENT_MAP_HUE,
    }),
    ROUTES.STUDENT_MAP_HUE,
  );
});

test('computeContainedFrameDimensions preserves aspect ratio and audio remains honestly pending', () => {
  const dims = computeContainedFrameDimensions(1366, 768, 1672, 941);
  assert.ok(dims.width <= 1366.01);
  assert.ok(dims.height <= 768.01);
  assert.equal(hasApprovedAudioAssets(), false);
  assert.equal(WELCOME_CONFIG.audioAssets.ambientTrackPath, null);
  assert.equal(resolveInitialStage(true), 'READY');
  assert.equal(resolveInitialStage(false), 'ENTERING');
});
