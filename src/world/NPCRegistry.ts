/**
 * V13.4 — Independent NPC Profile Registry.
 *
 * Strictly separates NPC appearance, gender, outfits, and bust portraits from student AvatarConfig.
 * Prevents any NPC (such as Cô Minh Khuê at Station 03) from ever falling back to
 * a male FPT School student uniform.
 */

export type NpcGender = 'FEMALE' | 'MALE';

export interface NpcProfileRecord {
  npcId: string;
  stationOrSceneId: string;
  displayName: string;
  gender: NpcGender;
  role: string;
  faceId: string;
  hairstyleId: string;
  hairColorId: string;
  skinToneId: string;
  outfitId: string;
  worldSpriteArchetype: string;
  /** High-resolution 2D bust portrait URL (3:4), isolated inside DialogueModal */
  portraitAsset: string;
  portraitFilename: string;
  /** Independent world sprite identifier */
  worldSpriteAsset: string;
  dialogueContent: {
    greeting: string;
    roleHint: string;
  };
}

function resolveNpcPortraitUrl(filename: string): string {
  return new URL(`../assets/images/${filename}`, import.meta.url).href;
}

const PORTRAIT_CO_MINH_KHUE = 'npc_portrait_co_minh_khue_v134_1796831019850.jpg';
const PORTRAIT_LIBRARIAN = 'npc_portrait_librarian_v134_1796831020724.jpg';
const PORTRAIT_ARCHAEOLOGIST = 'npc_portrait_archaeologist_v134_1796831022447.jpg';
const PORTRAIT_HISTORIAN = 'npc_portrait_historian_v134_1796831023661.jpg';

