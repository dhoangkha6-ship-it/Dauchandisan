export type StationVisualDomain =
  | 'ARCHAEOLOGY'
  | 'HISTORY'
  | 'IMPERIAL_ARCHITECTURE'
  | 'HERITAGE_ARCHIVE'
  | 'FOLK_CRAFT'
  | 'HUE_CULTURE'
  | 'NATURE_ECOLOGY'
  | 'SUSTAINABLE_CITY';

export type VisualMotifKey =
  | 'WOODBLOCK_PRINT'
  | 'CRAFT_LOTUS'
  | 'POTTERY_VESSEL'
  | 'ZITHER_DAN_TRANH'
  | 'LUTE_MOON'
  | 'FLUTE_BAMBOO'
  | 'DRUM_CA_HUE'
  | 'NHA_RUONG_ROOF'
  | 'MOUNTAIN_PEAK'
  | 'PERFUME_RIVER'
  | 'LAGOON_WAVE'
  | 'WILDLIFE_FOREST'
  | 'MINERAL_CRYSTAL'
  | 'CLIMATE_SUN_RAIN'
  | 'HERITAGE_CITYSCAPE'
  | 'POPULATION_PEOPLE'
  | 'GREEN_PARK'
  | 'IMPERIAL_GATE'
  | 'SCROLL_ARCHIVE';

export interface StationVisualSpec {
  stationId: string;
  domain: StationVisualDomain;
  badgeLabel: string;
  environmentCaption: string;
  primaryColor: string;
  accentColor: string;
  surfaceTint: string;
  defaultMotif: VisualMotifKey;
}

export interface MissionVisualCue {
  missionId: string;
  stationId: string;
  specimenTag: string;
  caption: string;
  motif: VisualMotifKey;
  primaryColor: string;
  accentColor: string;
  highlights: string[];
}

export const STATION_VISUAL_SPECS: Readonly<Record<string, StationVisualSpec>> = {
  'HUE-01': {
    stationId: 'HUE-01',
    domain: 'ARCHAEOLOGY',
    badgeLabel: 'Khảo cổ & Di chỉ cổ',
    environmentCaption: 'Tầng đất cổ Huế · Sa Huỳnh · Tháp Phú Diên',
    primaryColor: '#28584C',
    accentColor: '#E98B59',
    surfaceTint: '#FFF8E8',
    defaultMotif: 'POTTERY_VESSEL',
  },
  'HUE-02': {
    stationId: 'HUE-02',
    domain: 'HISTORY',
    badgeLabel: 'Dòng chảy lịch sử Huế',
    environmentCaption: 'Ô – Lý → Thuận Hóa → Phú Xuân → Kinh đô Huế',
    primaryColor: '#28584C',
    accentColor: '#D69A2B',
    surfaceTint: '#FFF8E8',
    defaultMotif: 'SCROLL_ARCHIVE',
  },
  'HUE-03': {
    stationId: 'HUE-03',
    domain: 'IMPERIAL_ARCHITECTURE',
    badgeLabel: 'Kiến trúc Đại Nội Huế',
    environmentCaption: 'Kinh thành · Hoàng thành · Tử Cấm thành',
    primaryColor: '#9C2824',
    accentColor: '#F5BF53',
    surfaceTint: '#FFF8E8',
    defaultMotif: 'IMPERIAL_GATE',
  },
  'HUE-04': {
    stationId: 'HUE-04',
    domain: 'HERITAGE_ARCHIVE',
    badgeLabel: 'Ký ức Lịch sử & Nhân vật Huế',
    environmentCaption: 'Làng Dương Nỗ · Trường Quốc Học · Phong trào yêu nước (1885–1945)',
    primaryColor: '#8B3A2B',
    accentColor: '#D9A441',
    surfaceTint: '#FFF9ED',
    defaultMotif: 'SCROLL_ARCHIVE',
  },
  'HUE-05': {
    stationId: 'HUE-05',
    domain: 'FOLK_CRAFT',
    badgeLabel: 'Làng nghề & Mỹ thuật dân gian',
    environmentCaption: 'Xưởng tranh Làng Sình · Hoa giấy Thanh Tiên · Đúc đồng Phường Đúc · Nón lá',
    primaryColor: '#A8422D',
    accentColor: '#F5BF53',
    surfaceTint: '#FFF8E8',
    defaultMotif: 'WOODBLOCK_PRINT',
  },
  'HUE-06': {
    stationId: 'HUE-06',
    domain: 'HUE_CULTURE',
    badgeLabel: 'Văn hóa & Thanh âm xứ Huế',
    environmentCaption: 'Nhà rường cổ · Ca Huế · Nhạc cụ dân tộc · Tiếng địa phương Huế',
    primaryColor: '#5B3E8C',
    accentColor: '#F5BF53',
    surfaceTint: '#FAF5FF',
    defaultMotif: 'ZITHER_DAN_TRANH',
  },
  'HUE-07': {
    stationId: 'HUE-07',
    domain: 'NATURE_ECOLOGY',
    badgeLabel: 'Thiên nhiên & Sinh thái Huế',
    environmentCaption: 'Vườn quốc gia Bạch Mã → Sông Hương → Đầm phá Tam Giang – Cầu Hai',
    primaryColor: '#28584C',
    accentColor: '#559B72',
    surfaceTint: '#F2FBF5',
    defaultMotif: 'MOUNTAIN_PEAK',
  },
  'HUE-08': {
    stationId: 'HUE-08',
    domain: 'SUSTAINABLE_CITY',
    badgeLabel: 'Đô thị Di sản Xanh & Tương lai',
    environmentCaption: 'Cân bằng Di sản · Môi trường · Kinh tế · Cộng đồng bên bờ Sông Hương',
    primaryColor: '#28584C',
    accentColor: '#3BA3C8',
    surfaceTint: '#F0F9FC',
    defaultMotif: 'HERITAGE_CITYSCAPE',
  },
};

