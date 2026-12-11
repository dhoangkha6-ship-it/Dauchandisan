import type { Point2D, SceneSpatialMetadata } from '../heritage/core/scenes/WorldScaleSystem';
import { isSegmentWalkable, isWalkablePoint } from '../heritage/core/scenes/WorldScaleSystem';
import type { TransportModeId } from './types';

/**
 * MASTER PROMPT V21.0 §04, §07 & §13 — FirstPersonCamera2D & 2D Passenger View Engine.
 *
 * Strictly separates:
 * - World coordinates (0..100 normalized ground plane or 1600×900 world units)
 * - Camera coordinates (eyeX, eyeY, yawRad, pitchOffset, eyeHeightM)
 * - Screen coordinates (fixed viewport width/height — NEVER resizes per footstep!)
 * - UI coordinates (fixed HUD overlay)
 */
export interface FirstPersonCameraState {
  eyeX: number;
  eyeY: number;
  yawRad: number;
  eyeHeightM: number;
  footstepPhase: number;
  footstepBobPx: number;
  viewportLocked: true;
}

export type FirstPersonHandItem =
  | 'NONE'
  | 'PASSPORT'
  | 'WATER_BOTTLE'
  | 'DRINKING_WATER'
  | 'TICKET';

/**
 * Maps a camera yaw angle (radians) to a smooth normalized [0..1] horizontal panorama offset.
 */
export function computePanoramaOffset(yawRad: number): number {
  const normalized = Math.atan2(Math.sin(yawRad + Math.PI / 2), Math.cos(yawRad + Math.PI / 2));
  const clamped = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, normalized));
  return 0.5 + (clamped / Math.PI);
}

export class FirstPersonCamera2D {
  private state: FirstPersonCameraState;
  private reducedMotion: boolean;
  private bobEnabled: boolean;

  constructor(init: { x: number; y: number; yawRad?: number; reducedMotion?: boolean; bobEnabled?: boolean }) {
    this.reducedMotion = Boolean(init.reducedMotion);
    this.bobEnabled = init.bobEnabled ?? true;
    this.state = {
      eyeX: init.x,
      eyeY: init.y,
      yawRad: init.yawRad ?? -Math.PI / 2, // Facing forward into scene depth
      eyeHeightM: 1.48, // THCS student eye level
      footstepPhase: 0,
      footstepBobPx: 0,
      viewportLocked: true,
    };
  }

  public getState(): FirstPersonCameraState {
    return { ...this.state };
  }

  public setPose(x: number, y: number, yawRad: number): FirstPersonCameraState {
    this.state.eyeX = x;
    this.state.eyeY = y;
    this.state.yawRad = yawRad;
    this.state.footstepBobPx = 0;
    return this.getState();
  }

  public setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
    if (enabled) this.state.footstepBobPx = 0;
  }

  public setBobEnabled(enabled: boolean): void {
    this.bobEnabled = enabled;
    if (!enabled) this.state.footstepBobPx = 0;
  }

  public decayBob(dtSec = 0.016): FirstPersonCameraState {
    const factor = Math.max(0, 1 - dtSec * 10);
    this.state.footstepBobPx = Math.abs(this.state.footstepBobPx) < 0.05
      ? 0
      : Number((this.state.footstepBobPx * factor).toFixed(2));
    return this.getState();
  }

  public turn(deltaYawRad: number): FirstPersonCameraState {
    this.state.yawRad = Math.atan2(
      Math.sin(this.state.yawRad + deltaYawRad),
      Math.cos(this.state.yawRad + deltaYawRad),
    );
    return this.getState();
  }

  public moveLocal(
    forwardPct: number,
    strafePct: number,
    spatial: SceneSpatialMetadata,
    dtSec = 0.016,
  ): { moved: boolean; state: FirstPersonCameraState } {
    const start: Point2D = { x: this.state.eyeX, y: this.state.eyeY };
    const cos = Math.cos(this.state.yawRad);
    const sin = Math.sin(this.state.yawRad);
    const dx = cos * forwardPct - sin * strafePct;
    const dy = sin * forwardPct + cos * strafePct;
    const candidate: Point2D = { x: start.x + dx, y: start.y + dy };

    if (!isWalkablePoint(candidate, spatial) || !isSegmentWalkable(start, candidate, spatial)) {
      this.decayBob(dtSec);
      return { moved: false, state: this.getState() };
    }

    this.state.eyeX = candidate.x;
    this.state.eyeY = candidate.y;
    if (!this.reducedMotion && this.bobEnabled && Math.hypot(dx, dy) > 0.01) {
      this.state.footstepPhase += Math.max(0.05, dtSec * 8.5);
      this.state.footstepBobPx = Number((Math.sin(this.state.footstepPhase) * 2.2).toFixed(2));
    } else {
      this.decayBob(dtSec);
    }
    return { moved: true, state: this.getState() };
  }

  /**
   * Moves eye position forward/backward along current yaw while validating the ENTIRE
   * movement segment against obstacle polygons (zero wall/desk/water clipping!).
   */
  public moveAlongFacing(
    distancePct: number,
    spatial: SceneSpatialMetadata,
    dtSec = 0.016,
  ): { moved: boolean; state: FirstPersonCameraState } {
    return this.moveLocal(distancePct, 0, spatial, dtSec);
  }

  /**
   * Projects a 2D world point into first-person horizontal screen offset & perspective depth scale.
   */
  public projectWorldPoint(
    target: Point2D,
    viewportW: number,
    viewportH: number,
  ): { screenX: number; screenY: number; depthScale: number; inFront: boolean; forwardDist: number } {
    const dx = target.x - this.state.eyeX;
    const dy = target.y - this.state.eyeY;
    const cos = Math.cos(this.state.yawRad);
    const sin = Math.sin(this.state.yawRad);
    const forwardDist = dx * cos + dy * sin;
    const rightDist = -dx * sin + dy * cos;

    if (forwardDist <= 1.2) {
      return { screenX: viewportW * 0.5, screenY: viewportH * 0.5, depthScale: 0, inFront: false, forwardDist };
    }

    const depthScale = Math.max(0.28, Math.min(1.85, 22 / forwardDist));
    const screenX = viewportW * 0.5 + (rightDist / forwardDist) * (viewportW * 0.62);
    const screenY = viewportH * 0.52 + (14 / forwardDist) * (viewportH * 0.14) + this.state.footstepBobPx;
    return { screenX, screenY, depthScale, inFront: true, forwardDist };
  }
}

