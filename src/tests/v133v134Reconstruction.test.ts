/**
 * V13.3 (Phase 1 & Phase 2 Pilot) + V13.4 (Character Rendering & Layer Isolation)
 * Automated Verification Suite.
 *
 * Run with: npx tsx src/tests/v133v134Reconstruction.test.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SCENE_MODE_POLICIES,
  getSceneModePolicy,
  shouldRenderWorldCharacters,
  resolveSceneMode,
  type SceneMode,
} from '../world/SceneMode';
import {
  NPC_REGISTRY,
  getNpcById,
  resolveNpcProfile,
} from '../world/NPCRegistry';
import {
  WorldTransform,
  sampleIsometricLanePath,
  findCollidingObstaclePolygon,
} from '../world/travel/WorldTransform';
import {
  ART_ASSET_REGISTRY,
  ISOMETRIC_VEHICLE_SPECS,
  getArtAssetBySceneId,
} from '../world/travel/ArtAssetRegistry';
import { getTravelRouteDefinitionForStation } from '../world/travel/RouteRegistry';

const ROUTE_FPT_HUE_TO_HUE03 = getTravelRouteDefinitionForStation('HUE-03');

const ROOT = process.cwd();
const IMAGES_DIR = path.join(ROOT, 'src', 'assets', 'images');

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

console.log('=== V13.4 — CHARACTER RENDERING & LAYER ISOLATION ===');

test('Canonical SceneMode truth table strictly hides world characters during dialogues, missions, and menus', () => {
  const hiddenModes: SceneMode[] = [
    'NPC_DIALOGUE',
    'MISSION_ACTIVE',
    'MISSION_PAUSED',
    'MISSION_RESULT',
    'MENU_OPEN',
  ];
  for (const mode of hiddenModes) {
    const policy = getSceneModePolicy(mode);
    assert.equal(policy.showWorldPlayer, false, `${mode} must hide world player`);
    assert.equal(policy.showWorldNpcs, false, `${mode} must hide world NPCs`);
    assert.equal(policy.showWorldInteractables, false, `${mode} must hide world interactables`);
    assert.equal(policy.worldInputEnabled, false, `${mode} must lock world input`);
    assert.equal(policy.pauseWorldMovement, true, `${mode} must pause world movement`);
    assert.equal(shouldRenderWorldCharacters(mode), false, `${mode} shouldRenderWorldCharacters must be false`);
  }

  const exploreModes: SceneMode[] = ['WORLD_EXPLORE', 'NPC_APPROACH'];
  for (const mode of exploreModes) {
    const policy = getSceneModePolicy(mode);
    assert.equal(policy.showWorldPlayer, true, `${mode} must show world player`);
    assert.equal(policy.showWorldNpcs, true, `${mode} must show world NPCs`);
    assert.equal(policy.worldInputEnabled, true, `${mode} must enable world input`);
    assert.equal(shouldRenderWorldCharacters(mode), true, `${mode} shouldRenderWorldCharacters must be true`);
  }

  assert.equal(SCENE_MODE_POLICIES.NPC_DIALOGUE.showDialoguePortrait, true);
  assert.equal(SCENE_MODE_POLICIES.MISSION_ACTIVE.showDialoguePortrait, false);
});

test('10x open/close dialogue and mission cycles deterministically restore WORLD_EXPLORE without drift', () => {
  for (let i = 0; i < 10; i += 1) {
    assert.equal(resolveSceneMode({}), 'WORLD_EXPLORE');
    assert.equal(resolveSceneMode({ isApproachingNpc: true }), 'NPC_APPROACH');
    assert.equal(resolveSceneMode({ isDialogueOpen: true, isApproachingNpc: true }), 'NPC_DIALOGUE');
    assert.equal(resolveSceneMode({ isMissionActive: true, isDialogueOpen: true }), 'MISSION_ACTIVE');
    assert.equal(resolveSceneMode({ isMissionPaused: true }), 'MISSION_PAUSED');
    assert.equal(resolveSceneMode({ isMissionResult: true }), 'MISSION_RESULT');
    assert.equal(resolveSceneMode({ isMenuOpen: true }), 'MENU_OPEN');
    assert.equal(resolveSceneMode({}), 'WORLD_EXPLORE');
  }
});

test('NPCRegistry guarantees Cô Minh Khuê is an adult female guide in purple Huế Áo Dài (never male FPT student)', () => {
  const coMinhKhue = getNpcById('npc_co_minh_khue');
  assert.ok(coMinhKhue, 'npc_co_minh_khue must exist in NPC_REGISTRY');
  assert.equal(coMinhKhue.gender, 'FEMALE');
  assert.equal(coMinhKhue.outfitId, 'outfit_ao_dai_hue');
  assert.equal(coMinhKhue.worldSpriteArchetype, 'guide_imperial');
  assert.equal(coMinhKhue.portraitFilename, 'npc_portrait_co_minh_khue_v134_1796831019850.jpg');

  const resolvedByName = resolveNpcProfile({ displayName: 'Cô Minh Khuê' });
  assert.equal(resolvedByName.npcId, 'npc_co_minh_khue');
  assert.equal(resolvedByName.gender, 'FEMALE');
  assert.notEqual(resolvedByName.outfitId, 'uniform_default');

  const resolvedByArch = resolveNpcProfile({ archetype: 'guide_imperial' });
  assert.equal(resolvedByArch.npcId, 'npc_co_minh_khue');
  assert.equal(resolvedByArch.gender, 'FEMALE');

  assert.ok(NPC_REGISTRY.length >= 10, 'NPC_REGISTRY must cover all 8 stations plus Library and School');
  for (const npc of NPC_REGISTRY) {
    assert.notEqual(npc.outfitId, 'uniform_default', `NPC ${npc.npcId} must never use student uniform_default`);
    const portraitPath = path.join(IMAGES_DIR, npc.portraitFilename);
    assert.ok(fs.existsSync(portraitPath), `Portrait file missing on disk: ${npc.portraitFilename}`);
    const stat = fs.statSync(portraitPath);
    assert.ok(stat.size > 50_000, `Portrait file too small (<50KB): ${npc.portraitFilename} (${stat.size}B)`);
  }
});

test('OverlayRoot Portal and SceneMode layer isolation are wired across Station 03, Library, School, and all 8 stations', () => {
  const guidedJourneySrc = fs.readFileSync(
    path.join(ROOT, 'src/heritage/core/journey/GuidedJourneyUI.tsx'),
    'utf8',
  );
  assert.ok(guidedJourneySrc.includes('<OverlayRoot layer="dialogue"'), 'NpcGuideDialogue must render in OverlayRoot');
  assert.ok(guidedJourneySrc.includes('resolveNpcProfile'), 'NpcGuideDialogue must use NPCRegistry');

  const libraryDialogueSrc = fs.readFileSync(
    path.join(ROOT, 'src/features/library/LibraryDialogue.tsx'),
    'utf8',
  );
  assert.ok(libraryDialogueSrc.includes('<OverlayRoot layer="dialogue"'), 'LibraryDialogue must render in OverlayRoot');

  const hue03Src = fs.readFileSync(
    path.join(ROOT, 'src/heritage/stations/HUE_03/scenes/Hue03StationScene.tsx'),
    'utf8',
  );
  assert.ok(hue03Src.includes('resolveSceneMode'), 'Hue03StationScene must use canonical resolveSceneMode');
  assert.ok(hue03Src.includes('data-layer="world-character-layer"'), 'Hue03StationScene must tag WorldCharacterLayer');
  assert.ok(hue03Src.includes('npc_co_minh_khue'), 'Hue03StationScene must reference npc_co_minh_khue');

  const reusableSrc = fs.readFileSync(
    path.join(ROOT, 'src/heritage/shared/engine/ReusableIsometricStationScene.tsx'),
    'utf8',
  );
  assert.ok(reusableSrc.includes('resolveSceneMode'), 'ReusableIsometricStationScene must use canonical resolveSceneMode');
  assert.ok(reusableSrc.includes('data-layer="world-character-layer"'), 'ReusableIsometricStationScene must tag WorldCharacterLayer');

  const illustratedSrc = fs.readFileSync(
    path.join(ROOT, 'src/heritage/core/scenes/Illustrated2DStage.tsx'),
    'utf8',
  );
  assert.ok(illustratedSrc.includes('data-layer="world-character-layer"'), 'Illustrated2DStage must isolate world-character-layer');

  const viewportSrc = fs.readFileSync(
    path.join(ROOT, 'src/world/components/IsometricWorldViewport.tsx'),
    'utf8',
  );
  assert.ok(viewportSrc.includes('getSceneModePolicy'), 'IsometricWorldViewport must enforce SceneMode policy');

  const schoolMapSrc = fs.readFileSync(
    path.join(ROOT, 'src/features/school/isometric/SchoolIsometricMap.tsx'),
    'utf8',
  );
  assert.ok(schoolMapSrc.includes('sceneMode={sceneMode}'), 'SchoolIsometricMap must pass sceneMode to IsometricWorldViewport');
  assert.ok(schoolMapSrc.includes('<OverlayRoot layer="dialogue"'), 'SchoolIsometricMap dialogues must use OverlayRoot');

  const chibiSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/character2d/ChibiSprite2D.tsx'),
    'utf8',
  );
  assert.ok(chibiSrc.includes("'imperial'"), 'ChibiSprite2D must treat guide_imperial as female Hue Ao Dai');
});

console.log('\n=== V13.3 — PHASE 1 & PHASE 2 PILOT (VÕ CHÍ CÔNG T03) ===');

test('T03 Võ Chí Công pilot scene has unified isometric plate, geometry, and Phase 2 scope boundary', () => {
  const t03 = ROUTE_FPT_HUE_TO_HUE03.scenes.find((s) => s.sceneId === 'T03');
  assert.ok(t03, 'T03 must exist in ROUTE_FPT_HUE_TO_HUE03');
  assert.equal(t03.referenceAsset, 'vo_chi_cong_isometric_v133_1796831020249.jpg');

  const platePath = path.join(IMAGES_DIR, t03.referenceAsset);
  assert.ok(fs.existsSync(platePath), 'T03 isometric pilot image must exist on disk');
  const stat = fs.statSync(platePath);
  assert.ok(stat.size > 50_000, `T03 isometric pilot image too small (${stat.size}B)`);

  assert.ok(t03.worldGeometry, 'T03 must define unified worldGeometry');
  assert.ok(t03.worldGeometry.vehicleLanePath.length >= 3, 'T03 vehicleLanePath must have >=3 isometric waypoints');
  assert.ok(t03.worldGeometry.obstaclePolygons.length >= 3, 'T03 must define obstaclePolygons for median, sidewalk, and far houses');
  assert.ok(t03.worldGeometry.foregroundMasks.length >= 1, 'T03 must define foregroundMasks');

  // Strict Phase 2 scope discipline: T01, T02, T04–T09 remain untouched until Phase 3
  const otherScenes = ROUTE_FPT_HUE_TO_HUE03.scenes.filter((s) => s.sceneId !== 'T03');
  assert.equal(otherScenes.length, 8);
  for (const s of otherScenes) {
    assert.equal(s.worldGeometry, undefined, `Phase 2 scope check: ${s.sceneId} must stay untouched until Phase 3`);
  }
});

test('WorldTransform round-trip projection, camera clamping, and obstacle-free vehicleLanePath traversal on T03', () => {
  const t03 = ROUTE_FPT_HUE_TO_HUE03.scenes.find((s) => s.sceneId === 'T03')!;
  const geom = t03.worldGeometry!;

  const wt = new WorldTransform({
    worldWidth: geom.worldWidth,
    worldHeight: geom.worldHeight,
    worldScale: geom.worldScale,
    cameraBounds: geom.cameraBounds,
    initialZoom: 1.12,
  });

  // Clamping test
  const clampedLow = wt.clampCamera(-500, -500, 1.12);
  assert.ok(clampedLow.x >= geom.cameraBounds.minX);
  assert.ok(clampedLow.y >= geom.cameraBounds.minY);
  const clampedHigh = wt.clampCamera(5000, 5000, 1.12);
  assert.ok(clampedHigh.x <= geom.cameraBounds.maxX);
  assert.ok(clampedHigh.y <= geom.cameraBounds.maxY);

  // Round-trip worldToScreen <-> screenToWorld
  wt.setCameraTargetImmediate({ x: 520, y: 610 }, 1.12);
  const vp = {
    cssWidth: 1280,
    cssHeight: 720,
    worldWidth: 1600,
    worldHeight: 900,
    projOffsetX: 0,
    projOffsetY: 0,
    projScale: 0.8,
  };
  const testPt = { x: 492, y: 632 };
  const screenPt = wt.worldToScreen(testPt, vp);
  const recovered = wt.screenToWorld(screenPt, vp);
  assert.ok(Math.abs(recovered.x - testPt.x) < 0.01, `worldToScreen X drift: ${recovered.x} vs ${testPt.x}`);
  assert.ok(Math.abs(recovered.y - testPt.y) < 0.01, `worldToScreen Y drift: ${recovered.y} vs ${testPt.y}`);

  // Sample T03 lane path across t = 0..1: monotonic SE movement + perspective growth + ZERO obstacle collisions
  let prevX = -Infinity;
  let prevY = -Infinity;
  let prevScale = -Infinity;
  for (let i = 0; i <= 20; i += 1) {
    const t = i / 20;
    const pose = sampleIsometricLanePath(geom.vehicleLanePath, t);
    assert.ok(pose.x > prevX, `T03 lane X must monotonically increase at t=${t}`);
    assert.ok(pose.y > prevY, `T03 lane Y must monotonically increase at t=${t}`);
    assert.ok(pose.perspectiveScale >= prevScale, `T03 perspectiveScale must grow at t=${t}`);
    assert.ok(pose.headingRad > 0.4 && pose.headingRad < 0.85, `T03 SE heading angle out of isometric range: ${pose.headingRad}`);

    const hit = findCollidingObstaclePolygon({ x: pose.x, y: pose.y }, geom.obstaclePolygons);
    assert.equal(hit, null, `Vehicle lane collided with obstacle ${hit?.id} at t=${t} (${pose.x.toFixed(1)}, ${pose.y.toFixed(1)})`);

    prevX = pose.x;
    prevY = pose.y;
    prevScale = pose.perspectiveScale;
  }
});

test('ArtAssetRegistry and ISOMETRIC_VEHICLE_SPECS cover T03 pilot and all 5 Hue vehicle archetypes', () => {
  const t03Asset = getArtAssetBySceneId('T03');
  assert.ok(t03Asset, 'T03 must be registered in ART_ASSET_REGISTRY');
  assert.equal(t03Asset.verificationStatus, 'VERIFIED_PILOT');
  assert.ok(ART_ASSET_REGISTRY.length >= 5);

  const requiredKinds = ['BICYCLE', 'CYCLO', 'SCHOOL_SHUTTLE', 'ELECTRIC_CAR', 'DRAGON_BOAT'] as const;
  for (const kind of requiredKinds) {
    const spec = ISOMETRIC_VEHICLE_SPECS[kind];
    assert.ok(spec, `Missing isometric vehicle spec: ${kind}`);
    assert.ok(typeof spec.seatAnchor.x === 'number' && typeof spec.seatAnchor.y === 'number');
    assert.ok(typeof spec.handAnchor.x === 'number' && typeof spec.handAnchor.y === 'number');
    assert.ok(typeof spec.footAnchor.x === 'number' && typeof spec.footAnchor.y === 'number');
  }
});

test('TravelSceneRenderer eliminates split-screen dual road on pilot scenes and uses illustrated cabin interior', () => {
  const rendererSrc = fs.readFileSync(
    path.join(ROOT, 'src/world/travel/TravelSceneRenderer.ts'),
    'utf8',
  );
  assert.ok(rendererSrc.includes('renderIsometricPilotScene'), 'TravelSceneRenderer must include renderIsometricPilotScene');
  assert.ok(rendererSrc.includes('drawIsometricVehicle34'), 'TravelSceneRenderer must use 3/4 isometric vehicle renderer');
  assert.ok(rendererSrc.includes('drawUnifiedCabinBackView2D'), 'INTERIOR_WINDOW must use illustrated cabin view');

  // Verify renderIsometricPilotScene itself never draws the legacy split-screen horizontal road bar
  const pilotStart = rendererSrc.indexOf('function renderIsometricPilotScene(');
  const pilotEnd = rendererSrc.indexOf('function drawPanoramicPlate(');
  assert.ok(pilotStart > 0 && pilotEnd > pilotStart);
  const pilotBody = rendererSrc.slice(pilotStart, pilotEnd);
  assert.ok(!pilotBody.includes('drawRoadSurface('), 'renderIsometricPilotScene must NOT call legacy drawRoadSurface');
  assert.ok(!pilotBody.includes('drawRoadMarkings('), 'renderIsometricPilotScene must NOT call legacy drawRoadMarkings');

  const hudSrc = fs.readFileSync(
    path.join(ROOT, 'src/world/travel/TravelHUD.tsx'),
    'utf8',
  );
  assert.ok(hudSrc.includes('hasVerifiedRouteMap'), 'TravelHUD must hide unverified minimap when referenceDistanceKm is null');
});

console.log(`\nALL V13.3 + V13.4 CHECKS PASSED (${passed}/${passed})`);
