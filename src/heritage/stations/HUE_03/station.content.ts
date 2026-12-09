import type { Hue03MissionId } from './station.config';
import { HUE03_REFERENCE_ASSETS } from './station.config';

/**
 * Phase 12 — Grounded Seed Learning Content for Station 03 (`HUE-03`: Giải mã Hoàng thành).
 * Strictly follows `12_HUE_03_HOANG_THANH.md` (GDĐP Lớp 6 tr.58–61; Lớp 7 tr.44–54; Lớp 8 tr.11–14).
 * Zero fabricated 360° 3D spins from 2D photos, zero fake audio claimed as real Nhã nhạc, zero keyword auto-grading.
 */

/* ---------------- H03_M01: Kiến trúc sư kinh đô (Lớp 7 tr.44–51) ---------------- */
export const H03_M01_THREE_RINGS = [
  {
    id: 'RING_KINH_THANH',
    ringLevel: 'OUTER' as const,
    label: 'Kinh thành Huế',
    hint: 'Vòng thành ngoài cùng bao quanh toàn bộ kinh đô, có hào nước và hệ thống cổng thành.',
  },
  {
    id: 'RING_HOANG_THANH',
    ringLevel: 'MIDDLE' as const,
    label: 'Hoàng thành Huế',
    hint: 'Vòng thành nằm bên trong Kinh thành, nơi đặt các cơ quan nghi lễ và triều chính (cửa chính phía Nam là Ngọ Môn).',
  },
  {
    id: 'RING_TU_CAM_THANH',
    ringLevel: 'INNER' as const,
    label: 'Tử Cấm Thành',
    hint: 'Vòng thành trong cùng bên trong Hoàng thành, dành riêng cho sinh hoạt của vua và hoàng gia.',
  },
] as const;

export const H03_M01_BUILDING_FUNCTIONS = [
  {
    id: 'BLD_NGO_MON',
    name: 'Ngọ Môn',
    correctFunctionId: 'FN_SOUTH_GATE',
    functionLabel: 'Cửa chính phía Nam của Hoàng thành Huế',
  },
  {
    id: 'BLD_DIEN_THAI_HOA',
    name: 'Điện Thái Hòa',
    correctFunctionId: 'FN_CEREMONY',
    functionLabel: 'Nơi tổ chức các đại lễ, thiết triều và nghi lễ quan trọng của triều đình',
  },
  {
    id: 'BLD_TU_CAM_THANH',
    name: 'Tử Cấm Thành',
    correctFunctionId: 'FN_ROYAL_LIFE',
    functionLabel: 'Không gian sinh hoạt riêng của nhà vua và hoàng gia',
  },
] as const;

/* ---------------- H03_M02: Truy tìm hoa văn (Lớp 7 tr.44–54) ---------------- */
export type MotifCategory = 'ANIMAL_ART' | 'PLANT' | 'HUMAN';
export type MotifAssetGroup = 'HOANG_THANH_NGO_MON' | 'LANG_TAM_NGUYEN';

export interface ObservationHotspot {
  readonly id: string;
  readonly hotspotId: string;
  readonly assetId: string;
  readonly assetGroup: MotifAssetGroup;
  readonly assetStatus: 'VERIFIED_REFERENCE' | 'PENDING_VERIFIED_PHOTO';
  readonly normalizedX: number;
  readonly normalizedY: number;
  readonly zoomTarget: number;
  readonly title: string;
  readonly locationLabel: string;
  readonly description: string;
  readonly observationQuestion: string;
  readonly correctCategory: MotifCategory;
  readonly sourceNote: string;
}

export const H03_M02_MOTIF_CATEGORIES: readonly { id: MotifCategory; label: string }[] = [
  { id: 'ANIMAL_ART', label: 'Hình tượng động vật (hình tượng nghệ thuật)' },
  { id: 'PLANT', label: 'Hình tượng thực vật (hoa, lá, quả)' },
  { id: 'HUMAN', label: 'Hình tượng con người' },
];

