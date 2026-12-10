export interface Vec2 {
  x: number;
  y: number;
}

export type Direction8 = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export type CharacterAnimState =
  | 'IDLE'
  | 'WALK'
  | 'JOG'
  | 'TURN'
  | 'TALK'
  | 'SIT_READ'
  | 'OPEN_DOOR'
  | 'BOARD_VEHICLE'
  | 'RIDE_VEHICLE'
  | 'ALIGHT_VEHICLE'
  | 'INSPECT_ARTIFACT'
  | 'WAVE';

export type MapLevelId =
  | 'LEVEL_1_VIETNAM'
  | 'LEVEL_2_HUE_CITY'
  | 'LEVEL_3_LOCATION'
  | 'LEVEL_4_INTERIOR';

export type WorldSceneId =
  | 'fpt_library'
  | 'fpt_lobby'
  | 'fpt_campus'
  | 'dai_noi_forecourt';

export type WorldZoneKind =
  | 'WALKABLE'
  | 'COLLISION'
  | 'INTERACTION'
  | 'TRANSITION'
  | 'VEHICLE_STOP'
  | 'SEAT';

export interface WorldZonePolygon {
  id: string;
  label: string;
  kind: WorldZoneKind;
  polygon: readonly Vec2[];
  targetSceneId?: WorldSceneId;
  targetSpawnId?: string;
}

export interface SpawnPoint {
  id: string;
  position: Vec2;
  facing: Direction8;
}

export type NpcArchetype =
  | 'STUDENT'
  | 'TEACHER'
  | 'LIBRARIAN'
  | 'GUARD'
  | 'GUIDE'
  | 'VISITOR'
  | 'DRIVER'
  | 'ARTISAN'
  | 'CITIZEN';

export type NpcActivityState = 'IDLE' | 'WALK' | 'READ' | 'TALK' | 'WAVE';

export interface SceneNpcBlueprint {
  id: string;
  name: string;
  role: string;
  archetype: NpcArchetype;
  isAdult: boolean;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  skinTone: string;
  spawnPosition: Vec2;
  defaultFacing: Direction8;
  defaultActivity: NpcActivityState;
  patrolWaypoints?: readonly Vec2[];
  walkSpeed?: number;
  pauseSeconds?: number;
  speechLines?: readonly string[];
  interactionId?: string;
}

export type NpcInteractionLifecycle =
  | 'IDLE'
  | 'WALKING'
  | 'APPROACHING_NPC'
  | 'FACING_NPC'
  | 'TALKING';

export interface SceneScaleConfig {
  /** Scene-level multiplier calibrated to doors, desks, counters, and architecture */
  baseCharacterScale: number;
  /** Scale multiplier when standing closest to the camera (bottom of walkable floor) */
  nearScale: number;
  /** Scale multiplier when standing farthest from the camera (top of walkable floor) */
  farScale: number;
  /** Perspective depth strength (0 = pure orthographic, 0.2..0.45 = 3/4 perspective) */
  perspectiveDepth: number;
  /** Reference visual height in world pixels for a THCS student (~1.54m, ~65-78% of doorway) */
  referenceHeight: number;
  /** Normalized feet anchor within sprite frame (0.5 = horizontal center, 1.0 = bottom sole) */
  feetAnchor: { x: number; y: number };
  /** Walkable Y range used for continuous perspective interpolation */
  minY: number;
  maxY: number;
  projectionMode: 'PERSPECTIVE' | 'ORTHOGRAPHIC';
}

export interface SceneDepthProp {
  id: string;
  label: string;
  /** Foot/front-bottom Y coordinate in world space for strict Y-sorting with characters */
  depthY: number;
  bounds: { x: number; y: number; width: number; height: number };
}

export interface SceneDebugOverride {
  sceneId: string;
  baseCharacterScale?: number;
  nearScale?: number;
  farScale?: number;
  disabledCollisionIds?: string[];
  interactStandOverrides?: Record<string, Vec2>;
}

export interface RuntimeNpcEntity extends SceneNpcBlueprint {
  position: Vec2;
  facing: Direction8;
  activity: NpcActivityState;
  waypointIndex: number;
  pauseTimer: number;
  walkCyclePhase: number;
  speechTimer: number;
  activeSpeechBubble: string | null;
  inConversationWithPlayer?: boolean;
}

export type InteractableKind =
  | 'NPC'
  | 'OBJECT'
  | 'DOOR'
  | 'SEAT'
  | 'TRANSPORT_STOP'
  | 'MISSION_TRIGGER';

