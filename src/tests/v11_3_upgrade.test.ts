import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  V10_SCENE_SPATIAL_CONFIGS,
  findWalkablePath,
  isSegmentWalkable,
  isWalkablePoint,
} from '../heritage/core/scenes/WorldScaleSystem.ts';
import { stripMissionCodePrefix } from '../heritage/shared/components/FullscreenMissionPlayer.tsx';
import { HUE04_STATION_SPEC } from '../heritage/stations/HUE_04/station.data.ts';
import { HUE06_STATION_SPEC } from '../heritage/stations/HUE_06/station.data.ts';
import { getMissionVisualCue } from '../heritage/shared/visuals/heritageVisualRegistry.ts';
import { HERITAGE_ARTIFACT_CATALOG } from '../heritage/core/artifacts/artifactCatalog.ts';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.resolve(ROOT, relPath), 'utf8');
}

test('V11.3 §1 — MissionStage strips raw technical codes and enforces opaque full-viewport rendering without blur', () => {
  assert.equal(stripMissionCodePrefix('H01_M03 · Giải mã hiện vật Sa Huỳnh'), 'Giải mã hiện vật Sa Huỳnh');
  assert.equal(stripMissionCodePrefix('H02_M03: Nhân vật bí ẩn'), 'Nhân vật bí ẩn');
  assert.equal(stripMissionCodePrefix('H04_M04 - Trục thời gian 1885–1945'), 'Trục thời gian 1885–1945');
  assert.equal(stripMissionCodePrefix('Khám phá phòng trưng bày lịch sử Huế'), 'Khám phá phòng trưng bày lịch sử Huế');

  const stageSrc = readSrc('src/heritage/shared/components/FullscreenMissionPlayer.tsx');
  assert.ok(stageSrc.includes('export function MissionHeader'), 'Must export MissionHeader');
  assert.ok(stageSrc.includes('export function MissionWorkspace'), 'Must export MissionWorkspace');
  assert.ok(stageSrc.includes('export function MissionInteractionPanel'), 'Must export MissionInteractionPanel');
  assert.ok(stageSrc.includes('export function MissionActionBar'), 'Must export MissionActionBar');
  assert.ok(stageSrc.includes('export function MissionResult'), 'Must export MissionResult');
  assert.ok(stageSrc.includes('h-[100dvh] w-screen'), 'MissionStage must span full 100dvh viewport');
  assert.ok(!/className=[^\n]*backdrop-blur/.test(stageSrc), 'MissionStage must never apply backdrop-blur class');
});

test('V11.3 §2 — A* Pathfinding routes around obstacles and prevents walking over tables, vitrines, or water', () => {
  // 1. FPT Library: walk from right lobby (76, 78) to left library (16, 78) around INFORMATION desk & reading tables
  const libCfg = V10_SCENE_SPATIAL_CONFIGS.fptLibrary;
  const libPath = findWalkablePath({ x: 76, y: 78 }, { x: 16, y: 78 }, libCfg);
  assert.ok(libPath.length >= 2, 'Path across FPT Library should route around glass wall / desk');
  let prev = { x: 76, y: 78 };
  for (const pt of libPath) {
    assert.ok(isWalkablePoint(pt, libCfg), `Waypoint (${pt.x}, ${pt.y}) in fptLibrary must be walkable`);
    assert.ok(
      isSegmentWalkable(prev, pt, libCfg),
      `Segment (${prev.x},${prev.y})->(${pt.x},${pt.y}) in fptLibrary must not clip obstacles`,
    );
    prev = pt;
  }

  // 2. HUE-05 Craft Workshop: route around central craft table
  const craftCfg = V10_SCENE_SPATIAL_CONFIGS.hue05Workshop;
  assert.equal(isWalkablePoint({ x: 50, y: 76 }, craftCfg), false, 'Center craft table must be blocked');
  const craftPath = findWalkablePath({ x: 20, y: 80 }, { x: 80, y: 80 }, craftCfg);
  assert.ok(craftPath.length >= 2, 'Path across workshop must steer around central craft table');
  prev = { x: 20, y: 80 };
  for (const pt of craftPath) {
    assert.ok(isWalkablePoint(pt, craftCfg));
    assert.ok(isSegmentWalkable(prev, pt, craftCfg));
    prev = pt;
  }

  // 3. HUE-07 Nature Reserve: river/lagoon upper area is strictly non-walkable
  const natureCfg = V10_SCENE_SPATIAL_CONFIGS.hue07NatureReserve;
  assert.equal(isWalkablePoint({ x: 50, y: 40 }, natureCfg), false, 'River water in HUE-07 must be blocked');
  assert.equal(isWalkablePoint({ x: 50, y: 88 }, natureCfg), true, 'Boardwalk floor in HUE-07 must be walkable');
});

