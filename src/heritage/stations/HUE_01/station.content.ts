import type { HintLevel, KnowledgeResourceRecord } from '../../shared/types/heritageGameplay.types';
import type { Hue01MissionId } from './station.config';

/**
 * Phase 10 §06, §15–§19 & §23–§24: Grounded Educational Knowledge Content for Station 01.
 *
 * STRICT SOURCE GROUNDING LOCK:
 * - Grounded exclusively in Tài liệu Giáo dục địa phương lớp 6 (printed book pages 15–27).
 * - Clearly separates documentary knowledge from simulated educational excavation/restoration.
 * - Never fabricates unverified single dates, historical quotes, or GIS coordinates.
 * - Explicitly distinguishes Tháp Phú Diên (main representative scene) from Liễu Cốc, Thành Lồi,
 *   and Vân Trạch Hòa (presented via documentary album — never placed physically side by side).
 */

export const HUE01_KNOWLEDGE_RESOURCES: readonly KnowledgeResourceRecord[] = [
  {
    resourceId: 'RES-HUE01-M01',
    documentTitle: 'Dấu tích cư dân cổ trên vùng đất Huế',
    gradeLevel: 'GRADE_6',
    topic: 'Công cụ đá và vật dụng sinh hoạt thời nguyên thủy (Rìu đá, Bôn đá, Cuốc đá, Đồ gốm)',
    sourceReference: 'Tài liệu Giáo dục địa phương lớp 6',
    pageReference: 'Trang 15–17 (số trang in trên sách)',
    approvedContent:
      'Trên vùng đất Huế đã phát hiện nhiều dấu tích của cư dân cổ với các công cụ lao động bằng đá như rìu đá, bôn đá, cuốc đá cùng đồ gốm dùng trong sinh hoạt hằng ngày. Các hiện vật này là minh chứng giúp tìm hiểu đời sống lao động và sinh hoạt của cộng đồng cư dân đầu tiên.',
    associatedStations: ['HUE-01'],
    associatedMissions: ['H01_M01', 'H01_M02', 'H01_M04'],
    verificationStatus: 'APPROVED',
  },
  {
    resourceId: 'RES-HUE01-M02',
    documentTitle: 'Phân biệt các nhóm hiện vật khảo cổ tiêu biểu tại Huế',
    gradeLevel: 'GRADE_6',
    topic: 'Phân loại theo xuất xứ và ngữ cảnh: Nguyên thủy, Sa Huỳnh, Chăm-pa',
    sourceReference: 'Tài liệu Giáo dục địa phương lớp 6',
    pageReference: 'Trang 15–21 và 24–26 (số trang in trên sách)',
    approvedContent:
      'Trong khảo cổ học, không phân loại hiện vật chỉ dựa vào chất liệu đá, sắt hay gạch mà cần căn cứ vào đặc điểm tạo hình, nơi phát hiện và ngữ cảnh văn hóa. Nhóm thời nguyên thủy tiêu biểu có rìu đá mài, bôn đá; nhóm văn hóa Sa Huỳnh có mộ chum và lưỡi liềm sắt tại di chỉ Cồn Ràng; nhóm văn hóa Chăm-pa có bệ thờ Vân Trạch Hòa và gạch trang trí hình đầu thủy quái Ma-ka-ra.',
    associatedStations: ['HUE-01'],
    associatedMissions: ['H01_M02'],
    verificationStatus: 'APPROVED',
  },
  {
    resourceId: 'RES-HUE01-M03',
    documentTitle: 'Văn hóa Sa Huỳnh và hình thức mai táng bằng mộ chum',
    gradeLevel: 'GRADE_6',
    topic: 'Di chỉ Cồn Ràng, Cửa Thiềng, mộ chum và đồ tùy táng Sa Huỳnh',
    sourceReference: 'Tài liệu Giáo dục địa phương lớp 6',
    pageReference: 'Trang 18–21 (số trang in trên sách)',
    approvedContent:
      'Các di chỉ Cồn Ràng và Cửa Thiềng tại Huế là những địa điểm tiêu biểu phát hiện mộ chum gắn với văn hóa Sa Huỳnh thời đại kim khí. Bên cạnh chum gốm mai táng, các đồ tùy táng đi kèm phản ánh đời sống vật chất, nghề thủ công, kỹ thuật chế tác và quan niệm tinh thần của cư dân cổ. Hoạt động ghép mảnh tại Trạm 01 là mô phỏng phục dựng phục vụ học tập.',
    associatedStations: ['HUE-01'],
    associatedMissions: ['H01_M03', 'H01_M04'],
    verificationStatus: 'APPROVED',
  },
  {
    resourceId: 'RES-HUE01-M04',
    documentTitle: 'Tiến trình tương đối và sự giao thoa văn hóa vùng đất Huế cổ',
    gradeLevel: 'GRADE_6',
    topic: 'Dòng thời gian tương đối: Nguyên thủy → Văn hóa Sa Huỳnh → Lâm Ấp & Chăm-pa',
    sourceReference: 'Tài liệu Giáo dục địa phương lớp 6',
    pageReference: 'Trang 15–27 (số trang in trên sách)',
    approvedContent:
      'Lịch sử vùng đất Huế cổ trải qua các lớp dấu tích có sự kế thừa và giao thoa: từ dấu tích cư dân nguyên thủy với công cụ đá (khoảng 3.500–5.000 năm trước theo học liệu), đến văn hóa Sa Huỳnh thời đại kim khí với mộ chum, và tiếp nối tới Lâm Ấp cùng các dấu tích kiến trúc, điêu khắc văn hóa Chăm-pa. Không gán một niên đại duy nhất cho mọi hiện vật.',
    associatedStations: ['HUE-01'],
    associatedMissions: ['H01_M04'],
    verificationStatus: 'APPROVED',
  },
  {
    resourceId: 'RES-HUE01-M05',
    documentTitle: 'Dấu tích kiến trúc và điêu khắc Chăm-pa tại Huế',
    gradeLevel: 'GRADE_6',
    topic: 'Tháp Phú Diên, Tháp đôi Liễu Cốc, Thành Lồi và Bệ thờ Vân Trạch Hòa',
    sourceReference: 'Tài liệu Giáo dục địa phương lớp 6 (có thể mở rộng Lớp 7)',
    pageReference: 'Trang 23–27 (số trang in trên sách)',
    approvedContent:
      'Tại Huế còn lưu giữ nhiều dấu tích văn hóa Chăm-pa phân bố ở các địa điểm khác nhau: Tháp Phú Diên có kiến trúc gạch với mặt bằng hình chữ nhật; Tháp đôi Liễu Cốc gồm hai tháp nằm gần nhau; Thành Lồi là dấu tích công trình quân sự cổ; Bệ thờ Vân Trạch Hòa là hiện vật bằng đá mang họa tiết liên quan đến Hin-đu giáo. Bảo vệ di tích là trách nhiệm chung của mỗi học sinh.',
    associatedStations: ['HUE-01'],
    associatedMissions: ['H01_M05'],
    verificationStatus: 'APPROVED',
  },
];

