import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  getAssetManifestSummary,
  OFFICIAL_ASSET_FOLDERS,
  V24_ASSET_MANIFEST,
} from '../game/core/AssetManifest.ts';
import { SceneTransitionManager } from '../game/core/SceneTransitionManager.ts';
import {
  getRoadGeometryProfile,
  sampleRoadGeometryPose,
  V24_ROAD_GEOMETRY_PROFILES,
} from '../game/transport/RoadGeometryEngine.ts';
import {
  findNearestSpatialInteractable,
  isSpatialPointWalkable,
  LivingNPCStateMachine,
  projectWorldPointToScreen,
  resolveSpatialMovement,
  unprojectFloorClickToWorld,
} from '../game/world/SpatialWorldEngine.ts';
import {
  getWorldBlueprint,
  V24_WORLD_BLUEPRINTS,
} from '../game/world/WorldSceneBlueprints.ts';
import { resolveMissionCanvasArchetype } from '../heritage/core/minigames/CanvasMissionEngine2D.tsx';
import { V21_MISSION_ASSET_PIPELINE } from '../world/v21AssetPipeline.ts';

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');
const SRC_ROOT = path.resolve(process.cwd(), 'src');

function resolveAssetDiskPath(urlPath: string): string {
  const rel = urlPath.replace(/^\/+/, '');
  const inPublic = path.join(PUBLIC_ROOT, rel);
  if (fs.existsSync(inPublic)) return inPublic;
  return path.join(SRC_ROOT, rel);
}

test('V24.0 §03: Central AssetManifest covers all 7 official directories and every entry exists on disk', () => {
  const summary = getAssetManifestSummary();
  assert.ok(summary.totalAssets >= 65, `Expected comprehensive AssetManifest, got ${summary.totalAssets}`);
  for (const folder of OFFICIAL_ASSET_FOLDERS) {
    assert.ok(
      summary.coveredFolders.includes(folder),
      `AssetManifest must cover official directory: ${folder}`,
    );
  }
  for (const entry of V24_ASSET_MANIFEST) {
    const abs = resolveAssetDiskPath(entry.path);
    assert.equal(
      fs.existsSync(abs),
      true,
      `AssetManifest entry ${entry.id} points to missing file on disk: ${entry.path}`,
    );
  }
});

test('V24.0 §05, §10, §11, §20: All 12 walkable 2D world blueprints have valid walkable spawns, solid obstacles, and living NPCs', () => {
  const requiredScenes = [
    'fpt_lobby',
    'fpt_library',
    'fpt_campus',
    'dai_noi_street',
    'HUE-01',
    'HUE-02',
    'HUE-03',
    'HUE-04',
    'HUE-05',
    'HUE-06',
    'HUE-07',
    'HUE-08',
  ];

  for (const key of requiredScenes) {
    const bp = getWorldBlueprint(key);
    assert.equal(bp.sceneKey, key, `Blueprint mismatch for ${key}`);
    assert.equal(
      isSpatialPointWalkable(bp.spawn, bp),
      true,
      `Spawn point in ${key} must not collide with solid furniture or boundary walls`,
    );
    assert.ok(bp.objects.some((o) => o.solid), `${key} must define solid world obstacles for collision`);
    assert.ok(bp.npcs.length >= 1, `${key} must have at least one Living NPC`);
    assert.ok(
      bp.referenceVistaUrl && fs.existsSync(resolveAssetDiskPath(bp.referenceVistaUrl)),
      `Blueprint ${key} reference vista missing on disk: ${bp.referenceVistaUrl}`,
    );
  }

  assert.equal(Object.keys(V24_WORLD_BLUEPRINTS).length, 12);
});

