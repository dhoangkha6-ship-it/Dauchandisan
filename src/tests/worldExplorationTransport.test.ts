import assert from 'node:assert/strict';
import test from 'node:test';
import { UNVERIFIED_DISTANCE_TEXT } from '../features/maps/hue/HueGeoRegistry';
import {
  ALLOWED_THCS_TRANSPORT_MODES,
  CharacterController,
  CollisionManager,
  InteractionManager,
  MissionManager,
  NavigationManager,
  NPCController,
  ProgressManager,
  SceneManager,
  TransportManager,
  TravelRouteManager,
  vectorToDirection8,
  VehicleController,
  WORLD_SCENE_CATALOG,
  WorldMapManager,
} from '../world';

test('World Architecture: all 12 mandatory managers instantiate and coordinate 4-level hierarchy', () => {
  const worldMap = new WorldMapManager();
  const sceneMgr = new SceneManager('fpt_library');
  const collision = new CollisionManager();
  const nav = new NavigationManager(collision);
  const charCtrl = new CharacterController({ x: 690, y: 560 }, 'S', collision, nav);
  const npcCtrl = new NPCController(collision);
  const interact = new InteractionManager();
  const routeMgr = new TravelRouteManager();
  const vehicleCtrl = new VehicleController();
  const transportMgr = new TransportManager();
  const missionMgr = new MissionManager();
  const progressMgr = new ProgressManager();

  assert.ok(charCtrl && npcCtrl && interact && routeMgr && vehicleCtrl && transportMgr && missionMgr && progressMgr);
  assert.equal(worldMap.getLevelForScene('fpt_library'), 'LEVEL_4_INTERIOR');
  assert.equal(worldMap.getLevelForScene('fpt_lobby'), 'LEVEL_4_INTERIOR');
  assert.equal(worldMap.getLevelForScene('fpt_campus'), 'LEVEL_3_LOCATION');
  assert.equal(worldMap.getLevelForScene('dai_noi_forecourt'), 'LEVEL_3_LOCATION');
  assert.equal(worldMap.getHierarchyTrail('fpt_library').length, 4);
  assert.equal(sceneMgr.getCurrentSceneId(), 'fpt_library');
});

test('Collision & A* Pathfinding: glass walls, furniture, fences, and Dai Noi moat strictly block passage while doors and bridge allow walking', () => {
  const collision = new CollisionManager();
  const nav = new NavigationManager(collision);

  // Scene 03 — Library: glass partition upper/lower segments & INFORMATION desk are impassable; doorway is passable
  const lib = WORLD_SCENE_CATALOG.fpt_library;
  assert.equal(collision.isPointWalkable({ x: 1252, y: 310 }, lib), false, 'Upper glass wall must block');
  assert.equal(collision.isPointWalkable({ x: 1252, y: 690 }, lib), false, 'Lower glass wall must block');
  assert.equal(collision.isPointWalkable({ x: 1000, y: 680 }, lib), false, 'INFORMATION desk must block');
  assert.equal(collision.isPointWalkable({ x: 1252, y: 504 }, lib), true, 'Double glass doorway must be walkable');

  const libTransition = collision.findTransitionAtPoint({ x: 1265, y: 504 }, lib);
  assert.equal(libTransition?.targetSceneId, 'fpt_lobby');

  const pathInLib = nav.findPath({ x: 400, y: 500 }, { x: 1180, y: 504 }, lib);
  assert.ok(pathInLib.length > 0, 'A* must find path around reading tables to library glass door');

  // Scene 01 — Campus: flowerbeds & fences block; central school gate passes cleanly to pickup stop
  const campus = WORLD_SCENE_CATALOG.fpt_campus;
  assert.equal(collision.isPointWalkable({ x: 320, y: 420 }, campus), false, 'Left flowerbed must block');
  assert.equal(collision.isPointWalkable({ x: 350, y: 595 }, campus), false, 'Perimeter fence must block');
  assert.equal(collision.isPointWalkable({ x: 800, y: 595 }, campus), true, 'FPT school gate must be walkable');

  const pathToPickup = nav.findPath({ x: 800, y: 315 }, { x: 985, y: 718 }, campus);
  assert.ok(pathToPickup.length > 0, 'A* must route from entrance steps through gate to pickup stop');

  // Scene 04 — Dai Noi Forecourt: protective moat left & right strictly block; central carved stone bridge is walkable
  const daiNoi = WORLD_SCENE_CATALOG.dai_noi_forecourt;
  assert.equal(collision.isPointWalkable({ x: 420, y: 585 }, daiNoi), false, 'Left moat water must block');
  assert.equal(collision.isPointWalkable({ x: 1180, y: 585 }, daiNoi), false, 'Right moat water must block');
  assert.equal(collision.isPointWalkable({ x: 800, y: 585 }, daiNoi), true, 'Central stone bridge must be walkable');

  const pathAcrossBridge = nav.findPath({ x: 800, y: 716 }, { x: 865, y: 445 }, daiNoi);
  assert.ok(pathAcrossBridge.length > 0, 'A* must route from drop-off curb across stone bridge to Co Minh Khue');
  for (const wp of pathAcrossBridge) {
    assert.equal(collision.isPointWalkable(wp, daiNoi, 8), true, 'Every path waypoint must stay out of moat water');
  }
});