// ============================================================================
// H01_M01 — KHAI QUẬT BÍ MẬT (Vệt chổi dưới lòng đất · GDĐP 6 tr. 15–17)
// ============================================================================
export type ArtifactFunctionCategory = 'CONG_CU_LAO_DONG' | 'VAT_DUNG_SINH_HOAT';

export interface ExcavationArtifactSpec {
  id: 'riu_da' | 'bon_da' | 'cuoc_da' | 'do_gom';
  name: string;
  material: string;
  visualClue: string;
  correctFunction: ArtifactFunctionCategory;
  functionLabel: string;
  educationalNote: string;
  sourceReference: string;
}

export const H01_M01_ARTIFACTS: readonly ExcavationArtifactSpec[] = [
  {
    id: 'riu_da',
    name: 'Rìu đá',
    material: 'Đá mài nhẵn, lưỡi vát đều hai mặt',
    visualClue: 'Thân đá thuôn chắc, phần lưỡi được mài sắc để chặt, đẽo gỗ hoặc phát quang.',
    correctFunction: 'CONG_CU_LAO_DONG',
    functionLabel: 'Công cụ lao động',
    educationalNote:
      'Rìu đá là công cụ lao động quen thuộc của cư dân thời nguyên thủy, dùng để chặt cây, chế tác gỗ và phục vụ sản xuất.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–17',
  },
  {
    id: 'bon_da',
    name: 'Bôn đá',
    material: 'Đá mài có lưỡi vát lệch một mặt',
    visualClue: 'Mũi lưỡi vát nghiêng đặc trưng giúp bào, đẽo gỗ chính xác hơn khi làm nhà hoặc thuyền.',
    correctFunction: 'CONG_CU_LAO_DONG',
    functionLabel: 'Công cụ lao động',
    educationalNote:
      'Bôn đá là công cụ lao động bằng đá mài, thường được tra cán vuông góc để đẽo, gọt gỗ trong lao động chế tác.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–17',
  },
  {
    id: 'cuoc_da',
    name: 'Cuốc đá',
    material: 'Đá ghè mài bản rộng, có phần chuôi tra cán',
    visualClue: 'Bản lưỡi rộng và chắc chắn, thích hợp để xới đất trồng trọt buổi sơ khai.',
    correctFunction: 'CONG_CU_LAO_DONG',
    functionLabel: 'Công cụ lao động',
    educationalNote:
      'Cuốc đá là công cụ lao động dùng để xới đất, phản ánh bước tiến trong hoạt động canh tác nông nghiệp sơ khai của cư dân cổ.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–17',
  },
  {
    id: 'do_gom',
    name: 'Đồ gốm',
    material: 'Đất sét nung, lòng sâu, miệng tròn có hoa văn khắc vạch',
    visualClue: 'Hình dáng bát/nồi rỗng lòng bằng đất nung, không có lưỡi sắc để chặt hay xới đất.',
    correctFunction: 'VAT_DUNG_SINH_HOAT',
    functionLabel: 'Vật dụng sinh hoạt',
    educationalNote:
      'Đồ gốm được chế tác từ đất sét nung, đóng vai trò vật dụng sinh hoạt để chứa đựng thức ăn, nước uống và đun nấu.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–17',
  },
];

