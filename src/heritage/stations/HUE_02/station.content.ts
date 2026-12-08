import type { Hue02GradeBand, Hue02MissionId } from './station.config';

/**
 * Phase 11 — Grounded Seed Learning Content for Station 02 (`HUE-02`: Theo dòng lịch sử).
 * Strictly follows `11_HUE_02_LICH_SU.md` (GDĐP Lớp 7 tr.6–19, L6 tr.11; Lớp 8 tr.6–10).
 * Marked as seed draft pending teacher book-page verification; NO fabricated quotes or fake historical borders.
 */

export interface TimelineMilestoneItem {
  id: string;
  year: string;
  eventTitle: string;
  eventDetail: string;
  historicalSignificance: string;
  sourceNote: string;
}

export const H02_M01_TIMELINE_BY_GRADE: Record<Hue02GradeBand, readonly TimelineMilestoneItem[]> = {
  GRADE_7: [
    {
      id: 'L7_1306',
      year: '1306',
      eventTitle: 'Hôn nhân Huyền Trân – Chế Mân & chuyển giao hai châu Ô, Lý',
      eventDetail: 'Vua Chế Mân dâng hai châu Ô, Lý làm sính lễ cưới Công chúa Huyền Trân.',
      historicalSignificance: 'Mở rộng lãnh thổ Đại Việt về phía Nam',
      sourceNote: 'GDĐP Lớp 7, tr.6–19 (số trang in)',
    },
    {
      id: 'L7_1307',
      year: '1307',
      eventTitle: 'Đổi tên thành châu Thuận và châu Hóa',
      eventDetail: 'Nhà Trần tổ chức lại hành chính vùng đất mới, đổi hai châu Ô, Lý thành châu Thuận và châu Hóa.',
      historicalSignificance: 'Thay đổi và xác lập tổ chức hành chính Đại Việt',
      sourceNote: 'GDĐP Lớp 7, tr.6–19 (số trang in)',
    },
    {
      id: 'L7_1558',
      year: '1558',
      eventTitle: 'Nguyễn Hoàng vào trấn thủ Thuận Hóa',
      eventDetail: 'Chúa Nguyễn Hoàng nhận lệnh vào trấn thủ vùng đất Thuận Hóa, đặt nền tảng phát triển lâu dài.',
      historicalSignificance: 'Tạo dấu ấn phát triển kinh tế – xã hội cho vùng đất Thuận Hóa',
      sourceNote: 'GDĐP Lớp 7, tr.6–19 (số trang in)',
    },
    {
      id: 'L7_1601',
      year: '1601',
      eventTitle: 'Dựng chùa Thiên Mụ',
      eventDetail: 'Chúa Nguyễn Hoàng cho xây dựng chùa Thiên Mụ bên bờ sông Hương.',
      historicalSignificance: 'Ghi dấu ấn văn hóa – tín ngưỡng tiêu biểu của xứ Thuận Hóa',
      sourceNote: 'GDĐP Lớp 7, tr.6–19 (số trang in)',
    },
  ],
  GRADE_8: [
    {
      id: 'L8_1687',
      year: '1687',
      eventTitle: 'Chuyển phủ chúa về Phú Xuân',
      eventDetail: 'Chúa Nguyễn Phúc Thái quyết định dời thủ phủ Đàng Trong về vùng đất Phú Xuân.',
      historicalSignificance: 'Khẳng định vai trò thủ phủ trung tâm của Phú Xuân ở Đàng Trong',
      sourceNote: 'GDĐP Lớp 8, tr.6–10 (số trang in)',
    },
    {
      id: 'L8_1744',
      year: '1744',
      eventTitle: 'Nguyễn Phúc Khoát xưng vương tại Phú Xuân',
      eventDetail: 'Chúa Nguyễn Phúc Khoát chính thức xưng vương, định chế trang phục và bộ máy tại Phú Xuân.',
      historicalSignificance: 'Củng cố vị thế và tổ chức chính quyền Đàng Trong',
      sourceNote: 'GDĐP Lớp 8, tr.6–10 (số trang in)',
    },
    {
      id: 'L8_1786',
      year: '1786',
      eventTitle: 'Nghĩa quân Tây Sơn tiến chiếm Phú Xuân',
      eventDetail: 'Phong trào Tây Sơn tiến ra giải phóng thành Phú Xuân khỏi quyền kiểm soát trước đó.',
      historicalSignificance: 'Đánh dấu sự thay đổi chính quyền và cục diện lịch sử tại Phú Xuân',
      sourceNote: 'GDĐP Lớp 8, tr.6–10 (số trang in)',
    },
    {
      id: 'L8_1788',
      year: '1788',
      eventTitle: 'Nguyễn Huệ lên ngôi Hoàng đế tại Núi Bân',
      eventDetail: 'Nguyễn Huệ lập đàn tế trời tại Núi Bân, lên ngôi Hoàng đế lấy niên hiệu Quang Trung trước khi tiến quân ra Bắc.',
      historicalSignificance: 'Xác lập danh hiệu Hoàng đế Quang Trung và mở ra bước ngoặt lịch sử dân tộc',
      sourceNote: 'GDĐP Lớp 8, tr.6–10 (số trang in)',
    },
  ],
};

