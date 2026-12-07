import { ROUTES } from '../../../constants/routes';
import { sampleHueTerrainHeight } from './HueMapTerrainMath';

/**
 * Phase 08 §11–§14 & §23: Heritage Station Registry & Starting Point Spec.
 *
 * STRICT ANTI-SPOILER & NON-FABRICATION LOCK:
 * - Direct map pins display ONLY "01" through "08".
 * - Zero unconfirmed heritage site names, historical quizzes, or fake GIS coordinates.
 * - FPT School Huế is strictly the Starting Point — NEVER counted as one of the 8 stations.
 * - All 8 stations support non-linear exploration (zero forced 01 -> 02 lock).
 * - Content data is cleanly decoupled from player progress data.
 */

export type StationAvailabilityStatus =
  | 'AVAILABLE'
  | 'CONTENT_PENDING';

export type StationVisualState =
  | 'AVAILABLE'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CONTENT_PENDING';

export interface GuideCharacterSlotSpec {
  characterId: string;
  roleLabel: string;
  modelAssetStatus: 'ASSET_REQUIRED' | 'RIGGED_3D_READY';
  animationProfileId: string;
  dialogueConfigStatus: 'CONTENT_PENDING' | 'CONFIGURED';
  associatedStationId: string;
}

export interface HeritageStationSpec {
  stationId: string;
  stationNumber: '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08';
  slotNumber: number;
  /** Revealed ONLY after student selects the station (never shown directly on the map!) */
  stationTitle: string;
  stationDescription: string;
  /** Clearly marked as stylized educational position, NOT absolute survey GIS */
  geographicPosition: {
    system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF';
    relativeZone: string;
    bankOrTerrain: string;
    gisVerified: false;
  };
  /** 3D world coordinates (x, z) on the Hue miniature terrain */
  mapPosition: { x: number; z: number };
  locationReference: string;
  environmentAssetId: string;
  sceneRoute: string;
  guideCharacterId: string;
  learningObjectives: readonly string[];
  curriculumReferences: readonly string[];
  missionIds: readonly string[];
  completionCriteria: {
    requiredMissionCount: number;
    requiresAll5KStages: boolean;
    stampEligibleOnCompletionOnly: true;
  };
  stampId: string;
  availabilityStatus: StationAvailabilityStatus;
  /** Never locked behind prior station numbers (Phase 08 §14) */
  prerequisiteStationIds: readonly string[];
}

export interface HueStartingPoint3DSpec {
  id: 'fpt-school-hue';
  label: 'FPT School Huế';
  subtitle: 'Điểm xuất phát hành trình khám phá di sản Huế';
  description:
    'Ngôi trường nơi bạn đã gặp người hướng dẫn và nhận Hộ chiếu Di sản tại thư viện. Bạn có thể quay lại trường bất kỳ lúc nào mà không làm mất tiến trình hay cấp lại hộ chiếu.';
  mapPosition: { x: number; z: number };
  targetRoute: string;
  isHeritageStation: false;
}

export const HUE_STARTING_POINT_3D: HueStartingPoint3DSpec = {
  id: 'fpt-school-hue',
  label: 'FPT School Huế',
  subtitle: 'Điểm xuất phát hành trình khám phá di sản Huế',
  description:
    'Ngôi trường nơi bạn đã gặp người hướng dẫn và nhận Hộ chiếu Di sản tại thư viện. Bạn có thể quay lại trường bất kỳ lúc nào mà không làm mất tiến trình hay cấp lại hộ chiếu.',
  mapPosition: { x: 20, z: 12.5 },
  targetRoute: ROUTES.STUDENT_SCHOOL,
  isHeritageStation: false,
};

/**
 * Exactly 8 Heritage Stations (`01` .. `08`).
 * Positioned organically across the 3D Huế miniature landscape:
 * North bank citadel zone, upstream riverbanks, southwestern pine hills,
 * central south bank, northeastern river bend, and eastern lagoon approach.
 *
 * Station titles & missions remain honestly `CONTENT_PENDING` until official
 * Giáo dục địa phương lớp 6–7–8 content packages are provided in Phase 09+.
 */
