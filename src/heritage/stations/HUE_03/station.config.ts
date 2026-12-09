import type { FiveKStageCode } from '../../shared/types/heritageGameplay.types';

/**
 * Phase 12 — Official Station 03 Identity Lock & Grade 6/7/8 Differentiation Config.
 *
 * - Canonical DB / Route Station ID: `HUE-03` (alias `HUE_03`).
 * - Station Title: `Giải mã Hoàng thành`.
 * - Representative Heritage: Đại Nội Huế (Ngọ Môn / Lầu Ngũ Phụng · Cầu Trung Đạo · Hồ Thái Dịch · Điện Thái Hòa — sơ đồ học tập giản lược).
 * - STRICT ISOLATION: Đại Nội appears ONLY inside `HUE-03` — NEVER on Welcome!
 * - Main Guide NPC: `Hướng dẫn viên di sản`.
 * - Stamp: `NGƯỜI GÌN GIỮ CỐ ĐÔ` (`STAMP-HUE-03`, Ngọ Môn cách điệu đỏ son).
 * - Grade differentiation:
 *   - GRADE_6 core: H03_M05, H03_M06
 *   - GRADE_7 core: H03_M01, H03_M02, H03_M03, H03_M06
 *   - GRADE_8 core: H03_M04, H03_M06
 */
export type Hue03GradeBand = 'GRADE_6' | 'GRADE_7' | 'GRADE_8';

export const HUE03_MISSION_IDS = [
  'H03_M01',
  'H03_M02',
  'H03_M03',
  'H03_M04',
  'H03_M05',
  'H03_M06',
] as const;

export type Hue03MissionId = (typeof HUE03_MISSION_IDS)[number];

export interface Hue03GradePolicy {
  grade: Hue03GradeBand;
  label: string;
  modeDescription: string;
  requiredMissionIds: readonly Hue03MissionId[];
  optionalExtendedMissionIds: readonly Hue03MissionId[];
  requiresReflection: boolean;
  allowEmptyCompletion: false;
}

export const HUE03_GRADE_POLICIES: Record<Hue03GradeBand, Hue03GradePolicy> = {
  GRADE_6: {
    grade: 'GRADE_6',
    label: 'Lớp 6 · Chính khóa (Nhã nhạc & Bảo vệ di sản)',
    modeDescription:
      'Hoàn thành 2 nhiệm vụ chính khóa (H03_M05 Nhã nhạc cung đình & H03_M06 Bảo vệ di sản) cùng ghi chép phản tư; các nhiệm vụ M01–M04 là khám phá mở rộng.',
    requiredMissionIds: ['H03_M05', 'H03_M06'],
    optionalExtendedMissionIds: ['H03_M01', 'H03_M02', 'H03_M03', 'H03_M04'],
    requiresReflection: true,
    allowEmptyCompletion: false,
  },
  GRADE_7: {
    grade: 'GRADE_7',
    label: 'Lớp 7 · Chính khóa (Kiến trúc – Hoa văn – Hiện vật)',
    modeDescription:
      'Hoàn thành 4 nhiệm vụ chính khóa (H03_M01, H03_M02, H03_M03, H03_M06) theo GDĐP Lớp 7 tr.44–54 và ghi chép phản tư; M04, M05 là khám phá mở rộng.',
    requiredMissionIds: ['H03_M01', 'H03_M02', 'H03_M03', 'H03_M06'],
    optionalExtendedMissionIds: ['H03_M04', 'H03_M05'],
    requiresReflection: true,
    allowEmptyCompletion: false,
  },
  GRADE_8: {
    grade: 'GRADE_8',
    label: 'Lớp 8 · Chính khóa (Triều đình Nguyễn & Bảo tồn)',
    modeDescription:
      'Hoàn thành 2 nhiệm vụ chính khóa (H03_M04 Bộ máy triều đình & H03_M06 Bảo vệ di sản) theo GDĐP Lớp 8 tr.11–14 và ghi chép phản tư; M01–M03, M05 mở rộng.',
    requiredMissionIds: ['H03_M04', 'H03_M06'],
    optionalExtendedMissionIds: ['H03_M01', 'H03_M02', 'H03_M03', 'H03_M05'],
    requiresReflection: true,
    allowEmptyCompletion: false,
  },
};

export interface Hue03CompetencyMapping {
  missionId: Hue03MissionId;
  fiveKStages: readonly FiveKStageCode[];
  sourceBook: string;
  sourcePages: string;
  reviewMode: 'AUTO_CLOSED' | 'RUBRIC_TEACHER_REVIEW';
}

