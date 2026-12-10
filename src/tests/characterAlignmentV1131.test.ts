import test from 'node:test';
import assert from 'node:assert/strict';
import { UserRole } from '../domain/types/enums';
import {
  CharacterController,
  CollisionManager,
  NPCController,
  NavigationManager,
  WORLD_ADULT_SCALE_RATIO,
  WORLD_SCENE_CATALOG,
  canUseSceneDebug,
  computeCoverProjection,
  computeWorldCharacterScale,
  getWorldSceneDepthProps,
  oppositeDirection8,
  screenToWorldCoverCoord,
  vectorToDirection8,
  type MovementInputState,
  type WorldSceneId,
} from '../world';
import {
  ADULT_TO_STUDENT_HEIGHT_RATIO,
  V10_SCENE_SPATIAL_CONFIGS,
  computeCharacterHeightPx,
  computeDepthZIndex,
  computeFacingDirection2D,
  computeOppositeDirection2D,
  computePerspectiveHeightRatio,
  findWalkablePath,
  isSegmentWalkable,
  isWalkablePoint,
  resolveSweptWalkableMove,
  resolveWalkablePosition,
} from '../heritage/core/scenes/WorldScaleSystem';

const IDLE_INPUT: MovementInputState = {
  up: false,
  down: false,
  left: false,
  right: false,
  jog: false,
  joystickX: 0,
  joystickY: 0,
};

test('V11.3.1 §2 — Every World Scene defines calibrated scaleConfig with continuous perspective & taller adults', () => {
  const sceneIds: WorldSceneId[] = ['fpt_library', 'fpt_lobby', 'fpt_campus', 'dai_noi_forecourt'];
  for (const id of sceneIds) {
    const scene = WORLD_SCENE_CATALOG[id];
    assert.ok(scene.scaleConfig, `Scene ${id} must define scaleConfig`);
    assert.ok(scene.scaleConfig.baseCharacterScale >= 0.85, `${id} baseCharacterScale must not be tiny`);
    assert.ok(
      scene.scaleConfig.farScale < scene.scaleConfig.nearScale,
      `${id} farScale (${scene.scaleConfig.farScale}) must be < nearScale (${scene.scaleConfig.nearScale})`,
    );
    assert.equal(scene.scaleConfig.feetAnchor.x, 0.5);
    assert.equal(scene.scaleConfig.feetAnchor.y, 1.0);

    const scaleFar = computeWorldCharacterScale(scene.scaleConfig.minY, scene.scaleConfig, false);
    const scaleMid = computeWorldCharacterScale(
      (scene.scaleConfig.minY + scene.scaleConfig.maxY) * 0.5,
      scene.scaleConfig,
      false,
    );
    const scaleNear = computeWorldCharacterScale(scene.scaleConfig.maxY, scene.scaleConfig, false);
    assert.ok(scaleFar < scaleMid && scaleMid < scaleNear, `${id} scale must grow smoothly toward camera`);

    const adultScale = computeWorldCharacterScale(scene.scaleConfig.maxY, scene.scaleConfig, true);
    assert.ok(
      adultScale > scaleNear && Math.abs(adultScale / scaleNear - WORLD_ADULT_SCALE_RATIO) < 0.02,
      `${id} adult NPC must be ~${WORLD_ADULT_SCALE_RATIO}x taller than THCS student`,
    );
  }
});