export const H03_M02_MOTIF_HOTSPOTS: readonly ObservationHotspot[] = [
  {
    id: 'MOTIF_DRAGON',
    hotspotId: 'H03_M02_HS_DRAGON',
    assetId: 'NGO_MON_ROOF_RIDGE',
    assetGroup: 'HOANG_THANH_NGO_MON',
    assetStatus: 'VERIFIED_REFERENCE',
    normalizedX: 0.5,
    normalizedY: 0.25,
    zoomTarget: 2.1,
    title: 'Chi tiết hình tượng Rồng',
    locationLabel: 'Bờ nóc mái Lầu Ngũ Phụng · Hoàng thành Huế',
    description:
      'Xuất hiện phổ biến trên bờ nóc mái ngói, trang trí kiến trúc cung đình tượng trưng cho uy quyền vương triều.',
    observationQuestion: 'Quan sát phần bờ nóc mái ngói trung tâm: hình tượng Rồng thuộc nhóm đề tài nào?',
    correctCategory: 'ANIMAL_ART',
    sourceNote: 'Tư liệu mỹ thuật cung đình Huế · GDĐP L7 tr.44–54 (phân loại hình tượng, không gộp chất liệu)',
  },
  {
    id: 'MOTIF_PHOENIX',
    hotspotId: 'H03_M02_HS_PHOENIX',
    assetId: 'NGO_MON_WING_ROOF',
    assetGroup: 'HOANG_THANH_NGO_MON',
    assetStatus: 'VERIFIED_REFERENCE',
    normalizedX: 0.7,
    normalizedY: 0.37,
    zoomTarget: 2.1,
    title: 'Chi tiết hình tượng Phụng (Phượng)',
    locationLabel: 'Đầu đao & mái cánh Lầu Ngũ Phụng · Hoàng thành Huế',
    description:
      'Đường nét uốn lượn mềm mại, thường đi cặp trong trang trí kiến trúc và đồ ngự dụng cung đình.',
    observationQuestion: 'Quan sát phần góc mái uốn cong: hình tượng Phụng thuộc nhóm đề tài nào?',
    correctCategory: 'ANIMAL_ART',
    sourceNote: 'Tư liệu mỹ thuật cung đình Huế · GDĐP L7 tr.44–54',
  },
  {
    id: 'MOTIF_BOTANICAL',
    hotspotId: 'H03_M02_HS_BOTANICAL',
    assetId: 'NGO_MON_ARCH_RELIEF',
    assetGroup: 'HOANG_THANH_NGO_MON',
    assetStatus: 'VERIFIED_REFERENCE',
    normalizedX: 0.33,
    normalizedY: 0.57,
    zoomTarget: 2.2,
    title: 'Hoa văn Hoa – Lá – Quả',
    locationLabel: 'Ô hộc & trang trí vòm cổng · Hoàng thành Huế',
    description:
      'Các mảng chạm khắc, đắp nổi hoa sen, hoa cúc, dây lá và quả lành cầu chúc cát tường.',
    observationQuestion: 'Quan sát các mảng hoa văn dây lá trên ô hộc: họa tiết này thuộc nhóm hình tượng nào?',
    correctCategory: 'PLANT',
    sourceNote: 'Tư liệu mỹ thuật cung đình Huế · GDĐP L7 tr.44–54',
  },
  {
    id: 'MOTIF_MANDARIN',
    hotspotId: 'H03_M02_HS_MANDARIN',
    assetId: 'LANG_TAM_BAI_DINH_STATUE',
    assetGroup: 'LANG_TAM_NGUYEN',
    assetStatus: 'PENDING_VERIFIED_PHOTO',
    normalizedX: 0.5,
    normalizedY: 0.52,
    zoomTarget: 1.8,
    title: 'Tượng Quan văn – Quan võ',
    locationLabel: 'Sân bái đình · Khu vực Lăng tẩm triều Nguyễn (tách riêng khỏi Ngọ Môn)',
    description:
      'Tác phẩm điêu khắc thể hiện dáng đứng nghiêm trang và phẩm phục của các vị quan triều Nguyễn, đặt tại sân bái đình các lăng vua Nguyễn.',
    observationQuestion: 'Quan sát hồ sơ điêu khắc tượng đá chầu tại lăng tẩm: tác phẩm thuộc nhóm hình tượng nào?',
    correctCategory: 'HUMAN',
    sourceNote: 'Xuất xứ khu vực lăng tẩm triều Nguyễn (không gắn sai lên kiến trúc Ngọ Môn) · GDĐP L7 tr.52–54',
  },
];