export interface ThuanHoaCardItem {
  id: string;
  orderIndex: number;
  periodTag: string;
  summary: string;
}

export const H02_M02_THUAN_HOA_CARDS: readonly ThuanHoaCardItem[] = [
  {
    id: 'TH_01',
    orderIndex: 1,
    periodTag: 'Trước năm 1306',
    summary: 'Vùng đất Huế ngày nay thuộc lãnh thổ vương quốc Chăm-pa cổ.',
  },
  {
    id: 'TH_02',
    orderIndex: 2,
    periodTag: 'Năm 1306',
    summary: 'Hai châu Ô, Lý được chuyển giao sang Đại Việt gắn với cuộc hôn nhân Huyền Trân – Chế Mân.',
  },
  {
    id: 'TH_03',
    orderIndex: 3,
    periodTag: 'Năm 1307',
    summary: 'Nhà Trần đổi tên hai châu Ô, Lý thành châu Thuận và châu Hóa (gọi chung là Thuận Hóa).',
  },
  {
    id: 'TH_04',
    orderIndex: 4,
    periodTag: 'Năm 1558',
    summary: 'Nguyễn Hoàng vào trấn thủ Thuận Hóa, mở ra thời kỳ khai khẩn và phát triển mới.',
  },
];

export const H02_M02_INFERENCE_QUESTION = {
  prompt: 'Theo em, sự kiện năm 1306 có ý nghĩa lịch sử quan trọng nhất nào đối với vùng đất Huế?',
  options: [
    {
      id: 'OPT_A',
      label: 'Vùng đất Huế trở thành một phần lãnh thổ của Đại Việt.',
      isCorrect: true,
      feedback: 'Chính xác! Năm 1306 đánh dấu cột mốc hai châu Ô, Lý sáp nhập vào lãnh thổ Đại Việt, trước khi đổi tên thành châu Thuận, châu Hóa năm 1307.',
    },
    {
      id: 'OPT_B',
      label: 'Triều Nguyễn chính thức được thành lập và xây dựng Kinh thành Huế.',
      isCorrect: false,
      feedback: 'Chưa đúng — hãy phân biệt mốc 1306 (thời nhà Trần) với mốc 1802 lập triều Nguyễn ở giai đoạn sau nhé.',
    },
    {
      id: 'OPT_C',
      label: 'Phú Xuân được chọn ngay làm thủ phủ đầu tiên của Đàng Trong.',
      isCorrect: false,
      feedback: 'Chưa chính xác — việc chuyển phủ về Phú Xuân diễn ra vào năm 1687 (thế kỷ XVII).',
    },
  ],
  sourceNote: 'GDĐP Lớp 7 tr.6–19; Lớp 6 tr.11 (số trang in)',
} as const;

export interface MysteryFigureItem {
  id: string;
  figureName: string;
  roleHint: string;
  correctEventId: string;
  eventLabel: string;
  sourceLabel: string;
}

