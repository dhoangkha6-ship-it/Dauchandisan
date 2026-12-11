import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  computeThreeQuarterCamera,
  projectThreeQuarter,
  unprojectThreeQuarterClickToWorld,
} from '../game/rendering/ThreeQuarterWorldRenderer.ts';
import { V24_WORLD_BLUEPRINTS } from '../game/world/WorldSceneBlueprints.ts';
import { V24_ROAD_GEOMETRY_PROFILES } from '../game/transport/RoadGeometryEngine.ts';
import { resolveMissionCanvasArchetype } from '../heritage/core/minigames/CanvasMissionEngine2D.tsx';
import { V21_MISSION_ASSET_PIPELINE } from '../world/v21AssetPipeline.ts';

const ROOT = process.cwd();

test('V28.0 §05–§06: ThreeQuarterWorldRenderer projection & click unprojection round-trip cleanly across all 12 worlds', () => {
  const keys = Object.keys(V24_WORLD_BLUEPRINTS);
  assert.equal(keys.length, 12, 'Expected 12 bespoke 2D world blueprints');

  for (const key of keys) {
    const bp = V24_WORLD_BLUEPRINTS[key];
    const player = {
      x: bp.spawn.x,
      z: bp.spawn.z,
      yawRad: bp.spawnYawRad,
      eyeHeightM: 1.48,
      speedMps: 4.1,
      isMoving: false,
      walkDistanceM: 0,
      bobOffsetPx: 0,
      walkTarget: null,
    };
    const cam = computeThreeQuarterCamera(1366, 768, bp, player);
    assert.ok(cam.pixelsPerMeterX >= 40 && cam.pixelsPerMeterX <= 92);
    const screen = projectThreeQuarter(bp.spawn.x, bp.spawn.z, 0, cam);
    const back = unprojectThreeQuarterClickToWorld(screen.x, screen.y, 1366, 768, bp, player);
    assert.ok(Math.abs(back.x - bp.spawn.x) < 0.05, `X round-trip drift in ${key}`);
    assert.ok(Math.abs(back.z - bp.spawn.z) < 0.05, `Z round-trip drift in ${key}`);
  }
});

test('V28.0 §06 & §18: Adaptive 3/4 RPG Camera is default in FirstPersonViewStage2D and CanvasMissionEngine2D is wired into Stations 4–8', () => {
  const stageSrc = fs.readFileSync(
    path.join(ROOT, 'src/world/components/FirstPersonViewStage2D.tsx'),
    'utf8',
  );
  assert.ok(stageSrc.includes("useState<'THREE_QUARTER_RPG' | 'FIRST_PERSON'>('THREE_QUARTER_RPG')"));
  assert.ok(stageSrc.includes('renderThreeQuarterWorldFrame'));
  assert.ok(stageSrc.includes('v28-camera-mode-toggle'));

  const reusableSrc = fs.readFileSync(
    path.join(ROOT, 'src/heritage/shared/engine/ReusableIsometricStationScene.tsx'),
    'utf8',
  );
  assert.ok(reusableSrc.includes('<CanvasMissionEngine2D'), 'Stations 4–8 must render interactive CanvasMissionEngine2D');

  assert.equal(V21_MISSION_ASSET_PIPELINE.length, 45);
  const archetypes = new Set(V21_MISSION_ASSET_PIPELINE.map((m) => resolveMissionCanvasArchetype(m.missionId)));
  assert.equal(archetypes.size, 8, 'All 8 tactile Canvas 2D gameplay archetypes must be active across 45 missions');
});

test('V28.0 §12–§13: RoadGeometryEngine enforces verified Hue routes (HUE-02, HUE-03, HUE-05) and honest NEED_ROUTE_DATA elsewhere', () => {
  assert.equal(V24_ROAD_GEOMETRY_PROFILES['HUE-03'].status, 'VERIFIED_GEOMETRY');
  assert.equal(V24_ROAD_GEOMETRY_PROFILES['HUE-02'].status, 'VERIFIED_GEOMETRY');
  assert.equal(V24_ROAD_GEOMETRY_PROFILES['HUE-05'].status, 'VERIFIED_GEOMETRY');
  assert.equal(V24_ROAD_GEOMETRY_PROFILES['HUE-01'].status, 'NEED_ROUTE_DATA');
  assert.equal(V24_ROAD_GEOMETRY_PROFILES['HUE-04'].status, 'NEED_ROUTE_DATA');
});
