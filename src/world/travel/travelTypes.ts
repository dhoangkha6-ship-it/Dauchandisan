import type { TransportModeId } from '../types';

/**
 * V13.1 Monotonic Travel Lifecycle State Machine.
 * Every journey progresses strictly forward; no stage may regress or replay.
 */
export type TravelLifecycleState =
  | 'IDLE'
  | 'SELECTING'
  | 'CONFIRMED'
  | 'BOARDING'
  | 'TRAVELING'
  | 'ARRIVING'
  | 'EXITING'
  | 'WALKING_TO_STATION'
  | 'COMPLETED';

/**
 * Unified student animation pose identifiers across the travel flow.
 * Supports existing THCS modes plus optional Cyclo & Electric Car rendering states.
 */
export type TravelCharacterPose =
  | 'WALK'
  | 'BOARD_VEHICLE'
  | 'RIDE_BICYCLE'
  | 'SIT_CYCLO'
  | 'SIT_BUS'
  | 'SIT_ELECTRIC_CAR'
  | 'EXIT_VEHICLE'
  | 'WALK_TO_DESTINATION';

export type TravelSceneId =
  | 'T01'
  | 'T02'
  | 'T03'
  | 'T04'
  | 'T05'
  | 'T06'
  | 'T07'
  | 'T08'
  | 'T09';

export type TravelSpeedMultiplier = 1 | 2;

export type ForegroundMaskKind =
  | 'CAMPUS_GATE_TREES'
  | 'SUBURBAN_HEDGES'
  | 'PALM_MEDIAN_POLES'
  | 'ROUNDABOUT_TREES'
  | 'URBAN_SHADE_TREES'
  | 'PHU_XUAN_STRAIGHT_RAILING'
  | 'CUA_NGAN_BRICK_ARCH'
  | 'CITADEL_ANCIENT_TREES';

export type RoadSurfaceStyle =
  | 'CAMPUS_PAVED'
  | 'SUBURBAN_ASPHALT'
  | 'BOULEVARD_ASPHALT'
  | 'URBAN_ASPHALT'
  | 'CONCRETE_BRIDGE_DECK'
  | 'CITADEL_STONE_ROAD';

export interface TravelBackgroundLayerSpec {
  id: string;
  role: 'FAR_SKY_HORIZON' | 'MID_ARCHITECTURE_PLATE' | 'GROUND_ROAD' | 'FOREGROUND_OCCLUSION';
  parallaxSpeed: number;
  description: string;
}

export interface TravelAnchorPoint {
  x: number;
  y: number;
}

export interface TravelPathCurve {
  startX: number;
  startY: number;
  midX: number;
  midY: number;
  endX: number;
  endY: number;
  /** Gentle roundabout / turn slowdown multiplier (0.55..1.0) */
  turnSpeedFactor: number;
  /** Subtle visual banking/curve sway in pixels */
  lateralCurvePx: number;
}

export interface TravelCollisionGuard {
  id: string;
  label: string;
  minY: number;
  maxY: number;
  preventsOffRoad: boolean;
  preventsWaterCrossingWithoutBridge: boolean;
  preventsWallPenetration: boolean;
}

export interface TravelScaleProfile {
  vehicleScale: number;
  roadHorizonY: number;
  vehicleLaneY: number;
  plateAnchorY: number;
}

export interface TravelCameraProfile {
  zoom: number;
  panY: number;
  leadX: number;
  /** Brief natural dip in ambient light when passing under Cửa Ngăn brick vault */
  archTunnelShadowPeak: number;
}

export interface TravelLandmarkNote {
  id: string;
  title: string;
  subtitle: string;
  triggerAtSceneProgress: number;
}

export type VehicleDirection8 = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export type TravelCameraMode = 'TRAVEL_FOLLOW' | 'BOARDING_LOCKED' | 'EXITING_LOCKED';

export type IsometricVehicleKind =
  | 'BICYCLE'
  | 'CYCLO'
  | 'SCHOOL_SHUTTLE'
  | 'FPT_SHUTTLE'
  | 'PUBLIC_BUS'
  | 'BUS'
  | 'ELECTRIC_CAR'
  | 'TAXI'
  | 'DRAGON_BOAT';

export interface WorldPoint2D {
  x: number;
  y: number;
}

export interface WorldPolygon2D {
  id: string;
  label: string;
  kind: 'MEDIAN' | 'SIDEWALK' | 'BUILDING' | 'WATER' | 'TREES' | 'FOREGROUND_MASK';
  points: readonly WorldPoint2D[];
}

export interface IsometricLaneWaypoint {
  x: number;
  y: number;
  /** Depth perspective scale multiplier (0.50 far -> 1.15 near) */
  perspectiveScale: number;
}