test('CharacterController & NPCController: 8-direction vectors, seating, and living autonomous NPC patrols', () => {
  assert.equal(vectorToDirection8(1, 0, 'S'), 'E');
  assert.equal(vectorToDirection8(1, 1, 'S'), 'SE');
  assert.equal(vectorToDirection8(0, -1, 'S'), 'N');
  assert.equal(vectorToDirection8(-1, -1, 'S'), 'NW');

  const collision = new CollisionManager();
  const nav = new NavigationManager(collision);
  const lib = WORLD_SCENE_CATALOG.fpt_library;
  const charCtrl = new CharacterController({ x: 520, y: 360 }, 'N', collision, nav);

  charCtrl.sitAtSeat('seat_reading_nook', { x: 520, y: 336 }, 'S');
  assert.equal(charCtrl.state.animState, 'SIT_READ');
  assert.equal(charCtrl.state.seatedAtId, 'seat_reading_nook');

  charCtrl.standUp(lib);
  assert.equal(charCtrl.state.seatedAtId, null);
  assert.equal(charCtrl.state.animState, 'IDLE');

  const npcCtrl = new NPCController(collision);
  npcCtrl.loadSceneNpcs(lib.npcs);
  assert.equal(npcCtrl.entities.length, lib.npcs.length);
  for (let i = 0; i < 40; i++) {
    npcCtrl.update(0.1, { x: 1150, y: 500 }, lib);
  }
  const patrolNpc = npcCtrl.entities.find((n) => n.id === 'lib_npc_browser_2');
  assert.ok(patrolNpc);
  assert.ok(
    Math.hypot(
      patrolNpc.position.x - patrolNpc.spawnPosition.x,
      patrolNpc.position.y - patrolNpc.spawnPosition.y,
    ) > 10,
    'Patrolling NPC should move autonomously around the library',
  );
});

test('TravelRouteManager: verified 7.5 km for HUE-03, strictly honest unverified text for other 7 stations, THCS-safe modes only', () => {
  const routes = new TravelRouteManager();

  // Only THCS student-safe modes (NO self-driving motorbike or car!)
  assert.deepEqual(ALLOWED_THCS_TRANSPORT_MODES, [
    'WALK',
    'SCHOOL_SHUTTLE',
    'BICYCLE',
    'BUS',
    'CYCLO',
    'ELECTRIC_CAR',
    'DRAGON_BOAT',
    'TAXI',
  ]);

  const daiNoiRoute = routes.getRouteToStation('HUE-03');
  assert.equal(daiNoiRoute.verifiedRoadDistanceKm, 7.5);
  assert.equal(daiNoiRoute.isDistanceVerified, true);
  assert.ok(daiNoiRoute.distanceLabel.includes('7.5'));

  const options = routes.getTransportOptionsForRoute(daiNoiRoute, 100);
  const walkOpt = options.find((o) => o.mode === 'WALK');
  const shuttleOpt = options.find((o) => o.mode === 'SCHOOL_SHUTTLE');
  assert.equal(walkOpt?.disabled, true, 'Walking 7.5 km must be disabled for THCS students');
  assert.equal(shuttleOpt?.disabled, false);
  assert.equal(shuttleOpt?.recommended, true);

  for (const stationId of ['HUE-01', 'HUE-04', 'HUE-06', 'HUE-07', 'HUE-08']) {
    const r = routes.getRouteToStation(stationId);
    assert.equal(r.verifiedRoadDistanceKm, null);
    assert.equal(r.isDistanceVerified, false);
    assert.equal(r.distanceLabel, UNVERIFIED_DISTANCE_TEXT);
  }
  assert.equal(routes.getRouteToStation('HUE-02').isDistanceVerified, true);
  assert.equal(routes.getRouteToStation('HUE-05').isDistanceVerified, true);
});

