import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CharacterGender } from '../domain/types/enums';
import { createDefaultCharacterDraft } from '../features/character/config/characterCatalog';
import {
  CameraController,
  CharacterController,
  CollisionManager,
  NavigationManager,
  SCENE_CAMERA_PRESETS,
  TransportManager,
  TravelRouteManager,
  WORLD_SCENE_CATALOG,
  isTravelSessionCompleted,
  mapPhaseToTravelLifecycle,
  markTravelSessionCompleted,
  resetCompletedTravelSessionsForTest,
  resolveUnifiedAvatarProfile,
  screenToWorldCoverCoord,
  type WorldSceneId,
} from '../world';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.resolve(ROOT, relPath), 'utf8');
}

test('V13.0 P0 §1–§3 — CameraController configures human-scale Explore zoom per scene, toggles Overview, and clamps to scene bounds', () => {
  const sceneIds: WorldSceneId[] = ['fpt_library', 'fpt_lobby', 'fpt_campus', 'dai_noi_forecourt'];
  const collision = new CollisionManager();
  const nav = new NavigationManager(collision);

  for (const id of sceneIds) {
    const scene = WORLD_SCENE_CATALOG[id];
    const preset = SCENE_CAMERA_PRESETS[id];
    assert.ok(
      preset.exploreZoom >= 1.25 && preset.exploreZoom <= 1.45,
      `${id} exploreZoom (${preset.exploreZoom}) must present human architectural scale instead of miniature dollhouse`,
    );
    assert.equal(preset.overviewZoom, 1.0, `${id} overviewZoom must cleanly show full scene`);

    const cam = new CameraController({ x: 50, y: 50 }, id);
    const configured = cam.configureForScene(scene, { x: 40, y: 40 }, 'EXPLORE');
    assert.equal(configured.mode, 'EXPLORE');
    assert.equal(configured.zoom, preset.exploreZoom);

    // Camera clamped inside scene visible half-extents (never reveals empty void beyond edges)
    const halfW = scene.worldWidth / (2 * preset.exploreZoom);
    const halfH = scene.worldHeight / (2 * preset.exploreZoom);
    assert.ok(configured.x >= halfW - 0.01 && configured.x <= scene.worldWidth - halfW + 0.01);
    assert.ok(configured.y >= halfH - 0.01 && configured.y <= scene.worldHeight - halfH + 0.01);

    // Toggle to OVERVIEW and back to EXPLORE
    const overview = cam.toggleOverview();
    assert.equal(overview.mode, 'OVERVIEW');
    assert.equal(overview.targetZoom, 1.0);
    const backToExplore = cam.toggleOverview();
    assert.equal(backToExplore.mode, 'EXPLORE');
    assert.equal(backToExplore.targetZoom, preset.exploreZoom);

    // CharacterController integrates CameraController & scene-calibrated speed
    const ctrl = new CharacterController(
      scene.spawnPoints[scene.defaultSpawnId].position,
      'S',
      collision,
      nav,
      id,
    );
    const state = ctrl.configureForScene(scene, 'EXPLORE');
    assert.equal(state.zoom, preset.exploreZoom);

    // Click-to-world projection stays accurate even when zoomed into Explore mode (> 1.0)
    const rect = { left: 0, top: 0, width: 1280, height: 720 };
    const centerWorld = screenToWorldCoverCoord(
      640,
      360,
      rect,
      scene.worldWidth,
      scene.worldHeight,
      state.x,
      state.y,
      state.zoom,
    );
    assert.ok(Math.abs(centerWorld.x - state.x) < 0.05);
    assert.ok(Math.abs(centerWorld.y - state.y) < 0.05);
  }
});

test('V13.0 P0 §5 — Unified AvatarRenderer preserves student appearance across outfits, gender, hair, skin, and accessories', () => {
  const girlAoDai = {
    ...createDefaultCharacterDraft(CharacterGender.FEMALE, 'Minh Anh'),
    outfitId: 'outfit_ao_dai_hue' as const,
    hairColorId: 'hair_dark_espresso' as const,
    skinToneId: 'skin_bright' as const,
    accessoryIds: ['acc_backpack', 'acc_glasses', 'acc_hair_ribbon', 'acc_scarf'],
  };
  const profile = resolveUnifiedAvatarProfile(girlAoDai);
  assert.equal(profile.displayName, 'Minh Anh');
  assert.equal(profile.isFemale, true);
  assert.equal(profile.isAoDai, true);
  assert.equal(profile.shirtColor, '#6D4C9E');
  assert.equal(profile.pantsColor, '#F5F0FF');
  assert.equal(profile.hairColor, '#3B261C');
  assert.equal(profile.skinTone, '#FFE8D6');
  assert.equal(profile.hasGlasses, true);
  assert.equal(profile.hasRibbon, true);
  assert.equal(profile.hasScarf, true);
  assert.equal(profile.hasBackpack, true);

  // Verify drawVehicle2D & HueStreetTransitScene consume AvatarRenderer instead of hardcoded orange silhouettes
  const vehicleSrc = readSrc('src/world/render/drawVehicle2D.ts');
  assert.ok(vehicleSrc.includes('drawUnifiedBicycleRider2D'), 'Bicycle rider must use unified AvatarRenderer');
  assert.ok(
    vehicleSrc.includes('drawUnifiedCabinWindowPassenger2D'),
    'Bus/Shuttle/Taxi window passenger must use unified AvatarRenderer',
  );

  const transitSrc = readSrc('src/world/components/HueStreetTransitScene.tsx');
  assert.ok(
    transitSrc.includes('drawUnifiedCabinBackView2D'),
    'Interior cabin transit view must render unified student avatar',
  );
  const schoolMapSrc = readSrc('src/features/school/isometric/SchoolIsometricMap.tsx');
  assert.ok(
    schoolMapSrc.includes('playerConfig={characterConfig}'),
    'SchoolIsometricMap must pass saved characterConfig into HueStreetTransitScene',
  );
});

