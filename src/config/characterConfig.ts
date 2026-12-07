export type Character3DAnimationState =
  | 'idle'
  | 'blink'
  | 'look_around'
  | 'wave'
  | 'walk'
  | 'run'
  | 'jump'
  | 'think'
  | 'talk'
  | 'interact'
  | 'celebrate'
  | 'point'
  | 'sit'
  | 'read';

export interface CameraPresetConfig {
  id: 'front_0' | 'front_45' | 'left_90' | 'back_180' | 'back_225' | 'right_270';
  label: string;
  angleDeg: number;
  position: readonly [number, number, number];
  target: readonly [number, number, number];
}

export interface CharacterAnimationSlotSpec {
  state: Character3DAnimationState;
  labelVi: string;
  descriptionVi: string;
  clipAliases: readonly string[];
  optionalClipUrl?: string;
  loop: 'repeat' | 'once';
  crossfadeSec: number;
  category: 'base' | 'locomotion' | 'expression' | 'learning';
}

export interface Male3DCharacterConfig {
  id: string;
  displayName: string;
  targetHeightMeters: number;
  assets: {
    riggedGlbUrl: string;
    staticGlbUrl: string;
    walkGlbUrl: string;
    runGlbUrl: string;
    references: {
      turnaroundUrl: string;
      additionalViewsUrl: string;
    };
  };
  visualSpec: {
    ageRange: string;
    hair: string;
    eyes: string;
    shirt: string;
    trousers: string;
    shoes: string;
    backpack: string;
  };
  lighting: {
    backgroundHex: string;
    groundHex: string;
    hemiSkyHex: number;
    hemiGroundHex: number;
    hemiIntensity: number;
    keyHex: number;
    keyIntensity: number;
    keyPosition: readonly [number, number, number];
    rimHex: number;
    rimIntensity: number;
    rimPosition: readonly [number, number, number];
    toneMappingExposure: number;
  };
  camera: {
    fov: number;
    near: number;
    far: number;
    minDistance: number;
    maxDistance: number;
    defaultPresetId: CameraPresetConfig['id'];
    presets: readonly CameraPresetConfig[];
  };
  animations: readonly CharacterAnimationSlotSpec[];
}

