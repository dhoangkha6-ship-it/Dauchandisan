import { CharacterGender } from '../../../domain/types/enums';
import type { CharacterAssetOption, CharacterConfigModel } from '../types/character.types';

/**
 * Shared Character Asset Registry, Outfit Catalog, Accessory Catalog & Ownership Policy.
 * Aligned with official Character Master Reference (`turnaround.png` & `additional-views.png`):
 * white polo with orange collar & sleeve cuffs (no logo), navy trousers/pleated skirt,
 * white sneakers, and orange-navy explorer backpack.
 */
export const BASE_CHARACTER_CATALOG: readonly CharacterAssetOption[] = [
  {
    id: 'student_boy_default',
    label: 'Nam sinh khám phá',
    description: 'Nhân vật nam học sinh THCS với áo polo trắng viền cổ/tay cam không logo, quần xanh navy.',
    layerSlot: 'BASE_BODY',
    available: true,
    unlockedByDefault: true,
    spritePath: '/assets/characters/boy-base.png',
  },
  {
    id: 'student_girl_default',
    label: 'Nữ sinh khám phá',
    description: 'Nhân vật nữ học sinh THCS với áo polo trắng viền cổ/tay cam không logo, váy xếp ly xanh navy.',
    layerSlot: 'BASE_BODY',
    available: true,
    unlockedByDefault: true,
    spritePath: '/assets/characters/girl-base.png',
  },
] as const;

export const SKIN_TONE_CATALOG: readonly CharacterAssetOption[] = [
  {
    id: 'skin_natural',
    label: 'Tự nhiên',
    description: 'Tông sáng hài hòa chuẩn ánh nắng ban mai.',
    layerSlot: 'SKIN',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#f5cfa8',
    filterCss: 'brightness(1) saturate(1)',
  },
  {
    id: 'skin_warm',
    label: 'Ấm áp nắng Huế',
    description: 'Sắc ấm khỏe khoắn, ánh nắng chiều nhẹ.',
    layerSlot: 'SKIN',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#e4b282',
    filterCss: 'brightness(0.96) sepia(0.14) saturate(1.08)',
  },
  {
    id: 'skin_bright',
    label: 'Tươi sáng',
    description: 'Tông da sáng trong trẻo, dịu mắt.',
    layerSlot: 'SKIN',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#fce0c5',
    filterCss: 'brightness(1.06) contrast(0.98) saturate(0.96)',
  },
] as const;

export const HAIR_COLOR_CATALOG: readonly CharacterAssetOption[] = [
  {
    id: 'hair_chestnut',
    label: 'Nâu hạt dẻ',
    description: 'Tông nâu ấm áp, tự nhiên dưới nắng.',
    layerSlot: 'FRONT_HAIR',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#6d3e24',
  },
  {
    id: 'hair_dark_espresso',
    label: 'Đen trầm',
    description: 'Màu tóc đen dày tự nhiên chuẩn mẫu nhân vật gốc.',
    layerSlot: 'FRONT_HAIR',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#261a14',
  },
  {
    id: 'hair_warm_amber',
    label: 'Nâu ánh nắng',
    description: 'Ánh nâu mật ong rực rỡ dưới nắng.',
    layerSlot: 'FRONT_HAIR',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#9c5a27',
  },
] as const;

export const FACE_EXPRESSION_CATALOG: readonly CharacterAssetOption[] = [
  {
    id: 'face_cheerful',
    label: 'Hào hứng',
    description: 'Tinh thần tươi vui, sẵn sàng khám phá di sản.',
    layerSlot: 'FACE',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#f59e0b',
  },
  {
    id: 'face_curious',
    label: 'Tò mò học hỏi',
    description: 'Tập trung quan sát từng chi tiết lịch sử.',
    layerSlot: 'FACE',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#0ea5e9',
  },
  {
    id: 'face_determined',
    label: 'Tự tin bền bỉ',
    description: 'Quyết tâm chinh phục mọi chặng hành trình 5K.',
    layerSlot: 'FACE',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#16a34a',
  },
] as const;

export const OUTFIT_CATALOG: readonly CharacterAssetOption[] = [
  {
    id: 'uniform_default',
    label: 'Đồng phục học sinh',
    description: 'Áo polo trắng cổ cam viền tay cam (không logo), quần/váy xanh navy và giày thể thao trắng.',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#f4f2f6',
  },
  {
    id: 'outfit_white_shirt',
    label: 'Đồng phục sơ mi',
    description: 'Áo sơ mi trắng thanh lịch, quần dài đen và giày học sinh gọn gàng.',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#f1f5f9',
  },
  {
    id: 'outfit_ao_dai_white',
    label: 'Áo dài trắng',
    description: 'Áo dài truyền thống hai tà kín đáo, quần dài trắng với tà áo chuyển động mềm.',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#faf6ed',
  },
  {
    id: 'outfit_ao_dai_hue',
    label: 'Áo dài truyền thống Huế',
    description: 'Áo dài ngũ thân nam sắc chàm & áo dài tím Huế viền vàng đồng trang nhã.',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#6f3982',
  },
  {
    id: 'outfit_explorer',
    label: 'Trang phục khám phá di sản',
    description: 'Áo sáng màu điền dã, quần kaki dài và giày đi bộ bền bỉ cho hành trình.',
    layerSlot: 'OUTFIT',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#d4c39c',
  },
] as const;

