import { create } from 'zustand';
import { PassportStatus } from '../domain/types/enums';
import { canIssuePassport } from '../domain/policies/journeyPolicies';

export interface PassportRegionRecord {
  id: string;
  code: string;
  name: string;
  displayOrder: number;
  unlocked: boolean;
  completedCount: number;
  totalSlots: number;
}

export interface PassportStampSlotRecord {
  stampId: string;
  regionId: string;
  regionCode: string;
  slotNumber: number;
  slotCode: string;
  earned: boolean;
  awardedAt: string | null;
}

export interface PassportEarnedStampRecord {
  id: string;
  stampId: string;
  heritageId: string;
  awardedAt: string;
}

export interface PassportSummaryStats {
  unlockedRegionsCount: number;
  completedJourneysCount: number;
  earnedStampsCount: number;
  totalSlotsCount: number;
}

export interface PassportHydrationPayload {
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
  explorerDisplayName?: string;
  regions?: PassportRegionRecord[];
  stampSlots?: PassportStampSlotRecord[];
  earnedStamps?: PassportEarnedStampRecord[];
  summary?: PassportSummaryStats;
  worldMapUnlocked?: boolean;
  libraryIntroCompleted?: boolean;
}

export interface PassportState {
  passportStatus: PassportStatus;
  passportId: string | null;
  explorerCode: string | null;
  issuedAt: string | null;
  updatedAt: string | null;
  version: number;
  explorerDisplayName: string;
  regions: PassportRegionRecord[];
  stampSlots: PassportStampSlotRecord[];
  earnedStamps: PassportEarnedStampRecord[];
  earnedStampIds: string[];
  completedHeritageIds: string[];
  summary: PassportSummaryStats;
  worldMapUnlocked: boolean;
  libraryIntroCompleted: boolean;
  justReceivedHighlight: boolean;
  isHydrated: boolean;
  setIssuingStatus: () => void;
  issuePrimaryPassport: (passportId: string, explorerCode?: string | null, issuedAt?: string | null) => boolean;
  hydrateFromBundle: (payload: PassportHydrationPayload, options?: { highlightNew?: boolean }) => void;
  setWorldMapUnlocked: (unlocked: boolean) => void;
  clearJustReceivedHighlight: () => void;
  recordVerifiedStamp: (stampId: string, heritageId: string) => boolean;
  resetPassport: () => void;
}

const DEFAULT_SUMMARY: PassportSummaryStats = {
  unlockedRegionsCount: 0,
  completedJourneysCount: 0,
  earnedStampsCount: 0,
  totalSlotsCount: 8,
};

const INITIAL_PASSPORT = {
  passportStatus: PassportStatus.NOT_ISSUED,
  passportId: null as string | null,
  explorerCode: null as string | null,
  issuedAt: null as string | null,
  updatedAt: null as string | null,
  version: 1,
  explorerDisplayName: '',
  regions: [] as PassportRegionRecord[],
  stampSlots: [] as PassportStampSlotRecord[],
  earnedStamps: [] as PassportEarnedStampRecord[],
  earnedStampIds: [] as string[],
  completedHeritageIds: [] as string[],
  summary: DEFAULT_SUMMARY,
  worldMapUnlocked: false,
  libraryIntroCompleted: false,
  justReceivedHighlight: false,
  isHydrated: false,
};

function mapStatus(raw: 'NOT_ISSUED' | 'ISSUING' | 'ISSUED'): PassportStatus {
  if (raw === 'ISSUED') return PassportStatus.ISSUED;
  if (raw === 'ISSUING') return PassportStatus.ISSUING;
  return PassportStatus.NOT_ISSUED;
}

export const usePassportStore = create<PassportState>()((set, get) => ({
  ...INITIAL_PASSPORT,

  setIssuingStatus: () => {
    if (get().passportStatus === PassportStatus.ISSUED) return;
    set({ passportStatus: PassportStatus.ISSUING });
  },

  issuePrimaryPassport: (passportId, explorerCode = null, issuedAt = null) => {
    const decision = canIssuePassport(get().passportStatus);
    if (!decision.allowed) return false;
    set({
      passportStatus: PassportStatus.ISSUED,
      passportId,
      explorerCode: explorerCode ?? get().explorerCode,
      issuedAt: issuedAt ?? get().issuedAt,
      isHydrated: true,
    });
    return true;
  },

  hydrateFromBundle: (payload, options) => {
    const status = mapStatus(payload.status);
    const earnedStamps = payload.earnedStamps ?? [];
    const earnedStampIds = earnedStamps.map((s) => s.stampId);
    const completedHeritageIds = Array.from(new Set(earnedStamps.map((s) => s.heritageId)));

    set({
      passportStatus: status,
      passportId: payload.passport?.passportId ?? null,
      explorerCode: payload.passport?.explorerCode ?? null,
      issuedAt: payload.passport?.issuedAt ?? null,
      updatedAt: payload.passport?.updatedAt ?? null,
      version: payload.passport?.version ?? 1,
      explorerDisplayName: payload.explorerDisplayName ?? get().explorerDisplayName,
      regions: payload.regions ?? get().regions,
      stampSlots: payload.stampSlots ?? get().stampSlots,
      earnedStamps,
      earnedStampIds,
      completedHeritageIds,
      summary: payload.summary ?? {
        unlockedRegionsCount: (payload.regions ?? []).filter((r) => r.unlocked).length,
        completedJourneysCount: completedHeritageIds.length,
        earnedStampsCount: earnedStamps.length,
        totalSlotsCount: (payload.stampSlots ?? []).length || 8,
      },
      worldMapUnlocked: Boolean(payload.worldMapUnlocked),
      libraryIntroCompleted: Boolean(payload.libraryIntroCompleted),
      justReceivedHighlight: options?.highlightNew ? true : get().justReceivedHighlight,
      isHydrated: true,
    });
  },

  setWorldMapUnlocked: (unlocked) =>
    set((state) => ({
      worldMapUnlocked: unlocked,
      libraryIntroCompleted: unlocked ? true : state.libraryIntroCompleted,
      regions: state.regions.map((region) =>
        region.code === 'VN-HUE' && unlocked ? { ...region, unlocked: true } : region,
      ),
      summary: {
        ...state.summary,
        unlockedRegionsCount: unlocked
          ? Math.max(1, state.summary.unlockedRegionsCount)
          : state.summary.unlockedRegionsCount,
      },
    })),

  clearJustReceivedHighlight: () => set({ justReceivedHighlight: false }),

  recordVerifiedStamp: (stampId, heritageId) => {
    const state = get();
    if (state.passportStatus !== PassportStatus.ISSUED) return false;
    if (state.earnedStampIds.includes(stampId)) return false;

    const completedHeritageIds = state.completedHeritageIds.includes(heritageId)
      ? state.completedHeritageIds
      : [...state.completedHeritageIds, heritageId];

    set({
      earnedStampIds: [...state.earnedStampIds, stampId],
      completedHeritageIds,
    });
    return true;
  },

  resetPassport: () => set({ ...INITIAL_PASSPORT }),
}));