test('V13.0 P0 §9 — Travel state machine enforces monotonic lifecycle and blocks duplicate arrival animation replay', () => {
  resetCompletedTravelSessionsForTest();
  const routes = new TravelRouteManager();
  const mgr = new TransportManager();
  const daiNoi = routes.getRouteToStation('HUE-03');

  const sess = mgr.startJourney({
    route: daiNoi,
    mode: 'SCHOOL_SHUTTLE',
    pointCost: 0,
    scaledDurationSec: 8,
  });

  assert.equal(mgr.getLifecycleStage(), 'CONFIRMED');
  mgr.advancePhase('STEP_06_DOOR_OPEN');
  assert.equal(mgr.getLifecycleStage(), 'BOARDING');
  mgr.advancePhase('STEP_09_STREET_TRANSIT');
  assert.equal(mgr.getLifecycleStage(), 'IN_TRANSIT');

  // Monotonic guard: cannot regress back to earlier boarding/pickup phase
  mgr.advancePhase('STEP_03_WALK_TO_PICKUP');
  assert.equal(mgr.session?.phase, 'STEP_09_STREET_TRANSIT');

  // Transition to arriving -> exiting -> completed
  mgr.advancePhase('STEP_11_ARRIVE_DROPOFF');
  assert.equal(mgr.getLifecycleStage(), 'ARRIVING');
  mgr.advancePhase('STEP_13_ALIGHTING');
  assert.equal(mgr.getLifecycleStage(), 'EXITING');
  mgr.advancePhase('STEP_14_RESTORE_CONTROL');
  assert.equal(mgr.getLifecycleStage(), 'COMPLETED');
  assert.equal(isTravelSessionCompleted(sess.sessionId), true);

  // Completed session CANNOT be restored to replay arrival drop-off a second time
  const mgr2 = new TransportManager();
  mgr2.restoreSession({ ...sess, phase: 'STEP_11_ARRIVE_DROPOFF' });
  assert.equal(mgr2.session, null, 'Completed travel session must never restore into STEP_11 arrival replay');

  // Direct ledger check
  markTravelSessionCompleted('trip-manual-check');
  assert.equal(isTravelSessionCompleted('trip-manual-check'), true);
  assert.equal(mapPhaseToTravelLifecycle('STEP_15_WALK_TO_ENTRANCE'), 'COMPLETED');

  // Verify StationDropoffArrivalOverlay no longer puts doorOpened in its animation useEffect deps
  const shellSrc = readSrc('src/heritage/shared/components/HeritageStationShell.tsx');
  assert.ok(
    !shellSrc.includes('[doorOpened, session.vehicle, stationNumber]'),
    'StationDropoffArrivalOverlay must not re-run arrival animation when doorOpened flips true',
  );
  assert.ok(
    shellSrc.includes('markTravelSessionCompleted(stationDropoffSession.sessionId)'),
    'StationDropoffArrivalOverlay must mark sessionId completed on alighting',
  );

  // Verify Hue03StationScene clears location state on dropoff completion
  const hue03Src = readSrc('src/heritage/stations/HUE_03/scenes/Hue03StationScene.tsx');
  assert.ok(
    hue03Src.includes('markTravelSessionCompleted(completedSession.sessionId)'),
    'Hue03StationScene must mark arrival session completed once',
  );
  assert.ok(
    hue03Src.includes('navigate(location.pathname, { replace: true, state: null })'),
    'Hue03StationScene must clear router state after arrival completes',
  );
});

test('V13.0 P0 §23–§26 — MissionStage provides step-by-step zero-scroll navigation across all 5 shared game engines', () => {
  const playerSrc = readSrc('src/heritage/shared/components/FullscreenMissionPlayer.tsx');
  assert.ok(playerSrc.includes('export function MissionStepBar'), 'Must export MissionStepBar');
  assert.ok(playerSrc.includes('export function MissionStepFooter'), 'Must export MissionStepFooter');
  assert.ok(playerSrc.includes('lg:overflow-hidden'), 'Desktop MissionStage must lock 16:9 zero-scroll outer frame');
  assert.ok(!/className=[^\n]*backdrop-blur/.test(playerSrc), 'MissionStage must remain 100% opaque without backdrop-blur');

  const gamesSrc = readSrc('src/heritage/shared/minigames/SharedInteractiveGames.tsx');
  assert.ok(gamesSrc.includes('function StepStageLayout'), 'SharedInteractiveGames must use unified StepStageLayout');
  const stepLayoutUsages = (gamesSrc.match(/<StepStageLayout/g) ?? []).length;
  assert.equal(
    stepLayoutUsages,
    5,
    `All 5 shared interactive game engines must use StepStageLayout (found ${stepLayoutUsages})`,
  );
});