export const NPC_REGISTRY: readonly NpcProfileRecord[] = [
  {
    npcId: 'npc_co_minh_khue',
    stationOrSceneId: 'HUE-03',
    displayName: 'Cô Minh Khuê',
    gender: 'FEMALE',
    role: 'Hướng dẫn viên Hoàng thành Huế',
    faceId: 'face_gentle_adult_female',
    hairstyleId: 'hair_hue_half_up_gold_pin',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_natural',
    outfitId: 'outfit_ao_dai_hue',
    worldSpriteArchetype: 'guide_imperial',
    portraitFilename: PORTRAIT_CO_MINH_KHUE,
    portraitAsset: resolveNpcPortraitUrl(PORTRAIT_CO_MINH_KHUE),
    worldSpriteAsset: 'sprite_adult_female_ao_dai_hue',
    dialogueContent: {
      greeting:
        'Chào mừng em đến với Đại Nội Huế! Cô là Minh Khuê, hướng dẫn viên sẽ đồng hành cùng em giải mã kiến trúc và di sản triều Nguyễn.',
      roleHint: 'Hướng dẫn viên Di tích Cố đô Huế',
    },
  },
  {
    npcId: 'npc_librarian_fpt',
    stationOrSceneId: 'fpt_library',
    displayName: 'Cô Thủ thư FPT School Huế',
    gender: 'FEMALE',
    role: 'Quản thủ Thư viện Gamma 1.01',
    faceId: 'face_warm_glasses_female',
    hairstyleId: 'hair_low_bun_neat',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_natural',
    outfitId: 'outfit_ao_dai_mint',
    worldSpriteArchetype: 'librarian',
    portraitFilename: PORTRAIT_LIBRARIAN,
    portraitAsset: resolveNpcPortraitUrl(PORTRAIT_LIBRARIAN),
    worldSpriteAsset: 'sprite_adult_female_ao_dai_mint',
    dialogueContent: {
      greeting:
        'Chào em đến với Thư viện Gamma 1.01! Cô sẽ cấp Hộ chiếu Di sản để em bắt đầu hành trình khám phá Huế nhé.',
      roleHint: 'Quản thủ Thư viện FPT School Huế',
    },
  },
  {
    npcId: 'npc_teacher_fpt',
    stationOrSceneId: 'fpt_lobby',
    displayName: 'Cô giáo hướng dẫn',
    gender: 'FEMALE',
    role: 'Giáo viên Giáo dục Địa phương · FPT School Huế',
    faceId: 'face_warm_glasses_female',
    hairstyleId: 'hair_low_bun_neat',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_natural',
    outfitId: 'outfit_ao_dai_mint',
    worldSpriteArchetype: 'teacher_female',
    portraitFilename: PORTRAIT_LIBRARIAN,
    portraitAsset: resolveNpcPortraitUrl(PORTRAIT_LIBRARIAN),
    worldSpriteAsset: 'sprite_adult_female_ao_dai_mint',
    dialogueContent: {
      greeting:
        'Chào các em học sinh FPT School Huế! Hãy ghé Thư viện nhận Hộ chiếu Di sản rồi ra cổng trường đón xe đi khám phá Cố đô nhé.',
      roleHint: 'Giáo viên đồng hành FPT School Huế',
    },
  },
  {
    npcId: 'npc_hue01_archaeologist',
    stationOrSceneId: 'HUE-01',
    displayName: 'Nhà khảo cổ học',
    gender: 'MALE',
    role: 'Chuyên gia khảo cổ Sa Huỳnh – Chăm Pa',
    faceId: 'face_scholar_male',
    hairstyleId: 'hair_short_neat_male',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_warm',
    outfitId: 'outfit_explorer',
    worldSpriteArchetype: 'guide_archaeologist',
    portraitFilename: PORTRAIT_ARCHAEOLOGIST,
    portraitAsset: resolveNpcPortraitUrl(PORTRAIT_ARCHAEOLOGIST),
    worldSpriteAsset: 'sprite_adult_male_archaeologist',
    dialogueContent: {
      greeting:
        'Chào nhà thám hiểm trẻ! Cùng chú giải mã các hiện vật Sa Huỳnh và dấu tích Tháp Phú Diên cổ xưa nhé.',
      roleHint: 'Nhà khảo cổ học Trạm 01',
    },
  },
  {
    npcId: 'npc_hue02_historian',
    stationOrSceneId: 'HUE-02',
    displayName: 'Người giữ sử liệu',
    gender: 'FEMALE',
    role: 'Nhà nghiên cứu lịch sử Thuận Hóa – Phú Xuân',
    faceId: 'face_scholar_female',
    hairstyleId: 'hair_classic_pearl_clip',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_natural',
    outfitId: 'outfit_ao_dai_hue',
    worldSpriteArchetype: 'guide_historian',
    portraitFilename: PORTRAIT_HISTORIAN,
    portraitAsset: resolveNpcPortraitUrl(PORTRAIT_HISTORIAN),
    worldSpriteAsset: 'sprite_adult_female_ao_dai_teal',
    dialogueContent: {
      greeting:
        'Chào mừng em tới không gian sử liệu Thuận Hóa – Phú Xuân! Hãy cùng cô ghép nối những dấu mốc lịch sử quan trọng của vùng đất Huế.',
      roleHint: 'Người giữ sử liệu Trạm 02',
    },
  },
  {
    npcId: 'npc_hue04_curator',
    stationOrSceneId: 'HUE-04',
    displayName: 'Thuyết minh viên Bảo tàng',
    gender: 'FEMALE',
    role: 'Hướng dẫn viên Bảo tàng Hồ Chí Minh TP. Huế',
    faceId: 'face_scholar_female',
    hairstyleId: 'hair_classic_pearl_clip',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_natural',
    outfitId: 'outfit_ao_dai_hue',
    worldSpriteArchetype: 'guide_curator',
    portraitFilename: PORTRAIT_HISTORIAN,
    portraitAsset: resolveNpcPortraitUrl(PORTRAIT_HISTORIAN),
    worldSpriteAsset: 'sprite_adult_female_ao_dai_teal',
    dialogueContent: {
      greeting:
        'Chào em đến với Bảo tàng Hồ Chí Minh tại số 7 Lê Lợi! Cùng cô tìm hiểu những năm tháng tuổi trẻ của Người tại Huế.',
      roleHint: 'Thuyết minh viên Trạm 04',
    },
  },
  {
    npcId: 'npc_hue05_artisan',
    stationOrSceneId: 'HUE-05',
    displayName: 'Nghệ nhân Làng Sình',
    gender: 'MALE',
    role: 'Nghệ nhân tranh mộc bản dân gian Làng Sình',
    faceId: 'face_artisan_male',
    hairstyleId: 'hair_short_neat_male',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_warm',
    outfitId: 'outfit_explorer',
    worldSpriteArchetype: 'guide_artisan',
    portraitFilename: PORTRAIT_ARCHAEOLOGIST,
    portraitAsset: resolveNpcPortraitUrl(PORTRAIT_ARCHAEOLOGIST),
    worldSpriteAsset: 'sprite_adult_male_artisan',
    dialogueContent: {
      greeting:
        'Chào cháu đến xưởng tranh dân gian Làng Sình! Hãy cùng chú khám phá kỹ thuật khắc mộc bản và pha màu tự nhiên của làng nghề Huế.',
      roleHint: 'Nghệ nhân Trạm 05',
    },
  },
  {
    npcId: 'npc_hue06_musician',
    stationOrSceneId: 'HUE-06',
    displayName: 'Nghệ nhân Ca Huế',
    gender: 'FEMALE',
    role: 'Nghệ nhân diễn xướng Ca Huế · Bến Tòa Khâm',
    faceId: 'face_gentle_adult_female',
    hairstyleId: 'hair_hue_half_up_gold_pin',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_natural',
    outfitId: 'outfit_ao_dai_hue',
    worldSpriteArchetype: 'guide_musician',
    portraitFilename: PORTRAIT_CO_MINH_KHUE,
    portraitAsset: resolveNpcPortraitUrl(PORTRAIT_CO_MINH_KHUE),
    worldSpriteAsset: 'sprite_adult_female_ao_dai_hue',
    dialogueContent: {
      greeting:
        'Chào em đến Bến thuyền Tòa Khâm bên dòng sông Hương! Cùng cô lắng nghe những làn điệu Ca Huế và thanh âm xứ Huế nhé.',
      roleHint: 'Nghệ nhân âm nhạc Trạm 06',
    },
  },
  {
    npcId: 'npc_hue07_ecologist',
    stationOrSceneId: 'HUE-07',
    displayName: 'Chuyên gia Sinh thái Rú Chá',
    gender: 'MALE',
    role: 'Nhà nghiên cứu hệ sinh thái đầm phá Tam Giang – Rú Chá',
    faceId: 'face_scholar_male',
    hairstyleId: 'hair_short_neat_male',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_warm',
    outfitId: 'outfit_explorer',
    worldSpriteArchetype: 'guide_ecologist',
    portraitFilename: PORTRAIT_ARCHAEOLOGIST,
    portraitAsset: resolveNpcPortraitUrl(PORTRAIT_ARCHAEOLOGIST),
    worldSpriteAsset: 'sprite_adult_male_ecologist',
    dialogueContent: {
      greeting:
        'Chào em đến với rừng ngập mặn nguyên sinh Rú Chá! Hãy cùng chú tìm hiểu vai trò của rừng chá đối với đầm phá Tam Giang.',
      roleHint: 'Chuyên gia sinh thái Trạm 07',
    },
  },
  {
    npcId: 'npc_hue08_planner',
    stationOrSceneId: 'HUE-08',
    displayName: 'Kiến trúc sư Đô thị Huế',
    gender: 'FEMALE',
    role: 'Chuyên gia quy hoạch đô thị di sản xanh Huế',
    faceId: 'face_scholar_female',
    hairstyleId: 'hair_classic_pearl_clip',
    hairColorId: 'hair_dark_espresso',
    skinToneId: 'skin_natural',
    outfitId: 'outfit_ao_dai_mint',
    worldSpriteArchetype: 'guide_planner',
    portraitFilename: PORTRAIT_HISTORIAN,
    portraitAsset: resolveNpcPortraitUrl(PORTRAIT_HISTORIAN),
    worldSpriteAsset: 'sprite_adult_female_ao_dai_mint',
    dialogueContent: {
      greeting:
        'Chào mừng em tới Công viên Thương Bạc! Cùng cô khám phá tầm nhìn đô thị di sản xanh, thông minh và bền vững của Huế hôm nay.',
      roleHint: 'Chuyên gia đô thị Trạm 08',
    },
  },
];

