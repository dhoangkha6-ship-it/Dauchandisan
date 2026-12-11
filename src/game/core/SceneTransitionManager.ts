/**
 * MASTER PROMPT V24.0 §26 — SceneTransitionManager.
 * Provides environment-motivated game transitions (doorway walk-through, archway vault pass,
 * vehicle boarding, workbench zoom) with strict input locking and duplicate-trigger guards.
 */

export type GameTransitionKind =
  | 'DOOR_WALK'
  | 'ARCHWAY_PASS'
  | 'WORKBENCH_ZOOM'
  | 'VEHICLE_BOARD'
  | 'PASSPORT_OPEN'
  | 'AMBIENT_SHIFT';

export type GameTransitionPhase = 'IDLE' | 'ENTERING' | 'HOLD_SWAP' | 'EXITING';

export interface SceneTransitionState {
  phase: GameTransitionPhase;
  kind: GameTransitionKind;
  progress: number; // 0..1 within current transition
  label: string;
  targetKey: string | null;
  inputLocked: boolean;
  /** Visual overlay parameters derived purely from phase + kind */
  curtainAlpha: number;
  cameraZoomBoost: number;
  vignetteStrength: number;
}

export class SceneTransitionManager {
  private phase: GameTransitionPhase = 'IDLE';
  private kind: GameTransitionKind = 'DOOR_WALK';
  private label = '';
  private targetKey: string | null = null;
  private elapsedMs = 0;
  private durationMs = 520;
  private swapExecuted = false;
  private onSwapCallback: (() => void) | null = null;
  private lastTriggeredKey: string | null = null;
  private lastTriggeredAtMs = 0;

  public trigger(params: {
    key: string;
    kind: GameTransitionKind;
    label: string;
    durationMs?: number;
    nowMs?: number;
    onSwap: () => void;
  }): boolean {
    const now = params.nowMs ?? Date.now();
    // Strict duplicate transition guard (prevents double arrival / double loop)
    if (this.phase !== 'IDLE') return false;
    if (this.lastTriggeredKey === params.key && now - this.lastTriggeredAtMs < 650) {
      return false;
    }

    this.phase = 'ENTERING';
    this.kind = params.kind;
    this.label = params.label;
    this.targetKey = params.key;
    this.elapsedMs = 0;
    this.durationMs = Math.max(260, params.durationMs ?? 520);
    this.swapExecuted = false;
    this.onSwapCallback = params.onSwap;
    this.lastTriggeredKey = params.key;
    this.lastTriggeredAtMs = now;
    return true;
  }

  public update(dtMs: number): SceneTransitionState {
    if (this.phase === 'IDLE') {
      return this.getState();
    }

    const clampedDt = Math.min(50, Math.max(0, dtMs));
    this.elapsedMs += clampedDt;
    const norm = Math.min(1, this.elapsedMs / this.durationMs);

    if (norm < 0.45) {
      this.phase = 'ENTERING';
    } else if (norm < 0.58) {
      this.phase = 'HOLD_SWAP';
      if (!this.swapExecuted) {
        this.swapExecuted = true;
        const cb = this.onSwapCallback;
        this.onSwapCallback = null;
        cb?.();
      }
    } else if (norm < 1) {
      this.phase = 'EXITING';
    } else {
      if (!this.swapExecuted) {
        this.swapExecuted = true;
        const cb = this.onSwapCallback;
        this.onSwapCallback = null;
        cb?.();
      }
      this.phase = 'IDLE';
      this.elapsedMs = 0;
      this.targetKey = null;
      this.label = '';
    }

    return this.getState();
  }

  public isInputLocked(): boolean {
    return this.phase !== 'IDLE';
  }

  public getState(): SceneTransitionState {
    if (this.phase === 'IDLE') {
      return {
        phase: 'IDLE',
        kind: this.kind,
        progress: 0,
        label: '',
        targetKey: null,
        inputLocked: false,
        curtainAlpha: 0,
        cameraZoomBoost: 1,
        vignetteStrength: 0,
      };
    }

    const norm = Math.min(1, this.elapsedMs / this.durationMs);
    let curtainAlpha = 0;
    let cameraZoomBoost = 1;
    let vignetteStrength = 0;

    if (norm < 0.45) {
      const t = norm / 0.45;
      curtainAlpha = t * t * (this.kind === 'ARCHWAY_PASS' ? 0.92 : 0.84);
      cameraZoomBoost = 1 + t * (this.kind === 'ARCHWAY_PASS' ? 0.16 : 0.08);
      vignetteStrength = t * 0.72;
    } else if (norm < 0.58) {
      curtainAlpha = this.kind === 'ARCHWAY_PASS' ? 0.92 : 0.84;
      cameraZoomBoost = this.kind === 'ARCHWAY_PASS' ? 1.16 : 1.08;
      vignetteStrength = 0.72;
    } else {
      const t = (norm - 0.58) / 0.42;
      const easeOut = 1 - (1 - t) * (1 - t);
      curtainAlpha = (1 - easeOut) * (this.kind === 'ARCHWAY_PASS' ? 0.92 : 0.84);
      cameraZoomBoost = 1 + (1 - easeOut) * 0.05;
      vignetteStrength = (1 - easeOut) * 0.48;
    }

    return {
      phase: this.phase,
      kind: this.kind,
      progress: norm,
      label: this.label,
      targetKey: this.targetKey,
      inputLocked: true,
      curtainAlpha: Number(curtainAlpha.toFixed(3)),
      cameraZoomBoost: Number(cameraZoomBoost.toFixed(4)),
      vignetteStrength: Number(vignetteStrength.toFixed(3)),
    };
  }
}
