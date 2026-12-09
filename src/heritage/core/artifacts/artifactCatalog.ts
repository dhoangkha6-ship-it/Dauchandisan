/**
 * Master Prompt V5.0 — Heritage Artifact Viewer Catalog & Provenance Registry (PART E).
 *
 * Strictly distinguishes:
 * - REAL_3D_SCAN: Digitized 3D scan of a real museum artifact (.glb/.gltf)
 * - RECONSTRUCTED_3D_MODEL: Interactive educational 3D geometry reconstruction (Lathe/carved profile)
 * - HIGH_RES_PHOTO_VIEW: High-resolution photographic plate inspection (zoom/hotspots, non-3D)
 *
 * Never presents a self-constructed 3D model as a real museum 3D scan.
 */

export type ArtifactProvenanceType =
  | 'REAL_3D_SCAN'
  | 'RECONSTRUCTED_3D_MODEL'
  | 'HIGH_RES_PHOTO_VIEW';

export type Artifact3DProfile =
  | 'CUU_DINH_CAULDRON'
  | 'CERAMIC_JAR'
  | 'COURT_DRUM'
  | 'CARVED_RELIEF';

export interface ArtifactHotspotNote {
  id: string;
  label: string;
  description: string;
  /** Normalized 2D photo coordinates (0..100%) */
  photoX: number;
  photoY: number;
}

export interface HeritageArtifactSpec {
  id: string;
  stationId: string;
  missionId?: string;
  name: string;
  era: string;
  material: string;
  provenanceType: ArtifactProvenanceType;
  provenanceLabel: string;
  summary: string;
  features: readonly string[];
  sourceReference: string;
  photoUrl: string;
  supports3DModel: boolean;
  model3DProfile?: Artifact3DProfile;
  hotspots: readonly ArtifactHotspotNote[];
}

export interface Missing3DScanRecord {
  artifactId: string;
  name: string;
  stationId: string;
  status: 'PENDING_VERIFIED_MUSEUM_GLB';
  fallbackMode: 'HIGH_RES_PHOTO_VIEW' | 'RECONSTRUCTED_3D_MODEL';
}

