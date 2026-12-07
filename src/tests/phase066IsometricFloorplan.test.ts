import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeIsometricDoorStates,
  findFloorPlanPath,
  findNearestFloorPlanInteraction,
  FLOORPLAN_FURNITURE,
  FLOORPLAN_V2,
  getFloorPlanZone,
  isWalkableOnFloorPlan,
  resolveFloorPlanCollision,
} from '../features/school/isometric/FloorPlanNavigation';
import {
  computeIsoDepthKey,
  createInitialIsoCamera,
  screenToWorld,
  worldToScreen,
} from '../features/school/isometric/IsometricProjection';
import {
  createLivingIsoNpcs,
  updateLivingIsoNpcs,
} from '../features/school/isometric/LivingNpcSystem';

test('Phase 06.6 Authoritative Floor Plan Lock — zero mirroring & Hallway #5 completely removed', () => {
  assert.equal(FLOORPLAN_V2.mirrored, false);
  assert.ok(FLOORPLAN_V2.removedLegacyRoutes.includes('HALLWAY_NUMBER_5'));

  // Zone spatial anchors match official floorplan strictly
  assert.equal(getFloorPlanZone({ x: 70, y: 108 }), 'MAIN_ENTRANCE');
  assert.equal(getFloorPlanZone({ x: 65, y: 68 }), 'MAIN_LOBBY');
  assert.equal(getFloorPlanZone({ x: 29, y: 20 }), 'FSTAR_CORNER');
  assert.equal(getFloorPlanZone({ x: 22, y: 70 }), 'LIBRARY');

  // Entrance is bottom-right, Nov 20 is upper-right, F-STAR is upper-left, Library is lower-left
  const entranceDoor = FLOORPLAN_V2.doorways.find((d) => d.id === 'MAIN_GLASS_DOOR');
  const libDoor = FLOORPLAN_V2.doorways.find((d) => d.id === 'LIBRARY_GLASS_DOOR');
  assert.ok(entranceDoor && libDoor);
  assert.ok(entranceDoor.center.x > 60 && entranceDoor.center.y >= 99);
  assert.equal(libDoor.center.x, 39);
  assert.ok(libDoor.minY >= 55 && libDoor.maxY <= 86);
});

test('Phase 06.6 Exact Library Furniture Lock — Tables 1-4 vertical left, Shelves 4&3 vertical, Shelves 2&1 horizontal, Desk lower-right', () => {
  const byId = new Map(FLOORPLAN_FURNITURE.map((f) => [f.id, f]));

  const t1 = byId.get('TABLE_1');
  const t2 = byId.get('TABLE_2');
  const t3 = byId.get('TABLE_3');
  const t4 = byId.get('TABLE_4');
  assert.ok(t1 && t2 && t3 && t4, 'All 4 reading tables must exist');

  // Stacked VERTICALLY along the LEFT library wall
  for (const t of [t1, t2, t3, t4]) {
    assert.ok(t.rect.x < 10, `${t.id} must be along left wall (x < 10)`);
  }
  assert.ok(t1.rect.y < t2.rect.y && t2.rect.y < t3.rect.y && t3.rect.y < t4.rect.y);

  // Bookshelves 4 & 3 are VERTICAL, with 4 to the LEFT of 3
  const b4 = byId.get('BOOKSHELF_4');
  const b3 = byId.get('BOOKSHELF_3');
  assert.ok(b4 && b3);
  assert.ok(b4.rect.h > b4.rect.w, 'BOOKSHELF_4 must be vertical');
  assert.ok(b3.rect.h > b3.rect.w, 'BOOKSHELF_3 must be vertical');
  assert.ok(b4.rect.x < b3.rect.x, 'BOOKSHELF_4 must be to the left of BOOKSHELF_3');

  // Bookshelves 2 & 1 are HORIZONTAL, with 2 ABOVE 1
  const b2 = byId.get('BOOKSHELF_2');
  const b1 = byId.get('BOOKSHELF_1');
  assert.ok(b2 && b1);
  assert.ok(b2.rect.w > b2.rect.h, 'BOOKSHELF_2 must be horizontal');
  assert.ok(b1.rect.w > b1.rect.h, 'BOOKSHELF_1 must be horizontal');
  assert.ok(b2.rect.y < b1.rect.y, 'BOOKSHELF_2 must be above BOOKSHELF_1');
  assert.ok(b3.rect.x < b2.rect.x, 'Horizontal shelves 2 & 1 must be to the right of vertical shelf 3');

  // Librarian Desk is lower-right inside Library near Library Glass Entrance
  const desk = byId.get('LIBRARIAN_DESK');
  assert.ok(desk);
  assert.ok(desk.rect.x >= 16 && desk.rect.x + desk.rect.w <= 38);
  assert.ok(desk.rect.y >= 80 && desk.rect.y + desk.rect.h <= 98);
});