export function getNpcById(npcId: string): NpcProfileRecord | undefined {
  return NPC_REGISTRY.find((n) => n.npcId === npcId);
}

/**
 * Resolves any NPC by npcId, archetype string, or display name.
 * Guaranteed to NEVER return a student FPT uniform fallback.
 */
export function resolveNpcProfile(query: {
  npcId?: string;
  archetype?: string;
  displayName?: string;
}): NpcProfileRecord {
  if (query.npcId) {
    const exact = getNpcById(query.npcId);
    if (exact) return exact;
  }

  const nameLower = (query.displayName ?? '').toLowerCase();
  if (nameLower.includes('minh khuê')) {
    return NPC_REGISTRY[0];
  }
  if (nameLower.includes('thủ thư')) {
    return NPC_REGISTRY[1];
  }
  if (nameLower.includes('cô giáo')) {
    return NPC_REGISTRY[2];
  }
  if (nameLower.includes('khảo cổ')) {
    return NPC_REGISTRY[3];
  }
  if (nameLower.includes('sử liệu')) {
    return NPC_REGISTRY[4];
  }
  if (nameLower.includes('nghệ nhân') && nameLower.includes('sình')) {
    return NPC_REGISTRY[6];
  }
  if (nameLower.includes('ca huế') || nameLower.includes('âm nhạc')) {
    return NPC_REGISTRY[7];
  }
  if (nameLower.includes('sinh thái') || nameLower.includes('rú chá')) {
    return NPC_REGISTRY[8];
  }
  if (nameLower.includes('đô thị') || nameLower.includes('kiến trúc')) {
    return NPC_REGISTRY[9];
  }

  const archLower = (query.archetype ?? '').toLowerCase();
  if (archLower.includes('imperial') || archLower.includes('royal')) return NPC_REGISTRY[0];
  if (archLower.includes('librarian')) return NPC_REGISTRY[1];
  if (archLower.includes('teacher')) return NPC_REGISTRY[2];
  if (archLower.includes('archaeologist')) return NPC_REGISTRY[3];
  if (archLower.includes('historian')) return NPC_REGISTRY[4];
  if (archLower.includes('curator')) return NPC_REGISTRY[5];
  if (archLower.includes('artisan')) return NPC_REGISTRY[6];
  if (archLower.includes('musician')) return NPC_REGISTRY[7];
  if (archLower.includes('ecologist')) return NPC_REGISTRY[8];
  if (archLower.includes('planner') || archLower.includes('modern') || archLower.includes('architect')) {
    return NPC_REGISTRY[9];
  }

  return NPC_REGISTRY[0];
}
