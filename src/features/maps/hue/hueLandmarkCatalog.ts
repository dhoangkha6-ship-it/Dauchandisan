/**
 * V13.2 — Fixed 8 Representative Hue Landmarks Catalog.
 * Maps each actual stationId (HUE-01..HUE-08) to:
 * - Official station name & real physical landmark name/address
 * - Unique bespoke hand-painted 2D illustration (zero shared images!)
 * - Reason to explore & grade-appropriate knowledge (Lớp 6, Lớp 7, Lớp 8)
 */

export type MiddleSchoolGrade = '6' | '7' | '8';

export interface HueLandmarkProfile {
  stationId: string;
  stationNumber: '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08';
  stationTitle: string;
  actualLandmarkName: string;
  landmarkAddress: string;
  terrainTag: string;
  /** Exact filename inside src/assets/images/ for verification */
  artworkFilename: string;
  whyExplore: string;
  gradeKnowledge: Record<MiddleSchoolGrade, string>;
}

export const HUE_LANDMARK_CATALOG: ReadonlyArray<HueLandmarkProfile> = [
  {
    stationId: 'HUE-01',
    stationNumber: '01',
    stationTitle: 'Mật mã vùng đất cổ',
    actualLandmarkName: 'Tháp Phú Diên',
    landmarkAddress: 'Xã Phú Diên, huyện Phú Vang (ven biển đông bắc TP. Huế)',
    terrainTag: 'Cồn cát ven biển Đông',
    artworkFilename: 'hue_landmark_01_phu_dien_1796829751882.jpg',
    whyExplore:
      'Ngôi tháp Chăm cổ bằng gạch nung thấp nhỏ bị vùi lấp nhiều thế kỷ dưới cồn cát ven biển — chứng nhân sớm nhất của cư dân cổ và giao thoa văn hóa Sa Huỳnh – Chăm-pa trên vùng đất Huế.',
    gradeKnowledge: {
      '6': 'Nhận biết dấu tích cư dân nguyên thủy, văn hóa Sa Huỳnh và công trình kiến trúc gạch Chăm-pa cổ tại vùng đất Huế.',
      '7': 'Đối chiếu kỹ thuật xây gạch mài chập Chăm-pa với sự chuyển tiếp lịch sử vùng đất Ô – Lý sang Thuận Hóa.',
      '8': 'Phân tích giá trị khảo cổ học và đề xuất giải pháp bảo tồn di tích kiến trúc cổ trước tác động khí hậu ven biển.',
    },
  },
  {
    stationId: 'HUE-02',
    stationNumber: '02',
    stationTitle: 'Theo dòng lịch sử',
    actualLandmarkName: 'Trung tâm Văn hóa Huyền Trân',
    landmarkAddress: '151 Thiên Thai, chân núi Ngũ Phong, TP. Huế',
    terrainTag: 'Vùng gò đồi Ngũ Phong',
    artworkFilename: 'hue_landmark_02_huyen_tran_1796829754034.jpg',
    whyExplore:
      'Tọa lạc yên bình dưới chân núi Ngũ Phong, nơi tưởng niệm Công chúa Huyền Trân gắn liền với dấu mốc lịch sử năm 1306 mở cõi châu Ô, châu Lý — khởi đầu tên gọi vùng đất Thuận Hóa – Phú Xuân.',
    gradeKnowledge: {
      '6': 'Làm quen câu chuyện lịch sử Công chúa Huyền Trân và cội nguồn hình thành vùng đất Thuận Hóa xưa.',
      '7': 'Hệ thống hóa các mốc lịch sử trọng đại Thuận Hóa – Phú Xuân (1306, 1307, 1558, 1601, 1687, 1744) qua tư liệu sử học.',
      '8': 'Phân tích vai trò của Phú Xuân – Tây Sơn (1786–1788) và liên kết nhân vật lịch sử với biến chuyển lãnh thổ dân tộc.',
    },
  },
  {
    stationId: 'HUE-03',
    stationNumber: '03',
    stationTitle: 'Cố đô triều Nguyễn',
    actualLandmarkName: 'Ngọ Môn, Đại Nội Huế',
    landmarkAddress: 'Đường 23 Tháng 8, bờ Bắc sông Hương, TP. Huế',
    terrainTag: 'Kinh thành – Đồng bằng sông Hương',
    artworkFilename: 'dai_noi_ngomon_v12_1796805420091.jpg',
    whyExplore:
      'Cổng chính phía Nam uy nghi của Hoàng thành Huế với Lầu Ngũ Phụng mái ngói lưu ly — trung tâm quyền lực, lễ nghi và tinh hoa kiến trúc cung đình Di sản Văn hóa Thế giới.',
    gradeKnowledge: {
      '6': 'Nhận diện kiến trúc Ngọ Môn – Lầu Ngũ Phụng, hoa văn cung đình và ứng xử văn minh khi tham quan di sản.',
      '7': 'Phân biệt cấu trúc 3 vòng thành (Kinh thành – Hoàng thành – Tử Cấm Thành) và chức năng các điện tiêu biểu.',
      '8': 'Tìm hiểu bộ máy triều chính nhà Nguyễn, hiện vật bảo tàng và di sản Nhã nhạc cung đình Huế.',
    },
  },
  {
    stationId: 'HUE-04',
    stationNumber: '04',
    stationTitle: 'Dấu chân người đi trước',
    actualLandmarkName: 'Bảo tàng Hồ Chí Minh',
    landmarkAddress: '7 Lê Lợi, phường Vĩnh Ninh, bờ Nam sông Hương, TP. Huế',
    terrainTag: 'Trung tâm bờ Nam sông Hương',
    artworkFilename: 'hue_landmark_04_bao_tang_hcm_1796829752827.jpg',
    whyExplore:
      'Nơi lưu giữ hàng trăm hiện vật và tư liệu quý về những năm tháng tuổi trẻ của Chủ tịch Hồ Chí Minh tại Huế cùng truyền thống yêu nước, kiên cường của các thế hệ đi trước.',
    gradeKnowledge: {
      '6': 'Tìm hiểu những câu chuyện gần gũi về thời niên thiếu của Bác Hồ và tinh thần hiếu học trên mảnh đất Huế.',
      '7': 'Khám phá không gian lưu niệm, đọc hiểu hiện vật lịch sử và xâu chuỗi các sự kiện đấu tranh tiêu biểu.',
      '8': 'Phân tích bối cảnh lịch sử Huế cuối thế kỷ XIX – nửa đầu thế kỷ XX và trách nhiệm tiếp nối của thế hệ trẻ.',
    },
  },
  {
    stationId: 'HUE-05',
    stationNumber: '05',
    stationTitle: 'Đôi tay giữ hồn di sản',
    actualLandmarkName: 'Làng tranh dân gian Sình',
    landmarkAddress: 'Khu vực Lại Ân, xã Phú Mậu, hạ lưu sông Hương, TP. Huế',
    terrainTag: 'Làng nghề đồng bằng hạ lưu sông Hương',
    artworkFilename: 'hue05_lang_sinh_workshop_v2_1796725440623.jpg',
    whyExplore:
      'Làng nghề hơn 400 năm tuổi nổi tiếng với nghệ thuật khắc mộc bản gỗ mít, in tay trên giấy dó quét điệp và tô màu tự nhiên — lưu giữ trọn vẹn tín ngưỡng và mỹ cảm dân gian xứ Huế.',
    gradeKnowledge: {
      '6': 'Nhận biết nguyên liệu truyền thống (giấy dó, vỏ sò điệp, màu thực vật) và quy trình 4 bước làm tranh Làng Sình.',
      '7': 'Thực hành mô phỏng in mộc bản – tô màu, so sánh nét độc đáo giữa tranh Làng Sình và các dòng tranh dân gian Việt Nam.',
      '8': 'Đề xuất mô hình sáng tạo kết hợp thủ công mỹ nghệ truyền thống với du lịch trải nghiệm để giữ lửa làng nghề.',
    },
  },
  {
    stationId: 'HUE-06',
    stationNumber: '06',
    stationTitle: 'Thanh âm xứ Huế',
    actualLandmarkName: 'Bến thuyền Tòa Khâm',
    landmarkAddress: '49 Lê Lợi, bờ Nam sông Hương (gần cầu Trường Tiền), TP. Huế',
    terrainTag: 'Bến sông Hương – Không gian Ca Huế',
    artworkFilename: 'hue_landmark_06_ben_toa_kham_1796829755323.jpg',
    whyExplore:
      'Bến thuyền rồng nổi tiếng bậc nhất bên dòng Hương Giang — nơi vang lên những điệu hò, làn điệu Ca Huế ngọt ngào hòa cùng tiếng đàn tranh, đàn nguyệt và lời ca dao sâu lắng.',
    gradeKnowledge: {
      '6': 'Làm quen truyện dân gian, ca dao, phương ngữ Huế và nhận diện âm sắc các nhạc cụ dân tộc truyền thống.',
      '7': 'Khám phá di sản phi vật thể Ca Huế trên sông Hương, các điệu lý – hò và giá trị văn học dân gian xứ Huế.',
      '8': 'Tìm hiểu văn học Huế trung đại – cận đại (1900–1945), nhạc sĩ tiêu biểu và biên tập thẻ Sứ giả Văn hóa.',
    },
  },
  {
    stationId: 'HUE-07',
    stationNumber: '07',
    stationTitle: 'Huế: Bản hòa ca thiên nhiên',
    actualLandmarkName: 'Rừng ngập mặn Rú Chá',
    landmarkAddress: 'Thôn Thuận Hòa, xã Hương Phong, ven phá Tam Giang, TP. Huế',
    terrainTag: 'Hệ sinh thái rừng ngập mặn – Phá Tam Giang',
    artworkFilename: 'hue_landmark_07_ru_cha_1796829757007.jpg',
    whyExplore:
      'Khu rừng ngập mặn nguyên sinh quý hiếm bên phá Tam Giang với những vòm cây chá đan xen rễ chằng chịt, đóng vai trò lá chắn sinh thái bảo vệ đầm phá, đa dạng sinh học và chống sạt lở.',
    gradeKnowledge: {
      '6': 'Nhận biết lát cắt địa hình Tây – Đông của Huế (núi Trường Sơn – gò đồi – đồng bằng – đầm phá – biển Đông) và khí hậu địa phương.',
      '7': 'Khám phá hệ thủy văn sông Hương – phá Tam Giang – Cầu Hai, đa dạng sinh học rừng ngập mặn Rú Chá và kỹ năng phòng tránh thiên tai.',
      '8': 'Phân tích mối quan hệ giữa bảo tồn sinh thái vùng đầm phá với sinh kế bền vững và thích ứng biến đổi khí hậu.',
    },
  },
  {
    stationId: 'HUE-08',
    stationNumber: '08',
    stationTitle: 'Huế hôm nay, Huế ngày mai',
    actualLandmarkName: 'Công viên Thương Bạc',
    landmarkAddress: 'Đường Trần Hưng Đạo, bờ Bắc sông Hương, TP. Huế',
    terrainTag: 'Không gian xanh đô thị ven sông Hương',
    artworkFilename: 'hue_landmark_08_thuong_bac_1796829755741.jpg',
    whyExplore:
      'Không gian công cộng xanh mát bậc nhất bên bờ Bắc sông Hương với Thương Bạc Đình cổ kính, lối đi bộ rợp bóng cây — biểu tượng sinh động cho tầm nhìn đô thị di sản xanh, thân thiện của Huế.',
    gradeKnowledge: {
      '6': 'Quan sát đời sống cộng đồng, nếp sống văn minh đô thị và không gian công cộng xanh ven sông Hương.',
      '7': 'Đọc hiểu biểu đồ dân số – cơ cấu lao động (2009–2021) và các chính sách an sinh xã hội tại Huế.',
      '8': 'Thực hành quy hoạch mô hình đô thị di sản bền vững cân bằng 4 trụ cột: Di sản – Môi trường – Kinh tế – Cộng đồng.',
    },
  },
];

