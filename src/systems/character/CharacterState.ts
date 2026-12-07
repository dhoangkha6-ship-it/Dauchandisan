import {
  MALE_CHARACTER_3D_CONFIG,
  type Character3DAnimationState,
  type CharacterAnimationSlotSpec,
} from '../../config/characterConfig';
import type { CharacterAnimationState } from '../../features/character/types/character.types';

export interface CharacterRuntimeSnapshot {
  state: Character3DAnimationState;
  previousState: Character3DAnimationState | null;
  movementSpeed: number;
  isGrounded: boolean;
  isTalking: boolean;
  facingYawRad: number;
  activeClipName: string | null;
  availableStates: Character3DAnimationState[];
}

export const ALL_3D_ANIMATION_STATES: readonly Character3DAnimationState[] =
  MALE_CHARACTER_3D_CONFIG.animations.map((item) => item.state);

export function getAnimationSlotSpec(
  state: Character3DAnimationState,
): CharacterAnimationSlotSpec {
  return (
    MALE_CHARACTER_3D_CONFIG.animations.find((slot) => slot.state === state) ??
    MALE_CHARACTER_3D_CONFIG.animations[0]
  );
}

/**
 * Maps legacy/2.5D website CharacterAnimationState tokens to the 14 canonical 3D character states.
 */
export function mapAppAnimationTo3DState(
  appState: CharacterAnimationState | undefined,
): Character3DAnimationState {
  switch (appState) {
    case 'WALK':
      return 'walk';
    case 'RUN':
      return 'run';
    case 'WAVE':
      return 'wave';
    case 'TALK':
      return 'talk';
    case 'THINK':
    case 'LISTEN':
      return 'think';
    case 'POINT':
      return 'point';
    case 'HOLD_BOOK':
    case 'RECEIVE':
      return 'read';
    case 'CELEBRATE':
      return 'celebrate';
    case 'TURN':
      return 'look_around';
    case 'STOP':
    case 'IDLE':
    default:
      return 'idle';
  }
}

/**
 * Derives locomotion animation state from planar movement speed (m/s).
 * Prevents jitter by applying clear speed thresholds.
 */
export function resolveLocomotionStateFromSpeed(
  speedMetersPerSec: number,
  isGrounded = true,
): Character3DAnimationState {
  if (!isGrounded) return 'jump';
  if (speedMetersPerSec >= 3.2) return 'run';
  if (speedMetersPerSec >= 0.18) return 'walk';
  return 'idle';
}

/**
 * Computes AnimationAction timeScale synchronized to locomotion speed to prevent foot sliding.
 */
export function computeLocomotionTimeScale(
  state: Character3DAnimationState,
  speedMetersPerSec: number,
): number {
  if (state === 'walk') {
    const baseWalkSpeed = 1.45;
    return Math.max(0.55, Math.min(1.85, speedMetersPerSec / baseWalkSpeed));
  }
  if (state === 'run') {
    const baseRunSpeed = 3.8;
    return Math.max(0.65, Math.min(1.65, speedMetersPerSec / baseRunSpeed));
  }
  return 1;
}

/**
 * Validates whether a requested full-body animation state transition should crossfade cleanly.
 */
export function canTransitionState(
  from: Character3DAnimationState,
  to: Character3DAnimationState,
): { allowed: boolean; crossfadeSec: number } {
  if (from === to) {
    return { allowed: false, crossfadeSec: 0 };
  }
  const spec = getAnimationSlotSpec(to);
  return { allowed: true, crossfadeSec: spec.crossfadeSec };
}
