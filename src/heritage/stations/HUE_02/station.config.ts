import type { FiveKStageCode } from '../../shared/types/heritageGameplay.types';

/**
 * Phase 11 — Official Station 02 Identity Lock & Grade 7/8 Differentiation Config.
 *
 * - Canonical DB / Route Station ID: `HUE-02` (alias `HUE_02`).
 * - Station Title: `Theo dòng lịch sử`.
 * - Representative Space: Không gian lưu giữ lịch sử Thuận Hóa – Phú Xuân (lấy cảm hứng Núi Bân, mô phỏng sư phạm).
 * - Main Guide NPC: `Người giữ sử liệu`.
 * - Stamp: `NGƯỜI GIẢI MÃ LỊCH SỬ` (`STAMP-HUE-02`, đỏ son, biểu tượng cuộn sử liệu & dòng thời gian).
 * - Grade 7 Core: H02_M01 .. H02_M05 (5 nhiệm vụ).
 * - Grade 8 Core: H02_M01, H02_M03, H02_M04, H02_M05 (H02_M02 là nhiệm vụ khám phá mở rộng).
 */
export type Hue02GradeBand = 'GRADE_7' | 'GRADE_8';

export const HUE02_MISSION_IDS = [
  'H02_M01',
  'H02_M02',
  'H02_M03',
  'H02_M04',
  'H02_M05',
] as const;

export type Hue02MissionId = (typeof HUE02_MISSION_IDS)[number];

export interface Hue02GradePolicy {
  grade: Hue02GradeBand;
  label: string;
  modeDescription: string;
  requiredMissionIds: readonly Hue02MissionId[];
  optionalExtendedMissionIds: readonly Hue02MissionId[];
  requiresReflection: boolean;
  allowEmptyCompletion: false;
}

export const HUE02_GRADE_POLICIES: Record<Hue02GradeBand, Hue02GradePolicy> = {
  GRADE_7: {
    grade: 'GRADE_7',
    label: 'Lớp 7 · Chính khóa (Thuận Hóa 1306–1601)',
    modeDescription:
      'Hoàn thành trọn vẹn 5 nhiệm vụ H02_M01 → H02_M05 về vùng đất Thuận Hóa theo Tài liệu GDĐP lớp 7 (tr.6–19) và ghi chép phản tư.',
    requiredMissionIds: ['H02_M01', 'H02_M02', 'H02_M03', 'H02_M04', 'H02_M05'],
    optionalExtendedMissionIds: [],
    requiresReflection: true,
    allowEmptyCompletion: false,
  },
  GRADE_8: {
    grade: 'GRADE_8',
    label: 'Lớp 8 · Chính khóa (Phú Xuân – Tây Sơn 1687–1788)',
    modeDescription:
      'Hoàn thành 4 nhiệm vụ chính khóa (H02_M01, H02_M03, H02_M04, H02_M05) theo Tài liệu GDĐP lớp 8 (tr.6–10) và ghi chép phản tư; H02_M02 là khám phá mở rộng.',
    requiredMissionIds: ['H02_M01', 'H02_M03', 'H02_M04', 'H02_M05'],
    optionalExtendedMissionIds: ['H02_M02'],
    requiresReflection: true,
    allowEmptyCompletion: false,
  },
};

export interface Hue02CompetencyMapping {
  missionId: Hue02MissionId;
  fiveKStages: readonly FiveKStageCode[];
  sourceBook: string;
  sourcePages: string;
  reviewMode: 'AUTO_CLOSED' | 'RUBRIC_TEACHER_REVIEW';
}

export const HUE02_COMPETENCY_MAPPINGS: Record<Hue02MissionId, Hue02CompetencyMapping> = {
  H02_M01: {
    missionId: 'H02_M01',
    fiveKStages: ['K1', 'K2', 'K3'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 7 & lớp 8 (bản nháp seed chờ đối chiếu)',
    sourcePages: 'L7 tr.6–19; L8 tr.6–10 (số trang in trên sách)',
    reviewMode: 'AUTO_CLOSED',
  },
  H02_M02: {
    missionId: 'H02_M02',
    fiveKStages: ['K2', 'K3'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 7 (mở rộng lớp 8)',
    sourcePages: 'L7 tr.6–19; L6 tr.11 (số trang in trên sách)',
    reviewMode: 'AUTO_CLOSED',
  },
  H02_M03: {
    missionId: 'H02_M03',
    fiveKStages: ['K2', 'K3'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 7 & lớp 8',
    sourcePages: 'L7 tr.6–19; L8 tr.6–10 (số trang in trên sách)',
    reviewMode: 'AUTO_CLOSED',
  },
  H02_M04: {
    missionId: 'H02_M04',
    fiveKStages: ['K2', 'K3', 'K4'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 7 & lớp 8',
    sourcePages: 'L7 tr.11–19; L8 tr.7–10 (số trang in trên sách)',
    reviewMode: 'RUBRIC_TEACHER_REVIEW',
  },
  H02_M05: {
    missionId: 'H02_M05',
    fiveKStages: ['K3', 'K4', 'K5'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 7 & lớp 8',
    sourcePages: 'L7 tr.6–19; L8 tr.6–10 (số trang in trên sách)',
    reviewMode: 'AUTO_CLOSED',
  },
};

export const HUE02_STATION_CONFIG = {
  canonicalStationId: 'HUE-02' as const,
  aliasStationId: 'HUE_02' as const,
  stationNumber: '02' as const,
  stationTitle: 'Theo dòng lịch sử',
  locationRepresentative: 'Không gian lưu giữ lịch sử Thuận Hóa – Phú Xuân (cảm hứng Núi Bân · mô phỏng sư phạm)',
  mainGuideName: 'Người giữ sử liệu',
  mainGuideOpeningLine:
    'Những trang sử về Thuận Hóa và Phú Xuân đang cần được khôi phục. Em có muốn cùng ta giải mã những câu chuyện ấy không?',
  totalMissions: 5,
  contentSourceStatus: 'SEED_DRAFT_PENDING_BOOK_VERIFICATION' as const,
  stamp: {
    stampId: 'STAMP-HUE-02' as const,
    name: 'NGƯỜI GIẢI MÃ LỊCH SỬ',
    colorHex: '#a92824',
    motifDescription: 'Cuộn sử liệu và dòng thời gian đỏ son',
  },
};

export function normalizeHue02StationId(raw: string | undefined): string {
  const clean = String(raw ?? '').trim().toUpperCase();
  return clean === 'HUE_02' ? 'HUE-02' : clean;
}

export function evaluateHue02Completion(
  grade: Hue02GradeBand,
  completedMissionIds: ReadonlySet<string>,
  hasReflection: boolean,
): {
  eligible: boolean;
  requiredMissionIds: readonly Hue02MissionId[];
  missingMissionIds: Hue02MissionId[];
  reflectionMissing: boolean;
} {
  const policy = HUE02_GRADE_POLICIES[grade];
  const missingMissionIds = policy.requiredMissionIds.filter((id) => !completedMissionIds.has(id));
  const reflectionMissing = policy.requiresReflection && !hasReflection;
  const eligible =
    policy.requiredMissionIds.length > 0 && missingMissionIds.length === 0 && !reflectionMissing;
  return {
    eligible,
    requiredMissionIds: policy.requiredMissionIds,
    missingMissionIds,
    reflectionMissing,
  };
}