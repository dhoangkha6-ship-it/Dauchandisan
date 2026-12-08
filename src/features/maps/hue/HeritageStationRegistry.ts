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
    stationTitle: 'Theo dòng lịch sử',
    stationDescription:
      'Khôi phục các trang sử vùng đất Thuận Hóa – Phú Xuân (1306–1788) cùng Người giữ sử liệu qua 5 bàn tư liệu học tập phân hóa Lớp 7 & Lớp 8.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Không gian lưu giữ sử liệu Thuận Hóa – Phú Xuân (cảm hứng Núi Bân)',
      bankOrTerrain: 'Đồi thông mô phỏng sư phạm',
      gisVerified: false,
    },
    mapPosition: { x: -23.5, z: -3.5 },
    locationReference: 'Không gian lưu giữ lịch sử Thuận Hóa – Phú Xuân (mô phỏng sư phạm)',
    environmentAssetId: 'hue02_chronicle_archive_25d',
    sceneRoute: '/student/heritage/HUE-02',
    guideCharacterId: 'NPC_H02_ARCHIVIST',
    learningObjectives: [
      'Xác lập trình tự các mốc lịch sử Thuận Hóa (1306, 1307, 1558, 1601) và Phú Xuân – Tây Sơn (1687, 1744, 1786, 1788).',
      'Kết nối nhân vật lịch sử với sự kiện và phân tích bằng chứng sử liệu có căn cứ.',
      'Khôi phục Trang Sử ký Điện tử gắn mốc – sự kiện – ý nghĩa lịch sử.',
    ],
    curriculumReferences: ['Tài liệu Giáo dục địa phương lớp 7 (tr.6–19) & lớp 8 (tr.6–10)'],
    missionIds: ['H02_M01', 'H02_M02', 'H02_M03', 'H02_M04', 'H02_M05'],
    completionCriteria: {
      requiredMissionCount: 4,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-02',
    availabilityStatus: 'AVAILABLE',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-03',
    stationNumber: '03',
    slotNumber: 3,
    stationTitle: 'Giải mã Hoàng thành',
    stationDescription:
      'Khám phá không gian Đại Nội Huế (Ngọ Môn – Lầu Ngũ Phụng – Hồ Thái Dịch – Điện Thái Hòa) cùng Hướng dẫn viên di sản qua 6 thử thách kiến trúc, hoa văn, hiện vật, triều chính, Nhã nhạc và bảo vệ di sản.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Đại Nội Huế · Trục Ngọ Môn – Điện Thái Hòa',
      bankOrTerrain: 'Bờ Bắc sông Hương · Khu Hoàng thành',
      gisVerified: false,
    },
    mapPosition: { x: -25.0, z: 16.5 },
    locationReference: 'Đại Nội Huế (Ngọ Môn – Lầu Ngũ Phụng · sơ đồ học tập giản lược)',
    environmentAssetId: 'hue03_dai_noi_25d',
    sceneRoute: '/student/heritage/HUE-03',
    guideCharacterId: 'NPC_H03_GUIDE',
    learningObjectives: [
      'Phân biệt 3 vòng thành Kinh thành – Hoàng thành – Tử Cấm Thành và chức năng các công trình tiêu biểu.',
      'Phân loại nhóm hình tượng hoa văn, giám định 5 hiện vật có xuất xứ và nhận diện dàn Đại nhạc – Tiểu nhạc.',
      'Thực hành ứng xử văn minh bảo vệ di sản Cố đô Huế.',
    ],
    curriculumReferences: ['Tài liệu Giáo dục địa phương lớp 6 (tr.58–61), lớp 7 (tr.44–54) & lớp 8 (tr.11–14)'],
    missionIds: ['H03_M01', 'H03_M02', 'H03_M03', 'H03_M04', 'H03_M05', 'H03_M06'],
    completionCriteria: {
      requiredMissionCount: 2,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-03',
    availabilityStatus: 'AVAILABLE',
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
    stationTitle: 'Đôi tay giữ hồn di sản',
    stationDescription:
      'Khám phá làng nghề tranh dân gian Làng Sình, lựa chọn nguyên liệu truyền thống, tự tay trải nghiệm xưởng in – tô màu 4 bước và đề xuất bảo tồn nghề cổ xứ Huế.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Xưởng nghề Làng Sình (xã Phú Mậu, TP. Huế)',
      bankOrTerrain: 'Làng nghề ven sông Hương',
      gisVerified: false,
    },
    mapPosition: { x: -33.5, z: 21.5 },
    locationReference: 'Xưởng tranh dân gian Làng Sình (mô phỏng sư phạm)',
    environmentAssetId: 'hue05_lang_sinh_workshop_25d',
    sceneRoute: '/student/heritage/HUE-05',
    guideCharacterId: 'NPC_H05_ARTISAN',
    learningObjectives: [
      'Khám phá nguồn gốc, vật liệu và quy trình 4 bước tranh dân gian Làng Sình.',
      'Thực hành xưởng in và tô tranh mô phỏng, so sánh với tranh Đông Hồ và đề xuất bảo tồn nghề truyền thống.',
    ],
    curriculumReferences: ['GDĐP Lớp 7 (tr.37–43) · Lớp 6 (tr.45–53) · Lớp 8 (tr.12)'],
    missionIds: ['H05_M01', 'H05_M02', 'H05_M03', 'H05_M04', 'H05_M05'],
    completionCriteria: {
      requiredMissionCount: 5,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-05',
    availabilityStatus: 'AVAILABLE',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-06',
    stationNumber: '06',
    slotNumber: 6,
    stationTitle: 'Thanh âm xứ Huế',
    stationDescription:
      'Khám phá truyện dân gian, ca dao, tiếng Huế, văn học trung đại & 1900–1945, âm nhạc truyền thống – hiện đại và biên tập Thẻ Sứ giả Văn hóa.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Nhà rường văn hóa bờ Nam sông Hương',
      bankOrTerrain: 'Không gian văn hóa ven sông',
      gisVerified: false,
    },
    mapPosition: { x: 5.5, z: 13.8 },
    locationReference: 'Không gian nhà rường văn hóa Huế (mô phỏng sư phạm)',
    environmentAssetId: 'hue06_cultural_nha_ruong_25d',
    sceneRoute: '/student/heritage/HUE-06',
    guideCharacterId: 'NPC_H06_STORYTELLER',
    learningObjectives: [
      'Phân biệt truyện kể dân gian, ca dao, phương ngữ Huế và 8 nhạc cụ truyền thống.',
      'Nhận diện tác giả – tác phẩm văn học và nhạc sĩ tiêu biểu xứ Huế theo từng khối lớp.',
    ],
    curriculumReferences: ['GDĐP Lớp 6 (tr.29–42, 55–61) · Lớp 7 (tr.21–35) · Lớp 8 (tr.25–50)'],
    missionIds: ['H06_M01', 'H06_M02', 'H06_M03', 'H06_M04', 'H06_M05', 'H06_M06'],
    completionCriteria: {
      requiredMissionCount: 5,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-06',
    availabilityStatus: 'AVAILABLE',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-07',
    stationNumber: '07',
    slotNumber: 7,
    stationTitle: 'Huế – Bản hòa ca thiên nhiên',
    stationDescription:
      'Trải nghiệm địa lí, lát cắt địa hình Tây–Đông, khoáng sản Thanh Tân, trạm khí tượng 2004, hành trình giọt nước, bảo tồn Bạch Mã – Tam Giang và kỹ năng ứng phó thiên tai.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Khu bảo tồn thiên nhiên & Trung tâm địa lí thu nhỏ',
      bankOrTerrain: 'Chuyển tiếp núi – đồng bằng – đầm phá',
      gisVerified: false,
    },
    mapPosition: { x: 16.5, z: -17.5 },
    locationReference: 'Không gian khám phá thiên nhiên Huế (mô phỏng sư phạm)',
    environmentAssetId: 'hue07_nature_reserve_25d',
    sceneRoute: '/student/heritage/HUE-07',
    guideCharacterId: 'NPC_H07_NATURALIST',
    learningObjectives: [
      'Xác định vị trí, lát cắt địa hình, khoáng sản và biểu đồ khí hậu Huế (2004).',
      'Hiểu hệ thủy văn Tam Giang – Cầu Hai, bảo vệ đa dạng sinh học và ứng phó thiên tai an toàn.',
    ],
    curriculumReferences: ['GDĐP Lớp 6 (tr.5–13) · Lớp 7 (tr.56–69)'],
    missionIds: ['H07_M01', 'H07_M02', 'H07_M03', 'H07_M04', 'H07_M05', 'H07_M06', 'H07_M07'],
    completionCriteria: {
      requiredMissionCount: 6,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-07',
    availabilityStatus: 'AVAILABLE',
    prerequisiteStationIds: [],
  },
  {
    stationId: 'HUE-08',
    stationNumber: '08',
    slotNumber: 8,
    stationTitle: 'Huế hôm nay – Huế ngày mai',
    stationDescription:
      'Khám phá cộng đồng dân cư, phân tích biểu đồ dân số – lao động, chính sách an sinh xã hội, giáo dục công dân và tự tay quy hoạch mô hình Huế tương lai.',
    geographicPosition: {
      system: 'EDUCATIONAL_STYLIZED_HUE_RELIEF',
      relativeZone: 'Không gian đô thị di sản Huế thu nhỏ',
      bankOrTerrain: 'Đô thị di sản ven sông & đầm phá',
      gisVerified: false,
    },
    mapPosition: { x: 28.5, z: 4.5 },
    locationReference: 'Mô hình đô thị di sản Huế thu nhỏ (mô phỏng sư phạm)',
    environmentAssetId: 'hue08_heritage_city_25d',
    sceneRoute: '/student/heritage/HUE-08',
    guideCharacterId: 'NPC_H08_PLANNER',
    learningObjectives: [
      'Phân tích số liệu dân số (2009–2021), cơ cấu lao động (2015–2021) và chính sách an sinh xã hội.',
      'Quy hoạch cân bằng 4 chỉ số Di sản – Môi trường – Kinh tế – Cộng đồng với ngân sách mô phỏng 100 điểm.',
    ],
    curriculumReferences: ['GDĐP Lớp 6 (tr.46–53) · Lớp 7 (tr.70–76) · Lớp 8 (tr.51–75)'],
    missionIds: ['H08_M01', 'H08_M02', 'H08_M03', 'H08_M04', 'H08_M05', 'H08_M06'],
    completionCriteria: {
      requiredMissionCount: 4,
      requiresAll5KStages: true,
      stampEligibleOnCompletionOnly: true,
    },
    stampId: 'STAMP-HUE-08',
    availabilityStatus: 'AVAILABLE',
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