/**
 * V15.0 §10 — Unified TransitionController.
 * Replaces abrupt cuts or PowerPoint-style transitions with smooth, single-fire
 * 250–600ms camera/mask-reveal transitions across all 10 journey moments (A–J).
 */

export type HeritageTransitionKind =
  | 'VIETNAM_TO_HUE'
  | 'STATION_TO_TRAVEL'
  | 'BOARDING_TO_TRAVEL'
  | 'SEGMENT_REVEAL'
  | 'GATE_DEPTH_PASS'
  | 'ARRIVAL_CURB'
  | 'MISSION_MASK_REVEAL'
  | 'REWARD_BURST'
  | 'PASSPORT_STAMP'
  | 'NEXT_STATION';

export interface TransitionSpec {
  kind: HeritageTransitionKind;
  durationMs: number;
  easing: string;
  maskStyle: 'CAMERA_ZOOM' | 'MASK_REVEAL' | 'PARALLAX_BLEND' | 'DEPTH_TUNNEL' | 'BADGE_BURST';
  preservesAvatar: boolean;
}

export const HERITAGE_TRANSITION_SPECS: Readonly<Record<HeritageTransitionKind, TransitionSpec>> = {
  VIETNAM_TO_HUE: {
    kind: 'VIETNAM_TO_HUE',
    durationMs: 520,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    maskStyle: 'CAMERA_ZOOM',
    preservesAvatar: true,
  },
  STATION_TO_TRAVEL: {
    kind: 'STATION_TO_TRAVEL',
    durationMs: 360,
    easing: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
    maskStyle: 'MASK_REVEAL',
    preservesAvatar: true,
  },
  BOARDING_TO_TRAVEL: {
    kind: 'BOARDING_TO_TRAVEL',
    durationMs: 420,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    maskStyle: 'CAMERA_ZOOM',
    preservesAvatar: true,
  },
  SEGMENT_REVEAL: {
    kind: 'SEGMENT_REVEAL',
    durationMs: 480,
    easing: 'ease-in-out',
    maskStyle: 'PARALLAX_BLEND',
    preservesAvatar: true,
  },
  GATE_DEPTH_PASS: {
    kind: 'GATE_DEPTH_PASS',
    durationMs: 560,
    easing: 'ease-in-out',
    maskStyle: 'DEPTH_TUNNEL',
    preservesAvatar: true,
  },
  ARRIVAL_CURB: {
    kind: 'ARRIVAL_CURB',
    durationMs: 400,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    maskStyle: 'CAMERA_ZOOM',
    preservesAvatar: true,
  },
  MISSION_MASK_REVEAL: {
    kind: 'MISSION_MASK_REVEAL',
    durationMs: 300,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    maskStyle: 'MASK_REVEAL',
    preservesAvatar: true,
  },
  REWARD_BURST: {
    kind: 'REWARD_BURST',
    durationMs: 450,
    easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    maskStyle: 'BADGE_BURST',
    preservesAvatar: true,
  },
  PASSPORT_STAMP: {
    kind: 'PASSPORT_STAMP',
    durationMs: 520,
    easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    maskStyle: 'BADGE_BURST',
    preservesAvatar: true,
  },
  NEXT_STATION: {
    kind: 'NEXT_STATION',
    durationMs: 360,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    maskStyle: 'MASK_REVEAL',
    preservesAvatar: true,
  },
};

export class TransitionController {
  private readonly firedKeys = new Set<string>();
  private activeTransition: { kind: HeritageTransitionKind; key: string; startedAt: number } | null =
    null;

  /**
   * Triggers a named transition at most once per unique transitionKey (prevents replay loops).
   */
  public triggerOnce(kind: HeritageTransitionKind, transitionKey: string): TransitionSpec | null {
    const composite = `${kind}::${transitionKey}`;
    if (this.firedKeys.has(composite)) {
      return null;
    }
    this.firedKeys.add(composite);
    const spec = HERITAGE_TRANSITION_SPECS[kind];
    this.activeTransition = { kind, key: transitionKey, startedAt: Date.now() };
    return spec;
  }

  public isFired(kind: HeritageTransitionKind, transitionKey: string): boolean {
    return this.firedKeys.has(`${kind}::${transitionKey}`);
  }

  public getActive(): { kind: HeritageTransitionKind; key: string; startedAt: number } | null {
    return this.activeTransition;
  }

  public completeActive(): void {
    this.activeTransition = null;
  }

  public reset(): void {
    this.firedKeys.clear();
    this.activeTransition = null;
  }
}