export const ACCESSORY_CATALOG: readonly CharacterAssetOption[] = [
  {
    id: 'acc_glasses',
    label: 'Kính trí thức',
    description: 'Gọng kính mảnh nhẹ gắn khớp khuôn mặt phong cách nhà nghiên cứu trẻ.',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#5c4028',
  },
  {
    id: 'acc_pith_hat',
    label: 'Mũ khám phá',
    description: 'Mũ rộng vành che nắng gắn khớp đỉnh đầu cho hành trình ngoài trời.',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#d9b574',
  },
  {
    id: 'acc_backpack',
    label: 'Ba lô hành trình',
    description: 'Ba lô cam phối xanh navy gắn khớp lưng cùng hai quai đeo ôm vai tự nhiên.',
    layerSlot: 'REAR_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#e86f1c',
  },
  {
    id: 'acc_crossbody_bag',
    label: 'Túi đeo chéo',
    description: 'Túi vải xanh ngọc đeo chéo gọn gàng bên hông cho chuyến điền dã.',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#1d6352',
  },
  {
    id: 'acc_hair_ribbon',
    label: 'Phụ kiện tóc',
    description: 'Nơ lụa đỏ gắn gọn trên tóc (tự động nhường vị trí khi đội mũ).',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#d93f4c',
  },
  {
    id: 'acc_camera',
    label: 'Máy ảnh di sản',
    description: 'Máy ảnh lưu giữ khung hình kiến trúc và hiện vật lịch sử.',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#374151',
  },
  {
    id: 'acc_compass',
    label: 'La bàn định hướng',
    description: 'La bàn đồng nhỏ đeo bên hông giúp định vị bản đồ di sản.',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#c58b2b',
  },
  {
    id: 'acc_scarf',
    label: 'Khăn quàng đỏ',
    description: 'Khăn quàng đỏ tươi gọn gàng trên cổ áo học sinh THCS.',
    layerSlot: 'FRONT_ACCESSORIES',
    available: true,
    unlockedByDefault: true,
    swatchColor: '#dc2626',
  },
] as const;

export function createDefaultCharacterDraft(
  userId: string | null = null,
  fallbackDisplayName = '',
): CharacterConfigModel {
  return {
    id: null,
    userId,
    displayName: fallbackDisplayName.slice(0, 28),
    baseCharacterId: 'student_boy_default',
    gender: CharacterGender.MALE,
    skinToneId: 'skin_natural',
    hairStyleId: 'hair_default',
    hairColorId: 'hair_dark_espresso',
    faceId: 'face_cheerful',
    outfitId: 'uniform_default',
    accessoryIds: ['acc_backpack'],
    animationProfileId: 'student_idle_v1',
    createdAt: null,
    updatedAt: null,
    version: 1,
  };
}

/**
 * Ownership policy shared between Phase 04 Character Creation and Phase 12 Inventory.
 */
export function isOutfitAllowedInPhase04(outfitId: string): boolean {
  const found = OUTFIT_CATALOG.find((item) => item.id === outfitId);
  return Boolean(found && found.available && found.unlockedByDefault);
}

export function isAccessoryAllowedInPhase04(accessoryId: string): boolean {
  const found = ACCESSORY_CATALOG.find((item) => item.id === accessoryId);
  return Boolean(found && found.available && found.unlockedByDefault);
}

export function getBaseSpritePath(gender: CharacterGender): string {
  return gender === CharacterGender.FEMALE
    ? '/assets/characters/girl-base.png'
    : '/assets/characters/boy-base.png';
}

export function validateCharacterDisplayNameClient(raw: string): string | null {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2) {
    return 'Tên nhân vật cần tối thiểu 2 ký tự (có thể dùng biệt danh thân thiện).';
  }
  if (cleaned.length > 28) {
    return 'Tên nhân vật tối đa 28 ký tự.';
  }
  if (/[<>`{}[\]\\]/.test(cleaned)) {
    return 'Tên nhân vật không được chứa ký tự đặc biệt không hợp lệ.';
  }
  if (/\b(?:admin|super\s*admin|root|system)\b/i.test(cleaned)) {
    return 'Vui lòng chọn biệt danh học sinh phù hợp, không dùng từ khóa quản trị.';
  }
  return null;
}
