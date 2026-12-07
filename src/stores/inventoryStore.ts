import { create } from 'zustand';

export interface OwnedInventoryItem {
  itemId: string;
  category: 'outfit' | 'accessory' | 'collectible' | 'badge';
  acquiredAt: string;
}

export interface InventoryState {
  ownedItems: OwnedInventoryItem[];
  equippedOutfitId: string | null;
  equippedAccessoryIds: string[];
  addOwnedItem: (item: OwnedInventoryItem) => void;
  equipOutfit: (outfitId: string | null) => void;
  toggleAccessory: (accessoryId: string) => void;
  resetInventory: () => void;
}

const INITIAL_INVENTORY = {
  ownedItems: [],
  equippedOutfitId: null,
  equippedAccessoryIds: [],
};

export const useInventoryStore = create<InventoryState>()((set) => ({
  ...INITIAL_INVENTORY,

  addOwnedItem: (item) =>
    set((state) => {
      if (state.ownedItems.some((existing) => existing.itemId === item.itemId)) {
        return state;
      }
      return { ownedItems: [...state.ownedItems, item] };
    }),

  equipOutfit: (outfitId) => set({ equippedOutfitId: outfitId }),

  toggleAccessory: (accessoryId) =>
    set((state) => {
      const exists = state.equippedAccessoryIds.includes(accessoryId);
      return {
        equippedAccessoryIds: exists
          ? state.equippedAccessoryIds.filter((id) => id !== accessoryId)
          : [...state.equippedAccessoryIds, accessoryId],
      };
    }),

  resetInventory: () => set(INITIAL_INVENTORY),
}));