export const HERITAGE_ARTIFACT_CATALOG: readonly HeritageArtifactSpec[] = [
  {
    id: 'ART_CUU_DINH',
    stationId: 'HUE-03',
    missionId: 'H03_M03',
    name: 'Cửu Đỉnh nhà Nguyễn (Mô hình nghiên cứu cấu tạo)',
    era: 'Triều Minh Mạng (1835–1837)',
    material: 'Đồng đúc nguyên khối',
    provenanceType: 'RECONSTRUCTED_3D_MODEL',
    provenanceLabel: 'Mô hình 3D phục dựng hình khối giáo dục (không phải bản quét hiện vật thật)',
    summary:
      'Chín đỉnh đồng đặt trước Thế Tổ Miếu trong Hoàng thành Huế, đúc nổi 162 hình tượng non sông, sản vật, động thực vật Việt Nam.',
    features: [
      'Thân đỉnh bầu tròn đúc nổi các mảng phù điêu biểu trưng địa lí – lịch sử nước Việt.',
      'Hai quai lớn uốn cong cân xứng hai bên miệng đỉnh và ba chân vững chãi.',
      'Di sản Tư liệu Thế giới khu vực châu Á – Thái Bình Dương (UNESCO ghi danh năm 2024).',
    ],
    sourceReference: 'GDĐP Thừa Thiên Huế Lớp 7, tr. 52–54 · Lớp 8, tr. 13–14',
    photoUrl: '/assets/verified/artifact_cuu_dinh_real.jpg',
    supports3DModel: true,
    model3DProfile: 'CUU_DINH_CAULDRON',
    hotspots: [
      {
        id: 'hs_ear',
        label: 'Quai đỉnh uốn cong',
        description: 'Hai quai đúc liền thân thể hiện kỹ thuật đúc đồng thủ công tinh xảo của thợ Huế thế kỷ XIX.',
        photoX: 28,
        photoY: 32,
      },
      {
        id: 'hs_relief',
        label: 'Mảng chạm nổi thân đỉnh',
        description: 'Ghi lại hình ảnh sông núi, tàu thuyền, hoa trái, chim thú — như một bộ “bách khoa toàn thư bằng đồng”.',
        photoX: 52,
        photoY: 50,
      },
      {
        id: 'hs_legs',
        label: 'Ba chân vững chãi',
        description: 'Tạo thế đứng uy nghi trước sân Thế Tổ Miếu, tượng trưng cho sự bền vững của quốc gia.',
        photoX: 50,
        photoY: 78,
      },
    ],
  },
  {
    id: 'ART_TUONG_QUAN_PHU_DIEU',
    stationId: 'HUE-03',
    missionId: 'H03_M03',
    name: 'Phù điêu & Trang trí Khảm sành sứ Cung đình',
    era: 'Triều Nguyễn (thế kỷ XIX – đầu XX)',
    material: 'Vữa vôi, sành sứ ghép màu, đá thanh',
    provenanceType: 'RECONSTRUCTED_3D_MODEL',
    provenanceLabel: 'Mô hình 3D phục dựng minh họa cấu trúc phù điêu (không phải bản quét thật)',
    summary:
      'Nghệ thuật đắp nổi và khảm sành sứ (pháp lam / mảnh sứ) trên bờ nóc, cột trụ và bình phong giúp công trình Huế bền màu trước nắng mưa.',
    features: [
      'Hình tượng Rồng, Phụng, mây lửa và tứ quý (tùng, cúc, trúc, mai) bố cục cân đối.',
      'Kỹ thuật ghép mảnh sành sứ nhiều màu tạo hiệu ứng lấp lánh dưới ánh sáng tự nhiên.',
      'Đòi hỏi tuyệt đối không chạm tay, không cạy gỡ để bảo vệ bề mặt di tích.',
    ],
    sourceReference: 'GDĐP Thừa Thiên Huế Lớp 7, tr. 48–54',
    photoUrl: '/assets/verified/hue_ceramic_mosaic_real.jpg',
    supports3DModel: true,
    model3DProfile: 'CARVED_RELIEF',
    hotspots: [
      {
        id: 'hs_frame',
        label: 'Đường viền ô hộc',
        description: 'Chia bố cục thành từng ô cân xứng đặc trưng của mỹ thuật cung đình Huế.',
        photoX: 30,
        photoY: 36,
      },
      {
        id: 'hs_motif',
        label: 'Hoa văn đắp nổi',
        description: 'Kết hợp hài hòa giữa đề tài linh vật (Rồng, Phụng) và thiên nhiên (hoa sen, hoa cúc).',
        photoX: 58,
        photoY: 54,
      },
    ],
  },
  {
    id: 'ART_TRONG_DAI_NHAC',
    stationId: 'HUE-03',
    missionId: 'H03_M05',
    name: 'Trống Đại cổ & Nhạc cụ Nhã nhạc Cung đình',
    era: 'Di sản Văn hóa Phi vật thể Nhân loại (UNESCO 2003)',
    material: 'Gỗ mít sơn son thếp vàng, da trâu căng mặt trống',
    provenanceType: 'RECONSTRUCTED_3D_MODEL',
    provenanceLabel: 'Mô hình 3D phục dựng minh họa nhạc cụ (chưa tích hợp bản quét 3D thật)',
    summary:
      'Trống cái (Đại cổ) thuộc biên chế dàn Đại nhạc, giữ nhịp uy nghiêm trong các lễ Đại Triều tại sân Điện Thái Hòa.',
    features: [
      'Thân trống ghép tang gỗ sơn đỏ, vẽ mây rồng thếp vàng trang trọng.',
      'Kết hợp cùng kèn bóp, chũm chọe, thanh la tạo âm sắc vang dội ngoài trời.',
      'Phân biệt rõ với dàn Tiểu nhạc dùng đàn tỳ bà, đàn nguyệt, đàn nhị, sáo trúc trong không gian nhỏ.',
    ],
    sourceReference: 'GDĐP Thừa Thiên Huế Lớp 6, tr. 58–61',
    photoUrl: '/assets/heritage/hue_03/dai_noi_topdown.jpg',
    supports3DModel: true,
    model3DProfile: 'COURT_DRUM',
    hotspots: [
      {
        id: 'hs_skin',
        label: 'Mặt trống da căng',
        description: 'Tạo âm trầm vang rộng khắp quảng trường Đại Triều.',
        photoX: 50,
        photoY: 38,
      },
      {
        id: 'hs_body',
        label: 'Tang trống sơn son thếp vàng',
        description: 'Màu đỏ son và viền vàng hài hòa với kiến trúc cung điện Huế.',
        photoX: 50,
        photoY: 66,
      },
    ],
  },
  {
    id: 'ART_SA_HUYNH_JAR',
    stationId: 'HUE-01',
    missionId: 'H01_M02',
    name: 'Mộ chum Gốm văn hóa Sa Huỳnh',
    era: 'Khoảng 2.500–2.000 năm trước',
    material: 'Đất nung pha cát thô, hoa văn thừng & khắc vạch',
    provenanceType: 'RECONSTRUCTED_3D_MODEL',
    provenanceLabel: 'Mô hình 3D phục dựng hình dáng gốm cổ (không phải bản quét thật)',
    summary:
      'Hiện vật tiêu biểu của cư dân cổ vùng đất Thừa Thiên Huế thời sơ sử, phản ánh kỹ thuật bàn xoay và tín ngưỡng mai táng chum gốm.',
    features: [
      'Miệng loe nhẹ, thân hình cầu hoặc trụ thuôn, đáy tròn đặc trưng.',
      'Bề mặt thường có hoa văn in dấu thừng và đường khắc vạch hình học.',
      'Đi kèm đồ tùy táng bằng gốm nhỏ, công cụ sắt hoặc hạt chuỗi.',
    ],
    sourceReference: 'GDĐP Thừa Thiên Huế Lớp 6 (Chủ đề Khảo cổ học)',
    photoUrl: '/assets/heritage/hue_01/artifacts/sa_huynh_jar_burial.jpg',
    supports3DModel: true,
    model3DProfile: 'CERAMIC_JAR',
    hotspots: [
      {
        id: 'hs_rim',
        label: 'Miệng chum loe đều',
        description: 'Cho thấy cư dân cổ đã làm chủ kỹ thuật tạo dáng trên bàn xoay.',
        photoX: 50,
        photoY: 25,
      },
      {
        id: 'hs_pattern',
        label: 'Hoa văn thừng & khắc vạch',
        description: 'Giúp nhà khảo cổ nhận diện niên đại văn hóa Sa Huỳnh.',
        photoX: 52,
        photoY: 56,
      },
    ],
  },
  {
    id: 'ART_PRIMITIVE_STONE_TOOLS',
    stationId: 'HUE-01',
    missionId: 'H01_M01',
    name: 'Bộ công cụ đá mài & mảnh gốm tiền sử',
    era: 'Thời kỳ Tiền – Sơ sử vùng đất Huế',
    material: 'Đá cuội ghè đẽo, đá mài nhẵn lưỡi',
    provenanceType: 'HIGH_RES_PHOTO_VIEW',
    provenanceLabel: 'Chế độ xem ảnh tư liệu độ phân giải cao (chưa có bản quét 3D)',
    summary:
      'Tư liệu ảnh minh họa các công cụ đá rìu có vai, bàn mài và mảnh gốm giúp học sinh nhận diện dấu tích cư dân nguyên thủy.',
    features: [
      'Quan sát kỹ vết ghè đẽo và phần lưỡi mài nhẵn để phân biệt thời kỳ Đá cũ và Đá mới.',
      'Hiển thị ở chế độ xem ảnh tư liệu rõ nét có phóng to (chưa dùng mô hình 3D giả).',
    ],
    sourceReference: 'GDĐP Thừa Thiên Huế Lớp 6',
    photoUrl: '/assets/verified/artifact_stone_tools_real.jpg',
    supports3DModel: false,
    hotspots: [
      {
        id: 'hs_blade',
        label: 'Lưỡi rìu đá mài',
        description: 'Kỹ thuật mài sắc lưỡi giúp tăng năng suất lao động của cư dân thời Đá mới.',
        photoX: 36,
        photoY: 48,
      },
      {
        id: 'hs_sherd',
        label: 'Mảnh gốm hoa văn',
        description: 'Dấu tích của đồ đựng bằng đất nung phục vụ sinh hoạt hàng ngày.',
        photoX: 68,
        photoY: 58,
      },
    ],
  },
  {
    id: 'ART_SA_HUYNH_JAR_REAL',
    stationId: 'HUE-01',
    missionId: 'H01_M02',
    name: 'Mộ chum gốm văn hóa Sa Huỳnh (Bản vẽ nghiên cứu khảo cổ)',
    era: 'Văn hóa Sa Huỳnh (khoảng 2.500–2.000 năm trước)',
    material: 'Đất nung thô pha cát',
    provenanceType: 'HIGH_RES_PHOTO_VIEW',
    provenanceLabel: 'Bản minh họa phục dựng hiện vật theo tư liệu GDĐP (chế độ quan sát độ phân giải cao)',
    summary:
      'Mộ chum đất nung là loại hình táng thức đặc trưng của cư dân văn hóa Sa Huỳnh phân bố tại khu vực duyên hải miền Trung và Huế.',
    features: [
      'Thân chum hình trụ hoặc hình trứng có nắp đậy hình nón cụt.',
      'Phát hiện cùng đồ tùy táng bằng gốm, đá và trang sức.',
    ],
    sourceReference: 'GDĐP Thừa Thiên Huế Lớp 6 · Tư liệu khảo cổ học',
    photoUrl: '/assets/verified/artifact_sa_huynh_jar_real.jpg',
    supports3DModel: false,
    hotspots: [
      { id: 'hs_lid', label: 'Miệng chum loe đều', description: 'Miệng loe tròn tạo dáng trên bàn xoay, thường đi kèm nắp gốm hình nón cụt.', photoX: 48, photoY: 22 },
      { id: 'hs_body', label: 'Thân chum đất nung & hoa văn khắc vạch', description: 'Chế tác thủ công, nung ở nhiệt độ cao, trang trí đường sóng nước và băng hình học.', photoX: 50, photoY: 56 },
    ],
  },
  {
    id: 'ART_PHU_DIEN_TOWER_REAL',
    stationId: 'HUE-01',
    missionId: 'H01_M05',
    name: 'Tháp Chăm Phú Diên (Minh họa kiến trúc phục dựng)',
    era: 'Văn hóa Chăm-pa (thế kỷ VIII)',
    material: 'Gạch nung Chăm cổ',
    provenanceType: 'HIGH_RES_PHOTO_VIEW',
    provenanceLabel: 'Minh họa phục dựng kiến trúc Tháp Chăm Phú Diên (xã Phú Diên, Phú Vang, Huế)',
    summary:
      'Ngôi tháp Chăm cổ phát hiện dưới cồn cát ven biển năm 2001, hiện được bảo tồn trong nhà kính bảo vệ trước tác động gió biển.',
    features: [
      'Kỹ thuật xây gạch mài chập khít đặc trưng của kiến trúc Chăm-pa.',
      'Di tích kiến trúc Chăm sớm có giá trị đặc biệt ở miền Trung.',
    ],
    sourceReference: 'GDĐP Thừa Thiên Huế Lớp 6 · Di sản kiến trúc Chăm',
    photoUrl: '/assets/verified/hue_phu_dien_tower_real.jpg',
    supports3DModel: false,
    hotspots: [
      { id: 'hs_arch', label: 'Vòm cửa gạch cuốn', description: 'Cấu trúc cuốn vòm giật cấp bằng gạch nung đặc trưng Chăm-pa.', photoX: 44, photoY: 58 },
      { id: 'hs_roof', label: 'Tầng mái giật cấp', description: 'Các tầng mái thu nhỏ dần lên đỉnh, xây bằng gạch mài chập khít.', photoX: 50, photoY: 22 },
    ],
  },
  {
    id: 'ART_NGO_MON_REAL',
    stationId: 'HUE-03',
    missionId: 'H03_M01',
    name: 'Ngọ Môn — Hoàng thành Huế (Minh họa kiến trúc chuẩn hóa)',
    era: 'Triều Minh Mạng (xây dựng năm 1833)',
    material: 'Đá thanh, gạch vồ, gỗ lim, ngói hoàng lưu ly & thanh lưu ly',
    provenanceType: 'HIGH_RES_PHOTO_VIEW',
    provenanceLabel: 'Minh họa kiến trúc chuẩn hóa Quần thể Di tích Cố đô Huế',
    summary:
      'Cổng chính phía Nam của Hoàng thành Huế gồm đài thành hình chữ U và lầu Ngũ Phụng phía trên, nơi tổ chức các đại lễ triều Nguyễn.',
    features: [
      'Gồm 5 lối đi (chính giữa dành cho vua, hai lối bên cho quan văn võ, hai lối ngoài cho binh lính).',
      'Lầu Ngũ Phụng có 9 bộ mái lợp ngói lưu ly vàng (giữa) và xanh (hai bên).',
    ],
    sourceReference: 'GDĐP Thừa Thiên Huế Lớp 7 · Di sản Cố đô Huế',
    photoUrl: '/assets/verified/hue_ngo_mon_real.jpg',
    supports3DModel: false,
    hotspots: [
      { id: 'hs_nguphung', label: 'Lầu Ngũ Phụng', description: 'Tầng lầu bằng gỗ với hệ mái lưu ly vàng và xanh uy nghi.', photoX: 50, photoY: 34 },
      { id: 'hs_gate', label: 'Cửa chính giữa', description: 'Lối đi trung tâm bằng đá thanh chỉ dành cho hoàng đế.', photoX: 50, photoY: 56 },
    ],
  },
  {
    id: 'ART_HO_QUYEN_REAL',
    stationId: 'HUE-03',
    missionId: 'H03_M02',
    name: 'Di tích Hổ Quyền (Minh họa kiến trúc phục dựng)',
    era: 'Triều Minh Mạng (xây dựng năm 1830)',
    material: 'Gạch vồ, đá thanh, vữa vôi',
    provenanceType: 'HIGH_RES_PHOTO_VIEW',
    provenanceLabel: 'Minh họa kiến trúc phục dựng di tích Hổ Quyền tại Huế theo tư liệu GDĐP',
    summary:
      'Đấu trường hình vành khăn độc đáo thời Nguyễn, nơi tổ chức các trận đấu giữa voi và hổ nhằm luyện tập tượng binh.',
    features: [
      'Cấu trúc tường vòng hình vành khăn kiên cố với bậc thang lên khán đài.',
      'Di tích kiến trúc quân sự – văn hóa hiếm có tại Đông Nam Á.',
    ],
    sourceReference: 'GDĐP Thừa Thiên Huế Lớp 7 · Quần thể Di tích Cố đô Huế',
    photoUrl: '/assets/verified/hue_ho_quyen_real.jpg',
    supports3DModel: false,
    hotspots: [
      { id: 'hs_stairs', label: 'Bậc thang khán đài', description: 'Lối lên khán đài quan sát của quan lại và hoàng tộc.', photoX: 64, photoY: 66 },
      { id: 'hs_arch_gate', label: 'Cổng vòm chuồng đấu', description: 'Cổng vòm gạch kiên cố dẫn vào sân đấu bên trong.', photoX: 36, photoY: 52 },
    ],
  },
];