// ============================================================================
// H01_M02 — PHÂN LOẠI HIỆN VẬT (Phòng giám định bí ẩn · GDĐP 6 tr. 15–21, 24–26)
// ============================================================================
export type ArchaeologicalCultureGroup = 'NGUYEN_THUY' | 'SA_HUYNH' | 'CHAM_PA';

export interface ClassificationTraySpec {
  groupId: ArchaeologicalCultureGroup;
  title: string;
  subtitle: string;
  accentColor: string;
  bgTint: string;
  criteriaNote: string;
}

export const H01_M02_TRAYS: readonly ClassificationTraySpec[] = [
  {
    groupId: 'NGUYEN_THUY',
    title: 'Dấu tích thời nguyên thủy',
    subtitle: 'Công cụ đá chế tác của cư dân cổ',
    accentColor: '#5c6b45',
    bgTint: '#eef2e6',
    criteriaNote: 'Gắn với lớp cư dân cổ sử dụng công cụ đá mài trên vùng đất Huế.',
  },
  {
    groupId: 'SA_HUYNH',
    title: 'Văn hóa Sa Huỳnh',
    subtitle: 'Di chỉ Cồn Ràng · Thời đại kim khí',
    accentColor: '#a6542a',
    bgTint: '#f7ebe2',
    criteriaNote: 'Tiêu biểu với mộ chum và công cụ sắt phát hiện tại Cồn Ràng.',
  },
  {
    groupId: 'CHAM_PA',
    title: 'Văn hóa Chăm-pa',
    subtitle: 'Điêu khắc đá & gạch trang trí kiến trúc',
    accentColor: '#963128',
    bgTint: '#f8e9e6',
    criteriaNote: 'Gắn với bệ thờ đá và gạch trang trí nghệ thuật kiến trúc Chăm-pa tại Huế.',
  },
];

export interface ClassificationArtifactSpec {
  id: string;
  name: string;
  provenance: string;
  observationDetails: string;
  correctGroup: ArchaeologicalCultureGroup;
  visualKind: 'riu_da' | 'bon_da' | 'mo_chum' | 'luoi_liem_sat' | 'be_tho' | 'gach_makara';
  explanation: string;
  sourceReference: string;
}