/* ---------------- H03_M03: Giám định hiện vật (Lớp 7 tr.52–54; Lớp 8 tr.13–14) ---------------- */
export interface ArtifactInspectionCard {
  id: string;
  name: string;
  provenanceNote: string;
  referenceImageUrl: string;
  referenceCaption: string;
  questionPrompt: string;
  options: readonly { id: string; label: string; isCorrect: boolean }[];
  sourceNote: string;
}

export const H03_M03_ARTIFACTS: readonly ArtifactInspectionCard[] = [
  {
    id: 'ART_MANDARIN_STATUE',
    name: 'Tượng quan chầu tại khu vực lăng tẩm',
    provenanceNote: 'Xuất xứ: Sân bái đình các lăng vua Nguyễn (lưu ý: không phải vị trí nguyên gốc trong Hoàng thành).',
    referenceImageUrl: HUE03_REFERENCE_ASSETS.daiNoiOverview,
    referenceCaption: 'Ảnh tư liệu tham chiếu quần thể di tích Cố đô Huế · Đang chờ bổ sung ảnh cận cảnh & mô hình 3D chuẩn hóa',
    questionPrompt: 'Nhận diện chất liệu và nhóm hình tượng chính của tượng quan tại lăng:',
    options: [
      { id: 'A', label: 'Chất liệu đá · Hình tượng con người', isCorrect: true },
      { id: 'B', label: 'Chất liệu đồng · Hình tượng thực vật', isCorrect: false },
      { id: 'C', label: 'Chất liệu sành sứ · Hình tượng động vật', isCorrect: false },
    ],
    sourceNote: 'GDĐP L7 tr.52–54',
  },
  {
    id: 'ART_BAT_BUU',
    name: 'Phù điêu Bát Bửu (tại lăng Thiệu Trị)',
    provenanceNote: 'Xuất xứ: Khu vực lăng Thiệu Trị (ghi rõ xuất xứ lăng tẩm, không đặt nhầm tại Ngọ Môn).',
    referenceImageUrl: HUE03_REFERENCE_ASSETS.ngoMonKyDai,
    referenceCaption: 'Ảnh tư liệu tham chiếu kiến trúc triều Nguyễn · Đang chờ bổ sung ảnh cận cảnh & mô hình 3D chuẩn hóa',
    questionPrompt: 'Theo tài liệu học tập GDĐP lớp 7, chất liệu của phù điêu Bát Bửu tại lăng Thiệu Trị là gì?',
    options: [
      { id: 'A', label: 'Chất liệu gỗ chạm khắc tinh xảo', isCorrect: true },
      { id: 'B', label: 'Chất liệu thủy tinh màu', isCorrect: false },
      { id: 'C', label: 'Chất liệu đất nung Chăm-pa', isCorrect: false },
    ],
    sourceNote: 'GDĐP L7 tr.52–54',
  },
  {
    id: 'ART_CUU_DINH',
    name: 'Cửu Đỉnh (đặt trước sân Thế Miếu trong Hoàng thành)',
    provenanceNote: 'Xuất xứ: Đúc dưới thời vua Minh Mạng, đặt tại sân Thế Miếu trong Đại Nội Huế.',
    referenceImageUrl: HUE03_REFERENCE_ASSETS.daiNoiTopdown,
    referenceCaption: 'Ảnh tư liệu không gian Đại Nội Huế · Đang chờ bổ sung ảnh cận cảnh Cửu Đỉnh & mô hình 3D chuẩn hóa',
    questionPrompt: 'Cửu Đỉnh được đúc bằng chất liệu chủ đạo nào?',
    options: [
      { id: 'A', label: 'Chất liệu đồng', isCorrect: true },
      { id: 'B', label: 'Chất liệu gỗ sơn son', isCorrect: false },
      { id: 'C', label: 'Chất liệu đá vôi', isCorrect: false },
    ],
    sourceNote: 'GDĐP L7 tr.52–54; L8 tr.13–14',
  },
  {
    id: 'ART_KHAM_SANH_SU',
    name: 'Mảng trang trí khảm mảnh (nghệ thuật khảm sành sứ Huế)',
    provenanceNote: 'Xuất xứ: Nghệ thuật trang trí kiến trúc đặc trưng thời Nguyễn tại Huế.',
    referenceImageUrl: HUE03_REFERENCE_ASSETS.kinhThanhAerial,
    referenceCaption: 'Ảnh tư liệu quần thể kiến trúc Cố đô Huế · Đang chờ bổ sung ảnh cận cảnh mảng khảm & mô hình 3D chuẩn hóa',
    questionPrompt: 'Chất liệu đặc trưng tạo nên vẻ rực rỡ bền màu của nghệ thuật trang trí khảm này là gì?',
    options: [
      { id: 'A', label: 'Sành sứ (khảm mảnh sành sứ)', isCorrect: true },
      { id: 'B', label: 'Gỗ lim mộc', isCorrect: false },
      { id: 'C', label: 'Đá cuội tự nhiên', isCorrect: false },
    ],
    sourceNote: 'GDĐP L7 tr.52–54',
  },
  {
    id: 'ART_QUA_NA',
    name: 'Phù điêu hình quả na',
    provenanceNote: 'Xuất xứ: Đề tài trang trí mỹ thuật truyền thống (nhận diện nhóm hình tượng thực vật).',
    referenceImageUrl: HUE03_REFERENCE_ASSETS.daiNoiOverview,
    referenceCaption: 'Ảnh tư liệu tham chiếu di sản Huế · Đang chờ bổ sung ảnh cận cảnh phù điêu & mô hình 3D chuẩn hóa',
    questionPrompt: 'Phù điêu hình quả na thuộc nhóm đề tài hình tượng nào?',
    options: [
      { id: 'A', label: 'Nhóm hình tượng thực vật (hoa, lá, quả)', isCorrect: true },
      { id: 'B', label: 'Nhóm hình tượng con người', isCorrect: false },
      { id: 'C', label: 'Nhóm hình tượng kiến trúc thành quách', isCorrect: false },
    ],
    sourceNote: 'GDĐP L7 tr.52–54',
  },
];