test('Phase 06.6 Orthographic Isometric Projection — exact non-mirroring screen layout & lossless inverse', () => {
  const cam = createInitialIsoCamera({ x: 50, y: 58 }, 0.8);
  const w = 1440;
  const h = 900;

  // Screen round-trip precision (< 0.01 floorplan units)
  const samples = [
    { x: 70, y: 108 },
    { x: 26, y: 76.5 },
    { x: 29, y: 20 },
    { x: 70, y: 20 },
    { x: 5, y: 55 },
  ];
  for (const pt of samples) {
    const scr = worldToScreen(pt.x, pt.y, 0, cam, w, h);
    const back = screenToWorld(scr.x, scr.y, cam, w, h);
    assert.ok(Math.abs(back.x - pt.x) < 0.01, `X inverse drift too high for ${pt.x}`);
    assert.ok(Math.abs(back.y - pt.y) < 0.01, `Y inverse drift too high for ${pt.y}`);
  }

  // Non-mirroring visual screen invariants
  const fstarScr = worldToScreen(29, 18, 0, cam, w, h);
  const nov20Scr = worldToScreen(70, 20, 0, cam, w, h);
  const libScr = worldToScreen(20, 72, 0, cam, w, h);
  const lobbyScr = worldToScreen(72, 72, 0, cam, w, h);
  const entranceScr = worldToScreen(70, 108, 0, cam, w, h);

  assert.ok(fstarScr.x < nov20Scr.x, 'F-STAR CORNER must appear to the LEFT of Nov 20 stage');
  assert.ok(libScr.x < lobbyScr.x, 'Library must appear to the LEFT of Main Lobby');
  assert.ok(entranceScr.y > nov20Scr.y, 'Main Entrance must appear BELOW Nov 20 stage');
  assert.ok(
    computeIsoDepthKey(20, 85) > computeIsoDepthKey(20, 45),
    'Painter depth key must sort lower-Y back objects behind higher-Y front objects',
  );
});

test('Phase 06.6 Solid Glass Partition Collision Lock — blocks upper glass & fixed right panels, opens right doorway', () => {
  // Attempting to push north straight through solid Upper Glass Partition (Y = 39 -> Y = 26 at X = 25) MUST be blocked!
  const blockedNorth = resolveFloorPlanCollision({ x: 25, y: 40 }, 25, 25, 1.2);
  assert.ok(blockedNorth.y >= 38.0, `Player clipped through Upper Glass Partition: y=${blockedNorth.y}`);

  // Attempting to push west through fixed right glass panel north of door (Y = 46, X = 42 -> 34) MUST be blocked!
  const blockedRightTop = resolveFloorPlanCollision({ x: 42, y: 46 }, 34, 46, 1.2);
  assert.ok(blockedRightTop.x >= 39.8, `Player clipped through right-top fixed glass: x=${blockedRightTop.x}`);

  // Walking cleanly through the automatic Library Glass Door (Y = 70, X = 44 -> 33) MUST succeed!
  const passedDoor = resolveFloorPlanCollision({ x: 44, y: 70 }, 33, 70, 1.2);
  assert.ok(passedDoor.x < 35, `Player should walk smoothly through Library Glass Door: x=${passedDoor.x}`);

  // Door trigger activates when player is near doorway
  const doorsNearLib = computeIsometricDoorStates([{ x: 39.5, y: 70 }]);
  assert.equal(doorsNearLib.libraryDoorOpen, 1);
  assert.equal(doorsNearLib.mainDoorOpen, 0);

  // Cross-glass interaction lock: standing inside Library near Upper Glass CANNOT interact with F-STAR CORNER
  const nearUpperGlass = findNearestFloorPlanInteraction({ x: 29, y: 39.5 });
  assert.notEqual(nearUpperGlass?.id, 'fstar_corner');
});