export const H01_M02_ARTIFACTS: readonly ClassificationArtifactSpec[] = [
  {
    id: 'cls_riu_da_mai',
    name: 'Rìu đá mài',
    provenance: 'Dấu tích cư dân cổ vùng đất Huế (tầng văn hóa sớm)',
    observationDetails: 'Đá được mài nhẵn toàn thân, tạo lưỡi cân xứng phục vụ lao động sản xuất.',
    correctGroup: 'NGUYEN_THUY',
    visualKind: 'riu_da',
    explanation: 'Rìu đá mài thuộc nhóm dấu tích thời nguyên thủy của cộng đồng cư dân cổ trên vùng đất Huế.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–17',
  },
  {
    id: 'cls_bon_da',
    name: 'Bôn đá',
    provenance: 'Dấu tích cư dân cổ vùng đất Huế',
    observationDetails: 'Công cụ đá mài có lưỡi vát một phía, dùng trong chế tác gỗ thời nguyên thủy.',
    correctGroup: 'NGUYEN_THUY',
    visualKind: 'bon_da',
    explanation: 'Bôn đá nằm trong bộ công cụ lao động đá tiêu biểu của dấu tích thời nguyên thủy.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–17',
  },
  {
    id: 'cls_mo_chum_con_rang',
    name: 'Mộ chum Cồn Ràng',
    provenance: 'Phát hiện tại di chỉ Cồn Ràng (Huế)',
    observationDetails: 'Chum gốm cỡ lớn dùng trong nghi thức mai táng đặc trưng kèm đồ tùy táng.',
    correctGroup: 'SA_HUYNH',
    visualKind: 'mo_chum',
    explanation: 'Mộ chum phát hiện tại Cồn Ràng là dấu ấn tiêu biểu của văn hóa Sa Huỳnh.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 18–21',
  },
  {
    id: 'cls_luoi_liem_con_rang',
    name: 'Lưỡi liềm sắt Cồn Ràng',
    provenance: 'Phát hiện trong ngữ cảnh khảo cổ tại di chỉ Cồn Ràng',
    observationDetails: 'Công cụ thu hoạch bằng sắt có thân cong — minh chứng kỹ thuật luyện kim thời đại kim khí.',
    correctGroup: 'SA_HUYNH',
    visualKind: 'luoi_liem_sat',
    explanation: 'Căn cứ xuất xứ Cồn Ràng và ngữ cảnh thời đại kim khí, lưỡi liềm sắt thuộc nhóm văn hóa Sa Huỳnh.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 18–21',
  },
  {
    id: 'cls_be_tho_van_trach_hoa',
    name: 'Bệ thờ Vân Trạch Hòa',
    provenance: 'Di tích/hiện vật phát hiện tại Vân Trạch Hòa (Huế)',
    observationDetails: 'Hiện vật điêu khắc bằng đá sa thạch với dải cánh sen và họa tiết liên quan đến Hin-đu giáo.',
    correctGroup: 'CHAM_PA',
    visualKind: 'be_tho',
    explanation: 'Dù làm bằng đá, căn cứ phong cách điêu khắc và xuất xứ Vân Trạch Hòa, đây là hiện vật văn hóa Chăm-pa.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 24–26',
  },
  {
    id: 'cls_gach_makara',
    name: 'Gạch trang trí hình đầu thủy quái Ma-ka-ra',
    provenance: 'Hiện vật trang trí kiến trúc Chăm-pa tại Huế',
    observationDetails: 'Đất nung tạo hình đầu linh vật Ma-ka-ra sắc nét, gắn trang trí góc mái công trình gạch Chăm.',
    correctGroup: 'CHAM_PA',
    visualKind: 'gach_makara',
    explanation: 'Gạch trang trí đầu thủy quái Ma-ka-ra là họa tiết mỹ thuật đặc trưng của văn hóa Chăm-pa.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 24–26',
  },
];

// ============================================================================
// H01_M03 — PHỤC DỰNG CỔ VẬT (Những mảnh ghép của quá khứ · GDĐP 6 tr. 18–21)
// ============================================================================
export interface RestorationCheckQuestion {
  id: string;
  question: string;
  kind: 'CHOICE' | 'OPEN_RUBRIC';
  options?: readonly { id: string; label: string; isCorrect: boolean; feedback: string }[];
  rubricCriteria?: readonly string[];
}

