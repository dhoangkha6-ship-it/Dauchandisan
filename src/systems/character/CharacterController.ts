import * as THREE from 'three';
import type { Character3DAnimationState } from '../../config/characterConfig';
import type { CharacterAnimationController } from './AnimationController';
import {
  resolveCharacterMovement3D,
  type ColliderBox3D,
  type WorldBounds3D,
} from './CharacterCollision';
import { resolveLocomotionStateFromSpeed } from './CharacterState';

export interface CharacterControllerConfig {
  walkSpeed?: number;
  runSpeed?: number;
  collisionRadius?: number;
  bounds?: WorldBounds3D;
  obstacles?: readonly ColliderBox3D[];
  groundHeightAt?: (x: number, z: number) => number;
}

/**
 * Coordinates 3D character locomotion, facing rotation damping, grounding/collision,
 * and automatic Idle/Walk/Run state synchronization with CharacterAnimationController.
 */
export class CharacterController {
  private readonly root: THREE.Object3D;
  private readonly animator: CharacterAnimationController;
  private readonly walkSpeed: number;
  private readonly runSpeed: number;
  private readonly collisionRadius: number;
  private readonly bounds: WorldBounds3D;
  private readonly obstacles: readonly ColliderBox3D[];
  private readonly groundHeightAt?: (x: number, z: number) => number;

  private facingYaw = 0;
  private targetYaw = 0;
  private overrideState: Character3DAnimationState | null = null;

  constructor(
    root: THREE.Object3D,
    animator: CharacterAnimationController,
    config: CharacterControllerConfig = {},
  ) {
    this.root = root;
    this.animator = animator;
    this.walkSpeed = config.walkSpeed ?? 1.65;
    this.runSpeed = config.runSpeed ?? 3.6;
    this.collisionRadius = config.collisionRadius ?? 0.34;
    this.bounds = config.bounds ?? { minX: -12, maxX: 12, minZ: -12, maxZ: 12 };
    this.obstacles = config.obstacles ?? [];
    this.groundHeightAt = config.groundHeightAt;
  }

  setActionState(state: Character3DAnimationState): boolean {
    this.overrideState = state === 'idle' ? null : state;
    return this.animator.playState(state, 0);
  }

  setPointerLook(normX: number, normY: number): void {
    this.animator.setLookTarget(normX, normY);
  }

  /**
   * Advances movement from planar input axes [-1, 1], smoothly rotates character toward movement
   * direction, resolves collision & ground height, and syncs skeletal animation speed.
   */
  update(deltaSec: number, inputX = 0, inputZ = 0, sprint = false): void {
    const dt = Math.min(Math.max(deltaSec, 0), 0.05);
    const mag = Math.hypot(inputX, inputZ);

    if (mag > 0.05) {
      this.overrideState = null;
      const dirX = inputX / mag;
      const dirZ = inputZ / mag;
      const speed = sprint ? this.runSpeed : this.walkSpeed;

      const resolved = resolveCharacterMovement3D({
        x: this.root.position.x,
        z: this.root.position.z,
        dx: dirX * speed * dt,
        dz: dirZ * speed * dt,
        radius: this.collisionRadius,
        bounds: this.bounds,
        obstacles: this.obstacles,
        groundHeightAt: this.groundHeightAt,
      });

      this.root.position.set(resolved.x, resolved.y, resolved.z);
      this.targetYaw = Math.atan2(dirX, dirZ);

      const locoState = resolveLocomotionStateFromSpeed(speed, true);
      if (this.animator.hasClipForState(locoState)) {
        this.animator.playState(locoState, speed);
      }
      this.animator.setLocomotionSpeed(speed);
    } else if (!this.overrideState) {
      if (this.animator.hasClipForState('idle')) {
        this.animator.playState('idle', 0);
      }
    }

    // Shortest-angle damped facing rotation
    const diff = Math.atan2(
      Math.sin(this.targetYaw - this.facingYaw),
      Math.cos(this.targetYaw - this.facingYaw),
    );
    this.facingYaw += diff * (1 - Math.exp(-10 * dt));
    this.root.rotation.y = this.facingYaw;

    this.animator.update(dt);
  }
}
