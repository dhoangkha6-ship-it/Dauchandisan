import type { CameraPresetConfig, Character3DAnimationState } from './characterConfig';

export type CanonicalChibiCharacterId = 'student_male_chibi' | 'student_female_chibi';

export type ChibiInspectionAngleId =
  | CameraPresetConfig['id']
  | 'top_down';

export type ChibiFacialExpressionId =
  | 'neutral'
  | 'happy'
  | 'smile'
  | 'blink_left'
  | 'blink_right'
  | 'blink_both'
  | 'curious'
  | 'surprised'
  | 'talking'
  | 'thinking';

export type ChibiSecondaryBoneSlot =
  | 'hair'
  | 'hairBuns'
  | 'tie'
  | 'backpackStraps'
  | 'skirt'
  | 'backpack';

export type ChibiCanonicalAnimationId =
  // Nhóm 1: Cơ bản (9)
  | 'idle'
  | 'idle_look_around'
  | 'blink'
  | 'walk'
  | 'run'
  | 'turn_left'
  | 'turn_right'
  | 'turn_around'
  | 'stop'
  // Nhóm 2: Giao tiếp (8)
  | 'wave'
  | 'talk'
  | 'listen'
  | 'nod'
  | 'point'
  | 'greet'
  | 'happy'
  | 'thank_you'
  // Nhóm 3: Khám phá (8)
  | 'look_curious'
  | 'think'
  | 'examine_object'
  | 'read_book'
  | 'receive_passport'
  | 'open_passport'
  | 'receive_stamp'
  | 'celebrate';

export interface ChibiReferenceViewItem {
  id: 'front' | 'top_down' | 'front_34' | 'right_side' | 'left_34' | 'back';
  labelVi: string;
  angleNoteVi: string;
  imageUrl: string;
}

export interface ChibiInspectionCameraPreset {
  id: ChibiInspectionAngleId;
  label: string;
  shortLabel: string;
  angleDeg: number;
  position: readonly [number, number, number];
  target: readonly [number, number, number];
}

export interface ChibiCharacterSpec {
  id: CanonicalChibiCharacterId;
  gender: 'MALE' | 'FEMALE';
  displayName: string;
  shortLabel: string;
  targetHeightMeters: number;
  headToBodyRatio: string;
  primaryGlbUrl: string;
  fallbackGlbUrls: readonly string[];
  visualLock: {
    face: string;
    hair: string;
    hairColorHex: string;
    shirt: string;
    tie: string;
    lowerGarment: string;
    socks: string;
    shoes: string;
    backpack: string;
    backpackAccentHex: string;
    secondaryBonesRequired: readonly ChibiSecondaryBoneSlot[];
  };
}

/**
 * Six official multi-view reference turnaround screenshots supplied by the project owner.
 * Strictly visual reference sheets — NEVER treated as 3D meshes or used to fake 3D rotation.
 */
export const CHIBI_OFFICIAL_REFERENCE_VIEWS: readonly ChibiReferenceViewItem[] = [
  {
    id: 'front',
    labelVi: 'Góc chính diện (0°)',
    angleNoteVi: 'Chuẩn khuôn mặt, mắt nâu lớn, gò má hồng, áo sơ mi trắng, cà vạt đỏ, quần short / váy xếp ly và giày.',
    imageUrl: '/assets/characters/chibi/references/ref_01_front.jpg',
  },
  {
    id: 'front_34',
    labelVi: 'Góc 3/4 phía trước (45°)',
    angleNoteVi: 'Xác định độ phồng lọn tóc mái, chiều sâu mũi/má, nếp gấp váy xếp ly và dây đeo ba lô điểm nhấn vàng.',
    imageUrl: '/assets/characters/chibi/references/ref_03_front_34.jpg',
  },
  {
    id: 'right_side',
    labelVi: 'Góc nghiêng phải (90°)',
    angleNoteVi: 'Xác định độ dày ba lô ôm sát lưng, túi phụ ba lô, quai vai, đế giày và cấu trúc tai.',
    imageUrl: '/assets/characters/chibi/references/ref_04_right_side.jpg',
  },
  {
    id: 'left_34',
    labelVi: 'Góc 3/4 bên trái (270°)',
    angleNoteVi: 'Xác định búi tóc hai bên có dây buộc hồng, chỏm tóc sau gáy nhân vật nữ và tư thế vẫy tay tự nhiên.',
    imageUrl: '/assets/characters/chibi/references/ref_05_left_34.jpg',
  },
  {
    id: 'back',
    labelVi: 'Góc chính diện phía sau (180°)',
    angleNoteVi: 'Chuẩn mặt sau tóc, hai búi tóc nữ, mặt lưng ba lô xanh dương (nam) và ba lô hồng (nữ) có chi tiết vàng.',
    imageUrl: '/assets/characters/chibi/references/ref_06_back.jpg',
  },
  {
    id: 'top_down',
    labelVi: 'Góc nhìn từ trên cao (Top-Down)',
    angleNoteVi: 'Chuẩn đỉnh đầu, đường xoáy tóc nâu hạt dẻ có điểm sáng mềm và tỷ lệ đầu/vai cho bản đồ 2.5D Isometric.',
    imageUrl: '/assets/characters/chibi/references/ref_02_top_down.jpg',
  },
] as const;