export const H02_M03_FIGURES_BY_GRADE: Record<Hue02GradeBand, readonly MysteryFigureItem[]> = {
  GRADE_7: [
    {
      id: 'FIG_HUYEN_TRAN',
      figureName: 'Công chúa Huyền Trân',
      roleHint: 'Nhân vật hoàng tộc nhà Trần gắn với sự kiện năm 1306',
      correctEventId: 'EV_L7_1306',
      eventLabel: 'Cuộc hôn nhân năm 1306 gắn với sự kiện chuyển giao hai châu Ô, Lý',
      sourceLabel: 'Hồ sơ chữ viết tổng hợp từ GDĐP L7 tr.6–19 (không dùng ảnh chân dung giả)',
    },
    {
      id: 'FIG_CHE_MAN',
      figureName: 'Vua Chế Mân',
      roleHint: 'Quốc vương Chăm-pa đầu thế kỷ XIV',
      correctEventId: 'EV_L7_CHAMPA',
      eventLabel: 'Vua Chăm-pa dâng hai châu Ô, Lý làm sính lễ kết giao cùng Đại Việt năm 1306',
      sourceLabel: 'Hồ sơ chữ viết tổng hợp từ GDĐP L7 tr.6–19',
    },
    {
      id: 'FIG_NGUYEN_HOANG',
      figureName: 'Nguyễn Hoàng',
      roleHint: 'Vị chúa tiên đặt nền móng tại Thuận Hóa từ giữa thế kỷ XVI',
      correctEventId: 'EV_L7_1558',
      eventLabel: 'Vào trấn thủ Thuận Hóa năm 1558 và cho dựng chùa Thiên Mụ năm 1601',
      sourceLabel: 'Hồ sơ chữ viết tổng hợp từ GDĐP L7 tr.6–19',
    },
  ],
  GRADE_8: [
    {
      id: 'FIG_NP_THAI',
      figureName: 'Nguyễn Phúc Thái',
      roleHint: 'Vị chúa Nguyễn cuối thế kỷ XVII',
      correctEventId: 'EV_L8_1687',
      eventLabel: 'Quyết định chuyển phủ chúa về Phú Xuân năm 1687',
      sourceLabel: 'Hồ sơ chữ viết tổng hợp từ GDĐP L8 tr.6–10',
    },
    {
      id: 'FIG_NP_KHOAT',
      figureName: 'Nguyễn Phúc Khoát',
      roleHint: 'Vị chúa xưng vương giữa thế kỷ XVIII',
      correctEventId: 'EV_L8_1744',
      eventLabel: 'Xưng vương tại Phú Xuân năm 1744, củng cố chính quyền Đàng Trong',
      sourceLabel: 'Hồ sơ chữ viết tổng hợp từ GDĐP L8 tr.6–10',
    },
    {
      id: 'FIG_NGUYEN_HUE',
      figureName: 'Nguyễn Huệ (Quang Trung)',
      roleHint: 'Anh hùng áo vải phong trào Tây Sơn',
      correctEventId: 'EV_L8_1788',
      eventLabel: 'Lên ngôi Hoàng đế tại Núi Bân năm 1788 với niên hiệu Quang Trung',
      sourceLabel: 'Hồ sơ chữ viết tổng hợp từ GDĐP L8 tr.6–10',
    },
  ],
};

export interface EvidenceCardItem {
  id: string;
  text: string;
  isSupportingEvidence: boolean;
  paraphraseNote: string;
}

export interface EvidenceTaskConfig {
  statement: string;
  requiredSupportCount: number;
  cards: readonly EvidenceCardItem[];
  explanationPrompt: string;
  rubricLevels: readonly { score: 0 | 1 | 2; description: string }[];
  sourceNote: string;
}