export const HERITAGE_STATION_REGISTRY: readonly HeritageStationSpec[] = [
  {
    stationId: 'HUE-01',
    stationNumber: '01',
    slotNumber: 1,
    stationTitle: 'Mật mã vùng đất cổ',
    stationDescription:
      'Khám phá dấu tích cư dân cổ, văn hóa Sa Huỳnh và kiến trúc Chăm-pa tại không gian tái hiện Tháp Phú Diên cùng Nhà khảo cổ học qua 5 thử thách khảo cổ mô phỏng.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Tháp Phú Diên · Vùng di tích cổ Huế',
      bankOrTerrain: 'Vùng cát ven biển & di tích cổ',
      gisVerified: false,
    },
    mapPosition: { x: -6.5, z: -12.5 },
    locationReference: 'Tháp Phú Diên (địa điểm đại diện Trạm 01)',
    environmentAssetId: 'hue01_phu_dien_tower_iso',
    sceneRoute: '/student/heritage/HUE-01',
    guideCharacterId: 'NPC_H01_ARCHAEOLOGIST',
    learningObjectives: [
      'Nhận biết dấu tích cư dân cổ trên vùng đất Huế qua công cụ đá và đồ gốm.',
      'Phân biệt dấu tích thời nguyên thủy, văn hóa Sa Huỳnh và văn hóa Chăm-pa.',
      'Nhận biết các dấu tích kiến trúc – điêu khắc Chăm-pa và ý thức bảo tồn di sản.',
    ],
    curriculumReferences: ['Tài liệu Giáo dục địa phương lớp 6 (trang 15–27 · có mở rộng Lớp 7, 8)'],
    missionIds: ['H01_M01', 'H01_M02', 'H01_M03', 'H01_M04', 'H01_M05'],
    completionCriteria: {
      requiredMissionCount: 5,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-01',
    availabilityStatus: 'AVAILABLE',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-02',
    stationNumber: '02',
    slotNumber: 2,
    stationTitle: 'Trạm khám phá 02 · Đang chờ tích hợp nội dung',
    stationDescription:
      'Điểm khám phá ven khúc uốn bờ Bắc sông Hương hướng Tây. Trạm đã sẵn sàng kết nối phân cảnh 3D và hệ thống nhiệm vụ học tập 5K khi bộ tư liệu chính thức được cập nhật.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Dọc bờ Bắc sông Hương (hướng Tây)',
      bankOrTerrain: 'Đồi thấp ven sông',
      gisVerified: false,
    },
    mapPosition: { x: -23.5, z: -3.5 },
    locationReference: 'REF-HUE-ZONE-02 (CONTENT_PENDING)',
    environmentAssetId: 'station_env_hue_02_pending',
    sceneRoute: '/student/heritage/HUE-02',
    guideCharacterId: 'GUIDE_STATION_02',
    learningObjectives: ['CONTENT REQUIRED — Chờ tích hợp mục tiêu bài học Giáo dục địa phương Huế.'],
    curriculumReferences: ['GDĐP Thừa Thiên Huế / TP. Huế (Lớp 6–8 · Chờ phê duyệt ánh xạ)'],
    missionIds: [],
    completionCriteria: {
      requiredMissionCount: 5,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-02',
    availabilityStatus: 'CONTENT_PENDING',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-03',
    stationNumber: '03',
    slotNumber: 3,
    stationTitle: 'Trạm khám phá 03 · Đang chờ tích hợp nội dung',
    stationDescription:
      'Điểm khám phá ẩn mình giữa vùng đồi thông xanh Tây Nam. Khi nội dung chính thức được tích hợp, bạn có thể bước vào không gian di sản và hoàn thành thử thách để khắc con dấu 03.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Vùng đồi thông Tây Nam',
      bankOrTerrain: 'Đồi cao Tây Nam',
      gisVerified: false,
    },
    mapPosition: { x: -25.0, z: 16.5 },
    locationReference: 'REF-HUE-ZONE-03 (CONTENT_PENDING)',
    environmentAssetId: 'station_env_hue_03_pending',
    sceneRoute: '/student/heritage/HUE-03',
    guideCharacterId: 'GUIDE_STATION_03',
    learningObjectives: ['CONTENT REQUIRED — Chờ tích hợp mục tiêu bài học Giáo dục địa phương Huế.'],
    curriculumReferences: ['GDĐP Thừa Thiên Huế / TP. Huế (Lớp 6–8 · Chờ phê duyệt ánh xạ)'],
    missionIds: [],
    completionCriteria: {
      requiredMissionCount: 5,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-03',
    availabilityStatus: 'CONTENT_PENDING',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-04',
    stationNumber: '04',
    slotNumber: 4,
    stationTitle: 'Trạm khám phá 04 · Đang chờ tích hợp nội dung',
    stationDescription:
      'Điểm khám phá tọa lạc trên dải đồi thanh bình phía Nam sông Hương. Học sinh có thể chọn trạm này ở bất kỳ thời điểm nào theo lộ trình tự do.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Vùng đồi Nam sông Hương',
      bankOrTerrain: 'Triền đồi phía Nam',
      gisVerified: false,
    },
    mapPosition: { x: -11.5, z: 21.5 },
    locationReference: 'REF-HUE-ZONE-04 (CONTENT_PENDING)',
    environmentAssetId: 'station_env_hue_04_pending',
    sceneRoute: '/student/heritage/HUE-04',
    guideCharacterId: 'GUIDE_STATION_04',
    learningObjectives: ['CONTENT REQUIRED — Chờ tích hợp mục tiêu bài học Giáo dục địa phương Huế.'],
    curriculumReferences: ['GDĐP Thừa Thiên Huế / TP. Huế (Lớp 6–8 · Chờ phê duyệt ánh xạ)'],
    missionIds: [],
    completionCriteria: {
      requiredMissionCount: 5,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-04',
    availabilityStatus: 'CONTENT_PENDING',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-05',
    stationNumber: '05',
    slotNumber: 5,
    stationTitle: 'Trạm khám phá 05 · Đang chờ tích hợp nội dung',
    stationDescription:
      'Điểm khám phá ở vùng đồi thượng nguồn sông Hương xanh mát. Sẵn sàng kết nối không gian 3D độc lập, người kể chuyện địa phương và trò chơi học tập Canvas.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Thượng nguồn sông Hương',
      bankOrTerrain: 'Đồi cao thượng nguồn',
      gisVerified: false,
    },
    mapPosition: { x: -33.5, z: 21.5 },
    locationReference: 'REF-HUE-ZONE-05 (CONTENT_PENDING)',
    environmentAssetId: 'station_env_hue_05_pending',
    sceneRoute: '/student/heritage/HUE-05',
    guideCharacterId: 'GUIDE_STATION_05',
    learningObjectives: ['CONTENT REQUIRED — Chờ tích hợp mục tiêu bài học Giáo dục địa phương Huế.'],
    curriculumReferences: ['GDĐP Thừa Thiên Huế / TP. Huế (Lớp 6–8 · Chờ phê duyệt ánh xạ)'],
    missionIds: [],
    completionCriteria: {
      requiredMissionCount: 5,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-05',
    availabilityStatus: 'CONTENT_PENDING',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-06',
    stationNumber: '06',
    slotNumber: 6,
    stationTitle: 'Trạm khám phá 06 · Đang chờ tích hợp nội dung',
    stationDescription:
      'Điểm khám phá nằm tại khu trung tâm đô thị cổ kính bờ Nam sông Hương, gần nhịp cầu bắc ngang đôi bờ. Sẵn sàng đồng bộ tiến trình học tập 5K và con dấu 06.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Trung tâm bờ Nam sông Hương',
      bankOrTerrain: 'Không gian đô thị ven sông',
      gisVerified: false,
    },
    mapPosition: { x: 5.5, z: 13.8 },
    locationReference: 'REF-HUE-ZONE-06 (CONTENT_PENDING)',
    environmentAssetId: 'station_env_hue_06_pending',
    sceneRoute: '/student/heritage/HUE-06',
    guideCharacterId: 'GUIDE_STATION_06',
    learningObjectives: ['CONTENT REQUIRED — Chờ tích hợp mục tiêu bài học Giáo dục địa phương Huế.'],
    curriculumReferences: ['GDĐP Thừa Thiên Huế / TP. Huế (Lớp 6–8 · Chờ phê duyệt ánh xạ)'],
    missionIds: [],
    completionCriteria: {
      requiredMissionCount: 5,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-06',
    availabilityStatus: 'CONTENT_PENDING',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-07',
    stationNumber: '07',
    slotNumber: 7,
    stationTitle: 'Trạm khám phá 07 · Đang chờ tích hợp nội dung',
    stationDescription:
      'Điểm khám phá tại cửa ngõ Đông Bắc ven hạ lưu sông Hương. Kiến trúc dữ liệu đã kết nối trực tiếp với ô con dấu 07 trong Hộ chiếu Di sản.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Cửa ngõ Đông Bắc sông Hương',
      bankOrTerrain: 'Đồng bằng ven hạ lưu',
      gisVerified: false,
    },
    mapPosition: { x: 16.5, z: -17.5 },
    locationReference: 'REF-HUE-ZONE-07 (CONTENT_PENDING)',
    environmentAssetId: 'station_env_hue_07_pending',
    sceneRoute: '/student/heritage/HUE-07',
    guideCharacterId: 'GUIDE_STATION_07',
    learningObjectives: ['CONTENT REQUIRED — Chờ tích hợp mục tiêu bài học Giáo dục địa phương Huế.'],
    curriculumReferences: ['GDĐP Thừa Thiên Huế / TP. Huế (Lớp 6–8 · Chờ phê duyệt ánh xạ)'],
    missionIds: [],
    completionCriteria: {
      requiredMissionCount: 5,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-07',
    availabilityStatus: 'CONTENT_PENDING',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-08',
    stationNumber: '08',
    slotNumber: 8,
    stationTitle: 'Trạm khám phá 08 · Đang chờ tích hợp nội dung',
    stationDescription:
      'Điểm khám phá hướng về vùng đầm phá và cửa biển phía Đông Huế. Sẵn sàng nạp phân cảnh trải nghiệm và bộ nhiệm vụ 5K cho con dấu thông hành 08.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Vùng đầm phá phía Đông',
      bankOrTerrain: 'Dải đất ven phá',
      gisVerified: false,
    },
    mapPosition: { x: 28.5, z: 4.5 },
    locationReference: 'REF-HUE-ZONE-08 (CONTENT_PENDING)',
    environmentAssetId: 'station_env_hue_08_pending',
    sceneRoute: '/student/heritage/HUE-08',
    guideCharacterId: 'GUIDE_STATION_08',
    learningObjectives: ['CONTENT REQUIRED — Chờ tích hợp mục tiêu bài học Giáo dục địa phương Huế.'],
    curriculumReferences: ['GDĐP Thừa Thiên Huế / TP. Huế (Lớp 6–8 · Chờ phê duyệt ánh xạ)'],
    missionIds: [],
    completionCriteria: {
      requiredMissionCount: 5,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-08',
    availabilityStatus: 'CONTENT_PENDING',
    prerequisiteStationIds: [],
  },
] as const;

