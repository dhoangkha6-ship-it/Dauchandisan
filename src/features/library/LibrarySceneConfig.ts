export type LibraryMissionStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'PASSPORT_ISSUED'
  | 'COMPLETED';

export interface LibraryProgressModel {
  activeSceneId: string;
  currentMissionId: string;
  missionStatus: LibraryMissionStatus;
  libraryIntroStarted: boolean;
  librarianMet: boolean;
  dialogueCompleted: boolean;
  passportReceived: boolean;
  rulesReviewed: boolean;
  libraryIntroCompleted: boolean;
  worldMapUnlocked: boolean;
  lastValidPosition: { x: number; y: number };
  lastVisitedRoute: string;
  updatedAt: string | null;
}

export const DEFAULT_LIBRARY_PROGRESS: LibraryProgressModel = {
  activeSceneId: 'SC-05',
  currentMissionId: 'INTRO-LIBRARY-001',
  missionStatus: 'NOT_STARTED',
  libraryIntroStarted: false,
  librarianMet: false,
  dialogueCompleted: false,
  passportReceived: false,
  rulesReviewed: false,
  libraryIntroCompleted: false,
  worldMapUnlocked: false,
  lastValidPosition: { x: 30, y: 88 },
  lastVisitedRoute: '/student/library',
  updatedAt: null,
};

export const LIBRARY_SCENE_METADATA = {
  sceneId: 'SC-05',
  title: 'THƯ VIỆN',
  subtitle: 'FPT School Huế',
  locationLabel: 'Thư viện',
  assets: {
    interiorBg: '/assets/verified/fpt_hue_library_modern.jpg',
    deskProp: '/assets/library/library-desk-prop.png',
    tableProp: '/assets/library/library-table-prop.png',
    librarianNpc: '/assets/library/librarian-npc.png',
  },
} as const;

export const LIBRARY_MISSION_CONFIG = {
  missionId: 'INTRO-LIBRARY-001',
  title: 'HỘ CHIẾU NHÀ KHÁM PHÁ',
  shortTitle: 'Hộ chiếu nhà khám phá',
  description:
    'Khám phá thư viện, tìm đến quản thủ thư viện để nhận hộ chiếu di sản và mở khóa bản đồ Việt Nam.',
  objectives: [
    { id: 'explore_library', label: 'Khám phá thư viện' },
    { id: 'find_librarian', label: 'Tìm đến quản thủ' },
    { id: 'learn_passport', label: 'Tìm hiểu ý nghĩa của hộ chiếu' },
    { id: 'receive_passport', label: 'Nhận hộ chiếu' },
    { id: 'unlock_world_map', label: 'Mở khóa bản đồ Việt Nam' },
  ],
} as const;

export type LibraryDialogueNodeId =
  | 'welcome_01'
  | 'passport_intro_02'
  | 'assign_passport_03'
  | 'post_passport_04'
  | 'returning_greeting';

export interface LibraryDialogueChoice {
  id: string;
  label: string;
  variant?: 'primary' | 'secondary' | 'gold';
  nextNodeId?: LibraryDialogueNodeId;
  action?:
    | 'ISSUE_PASSPORT'
    | 'COMPLETE_INTRO_STAY'
    | 'OPEN_PASSPORT'
    | 'CLOSE_EXPLORE'
    | 'CONTINUE_WORLD_MAP'
    | 'REPLAY_GUIDE';
}

export interface LibraryDialogueNode {
  id: LibraryDialogueNodeId;
  speakerName: string;
  speakerRole: string;
  text: string;
  stepNumber?: number;
  totalSteps?: number;
  choices: LibraryDialogueChoice[];
}

/**
 * Exact data-driven script per Master Prompt 06 Section 13 (Interactive Game Development)
 * plus concise returning-student greeting so already-issued students never repeat intro.
 */