/* ---------------- H03_M04: Sắp xếp bộ máy triều đình (Lớp 8 tr.11–13) ---------------- */
export const H03_M04_COURT_ORGANS = [
  {
    id: 'ORG_VUA',
    name: 'Vua',
    correctRoleId: 'ROLE_SUPREME',
    roleLabel: 'Nắm quyền lực tối cao của triều đình',
  },
  {
    id: 'ORG_LUC_BO',
    name: 'Lục bộ',
    correctRoleId: 'ROLE_ADMIN',
    roleLabel: 'Đảm nhiệm quản lý các mặt công việc nhà nước',
  },
  {
    id: 'ORG_QUOC_SU_QUAN',
    name: 'Quốc sử quán',
    correctRoleId: 'ROLE_HISTORY',
    roleLabel: 'Cơ quan sưu tầm tư liệu và biên chép lịch sử quốc gia',
  },
  {
    id: 'ORG_QUOC_TU_GIAM',
    name: 'Quốc Tử Giám',
    correctRoleId: 'ROLE_EDUCATION',
    roleLabel: 'Cơ quan đảm nhiệm giáo dục và đào tạo nhân tài',
  },
] as const;

export const H03_M04_TIMELINE_MILESTONES = [
  {
    id: 'T_1802',
    year: '1802',
    correctEventId: 'EV_1802',
    eventLabel: 'Nguyễn Ánh lên ngôi (vua Gia Long), thành lập triều Nguyễn',
  },
  {
    id: 'T_1805',
    year: '1805',
    correctEventId: 'EV_1805',
    eventLabel: 'Khởi công xây dựng Kinh thành Huế',
  },
  {
    id: 'T_1832',
    year: '1832',
    correctEventId: 'EV_1832',
    eventLabel: 'Mốc hoàn tất công trình Kinh thành theo tài liệu (cần đối chiếu phạm vi chính xác, không suy rộng toàn bộ Đại Nội)',
  },
] as const;

