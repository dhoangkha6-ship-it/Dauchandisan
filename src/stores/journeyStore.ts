import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { HeritageStatus, JourneyMode, LearningStageId, MissionStatus } from '../domain/types/enums';
import { buildProgressPartitionKey } from '../domain/policies/journeyPolicies';

export interface HeritageJourneyRecord {
  userId: string;
  heritageId: string;
  mode: JourneyMode;
  assignmentId: string | null;
  heritageStatus: HeritageStatus;
  completedStages: LearningStageId[];
  missionStatuses: Record<string, MissionStatus>;
  updatedAt: string;
}

export interface JourneyState {
  activeRegionId: string | null;
  activeHeritageId: string | null;
  activeStageId: LearningStageId | null;
  activeMissionId: string | null;
  activeAssignmentId: string | null;
  journeyMode: JourneyMode;
  lastVisitedRoute: string | null;
  progressByPartition: Record<string, HeritageJourneyRecord>;

  setActiveLocation: (payload: {
    regionId?: string | null;
    heritageId?: string | null;
    stageId?: LearningStageId | null;
    missionId?: string | null;
  }) => void;
  setJourneyMode: (mode: JourneyMode, assignmentId?: string | null) => void;
  recordVisitedRoute: (route: string) => void;
  upsertProgressRecord: (record: HeritageJourneyRecord) => void;
  resetJourney: () => void;
}

const INITIAL_JOURNEY = {
  activeRegionId: null,
  activeHeritageId: null,
  activeStageId: null,
  activeMissionId: null,
  activeAssignmentId: null,
  journeyMode: JourneyMode.FREE_EXPLORATION,
  lastVisitedRoute: null,
  progressByPartition: {},
};

export const useJourneyStore = create<JourneyState>()(
  persist(
    (set) => ({
      ...INITIAL_JOURNEY,

      setActiveLocation: (payload) =>
        set((state) => ({
          activeRegionId:
            payload.regionId !== undefined ? payload.regionId : state.activeRegionId,
          activeHeritageId:
            payload.heritageId !== undefined ? payload.heritageId : state.activeHeritageId,
          activeStageId: payload.stageId !== undefined ? payload.stageId : state.activeStageId,
          activeMissionId:
            payload.missionId !== undefined ? payload.missionId : state.activeMissionId,
        })),

      setJourneyMode: (mode, assignmentId = null) =>
        set({
          journeyMode: mode,
          activeAssignmentId: mode === JourneyMode.ASSIGNED_JOURNEY ? assignmentId : null,
        }),

      recordVisitedRoute: (route) => set({ lastVisitedRoute: route }),

      upsertProgressRecord: (record) =>
        set((state) => {
          const key = buildProgressPartitionKey({
            userId: record.userId,
            heritageId: record.heritageId,
            mode: record.mode,
            assignmentId: record.assignmentId,
          });
          return {
            progressByPartition: {
              ...state.progressByPartition,
              [key]: record,
            },
          };
        }),

      resetJourney: () => set(INITIAL_JOURNEY),
    }),
    {
      name: 'hf-phase01-journey-draft',
    },
  ),
);
