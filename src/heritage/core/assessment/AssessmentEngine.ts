import type {
  AssessmentFeedback,
  DiscoveryRecord,
  HintLevel,
  LearningReflectionRecord,
  MinigameAttemptResult,
  QuestRuntimeState,
} from '../../shared/types/heritageGameplay.types';

/**
 * Phase 09 §25, §26 & §27: Constructive Learning Assessment & Pedagogical Feedback Engine.
 *
 * Principles:
 * - Never punishes failure (no harsh Game Over, never revokes Passport or wipes progress).
 * - Never equates speed alone with mastery.
 * - Grounds every feedback statement strictly in real student actions & attempts.
 */
export function evaluateMinigameAttempt(
  result: MinigameAttemptResult,
  priorAttempts: readonly MinigameAttemptResult[] = [],
): AssessmentFeedback {
  const ratio = result.maximumScore > 0 ? result.score / result.maximumScore : 0;
  const passed = result.completionStatus === 'PASSED';

  const priorSameGame = priorAttempts.filter(
    (a) => a.gameId === result.gameId && a.attemptId !== result.attemptId,
  );
  const improved =
    priorSameGame.length > 0 &&
    result.score > Math.max(...priorSameGame.map((a) => a.score));

  const strengths: string[] = [];
  const improvements: string[] = [];
  const recommendedReview: string[] = [];

  if (result.correctActions > 0) {
    strengths.push(
      `Em đã thực hiện chính xác ${result.correctActions} thao tác học tập trong thử thách.`,
    );
  }
  if (result.completedObjectives.length > 0) {
    strengths.push(
      `Đã hoàn thành ${result.completedObjectives.length} mục tiêu cốt lõi của hoạt động.`,
    );
  }
  if (improved) {
    strengths.push('Kết quả lần này tiến bộ rõ rệt so với lần thử trước!');
  }

  if (!passed) {
    if (result.incorrectActions > 0) {
      improvements.push(
        `Còn ${result.incorrectActions} thao tác chưa khớp với tiêu chí — em có thể quan sát kỹ lại manh mối trước khi thử lại.`,
      );
    } else {
      improvements.push(
        'Em chưa hoàn thành đủ các mục tiêu của thử thách. Hãy dành thêm thời gian quan sát và thử lại nhé!',
      );
    }
    recommendedReview.push('Mở lại Sổ tay khám phá để đối chiếu các chi tiết vừa thu thập.');
    recommendedReview.push('Hỏi Robot DẤU để nhận gợi ý từng mức (từ gợi mở đến định hướng).');
  } else if (ratio < 1 && result.incorrectActions > 0) {
    improvements.push(
      'Em đã vượt qua yêu cầu! Em vẫn có thể thử lại bất kỳ lúc nào để đạt độ chính xác cao hơn.',
    );
  }

  const nextHintLevel: HintLevel = passed
    ? 'HINT_L4'
    : priorSameGame.length === 0
      ? 'HINT_L1'
      : priorSameGame.length === 1
        ? 'HINT_L2'
        : 'HINT_L3';

  return {
    passed,
    headline: passed
      ? 'Chúc mừng em đã hoàn thành thử thách học tập!'
      : 'Cơ hội khám phá thêm — Em có thể thử lại ngay!',
    strengths:
      strengths.length > 0
        ? strengths
        : ['Em đã chủ động tham gia và bước đầu làm quen với cơ chế thử thách.'],
    improvements,
    recommendedReview,
    nextHintLevel,
    canRetry: true,
  };
}

export interface StationLearningProcessSummary {
  completedQuests: number;
  totalQuests: number;
  totalAttempts: number;
  passedAttempts: number;
  discoveriesCount: number;
  reflectionsCount: number;
  averageAccuracyPercent: number | null;
}

export function summarizeLearningProcess(params: {
  quests: Record<string, QuestRuntimeState>;
  attempts: readonly MinigameAttemptResult[];
  discoveries: readonly DiscoveryRecord[];
  reflections: readonly LearningReflectionRecord[];
}): StationLearningProcessSummary {
  const questList = Object.values(params.quests);
  const completedQuests = questList.filter((q) => q.state === 'COMPLETED').length;
  const passedAttempts = params.attempts.filter((a) => a.completionStatus === 'PASSED').length;

  const totalActions = params.attempts.reduce(
    (acc, a) => acc + a.correctActions + a.incorrectActions,
    0,
  );
  const totalCorrect = params.attempts.reduce((acc, a) => acc + a.correctActions, 0);

  return {
    completedQuests,
    totalQuests: questList.length,
    totalAttempts: params.attempts.length,
    passedAttempts,
    discoveriesCount: params.discoveries.length,
    reflectionsCount: params.reflections.length,
    averageAccuracyPercent:
      totalActions > 0 ? Math.round((totalCorrect / totalActions) * 100) : null,
  };
}
