import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FPT_SCHOOL_HUE_ORIGIN,
  HUE_STATION_GEO_REGISTRY,
} from '../features/maps/hue/HueGeoRegistry';
import {
  UNIFIED_SCENE_LAYERS,
  UNIFIED_STATION_WORLD_MANIFESTS,
} from '../world/UnifiedSceneArchitecture';
import {
  getTravelRouteDefinitionForStation,
  REAL_HUE_ROUTE_H02,
  REAL_HUE_ROUTE_H05,
} from '../world/travel/RouteRegistry';
import { TravelController } from '../world/travel/TravelController';

test('V15.3 §05 & §06: Unified 9-Layer Scene Architecture & 8-Station Manifest enforce zero photo-paste or primitive placeholders', () => {
  assert.equal(UNIFIED_SCENE_LAYERS.length, 9);
  assert.equal(UNIFIED_SCENE_LAYERS[8].id, 'LAYER_09_INTERFACE');
  assert.equal(UNIFIED_SCENE_LAYERS[8].participatesInWorldCoords, false);

  assert.equal(UNIFIED_STATION_WORLD_MANIFESTS.length, 8);
  for (const m of UNIFIED_STATION_WORLD_MANIFESTS) {
    assert.equal(m.usesRectangularPhotoPaste, false);
    assert.equal(m.usesPrimitiveGeometryPlaceholders, false);
    assert.equal(m.hasWalkableAndCollisionPolygons, true);
    assert.equal(m.hidesWorldCharactersInMission, true);
  }
});

test('V15.3 §10: Exact WGS84 coordinates & Google Maps URLs for FPT, HUE-02 & HUE-05', () => {
  assert.equal(FPT_SCHOOL_HUE_ORIGIN.latitude, 16.4591559);
  assert.equal(FPT_SCHOOL_HUE_ORIGIN.longitude, 107.6295939);

  const h02 = HUE_STATION_GEO_REGISTRY.find((s) => s.stationId === 'HUE-02')!;
  assert.equal(h02.latitude, 16.4177941);
  assert.equal(h02.longitude, 107.6084502);
  assert.equal(h02.routeDistanceKm, 8.8);
  assert.ok(h02.locationSource.includes('https://maps.app.goo.gl/5tEBT6H22445B6Wp7'));

  const h05 = HUE_STATION_GEO_REGISTRY.find((s) => s.stationId === 'HUE-05')!;
  assert.equal(h05.latitude, 16.5225155);
  assert.equal(h05.longitude, 107.5762058);
  assert.equal(h05.routeDistanceKm, 15);
  assert.ok(h05.locationSource.includes('https://maps.app.goo.gl/4vZqJDRxwL9ScgH3A'));
});

test('V15.3 §11 & §12: Route H02 (5 segments, LEFT onto Võ Chí Công) & Route H05 (8 segments, RIGHT onto Võ Chí Công)', () => {
  const r2 = getTravelRouteDefinitionForStation('HUE-02');
  assert.equal(r2.routeId, 'FPT_TO_H02');
  assert.equal(r2.referenceDistanceKm, 8.8);
  assert.equal(r2.referenceDrivingMinutes, 16);
  assert.equal(r2.scenes.length, 5);
  assert.ok(r2.defaultTotalDurationSec >= 50 && r2.defaultTotalDurationSec <= 75);
  assert.equal(r2.scenes[0].turnDirection, 'LEFT', 'Route H02 must turn LEFT onto Võ Chí Công');

  const h02Names = r2.scenes.map((s) => s.roadName.toLowerCase()).join(' ');
  assert.equal(h02Names.includes('phú xuân'), false, 'Route H02 must NOT use Cầu Phú Xuân');
  assert.equal(h02Names.includes('hùng vương'), false, 'Route H02 must NOT use Ngã Sáu Hùng Vương');
  assert.equal(h02Names.includes('đại nội'), false, 'Route H02 must NOT use Đại Nội');

  const r5 = getTravelRouteDefinitionForStation('HUE-05');
  assert.equal(r5.routeId, 'FPT_TO_H05');
  assert.equal(r5.referenceDistanceKm, 15);
  assert.equal(r5.referenceDrivingMinutes, 21);
  assert.equal(r5.scenes.length, 8);
  assert.ok(r5.defaultTotalDurationSec >= 65 && r5.defaultTotalDurationSec <= 90);
  assert.equal(r5.scenes[0].turnDirection, 'RIGHT', 'Route H05 must turn RIGHT onto Võ Chí Công');
  assert.equal(r5.scenes[3].turnDirection, 'ROUNDABOUT_EXIT_3', 'Route H05 must take 3rd exit into ĐT2');

  const h05Names = r5.scenes.map((s) => s.roadName.toLowerCase()).join(' ');
  assert.equal(h05Names.includes('hùng vương'), false, 'Route H05 must NOT reuse Ngã Sáu Hùng Vương');
  assert.ok(h05Names.includes('đường địa phương'), 'Route H05 must keep unnamed local road honest');
  assert.ok(h05Names.includes('coffee nhật huy'), 'Route H05 must include Coffee Nhật Huy landmark');

  // Verify TravelController runs both new routes cleanly from start to ARRIVING without replay
  for (const def of [REAL_HUE_ROUTE_H02, REAL_HUE_ROUTE_H05]) {
    const ctrl = new TravelController({
      travelId: `v153_${def.routeId}`,
      stationId: def.stationId,
      mode: 'SCHOOL_SHUTTLE',
      totalDurationSec: def.defaultTotalDurationSec,
    });
    const visited = new Set<number>();
    for (let i = 0; i < 2000; i += 1) {
      const snap = ctrl.tick(0.05);
      visited.add(snap.sceneIndex);
      if (snap.arrivedAtDropoff) break;
    }
    assert.equal(visited.size, def.scenes.length, `${def.routeId} must traverse every segment`);
    assert.equal(ctrl.getState(), 'ARRIVING');
  }
});