export const H02_M04_EVIDENCE_BY_GRADE: Record<Hue02GradeBand, EvidenceTaskConfig> = {
  GRADE_7: {
    statement: 'Nhận định: Quá trình di dân và giao lưu đã làm phong phú đời sống văn hóa vùng đất Thuận Hóa.',
    requiredSupportCount: 2,
    cards: [
      {
        id: 'E7_1',
        text: 'Các đợt di dân người Việt từ Thanh Hóa, Nghệ An vào khai khẩn và sinh sống lâu dài tại Thuận Hóa.',
        isSupportingEvidence: true,
        paraphraseNote: 'Diễn giải tư liệu GDĐP L7 tr.11–19',
      },
      {
        id: 'E7_2',
        text: 'Phong tục tập quán của cư dân Việt mới đến kết hợp hài hòa với tín ngưỡng và yếu tố văn hóa bản địa.',
        isSupportingEvidence: true,
        paraphraseNote: 'Diễn giải tư liệu GDĐP L7 tr.11–19',
      },
      {
        id: 'E7_3',
        text: 'Hoạt động nông nghiệp và thương mại được khuyến khích phát triển dưới thời chúa Nguyễn Hoàng.',
        isSupportingEvidence: true,
        paraphraseNote: 'Diễn giải tư liệu GDĐP L7 tr.11–19',
      },
      {
        id: 'E7_4',
        text: 'Kinh thành Huế được khởi công xây dựng theo quy hoạch triều Nguyễn vào đầu thế kỷ XIX (1805).',
        isSupportingEvidence: false,
        paraphraseNote: 'Dữ kiện thuộc giai đoạn sau (triều Nguyễn), không trực tiếp chứng minh quá trình di dân thời Thuận Hóa.',
      },
    ],
    explanationPrompt: 'Viết 1–2 câu giải thích vì sao 2 bằng chứng em chọn làm rõ nhận định trên (lưu trạng thái chờ giáo viên duyệt theo Rubric 0–2, không chấm tự động bằng từ khóa):',
    rubricLevels: [
      { score: 0, description: '0 điểm: Câu trả lời chưa phù hợp hoặc chưa liên quan đến nhận định.' },
      { score: 1, description: '1 điểm: Nêu được nhận định hoặc nhắc bằng chứng nhưng chưa kết nối rõ ràng.' },
      { score: 2, description: '2 điểm: Nêu nhận định có căn cứ và kết nối mạch lạc với bằng chứng đã chọn.' },
    ],
    sourceNote: 'GDĐP Lớp 7 tr.11–19 (số trang in)',
  },
  GRADE_8: {
    statement: 'Nhận định: Các chính sách của chính quyền tại Phú Xuân đã ảnh hưởng trực tiếp đến đời sống kinh tế và văn hóa địa phương.',
    requiredSupportCount: 2,
    cards: [
      {
        id: 'E8_1',
        text: 'Phú Xuân được xây dựng thành thủ phủ trung tâm của Đàng Trong, thu hút dân cư và hoạt động đô thị.',
        isSupportingEvidence: true,
        paraphraseNote: 'Diễn giải tư liệu GDĐP L8 tr.7–10',
      },
      {
        id: 'E8_2',
        text: 'Các ngành thủ công nghiệp và thương nghiệp vùng Phú Xuân có bước phát triển gắn với trung tâm chính trị.',
        isSupportingEvidence: true,
        paraphraseNote: 'Diễn giải tư liệu GDĐP L8 tr.7–10',
      },
      {
        id: 'E8_3',
        text: 'Chính quyền Tây Sơn chú trọng chính sách trọng nông, phục hồi sản xuất và khuyến học.',
        isSupportingEvidence: true,
        paraphraseNote: 'Diễn giải tư liệu GDĐP L8 tr.7–10',
      },
      {
        id: 'E8_4',
        text: 'Công cụ đá cuội ghè đẽo và mộ chum Sa Huỳnh được phát hiện từ thời tiền sử trên địa bàn Huế.',
        isSupportingEvidence: false,
        paraphraseNote: 'Dữ kiện thuộc thời kỳ cổ đại (Trạm 01), không thuộc giai đoạn chính quyền Phú Xuân thế kỷ XVII–XVIII.',
      },
    ],
    explanationPrompt: 'Viết 1–2 câu giải thích mối liên hệ giữa 2 bằng chứng em chọn và nhận định trên (lưu trạng thái pending_review để giáo viên đánh giá theo Rubric 0–2):',
    rubricLevels: [
      { score: 0, description: '0 điểm: Câu trả lời chưa phù hợp hoặc lạc đề.' },
      { score: 1, description: '1 điểm: Có nhắc chính sách hoặc đời sống nhưng chưa lập luận mối quan hệ.' },
      { score: 2, description: '2 điểm: Lập luận có căn cứ, gắn chặt 2 bằng chứng với biến chuyển kinh tế – văn hóa Phú Xuân.' },
    ],
    sourceNote: 'GDĐP Lớp 8 tr.7–10 (số trang in)',
  },
};

