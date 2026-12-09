import welcomeHeroKeyArt from '../assets/images/welcome_hero_keyart_v8.jpg';
import studentDuoPortrait from '../assets/images/student_duo_portrait_v10_1796748585440.jpg';
import teacherDuoPortrait from '../assets/images/teacher_duo_portrait_v10_1796748586882.jpg';
import type { CharacterConfigModel } from '../features/character/types/character.types';
import type { Chibi2DDirection, Chibi2DPose, SpriteArchetype2D } from '../components/character2d/ChibiSprite2D';

export type CharacterRenderMode = 'STATIC_ILLUSTRATION' | 'ANIMATED_2D_SPRITE' | 'SAVED_PORTRAIT';

export type CharacterAnimationName =
  | 'idle'
  | 'walk'
  | 'talk'
  | 'wave'
  | 'observe'
  | 'read'
  | 'interact'
  | 'celebrate';

export interface CharacterRegistryEntry {
  characterId: string;
  label: string;
  role: 'STUDENT' | 'TEACHER' | 'NPC';
  archetype: SpriteArchetype2D;
  baseArtwork: string;
  portrait: string;
  fullBodyIllustration: string;
  supportedDirections: readonly Chibi2DDirection[];
  supportedAnimations: readonly CharacterAnimationName[];
  defaultOutfitId: string;
}

/**
 * V10.0 §02–§03 SINGLE CHARACTER SYSTEM — CharacterAssetRegistry.
 * Locks the entire visual identity across all 13 screens to the canonical THCS Ghibli-2D
 * artwork established on the Homepage (`welcome_hero_keyart_v8.jpg`).
 * Strictly removes legacy elementary chibi PNGs and mismatched 3D teachers.
 */
