import * as THREE from 'three';
import {
  MALE_CHARACTER_3D_CONFIG,
  type Character3DAnimationState,
} from '../../config/characterConfig';
import type { CharacterRigBindings } from './CharacterRig';
import {
  computeLocomotionTimeScale,
  getAnimationSlotSpec,
} from './CharacterState';

export interface AnimationControllerStatus {
  currentState: Character3DAnimationState;
  activeClipName: string | null;
  availableStates: Character3DAnimationState[];
  missingStates: Character3DAnimationState[];
  hasBlinkMorph: boolean;
  hasHeadLookBone: boolean;
}

/**
 * Real Skeletal AnimationController backed by THREE.AnimationMixer & AnimationAction.
 * - Plays ONLY genuine AnimationClips whose bone tracks match the loaded skeleton.
 * - Crossfades smoothly between full-body states (zero T-pose flash, zero conflicting clips).
 * - Drives natural randomized blinking ONLY via real facial Morph Targets when present.
 * - Drives subtle cursor head look-at ONLY via a real Neck/Head bone when present.
 * - NEVER fakes missing animations by wobbling, stretching, or spinning the root model.
 */
export class CharacterAnimationController {
  private readonly mixer: THREE.AnimationMixer;
  private readonly rig: CharacterRigBindings;
  private readonly clipByState = new Map<Character3DAnimationState, THREE.AnimationClip>();
  private readonly actions = new Map<Character3DAnimationState, THREE.AnimationAction>();

  private currentState: Character3DAnimationState = 'idle';
  private activeAction: THREE.AnimationAction | null = null;
  private headBaseQuat: THREE.Quaternion | null = null;
  private lookTargetYaw = 0;
  private lookTargetPitch = 0;
  private currentLookYaw = 0;
  private currentLookPitch = 0;

  // Randomized organic blink timer (used ONLY when real blink morph targets exist)
  private nextBlinkInSec = 2.8;
  private blinkElapsedSec = -1;
  private readonly tempEuler = new THREE.Euler();
  private readonly tempQuat = new THREE.Quaternion();

  constructor(modelRoot: THREE.Object3D, rig: CharacterRigBindings, clips: THREE.AnimationClip[]) {
    this.mixer = new THREE.AnimationMixer(modelRoot);
    this.rig = rig;

    if (rig.bones.head) {
      this.headBaseQuat = rig.bones.head.quaternion.clone();
    }

    this.registerClips(clips);

    // Return to idle cleanly when a one-shot clip finishes (e.g. wave, jump, celebrate)
    this.mixer.addEventListener('finished', (event) => {
      const finishedAction = event.action as THREE.AnimationAction;
      if (finishedAction === this.activeAction && this.currentState !== 'idle') {
        if (this.clipByState.has('idle')) {
          this.playState('idle');
        }
      }
    });
  }

  registerClips(clips: THREE.AnimationClip[]): void {
    for (const clip of clips) {
      if (!clip || clip.tracks.length === 0) continue;
      const lowerName = clip.name.toLowerCase();

      let matchedState: Character3DAnimationState | null = null;
      for (const spec of MALE_CHARACTER_3D_CONFIG.animations) {
        if (spec.clipAliases.some((alias) => lowerName.includes(alias))) {
          matchedState = spec.state;
          break;
        }
      }

      // If the GLB only carries a single unnamed/generic clip on a rigged model, bind it to 'idle' if unoccupied
      if (!matchedState && !this.clipByState.has('idle')) {
        matchedState = 'idle';
      }

      if (matchedState && !this.clipByState.has(matchedState)) {
        const optimized = clip.clone();
        optimized.optimize();
        this.clipByState.set(matchedState, optimized);
        const action = this.mixer.clipAction(optimized);
        const spec = getAnimationSlotSpec(matchedState);
        action.loop = spec.loop === 'once' ? THREE.LoopOnce : THREE.LoopRepeat;
        action.clampWhenFinished = spec.loop === 'once';
        this.actions.set(matchedState, action);
      }
    }
  }

  hasClipForState(state: Character3DAnimationState): boolean {
    if (state === 'blink') {
      return this.rig.report.hasBlinkMorphTarget || this.clipByState.has('blink');
    }
    return this.clipByState.has(state);
  }

