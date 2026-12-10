import type { TransportModeId } from '../types';
import { getTravelRouteDefinitionForStation } from './RouteRegistry';
import type {
  TravelCharacterPose,
  TravelLandmarkNote,
  TravelLifecycleState,
  TravelRouteDefinition,
  TravelSceneConfig,
  TravelSpeedMultiplier,
  TravelTickSnapshot,
} from './travelTypes';

const LIFECYCLE_ORDER: readonly TravelLifecycleState[] = [
  'IDLE',
  'SELECTING',
  'CONFIRMED',
  'BOARDING',
  'TRAVELING',
  'ARRIVING',
  'EXITING',
  'WALKING_TO_STATION',
  'COMPLETED',
];

const CHARGED_TRAVEL_STORAGE_KEY = 'dcds_v131_charged_travel_ids';
const COMPLETED_ROUTE_STORAGE_KEY = 'dcds_v131_completed_routes';

const chargedTravelIds = new Set<string>();
const completedRouteIds = new Set<string>();

function hydrateStorageSet(key: string, target: Set<string>): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string') target.add(item);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function persistStorageSet(key: string, target: Set<string>): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(Array.from(target).slice(-40)));
  } catch {
    // ignore storage errors
  }
}

/**
 * Single-charge ledger: guarantees a unique travelId can NEVER deduct Xu/Journey Points twice.
 * Returns true ONLY on the first call for a given travelId; false on any duplicate retry.
 */
export function claimTravelChargeOnce(travelId: string): boolean {
  hydrateStorageSet(CHARGED_TRAVEL_STORAGE_KEY, chargedTravelIds);
  if (chargedTravelIds.has(travelId)) {
    return false;
  }
  chargedTravelIds.add(travelId);
  persistStorageSet(CHARGED_TRAVEL_STORAGE_KEY, chargedTravelIds);
  return true;
}

export function hasChargedTravelId(travelId: string): boolean {
  hydrateStorageSet(CHARGED_TRAVEL_STORAGE_KEY, chargedTravelIds);
  return chargedTravelIds.has(travelId);
}

/**
 * Tracks whether the student has already completed the first full exploratory run of a route,
 * preventing duplicate XP/exploration bonuses on repeat trips.
 */
export function hasCompletedRouteFirstRun(routeId: string): boolean {
  hydrateStorageSet(COMPLETED_ROUTE_STORAGE_KEY, completedRouteIds);
  return completedRouteIds.has(routeId);
}

export function markRouteFirstRunCompleted(routeId: string): boolean {
  hydrateStorageSet(COMPLETED_ROUTE_STORAGE_KEY, completedRouteIds);
  const isFirstCompletion = !completedRouteIds.has(routeId);
  completedRouteIds.add(routeId);
  persistStorageSet(COMPLETED_ROUTE_STORAGE_KEY, completedRouteIds);
  return isFirstCompletion;
}