export function getHueLandmarkProfile(stationId: string): HueLandmarkProfile | null {
  return HUE_LANDMARK_CATALOG.find((item) => item.stationId === stationId) ?? null;
}

/**
 * Resolves the unique hand-painted 2D landmark illustration URL for a station.
 * Uses `new URL(..., import.meta.url).href` so Vite bundles cleanly AND Node `tsx` tests remain safe.
 */
export function resolveHueLandmarkArtworkUrl(stationId: string): string {
  switch (stationId) {
    case 'HUE-01':
      return new URL('../../../assets/images/hue_landmark_01_phu_dien_1796829751882.jpg', import.meta.url).href;
    case 'HUE-02':
      return new URL('../../../assets/images/hue_landmark_02_huyen_tran_1796829754034.jpg', import.meta.url).href;
    case 'HUE-03':
      return new URL('../../../assets/images/dai_noi_ngomon_v12_1796805420091.jpg', import.meta.url).href;
    case 'HUE-04':
      return new URL('../../../assets/images/hue_landmark_04_bao_tang_hcm_1796829752827.jpg', import.meta.url).href;
    case 'HUE-05':
      return new URL('../../../assets/images/hue05_lang_sinh_workshop_v2_1796725440623.jpg', import.meta.url).href;
    case 'HUE-06':
      return new URL('../../../assets/images/hue_landmark_06_ben_toa_kham_1796829755323.jpg', import.meta.url).href;
    case 'HUE-07':
      return new URL('../../../assets/images/hue_landmark_07_ru_cha_1796829757007.jpg', import.meta.url).href;
    case 'HUE-08':
    default:
      return new URL('../../../assets/images/hue_landmark_08_thuong_bac_1796829755741.jpg', import.meta.url).href;
  }
}
