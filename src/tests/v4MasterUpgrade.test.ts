import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resolveJourneyTransition } from '../components/transitions/journeyTransitionLogic';
import {
  clampHue033DPosition,
  clampHue03CameraPosition,
  evaluateHue03CinematicPose,
  HUE03_ARCHITECTURAL_MANIFEST,
  HUE03_CINEMATIC_KEYFRAMES,
  HUE03_HOTSPOTS_3D,
  HUE03_INSPECT_PRESETS,
  HUE03_PLAYER_SPAWN_3D,
  hitsHue033DCollider,
} from '../heritage/stations/HUE_03/three/hue03ReferenceManifest';

const ROOT = process.cwd();

test('V4 Batch 01: Homepage is 100% static and completely removes FeatureShowcasePanel', () => {
  const welcomeTsx = fs.readFileSync(
    path.join(ROOT, 'src/features/welcome/components/WelcomeScene.tsx'),
    'utf8',
  );
  const welcomeCss = fs.readFileSync(
    path.join(ROOT, 'src/features/welcome/styles/welcome.css'),
    'utf8',
  );

  assert.equal(/<FeatureShowcasePanel|import\s+.*FeatureShowcasePanel/.test(welcomeTsx), false, 'FeatureShowcasePanel must not be imported or rendered in WelcomeScene');
  assert.equal(welcomeTsx.includes('handlePointerMove'), false, 'Homepage must not track mouse parallax');
  assert.equal(welcomeTsx.includes('computeParallaxShift'), false, 'Homepage must not apply parallax transforms');
  assert.equal(
    welcomeTsx.includes('/assets/aistudio/_Pngtree_cute_chibi_school_boy_and_24333656_2ee538e2.png'),
    true,
    'Homepage must render exact chibi boy & girl PNG',
  );
  assert.equal(welcomeTsx.includes('ROUTES.ADMIN_LOGIN'), true, 'Homepage footer must preserve Admin portal link');

  assert.equal(/@keyframes/i.test(welcomeCss), false, 'welcome.css must contain zero @keyframes loops');
  assert.equal(/\banimation\s*:/i.test(welcomeCss), false, 'welcome.css must contain zero ambient animations');
});

test('V4 Batch 02: Role Selection & UnifiedAuthPage use static character illustrations (zero CharacterRenderer)', () => {
  const roleTsx = fs.readFileSync(
    path.join(ROOT, 'src/features/auth/pages/RoleSelectionPage.tsx'),
    'utf8',
  );
  const authTsx = fs.readFileSync(
    path.join(ROOT, 'src/features/auth/pages/UnifiedAuthPage.tsx'),
    'utf8',
  );

  assert.equal(/<CharacterRenderer|import\s+.*CharacterRenderer/.test(roleTsx), false, 'RoleSelectionPage must not import or render block CharacterRenderer');
  assert.equal(/<CharacterRenderer|import\s+.*CharacterRenderer/.test(authTsx), false, 'UnifiedAuthPage must not import or render block CharacterRenderer');

  const studentAsset = path.join(ROOT, 'public/assets/aistudio/_Pngtree_cute_chibi_school_boy_and_24333656_2ee538e2.png');
  const teacherAsset = path.join(ROOT, 'public/assets/library/librarian-npc.png');
  assert.equal(fs.existsSync(studentAsset), true, 'Static student illustration missing on disk');
  assert.equal(fs.existsSync(teacherAsset), true, 'Static teacher illustration missing on disk');
});

test('V4 Batch 03: HeritageJourneyTransition resolves route-aware bright transitions & protects static homepage', () => {
  // Never animate returning to homepage or initial load
  assert.equal(resolveJourneyTransition('/auth', '/').kind, 'NONE');
  assert.equal(resolveJourneyTransition(null, '/auth').kind, 'NONE');

  // Homepage -> Role Selection: subtle soft fade (<= 350ms)
  const homeToRole = resolveJourneyTransition('/', '/auth');
  assert.equal(homeToRole.kind, 'SOFT_FADE');
  assert.ok(homeToRole.durationMs >= 150 && homeToRole.durationMs <= 350);

  // Role Selection -> Auth: fast dissolve (<= 250ms, no cinematic)
  const roleToStudent = resolveJourneyTransition('/auth', '/auth/student');
  assert.equal(roleToStudent.kind, 'FAST_DISSOLVE');
  assert.ok(roleToStudent.durationMs <= 250);

  // Character Creation -> FPT School Hue: Cloud Reveal
  const charToSchool = resolveJourneyTransition('/student/character', '/student/school');
  assert.equal(charToSchool.kind, 'CLOUD_REVEAL');
  assert.equal(charToSchool.skippable, true);

  // Library -> Vietnam Map: Passport Page Turn
  const libToVn = resolveJourneyTransition('/student/library', '/student/map/vietnam');
  assert.equal(libToVn.kind, 'PASSPORT_PAGE_TURN');

  // Vietnam Map -> Hue Map: Journey Footprints
  const vnToHue = resolveJourneyTransition('/student/map/vietnam', '/student/map/hue');
  assert.equal(vnToHue.kind, 'FOOTPRINTS_ZOOM');

  // Hue Map -> Station HUE-03: Scene Reveal with stationId
  const hueToStation3 = resolveJourneyTransition('/student/map/hue', '/student/heritage/HUE-03');
  assert.equal(hueToStation3.kind, 'SCENE_REVEAL');
  assert.equal(hueToStation3.stationId, 'HUE-03');
  assert.equal(hueToStation3.skippable, true);

  // Reduced motion collapses to brief fade <= 120ms
  const reduced = resolveJourneyTransition('/student/map/hue', '/student/heritage/HUE-03', true);
  assert.equal(reduced.kind, 'REDUCED_FADE');
  assert.ok(reduced.durationMs <= 120);
});