/**
 * Honest manifest of artifacts awaiting verified museum 3D scans (.glb).
 */
export const MISSING_3D_SCAN_MANIFEST: readonly Missing3DScanRecord[] = [
  {
    artifactId: 'ART_CUU_DINH',
    name: 'Cửu Đỉnh nhà Nguyễn (bản quét 3D Bảo tàng Cổ vật Cung đình Huế)',
    stationId: 'HUE-03',
    status: 'PENDING_VERIFIED_MUSEUM_GLB',
    fallbackMode: 'RECONSTRUCTED_3D_MODEL',
  },
  {
    artifactId: 'ART_TUONG_QUAN_PHU_DIEU',
    name: 'Tượng Quan văn – Quan võ & Phù điêu khảm sành sứ (bản quét 3D thật)',
    stationId: 'HUE-03',
    status: 'PENDING_VERIFIED_MUSEUM_GLB',
    fallbackMode: 'RECONSTRUCTED_3D_MODEL',
  },
  {
    artifactId: 'ART_PRIMITIVE_STONE_TOOLS',
    name: 'Bộ rìu đá có vai & bàn mài tiền sử',
    stationId: 'HUE-01',
    status: 'PENDING_VERIFIED_MUSEUM_GLB',
    fallbackMode: 'HIGH_RES_PHOTO_VIEW',
  },
  {
    artifactId: 'ART_LANG_SINH_WOODBLOCK',
    name: 'Mộc bản khắc tranh dân gian Làng Sình',
    stationId: 'HUE-05',
    status: 'PENDING_VERIFIED_MUSEUM_GLB',
    fallbackMode: 'HIGH_RES_PHOTO_VIEW',
  },
];

