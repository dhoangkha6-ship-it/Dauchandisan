import {
  CameraController,
  type CameraState,
  type CameraViewMode,
  getSceneCameraPreset,
} from './CameraController';
import type { CollisionManager } from './CollisionManager';
import type { NavigationManager } from './NavigationManager';
import type {
  CharacterAnimState,
  Direction8,
  NpcInteractionLifecycle,
  RuntimeNpcEntity,
  SceneDebugOverride,
  SceneScaleConfig,
  Vec2,
  WorldSceneDefinition,
  WorldSceneId,
} from './types';

export type { CameraState, CameraViewMode } from './CameraController';

export interface MovementInputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  jog: boolean;
  joystickX: number;
  joystickY: number;
}

export interface PlayerRuntimeState {
  position: Vec2;
  facing: Direction8;
  animState: CharacterAnimState;
  walkCyclePhase: number;
  pathQueue: Vec2[];
  pendingInteractionId: string | null;
  pendingInteractionTargetPos: Vec2 | null;
  pendingInteractionIsNpc: boolean;
  interactionPhase: NpcInteractionLifecycle;
  facingHoldTimer: number;
  activeConversationNpcId: string | null;
  activeConversationNpcPos: Vec2 | null;
  seatedAtId: string | null;
  animHoldTimer: number;
}

export const WORLD_ADULT_SCALE_RATIO = 1.12;

export function vectorToDirection8(dx: number, dy: number, fallback: Direction8): Direction8 {
  if (Math.hypot(dx, dy) < 0.05) return fallback;
  const angle = Math.atan2(dy, dx);
  const octant = Math.round((angle / (Math.PI / 4) + 8)) % 8;
  const map: Direction8[] = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return map[octant] ?? fallback;
}

export function oppositeDirection8(dir: Direction8): Direction8 {
  const map: Record<Direction8, Direction8> = {
    N: 'S',
    NE: 'SW',
    E: 'W',
    SE: 'NW',
    S: 'N',
    SW: 'NE',
    W: 'E',
    NW: 'SE',
  };
  return map[dir];
}

/**
 * Computes continuous per-scene character scale from foot anchor Y coordinate (V11.3.1 §2).
 * Characters closer to camera (higher Y) scale smoothly toward nearScale;
 * characters farther back (lower Y) scale toward farScale.
 */
export function computeWorldCharacterScale(
  feetY: number,
  scaleConfig: SceneScaleConfig,
  isAdult = false,
  debugOverride?: SceneDebugOverride | null,
): number {
  const baseScale = debugOverride?.baseCharacterScale ?? scaleConfig.baseCharacterScale;
  const farScale = debugOverride?.farScale ?? scaleConfig.farScale;
  const nearScale = debugOverride?.nearScale ?? scaleConfig.nearScale;

  const span = Math.max(1, scaleConfig.maxY - scaleConfig.minY);
  const t = Math.max(0, Math.min(1, (feetY - scaleConfig.minY) / span));
  const depthFactor =
    scaleConfig.projectionMode === 'ORTHOGRAPHIC'
      ? farScale + t * (nearScale - farScale) * Math.max(0.15, scaleConfig.perspectiveDepth)
      : farScale + t * (nearScale - farScale);

  const adultMult = isAdult ? WORLD_ADULT_SCALE_RATIO : 1;
  return Number((baseScale * depthFactor * adultMult).toFixed(3));
}

/**
 * CharacterController
 * Handles 8-direction smooth keyboard/joystick/click-to-move A* locomotion,
 * swept collision, full NPC approach->face->talk state machine, 12 RPG animation states,
 * seating & standing up, and scene-calibrated CameraController integration.
 */
export class CharacterController {
  public state: PlayerRuntimeState;
  public readonly cameraController: CameraController;
  public readonly camera: CameraState;
  private walkSpeed = 215;
  private jogSpeed = 305;
  private collisionRadius = 12;
  private readonly collision: CollisionManager;
  private readonly navigation: NavigationManager;

  constructor(
    initialPos: Vec2,
    initialFacing: Direction8,
    collision: CollisionManager,
    navigation: NavigationManager,
    initialSceneId: WorldSceneId = 'fpt_library',
  ) {
    this.collision = collision;
    this.navigation = navigation;
    const preset = getSceneCameraPreset(initialSceneId);
    this.walkSpeed = preset.walkSpeed;
    this.jogSpeed = preset.jogSpeed;
    this.collisionRadius = preset.collisionRadius;
    this.state = {
      position: { ...initialPos },
      facing: initialFacing,
      animState: 'IDLE',
      walkCyclePhase: 0,
      pathQueue: [],
      pendingInteractionId: null,
      pendingInteractionTargetPos: null,
      pendingInteractionIsNpc: false,
      interactionPhase: 'IDLE',
      facingHoldTimer: 0,
      activeConversationNpcId: null,
      activeConversationNpcPos: null,
      seatedAtId: null,
      animHoldTimer: 0,
    };
    this.cameraController = new CameraController(initialPos, initialSceneId);
    this.camera = this.cameraController.state;
  }