export const CHARACTER_ASSET_REGISTRY = {
  version: 'V10.0_THCS_LOCK',
  styleSpec: {
    targetAgeGroup: 'THCS (12–15 tuổi)',
    headToBodyRatio: 5.5,
    outlineColor: '#4A3123',
    uniformPrimaryHex: '#F58220',
    uniformLogoAllowed: false,
  },
  masterReferenceArtwork: welcomeHeroKeyArt,
  staticIllustrations: {
    homepageHero: welcomeHeroKeyArt,
    studentDuo: studentDuoPortrait,
    teacherDuo: teacherDuoPortrait,
  },
  supportedDirections: ['front', 'back', 'left', 'right'] as readonly Chibi2DDirection[],
  supportedAnimations: [
    'idle',
    'walk',
    'talk',
    'wave',
    'observe',
    'read',
    'interact',
    'celebrate',
  ] as readonly CharacterAnimationName[],
  entries: {
    student_boy_default: {
      characterId: 'student_boy_default',
      label: 'Nam sinh FPT School Huế',
      role: 'STUDENT',
      archetype: 'student_boy',
      baseArtwork: welcomeHeroKeyArt,
      portrait: studentDuoPortrait,
      fullBodyIllustration: studentDuoPortrait,
      supportedDirections: ['front', 'back', 'left', 'right'],
      supportedAnimations: ['idle', 'walk', 'talk', 'wave', 'observe', 'read', 'interact', 'celebrate'],
      defaultOutfitId: 'uniform_default',
    },
    student_girl_default: {
      characterId: 'student_girl_default',
      label: 'Nữ sinh FPT School Huế',
      role: 'STUDENT',
      archetype: 'student_girl',
      baseArtwork: welcomeHeroKeyArt,
      portrait: studentDuoPortrait,
      fullBodyIllustration: studentDuoPortrait,
      supportedDirections: ['front', 'back', 'left', 'right'],
      supportedAnimations: ['idle', 'walk', 'talk', 'wave', 'observe', 'read', 'interact', 'celebrate'],
      defaultOutfitId: 'uniform_default',
    },
    teacher_male_default: {
      characterId: 'teacher_male_default',
      label: 'Thầy giáo Đồng hành',
      role: 'TEACHER',
      archetype: 'teacher_male',
      baseArtwork: teacherDuoPortrait,
      portrait: teacherDuoPortrait,
      fullBodyIllustration: teacherDuoPortrait,
      supportedDirections: ['front', 'back', 'left', 'right'],
      supportedAnimations: ['idle', 'walk', 'talk', 'wave', 'observe', 'read', 'interact', 'celebrate'],
      defaultOutfitId: 'outfit_teacher_male',
    },
    teacher_female_default: {
      characterId: 'teacher_female_default',
      label: 'Cô giáo Đồng hành',
      role: 'TEACHER',
      archetype: 'teacher_female',
      baseArtwork: teacherDuoPortrait,
      portrait: teacherDuoPortrait,
      fullBodyIllustration: teacherDuoPortrait,
      supportedDirections: ['front', 'back', 'left', 'right'],
      supportedAnimations: ['idle', 'walk', 'talk', 'wave', 'observe', 'read', 'interact', 'celebrate'],
      defaultOutfitId: 'outfit_ao_dai_mint',
    },
    npc_librarian: {
      characterId: 'npc_librarian',
      label: 'Quản thủ Thư viện FPT School Huế',
      role: 'NPC',
      archetype: 'librarian',
      baseArtwork: teacherDuoPortrait,
      portrait: teacherDuoPortrait,
      fullBodyIllustration: teacherDuoPortrait,
      supportedDirections: ['front', 'back', 'left', 'right'],
      supportedAnimations: ['idle', 'talk', 'wave', 'read', 'interact'],
      defaultOutfitId: 'outfit_ao_dai_mint',
    },
    npc_archaeologist: {
      characterId: 'npc_archaeologist',
      label: 'Chuyên gia Khảo cổ học',
      role: 'NPC',
      archetype: 'guide_archaeologist',
      baseArtwork: teacherDuoPortrait,
      portrait: teacherDuoPortrait,
      fullBodyIllustration: teacherDuoPortrait,
      supportedDirections: ['front', 'back', 'left', 'right'],
      supportedAnimations: ['idle', 'talk', 'wave', 'observe', 'interact'],
      defaultOutfitId: 'outfit_explorer',
    },
    npc_historian: {
      characterId: 'npc_historian',
      label: 'Nhà Sử học Thuận Hóa – Phú Xuân',
      role: 'NPC',
      archetype: 'guide_historian',
      baseArtwork: teacherDuoPortrait,
      portrait: teacherDuoPortrait,
      fullBodyIllustration: teacherDuoPortrait,
      supportedDirections: ['front', 'back', 'left', 'right'],
      supportedAnimations: ['idle', 'talk', 'wave', 'read', 'interact'],
      defaultOutfitId: 'outfit_ao_dai_hue',
    },
  } satisfies Record<string, CharacterRegistryEntry>,
  /** Screen rendering policy per V10.0 §02 */
  screenDisplayMode: {
    homepage: 'STATIC_ILLUSTRATION',
    roleSelection: 'STATIC_ILLUSTRATION',
    login: 'STATIC_ILLUSTRATION',
    register: 'STATIC_ILLUSTRATION',
    characterStudio: 'ANIMATED_2D_SPRITE',
    wardrobe: 'ANIMATED_2D_SPRITE',
    school: 'ANIMATED_2D_SPRITE',
    library: 'ANIMATED_2D_SPRITE',
    passport: 'SAVED_PORTRAIT',
    stations: 'ANIMATED_2D_SPRITE',
    minigame: 'ANIMATED_2D_SPRITE',
    multiplayer: 'ANIMATED_2D_SPRITE',
    leaderboard: 'SAVED_PORTRAIT',
  } satisfies Record<string, CharacterRenderMode>,
} as const;

export interface ResolvedAvatarSpriteProps {
  gender: 'MALE' | 'FEMALE';
  outfitId: string;
  accessoryIds: string[];
  skinToneId: string;
  hairColorId: string;
  faceId: string;
  pose: Chibi2DPose;
  direction: Chibi2DDirection;
}

/**
 * Normalizes any saved AvatarProfile or Zustand CharacterStore snapshot into unified
 * ChibiSprite2D props so every screen displays the exact same character identity.
 */
export function resolveAvatarSpriteProps(
  profile: Partial<CharacterConfigModel> | null | undefined,
  overrides?: Partial<Pick<ResolvedAvatarSpriteProps, 'pose' | 'direction'>>,
): ResolvedAvatarSpriteProps {
  const gender: 'MALE' | 'FEMALE' =
    String(profile?.gender ?? 'MALE').toUpperCase() === 'FEMALE' ? 'FEMALE' : 'MALE';
  return {
    gender,
    outfitId: profile?.outfitId || 'uniform_default',
    accessoryIds: Array.isArray(profile?.accessoryIds) ? profile.accessoryIds : [],
    skinToneId: profile?.skinToneId || 'skin_natural',
    hairColorId: profile?.hairColorId || 'hair_dark_espresso',
    faceId: profile?.faceId || 'face_cheerful',
    pose: overrides?.pose ?? 'idle',
    direction: overrides?.direction ?? 'front',
  };
}
