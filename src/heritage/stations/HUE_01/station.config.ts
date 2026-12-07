import type { FiveKStageCode } from '../../shared/types/heritageGameplay.types';
import { HUE01_ASSETS } from './station.assets';

/**
 * Phase 10 §03, §05 & §25: Official Station 01 Identity Lock & Grade Differentiation Config.
 *
 * - Canonical DB / Route Station ID: `HUE-01` (alias `HUE_01`).
 * - Station Title: `Mật mã vùng đất cổ`.
 * - Location Representative: `Tháp Phú Diên`.
 * - Main Guide: `Nhà khảo cổ học` (fictional educational guide).
 * - Stamp: `NHÀ KHẢO CỔ NHÍ` (`STAMP-HUE-01`).
 * - Exactly 05 official missions: H01_M01 .. H01_M05.
 */
export type StudentGradeBand = 'GRADE_6' | 'GRADE_7' | 'GRADE_8';

export const HUE01_MISSION_IDS = [
  'H01_M01',
  'H01_M02',
  'H01_M03',
  'H01_M04',
  'H01_M05',
] as const;

export type Hue01MissionId = (typeof HUE01_MISSION_IDS)[number];

export interface Hue01GradePolicy {
  grade: StudentGradeBand;
  label: string;
  modeDescription: string;
  requiredMissionIds: readonly Hue01MissionId[];
  optionalExtendedMissionIds: readonly Hue01MissionId[];
  requiresReflection: boolean;
  /** §25: Never auto-grant stamp from an empty required list */
  allowEmptyCompletion: false;
}

export const HUE01_GRADE_POLICIES: Record<StudentGradeBand, Hue01GradePolicy> = {
  GRADE_6: {
    grade: 'GRADE_6',
    label: 'Lớp 6 · Chính khóa',
    modeDescription:
      'Hoàn thành trọn vẹn 5 nhiệm vụ khảo cổ (H01_M01 → H01_M05) và ghi chép phản tư theo Tài liệu GDĐP lớp 6.',
    requiredMissionIds: HUE01_MISSION_IDS,
    optionalExtendedMissionIds: [],
    requiresReflection: true,
    allowEmptyCompletion: false,
  },
  GRADE_7: {
    grade: 'GRADE_7',
    label: 'Lớp 7 · Khám phá mở rộng',
    modeDescription:
      'Chế độ khám phá mở rộng do giáo viên cho phép: tập trung kết nối di tích Chăm-pa (H01_M04, H01_M05) và có thể trải nghiệm toàn bộ 5 nhiệm vụ để nhận con dấu Trạm 01.',
    requiredMissionIds: HUE01_MISSION_IDS,
    optionalExtendedMissionIds: ['H01_M01', 'H01_M02', 'H01_M03'],
    requiresReflection: true,
    allowEmptyCompletion: false,
  },
  GRADE_8: {
    grade: 'GRADE_8',
    label: 'Lớp 8 · Khám phá mở rộng',
    modeDescription:
      'Chế độ ôn tập & liên hệ bảo tồn di sản cổ vùng đất Huế do giáo viên cho phép; hoàn thành đủ điều kiện trạm để khắc con dấu vào Hộ chiếu.',
    requiredMissionIds: HUE01_MISSION_IDS,
    optionalExtendedMissionIds: ['H01_M01', 'H01_M02', 'H01_M03'],
    requiresReflection: true,
    allowEmptyCompletion: false,
  },
};

export interface MissionCompetencyMapping {
  missionId: Hue01MissionId;
  fiveKStages: readonly FiveKStageCode[];
  historicalCompetencies: readonly string[];
  generalCompetencies: readonly string[];
  qualities: readonly string[];
  sourceBook: string;
  sourcePages: string;
}

