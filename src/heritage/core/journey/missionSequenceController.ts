/**
 * Master Prompt V5.0 — Shared Guided Heritage Journey & Mission Sequence Controller (PART B).
 *
 * Manages sequential in-station discovery flow:
 * ARRIVAL -> EXPLORE -> MEET_GUIDE -> INTRODUCTION -> OBSERVATION ->
 * ACTIVE_MISSION -> FEEDBACK -> COMPLETED_ACTIVITY -> NEXT_ACTIVITY -> STATION_COMPLETED
 *
 * Preserves non-linear station choice on the Hue Map, exact Grade 6/7/8 differentiation,
 * optional replay of completed missions without duplicate stamps, and mid-station resume.
 */

export type GuidedJourneyPhase =
  | 'ARRIVAL'
  | 'EXPLORE'
  | 'MEET_GUIDE'
  | 'INTRODUCTION'
  | 'OBSERVATION'
  | 'ACTIVE_MISSION'
  | 'FEEDBACK'
  | 'COMPLETED_ACTIVITY'
  | 'NEXT_ACTIVITY'
  | 'STATION_COMPLETED';

export type GradeTrackKey = 'GRADE_6' | 'GRADE_7' | 'GRADE_8';

export type MissionLockStatus = 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED';

/**
 * V11.1 §7 — Deterministic Sequential Mission Locking Engine.
 * - Before meeting the station guide NPC (`hasMetGuide === false`), all uncompleted missions are LOCKED.
 * - After meeting the NPC, ONLY the first uncompleted mission in the student's grade track is AVAILABLE;
 *   all subsequent missions remain LOCKED until the prior mission is COMPLETED.
 * - Already COMPLETED missions remain accessible for review/replay without duplicating stamps.
 */
export function computeSequentialMissionStatuses(
  requiredMissionIds: readonly string[],
  completedMissionIds: ReadonlySet<string> | readonly string[],
  hasMetGuide: boolean,
  activeMissionId: string | null = null,
): Record<string, MissionLockStatus> {
  const doneSet =
    completedMissionIds instanceof Set ? completedMissionIds : new Set(completedMissionIds);
  const statuses: Record<string, MissionLockStatus> = {};
  let unlockedNext = false;

  for (const id of requiredMissionIds) {
    if (doneSet.has(id)) {
      statuses[id] = 'COMPLETED';
    } else if (!hasMetGuide) {
      statuses[id] = 'LOCKED';
    } else if (!unlockedNext) {
      statuses[id] = activeMissionId === id ? 'IN_PROGRESS' : 'AVAILABLE';
      unlockedNext = true;
    } else {
      statuses[id] = 'LOCKED';
    }
  }
  return statuses;
}

export interface GuidedMissionSummary {
  missionId: string;
  title: string;
  shortPrompt: string;
  guideIntroLine: string;
  guideCompletionLine: string;
  zoneLabel?: string;
}

export interface StationSequenceConfig {
  stationId: string;
  stationName: string;
  guideName: string;
  guideRole: string;
  welcomeSpeech: string;
  completionSpeech: string;
  tracksByGrade: Record<GradeTrackKey, readonly string[]>;
  allMissionIds: readonly string[];
}

export interface GuidedJourneyState {
  stationId: string;
  grade: GradeTrackKey;
  phase: GuidedJourneyPhase;
  requiredMissionIds: readonly string[];
  optionalMissionIds: readonly string[];
  completedMissionIds: string[];
  currentMissionId: string | null;
  lastCompletedMissionId: string | null;
  hasMetGuide: boolean;
  hasReflection: boolean;
  stampEarned: boolean;
}

export interface PersistedJourneyCheckpoint {
  stationId: string;
  grade: GradeTrackKey;
  hasMetGuide: boolean;
  phase: GuidedJourneyPhase;
  currentMissionId: string | null;
  updatedAt: string;
}

export function resolveGradeMissionTrack(
  config: StationSequenceConfig,
  grade: GradeTrackKey,
): {
  requiredMissionIds: readonly string[];
  optionalMissionIds: readonly string[];
} {
  const required = config.tracksByGrade[grade] ?? config.allMissionIds;
  const reqSet = new Set(required);
  const optional = config.allMissionIds.filter((id) => !reqSet.has(id));
  return {
    requiredMissionIds: required,
    optionalMissionIds: optional,
  };
}

/**
 * Computes the next uncompleted required mission in sequence for the student's grade track.
 * Never forces replaying already-completed missions.
 */
export function findNextRequiredMissionId(
  requiredMissionIds: readonly string[],
  completedMissionIds: ReadonlySet<string> | readonly string[],
): string | null {
  const doneSet =
    completedMissionIds instanceof Set ? completedMissionIds : new Set(completedMissionIds);
  for (const id of requiredMissionIds) {
    if (!doneSet.has(id)) return id;
  }
  return null;
}

/**
 * Builds the initial or resumed Guided Journey state from persisted backend/local progress.
 */
