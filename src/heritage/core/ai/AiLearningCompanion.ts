import type {
  AiCompanionContext,
  AiCompanionResponse,
  HintLevel,
} from '../../shared/types/heritageGameplay.types';
import type { DiscoveryAndKnowledgeSystem } from '../discovery/DiscoverySystem';
import {
  getStationCitations,
  searchGroundedKnowledge,
} from '../../curriculum/curriculumRepository';
import {
  EXACT_UNVERIFIED_FALLBACK_MESSAGE,
  GRADE_LABELS,
} from '../../curriculum/curriculumTypes';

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
      const stationCitations = getStationCitations(context.stationId);
      const topCitation = stationCitations[0];
      const groundedExcerpt = grounding.matches[0]
        ? `Căn cứ tư liệu "${grounding.matches[0].documentTitle}" (${grounding.matches[0].sourceReference}${grounding.matches[0].pageReference ? `, ${grounding.matches[0].pageReference}` : ''}): ${grounding.matches[0].approvedContent.slice(0, 180)}`
        : topCitation
          ? `Căn cứ ${topCitation.documentTitle} (${GRADE_LABELS[topCitation.gradeLevel]}, trang in ${topCitation.printedPage}, PDF ${topCitation.pdfPage}): ${topCitation.excerpt}`
          : 'Robot DẤU chỉ gợi mở dựa trên mục tiêu thực hành hiện tại mà không tự suy đoán kiến thức lịch sử.';
      return {
        level: 'HINT_L3',
        levelLabel: HINT_LEVEL_LABELS.HINT_L3,
        message: `Cơ sở thực hiện cho "${activeQuest.questTitle}": ${activeQuest.learningObjective}. ${groundedExcerpt}`,
        guidingQuestion: 'Từ cơ sở trên, em đã sẵn sàng tự tay hoàn thành bước tiếp theo chưa?',
        suggestedResource:
          grounding.matches[0]?.sourceReference ??
          (topCitation
            ? `${topCitation.documentTitle} (Tr. in ${topCitation.printedPage} · PDF ${topCitation.pdfPage})`
            : undefined),
        connectionStatus: 'SCRIPTED_STATE_FALLBACK',
        disclosureBadge: 'AI CONNECTION REQUIRED · GDĐP KNOWLEDGE BASE · Hỗ trợ sư phạm 4 mức có nguồn dẫn',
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
   * Answers free-form student questions strictly grounded in the verified GDĐP 6–7–8 Knowledge Base.
   * - Never fabricates facts or grants stamps.
   * - Never spoils answers directly while a quest is actively in progress (scaffolding mode).
   * - Returns the exact required fallback message when no verified source matches.
   */
  public answerGroundedQuestion(
    context: AiCompanionContext,
    studentQuestion: string,
  ): AiCompanionResponse {
    const trimmed = studentQuestion.trim();
    const disclosureBadge = 'AI CONNECTION REQUIRED · GDĐP KNOWLEDGE BASE · Trả lời có trích dẫn nguồn kiểm chứng';
    const isActivelyEvaluating =
      Boolean(context.activeQuest) && context.questState?.state !== 'COMPLETED';

    // 1. Check station-local registered DiscoverySystem resources first
    const grounding = this.discoverySystem.lookupGroundedResources(context.stationId, trimmed);
    if (grounding.status === 'MATCHED' && grounding.matches.length > 0 && trimmed.length >= 2) {
      const top = grounding.matches[0];
      const body = isActivelyEvaluating
        ? `Gợi mở theo nguồn "${top.documentTitle}" (${top.sourceReference}${top.pageReference ? `, ${top.pageReference}` : ''}): ${top.approvedContent.slice(0, 220)}... Em hãy đối chiếu dữ kiện này để tự hoàn thành thử thách nhé!`
        : `Theo nguồn "${top.documentTitle}" (${top.sourceReference}${top.pageReference ? `, ${top.pageReference}` : ''}): ${top.approvedContent}`;
      return {
        level: isActivelyEvaluating ? 'HINT_L2' : 'HINT_L3',
        levelLabel: isActivelyEvaluating ? 'Gợi mở theo học liệu GDĐP (không lộ đáp án)' : 'Tra cứu tư liệu GDĐP đã xác nhận',
        message: body,
        guidingQuestion: isActivelyEvaluating
          ? 'Từ dữ kiện sách gốc trên, em rút ra nhận xét gì cho bước hiện tại?'
          : undefined,
        suggestedResource: `${top.sourceReference}${top.pageReference ? ` · ${top.pageReference}` : ''}`,
        connectionStatus: 'SCRIPTED_STATE_FALLBACK',
        disclosureBadge,
      };
    }

    // 2. Search across the full structured GDĐP 6–7–8 Knowledge Base (33 verified items)
    const kbHits = searchGroundedKnowledge({
      query: trimmed,
      stationId: context.stationId,
      missionId: context.activeQuest?.questId,
      limit: 2,
    });

    if (kbHits.length > 0) {
      const top = kbHits[0];
      const citationLine = `${top.documentTitle} (${GRADE_LABELS[top.item.gradeLevel]}, trang in ${top.item.printedPage}, PDF ${top.item.pdfPage})`;
      const statusTag =
        top.item.teacherApproved || top.item.reviewStatus === 'published'
          ? 'GV đã xuất bản'
          : 'Đã đối chiếu PDF gốc · Chờ GV duyệt';
      const factSnippet = top.item.keyFacts[0] || top.item.contentSummary;
      const body = isActivelyEvaluating
        ? `Gợi mở từ ${citationLine}: ${top.item.contentSummary} Em hãy dựa vào mạch kiến thức này để tự tìm lời giải cho nhiệm vụ đang làm nhé!`
        : `Theo ${citationLine} — ${top.item.lessonTitle}: ${top.item.contentSummary} Điểm chính: ${factSnippet}`;

      return {
        level: isActivelyEvaluating ? 'HINT_L2' : 'HINT_L3',
        levelLabel: isActivelyEvaluating
          ? 'Gợi mở từ Kho tri thức GDĐP (không làm hộ)'
          : `Tra cứu Kho tri thức GDĐP (${statusTag})`,
        message: body,
        guidingQuestion: isActivelyEvaluating
          ? 'Em thấy chi tiết nào trong đoạn tư liệu này khớp với câu hỏi em đang làm?'
          : 'Em muốn tìm hiểu thêm chủ đề nào khác của Huế trong sách GDĐP không?',
        suggestedResource: `${citationLine} · v${top.item.version}`,
        connectionStatus: 'SCRIPTED_STATE_FALLBACK',
        disclosureBadge,
      };
    }

    // 3. Exact required fallback when no verified knowledge matches
    return {
      level: 'HINT_L1',
      levelLabel: 'Phản hồi minh bạch · Không suy đoán',
      message: EXACT_UNVERIFIED_FALLBACK_MESSAGE,
      guidingQuestion: 'Em có muốn nhận gợi ý Mức 1 hoặc Mức 2 cho nhiệm vụ hiện tại không?',
      suggestedResource: 'Kho học liệu GDĐP Thừa Thiên Huế Lớp 6–7–8 (chưa có dữ kiện khớp)',
      connectionStatus: 'SCRIPTED_STATE_FALLBACK',
      disclosureBadge,
    };
  }
}