  getStatus(): AnimationControllerStatus {
    const availableStates: Character3DAnimationState[] = [];
    const missingStates: Character3DAnimationState[] = [];

    for (const spec of MALE_CHARACTER_3D_CONFIG.animations) {
      if (this.hasClipForState(spec.state)) {
        availableStates.push(spec.state);
      } else {
        missingStates.push(spec.state);
      }
    }

    return {
      currentState: this.currentState,
      activeClipName: this.activeAction?.getClip().name ?? null,
      availableStates,
      missingStates,
      hasBlinkMorph: this.rig.report.hasBlinkMorphTarget,
      hasHeadLookBone: Boolean(this.rig.bones.head),
    };
  }

  /**
   * Transitions to a state via AnimationAction.crossFadeTo ONLY if a compatible clip exists.
   * Returns true if activated, false if the clip is missing (never fakes it!).
   */
  playState(state: Character3DAnimationState, movementSpeed = 0): boolean {
    if (state === 'blink') {
      if (this.rig.report.hasBlinkMorphTarget) {
        this.blinkElapsedSec = 0;
        return true;
      }
    }

    const nextAction = this.actions.get(state);
    if (!nextAction) {
      return false;
    }

    const spec = getAnimationSlotSpec(state);
    nextAction.enabled = true;
    nextAction.timeScale = computeLocomotionTimeScale(state, movementSpeed);

    if (this.activeAction === nextAction) {
      if (!nextAction.isRunning()) {
        nextAction.reset().play();
      }
      this.currentState = state;
      return true;
    }

    nextAction.reset();
    nextAction.play();

    if (this.activeAction) {
      this.activeAction.crossFadeTo(nextAction, spec.crossfadeSec, true);
    } else {
      nextAction.fadeIn(Math.min(0.18, spec.crossfadeSec));
    }

    this.activeAction = nextAction;
    this.currentState = state;
    return true;
  }

  setLocomotionSpeed(speedMetersPerSec: number): void {
    if (this.activeAction && (this.currentState === 'walk' || this.currentState === 'run')) {
      this.activeAction.timeScale = computeLocomotionTimeScale(
        this.currentState,
        speedMetersPerSec,
      );
    }
  }

  /**
   * Sets normalized pointer look offsets [-1, 1] for subtle natural head tracking when a real Head bone exists.
   */
  setLookTarget(normX: number, normY: number): void {
    this.lookTargetYaw = THREE.MathUtils.clamp(normX, -1, 1) * 0.28;
    this.lookTargetPitch = THREE.MathUtils.clamp(normY, -1, 1) * 0.16;
  }

  update(deltaSec: number): void {
    const dt = Math.min(Math.max(deltaSec, 0), 0.05);
    this.mixer.update(dt);

    // Real facial blink via Morph Targets (ONLY if present on the GLB mesh)
    if (this.rig.report.hasBlinkMorphTarget) {
      this.updateMorphBlink(dt);
    }

    // Subtle natural head gaze tracking via real Head bone (additive damped offset)
    if (this.rig.bones.head && this.headBaseQuat && this.currentState === 'idle') {
      const damping = 1 - Math.exp(-6 * dt);
      this.currentLookYaw += (this.lookTargetYaw - this.currentLookYaw) * damping;
      this.currentLookPitch += (this.lookTargetPitch - this.currentLookPitch) * damping;
      if (Math.abs(this.currentLookYaw) > 0.001 || Math.abs(this.currentLookPitch) > 0.001) {
        this.tempEuler.set(this.currentLookPitch, this.currentLookYaw, 0, 'YXZ');
        this.tempQuat.setFromEuler(this.tempEuler);
        this.rig.bones.head.quaternion.multiply(this.tempQuat);
      }
    }
  }

  private updateMorphBlink(dt: number): void {
    const blinkDuration = 0.16;
    if (this.blinkElapsedSec >= 0) {
      this.blinkElapsedSec += dt;
      const t = this.blinkElapsedSec / blinkDuration;
      const weight = t >= 1 ? 0 : Math.sin(t * Math.PI);
      this.applyBlinkWeight(weight);
      if (t >= 1) {
        this.blinkElapsedSec = -1;
        this.nextBlinkInSec = 2.4 + Math.random() * 3.1;
      }
      return;
    }

    this.nextBlinkInSec -= dt;
    if (this.nextBlinkInSec <= 0) {
      this.blinkElapsedSec = 0;
    }
  }

  private applyBlinkWeight(weight: number): void {
    for (const binding of this.rig.morphTargets) {
      const influences = binding.mesh.morphTargetInfluences;
      if (!influences) continue;
      for (const idx of binding.blinkIndices) {
        influences[idx] = weight;
      }
    }
  }

  dispose(): void {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.mixer.getRoot());
    this.actions.clear();
    this.clipByState.clear();
    this.activeAction = null;
  }
}