  public configureForScene(
    scene: WorldSceneDefinition,
    mode: CameraViewMode = 'EXPLORE',
  ): CameraState {
    const preset = getSceneCameraPreset(scene.id);
    this.walkSpeed = preset.walkSpeed;
    this.jogSpeed = preset.jogSpeed;
    this.collisionRadius = preset.collisionRadius;
    return this.cameraController.configureForScene(scene, this.state.position, mode);
  }

  public teleportToSpawn(
    pos: Vec2,
    facing: Direction8,
    scene?: WorldSceneDefinition,
  ): void {
    this.state.position = { ...pos };
    this.state.facing = facing;
    this.state.pathQueue = [];
    this.state.pendingInteractionId = null;
    this.state.pendingInteractionTargetPos = null;
    this.state.pendingInteractionIsNpc = false;
    this.state.interactionPhase = 'IDLE';
    this.state.facingHoldTimer = 0;
    this.state.activeConversationNpcId = null;
    this.state.activeConversationNpcPos = null;
    this.state.seatedAtId = null;
    this.state.animState = 'IDLE';
    this.cameraController.snapToTarget(pos, scene);
  }

  public setPathTarget(
    goal: Vec2,
    scene: WorldSceneDefinition,
    pendingInteractionId: string | null = null,
    options?: { targetPos?: Vec2; isNpc?: boolean },
  ): Vec2[] {
    if (this.state.interactionPhase === 'TALKING') {
      return [];
    }
    if (this.state.seatedAtId) {
      this.standUp(scene);
    }
    const path = this.navigation.findPath(this.state.position, goal, scene);
    this.state.pathQueue = path;
    this.state.pendingInteractionId = pendingInteractionId;
    this.state.pendingInteractionTargetPos = options?.targetPos ? { ...options.targetPos } : null;
    this.state.pendingInteractionIsNpc = Boolean(options?.isNpc);
    this.state.interactionPhase =
      pendingInteractionId && options?.isNpc ? 'APPROACHING_NPC' : 'WALKING';
    return path;
  }

  /**
   * Starts the strict V11.3.1 §8 NPC interaction pipeline:
   * IDLE -> APPROACHING_NPC -> FACING_NPC -> TALKING.
   */
  public beginApproachNpc(
    interactionId: string,
    npcPosition: Vec2,
    standPoint: Vec2,
    scene: WorldSceneDefinition,
  ): { alreadyAtStandPoint: boolean; path: Vec2[] } {
    if (this.state.seatedAtId) {
      this.standUp(scene);
    }
    const safeStand = this.collision.findNearestWalkablePoint(
      standPoint,
      scene,
      this.state.position,
      11,
    );
    const distToStand = Math.hypot(
      this.state.position.x - safeStand.x,
      this.state.position.y - safeStand.y,
    );

    if (distToStand <= 42) {
      this.state.pathQueue = [];
      this.state.pendingInteractionId = interactionId;
      this.state.pendingInteractionTargetPos = { ...npcPosition };
      this.state.pendingInteractionIsNpc = true;
      this.enterFacingPhase(npcPosition);
      return { alreadyAtStandPoint: true, path: [] };
    }

    const path = this.setPathTarget(safeStand, scene, interactionId, {
      targetPos: npcPosition,
      isNpc: true,
    });
    return { alreadyAtStandPoint: false, path };
  }

  private enterFacingPhase(targetPos: Vec2): void {
    this.state.facing = vectorToDirection8(
      targetPos.x - this.state.position.x,
      targetPos.y - this.state.position.y,
      this.state.facing,
    );
    this.state.interactionPhase = 'FACING_NPC';
    this.state.facingHoldTimer = 0.16;
    this.state.animState = 'TURN';
  }

  /** Locks player facing toward NPC and enters TALKING state while dialogue is open. */
  public lockConversation(npcId: string, npcPos: Vec2): void {
    this.state.pathQueue = [];
    this.state.pendingInteractionId = null;
    this.state.pendingInteractionTargetPos = null;
    this.state.pendingInteractionIsNpc = false;
    this.state.activeConversationNpcId = npcId;
    this.state.activeConversationNpcPos = { ...npcPos };
    this.state.facing = vectorToDirection8(
      npcPos.x - this.state.position.x,
      npcPos.y - this.state.position.y,
      this.state.facing,
    );
    this.state.interactionPhase = 'TALKING';
    this.state.animState = 'TALK';
  }

