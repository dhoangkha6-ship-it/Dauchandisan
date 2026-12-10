import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ALLOWED_THCS_TRANSPORT_MODES,
  FPT_HUE_TO_HUE03_ROAD_SEQUENCE,
  REAL_HUE_JOURNEY_ROUTE_HUE03,
  TRAVEL_SCENE_ASSET_FILENAMES,
  TravelCamera,
  TravelController,
  TravelRouteManager,
  claimTravelChargeOnce,
  getTravelRouteDefinitionForStation,
  hasChargedTravelId,
  hasCompletedRouteFirstRun,
  markRouteFirstRunCompleted,
  resetTravelControllerLedgersForTest,
  resolveTravelCharacterPose,
} from '../world';

const ROOT = process.cwd();

test('V13.1 §2 — Route FPT_HUE_TO_HUE03 is locked to exact video sequence via Cầu Phú Xuân & Cửa Ngăn (never Cầu Trường Tiền)', () => {
  const route = REAL_HUE_JOURNEY_ROUTE_HUE03;
  assert.equal(route.routeId, 'FPT_HUE_TO_HUE03');
  assert.equal(route.origin, 'FPT School Huế');
  assert.equal(route.destination, 'Ngọ Môn – Đại Nội Huế');
  assert.equal(route.stationId, 'HUE-03');
  assert.equal(route.referenceDistanceKm, 7.5);
  assert.equal(route.referenceDrivingMinutes, 16);
  assert.equal(route.isIllustrativeRouteMap, true);
  assert.ok(route.illustrativeMapDisclaimer.includes('minh họa'));

  // Exact 15-road sequence
  assert.deepEqual(route.roadSequence, FPT_HUE_TO_HUE03_ROAD_SEQUENCE);
  assert.equal(route.roadSequence.length, 15);
  assert.equal(route.roadSequence[0], 'FPT School Huế');
  assert.ok(route.roadSequence.includes('Cầu Phú Xuân'));
  assert.ok(route.roadSequence.includes('Cửa Ngăn (ĐT8B)'));
  assert.equal(route.roadSequence[route.roadSequence.length - 1], 'Quảng trường Ngọ Môn');

  // Strict prohibition: NEVER swap Cầu Phú Xuân with Cầu Trường Tiền
  const seqText = route.roadSequence.join(' ').toLowerCase();
  assert.equal(seqText.includes('trường tiền'), false);

  // TravelRouteManager for HUE-03 also locks to Cầu Phú Xuân & Cửa Ngăn without Trường Tiền
  const mgr = new TravelRouteManager();
  const hue03Spec = mgr.getRouteToStation('HUE-03');
  assert.equal(hue03Spec.id, 'FPT_HUE_TO_HUE03');
  assert.equal(hue03Spec.verifiedRoadDistanceKm, 7.5);
  assert.ok(hue03Spec.routeSummary.includes('Cầu Phú Xuân'));
  assert.ok(hue03Spec.routeSummary.includes('Cửa Ngăn'));
  assert.equal(hue03Spec.routeSummary.toLowerCase().includes('trường tiền'), false);
  assert.equal(hue03Spec.waypointsLabels.join(' ').toLowerCase().includes('trường tiền'), false);

  // Free travel option preserved (SCHOOL_SHUTTLE = 0 xu) while BICYCLE is unified at 10 xu (V21.0 §28)
  const options = mgr.getTransportOptionsForRoute(hue03Spec, 0);
  const freeOptions = options.filter((o) => o.pointCost === 0 && !o.disabled);
  assert.ok(freeOptions.length >= 1, 'Students with 0 points must retain free FPT Shuttle option');
  const bikeOpt = options.find((o) => o.mode === 'BICYCLE');
  assert.equal(bikeOpt?.pointCost, 10, 'Unified bicycle cost must be 10 xu (V21.0 §28)');
  assert.ok(ALLOWED_THCS_TRANSPORT_MODES.includes('SCHOOL_SHUTTLE'));
  assert.ok(ALLOWED_THCS_TRANSPORT_MODES.includes('BICYCLE'));
});

