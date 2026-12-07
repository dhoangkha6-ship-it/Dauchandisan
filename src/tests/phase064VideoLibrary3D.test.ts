import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMPUS_LANDMARKS,
  CAMPUS_OBSTACLES,
  findCampusPath,
  getCampusZone,
  getZoneDisplayLabel,
  isInsideFStarHallway,
  resolveCampusCollision,
} from '../engine/three/CampusNavigation3D';
import {
  PHASE064_GLB_ASSET_MANIFEST,
  PHASE064_VIDEO_KEYFRAMES,
  PHASE064_VIDEO_POLICY,
  resolveCameraWallPullIn,
} from '../engine/three/Phase064VideoLayoutSpec';

test('Phase 06.4 Policy: reference video is strictly architectural analysis only — never gameplay background or scrubbing', () => {
  assert.equal(PHASE064_VIDEO_POLICY.allowVideoAsGameplayBackground, false);
  assert.equal(PHASE064_VIDEO_POLICY.allowTimelineScrubbing, false);
  assert.equal(PHASE064_VIDEO_POLICY.allowForcedCameraTakeover, false);
  assert.ok(
    PHASE064_VIDEO_POLICY.naturalWalkSpeedMetersPerSec >= 1.1 &&
      PHASE064_VIDEO_POLICY.naturalWalkSpeedMetersPerSec <= 1.5,
    `Natural walk speed must sit in [1.1, 1.5] m/s, got ${PHASE064_VIDEO_POLICY.naturalWalkSpeedMetersPerSec}`,
  );
  assert.ok(
    PHASE064_VIDEO_POLICY.maxWalkSpeedMetersPerSec <= 1.55 &&
      PHASE064_VIDEO_POLICY.minWalkSpeedMetersPerSec >= 1.1,
    `Walk speed range must stay in [1.1, 1.5] m/s, got [${PHASE064_VIDEO_POLICY.minWalkSpeedMetersPerSec}, ${PHASE064_VIDEO_POLICY.maxWalkSpeedMetersPerSec}]`,
  );
  assert.equal(PHASE064_VIDEO_POLICY.glassPartitionWallX, 6.2);
  assert.equal(PHASE064_VIDEO_POLICY.libraryFrontGlassZ, -14.8);
});

test('Phase 06.4 Video Analysis: covers all 14 frames (VF_01..VF_14) and explicitly documents VF_12 glass-wall AI artifact correction', () => {
  assert.equal(PHASE064_VIDEO_KEYFRAMES.length, 14);
  const vf12 = PHASE064_VIDEO_KEYFRAMES.find((f) => f.frameId === 'VF_12');
  assert.ok(vf12, 'VF_12 keyframe must exist');
  assert.ok(
    vf12.aiVideoArtifactCorrection && vf12.aiVideoArtifactCorrection.length > 20,
    'VF_12 must explicitly record the architectural correction preventing walkthrough through the glass wall',
  );
});

test('Phase 06.4 Honesty Lock: all 8 external .glb asset slots are honestly declared ASSET_REQUIRED until supplied', () => {
  assert.equal(PHASE064_GLB_ASSET_MANIFEST.length, 8);
  for (const entry of PHASE064_GLB_ASSET_MANIFEST) {
    assert.equal(entry.status, 'ASSET_REQUIRED');
    assert.equal(entry.currentRuntimeFallback, 'COMPOSITE_PBR_3D');
    assert.ok(entry.expectedPublicPath.endsWith('.glb'));
  }
});

test('Phase 06.4 Spatial Orientation Lock: INFORMATION counter LEFT, Bookshelves #1/#2 RIGHT, F-STAR CORNER across glass wall', () => {
  // Entering Library facing North (-Z): Left is x < 0, Right is x > 0
  assert.ok(
    CAMPUS_LANDMARKS.librarianPos.x < -5,
    `Librarian must stand behind LEFT curved INFORMATION desk (x < -5), got ${CAMPUS_LANDMARKS.librarianPos.x}`,
  );
  assert.ok(
    CAMPUS_LANDMARKS.librarianInteractPoint.x < 0,
    `Librarian interaction point must be on LEFT side (x < 0), got ${CAMPUS_LANDMARKS.librarianInteractPoint.x}`,
  );
  assert.ok(
    CAMPUS_LANDMARKS.bookshelf2InteractPoint.x > 0 && CAMPUS_LANDMARKS.bookshelf1InteractPoint.x > 0,
    'Bookshelves #1 & #2 must be on RIGHT side of Library (x > 0)',
  );
  assert.ok(
    CAMPUS_LANDMARKS.fStarCornerPos.x > PHASE064_VIDEO_POLICY.glassPartitionWallX,
    'F-STAR CORNER must sit east of the transparent glass partition wall (x > 6.2)',
  );
  assert.equal(isInsideFStarHallway(CAMPUS_LANDMARKS.fStarCornerPos), true);
  assert.equal(isInsideFStarHallway(CAMPUS_LANDMARKS.librarianInteractPoint), false);
  assert.match(
    getZoneDisplayLabel(
      getCampusZone(CAMPUS_LANDMARKS.fStarCornerPos),
      CAMPUS_LANDMARKS.fStarCornerPos,
    ),
    /F-STAR CORNER/i,
  );
});

