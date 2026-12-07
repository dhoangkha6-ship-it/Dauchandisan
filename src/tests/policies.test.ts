import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProgressPartitionKey,
  canAccessRoleScope,
  canAwardHeritageStamp,
  canIssuePassport,
  canPublishHeritageModule,
  canTransitionMissionStatus,
  isDevelopmentModePermitted,
  resolveNextHeritageStatus,
  resolvePostSubmissionStatus,
} from '../domain/policies/journeyPolicies';
import {
  ContentPublishStatus,
  ContentReviewStatus,
  HeritageStatus,
  JourneyMode,
  LearningStageId,
  MissionStatus,
  MissionType,
  PassportStatus,
  StageProgressStatus,
  UserRole,
} from '../domain/types/enums';
import type { HeritageModule } from '../domain/models/learningEngine';

const ALL_5K = [
  LearningStageId.K1,
  LearningStageId.K2,
  LearningStageId.K3,
  LearningStageId.K4,
  LearningStageId.K5,
];

test('mission state machine allows valid transitions and rejects invalid jumps', () => {
  assert.equal(canTransitionMissionStatus(MissionStatus.NOT_STARTED, MissionStatus.IN_PROGRESS), true);
  assert.equal(canTransitionMissionStatus(MissionStatus.IN_PROGRESS, MissionStatus.SUBMITTED), true);
  assert.equal(canTransitionMissionStatus(MissionStatus.SUBMITTED, MissionStatus.PENDING_REVIEW), true);
  assert.equal(canTransitionMissionStatus(MissionStatus.PENDING_REVIEW, MissionStatus.PASSED), true);
  assert.equal(canTransitionMissionStatus(MissionStatus.PASSED, MissionStatus.COMPLETED), true);
  assert.equal(canTransitionMissionStatus(MissionStatus.COMPLETED, MissionStatus.IN_PROGRESS), true);

  assert.equal(canTransitionMissionStatus(MissionStatus.NOT_STARTED, MissionStatus.COMPLETED), false);
  assert.equal(canTransitionMissionStatus(MissionStatus.IN_PROGRESS, MissionStatus.PASSED), false);
});

test('teacher-reviewed missions always resolve to PENDING_REVIEW after submission', () => {
  assert.equal(
    resolvePostSubmissionStatus({
      autoScore: 100,
      minimumAutoScore: 70,
      requiresTeacherReview: true,
    }),
    MissionStatus.PENDING_REVIEW,
  );

  assert.equal(
    resolvePostSubmissionStatus({
      autoScore: 65,
      minimumAutoScore: 70,
      requiresTeacherReview: false,
    }),
    MissionStatus.NEEDS_REVISION,
  );

  assert.equal(
    resolvePostSubmissionStatus({
      autoScore: 80,
      minimumAutoScore: 70,
      requiresTeacherReview: false,
    }),
    MissionStatus.PASSED,
  );
});

test('passport single-issue and non-duplicate stamp invariants are enforced', () => {
  assert.equal(canIssuePassport(PassportStatus.NOT_ISSUED).allowed, true);
  assert.equal(canIssuePassport(PassportStatus.ISSUED).allowed, false);

  // Blocked without passport
  assert.equal(
    canAwardHeritageStamp({
      passportStatus: PassportStatus.NOT_ISSUED,
      earnedStampIds: [],
      completedStages: ALL_5K,
      requiredStages: ALL_5K,
      missionStatuses: [MissionStatus.COMPLETED],
      targetStampId: 'STAMP-HUE-01',
    }).allowed,
    false,
  );

  // Blocked if duplicate stamp
  assert.equal(
    canAwardHeritageStamp({
      passportStatus: PassportStatus.ISSUED,
      earnedStampIds: ['STAMP-HUE-01'],
      completedStages: ALL_5K,
      requiredStages: ALL_5K,
      missionStatuses: [MissionStatus.COMPLETED],
      targetStampId: 'STAMP-HUE-01',
    }).allowed,
    false,
  );

  // Blocked if a mission is still PENDING_REVIEW
  assert.equal(
    canAwardHeritageStamp({
      passportStatus: PassportStatus.ISSUED,
      earnedStampIds: [],
      completedStages: ALL_5K,
      requiredStages: ALL_5K,
      missionStatuses: [MissionStatus.PASSED, MissionStatus.PENDING_REVIEW],
      targetStampId: 'STAMP-HUE-01',
    }).allowed,
    false,
  );

  // Allowed when passport issued, all 5K complete, all missions passed/completed, not duplicated
  assert.equal(
    canAwardHeritageStamp({
      passportStatus: PassportStatus.ISSUED,
      earnedStampIds: [],
      completedStages: ALL_5K,
      requiredStages: ALL_5K,
      missionStatuses: [MissionStatus.PASSED, MissionStatus.COMPLETED],
      targetStampId: 'STAMP-HUE-01',
    }).allowed,
    true,
  );
});

