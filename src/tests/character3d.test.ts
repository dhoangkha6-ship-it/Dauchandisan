import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  MALE_CHARACTER_3D_CONFIG,
  getCameraPresetById,
} from '../config/characterConfig';
import {
  ALL_3D_ANIMATION_STATES,
  REQUIRED_HUMANOID_BONE_SLOTS,
  canTransitionState,
  computeLocomotionTimeScale,
  inspectCharacterRig,
  isValidGlbOrGltfBuffer,
  mapAppAnimationTo3DState,
  matchBoneSlot,
  resolveCharacterMovement3D,
  resolveLocomotionStateFromSpeed,
} from '../systems/character';

test('MALE_CHARACTER_3D_CONFIG declares canonical paths, 6 reference camera angles, and 14 animation states', () => {
  assert.equal(MALE_CHARACTER_3D_CONFIG.targetHeightMeters, 1.55);
  assert.equal(
    MALE_CHARACTER_3D_CONFIG.assets.riggedGlbUrl,
    '/assets/characters/male/models/student-male-rigged.glb',
  );
  assert.equal(
    MALE_CHARACTER_3D_CONFIG.assets.staticGlbUrl,
    '/assets/characters/male/models/student-male.glb',
  );
  assert.equal(
    MALE_CHARACTER_3D_CONFIG.assets.walkGlbUrl,
    '/assets/characters/male/models/student-male-walk.glb',
  );
  assert.equal(
    MALE_CHARACTER_3D_CONFIG.assets.runGlbUrl,
    '/assets/characters/male/models/student-male-run.glb',
  );
  assert.equal(
    MALE_CHARACTER_3D_CONFIG.assets.references.turnaroundUrl,
    '/assets/characters/male/references/turnaround.png',
  );
  assert.equal(
    MALE_CHARACTER_3D_CONFIG.assets.references.additionalViewsUrl,
    '/assets/characters/male/references/additional-views.png',
  );

  const angles = MALE_CHARACTER_3D_CONFIG.camera.presets.map((p) => p.angleDeg);
  assert.deepEqual(angles, [0, 45, 90, 180, 225, 270]);
  assert.equal(getCameraPresetById('back_180').angleDeg, 180);

  assert.equal(ALL_3D_ANIMATION_STATES.length, 14);
  assert.equal(new Set(ALL_3D_ANIMATION_STATES).size, 14);
  assert.ok(ALL_3D_ANIMATION_STATES.includes('idle'));
  assert.ok(ALL_3D_ANIMATION_STATES.includes('blink'));
  assert.ok(ALL_3D_ANIMATION_STATES.includes('walk'));
  assert.ok(ALL_3D_ANIMATION_STATES.includes('run'));
  assert.ok(ALL_3D_ANIMATION_STATES.includes('read'));
});

test('CharacterState maps app tokens, resolves speed locomotion, and computes anti-foot-sliding timeScale', () => {
  assert.equal(mapAppAnimationTo3DState('IDLE'), 'idle');
  assert.equal(mapAppAnimationTo3DState('WALK'), 'walk');
  assert.equal(mapAppAnimationTo3DState('RUN'), 'run');
  assert.equal(mapAppAnimationTo3DState('WAVE'), 'wave');
  assert.equal(mapAppAnimationTo3DState('HOLD_BOOK'), 'read');
  assert.equal(mapAppAnimationTo3DState('CELEBRATE'), 'celebrate');
  assert.equal(mapAppAnimationTo3DState('THINK'), 'think');

  assert.equal(resolveLocomotionStateFromSpeed(0, true), 'idle');
  assert.equal(resolveLocomotionStateFromSpeed(1.5, true), 'walk');
  assert.equal(resolveLocomotionStateFromSpeed(3.8, true), 'run');
  assert.equal(resolveLocomotionStateFromSpeed(2.0, false), 'jump');

  const slowWalkScale = computeLocomotionTimeScale('walk', 0.5);
  const fastWalkScale = computeLocomotionTimeScale('walk', 2.4);
  assert.ok(slowWalkScale >= 0.55 && slowWalkScale < 1);
  assert.ok(fastWalkScale > 1 && fastWalkScale <= 1.85);
  assert.equal(computeLocomotionTimeScale('idle', 0), 1);

  assert.deepEqual(canTransitionState('idle', 'idle'), { allowed: false, crossfadeSec: 0 });
  const transition = canTransitionState('idle', 'walk');
  assert.equal(transition.allowed, true);
  assert.ok(transition.crossfadeSec > 0);
});