export function getArtifactById(id: string): HeritageArtifactSpec | undefined {
  return HERITAGE_ARTIFACT_CATALOG.find((a) => a.id === id);
}

export function getArtifactsForStation(stationId: string): HeritageArtifactSpec[] {
  return HERITAGE_ARTIFACT_CATALOG.filter((a) => a.stationId === stationId);
}

export type EducationalAssetCategory =
  | 'STONE_TOOL'
  | 'CERAMIC'
  | 'ARCHAEOLOGY'
  | 'COURT_ARCHITECTURE'
  | 'TRADITIONAL_PATTERN'
  | 'MUSICAL_INSTRUMENT'
  | 'NGUYEN_ARTIFACT'
  | 'CRAFT_PRODUCT'
  | 'FOLK_ART'
  | 'HISTORICAL_MAP'
  | 'NATURAL_LANDSCAPE';

export interface EducationalAssetRecord {
  assetId: string;
  name: string;
  category: EducationalAssetCategory;
  imageUrl: string;
  source: string;
  license: string;
  description: string;
  verifiedEra: string | null;
  stationId: string;
  gradeLevels: readonly (6 | 7 | 8)[];
  model3D: { available: boolean; mode: ArtifactProvenanceType; profile?: Artifact3DProfile };
  verificationStatus: 'VERIFIED_CURRICULUM' | 'PENDING_MUSEUM_SCAN';
}