export const LIBRARY_DIALOGUE_SCRIPT: Record<LibraryDialogueNodeId, LibraryDialogueNode> = {
  welcome_01: {
    id: 'welcome_01',
    speakerName: 'Quản thủ thư viện',
    speakerRole: 'Thư viện FPT School Huế',
    text: 'Chào em! Em đến để nhận hộ chiếu di sản phải không?',
    stepNumber: 1,
    totalSteps: 4,
    choices: [
      {
        id: 'ready',
        label: 'Dạ vâng! Em muốn bắt đầu hành trình khám phá.',
        variant: 'primary',
        nextNodeId: 'passport_intro_02',
      },
    ],
  },
  passport_intro_02: {
    id: 'passport_intro_02',
    speakerName: 'Quản thủ thư viện',
    speakerRole: 'Thư viện FPT School Huế',
    text: 'Mỗi khi khám phá một di sản và hoàn thành thử thách, em sẽ nhận được một con dấu để lưu lại trong hộ chiếu của mình.',
    stepNumber: 2,
    totalSteps: 4,
    choices: [
      {
        id: 'understood',
        label: 'Em hiểu rồi ạ!',
        variant: 'primary',
        nextNodeId: 'assign_passport_03',
      },
    ],
  },
  assign_passport_03: {
    id: 'assign_passport_03',
    speakerName: 'Quản thủ thư viện',
    speakerRole: 'Thư viện FPT School Huế',
    text: 'Đây là hộ chiếu của em. Hãy giữ gìn cẩn thận và ghi lại thật nhiều dấu chân nhé!',
    stepNumber: 3,
    totalSteps: 4,
    choices: [
      {
        id: 'receive_passport_cta',
        label: 'Nhận hộ chiếu',
        variant: 'gold',
        action: 'ISSUE_PASSPORT',
      },
    ],
  },
  post_passport_04: {
    id: 'post_passport_04',
    speakerName: 'Quản thủ thư viện',
    speakerRole: 'Thư viện FPT School Huế',
    text: 'Hành trình của em đã sẵn sàng rồi. Chúc em khám phá được nhiều câu chuyện thú vị về quê hương và đất nước!',
    stepNumber: 4,
    totalSteps: 4,
    choices: [
      {
        id: 'stay_explore_library',
        label: 'Cảm ơn cô! Em sẽ tiếp tục khám phá',
        variant: 'primary',
        action: 'COMPLETE_INTRO_STAY',
      },
      {
        id: 'view_passport_again',
        label: 'Xem hộ chiếu',
        variant: 'secondary',
        action: 'OPEN_PASSPORT',
      },
    ],
  },
  returning_greeting: {
    id: 'returning_greeting',
    speakerName: 'Quản thủ thư viện',
    speakerRole: 'Thư viện FPT School Huế',
    text: 'Chào mừng em trở lại! Hành trình khám phá của em thế nào rồi?',
    choices: [
      {
        id: 'ret_view_passport',
        label: 'Xem hộ chiếu',
        variant: 'primary',
        action: 'OPEN_PASSPORT',
      },
      {
        id: 'ret_explore_lib',
        label: 'Khám phá thư viện',
        variant: 'secondary',
        action: 'CLOSE_EXPLORE',
      },
      {
        id: 'ret_replay_guide',
        label: 'Xem lại hướng dẫn',
        variant: 'secondary',
        action: 'REPLAY_GUIDE',
      },
    ],
  },
};

export interface LibrarySecondaryObjectConfig {
  id: 'heritage_bookshelf' | 'reading_table' | 'vietnam_intro_stand';
  label: string;
  anchor: { x: number; y: number };
  interactPoint: { x: number; y: number };
  interactRadius: number;
  modalTitle: string;
  modalDescription: string;
  modalNote: string;
}

/**
 * Secondary Library interactive discovery zones (Sections 6, 19 & 20).
 * Educational, natural in-world props — strictly zero unverified historical prose or inaccurate map drawings.
 */
