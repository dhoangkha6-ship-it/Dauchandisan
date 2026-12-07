import type { CharacterAnimationState } from '../types/character.types';

export interface CharacterTransitionContext {
  current: CharacterAnimationState;
  isMoving: boolean;
  isTalking: boolean;
  requestedAction?: CharacterAnimationState | null;
}

/**
 * Deterministic Character Animation State Machine enforcing priority rules:
 * 1. Dialogue (TALK) halts movement and locks into TALK.
 * 2. Active movement prioritizes WALK over IDLE/WAVE/CELEBRATE.
 * 3. Stopping movement cleanly returns to IDLE.
 * 4. Explicit short actions (WAVE / CELEBRATE / THINK) run when standing still.
 * Note: BLINK operates on an independent facial layer so it never conflicts with body states.
 */
export function resolveNextCharacterAnimationState(
  ctx: CharacterTransitionContext,
): CharacterAnimationState {
  if (ctx.isTalking) {
    return 'TALK';
  }
  if (ctx.isMoving) {
    return 'WALK';
  }
  if (ctx.requestedAction && ctx.requestedAction !== 'WALK') {
    return ctx.requestedAction;
  }
  if (ctx.current === 'WALK' || ctx.current === 'TALK') {
    return 'IDLE';
  }
  return ctx.current;
}

export const ONE_SHOT_ANIMATION_DURATIONS_MS: Partial<Record<CharacterAnimationState, number>> = {
  WAVE: 2100,
  CELEBRATE: 2200,
};
