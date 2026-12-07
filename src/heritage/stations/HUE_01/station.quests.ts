import type { QuestDefinition } from '../../shared/types/heritageGameplay.types';
import { registerStationMission } from '../../../features/maps/hue/MissionIntegrationAdapter';
import { HUE01_COMPETENCY_MAPPINGS } from './station.config';

/**
 * Phase 10 §03, §05 & §14–§19: Exactly 05 Official Quests for Station 01 (`HUE-01`).
 *
 * Each mission maps directly to one independent Canvas minigame module (`H01_M01`..`H01_M05`)
 * and carries explicit `competencyMapping` aligned with the approved 5K framework.
 *
 * Notice: `prerequisites` are intentionally light so students may freely explore all 6 zones
 * while seeing the recommended pedagogical progression M01 → M05 (§21).
 */
export interface Hue01QuestDefinition extends QuestDefinition {
  missionNumber: 1 | 2 | 3 | 4 | 5;
  gameSubtitle: string;
  zoneId: 'ZONE_B' | 'ZONE_C' | 'ZONE_D' | 'ZONE_E' | 'ZONE_F';
  competencyMapping: (typeof HUE01_COMPETENCY_MAPPINGS)['H01_M01'];
}

export const HUE01_QUEST_DEFINITIONS: readonly Hue01QuestDefinition[] = [
  {
    questId: 'H01_M01',
    missionNumber: 1,
    stationId: 'HUE-01',
    questTitle: 'Khai quật bí mật',
    gameSubtitle: 'Vệt chổi dưới lòng đất',
    zoneId: 'ZONE_B',
    questNarrative:
      'Sử dụng chổi khảo cổ làm sạch 4 ô đất tại hố khai quật mô phỏng, quan sát và xác định công dụng của Rìu đá, Bôn đá, Cuốc đá và Đồ gốm.',
    learningObjective:
      'Nhận biết dấu tích cư dân cổ trên vùng đất Huế; phân biệt công cụ lao động bằng đá và vật dụng sinh hoạt bằng gốm.',
    curriculumReference: 'Tài liệu Giáo dục địa phương lớp 6, trang 15–17',
    fiveKCompetencies: HUE01_COMPETENCY_MAPPINGS.H01_M01.fiveKStages,
    competencyMapping: HUE01_COMPETENCY_MAPPINGS.H01_M01,
    questType: 'MINIGAME',
    required: true,
    prerequisites: [],
    objectives: [
      {
        objectiveId: 'OBJ_H01_M01_PLAY',
        type: 'COMPLETE_MINIGAME',
        title: 'Khai quật & xác định công dụng 4 hiện vật',
        description:
          'Làm lộ đủ 4 ô đất và xác định đúng công dụng của Rìu đá, Bôn đá, Cuốc đá và Đồ gốm.',
        targetId: 'H01_M01',
        requiredCount: 1,
        minScore: 4,
      },
    ],
    interactionTargets: ['ZONE_B_EXCAVATION_PIT', 'NPC_H01_ARCHAEOLOGIST'],
    associatedGameId: 'H01_M01',
    completionConditions: {
      requireAllMandatoryObjectives: true,
      minScore: 4,
    },
    feedbackRules: {
      onAccept: 'Tiến tới Khu vực B – Hố khai quật mô phỏng để cầm chổi khảo cổ.',
      onProgress: 'Em đã làm lộ một phần hiện vật, tiếp tục quét sạch cả 4 ô nhé!',
      onComplete: 'Tuyệt vời! Em đã khai quật và lưu hồ sơ 4 hiện vật đầu tiên vào Sổ tay khảo cổ.',
      onRetryHint: 'Hãy quan sát hình dáng lưỡi đá hay lòng gốm rỗng để phân biệt công cụ lao động và vật dụng sinh hoạt.',
    },
    rewardRules: {
      unlocksJournalEntryId: 'DISC-HUE-01-H01_M01',
      unlocksQuestIds: ['H01_M02'],
      contributesToStationStamp: true,
    },
  },
  {
    questId: 'H01_M02',
    missionNumber: 2,
    stationId: 'HUE-01',
    questTitle: 'Phân loại hiện vật',
    gameSubtitle: 'Phòng giám định bí ẩn',
    zoneId: 'ZONE_C',
    questNarrative:
      'Sử dụng kính lúp và thẻ xuất xứ trong phòng kiểm kê để phân loại 6 hiện vật về đúng 3 nhóm: Dấu tích thời nguyên thủy, Văn hóa Sa Huỳnh và Văn hóa Chăm-pa.',
    learningObjective:
      'Biết căn cứ vào đặc điểm, nơi phát hiện và ngữ cảnh khảo cổ (không chỉ nhìn chất liệu) để phân loại hiện vật.',
    curriculumReference: 'Tài liệu Giáo dục địa phương lớp 6, trang 15–21 và 24–26',
    fiveKCompetencies: HUE01_COMPETENCY_MAPPINGS.H01_M02.fiveKStages,
    competencyMapping: HUE01_COMPETENCY_MAPPINGS.H01_M02,
    questType: 'MINIGAME',
    required: true,
    prerequisites: [],
    objectives: [
      {
        objectiveId: 'OBJ_H01_M02_PLAY',
        type: 'COMPLETE_MINIGAME',
        title: 'Phân loại chính xác 6/6 hiện vật khảo cổ',
        description:
          'Kiểm tra thông tin xuất xứ và đặt đúng cả 6 hiện vật vào 3 khay lưu trữ bảo tàng.',
        targetId: 'H01_M02',
        requiredCount: 1,
        minScore: 6,
      },
    ],
    interactionTargets: ['ZONE_C_ANALYSIS_LAB'],
    associatedGameId: 'H01_M02',
    completionConditions: {
      requireAllMandatoryObjectives: true,
      minScore: 6,
    },
    feedbackRules: {
      onAccept: 'Di chuyển đến Khu vực C – Khu kiểm kê hiện vật để mở phòng giám định.',
      onComplete: 'Xuất sắc! 6/6 hiện vật đã được phân loại chính xác dựa trên xuất xứ và ngữ cảnh văn hóa.',
      onRetryHint: 'Đừng chỉ dựa vào chất liệu đá hay đất nung — hãy đọc kỹ địa điểm phát hiện trên thẻ xuất xứ.',
    },
    rewardRules: {
      unlocksJournalEntryId: 'DISC-HUE-01-H01_M02',
      unlocksQuestIds: ['H01_M03'],
      contributesToStationStamp: true,
    },
  },
  {
    questId: 'H01_M03',
    missionNumber: 3,
    stationId: 'HUE-01',
    questTitle: 'Phục dựng cổ vật',
    gameSubtitle: 'Những mảnh ghép của quá khứ',
    zoneId: 'ZONE_D',
    questNarrative:
      'Ghép và xoay 90° cho 6 mảnh gốm để hoàn thiện mô hình mộ chum văn hóa Sa Huỳnh, mở hồ sơ Cồn Ràng – Cửa Thiềng và hoàn thành 3 câu kiểm tra trọng tâm.',
    learningObjective:
      'Nhận biết mộ chum gắn với văn hóa Sa Huỳnh tại Cồn Ràng, Cửa Thiềng và hiểu ý nghĩa của đồ tùy táng.',
    curriculumReference: 'Tài liệu Giáo dục địa phương lớp 6, trang 18–21',
    fiveKCompetencies: HUE01_COMPETENCY_MAPPINGS.H01_M03.fiveKStages,
    competencyMapping: HUE01_COMPETENCY_MAPPINGS.H01_M03,
    questType: 'MINIGAME',
    required: true,
    prerequisites: [],
    objectives: [
      {
        objectiveId: 'OBJ_H01_M03_PLAY',
        type: 'COMPLETE_MINIGAME',
        title: 'Phục dựng mô hình mộ chum & hoàn thành 3 câu kiểm tra',
        description:
          'Ghép đúng 6/6 mảnh gốm mộ chum, đọc hồ sơ Cồn Ràng – Cửa Thiềng và hoàn thành 3 câu kiểm tra (câu 3 lưu rubric cho giáo viên).',
        targetId: 'H01_M03',
        requiredCount: 1,
        minScore: 9,
      },
    ],
    interactionTargets: ['ZONE_D_RESTORATION_BENCH'],
    associatedGameId: 'H01_M03',
    completionConditions: {
      requireAllMandatoryObjectives: true,
      minScore: 9,
    },
    feedbackRules: {
      onAccept: 'Tới Khu vực D – Xưởng phục dựng để bắt đầu ghép các mảnh gốm.',
      onComplete: 'Em đã hoàn thành bản mô phỏng phục dựng mộ chum Sa Huỳnh và lưu hồ sơ nghiên cứu!',
      onRetryHint: 'Quan sát đường cong cổ chum và dải hoa văn ngang để xoay mảnh đúng chiều trước khi đặt vào ô.',
    },
    rewardRules: {
      unlocksJournalEntryId: 'DISC-HUE-01-H01_M03',
      unlocksQuestIds: ['H01_M04'],
      contributesToStationStamp: true,
    },
  },
  {
    questId: 'H01_M04',
    missionNumber: 4,
    stationId: 'HUE-01',
    questTitle: 'Dấu vết thời gian',
    gameSubtitle: 'Dòng chảy ký ức',
    zoneId: 'ZONE_E',
    questNarrative:
      'Sắp xếp 3 dấu mốc lịch sử theo trình tự tương đối trên cuộn giấy cổ và ghép đúng 3 cụm minh chứng hiện vật tương ứng.',
    learningObjective:
      'Sắp xếp trình tự tương đối giữa cư dân nguyên thủy, văn hóa Sa Huỳnh và Lâm Ấp – Chăm-pa; nhận biết sự tiếp nối và giao thoa văn hóa.',
    curriculumReference: 'Tài liệu Giáo dục địa phương lớp 6, trang 15–27',
    fiveKCompetencies: HUE01_COMPETENCY_MAPPINGS.H01_M04.fiveKStages,
    competencyMapping: HUE01_COMPETENCY_MAPPINGS.H01_M04,
    questType: 'MINIGAME',
    required: true,
    prerequisites: [],
    objectives: [
      {
        objectiveId: 'OBJ_H01_M04_PLAY',
        type: 'COMPLETE_MINIGAME',
        title: 'Khôi phục dòng thời gian 3 giai đoạn & 3 minh chứng',
        description:
          'Sắp xếp đúng 3 mốc lịch sử tương đối và ghép đúng 3 hồ sơ minh chứng hiện vật.',
        targetId: 'H01_M04',
        requiredCount: 1,
        minScore: 6,
      },
    ],
    interactionTargets: ['ZONE_E_TIMELINE_PAVILION'],
    associatedGameId: 'H01_M04',
    completionConditions: {
      requireAllMandatoryObjectives: true,
      minScore: 6,
    },
    feedbackRules: {
      onAccept: 'Tới Khu vực E – Không gian dòng thời gian để mở cuộn giấy lịch sử.',
      onComplete: 'Dòng chảy ký ức vùng đất Huế cổ đã được khôi phục rõ ràng và mạch lạc!',
      onRetryHint: 'Nhớ đối chiếu trình tự: công cụ đá thời nguyên thủy → thời đại kim khí Sa Huỳnh → dấu tích Lâm Ấp & Chăm-pa.',
    },
    rewardRules: {
      unlocksJournalEntryId: 'DISC-HUE-01-H01_M04',
      unlocksQuestIds: ['H01_M05'],
      contributesToStationStamp: true,
    },
  },
  {
    questId: 'H01_M05',
    missionNumber: 5,
    stationId: 'HUE-01',
    questTitle: 'Giải mã kiến trúc Chăm',
    gameSubtitle: 'Những bí mật trên viên gạch cổ',
    zoneId: 'ZONE_F',
    questNarrative:
      'Quan sát Tháp Phú Diên và mở album tư liệu về Tháp đôi Liễu Cốc, Thành Lồi, Bệ thờ Vân Trạch Hòa; sử dụng kính lúp khám phá 4 hotspot và ghép đúng đặc điểm tiêu biểu.',
    learningObjective:
      'Nhận biết các dấu tích kiến trúc và điêu khắc Chăm-pa tại Huế; hình thành ý thức bảo tồn di sản.',
    curriculumReference: 'Tài liệu Giáo dục địa phương lớp 6, trang 23–27',
    fiveKCompetencies: HUE01_COMPETENCY_MAPPINGS.H01_M05.fiveKStages,
    competencyMapping: HUE01_COMPETENCY_MAPPINGS.H01_M05,
    questType: 'MINIGAME',
    required: true,
    prerequisites: [],
    objectives: [
      {
        objectiveId: 'OBJ_H01_M05_PLAY',
        type: 'COMPLETE_MINIGAME',
        title: 'Khám phá 4 hotspot tư liệu & ghép đúng 4 đặc điểm Chăm-pa',
        description:
          'Mở đủ 4 điểm quan sát kiến trúc – hiện vật Chăm-pa và ghép đúng 4 đặc điểm đặc trưng.',
        targetId: 'H01_M05',
        requiredCount: 1,
        minScore: 8,
      },
    ],
    interactionTargets: ['ZONE_F_PHU_DIEN_OBSERVATORY'],
    associatedGameId: 'H01_M05',
    completionConditions: {
      requireAllMandatoryObjectives: true,
      minScore: 8,
    },
    feedbackRules: {
      onAccept: 'Di chuyển đến Khu vực F – Điểm quan sát Tháp Phú Diên & Album Chăm-pa.',
      onComplete: 'Chúc mừng em giải mã xong 4 dấu tích Chăm-pa tại Huế! Hãy gặp lại Nhà khảo cổ học để tổng kết và khắc dấu.',
      onRetryHint: 'Dùng kính lúp soi từng thẻ tư liệu để tìm chi tiết mặt bằng chữ nhật, hai tháp gần nhau, bờ thành quân sự hay bệ thờ đá.',
    },
    rewardRules: {
      unlocksJournalEntryId: 'DISC-HUE-01-H01_M05',
      contributesToStationStamp: true,
    },
  },
];