/**
 * All 7 required 3D inspection angles (Section 22) calibrated for ~1.2m Chibi collectible figures.
 */
export const CHIBI_INSPECTION_CAMERA_PRESETS: readonly ChibiInspectionCameraPreset[] = [
  {
    id: 'front_0',
    label: 'Chính diện (0°)',
    shortLabel: 'Trước 0°',
    angleDeg: 0,
    position: [0, 0.78, 2.75],
    target: [0, 0.62, 0],
  },
  {
    id: 'front_45',
    label: '3/4 Phía trước (45°)',
    shortLabel: 'Trước 45°',
    angleDeg: 45,
    position: [1.92, 0.86, 1.98],
    target: [0, 0.62, 0],
  },
  {
    id: 'left_90',
    label: 'Nghiêng trái (90°)',
    shortLabel: 'Trái 90°',
    angleDeg: 90,
    position: [2.75, 0.78, 0],
    target: [0, 0.62, 0],
  },
  {
    id: 'right_270',
    label: 'Nghiêng phải (270°)',
    shortLabel: 'Phải 270°',
    angleDeg: 270,
    position: [-2.75, 0.78, 0],
    target: [0, 0.62, 0],
  },
  {
    id: 'back_225',
    label: '3/4 Phía sau (225°)',
    shortLabel: 'Sau 225°',
    angleDeg: 225,
    position: [-1.92, 0.86, -1.98],
    target: [0, 0.62, 0],
  },
  {
    id: 'back_180',
    label: 'Chính diện phía sau (180°)',
    shortLabel: 'Sau 180°',
    angleDeg: 180,
    position: [0, 0.78, -2.75],
    target: [0, 0.62, 0],
  },
  {
    id: 'top_down',
    label: 'Từ trên cao (Overhead)',
    shortLabel: 'Trên cao',
    angleDeg: 360,
    position: [0, 2.55, 1.35],
    target: [0, 0.56, 0],
  },
] as const;

export const CHIBI_CHARACTER_3D_REGISTRY: Record<CanonicalChibiCharacterId, ChibiCharacterSpec> = {
  student_male_chibi: {
    id: 'student_male_chibi',
    gender: 'MALE',
    displayName: 'Học sinh Nam 3D Chibi · Dấu Chân Di Sản',
    shortLabel: 'Học sinh Nam',
    targetHeightMeters: 1.22,
    headToBodyRatio: '2.5–3.0x chiều cao đầu (Stylized 3D Chibi)',
    primaryGlbUrl: '/assets/characters/student_male.glb',
    fallbackGlbUrls: [
      '/assets/characters/male/models/student-male-rigged.glb',
      '/assets/characters/male/models/student-male.glb',
    ],
    visualLock: {
      face: 'Mặt tròn đầy đặn, hai mắt nâu đậm lớn có điểm phản sáng kép, gò má ửng hồng mềm, mũi nhỏ, miệng cười tươi.',
      hair: 'Tóc nâu hạt dẻ điêu khắc 3D thành nhiều lọn mái mềm rủ xuống trán, có độ phồng và phần tóc gáy ôm sát đầu.',
      hairColorHex: '#6B3A1E',
      shirt: 'Áo sơ mi trắng ngắn tay có cổ áo rõ ràng (không logo).',
      tie: 'Cà vạt đỏ tươi (#D9231E) có nút thắt gọn.',
      lowerGarment: 'Quần short xanh navy (#162A59) có thắt lưng mảnh và khóa bạc nhỏ.',
      socks: 'Tất cổ ngắn màu trắng.',
      shoes: 'Giày thể thao xanh dương phối trắng (#1E8CEB) có đế trắng tách bạch.',
      backpack: 'Ba lô xanh dương (#1996F0) ôm sát lưng, túi phụ mặt sau và dây đeo có khóa/viền vàng (#F2C94C).',
      backpackAccentHex: '#F2C94C',
      secondaryBonesRequired: ['hair', 'tie', 'backpackStraps', 'backpack'],
    },
  },
  student_female_chibi: {
    id: 'student_female_chibi',
    gender: 'FEMALE',
    displayName: 'Học sinh Nữ 3D Chibi · Dấu Chân Di Sản',
    shortLabel: 'Học sinh Nữ',
    targetHeightMeters: 1.18,
    headToBodyRatio: '2.5–3.0x chiều cao đầu (Stylized 3D Chibi)',
    primaryGlbUrl: '/assets/characters/student_female.glb',
    fallbackGlbUrls: [
      '/assets/characters/female/models/student-female-rigged.glb',
      '/assets/characters/female/models/student-female.glb',
    ],
    visualLock: {
      face: 'Mặt tròn đáng yêu, hai mắt nâu đậm lớn có lông mi mềm và phản sáng tự nhiên, gò má hồng, nụ cười thân thiện.',
      hair: 'Tóc nâu hạt dẻ mái ngang chia lọn mềm, hai búi tóc 3D hai bên buộc dây hồng (#F65E97) và đuôi tóc nhỏ sau gáy.',
      hairColorHex: '#6B3A1E',
      shirt: 'Áo sơ mi trắng ngắn tay có cổ áo rõ ràng (không logo).',
      tie: 'Cà vạt đỏ tươi (#D9231E).',
      lowerGarment: 'Váy xếp ly xanh navy (#162A59) với hình học nếp gấp 3D thực (tuyệt đối không dùng hình nón đơn giản).',
      socks: 'Tất cổ ngắn màu trắng.',
      shoes: 'Giày thể thao hồng phối trắng (#F36E9B) có quai và đế trắng rõ nét.',
      backpack: 'Ba lô hồng (#F4658E) ôm sát lưng, dây đeo vai có điểm nhấn vàng (#F2C94C).',
      backpackAccentHex: '#F2C94C',
      secondaryBonesRequired: ['hair', 'hairBuns', 'tie', 'backpackStraps', 'skirt', 'backpack'],
    },
  },
};