export const LIBRARY_SECONDARY_OBJECTS: readonly LibrarySecondaryObjectConfig[] = [
  {
    id: 'heritage_bookshelf',
    label: 'Kho sách di sản',
    anchor: { x: 50, y: 46 },
    interactPoint: { x: 50, y: 65.5 },
    interactRadius: 12,
    modalTitle: 'Kho sách di sản',
    modalDescription:
      'Kệ tài liệu đọc mở rộng dành cho học sinh THCS tìm hiểu trước và sau mỗi chuyến khám phá di sản.',
    modalNote:
      'Các tài liệu lịch sử và học liệu tham khảo do giáo viên kiểm duyệt sẽ được cập nhật trực tiếp tại đây ở các giai đoạn tiếp theo.',
  },
  {
    id: 'reading_table',
    label: 'Bàn đọc sách',
    anchor: { x: 37, y: 78 },
    interactPoint: { x: 46, y: 80 },
    interactRadius: 13,
    modalTitle: 'Bàn đọc sách & Ghi chép hành trình',
    modalDescription:
      'Góc đọc sách yên tĩnh bên khung cửa nắng. Em có thể mở lại Hộ chiếu Di sản để xem hồ sơ và theo dõi hành trình của mình.',
    modalNote:
      'Mẹo nhỏ: Hãy quan sát kỹ từng chi tiết trong không gian và trò chuyện cùng các nhân vật để không bỏ lỡ con dấu di sản.',
  },
  {
    id: 'vietnam_intro_stand',
    label: 'Góc bản đồ khám phá',
    anchor: { x: 80, y: 66 },
    interactPoint: { x: 76, y: 71 },
    interactRadius: 12.5,
    modalTitle: 'Góc bản đồ hành trình Việt Nam',
    modalDescription:
      'Nơi bắt đầu chuyến phiêu lưu khám phá các vùng di sản Việt Nam sau khi em nhận Hộ chiếu Di sản từ Quản thủ thư viện.',
    modalNote:
      'Khi Hộ chiếu Di sản đã được cấp, em có thể mở Bản đồ Khám phá Việt Nam ngay tại góc này hoặc từ biểu tượng bản đồ nhỏ trên thanh HUD.',
  },
];

export const LIBRARY_LANDMARKS = {
  /** Khu vực A – Cửa vào (placed just inside entrance doorway, right of doorway trigger) */
  spawnPoint: { x: 32, y: 87.5 },
  /** Khu vực A – Cửa thư viện quay về sân trường */
  schoolDoorPortal: { x: 27.5, y: 90.2 },
  /** Khu vực D – Quầy quản thủ & NPC */
  librarianNpc: { x: 66, y: 66.5 },
  passportDesk: { x: 64, y: 72.5 },
  /** Khu vực E – Cuốn Hộ chiếu Di sản mẫu đặt trên Quầy quản thủ */
  deskPassportProp: { x: 60.5, y: 67.2 },
  librarianInteractPoint: { x: 57.5, y: 76.5 },
  librarianInteractRadius: 18,
  /** Khu vực C – Bàn đọc sách */
  readingTable: { x: 37, y: 79.5 },
  /** Khu vực F – Góc bản đồ khám phá */
  discoveryMapCorner: { x: 80, y: 66 },
} as const;

export function deriveLibraryMissionObjectives(progress: LibraryProgressModel) {
  return [
    {
      id: 'explore_library',
      label: LIBRARY_MISSION_CONFIG.objectives[0].label,
      done: progress.libraryIntroStarted || progress.librarianMet || progress.passportReceived,
    },
    {
      id: 'find_librarian',
      label: LIBRARY_MISSION_CONFIG.objectives[1].label,
      done: progress.librarianMet || progress.passportReceived,
    },
    {
      id: 'learn_passport',
      label: LIBRARY_MISSION_CONFIG.objectives[2].label,
      done: progress.dialogueCompleted || progress.passportReceived,
    },
    {
      id: 'receive_passport',
      label: LIBRARY_MISSION_CONFIG.objectives[3].label,
      done: progress.passportReceived,
    },
    {
      id: 'unlock_world_map',
      label: LIBRARY_MISSION_CONFIG.objectives[4].label,
      done: progress.worldMapUnlocked,
    },
  ];
}

let assetsPreloaded = false;

/**
 * Preloads all Phase 06 Library visual assets (invoked when student nears library doorway in SchoolScene).
 */
export function preloadLibraryAssets(): void {
  if (assetsPreloaded || typeof window === 'undefined') return;
  assetsPreloaded = true;
  Object.values(LIBRARY_SCENE_METADATA.assets).forEach((src) => {
    const img = new window.Image();
    img.src = src;
  });
}