export const MALE_CHARACTER_3D_CONFIG: Male3DCharacterConfig = {
  id: 'student-male-canonical',
  displayName: 'Học sinh nam THCS · Dấu Chân Di Sản',
  targetHeightMeters: 1.55,
  assets: {
    riggedGlbUrl: '/assets/characters/male/models/student-male-rigged.glb',
    staticGlbUrl: '/assets/characters/male/models/student-male.glb',
    walkGlbUrl: '/assets/characters/male/models/student-male-walk.glb',
    runGlbUrl: '/assets/characters/male/models/student-male-run.glb',
    references: {
      turnaroundUrl: '/assets/characters/male/references/turnaround.png',
      additionalViewsUrl: '/assets/characters/male/references/additional-views.png',
    },
  },
  visualSpec: {
    ageRange: '12–13 tuổi (THCS Việt Nam)',
    hair: 'Tóc đen dày, các lọn tóc phân lớp tự nhiên có chiều sâu',
    eyes: 'Mắt nâu ấm có chiều sâu và phản chiếu ánh sáng tự nhiên',
    shirt: 'Áo polo trắng, cổ áo cam, viền tay áo cam, hàng cúc và nếp gấp vải tự nhiên, không logo',
    trousers: 'Quần dài màu xanh navy',
    shoes: 'Giày thể thao màu trắng có dây giày và đế rõ nét',
    backpack: 'Ba lô cam phối xanh navy, hai quai đeo ôm sát vai, ngăn phụ, khóa kéo và túi hông',
  },
  lighting: {
    backgroundHex: '#efe6d5',
    groundHex: '#e4d8c3',
    hemiSkyHex: 0xffffff,
    hemiGroundHex: 0xbba88c,
    hemiIntensity: 1.25,
    keyHex: 0xfff3e0,
    keyIntensity: 2.3,
    keyPosition: [2.8, 4.8, 3.8],
    rimHex: 0xcfe4ff,
    rimIntensity: 0.75,
    rimPosition: [-2.6, 3.2, -3.2],
    toneMappingExposure: 1.08,
  },
  camera: {
    fov: 35,
    near: 0.05,
    far: 80,
    minDistance: 1.0,
    maxDistance: 6.5,
    defaultPresetId: 'front_0',
    presets: [
      {
        id: 'front_0',
        label: 'Chính diện 0°',
        angleDeg: 0,
        position: [0, 1.05, 3.35],
        target: [0, 0.82, 0],
      },
      {
        id: 'front_45',
        label: 'Trước 45°',
        angleDeg: 45,
        position: [2.35, 1.15, 2.45],
        target: [0, 0.82, 0],
      },
      {
        id: 'left_90',
        label: 'Nghiêng trái 90°',
        angleDeg: 90,
        position: [3.35, 1.05, 0],
        target: [0, 0.82, 0],
      },
      {
        id: 'back_180',
        label: 'Phía sau 180°',
        angleDeg: 180,
        position: [0, 1.05, -3.35],
        target: [0, 0.82, 0],
      },
      {
        id: 'back_225',
        label: 'Sau 45°',
        angleDeg: 225,
        position: [-2.35, 1.15, -2.45],
        target: [0, 0.82, 0],
      },
      {
        id: 'right_270',
        label: 'Nghiêng phải 270°',
        angleDeg: 270,
        position: [-3.35, 1.05, 0],
        target: [0, 0.82, 0],
      },
    ],
  },
  animations: [
    {
      state: 'idle',
      labelVi: 'Đứng (Idle)',
      descriptionVi: 'Đứng tự nhiên, thở nhẹ theo nhịp lồng ngực',
      clipAliases: ['idle', 'breathing', 'stand', 'standing'],
      optionalClipUrl: '/assets/characters/male/animations/idle.glb',
      loop: 'repeat',
      crossfadeSec: 0.25,
      category: 'base',
    },
    {
      state: 'blink',
      labelVi: 'Chớp mắt',
      descriptionVi: 'Chớp mắt tự nhiên qua Morph Target / Blend Shape khuôn mặt',
      clipAliases: ['blink', 'eyeblink'],
      loop: 'once',
      crossfadeSec: 0.12,
      category: 'expression',
    },
    {
      state: 'look_around',
      labelVi: 'Quan sát',
      descriptionVi: 'Quan sát xung quanh tìm kiếm thông tin di sản',
      clipAliases: ['look_around', 'lookaround', 'observe', 'scan'],
      optionalClipUrl: '/assets/characters/male/animations/look-around.glb',
      loop: 'repeat',
      crossfadeSec: 0.28,
      category: 'learning',
    },
    {
      state: 'wave',
      labelVi: 'Vẫy tay',
      descriptionVi: 'Vẫy tay chào thân thiện',
      clipAliases: ['wave', 'greeting', 'hello'],
      optionalClipUrl: '/assets/characters/male/animations/wave.glb',
      loop: 'once',
      crossfadeSec: 0.22,
      category: 'expression',
    },
    {
      state: 'walk',
      labelVi: 'Đi bộ',
      descriptionVi: 'Bước đi đồng bộ tốc độ di chuyển tránh trượt chân',
      clipAliases: ['walk', 'walking'],
      optionalClipUrl: '/assets/characters/male/models/student-male-walk.glb',
      loop: 'repeat',
      crossfadeSec: 0.2,
      category: 'locomotion',
    },
    {
      state: 'run',
      labelVi: 'Chạy',
      descriptionVi: 'Chạy năng động khi di chuyển nhanh',
      clipAliases: ['run', 'running', 'jog'],
      optionalClipUrl: '/assets/characters/male/models/student-male-run.glb',
      loop: 'repeat',
      crossfadeSec: 0.18,
      category: 'locomotion',
    },
    {
      state: 'jump',
      labelVi: 'Nhảy',
      descriptionVi: 'Bật nhảy vượt chướng ngại nhẹ',
      clipAliases: ['jump', 'jumping', 'hop'],
      optionalClipUrl: '/assets/characters/male/animations/jump.glb',
      loop: 'once',
      crossfadeSec: 0.14,
      category: 'locomotion',
    },
    {
      state: 'think',
      labelVi: 'Suy nghĩ',
      descriptionVi: 'Suy nghĩ khi đọc câu hỏi nhiệm vụ học tập',
      clipAliases: ['think', 'thinking', 'ponder'],
      optionalClipUrl: '/assets/characters/male/animations/think.glb',
      loop: 'repeat',
      crossfadeSec: 0.25,
      category: 'learning',
    },
    {
      state: 'talk',
      labelVi: 'Trò chuyện',
      descriptionVi: 'Cử chỉ giao tiếp tự nhiên khi hội thoại với NPC',
      clipAliases: ['talk', 'talking', 'speak'],
      optionalClipUrl: '/assets/characters/male/animations/talk.glb',
      loop: 'repeat',
      crossfadeSec: 0.22,
      category: 'expression',
    },
    {
      state: 'interact',
      labelVi: 'Tương tác',
      descriptionVi: 'Tương tác với vật thể, tủ sách, cửa và hiện vật',
      clipAliases: ['interact', 'use', 'pickup', 'touch'],
      optionalClipUrl: '/assets/characters/male/animations/interact.glb',
      loop: 'once',
      crossfadeSec: 0.2,
      category: 'learning',
    },
    {
      state: 'celebrate',
      labelVi: 'Vui mừng',
      descriptionVi: 'Ăn mừng khi hoàn thành thử thách hoặc nhận dấu di sản',
      clipAliases: ['celebrate', 'victory', 'cheer', 'happy'],
      optionalClipUrl: '/assets/characters/male/animations/celebrate.glb',
      loop: 'once',
      crossfadeSec: 0.22,
      category: 'expression',
    },
    {
      state: 'point',
      labelVi: 'Chỉ mục tiêu',
      descriptionVi: 'Chỉ tay về phía địa điểm di sản hoặc hướng đi',
      clipAliases: ['point', 'pointing', 'indicate'],
      optionalClipUrl: '/assets/characters/male/animations/point.glb',
      loop: 'once',
      crossfadeSec: 0.22,
      category: 'learning',
    },
    {
      state: 'sit',
      labelVi: 'Ngồi',
      descriptionVi: 'Ngồi học tập hoặc nghỉ tại bàn đọc sách thư viện',
      clipAliases: ['sit', 'sitting', 'seated'],
      optionalClipUrl: '/assets/characters/male/animations/sit.glb',
      loop: 'repeat',
      crossfadeSec: 0.3,
      category: 'base',
    },
    {
      state: 'read',
      labelVi: 'Đọc sách / Hộ chiếu',
      descriptionVi: 'Cầm và đọc sách tư liệu hoặc Hộ chiếu Di sản',
      clipAliases: ['read', 'reading', 'hold_book', 'inspect_book'],
      optionalClipUrl: '/assets/characters/male/animations/read.glb',
      loop: 'repeat',
      crossfadeSec: 0.25,
      category: 'learning',
    },
  ],
};

export function getCameraPresetById(id: CameraPresetConfig['id']): CameraPresetConfig {
  return (
    MALE_CHARACTER_3D_CONFIG.camera.presets.find((preset) => preset.id === id) ??
    MALE_CHARACTER_3D_CONFIG.camera.presets[0]
  );
}
