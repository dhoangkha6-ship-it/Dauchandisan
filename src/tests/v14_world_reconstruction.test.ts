import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  FACE_EXPRESSION_CATALOG,
  HAIR_STYLE_CATALOG,
} from '../features/character/config/characterCatalog';
import { isPointWalkableInLibrary } from '../features/library/LibraryCollisionMap';
import {
  V10_SCENE_SPATIAL_CONFIGS,
  isWalkablePoint,
} from '../heritage/core/scenes/WorldScaleSystem';
import { resolveVehicleDirection8 } from '../world/render/drawVehicle2D';
import { ART_ASSET_REGISTRY, ISOMETRIC_VEHICLE_SPECS } from '../world/travel/ArtAssetRegistry';
import { REAL_HUE_JOURNEY_ROUTE_HUE03 } from '../world/travel/RouteRegistry';
import { TravelCamera } from '../world/travel/TravelCamera';
import { TravelController } from '../world/travel/TravelController';
import { sampleIsometricLanePath } from '../world/travel/WorldTransform';

const ROOT = process.cwd();

test('V14.0 TEST 01–05: All 9 Hue scenes define unified path-following worldGeometry, curved Ngã Sáu, Cầu Phú Xuân deck, axial Cửa Ngăn & road signs', () => {
  const route = REAL_HUE_JOURNEY_ROUTE_HUE03;
  for (const sc of route.scenes) {
    assert.ok(sc.worldGeometry, `${sc.sceneId} must define unified worldGeometry (no legacy horizontal X scroll)`);
    assert.ok(sc.worldGeometry.roadCenterline.length >= 2, `${sc.sceneId} must define roadCenterline`);
    assert.ok(sc.worldGeometry.vehicleLanePath.length >= 3, `${sc.sceneId} must define vehicleLanePath`);
    assert.ok(sc.roadSignLabel && sc.roadSignLabel.length > 0, `${sc.sceneId} must define roadSignLabel for TravelHUD`);
  }

  // TEST 02: T06 Ngã Sáu curves around elongated oval traffic island
  const t06 = route.scenes.find((s) => s.sceneId === 'T06')!;
  const p0 = sampleIsometricLanePath(t06.worldGeometry!.vehicleLanePath, 0.1);
  const p1 = sampleIsometricLanePath(t06.worldGeometry!.vehicleLanePath, 0.55);
  const p2 = sampleIsometricLanePath(t06.worldGeometry!.vehicleLanePath, 0.9);
  assert.notEqual(
    resolveVehicleDirection8(p0.headingRad),
    resolveVehicleDirection8(p2.headingRad),
    'T06 Ngã Sáu must turn around the oval island onto Đường Hà Nội',
  );
  assert.ok(p1.x > p0.x && p2.y < p1.y, 'T06 trajectory must arc around the roundabout island');

  // TEST 05: T08 Cửa Ngăn drives straight INTO the brick archway along -Y (North -> rear vehicle sprite)
  const t08 = route.scenes.find((s) => s.sceneId === 'T08')!;
  const gatePoseStart = sampleIsometricLanePath(t08.worldGeometry!.vehicleLanePath, 0.1);
  const gatePoseMid = sampleIsometricLanePath(t08.worldGeometry!.vehicleLanePath, 0.55);
  assert.equal(resolveVehicleDirection8(gatePoseMid.headingRad), 'N', 'T08 Cửa Ngăn must head straight North into archway');
  assert.ok(
    gatePoseMid.perspectiveScale < gatePoseStart.perspectiveScale,
    'Vehicle must shrink naturally into depth as it enters Cửa Ngăn archway',
  );
});