test('V13.1 §3 & §4 — Travel World has all 9 distinct scenes (T01..T09), 53s total duration, 4 layers, and verified disk assets', () => {
  const route = REAL_HUE_JOURNEY_ROUTE_HUE03;
  assert.equal(route.scenes.length, 9);
  assert.equal(route.defaultTotalDurationSec, 53);

  const expectedIds = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09'];
  assert.deepEqual(
    route.scenes.map((s) => s.sceneId),
    expectedIds,
  );

  // Verify every scene config has 4 layers, collision guards, and real non-empty image assets on disk
  for (const scene of route.scenes) {
    assert.ok(scene.backgroundLayers.length >= 4, `${scene.sceneId} must have >= 4 parallax layers`);
    assert.ok(scene.collisionAreas.length >= 1, `${scene.sceneId} must define collision guards`);
    assert.ok(scene.foregroundMasks.length >= 1, `${scene.sceneId} must define foreground occlusion`);
    assert.ok(scene.sourceVideoTimestamp.length > 0, `${scene.sceneId} must link video timestamp`);

    const assetFilename = TRAVEL_SCENE_ASSET_FILENAMES[scene.sceneId];
    assert.equal(scene.referenceAsset, assetFilename);
    const fullPath = path.join(ROOT, 'src/assets/images', assetFilename);
    assert.ok(fs.existsSync(fullPath), `Missing image asset for ${scene.sceneId}: ${fullPath}`);
    const stats = fs.statSync(fullPath);
    assert.ok(stats.size > 50_000, `Asset ${assetFilename} appears empty or corrupt (${stats.size} bytes)`);
  }

  // Priority Scene T07: Cầu Phú Xuân (flat bridge + straight railing, NO Trường Tiền arches)
  const t07 = route.scenes.find((s) => s.sceneId === 'T07')!;
  assert.equal(t07.isBridgeCrossing, true);
  assert.equal(t07.roadSurface, 'CONCRETE_BRIDGE_DECK');
  assert.ok(t07.foregroundMasks.includes('PHU_XUAN_STRAIGHT_RAILING'));
  assert.ok(t07.landmarkLabels.some((l) => l.title === 'Sông Hương'));
  assert.ok(t07.landmarkLabels.some((l) => l.title === 'Cầu Phú Xuân'));

  // Priority Scene T08: Cửa Ngăn (arched brick gate + tunnel shadow + separate from Ngọ Môn)
  const t08 = route.scenes.find((s) => s.sceneId === 'T08')!;
  assert.equal(t08.isCitadelGatePassage, true);
  assert.ok(t08.foregroundMasks.includes('CUA_NGAN_BRICK_ARCH'));
  assert.ok(t08.cameraProfile.archTunnelShadowPeak > 0);
  assert.ok(t08.landmarkLabels.some((l) => l.title === 'Hệ thống thành lũy Kinh thành'));
  assert.ok(t08.landmarkLabels.some((l) => l.title === 'Cửa Ngăn'));

  // Priority Scene T09: Ngọ Môn drop-off curb separate from Cửa Ngăn
  const t09 = route.scenes.find((s) => s.sceneId === 'T09')!;
  assert.equal(t09.isPedestrianDropoffApproach, true);
  assert.notEqual(t09.referenceAsset, t08.referenceAsset);
  assert.ok(t09.landmarkLabels.some((l) => l.title === 'Ngọ Môn'));

  // T04 modern Hue educational caption
  const t04 = route.scenes.find((s) => s.sceneId === 'T04')!;
  assert.ok(t04.landmarkLabels.some((l) => l.title === 'Đô thị hiện đại của Huế'));
});