export const H01_M03_DOSSIER = {
  simulationLabel: 'Mô phỏng phục dựng phục vụ học tập (không phải bản phục chế khảo cổ chính thức)',
  artifactTitle: 'Mô hình Mộ chum văn hóa Sa Huỳnh',
  sites: ['Di chỉ Cồn Ràng', 'Di chỉ Cửa Thiềng'],
  summary:
    'Tại các di chỉ Cồn Ràng và Cửa Thiềng, các nhà khảo cổ đã phát hiện mộ chum — hình thức mai táng đặc trưng của cư dân văn hóa Sa Huỳnh. Trong và xung quanh mộ chum thường có đồ tùy táng như đồ gốm, công cụ sản xuất hay đồ trang sức, giúp hậu thế tìm hiểu đời sống lao động, thẩm mỹ và tín ngưỡng của người xưa.',
  sourceReference: 'Tài liệu GDĐP lớp 6, trang 18–21',
  questions: [
    {
      id: 'q1_site',
      question: '1. Địa điểm nào là nơi phát hiện mộ chum tiêu biểu trong học liệu GDĐP lớp 6?',
      kind: 'CHOICE',
      options: [
        {
          id: 'a',
          label: 'Di chỉ Cồn Ràng và di chỉ Cửa Thiềng',
          isCorrect: true,
          feedback: 'Chính xác! Cồn Ràng và Cửa Thiềng là hai địa điểm tiêu biểu phát hiện mộ chum ở Huế trong học liệu.',
        },
        {
          id: 'b',
          label: 'Chỉ có tại khu vực Kinh thành Huế thời Nguyễn',
          isCorrect: false,
          feedback: 'Chưa đúng — hãy đối chiếu lại phần tên di chỉ văn hóa Sa Huỳnh trong hồ sơ vừa mở nhé.',
        },
        {
          id: 'c',
          label: 'Chỉ có ở vùng núi cao không gần sông biển',
          isCorrect: false,
          feedback: 'Chưa đúng — các di chỉ mộ chum tiêu biểu tại Huế trong học liệu là Cồn Ràng và Cửa Thiềng.',
        },
      ],
    },
    {
      id: 'q2_culture',
      question: '2. Mộ chum gắn với nền văn hóa nào trên vùng đất Huế cổ?',
      kind: 'CHOICE',
      options: [
        {
          id: 'a',
          label: 'Văn hóa Sa Huỳnh',
          isCorrect: true,
          feedback: 'Chính xác! Hình thức mai táng bằng mộ chum là nét đặc trưng nổi bật của văn hóa Sa Huỳnh.',
        },
        {
          id: 'b',
          label: 'Kiến trúc cung đình thế kỷ XIX',
          isCorrect: false,
          feedback: 'Chưa đúng — mộ chum thuộc thời đại kim khí trước thời kỳ cung đình rất lâu.',
        },
        {
          id: 'c',
          label: 'Không gắn với nền văn hóa khảo cổ cụ thể nào',
          isCorrect: false,
          feedback: 'Chưa đúng — hãy xem lại tên nền văn hóa trong hồ sơ hiện vật ngay phía trên.',
        },
      ],
    },
    {
      id: 'q3_grave_goods_open',
      question:
        '3. Theo em, đồ tùy táng trong mộ chum giúp tìm hiểu những khía cạnh nào của đời sống cư dân cổ? (Câu hỏi mở — lưu để giáo viên nhận xét theo rubric)',
      kind: 'OPEN_RUBRIC',
      rubricCriteria: [
        'Nêu được ít nhất 1 khía cạnh đời sống vật chất (nghề thủ công, công cụ lao động, đồ gốm) hoặc đời sống tinh thần/tín ngưỡng mai táng.',
        'Diễn đạt bằng ngôn ngữ của bản thân, trung thực và bám sát hiện vật khảo cổ.',
      ],
    },
  ] as readonly RestorationCheckQuestion[],
};

// ============================================================================
// H01_M04 — DẤU VẾT THỜI GIAN (Dòng chảy ký ức · GDĐP 6 tr. 15–27)
// ============================================================================
export interface TimelineEraSpec {
  id: 'ERA_01_NGUYEN_THUY' | 'ERA_02_SA_HUYNH' | 'ERA_03_LAM_AP_CHAMPA';
  orderIndex: 0 | 1 | 2;
  eraTitle: string;
  timeExpression: string;
  continuityNote: string;
  evidenceId: 'EV_CONG_CU_DA' | 'EV_MO_CHUM' | 'EV_KIEN_TRUC_CHAM';
  evidenceTitle: string;
  evidenceSummary: string;
  sourceReference: string;
}

export const H01_M04_TIMELINE_ERAS: readonly TimelineEraSpec[] = [
  {
    id: 'ERA_01_NGUYEN_THUY',
    orderIndex: 0,
    eraTitle: 'Dấu tích cư dân nguyên thủy',
    timeExpression: 'Khoảng 3.500–5.000 năm trước (theo học liệu)',
    continuityNote: 'Lớp cư dân đầu tiên tạo nền tảng định cư và chế tác công cụ trên vùng đất Huế.',
    evidenceId: 'EV_CONG_CU_DA',
    evidenceTitle: 'Công cụ đá & đồ gốm sơ khai',
    evidenceSummary: 'Rìu đá, bôn đá, cuốc đá và đồ gốm sinh hoạt minh chứng đời sống lao động buổi đầu.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–17',
  },
  {
    id: 'ERA_02_SA_HUYNH',
    orderIndex: 1,
    eraTitle: 'Văn hóa Sa Huỳnh & thời đại kim khí',
    timeExpression: 'Thời đại kim khí (trình tự tương đối theo học liệu)',
    continuityNote: 'Tiếp nối truyền thống chế tác gốm, phát triển công cụ sắt và có sự giao thoa dần sang giai đoạn sau.',
    evidenceId: 'EV_MO_CHUM',
    evidenceTitle: 'Mộ chum & công cụ sắt Cồn Ràng',
    evidenceSummary: 'Mộ chum tại Cồn Ràng, Cửa Thiềng cùng lưỡi liềm sắt và đồ tùy táng phản ánh bước tiến kỹ thuật.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 18–21',
  },
  {
    id: 'ERA_03_LAM_AP_CHAMPA',
    orderIndex: 2,
    eraTitle: 'Lâm Ấp & dấu tích văn hóa Chăm-pa',
    timeExpression: 'Giai đoạn tiếp nối trên nền văn hóa bản địa',
    continuityNote: 'Hình thành không gian văn hóa – kiến trúc gạch, điêu khắc đá kế thừa và giao thoa sâu sắc.',
    evidenceId: 'EV_KIEN_TRUC_CHAM',
    evidenceTitle: 'Kiến trúc tháp gạch & điêu khắc Chăm-pa',
    evidenceSummary: 'Tháp Phú Diên, Tháp đôi Liễu Cốc, Thành Lồi và Bệ thờ Vân Trạch Hòa lưu dấu tại Huế.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 23–27',
  },
];

