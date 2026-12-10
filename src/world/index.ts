export * from './types';
export { CollisionManager } from './CollisionManager';
export { NavigationManager } from './NavigationManager';
export {
  CameraController,
  SCENE_CAMERA_PRESETS,
  getSceneCameraPreset,
  type CameraState,
  type CameraViewMode,
  type SceneCameraPreset,
} from './CameraController';
export {
  CharacterController,
  WORLD_ADULT_SCALE_RATIO,
  computeWorldCharacterScale,
  oppositeDirection8,
  vectorToDirection8,
  type MovementInputState,
  type PlayerRuntimeState,
} from './CharacterController';
export { NPCController } from './NPCController';
export {
  ALLOWED_THCS_TRANSPORT_MODES,
  MAX_WALKING_DISTANCE_KM,
  TravelRouteManager,
  travelRouteManager,
} from './TravelRouteManager';
export { VehicleController } from './VehicleController';
export {
  TRANSPORT_PHASE_LABELS,
  TRANSPORT_PHASE_ORDER,
  TransportManager,
  getTransportPhaseOrderIndex,
  isTravelSessionCompleted,
  mapPhaseToTravelLifecycle,
  markTravelSessionCompleted,
  resetCompletedTravelSessionsForTest,
  transportManager,
  type TravelLifecycleStage,
} from './TransportManager';
export { InteractionManager, type NearestInteractableHit } from './InteractionManager';
export { ProgressManager, progressManager } from './ProgressManager';
export { WorldMapManager, worldMapManager, type MapLevelNode } from './WorldMapManager';
export {
  MissionManager,
  missionManager,
  type MissionLaunchDecision,
} from './MissionManager';
export { WORLD_REFERENCE_PHOTOS, WORLD_SCENE_CATALOG } from './sceneCatalog';
export { SceneManager } from './SceneManager';
export {
  canUseSceneDebug,
  clearSceneDebugOverride,
  computeCoverProjection,
  loadSceneDebugOverride,
  saveSceneDebugOverride,
  screenToWorldCoverCoord,
  type CoverProjectionMetrics,
} from './SceneDebugManager';
export {
  drawWorldSceneBackground,
  drawWorldSceneDepthProp,
  drawWorldSceneForeground,
  getWorldSceneDepthProps,
} from './render/drawWorldScenes';
export {
  drawUnifiedAvatar2D,
  drawUnifiedBicycleRider2D,
  drawUnifiedCabinBackView2D,
  drawUnifiedCabinWindowPassenger2D,
  resolveUnifiedAvatarProfile,
  type DrawUnifiedPlayerOptions,
  type UnifiedAvatarProfile,
} from './render/AvatarRenderer';
export * from './travel/travelTypes';
export {
  FPT_HUE_TO_HUE03_ROAD_SEQUENCE,
  REAL_HUE_JOURNEY_ROUTE_HUE03,
  getTravelRouteById,
  getTravelRouteDefinitionForStation,
  listRegisteredTravelRoutes,
  registerTravelRoute,
} from './travel/RouteRegistry';
export {
  TRAVEL_SCENE_ASSET_FILENAMES,
  getTravelSceneImage,
  preloadUpcomingTravelScenes,
  resolveTravelSceneAssetUrl,
} from './travel/SceneAssetRegistry';
export { TravelCamera, type TravelCameraState } from './travel/TravelCamera';
export {
  TravelController,
  claimTravelChargeOnce,
  hasChargedTravelId,
  hasCompletedRouteFirstRun,
  markRouteFirstRunCompleted,
  resetTravelControllerLedgersForTest,
  resolveTravelCharacterPose,
  type TravelControllerInit,
} from './travel/TravelController';
export {
  SCENE_MODE_POLICIES,
  getSceneModePolicy,
  resolveSceneMode,
  shouldRenderWorldCharacters,
  type SceneMode,
  type SceneModeInputFlags,
  type SceneModeRenderPolicy,
} from './SceneMode';
export {
  NPC_REGISTRY,
  getNpcById,
  resolveNpcProfile,
  type NpcGender,
  type NpcProfileRecord,
} from './NPCRegistry';
export {
  WorldTransform,
  findCollidingObstaclePolygon,
  isPointInWorldPolygon,
  sampleIsometricLanePath,
  type LaneSamplePose,
  type WorldTransformViewport,
} from './travel/WorldTransform';
export {
  ART_ASSET_REGISTRY,
  ISOMETRIC_VEHICLE_SPECS,
  getArtAssetBySceneId,
  type ArtAssetCategory,
  type ArtAssetRecord,
  type ArtAssetVerificationStatus,
  type IsometricVehicleAssetSpec,
} from './travel/ArtAssetRegistry';
export {
  drawIsometricVehicle34,
  drawVehicle2D,
  type DrawIsometricVehicle34Options,
} from './render/drawVehicle2D';