export const HUE01_COMPETENCY_MAPPINGS: Record<Hue01MissionId, MissionCompetencyMapping> = {
  H01_M01: {
    missionId: 'H01_M01',
    fiveKStages: ['K1', 'K2', 'K3'],
    historicalCompetencies: [
      'Tìm hiểu lịch sử thông qua hiện vật khảo cổ',
      'Nhận diện công cụ đá và đồ gốm sinh hoạt của cư dân cổ',
    ],
    generalCompetencies: ['Tự chủ và tự học', 'Giải quyết vấn đề'],
    qualities: ['Trân trọng lịch sử', 'Trung thực khi quan sát tư liệu'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 6',
    sourcePages: 'trang 15–17 (số trang in trên sách)',
  },
  H01_M02: {
    missionId: 'H01_M02',
    fiveKStages: ['K2', 'K3'],
    historicalCompetencies: [
      'Phân loại, đối chiếu hiện vật theo xuất xứ và ngữ cảnh khảo cổ',
      'Phân biệt dấu tích nguyên thủy, văn hóa Sa Huỳnh và văn hóa Chăm-pa',
    ],
    generalCompetencies: ['Giải quyết vấn đề', 'Tự chủ và tự học'],
    qualities: ['Trung thực khi sử dụng tư liệu', 'Yêu quê hương'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 6',
    sourcePages: 'trang 15–21 và 24–26 (số trang in trên sách)',
  },
  H01_M03: {
    missionId: 'H01_M03',
    fiveKStages: ['K2', 'K3', 'K4'],
    historicalCompetencies: [
      'Nhận biết mộ chum gắn với văn hóa Sa Huỳnh tại Cồn Ràng, Cửa Thiềng',
      'Suy luận khía cạnh đời sống cư dân cổ từ đồ tùy táng',
    ],
    generalCompetencies: ['Sáng tạo', 'Giải quyết vấn đề'],
    qualities: ['Trân trọng lịch sử', 'Có trách nhiệm với di sản văn hóa'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 6',
    sourcePages: 'trang 18–21 (số trang in trên sách)',
  },
  H01_M04: {
    missionId: 'H01_M04',
    fiveKStages: ['K2', 'K3', 'K4'],
    historicalCompetencies: [
      'Sắp xếp các dấu mốc lịch sử theo trình tự tương đối',
      'Nhận biết sự tiếp nối và giao thoa văn hóa trên vùng đất Huế',
    ],
    generalCompetencies: ['Nhận thức và tư duy lịch sử', 'Sử dụng công nghệ phục vụ học tập'],
    qualities: ['Yêu quê hương', 'Trân trọng lịch sử'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 6',
    sourcePages: 'trang 15–27 (số trang in trên sách)',
  },
  H01_M05: {
    missionId: 'H01_M05',
    fiveKStages: ['K2', 'K3', 'K4', 'K5'],
    historicalCompetencies: [
      'Nhận biết các dấu tích văn hóa Chăm-pa tại Huế qua tư liệu và quan sát',
      'Vận dụng kiến thức vào việc gìn giữ và bảo vệ di sản',
    ],
    generalCompetencies: ['Tự chủ và tự học', 'Giải quyết vấn đề'],
    qualities: ['Có trách nhiệm với di sản văn hóa', 'Yêu quê hương'],
    sourceBook: 'Tài liệu Giáo dục địa phương lớp 6 (có thể mở rộng Lớp 7)',
    sourcePages: 'trang 23–27 (số trang in trên sách)',
  },
};

export const HUE01_STATION_CONFIG = {
  canonicalStationId: 'HUE-01' as const,
  aliasStationId: 'HUE_01' as const,
  stationNumber: '01' as const,
  stationTitle: 'Mật mã vùng đất cổ',
  locationRepresentative: 'Tháp Phú Diên',
  mainGuideName: 'Nhà khảo cổ học',
  mainGuideId: 'NPC_H01_ARCHAEOLOGIST',
  primaryGrade: 'GRADE_6' as StudentGradeBand,
  extendedGrades: ['GRADE_7', 'GRADE_8'] as readonly StudentGradeBand[],
  totalMissions: 5,
  missionIds: HUE01_MISSION_IDS,
  estimatedDurationLabel: '25–40 phút',
  contentVersion: 'HUE01-GDĐP6-v1.0',
  artDirection: '2.5D HAND-PAINTED ISOMETRIC GAME MAP',
  stamp: {
    stampId: 'STAMP-HUE-01',
    slotNumber: 1,
    name: 'NHÀ KHẢO CỔ NHÍ',
    symbolDescription: 'Hình tượng mộ chum cổ cách điệu, họa tiết khảo cổ và số 01',
    imageUrl: HUE01_ASSETS.stamp.nhaKhaoCoNhiSeal,
    disclaimer: 'Biểu tượng thành tựu giáo dục (không phải quốc huy hay con dấu hành chính).',
  },
} as const;

export function normalizeHue01StationId(id: string | null | undefined): string {
  const upper = String(id ?? '').trim().toUpperCase();
  if (upper === 'HUE_01' || upper === 'HUE-01') return 'HUE-01';
  return upper;
}
