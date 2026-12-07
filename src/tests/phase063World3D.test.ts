import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMPUS_LANDMARKS,
  computeDoorOpenFactors,
  findCampusPath,
  findNearestCampusInteraction,
  getCampusZone,
  resolveCampusCollision,
} from '../engine/three/CampusNavigation3D';
import { CharacterRig3D } from '../engine/three/CharacterRig3D';
import {
  computeLocalAvoidanceVector,
  GRAPHICS_QUALITY_PROFILES,
  METRIC_SCALE_SPEC_3D,
  PHASE063_RECONSTRUCTED_SPACES,
} from '../engine/three/Phase063WorldConfig';

describe('Phase 06.3 — Real 3D Environment Reconstruction Pure Logic & Invariants', () => {
  it('enforces metric architectural & character proportions (1 unit = 1m)', () => {
    assert.ok(
      METRIC_SCALE_SPEC_3D.studentHeightMeters.default <
        METRIC_SCALE_SPEC_3D.teacherHeightMeters.default,
      'Student default height should be shorter than Teacher adult height',
    );
    assert.ok(
      METRIC_SCALE_SPEC_3D.teacherHeightMeters.default <
        METRIC_SCALE_SPEC_3D.doorHeightMeters.mainDoor,
      'Characters must clear the main entrance doors comfortably',
    );
    assert.ok(
      METRIC_SCALE_SPEC_3D.chairSeatHeightMeters < METRIC_SCALE_SPEC_3D.readingTableHeightMeters &&
        METRIC_SCALE_SPEC_3D.readingTableHeightMeters < METRIC_SCALE_SPEC_3D.infoCounterHeightMeters,
      'Chair seat < reading table < INFORMATION counter height ordering must hold',
    );
    assert.ok(
      METRIC_SCALE_SPEC_3D.panoramicCameraDistanceMeters.outdoor >
        METRIC_SCALE_SPEC_3D.followCameraDistanceMeters.defaultOutdoor,
      'Panoramic outdoor camera distance must be wider than 3rd-person follow distance',
    );
  });

  it('scales Graphics Quality Tiers monotonically across HIGH / MEDIUM / LOW', () => {
    const hi = GRAPHICS_QUALITY_PROFILES.HIGH;
    const med = GRAPHICS_QUALITY_PROFILES.MEDIUM;
    const low = GRAPHICS_QUALITY_PROFILES.LOW;

    assert.equal(hi.maxActiveNpcs, 20);
    assert.ok(hi.maxActiveNpcs > med.maxActiveNpcs && med.maxActiveNpcs > low.maxActiveNpcs);
    assert.ok(hi.maxPixelRatio >= med.maxPixelRatio && med.maxPixelRatio >= low.maxPixelRatio);
    assert.ok(hi.shadowMapSize > med.shadowMapSize && med.shadowMapSize > low.shadowMapSize);
    assert.equal(hi.enableSunbeams, true);
    assert.equal(low.enableSunbeams, false);
  });

  it('tracks all 8 FPT School Huế reconstructed spaces honestly with external GLB ASSET_REQUIRED disclosure', () => {
    assert.equal(PHASE063_RECONSTRUCTED_SPACES.length, 8);
    const codes = PHASE063_RECONSTRUCTED_SPACES.map((s) => s.sceneCode);
    assert.deepEqual(codes, [
      'SCENE_01',
      'SCENE_02',
      'SCENE_03',
      'SCENE_04',
      'SCENE_05',
      'SCENE_06',
      'SCENE_07',
      'SCENE_08',
    ]);
    for (const space of PHASE063_RECONSTRUCTED_SPACES) {
      assert.equal(space.procedural3DStatus, 'BUILT_REAL_3D');
      assert.equal(space.externalGlbStatus, 'ASSET_REQUIRED');
      assert.ok(space.bakedHumansRemoved.length >= 1);
    }
  });

  it('blocks walking through the sculpted 20/11 Lobby Stage while routing seamlessly from Courtyard to Librarian Desk', () => {
    // Attempt to step directly into the center of the 20/11 floral display stage
    const outsideStage = { x: 0, z: 1.5 };
    const pushed = resolveCampusCollision(outsideStage, 0, -0.8, 0.38);
    assert.ok(
      pushed.z >= 0.2,
      `Expected collision against 20/11 lobby stage (z >= 0.2), got z=${pushed.z}`,
    );

    // Full continuous A* navigation from Courtyard spawn -> Main Door -> around 20/11 stage -> Corridor -> Library Door -> Librarian desk
    const path = findCampusPath(
      CAMPUS_LANDMARKS.playerCourtyardSpawn,
      CAMPUS_LANDMARKS.librarianInteractPoint,
    );
    assert.ok(path.length >= 6, `Expected multi-waypoint A* path, got ${path.length}`);

    const zonesVisited = new Set(path.map((pt) => getCampusZone(pt)));
    assert.ok(zonesVisited.has('courtyard'), 'Path should start in courtyard');
    assert.ok(zonesVisited.has('lobby'), 'Path should traverse lobby around 20/11 display');
    assert.ok(zonesVisited.has('corridor'), 'Path should traverse 5-Values corridor');
    assert.ok(zonesVisited.has('library'), 'Path should enter sunlit library');

    const last = path[path.length - 1];
    assert.ok(
      Math.hypot(
        last.x - CAMPUS_LANDMARKS.librarianInteractPoint.x,
        last.z - CAMPUS_LANDMARKS.librarianInteractPoint.z,
      ) < 0.8,
      'Path should terminate right in front of the INFORMATION counter',
    );
  });

  it('detects automatic sliding glass doors & piano_corner interaction anchor', () => {
    const mainDoorNear = computeDoorOpenFactors([{ x: 0, z: 8.6 }]);
    assert.equal(mainDoorNear.mainEntranceOpen, 1);
    assert.equal(mainDoorNear.libraryDoorOpen, 0);

    const libDoorNear = computeDoorOpenFactors([{ x: 0, z: -14.8 }]);
    assert.equal(libDoorNear.libraryDoorOpen, 1);

    const pianoHit = findNearestCampusInteraction({
      x: CAMPUS_LANDMARKS.pianoPos.x + 0.4,
      z: CAMPUS_LANDMARKS.pianoPos.z + 0.6,
    });
    assert.equal(pianoHit?.id, 'piano_corner');
  });

  it('computes bounded pairwise local avoidance vectors for living NPC crowds', () => {
    const push = computeLocalAvoidanceVector({ x: 0, z: 0 }, [{ x: 0.4, z: 0 }], 1.05);
    assert.ok(push.x < 0, 'Should steer away from neighbor on +X');
    assert.equal(Math.abs(push.z) < 0.001, true);
    assert.ok(Math.hypot(push.x, push.z) <= 1.001, 'Avoidance magnitude must be normalized <= 1');

    const noPush = computeLocalAvoidanceVector({ x: 0, z: 0 }, [{ x: 4.5, z: 0 }], 1.05);
    assert.equal(noPush.x, 0);
    assert.equal(noPush.z, 0);
  });

  it('supports CharacterRig3D SIT posture with open book and custom heightScale in Node', () => {
    const rig = new CharacterRig3D(
      {
        gender: 'FEMALE',
        outfitId: 'uniform_default',
        roleArchetype: 'STUDENT',
        heightScale: 0.96,
      },
      { includeShadow: false },
    );
    const rigContentGroup = rig.root.children[0];
    assert.ok(rigContentGroup, 'rigContentGroup must exist inside root');
    assert.ok(
      Math.abs(rigContentGroup.scale.y - 0.96) < 0.001,
      `heightScale should apply cleanly to rigContentGroup (got ${rigContentGroup.scale.y})`,
    );
    rig.setState('SIT');
    for (let i = 0; i < 18; i++) {
      rig.update(0.05, 0, false);
    }
    assert.equal(rig.getState(), 'SIT');
    // Sitting bends both thighs forward (negative X rotation) and knees downward (positive X rotation)
    assert.ok(
      rig.joints.leftHip.rotation.x < -1.0,
      `Seated hip pitch should flex forward (got ${rig.joints.leftHip.rotation.x})`,
    );
    assert.ok(
      rig.joints.leftKnee.rotation.x > 1.0,
      `Seated knee pitch should bend downward (got ${rig.joints.leftKnee.rotation.x})`,
    );
  });
});