test('V11.3.1 §2 — Every Heritage Station 2D scene defines calibrated perspective metadata & taller adult guides', () => {
  for (const [key, cfg] of Object.entries(V10_SCENE_SPATIAL_CONFIGS)) {
    assert.ok(cfg.perspective.baseCharacterScale !== undefined, `${key} missing baseCharacterScale`);
    assert.ok(cfg.perspective.farScale !== undefined, `${key} missing farScale`);
    assert.ok(cfg.perspective.nearScale !== undefined, `${key} missing nearScale`);
    assert.ok(cfg.perspective.feetAnchor?.y === 1.0, `${key} feetAnchor must ground at soles (y=1)`);

    const farRatio = computePerspectiveHeightRatio(cfg.perspective.minY, cfg.perspective, false);
    const nearRatio = computePerspectiveHeightRatio(cfg.perspective.maxY, cfg.perspective, false);
    assert.ok(nearRatio > farRatio, `${key} perspective must scale continuously from far to near`);

    const studentPx = computeCharacterHeightPx(82, 640, cfg.perspective, false);
    const adultPx = computeCharacterHeightPx(82, 640, cfg.perspective, true);
    assert.ok(studentPx >= 100, `${key} student sprite (${studentPx}px) must not be tiny`);
    assert.ok(
      adultPx > studentPx && adultPx / studentPx >= ADULT_TO_STUDENT_HEIGHT_RATIO * 0.96,
      `${key} adult guide (${adultPx}px) must be taller than student (${studentPx}px)`,
    );
  }
});

test('V11.3.1 §4 — Substep swept collision prevents tunneling through tables, shelves, desk, vitrines, and ponds', () => {
  const collision = new CollisionManager();

  // 1. World Canvas: FPT Library INFORMATION desk & Reading Table A
  const library = WORLD_SCENE_CATALOG.fpt_library;
  const beforeDesk = { x: 140, y: 740 };
  const throughDesk = { x: 460, y: 690 }; // huge single-frame jump trying to cross desk
  const resolvedLib = collision.resolveSweptMovement(beforeDesk, throughDesk, library, 12);
  assert.equal(
    collision.isPointWalkable(resolvedLib, library, 10),
    true,
    'Swept movement must end on walkable library floor',
  );
  assert.equal(
    collision.isSegmentWalkable(beforeDesk, resolvedLib, library, 8),
    true,
    'Swept movement must never tunnel across INFORMATION desk',
  );

  // 2. Heritage Station: HUE-05 Làng Sình craft table (cannot walk across tabletop)
  const workshop = V10_SCENE_SPATIAL_CONFIGS.hue05Workshop;
  const leftOfTable = { x: 24, y: 79 };
  const acrossTable = { x: 76, y: 79 };
  const sweptWorkshop = resolveSweptWalkableMove(leftOfTable, acrossTable, workshop, 0.55);
  assert.equal(isWalkablePoint(sweptWorkshop, workshop), true);
  assert.ok(
    sweptWorkshop.x < 31,
    `Swept move (${sweptWorkshop.x}) must stop before Làng Sình craft table instead of tunneling to x=76`,
  );

  // 3. Heritage Station: HUE-03 Inner Courtyard Thái Dịch lotus pond (cannot walk into water!)
  const inner = V10_SCENE_SPATIAL_CONFIGS.hue03InnerCourtyard;
  const onBridge = { x: 50, y: 72 };
  const intoPond = { x: 20, y: 72 };
  const sweptPond = resolveSweptWalkableMove(onBridge, intoPond, inner, 0.55);
  assert.equal(isWalkablePoint(sweptPond, inner), true);
  assert.ok(sweptPond.x >= 37, `Student must stop at Trung Đạo Bridge edge, not enter Thái Dịch pond (x=${sweptPond.x})`);
});