/**
 * V21.0 §13 — 2D First-Person Passenger Interior & Handlebar Overlay Renderer.
 * Renders the student's actual first-person view inside FPT Shuttle, Bus, Taxi, Bicycle,
 * Cyclo, Electric Car, or Dragon Boat looking forward along the perspective road/river.
 */
export function renderFirstPersonVehicleCabin2D(
  ctx: CanvasRenderingContext2D,
  params: {
    mode: TransportModeId;
    w: number;
    h: number;
    nowMs: number;
    speedFactor: number;
  },
): void {
  const { mode, w, h, nowMs, speedFactor } = params;
  const swayY = speedFactor > 0.08 ? Math.sin(nowMs * 0.014) * (2.4 * speedFactor) : 0;

  ctx.save();

  if (mode === 'BICYCLE') {
    // First-person student bicycle handlebars & woven front basket
    const barY = h - 98 + swayY;
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.24, barY + 28);
    ctx.quadraticCurveTo(w * 0.5, barY - 14, w * 0.76, barY + 28);
    ctx.stroke();

    // Rubber handlebar grips
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(w * 0.23, barY + 30);
    ctx.lineTo(w * 0.32, barY + 12);
    ctx.moveTo(w * 0.77, barY + 30);
    ctx.lineTo(w * 0.68, barY + 12);
    ctx.stroke();

    // Front bamboo basket silhouette
    ctx.fillStyle = '#D9923B';
    ctx.strokeStyle = '#7C4A15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(w * 0.42, barY - 26, w * 0.16, 62, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (mode === 'DRAGON_BOAT') {
    // First-person Perfume River wooden boat railing & golden dragon prow
    ctx.fillStyle = '#7C2D12';
    ctx.fillRect(0, h - 76 + swayY, w, 90);
    ctx.fillStyle = '#F5B82E';
    ctx.fillRect(0, h - 82 + swayY, w, 8);
    ctx.restore();
    return;
  }

  // Passenger window frame & seatback for FPT Shuttle, Bus, Taxi, Cyclo, Electric Car (NEVER driver's seat!)
  const frameColor =
    mode === 'SCHOOL_SHUTTLE'
      ? '#E2E8F0'
      : mode === 'BUS'
        ? '#145845'
        : mode === 'TAXI'
          ? '#334155'
          : '#581C1C';

  // Upper ceiling trim & side window pillars
  ctx.fillStyle = frameColor;
  ctx.fillRect(0, 0, w, 42 + swayY * 0.3);
  ctx.fillRect(0, 0, 56, h);
  ctx.fillRect(w - 56, 0, 56, h);

  // Lower passenger window sill & front seatback headrest (confirms passenger seat perspective!)
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, h - 108 + swayY, w, 128);
  ctx.fillStyle = mode === 'SCHOOL_SHUTTLE' ? '#2563EB' : '#334155';
  ctx.beginPath();
  ctx.roundRect(w * 0.14, h - 164 + swayY, w * 0.24, 72, 18);
  ctx.roundRect(w * 0.62, h - 164 + swayY, w * 0.24, 72, 18);
  ctx.fill();

  // FPT Shuttle subtle ceiling badge
  if (mode === 'SCHOOL_SHUTTLE') {
    ctx.fillStyle = '#1E9E5A';
    ctx.fillRect(w * 0.42, 12, w * 0.05, 8);
    ctx.fillStyle = '#F26F1D';
    ctx.fillRect(w * 0.47, 12, w * 0.06, 8);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(w * 0.53, 12, w * 0.05, 8);
  }

  ctx.restore();
}
