import type { QuestRuntimeState } from '../../shared/types/heritageGameplay.types';
import {
  HUE01_GRADE_POLICIES,
  HUE01_MISSION_IDS,
  type Hue01MissionId,
  type StudentGradeBand,
} from './station.config';

export interface Hue01CompletionEvaluation {
  grade: StudentGradeBand;
  completedMissionIds: Hue01MissionId[];
  missingMissionIds: Hue01MissionId[];
  allMandatoryMissionsDone: boolean;
  hasReflection: boolean;
  eligibleForStampRequest: boolean;
  progressPercent: number;
  statusMessage: string;
}

/**
 * Phase 10 §25–§27: Client-side mirror of Station 01 completion eligibility.
 *
 * NOTE: Official stamp issuance (`STAMP-HUE-01` — `NHÀ KHẢO CỔ NHÍ`) is ALWAYS enforced
 * server-side via `POST /api/heritage/stations/HUE-01/complete` with Passport & idempotency checks.
 * Never grants stamps from an empty mandatory mission list!
 */
export function evaluateHue01Completion(params: {
  grade: StudentGradeBand;
  questStates: Record<string, QuestRuntimeState>;
  reflectionsCount: number;
  hasIssuedPassport: boolean;
  stampAlreadyGranted: boolean;
}): Hue01CompletionEvaluation {
  const policy = HUE01_GRADE_POLICIES[params.grade] ?? HUE01_GRADE_POLICIES.GRADE_6;
  const required = policy.requiredMissionIds;

  const completedMissionIds = HUE01_MISSION_IDS.filter(
    (id) => params.questStates[id]?.state === 'COMPLETED',
  );
  const missingMissionIds = required.filter(
    (id) => params.questStates[id]?.state !== 'COMPLETED',
  );

  // §25: Never auto-approve if required list were somehow empty
  const allMandatoryMissionsDone = required.length > 0 && missingMissionIds.length === 0;
  const hasReflection = params.reflectionsCount >= 1;
  const eligibleForStampRequest =
    params.hasIssuedPassport &&
    allMandatoryMissionsDone &&
    (!policy.requiresReflection || hasReflection);

  const progressPercent = Math.round((completedMissionIds.length / HUE01_MISSION_IDS.length) * 100);

  let statusMessage = `Đã hoàn thành ${completedMissionIds.length}/${required.length} nhiệm vụ khảo cổ.`;
  if (params.stampAlreadyGranted) {
    statusMessage = 'Đã khắc con dấu NHÀ KHẢO CỔ NHÍ vào Hộ chiếu Di sản.';
  } else if (allMandatoryMissionsDone && !hasReflection) {
    statusMessage = 'Đủ 5/5 nhiệm vụ! Hãy ghi lại phần Phản tư ngắn cùng Nhà khảo cổ học để khắc dấu.';
  } else if (eligibleForStampRequest) {
    statusMessage = 'Đủ điều kiện xác thực máy chủ để khắc con dấu NHÀ KHẢO CỔ NHÍ!';
  }

  return {
    grade: policy.grade,
    completedMissionIds,
    missingMissionIds,
    allMandatoryMissionsDone,
    hasReflection,
    eligibleForStampRequest,
    progressPercent,
    statusMessage,
  };
}