test('CharacterRig discovers Mixamo/Meshy/Blender humanoid bones, fingers, toes, UVs, and blink morph targets', () => {
  assert.equal(matchBoneSlot('mixamorigHips'), 'hips');
  assert.equal(matchBoneSlot('mixamorigLeftForeArm'), 'leftForearm');
  assert.equal(matchBoneSlot('RightUpLeg'), 'rightThigh');
  assert.equal(matchBoneSlot('LeftHandIndex1'), null);
  assert.equal(matchBoneSlot('LeftToeBase'), null);

  const rootGroup = new THREE.Group();
  const boneNames = [
    'Root',
    'mixamorigHips',
    'mixamorigSpine',
    'mixamorigSpine2',
    'mixamorigNeck',
    'mixamorigHead',
    'mixamorigLeftShoulder',
    'mixamorigRightShoulder',
    'mixamorigLeftArm',
    'mixamorigRightArm',
    'mixamorigLeftForeArm',
    'mixamorigRightForeArm',
    'mixamorigLeftHand',
    'mixamorigRightHand',
    'mixamorigLeftUpLeg',
    'mixamorigRightUpLeg',
    'mixamorigLeftLeg',
    'mixamorigRightLeg',
    'mixamorigLeftFoot',
    'mixamorigRightFoot',
    'mixamorigLeftHandIndex1',
    'mixamorigRightHandThumb1',
    'mixamorigLeftToeBase',
    'mixamorigRightToeBase',
  ];

  const bones = boneNames.map((name) => {
    const b = new THREE.Bone();
    b.name = name;
    return b;
  });
  for (let i = 1; i < bones.length; i += 1) {
    bones[0].add(bones[i]);
  }
  rootGroup.add(bones[0]);

  const geo = new THREE.BoxGeometry(0.4, 1.55, 0.25);
  const vCount = geo.attributes.position.count;
  const skinIndices = new Uint16Array(vCount * 4);
  const skinWeights = new Float32Array(vCount * 4);
  for (let i = 0; i < vCount; i += 1) {
    skinWeights[i * 4] = 1;
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  const mat = new THREE.MeshStandardMaterial();
  const skinnedMesh = new THREE.SkinnedMesh(geo, mat);
  skinnedMesh.bind(new THREE.Skeleton(bones));
  skinnedMesh.morphTargetDictionary = { eyeBlinkLeft: 0, eyeBlinkRight: 1, mouthSmile: 2 };
  skinnedMesh.morphTargetInfluences = [0, 0, 0];
  rootGroup.add(skinnedMesh);

  const inspection = inspectCharacterRig(rootGroup);
  assert.equal(inspection.report.hasSkinnedMesh, true);
  assert.equal(inspection.report.totalMeshes, 1);
  assert.equal(inspection.report.hasUvCoordinates, true);
  assert.ok(inspection.report.totalTriangles >= 12);
  assert.equal(inspection.report.humanoidCoveragePercent, 100);
  assert.equal(inspection.report.missingBones.length, 0);
  assert.equal(inspection.report.fingerBoneCount, 2);
  assert.equal(inspection.report.toeBoneCount, 2);
  assert.equal(inspection.report.hasBlinkMorphTarget, true);
  assert.equal(Object.keys(inspection.report.mappedBones).length, REQUIRED_HUMANOID_BONE_SLOTS.length);

  geo.dispose();
  mat.dispose();
});

test('isValidGlbOrGltfBuffer accepts real glTF binary/JSON headers and rejects HTML fallbacks', () => {
  const glbBytes = new Uint8Array(16);
  glbBytes[0] = 0x67; // 'g'
  glbBytes[1] = 0x6c; // 'l'
  glbBytes[2] = 0x54; // 'T'
  glbBytes[3] = 0x46; // 'F'
  assert.equal(isValidGlbOrGltfBuffer(glbBytes.buffer), true);

  const gltfJson = new TextEncoder().encode('{"asset":{"version":"2.0"}}');
  assert.equal(isValidGlbOrGltfBuffer(gltfJson.buffer), true);

  const spaHtml = new TextEncoder().encode('<!doctype html><html><body>SPA</body></html>');
  assert.equal(isValidGlbOrGltfBuffer(spaHtml.buffer), false);

  const tinyBuffer = new Uint8Array(4);
  assert.equal(isValidGlbOrGltfBuffer(tinyBuffer.buffer), false);
});

test('resolveCharacterMovement3D enforces ground contact, world bounds, and obstacle sliding', () => {
  const bounds = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 };
  const deskObstacle = { id: 'desk', minX: 1, maxX: 3, minZ: -1, maxZ: 1 };

  // Free move with custom terrain elevation
  const freeMove = resolveCharacterMovement3D({
    x: 0,
    z: 0,
    dx: -1.2,
    dz: 0.5,
    radius: 0.35,
    bounds,
    obstacles: [deskObstacle],
    groundHeightAt: (x) => (x < -1 ? 0.25 : 0),
  });
  assert.equal(freeMove.collided, false);
  assert.ok(Math.abs(freeMove.x - -1.2) < 1e-6);
  assert.equal(freeMove.y, 0.25);

  // Blocked by AABB obstacle on X — must not penetrate desk minX - radius = 0.65
  const hitDesk = resolveCharacterMovement3D({
    x: 0.5,
    z: 0,
    dx: 0.8,
    dz: 0,
    radius: 0.35,
    bounds,
    obstacles: [deskObstacle],
  });
  assert.equal(hitDesk.collided, true);
  assert.ok(hitDesk.x <= deskObstacle.minX - 0.35 + 1e-5);
  assert.equal(hitDesk.y, 0);

  // Clamped to world bounds
  const hitWall = resolveCharacterMovement3D({
    x: 4.5,
    z: 4.5,
    dx: 2.0,
    dz: 2.0,
    radius: 0.35,
    bounds,
    obstacles: [],
  });
  assert.equal(hitWall.collided, true);
  assert.ok(hitWall.x <= bounds.maxX - 0.35 + 1e-5);
  assert.ok(hitWall.z <= bounds.maxZ - 0.35 + 1e-5);
});
