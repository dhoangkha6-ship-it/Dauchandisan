import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { HERITAGE_STATION_REGISTRY } from '../features/maps/hue/HeritageStationRegistry';
import { HUE_STATION_GEO_REGISTRY } from '../features/maps/hue/HueGeoRegistry';
import { HUE_LANDMARK_CATALOG } from '../features/maps/hue/hueLandmarkCatalog';
import {
  HUE_PROVINCE_GIS_BBOX,
  HUE_RIVERS_WGS84,
  HUE_TAM_GIANG_LAGOON_WGS84,
  HUE_TERRITORY_BOUNDARY_WGS84,
  HUE_WESTERN_MOUNTAINS_WGS84,
  computeHueMarkerClusters,
  projectWgs84ToHueCanvas,
} from '../features/maps/hue/hueProvinceGisData';
import { travelRouteManager } from '../world';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('V13.2 §A — Isotropic 16:9 GIS projection prevents territorial distortion and Hue Map hides FPT School & connecting route lines', () => {
  // Verify exact 16:9 isotropic metric projection (Δlon * cos(16.38°) / Δlat === 16/9)
  const dLat = HUE_PROVINCE_GIS_BBOX.maxLat - HUE_PROVINCE_GIS_BBOX.minLat;
  const dLonMetric =
    (HUE_PROVINCE_GIS_BBOX.maxLon - HUE_PROVINCE_GIS_BBOX.minLon) * HUE_PROVINCE_GIS_BBOX.cosRefLat;
  const ratio = dLonMetric / dLat;
  assert.ok(
    Math.abs(ratio - 16 / 9) < 0.01,
    `Expected exact 16:9 isotropic metric ratio (1.778), got ${ratio.toFixed(4)}`,
  );

  // Verify GIS polygons & waterways exist for mountains, lagoon, rivers, and outer boundary
  assert.ok(HUE_TERRITORY_BOUNDARY_WGS84.length >= 30);
  assert.ok(HUE_WESTERN_MOUNTAINS_WGS84.length >= 15);
  assert.ok(HUE_TAM_GIANG_LAGOON_WGS84.length >= 15);
  assert.ok(HUE_RIVERS_WGS84.some((r) => r.name === 'Sông Hương'));

  // Verify HueIllustratedMap2D strictly excludes FPT School pin and school-to-station route polylines
  const mapSrc = readSrc('src/features/maps/hue/HueIllustratedMap2D.tsx');
  assert.equal(mapSrc.includes('hue-pin-fpt-school-hue'), false, 'FPT School pin must NOT be rendered on Hue Heritage Map');
  assert.equal(mapSrc.includes('buildSvgPolylinePoints'), false, 'School-to-station route lines must NOT be drawn on Hue Heritage Map');
  assert.equal(mapSrc.includes('hue-route-travel-banner'), false, 'Travel animation must stay separate from overview Hue Heritage Map');

  const hudSrc = readSrc('src/features/maps/hue/MapHUD.tsx');
  assert.equal(hudSrc.includes('hue-quick-school-btn'), false, 'HUD station bar must strictly show 01–08 without FPT School shortcut');
});