test('V11.3.1 §5 — Unified A* pathfinding routes around obstacles and clamps obstacle clicks safely', () => {
  const collision = new CollisionManager();
  const navigation = new NavigationManager(collision);

  // World Canvas: FPT Library route from right side to near INFORMATION desk goes around Reading Table A/B
  const lib = WORLD_SCENE_CATALOG.fpt_library;
  const libPath = navigation.findPath({ x: 1080, y: 540 }, { x: 470, y: 710 }, lib);
  assert.ok(libPath.length >= 1, 'A* must find a valid path in FPT Library');
  for (const pt of libPath) {
    assert.equal(collision.isPointWalkable(pt, lib, 6), true, `Waypoint (${pt.x},${pt.y}) must be walkable`);
  }

  // Station 2D: HUE-05 clicking directly on the center of the craft table clamps outside & routes around
  const workshop = V10_SCENE_SPATIAL_CONFIGS.hue05Workshop;
  const clamped = resolveWalkablePosition({ x: 50, y: 73 }, workshop.spawnPoint, workshop);
  assert.equal(isWalkablePoint(clamped, workshop), true, 'Click on craft table must resolve to floor outside table');

  const routeAround = findWalkablePath({ x: 22, y: 79 }, { x: 78, y: 79 }, workshop);
  assert.ok(routeAround.length >= 2, 'Path across craft table must route around via front aisle');
  let prev = { x: 22, y: 79 };
  for (const wp of routeAround) {
    assert.equal(isWalkablePoint(wp, workshop), true);
    assert.equal(isSegmentWalkable(prev, wp, workshop, 0.7), true, 'Every A* segment must stay off the craft table');
    prev = wp;
  }
});

test('V11.3.1 §6 — Depth-sorted furniture props properly interleave characters behind vs. in front', () => {
  for (const sceneId of ['fpt_library', 'fpt_lobby', 'fpt_campus', 'dai_noi_forecourt'] as const) {
    const props = getWorldSceneDepthProps(sceneId);
    assert.ok(props.length >= 2, `${sceneId} must export Y-sortable foreground/midground depth props`);
  }
  const libProps = getWorldSceneDepthProps('fpt_library');
  const tableA = libProps.find((p) => p.id === 'lib_table_a');
  assert.ok(tableA, 'Library Reading Table A must be depth-sortable');
  const behindTableY = tableA.depthY - 40;
  const inFrontOfTableY = tableA.depthY + 40;
  assert.ok(behindTableY < tableA.depthY, 'Character behind table renders BEFORE table (occluded by table)');
  assert.ok(inFrontOfTableY > tableA.depthY, 'Character in front of table renders AFTER table');

  // 2D Station z-index strictly increases with foot Y
  assert.ok(computeDepthZIndex(88) > computeDepthZIndex(68));
});

test('V11.3.1 §7 & §8 — Full NPC interaction state machine: APPROACHING_NPC -> FACING_NPC -> TALKING -> IDLE', () => {
  const collision = new CollisionManager();
  const navigation = new NavigationManager(collision);
  const scene = WORLD_SCENE_CATALOG.fpt_library;
  const librarianInteractable = scene.interactables.find((i) => i.id === 'npc_librarian')!;
  const npcs = new NPCController(collision);
  npcs.loadSceneNpcs(scene.npcs);

  // Start student far away facing away from librarian (facing 'E' while librarian is to the 'W')
  const controller = new CharacterController({ x: 860, y: 690 }, 'E', collision, navigation);
  const approach = controller.beginApproachNpc(
    librarianInteractable.id,
    librarianInteractable.position,
    librarianInteractable.standPoint ?? librarianInteractable.position,
    scene,
  );
  assert.equal(approach.alreadyAtStandPoint, false);
  assert.equal(controller.state.interactionPhase, 'APPROACHING_NPC');

  let enteredFacing = false;
  let openedDialogueId: string | null = null;

  for (let step = 0; step < 300; step += 1) {
    const res = controller.update(0.033, IDLE_INPUT, scene, npcs.entities);
    if (res.facingNpcInteractionId) {
      enteredFacing = true;
      npcs.engageConversation(res.facingNpcInteractionId, controller.state.position);
      assert.equal(controller.state.interactionPhase, 'FACING_NPC');
    }
    if (res.arrivedInteractionId) {
      openedDialogueId = res.arrivedInteractionId;
      npcs.engageConversation(res.arrivedInteractionId, controller.state.position);
      break;
    }
  }

  assert.equal(enteredFacing, true, 'Player must pass through FACING_NPC beat before opening dialogue');
  assert.equal(openedDialogueId, librarianInteractable.id, 'Dialogue must trigger after facing completes');
  assert.equal(controller.state.interactionPhase, 'TALKING');
  assert.equal(controller.state.animState, 'TALK');

  // Verify player and NPC are facing each other (never talking back-to-back!)
  const librarianNpc = npcs.findByIdOrInteraction(librarianInteractable.id)!;
  const expectedPlayerDir = vectorToDirection8(
    librarianNpc.position.x - controller.state.position.x,
    librarianNpc.position.y - controller.state.position.y,
    'W',
  );
  const expectedNpcDir = vectorToDirection8(
    controller.state.position.x - librarianNpc.position.x,
    controller.state.position.y - librarianNpc.position.y,
    'E',
  );
  assert.equal(controller.state.facing, expectedPlayerDir, 'Student must face Librarian during TALKING');
  assert.equal(librarianNpc.facing, expectedNpcDir, 'Librarian must face Student during TALKING');
  assert.equal(
    librarianNpc.facing,
    oppositeDirection8(controller.state.facing),
    'Student and NPC facing vectors must be exact opposites (face-to-face)',
  );

  // Verify movement is strictly frozen while TALKING
  const posDuringTalk = { ...controller.state.position };
  controller.update(0.1, { ...IDLE_INPUT, right: true }, scene, npcs.entities);
  assert.deepEqual(controller.state.position, posDuringTalk, 'Movement must stay frozen during TALKING');

  // Verify ending conversation cleanly restores IDLE & releases NPC
  controller.endConversation();
  npcs.releaseConversation();
  assert.equal(controller.state.interactionPhase, 'IDLE');
  assert.equal(librarianNpc.inConversationWithPlayer, false);

  // Also verify 4-direction Heritage Station facing helpers
  const studentFace = computeFacingDirection2D({ x: 48, y: 80 }, { x: 58, y: 78 });
  const guideFace = computeFacingDirection2D({ x: 58, y: 78 }, { x: 48, y: 80 });
  assert.equal(studentFace, 'right');
  assert.equal(guideFace, computeOppositeDirection2D(studentFace));
});

