export type ServerCharacterGender = 'MALE' | 'FEMALE';

export const ALLOWED_BASE_CHARACTER_IDS = ['student_boy_default', 'student_girl_default'] as const;
export const ALLOWED_SKIN_TONE_IDS = ['skin_natural', 'skin_warm', 'skin_bright'] as const;
export const ALLOWED_HAIR_STYLE_IDS = [
  'hair_default',
  'hair_short_neat',
  'hair_side_part',
  'hair_layer_soft',
  'hair_comma_bangs',
  'hair_wavy_medium',
  'hair_ponytail_high',
  'hair_low_ponytail',
  'hair_bob_classic',
  'hair_twin_braids',
  'hair_sporty_spiky',
  'hair_long_straight',
] as const;
export const ALLOWED_HAIR_COLOR_IDS = ['hair_chestnut', 'hair_dark_espresso', 'hair_warm_amber'] as const;
export const ALLOWED_FACE_IDS = [
  'face_cheerful',
  'face_curious',
  'face_determined',
  'face_gentle',
  'face_scholarly',
  'face_playful',
  'face_proud',
  'face_calm',
] as const;
export const ALLOWED_OUTFIT_IDS = [
  'uniform_default',
  'outfit_white_shirt',
  'outfit_ao_dai_white',
  'outfit_ao_dai_hue',
  'outfit_ao_dai_purple',
  'outfit_ao_dai_red',
  'outfit_explorer',
  'outfit_field_trip',
  'outfit_festival',
  'outfit_museum',
] as const;
export const ALLOWED_ACCESSORY_IDS = [
  'acc_pith_hat',
  'acc_non_la',
  'acc_glasses',
  'acc_camera',
  'acc_compass',
  'acc_backpack',
  'acc_crossbody_bag',
  'acc_storage_bag',
  'acc_hair_ribbon',
  'acc_scarf',
  'acc_shoes_heritage',
] as const;
export const ALLOWED_ANIMATION_PROFILE_IDS = ['student_idle_v1'] as const;

export interface CharacterSavePayload {
  displayName: string;
  baseCharacterId: (typeof ALLOWED_BASE_CHARACTER_IDS)[number];
  gender: ServerCharacterGender;
  skinToneId: (typeof ALLOWED_SKIN_TONE_IDS)[number];
  hairStyleId: (typeof ALLOWED_HAIR_STYLE_IDS)[number];
  hairColorId: (typeof ALLOWED_HAIR_COLOR_IDS)[number];
  faceId: (typeof ALLOWED_FACE_IDS)[number];
  outfitId: (typeof ALLOWED_OUTFIT_IDS)[number];
  accessoryIds: Array<(typeof ALLOWED_ACCESSORY_IDS)[number]>;
  animationProfileId: (typeof ALLOWED_ANIMATION_PROFILE_IDS)[number];
}

