import type { TransportModeId, VehicleRuntimeState } from './types';

/**
 * VehicleController
 * Drives realistic 2D vehicle kinematics: smooth deceleration to curb stops,
 * speed-coupled spoked wheel rotation, headlight control, and animated boarding doors.
 */
export class VehicleController {
  public createVehicleState(
    mode: TransportModeId,
    startX: number,
    roadY: number,
    passengerBoarded = false,
  ): VehicleRuntimeState {
    return {
      mode,
      x: startX,
      y: roadY,
      speedPxPerSec: 0,
      wheelAngleRad: 0,
      doorOpenProgress: 0,
      facingRight: true,
      headlightsOn:
        mode !== 'BICYCLE' &&
        mode !== 'WALK' &&
        mode !== 'CYCLO' &&
        mode !== 'DRAGON_BOAT',
      passengerBoarded,
    };
  }

  /**
   * Drives vehicle smoothly toward `targetX`, returning true once smoothly braked at the curb.
   */
  public driveTowardX(
    vehicle: VehicleRuntimeState,
    targetX: number,
    maxSpeedPxPerSec: number,
    dt: number,
  ): boolean {
    const dx = targetX - vehicle.x;
    const dist = Math.abs(dx);
    if (dist <= 4) {
      vehicle.x = targetX;
      vehicle.speedPxPerSec = 0;
      return true;
    }

    const dir = dx >= 0 ? 1 : -1;
    vehicle.facingRight = dir >= 0;

    // Smooth deceleration within 160px of stop target
    const brakeFactor = Math.min(1, Math.max(0.18, dist / 160));
    const speed = maxSpeedPxPerSec * brakeFactor;
    const step = Math.min(dist, speed * dt);

    vehicle.x += dir * step;
    vehicle.speedPxPerSec = step / Math.max(dt, 0.001);
    // Rotate wheels proportionally to linear travel distance (wheel radius ~18px)
    vehicle.wheelAngleRad += (dir * step) / 18;
    return Math.abs(targetX - vehicle.x) <= 4;
  }

  /**
   * Smoothly opens (`open = true`) or closes (`open = false`) the vehicle boarding door.
   */
  public animateDoor(
    vehicle: VehicleRuntimeState,
    open: boolean,
    dt: number,
  ): boolean {
    if (
      vehicle.mode === 'BICYCLE' ||
      vehicle.mode === 'WALK' ||
      vehicle.mode === 'CYCLO' ||
      vehicle.mode === 'DRAGON_BOAT'
    ) {
      vehicle.doorOpenProgress = open ? 1 : 0;
      return true;
    }
    const rate = 2.4;
    if (open) {
      vehicle.doorOpenProgress = Math.min(1, vehicle.doorOpenProgress + rate * dt);
      return vehicle.doorOpenProgress >= 0.99;
    }
    vehicle.doorOpenProgress = Math.max(0, vehicle.doorOpenProgress - rate * dt);
    return vehicle.doorOpenProgress <= 0.01;
  }

  /**
   * Continuous wheel rotation during Hue street scrolling transit.
   */
  public tickTransitWheels(
    vehicle: VehicleRuntimeState,
    roadSpeedPxPerSec: number,
    dt: number,
  ): void {
    vehicle.speedPxPerSec = roadSpeedPxPerSec;
    vehicle.wheelAngleRad += (roadSpeedPxPerSec * dt) / 18;
  }
}