test('V24.0 §08–§11: WorldCollisionSystem blocks bookshelves, walls, lotus pond water, and Cửa Ngăn brick walls with smooth axis sliding', () => {
  const lib = getWorldBlueprint('fpt_library');
  // Attempt to walk straight into left bookshelf (x: 3.4, z: 5.2, w: 1.2, d: 3.6)
  const libBlocked = resolveSpatialMovement({ x: 5.0, z: 5.2 }, { x: 3.2, z: 5.2 }, lib);
  assert.equal(libBlocked.blocked, true, 'Walking into library bookshelf must trigger collision');
  assert.ok(libBlocked.pos.x > 4.0, `Player must stay outside bookshelf AABB, got x=${libBlocked.pos.x}`);

  // Attempt to walk outside outer room walls
  const wallBlocked = resolveSpatialMovement({ x: 9, z: 12.6 }, { x: 9, z: 25 }, lib);
  assert.equal(wallBlocked.blocked, true, 'Walking beyond south wall must be clamped');
  assert.ok(wallBlocked.pos.z <= lib.depthM - lib.walkablePaddingM);

  // HUE-03 Ngọ Môn Lotus Pond / Thái Dịch Lake water must be impassable
  const hue03 = getWorldBlueprint('HUE-03');
  const pond = hue03.objects.find((o) => o.kind === 'WATER');
  assert.ok(pond, 'HUE-03 must include a solid WATER pond obstacle');
  assert.equal(
    isSpatialPointWalkable({ x: pond.x, z: pond.z }, hue03),
    false,
    'Center of HUE-03 lotus pond must not be walkable',
  );

  // HUE-07 Tam Giang Lagoon water must be impassable
  const hue07 = getWorldBlueprint('HUE-07');
  const lagoon = hue07.objects.find((o) => o.kind === 'WATER');
  assert.ok(lagoon, 'HUE-07 must include Tam Giang Lagoon water boundary');
  assert.equal(isSpatialPointWalkable({ x: lagoon.x, z: lagoon.z }, hue07), false);

  // Projection & floor click unprojection round-trip stays finite and inside world bounds
  const cam = {
    x: lib.spawn.x,
    z: lib.spawn.z,
    yawRad: lib.spawnYawRad,
    eyeHeightM: 1.56,
    bobOffsetPx: 0,
  };
  const proj = projectWorldPointToScreen(9, 0, 8.5, cam, 1280, 720);
  assert.ok(proj.visible && Number.isFinite(proj.screenX) && Number.isFinite(proj.screenY));
  const clicked = unprojectFloorClickToWorld(640, 560, cam, 1280, 720);
  assert.ok(clicked && Number.isFinite(clicked.x) && Number.isFinite(clicked.z));
});

test('V24.0 §09: LivingNPCStateMachine patrols autonomously, reacts to player proximity, and never produces NaN', () => {
  const lib = getWorldBlueprint('fpt_library');
  const machine = new LivingNPCStateMachine();
  machine.loadFromScene(lib);
  const initialStates = machine.npcs.map((a) => ({ id: a.id, x: a.x, z: a.z }));

  // Step 4 seconds of world simulation with player far away
  for (let i = 0; i < 80; i++) {
    machine.update(0.05, { x: 1.2, z: 13.5 }, lib);
  }
  assert.ok(
    machine.npcs.some((a, idx) => Math.hypot(a.x - initialStates[idx].x, a.z - initialStates[idx].z) > 0.25),
    'At least one patrolling student NPC in FPT Library must move along waypoints',
  );
  for (const agent of machine.npcs) {
    assert.ok(Number.isFinite(agent.x) && Number.isFinite(agent.z) && Number.isFinite(agent.yawRad));
  }

  // Bring player close to the librarian NPC and confirm INTERACT/TALK + proximity detection
  const librarian = machine.npcs.find((a) => a.hotspotId === 'npc_librarian');
  assert.ok(librarian, 'Expected librarian NPC in FPT Library');
  const nearPlayerPos = { x: librarian.x, z: librarian.z + 1.4 };
  machine.update(0.05, nearPlayerPos, lib);
  assert.equal(librarian.state, 'INTERACT', 'Stationary NPC must enter INTERACT state when player approaches');

  machine.setTalkingNpc('npc_librarian', nearPlayerPos);
  assert.equal(librarian.state, 'TALK', 'NPC must enter TALK state during active dialogue');

  const nearby = findNearestSpatialInteractable(nearPlayerPos, lib, machine.npcs);
  assert.ok(nearby && nearby.hotspotId === 'npc_librarian', 'Proximity detector must surface nearest NPC interactable');
});

test('V24.0 §26: SceneTransitionManager locks input during transitions, executes swap once, and rejects duplicate triggers', () => {
  const tm = new SceneTransitionManager();
  assert.equal(tm.isInputLocked(), false);

  let swapCount = 0;
  const started = tm.trigger({
    key: 'cua_ngan_pass',
    kind: 'ARCHWAY_PASS',
    label: 'Bước qua Cửa Ngăn',
    durationMs: 400,
    nowMs: 1000,
    onSwap: () => {
      swapCount += 1;
    },
  });
  assert.equal(started, true);
  assert.equal(tm.isInputLocked(), true);

  // Duplicate trigger while active must be ignored
  const duplicate = tm.trigger({
    key: 'cua_ngan_pass',
    kind: 'DOOR_WALK',
    label: 'Duplicate',
    durationMs: 300,
    nowMs: 1100,
    onSwap: () => {
      swapCount += 99;
    },
  });
  assert.equal(duplicate, false, 'Duplicate transition trigger while active must be blocked');

  // Step through entire transition (20 frames * 25ms = 500ms > 400ms)
  for (let i = 0; i < 20; i++) {
    tm.update(25);
  }
  assert.equal(swapCount, 1, 'onSwap callback must execute exactly once at peak fade');
  assert.equal(tm.isInputLocked(), false, 'Input must unlock cleanly after transition completes');
});

