import { CharacterGender } from '../../../domain/types/enums';

export type CharacterAnimationState =
  | 'IDLE'
  | 'WALK'
  | 'RUN'
  | 'TURN'
  | 'STOP'
  | 'WAVE'
  | 'TALK'
  | 'LISTEN'
  | 'POINT'
  | 'RECEIVE'
  | 'HOLD_BOOK'
  | 'JUMP'
  | 'THINK'
  | 'CELEBRATE'
  | 'SIT'
  | 'READ';

export type CharacterOutfitId =
  | 'uniform_default'
  | 'outfit_white_shirt'
  | 'outfit_ao_dai_white'
  | 'outfit_ao_dai_hue'
  | 'outfit_ao_dai_purple'
  | 'outfit_ao_dai_red'
  | 'outfit_explorer'
  | 'outfit_field_trip'
  | 'outfit_festival'
  | 'outfit_museum';

export type CharacterLayerSlot =
  | 'REAR_HAIR'
  | 'REAR_ACCESSORIES'
  | 'BASE_BODY'
  | 'SKIN'
  | 'OUTFIT'
  | 'FACE'
  | 'FRONT_HAIR'
  | 'FRONT_ACCESSORIES';

export type CharacterHairStyleId =
  | 'hair_default'
  | 'hair_short_neat'
  | 'hair_side_part'
  | 'hair_layer_soft'
  | 'hair_comma_bangs'
  | 'hair_wavy_medium'
  | 'hair_ponytail_high'
  | 'hair_low_ponytail'
  | 'hair_bob_classic'
  | 'hair_twin_braids'
  | 'hair_sporty_spiky'
  | 'hair_long_straight';

export type CharacterFaceId =
  | 'face_cheerful'
  | 'face_curious'
  | 'face_determined'
  | 'face_gentle'
  | 'face_scholarly'
  | 'face_playful'
  | 'face_proud'
  | 'face_calm';

export interface CharacterConfigModel {
  id: string | null;
  userId: string | null;
  displayName: string;
  baseCharacterId: 'student_boy_default' | 'student_girl_default';
  gender: CharacterGender;
  skinToneId: 'skin_natural' | 'skin_warm' | 'skin_bright';
  hairStyleId: CharacterHairStyleId;
  hairColorId: 'hair_chestnut' | 'hair_dark_espresso' | 'hair_warm_amber';
  faceId: CharacterFaceId;
  outfitId: CharacterOutfitId;
  accessoryIds: string[];
  animationProfileId: 'student_idle_v1';
  createdAt: string | null;
  updatedAt: string | null;
  version: number;
}

export interface CharacterAssetOption {
  id: string;
  label: string;
  description: string;
  layerSlot: CharacterLayerSlot;
  available: boolean;
  unlockedByDefault: boolean;
  lockReason?: string;
  swatchColor?: string;
  filterCss?: string;
  spritePath?: string;
}

export interface CharacterSaveResponse {
  ok: boolean;
  message: string;
  character?: {
    id: string;
    userId: string;
    displayName: string;
    baseCharacterId: 'student_boy_default' | 'student_girl_default';
    gender: 'MALE' | 'FEMALE';
    skinToneId: 'skin_natural' | 'skin_warm' | 'skin_bright';
    hairStyleId: CharacterHairStyleId;
    hairColorId: 'hair_chestnut' | 'hair_dark_espresso' | 'hair_warm_amber';
    faceId: CharacterFaceId;
    outfitId: CharacterOutfitId;
    accessoryIds: string[];
    animationProfileId: 'student_idle_v1';
    version: number;
    createdAt: string;
    updatedAt: string;
  };
  nextRoute?: string;
}