test('V13.1 §5, §8 & §10 — TravelController monotonic lifecycle, continuous T01..T09 progression, single-charge Xu guard, and smooth TravelCamera', () => {
  resetTravelControllerLedgersForTest();

  // Single-charge guard per unique travelId
  const travelId = 'travel-v131-unique-001';
  assert.equal(hasChargedTravelId(travelId), false);
  assert.equal(claimTravelChargeOnce(travelId), true, 'First charge must succeed');
  assert.equal(claimTravelChargeOnce(travelId), false, 'Duplicate charge for same travelId must be blocked');
  assert.equal(hasChargedTravelId(travelId), true);

  // Continuous progression across all 9 scenes without jump failures
  const controller = new TravelController({
    travelId,
    stationId: 'HUE-03',
    mode: 'SCHOOL_SHUTTLE',
    totalDurationSec: 53,
  });
  const camera = new TravelCamera();
  const visitedScenes = new Set<string>();
  let sawBridgeWideZoom = false;
  let sawTunnelShadow = false;
  let sawDecelerationAtNgoMon = false;

  // Simulate full 53s journey at 20 FPS (dt = 0.05s)
  for (let i = 0; i < 1100; i += 1) {
    const snap = controller.tick(0.05);
    const cam = camera.update(snap, 0.05);
    visitedScenes.add(snap.scene.sceneId);

    if (snap.scene.sceneId === 'T07' && cam.zoom < 0.985) {
      sawBridgeWideZoom = true;
    }
    if (snap.scene.sceneId === 'T08' && cam.tunnelDarkness > 0.15) {
      sawTunnelShadow = true;
    }
    if (snap.scene.sceneId === 'T09' && snap.sceneProgress > 0.8 && snap.effectiveSpeedFactor < 0.65) {
      sawDecelerationAtNgoMon = true;
    }
    if (snap.arrivedAtDropoff) break;
  }

  assert.equal(visitedScenes.size, 9, 'Continuous journey must smoothly traverse all 9 scenes T01..T09');
  assert.equal(sawBridgeWideZoom, true, 'Camera must widen smoothly over T07 Cầu Phú Xuân');
  assert.equal(sawTunnelShadow, true, 'Camera must apply natural lighting transition through T08 Cửa Ngăn');
  assert.equal(sawDecelerationAtNgoMon, true, 'Vehicle must decelerate smoothly before T09 Ngọ Môn curb');
  assert.equal(controller.getState(), 'ARRIVING');

  // Monotonic state machine: cannot regress back to TRAVELING or BOARDING
  assert.equal(controller.transitionState('TRAVELING'), false);
  assert.equal(controller.transitionState('BOARDING'), false);
  assert.equal(controller.transitionState('EXITING'), true);
  assert.equal(controller.transitionState('WALKING_TO_STATION'), true);
  assert.equal(controller.transitionState('COMPLETED'), true);
  assert.equal(controller.transitionState('ARRIVING'), false);

  // First-run completion recorded without duplicate awards
  assert.equal(hasCompletedRouteFirstRun('FPT_HUE_TO_HUE03'), true);
  assert.equal(markRouteFirstRunCompleted('FPT_HUE_TO_HUE03'), false);

  // Character poses stay aligned across vehicle modes
  assert.equal(resolveTravelCharacterPose('TRAVELING', 'BICYCLE'), 'RIDE_BICYCLE');
  assert.equal(resolveTravelCharacterPose('TRAVELING', 'SCHOOL_SHUTTLE'), 'SIT_BUS');
  assert.equal(resolveTravelCharacterPose('TRAVELING', 'TAXI'), 'SIT_ELECTRIC_CAR');
  assert.equal(resolveTravelCharacterPose('BOARDING', 'BUS'), 'BOARD_VEHICLE');
  assert.equal(resolveTravelCharacterPose('EXITING', 'BUS'), 'EXIT_VEHICLE');
  assert.equal(resolveTravelCharacterPose('WALKING_TO_STATION', 'BUS'), 'WALK_TO_DESTINATION');

  // Skip button transitions cleanly once to ARRIVING
  const skipCtrl = new TravelController({
    travelId: 'travel-v131-skip-002',
    stationId: 'HUE-03',
    mode: 'BICYCLE',
    totalDurationSec: 58,
  });
  assert.equal(skipCtrl.toggleSpeedMultiplier(), 2);
  const skippedSnap = skipCtrl.skipToDestination();
  assert.equal(skippedSnap.arrivedAtDropoff, true);
  assert.equal(skipCtrl.getState(), 'ARRIVING');

  // Architecture scales cleanly to other Hue stations without crashing (HUE-02 now has verified 5-segment FPT_TO_H02)
  const hue02Def = getTravelRouteDefinitionForStation('HUE-02', 'Trung tâm Văn hóa Huyền Trân');
  assert.equal(hue02Def.stationId, 'HUE-02');
  assert.ok(hue02Def.scenes.length >= 5);
});