  /** Releases TALKING lock and returns player to IDLE. */
  public endConversation(): void {
    if (
      this.state.interactionPhase === 'TALKING' ||
      this.state.interactionPhase === 'FACING_NPC'
    ) {
      this.state.interactionPhase = 'IDLE';
      this.state.activeConversationNpcId = null;
      this.state.activeConversationNpcPos = null;
      this.state.facingHoldTimer = 0;
      if (!this.state.seatedAtId) {
        this.state.animState = 'IDLE';
      }
    }
  }

  public clearPath(): void {
    this.state.pathQueue = [];
    this.state.pendingInteractionId = null;
    this.state.pendingInteractionTargetPos = null;
    this.state.pendingInteractionIsNpc = false;
    if (this.state.interactionPhase !== 'TALKING') {
      this.state.interactionPhase = 'IDLE';
    }
  }

  public setAnimationState(anim: CharacterAnimState, holdSeconds = 0): void {
    this.state.animState = anim;
    this.state.animHoldTimer = holdSeconds;
  }

  public sitAtSeat(seatId: string, anchor: Vec2, facing: Direction8): void {
    this.clearPath();
    this.state.position = { ...anchor };
    this.state.facing = facing;
    this.state.seatedAtId = seatId;
    this.state.animState = 'SIT_READ';
  }

  public standUp(scene: WorldSceneDefinition): void {
    if (!this.state.seatedAtId) return;
    this.state.seatedAtId = null;
    this.state.position = this.collision.findNearestWalkablePoint(
      { x: this.state.position.x, y: this.state.position.y + 34 },
      scene,
      this.state.position,
    );
    this.state.animState = 'IDLE';
  }

  public setZoom(zoom: number): number {
    return this.cameraController.setZoom(zoom);
  }

  public setCameraMode(mode: CameraViewMode): number {
    return this.cameraController.setMode(mode);
  }

  public toggleOverview(): { mode: CameraViewMode; targetZoom: number } {
    return this.cameraController.toggleOverview();
  }

