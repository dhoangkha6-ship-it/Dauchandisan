import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Armchair,
  Compass,
  Hand,
  Image as ImageIcon,
  Maximize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CharacterConfigModel } from '../../features/character/types/character.types';
import { useSessionStore } from '../../stores/sessionStore';
import { getSceneCameraPreset } from '../CameraController';
import {
  CharacterController,
  computeWorldCharacterScale,
  type MovementInputState,
} from '../CharacterController';
import { CollisionManager } from '../CollisionManager';
import { InteractionManager } from '../InteractionManager';
import { NavigationManager } from '../NavigationManager';
import { NPCController } from '../NPCController';
import { ProgressManager } from '../ProgressManager';
import {
  drawUnifiedAvatar2D,
  resolveUnifiedAvatarProfile,
} from '../render/AvatarRenderer';
import { drawCharacter2D } from '../render/drawCharacter2D';
import { drawVehicle2D } from '../render/drawVehicle2D';
import {
  drawWorldSceneBackground,
  drawWorldSceneDepthProp,
  drawWorldSceneForeground,
  getWorldSceneDepthProps,
} from '../render/drawWorldScenes';
import {
  canUseSceneDebug,
  computeCoverProjection,
  loadSceneDebugOverride,
  screenToWorldCoverCoord,
} from '../SceneDebugManager';
import { SceneManager } from '../SceneManager';
import { getSceneModePolicy, type SceneMode } from '../SceneMode';
import {
  TRANSPORT_PHASE_LABELS,
  TransportManager,
  isTravelSessionCompleted,
  markTravelSessionCompleted,
} from '../TransportManager';
import type {
  ActiveTransportSession,
  Direction8,
  SceneDebugOverride,
  SceneInteractable,
  Vec2,
  WorldSceneId,
} from '../types';
import {
  SceneDebugControlPanel,
  drawWorldSceneDebugOverlay,
} from './SceneDebugOverlay';
import { VirtualJoystick } from './VirtualJoystick';

export interface IsometricWorldViewportProps {
  userId: string;
  sceneId: WorldSceneId;
  spawnId?: string;
  initialPosition?: Vec2 | null;
  initialFacing?: Direction8 | null;
  playerConfig: CharacterConfigModel;
  transportSession?: ActiveTransportSession | null;
  sceneMode?: SceneMode;
  controlsDisabled?: boolean;
  highlightInteractableIds?: readonly string[];
  onSceneTransition: (targetSceneId: WorldSceneId, targetSpawnId?: string) => void;
  onInteract: (interactable: SceneInteractable) => void;
  onTransportPhaseUpdate?: (nextSession: ActiveTransportSession) => void;
  onBeginStreetTransit?: (session: ActiveTransportSession) => void;
  onDropoffCompleted?: (session: ActiveTransportSession) => void;
  onPlayerPositionPersist?: (sceneId: WorldSceneId, pos: Vec2, facing: Direction8) => void;
}

/**
 * IsometricWorldViewport (V11.3.1 Upgraded)
 * Full-bleed 16:9 60 FPS HTML5 Canvas 2D RPG Engine featuring:
 * - Resize-invariant object-cover coordinate projection
 * - Per-scene calibrated THCS character proportions & continuous perspective scaling
 * - Substep swept collision & A* pathfinding
 * - True Y-sorted furniture/props + characters
 * - Strict NPC interaction state machine (APPROACHING_NPC -> FACING_NPC -> TALKING -> IDLE)
 * - Admin-only Scene Debug overlay (never shown to students)
 */