test('Phase 06.4 Collision Lock: Transparent glass partition wall (x = +6.2) is SOLID — zero direct walkthrough allowed', () => {
  const glassWall = CAMPUS_OBSTACLES.find((obs) => obs.id === 'lib_glass_side_wall');
  assert.ok(glassWall, 'lib_glass_side_wall obstacle must be present');

  // Attempt to step directly through the glass partition wall at z = -20.0
  const insideNearGlass = { x: 5.5, z: -20.0 };
  const attemptedThroughGlass = resolveCampusCollision(insideNearGlass, 6.9, -20.0);
  assert.ok(
    attemptedThroughGlass.x < PHASE064_VIDEO_POLICY.glassPartitionWallX - 0.1,
    `Player must NOT clip through solid glass partition wall; resolved x = ${attemptedThroughGlass.x}`,
  );
});

test('Phase 06.4 Continuous Navigation Lock: A* path from Librarian to F-STAR CORNER exits via Library Main Door & never crosses glass wall', () => {
  const path = findCampusPath(
    CAMPUS_LANDMARKS.librarianInteractPoint,
    CAMPUS_LANDMARKS.fStarCornerPos,
  );
  assert.ok(path.length >= 4, `Expected multi-waypoint continuous route, got ${path.length} nodes`);

  // Must exit South past the Library front glass wall (z > -14.5) before turning East into F-STAR hallway
  const exitedViaMainDoor = path.some((pt) => pt.z > -14.5);
  assert.equal(
    exitedViaMainDoor,
    true,
    'Route from Library interior to F-STAR CORNER MUST exit via the Library Double Glass Main Door (z > -14.5)',
  );

  // Verify NO consecutive path segment crosses x = 6.2 while inside library Z span (z < -14.6)
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const crossesGlassX =
      (a.x < 6.2 && b.x > 6.2) || (a.x > 6.2 && b.x < 6.2);
    if (crossesGlassX) {
      const t = (6.2 - a.x) / (b.x - a.x);
      const zAtGlass = a.z + (b.z - a.z) * t;
      assert.ok(
        zAtGlass > -14.55,
        `Path segment clipped glass wall at z = ${zAtGlass.toFixed(2)} (from (${a.x},${a.z}) to (${b.x},${b.z}))`,
      );
    }
  }

  const end = path[path.length - 1];
  const distToFStar = Math.hypot(
    end.x - CAMPUS_LANDMARKS.fStarCornerPos.x,
    end.z - CAMPUS_LANDMARKS.fStarCornerPos.z,
  );
  assert.ok(
    distToFStar < 1.2,
    `Path must reach F-STAR CORNER cleanly, remaining dist = ${distToFStar.toFixed(2)}m`,
  );
});

test('Phase 06.4 Camera Collision Lock: resolveCameraWallPullIn prevents camera from clipping through glass wall', () => {
  const playerAnchor = { x: 4.5, z: -20.0 };
  const rawCamBehindGlass = { x: 8.6, z: -20.0 };
  const safeCam = resolveCameraWallPullIn(playerAnchor, rawCamBehindGlass, CAMPUS_OBSTACLES);
  assert.ok(
    safeCam.x < PHASE064_VIDEO_POLICY.glassPartitionWallX,
    `Camera must pull in before glass partition wall (x < 6.2), got x = ${safeCam.x}`,
  );
  assert.ok(
    safeCam.x > playerAnchor.x,
    `Pulled-in camera should stay between player (${playerAnchor.x}) and glass wall, got ${safeCam.x}`,
  );
});
