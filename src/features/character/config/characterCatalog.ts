import { CharacterGender } from '../../../domain/types/enums';
import type {
  CharacterAssetOption,
  CharacterConfigModel,
} from '../types/character.types';

export const BASE_CHARACTER_CATALOG: ReadonlyArray<CharacterAssetOption> = [
  {
    id: 'student_boy_default',
    label: 'Nam sinh Huế',
    description: 'Đồng phục cam FPT School Huế (áo polo cam không logo, quần navy, giày thể thao)',
    layerSlot: 'BASE_BODY',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#F58220',
    spritePath: '/assets/characters/student-boy.png',
  },
  {
    id: 'student_girl_default',
    label: 'Nữ sinh Huế',
    description: 'Đồng phục cam FPT School Huế (áo polo cam không logo, váy xếp ly navy, giày thể thao)',
    layerSlot: 'BASE_BODY',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#F58220',
    spritePath: '/assets/characters/student-girl.png',
  },
];

export const SKIN_TONE_CATALOG: ReadonlyArray<CharacterAssetOption> = [
  {
    id: 'skin_natural',
    label: 'Tự nhiên',
    description: 'Tông da hồng hào ấm áp tự nhiên',
    layerSlot: 'SKIN',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#FADAC0',
    filterCss: 'none',
  },
  {
    id: 'skin_warm',
    label: 'Nắng ấm',
    description: 'Tông da khỏe khoắn rạng rỡ dưới nắng Huế',
    layerSlot: 'SKIN',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#EFC097',
    filterCss: 'sepia(0.08) saturate(1.06)',
  },
  {
    id: 'skin_bright',
    label: 'Sáng nhẹ',
    description: 'Tông da sáng trong trẻo',
    layerSlot: 'SKIN',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#FFE8D6',
    filterCss: 'brightness(1.04)',
  },
];

