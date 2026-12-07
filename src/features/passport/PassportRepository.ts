import { useSessionStore } from '../../stores/sessionStore';
import type {
  PassportEarnedStampRecord,
  PassportRegionRecord,
  PassportStampSlotRecord,
  PassportSummaryStats,
} from '../../stores/passportStore';
import type { CharacterSaveResponse } from '../character/types/character.types';

export interface PassportApiBundleResponse {
  ok: boolean;
  alreadyIssued?: boolean;
  message?: string;
  code?: string;
  status: 'NOT_ISSUED' | 'ISSUING' | 'ISSUED';
  passport: {
    passportId: string;
    userId: string;
    explorerCode: string;
    status: 'NOT_ISSUED' | 'ISSUING' | 'ISSUED';
    issuedAt: string;
    updatedAt: string;
    version: number;
  } | null;
  character: CharacterSaveResponse['character'] | null;
  explorerDisplayName: string;
  regions: PassportRegionRecord[];
  stampSlots: PassportStampSlotRecord[];
  earnedStamps: PassportEarnedStampRecord[];
  summary: PassportSummaryStats;
  worldMapUnlocked: boolean;
  libraryIntroCompleted: boolean;
}

let inFlightIssueRequest: Promise<PassportApiBundleResponse> | null = null;

function buildAuthHeaders(): Record<string, string> {
  const token = useSessionStore.getState().accessToken;
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const passportRepository = {
  async getMyPassport(): Promise<PassportApiBundleResponse> {
    const response = await fetch('/api/passport/me', {
      method: 'GET',
      credentials: 'same-origin',
      headers: buildAuthHeaders(),
    });

    const data = (await response.json().catch(() => ({}))) as Partial<PassportApiBundleResponse>;
    if (!response.ok || !data.ok) {
      throw new Error(data.message || 'Không thể tải dữ liệu Hộ chiếu Di sản.');
    }

    return data as PassportApiBundleResponse;
  },

  /**
   * Idempotent passport issuance request.
   * Deduplicates rapid double-clicks in flight AND relies on backend atomic UNIQUE(user_id).
   */
  async issuePassport(): Promise<PassportApiBundleResponse> {
    if (inFlightIssueRequest) {
      return inFlightIssueRequest;
    }

    inFlightIssueRequest = (async () => {
      try {
        const response = await fetch('/api/passport/issue', {
          method: 'POST',
          credentials: 'same-origin',
          headers: buildAuthHeaders(),
          body: JSON.stringify({}),
        });

        const data = (await response.json().catch(() => ({}))) as Partial<PassportApiBundleResponse>;
        if (!response.ok || !data.ok) {
          throw new Error(data.message || 'Không thể cấp Hộ chiếu Di sản lúc này.');
        }

        return data as PassportApiBundleResponse;
      } finally {
        inFlightIssueRequest = null;
      }
    })();

    return inFlightIssueRequest;
  },
};
