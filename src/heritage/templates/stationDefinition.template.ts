import type { StationDefinition } from '../shared/types/heritageGameplay.types';

/**
 * Phase 09 §49: Reusable Station Definition Template for Phase 10+ (8 Huế Heritage Stations).
 * Replace placeholder `CONTENT REQUIRED` and `ASSET REQUIRED` values ONLY with officially
 * approved Giáo dục địa phương lớp 6–7–8 packages and art assets.
 */
export function createStationDefinitionTemplate(params: {
  stationId: string;
  stationNumber: string;
  slotNumber: number;
  mapPosition: { x: number; z: number };
}): StationDefinition {
  const entrySceneId = `${params.stationId}_SCENE_01`;
  return {
    stationId: params.stationId,
    stationNumber: params.stationNumber,
    title: `Trạm khám phá ${params.stationNumber} (CONTENT REQUIRED)`,
    description: 'CONTENT REQUIRED — Mô tả di sản theo tài liệu Giáo dục địa phương đã phê duyệt.',
    sourceReferences: ['CONTENT REQUIRED — Trích dẫn GDĐP lớp 6–7–8'],
    mapPosition: params.mapPosition,
    entrySceneId,
    scenes: {
      [entrySceneId]: {
        sceneId: entrySceneId,
        stationId: params.stationId,
        title: `Không gian mở đầu Trạm ${params.stationNumber}`,
        subtitle: 'ASSET REQUIRED',
        renderMode: 'CONTENT_PENDING',
        environmentAssetPath: '',
        environmentAssetStatus: 'ASSET_REQUIRED',
        spawnPoint: { x: 50, y: 78 },
        walkBounds: { minX: 12, maxX: 88, minY: 64, maxY: 88 },
        cameraConfig: {
          fovOrPerspective: 1450,
          characterHeightPercentRange: [25, 35],
        },
        npcs: [],
        interactiveObjects: [],
        connectedScenes: [],
        requiredAssets: [],
        entryConditions: {
          requiresPassport: true,
        },
      },
    },
    dialogueScripts: {},
    quests: [],
    minigameIds: [],
    completionPolicy: {
      requiredQuestIds: [],
      requiresReflection: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampDefinition: {
      stampId: `STAMP-HUE-${params.stationNumber}`,
      slotNumber: params.slotNumber,
      designStatus: 'ASSET_REQUIRED',
      label: `Con dấu Trạm ${params.stationNumber}`,
    },
    availabilityStatus: 'CONTENT_PENDING',
  };
}