// ============================================================================
// H01_M05 — GIẢI MÃ KIẾN TRÚC CHĂM (Những bí mật trên viên gạch cổ · GDĐP 6 tr. 23–27)
// ============================================================================
export interface ChamSiteSpec {
  id: 'thap_phu_dien' | 'thap_doi_lieu_coc' | 'thanh_loi' | 'be_tho_van_trach_hoa';
  title: string;
  presentationMode: 'Cảnh khám phá đại diện chính' | 'Album tư liệu di tích Chăm-pa tại Huế (địa điểm khác)';
  observationSummary: string;
  correctFeatureId: string;
  featureText: string;
  magnifierHighlight: string;
  sourceReference: string;
}

export const H01_M05_CHAM_SITES: readonly ChamSiteSpec[] = [
  {
    id: 'thap_phu_dien',
    title: 'Tháp Phú Diên',
    presentationMode: 'Cảnh khám phá đại diện chính',
    observationSummary:
      'Di tích tháp Chăm cổ nằm gần vùng cát ven biển Huế, xây dựng bằng gạch nung xếp khít với cấu trúc tầng mái giật cấp.',
    correctFeatureId: 'feat_phu_dien',
    featureText: 'Kiến trúc gạch, mặt bằng hình chữ nhật',
    magnifierHighlight: 'Soi kỹ phần thân tháp: gạch nung đỏ xếp liền mạch trên mặt bằng chữ nhật vững chãi.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 23–27',
  },
  {
    id: 'thap_doi_lieu_coc',
    title: 'Tháp đôi Liễu Cốc',
    presentationMode: 'Album tư liệu di tích Chăm-pa tại Huế (địa điểm khác)',
    observationSummary:
      'Cụm di tích kiến trúc Chăm-pa được giới thiệu qua album tư liệu, nổi bật với bố cục hai ngôi tháp gạch đặt cạnh nhau.',
    correctFeatureId: 'feat_lieu_coc',
    featureText: 'Hai tháp gạch nằm gần nhau',
    magnifierHighlight: 'Quan sát bố cục tổng thể trong album: hai tháp đứng song song trong cùng khu di tích riêng biệt.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 23–27',
  },
  {
    id: 'thanh_loi',
    title: 'Thành Lồi',
    presentationMode: 'Album tư liệu di tích Chăm-pa tại Huế (địa điểm khác)',
    observationSummary:
      'Tư liệu khảo cổ ghi nhận dấu tích hệ thống bờ thành đắp đất – gạch kiên cố phân bố tại khu vực khác của Huế.',
    correctFeatureId: 'feat_thanh_loi',
    featureText: 'Dấu tích công trình quân sự cổ',
    magnifierHighlight: 'Soi cấu trúc bờ lũy: hình khối thành lũy phòng thủ bảo vệ khu vực cư trú và giao thương cổ.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 23–27',
  },
  {
    id: 'be_tho_van_trach_hoa',
    title: 'Bệ thờ Vân Trạch Hòa',
    presentationMode: 'Album tư liệu di tích Chăm-pa tại Huế (địa điểm khác)',
    observationSummary:
      'Hiện vật điêu khắc bằng đá trưng bày trong hồ sơ tư liệu, chạm khắc công phu các đường viền hoa văn đối xứng.',
    correctFeatureId: 'feat_van_trach_hoa',
    featureText: 'Hiện vật bằng đá với họa tiết liên quan đến Hin-đu giáo',
    magnifierHighlight: 'Soi mặt đá chạm nổi: dải cánh sen đối xứng và bố cục bệ thờ gắn với nghệ thuật Hin-đu giáo.',
    sourceReference: 'Tài liệu GDĐP lớp 6, trang 23–27',
  },
];

