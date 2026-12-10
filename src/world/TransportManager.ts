import type {
  ActiveTransportSession,
  TransportModeId,
  TransportPhase,
  TravelRouteSpec,
  VehicleViewMode,
} from './types';
import { VehicleController } from './VehicleController';

export const TRANSPORT_PHASE_LABELS: Record<TransportPhase, string> = {
  IDLE: 'Sẵn sàng khám phá',
  STEP_01_SELECT_DESTINATION: 'Bước 1 · Chọn điểm đến và phương tiện',
  STEP_02_SHOW_PICKUP_MARKER: 'Bước 2 · Điểm đón xe trước cổng FPT School Huế',
  STEP_03_WALK_TO_PICKUP: 'Bước 3 · Đang di chuyển ra Điểm đón xe FPT School Huế',
  STEP_04_VEHICLE_APPROACH: 'Bước 4 · Phương tiện đang tiến tới điểm đón…',
  STEP_05_VEHICLE_STOP: 'Bước 5 · Phương tiện đã dừng sát lề đường',
  STEP_06_DOOR_OPEN: 'Bước 6 · Mở cửa xe đón học sinh',
  STEP_07_WALK_TO_DOOR: 'Bước 7 · Đang bước lên phương tiện',
  STEP_08_BOARDING: 'Bước 8 · Đã lên xe — bắt đầu rời cổng FPT School Huế!',
  STEP_09_STREET_TRANSIT: 'Bước 9 · Đang di chuyển qua các tuyến phố TP. Huế',
  STEP_10_TRANSIT_PROGRESS: 'Bước 10 · Qua sông Hương tiến về khu vực di sản',
  STEP_11_ARRIVE_DROPOFF: 'Bước 11 · Xe đang tiến vào Điểm trả khách di sản',
  STEP_12_DROPOFF_DOOR_OPEN: 'Bước 12 · Xe đã dừng an toàn — mở cửa xuống xe',
  STEP_13_ALIGHTING: 'Bước 13 · Đang bước xuống vỉa hè điểm tham quan',
  STEP_14_RESTORE_CONTROL: 'Bước 14 · Đã đến nơi! Tự do điều khiển nhân vật khám phá',
  STEP_15_WALK_TO_ENTRANCE: 'Bước 15 · Hãy đi bộ vào cổng và gặp Hướng dẫn viên để nhận nhiệm vụ',
};

export type TravelLifecycleStage =
  | 'PLANNING'
  | 'CONFIRMED'
  | 'BOARDING'
  | 'IN_TRANSIT'
  | 'ARRIVING'
  | 'EXITING'
  | 'COMPLETED';

export const TRANSPORT_PHASE_ORDER: readonly TransportPhase[] = [
  'IDLE',
  'STEP_01_SELECT_DESTINATION',
  'STEP_02_SHOW_PICKUP_MARKER',
  'STEP_03_WALK_TO_PICKUP',
  'STEP_04_VEHICLE_APPROACH',
  'STEP_05_VEHICLE_STOP',
  'STEP_06_DOOR_OPEN',
  'STEP_07_WALK_TO_DOOR',
  'STEP_08_BOARDING',
  'STEP_09_STREET_TRANSIT',
  'STEP_10_TRANSIT_PROGRESS',
  'STEP_11_ARRIVE_DROPOFF',
  'STEP_12_DROPOFF_DOOR_OPEN',
  'STEP_13_ALIGHTING',
  'STEP_14_RESTORE_CONTROL',
  'STEP_15_WALK_TO_ENTRANCE',
] as const;

export function getTransportPhaseOrderIndex(phase: TransportPhase): number {
  const idx = TRANSPORT_PHASE_ORDER.indexOf(phase);
  return idx >= 0 ? idx : 0;
}