/* ---------------- H03_M05: Người nhạc công cung đình (Lớp 6 tr.58–61) ---------------- */
export type NhaNhacEnsemble = 'DAI_NHAC' | 'TIEU_NHAC';

export const H03_M05_INSTRUMENTS: readonly {
  id: string;
  name: string;
  ensemble: NhaNhacEnsemble;
  brief: string;
}[] = [
  { id: 'INS_TRONG_DAI', name: 'Trống đại', ensemble: 'DAI_NHAC', brief: 'Trống cỡ lớn tạo âm vang hùng tráng' },
  { id: 'INS_TRONG_CHIEN', name: 'Trống chiến', ensemble: 'DAI_NHAC', brief: 'Bộ gõ tiết tấu mạnh mẽ trong nghi lễ lớn' },
  { id: 'INS_NAO_BAT', name: 'Não bạt', ensemble: 'DAI_NHAC', brief: 'Nhạc cụ bằng đồng tạo âm sắc vang dội' },
  { id: 'INS_KEN_BAU', name: 'Kèn bầu', ensemble: 'DAI_NHAC', brief: 'Nhạc cụ hơi chủ lực của dàn Đại nhạc' },
  { id: 'INS_DAN_TAM', name: 'Đàn tam', ensemble: 'TIEU_NHAC', brief: 'Nhạc cụ dây gảy 3 dây âm sắc tinh tế' },
  { id: 'INS_DAN_TI_BA', name: 'Đàn tì bà', ensemble: 'TIEU_NHAC', brief: 'Nhạc cụ dây gảy dáng quả lê, thanh tao' },
  { id: 'INS_DAN_NGUYET', name: 'Đàn nguyệt', ensemble: 'TIEU_NHAC', brief: 'Nhạc cụ dây thùng tròn, âm thanh ấm áp' },
  { id: 'INS_SAO', name: 'Sáo', ensemble: 'TIEU_NHAC', brief: 'Nhạc cụ hơi bằng trúc, giai điệu dịu nhẹ' },
];

export const H03_M05_DISTINCTION_QUESTIONS = [
  {
    id: 'Q_VOLUME',
    prompt: 'Câu 1: Điểm khác biệt dễ nhận biết nhất về âm lượng giữa Đại nhạc và Tiểu nhạc là gì?',
    options: [
      { id: 'A', label: 'Đại nhạc có âm lượng lớn, hùng tráng; Tiểu nhạc có âm lượng nhỏ, thanh nhã hơn.', isCorrect: true },
      { id: 'B', label: 'Tiểu nhạc luôn vang và ồn hơn Đại nhạc.', isCorrect: false },
    ],
  },
  {
    id: 'Q_CONTEXT',
    prompt: 'Câu 2: Nhã nhạc cung đình Huế gắn liền với không gian sinh hoạt nào?',
    options: [
      { id: 'A', label: 'Gắn liền với các nghi lễ trang trọng của triều đình cung đình Huế.', isCorrect: true },
      { id: 'B', label: 'Chỉ dùng để cổ vũ hội đua thuyền dân gian ngoài chợ.', isCorrect: false },
    ],
  },
] as const;

