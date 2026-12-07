import type { HueMapCameraState } from './HueMapTerrainMath';

export interface HueMapProgressSnapshot {
  userId: string;
  passportId: string | null;
  passportIssued: boolean;
  currentStationId: string | null;
  visitedStations: string[];
  inProgressStations: string[];
  completedStations: string[];
  earnedStamps: string[];
  introSeen: boolean;
  mapCameraState: HueMapCameraState | null;
  lastActivityAt: string | null;
  storageBackend: 'SQLITE_SERVER' | 'SESSION_MEMORY';
}

export const EMPTY_HUE_MAP_PROGRESS: HueMapProgressSnapshot = {
  userId: '',
  passportId: null,
  passportIssued: false,
  currentStationId: null,
  visitedStations: [],
  inProgressStations: [],
  completedStations: [],
  earnedStamps: [],
  introSeen: false,
  mapCameraState: null,
  lastActivityAt: null,
  storageBackend: 'SQLITE_SERVER',
};

export interface UpdateHueMapProgressInput {
  currentStationId?: string | null;
  visitStationId?: string;
  markInProgressStationId?: string;
  introSeen?: boolean;
  mapCameraState?: HueMapCameraState | null;
}

function buildHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Fetches authenticated student's Hue World Map progress from SQLite (`/api/maps/hue/progress`).
 * Always reflects real server stamps — never injects demo stamps.
 */
export async function fetchHueMapProgress(
  accessToken: string | null,
): Promise<HueMapProgressSnapshot | null> {
  try {
    const res = await fetch('/api/maps/hue/progress', {
      method: 'GET',
      credentials: 'include',
      headers: buildHeaders(accessToken),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; progress?: HueMapProgressSnapshot };
    if (!data.ok || !data.progress) return null;
    return data.progress;
  } catch {
    return null;
  }
}

/**
 * Persists Hue World Map navigation/visit progress to SQLite (`/api/maps/hue/progress`).
 * Server strictly rejects any attempt to grant stamps or bypass passport issuance.
 */
export async function saveHueMapProgress(
  accessToken: string | null,
  payload: UpdateHueMapProgressInput,
): Promise<HueMapProgressSnapshot | null> {
  try {
    const res = await fetch('/api/maps/hue/progress', {
      method: 'PUT',
      credentials: 'include',
      headers: buildHeaders(accessToken),
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; progress?: HueMapProgressSnapshot };
    if (!data.ok || !data.progress) return null;
    return data.progress;
  } catch {
    return null;
  }
}