export function mapPhaseToTravelLifecycle(phase: TransportPhase): TravelLifecycleStage {
  switch (phase) {
    case 'IDLE':
    case 'STEP_01_SELECT_DESTINATION':
      return 'PLANNING';
    case 'STEP_02_SHOW_PICKUP_MARKER':
    case 'STEP_03_WALK_TO_PICKUP':
    case 'STEP_04_VEHICLE_APPROACH':
    case 'STEP_05_VEHICLE_STOP':
      return 'CONFIRMED';
    case 'STEP_06_DOOR_OPEN':
    case 'STEP_07_WALK_TO_DOOR':
    case 'STEP_08_BOARDING':
      return 'BOARDING';
    case 'STEP_09_STREET_TRANSIT':
    case 'STEP_10_TRANSIT_PROGRESS':
      return 'IN_TRANSIT';
    case 'STEP_11_ARRIVE_DROPOFF':
    case 'STEP_12_DROPOFF_DOOR_OPEN':
      return 'ARRIVING';
    case 'STEP_13_ALIGHTING':
      return 'EXITING';
    case 'STEP_14_RESTORE_CONTROL':
    case 'STEP_15_WALK_TO_ENTRANCE':
      return 'COMPLETED';
  }
}

const COMPLETED_SESSIONS_STORAGE_KEY = 'dau_chan_di_san_completed_travel_sessions_v13';
const completedTravelSessionsMemory = new Set<string>();

function hydrateCompletedSessions(): Set<string> {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return completedTravelSessionsMemory;
  }
  try {
    const raw = window.sessionStorage.getItem(COMPLETED_SESSIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        for (const id of parsed) {
          if (typeof id === 'string') completedTravelSessionsMemory.add(id);
        }
      }
    }
  } catch {
    // Ignore storage read errors in restricted iframe sandboxes
  }
  return completedTravelSessionsMemory;
}

export function markTravelSessionCompleted(sessionId: string | null | undefined): void {
  if (!sessionId) return;
  const set = hydrateCompletedSessions();
  set.add(sessionId);
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const recent = Array.from(set).slice(-32);
      window.sessionStorage.setItem(COMPLETED_SESSIONS_STORAGE_KEY, JSON.stringify(recent));
    } catch {
      // Ignore storage write errors
    }
  }
}

export function isTravelSessionCompleted(sessionId: string | null | undefined): boolean {
  if (!sessionId) return false;
  return hydrateCompletedSessions().has(sessionId);
}

