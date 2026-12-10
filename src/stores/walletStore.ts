import { create } from 'zustand';
import { useCharacterStore } from './characterStore';
import { CharacterGender } from '../domain/types/enums';

export interface WalletTransactionRecord {
  txId: string;
  txType: string;
  pointsDelta: number;
  coinsDelta: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export interface HeritageWalletSnapshot {
  userId: string;
  heritagePoints: number;
  heritageCoins: number;
  totalCoinsEarned: number;
  totalCoinsSpent: number;
  ownedItemIds: string[];
  stampCount: number;
  transactions: WalletTransactionRecord[];
}

export interface ShopCatalogEntry {
  itemId: string;
  name: string;
  category: 'OUTFIT' | 'ACCESSORY' | 'SOUVENIR' | 'VEHICLE' | string;
  subType?: string;
  priceCoins: number;
  description: string;
  culturalNote?: string;
  previewColor: string;
  iconKey?: string;
  avatarCosmeticId?: string;
  equipSlot?: 'OUTFIT' | 'ACCESSORY' | null;
  permanent?: boolean;
  stationId?: string | null;
  owned: boolean;
  equipped: boolean;
}

export interface SideQuestEntry {
  questId: string;
  title: string;
  locationScope: 'SCHOOL' | 'LIBRARY' | 'STATION';
  locationLabel: string;
  category: string;
  learningGoal: string;
  description: string;
  completed: boolean;
  completedAt: string | null;
  rewardPoints: number;
  rewardCoins: number;
  prompt: {
    question: string;
    options: string[];
  };
}

export interface TransportFareEntry {
  modeKey: string;
  label: string;
  coinCost: number;
  routeScope: 'ROAD_SHORT' | 'ROAD' | 'WATERWAY';
  enabled: boolean;
}

export interface RewardConfigEntry {
  eventType: string;
  points: number;
  coins: number;
  label: string;
  dailyCap: number | null;
}

interface WalletStoreState {
  wallet: HeritageWalletSnapshot | null;
  transportCosts: Record<string, number>;
  transportFares: TransportFareEntry[];
  rewardConfig: RewardConfigEntry[];
  shopItems: ShopCatalogEntry[];
  sideQuests: SideQuestEntry[];
  loading: boolean;
  error: string | null;
  walletModalOpen: boolean;
  shopModalOpen: boolean;
  sideQuestModalOpen: boolean;

  setWalletModalOpen: (open: boolean) => void;
  setShopModalOpen: (open: boolean) => void;
  setSideQuestModalOpen: (open: boolean) => void;

  refreshWallet: (token: string | null) => Promise<HeritageWalletSnapshot | null>;
  refreshShop: (token: string | null) => Promise<ShopCatalogEntry[]>;
  refreshSideQuests: (token: string | null) => Promise<SideQuestEntry[]>;

  purchaseShopItem: (
    token: string | null,
    itemId: string,
  ) => Promise<{ ok: boolean; message?: string; wallet?: HeritageWalletSnapshot }>;

  equipShopItem: (
    token: string | null,
    itemId: string,
    equip: boolean,
  ) => Promise<{ ok: boolean; message?: string }>;

  purchaseTransportTicket: (
    token: string | null,
    params: { txId: string; transportMode: string; stationId?: string },
  ) => Promise<{ ok: boolean; code?: string; message?: string; applied?: boolean; wallet?: HeritageWalletSnapshot }>;

  refundTransportTicket: (
    token: string | null,
    originalTxId: string,
  ) => Promise<{ ok: boolean; refunded?: boolean; wallet?: HeritageWalletSnapshot }>;

  submitSideQuest: (
    token: string | null,
    questId: string,
    selectedIndex: number,
  ) => Promise<{
    ok: boolean;
    correct?: boolean;
    rewardApplied?: boolean;
    alreadyCompleted?: boolean;
    explanation?: string;
    message?: string;
  }>;

  reset: () => void;
}

function buildAuthHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function syncCharacterToGlobalStore(character: Record<string, unknown> | null | undefined): void {
  if (!character) return;
  const genderVal =
    String(character.gender ?? '').toUpperCase() === 'FEMALE'
      ? CharacterGender.FEMALE
      : CharacterGender.MALE;
  useCharacterStore.getState().setCharacterDraft({
    characterId: typeof character.id === 'string' ? character.id : null,
    displayName: typeof character.displayName === 'string' ? character.displayName : '',
    gender: genderVal,
    outfitId: typeof character.outfitId === 'string' ? character.outfitId : 'uniform_default',
    accessories: Array.isArray(character.accessoryIds) ? (character.accessoryIds as string[]) : [],
    appearance: {
      baseCharacterId: String(character.baseCharacterId ?? (genderVal === CharacterGender.FEMALE ? 'student_girl_default' : 'student_boy_default')),
      skinToneId: String(character.skinToneId ?? 'skin_natural'),
      hairStyleId: String(character.hairStyleId ?? 'hair_default'),
      hairColorId: String(character.hairColorId ?? 'hair_chestnut'),
      faceId: String(character.faceId ?? 'face_cheerful'),
      animationProfileId: String(character.animationProfileId ?? 'student_idle_v1'),
    },
    isInitialized: true,
    version: typeof character.version === 'number' ? character.version : 1,
  });
}

export const useWalletStore = create<WalletStoreState>()((set, get) => ({
  wallet: null,
  transportCosts: {
    WALK: 0,
    SCHOOL_SHUTTLE: 0,
    BICYCLE: 10,
    BUS: 20,
    CYCLO: 25,
    ELECTRIC_CAR: 35,
    TAXI: 40,
    DRAGON_BOAT: 50,
  },
  transportFares: [],
  rewardConfig: [],
  shopItems: [],
  sideQuests: [],
  loading: false,
  error: null,
  walletModalOpen: false,
  shopModalOpen: false,
  sideQuestModalOpen: false,

  setWalletModalOpen: (open) => set({ walletModalOpen: open }),
  setShopModalOpen: (open) => set({ shopModalOpen: open }),
  setSideQuestModalOpen: (open) => set({ sideQuestModalOpen: open }),

  refreshWallet: async (token) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch('/api/economy/wallet', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        credentials: 'include',
      });
      if (!res.ok) {
        set({ loading: false });
        return null;
      }
      const data = await res.json();
      if (data?.ok && data.wallet) {
        set({
          wallet: data.wallet,
          transportCosts: data.transportCosts ?? get().transportCosts,
          transportFares: Array.isArray(data.transportFares) ? data.transportFares : get().transportFares,
          rewardConfig: Array.isArray(data.rewardConfig) ? data.rewardConfig : get().rewardConfig,
          loading: false,
        });
        return data.wallet as HeritageWalletSnapshot;
      }
      set({ loading: false });
      return null;
    } catch {
      set({ loading: false });
      return null;
    }
  },