/**
 * Protected Systems Legacy ID Mapping (Section 24):
 * Seamlessly maps existing saved database character base IDs to the new canonical Chibi 3D IDs
 * without deleting or resetting any user's saved character, outfit, or accessories.
 */
export const LEGACY_TO_CHIBI_CHARACTER_MAP: Record<string, CanonicalChibiCharacterId> = {
  student_boy_default: 'student_male_chibi',
  student_girl_default: 'student_female_chibi',
  'student-male-canonical': 'student_male_chibi',
  PLAYER_01: 'student_male_chibi',
  PLAYER_02: 'student_female_chibi',
  student_male_chibi: 'student_male_chibi',
  student_female_chibi: 'student_female_chibi',
};

export function resolveChibiCharacterId(
  genderOrLegacyId: 'MALE' | 'FEMALE' | string,
): CanonicalChibiCharacterId {
  if (genderOrLegacyId === 'FEMALE') return 'student_female_chibi';
  if (genderOrLegacyId === 'MALE') return 'student_male_chibi';
  return LEGACY_TO_CHIBI_CHARACTER_MAP[genderOrLegacyId] ?? 'student_male_chibi';
}

export const CHIBI_FACIAL_EXPRESSION_SPECS: ReadonlyArray<{
  id: ChibiFacialExpressionId;
  labelVi: string;
  morphPatterns: readonly RegExp[];
}> = [
  { id: 'neutral', labelVi: 'Tự nhiên (Neutral)', morphPatterns: [/neutral|default|basis/i] },
  { id: 'happy', labelVi: 'Vui vẻ (Happy)', morphPatterns: [/happy|joy|cheer/i] },
  { id: 'smile', labelVi: 'Mỉm cười (Smile)', morphPatterns: [/smile|mouth_?smile/i] },
  { id: 'blink_left', labelVi: 'Chớp mắt trái', morphPatterns: [/blink_?l|eye_?blink_?left|eyelid_?l/i] },
  { id: 'blink_right', labelVi: 'Chớp mắt phải', morphPatterns: [/blink_?r|eye_?blink_?right|eyelid_?r/i] },
  { id: 'blink_both', labelVi: 'Chớp hai mắt', morphPatterns: [/blink($|_?both)|eyes_?closed|eyeblink/i] },
  { id: 'curious', labelVi: 'Tò mò (Curious)', morphPatterns: [/curious|brow_?up|wonder/i] },
  { id: 'surprised', labelVi: 'Ngạc nhiên (Surprised)', morphPatterns: [/surpris|shock|wide_?eye/i] },
  { id: 'talking', labelVi: 'Đang nói (Talking)', morphPatterns: [/talk|mouth_?open|viseme|jaw_?open|aa/i] },
  { id: 'thinking', labelVi: 'Suy nghĩ (Thinking)', morphPatterns: [/think|ponder|squint/i] },
];