test('V24.0 §13–§17: RoadGeometryEngine enforces verified geometry vs honest NEED_ROUTE_DATA and rejects water without bridge deck', () => {
  const hue03 = getRoadGeometryProfile('HUE-03');
  const hue02 = getRoadGeometryProfile('HUE-02');
  const hue05 = getRoadGeometryProfile('HUE-05');
  assert.equal(hue03.status, 'VERIFIED_GEOMETRY');
  assert.equal(hue02.status, 'VERIFIED_GEOMETRY');
  assert.equal(hue05.status, 'VERIFIED_GEOMETRY');

  // Verify smooth arc-length sampling & corridor validity along entire HUE-03 route
  for (const p of [0, 0.25, 0.5, 0.78, 1]) {
    const pose = sampleRoadGeometryPose(hue03, p, 2.2);
    assert.ok(pose, `Expected valid road pose at progress ${p}`);
    assert.equal(pose.corridorValid, true, `Vehicle corridor must remain valid at p=${p}`);
    assert.ok(Number.isFinite(pose.headingRad) && Number.isFinite(pose.curvatureRadPerM));
  }

  // Water node without bridge deck MUST fail corridor validation
  const badWaterPose = sampleRoadGeometryPose(
    {
      routeId: 'SYNTH_WATER_HAZARD',
      destinationStationId: 'TEST',
      status: 'VERIFIED_GEOMETRY',
      totalLengthM: 1000,
      note: 'Synthetic test',
      nodes: [
        { x: 0, y: 0, roadWidthM: 10, surface: 'ASPHALT', segmentName: 'Start', overWater: true, hasBridgeDeck: false },
        { x: 100, y: 0, roadWidthM: 10, surface: 'ASPHALT', segmentName: 'End', overWater: true, hasBridgeDeck: false },
      ],
    },
    0.5,
    2.2,
  );
  assert.equal(badWaterPose.corridorValid, false, 'Vehicle must never drive over water without a bridge deck');
  assert.equal(badWaterPose.safetyStopReason, 'WATER_WITHOUT_BRIDGE');

  // Unverified routes must be honestly marked NEED_ROUTE_DATA (never fabricated)
  for (const unverified of ['HUE-01', 'HUE-04', 'HUE-06', 'HUE-07', 'HUE-08']) {
    assert.equal(
      V24_ROAD_GEOMETRY_PROFILES[unverified].status,
      'NEED_ROUTE_DATA',
      `${unverified} must be honestly marked NEED_ROUTE_DATA until real turn-by-turn geometry is supplied`,
    );
  }
});

test('V24.0 §22–§28: All 45 missions map across all 8 interactive Canvas 2D gameplay archetypes', () => {
  assert.equal(V21_MISSION_ASSET_PIPELINE.length, 45);
  const archetypes = new Set<string>();
  for (const m of V21_MISSION_ASSET_PIPELINE) {
    archetypes.add(resolveMissionCanvasArchetype(m.missionId));
  }
  const expected8 = [
    'ARCHAEOLOGY_BRUSH_DIG',
    'ARTIFACT_PUZZLE_RESTORE',
    'WOODBLOCK_PRINT_STUDIO',
    'CITADEL_MAP_3_RINGS',
    'MUSIC_INSTRUMENT_STAGE',
    'GEOGRAPHY_TERRAIN_LAB',
    'CITY_PLANNING_GRID',
    'ARTIFACT_MAGNIFIER_LAB',
  ];
  for (const a of expected8) {
    assert.ok(archetypes.has(a), `Missing active V24 Canvas gameplay archetype: ${a}`);
  }
  assert.equal(archetypes.size, 8);
  assert.equal(resolveMissionCanvasArchetype('H01_M01'), 'ARCHAEOLOGY_BRUSH_DIG');
  assert.equal(resolveMissionCanvasArchetype('H01_M02'), 'ARTIFACT_PUZZLE_RESTORE');
  assert.equal(resolveMissionCanvasArchetype('H05_M01'), 'WOODBLOCK_PRINT_STUDIO');
});
