import type { QuestDefinition } from '../shared/types/heritageGameplay.types';

/**
 * Phase 09 §49: Reusable Quest Definition Template for Phase 10+.
 * Enforces mandatory objective verification, 5K competency mapping, and curriculum grounding.
 */
export function createQuestDefinitionTemplate(params: {
  questId: string;
  stationId: string;
  questTitle: string;
  learningObjective: string;
  curriculumReference: string;
  associatedGameId?: string;
}): QuestDefinition {
  return {
    questId: params.questId,
    stationId: params.stationId,
    questTitle: params.questTitle,
    questNarrative: 'CONTENT REQUIRED — Kịch bản dẫn dắt nhiệm vụ theo tài liệu GDĐP.',
    learningObjective: params.learningObjective,
    curriculumReference: params.curriculumReference,
    fiveKCompetencies: ['K1', 'K2', 'K3', 'K4', 'K5'],
    questType: 'MAIN',
    required: true,
    prerequisites: [],
    objectives: [
      {
        objectiveId: `${params.questId}_OBJ_OBSERVE`,
        type: 'OBSERVE_OBJECT',
        title: 'Quan sát tư liệu / hiện vật chính',
        description: 'CONTENT REQUIRED — Hướng dẫn quan sát không gian di sản.',
        targetId: `${params.stationId}_OBJ_01`,
        flexibleOrder: true,
      },
      ...(params.associatedGameId
        ? [
            {
              objectiveId: `${params.questId}_OBJ_GAME`,
              type: 'COMPLETE_MINIGAME' as const,
              title: 'Hoàn thành trò chơi thực hành Canvas',
              description: 'Hoàn thành mục tiêu tối thiểu của trò chơi học tập (cho phép thử lại không trừ điểm).',
              targetId: params.associatedGameId,
              flexibleOrder: true,
            },
          ]
        : []),
      {
        objectiveId: `${params.questId}_OBJ_REFLECT`,
        type: 'REFLECT_ON_LEARNING',
        title: 'Phản tư & đề xuất hành động bảo tồn',
        description: 'Ghi chép phản tư vào Sổ tay khám phá.',
        targetId: params.stationId,
        flexibleOrder: true,
      },
    ],
    interactionTargets: [],
    associatedGameId: params.associatedGameId,
    completionConditions: {
      requireAllMandatoryObjectives: true,
      requiresReflection: true,
    },
    feedbackRules: {
      onAccept: 'Em đã tiếp nhận nhiệm vụ khám phá.',
      onComplete: 'Chúc mừng em đã hoàn thành toàn bộ mục tiêu của nhiệm vụ!',
    },
    rewardRules: {
      contributesToStationStamp: true,
    },
  };
}
