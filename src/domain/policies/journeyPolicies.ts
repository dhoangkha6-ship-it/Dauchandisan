import {
  ContentPublishStatus,
  ContentReviewStatus,
  HeritageStatus,
  JourneyMode,
  LearningStageId,
  MissionStatus,
  PassportStatus,
  UserRole,
} from '../types/enums';
import type { HeritageModule } from '../models/learningEngine';

const ALLOWED_MISSION_TRANSITIONS: Record<MissionStatus, MissionStatus[]> = {
  [MissionStatus.NOT_STARTED]: [MissionStatus.IN_PROGRESS],
  [MissionStatus.IN_PROGRESS]: [MissionStatus.SUBMITTED],
  [MissionStatus.SUBMITTED]: [
    MissionStatus.PENDING_REVIEW,
    MissionStatus.PASSED,
    MissionStatus.NEEDS_REVISION,
  ],
  [MissionStatus.PENDING_REVIEW]: [MissionStatus.PASSED, MissionStatus.NEEDS_REVISION],
  [MissionStatus.NEEDS_REVISION]: [MissionStatus.IN_PROGRESS, MissionStatus.SUBMITTED],
  [MissionStatus.PASSED]: [MissionStatus.COMPLETED, MissionStatus.IN_PROGRESS],
  [MissionStatus.COMPLETED]: [MissionStatus.IN_PROGRESS], // Retry allowed; history recorded
};

export function canTransitionMissionStatus(from: MissionStatus, to: MissionStatus): boolean {
  return ALLOWED_MISSION_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface SubmissionEvaluationInput {
  autoScore: number | null;
  minimumAutoScore: number | null;
  requiresTeacherReview: boolean;
}

export function resolvePostSubmissionStatus(input: SubmissionEvaluationInput): MissionStatus {
  if (input.requiresTeacherReview) {
    return MissionStatus.PENDING_REVIEW;
  }
  if (input.minimumAutoScore !== null) {
    if (input.autoScore === null || input.autoScore < input.minimumAutoScore) {
      return MissionStatus.NEEDS_REVISION;
    }
  }
  return MissionStatus.PASSED;
}

export interface StampAwardCheckInput {
  passportStatus: PassportStatus;
  earnedStampIds: string[];
  completedStages: LearningStageId[];
  requiredStages: LearningStageId[];
  missionStatuses: MissionStatus[];
  targetStampId: string;
}

export interface PolicyDecision {
  allowed: boolean;
  reason?: string;
}

export function canAwardHeritageStamp(input: StampAwardCheckInput): PolicyDecision {
  if (input.passportStatus !== PassportStatus.ISSUED) {
    return { allowed: false, reason: 'Học sinh chưa nhận Hộ chiếu Di sản.' };
  }

  if (input.earnedStampIds.includes(input.targetStampId)) {
    return { allowed: false, reason: 'Không được nhân đôi con dấu của cùng một di sản.' };
  }

  const missingStages = input.requiredStages.filter(
    (stage) => !input.completedStages.includes(stage),
  );
  if (missingStages.length > 0) {
    return {
      allowed: false,
      reason: `Chưa hoàn thành đủ các chặng 5K bắt buộc: ${missingStages.join(', ')}.`,
    };
  }

  if (input.missionStatuses.length === 0) {
    return { allowed: false, reason: 'Chưa có nhiệm vụ đạt yêu cầu để cấp con dấu.' };
  }

  const hasUnresolvedMission = input.missionStatuses.some(
    (status) => status !== MissionStatus.PASSED && status !== MissionStatus.COMPLETED,
  );
  if (hasUnresolvedMission) {
    return {
      allowed: false,
      reason: 'Còn nhiệm vụ chưa đạt hoặc đang chờ giáo viên duyệt.',
    };
  }

  return { allowed: true };
}

export function canIssuePassport(currentStatus: PassportStatus): PolicyDecision {
  if (currentStatus === PassportStatus.ISSUED) {
    return { allowed: false, reason: 'Người chơi chỉ nhận một hộ chiếu chính duy nhất.' };
  }
  return { allowed: true };
}

export function canPublishHeritageModule(module: HeritageModule): PolicyDecision {
  if (module.reviewStatus !== ContentReviewStatus.APPROVED) {
    return {
      allowed: false,
      reason: 'Không thể xuất bản di sản khi chưa có xác nhận kiểm duyệt chuyên môn.',
    };
  }
  if (module.references.length === 0) {
    return {
      allowed: false,
      reason: 'Không thể xuất bản di sản khi chưa có nguồn tài liệu tham khảo.',
    };
  }
  const totalMissions = module.stages.reduce((sum, stage) => sum + stage.missions.length, 0);
  if (totalMissions === 0) {
    return {
      allowed: false,
      reason: 'Không thể xuất bản di sản khi chưa có nhiệm vụ học tập 5K.',
    };
  }
  if (module.status === ContentPublishStatus.ARCHIVED) {
    return {
      allowed: false,
      reason: 'Module di sản đã lưu trữ cần mở lại trạng thái nháp trước khi xuất bản.',
    };
  }
  return { allowed: true };
}

export function resolveNextHeritageStatus(
  current: HeritageStatus,
  completedStages: LearningStageId[],
  requiredStages: LearningStageId[],
): HeritageStatus {
  if (current === HeritageStatus.LOCKED) {
    return HeritageStatus.LOCKED;
  }
  const allDone =
    requiredStages.length > 0 &&
    requiredStages.every((stage) => completedStages.includes(stage));
  if (allDone) {
    return HeritageStatus.COMPLETED;
  }
  if (completedStages.length > 0) {
    return HeritageStatus.IN_PROGRESS;
  }
  return HeritageStatus.AVAILABLE;
}

export function buildProgressPartitionKey(params: {
  userId: string;
  heritageId: string;
  mode: JourneyMode;
  assignmentId?: string | null;
}): string {
  const safeUser = params.userId.trim() || 'ANONYMOUS';
  if (params.mode === JourneyMode.ASSIGNED_JOURNEY) {
    return `${safeUser}::ASSIGNED::${params.assignmentId ?? 'UNSPECIFIED'}::${params.heritageId}`;
  }
  return `${safeUser}::FREE::${params.heritageId}`;
}

export function canAccessRoleScope(
  currentRole: UserRole | null,
  allowedRoles: UserRole[],
): boolean {
  if (!currentRole) return false;
  if (currentRole === UserRole.ADMIN) return true;
  return allowedRoles.includes(currentRole);
}

export function isDevelopmentModePermitted(isDevRuntime: boolean, envFlag?: string): boolean {
  if (!isDevRuntime) return false;
  return envFlag !== 'false';
}