export const HUE03_COMPETENCY_MAPPINGS: Record<Hue03MissionId, Hue03CompetencyMapping> = {
  H03_M01: {
    missionId: 'H03_M01',
    fiveKStages: ['K1', 'K2', 'K3'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 7 (căn cứ Hình 2.5 đã duyệt · sơ đồ giản lược)',
    sourcePages: 'L7 tr.44–51 (số trang in)',
    reviewMode: 'AUTO_CLOSED',
  },
  H03_M02: {
    missionId: 'H03_M02',
    fiveKStages: ['K2', 'K3'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 7',
    sourcePages: 'L7 tr.44–54 (số trang in)',
    reviewMode: 'AUTO_CLOSED',
  },
  H03_M03: {
    missionId: 'H03_M03',
    fiveKStages: ['K2', 'K3'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 7 & lớp 8',
    sourcePages: 'L7 tr.52–54; L8 tr.13–14 (số trang in)',
    reviewMode: 'AUTO_CLOSED',
  },
  H03_M04: {
    missionId: 'H03_M04',
    fiveKStages: ['K2', 'K3'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 8',
    sourcePages: 'L8 tr.11–13 (số trang in)',
    reviewMode: 'AUTO_CLOSED',
  },
  H03_M05: {
    missionId: 'H03_M05',
    fiveKStages: ['K2', 'K3'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 6 (Hình 2.2 / 2.4)',
    sourcePages: 'L6 tr.58–61 (số trang in)',
    reviewMode: 'AUTO_CLOSED',
  },
  H03_M06: {
    missionId: 'H03_M06',
    fiveKStages: ['K3', 'K4', 'K5'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 7 & tình huống sư phạm bảo tồn',
    sourcePages: 'L7 tr.44–54 & thực hành bảo vệ di sản',
    reviewMode: 'RUBRIC_TEACHER_REVIEW',
  },
};

export const HUE03_REFERENCE_ASSETS = {
  ngoMonKyDai: '/assets/heritage/hue_03/ngo_mon_ky_dai.jpg',
  daiNoiOverview: '/assets/heritage/hue_03/dai_noi_overview.jpg',
  daiNoiTopdown: '/assets/heritage/hue_03/dai_noi_topdown.jpg',
  kinhThanhAerial: '/assets/heritage/hue_03/kinh_thanh_hue_aerial.jpg',
  artifactGlbStatus: 'ASSET_REQUIRED' as const,
} as const;

export type Hue03AssetVerificationStatus =
  | 'VERIFIED_DISTINCT_PHOTO'
  | 'DUPLICATE_PENDING_DISTINCT_PHOTO'
  | 'PENDING_VERIFIED_PHOTO';

export const HUE03_ASSET_VERIFICATION_MANIFEST = {
  ngoMonKyDai: {
    path: HUE03_REFERENCE_ASSETS.ngoMonKyDai,
    status: 'VERIFIED_DISTINCT_PHOTO' as Hue03AssetVerificationStatus,
    scope: 'Mặt tiền Ngọ Môn & Lầu Ngũ Phụng',
  },
  daiNoiOverview: {
    path: HUE03_REFERENCE_ASSETS.daiNoiOverview,
    status: 'VERIFIED_DISTINCT_PHOTO' as Hue03AssetVerificationStatus,
    scope: 'Toàn cảnh Đại Nội Huế',
  },
  daiNoiTopdown: {
    path: HUE03_REFERENCE_ASSETS.daiNoiTopdown,
    status: 'DUPLICATE_PENDING_DISTINCT_PHOTO' as Hue03AssetVerificationStatus,
    scope: 'Ảnh từ trên cao trục Ngọ Môn – Điện Thái Hòa (hiện dùng chung tệp với toàn cảnh, chờ ảnh riêng)',
  },
  kinhThanhAerial: {
    path: HUE03_REFERENCE_ASSETS.kinhThanhAerial,
    status: 'DUPLICATE_PENDING_DISTINCT_PHOTO' as Hue03AssetVerificationStatus,
    scope: 'Ảnh toàn cảnh Kinh thành Huế từ trên cao (chờ ảnh tư liệu riêng biệt)',
  },
  langTamMandarinCloseup: {
    path: null,
    status: 'PENDING_VERIFIED_PHOTO' as Hue03AssetVerificationStatus,
    scope: 'Ảnh cận cảnh tượng Quan văn – Quan võ tại sân bái đình lăng tẩm triều Nguyễn',
  },
  dienThaiHoaMotifCloseup: {
    path: null,
    status: 'PENDING_VERIFIED_PHOTO' as Hue03AssetVerificationStatus,
    scope: 'Ảnh cận cảnh hoa văn kiến trúc Điện Thái Hòa & Cửu Đỉnh',
  },
} as const;

export const HUE03_STATION_CONFIG = {
  canonicalStationId: 'HUE-03' as const,
  aliasStationId: 'HUE_03' as const,
  stationNumber: '03' as const,
  stationTitle: 'Giải mã Hoàng thành',
  locationRepresentative: 'Đại Nội Huế (Ngọ Môn – Lầu Ngũ Phụng · sơ đồ học tập giản lược)',
  mainGuideName: 'Hướng dẫn viên di sản',
  mainGuideOpeningLine:
    'Chào mừng em đến với Hoàng thành Huế! Những công trình, hiện vật và thanh âm nơi đây đều chứa đựng những câu chuyện lịch sử.',
  totalMissions: 6,
  contentSourceStatus: 'SEED_DRAFT_PENDING_BOOK_VERIFICATION' as const,
  stamp: {
    stampId: 'STAMP-HUE-03' as const,
    name: 'NGƯỜI GÌN GIỮ CỐ ĐÔ',
    colorHex: '#a92824',
    motifDescription: 'Ngọ Môn cách điệu đỏ son',
  },
};

export function normalizeHue03StationId(raw: string | undefined): string {
  const clean = String(raw ?? '').trim().toUpperCase();
  return clean === 'HUE_03' ? 'HUE-03' : clean;
}

export function evaluateHue03Completion(
  grade: Hue03GradeBand,
  completedMissionIds: ReadonlySet<string>,
  hasReflection: boolean,
): {
  eligible: boolean;
  requiredMissionIds: readonly Hue03MissionId[];
  missingMissionIds: Hue03MissionId[];
  reflectionMissing: boolean;
} {
  const policy = HUE03_GRADE_POLICIES[grade];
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