export function resetCompletedTravelSessionsForTest(): void {
  completedTravelSessionsMemory.clear();
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      window.sessionStorage.removeItem(COMPLETED_SESSIONS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

/**
 * TransportManager
 * Orchestrates the strict 15-step Pickup -> Hue Street Transit -> Arrival Drop-Off pipeline
 * backed by a monotonic TravelLifecycleStage machine (`PLANNING -> CONFIRMED -> BOARDING ->
 * IN_TRANSIT -> ARRIVING -> EXITING -> COMPLETED`) and single-fire completion ledger.
 */
export class TransportManager {
  public session: ActiveTransportSession | null = null;
  public readonly vehicles = new VehicleController();

  public getLifecycleStage(): TravelLifecycleStage {
    if (!this.session) return 'PLANNING';
    if (isTravelSessionCompleted(this.session.sessionId)) return 'COMPLETED';
    return mapPhaseToTravelLifecycle(this.session.phase);
  }

  public startJourney(params: {
    route: TravelRouteSpec;
    mode: TransportModeId;
    pointCost: number;
    scaledDurationSec: number;
    entryX?: number;
    roadY?: number;
  }): ActiveTransportSession {
    const vehicle = this.vehicles.createVehicleState(
      params.mode,
      params.entryX ?? -260,
      params.roadY ?? 816,
      false,
    );

    const session: ActiveTransportSession = {
      sessionId: `trip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      routeId: params.route.id,
      destinationStationId: params.route.destinationStationId,
      destinationRoute: params.route.destinationRoute,
      destinationName: params.route.destinationName,
      mode: params.mode,
      pointCost: params.pointCost,
      phase: 'STEP_02_SHOW_PICKUP_MARKER',
      viewMode: 'EXTERIOR_FOLLOW',
      transitProgress: 0,
      scaledDurationSec: Math.max(6, params.scaledDurationSec),
      elapsedTransitSec: 0,
      canSkipLongRoad: false,
      skippedLongRoad: false,
      vehicle,
      startedAtIso: new Date().toISOString(),
    };

    this.session = session;
    return session;
  }

  public restoreSession(session: ActiveTransportSession | null): void {
    if (!session || isTravelSessionCompleted(session.sessionId)) {
      this.session = null;
      return;
    }
    this.session = { ...session, vehicle: { ...session.vehicle } };
  }

  public advancePhase(nextPhase: TransportPhase): ActiveTransportSession | null {
    if (!this.session) return null;
    if (isTravelSessionCompleted(this.session.sessionId)) {
      return this.session;
    }
    // Monotonic guard: never regress to an earlier phase for the same journey session
    const currentIdx = getTransportPhaseOrderIndex(this.session.phase);
    const nextIdx = getTransportPhaseOrderIndex(nextPhase);
    if (nextIdx < currentIdx) {
      return this.session;
    }
    this.session.phase = nextPhase;
    // Guarded Skip Long Road becomes available ONLY once boarded and on the road (Steps 9-10)
    this.session.canSkipLongRoad =
      nextPhase === 'STEP_09_STREET_TRANSIT' || nextPhase === 'STEP_10_TRANSIT_PROGRESS';
    if (
      nextPhase === 'STEP_14_RESTORE_CONTROL' ||
      nextPhase === 'STEP_15_WALK_TO_ENTRANCE'
    ) {
      markTravelSessionCompleted(this.session.sessionId);
    }
    return this.session;
  }

  public setViewMode(mode: VehicleViewMode): ActiveTransportSession | null {
    if (!this.session) return null;
    this.session.viewMode = mode;
    return this.session;
  }

  /**
   * Advances Steps 9-10 street transit progress; returns true ONCE when ready to enter Step 11 Arrival Drop-Off.
   */
  public tickStreetTransit(dt: number): {
    arrivedAtDropoff: boolean;
    progress: number;
  } {
    if (!this.session) return { arrivedAtDropoff: false, progress: 0 };
    if (
      this.session.phase !== 'STEP_09_STREET_TRANSIT' &&
      this.session.phase !== 'STEP_10_TRANSIT_PROGRESS'
    ) {
      return { arrivedAtDropoff: false, progress: this.session.transitProgress };
    }

    this.session.elapsedTransitSec += dt;
    this.session.transitProgress = Math.min(
      1,
      this.session.elapsedTransitSec / this.session.scaledDurationSec,
    );
    this.session.canSkipLongRoad = true;
    this.vehicles.tickTransitWheels(this.session.vehicle, 360, dt);

    if (
      this.session.phase === 'STEP_09_STREET_TRANSIT' &&
      this.session.transitProgress >= 0.35
    ) {
      this.session.phase = 'STEP_10_TRANSIT_PROGRESS';
    }

    if (this.session.transitProgress >= 1) {
      this.session.phase = 'STEP_11_ARRIVE_DROPOFF';
      this.session.canSkipLongRoad = false;
      this.session.vehicle.passengerBoarded = true;
      return { arrivedAtDropoff: true, progress: 1 };
    }

    return { arrivedAtDropoff: false, progress: this.session.transitProgress };
  }

  /**
   * Guarded Skip Long Road:
   * - REJECTED if student has not yet boarded (Steps 1-8).
   * - When allowed during Steps 9-10, jumps strictly to `STEP_11_ARRIVE_DROPOFF`
   *   so vehicle braking, door opening, alighting, and walking to entrance ALWAYS occur ONCE!
   */
  public skipLongRoad(): { allowed: boolean; session: ActiveTransportSession | null } {
    if (!this.session) return { allowed: false, session: null };
    const inRoadTransit =
      this.session.phase === 'STEP_09_STREET_TRANSIT' ||
      this.session.phase === 'STEP_10_TRANSIT_PROGRESS';
    if (!inRoadTransit) {
      return { allowed: false, session: this.session };
    }

    this.session.skippedLongRoad = true;
    this.session.transitProgress = 1;
    this.session.canSkipLongRoad = false;
    this.session.phase = 'STEP_11_ARRIVE_DROPOFF';
    this.session.vehicle.passengerBoarded = true;
    return { allowed: true, session: this.session };
  }

  public completeDropoff(): void {
    if (!this.session) return;
    this.session.phase = 'STEP_15_WALK_TO_ENTRANCE';
    this.session.canSkipLongRoad = false;
    this.session.vehicle.passengerBoarded = false;
    markTravelSessionCompleted(this.session.sessionId);
  }

  public clearSession(): void {
    this.session = null;
  }
}

export const transportManager = new TransportManager();