test('TransportManager & MissionManager: 15-step workflow enforces guarded Skip Long Road and blocks mission auto-open on arrival', () => {
  const routes = new TravelRouteManager();
  const transport = new TransportManager();
  const missions = new MissionManager();
  const daiNoiRoute = routes.getRouteToStation('HUE-03');

  const sess = transport.startJourney({
    route: daiNoiRoute,
    mode: 'SCHOOL_SHUTTLE',
    pointCost: 0,
    scaledDurationSec: 12,
  });
  assert.equal(sess.phase, 'STEP_02_SHOW_PICKUP_MARKER');

  // Cannot skip before boarding!
  const prematureSkip = transport.skipLongRoad();
  assert.equal(prematureSkip.allowed, false);
  assert.equal(transport.session?.phase, 'STEP_02_SHOW_PICKUP_MARKER');

  // Advance through boarding into Hue Street Transit (Step 9)
  transport.advancePhase('STEP_08_BOARDING');
  transport.advancePhase('STEP_09_STREET_TRANSIT');
  assert.equal(transport.session?.canSkipLongRoad, true);

  // Guarded Skip Long Road jumps STRICTLY to STEP_11_ARRIVE_DROPOFF (never into a mission!)
  const validSkip = transport.skipLongRoad();
  assert.equal(validSkip.allowed, true);
  assert.equal(validSkip.session?.phase, 'STEP_11_ARRIVE_DROPOFF');
  assert.equal(validSkip.session?.vehicle.passengerBoarded, true);

  // Mission separation: Arrival NEVER auto-opens a mission; requires explicit interaction with Guide/Gate
  assert.equal(missions.canAutoOpenOnArrival(), false);
  const guideItem = WORLD_SCENE_CATALOG.dai_noi_forecourt.interactables.find(
    (i) => i.id === 'npc_dainoi_guide',
  )!;
  assert.equal(
    missions.evaluateMissionTrigger({
      sceneId: 'dai_noi_forecourt',
      interactable: guideItem,
      explicitUserAction: false,
    }).allowed,
    false,
  );
  assert.equal(
    missions.evaluateMissionTrigger({
      sceneId: 'dai_noi_forecourt',
      interactable: guideItem,
      explicitUserAction: true,
    }).allowed,
    true,
  );
});

test('ProgressManager: reload-safe persistence preserves scene, coordinates, facing, passport, and active transport session', () => {
  const mgr = new ProgressManager();
  const uid = 'student-7a1-test';
  mgr.updatePosition(uid, 'fpt_campus', { x: 960, y: 715 }, 'S');
  mgr.markPassportIssued(uid);

  const routes = new TravelRouteManager();
  const transport = new TransportManager();
  const sess = transport.startJourney({
    route: routes.getRouteToStation('HUE-03'),
    mode: 'TAXI',
    pointCost: 15,
    scaledDurationSec: 10,
  });
  mgr.saveTransportSession(uid, sess, -15);

  const reloaded = mgr.load(uid);
  assert.equal(reloaded.currentSceneId, 'fpt_campus');
  assert.deepEqual(reloaded.playerPosition, { x: 960, y: 715 });
  assert.equal(reloaded.playerFacing, 'S');
  assert.equal(reloaded.passportIssued, true);
  assert.equal(reloaded.journeyPoints, 85);
  assert.equal(reloaded.activeTransport?.destinationStationId, 'HUE-03');
  assert.equal(reloaded.activeTransport?.mode, 'TAXI');
});
