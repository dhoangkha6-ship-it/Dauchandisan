import type {
  AiCompanionContext,
  AiCompanionResponse,
  HintLevel,
} from '../../shared/types/heritageGameplay.types';
import type { DiscoveryAndKnowledgeSystem } from '../discovery/DiscoverySystem';

const HINT_LEVEL_LABELS: Record<HintLevel, string> = {
  HINT_L1: 'Mức 1 · Gợi mở tư duy',
  HINT_L2: 'Mức 2 · Định hướng quan sát',
  HINT_L3: 'Mức 3 · Giải thích cơ sở',
  HINT_L4: 'Mức 4 · Phản hồi chi tiết',
};

/**
 * Phase 09 §28, §29, §30 & §31: Robot AI DẤU — Pedagogical Learning Companion.
 *
 * Strict Educational & Safety Boundaries:
 * - Never reveals full answers on first request (follows 4-level pedagogical scaffolding).
 * - Never completes quests or awards stamps via dialogue.
 * - Never fabricates historical citations or unverified facts.
 * - Explicitly discloses `AI CONNECTION REQUIRED` when operating on state-aware scripted scaffolding.
 */
export class AiLearningCompanion {
  private readonly discoverySystem: DiscoveryAndKnowledgeSystem;

  constructor(discoverySystem: DiscoveryAndKnowledgeSystem) {
    this.discoverySystem = discoverySystem;
  }

  public getScaffoldedHint(
    context: AiCompanionContext,
    requestedLevel: HintLevel,
  ): AiCompanionResponse {
    const grounding = this.discoverySystem.lookupGroundedResources(context.stationId);
    const activeQuest = context.activeQuest;
    const questState = context.questState;
    const incompleteObj = activeQuest?.objectives.find(
      (obj) => !questState?.objectives[obj.objectiveId]?.completed,
    );

    const disclosureBadge = 'AI CONNECTION REQUIRED · Gợi ý theo trạng thái nhiệm vụ';

    // Never jump directly to L4 detailed feedback before student has at least attempted or finished
    const hasCompletedOrAttempted =
      context.recentAttempts.length > 0 || questState?.state === 'COMPLETED';
    const effectiveLevel: HintLevel =
      requestedLevel === 'HINT_L4' && !hasCompletedOrAttempted ? 'HINT_L3' : requestedLevel;

    if (!activeQuest || !questState) {
      return {
        level: effectiveLevel,
        levelLabel: HINT_LEVEL_LABELS[effectiveLevel],
        message:
          'Hãy bắt đầu bằng cách quan sát không gian xung quanh và trò chuyện với nhân vật hướng dẫn tại điểm dừng chân này nhé!',
        guidingQuestion: 'Em chú ý thấy chi tiết hoặc nhân vật nào nổi bật nhất ở đây?',
        suggestedResource: grounding.notice,
        connectionStatus: 'SCRIPTED_STATE_FALLBACK',
        disclosureBadge,
      };
    }

    if (questState.state === 'COMPLETED') {
      return {
        level: 'HINT_L4',
        levelLabel: HINT_LEVEL_LABELS.HINT_L4,
        message: `Tuyệt vời! Em đã hoàn thành nhiệm vụ "${activeQuest.questTitle}" với ${context.unlockedDiscoveries.length} ghi nhận khám phá. Em có thể mở Sổ tay khám phá để xem lại ghi chép hoặc tiếp tục hành trình.`,
        guidingQuestion: 'Chi tiết nào trong trải nghiệm vừa rồi khiến em nhớ lâu nhất?',
        connectionStatus: 'SCRIPTED_STATE_FALLBACK',
        disclosureBadge,
      };
    }

    if (effectiveLevel === 'HINT_L1') {
      return {
        level: 'HINT_L1',
        levelLabel: HINT_LEVEL_LABELS.HINT_L1,
        message: incompleteObj
          ? `Hiện tại nhiệm vụ "${activeQuest.questTitle}" còn chặng "${incompleteObj.title}". Trước khi làm, em thử tự đặt câu hỏi xem manh mối nào trong không gian liên quan tới mục tiêu này nhé.`
          : `Em đang thực hiện nhiệm vụ "${activeQuest.questTitle}". Hãy quan sát kỹ từng chi tiết trong cảnh để tìm manh mối!`,
        guidingQuestion: 'Theo em, bước tiếp theo nên quan sát hay tương tác với đối tượng nào?',
        connectionStatus: 'SCRIPTED_STATE_FALLBACK',
        disclosureBadge,
      };
    }

    if (effectiveLevel === 'HINT_L2') {
      return {
        level: 'HINT_L2',
        levelLabel: HINT_LEVEL_LABELS.HINT_L2,
        message: incompleteObj
          ? `Định hướng cho mục tiêu "${incompleteObj.title}": ${incompleteObj.description}. Em cũng có thể mở lại Sổ tay khám phá (${context.unlockedDiscoveries.length} mục đã ghi nhận) để đối chiếu thông tin.`
          : 'Em hãy kiểm tra danh sách mục tiêu trong bảng Nhiệm vụ và tiến lại gần các điểm tương tác đang phát sáng nhẹ.',
        suggestedResource:
          grounding.matches[0]?.documentTitle ?? grounding.notice,
        connectionStatus: 'SCRIPTED_STATE_FALLBACK',
        disclosureBadge,
      };
    }

    if (effectiveLevel === 'HINT_L3') {
      const groundedExcerpt = grounding.matches[0]
        ? `Căn cứ tư liệu "${grounding.matches[0].documentTitle}": ${grounding.matches[0].approvedContent.slice(0, 180)}`
        : 'Tư liệu GDĐP chi tiết của trạm này chưa được nạp (CONTENT REQUIRED), nên Robot DẤU chỉ giải thích dựa trên mục tiêu thực hành hiện tại mà không tự bịa kiến thức lịch sử.';
      return {
        level: 'HINT_L3',
        levelLabel: HINT_LEVEL_LABELS.HINT_L3,
        message: `Cơ sở thực hiện cho "${activeQuest.questTitle}": ${activeQuest.learningObjective}. ${groundedExcerpt}`,
        guidingQuestion: 'Từ cơ sở trên, em đã sẵn sàng tự tay hoàn thành bước tiếp theo chưa?',
        suggestedResource: grounding.matches[0]?.sourceReference,
        connectionStatus: 'SCRIPTED_STATE_FALLBACK',
        disclosureBadge,
      };
    }

    // HINT_L4 — Detailed post-attempt reflection/feedback
    const lastAttempt = context.recentAttempts[context.recentAttempts.length - 1];
    return {
      level: 'HINT_L4',
      levelLabel: HINT_LEVEL_LABELS.HINT_L4,
      message: lastAttempt
        ? `Phản hồi chi tiết sau lượt chơi gần nhất: em đạt ${lastAttempt.score}/${lastAttempt.maximumScore} (${lastAttempt.correctActions} thao tác đúng, ${lastAttempt.incorrectActions} thao tác cần điều chỉnh). ${
            lastAttempt.completionStatus === 'PASSED'
              ? 'Em đã nắm vững mục tiêu và sẵn sàng tổng kết nhiệm vụ!'
              : 'Em hãy đối chiếu lại Sổ tay và thử lại — mỗi lần thử là một bước tiến mới!'
          }`
        : 'Em đã sẵn sàng hoàn tất nhiệm vụ và ghi lại điều ấn tượng vào Sổ tay khám phá.',
      connectionStatus: 'SCRIPTED_STATE_FALLBACK',
      disclosureBadge,
    };
  }