export const HAIR_STYLE_CATALOG: ReadonlyArray<CharacterAssetOption> = [
  { id: 'hair_default', label: 'Tóc học sinh chuẩn', description: 'Dáng tóc THCS tự nhiên thân thiện theo nhân vật Nam/Nữ', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#8A5434' },
  { id: 'hair_short_neat', label: 'Tóc ngắn gọn gàng', description: 'Kiểu tóc ngắn năng động, dễ vận động ngoài trời', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#3B261C' },
  { id: 'hair_side_part', label: 'Tóc rẽ ngôi lệch', description: 'Phong cách thanh lịch, sáng sủa cho học sinh THCS', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#5C3A21' },
  { id: 'hair_layer_soft', label: 'Tóc tỉa layer mềm', description: 'Tóc tỉa tầng tự nhiên ôm nhẹ khuôn mặt', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#6D4428' },
  { id: 'hair_comma_bangs', label: 'Tóc mái phẩy', description: 'Mái uốn nhẹ hiện đại, trẻ trung', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#4A2E1B' },
  { id: 'hair_wavy_medium', label: 'Tóc gợn sóng nhẹ', description: 'Độ dài trung bình, lọn sóng bồng bềnh tự nhiên', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#7A4C2E' },
  { id: 'hair_ponytail_high', label: 'Tóc buộc cao năng động', description: 'Gọn gàng cho hành trình đi bộ và đạp xe khám phá Huế', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#3A2318' },
  { id: 'hair_low_ponytail', label: 'Tóc buộc thấp dịu dàng', description: 'Phong cách nền nã phù hợp không gian Cố đô', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#52321E' },
  { id: 'hair_bob_classic', label: 'Tóc bob ngang vai', description: 'Kiểu tóc bob học sinh thanh thoát, tươi tắn', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#633D24' },
  { id: 'hair_twin_braids', label: 'Tóc tết hai bên', description: 'Nét truyền thống duyên dáng, hợp áo dài trắng', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#3E271C' },
  { id: 'hair_sporty_spiky', label: 'Tóc thể thao vuốt nhẹ', description: 'Tạo dáng khỏe khoắn cho nhà thám hiểm trẻ', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#2E1E16' },
  { id: 'hair_long_straight', label: 'Tóc dài thẳng truyền thống', description: 'Mái tóc dài mượt mà đậm nét xứ Huế', layerSlot: 'FRONT_HAIR', available: true, unlockedByDefault: true, swatchColor: '#261912' },
];

export const HAIR_COLOR_CATALOG: ReadonlyArray<CharacterAssetOption> = [
  {
    id: 'hair_chestnut',
    label: 'Nâu hạt dẻ',
    description: 'Tông nâu ấm mềm mại tự nhiên',
    layerSlot: 'FRONT_HAIR',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#8C5634',
  },
  {
    id: 'hair_dark_espresso',
    label: 'Nâu đen truyền thống',
    description: 'Tóc tối màu cổ điển, sắc nét',
    layerSlot: 'FRONT_HAIR',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#3B261C',
  },
  {
    id: 'hair_warm_amber',
    label: 'Nâu hổ phách',
    description: 'Sắc nâu ánh nắng dịu nhẹ',
    layerSlot: 'FRONT_HAIR',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#B57435',
  },
];

export const FACE_EXPRESSION_CATALOG: ReadonlyArray<CharacterAssetOption> = [
  { id: 'face_cheerful', label: 'Tươi cười', description: 'Ánh mắt long lanh và nụ cười rạng rỡ', layerSlot: 'FACE', available: true, unlockedByDefault: true, swatchColor: '#F4A261' },
  { id: 'face_curious', label: 'Ham khám phá', description: 'Ánh nhìn tò mò, háo hức tìm hiểu di sản', layerSlot: 'FACE', available: true, unlockedByDefault: true, swatchColor: '#2E8B78' },
  { id: 'face_determined', label: 'Tự tin', description: 'Thần thái bản lĩnh, sẵn sàng vượt thử thách', layerSlot: 'FACE', available: true, unlockedByDefault: true, swatchColor: '#D48C29' },
  { id: 'face_gentle', label: 'Hiền hòa', description: 'Ánh mắt dịu dàng, thân thiện xứ Huế', layerSlot: 'FACE', available: true, unlockedByDefault: true, swatchColor: '#6BBF9B' },
  { id: 'face_scholarly', label: 'Chăm chú', description: 'Đôi mắt tinh anh tập trung đọc tư liệu cổ', layerSlot: 'FACE', available: true, unlockedByDefault: true, swatchColor: '#3B82F6' },
  { id: 'face_playful', label: 'Tinh nghịch', description: 'Nụ cười lém lỉnh, tràn đầy năng lượng', layerSlot: 'FACE', available: true, unlockedByDefault: true, swatchColor: '#F59E0B' },
  { id: 'face_proud', label: 'Tự hào di sản', description: 'Gương mặt rạng rỡ khi hoàn thành thử thách', layerSlot: 'FACE', available: true, unlockedByDefault: true, swatchColor: '#B91C1C' },
  { id: 'face_calm', label: 'Điềm tĩnh', description: 'Phong thái chững chạc, quan sát tỉ mỉ', layerSlot: 'FACE', available: true, unlockedByDefault: true, swatchColor: '#64748B' },
];

/**
 * V6.0 Approved Outfit Catalog:
 * - Default outfit (`uniform_default`) is Đồng phục FPT School Huế (orange polo #F58220, ZERO logo).
 * - Preserves all 5 existing Outfit IDs so existing saved accounts keep working seamlessly.
 */
export const OUTFIT_CATALOG: ReadonlyArray<CharacterAssetOption> = [
  {
    id: 'uniform_default',
    label: 'Đồng phục FPT School Huế',
    description: 'Áo polo màu cam đặc trưng (không logo), quần/váy navy và giày thể thao năng động',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#F58220',
  },
  {
    id: 'outfit_white_shirt',
    label: 'Sơ mi trắng & cà vạt đỏ',
    description: 'Áo sơ mi học sinh trắng tinh khôi phối cà vạt đỏ và quần/váy xanh navy',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#F6F5F1',
  },
  {
    id: 'outfit_ao_dai_white',
    label: 'Áo dài trắng học sinh',
    description: 'Áo dài truyền thống thanh lịch, giữ trọn nét duyên dáng học trò xứ Huế',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#FAF9F5',
  },
  {
    id: 'outfit_ao_dai_hue',
    label: 'Áo dài tím Huế truyền thống',
    description: 'Áo dài sắc tím mộng mơ điểm viền vàng di sản, đậm bản sắc Cố đô',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#6D4C9E',
  },
  {
    id: 'outfit_explorer',
    label: 'Trang phục nhà khám phá',
    description: 'Áo kaki túi hộp dã ngoại phối khăn cổ xanh ngọc cho hành trình thực địa',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#C9A86C',
  },
  {
    id: 'outfit_ao_dai_purple',
    label: 'Áo dài tím mộng mơ',
    description: 'Áo dài sắc tím Huế dịu dàng cho các sự kiện văn hóa',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: false,
    swatchColor: '#7C3AED',
  },
  {
    id: 'outfit_ao_dai_red',
    label: 'Trang phục cảm hứng Nhật Bình',
    description: 'Trang phục lễ hội cung đình Huế thiết kế trang nhã',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: false,
    swatchColor: '#B91C1C',
  },
  {
    id: 'outfit_field_trip',
    label: 'Trang phục dã ngoại',
    description: 'Áo khoác gió nhẹ màu xanh ngọc thoáng mát cho các chuyến tham quan ngoài trời',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: false,
    swatchColor: '#0284C7',
  },
  {
    id: 'outfit_festival',
    label: 'Trang phục lễ hội',
    description: 'Trang phục sắc đỏ son lấy cảm hứng từ Festival Huế',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: false,
    swatchColor: '#B91C1C',
  },
  {
    id: 'outfit_museum',
    label: 'Trang phục bảo tàng',
    description: 'Áo sơ mi phối gile lịch sự dành cho hướng dẫn viên nhí tại bảo tàng',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: false,
    swatchColor: '#4338CA',
  },
];

export const ACCESSORY_CATALOG: ReadonlyArray<CharacterAssetOption> = [
  {
    id: 'acc_backpack',
    label: 'Balo khám phá',
    description: 'Balo học sinh nhẹ nhàng đeo gọn sau vai khi di chuyển',
    layerSlot: 'REAR_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#2B6CB0',
  },
  {
    id: 'acc_glasses',
    label: 'Kính mắt tri thức',
    description: 'Gọng kính tròn thanh mảnh tạo vẻ thông minh, gần gũi',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#4A5568',
  },
  {
    id: 'acc_pith_hat',
    label: 'Mũ khám phá di sản',
    description: 'Mũ rộng vành che nắng cho các chuyến đi thực địa',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#8B7344',
  },
  {
    id: 'acc_crossbody_bag',
    label: 'Túi đeo chéo dã ngoại',
    description: 'Túi vải đeo chéo đựng sổ tay ghi chép di sản',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#9C5E35',
  },
  {
    id: 'acc_camera',
    label: 'Máy ảnh tư liệu',
    description: 'Máy ảnh du khảo nhỏ gọn đeo trước ngực',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#374151',
  },
  {
    id: 'acc_compass',
    label: 'La bàn định hướng',
    description: 'La bàn đồng cổ điển dành cho nhà khám phá trẻ',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#C58B2B',
  },
  {
    id: 'acc_hair_ribbon',
    label: 'Nơ di sản',
    description: 'Chiếc nơ lụa duyên dáng gắn gọn gàng trên tóc',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#D95D78',
  },
  {
    id: 'acc_scarf',
    label: 'Khăn quàng đỏ',
    description: 'Khăn quàng đỏ tươi gọn gàng trên cổ áo học sinh',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#C9302C',
  },
  {
    id: 'acc_non_la',
    label: 'Nón lá xứ Huế',
    description: 'Nón lá chằm tay thanh thoát đặc trưng vùng đất Huế',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: false,
    swatchColor: '#F6E0A8',
  },
  {
    id: 'acc_shoes_heritage',
    label: 'Giày khám phá di sản',
    description: 'Giày thể thao đế mềm êm chân cho các hành trình tham quan',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: false,
    swatchColor: '#B45309',
  },
  {
    id: 'acc_storage_bag',
    label: 'Túi vải đựng đồ di sản',
    description: 'Túi vải canvas in họa tiết di sản thân thiện môi trường',
    layerSlot: 'REAR_ACCESSORIES',
    available: true,
    unlockedByDefault: false,
    swatchColor: '#D97706',
  },
];

const ALLOWED_OUTFIT_IDS = new Set(OUTFIT_CATALOG.map((item) => item.id));
const ALLOWED_ACCESSORY_IDS = new Set(ACCESSORY_CATALOG.map((item) => item.id));

export function getBaseSpritePath(genderOrBaseId: CharacterGender | string): string {
  const isFemale =
    genderOrBaseId === CharacterGender.FEMALE || genderOrBaseId === 'student_girl_default';
  return isFemale ? '/assets/characters/student-girl.png' : '/assets/characters/student-boy.png';
}

export function isOutfitAllowedInPhase04(outfitId: string): boolean {
  return ALLOWED_OUTFIT_IDS.has(outfitId);
}

export function isAccessoryAllowedInPhase04(accessoryId: string): boolean {
  return ALLOWED_ACCESSORY_IDS.has(accessoryId);
}

const DISALLOWED_NAME_PATTERNS = [
  /[<>`{}[\]\\]/,
  /(?:script|javascript:|onerror|onload)/i,
  /\b(?:admin|super\s*admin|root|system)\b/i,
];

export function validateCharacterDisplayNameClient(raw: string): string | null {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2 || cleaned.length > 28) {
    return 'Tên nhân vật cần có độ dài từ 2 đến 28 ký tự.';
  }
  for (const pattern of DISALLOWED_NAME_PATTERNS) {
    if (pattern.test(cleaned)) {
      return 'Tên nhân vật chứa ký tự hoặc từ khóa không phù hợp.';
    }
  }
  return null;
}

/**
 * Creates a default student character draft wearing Đồng phục FPT School Huế (`uniform_default`).
 * Supports both existing call signatures across the codebase & tests:
 *  - `createDefaultCharacterDraft(userId: string | null, displayName?: string)`
 *  - `createDefaultCharacterDraft(gender: CharacterGender, displayName?: string)`
 */
export function createDefaultCharacterDraft(
  userIdOrGender: string | CharacterGender | null = null,
  displayNameOrGender: string | CharacterGender = '',
): CharacterConfigModel {
  const isFirstGender =
    userIdOrGender === CharacterGender.MALE || userIdOrGender === CharacterGender.FEMALE;

  const gender: CharacterGender = isFirstGender
    ? userIdOrGender
    : displayNameOrGender === CharacterGender.FEMALE
      ? CharacterGender.FEMALE
      : CharacterGender.MALE;

  const userId: string | null = isFirstGender ? null : (userIdOrGender ?? null);
  const displayName: string =
    displayNameOrGender === CharacterGender.MALE || displayNameOrGender === CharacterGender.FEMALE
      ? ''
      : displayNameOrGender;

  return {
    id: null,
    userId,
    displayName,
    baseCharacterId:
      gender === CharacterGender.FEMALE ? 'student_girl_default' : 'student_boy_default',
    gender,
    skinToneId: 'skin_natural',
    hairStyleId: 'hair_default',
    hairColorId: 'hair_chestnut',
    faceId: 'face_cheerful',
    outfitId: 'uniform_default',
    accessoryIds: ['acc_backpack'],
    animationProfileId: 'student_idle_v1',
    createdAt: null,
    updatedAt: null,
    version: 1,
  };
}