  public update(
    dt: number,
    input: MovementInputState,
    scene: WorldSceneDefinition,
    npcs: readonly RuntimeNpcEntity[],
    options?: {
      controlsLocked?: boolean;
      viewportWidth?: number;
      viewportHeight?: number;
    },
  ): {
    arrivedInteractionId: string | null;
    facingNpcInteractionId: string | null;
  } {
    let arrivedInteractionId: string | null = null;
    let facingNpcInteractionId: string | null = null;
    const locked = options?.controlsLocked ?? false;

    if (this.state.animHoldTimer > 0) {
      this.state.animHoldTimer = Math.max(0, this.state.animHoldTimer - dt);
    }

    // 1. Handle TALKING lock: completely freeze movement & keep facing NPC
    if (this.state.interactionPhase === 'TALKING') {
      if (this.state.activeConversationNpcPos) {
        this.state.facing = vectorToDirection8(
          this.state.activeConversationNpcPos.x - this.state.position.x,
          this.state.activeConversationNpcPos.y - this.state.position.y,
          this.state.facing,
        );
      }
      this.state.animState = 'TALK';
      this.updateCamera(dt, scene, options?.viewportWidth, options?.viewportHeight);
      return { arrivedInteractionId: null, facingNpcInteractionId: null };
    }

    // 2. Handle brief FACING_NPC beat before opening dialogue
    if (this.state.interactionPhase === 'FACING_NPC') {
      if (this.state.pendingInteractionTargetPos) {
        this.state.facing = vectorToDirection8(
          this.state.pendingInteractionTargetPos.x - this.state.position.x,
          this.state.pendingInteractionTargetPos.y - this.state.position.y,
          this.state.facing,
        );
      }
      this.state.facingHoldTimer -= dt;
      if (this.state.facingHoldTimer <= 0) {
        const readyId = this.state.pendingInteractionId;
        const npcPos = this.state.pendingInteractionTargetPos;
        this.state.pendingInteractionId = null;
        this.state.pendingInteractionTargetPos = null;
        this.state.pendingInteractionIsNpc = false;
        if (readyId && npcPos) {
          this.lockConversation(readyId, npcPos);
          arrivedInteractionId = readyId;
        } else {
          this.state.interactionPhase = 'IDLE';
          this.state.animState = 'IDLE';
        }
      }
      this.updateCamera(dt, scene, options?.viewportWidth, options?.viewportHeight);
      return { arrivedInteractionId, facingNpcInteractionId };
    }

    let moveX = 0;
    let moveY = 0;

    if (!locked) {
      if (input.left) moveX -= 1;
      if (input.right) moveX += 1;
      if (input.up) moveY -= 1;
      if (input.down) moveY += 1;
      if (Math.hypot(input.joystickX, input.joystickY) > 0.12) {
        moveX = input.joystickX;
        moveY = input.joystickY;
      }
    }

    const hasManualInput = Math.hypot(moveX, moveY) > 0.1;
    const npcBlockers = npcs.map((n) => ({ x: n.position.x, y: n.position.y, r: 16 }));

    if (hasManualInput) {
      if (this.state.seatedAtId) {
        this.standUp(scene);
      }
      this.clearPath();
      const mag = Math.hypot(moveX, moveY);
      const nx = moveX / mag;
      const ny = moveY / mag;
      const speed = input.jog ? this.jogSpeed : this.walkSpeed;
      const desired: Vec2 = {
        x: this.state.position.x + nx * speed * dt,
        y: this.state.position.y + ny * speed * dt,
      };
      const resolved = this.collision.resolveSweptMovement(
        this.state.position,
        desired,
        scene,
        this.collisionRadius,
        npcBlockers,
      );
      const prevFacing = this.state.facing;
      this.state.facing = vectorToDirection8(nx, ny, this.state.facing);
      const movedDist = Math.hypot(
        resolved.x - this.state.position.x,
        resolved.y - this.state.position.y,
      );
      this.state.position = resolved;

      if (movedDist > 0.25) {
        this.state.interactionPhase = 'WALKING';
        this.state.animState = input.jog ? 'JOG' : 'WALK';
        this.state.walkCyclePhase += dt * (input.jog ? 13 : 9.5);
      } else if (prevFacing !== this.state.facing) {
        this.state.interactionPhase = 'IDLE';
        this.state.animState = 'TURN';
      } else {
        this.state.interactionPhase = 'IDLE';
        this.state.animState = 'IDLE';
      }
    } else if (this.state.pathQueue.length > 0) {
      const target = this.state.pathQueue[0];
      const dx = target.x - this.state.position.x;
      const dy = target.y - this.state.position.y;
      const dist = Math.hypot(dx, dy);
      const speed = this.walkSpeed;

      if (dist <= speed * dt + 6) {
        this.state.position = { ...target };
        this.state.pathQueue.shift();
        if (this.state.pathQueue.length === 0) {
          if (
            this.state.pendingInteractionId &&
            this.state.pendingInteractionIsNpc &&
            this.state.pendingInteractionTargetPos
          ) {
            // Arrived at NPC stand point -> Enter FACING_NPC beat & notify viewport to turn NPC!
            facingNpcInteractionId = this.state.pendingInteractionId;
            this.enterFacingPhase(this.state.pendingInteractionTargetPos);
          } else {
            arrivedInteractionId = this.state.pendingInteractionId;
            if (this.state.pendingInteractionTargetPos) {
              this.state.facing = vectorToDirection8(
                this.state.pendingInteractionTargetPos.x - this.state.position.x,
                this.state.pendingInteractionTargetPos.y - this.state.position.y,
                this.state.facing,
              );
            }
            this.state.pendingInteractionId = null;
            this.state.pendingInteractionTargetPos = null;
            this.state.pendingInteractionIsNpc = false;
            this.state.interactionPhase = 'IDLE';
            if (this.state.animHoldTimer <= 0 && !this.state.seatedAtId) {
              this.state.animState = 'IDLE';
            }
          }
        }
      } else {
        const nx = dx / dist;
        const ny = dy / dist;
        const desired: Vec2 = {
          x: this.state.position.x + nx * speed * dt,
          y: this.state.position.y + ny * speed * dt,
        };
        const resolved = locked
          ? desired
          : this.collision.resolveSweptMovement(
              this.state.position,
              desired,
              scene,
              11,
              [],
            );
        this.state.facing = vectorToDirection8(nx, ny, this.state.facing);
        this.state.position = resolved;
        if (this.state.animHoldTimer <= 0) {
          this.state.animState = 'WALK';
        }
        this.state.walkCyclePhase += dt * 9.5;
      }
    } else if (
      !this.state.seatedAtId &&
      this.state.animState !== 'RIDE_VEHICLE' &&
      this.state.animHoldTimer <= 0
    ) {
      this.state.interactionPhase = 'IDLE';
      this.state.animState = 'IDLE';
    }

    this.updateCamera(dt, scene, options?.viewportWidth, options?.viewportHeight);
    return { arrivedInteractionId, facingNpcInteractionId };
  }

  private updateCamera(
    dt: number,
    scene: WorldSceneDefinition,
    viewportWidth?: number,
    viewportHeight?: number,
  ): void {
    this.cameraController.update(
      dt,
      this.state.position,
      scene,
      viewportWidth,
      viewportHeight,
    );
  }
}
