import { useSessionStore } from '../../stores/sessionStore';
import type { LibraryProgressModel } from './LibrarySceneConfig';

export interface LibraryProgressUpdatePayload {
  activeSceneId?: string;
  libraryIntroStarted?: boolean;
  librarianMet?: boolean;
  dialogueCompleted?: boolean;
  rulesReviewed?: boolean;
  libraryIntroCompleted?: boolean;
  worldMapUnlocked?: boolean;
  lastValidPosition?: { x: number; y: number };
  lastVisitedRoute?: string;
}

function buildHeaders(): Record<string, string> {
  const token = useSessionStore.getState().accessToken;
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const libraryApi = {
  async getProgress(): Promise<LibraryProgressModel> {
    const res = await fetch('/api/library/progress', {
      method: 'GET',
      credentials: 'same-origin',
      headers: buildHeaders(),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      progress?: LibraryProgressModel;
      message?: string;
    };
    if (!res.ok || !data.ok || !data.progress) {
      throw new Error(data.message || 'Không thể tải tiến độ phân cảnh Thư viện.');
    }
    return data.progress;
  },

  async saveProgress(payload: LibraryProgressUpdatePayload): Promise<LibraryProgressModel> {
    const res = await fetch('/api/library/progress', {
      method: 'POST',
      credentials: 'same-origin',
      headers: buildHeaders(),
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      progress?: LibraryProgressModel;
      message?: string;
    };
    if (!res.ok || !data.ok || !data.progress) {
      throw new Error(data.message || 'Không thể lưu tiến độ phân cảnh Thư viện.');
    }
    return data.progress;
  },
};
