/**
 * LAYER 6 — AI INTEGRATION LAYER (PHASE 01 RESERVE INTERFACE ONLY)
 *
 * Strictly prohibited in PHASE 01:
 * - No live LLM/Gemini API calls.
 * - No student PII (full name, images, scores, personal identifiers) may ever be transmitted.
 */

export interface SanitizedEducationalContext {
  regionCode: string;
  heritageId: string;
  stageId: 'K1' | 'K2' | 'K3' | 'K4' | 'K5';
  gradeLevel?: number;
  anonymizedSubmissionSummary?: string;
}

export interface AIGuideHintResponse {
  status: 'UNAVAILABLE_IN_PHASE_01' | 'READY';
  message: string;
}

export interface IAIIntegrationService {
  readonly isEnabled: boolean;
  draftLearningMaterialOutline(context: SanitizedEducationalContext): Promise<AIGuideHintResponse>;
  suggestMissionStructure(context: SanitizedEducationalContext): Promise<AIGuideHintResponse>;
  getHeritageGuideResponse(context: SanitizedEducationalContext): Promise<AIGuideHintResponse>;
  generateFormativeFeedback(context: SanitizedEducationalContext): Promise<AIGuideHintResponse>;
}

export const aiServicePlaceholder: IAIIntegrationService = {
  isEnabled: false,
  async draftLearningMaterialOutline() {
    return {
      status: 'UNAVAILABLE_IN_PHASE_01',
      message: 'AI Integration Layer chỉ ở dạng interface dự phòng trong PHASE 01 (triển khai ở PHASE 15).',
    };
  },
  async suggestMissionStructure() {
    return {
      status: 'UNAVAILABLE_IN_PHASE_01',
      message: 'AI Integration Layer chỉ ở dạng interface dự phòng trong PHASE 01 (triển khai ở PHASE 15).',
    };
  },
  async getHeritageGuideResponse() {
    return {
      status: 'UNAVAILABLE_IN_PHASE_01',
      message: 'AI Integration Layer chỉ ở dạng interface dự phòng trong PHASE 01 (triển khai ở PHASE 15).',
    };
  },
  async generateFormativeFeedback() {
    return {
      status: 'UNAVAILABLE_IN_PHASE_01',
      message: 'AI Integration Layer chỉ ở dạng interface dự phòng trong PHASE 01 (triển khai ở PHASE 15).',
    };
  },
};
