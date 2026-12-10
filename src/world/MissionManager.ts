import type { SceneInteractable, WorldSceneId } from './types';

export interface MissionLaunchDecision {
  allowed: boolean;
  reason: string;
  targetStationId?: string;
}

/**
 * MissionManager
 * Strictly separates world exploration from mission execution:
 * - Arriving at any heritage site NEVER auto-opens a mission.
 * - Missions open ONLY after explicit interaction (E key or click) with a Guide NPC or designated entrance/exhibit.
 */
export class MissionManager {
  private unlockedByExplicitInteraction = new Set<string>();

  public canAutoOpenOnArrival(): false {
    return false;
  }

  public evaluateMissionTrigger(params: {
    sceneId: WorldSceneId;
    interactable: SceneInteractable;
    explicitUserAction: boolean;
  }): MissionLaunchDecision {
    if (!params.explicitUserAction) {
      return {
        allowed: false,
        reason: 'Nhiệm vụ chỉ mở khi học sinh chủ động tương tác với hướng dẫn viên hoặc điểm di sản.',
      };
    }

    if (
      params.interactable.kind !== 'NPC' &&
      params.interactable.kind !== 'MISSION_TRIGGER'
    ) {
      return {
        allowed: false,
        reason: 'Đối tượng này là vật thể quan sát/tư liệu, không kích hoạt nhiệm vụ.',
      };
    }

    if (params.sceneId === 'dai_noi_forecourt') {
      this.unlockedByExplicitInteraction.add('HUE-03');
      return {
        allowed: true,
        reason: 'Học sinh đã chủ động gặp Hướng dẫn viên / bước qua Cổng Ngọ Môn.',
        targetStationId: 'HUE-03',
      };
    }

    return {
      allowed: true,
      reason: 'Học sinh đã chủ động kích hoạt tương tác nhiệm vụ.',
    };
  }

  public hasExplicitlyUnlocked(stationId: string): boolean {
    return this.unlockedByExplicitInteraction.has(stationId);
  }
}

export const missionManager = new MissionManager();