test('V13.2 §B & §D — All 8 fixed representative landmarks preserve station IDs, verified WGS84 coordinates, and 8 unique 2D artworks on disk', () => {
  assert.equal(HERITAGE_STATION_REGISTRY.length, 8);
  assert.equal(HUE_STATION_GEO_REGISTRY.length, 8);
  assert.equal(HUE_LANDMARK_CATALOG.length, 8);

  const expectedLandmarks: Record<string, { landmark: string; title: string }> = {
    'HUE-01': { landmark: 'Tháp Phú Diên', title: 'Mật mã vùng đất cổ' },
    'HUE-02': { landmark: 'Trung tâm Văn hóa Huyền Trân', title: 'Theo dòng lịch sử' },
    'HUE-03': { landmark: 'Ngọ Môn, Đại Nội Huế', title: 'Cố đô triều Nguyễn' },
    'HUE-04': { landmark: 'Bảo tàng Hồ Chí Minh', title: 'Dấu chân người đi trước' },
    'HUE-05': { landmark: 'Làng tranh dân gian Sình', title: 'Đôi tay giữ hồn di sản' },
    'HUE-06': { landmark: 'Bến thuyền Tòa Khâm', title: 'Thanh âm xứ Huế' },
    'HUE-07': { landmark: 'Rừng ngập mặn Rú Chá', title: 'Huế: Bản hòa ca thiên nhiên' },
    'HUE-08': { landmark: 'Công viên Thương Bạc', title: 'Huế hôm nay, Huế ngày mai' },
  };

  const uniqueArtFiles = new Set<string>();

  for (const [stationId, expected] of Object.entries(expectedLandmarks)) {
    const reg = HERITAGE_STATION_REGISTRY.find((s) => s.stationId === stationId);
    const geo = HUE_STATION_GEO_REGISTRY.find((g) => g.stationId === stationId);
    const lm = HUE_LANDMARK_CATALOG.find((l) => l.stationId === stationId);

    assert.ok(reg, `Missing station ${stationId} in HeritageStationRegistry`);
    assert.ok(geo, `Missing station ${stationId} in HueGeoRegistry`);
    assert.ok(lm, `Missing station ${stationId} in hueLandmarkCatalog`);

    assert.equal(lm.actualLandmarkName, expected.landmark);
    assert.equal(lm.stationTitle, expected.title);
    assert.equal(reg.stationTitle, expected.title);
    assert.equal(geo.stationName, expected.title);

    // Every station must project strictly from its verified WGS84 coordinates (zero manual offset!)
    const projected = projectWgs84ToHueCanvas(geo.latitude, geo.longitude);
    assert.equal(geo.canvasAnchorPct.xPct, projected.xPct);
    assert.equal(geo.canvasAnchorPct.yPct, projected.yPct);

    // Every station must have grade-level knowledge for Lớp 6, 7, 8
    assert.ok(lm.gradeKnowledge['6'].length > 20);
    assert.ok(lm.gradeKnowledge['7'].length > 20);
    assert.ok(lm.gradeKnowledge['8'].length > 20);

    // Unique hand-painted 2D artwork file verified on disk
    uniqueArtFiles.add(lm.artworkFilename);
    const imgPath = path.join(ROOT, 'src/assets/images', lm.artworkFilename);
    assert.ok(fs.existsSync(imgPath), `Missing landmark artwork file: ${imgPath}`);
    assert.ok(fs.statSync(imgPath).size > 50_000, `Landmark artwork too small/empty: ${lm.artworkFilename}`);

    // Each station resolves cleanly into TravelRouteManager for "Bắt đầu hành trình"
    const route = travelRouteManager.getRouteToStation(stationId);
    assert.equal(route.destinationStationId, stationId);
  }

  assert.equal(uniqueArtFiles.size, 8, 'All 8 landmarks must use 8 distinct 2D artwork assets (no shared image)');
});

test('V13.2 §C & §E — Screen-space auto-clustering groups dense central Hue stations at overview zoom and cleanly separates all 8 on zoom without moving coordinates', () => {
  const markers = HUE_STATION_GEO_REGISTRY.map((geo) => {
    const pt = projectWgs84ToHueCanvas(geo.latitude, geo.longitude);
    return {
      stationId: geo.stationId,
      stationNumber: geo.stationNumber,
      latitude: geo.latitude,
      longitude: geo.longitude,
      svgX: pt.x,
      svgY: pt.y,
    };
  });

  // At overview zoom = 1.0, central Hue markers (03, 04, 06, 08) auto-cluster to prevent button overlap
  const overviewNodes = computeHueMarkerClusters(markers, 1.0, 1280, 36);
  const centralCluster = overviewNodes.find((n) => n.isCluster && n.members.length >= 3);
  assert.ok(centralCluster, 'Dense central Hue pins (03, 04, 06, 08) must auto-cluster at overview zoom 1.0');
  assert.ok(
    centralCluster.recommendedExpandZoom > 2.5,
    'Cluster must compute an expand zoom level that separates member pins',
  );

  // At the cluster's recommended expand zoom, every single one of the 8 markers separates cleanly at its EXACT WGS84 coordinate
  const zoomedNodes = computeHueMarkerClusters(markers, centralCluster.recommendedExpandZoom, 1280, 36);
  assert.equal(zoomedNodes.length, 8, 'All 8 stations must separate into individual markers when zoomed in');
  assert.ok(zoomedNodes.every((n) => !n.isCluster));

  // Verify unified DestinationCard + "Bắt đầu hành trình" handoff in HueMapScene
  const mapSceneSrc = readSrc('src/features/maps/HueMapScene.tsx');
  assert.ok(mapSceneSrc.includes('<DestinationCard'), 'HueMapScene must render unified DestinationCard for all 8 stations');
  assert.ok(mapSceneSrc.includes('onStartJourney={handleStartJourney}'), 'DestinationCard must wire Bắt đầu hành trình handoff');
  const cardSrc = readSrc('src/features/maps/hue/DestinationCard.tsx');
  assert.ok(cardSrc.includes('Bắt đầu hành trình'));
});