export const VALID_HUE_STATION_IDS = new Set<string>(
  HERITAGE_STATION_REGISTRY.map((s) => s.stationId),
);

/**
 * Location-based 3D Guide Character slots (§23) ready for Phase 09+ content packages.
 * Reuses the unified rigged 3D character system; zero invented historical dialogue.
 */
export const STATION_GUIDE_CHARACTER_SLOTS: readonly GuideCharacterSlotSpec[] =
  HERITAGE_STATION_REGISTRY.map((station) => ({
    characterId: station.guideCharacterId,
    roleLabel: `Nhân vật hướng dẫn trạm ${station.stationNumber} (Chờ cấu hình)`,
    modelAssetStatus: 'ASSET_REQUIRED',
    animationProfileId: 'HUMANOID_GUIDE_STANDARD',
    dialogueConfigStatus: 'CONTENT_PENDING',
    associatedStationId: station.stationId,
  }));

export function getHeritageStationById(stationId: string | null | undefined): HeritageStationSpec | null {
  if (!stationId) return null;
  const normalized = stationId.trim().toUpperCase().replace(/^HUE_0([1-8])$/, 'HUE-0$1');
  return HERITAGE_STATION_REGISTRY.find((s) => s.stationId === normalized) ?? null;
}

export function getStationWorldAnchorY(station: HeritageStationSpec): number {
  return Math.max(0.5, sampleHueTerrainHeight(station.mapPosition.x, station.mapPosition.z));
}

/**
 * Resolves the authoritative visual state of a station marker from real progress + passport stamps.
 * Never locks a station behind prior station numbers (Phase 08 §14 non-linear freedom).
 */
export function resolveStationVisualState(params: {
  station: HeritageStationSpec;
  earnedStampIds: readonly string[];
  completedStations: readonly string[];
  inProgressStations: readonly string[];
}): StationVisualState {
  const { station, earnedStampIds, completedStations, inProgressStations } = params;
  if (
    earnedStampIds.includes(station.stampId) ||
    completedStations.includes(station.stationId)
  ) {
    return 'COMPLETED';
  }
  if (inProgressStations.includes(station.stationId)) {
    return 'IN_PROGRESS';
  }
  if (station.availabilityStatus === 'CONTENT_PENDING') {
    return 'CONTENT_PENDING';
  }
  return 'AVAILABLE';
}

/**
 * Verifies non-linear accessibility: any station can be selected regardless of whether
 * earlier numbered stations are completed (Phase 08 §14).
 */
export function isStationSelectableNonLinear(
  station: HeritageStationSpec,
  passportIssued: boolean,
): boolean {
  if (!passportIssued) return false;
  return station.prerequisiteStationIds.length === 0;
}