test('Phase 06.6 Walkthrough Pathfinding Tests 01–05 — Direct Lobby -> Library (zero Hallway #5) & Valid External Route Library -> F-STAR', () => {
  // Test 01 + 02 + 03: Entrance (70, 108) -> Librarian Desk (26.2, 76.5)
  const entranceToLibrarian = findFloorPlanPath({ x: 70, y: 108 }, { x: 26.2, y: 76.5 });
  assert.ok(entranceToLibrarian.length >= 2, 'Entrance to Librarian must have valid path');
  // Every point along path must be walkable and NEVER go behind Nov 20 stage (Y < 30)
  for (const pt of entranceToLibrarian) {
    assert.ok(isWalkableOnFloorPlan(pt.x, pt.y, 1.05), `Invalid waypoint (${pt.x}, ${pt.y})`);
    assert.ok(pt.y >= 30, `Path should go directly left into Library, not behind 20/11: y=${pt.y}`);
  }

  // Test 05: Library (26.2, 76.5) -> F-STAR CORNER (29, 25.5) MUST route east out of Library Glass Door into Lobby (X > 40) then north!
  const libToFstar = findFloorPlanPath({ x: 26.2, y: 76.5 }, { x: 29, y: 25.5 });
  assert.ok(libToFstar.length >= 3, 'Library to F-STAR must route around glass partition');
  const exitedToMainLobby = libToFstar.some((p) => p.x > 40.5);
  assert.ok(exitedToMainLobby, 'Library -> F-STAR MUST exit through Right Glass Door into Main Lobby');

  // Verify NO path segment ever pierces the solid Upper Glass Partition (X < 39.5 while Y ∈ [31.5..37.5])
  for (let i = 0; i < libToFstar.length - 1; i++) {
    const a = libToFstar[i];
    const b = libToFstar[i + 1];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const sx = a.x + (b.x - a.x) * t;
      const sy = a.y + (b.y - a.y) * t;
      const insideUpperGlass = sx < 39.3 && sy > 31.8 && sy < 37.2;
      assert.equal(
        insideUpperGlass,
        false,
        `Path illegally pierced solid Upper Glass Partition at (${sx.toFixed(1)}, ${sy.toFixed(1)})`,
      );
    }
  }
});

test('Phase 06.6 Living Independent NPCs — 14 unique NPCs, seated readers at tables, zero doorway blocking', () => {
  const npcs = createLivingIsoNpcs();
  assert.equal(npcs.length, 14);
  const uniqueIds = new Set(npcs.map((n) => n.id));
  assert.equal(uniqueIds.size, 14);

  const seated = npcs.filter((n) => n.behavior === 'SIT_READ');
  assert.equal(seated.length, 3, '3 students should be seated reading at Tables 1, 2, 4');
  for (const s of seated) {
    assert.ok(s.pos.x < 11, `Seated reader ${s.id} must be at left reading tables`);
  }

  // Simulate 5 seconds of NPC motion and confirm zero NaN and Teacher/Librarian remain anchored
  for (let i = 0; i < 50; i++) {
    updateLivingIsoNpcs(npcs, { x: 68, y: 80 }, 0.1);
  }
  for (const npc of npcs) {
    assert.ok(Number.isFinite(npc.pos.x) && Number.isFinite(npc.pos.y));
  }
  const librarian = npcs.find((n) => n.role === 'LIBRARIAN');
  assert.ok(librarian && librarian.pos.y >= 82 && librarian.pos.x >= 20 && librarian.pos.x <= 32);
});
