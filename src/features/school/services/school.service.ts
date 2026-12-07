import { useSessionStore } from '../../../stores/sessionStore';
import type { SchoolMissionStatus, SchoolProgressModel } from '../config/schoolSceneConfig';
import type { WorldPoint } from '../engine/schoolNavigation';

export interface SchoolProgressResponse {
  ok: boolean;
  message?: string;
  progress: SchoolProgressModel;
}

export interface SaveSchoolProgressPayload {
  activeSceneId?: string;
  currentMissionId?: string;
  missionStatus?: SchoolMissionStatus;
  schoolIntroStarted?: boolean;
  teacherMet?: boolean;
  dialogueCompleted?: boolean;
  schoolIntroCompleted?: boolean;
  libraryUnlocked?: boolean;
  lastValidPosition?: WorldPoint;
  lastVisitedRoute?: string;
}

async function schoolApiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const token = useSessionStore.getState().accessToken;
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (response.status === 401) {
    useSessionStore.getState().clearSession();
    throw new Error(
      typeof data.message === 'string'
        ? data.message
        : 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    );
  }

  if (!response.ok) {
    throw new Error(
      typeof data.message === 'string'
        ? data.message
        : 'Không thể đồng bộ tiến trình tại Trường FPT Huế. Vui lòng thử lại.',
    );
  }

  return data as T;
}

export const schoolService = {
  async fetchProgress(): Promise<SchoolProgressModel> {
    const res = await schoolApiFetch<SchoolProgressResponse>('/api/school/progress', {
      method: 'GET',
    });
    return res.progress;
  },

  async saveProgress(payload: SaveSchoolProgressPayload): Promise<SchoolProgressModel> {
    const res = await schoolApiFetch<SchoolProgressResponse>('/api/school/progress', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.progress;
  },
};