export interface CameraBoundsRect {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * V13.3 Unified Isometric Scene Geometry.
 * Single coordinate space (1600x900 logical world units) shared by background plate,
 * asphalt carriageway, vehicle path, pedestrian sidewalk, obstacles, foreground masks, and camera.
 */
export interface TravelWorldSceneGeometry {
  worldWidth: number;
  worldHeight: number;
  /** Meters per logical world unit */
  worldScale: number;
  groundPlane: readonly WorldPoint2D[];
  roadGeometry: readonly WorldPoint2D[];
  roadCenterline: readonly WorldPoint2D[];
  vehicleLanePath: readonly IsometricLaneWaypoint[];
  pedestrianPath: readonly WorldPoint2D[];
  obstaclePolygons: readonly WorldPolygon2D[];
  foregroundMasks: readonly WorldPolygon2D[];
  entryAnchor: WorldPoint2D;
  exitAnchor: WorldPoint2D;
  cameraBounds: CameraBoundsRect;
  /** Default camera follow zoom for smooth tracking along the isometric roadway */
  cameraFollowZoom: number;
}

export interface TravelSceneConfig {
  sceneId: TravelSceneId;
  routeId: string;
  title: string;
  roadName: string;
  /** Short clean road sign label shown on TravelHUD when entering this segment (V14.0 §04) */
  roadSignLabel?: string;
  /** Verified turn hint shown before transitioning to the next road segment (V14.0 §04) */
  turnInstruction?: string;
  /** Canonical turn direction at end of segment (V15.3 §13) */
  turnDirection?: 'STRAIGHT' | 'LEFT' | 'RIGHT' | 'ROUNDABOUT_EXIT_3' | 'ARRIVE';
  /** Verified segment distance label from Google Maps (e.g. "550 m", "5,1 km") */
  segmentDistanceLabel?: string;
  durationSec: number;
  environmentSummary: string;
  sourceVideoTimestamp: string;
  referenceAsset: string;
  roadSurface: RoadSurfaceStyle;
  isBridgeCrossing: boolean;
  isCitadelGatePassage: boolean;
  isPedestrianDropoffApproach: boolean;
  backgroundLayers: readonly TravelBackgroundLayerSpec[];
  roadPath: TravelPathCurve;
  vehiclePath: TravelPathCurve;
  entryAnchor: TravelAnchorPoint;
  exitAnchor: TravelAnchorPoint;
  transitionAnchor: number;
  scaleProfile: TravelScaleProfile;
  cameraProfile: TravelCameraProfile;
  collisionAreas: readonly TravelCollisionGuard[];
  foregroundMasks: readonly ForegroundMaskKind[];
  landmarkLabels: readonly TravelLandmarkNote[];
  minimapStartPct: number;
  minimapEndPct: number;
  /** V13.3 Unified 3/4 isometric scene geometry (when present, replaces legacy split-screen road rendering) */
  worldGeometry?: TravelWorldSceneGeometry;
}

export interface MinimapWaypoint {
  id: string;
  label: string;
  /** Normalized 0..1 coordinates on illustrative 2D Hue route minimap (NOT GIS coordinates) */
  x: number;
  y: number;
  sceneId: TravelSceneId;
  isMajorLandmark?: boolean;
}

export interface TravelRouteDefinition {
  routeId: string;
  origin: string;
  destination: string;
  stationId: string;
  referenceDistanceKm: number | null;
  referenceDrivingMinutes: number | null;
  source: string;
  /** Verified Google Maps source URL when available (V15.3 §10 & §13) */
  sourceUrl?: string;
  verificationStatus?: 'VERIFIED_GOOGLE_MAPS' | 'VERIFIED_VIDEO_ROUTE' | 'SIMULATED_GEOMETRY';
  /** Always explicitly discloses that the 2D minimap spline is illustrative, not GIS-certified */
  isIllustrativeRouteMap: boolean;
  illustrativeMapDisclaimer: string;
  roadSequence: readonly string[];
  scenes: readonly TravelSceneConfig[];
  defaultTotalDurationSec: number;
  minimapWaypoints: readonly MinimapWaypoint[];
}

export interface TravelTickSnapshot {
  travelId: string;
  routeId: string;
  state: TravelLifecycleState;
  mode: TransportModeId;
  characterPose: TravelCharacterPose;
  globalProgress: number;
  elapsedSec: number;
  totalDurationSec: number;
  sceneIndex: number;
  scene: TravelSceneConfig;
  nextScene: TravelSceneConfig | null;
  sceneProgress: number;
  /** 0..1 smooth cross-transition blend into nextScene near scene end */
  transitionBlend: number;
  /** Effective speed factor (accounts for roundabout deceleration and Ngọ Môn braking) */
  effectiveSpeedFactor: number;
  /** Distance scrolled in world px for wheel/road sync */
  worldScrollPx: number;
  /** Active educational landmark note (if within window) */
  activeLandmark: TravelLandmarkNote | null;
  arrivedAtDropoff: boolean;
  /** True when the player paused the journey via TravelHUD */
  isPaused?: boolean;
}
