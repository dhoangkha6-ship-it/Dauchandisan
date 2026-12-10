import type { TravelTickSnapshot } from './travelTypes';

export interface TravelCameraState {
  zoom: number;
  panX: number;
  panY: number;
  /** Subtle ambient shadow factor (0..0.45) when passing inside Cửa Ngăn brick arch */
  tunnelDarkness: number;
}

/**
 * TravelCamera
 * Smooth critically-damped 2D cinematic travel camera.
 * - Continuously follows the vehicle without sudden jump cuts.
 * - Opens slightly wider over Cầu Phú Xuân (T07) to showcase Sông Hương and both riverbanks.
 * - Eases gently through Cửa Ngăn (T08) and slows steadily at Ngọ Môn drop-off (T09).
 */
export class TravelCamera {
  private current: TravelCameraState = {
    zoom: 1.0,
    panX: 0,
    panY: 0,
    tunnelDarkness: 0,
  };

  public reset(): void {
    this.current = { zoom: 1.0, panX: 0, panY: 0, tunnelDarkness: 0 };
  }

  public getState(): TravelCameraState {
    return { ...this.current };
  }

  public update(snapshot: TravelTickSnapshot, dt: number): TravelCameraState {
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
