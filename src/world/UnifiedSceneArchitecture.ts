/**
 * MASTER PATCH V15.3 §05 & §06 — Unified 9-Layer 2D Scene Architecture.
 * Standardizes rendering order, world units, and anti-collage integrity across all 8 Hue stations
 * and school/campus spaces without creating parallel game engines.
 */

export type UnifiedSceneLayerId =
  | 'LAYER_01_SKY_ATMOSPHERE'
  | 'LAYER_02_TERRAIN_GROUND'
  | 'LAYER_03_WATER'
  | 'LAYER_04_ARCHITECTURE'
  | 'LAYER_05_ENV_OBJECTS'
  | 'LAYER_06_CHARACTERS_VEHICLES'
  | 'LAYER_07_FOREGROUND_OCCLUSION'
  | 'LAYER_08_EFFECTS'
  | 'LAYER_09_INTERFACE';

export interface UnifiedSceneLayerSpec {
  id: UnifiedSceneLayerId;
  order: number;
  label: string;
  participatesInWorldCoords: boolean;
}

export const UNIFIED_SCENE_LAYERS: readonly UnifiedSceneLayerSpec[] = [
  { id: 'LAYER_01_SKY_ATMOSPHERE', order: 1, label: 'Sky & Atmosphere', participatesInWorldCoords: true },
  { id: 'LAYER_02_TERRAIN_GROUND', order: 2, label: 'Terrain & Ground', participatesInWorldCoords: true },
  { id: 'LAYER_03_WATER', order: 3, label: 'Water & Reflections', participatesInWorldCoords: true },
  { id: 'LAYER_04_ARCHITECTURE', order: 4, label: 'Architecture & Structures', participatesInWorldCoords: true },
  { id: 'LAYER_05_ENV_OBJECTS', order: 5, label: 'Environmental Objects & Props', participatesInWorldCoords: true },
  { id: 'LAYER_06_CHARACTERS_VEHICLES', order: 6, label: 'Characters, NPCs & Vehicles', participatesInWorldCoords: true },
  { id: 'LAYER_07_FOREGROUND_OCCLUSION', order: 7, label: 'Foreground & Occlusion Masks', participatesInWorldCoords: true },
  { id: 'LAYER_08_EFFECTS', order: 8, label: 'Shadows, Dust, Leaves & Light FX', participatesInWorldCoords: true },
  { id: 'LAYER_09_INTERFACE', order: 9, label: 'HUD, Passport, Wallet & Dialogue UI', participatesInWorldCoords: false },
] as const;

export interface UnifiedStationWorldManifest {
  stationId: string;
  landmarkName: string;
  projection: 'ORTHOGRAPHIC_2D' | 'ISOMETRIC_34_2D';
  worldWidth: number;
  worldHeight: number;
  usesFullBleedIllustratedPlate: boolean;
  usesRectangularPhotoPaste: false;
  usesPrimitiveGeometryPlaceholders: false;
  hasWalkableAndCollisionPolygons: boolean;
  hidesWorldCharactersInMission: boolean;
  preserves3DArtifactViewer: boolean;
}

export const UNIFIED_STATION_WORLD_MANIFESTS: readonly UnifiedStationWorldManifest[] = [
  {
    stationId: 'HUE-01',
    landmarkName: 'Tháp Phú Diên',
    projection: 'ISOMETRIC_34_2D',
    worldWidth: 1600,
    worldHeight: 900,
    usesFullBleedIllustratedPlate: true,
    usesRectangularPhotoPaste: false,
    usesPrimitiveGeometryPlaceholders: false,
    hasWalkableAndCollisionPolygons: true,
    hidesWorldCharactersInMission: true,
    preserves3DArtifactViewer: true,
  },
  {
    stationId: 'HUE-02',
    landmarkName: 'Trung tâm Văn hóa Huyền Trân',
    projection: 'ISOMETRIC_34_2D',
    worldWidth: 1600,
    worldHeight: 900,
    usesFullBleedIllustratedPlate: true,
    usesRectangularPhotoPaste: false,
    usesPrimitiveGeometryPlaceholders: false,
    hasWalkableAndCollisionPolygons: true,
    hidesWorldCharactersInMission: true,
    preserves3DArtifactViewer: true,
  },
  {
    stationId: 'HUE-03',
    landmarkName: 'Ngọ Môn – Đại Nội Huế',
    projection: 'ISOMETRIC_34_2D',
    worldWidth: 1600,
    worldHeight: 900,
    usesFullBleedIllustratedPlate: true,
    usesRectangularPhotoPaste: false,
    usesPrimitiveGeometryPlaceholders: false,
    hasWalkableAndCollisionPolygons: true,
    hidesWorldCharactersInMission: true,
    preserves3DArtifactViewer: true,
  },
  {
    stationId: 'HUE-04',
    landmarkName: 'Bảo tàng Hồ Chí Minh tại Huế',
    projection: 'ISOMETRIC_34_2D',
    worldWidth: 1600,
    worldHeight: 900,
    usesFullBleedIllustratedPlate: true,
    usesRectangularPhotoPaste: false,
    usesPrimitiveGeometryPlaceholders: false,
    hasWalkableAndCollisionPolygons: true,
    hidesWorldCharactersInMission: true,
    preserves3DArtifactViewer: true,
  },
  {
    stationId: 'HUE-05',
    landmarkName: 'Tranh làng Sình – Nghệ nhân Kỳ Hữu Phước',
    projection: 'ISOMETRIC_34_2D',
    worldWidth: 1600,
    worldHeight: 900,
    usesFullBleedIllustratedPlate: true,
    usesRectangularPhotoPaste: false,
    usesPrimitiveGeometryPlaceholders: false,
    hasWalkableAndCollisionPolygons: true,
    hidesWorldCharactersInMission: true,
    preserves3DArtifactViewer: true,
  },
  {
    stationId: 'HUE-06',
    landmarkName: 'Bến thuyền Tòa Khâm',
    projection: 'ISOMETRIC_34_2D',
    worldWidth: 1600,
    worldHeight: 900,
    usesFullBleedIllustratedPlate: true,
    usesRectangularPhotoPaste: false,
    usesPrimitiveGeometryPlaceholders: false,
    hasWalkableAndCollisionPolygons: true,
    hidesWorldCharactersInMission: true,
    preserves3DArtifactViewer: true,
  },
  {
    stationId: 'HUE-07',
    landmarkName: 'Rừng ngập mặn Rú Chá',
    projection: 'ISOMETRIC_34_2D',
    worldWidth: 1600,
    worldHeight: 900,
    usesFullBleedIllustratedPlate: true,
    usesRectangularPhotoPaste: false,
    usesPrimitiveGeometryPlaceholders: false,
    hasWalkableAndCollisionPolygons: true,
    hidesWorldCharactersInMission: true,
    preserves3DArtifactViewer: true,
  },
  {
    stationId: 'HUE-08',
    landmarkName: 'Công viên Thương Bạc',
    projection: 'ISOMETRIC_34_2D',
    worldWidth: 1600,
    worldHeight: 900,
    usesFullBleedIllustratedPlate: true,
    usesRectangularPhotoPaste: false,
    usesPrimitiveGeometryPlaceholders: false,
    hasWalkableAndCollisionPolygons: true,
    hidesWorldCharactersInMission: true,
    preserves3DArtifactViewer: true,
  },
] as const;
