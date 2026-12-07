import { create } from 'zustand';
import { CharacterGender } from '../domain/types/enums';

export interface CharacterState {
  characterId: string | null;
  gender: CharacterGender | null;
  appearance: Record<string, string>;
  outfitId: string | null;
  accessories: string[];
  displayName: string;
  isInitialized: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  version: number;
  setCharacterDraft: (payload: Partial<Omit<CharacterState, 'setCharacterDraft' | 'resetCharacter'>>) => void;
  resetCharacter: () => void;
}

const INITIAL_CHARACTER = {
  characterId: null,
  gender: null,
  appearance: {},
  outfitId: null,
  accessories: [],
  displayName: '',
  isInitialized: false,
  createdAt: null,
  updatedAt: null,
  version: 1,
};

export const useCharacterStore = create<CharacterState>()((set) => ({
  ...INITIAL_CHARACTER,
  setCharacterDraft: (payload) => set((state) => ({ ...state, ...payload })),
  resetCharacter: () => set(INITIAL_CHARACTER),
}));