export function IsometricWorldViewport({
  userId,
  sceneId,
  spawnId,
  initialPosition,
  initialFacing,
  playerConfig,
  transportSession = null,
  sceneMode = 'WORLD_EXPLORE',
  controlsDisabled = false,
  highlightInteractableIds = [],
  onSceneTransition,
  onInteract,
  onTransportPhaseUpdate,
  onBeginStreetTransit,
  onDropoffCompleted,
  onPlayerPositionPersist,
}: IsometricWorldViewportProps) {
  const sessionRole = useSessionStore((s) => s.role);
  const allowSceneDebug = canUseSceneDebug(sessionRole);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportSizeRef = useRef<{ cssW: number; cssH: number; dpr: number }>({
    cssW: 1600,
    cssH: 900,
    dpr: 1,
  });
  const sceneMgrRef = useRef(new SceneManager(sceneId));
  const collisionRef = useRef(new CollisionManager());
  const navRef = useRef(new NavigationManager(collisionRef.current));
  const interactionRef = useRef(new InteractionManager());
  const npcCtrlRef = useRef(new NPCController(collisionRef.current));
  const progressMgrRef = useRef(new ProgressManager());
  const transportMgrRef = useRef(new TransportManager());

  const initialScene = sceneMgrRef.current.getSceneDefinition(sceneId);
  const defaultSpawn = initialScene.spawnPoints[spawnId ?? initialScene.defaultSpawnId] ?? {
    id: 'default',
    position: { x: 800, y: 550 },
    facing: 'S' as Direction8,
  };

  const charCtrlRef = useRef(
    new CharacterController(
      initialPosition ?? defaultSpawn.position,
      initialFacing ?? defaultSpawn.facing,
      collisionRef.current,
      navRef.current,
      sceneId,
    ),
  );

  const inputRef = useRef<MovementInputState>({
    up: false,
    down: false,
    left: false,
    right: false,
    jog: false,
    joystickX: 0,
    joystickY: 0,
  });

  const clickRippleRef = useRef<{ x: number; y: number; startedAt: number } | null>(null);
  const transitionCooldownRef = useRef<number>(0);
  const lastPersistAtRef = useRef<number>(0);
  const stepHoldTimerRef = useRef<number>(0);
  const bannerTimerRef = useRef<number | null>(null);
  const initializedPickupSessionRef = useRef<string | null>(null);
  const initializedArrivalSessionRef = useRef<string | null>(null);
  const completedDropoffSessionRef = useRef<string | null>(null);

  const [nearbyItem, setNearbyItem] = useState<SceneInteractable | null>(null);
  const [zoomDisplay, setZoomDisplay] = useState<number>(
    () => getSceneCameraPreset(sceneId).exploreZoom,
  );
  const [isSeated, setIsSeated] = useState<boolean>(false);
  const [activeTransportBanner, setActiveTransportBanner] = useState<string | null>(null);
  const [debugEnabled, setDebugEnabled] = useState<boolean>(false);
  const [debugOverride, setDebugOverride] = useState<SceneDebugOverride | null>(() =>
    loadSceneDebugOverride(sceneId),
  );

  const debugEnabledRef = useRef(debugEnabled);
  debugEnabledRef.current = allowSceneDebug && debugEnabled;
  const debugOverrideRef = useRef(debugOverride);
  debugOverrideRef.current = debugOverride;

  const callbacksRef = useRef({
    onSceneTransition,
    onInteract,
    onTransportPhaseUpdate,
    onBeginStreetTransit,
    onDropoffCompleted,
    onPlayerPositionPersist,
  });
  callbacksRef.current = {
    onSceneTransition,
    onInteract,
    onTransportPhaseUpdate,
    onBeginStreetTransit,
    onDropoffCompleted,
    onPlayerPositionPersist,
  };

  const sceneModeRef = useRef<SceneMode>(sceneMode);
  sceneModeRef.current = sceneMode;

  const controlsDisabledRef = useRef(controlsDisabled);
  const prevControlsDisabledRef = useRef(controlsDisabled);
  controlsDisabledRef.current = controlsDisabled || !getSceneModePolicy(sceneMode).worldInputEnabled;

  // Release NPC & player TALKING conversation lock as soon as external dialogue modal closes
  useEffect(() => {
    const locked = controlsDisabled || !getSceneModePolicy(sceneMode).worldInputEnabled;
    if (prevControlsDisabledRef.current && !locked) {
      charCtrlRef.current.endConversation();
      npcCtrlRef.current.releaseConversation();
    }
    prevControlsDisabledRef.current = locked;
  }, [controlsDisabled, sceneMode]);

  const highlightIdsRef = useRef(highlightInteractableIds);
  highlightIdsRef.current = highlightInteractableIds;

  // Clean up any pending transport banner timer on unmount
  useEffect(() => {
    return () => {
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = null;
      }
    };
  }, []);

  // Load scene, spawn, human-scale CameraController preset, NPCs & saved debug overrides
  useEffect(() => {
    const { scene, spawn } = sceneMgrRef.current.transitionTo(sceneId, spawnId);
    const startPos =
      initialPosition &&
      collisionRef.current.isPointWalkable(initialPosition, scene, 2)
        ? initialPosition
        : spawn.position;
    charCtrlRef.current.teleportToSpawn(startPos, initialFacing ?? spawn.facing, scene);
    const camState = charCtrlRef.current.configureForScene(scene, 'EXPLORE');
    setZoomDisplay(Number(camState.targetZoom.toFixed(2)));
    npcCtrlRef.current.loadSceneNpcs(scene.npcs);
    setDebugOverride(loadSceneDebugOverride(sceneId));
    transitionCooldownRef.current = performance.now() + 900;
    setIsSeated(false);
    setNearbyItem(null);
  }, [sceneId, spawnId]);

  // Sync external transport session into TransportManager strictly ONCE per sessionId/stage
  // so subsequent phase updates or StrictMode re-runs NEVER replay STEP_11 arrival!
  useEffect(() => {
    if (!transportSession || isTravelSessionCompleted(transportSession.sessionId)) {
      if (!transportSession) {
        transportMgrRef.current.clearSession();
        setActiveTransportBanner(null);
      }
      return;
    }

    const currentLocal = transportMgrRef.current.session;
    const isSameRunningSession =
      currentLocal !== null && currentLocal.sessionId === transportSession.sessionId;
    const scene = sceneMgrRef.current.getCurrentScene();

    if (
      (transportSession.phase === 'STEP_02_SHOW_PICKUP_MARKER' ||
        transportSession.phase === 'STEP_03_WALK_TO_PICKUP') &&
      scene.vehicleLane
    ) {
      if (initializedPickupSessionRef.current === transportSession.sessionId) {
        return;
      }
      initializedPickupSessionRef.current = transportSession.sessionId;
      transportMgrRef.current.restoreSession(transportSession);
      stepHoldTimerRef.current = 0;
      transportMgrRef.current.advancePhase('STEP_03_WALK_TO_PICKUP');
      charCtrlRef.current.setPathTarget(scene.vehicleLane.doorStandPoint, scene);
      setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_03_WALK_TO_PICKUP);
      return;
    }

    if (
      (transportSession.phase === 'STEP_11_ARRIVE_DROPOFF' ||
        transportSession.phase === 'STEP_12_DROPOFF_DOOR_OPEN' ||
        transportSession.phase === 'STEP_13_ALIGHTING') &&
      scene.vehicleLane
    ) {
      if (
        initializedArrivalSessionRef.current === transportSession.sessionId ||
        completedDropoffSessionRef.current === transportSession.sessionId
      ) {
        return;
      }
      initializedArrivalSessionRef.current = transportSession.sessionId;
      transportMgrRef.current.restoreSession({
        ...transportSession,
        phase: 'STEP_11_ARRIVE_DROPOFF',
      });
      stepHoldTimerRef.current = 0;
      charCtrlRef.current.setAnimationState('RIDE_VEHICLE');
      if (transportMgrRef.current.session) {
        transportMgrRef.current.session.vehicle.x = scene.vehicleLane.entryX;
        transportMgrRef.current.session.vehicle.y = scene.vehicleLane.roadY;
        transportMgrRef.current.session.vehicle.doorOpenProgress = 0;
        transportMgrRef.current.session.vehicle.passengerBoarded = true;
      }
      setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_11_ARRIVE_DROPOFF);
      return;
    }

    if (!isSameRunningSession) {
      transportMgrRef.current.restoreSession(transportSession);
      setActiveTransportBanner(TRANSPORT_PHASE_LABELS[transportSession.phase]);
    }
  }, [transportSession?.sessionId, transportSession?.phase]);

  // Execute final interaction AFTER approaching & facing completes
  const openResolvedInteraction = useCallback(
    (item: SceneInteractable) => {
      if (item.kind === 'SEAT' && item.seatAnchor) {
        charCtrlRef.current.sitAtSeat(item.id, item.seatAnchor, item.seatFacing ?? 'S');
        setIsSeated(true);
        return;
      }
      if (item.kind === 'DOOR' && item.targetSceneId) {
        callbacksRef.current.onSceneTransition(item.targetSceneId, item.targetSpawnId);
        return;
      }
      if (item.kind === 'NPC') {
        const npcEntity = npcCtrlRef.current.engageConversation(
          item.id,
          charCtrlRef.current.state.position,
        );
        charCtrlRef.current.lockConversation(
          item.id,
          npcEntity?.position ?? item.position,
        );
      } else if (item.kind === 'OBJECT') {
        charCtrlRef.current.setAnimationState('INSPECT_ARTIFACT', 1.0);
      }
      progressMgrRef.current.recordInteraction(userId, item.id);
      callbacksRef.current.onInteract(item);
    },
    [userId],
  );

  // Entry point for NPC or Object interaction: enforces APPROACHING_NPC -> FACING_NPC -> TALKING
  const initiateInteract = useCallback(
    (item: SceneInteractable) => {
      const scene = sceneMgrRef.current.getCurrentScene();
      if (item.kind === 'NPC') {
        const npcEntity = npcCtrlRef.current.findByIdOrInteraction(item.id);
        const npcPos = npcEntity?.position ?? item.position;
        const standPt = item.standPoint ?? {
          x: npcPos.x,
          y: npcPos.y + 44,
        };
        const { alreadyAtStandPoint } = charCtrlRef.current.beginApproachNpc(
          item.id,
          npcPos,
          standPt,
          scene,
        );
        if (alreadyAtStandPoint) {
          npcCtrlRef.current.engageConversation(
            item.id,
            charCtrlRef.current.state.position,
          );
        }
        return;
      }
      openResolvedInteraction(item);
    },
    [openResolvedInteraction],
  );

  // Keyboard listeners: 8-direction WASD / Arrows + Shift Jog + E Interact
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (controlsDisabledRef.current) return;

      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') {
        inputRef.current.up = true;
        e.preventDefault();
      } else if (k === 's' || e.key === 'ArrowDown') {
        inputRef.current.down = true;
        e.preventDefault();
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        inputRef.current.left = true;
        e.preventDefault();
      } else if (k === 'd' || e.key === 'ArrowRight') {
        inputRef.current.right = true;
        e.preventDefault();
      } else if (e.key === 'Shift') {
        inputRef.current.jog = true;
      } else if (k === 'e') {
        const scene = sceneMgrRef.current.getCurrentScene();
        const found = interactionRef.current.findNearestInteractable(
          charCtrlRef.current.state.position,
          scene,
        );
        if (found) {
          e.preventDefault();
          initiateInteract(found.item);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') inputRef.current.up = false;
      else if (k === 's' || e.key === 'ArrowDown') inputRef.current.down = false;
      else if (k === 'a' || e.key === 'ArrowLeft') inputRef.current.left = false;
      else if (k === 'd' || e.key === 'ArrowRight') inputRef.current.right = false;
      else if (e.key === 'Shift') inputRef.current.jog = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [initiateInteract]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (controlsDisabledRef.current) return;
    if (charCtrlRef.current.state.interactionPhase === 'TALKING') return;

    const activeSess = transportMgrRef.current.session;
    if (
      activeSess &&
      activeSess.phase !== 'IDLE' &&
      activeSess.phase !== 'STEP_14_RESTORE_CONTROL' &&
      activeSess.phase !== 'STEP_15_WALK_TO_ENTRANCE'
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scene = sceneMgrRef.current.getCurrentScene();
    const cam = charCtrlRef.current.camera;

    // Exact resize-proof object-cover inverse projection (V11.3.1 §3)
    const { x: worldX, y: worldY } = screenToWorldCoverCoord(
      e.clientX,
      e.clientY,
      rect,
      scene.worldWidth,
      scene.worldHeight,
      cam.x,
      cam.y,
      cam.zoom,
    );

    // Hit-test NPCs (larger vertical hit area covering full body above feet anchor)
    const clickedNpcInteractable = scene.interactables.find((item) => {
      if (item.kind !== 'NPC') return false;
      const npcEntity = npcCtrlRef.current.findByIdOrInteraction(item.id);
      const pos = npcEntity?.position ?? item.position;
      return (
        Math.abs(worldX - pos.x) <= 44 &&
        worldY >= pos.y - 165 &&
        worldY <= pos.y + 24
      );
    });

    const clickedItem =
      clickedNpcInteractable ??
      scene.interactables.find(
        (item) => Math.hypot(worldX - item.position.x, worldY - item.position.y) <= 62,
      );

    if (clickedItem) {
      if (clickedItem.kind === 'NPC') {
        initiateInteract(clickedItem);
        const stand = clickedItem.standPoint ?? clickedItem.position;
        clickRippleRef.current = { x: stand.x, y: stand.y, startedAt: performance.now() };
        return;
      }
      const distNow = Math.hypot(
        charCtrlRef.current.state.position.x - clickedItem.position.x,
        charCtrlRef.current.state.position.y - clickedItem.position.y,
      );
      if (distNow <= clickedItem.interactRadius) {
        openResolvedInteraction(clickedItem);
        return;
      }
      const targetPt = clickedItem.standPoint ?? clickedItem.position;
      charCtrlRef.current.setPathTarget(targetPt, scene, clickedItem.id, {
        targetPos: clickedItem.position,
        isNpc: false,
      });
      clickRippleRef.current = { x: targetPt.x, y: targetPt.y, startedAt: performance.now() };
      return;
    }

    const validGoal = collisionRef.current.findNearestWalkablePoint(
      { x: worldX, y: worldY },
      scene,
      charCtrlRef.current.state.position,
    );
    charCtrlRef.current.setPathTarget(validGoal, scene, null);
    clickRippleRef.current = { x: validGoal.x, y: validGoal.y, startedAt: performance.now() };
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    const next = charCtrlRef.current.setZoom(charCtrlRef.current.camera.targetZoom + delta);
    setZoomDisplay(next);
  };

  // Sync HiDPI backing resolution with container size (capped at 2x DPR for crispness + laptop performance)
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const syncBackingSize = () => {
      const rect = container.getBoundingClientRect();
      const cssW = Math.max(320, Math.round(rect.width));
      const cssH = Math.max(200, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      viewportSizeRef.current = { cssW, cssH, dpr };
    };

    syncBackingSize();
    const ro = new ResizeObserver(syncBackingSize);
    ro.observe(container);
    window.addEventListener('resize', syncBackingSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncBackingSize);
    };
  }, []);

  // Main 60 FPS Simulation & 10-Layer HiDPI Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resolve unified student avatar profile once per playerConfig update
    const playerAvatarProfile = resolveUnifiedAvatarProfile(playerConfig);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const timeSec = now * 0.001;

      const scene = sceneMgrRef.current.getCurrentScene();
      const charCtrl = charCtrlRef.current;
      const npcCtrl = npcCtrlRef.current;
      const tMgr = transportMgrRef.current;
      const sess = tMgr.session;

      const isScriptedTransport =
        sess !== null &&
        sess.phase !== 'IDLE' &&
        sess.phase !== 'STEP_14_RESTORE_CONTROL' &&
        sess.phase !== 'STEP_15_WALK_TO_ENTRANCE';

      // 1. Advance active Pickup / Drop-Off 15-step state machine inside scene
      if (sess && scene.vehicleLane) {
        const lane = scene.vehicleLane;
        const veh = sess.vehicle;

        switch (sess.phase) {
          case 'STEP_03_WALK_TO_PICKUP': {
            const dStop = Math.hypot(
              charCtrl.state.position.x - lane.doorStandPoint.x,
              charCtrl.state.position.y - lane.doorStandPoint.y,
            );
            if (dStop <= 26 || charCtrl.state.pathQueue.length === 0) {
              charCtrl.clearPath();
              charCtrl.state.facing = 'S';
              veh.x = lane.entryX;
              veh.y = lane.roadY;
              tMgr.advancePhase('STEP_04_VEHICLE_APPROACH');
              setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_04_VEHICLE_APPROACH);
              callbacksRef.current.onTransportPhaseUpdate?.({ ...sess });
            }
            break;
          }

          case 'STEP_04_VEHICLE_APPROACH': {
            const halted = tMgr.vehicles.driveTowardX(veh, lane.stopX, 340, dt);
            if (halted) {
              tMgr.advancePhase('STEP_05_VEHICLE_STOP');
              stepHoldTimerRef.current = 0.45;
              setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_05_VEHICLE_STOP);
              callbacksRef.current.onTransportPhaseUpdate?.({ ...sess });
            }
            break;
          }

          case 'STEP_05_VEHICLE_STOP': {
            stepHoldTimerRef.current -= dt;
            if (stepHoldTimerRef.current <= 0) {
              tMgr.advancePhase('STEP_06_DOOR_OPEN');
              setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_06_DOOR_OPEN);
              callbacksRef.current.onTransportPhaseUpdate?.({ ...sess });
            }
            break;
          }

          case 'STEP_06_DOOR_OPEN': {
            const opened = tMgr.vehicles.animateDoor(veh, true, dt);
            if (opened) {
              tMgr.advancePhase('STEP_07_WALK_TO_DOOR');
              charCtrl.setAnimationState('BOARD_VEHICLE', 0.9);
              charCtrl.state.pathQueue = [{ x: lane.stopX, y: lane.curbY + 14 }];
              setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_07_WALK_TO_DOOR);
              callbacksRef.current.onTransportPhaseUpdate?.({ ...sess });
            }
            break;
          }

          case 'STEP_07_WALK_TO_DOOR': {
            if (charCtrl.state.pathQueue.length === 0) {
              tMgr.advancePhase('STEP_08_BOARDING');
              veh.passengerBoarded = true;
              charCtrl.setAnimationState('RIDE_VEHICLE');
              stepHoldTimerRef.current = 0.65;
              setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_08_BOARDING);
              callbacksRef.current.onTransportPhaseUpdate?.({ ...sess });
            }
            break;
          }

          case 'STEP_08_BOARDING': {
            tMgr.vehicles.animateDoor(veh, false, dt);
            tMgr.vehicles.driveTowardX(veh, lane.exitX, 360, dt);
            stepHoldTimerRef.current -= dt;
            if (stepHoldTimerRef.current <= 0 && veh.x > lane.stopX + 180) {
              tMgr.advancePhase('STEP_09_STREET_TRANSIT');
              setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_09_STREET_TRANSIT);
              callbacksRef.current.onBeginStreetTransit?.({ ...sess });
            }
            break;
          }

          case 'STEP_11_ARRIVE_DROPOFF': {
            const halted = tMgr.vehicles.driveTowardX(veh, lane.stopX, 340, dt);
            if (halted) {
              tMgr.advancePhase('STEP_12_DROPOFF_DOOR_OPEN');
              setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_12_DROPOFF_DOOR_OPEN);
              callbacksRef.current.onTransportPhaseUpdate?.({ ...sess });
            }
            break;
          }

          case 'STEP_12_DROPOFF_DOOR_OPEN': {
            const opened = tMgr.vehicles.animateDoor(veh, true, dt);
            if (opened) {
              tMgr.advancePhase('STEP_13_ALIGHTING');
              veh.passengerBoarded = false;
              charCtrl.teleportToSpawn({ x: lane.stopX, y: lane.curbY + 8 }, 'N', scene);
              charCtrl.setAnimationState('ALIGHT_VEHICLE', 0.75);
              charCtrl.state.pathQueue = [{ x: lane.stopX, y: lane.curbY - 26 }];
              setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_13_ALIGHTING);
              callbacksRef.current.onTransportPhaseUpdate?.({ ...sess });
            }
            break;
          }

          case 'STEP_13_ALIGHTING': {
            if (charCtrl.state.pathQueue.length === 0) {
              tMgr.vehicles.animateDoor(veh, false, dt);
              tMgr.advancePhase('STEP_14_RESTORE_CONTROL');
              charCtrl.setAnimationState('IDLE');
              if (completedDropoffSessionRef.current !== sess.sessionId) {
                completedDropoffSessionRef.current = sess.sessionId;
                markTravelSessionCompleted(sess.sessionId);
                setActiveTransportBanner(TRANSPORT_PHASE_LABELS.STEP_15_WALK_TO_ENTRANCE);
                callbacksRef.current.onDropoffCompleted?.({ ...sess });
                if (bannerTimerRef.current !== null) {
                  window.clearTimeout(bannerTimerRef.current);
                }
                bannerTimerRef.current = window.setTimeout(() => {
                  setActiveTransportBanner(null);
                  bannerTimerRef.current = null;
                }, 3200);
              }
            }
            break;
          }

          default:
            break;
        }
      }

      // 2. Update NPCs & Player movement (strictly paused during NPC_DIALOGUE / MISSION_ACTIVE / MENU_OPEN)
      const modePolicy = getSceneModePolicy(sceneModeRef.current);
      const isWorldPaused = modePolicy.pauseWorldMovement && !isScriptedTransport;

      if (!isWorldPaused) {
        npcCtrl.update(dt, charCtrl.state.position, scene);
      }

      const { arrivedInteractionId, facingNpcInteractionId } = isWorldPaused
        ? { arrivedInteractionId: null, facingNpcInteractionId: null }
        : charCtrl.update(
            dt,
            controlsDisabledRef.current
              ? { up: false, down: false, left: false, right: false, jog: false, joystickX: 0, joystickY: 0 }
              : inputRef.current,
            scene,
            npcCtrl.entities,
            {
              controlsLocked: controlsDisabledRef.current || isScriptedTransport,
              viewportWidth: scene.worldWidth,
              viewportHeight: scene.worldHeight,
            },
          );

      // Turn NPC toward student immediately when entering FACING_NPC beat
      if (facingNpcInteractionId && !isScriptedTransport) {
        npcCtrl.engageConversation(facingNpcInteractionId, charCtrl.state.position);
      }

      // Open interaction ONLY after both characters have turned face-to-face
      if (arrivedInteractionId && !isScriptedTransport) {
        const targetItem = interactionRef.current.findInteractableById(arrivedInteractionId, scene);
        if (targetItem) {
          openResolvedInteraction(targetItem);
        }
      }

      // 3. Automatic door transition when walking onto a transition threshold
      if (
        !isScriptedTransport &&
        charCtrl.state.interactionPhase !== 'TALKING' &&
        now > transitionCooldownRef.current
      ) {
        const trans = collisionRef.current.findTransitionAtPoint(charCtrl.state.position, scene);
        if (trans?.targetSceneId) {
          transitionCooldownRef.current = now + 1200;
          callbacksRef.current.onSceneTransition(trans.targetSceneId, trans.targetSpawnId);
        }
      }

      // 4. Proximity interactable check for [E] prompt
      if (!isScriptedTransport && charCtrl.state.interactionPhase !== 'TALKING') {
        const found = interactionRef.current.findNearestInteractable(
          charCtrl.state.position,
          scene,
        );
        setNearbyItem((prev) => (prev?.id === found?.item.id ? prev : found?.item ?? null));
      } else {
        setNearbyItem(null);
      }

      // 5. Persist player coordinates smoothly every 900ms for reload safety
      if (!isScriptedTransport && now - lastPersistAtRef.current > 900) {
        lastPersistAtRef.current = now;
        progressMgrRef.current.updatePosition(
          userId,
          scene.id,
          charCtrl.state.position,
          charCtrl.state.facing,
        );
        callbacksRef.current.onPlayerPositionPersist?.(
          scene.id,
          charCtrl.state.position,
          charCtrl.state.facing,
        );
      }

      // ==================== 10-LAYER HiDPI RENDER PASS ====================
      const { cssW, cssH, dpr } = viewportSizeRef.current;
      const coverProj = computeCoverProjection(cssW, cssH, scene.worldWidth, scene.worldHeight);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, cssW, cssH);

      ctx.save();
      ctx.translate(coverProj.offsetX, coverProj.offsetY);
      ctx.scale(coverProj.scale, coverProj.scale);

      const cam = charCtrl.camera;
      ctx.translate(scene.worldWidth * 0.5, scene.worldHeight * 0.5);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      // Layer 1, 2 & 3: Hand-Painted Background, Ground, Architecture & Ambient Lighting
      drawWorldSceneBackground(ctx, scene.id, scene.worldWidth, scene.worldHeight, timeSec);

      if (charCtrl.state.pathQueue.length > 0 && !isScriptedTransport) {
        ctx.save();
        ctx.strokeStyle = 'rgba(25, 86, 69, 0.48)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 7]);
        ctx.beginPath();
        ctx.moveTo(charCtrl.state.position.x, charCtrl.state.position.y);
        for (const pt of charCtrl.state.pathQueue) {
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (clickRippleRef.current && now - clickRippleRef.current.startedAt < 650) {
        const p = (now - clickRippleRef.current.startedAt) / 650;
        ctx.save();
        ctx.strokeStyle = `rgba(242, 111, 29, ${1 - p})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(
          clickRippleRef.current.x,
          clickRippleRef.current.y,
          10 + p * 26,
          5 + p * 12,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
        ctx.restore();
      }

      if (
        sess &&
        (sess.phase === 'STEP_02_SHOW_PICKUP_MARKER' ||
          sess.phase === 'STEP_03_WALK_TO_PICKUP') &&
        scene.vehicleLane
      ) {
        const pulse = 1 + Math.sin(now * 0.008) * 0.14;
        ctx.save();
        ctx.strokeStyle = '#F26F1D';
        ctx.lineWidth = 3;
        ctx.fillStyle = 'rgba(242, 111, 29, 0.22)';
        ctx.beginPath();
        ctx.ellipse(
          scene.vehicleLane.doorStandPoint.x,
          scene.vehicleLane.doorStandPoint.y,
          28 * pulse,
          13 * pulse,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Layer 4: True Y-Sorted Characters + Depth-Sorted Furniture/Architectural Props + Vehicles
      const renderList: Array<{ sortY: number; draw: () => void }> = [];

      // Depth-sorted furniture/tables/shelves/INFORMATION desk/bridge rails
      for (const prop of getWorldSceneDepthProps(scene.id)) {
        renderList.push({
          sortY: prop.depthY,
          draw: () => drawWorldSceneDepthProp(ctx, scene.id, prop.id),
        });
      }

      // NPCs with calibrated per-scene continuous perspective scale (hidden during NPC_DIALOGUE / MISSION / MENU)
      if (modePolicy.showWorldNpcs) {
        for (const npc of npcCtrl.entities) {
          const npcScale = computeWorldCharacterScale(
            npc.position.y,
            scene.scaleConfig,
            npc.isAdult,
            debugOverrideRef.current,
          );
          renderList.push({
            sortY: npc.position.y,
            draw: () =>
              drawCharacter2D(ctx, {
                x: npc.position.x,
                y: npc.position.y,
                facing: npc.facing,
                animState:
                  npc.activity === 'READ'
                    ? 'SIT_READ'
                    : npc.activity === 'WALK'
                      ? 'WALK'
                      : npc.activity === 'TALK'
                        ? 'TALK'
                        : npc.activity === 'WAVE'
                          ? 'WAVE'
                          : 'IDLE',
                walkPhase: npc.walkCyclePhase,
                isAdult: npc.isAdult,
                isFemale:
                  npc.archetype === 'LIBRARIAN' ||
                  npc.archetype === 'GUIDE' ||
                  npc.archetype === 'TEACHER',
                shirtColor: npc.shirtColor,
                pantsColor: npc.pantsColor,
                hairColor: npc.hairColor,
                skinTone: npc.skinTone,
                scaleOverride: npcScale,
                label: npc.name,
                roleTag: npc.role,
                highlightRing:
                  Boolean(npc.interactionId) &&
                  highlightIdsRef.current.includes(npc.interactionId!),
                speechBubble: npc.activeSpeechBubble,
              }),
          });
        }
      }

      // Player with unified AvatarRenderer & calibrated per-scene continuous perspective scale
      const playerScale = computeWorldCharacterScale(
        charCtrl.state.position.y,
        scene.scaleConfig,
        false,
        debugOverrideRef.current,
      );
      if (modePolicy.showWorldPlayer) {
        renderList.push({
          sortY: charCtrl.state.position.y,
          draw: () =>
            drawUnifiedAvatar2D(ctx, playerAvatarProfile, {
              x: charCtrl.state.position.x,
              y: charCtrl.state.position.y,
              facing: charCtrl.state.facing,
              animState: charCtrl.state.animState,
              walkPhase: charCtrl.state.walkCyclePhase,
              scaleOverride: playerScale,
            }),
        });
      }

      if (
        sess &&
        scene.vehicleLane &&
        sess.phase !== 'STEP_02_SHOW_PICKUP_MARKER' &&
        sess.phase !== 'STEP_03_WALK_TO_PICKUP'
      ) {
        renderList.push({
          sortY: sess.vehicle.y + 8,
          draw: () => drawVehicle2D(ctx, sess.vehicle, 1.08, playerAvatarProfile),
        });
      }

      renderList.sort((a, b) => a.sortY - b.sortY);
      for (const item of renderList) {
        item.draw();
      }

      // Layer 5: Foreground Overhead Mask (colorful ring lamps, ceiling slats, swaying tree canopies)
      drawWorldSceneForeground(ctx, scene.id, scene.worldWidth, timeSec);

      // Layer 6: Clean Interactable Markers (drawn only when world interactables are active)
      if (modePolicy.showWorldInteractables) {
        for (const item of scene.interactables) {
          if (item.kind === 'NPC') continue;
          const isHighlighted = highlightIdsRef.current.includes(item.id);
          ctx.save();
          ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
          const tw = ctx.measureText(item.label).width;
          const bw = tw + 18;
          const bx = item.position.x - bw / 2;
          const by = item.position.y - 36;
          ctx.fillStyle = isHighlighted ? '#FEF3C7' : 'rgba(255, 253, 248, 0.94)';
          ctx.strokeStyle = isHighlighted ? '#D97706' : '#C9B896';
          ctx.lineWidth = isHighlighted ? 2 : 1.4;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, 22, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#1E352D';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.label, item.position.x, by + 11);
          ctx.restore();
        }
      }

      // Optional Admin-Only Debug Layer (strictly disabled for STUDENT role)
      if (debugEnabledRef.current) {
        drawWorldSceneDebugOverlay(
          ctx,
          scene,
          charCtrl.state.position,
          charCtrl.state.facing,
          playerScale,
          charCtrl.state.interactionPhase,
          charCtrl.state.pathQueue,
        );
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [openResolvedInteraction, playerConfig, userId]);

  const currentScene = sceneMgrRef.current.getSceneDefinition(sceneId);

  return (
    <div
      ref={containerRef}
      data-testid="isometric-world-viewport"
      data-scene-id={sceneId}
      className="relative h-full w-full overflow-hidden bg-[#1D3B32] select-none"
    >
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        onWheel={handleWheel}
        className="block h-full w-full cursor-pointer"
      />

      {allowSceneDebug && (
        <SceneDebugControlPanel
          sceneId={sceneId}
          sceneName={currentScene.title}
          scaleConfig={currentScene.scaleConfig}
          override={debugOverride}
          enabled={debugEnabled}
          onToggle={() => setDebugEnabled((v) => !v)}
          onChangeOverride={(next) => setDebugOverride(next)}
        />
      )}

      {activeTransportBanner && (
        <div
          data-testid="world-transport-phase-banner"
          className="pointer-events-none fixed top-20 left-1/2 z-30 -translate-x-1/2 rounded-2xl border-2 border-[#F5C451] bg-[#164E3F] px-5 py-2.5 text-sm font-extrabold text-[#FFFDF5] shadow-xl"
        >
          {activeTransportBanner}
        </div>
      )}

      {nearbyItem && !controlsDisabled && getSceneModePolicy(sceneMode).worldInputEnabled && (
        <div className="fixed bottom-24 left-1/2 z-30 -translate-x-1/2">
          <button
            type="button"
            data-testid="world-interact-action-btn"
            onClick={() => initiateInteract(nearbyItem)}
            className="inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-2xl border-2 border-[#F5C451] bg-[#164E3F] px-5 py-2.5 text-sm font-extrabold text-[#FFFDF5] shadow-2xl transition hover:scale-[1.02] hover:bg-[#1E6350]"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#F5C451] text-xs font-black text-[#16352C]">
              E
            </span>
            {nearbyItem.kind === 'SEAT' ? (
              <Armchair className="h-4 w-4 text-[#F5C451]" aria-hidden="true" />
            ) : nearbyItem.referencePhotoUrl ? (
              <ImageIcon className="h-4 w-4 text-[#F5C451]" aria-hidden="true" />
            ) : (
              <Hand className="h-4 w-4 text-[#F5C451]" aria-hidden="true" />
            )}
            <span>{nearbyItem.prompt}</span>
          </button>
        </div>
      )}

      {isSeated && !controlsDisabled && (
        <div className="fixed bottom-24 left-1/2 z-30 -translate-x-1/2">
          <button
            type="button"
            onClick={() => {
              charCtrlRef.current.standUp(currentScene);
              setIsSeated(false);
            }}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-2xl border-2 border-[#D9A441] bg-[#FFFDF8] px-5 py-2 text-sm font-extrabold text-[#1E352D] shadow-xl hover:bg-[#F7EFE0]"
          >
            <span>Đứng dậy tiếp tục khám phá</span>
          </button>
        </div>
      )}

      <div className="fixed bottom-5 left-5 z-25">
        <VirtualJoystick
          disabled={controlsDisabled}
          onVectorChange={(jx, jy) => {
            inputRef.current.joystickX = jx;
            inputRef.current.joystickY = jy;
          }}
        />
      </div>

      <div className="fixed right-5 bottom-5 z-25 flex items-center gap-1.5 rounded-2xl border border-[#D8C49B] bg-[#FFFDF8]/96 p-1.5 text-[#1E352D] shadow-lg">
        <button
          type="button"
          data-testid="world-overview-toggle-btn"
          aria-label="Chuyển đổi góc nhìn Khám phá và Toàn cảnh"
          onClick={() => {
            const next = charCtrlRef.current.toggleOverview();
            setZoomDisplay(next.targetZoom);
          }}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold text-[#164E3F] transition hover:bg-[#EFE7D5]"
        >
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{zoomDisplay > 1.04 ? 'Toàn cảnh' : 'Khám phá'}</span>
        </button>
        <div className="h-5 w-px bg-[#DFD2B6]" aria-hidden="true" />
        <button
          type="button"
          aria-label="Thu nhỏ góc nhìn"
          onClick={() => {
            const next = charCtrlRef.current.setZoom(charCtrlRef.current.camera.targetZoom - 0.15);
            setZoomDisplay(next);
          }}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl hover:bg-[#EFE7D5]"
        >
          <ZoomOut className="h-4 w-4" aria-hidden="true" />
        </button>
        <span className="min-w-[44px] text-center text-xs font-extrabold tabular-nums">
          {Math.round(zoomDisplay * 100)}%
        </span>
        <button
          type="button"
          aria-label="Phóng to góc nhìn"
          onClick={() => {
            const next = charCtrlRef.current.setZoom(charCtrlRef.current.camera.targetZoom + 0.15);
            setZoomDisplay(next);
          }}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl hover:bg-[#EFE7D5]"
        >
          <ZoomIn className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="pointer-events-none fixed bottom-5 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-2 rounded-xl border border-[#DFD2B6] bg-[#FFFDF8]/92 px-3.5 py-2 text-xs font-semibold text-[#3C564D] shadow-sm md:flex">
        <Compass className="h-3.5 w-3.5 text-[#195645]" aria-hidden="true" />
        <span>WASD / Mũi tên · Chạm sàn để đi · Nhấn E tương tác · Shift để chạy nhanh</span>
      </div>
    </div>
  );
}