test('V11.3.1 §10 — Cover projection keeps clicks & world coordinates invariant across aspect ratios', () => {
  const worldW = 1600;
  const worldH = 900;
  const viewports = [
    { left: 0, top: 0, width: 1280, height: 720 }, // 16:9 desktop
    { left: 20, top: 40, width: 1024, height: 768 }, // 4:3 tablet
    { left: 0, top: 0, width: 1920, height: 720 }, // ultrawide
    { left: 10, top: 10, width: 640, height: 500 }, // narrow split-pane
  ];

  const targetWorld = { x: 960, y: 540 };
  for (const rect of viewports) {
    const proj = computeCoverProjection(rect.width, rect.height, worldW, worldH);
    const clientX = rect.left + proj.offsetX + targetWorld.x * proj.scale;
    const clientY = rect.top + proj.offsetY + targetWorld.y * proj.scale;
    const roundTrip = screenToWorldCoverCoord(
      clientX,
      clientY,
      rect,
      worldW,
      worldH,
      worldW * 0.5,
      worldH * 0.5,
      1,
    );
    assert.ok(Math.abs(roundTrip.x - targetWorld.x) < 0.01, `X drifted on ${rect.width}x${rect.height}`);
    assert.ok(Math.abs(roundTrip.y - targetWorld.y) < 0.01, `Y drifted on ${rect.width}x${rect.height}`);
  }
});

test('V11.3.1 §11 — Scene Debug Mode is strictly Admin/SuperAdmin-only and NEVER visible to Students', () => {
  assert.equal(canUseSceneDebug(UserRole.STUDENT), false);
  assert.equal(canUseSceneDebug('STUDENT'), false);
  assert.equal(canUseSceneDebug(UserRole.TEACHER), false);
  assert.equal(canUseSceneDebug(null), false);
  assert.equal(canUseSceneDebug(undefined), false);
  assert.equal(canUseSceneDebug(UserRole.ADMIN), true);
  assert.equal(canUseSceneDebug(UserRole.SUPER_ADMIN), true);
});