function inferAssetCategory(spec: HeritageArtifactSpec): EducationalAssetCategory {
  if (spec.id.includes('STONE')) return 'STONE_TOOL';
  if (spec.id.includes('JAR') || spec.id.includes('CERAMIC')) return 'CERAMIC';
  if (spec.id.includes('DRUM')) return 'MUSICAL_INSTRUMENT';
  if (spec.id.includes('CUU_DINH')) return 'NGUYEN_ARTIFACT';
  if (spec.id.includes('PHU_DIEU')) return 'TRADITIONAL_PATTERN';
  return 'ARCHAEOLOGY';
}

export const EDUCATIONAL_ASSET_REGISTRY: readonly EducationalAssetRecord[] =
  HERITAGE_ARTIFACT_CATALOG.map((spec) => ({
    assetId: spec.id,
    name: spec.name,
    category: inferAssetCategory(spec),
    imageUrl: spec.photoUrl,
    source: spec.sourceReference,
    license: 'Tư liệu giáo dục địa phương nội bộ — FPT School Huế',
    description: spec.summary,
    verifiedEra: spec.era || null,
    stationId: spec.stationId,
    gradeLevels: spec.stationId === 'HUE-01' || spec.stationId === 'HUE-06'
      ? [6, 7]
      : spec.stationId === 'HUE-08'
        ? [8]
        : [6, 7, 8],
    model3D: {
      available: spec.supports3DModel,
      mode: spec.provenanceType,
      profile: spec.model3DProfile,
    },
    verificationStatus:
      spec.provenanceType === 'REAL_3D_SCAN' ? 'VERIFIED_CURRICULUM' : 'PENDING_MUSEUM_SCAN',
  }));