const DISALLOWED_NAME_PATTERNS = [
  /[<>`{}[\]\\]/,
  /(?:script|javascript:|onerror|onload)/i,
  /\b(?:admin|super\s*admin|root|system)\b/i,
];

export function validateCharacterDisplayName(raw: string): { ok: true; value: string } | { ok: false; message: string } {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2 || cleaned.length > 28) {
    return { ok: false, message: 'Tên nhân vật cần có độ dài từ 2 đến 28 ký tự.' };
  }
  for (const pattern of DISALLOWED_NAME_PATTERNS) {
    if (pattern.test(cleaned)) {
      return { ok: false, message: 'Tên nhân vật chứa ký tự hoặc từ khóa không phù hợp.' };
    }
  }
  return { ok: true, value: cleaned };
}

export function validateCharacterPayload(
  rawBody: unknown,
): { ok: true; value: CharacterSavePayload } | { ok: false; message: string } {
  const body = (rawBody ?? {}) as Record<string, unknown>;

  const nameResult = validateCharacterDisplayName(typeof body.displayName === 'string' ? body.displayName : '');
  if (!nameResult.ok) {
    return nameResult;
  }

  const genderRaw = String(body.gender ?? '').trim().toUpperCase();
  if (genderRaw !== 'MALE' && genderRaw !== 'FEMALE') {
    return { ok: false, message: 'Vui lòng chọn nhân vật Nam hoặc Nữ hợp lệ.' };
  }
  const gender = genderRaw as ServerCharacterGender;

  const expectedBaseId = gender === 'MALE' ? 'student_boy_default' : 'student_girl_default';
  const baseCharacterId =
    typeof body.baseCharacterId === 'string' &&
    (ALLOWED_BASE_CHARACTER_IDS as readonly string[]).includes(body.baseCharacterId)
      ? (body.baseCharacterId as CharacterSavePayload['baseCharacterId'])
      : expectedBaseId;

  if ((gender === 'MALE' && baseCharacterId !== 'student_boy_default') || (gender === 'FEMALE' && baseCharacterId !== 'student_girl_default')) {
    return { ok: false, message: 'Mã nhân vật gốc không khớp với lựa chọn Nam/Nữ.' };
  }

  const skinToneId = String(body.skinToneId ?? 'skin_natural');
  if (!(ALLOWED_SKIN_TONE_IDS as readonly string[]).includes(skinToneId)) {
    return { ok: false, message: 'Tông màu ngoại hình không tồn tại trong hệ thống tài nguyên.' };
  }

  const hairStyleId = String(body.hairStyleId ?? 'hair_default');
  if (!(ALLOWED_HAIR_STYLE_IDS as readonly string[]).includes(hairStyleId)) {
    return { ok: false, message: 'Kiểu tóc được chọn chưa có tài nguyên khả dụng.' };
  }

  const hairColorId = String(body.hairColorId ?? 'hair_chestnut');
  if (!(ALLOWED_HAIR_COLOR_IDS as readonly string[]).includes(hairColorId)) {
    return { ok: false, message: 'Sắc độ tóc không tồn tại trong danh mục hợp lệ.' };
  }

  const faceId = String(body.faceId ?? 'face_cheerful');
  if (!(ALLOWED_FACE_IDS as readonly string[]).includes(faceId)) {
    return { ok: false, message: 'Biểu cảm khuôn mặt không hợp lệ.' };
  }

  const outfitId = String(body.outfitId ?? 'uniform_default');
  if (!(ALLOWED_OUTFIT_IDS as readonly string[]).includes(outfitId)) {
    return {
      ok: false,
      message: 'Trang phục này chưa được mở khóa. Học sinh khởi đầu với đồng phục mặc định.',
    };
  }

  const animationProfileId = String(body.animationProfileId ?? 'student_idle_v1');
  if (!(ALLOWED_ANIMATION_PROFILE_IDS as readonly string[]).includes(animationProfileId)) {
    return { ok: false, message: 'Cấu hình hoạt ảnh nhân vật không hợp lệ.' };
  }

  const rawAccessories = Array.isArray(body.accessoryIds) ? body.accessoryIds : [];
  const uniqueAccessories: Array<(typeof ALLOWED_ACCESSORY_IDS)[number]> = [];
  for (const item of rawAccessories) {
    const id = String(item);
    if (!(ALLOWED_ACCESSORY_IDS as readonly string[]).includes(id)) {
      return { ok: false, message: `Phụ kiện "${id}" không nằm trong danh mục khả dụng.` };
    }
    const typedId = id as (typeof ALLOWED_ACCESSORY_IDS)[number];
    if (!uniqueAccessories.includes(typedId)) {
      uniqueAccessories.push(typedId);
    }
  }

  return {
    ok: true,
    value: {
      displayName: nameResult.value,
      baseCharacterId,
      gender,
      skinToneId: skinToneId as CharacterSavePayload['skinToneId'],
      hairStyleId: hairStyleId as CharacterSavePayload['hairStyleId'],
      hairColorId: hairColorId as CharacterSavePayload['hairColorId'],
      faceId: faceId as CharacterSavePayload['faceId'],
      outfitId: outfitId as CharacterSavePayload['outfitId'],
      accessoryIds: uniqueAccessories,
      animationProfileId: animationProfileId as CharacterSavePayload['animationProfileId'],
    },
  };
}