export interface SceneInteractable {
  id: string;
  label: string;
  prompt: string;
  kind: InteractableKind;
  position: Vec2;
  standPoint?: Vec2;
  interactRadius: number;
  targetSceneId?: WorldSceneId;
  targetSpawnId?: string;
  seatAnchor?: Vec2;
  seatFacing?: Direction8;
  referencePhotoUrl?: string;
  description?: string;
}

export interface VehicleStopLane {
  id: string;
  label: string;
  roadY: number;
  curbY: number;
  entryX: number;
  stopX: number;
  exitX: number;
  doorStandPoint: Vec2;
}

export interface WorldSceneDefinition {
  id: WorldSceneId;
  level: MapLevelId;
  title: string;
  subtitle: string;
  worldWidth: number;
  worldHeight: number;
  scaleConfig: SceneScaleConfig;
  defaultSpawnId: string;
  spawnPoints: Record<string, SpawnPoint>;
  walkableZones: readonly WorldZonePolygon[];
  collisionZones: readonly WorldZonePolygon[];
  transitionZones: readonly WorldZonePolygon[];
  interactables: readonly SceneInteractable[];
  npcs: readonly SceneNpcBlueprint[];
  vehicleLane?: VehicleStopLane;
  referencePhotos: readonly string[];
}

export type TransportModeId =
  | 'WALK'
  | 'BICYCLE'
  | 'SCHOOL_SHUTTLE'
  | 'BUS'
  | 'CYCLO'
  | 'ELECTRIC_CAR'
  | 'TAXI'
  | 'DRAGON_BOAT';

export interface TransportOptionSpec {
  mode: TransportModeId;
  label: string;
  subtitle: string;
  traits?: string;
  routeType?: 'ROAD' | 'WATERWAY';
  pointCost: number;
  speedKmh: number;
  scaledDurationSec: number;
  realMinutesApprox: number | null;
  disabled: boolean;
  disabledReason?: string;
  recommended?: boolean;
}

export interface TravelRouteSpec {
  id: string;
  originId: string;
  originName: string;
  destinationStationId: string;
  destinationName: string;
  destinationRoute: string;
  verifiedRoadDistanceKm: number | null;
  distanceLabel: string;
  isDistanceVerified: boolean;
  directDistanceKm: number | null;
  routeSummary: string;
  waypointsLabels: readonly string[];
  pickupStopLabel: string;
  dropoffStopLabel: string;
  verifiedRouteMapImage?: string;
}

export type TransportPhase =
  | 'IDLE'
  | 'STEP_01_SELECT_DESTINATION'
  | 'STEP_02_SHOW_PICKUP_MARKER'
  | 'STEP_03_WALK_TO_PICKUP'
  | 'STEP_04_VEHICLE_APPROACH'
  | 'STEP_05_VEHICLE_STOP'
  | 'STEP_06_DOOR_OPEN'
  | 'STEP_07_WALK_TO_DOOR'
  | 'STEP_08_BOARDING'
  | 'STEP_09_STREET_TRANSIT'
  | 'STEP_10_TRANSIT_PROGRESS'
  | 'STEP_11_ARRIVE_DROPOFF'
  | 'STEP_12_DROPOFF_DOOR_OPEN'
  | 'STEP_13_ALIGHTING'
  | 'STEP_14_RESTORE_CONTROL'
  | 'STEP_15_WALK_TO_ENTRANCE';

export type VehicleViewMode = 'EXTERIOR_FOLLOW' | 'INTERIOR_WINDOW';

export interface VehicleRuntimeState {
  mode: TransportModeId;
  x: number;
  y: number;
  speedPxPerSec: number;
  wheelAngleRad: number;
  doorOpenProgress: number; // 0 = closed, 1 = open
  facingRight: boolean;
  headlightsOn: boolean;
  passengerBoarded: boolean;
}

export interface ActiveTransportSession {
  sessionId: string;
  routeId: string;
  destinationStationId: string;
  destinationRoute: string;
  destinationName: string;
  mode: TransportModeId;
  pointCost: number;
  phase: TransportPhase;
  viewMode: VehicleViewMode;
  transitProgress: number; // 0..1
  scaledDurationSec: number;
  elapsedTransitSec: number;
  canSkipLongRoad: boolean;
  skippedLongRoad: boolean;
  vehicle: VehicleRuntimeState;
  startedAtIso: string;
}

export interface PersistedWorldProgress {
  userId: string;
  currentSceneId: WorldSceneId;
  playerPosition: Vec2;
  playerFacing: Direction8;
  journeyPoints: number;
  passportIssued: boolean;
  visitedScenes: WorldSceneId[];
  interactedIds: string[];
  activeTransport: ActiveTransportSession | null;
  updatedAtIso: string;
}
