import { ROUTES } from '../constants/routes';
import type { MapLevelId, WorldSceneId } from './types';

export interface MapLevelNode {
  level: MapLevelId;
  title: string;
  route: string;
  parentLevel: MapLevelId | null;
}

const LEVEL_REGISTRY: Record<MapLevelId, MapLevelNode> = {
  LEVEL_1_VIETNAM: {
    level: 'LEVEL_1_VIETNAM',
    title: 'Bản đồ Việt Nam',
    route: ROUTES.STUDENT_WORLD_MAP,
    parentLevel: null,
  },
  LEVEL_2_HUE_CITY: {
    level: 'LEVEL_2_HUE_CITY',
    title: 'Bản đồ Thành phố Huế',
    route: ROUTES.STUDENT_MAP_HUE,
    parentLevel: 'LEVEL_1_VIETNAM',
  },
  LEVEL_3_LOCATION: {
    level: 'LEVEL_3_LOCATION',
    title: 'Khám phá Địa điểm',
    route: ROUTES.STUDENT_SCHOOL,
    parentLevel: 'LEVEL_2_HUE_CITY',
  },
  LEVEL_4_INTERIOR: {
    level: 'LEVEL_4_INTERIOR',
    title: 'Không gian Nội thất',
    route: ROUTES.STUDENT_LIBRARY,
    parentLevel: 'LEVEL_3_LOCATION',
  },
};

/**
 * WorldMapManager
 * Coordinates the 4-level hierarchical map architecture:
 * Level 1 (Vietnam) -> Level 2 (Hue City) -> Level 3 (Location Exploration) -> Level 4 (Interior).
 */
export class WorldMapManager {
  public getLevelForScene(sceneId: WorldSceneId): MapLevelId {
    if (sceneId === 'fpt_library' || sceneId === 'fpt_lobby') {
      return 'LEVEL_4_INTERIOR';
    }
    return 'LEVEL_3_LOCATION';
  }

  public getLevelMetadata(level: MapLevelId): MapLevelNode {
    return LEVEL_REGISTRY[level];
  }

  public getHierarchyTrail(sceneId: WorldSceneId): readonly MapLevelNode[] {
    const leaf = this.getLevelForScene(sceneId);
    const trail: MapLevelNode[] = [];
    let cursor: MapLevelId | null = leaf;
    while (cursor) {
      const node: MapLevelNode = LEVEL_REGISTRY[cursor];
      trail.unshift(node);
      cursor = node.parentLevel;
    }
    return trail;
  }
}

export const worldMapManager = new WorldMapManager();
