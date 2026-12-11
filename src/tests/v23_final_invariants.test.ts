import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ALLOWED_FACE_IDS,
  ALLOWED_HAIR_STYLE_IDS,
  validateCharacterPayload,
} from '../../server/characterSchema.ts';
import {
  FACE_EXPRESSION_CATALOG,
  HAIR_STYLE_CATALOG,
} from '../features/character/config/characterCatalog.ts';
import { REAL_HUE_JOURNEY_ROUTE_HUE03 } from '../world/travel/RouteRegistry.ts';
import { computePerspectiveRoadProjection } from '../world/travel/TravelSceneRenderer.ts';
import { V21_MISSION_ASSET_PIPELINE } from '../world/v21AssetPipeline.ts';
import { resolveMissionCanvasArchetype } from '../heritage/core/minigames/CanvasMissionEngine2D.tsx';

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');
const SRC_ASSETS_ROOT = path.resolve(process.cwd(), 'src');

function resolvePublicAssetOnDisk(urlPath: string): string {
  const rel = urlPath.replace(/^\/+/, '');
  const inPublic = path.join(PUBLIC_ROOT, rel);
  if (fs.existsSync(inPublic)) return inPublic;
  return path.join(SRC_ASSETS_ROOT, rel);
}

test('V23.0 §15–§16: Real provided Vietnam & Thừa Thiên Huế map images exist on disk', () => {
  const requiredMaps = [
    '/dauchandisan/00 ban do/ban do fpt/images.jpg',
    '/dauchandisan/00 ban do/ban do viet nam/ban-do-viet-nam-vector-04.jpg',
    '/dauchandisan/00 ban do/ban do hue/ban-do-hanh-chinh-tinh-thua-thien-hue.jpg',
    '/dauchandisan/00 ban do/ban do hue/639222381401071672_0a57185a-e89c-426e-8848-d284348e4d65.jpg',
  ];
  for (const mapUrl of requiredMaps) {
    const abs = resolvePublicAssetOnDisk(mapUrl);
    assert.equal(fs.existsSync(abs), true, `Missing required real map asset on disk: ${mapUrl}`);
    assert.ok(fs.statSync(abs).size > 2000, `Map asset appears empty/corrupted: ${mapUrl}`);
  }
});

test('V23.0 §07: All 12 hairstyles & 8 facial expressions are cataloged and accepted by server schema', () => {
  assert.equal(HAIR_STYLE_CATALOG.length, 12, 'Expected exactly 12 hairstyles in catalog');
  assert.equal(FACE_EXPRESSION_CATALOG.length, 8, 'Expected exactly 8 facial expressions in catalog');
  assert.equal(ALLOWED_HAIR_STYLE_IDS.length, 12, 'Server schema must accept all 12 hairstyles');
  assert.equal(ALLOWED_FACE_IDS.length, 8, 'Server schema must accept all 8 facial expressions');

  for (const hair of HAIR_STYLE_CATALOG) {
    const validated = validateCharacterPayload({
      displayName: 'Nguyễn Minh An',
      gender: 'FEMALE',
      skinToneId: 'skin_natural',
      hairStyleId: hair.id,
      hairColorId: 'hair_chestnut',
      faceId: FACE_EXPRESSION_CATALOG[0].id,
      outfitId: 'uniform_default',
      accessoryIds: [],
    });
    assert.equal(validated.ok, true, `Server schema rejected hairstyle ${hair.id}`);
  }

  for (const face of FACE_EXPRESSION_CATALOG) {
    const validated = validateCharacterPayload({
      displayName: 'Trần Hoàng Nam',
      gender: 'MALE',
      skinToneId: 'skin_warm',
      hairStyleId: HAIR_STYLE_CATALOG[1].id,
      hairColorId: 'hair_dark_espresso',
      faceId: face.id,
      outfitId: 'uniform_default',
      accessoryIds: [],
    });
    assert.equal(validated.ok, true, `Server schema rejected facial expression ${face.id}`);
  }
});

test('V23.0 §12–§13: Perspective road projection produces bounded vanishing-point math across road, bridge, gate & roundabout', () => {
  const scenes = REAL_HUE_JOURNEY_ROUTE_HUE03.scenes;
  assert.ok(scenes.length >= 5, 'Expected HUE-03 travel scenes');

  const straightScene = scenes[0];
  const straight = computePerspectiveRoadProjection({
    w: 1600,
    h: 900,
    scene: straightScene,
    sceneProgress: 0,
  });
  assert.equal(Math.round(straight.vanishX), 800);
  assert.ok(straight.horizonY > 300 && straight.horizonY < 500);
  assert.ok(straight.roadHalfWidthBottom > straight.roadHalfWidthHorizon * 8);

  const roundaboutScene =
    scenes.find((s) => `${s.title} ${s.roadName ?? ''}`.toLowerCase().includes('vòng xuyến')) ??
    { ...straightScene, title: 'Vòng xuyến Bùng binh Hoàng Quốc Việt' };
  const turning = computePerspectiveRoadProjection({
    w: 1600,
    h: 900,
    scene: roundaboutScene,
    sceneProgress: 0.5,
  });
  assert.ok(turning.curveBias > 0.4, 'Roundabout midpoint must smoothly steer vanishing point');
  assert.ok(turning.vanishX > 850, 'Vanishing point must shift cleanly during roundabout curve');

  const bridgeScene = scenes.find((s) => s.isBridgeCrossing) ?? { ...straightScene, isBridgeCrossing: true };
  const bridge = computePerspectiveRoadProjection({
    w: 1600,
    h: 900,
    scene: bridgeScene,
    sceneProgress: 0.5,
  });
  assert.ok(Math.abs(bridge.curveBias) <= 0.12, 'Cầu Phú Xuân bridge crossing must stay nearly straight ahead');
});

test('V23.0 §22–§25: All 45 missions map to valid Canvas archetypes and existing verified visual assets', () => {
  assert.equal(V21_MISSION_ASSET_PIPELINE.length, 45, 'Expected exactly 45 missions in pipeline');
  const seenArchetypes = new Set<string>();
  for (const m of V21_MISSION_ASSET_PIPELINE) {
    const archetype = resolveMissionCanvasArchetype(m.missionId);
    seenArchetypes.add(archetype);
    const abs = resolvePublicAssetOnDisk(m.sourceAssetPath);
    assert.equal(
      fs.existsSync(abs),
      true,
      `Missing verified asset on disk for ${m.missionId}: ${m.sourceAssetPath}`,
    );
  }
  assert.ok(seenArchetypes.size >= 5, 'At least 5 Canvas gameplay archetypes (8 in V24) must be actively used across the 45 missions');
  assert.equal(resolveMissionCanvasArchetype('H03_M01'), 'CITADEL_MAP_3_RINGS');
  assert.equal(resolveMissionCanvasArchetype('H03_M05'), 'MUSIC_INSTRUMENT_STAGE');
  assert.equal(resolveMissionCanvasArchetype('H07_M01'), 'GEOGRAPHY_TERRAIN_LAB');
  assert.equal(resolveMissionCanvasArchetype('H08_M03'), 'CITY_PLANNING_GRID');
});
