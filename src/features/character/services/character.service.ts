import { CharacterGender } from '../../../domain/types/enums';
import { useCharacterStore } from '../../../stores/characterStore';
import { useSessionStore } from '../../../stores/sessionStore';
import type { CharacterConfigModel, CharacterSaveResponse } from '../types/character.types';

function toCharacterGender(raw: string): CharacterGender {
  return raw === 'FEMALE' ? CharacterGender.FEMALE : CharacterGender.MALE;
}

export function hydrateCharacterStoreFromServer(
  char: NonNullable<CharacterSaveResponse['character']> | null | undefined,
): void {
  if (!char) return;
  useCharacterStore.getState().setCharacterDraft({
    characterId: char.id,
    gender: toCharacterGender(char.gender),
    displayName: char.displayName,
    outfitId: char.outfitId,
    accessories: char.accessoryIds,
    appearance: {
      baseCharacterId: char.baseCharacterId,
      skinToneId: char.skinToneId,
      hairStyleId: char.hairStyleId,
      hairColorId: char.hairColorId,
      faceId: char.faceId,
      animationProfileId: char.animationProfileId,
    },
    isInitialized: true,
    createdAt: char.createdAt,
    updatedAt: char.updatedAt,
    version: char.version,
  });
}

async function characterApiFetch<T>(url: string, init?: RequestInit): Promise<T> {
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
        : 'Không thể lưu cấu hình nhân vật. Vui lòng thử lại.',
    );
  }

  return data as T;
}

export const characterService = {
  async fetchMyCharacter(): Promise<CharacterConfigModel | null> {
    const res = await characterApiFetch<{
      ok: boolean;
      character: CharacterSaveResponse['character'] | null;
    }>('/api/character/me');

    if (!res.character) return null;
    hydrateCharacterStoreFromServer(res.character);
    return {
      id: res.character.id,
      userId: res.character.userId,
      displayName: res.character.displayName,
      baseCharacterId: res.character.baseCharacterId,
      gender: toCharacterGender(res.character.gender),
      skinToneId: res.character.skinToneId,
      hairStyleId: res.character.hairStyleId,
      hairColorId: res.character.hairColorId,
      faceId: res.character.faceId,
      outfitId: res.character.outfitId,
      accessoryIds: res.character.accessoryIds,
      animationProfileId: res.character.animationProfileId,
      createdAt: res.character.createdAt,
      updatedAt: res.character.updatedAt,
      version: res.character.version,
    };
  },

  async saveMyCharacter(draft: CharacterConfigModel): Promise<CharacterSaveResponse> {
    const res = await characterApiFetch<CharacterSaveResponse>('/api/character/me', {
      method: 'POST',
      body: JSON.stringify({
        displayName: draft.displayName,
        baseCharacterId: draft.baseCharacterId,
        gender: draft.gender,
        skinToneId: draft.skinToneId,
        hairStyleId: draft.hairStyleId,
        hairColorId: draft.hairColorId,
        faceId: draft.faceId,
        outfitId: draft.outfitId,
        accessoryIds: draft.accessoryIds,
        animationProfileId: draft.animationProfileId,
      }),
    });

    if (res.ok && res.character) {
      hydrateCharacterStoreFromServer(res.character);
    }

    return res;
  },
};