test('V4 Batch 04-05: HUE-03 3D Imperial City manifest, 6-scene XYZ cinematic, and collision math', () => {
  // 1. All 4 official reference assets linked & exist on disk
  assert.equal(HUE03_ARCHITECTURAL_MANIFEST.references.length, 4);
  for (const ref of HUE03_ARCHITECTURAL_MANIFEST.references) {
    const abs = path.join(ROOT, 'public', ref.assetPath.replace(/^\//, ''));
    assert.equal(fs.existsSync(abs), true, `Missing HUE-03 reference asset: ${ref.assetPath}`);
  }

  // 2. 6 XYZ cinematic scenes & 4 architectural inspect presets
  assert.equal(HUE03_CINEMATIC_KEYFRAMES.length, 6);
  assert.equal(HUE03_INSPECT_PRESETS.length, 4);

  const startPose = evaluateHue03CinematicPose(0, false);
  assert.equal(startPose.sceneIndex, 0);
  assert.equal(startPose.finished, false);

  const midPose = evaluateHue03CinematicPose(6.8, false);
  assert.ok(midPose.sceneIndex >= 2 && midPose.sceneIndex <= 4);

  const endPose = evaluateHue03CinematicPose(30, false);
  assert.equal(endPose.finished, true);
  assert.equal(endPose.sceneIndex, 5);

  const shortEnd = evaluateHue03CinematicPose(6.5, true);
  assert.equal(shortEnd.finished, true, 'Short revisit cinematic should complete roughly twice as fast');

  // 3. Walkable corridors vs solid moat/bastion colliders
  assert.equal(hitsHue033DCollider(HUE03_PLAYER_SPAWN_3D.x, HUE03_PLAYER_SPAWN_3D.z), false, 'Spawn must be walkable');
  assert.equal(hitsHue033DCollider(0, 16.5), false, 'Kim Thuy stone approach bridge must be walkable');
  assert.equal(hitsHue033DCollider(0, 0.5), false, 'Ngo Mon central royal archway must be walkable');
  assert.equal(hitsHue033DCollider(0, -16.3), false, 'Cau Trung Dao bridge must be walkable');

  assert.equal(hitsHue033DCollider(-12, 16.5), true, 'Kim Thuy moat water must block walking');
  assert.equal(hitsHue033DCollider(-10, 1.0), true, 'Ngo Mon solid bastion masonry must block walking');
  assert.equal(hitsHue033DCollider(16, -16.3), true, 'Ho Thai Dich lotus pond must block walking');

  const blocked = clampHue033DPosition({ x: -10, z: 12 }, { x: -10, z: 16.5 });
  assert.equal(blocked.z, 12, 'Movement into moat must clamp cleanly on blocked axis');

  // 4. Camera collision safety
  const underground = clampHue03CameraPosition({ x: 0, y: -5, z: 20 });
  assert.ok(underground.y >= 1.6, 'Camera must never clip below ground level');

  const insideBastion = clampHue03CameraPosition({ x: 10, y: 2.5, z: 1.0 });
  assert.ok(insideBastion.y >= 6.2, 'Camera must lift above Ngo Mon bastion wall instead of clipping inside');

  // 5. All 6 missions + Guide NPC mapped to 3D hotspots
  assert.equal(HUE03_HOTSPOTS_3D.length, 7);
  for (let i = 1; i <= 6; i += 1) {
    const mid = `H03_M0${i}`;
    assert.ok(
      HUE03_HOTSPOTS_3D.some((h) => h.missionId === mid),
      `Missing 3D hotspot for mission ${mid}`,
    );
  }
});