// ============================================================================
// ROBOT DẤU MULTI-LEVEL PEDAGOGICAL HINTS (§23 — Never spoils immediate answers!)
// ============================================================================
export const HUE01_DAU_HINTS: Record<Hue01MissionId, Record<HintLevel, { message: string; guidingQuestion: string; sourceRef: string }>> = {
  H01_M01: {
    HINT_L1: {
      message:
        'Em hãy quan sát hình dáng và vật liệu của hiện vật vừa tìm thấy. Chúng có thể được sử dụng để làm gì?',
      guidingQuestion: 'Vật nào có lưỡi đá sắc để chặt/xới đất, còn vật nào có lòng rỗng để chứa đựng?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–17',
    },
    HINT_L2: {
      message:
        'Hãy quét sạch cả 4 ô đất để hiện vật hiện lên rõ nét. Chú ý phân biệt nhóm dụng cụ bằng đá mài với đồ đất nung rỗng lòng.',
      guidingQuestion: 'Trong 4 hiện vật (Rìu đá, Bôn đá, Cuốc đá, Đồ gốm), có mấy hiện vật dùng để lao động sản xuất?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–17',
    },
    HINT_L3: {
      message:
        'Các công cụ làm từ đá mài (rìu, bôn, cuốc) giúp cư dân cổ chặt gỗ, đẽo vật liệu và xới đất. Đồ gốm đất nung phục vụ sinh hoạt hằng ngày.',
      guidingQuestion: 'Từ cơ sở đó, em hãy tự chọn đúng công dụng cho từng hiện vật trên bàn nghiên cứu nhé!',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–17',
    },
    HINT_L4: {
      message:
        'Em đã làm quen với cách khảo sát hiện vật: quan sát chất liệu → phân tích hình dáng → suy luận công dụng → ghi vào Sổ tay khảo cổ.',
      guidingQuestion: 'Hiện vật nào trong 4 ô đất khiến em tò mò nhất?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–17',
    },
  },
  H01_M02: {
    HINT_L1: {
      message:
        'Hiện vật không chỉ được phân biệt qua màu sắc hoặc chất liệu. Hãy kiểm tra cả thông tin về nơi phát hiện chúng.',
      guidingQuestion: 'Thẻ xuất xứ của hiện vật em đang xem có nhắc tới di chỉ Cồn Ràng hay Vân Trạch Hòa không?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–21 và 24–26',
    },
    HINT_L2: {
      message:
        'Bật Kính lúp trên từng hiện vật để đọc kỹ nơi phát hiện và ngữ cảnh khảo cổ trước khi đặt vào một trong 3 khay lưu trữ.',
      guidingQuestion: 'Vì sao một hiện vật bằng đá như Bệ thờ Vân Trạch Hòa lại không thuộc thời nguyên thủy?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–21 và 24–26',
    },
    HINT_L3: {
      message:
        'Gợi ý đối chiếu nguồn: công cụ đá mài thuộc thời nguyên thủy; hiện vật phát hiện tại Cồn Ràng (mộ chum, lưỡi liềm sắt) gắn với văn hóa Sa Huỳnh; bệ thờ Vân Trạch Hòa và gạch Ma-ka-ra gắn với văn hóa Chăm-pa.',
      guidingQuestion: 'Em hãy thử sắp xếp lại các hiện vật còn trên bàn vào đúng khay trưng bày nhé!',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–21 và 24–26',
    },
    HINT_L4: {
      message:
        'Em đã nắm được nguyên tắc vàng của khảo cổ học: luôn kết hợp đặc điểm tạo hình với xuất xứ và tầng văn hóa khi phân loại.',
      guidingQuestion: 'Nếu thiếu thông tin nơi phát hiện, việc phân loại có thể gặp sai sót gì?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–21 và 24–26',
    },
  },
  H01_M03: {
    HINT_L1: {
      message:
        'Thử quan sát đường cong và hoa văn trên các mảnh gốm. Những chi tiết đó có thể giúp em tìm đúng vị trí.',
      guidingQuestion: 'Mảnh nào có vành miệng chum ở phía trên, mảnh nào có dải hoa văn lượn sóng ở vai chum?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 18–21',
    },
    HINT_L2: {
      message:
        'Chọn một mảnh gốm rồi nhấn nút "Xoay 90°" (hoặc phím R) cho tới khi hoa văn khớp hướng, sau đó chọn ô đích trên khung mô phỏng mộ chum.',
      guidingQuestion: 'Hoa văn zíc-zắc ở bụng chum và đế chum nằm ở hàng trên hay hàng dưới?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 18–21',
    },
    HINT_L3: {
      message:
        'Sau khi ghép đủ 6 mảnh, đọc kỹ hồ sơ về di chỉ Cồn Ràng, Cửa Thiềng và đồ tùy táng. Câu 3 là câu hỏi mở để em tự nêu suy nghĩ của mình cho thầy cô nhận xét.',
      guidingQuestion: 'Theo em, những đồ vật chôn theo người xưa kể cho ta điều gì về cuộc sống của họ?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 18–21',
    },
    HINT_L4: {
      message:
        'Chúc mừng em hoàn thành bản mô phỏng phục dựng mộ chum Sa Huỳnh và lưu hồ sơ nghiên cứu vào Sổ tay khảo cổ!',
      guidingQuestion: 'Em thấy điểm thú vị nhất của hoa văn trên mộ chum là gì?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 18–21',
    },
  },
  H01_M04: {
    HINT_L1: {
      message:
        'Em hãy xem lại các dấu mốc trong sổ tay và tìm hiểu mối liên hệ giữa chúng.',
      guidingQuestion: 'Giữa công cụ đá, thời đại kim khí (mộ chum) và kiến trúc gạch Chăm-pa, dấu tích nào xuất hiện sớm nhất?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–27',
    },
    HINT_L2: {
      message:
        'Đặt 3 thẻ giai đoạn lên cuộn giấy thời gian theo trình tự từ sớm đến muộn, sau đó ghép đúng cụm minh chứng tương ứng cho từng giai đoạn.',
      guidingQuestion: 'Các giai đoạn có tách rời hoàn toàn hay có sự kế thừa, giao thoa lẫn nhau?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–27',
    },
    HINT_L3: {
      message:
        'Theo học liệu GDĐP 6: (1) Dấu tích cư dân nguyên thủy (~3.500–5.000 năm trước) với công cụ đá → (2) Văn hóa Sa Huỳnh thời đại kim khí với mộ chum → (3) Lâm Ấp và dấu tích văn hóa Chăm-pa với kiến trúc gạch, điêu khắc đá.',
      guidingQuestion: 'Em đã sẵn sàng khôi phục hoàn chỉnh dòng chảy ký ức trên cuộn giấy cổ chưa?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–27',
    },
    HINT_L4: {
      message:
        'Dòng thời gian tương đối giúp chúng ta thấy rõ bức tranh nối tiếp và giao thoa văn hóa lâu đời trên vùng đất Huế.',
      guidingQuestion: 'Tại sao các nhà sử học thường dùng trình tự tương đối thay vì gán một năm duy nhất cho mọi hiện vật?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 15–27',
    },
  },
  H01_M05: {
    HINT_L1: {
      message:
        'Hãy tìm những đặc điểm có thể quan sát hoặc đối chiếu trực tiếp từ tư liệu.',
      guidingQuestion: 'Trong 4 hồ sơ (Tháp Phú Diên, Tháp đôi Liễu Cốc, Thành Lồi, Bệ thờ Vân Trạch Hòa), em đã dùng kính lúp soi đủ cả 4 chưa?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 23–27',
    },
    HINT_L2: {
      message:
        'Nhấp mở từng hotspot trên bảng tư liệu, dùng kính lúp xem chi tiết nổi bật rồi ghép đúng đặc điểm kiến trúc hoặc hiện vật tương ứng.',
      guidingQuestion: 'Điểm khác nhau rõ nhất giữa một ngôi tháp gạch, một bờ thành quân sự và một bệ thờ đá là gì?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 23–27',
    },
    HINT_L3: {
      message:
        'Đối chiếu nhanh từ học liệu: Phú Diên là tháp gạch mặt bằng chữ nhật; Liễu Cốc có hai tháp gần nhau; Thành Lồi là dấu tích công trình quân sự; Vân Trạch Hòa là bệ thờ đá có họa tiết liên quan Hin-đu giáo.',
      guidingQuestion: 'Lưu ý các di tích này nằm ở những địa điểm khác nhau tại Huế chứ không nằm cạnh nhau — em đã ghép xong cả 4 chưa?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 23–27',
    },
    HINT_L4: {
      message:
        'Em đã giải mã xong các dấu tích kiến trúc – điêu khắc Chăm-pa tại Huế và sẵn sàng tổng kết cùng Nhà khảo cổ học!',
      guidingQuestion: 'Theo em, học sinh chúng mình có thể làm gì để bảo vệ những viên gạch cổ hàng trăm năm tuổi này?',
      sourceRef: 'Tài liệu GDĐP lớp 6, trang 23–27',
    },
  },
};