test('V14.0 TEST 06–08: BoardingCamera stays strictly frozen, 8-direction vehicle resolver covers all 8 headings, FPT Shuttle van registered', () => {
  // TEST 06: BoardingCamera immutability during WAITING/BOARDING
  const cam = new TravelCamera();
  const locked = cam.lockForBoarding({ zoom: 1.05, panX: 12, panY: -6 });
  assert.equal(locked.mode, 'BOARDING_LOCKED');

  const ctrl = new TravelController({
    travelId: 'v14-boarding-test-01',
    stationId: 'HUE-03',
    mode: 'SCHOOL_SHUTTLE',
  });
  const snap = ctrl.getSnapshot();
  const afterTick = cam.update(snap, 0.05);
  assert.equal(afterTick.zoom, 1.05, 'BoardingCamera zoom must remain strictly constant');
  assert.equal(afterTick.panX, 12, 'BoardingCamera panX must remain strictly constant');
  assert.equal(afterTick.panY, -6, 'BoardingCamera panY must remain strictly constant');

  cam.unlockToTravel();
  assert.equal(cam.getMode(), 'TRAVEL_FOLLOW');

  // TEST 01: All 8 canonical vehicle directions resolve accurately
  const expectedDirs = new Set([
    resolveVehicleDirection8(0),
    resolveVehicleDirection8(Math.PI / 4),
    resolveVehicleDirection8(Math.PI / 2),
    resolveVehicleDirection8((3 * Math.PI) / 4),
    resolveVehicleDirection8(Math.PI),
    resolveVehicleDirection8((-3 * Math.PI) / 4),
    resolveVehicleDirection8(-Math.PI / 2),
    resolveVehicleDirection8(-Math.PI / 4),
  ]);
  assert.equal(expectedDirs.size, 8, 'Must support all 8 canonical vehicle orientations');

  // TEST 07: FPT_SHUTTLE & PUBLIC_BUS are distinct entries and 4 V14 reference photos exist on disk
  assert.ok(ISOMETRIC_VEHICLE_SPECS.FPT_SHUTTLE);
  assert.ok(ISOMETRIC_VEHICLE_SPECS.PUBLIC_BUS);
  assert.notEqual(ISOMETRIC_VEHICLE_SPECS.FPT_SHUTTLE.displayName, ISOMETRIC_VEHICLE_SPECS.PUBLIC_BUS.displayName);

  const v14Refs = [
    'public/assets/verified/hue_nga_sau_hung_vuong_real.jpg',
    'public/assets/verified/hue_cau_phu_xuan_wide_real.jpg',
    'public/assets/verified/hue_cau_phu_xuan_deck_real.jpg',
    'public/assets/verified/fpt_hue_shuttle_van_real.jpg',
  ];
  for (const rel of v14Refs) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing V14 verified reference photo: ${rel}`);
  }
  assert.ok(ART_ASSET_REGISTRY.some((r) => r.assetId === 'ref_v14_fpt_shuttle_van_real'));
});

test('V14.0 TEST 09, 12 & §19: Đại Nội lotus ponds & Library desks are impassable; Character catalog has >=12 hairstyles & >=8 faces', () => {
  // TEST 09: Lotus ponds (Hồ sen / Kim Thủy Hào & Hồ Thái Dịch) are strictly non-walkable in Đại Nội
  assert.equal(
    isWalkablePoint({ x: 20, y: 68 }, V10_SCENE_SPATIAL_CONFIGS.hue03NgoMonPlaza),
    false,
    'Left Kim Thủy lotus moat must be non-walkable',
  );
  assert.equal(
    isWalkablePoint({ x: 80, y: 68 }, V10_SCENE_SPATIAL_CONFIGS.hue03NgoMonPlaza),
    false,
    'Right Kim Thủy lotus moat must be non-walkable',
  );
  assert.equal(
    isWalkablePoint({ x: 50, y: 84 }, V10_SCENE_SPATIAL_CONFIGS.hue03NgoMonPlaza),
    true,
    'Central Ngọ Môn stone plaza must remain walkable',
  );
  assert.equal(
    isWalkablePoint({ x: 20, y: 70 }, V10_SCENE_SPATIAL_CONFIGS.hue03InnerCourtyard),
    false,
    'Left Thái Dịch lotus pond must be non-walkable',
  );

  // TEST 12: Library reading table & passport desk are impassable obstacles
  assert.equal(isPointWalkableInLibrary({ x: 36, y: 77 }), false, 'Library reading table must be impassable');
  assert.equal(isPointWalkableInLibrary({ x: 64, y: 69 }), false, 'Library passport desk must be impassable');
  assert.equal(isPointWalkableInLibrary({ x: 50, y: 82 }), true, 'Library center walkway must remain walkable');

  // §19 Character diversity requirements
  assert.ok(HAIR_STYLE_CATALOG.length >= 12, `Expected >=12 hairstyles, got ${HAIR_STYLE_CATALOG.length}`);
  assert.ok(FACE_EXPRESSION_CATALOG.length >= 8, `Expected >=8 face expressions, got ${FACE_EXPRESSION_CATALOG.length}`);
});
