import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { V10_SCENE_SPATIAL_CONFIGS } from '../heritage/core/scenes/WorldScaleSystem';
import { FirstPersonCamera2D } from '../world/FirstPersonCamera2D';
import { TravelRouteManager } from '../world/TravelRouteManager';
import {
  V21_MISSION_ASSET_PIPELINE,
  V21_STATION_ENVIRONMENTS,
} from '../world/v21AssetPipeline';

const ROOT = process.cwd();

test('V21.0 §28: FirstPersonCamera2D locks viewport, blocks obstacle segments, and projects world coordinates', () => {
  const spatial = V10_SCENE_SPATIAL_CONFIGS.hue03NgoMonPlaza;
  const cam = new FirstPersonCamera2D({ x: 50, y: 84, yawRad: -Math.PI / 2 });
  assert.equal(cam.getState().viewportLocked, true);

  // Valid forward move along central stone plaza succeeds
  const stepOk = cam.moveAlongFacing(4, spatial, 0.016);
  assert.equal(stepOk.moved, true);
  assert.ok(stepOk.state.eyeY < 84);

  // Turning left and attempting to walk straight into Kim Thủy lotus moat must be blocked
  const camAtPondEdge = new FirstPersonCamera2D({ x: 38, y: 68, yawRad: Math.PI });
  const blocked = camAtPondEdge.moveAlongFacing(8, spatial, 0.016);
  assert.equal(blocked.moved, false, 'Camera must never clip into non-walkable lotus pond');

  // Projection onto fixed screen dimensions
  const proj = cam.projectWorldPoint({ x: 50, y: 64 }, 1920, 1080);
  assert.equal(proj.inFront, true);
  assert.ok(proj.depthScale > 0);
});

function assetExistsOnDisk(urlPath: string): boolean {
  const rel = urlPath.replace(/^\//, '');
  return (
    fs.existsSync(path.join(ROOT, 'src', rel)) ||
    fs.existsSync(path.join(ROOT, 'public', rel))
  );
}

test('V21.0 §03, §18, §19 & §28: All 8 stations & all 45 missions map to real verified files on disk in src/dauchandisan/', () => {
  assert.equal(V21_STATION_ENVIRONMENTS.length, 8);
  for (const st of V21_STATION_ENVIRONMENTS) {
    assert.ok(assetExistsOnDisk(st.primaryBackdropUrl), `Missing V16.4 station backdrop on disk: ${st.primaryBackdropUrl}`);
  }

  assert.equal(V21_MISSION_ASSET_PIPELINE.length, 45, 'Must map all 45 missions');
  const seenIds = new Set<string>();
  for (const m of V21_MISSION_ASSET_PIPELINE) {
    assert.equal(seenIds.has(m.missionId), false, `Duplicate missionId ${m.missionId}`);
    seenIds.add(m.missionId);
    assert.ok(assetExistsOnDisk(m.sourceAssetPath), `Missing V16.4 mission asset on disk for ${m.missionId}: ${m.sourceAssetPath}`);
  }

  // Verify H03_M01 explicitly renders the real 3-ring Imperial City map in Hue03MissionGames.tsx
  const h03GamesSrc = fs.readFileSync(
    path.join(ROOT, 'src/heritage/stations/HUE_03/components/Hue03MissionGames.tsx'),
    'utf8',
  );
  assert.ok(
    h03GamesSrc.includes('/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/ban-do-dai-noi-hue-05.jpg'),
    'H03_M01 must render the real 3-ring Imperial City map on screen',
  );
});

test('V21.0 §15, §16 & §28: Đại Nội mandatory walking flow (shops before Cửa Ngăn, ticket queue after) & 10-xu bicycle pricing', () => {
  const mgr = new TravelRouteManager();
  const h03 = mgr.getRouteToStation('HUE-03');
  assert.ok(
    h03.dropoffStopLabel.includes('trước Cửa Ngăn'),
    'HUE-03 vehicles must stop BEFORE Cửa Ngăn so students walk through shops & archway',
  );

  const opts = mgr.getTransportOptionsForRoute(h03, 50);
  const bike = opts.find((o) => o.mode === 'BICYCLE');
  const shuttle = opts.find((o) => o.mode === 'SCHOOL_SHUTTLE');
  assert.equal(bike?.pointCost, 10, 'Bicycle price must be unified at 10 xu');
  assert.equal(shuttle?.pointCost, 0, 'FPT School Shuttle must remain free (0 xu)');

  const tourHubSrc = fs.readFileSync(
    path.join(ROOT, 'src/heritage/stations/HUE_03/components/Hue03HeritageTourHub.tsx'),
    'utf8',
  );
  const idxVending = tourHubSrc.indexOf("id: '03F_VENDING'");
  const idxGate = tourHubSrc.indexOf("id: '03D_CUA_NGAN'");
  const idxTicket = tourHubSrc.indexOf("id: '03E_TICKET'");
  assert.ok(idxVending > 0 && idxGate > idxVending && idxTicket > idxGate, 'Vending/shops must precede Cửa Ngăn and ticket queue must follow Cửa Ngăn');
});