/* ---------------- H03_M06: Bảo vệ di sản (Lớp 6, 7, 8) ---------------- */
export const H03_M06_CONSERVATION_SCENARIOS = [
  {
    id: 'SCEN_CARVE',
    npcTitle: 'Bạn học cùng đoàn tham quan',
    situation: 'Một bạn lấy chìa khóa định khắc tên lên bức tường gạch cổ gần lối vào để "làm kỷ niệm". Em sẽ làm gì?',
    options: [
      {
        id: 'GOOD',
        label: 'Nhẹ nhàng khuyên bạn dừng lại, giải thích khắc lên tường sẽ làm tổn hại di tích lịch sử không thể phục hồi.',
        isGood: true,
        consequence: 'Bạn học hiểu ra, cất chìa khóa đi và chọn chụp ảnh kỷ niệm tại góc được phép.',
      },
      {
        id: 'BAD',
        label: 'Im lặng đứng canh giúp bạn khắc nhanh rồi đi tiếp.',
        isGood: false,
        consequence: 'Hành động này gây hư hại trực tiếp cho di sản quý giá của dân tộc. Hãy chọn cách ứng xử bảo vệ di tích nhé!',
      },
    ],
  },
  {
    id: 'SCEN_TRASH',
    npcTitle: 'Khu vực sân tham quan Đại Nội',
    situation: 'Em nhìn thấy một chai nhựa ai đó bỏ quên bên cạnh bồn cây dọc lối đi. Em xử lý thế nào?',
    options: [
      {
        id: 'GOOD',
        label: 'Nhặt chai nhựa bỏ vào thùng rác phân loại đúng nơi quy định để giữ cảnh quan sạch đẹp.',
        isGood: true,
        consequence: 'Sân di tích sạch đẹp hơn và nhiều bạn tham quan khác cũng noi theo giữ gìn vệ sinh chung.',
      },
      {
        id: 'BAD',
        label: 'Đá chai nhựa vào bụi cây cho khuất tầm mắt.',
        isGood: false,
        consequence: 'Rác thải nhựa trong khuôn viên di sản làm mất mỹ quan và ô nhiễm môi trường. Hãy bỏ rác đúng nơi quy định!',
      },
    ],
  },
  {
    id: 'SCEN_ARTIFACT',
    npcTitle: 'Quản lý hiện vật tại nhà trưng bày',
    situation: 'Trước một hiện vật cổ có biển "Không chạm vào hiện vật", em muốn xem kỹ hoa văn hơn. Em nên làm gì?',
    options: [
      {
        id: 'GOOD',
        label: 'Đứng đúng khoảng cách cho phép, quan sát kỹ bằng mắt thường và đọc bảng chú thích tư liệu.',
        isGood: true,
        consequence: 'Quản lý hiện vật mỉm cười khen ngợi ý thức tôn trọng nguyên tắc bảo quản hiện vật cổ.',
      },
      {
        id: 'BAD',
        label: 'Vươn tay qua dây chắn để sờ thử chất liệu hiện vật cho rõ.',
        isGood: false,
        consequence: 'Mồ hôi và tác động vật lý dễ làm ăn mòn, hư hại bề mặt hiện vật cổ. Luôn giữ khoảng cách an toàn!',
      },
    ],
  },
  {
    id: 'SCEN_UNVERIFIED',
    npcTitle: 'Người giữ thư tịch',
    situation: 'Em đọc được trên mạng xã hội một câu chuyện giật gân về Hoàng thành nhưng không rõ nguồn gốc. Em nên làm gì?',
    options: [
      {
        id: 'GOOD',
        label: 'Hỏi Hướng dẫn viên di sản hoặc đối chiếu với sách Giáo dục địa phương và nguồn tư liệu tin cậy trước khi chia sẻ.',
        isGood: true,
        consequence: 'Em đã kiểm chứng được thông tin chính xác và trở thành người lan tỏa tri thức lịch sử có trách nhiệm.',
      },
      {
        id: 'BAD',
        label: 'Chia sẻ ngay lên mạng vì thấy câu chuyện hấp dẫn.',
        isGood: false,
        consequence: 'Thông tin chưa kiểm chứng dễ gây hiểu sai về lịch sử Cố đô. Hãy luôn đối chiếu nguồn đáng tin cậy!',
      },
    ],
  },
] as const;

export const HUE03_DAU_HINTS: Record<
  Hue03MissionId,
  { HINT_L1: string; HINT_L2: string; HINT_L3: string; HINT_L4: string }
