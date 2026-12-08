import { useSessionStore } from '../../../stores/sessionStore';
import type {
  DiscoveryRecord,
  LearningReflectionRecord,
  MinigameAttemptResult,
  QuestRuntimeState,
  StationProgressSnapshot,
} from '../../shared/types/heritageGameplay.types';

const OFFICIAL_STATION_PATTERN = /^HUE-0[1-8]$/;

function normalizeOfficialStation(stationId: string): string {
  return stationId.trim().toUpperCase().replace(/^HUE_0([1-8])$/, 'HUE-0$1');
}

function buildAuthHeaders(): HeadersInit {
  const token = useSessionStore.getState().accessToken;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/**
 * Phase 09 §35: Authenticated Client Progress Service for Official Heritage Stations.
 * Strictly refuses to send sandbox/demo state to real SQLite endpoints.
 */
export const heritageProgressService = {
  async fetchStationProgress(stationId: string): Promise<StationProgressSnapshot | null> {
    const canonicalId = normalizeOfficialStation(stationId);
    if (!OFFICIAL_STATION_PATTERN.test(canonicalId)) return null;
    try {
      const res = await fetch(`/api/heritage/stations/${encodeURIComponent(canonicalId)}/progress`, {
        method: 'GET',
        credentials: 'include',
        headers: buildAuthHeaders(),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { ok?: boolean; progress?: StationProgressSnapshot };
      return data.ok && data.progress ? data.progress : null;
    } catch {
      return null;
    }
  },

  async saveQuestState(stationId: string, questState: QuestRuntimeState): Promise<boolean> {
    const canonicalId = normalizeOfficialStation(stationId);
    if (!OFFICIAL_STATION_PATTERN.test(canonicalId)) return false;
    try {
      const res = await fetch(
        `/api/heritage/stations/${encodeURIComponent(canonicalId)}/quests/${encodeURIComponent(questState.questId)}`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: buildAuthHeaders(),
          body: JSON.stringify({
            state: questState.state,
            objectives: questState.objectives,
          }),
        },
      );
      return res.ok;
    } catch {
      return false;
    }
  },

  async recordAttempt(stationId: string, attempt: MinigameAttemptResult): Promise<boolean> {
    const canonicalId = normalizeOfficialStation(stationId);
    if (!OFFICIAL_STATION_PATTERN.test(canonicalId)) return false;
    try {
      const res = await fetch(`/api/heritage/stations/${encodeURIComponent(canonicalId)}/attempts`, {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(),
        body: JSON.stringify(attempt),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async recordDiscovery(stationId: string, discovery: DiscoveryRecord): Promise<boolean> {
    const canonicalId = normalizeOfficialStation(stationId);
    if (!OFFICIAL_STATION_PATTERN.test(canonicalId)) return false;
    try {
      const res = await fetch(`/api/heritage/stations/${encodeURIComponent(canonicalId)}/discoveries`, {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(),
        body: JSON.stringify(discovery),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async saveReflection(
    stationId: string,
    reflection: Omit<LearningReflectionRecord, 'reflectionId' | 'createdAt'>,
  ): Promise<boolean> {
    const canonicalId = normalizeOfficialStation(stationId);
    if (!OFFICIAL_STATION_PATTERN.test(canonicalId)) return false;
    try {
      const res = await fetch(`/api/heritage/stations/${encodeURIComponent(canonicalId)}/reflections`, {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(),
        body: JSON.stringify(reflection),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async requestStationCompletion(
    stationId: string,
    gradeBand?: string,
  ): Promise<{
    ok: boolean;
    code?: string;
    message?: string;
    stampId?: string;
    awardedAt?: string;
  }> {
    const canonicalId = normalizeOfficialStation(stationId);
    if (!OFFICIAL_STATION_PATTERN.test(canonicalId)) {
      return { ok: false, code: 'SANDBOX_BLOCKED', message: 'Sandbox không cấp dấu thật.' };
    }
    try {
      const res = await fetch(`/api/heritage/stations/${encodeURIComponent(canonicalId)}/complete`, {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(),
        body: JSON.stringify(gradeBand ? { gradeBand } : {}),
      });
      return (await res.json()) as {
        ok: boolean;
        code?: string;
        message?: string;
        stampId?: string;
        awardedAt?: string;
      };
    } catch {
      return { ok: false, code: 'NETWORK_ERROR', message: 'Không thể kết nối máy chủ.' };
    }
  },
};