test('draft heritage module cannot be published without review approval, references, and missions', () => {
  const draft: HeritageModule = {
    id: 'HUE-01',
    name: 'Di sản thử nghiệm 01',
    regionId: 'HUE',
    mapOrder: 1,
    status: ContentPublishStatus.DRAFT,
    journeyTitle: 'Hành trình thử nghiệm',
    targetGrades: [6, 7, 8, 9],
    learningObjectives: [],
    assets: {
      coverImage: null,
      background: null,
      guideCharacter: null,
      ambientSound: null,
    },
    stages: ALL_5K.map((stageId) => ({
      id: stageId,
      name: stageId,
      englishName: stageId,
      pedagogicalRole: 'pending',
      objectives: [],
      guidance: null,
      resourceIds: [],
      missions: [],
      interactionTypes: [],
      completionCondition: null,
      assessmentMode: 'unconfigured',
      expectedArtifact: null,
      progressStatus: StageProgressStatus.NOT_STARTED,
    })),
    completionPolicy: {
      requiredStages: ALL_5K,
      minimumAutoScore: 70,
      requiresTeacherReview: false,
      allowRetry: true,
      maxAttempts: null,
    },
    reward: { stampId: 'STAMP-HUE-01' },
    references: [],
    reviewStatus: ContentReviewStatus.PENDING,
  };
  assert.equal(canPublishHeritageModule(draft).allowed, false);

  const publishable = {
    ...draft,
    reviewStatus: ContentReviewStatus.APPROVED,
    references: [{ id: 'REF-1', title: 'Tư liệu kiểm chứng', authorOrSource: 'Hội đồng chuyên môn' }],
    stages: draft.stages.map((s, idx) =>
      idx === 0
        ? {
            ...s,
            missions: [
              {
                id: 'M-1',
                heritageId: draft.id,
                stageId: LearningStageId.K1,
                order: 1,
                title: 'Nhiệm vụ mẫu kiểm thử',
                type: MissionType.MULTIPLE_CHOICE,
                prompt: 'Câu hỏi kiểm thử',
                instructions: null,
                learningObjectives: [],
                resourceIds: [],
                payload: {},
                autoGradable: true,
                requiresTeacherReview: false,
                passingScore: 70,
                feedbackConfig: {
                  onPassMessage: null,
                  onNeedsRevisionMessage: null,
                  onPendingReviewMessage: null,
                  showCorrectExplanationAfterSubmit: true,
                  hintPolicy: 'none' as const,
                },
                publishStatus: ContentPublishStatus.DRAFT,
                reviewStatus: ContentReviewStatus.APPROVED,
              },
            ],
          }
        : s,
    ),
  };

  assert.equal(canPublishHeritageModule(publishable).allowed, true);
});

test('Free Exploration and Assigned Journey progress keys remain strictly separated by user and journey', () => {
  const freeUser1 = buildProgressPartitionKey({
    userId: 'USER-A',
    heritageId: 'HUE-01',
    mode: JourneyMode.FREE_EXPLORATION,
  });
  const freeUser2 = buildProgressPartitionKey({
    userId: 'USER-B',
    heritageId: 'HUE-01',
    mode: JourneyMode.FREE_EXPLORATION,
  });
  const assignedUser1 = buildProgressPartitionKey({
    userId: 'USER-A',
    heritageId: 'HUE-01',
    mode: JourneyMode.ASSIGNED_JOURNEY,
    assignmentId: 'ASG-101',
  });

  assert.notEqual(freeUser1, freeUser2);
  assert.notEqual(freeUser1, assignedUser1);
  assert.equal(freeUser1, 'USER-A::FREE::HUE-01');
  assert.equal(assignedUser1, 'USER-A::ASSIGNED::ASG-101::HUE-01');
});

test('RBAC policy and production Dev Mode disabling work strictly', () => {
  assert.equal(canAccessRoleScope(null, [UserRole.STUDENT]), false);
  assert.equal(canAccessRoleScope(UserRole.STUDENT, [UserRole.TEACHER]), false);
  assert.equal(canAccessRoleScope(UserRole.TEACHER, [UserRole.STUDENT]), false);
  assert.equal(canAccessRoleScope(UserRole.TEACHER, [UserRole.TEACHER]), true);
  assert.equal(canAccessRoleScope(UserRole.ADMIN, [UserRole.TEACHER]), true);

  // Production build MUST disable Dev Mode regardless of envFlag
  assert.equal(isDevelopmentModePermitted(false, 'true'), false);
  assert.equal(isDevelopmentModePermitted(true, 'false'), false);
  assert.equal(isDevelopmentModePermitted(true, 'true'), true);

  assert.equal(resolveNextHeritageStatus(HeritageStatus.LOCKED, ALL_5K, ALL_5K), HeritageStatus.LOCKED);
  assert.equal(resolveNextHeritageStatus(HeritageStatus.AVAILABLE, ALL_5K, ALL_5K), HeritageStatus.COMPLETED);
});
