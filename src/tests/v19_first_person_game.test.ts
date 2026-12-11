import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  clampSimulationDt,
  DEFAULT_PLAYER_RADIUS,
  findAimedInteractable,
  resolveCircleAabbCollision,
  sampleVehicleRoutePose,
  stepFirstPersonMotion,
} from '../game3d/physics';
import type { AabbCollider, WorldInteractableDef } from '../game3d/types';
import { HUE_FIRST_PERSON_ROUTE_WAYPOINTS } from '../game3d/FirstPersonVehicleTransit';

test('V19 Physics: clampSimulationDt caps frame spikes to prevent wall tunneling', () => {
  assert.equal(clampSimulationDt(-0.2), 0);
  assert.equal(clampSimulationDt(Number.NaN), 0);
  assert.equal(clampSimulationDt(0.016), 0.016);
  assert.equal(clampSimulationDt(1.5), 0.05);
});

test('V19 Physics: player strictly collides with walls, moat water, and world boundaries', () => {
  const bounds = { minX: -20, maxX: 20, minZ: -20, maxZ: 20 };
  const colliders: AabbCollider[] = [
    { id: 'wall_north', minX: -5, maxX: 5, minZ: -6, maxZ: -5, kind: 'WALL' },
    { id: 'moat_west', minX: -18, maxX: -6, minZ: -2, maxZ: 6, kind: 'WATER' },
  ];

  // Try walking straight into wall_north (yaw = 0 faces -Z)
  let pos = { x: 0, z: -4.2 };
  for (let i = 0; i < 40; i++) {
    const res = stepFirstPersonMotion(
      { x: pos.x, z: pos.z, radius: DEFAULT_PLAYER_RADIUS },
      { forward: 1, strafe: 0, sprint: true, yaw: 0, dt: 0.04 },
      colliders,
      bounds,
    );
    pos = { x: res.x, z: res.z };
  }
  assert.ok(pos.z >= -5 + DEFAULT_PLAYER_RADIUS - 0.005, `Expected player stopped before wall_north, got z=${pos.z}`);

  // Try walking straight into moat_west water
  const waterRes = resolveCircleAabbCollision(-6.2, 2, DEFAULT_PLAYER_RADIUS, colliders, bounds);
  assert.equal(waterRes.blockedBy, 'moat_west');
  assert.ok(waterRes.x >= -6 + DEFAULT_PLAYER_RADIUS - 0.005, `Expected pushed out of moat water, got x=${waterRes.x}`);

  // World boundary clamp
  const boundRes = resolveCircleAabbCollision(50, -50, DEFAULT_PLAYER_RADIUS, colliders, bounds);
  assert.equal(boundRes.blockedBy, 'WORLD_BOUNDARY');
  assert.ok(boundRes.x <= 20 - DEFAULT_PLAYER_RADIUS + 0.001);
  assert.ok(boundRes.z >= -20 + DEFAULT_PLAYER_RADIUS - 0.001);
});

test('V19 Targeting: findAimedInteractable returns single aimed target within range & view cone', () => {
  const items: WorldInteractableDef[] = [
    {
      id: 'front_booth',
      kind: 'SERVICE',
      label: 'Quầy vé Đại Nội',
      promptText: 'Mở Quầy vé',
      position: { x: 0, y: 1.4, z: -3.2 },
      interactionRadius: 4.5,
    },
    {
      id: 'behind_npc',
      kind: 'NPC',
      label: 'NPC phía sau',
      promptText: 'Trò chuyện',
      position: { x: 0, y: 1.4, z: 2.5 },
      interactionRadius: 4.5,
    },
    {
      id: 'far_mission',
      kind: 'MISSION',
      label: 'Nhiệm vụ ở xa',
      promptText: 'Bắt đầu',
      position: { x: 0, y: 1.4, z: -14 },
      interactionRadius: 4.0,
    },
  ];

  // Facing -Z (yaw = 0) at origin should aim strictly at front_booth
  const aimed = findAimedInteractable(0, 0, 0, items);
  assert.ok(aimed);
  assert.equal(aimed.item.id, 'front_booth');

  // Facing +Z (yaw = Math.PI) should aim at behind_npc instead
  const aimedBack = findAimedInteractable(0, 0, Math.PI, items);
  assert.ok(aimedBack);
  assert.equal(aimedBack.item.id, 'behind_npc');
});

test('V19 Transit: sampleVehicleRoutePose smoothly traverses Hue route from FPT School to Ngọ Môn', () => {
  const startPose = sampleVehicleRoutePose(HUE_FIRST_PERSON_ROUTE_WAYPOINTS, 0);
  const midBridgePose = sampleVehicleRoutePose(HUE_FIRST_PERSON_ROUTE_WAYPOINTS, 0.63);
  const endPose = sampleVehicleRoutePose(HUE_FIRST_PERSON_ROUTE_WAYPOINTS, 1);

  assert.equal(startPose.z, 0);
  assert.ok(Number.isFinite(startPose.yaw));
  assert.ok(midBridgePose.streetName.includes('Cầu Phú Xuân'), `Expected Cầu Phú Xuân around 63%, got ${midBridgePose.streetName}`);
  assert.equal(midBridgePose.isBridge, true);
  assert.ok(endPose.streetName.includes('Ngọ Môn'));
  assert.equal(endPose.z, -618);
});

test('V19 Assets: V19_MISSION_ASSET_MAPPING.json covers all 45 unique missions with verified disk files', () => {
  const rootDir = process.cwd();
  const mappingPath = path.join(rootDir, 'V19_MISSION_ASSET_MAPPING.json');
  assert.ok(fs.existsSync(mappingPath), 'V19_MISSION_ASSET_MAPPING.json must exist');

  const parsed = JSON.parse(fs.readFileSync(mappingPath, 'utf8')) as {
    totalMissions: number;
    missions: Array<{
      missionId: string;
      stationId: string;
      status: string;
      primaryAsset?: string;
      secondaryAssets?: string[];
      fallbackAsset?: string;
    }>;
  };

  assert.equal(parsed.totalMissions, 45);
  assert.equal(parsed.missions.length, 45);

  const uniqueIds = new Set(parsed.missions.map((m) => m.missionId));
  assert.equal(uniqueIds.size, 45, 'All 45 mission IDs must be unique');

  for (const m of parsed.missions) {
    const pathsToVerify = [
      ...(m.primaryAsset ? [m.primaryAsset] : []),
      ...(m.secondaryAssets || []),
      ...(m.fallbackAsset ? [m.fallbackAsset] : []),
    ];
    assert.ok(pathsToVerify.length >= 1, `Mission ${m.missionId} must reference at least 1 real file`);
    for (const rel of pathsToVerify) {
      assert.ok(!rel.includes('%25'), `Double-encoded URL detected in ${rel}`);
      const fullPath = path.join(rootDir, rel);
      assert.ok(fs.existsSync(fullPath), `Referenced asset missing on disk: ${rel}`);
      const stat = fs.statSync(fullPath);
      assert.ok(stat.size > 0, `Referenced asset is 0 bytes: ${rel}`);
    }
  }
});
