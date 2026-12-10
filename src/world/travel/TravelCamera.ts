import type { TravelCameraMode, TravelTickSnapshot } from './travelTypes';

export interface TravelCameraState {
  zoom: number;
  panX: number;
  panY: number;
  /** Subtle ambient shadow factor (0..0.45) when passing inside Cửa Ngăn brick arch */
  tunnelDarkness: number;
  mode: TravelCameraMode;
}

/**
 * TravelCamera + BoardingCamera (V14.0 §11)
 * Smooth critically-damped 2D cinematic travel camera with a strict fixed BoardingCamera mode.
 * - During WAITING -> BOARDING (and EXITING), camera X, Y, and zoom stay 100% locked
 *   so the vehicle pulls up cleanly to the curb without zooming or scaling the student.
 * - During TRAVELING, smoothly follows the vehicle along the path without jump cuts.
 * - Opens wider over Cầu Phú Xuân (T07) and applies natural tunnel shadow through Cửa Ngăn (T08).
 */
export class TravelCamera {
  private current: TravelCameraState = {
    zoom: 1.0,
    panX: 0,
    panY: 0,
    tunnelDarkness: 0,
    mode: 'TRAVEL_FOLLOW',
  };

  private lockedFrame: { zoom: number; panX: number; panY: number } | null = null;

  public reset(): void {
    this.lockedFrame = null;
    this.current = { zoom: 1.0, panX: 0, panY: 0, tunnelDarkness: 0, mode: 'TRAVEL_FOLLOW' };
  }

  public getMode(): TravelCameraMode {
    return this.current.mode;
  }

  /**
   * V14.0 §11 BoardingCamera: transitions once to a fixed framing and holds zoom + position
   * strictly immutable throughout WAITING and BOARDING (zero auto-zoom toward approaching vehicle).
   */
  public lockForBoarding(frame: { zoom?: number; panX?: number; panY?: number } = {}): TravelCameraState {
    const fixed = {
      zoom: frame.zoom ?? 1.04,
      panX: frame.panX ?? 0,
      panY: frame.panY ?? 0,
    };
    this.lockedFrame = fixed;
    this.current = {
      ...fixed,
      tunnelDarkness: 0,
      mode: 'BOARDING_LOCKED',
    };
    return this.getState();
  }

  /**
   * Locks camera cleanly during passenger disembarkation at destination drop-off curb.
   */
  public lockForExiting(frame: { zoom?: number; panX?: number; panY?: number } = {}): TravelCameraState {
    const fixed = {
      zoom: frame.zoom ?? 1.02,
      panX: frame.panX ?? -10,
      panY: frame.panY ?? -4,
    };
    this.lockedFrame = fixed;
    this.current = {
      ...fixed,
      tunnelDarkness: 0,
      mode: 'EXITING_LOCKED',
    };
    return this.getState();
  }

  /**
   * Releases BoardingCamera lock once vehicle begins departing into TRAVELING phase.
   */
  public unlockToTravel(): void {
    this.lockedFrame = null;
    this.current.mode = 'TRAVEL_FOLLOW';
  }

  public getState(): TravelCameraState {
    return { ...this.current };
  }

  public update(snapshot: TravelTickSnapshot, dt: number): TravelCameraState {
    // V14.0 §11: Keep camera 100% static while BoardingCamera / ExitingCamera is locked
    if (
      this.lockedFrame &&
      (this.current.mode === 'BOARDING_LOCKED' ||
        this.current.mode === 'EXITING_LOCKED' ||
        snapshot.state === 'BOARDING' ||
        snapshot.state === 'EXITING')
    ) {
      this.current.zoom = this.lockedFrame.zoom;
      this.current.panX = this.lockedFrame.panX;
      this.current.panY = this.lockedFrame.panY;
      this.current.tunnelDarkness = 0;
      return this.getState();
    }

    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const lerp = 1 - Math.exp(-3.4 * safeDt);

    const profile = snapshot.scene.cameraProfile;
    const nextProfile = snapshot.nextScene?.cameraProfile ?? profile;
    const blend = snapshot.transitionBlend;

    const targetZoom = profile.zoom + (nextProfile.zoom - profile.zoom) * blend;
    const targetPanY = profile.panY + (nextProfile.panY - profile.panY) * blend;
    const targetLeadX = profile.leadX + (nextProfile.leadX - profile.leadX) * blend;

    // Gentle lateral curve anticipation during roundabouts (T04, T06)
    const curveSwayY =
      Math.sin(snapshot.sceneProgress * Math.PI) * (snapshot.scene.roadPath.lateralCurvePx * 0.28);

    // Natural lighting dip strictly while passing under Cửa Ngăn vaulted archway (T08 mid-window)
    let targetTunnelDarkness = 0;
    if (snapshot.scene.isCitadelGatePassage && profile.archTunnelShadowPeak > 0) {
      const p = snapshot.sceneProgress;
      if (p >= 0.42 && p <= 0.78) {
        const local = (p - 0.42) / 0.36;
        targetTunnelDarkness = Math.sin(local * Math.PI) * profile.archTunnelShadowPeak;
      }
    }

    this.current.zoom += (targetZoom - this.current.zoom) * lerp;
    this.current.panX += (targetLeadX - this.current.panX) * lerp;
    this.current.panY += (targetPanY + curveSwayY - this.current.panY) * lerp;
    this.current.tunnelDarkness +=
      (targetTunnelDarkness - this.current.tunnelDarkness) * Math.min(1, safeDt * 6.5);

    return this.getState();
  }
}
