import type { HeritageStationSpec } from './HeritageStationRegistry';
import { getHeritageStationById } from './HeritageStationRegistry';

/**
 * Phase 08 §24 Learning Mission & 45-Canvas-Game Integration Adapter.
 *
 * Preserves the official 5K Learning Framework (K1–K5) already established in DẤU CHÂN DI SẢN.
 * Provides a clean, extensible contract so future phases can register independent Canvas learning
 * games per station WITHOUT replacing them with a generic quiz template or generating 45 placeholder pages.
 */

export type FiveKStageCode = 'K1' | 'K2' | 'K3' | 'K4' | 'K5';

export interface FiveKStageDescriptor {
  code: FiveKStageCode;
  label: string;
  pedagogicalRole: string;
}

export const OFFICIAL_FIVE_K_FRAMEWORK: readonly FiveKStageDescriptor[] = [
  { code: 'K1', label: 'Khởi hành', pedagogicalRole: 'Quan sát không gian di sản & kích hoạt tò mò' },
  { code: 'K2', label: 'Khám phá', pedagogicalRole: 'Tìm hiểu tư liệu, hội thoại & tìm manh mối' },
  { code: 'K3', label: 'Kiểm chứng', pedagogicalRole: 'Giải mã thông tin & thử thách Canvas độc lập' },
  { code: 'K4', label: 'Kết nối', pedagogicalRole: 'Liên hệ lịch sử – địa lí – văn hóa địa phương' },
  { code: 'K5', label: 'Khắc dấu', pedagogicalRole: 'Tổng kết kiến thức & đủ điều kiện nhận con dấu' },
] as const;

export type MissionInteractionType =
  | 'ENVIRONMENT_OBSERVATION'
  | 'DOCUMENT_EXPLORATION'
  | 'NPC_DIALOGUE'
  | 'CLUE_HUNT'
  | 'INFORMATION_DECODE'
  | 'CANVAS_LEARNING_GAME'
  | 'SYNTHESIS_REFLECTION';

export interface RegisteredMissionSpec {
  missionId: string;
  stationId: string;
  stage5K: FiveKStageCode;
  learningObjective: string;
  contentSource: string;
  interactionType: MissionInteractionType;
  gameModuleId: string | null;
  scoringRule: {
    maxScore: number;
    passingScore: number;
  };
  completionRule: {
    requiresAllSteps: boolean;
    verifiableServerSide: boolean;
  };
  feedbackTemplate: {
    success: string;
    retryHint: string;
  };
  rewardEligibility: {
    contributesToStampId: string;
    awardsStampDirectly: boolean;
  };
}

export interface StationTransitionReadiness {
  stationId: string;
  canEnterGameplayScene: boolean;
  reason: 'READY' | 'PASSPORT_REQUIRED' | 'CONTENT_PENDING' | 'INVALID_STATION';
  targetRoute: string | null;
  registeredMissionCount: number;
  expected5KStages: readonly FiveKStageDescriptor[];
  message: string;
}

/**
 * Decoupled runtime mission registry.
 * Empty in Phase 08 by strict scope limitation (§34); future Phase 09+ modules call `registerStationMission`.
 */
const missionRegistry = new Map<string, RegisteredMissionSpec[]>();

export function registerStationMission(spec: RegisteredMissionSpec): void {
  const existing = missionRegistry.get(spec.stationId) ?? [];
  if (existing.some((m) => m.missionId === spec.missionId)) return;
  missionRegistry.set(spec.stationId, [...existing, spec]);
}

export function getRegisteredMissionsForStation(stationId: string): readonly RegisteredMissionSpec[] {
  return missionRegistry.get(stationId) ?? [];
}

/**
 * Evaluates whether a student can transition from the Hue 3D World Map into a station gameplay scene
 * (Phase 08 §21 Step 5 & §22 Destination Transition System).
 * Never routes to a blank screen or non-existent page.
 */
export function evaluateStationTransitionReadiness(params: {
  stationId: string;
  passportIssued: boolean;
}): StationTransitionReadiness {
  const station: HeritageStationSpec | null = getHeritageStationById(params.stationId);
  if (!station) {
    return {
      stationId: params.stationId,
      canEnterGameplayScene: false,
      reason: 'INVALID_STATION',
      targetRoute: null,
      registeredMissionCount: 0,
      expected5KStages: OFFICIAL_FIVE_K_FRAMEWORK,
      message: 'Mã trạm không tồn tại trong bản đồ di sản Huế.',
    };
  }

  if (!params.passportIssued) {
    return {
      stationId: station.stationId,
      canEnterGameplayScene: false,
      reason: 'PASSPORT_REQUIRED',
      targetRoute: null,
      registeredMissionCount: getRegisteredMissionsForStation(station.stationId).length,
      expected5KStages: OFFICIAL_FIVE_K_FRAMEWORK,
      message: 'Bạn cần nhận Hộ chiếu Di sản tại Thư viện FPT School Huế trước khi vào trạm khám phá.',
    };
  }

  const missions = getRegisteredMissionsForStation(station.stationId);
  if (station.availabilityStatus === 'CONTENT_PENDING' && missions.length === 0) {
    return {
      stationId: station.stationId,
      canEnterGameplayScene: false,
      reason: 'CONTENT_PENDING',
      targetRoute: station.sceneRoute,
      registeredMissionCount: 0,
      expected5KStages: OFFICIAL_FIVE_K_FRAMEWORK,
      message:
        'Không gian trải nghiệm 3D và bộ nhiệm vụ 5K của trạm này đang chờ tích hợp tư liệu Giáo dục địa phương chính thức ở Phase tiếp theo.',
    };
  }

  return {
    stationId: station.stationId,
    canEnterGameplayScene: true,
    reason: 'READY',
    targetRoute: station.sceneRoute,
    registeredMissionCount: missions.length,
    expected5KStages: OFFICIAL_FIVE_K_FRAMEWORK,
    message: 'Trạm khám phá đã sẵn sàng chuyển cảnh.',
  };
}