let registeredOnce = false;

/**
 * Registers Station 01's 5 official missions into Phase 08's `MissionIntegrationAdapter`
 * without altering Stations 02..08.
 */
export function ensureHue01MissionsRegistered(): void {
  if (registeredOnce) return;
  registeredOnce = true;

  for (const q of HUE01_QUEST_DEFINITIONS) {
    registerStationMission({
      missionId: q.questId,
      stationId: 'HUE-01',
      stage5K: q.fiveKCompetencies[0] ?? 'K2',
      learningObjective: q.learningObjective,
      contentSource: q.curriculumReference,
      interactionType: 'CANVAS_LEARNING_GAME',
      gameModuleId: q.associatedGameId ?? q.questId,
      scoringRule: {
        maxScore: q.completionConditions.minScore ?? 1,
        passingScore: q.completionConditions.minScore ?? 1,
      },
      completionRule: {
        requiresAllSteps: true,
        verifiableServerSide: true,
      },
      feedbackTemplate: {
        success: q.feedbackRules.onComplete,
        retryHint: q.feedbackRules.onRetryHint ?? q.feedbackRules.onAccept ?? 'Hãy quan sát kỹ tư liệu và thử lại nhé!',
      },
      rewardEligibility: {
        contributesToStampId: 'STAMP-HUE-01',
        awardsStampDirectly: false,
      },
    });
  }
}