const MISSION_CUE_MAP: Readonly<Record<string, Omit<MissionVisualCue, 'missionId'>>> = {
  H04_M01: {
    stationId: 'HUE-04',
    specimenTag: 'Phòng trưng bày Sử liệu Huế',
    caption: 'Quan sát tủ tư liệu Làng Dương Nỗ, Trường Quốc Học và truyền thống yêu nước xứ Huế',
    motif: 'SCROLL_ARCHIVE',
    primaryColor: '#8B3A2B',
    accentColor: '#D9A441',
    highlights: ['Làng Dương Nỗ', 'Trường Quốc Học Huế', 'Phong trào chống thuế 1908'],
  },
  H04_M02: {
    stationId: 'HUE-04',
    specimenTag: 'Hồ sơ Nhân vật & Di tích',
    caption: 'Phân loại chính xác các nhân vật yêu nước tiêu biểu và di tích lưu niệm trên đất Huế',
    motif: 'IMPERIAL_GATE',
    primaryColor: '#8B3A2B',
    accentColor: '#194C42',
    highlights: ['Phan Bội Châu', 'Nguyễn Tất Thành', '112 Mai Thúc Loan'],
  },
  H04_M03: {
    stationId: 'HUE-04',
    specimenTag: 'Dấu chân tuổi trẻ tại Huế',
    caption: 'Lần theo 3 điểm di tích lưu niệm gắn với 10 năm tuổi thơ và niên thiếu của Nguyễn Tất Thành',
    motif: 'SCROLL_ARCHIVE',
    primaryColor: '#795039',
    accentColor: '#D9A441',
    highlights: ['112 Mai Thúc Loan', 'Nhà lưu niệm Dương Nỗ', 'Trường Quốc Học (1908)'],
  },
  H04_M04: {
    stationId: 'HUE-04',
    specimenTag: 'Trục thời gian 1885–1945',
    caption: 'Phục dựng trình tự các sự kiện yêu nước và cách mạng tiêu biểu tại Thừa Thiên Huế',
    motif: 'SCROLL_ARCHIVE',
    primaryColor: '#8B3A2B',
    accentColor: '#F28B30',
    highlights: ['Kinh thành Huế 1885', 'Quốc Học 1896', 'Chống thuế 1908', 'Tháng Tám 1945'],
  },
  H04_M05: {
    stationId: 'HUE-04',
    specimenTag: 'Gìn giữ Ký ức Lịch sử',
    caption: 'Ứng xử văn minh tại di tích lưu niệm và lan tỏa kiến thức lịch sử từ nguồn tin cậy',
    motif: 'IMPERIAL_GATE',
    primaryColor: '#194C42',
    accentColor: '#D9A441',
    highlights: ['Bảo vệ hiện vật di tích', 'Kiểm chứng nguồn GDĐP', 'Trách nhiệm thế hệ trẻ'],
  },
  H05_M01: {
    stationId: 'HUE-05',
    specimenTag: 'Bản đồ làng nghề Huế',
    caption: 'Khám phá tinh hoa làng nghề truyền thống bên bờ sông Hương và phá Tam Giang',
    motif: 'CRAFT_LOTUS',
    primaryColor: '#A8422D',
    accentColor: '#F5BF53',
    highlights: ['Nón lá bài thơ', 'Hoa giấy Thanh Tiên', 'Đúc đồng Phường Đúc', 'Gốm Phước Tích'],
  },
  H05_M02: {
    stationId: 'HUE-05',
    specimenTag: 'Nghệ thuật mộc bản Làng Sình',
    caption: 'Quan sát ván khắc gỗ mít, giấy dó quét điệp và sắc màu tự nhiên từ lá cây',
    motif: 'WOODBLOCK_PRINT',
    primaryColor: '#A8422D',
    accentColor: '#E98B59',
    highlights: ['Giấy dó quét điệp', 'Ván khắc gỗ mít', 'Màu tự nhiên từ lá & vỏ sò'],
  },
  H05_M03: {
    stationId: 'HUE-05',
    specimenTag: 'Xưởng sáng tác Tranh Làng Sình',
    caption: 'Tô màu trên khuôn in dân gian bằng bảng màu thiên nhiên xứ Huế',
    motif: 'WOODBLOCK_PRINT',
    primaryColor: '#9C2824',
    accentColor: '#F5BF53',
    highlights: ['Khuôn in truyền thống', '5 sắc màu tự nhiên', 'Lưu giữ trong Hộ chiếu'],
  },
  H05_M04: {
    stationId: 'HUE-05',
    specimenTag: 'Kho tàng Lễ hội & Phong tục',
    caption: 'Phân biệt lễ hội truyền thống, tín ngưỡng dân gian và nét đẹp văn hóa Huế',
    motif: 'CRAFT_LOTUS',
    primaryColor: '#B45309',
    accentColor: '#F5BF53',
    highlights: ['Lễ hội Điện Hòn Chén', 'Đua ghe truyền thống', 'Vật làng Sình'],
  },
  H05_M05: {
    stationId: 'HUE-05',
    specimenTag: 'Người giữ lửa làng nghề',
    caption: 'Xử lí tình huống thực tế để bảo tồn và phát triển nghề thủ công bền vững',
    motif: 'POTTERY_VESSEL',
    primaryColor: '#28584C',
    accentColor: '#E98B59',
    highlights: ['Trải nghiệm du lịch xanh', 'Truyền nghề cho thế hệ trẻ', 'Bảo vệ môi trường làng nghề'],
  },
  H06_M01: {
    stationId: 'HUE-06',
    specimenTag: 'Truyện dân gian & Ca dao xứ Huế',
    caption: 'Khám phá kho tàng truyền thuyết, cổ tích và những câu ca dao gắn với địa danh cố đô',
    motif: 'SCROLL_ARCHIVE',
    primaryColor: '#5B3E8C',
    accentColor: '#F5BF53',
    highlights: ['Truyền thuyết Chùa Thiên Mụ', 'Sự tích Hòn Lớn – Túy Vân', 'Ca dao Hồ Tịnh Tâm & Cầu Trường Tiền'],
  },
  H06_M02: {
    stationId: 'HUE-06',
    specimenTag: 'Từ điển Phương ngữ Huế',
    caption: 'Giải mã những từ ngữ mộc mạc, gần gũi và giàu nhạc điệu của người dân xứ Huế',
    motif: 'SCROLL_ARCHIVE',
    primaryColor: '#5B3E8C',
    accentColor: '#E98B59',
    highlights: ['Mô · Tê · Răng · Rứa', 'Ngôn ngữ giao tiếp thân thương', 'Lưu sổ tay từ vựng'],
  },
  H06_M03: {
    stationId: 'HUE-06',
    specimenTag: 'Thư phòng Văn học viết xứ Huế',
    caption: 'Khám phá tác giả, tác phẩm văn học trung đại và hiện đại gắn bó với vùng đất Huế',
    motif: 'SCROLL_ARCHIVE',
    primaryColor: '#6C3483',
    accentColor: '#F5BF53',
    highlights: ['Đào Duy Từ · Nguyễn Cư Trinh', 'Ưng Bình Thúc Giạ Thị · Thanh Tịnh', 'Kí, truyện & thơ ca xứ Huế'],
  },
  H06_M04: {
    stationId: 'HUE-06',
    specimenTag: 'Chiếc hộp Âm thanh xứ Huế',
    caption: 'Nhận diện Hò, Lí, Ca Huế, Nhã nhạc cung đình và dòng chảy tân nhạc trên đất Huế',
    motif: 'DRUM_CA_HUE',
    primaryColor: '#5B3E8C',
    accentColor: '#3BA3C8',
    highlights: ['Hò · Lí · Ca Huế · Nhã nhạc', 'Nguyễn Văn Thương · Trịnh Công Sơn', 'Di sản âm nhạc cố đô'],
  },
  H06_M05: {
    stationId: 'HUE-06',
    specimenTag: 'Dàn nhạc Dân tộc xứ Huế',
    caption: 'Phân loại các nhóm nhạc cụ dây, hơi và gõ trong sinh hoạt âm nhạc truyền thống Huế',
    motif: 'ZITHER_DAN_TRANH',
    primaryColor: '#6C3483',
    accentColor: '#F5BF53',
    highlights: ['Nhóm dây: Đàn tam, tì bà, nhị, nguyệt', 'Nhóm hơi: Sáo trúc', 'Nhóm gõ: Phách, sênh tiền, trống bế'],
  },
  H06_M06: {
    stationId: 'HUE-06',
    specimenTag: 'Sứ giả Văn hóa xứ Huế',
    caption: 'Thiết kế thẻ giới thiệu văn hóa, tiếng Huế, văn học hoặc âm nhạc gửi bạn bè bốn phương',
    motif: 'NHA_RUONG_ROOF',
    primaryColor: '#28584C',
    accentColor: '#F5BF53',
    highlights: ['Chọn biểu tượng văn hóa', 'Viết lời mời trân trọng', 'Ghi rõ nguồn GDĐP Huế'],
  },
  H07_M01: {
    stationId: 'HUE-07',
    specimenTag: 'Lát cắt Địa hình Tây → Đông',
    caption: 'Quan sát địa hình dốc bậc thang từ dãy Trường Sơn xuống đồng bằng, đầm phá và Biển Đông',
    motif: 'MOUNTAIN_PEAK',
    primaryColor: '#28584C',
    accentColor: '#559B72',
    highlights: ['Núi cao phía Tây', 'Đồi gò trung du', 'Đồng bằng & Đầm phá', 'Biển Đông'],
  },
  H07_M02: {
    stationId: 'HUE-07',
    specimenTag: 'Hành trình Dòng nước Sông Hương',
    caption: 'Theo dấu giọt nước từ thượng nguồn Bạch Mã xuôi qua đồng bằng ra phá Tam Giang',
    motif: 'PERFUME_RIVER',
    primaryColor: '#1F7A8C',
    accentColor: '#559B72',
    highlights: ['Thượng nguồn núi rừng', 'Dòng Sông Hương thơ mộng', 'Hệ đầm phá lớn nhất Đông Nam Á'],
  },
  H07_M03: {
    stationId: 'HUE-07',
    specimenTag: 'Bản đồ Khoáng sản & Đất đai',
    caption: 'Phân loại tài nguyên khoáng sản và các nhóm đất đặc trưng của tỉnh Thừa Thiên Huế',
    motif: 'MINERAL_CRYSTAL',
    primaryColor: '#9C5A1B',
    accentColor: '#F5BF53',
    highlights: ['Đá vôi & Cát thủy tinh', 'Nước khoáng nóng', 'Đất phù sa & Đất feralit'],
  },
  H07_M04: {
    stationId: 'HUE-07',
    specimenTag: 'Trạm Khí tượng Nhiệt – Ẩm Huế',
    caption: 'Đọc biểu đồ lượng mưa và nhiệt độ để nhận biết mùa mưa thu – đông đặc trưng xứ Huế',
    motif: 'CLIMATE_SUN_RAIN',
    primaryColor: '#1F7A8C',
    accentColor: '#E98B59',
    highlights: ['Biểu đồ nhiệt độ – lượng mưa', 'Mùa mưa lệch thu – đông', 'Thích ứng thiên tai'],
  },
  H07_M05: {
    stationId: 'HUE-07',
    specimenTag: 'Rừng Bạch Mã & Đa dạng sinh học',
    caption: 'Nhận diện các loài động thực vật quý hiếm tại Vườn quốc gia Bạch Mã và vùng ngập mặn',
    motif: 'WILDLIFE_FOREST',
    primaryColor: '#2D6A4F',
    accentColor: '#559B72',
    highlights: ['VQG Bạch Mã', 'Sao la · Vọc chà vá chân nâu', 'Hệ sinh thái rừng ngập mặn'],
  },
  H07_M06: {
    stationId: 'HUE-07',
    specimenTag: 'Hệ sinh thái Đầm phá Tam Giang',
    caption: 'Khám phá nguồn lợi thủy sản nước lợ và vai trò điều hòa khí hậu của đầm phá',
    motif: 'LAGOON_WAVE',
    primaryColor: '#1F7A8C',
    accentColor: '#F5BF53',
    highlights: ['Phá Tam Giang – Cầu Hai', 'Rừng ngập mặn Rú Chá', 'Sinh kế bền vững ngư dân'],
  },
  H07_M07: {
    stationId: 'HUE-07',
    specimenTag: 'Đại sứ Bảo vệ Thiên nhiên Huế',
    caption: 'Đề xuất hành động ứng phó biến đổi khí hậu và bảo tồn sinh cảnh xanh sạch đẹp',
    motif: 'GREEN_PARK',
    primaryColor: '#28584C',
    accentColor: '#559B72',
    highlights: ['Giảm rác thải nhựa', 'Trồng cây giữ rừng', 'Bảo vệ nguồn nước sông Hương'],
  },
  H08_M01: {
    stationId: 'HUE-08',
    specimenTag: 'Nhịp sống Dân cư & Đô thị',
    caption: 'Khám phá đặc điểm phân bố dân cư giữa vùng đồng bằng ven sông và miền núi phía Tây',
    motif: 'POPULATION_PEOPLE',
    primaryColor: '#28584C',
    accentColor: '#E98B59',
    highlights: ['Cộng đồng Kinh, Tà Ôi, Cơ Tu', 'Đô thị di sản trung tâm', 'Vùng ven đầm phá & miền núi'],
  },
  H08_M02: {
    stationId: 'HUE-08',
    specimenTag: 'Phòng Phân tích Dân số & Lao động',
    caption: 'Đọc số liệu cơ cấu dân số, nguồn lao động và chuyển dịch việc làm tại Huế',
    motif: 'POPULATION_PEOPLE',
    primaryColor: '#1D4E89',
    accentColor: '#F5BF53',
    highlights: ['Biểu đồ cơ cấu dân số', 'Nguồn nhân lực trẻ', 'Đào tạo nghề gắn di sản'],
  },
  H08_M03: {
    stationId: 'HUE-08',
    specimenTag: 'Kinh tế Xanh & Du lịch Di sản',
    caption: 'Phân tích các ngành kinh tế mũi nhọn: dịch vụ – du lịch văn hóa, công nghiệp xanh và nông nghiệp',
    motif: 'HERITAGE_CITYSCAPE',
    primaryColor: '#28584C',
    accentColor: '#3BA3C8',
    highlights: ['Du lịch di sản & sinh thái', 'Kinh tế biển đầm phá', 'Chuyển đổi số đô thị'],
  },
  H08_M04: {
    stationId: 'HUE-08',
    specimenTag: 'Văn minh Đô thị & Bảo vệ Môi trường',
    caption: 'Giải quyết tình huống thực tế về giữ gìn cảnh quan xanh – sạch – sáng tại cố đô',
    motif: 'GREEN_PARK',
    primaryColor: '#2D6A4F',
    accentColor: '#559B72',
    highlights: ['Chủ Nhật Xanh Huế', 'Giao thông xanh thân thiện', 'Giữ gìn di tích sạch đẹp'],
  },
  H08_M05: {
    stationId: 'HUE-08',
    specimenTag: 'Công dân Trẻ Thành phố Di sản',
    caption: 'Kết nối truyền thống và sáng tạo để quảng bá hình ảnh Huế văn minh, nhân ái',
    motif: 'HERITAGE_CITYSCAPE',
    primaryColor: '#28584C',
    accentColor: '#F5BF53',
    highlights: ['Ứng xử văn minh du lịch', 'Bảo tồn bản sắc văn hóa', 'Sáng tạo vì cộng đồng'],
  },
  H08_M06: {
    stationId: 'HUE-08',
    specimenTag: 'Kiến trúc sư Huế Tương lai',
    caption: 'Quy hoạch mô hình đô thị di sản 100 điểm cân bằng giữa bảo tồn và phát triển bền vững',
    motif: 'HERITAGE_CITYSCAPE',
    primaryColor: '#28584C',
    accentColor: '#F5BF53',
    highlights: ['5 mốc đô thị hóa Huế', 'Ngân sách mô phỏng 100đ', '4 chỉ số phát triển bền vững'],
  },
};