  refreshShop: async (token) => {
    try {
      const res = await fetch('/api/economy/shop', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        credentials: 'include',
      });
      if (!res.ok) return get().shopItems;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.items)) {
        set({ shopItems: data.items });
        if (data.character) syncCharacterToGlobalStore(data.character);
        return data.items as ShopCatalogEntry[];
      }
      return get().shopItems;
    } catch {
      return get().shopItems;
    }
  },

  refreshSideQuests: async (token) => {
    try {
      const res = await fetch('/api/economy/side-quests', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        credentials: 'include',
      });
      if (!res.ok) return get().sideQuests;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.quests)) {
        set({
          sideQuests: data.quests,
          wallet: data.wallet ?? get().wallet,
        });
        return data.quests as SideQuestEntry[];
      }
      return get().sideQuests;
    } catch {
      return get().sideQuests;
    }
  },

  purchaseShopItem: async (token, itemId) => {
    const txId = `shop_${itemId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      const res = await fetch('/api/economy/purchase', {
        method: 'POST',
        headers: buildAuthHeaders(token),
        credentials: 'include',
        body: JSON.stringify({ txId, kind: 'SHOP_ITEM', itemId }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        return { ok: false, message: data?.message ?? 'Không thể hoàn tất giao dịch mua vật phẩm.' };
      }
      if (data.wallet) {
        set({ wallet: data.wallet });
      }
      await get().refreshShop(token);
      return { ok: true, wallet: data.wallet };
    } catch {
      return { ok: false, message: 'Không thể kết nối máy chủ giao dịch. Vui lòng thử lại.' };
    }
  },

  equipShopItem: async (token, itemId, equip) => {
    try {
      const res = await fetch('/api/economy/equip', {
        method: 'POST',
        headers: buildAuthHeaders(token),
        credentials: 'include',
        body: JSON.stringify({ itemId, equip }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        return { ok: false, message: data?.message ?? 'Không thể cập nhật trang bị nhân vật.' };
      }
      if (data.character) syncCharacterToGlobalStore(data.character);
      if (data.wallet) set({ wallet: data.wallet });
      await get().refreshShop(token);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Lỗi kết nối khi lưu trang bị nhân vật.' };
    }
  },

  purchaseTransportTicket: async (token, params) => {
    try {
      const res = await fetch('/api/economy/purchase', {
        method: 'POST',
        headers: buildAuthHeaders(token),
        credentials: 'include',
        body: JSON.stringify({
          txId: params.txId,
          kind: 'TRANSPORT_TICKET',
          transportMode: params.transportMode,
          stationId: params.stationId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        return {
          ok: false,
          code: data?.code,
          message: data?.message ?? 'Không thể xuất vé di chuyển.',
        };
      }
      if (data.wallet) set({ wallet: data.wallet });
      return { ok: true, applied: data.applied, wallet: data.wallet };
    } catch {
      return { ok: false, message: 'Không thể kết nối máy chủ khi thanh toán vé di chuyển.' };
    }
  },

  refundTransportTicket: async (token, originalTxId) => {
    try {
      const res = await fetch('/api/economy/refund', {
        method: 'POST',
        headers: buildAuthHeaders(token),
        credentials: 'include',
        body: JSON.stringify({ originalTxId }),
      });
      const data = await res.json();
      if (data?.wallet) set({ wallet: data.wallet });
      return { ok: Boolean(data?.ok), refunded: Boolean(data?.refunded), wallet: data?.wallet };
    } catch {
      return { ok: false };
    }
  },

  submitSideQuest: async (token, questId, selectedIndex) => {
    try {
      const res = await fetch(`/api/economy/side-quests/${encodeURIComponent(questId)}/submit`, {
        method: 'POST',
        headers: buildAuthHeaders(token),
        credentials: 'include',
        body: JSON.stringify({ selectedIndex }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        return { ok: false, message: data?.message ?? 'Không thể nộp bài nhiệm vụ phụ.' };
      }
      if (data.wallet) set({ wallet: data.wallet });
      if (data.correct) {
        await get().refreshSideQuests(token);
      }
      return {
        ok: true,
        correct: Boolean(data.correct),
        rewardApplied: Boolean(data.rewardApplied),
        alreadyCompleted: Boolean(data.alreadyCompleted),
        explanation: data.explanation,
        message: data.message,
      };
    } catch {
      return { ok: false, message: 'Lỗi kết nối khi chấm nhiệm vụ phụ.' };
    }
  },

  reset: () =>
    set({
      wallet: null,
      shopItems: [],
      sideQuests: [],
      loading: false,
      error: null,
      walletModalOpen: false,
      shopModalOpen: false,
      sideQuestModalOpen: false,
    }),
}));
