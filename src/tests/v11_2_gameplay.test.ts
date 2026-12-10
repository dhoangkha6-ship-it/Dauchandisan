import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SERVER_STATION_POLICIES } from '../../server/heritageGameplayRoutes.ts';
import { HUE_STATION_GEO_REGISTRY } from '../features/maps/hue/HueGeoRegistry';
import { getMissionVisualCue } from '../heritage/shared/visuals/heritageVisualRegistry';
import { HUE01_ASSETS } from '../heritage/stations/HUE_01/station.assets';
import { HUE04_STATION_SPEC } from '../heritage/stations/HUE_04/station.data';

test('V11.2 §14: Station 4 (HUE-04) has all 5 real interactive missions & server completion policy', () => {
  assert.equal(HUE04_STATION_SPEC.stationId, 'HUE-04');
  assert.equal(HUE04_STATION_SPEC.missions.length, 5);
  const ids = HUE04_STATION_SPEC.missions.map((m) => m.missionId);
  assert.deepEqual(ids, ['H04_M01', 'H04_M02', 'H04_M03', 'H04_M04', 'H04_M05']);

  // At least 3 distinct interactive game mechanics in Station 4
  const uniqueMechanics = new Set(HUE04_STATION_SPEC.missions.map((m) => m.gameType));
  assert.ok(uniqueMechanics.size >= 3, `Expected >= 3 mechanics in HUE-04, got ${uniqueMechanics.size}`);

  // Server policy matches all 5 missions & grade tracks
  const policy = DEFAULT_SERVER_STATION_POLICIES['HUE-04'];
  assert.deepEqual(policy.requiredQuestIds, ['H04_M01', 'H04_M02', 'H04_M03', 'H04_M04', 'H04_M05']);
  assert.deepEqual(policy.gradeRequiredQuests?.GRADE_6, ['H04_M01', 'H04_M05']);
  assert.deepEqual(policy.gradeRequiredQuests?.GRADE_8, ['H04_M01', 'H04_M02', 'H04_M03', 'H04_M04', 'H04_M05']);
});

test('V11.2 §8 & §9: HUE-01 uses real verified Tháp Phú Diên & Mộ chum Sa Huỳnh photographs', () => {
  assert.equal(HUE01_ASSETS.environments.phuDienTowerIso, '/assets/verified/hue_phu_dien_tower_real.jpg');
  assert.equal(HUE01_ASSETS.artifacts.saHuynhJarBurial, '/assets/verified/artifact_sa_huynh_jar_real.jpg');
  assert.equal(HUE01_ASSETS.artifacts.primitiveArtifactsPlate, '/assets/verified/artifact_stone_tools_real.jpg');
});

test('V11.2 §16: H06_M01 (Nghe Huế kể chuyện) visual cue maps strictly to folk storytelling & ca dao', () => {
  const cue = getMissionVisualCue('H06_M01', 'HUE-06');
  assert.ok(cue.specimenTag.includes('Truyện dân gian') || cue.specimenTag.includes('Ca dao'));
  assert.equal(cue.specimenTag.includes('Hương vị'), false);
  assert.equal(cue.highlights.some((h) => h.includes('Áo dài')), false);
});

test('V11.2 §2 & V15.3 §10: Hue GeoDataRegistry keeps honest distance policy (verified ONLY on HUE-02, HUE-03, HUE-05)', () => {
  assert.equal(HUE_STATION_GEO_REGISTRY.length, 8);
  const hue03 = HUE_STATION_GEO_REGISTRY.find((s) => s.stationId === 'HUE-03');
  assert.ok(hue03);
  assert.equal(hue03.routeDistanceKm, 7.5);
  assert.ok(hue03.routeSource?.includes('/assets/verified/hue_fpt_to_citadel_route.jpg'));

  const hue02 = HUE_STATION_GEO_REGISTRY.find((s) => s.stationId === 'HUE-02');
  assert.ok(hue02);
  assert.equal(hue02.routeDistanceKm, 8.8);

  const hue05 = HUE_STATION_GEO_REGISTRY.find((s) => s.stationId === 'HUE-05');
  assert.ok(hue05);
  assert.equal(hue05.routeDistanceKm, 15);

  // All other unverified stations must remain null (never fabricated)
  const verifiedIds = new Set(['HUE-02', 'HUE-03', 'HUE-05']);
  for (const st of HUE_STATION_GEO_REGISTRY) {
    if (!verifiedIds.has(st.stationId)) {
      assert.equal(st.routeDistanceKm, null, `Station ${st.stationId} must not fabricate road distance`);
    }
  }
});

test('V11.2.1 MissionStage Engine Fix: all mission hosts portal to document.body at full 100dvh without cramped boxes or raw codes', () => {
  const root = process.cwd();
  const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

  const fmp = read('src/heritage/shared/components/FullscreenMissionPlayer.tsx');
  assert.ok(fmp.includes('createPortal('), 'FullscreenMissionPlayer must portal to document.body');
  assert.ok(fmp.includes('fixed inset-0 z-[100]'), 'FullscreenMissionPlayer must span fixed inset-0');
  assert.ok(fmp.includes('data-layout-mode='), 'FullscreenMissionPlayer must expose layoutMode presets');
  assert.equal(fmp.includes('max-w-[1680px]'), false, 'FullscreenMissionPlayer must not cap full-bleed stage width');

  const cmh = read('src/heritage/core/minigames/CanvasMinigameHost.tsx');
  assert.ok(cmh.includes('createPortal('), 'CanvasMinigameHost must portal to document.body');
  assert.ok(cmh.includes('ResizeObserver'), 'CanvasMinigameHost must use ResizeObserver for responsive full-stage canvas');
  assert.equal(cmh.includes('max-w-[820px]'), false, 'CanvasMinigameHost must not shrink canvas to 820px');
  assert.equal(cmh.includes('max-h-[58vh]'), false, 'CanvasMinigameHost must not cap canvas height at 58vh');

  const hue02 = read('src/heritage/stations/HUE_02/scenes/Hue02StationScene.tsx');
  assert.ok(hue02.includes('createPortal('), 'Hue02MissionModal must portal to document.body');
  assert.equal(hue02.includes('H02_M03 · Nhân vật bí ẩn'), false, 'Hue02MissionModal must not show raw H02_M03 code in header');

  const hue03Games = read('src/heritage/stations/HUE_03/components/Hue03MissionGames.tsx');
  assert.ok(hue03Games.includes('createPortal('), 'Hue03MissionGameModal must portal to document.body');
  assert.equal(hue03Games.includes('max-w-6xl'), false, 'Hue03MissionGameModal must not use centered max-w-6xl card');

  const hue03Scene = read('src/heritage/stations/HUE_03/scenes/Hue03StationScene.tsx');
  assert.ok(
    hue03Scene.includes('{!activeMission && ('),
    'Hue03StationScene must unmount exploration world & HUD during MISSION_ACTIVE',
  );

  const reusableScene = read('src/heritage/shared/engine/ReusableIsometricStationScene.tsx');
  assert.ok(
    reusableScene.includes('Completely unmounted during MISSION_ACTIVE'),
    'ReusableIsometricStationScene (HUE-04..08) must unmount exploration world & avatars during MISSION_ACTIVE',
  );
});