> = {
  H03_M01: {
    HINT_L1: 'Hãy nhớ cấu trúc 3 vòng thành lồng nhau của Cố đô Huế từ ngoài vào trong nhé!',
    HINT_L2: 'Vòng ngoài cùng là Kinh thành, ở giữa là Hoàng thành, trong cùng là Tử Cấm Thành.',
    HINT_L3: 'Ngọ Môn là cửa chính phía Nam của Hoàng thành; Điện Thái Hòa dành cho nghi lễ triều đình.',
    HINT_L4: 'Đặt đúng 3 vòng (Ngoài: Kinh thành → Giữa: Hoàng thành → Trong: Tử Cấm Thành) và ghép đủ 3 chức năng.',
  },
  H03_M02: {
    HINT_L1: 'Mở đủ cả 4 ô hoa văn rồi phân biệt: Động vật (hình tượng nghệ thuật), Thực vật hay Con người.',
    HINT_L2: 'Rồng và Phụng thuộc hình tượng động vật; Hoa–lá–quả là thực vật; Tượng quan là con người.',
    HINT_L3: 'Chú ý phân loại theo hình tượng chứ không gộp chung chất liệu nhé!',
    HINT_L4: 'Rồng & Phụng → Động vật; Hoa/lá/quả → Thực vật; Tượng quan văn/võ → Con người.',
  },
  H03_M03: {
    HINT_L1: 'Đọc kỹ nhãn xuất xứ trên từng thẻ giám định hiện vật trước khi chọn đáp án.',
    HINT_L2: 'Tượng quan tại lăng bằng đá; Cửu Đỉnh đúc bằng đồng; trang trí khảm dùng mảnh sành sứ.',
    HINT_L3: 'Phù điêu Bát Bửu (theo seed L7) bằng gỗ; phù điêu quả na thuộc nhóm hình tượng thực vật.',
    HINT_L4: 'Hoàn tất đủ 5 thẻ giám định để lưu trọn vẹn hồ sơ vào Sổ tay khám phá Trạm 03.',
  },
  H03_M04: {
    HINT_L1: 'Phân biệt chức năng của 4 cơ quan triều Nguyễn và 3 mốc năm 1802, 1805, 1832.',
    HINT_L2: 'Vua nắm quyền tối cao; Lục bộ quản lý nhà nước; Quốc sử quán biên chép sử; Quốc Tử Giám giáo dục.',
    HINT_L3: '1802 Gia Long lập triều Nguyễn; 1805 khởi công Kinh thành; 1832 mốc hoàn tất theo tài liệu.',
    HINT_L4: 'Ghép đủ 4 cơ quan triều đình và 3 mốc năm lịch sử để hoàn thành H03_M04.',
  },
  H03_M05: {
    HINT_L1: 'Phân biệt 2 dàn nhạc cung đình: Đại nhạc (âm lượng lớn, trống/não bạt/kèn bầu) và Tiểu nhạc (đàn dây & sáo).',
    HINT_L2: 'Đại nhạc: Trống đại, Trống chiến, Não bạt, Kèn bầu. Tiểu nhạc: Đàn tam, Đàn tì bà, Đàn nguyệt, Sáo.',
    HINT_L3: 'Đừng quên trả lời thêm 2 câu phân biệt bên dưới bảng nhạc cụ nhé!',
    HINT_L4: 'Xếp đúng 8 nhạc cụ vào 2 nhóm Đại nhạc / Tiểu nhạc và chọn đúng 2 câu phân biệt.',
  },
  H03_M06: {
    HINT_L1: 'Đặt mình vào vai người gìn giữ Cố đô trong 4 tình huống thực tế cùng các NPC nhé!',
    HINT_L2: 'Luôn ưu tiên: không khắc tên, bỏ rác đúng nơi, không chạm hiện vật cấm, và kiểm chứng thông tin.',
    HINT_L3: 'Nếu em đang ở tuyến Lớp 7 hoặc Lớp 8, hãy viết thêm 1 câu cam kết bảo vệ di sản của riêng mình.',
    HINT_L4: 'Chọn đủ 4 ứng xử đúng (và ghi câu cam kết nếu ở Lớp 7–8) để hoàn tất nhiệm vụ H03_M06.',
  },
};