export function createGuidedJourneyState(params: {
  config: StationSequenceConfig;
  grade: GradeTrackKey;
  completedMissionIds: readonly string[];
  hasReflection: boolean;
  stampEarned: boolean;
  checkpoint?: PersistedJourneyCheckpoint | null;
}): GuidedJourneyState {
  const { config, grade, completedMissionIds, hasReflection, stampEarned, checkpoint } = params;
  const { requiredMissionIds, optionalMissionIds } = resolveGradeMissionTrack(config, grade);
  const doneSet = new Set(completedMissionIds);
  const nextRequired = findNextRequiredMissionId(requiredMissionIds, doneSet);
  const allRequiredDone = requiredMissionIds.length > 0 && nextRequired === null;

  const hasAnyProgress = doneSet.size > 0 || Boolean(checkpoint?.hasMetGuide);
  const initialPhase: GuidedJourneyPhase = allRequiredDone
    ? 'STATION_COMPLETED'
    : hasAnyProgress
      ? 'EXPLORE'
      : 'ARRIVAL';

  return {
    stationId: config.stationId,
    grade,
    phase: initialPhase,
    requiredMissionIds,
    optionalMissionIds,
    completedMissionIds: Array.from(doneSet),
    currentMissionId: nextRequired,
    lastCompletedMissionId: null,
    hasMetGuide: hasAnyProgress,
    hasReflection,
    stampEarned,
  };
}

/**
 * Pure state transitions for the 10-state Guided Heritage Journey controller.
 */
export function advanceGuidedJourney(
  state: GuidedJourneyState,
  action:
    | { type: 'FINISH_ARRIVAL' }
    | { type: 'TALK_TO_GUIDE' }
    | { type: 'ADVANCE_GUIDE_INTRO' }
    | { type: 'START_MISSION'; missionId?: string }
    | { type: 'CANCEL_MISSION' }
    | { type: 'COMPLETE_MISSION'; missionId: string }
    | { type: 'DISMISS_FEEDBACK' }
    | { type: 'COMPLETE_REFLECTION' }
    | { type: 'EARN_STAMP' },
): GuidedJourneyState {
  switch (action.type) {
    case 'FINISH_ARRIVAL':
      return state.phase === 'ARRIVAL' ? { ...state, phase: 'EXPLORE' } : state;

    case 'TALK_TO_GUIDE': {
      const nextReq = findNextRequiredMissionId(state.requiredMissionIds, state.completedMissionIds);
      if (!nextReq) {
        return {
          ...state,
          hasMetGuide: true,
          currentMissionId: null,
          phase: 'STATION_COMPLETED',
        };
      }
      return {
        ...state,
        hasMetGuide: true,
        currentMissionId: nextReq,
        phase: state.hasMetGuide ? 'INTRODUCTION' : 'MEET_GUIDE',
      };
    }

    case 'ADVANCE_GUIDE_INTRO':
      return {
        ...state,
        hasMetGuide: true,
        phase: 'INTRODUCTION',
      };

    case 'START_MISSION': {
      const targetId = action.missionId ?? state.currentMissionId;
      if (!targetId) return state;
      return {
        ...state,
        currentMissionId: targetId,
        phase: 'ACTIVE_MISSION',
      };
    }

    case 'CANCEL_MISSION':
      return {
        ...state,
        phase: 'EXPLORE',
      };

    case 'COMPLETE_MISSION': {
      const doneSet = new Set(state.completedMissionIds);
      doneSet.add(action.missionId);
      const completedArr = Array.from(doneSet);
      const nextReq = findNextRequiredMissionId(state.requiredMissionIds, doneSet);
      return {
        ...state,
        completedMissionIds: completedArr,
        lastCompletedMissionId: action.missionId,
        currentMissionId: nextReq,
        phase: nextReq ? 'FEEDBACK' : 'STATION_COMPLETED',
      };
    }

    case 'DISMISS_FEEDBACK': {
      const nextReq = findNextRequiredMissionId(state.requiredMissionIds, state.completedMissionIds);
      return {
        ...state,
        currentMissionId: nextReq,
        phase: nextReq ? 'NEXT_ACTIVITY' : 'STATION_COMPLETED',
      };
    }

    case 'COMPLETE_REFLECTION':
      return {
        ...state,
        hasReflection: true,
      };

    case 'EARN_STAMP':
      return {
        ...state,
        stampEarned: true,
        phase: 'STATION_COMPLETED',
      };

    default:
      return state;
  }
}

function getCheckpointKey(userId: string, stationId: string, grade: GradeTrackKey): string {
  return `dcds_v5_journey::${userId || 'guest'}::${stationId}::${grade}`;
}

export function saveJourneyCheckpoint(
  userId: string,
  state: GuidedJourneyState,
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const payload: PersistedJourneyCheckpoint = {
    stationId: state.stationId,
    grade: state.grade,
    hasMetGuide: state.hasMetGuide,
    phase: state.phase === 'ACTIVE_MISSION' ? 'EXPLORE' : state.phase,
    currentMissionId: state.currentMissionId,
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(
      getCheckpointKey(userId, state.stationId, state.grade),
      JSON.stringify(payload),
    );
  } catch {
    // Ignore storage errors safely
  }
}

export function loadJourneyCheckpoint(
  userId: string,
  stationId: string,
  grade: GradeTrackKey,
): PersistedJourneyCheckpoint | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(getCheckpointKey(userId, stationId, grade));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedJourneyCheckpoint;
    return parsed?.stationId === stationId ? parsed : null;
  } catch {
    return null;
  }
}