test('V11.3 §3 — Hue bird-eye map uses clean Explorer Medallion Marker instead of full-body chibi sprite', () => {
  const mapSrc = readSrc('src/features/maps/hue/HueIllustratedMap2D.tsx');
  assert.ok(mapSrc.includes('data-testid="hue-map-explorer-avatar"'), 'Must preserve explorer marker testId');
  assert.ok(mapSrc.includes('data-marker-type="explorer-medallion"'), 'Must use explorer medallion marker');
  assert.ok(!mapSrc.includes('<ChibiSprite2D'), 'Full-body ChibiSprite2D must NOT stand directly on bird-eye Hue map');
});

test('V11.3 §4 — Station 04 and Station 06 are completely separated & H04_M04 timeline uses 1-based indices', () => {
  assert.equal(HUE04_STATION_SPEC.worldTheme, 'HISTORICAL_ARCHIVE');
  assert.equal(HUE06_STATION_SPEC.worldTheme, 'CULTURAL_NHA_RUONG');

  const h04m04 = HUE04_STATION_SPEC.missions.find((m) => m.missionId === 'H04_M04');
  assert.ok(h04m04 && h04m04.sequenceSteps, 'H04_M04 must have sequenceSteps');
  assert.deepEqual(
    h04m04.sequenceSteps.map((s) => s.orderIndex),
    [1, 2, 3, 4],
    'H04_M04 sequenceSteps must use 1-based orderIndex matching SequenceTimelineGame verifier',
  );

  const cue04 = getMissionVisualCue('H04_M01', 'HUE-04');
  const cue06 = getMissionVisualCue('H06_M01', 'HUE-06');
  assert.notEqual(cue04.specimenTag, cue06.specimenTag);
  assert.equal(cue04.stationId, 'HUE-04');
  assert.equal(cue06.stationId, 'HUE-06');
});

test('V11.3 §5 — Verified media files exist on disk with zero broken artifact paths', () => {
  const requiredVerifiedFiles = [
    'fpt_hue_library_modern.jpg',
    'fpt_hue_lobby_modern.jpg',
    'fpt_hue_entrance_real.jpg',
    'hue_phu_dien_tower_real.jpg',
    'artifact_sa_huynh_jar_real.jpg',
    'artifact_stone_tools_real.jpg',
    'artifact_sa_huynh_excavation.jpg',
    'hue_ngo_mon_real.jpg',
    'artifact_cuu_dinh_real.jpg',
    'hue_ceramic_mosaic_real.jpg',
    'hue_ho_quyen_real.jpg',
  ];

  for (const fname of requiredVerifiedFiles) {
    const full = path.resolve(ROOT, 'public/assets/verified', fname);
    assert.ok(fs.existsSync(full), `Missing required verified asset: public/assets/verified/${fname}`);
    assert.ok(fs.statSync(full).size > 4000, `Verified asset appears empty/corrupted: ${fname}`);
  }

  for (const art of HERITAGE_ARTIFACT_CATALOG) {
    if (art.photoUrl && art.photoUrl.startsWith('/assets/verified/')) {
      const full = path.resolve(ROOT, 'public', art.photoUrl.slice(1));
      assert.ok(fs.existsSync(full), `Catalog artifact ${art.id} points to missing file: ${art.photoUrl}`);
    }
  }
});

test('V11.3 §6 — SharedInteractiveGames integrates Media Inspector, Web Audio Synth, and Nature Simulation without dimmed buttons', () => {
  const sharedSrc = readSrc('src/heritage/shared/minigames/SharedInteractiveGames.tsx');
  assert.ok(sharedSrc.includes('<HeritageMediaInspector'), 'HotspotMatchingGame must use HeritageMediaInspector');
  assert.ok(sharedSrc.includes('<HueSoundPreviewPanel'), 'HUE-06 music missions must include HueSoundPreviewPanel');
  assert.ok(sharedSrc.includes('<HueNatureSimulationStage'), 'HUE-07 terrain/water missions must include HueNatureSimulationStage');
  assert.ok(!sharedSrc.includes('disabled:opacity-45'), 'Must not wash out disabled controls with opacity-45');
});
