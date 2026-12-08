import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as THREE from 'three';
import {
  CHIBI_25_ANIMATION_LIBRARY,
  CHIBI_CHARACTER_3D_REGISTRY,
  CHIBI_FACIAL_EXPRESSION_SPECS,
  CHIBI_GLB_EXPORT_BUDGET,
  CHIBI_INSPECTION_CAMERA_PRESETS,
  CHIBI_OFFICIAL_REFERENCE_VIEWS,
  LEGACY_TO_CHIBI_CHARACTER_MAP,
  resolveChibiCharacterId,
} from '../config/chibiCharacter3dConfig.ts';
import { inspectCharacterRig } from '../systems/character/CharacterRig.ts';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

test('Chibi 3D V1.0: All 6 official owner reference images are staged on disk', () => {
  assert.equal(CHIBI_OFFICIAL_REFERENCE_VIEWS.length, 6);
  for (const view of CHIBI_OFFICIAL_REFERENCE_VIEWS) {
    const absPath = path.join(PUBLIC_DIR, view.imageUrl.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(absPath), `Missing reference image: ${absPath}`);
    const stat = fs.statSync(absPath);
    assert.ok(stat.size > 5000, `Reference image unexpectedly small: ${absPath}`);
  }
});

test('Chibi 3D V1.0: Registry locks dual Boy/Girl specs, 7 angles, 25 animations, 10 expressions & legacy mapping', () => {
  const male = CHIBI_CHARACTER_3D_REGISTRY.student_male_chibi;
  const female = CHIBI_CHARACTER_3D_REGISTRY.student_female_chibi;

  assert.equal(male.primaryGlbUrl, '/assets/characters/student_male.glb');
  assert.equal(female.primaryGlbUrl, '/assets/characters/student_female.glb');
  assert.ok(female.visualLock.secondaryBonesRequired.includes('hairBuns'));
  assert.ok(female.visualLock.secondaryBonesRequired.includes('skirt'));

  // All 7 inspection camera angles including top_down
  assert.equal(CHIBI_INSPECTION_CAMERA_PRESETS.length, 7);
  assert.ok(CHIBI_INSPECTION_CAMERA_PRESETS.some((p) => p.id === 'top_down'));

  // 25 canonical animations & 10 facial expressions
  assert.equal(CHIBI_25_ANIMATION_LIBRARY.length, 25);
  assert.equal(CHIBI_FACIAL_EXPRESSION_SPECS.length, 10);

  // Legacy ID mapping preserves existing user records seamlessly
  assert.equal(LEGACY_TO_CHIBI_CHARACTER_MAP.student_boy_default, 'student_male_chibi');
  assert.equal(LEGACY_TO_CHIBI_CHARACTER_MAP.student_girl_default, 'student_female_chibi');
  assert.equal(resolveChibiCharacterId('MALE'), 'student_male_chibi');
  assert.equal(resolveChibiCharacterId('FEMALE'), 'student_female_chibi');
});

test('Chibi 3D V1.0: CharacterRig detects secondary Chibi bones, 10 expression morphs & flags crude primitive meshes', () => {
  const root = new THREE.Group();
  const geo = new THREE.BoxGeometry(0.5, 1.2, 0.5);
  const mat = new THREE.MeshStandardMaterial();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.morphTargetDictionary = {
    Blink_Both: 0,
    Smile: 1,
    Happy: 2,
    Curious: 3,
    Talking: 4,
  };
  mesh.morphTargetInfluences = [0, 0, 0, 0, 0];
  root.add(mesh);

  const hips = new THREE.Bone();
  hips.name = 'Hips';
  const bunL = new THREE.Bone();
  bunL.name = 'HairBun_L';
  const skirt = new THREE.Bone();
  skirt.name = 'Skirt_Front_01';
  const tie = new THREE.Bone();
  tie.name = 'Necktie_01';
  const pack = new THREE.Bone();
  pack.name = 'Backpack_Main';
  hips.add(bunL, skirt, tie, pack);
  root.add(hips);

  const bindings = inspectCharacterRig(root);
  assert.ok(bindings.report.secondaryBones.hairBuns?.includes('HairBun_L'));
  assert.ok(bindings.report.secondaryBones.skirt?.includes('Skirt_Front_01'));
  assert.ok(bindings.report.secondaryBones.tie?.includes('Necktie_01'));
  assert.ok(bindings.report.secondaryBones.backpack?.includes('Backpack_Main'));
  assert.ok(bindings.report.availableExpressions.includes('blink_both'));
  assert.ok(bindings.report.availableExpressions.includes('smile'));
  assert.ok(bindings.report.availableExpressions.includes('talking'));
  // Primitive 12-triangle box MUST trigger the low-poly primitive warning (Visual Lock!)
  assert.equal(bindings.report.isPrimitiveLowPolyWarning, true);
  assert.equal(bindings.report.withinRecommendedTriBudget, false);
  assert.equal(CHIBI_GLB_EXPORT_BUDGET.recommendedTrianglesMin, 15000);
});