export const HUE02_DAU_HINTS: Record<
  Hue02MissionId,
  { HINT_L1: string; HINT_L2: string; HINT_L3: string; HINT_L4: string }
> = {
  H02_M01: {
    HINT_L1: 'Hãy đọc kỹ từng năm mốc theo thứ tự thời gian tăng dần trước khi đặt vào trục thời gian nhé!',
    HINT_L2: 'Lớp 7 lưu ý phân biệt năm 1306 (sự kiện Ô, Lý) và 1307 (đổi tên châu Thuận, châu Hóa). Lớp 8 lưu ý chuỗi 1687 → 1744 → 1786 → 1788.',
    HINT_L3: 'Mỗi sự kiện đều có mốc năm dẫn dắt sự kiện kế tiếp: chuyển giao trước rồi mới đổi tên hành chính; chuyển phủ trước rồi mới xưng vương.',
    HINT_L4: 'Gợi ý tổng hợp: Sắp đúng 4 mốc theo thứ tự thời gian từ sớm nhất đến muộn nhất theo khối lớp em đang chọn.',
  },
  H02_M02: {
    HINT_L1: 'Quan sát 4 thẻ lịch sử Thuận Hóa và sắp xếp theo chiều thời gian từ trước 1306 đến 1558.',
    HINT_L2: 'Bắt đầu bằng giai đoạn trước năm 1306, sau đó đến 1306, 1307 và cuối cùng là năm 1558.',
    HINT_L3: 'Với câu suy luận năm 1306, hãy nghĩ xem hai châu Ô, Lý đã thuộc về quốc gia nào sau sự kiện này.',
    HINT_L4: 'Mốc 1306 đánh dấu vùng đất Huế trở thành một phần lãnh thổ Đại Việt (không phải mốc lập triều Nguyễn 1802).',
  },
  H02_M03: {
    HINT_L1: 'Mở từng ngăn hồ sơ nhân vật và đọc kỹ giai đoạn lịch sử gắn với từng người.',
    HINT_L2: 'Ở Lớp 7: Huyền Trân & Chế Mân gắn với 1306, Nguyễn Hoàng gắn với 1558 và 1601.',
    HINT_L3: 'Ở Lớp 8: Nguyễn Phúc Thái (1687), Nguyễn Phúc Khoát (1744), Nguyễn Huệ / Quang Trung (1788 Núi Bân).',
    HINT_L4: 'Ghép đúng 3 nhân vật với 3 sự kiện tương ứng trong tủ hồ sơ của khối lớp đang học.',
  },
  H02_M04: {
    HINT_L1: 'Đọc kỹ nhận định trung tâm và loại bỏ thẻ dữ kiện thuộc thời kỳ lịch sử khác.',
    HINT_L2: 'Chỉ cần chọn đúng 2 bằng chứng trực tiếp ủng hộ nhận định rồi viết 1–2 câu giải thích ngắn bằng lời của em.',
    HINT_L3: 'Câu giải thích sẽ được gửi về bảng chấm Rubric 0–2 của giáo viên — hãy nêu rõ bằng chứng em chọn nói lên điều gì.',
    HINT_L4: 'Tránh chọn thẻ nhiễu (Kinh thành 1805 ở L7 hoặc thời tiền sử ở L8), chọn 2 trong 3 dữ kiện phù hợp và ghi lập luận ngắn gọn.',
  },
  H02_M05: {
    HINT_L1: 'Bàn Khôi phục Sử ký sử dụng lại chính 4 mốc từ Cỗ máy thời gian — lần này ghép thêm cột Ý nghĩa lịch sử.',
    HINT_L2: 'Hãy liên hệ mỗi hành động với kết quả lâu dài: Ô, Lý → mở rộng lãnh thổ; Thuận/Hóa → tổ chức hành chính.',
    HINT_L3: 'Ở Lớp 8: 1687 → vai trò thủ phủ; 1744 → củng cố Đàng Trong; 1786 → thay đổi chính quyền; 1788 → danh hiệu Quang Trung.',
    HINT_L4: 'Hoàn tất đủ 4 bộ Mốc – Sự kiện – Ý nghĩa để lưu Trang Sử ký Điện tử cho hành trình Trạm 02!',
  },
};