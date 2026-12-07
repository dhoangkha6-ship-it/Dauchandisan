import { SCHOOL_LANDMARKS, type WorldPoint } from '../engine/schoolNavigation';

export type SchoolMissionStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'READY_TO_ENTER_LIBRARY'
  | 'COMPLETED';

export interface SchoolDialogueStep {
  id: string;
  speakerName: string;
  speakerRole: string;
  text: string;
  ctaLabel: string;
  isFinalAction?: boolean;
}

export interface SchoolProgressModel {
  activeSceneId: string;
  currentMissionId: string;
  missionStatus: SchoolMissionStatus;
  schoolIntroStarted: boolean;
  teacherMet: boolean;
  dialogueCompleted: boolean;
  schoolIntroCompleted: boolean;
  libraryUnlocked: boolean;
  lastValidPosition: WorldPoint;
  lastVisitedRoute: string;
  updatedAt: string | null;
}

export const INTRO_SCHOOL_MISSION = {
  id: 'INTRO-SCHOOL-001',
  title: 'KHỞI ĐẦU HÀNH TRÌNH',
  shortTitle: 'Khởi đầu hành trình',
  description: 'Gặp giáo viên hướng dẫn và tìm đến thư viện để nhận hộ chiếu di sản.',
  objectives: [
    { id: 'meet_teacher', label: 'Gặp giáo viên hướng dẫn' },
    { id: 'talk_teacher', label: 'Trò chuyện với giáo viên' },
    { id: 'accept_mission', label: 'Nhận nhiệm vụ' },
    { id: 'reach_library', label: 'Tìm đến lối vào thư viện' },
  ],
  rewardSummary: 'Mở khóa quyền truy cập phân cảnh thư viện (không cấp hộ chiếu hoặc con dấu tại trường).',
} as const;

/**
 * Exact Section 24 Vietnamese opening dialogue script (verbatim — zero fabricated extra dialogue).
 */
export const TEACHER_INTRO_DIALOGUES: readonly SchoolDialogueStep[] = [
  {
    id: 'dlg_01_welcome',
    speakerName: 'Cô giáo hướng dẫn',
    speakerRole: 'Giáo viên FPT School Huế',
    text: 'Chào mừng em đến với Dấu chân di sản!\nMột hành trình khám phá những câu chuyện lịch sử và văn hóa Việt Nam đang chờ đợi em phía trước.',
    ctaLabel: 'Tiếp tục',
  },
  {
    id: 'dlg_02_mission',
    speakerName: 'Cô giáo hướng dẫn',
    speakerRole: 'Giáo viên FPT School Huế',
    text: 'Để bắt đầu hành trình, em cần có một cuốn hộ chiếu di sản. Hãy đến thư viện của trường để nhận người bạn đồng hành đặc biệt này nhé!',
    ctaLabel: 'Tiếp tục',
  },
  {
    id: 'dlg_03_guide',
    speakerName: 'Cô giáo hướng dẫn',
    speakerRole: 'Giáo viên FPT School Huế',
    text: 'Mỗi nơi em đặt chân đến sẽ mang theo một câu chuyện. Hãy quan sát, tìm hiểu và hoàn thành các thử thách để lưu lại dấu chân của mình.',
    ctaLabel: 'Nhận nhiệm vụ',
    isFinalAction: true,
  },
] as const;

export const SCHOOL_SCENE_METADATA = {
  sceneId: 'SC-04',
  sceneName: 'FPT SCHOOL HUẾ',
  locationLabel: 'FPT School Huế',
  /**
   * Honest asset status flag: stylized courtyard preview environment awaiting user's real
   * FPT School Huế photographs for 1:1 architectural mapping.
   */
  environmentAssetStatus: 'STYLIZED_PREVIEW_AWAITING_REAL_SCHOOL_PHOTOS' as const,
  backdropPath: '/assets/school/school-backdrop.webp',
  treePropPath: '/assets/school/tree-prop.png',
  foregroundFoliagePath: '/assets/school/foreground-foliage.png',
  teacherPortraitPath: '/assets/characters/npc/teacher-base.png',
} as const;

export function createDefaultSchoolProgress(): SchoolProgressModel {
  return {
    activeSceneId: 'SC-04',
    currentMissionId: INTRO_SCHOOL_MISSION.id,
    missionStatus: 'NOT_STARTED',
    schoolIntroStarted: false,
    teacherMet: false,
    dialogueCompleted: false,
    schoolIntroCompleted: false,
    libraryUnlocked: false,
    lastValidPosition: { ...SCHOOL_LANDMARKS.playerSpawn },
    lastVisitedRoute: '/student/school',
    updatedAt: null,
  };
}

export const DEFAULT_SCHOOL_PROGRESS: SchoolProgressModel = createDefaultSchoolProgress();

export function deriveSchoolMissionStatus(progress: {
  schoolIntroStarted: boolean;
  dialogueCompleted: boolean;
  libraryUnlocked: boolean;
  schoolIntroCompleted: boolean;
}): SchoolMissionStatus {
  if (progress.schoolIntroCompleted && progress.libraryUnlocked) {
    return 'COMPLETED';
  }
  if (progress.dialogueCompleted && progress.libraryUnlocked) {
    return 'READY_TO_ENTER_LIBRARY';
  }
  if (progress.schoolIntroStarted) {
    return 'IN_PROGRESS';
  }
  return 'NOT_STARTED';
}