export function getStationVisualSpec(stationId: string): StationVisualSpec {
  return (
    STATION_VISUAL_SPECS[stationId] ?? {
      stationId,
      domain: 'HERITAGE_ARCHIVE',
      badgeLabel: 'Di sản Huế',
      environmentCaption: 'Không gian học tập di sản Thừa Thiên Huế',
      primaryColor: '#28584C',
      accentColor: '#F5BF53',
      surfaceTint: '#FFF8E8',
      defaultMotif: 'SCROLL_ARCHIVE',
    }
  );
}

export function getMissionVisualCue(missionId: string, stationId?: string): MissionVisualCue {
  const exact = MISSION_CUE_MAP[missionId];
  if (exact) {
    return { missionId, ...exact };
  }
  const stationSpec = getStationVisualSpec(stationId ?? 'HUE-05');
  return {
    missionId,
    stationId: stationSpec.stationId,
    specimenTag: stationSpec.badgeLabel,
    caption: stationSpec.environmentCaption,
    motif: stationSpec.defaultMotif,
    primaryColor: stationSpec.primaryColor,
    accentColor: stationSpec.accentColor,
    highlights: [stationSpec.badgeLabel],
  };
}

export function getItemVisualGlyph(label: string, description = ''): VisualMotifKey {
  const text = `${label} ${description}`.toLowerCase();
  if (text.includes('đàn tranh') || text.includes('đàn bầu') || text.includes('dây gảy')) {
    return 'ZITHER_DAN_TRANH';
  }
  if (text.includes('đàn nguyệt') || text.includes('tì bà') || text.includes('đàn nhị')) {
    return 'LUTE_MOON';
  }
  if (text.includes('sáo') || text.includes('kèn') || text.includes('bộ hơi')) {
    return 'FLUTE_BAMBOO';
  }
  if (text.includes('trống') || text.includes('ca huế') || text.includes('nhã nhạc') || text.includes('phách')) {
    return 'DRUM_CA_HUE';
  }
  if (text.includes('tranh') || text.includes('mộc bản') || text.includes('làng sình') || text.includes('giấy dó')) {
    return 'WOODBLOCK_PRINT';
  }
  if (text.includes('hoa giấy') || text.includes('nón') || text.includes('sen') || text.includes('lễ hội')) {
    return 'CRAFT_LOTUS';
  }
  if (text.includes('gốm') || text.includes('đúc đồng') || text.includes('chum') || text.includes('hiện vật')) {
    return 'POTTERY_VESSEL';
  }
  if (text.includes('nhà rường') || text.includes('áo dài') || text.includes('ẩm thực') || text.includes('nhà vườn')) {
    return 'NHA_RUONG_ROOF';
  }
  if (text.includes('núi') || text.includes('bạch mã') || text.includes('trường sơn') || text.includes('địa hình')) {
    return 'MOUNTAIN_PEAK';
  }
  if (text.includes('sông hương') || text.includes('sông') || text.includes('nước chảy')) {
    return 'PERFUME_RIVER';
  }
  if (text.includes('đầm phá') || text.includes('tam giang') || text.includes('biển') || text.includes('rú chá')) {
    return 'LAGOON_WAVE';
  }
  if (text.includes('vọc') || text.includes('sao la') || text.includes('rừng') || text.includes('động vật') || text.includes('sinh học')) {
    return 'WILDLIFE_FOREST';
  }
  if (text.includes('khoáng') || text.includes('đá vôi') || text.includes('cát') || text.includes('đất')) {
    return 'MINERAL_CRYSTAL';
  }
  if (text.includes('mưa') || text.includes('nhiệt độ') || text.includes('khí hậu') || text.includes('bão')) {
    return 'CLIMATE_SUN_RAIN';
  }
  if (text.includes('dân số') || text.includes('dân cư') || text.includes('lao động') || text.includes('cộng đồng')) {
    return 'POPULATION_PEOPLE';
  }
  if (text.includes('đô thị') || text.includes('kinh tế') || text.includes('hạ tầng') || text.includes('quy hoạch')) {
    return 'HERITAGE_CITYSCAPE';
  }
  if (text.includes('công viên') || text.includes('xanh') || text.includes('môi trường') || text.includes('rác')) {
    return 'GREEN_PARK';
  }
  if (text.includes('đại nội') || text.includes('hoàng thành') || text.includes('ngọ môn') || text.includes('di tích')) {
    return 'IMPERIAL_GATE';
  }
  return 'SCROLL_ARCHIVE';
}