export function resetTravelControllerLedgersForTest(): void {
  chargedTravelIds.clear();
  completedRouteIds.clear();
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      window.sessionStorage.removeItem(CHARGED_TRAVEL_STORAGE_KEY);
      window.sessionStorage.removeItem(COMPLETED_ROUTE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

/**
 * Maps current travel lifecycle state + vehicle mode into the unified TravelCharacterPose.
 */
export function resolveTravelCharacterPose(
  state: TravelLifecycleState,
  mode: TransportModeId,
): TravelCharacterPose {
  if (state === 'BOARDING') return 'BOARD_VEHICLE';
  if (state === 'EXITING') return 'EXIT_VEHICLE';
  if (state === 'WALKING_TO_STATION') return 'WALK_TO_DESTINATION';
  if (state === 'TRAVELING' || state === 'ARRIVING') {
    if (mode === 'BICYCLE') return 'RIDE_BICYCLE';
    if (mode === 'TAXI' || mode === 'ELECTRIC_CAR' || mode === 'CYCLO') return 'SIT_ELECTRIC_CAR';
    if (mode === 'SCHOOL_SHUTTLE' || mode === 'BUS' || mode === 'DRAGON_BOAT') return 'SIT_BUS';
  }
  return 'WALK';
}

export interface TravelControllerInit {
  travelId: string;
  stationId: string;
  destinationName?: string;
  mode: TransportModeId;
  /** Optional explicit duration override; defaults to route's 53s first-run duration scaled by vehicle */
  totalDurationSec?: number;
  initialProgress?: number;
}

/**
 * TravelController
 * Single authoritative controller for the continuous 9-scene Real Hue Journey.
 * - Strict monotonic state transitions (no duplicate boarding/arrival/exit).
 * - Smooth scene-to-scene timeline with transition blend window (no PowerPoint jump cuts).
 * - Deceleration curves on roundabouts (T04, T06) and safe curb braking at Ngọ Môn (T09).
 * - Supports 1x / 2x playback speed and single-fire Skip -> ARRIVING.
 */
export class TravelController {
  public readonly travelId: string;
  public readonly route: TravelRouteDefinition;
  public readonly mode: TransportModeId;
  public readonly totalDurationSec: number;

  private state: TravelLifecycleState = 'TRAVELING';
  private elapsedSec = 0;
  private worldScrollPx = 0;
  private speedMultiplier: TravelSpeedMultiplier = 1;
  private paused = false;
  private arrivalEmitted = false;
  private readonly sceneCumulativeEnd: readonly number[];

  constructor(init: TravelControllerInit) {
    this.travelId = init.travelId;
    this.route = getTravelRouteDefinitionForStation(init.stationId, init.destinationName);
    this.mode = init.mode;

    const baseDuration = this.route.defaultTotalDurationSec;
    this.totalDurationSec = Math.max(8, init.totalDurationSec ?? baseDuration);

    const clampedInit = Math.max(0, Math.min(0.99, init.initialProgress ?? 0));
    this.elapsedSec = clampedInit * this.totalDurationSec;

    // Precompute normalized cumulative scene end boundaries [0..1]
    const totalWeight = this.route.scenes.reduce((acc, s) => acc + s.durationSec, 0) || 1;
    let running = 0;
    this.sceneCumulativeEnd = this.route.scenes.map((s) => {
      running += s.durationSec / totalWeight;
      return running;
    });
  }

  public getState(): TravelLifecycleState {
    return this.state;
  }

  public getSpeedMultiplier(): TravelSpeedMultiplier {
    return this.speedMultiplier;
  }

  public setSpeedMultiplier(multiplier: TravelSpeedMultiplier): void {
    this.speedMultiplier = multiplier;
  }

  public toggleSpeedMultiplier(): TravelSpeedMultiplier {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    return this.speedMultiplier;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
  }

  public togglePause(): boolean {
    this.paused = !this.paused;
    return this.paused;
  }

  public transitionState(next: TravelLifecycleState): boolean {
    const currIdx = LIFECYCLE_ORDER.indexOf(this.state);
    const nextIdx = LIFECYCLE_ORDER.indexOf(next);
    if (nextIdx <= currIdx) {
      return false;
    }
    this.state = next;
    return true;
  }

  public skipToDestination(): TravelTickSnapshot {
    this.elapsedSec = this.totalDurationSec;
    this.transitionState('ARRIVING');
    this.arrivalEmitted = true;
    markRouteFirstRunCompleted(this.route.routeId);
    return this.getSnapshot();
  }

  public tick(dt: number): TravelTickSnapshot {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    if (this.state === 'TRAVELING' && !this.paused) {
      const scaledDt = safeDt * this.speedMultiplier;
      this.elapsedSec = Math.min(this.totalDurationSec, this.elapsedSec + scaledDt);

      const snapBeforeScroll = this.computeSceneSlice();
      const speedFactor = this.computeEffectiveSpeedFactor(
        snapBeforeScroll.scene,
        snapBeforeScroll.sceneProgress,
      );
      const basePxPerSec = this.mode === 'BICYCLE' ? 235 : this.mode === 'TAXI' ? 355 : 310;
      this.worldScrollPx += basePxPerSec * speedFactor * scaledDt;

      if (this.elapsedSec >= this.totalDurationSec && !this.arrivalEmitted) {
        this.transitionState('ARRIVING');
        this.arrivalEmitted = true;
        markRouteFirstRunCompleted(this.route.routeId);
      }
    }
    return this.getSnapshot();
  }

  private computeSceneSlice(): {
    globalProgress: number;
    sceneIndex: number;
    scene: TravelSceneConfig;
    nextScene: TravelSceneConfig | null;
    sceneProgress: number;
    transitionBlend: number;
  } {
    const globalProgress = Math.max(0, Math.min(1, this.elapsedSec / this.totalDurationSec));
    let sceneIndex = this.route.scenes.length - 1;
    let sceneStart = 0;
    let sceneEnd = 1;

    for (let i = 0; i < this.sceneCumulativeEnd.length; i += 1) {
      const end = this.sceneCumulativeEnd[i];
      const start = i === 0 ? 0 : this.sceneCumulativeEnd[i - 1];
      if (globalProgress <= end || i === this.sceneCumulativeEnd.length - 1) {
        sceneIndex = i;
        sceneStart = start;
        sceneEnd = end;
        break;
      }
    }

    const span = Math.max(0.0001, sceneEnd - sceneStart);
    const sceneProgress = Math.max(0, Math.min(1, (globalProgress - sceneStart) / span));
    const scene = this.route.scenes[sceneIndex];
    const nextScene =
      sceneIndex + 1 < this.route.scenes.length ? this.route.scenes[sceneIndex + 1] : null;

    let transitionBlend = 0;
    if (nextScene && sceneProgress >= scene.transitionAnchor) {
      const t = (sceneProgress - scene.transitionAnchor) / Math.max(0.01, 1 - scene.transitionAnchor);
      // Smoothstep easing for zero hard-cut scene blending
      transitionBlend = t * t * (3 - 2 * t);
    }

    return { globalProgress, sceneIndex, scene, nextScene, sceneProgress, transitionBlend };
  }

  private computeEffectiveSpeedFactor(scene: TravelSceneConfig, sceneProgress: number): number {
    // Gentle departure acceleration at T01 start
    if (scene.sceneId === 'T01' && sceneProgress < 0.25) {
      return 0.45 + (sceneProgress / 0.25) * 0.55;
    }
    // Gentle deceleration braking to full curb stop before Ngọ Môn pedestrian plaza on T09
    if (scene.isPedestrianDropoffApproach && sceneProgress > 0.65) {
      const brakeT = (sceneProgress - 0.65) / 0.35;
      return Math.max(0.08, 1 - brakeT * 0.92);
    }
    // Roundabout / Citadel archway smooth mid-scene slowdown
    const midSlowdown =
      1 - Math.sin(sceneProgress * Math.PI) * (1 - scene.roadPath.turnSpeedFactor);
    return Math.max(0.45, midSlowdown);
  }

  private resolveActiveLandmark(
    scene: TravelSceneConfig,
    sceneProgress: number,
  ): TravelLandmarkNote | null {
    if (scene.landmarkLabels.length === 0) return null;
    for (let i = scene.landmarkLabels.length - 1; i >= 0; i -= 1) {
      const lm = scene.landmarkLabels[i];
      if (sceneProgress >= lm.triggerAtSceneProgress && sceneProgress <= lm.triggerAtSceneProgress + 0.38) {
        return lm;
      }
    }
    return null;
  }

  public getSnapshot(): TravelTickSnapshot {
    const slice = this.computeSceneSlice();
    const effectiveSpeedFactor = this.computeEffectiveSpeedFactor(
      slice.scene,
      slice.sceneProgress,
    );
    return {
      travelId: this.travelId,
      routeId: this.route.routeId,
      state: this.state,
      mode: this.mode,
      characterPose: resolveTravelCharacterPose(this.state, this.mode),
      globalProgress: slice.globalProgress,
      elapsedSec: this.elapsedSec,
      totalDurationSec: this.totalDurationSec,
      sceneIndex: slice.sceneIndex,
      scene: slice.scene,
      nextScene: slice.nextScene,
      sceneProgress: slice.sceneProgress,
      transitionBlend: slice.transitionBlend,
      effectiveSpeedFactor,
      worldScrollPx: this.worldScrollPx,
      activeLandmark: this.resolveActiveLandmark(slice.scene, slice.sceneProgress),
      arrivedAtDropoff: this.state === 'ARRIVING' || this.state === 'COMPLETED',
      isPaused: this.paused,
    };
  }
}