  /**
   * Answers free-form student questions safely without ever fabricating facts or granting stamps.
   */
  public answerGroundedQuestion(
    context: AiCompanionContext,
    studentQuestion: string,
  ): AiCompanionResponse {
    const trimmed = studentQuestion.trim();
    const grounding = this.discoverySystem.lookupGroundedResources(context.stationId, trimmed);
    const disclosureBadge = 'AI CONNECTION REQUIRED · Kiểm soát theo tư liệu đã duyệt';

    if (grounding.status === 'MATCHED' && grounding.matches.length > 0) {
      const top = grounding.matches[0];
      return {
        level: 'HINT_L3',
        levelLabel: 'Tra cứu tư liệu đã xác nhận',
        message: `Theo nguồn "${top.documentTitle}" (${top.sourceReference}${top.pageReference ? `, ${top.pageReference}` : ''}): ${top.approvedContent}`,
        suggestedResource: top.sourceReference,
        connectionStatus: 'SCRIPTED_STATE_FALLBACK',
        disclosureBadge,
      };
    }

    return {
      level: 'HINT_L1',
      levelLabel: 'Phản hồi minh bạch theo tư liệu',
      message:
        'Thông tin cho câu hỏi này chưa có trong bộ tài liệu Giáo dục địa phương đã được cung cấp cho hệ thống, nên Robot DẤU không tự suy đoán. Em hãy ghi câu hỏi này vào mục "Điều em còn băn khoăn" trong Sổ tay khám phá để trao đổi thêm cùng thầy cô nhé!',
      guidingQuestion: 'Em có muốn nhận gợi ý Mức 1 hoặc Mức 2 cho nhiệm vụ hiện tại không?',
      suggestedResource: grounding.notice,
      connectionStatus: 'SCRIPTED_STATE_FALLBACK',
      disclosureBadge,
    };
  }
}