export const CHIBI_25_ANIMATION_LIBRARY: ReadonlyArray<{
  id: ChibiCanonicalAnimationId;
  labelVi: string;
  group: 'basic' | 'communication' | 'exploration';
  priority: 'P0' | 'P1';
  mappedViewerState: Character3DAnimationState | null;
}> = [
  // Basic (9)
  { id: 'idle', labelVi: '1. Idle — Đứng thở nhẹ', group: 'basic', priority: 'P0', mappedViewerState: 'idle' },
  { id: 'idle_look_around', labelVi: '2. Idle Look Around — Quan sát quanh', group: 'basic', priority: 'P1', mappedViewerState: 'look_around' },
  { id: 'blink', labelVi: '3. Blink — Chớp mắt tự nhiên', group: 'basic', priority: 'P0', mappedViewerState: 'blink' },
  { id: 'walk', labelVi: '4. Walk — Đi bộ tự nhiên', group: 'basic', priority: 'P0', mappedViewerState: 'walk' },
  { id: 'run', labelVi: '5. Run — Chạy nhẹ', group: 'basic', priority: 'P1', mappedViewerState: 'run' },
  { id: 'turn_left', labelVi: '6. Turn Left — Quay trái', group: 'basic', priority: 'P0', mappedViewerState: null },
  { id: 'turn_right', labelVi: '7. Turn Right — Quay phải', group: 'basic', priority: 'P0', mappedViewerState: null },
  { id: 'turn_around', labelVi: '8. Turn Around — Quay người 180°', group: 'basic', priority: 'P1', mappedViewerState: null },
  { id: 'stop', labelVi: '9. Stop — Dừng bước mượt', group: 'basic', priority: 'P1', mappedViewerState: null },
  // Communication (8)
  { id: 'wave', labelVi: '10. Wave — Vẫy tay chào chuẩn mẫu', group: 'communication', priority: 'P0', mappedViewerState: 'wave' },
  { id: 'talk', labelVi: '11. Talk — Hội thoại', group: 'communication', priority: 'P0', mappedViewerState: 'talk' },
  { id: 'listen', labelVi: '12. Listen — Lắng nghe', group: 'communication', priority: 'P1', mappedViewerState: null },
  { id: 'nod', labelVi: '13. Nod — Gật đầu đồng ý', group: 'communication', priority: 'P1', mappedViewerState: null },
  { id: 'point', labelVi: '14. Point — Chỉ tay về hiện vật', group: 'communication', priority: 'P1', mappedViewerState: 'point' },
  { id: 'greet', labelVi: '15. Greet — Chào giáo viên', group: 'communication', priority: 'P1', mappedViewerState: null },
  { id: 'happy', labelVi: '16. Happy — Vui vẻ', group: 'communication', priority: 'P1', mappedViewerState: null },
  { id: 'thank_you', labelVi: '17. Thank You — Cảm ơn', group: 'communication', priority: 'P1', mappedViewerState: null },
  // Exploration (8)
  { id: 'look_curious', labelVi: '18. Look Curious — Tò mò khám phá', group: 'exploration', priority: 'P1', mappedViewerState: 'look_around' },
  { id: 'think', labelVi: '19. Think — Suy nghĩ câu đố', group: 'exploration', priority: 'P1', mappedViewerState: 'think' },
  { id: 'examine_object', labelVi: '20. Examine Object — Quan sát cổ vật', group: 'exploration', priority: 'P1', mappedViewerState: 'interact' },
  { id: 'read_book', labelVi: '21. Read Book — Đọc sách thư viện', group: 'exploration', priority: 'P1', mappedViewerState: 'read' },
  { id: 'receive_passport', labelVi: '22. Receive Passport — Nhận hộ chiếu', group: 'exploration', priority: 'P1', mappedViewerState: null },
  { id: 'open_passport', labelVi: '23. Open Passport — Mở hộ chiếu', group: 'exploration', priority: 'P1', mappedViewerState: null },
  { id: 'receive_stamp', labelVi: '24. Receive Stamp — Nhận con dấu', group: 'exploration', priority: 'P1', mappedViewerState: null },
  { id: 'celebrate', labelVi: '25. Celebrate — Ăn mừng hoàn thành', group: 'exploration', priority: 'P1', mappedViewerState: 'celebrate' },
];

export const CHIBI_GLB_EXPORT_BUDGET = {
  format: 'glTF 2.0 Binary (.glb)',
  recommendedTrianglesMin: 15000,
  recommendedTrianglesMax: 35000,
  primitiveWarningThresholdTriangles: 800,
  textureResolutionRange: '1024×1024 – 2048×2048 px (sRGB BaseColor, Linear Normal/Roughness/AO)',
  pivotOrigin: 'Ground contact between feet (X=0, Y=0, Z=0), facing +Z',
  unitScale: 'Meters (Boy ~1.22m, Girl ~1.18m normalized on load)',
  requiredCoreHumanoidBones: 20,
  targetFacialExpressions: 10,
  targetAnimationClips: 25,
} as const;
