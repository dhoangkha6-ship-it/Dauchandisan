/**
 * V17.0 FINAL — Shared GitHub Asset Catalog (`src/dauchandisan/`).
 *
 * Single source of truth linking the 320 verified GitHub commit `8414594` assets
 * (`00 ban do`, `01 truong fpt`, `03 boi canh 8 tram`, `04 hoc lieu 45 nhiem vu`,
 * `05 dich vu tham quan`, `07 phuong tien`, `08 trang phuc phu kien`)
 * to scenes, stations, missions, services, vehicles, and costumes.
 *
 * URL policy:
 * - Preserves exact lowercase, spaces, no-diacritics folder names and original filenames.
 * - Uses single per-segment `encodeURIComponent` — NEVER double-encodes `%25`.
 * - Served locally in both Vite dev (`/src/dauchandisan/...`) and production (`dist/src/dauchandisan/...`).
 * - Never fetches from GitHub Raw at runtime.
 */

export type V17AssetFunctionalType =
  | 'REAL_REFERENCE'
  | 'GAME_ENVIRONMENT'
  | 'EDUCATIONAL_RESOURCE'
  | 'MAP_REFERENCE'
  | 'GIS_DATA'
  | 'CHARACTER_SPRITE'
  | 'VEHICLE_REFERENCE'
  | 'INTERACTIVE_OBJECT'
  | 'COSTUME'
  | 'AUDIO_RESOURCE'
  | 'VIDEO_REFERENCE';

export interface CuratedAssetEntry {
  assetId: string;
  originalPath: string;
  publicUrl: string;
  title: string;
  caption: string;
  functionalType: V17AssetFunctionalType;
  stationId?: string;
  missionIds?: readonly string[];
  verificationStatus: 'VERIFIED' | 'NEED_VERIFICATION';
}

/**
 * Encodes a workspace-relative path (e.g. `src/dauchandisan/01 truong fpt/Góc F-Star giữa dải ngân hà.png`)
 * into a clean root-relative URL with single per-segment RFC-3986 encoding.
 */
export function encodeDauChanAssetUrl(relativePath: string): string {
  const clean = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  return (
    '/' +
    clean
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/')
  );
}

/**
 * Curated primary architectural backdrop references from `src/dauchandisan/03 boi canh 8 tram/`
 * for all 8 Hue heritage stations (used alongside hand-painted plates and authentic station galleries).
 */
export const STATION_VERIFIED_BACKDROPS: Readonly<Record<string, CuratedAssetEntry>> = {
  'HUE-01': {
    assetId: 'v17_env_hue01_phu_dien',
    originalPath: 'src/dauchandisan/03 boi canh 8 tram/thap phu dien/Thap-Phu-Dien-03.jpg',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/03 boi canh 8 tram/thap phu dien/Thap-Phu-Dien-03.jpg'),
    title: 'Tháp Chăm Phú Diên (Trạm 01)',
    caption: 'Kiến trúc gạch Chăm cổ hơn 1.200 năm từng vùi sâu dưới đồi cát ven biển Phú Vang.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'HUE-01',
    verificationStatus: 'VERIFIED',
  },
  'HUE-02': {
    assetId: 'v17_env_hue02_huyen_tran',
    originalPath: 'src/dauchandisan/03 boi canh 8 tram/trung tam van hoa huyen tran/Ảnh chụp màn hình 2026-12-10 143254.png',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/03 boi canh 8 tram/trung tam van hoa huyen tran/Ảnh chụp màn hình 2026-12-10 143254.png',
    ),
    title: 'Trung tâm Văn hóa Huyền Trân (Trạm 02)',
    caption: 'Không gian đền thờ Công chúa Huyền Trân dưới chân núi Ngũ Phong — biểu tượng mở cõi Thuận Hóa.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'HUE-02',
    verificationStatus: 'VERIFIED',
  },
  'HUE-03': {
    assetId: 'v17_env_hue03_dai_noi',
    originalPath: 'src/dauchandisan/03 boi canh 8 tram/dai noi hue/dji0404-hdr-17085894986041251515939.jpg',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/03 boi canh 8 tram/dai noi hue/dji0404-hdr-17085894986041251515939.jpg',
    ),
    title: 'Đại Nội – Hoàng thành Huế (Trạm 03)',
    caption: 'Toàn cảnh Ngọ Môn – Lầu Ngũ Phụng và hệ thống 3 vòng thành Kinh thành Huế.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'HUE-03',
    verificationStatus: 'VERIFIED',
  },
  'HUE-04': {
    assetId: 'v17_env_hue04_bao_tang_hcm',
    originalPath: 'src/dauchandisan/03 boi canh 8 tram/bao tang ho chi minh/bao-tang-ho-chi-minh-hue-03.jpg',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/03 boi canh 8 tram/bao tang ho chi minh/bao-tang-ho-chi-minh-hue-03.jpg',
    ),
    title: 'Bảo tàng Hồ Chí Minh TP. Huế (Trạm 04)',
    caption: 'Không gian lưu giữ tư liệu và hiện vật lịch sử về thời niên thiếu Chủ tịch Hồ Chí Minh tại Huế.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'HUE-04',
    verificationStatus: 'VERIFIED',
  },
  'HUE-05': {
    assetId: 'v17_env_hue05_lang_sinh',
    originalPath: 'src/dauchandisan/03 boi canh 8 tram/tranh lang sinh/Lang-Sinh-Hue-7.jpg',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/03 boi canh 8 tram/tranh lang sinh/Lang-Sinh-Hue-7.jpg'),
    title: 'Làng tranh dân gian Làng Sình (Trạm 05)',
    caption: 'Xưởng in mộc bản và phơi tranh dân gian truyền thống hơn 400 năm bên sông Hương.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'HUE-05',
    verificationStatus: 'VERIFIED',
  },
  'HUE-06': {
    assetId: 'v17_env_hue06_ben_toa_kham',
    originalPath: 'src/dauchandisan/03 boi canh 8 tram/ben thuyen toa kham/du-thuyen-hue-song-huong.jpg',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/03 boi canh 8 tram/ben thuyen toa kham/du-thuyen-hue-song-huong.jpg',
    ),
    title: 'Bến thuyền Tòa Khâm — Sông Hương (Trạm 06)',
    caption: 'Bến thuyền rồng truyền thống gắn với không gian diễn xướng Ca Huế trên dòng Hương Giang.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'HUE-06',
    verificationStatus: 'VERIFIED',
  },
  'HUE-07': {
    assetId: 'v17_env_hue07_ru_cha',
    originalPath: 'src/dauchandisan/03 boi canh 8 tram/ru cha tam giang/ru-cha-2.jpg',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/03 boi canh 8 tram/ru cha tam giang/ru-cha-2.jpg'),
    title: 'Rừng ngập mặn Rú Chá — Phá Tam Giang (Trạm 07)',
    caption: 'Hệ sinh thái rừng ngập mặn nguyên sinh quý giá chắn sóng cho vùng đầm phá Tam Giang – Cầu Hai.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'HUE-07',
    verificationStatus: 'VERIFIED',
  },
  'HUE-08': {
    assetId: 'v17_env_hue08_thuong_bac',
    originalPath: 'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/dinhthuongbac__5_.jpg',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/dinhthuongbac__5_.jpg',
    ),
    title: 'Công viên Thương Bạc & Đình Thương Bạc (Trạm 08)',
    caption: 'Không gian đô thị di sản ven bờ Bắc sông Hương — kết nối lịch sử với Huế đương đại.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'HUE-08',
    verificationStatus: 'VERIFIED',
  },
};

/**
 * Authentic tourist service references from `src/dauchandisan/05 dich vu tham quan/`
 * for the 4 independent service locations around Đại Nội Huế (HUE-03).
 */
export const HUE03_SERVICE_REFERENCES: Readonly<
  Record<'03B_HATS' | '03C_AODAI' | '03E_TICKET' | '03F_VENDING', readonly CuratedAssetEntry[]>
> = {
  '03B_HATS': [
    {
      assetId: 'v17_svc_nonla_01',
      originalPath: 'src/dauchandisan/05 dich vu tham quan/cua hang non la/Ảnh chụp màn hình 2026-12-10 140038.png',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/05 dich vu tham quan/cua hang non la/Ảnh chụp màn hình 2026-12-10 140038.png',
      ),
      title: 'Cửa hàng Nón lá Huế khu vực Đại Nội',
      caption: 'Quầy trưng bày nón lá truyền thống, nón bài thơ và nón lá vẽ họa tiết cố đô.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-03',
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_svc_nonla_02',
      originalPath: 'src/dauchandisan/05 dich vu tham quan/cua hang non la/Ảnh chụp màn hình 2026-12-10 140109.png',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/05 dich vu tham quan/cua hang non la/Ảnh chụp màn hình 2026-12-10 140109.png',
      ),
      title: 'Góc trưng bày Nón lá & lưu niệm Huế',
      caption: 'Không gian tham khảo cho gian hàng Nón lá trong trò chơi.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-03',
      verificationStatus: 'VERIFIED',
    },
  ],
  '03C_AODAI': [
    {
      assetId: 'v17_svc_aodai_01',
      originalPath: 'src/dauchandisan/05 dich vu tham quan/cua hang ao dai/Ảnh chụp màn hình 2026-12-10 140034.png',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/05 dich vu tham quan/cua hang ao dai/Ảnh chụp màn hình 2026-12-10 140034.png',
      ),
      title: 'Cửa hàng cho thuê Áo dài Huế',
      caption: 'Dịch vụ thuê áo dài truyền thống nam/nữ trước cổng Hoàng thành Huế.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-03',
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_svc_aodai_02',
      originalPath: 'src/dauchandisan/05 dich vu tham quan/cua hang ao dai/Ảnh chụp màn hình 2026-12-10 140120.png',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/05 dich vu tham quan/cua hang ao dai/Ảnh chụp màn hình 2026-12-10 140120.png',
      ),
      title: 'Giá treo Áo dài Huế đa sắc',
      caption: 'Các gam màu truyền thống: tím Huế, trắng, xanh ngọc, đỏ son, vàng cung đình.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-03',
      verificationStatus: 'VERIFIED',
    },
  ],
  '03E_TICKET': [
    {
      assetId: 'v17_svc_ticket_01',
      originalPath: 'src/dauchandisan/05 dich vu tham quan/quay ban ve/Ảnh chụp màn hình 2026-12-10 140303.png',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/05 dich vu tham quan/quay ban ve/Ảnh chụp màn hình 2026-12-10 140303.png',
      ),
      title: 'Quầy bán vé tham quan Đại Nội Huế',
      caption: 'Quầy phát vé vào cổng Ngọ Môn — học sinh THCS tham gia trải nghiệm học tập nhận vé mô phỏng 0 xu.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-03',
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_svc_ticket_02',
      originalPath: 'src/dauchandisan/05 dich vu tham quan/quay ban ve/Ảnh chụp màn hình 2026-12-10 140254.png',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/05 dich vu tham quan/quay ban ve/Ảnh chụp màn hình 2026-12-10 140254.png',
      ),
      title: 'Lối kiểm soát vé vào Hoàng thành',
      caption: 'Khu vực xuất trình vé trước khi bước qua Ngọ Môn.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-03',
      verificationStatus: 'VERIFIED',
    },
  ],
  '03F_VENDING': [
    {
      assetId: 'v17_svc_vending_01',
      originalPath: 'src/dauchandisan/05 dich vu tham quan/may ban nuoc/BAN-GIAO-MAY-HUE-04-02-1024x683.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/05 dich vu tham quan/may ban nuoc/BAN-GIAO-MAY-HUE-04-02-1024x683.jpg',
      ),
      title: 'Máy bán nước tự động tại điểm di tích Huế',
      caption: 'Máy bán nước giải khát tự động phục vụ khách tham quan khu vực Đại Nội.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-03',
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_svc_vending_02',
      originalPath: 'src/dauchandisan/05 dich vu tham quan/may ban nuoc/1663576489879-bán nước tự động.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/05 dich vu tham quan/may ban nuoc/1663576489879-bán nước tự động.jpg',
      ),
      title: 'Trạm nước giải khát công cộng',
      caption: 'Ảnh thực tế minh họa cho quầy nước tự động trong trò chơi.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-03',
      verificationStatus: 'VERIFIED',
    },
  ],
};

/**
 * Curated authentic educational resources from `src/dauchandisan/04 hoc lieu 45 nhiem vu/`
 * mapped accurately to Stations HUE-01..HUE-07 (HUE-08 currently relies on `03 boi canh 8 tram/cong vien thuong bac/`
 * because `tram 8` is not yet uploaded on GitHub — clearly marked without fabricating images).
 */
export const STATION_EDUCATIONAL_GALLERIES: Readonly<Record<string, readonly CuratedAssetEntry[]>> = {
  'HUE-01': [
    {
      assetId: 'v17_edu_h01_con_rang',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/58Conrang01.jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/58Conrang01.jpg'),
      title: 'Di chỉ khảo cổ Cồn Ràng',
      caption: 'Tư liệu khai quật khu mộ chum văn hóa Sa Huỳnh tại Cồn Ràng (Thừa Thiên Huế).',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-01',
      missionIds: ['H01_M02', 'H01_M03'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h01_riu_da',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/riu-da-94.webp',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/riu-da-94.webp'),
      title: 'Rìu đá tiền sử',
      caption: 'Hiện vật công cụ đá thời kỳ sơ sử phát hiện tại miền Trung Việt Nam.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-01',
      missionIds: ['H01_M01'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h01_be_tho_van_trach_hoa',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/BeThoVanTrachHoa.jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/BeThoVanTrachHoa.jpg'),
      title: 'Bệ thờ Vân Trạch Hòa (Văn hóa Chăm Pa)',
      caption: 'Tác phẩm điêu khắc đá Chăm Pa tiêu biểu tìm thấy tại Huế.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-01',
      missionIds: ['H01_M04', 'H01_M05'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h01_thanh_loi',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/ditichthanhLoi-TTHue.jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/ditichthanhLoi-TTHue.jpg'),
      title: 'Di tích Thành Lồi — Thừa Thiên Huế',
      caption: 'Dấu tích thành cổ Chăm Pa trên đất Huế.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-01',
      missionIds: ['H01_M04', 'H01_M05'],
      verificationStatus: 'VERIFIED',
    },
  ],
  'HUE-02': [
    {
      assetId: 'v17_edu_h02_huyen_tran',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/HuyenTran.jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/HuyenTran.jpg'),
      title: 'Tượng Công chúa Huyền Trân',
      caption: 'Nhân vật lịch sử gắn với sự kiện sáp nhập Châu Ô – Châu Lý thành vùng đất Thuận Hóa năm 1306.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-02',
      missionIds: ['H02_M01', 'H02_M02'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h02_quang_trung',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/Quang_Trung_statue_02.jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/Quang_Trung_statue_02.jpg'),
      title: 'Tượng đài Hoàng đế Quang Trung tại Núi Bân',
      caption: 'Di tích lịch sử nơi Nguyễn Huệ lên ngôi Hoàng đế năm 1788 trước khi tiến quân ra Bắc.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-02',
      missionIds: ['H02_M03', 'H02_M04'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h02_nui_ban',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/Nui-Ban-02.jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/Nui-Ban-02.jpg'),
      title: 'Di tích lịch sử Núi Bân — Huế',
      caption: 'Không gian Đàn tế Nam Giao thời Tây Sơn gắn với mốc son Phú Xuân.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-02',
      missionIds: ['H02_M04', 'H02_M05'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h02_bando_thuan_hoa',
      originalPath: 'src/dauchandisan/00 ban do/ban do lich su/thuan-hoa-thua-tuyen-son-xuyen-hinh-the-chi-do-083657-150124-84.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/00 ban do/ban do lich su/thuan-hoa-thua-tuyen-son-xuyen-hinh-the-chi-do-083657-150124-84.jpg',
      ),
      title: 'Bản đồ lịch sử Thuận Hóa thừa tuyên',
      caption: 'Tư liệu bản đồ cổ minh họa địa thế sông núi vùng đất Thuận Hóa xưa.',
      functionalType: 'MAP_REFERENCE',
      stationId: 'HUE-02',
      missionIds: ['H02_M01', 'H02_M03'],
      verificationStatus: 'VERIFIED',
    },
  ],
  'HUE-03': [
    {
      assetId: 'v17_edu_h03_dien_thai_hoa',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/4454-dien-thai-hoa--trai-tim-quyen-luc-cua-dai-noi-hue-012627.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/4454-dien-thai-hoa--trai-tim-quyen-luc-cua-dai-noi-hue-012627.jpg',
      ),
      title: 'Điện Thái Hòa — Trung tâm Hoàng thành Huế',
      caption: 'Ngôi điện quan trọng nhất trong Đại Nội, nơi diễn ra lễ đăng quang và các buổi đại triều.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-03',
      missionIds: ['H03_M01', 'H03_M02'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h03_dien_kien_trung',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/dai noi hue/Huế_(2024)_-_Điện_Kiến_Trung_-_Kien_Trung_Palace_-_img_06.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/03 boi canh 8 tram/dai noi hue/Huế_(2024)_-_Điện_Kiến_Trung_-_Kien_Trung_Palace_-_img_06.jpg',
      ),
      title: 'Điện Kiến Trung (phục dựng 2024)',
      caption: 'Công trình kết hợp kiến trúc cung đình Huế và phong cách kiến trúc phương Tây trong Tử Cấm Thành.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-03',
      missionIds: ['H03_M02', 'H03_M04'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h03_noi_that_thai_hoa',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/Net-dep-uy-nghi-va-quyen-luc-cua-Dien-Thai-Hoa.png',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/Net-dep-uy-nghi-va-quyen-luc-cua-Dien-Thai-Hoa.png',
      ),
      title: 'Kiến trúc mái ngói hoàng lưu ly & hệ thống cột lim Điện Thái Hòa',
      caption: 'Học liệu quan sát chi tiết nghệ thuật chạm khắc, sơn son thếp vàng triều Nguyễn.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-03',
      missionIds: ['H03_M03', 'H03_M05'],
      verificationStatus: 'VERIFIED',
    },
  ],
  'HUE-04': [
    {
      assetId: 'v17_edu_h04_nha_duong_no',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/6. NHA LUU NIEM DUONG NO (2).jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/6. NHA LUU NIEM DUONG NO (2).jpg',
      ),
      title: 'Nhà lưu niệm Chủ tịch Hồ Chí Minh tại làng Dương Nỗ',
      caption: 'Di tích ghi dấu những năm tháng tuổi thơ học chữ Hán của cậu bé Nguyễn Sinh Cung tại Huế.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-04',
      missionIds: ['H04_M01', 'H04_M02'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h04_nha_mai_thuc_loan',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/nha-luu-niem-chu-tich-ho-chi-minh-ivivu-1.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/nha-luu-niem-chu-tich-ho-chi-minh-ivivu-1.jpg',
      ),
      title: 'Nhà lưu niệm đường Mai Thúc Loan — TP. Huế',
      caption: 'Nơi gia đình cụ Phó bảng Nguyễn Sinh Sắc từng sinh sống trong thời gian ở Kinh đô Huế.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-04',
      missionIds: ['H04_M02', 'H04_M03'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h04_vua_ham_nghi',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/Vua_Hàm_Nghi_năm_1900.jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/Vua_Hàm_Nghi_năm_1900.jpg'),
      title: 'Tư liệu lịch sử Vua Hàm Nghi (1900)',
      caption: 'Gắn với phong trào Cần Vương và biến cố Kinh thành Huế năm 1885.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-04',
      missionIds: ['H04_M04'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h04_mieu_am_hon',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/mieu-am-hon-ivivu-61.jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/mieu-am-hon-ivivu-61.jpg'),
      title: 'Đàn Âm Hồn — TP. Huế',
      caption: 'Di tích tưởng niệm đồng bào và nghĩa sĩ hy sinh trong sự kiện thất thủ Kinh đô 23/5 Ất Dậu (1885).',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-04',
      missionIds: ['H04_M04', 'H04_M05'],
      verificationStatus: 'VERIFIED',
    },
  ],
  'HUE-05': [
    {
      assetId: 'v17_edu_h05_lang_sinh_workshop',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/tranh lang sinh/Lang-Sinh-Hue-5.jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/03 boi canh 8 tram/tranh lang sinh/Lang-Sinh-Hue-5.jpg'),
      title: 'Nghệ nhân in mộc bản Tranh Làng Sình',
      caption: 'Quy trình khắc bản gỗ mít, in nét đen và tô màu tự nhiên trên giấy dó quét điệp.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-05',
      missionIds: ['H05_M01', 'H05_M02', 'H05_M03'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h05_tranh_sinh_color',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/tranh lang sinh/tranh-lang-sinh-6_1679156971.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/03 boi canh 8 tram/tranh lang sinh/tranh-lang-sinh-6_1679156971.jpg',
      ),
      title: 'Tranh dân gian Làng Sình thành phẩm',
      caption: 'Màu sắc mộc mạc từ lá cây, hoa hòe, sò điệp mang đậm bản sắc tín ngưỡng dân gian xứ Huế.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-05',
      missionIds: ['H05_M04', 'H05_M05'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h05_mau_tranh',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 5/images (5).jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 5/images (5).jpg'),
      title: 'Tư liệu tranh dân gian Làng Sình',
      caption: 'Mẫu tranh dân gian truyền thống phục vụ nhận diện chủ đề tranh cúng & tranh sinh hoạt.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-05',
      missionIds: ['H05_M02', 'H05_M04'],
      verificationStatus: 'VERIFIED',
    },
  ],
  'HUE-06': [
    {
      assetId: 'v17_edu_h06_ben_toa_kham',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/ben thuyen toa kham/ben_thuyen_toa_kham_1080-min.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/03 boi canh 8 tram/ben thuyen toa kham/ben_thuyen_toa_kham_1080-min.jpg',
      ),
      title: 'Bến Tòa Khâm & không gian Ca Huế trên sông Hương',
      caption: 'Điểm xuất phát các chương trình diễn xướng Ca Huế — Di sản Văn hóa Phi vật thể Quốc gia.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-06',
      missionIds: ['H06_M01', 'H06_M02'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h06_nhac_cu',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 6/images (15).jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 6/images (15).jpg'),
      title: 'Tư liệu âm nhạc & nghệ thuật Ca Huế',
      caption: 'Học liệu nhận diện dàn ngũ tuyệt và phong cách trình diễn Ca Huế truyền thống.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-06',
      missionIds: ['H06_M03', 'H06_M04'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h06_van_hoc',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 6/images (29).jpg',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 6/images (29).jpg'),
      title: 'Tư liệu văn học – phương ngữ xứ Huế',
      caption: 'Học liệu hỗ trợ khám phá ca dao, dân ca và tiếng nói đặc trưng địa phương Huế.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-06',
      missionIds: ['H06_M05', 'H06_M06'],
      verificationStatus: 'VERIFIED',
    },
  ],
  'HUE-07': [
    {
      assetId: 'v17_edu_h07_ru_cha_aerial',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/ru cha tam giang/2876ed377e6045c1b62d8481e400d892-53238.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/03 boi canh 8 tram/ru cha tam giang/2876ed377e6045c1b62d8481e400d892-53238.jpg',
      ),
      title: 'Toàn cảnh rừng ngập mặn Rú Chá',
      caption: 'Khu rừng cây giá nguyên sinh bảo vệ hệ sinh thái đầm phá Tam Giang – Cầu Hai.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-07',
      missionIds: ['H07_M04', 'H07_M05', 'H07_M06'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h07_dia_hinh',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/day-nui-dai-nhat-viet-nam-3.png',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/day-nui-dai-nhat-viet-nam-3.png',
      ),
      title: 'Địa hình dãy Trường Sơn & bậc địa hình Thừa Thiên Huế',
      caption: 'Địa hình nghiêng từ Tây sang Đông: núi cao → gò đồi → đồng bằng → đầm phá & biển Đông.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-07',
      missionIds: ['H07_M01', 'H07_M02', 'H07_M03'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h07_khi_hau',
      originalPath: 'src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/9.1.png',
      publicUrl: encodeDauChanAssetUrl('src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/9.1.png'),
      title: 'Tư liệu địa lý tự nhiên & thủy văn Huế',
      caption: 'Hỗ trợ thực hành phân tích khí hậu, mùa mưa bão và giải pháp thích ứng thiên tai.',
      functionalType: 'EDUCATIONAL_RESOURCE',
      stationId: 'HUE-07',
      missionIds: ['H07_M06', 'H07_M07'],
      verificationStatus: 'VERIFIED',
    },
  ],
  'HUE-08': [
    {
      assetId: 'v17_edu_h08_thuong_bac_1',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/dinhthuongbac__7_.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/dinhthuongbac__7_.jpg',
      ),
      title: 'Đình Thương Bạc — Di sản giữa đô thị Huế hiện đại',
      caption: 'Điểm kết nối lịch sử ngoại giao triều Nguyễn với không gian công cộng xanh ven sông Hương.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-08',
      missionIds: ['H08_M01', 'H08_M02'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h08_thuong_bac_2',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/Dinh-Thuong-Bac-02.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/Dinh-Thuong-Bac-02.jpg',
      ),
      title: 'Kiến trúc Đình Thương Bạc ven bờ Bắc sông Hương',
      caption: 'Công trình tưởng niệm Viện Thương Bạc triều Nguyễn, nằm trong trục cảnh quan Trần Hưng Đạo.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-08',
      missionIds: ['H08_M01', 'H08_M03'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h08_thuong_bac_3',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/cong-vien-thuong-bac-9.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/cong-vien-thuong-bac-9.jpg',
      ),
      title: 'Tuyến đi bộ xanh Công viên Thương Bạc',
      caption: 'Minh họa không gian đi bộ, cây xanh và bảo vệ hành lang sinh thái sông Hương.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-08',
      missionIds: ['H08_M03', 'H08_M04'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h08_thuong_bac_4',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/cong-vien-thuong-bac-diem-check-in-ly-tuong-danh-cho-gioi-tre-01-1638292849.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/cong-vien-thuong-bac-diem-check-in-ly-tuong-danh-cho-gioi-tre-01-1638292849.jpg',
      ),
      title: 'Cảnh quan mở Công viên Thương Bạc hướng sông Hương',
      caption: 'Không gian công cộng giao thoa giữa kiến trúc cổ điển và nhịp sống năng động của giới trẻ Huế.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-08',
      missionIds: ['H08_M04', 'H08_M05'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h08_thuong_bac_5',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/cong-vien-thuong-bac-diem-check-in-ly-tuong-danh-cho-gioi-tre-04-1638292856.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/cong-vien-thuong-bac-diem-check-in-ly-tuong-danh-cho-gioi-tre-04-1638292856.jpg',
      ),
      title: 'Không gian cộng đồng Công viên Thương Bạc',
      caption: 'Học liệu tham khảo quy hoạch đô thị di sản, du lịch xanh và bảo tồn văn hóa cộng đồng.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-08',
      missionIds: ['H08_M05', 'H08_M06'],
      verificationStatus: 'VERIFIED',
    },
    {
      assetId: 'v17_edu_h08_thuong_bac_6',
      originalPath: 'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/cong-vien-thuong-bạc-11.jpg',
      publicUrl: encodeDauChanAssetUrl(
        'src/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/cong-vien-thuong-bạc-11.jpg',
      ),
      title: 'Góc nhìn đô thị di sản Huế xanh – sạch – sáng',
      caption: 'Tư liệu thực tế hỗ trợ học sinh đề xuất sáng kiến phát triển bền vững tại Trạm 08.',
      functionalType: 'REAL_REFERENCE',
      stationId: 'HUE-08',
      missionIds: ['H08_M06'],
      verificationStatus: 'VERIFIED',
    },
  ],
};

/**
 * Verified FPT School Huế campus, lobby, F-Star corner & library references
 * from `src/dauchandisan/01 truong fpt/` and `00 ban do/so do fpt hue/`.
 */
export const FPT_CAMPUS_REFERENCES: readonly CuratedAssetEntry[] = [
  {
    assetId: 'v17_fpt_campus_overview',
    originalPath: 'src/dauchandisan/01 truong fpt/truong-fpt-school-hue.webp',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/01 truong fpt/truong-fpt-school-hue.webp'),
    title: 'Toàn cảnh Trường TH, THCS & THPT FPT Huế',
    caption: 'Khuôn viên hiện đại tại Khu đô thị mới An Vân Dương — điểm xuất phát hành trình Dấu Chân Di Sản.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'FPT-HUE',
    verificationStatus: 'VERIFIED',
  },
  {
    assetId: 'v17_fpt_lobby_entrance',
    originalPath: 'src/dauchandisan/01 truong fpt/Sảnh vào FPT Schools hiện đại.png',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/01 truong fpt/Sảnh vào FPT Schools hiện đại.png'),
    title: 'Sảnh chính FPT School Huế',
    caption: 'Không gian đón học sinh, khu vực gặp Cô giáo hướng dẫn trước khi vào Thư viện nhận Hộ chiếu Di sản.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'FPT-HUE',
    verificationStatus: 'VERIFIED',
  },
  {
    assetId: 'v17_fpt_lobby_2011',
    originalPath: 'src/dauchandisan/01 truong fpt/Sảnh trường rực rỡ cùng góc 20_11.png',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/01 truong fpt/Sảnh trường rực rỡ cùng góc 20_11.png'),
    title: 'Góc sự kiện sảnh trường FPT Huế',
    caption: 'Không gian trưng bày và sinh hoạt cộng đồng tại sảnh tầng 1 FPT School Huế.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'FPT-HUE',
    verificationStatus: 'VERIFIED',
  },
  {
    assetId: 'v17_fpt_fstar_corner',
    originalPath: 'src/dauchandisan/01 truong fpt/Góc F-Star giữa dải ngân hà.png',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/01 truong fpt/Góc F-Star giữa dải ngân hà.png'),
    title: 'Góc F-Star Corner',
    caption: 'Không gian sáng tạo đặc trưng nằm cạnh vách kính Thư viện Gamma 1.01.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'FPT-HUE',
    verificationStatus: 'VERIFIED',
  },
  {
    assetId: 'v17_fpt_library_desk',
    originalPath: 'src/dauchandisan/01 truong fpt/Quầy thư viện FPT ấm áp.png',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/01 truong fpt/Quầy thư viện FPT ấm áp.png'),
    title: 'Quầy INFORMATION Thư viện FPT Huế',
    caption: 'Nơi Cô Thủ thư trao Hộ chiếu Di sản và hướng dẫn học sinh mở Bản đồ Việt Nam & Thành phố Huế.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'FPT-HUE',
    verificationStatus: 'VERIFIED',
  },
  {
    assetId: 'v17_fpt_library_sunlit',
    originalPath: 'src/dauchandisan/01 truong fpt/Sảnh thư viện đón nắng.png',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/01 truong fpt/Sảnh thư viện đón nắng.png'),
    title: 'Không gian đọc sách đón nắng tại Thư viện',
    caption: 'Các dãy bàn đọc ven cửa kính sáng rực — nguồn cảm hứng thiết kế bản đồ Thư viện 2D.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'FPT-HUE',
    verificationStatus: 'VERIFIED',
  },
  {
    assetId: 'v17_fpt_library_shelves',
    originalPath: 'src/dauchandisan/01 truong fpt/Thư viện kệ số 2 và 1.png',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/01 truong fpt/Thư viện kệ số 2 và 1.png'),
    title: 'Kệ sách số 1 & 2 — Thư viện FPT School Huế',
    caption: 'Bố trí giá sách thực tế được tái hiện trực tiếp trong cảnh Thư viện Gamma 1.01.',
    functionalType: 'REAL_REFERENCE',
    stationId: 'FPT-HUE',
    verificationStatus: 'VERIFIED',
  },
  {
    assetId: 'v17_fpt_floorplan_1',
    originalPath: 'src/dauchandisan/00 ban do/so do fpt hue/so do tang 1.jpg',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/00 ban do/so do fpt hue/so do tang 1.jpg'),
    title: 'Sơ đồ mặt bằng Tầng 1 FPT School Huế',
    caption: 'Sơ đồ thực tế kết nối Cổng chính → Sảnh đón → Góc F-Star → Thư viện Gamma 1.01.',
    functionalType: 'MAP_REFERENCE',
    stationId: 'FPT-HUE',
    verificationStatus: 'VERIFIED',
  },
];

/**
 * Verified real transport vehicle reference photos from `src/dauchandisan/07 phuong tien/`.
 */
export const VEHICLE_REFERENCES: Readonly<Record<string, CuratedAssetEntry>> = {
  SCHOOL_SHUTTLE: {
    assetId: 'v17_veh_fpt_shuttle',
    originalPath: 'src/dauchandisan/07 phuong tien/Hoc-sinh-xuong-xe-tuyen-an-toan-tai-FPT-School-Bac-Giang.webp',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/07 phuong tien/Hoc-sinh-xuong-xe-tuyen-an-toan-tai-FPT-School-Bac-Giang.webp',
    ),
    title: 'Xe đưa đón học sinh FPT Schools (0 xu)',
    caption: 'Ảnh tham chiếu xe tuyến học sinh FPT — phương tiện an toàn, miễn phí luôn khả dụng mọi chặng.',
    functionalType: 'VEHICLE_REFERENCE',
    verificationStatus: 'VERIFIED',
  },
  BUS: {
    assetId: 'v17_veh_hue_bus',
    originalPath: 'src/dauchandisan/07 phuong tien/cac-tuyen-xe-buyt-noi-tinh-tren-dia-ban-tinh-thua-thien-hue.jpg',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/07 phuong tien/cac-tuyen-xe-buyt-noi-tinh-tren-dia-ban-tinh-thua-thien-hue.jpg',
    ),
    title: 'Xe buýt nội tỉnh Thừa Thiên Huế',
    caption: 'Ảnh tham chiếu phương tiện giao thông công cộng kết nối trung tâm Huế và các vùng di sản.',
    functionalType: 'VEHICLE_REFERENCE',
    verificationStatus: 'VERIFIED',
  },
  TAXI: {
    assetId: 'v17_veh_vinfast_taxi',
    originalPath: 'src/dauchandisan/07 phuong tien/tong-dai-taxi-vinfast-thumb.jpg',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/07 phuong tien/tong-dai-taxi-vinfast-thumb.jpg'),
    title: 'Taxi điện xanh tại Huế',
    caption: 'Ảnh tham chiếu phương tiện di chuyển nhanh, thân thiện môi trường tại thành phố Huế.',
    functionalType: 'VEHICLE_REFERENCE',
    verificationStatus: 'VERIFIED',
  },
  ELECTRIC_CAR: {
    assetId: 'v17_veh_electric_car',
    originalPath: 'src/dauchandisan/07 phuong tien/tong-dai-taxi-vinfast-thumb.jpg',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/07 phuong tien/tong-dai-taxi-vinfast-thumb.jpg'),
    title: 'Ô tô điện tham quan di sản',
    caption: 'Ảnh tham chiếu xe điện vận hành êm ái trên các tuyến đường trung tâm Cố đô.',
    functionalType: 'VEHICLE_REFERENCE',
    verificationStatus: 'VERIFIED',
  },
  BICYCLE: {
    assetId: 'v17_veh_bicycle',
    originalPath: 'src/dauchandisan/07 phuong tien/xdtn-new24-kem.webp',
    publicUrl: encodeDauChanAssetUrl('src/dauchandisan/07 phuong tien/xdtn-new24-kem.webp'),
    title: 'Xe đạp học sinh dạo phố Huế (10 xu)',
    caption: 'Ảnh tham chiếu xe đạp thể thao thân thiện môi trường cho chặng tham quan gần.',
    functionalType: 'VEHICLE_REFERENCE',
    verificationStatus: 'VERIFIED',
  },
};

/**
 * Verified real costume & accessory reference photos from `src/dauchandisan/08 trang phuc phu kien/`.
 */
export const COSTUME_REFERENCES: Readonly<Record<string, CuratedAssetEntry>> = {
  uniform_default: {
    assetId: 'v17_costume_fpt_uniform',
    originalPath: 'src/dauchandisan/08 trang phuc phu kien/fsccg-dong-phuc-hoc-sinh-cover-scaled.webp',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/08 trang phuc phu kien/fsccg-dong-phuc-hoc-sinh-cover-scaled.webp',
    ),
    title: 'Đồng phục học sinh FPT Schools',
    caption: 'Ảnh tham chiếu áo polo cam đặc trưng phối quần/váy xanh navy năng động.',
    functionalType: 'COSTUME',
    verificationStatus: 'VERIFIED',
  },
  outfit_ao_dai_white: {
    assetId: 'v17_costume_aodai_white',
    originalPath: 'src/dauchandisan/08 trang phuc phu kien/nhung-mau-ao-dai-trang-dep-nhat__10__f041b28c4156446fa989f2433d6a2eb0.webp',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/08 trang phuc phu kien/nhung-mau-ao-dai-trang-dep-nhat__10__f041b28c4156446fa989f2433d6a2eb0.webp',
    ),
    title: 'Áo dài trắng học sinh xứ Huế',
    caption: 'Ảnh tham chiếu phom dáng áo dài trắng truyền thống thanh lịch của nữ sinh Huế.',
    functionalType: 'COSTUME',
    verificationStatus: 'VERIFIED',
  },
  outfit_ao_dai_hue: {
    assetId: 'v17_costume_aodai_nguthan',
    originalPath: 'src/dauchandisan/08 trang phuc phu kien/ao-dai-nam-truyen-thong-ngu-than-lich-lam-cho-tuoi-trung-nien-5-1280.jpg',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/08 trang phuc phu kien/ao-dai-nam-truyen-thong-ngu-than-lich-lam-cho-tuoi-trung-nien-5-1280.jpg',
    ),
    title: 'Áo dài ngũ thân truyền thống Huế',
    caption: 'Ảnh tham chiếu cổ phục áo dài ngũ thân trang nhã gắn với bản sắc Cố đô Huế.',
    functionalType: 'COSTUME',
    verificationStatus: 'VERIFIED',
  },
  outfit_explorer: {
    assetId: 'v17_costume_explorer_hat',
    originalPath: 'src/dauchandisan/08 trang phuc phu kien/pngtree-classic-orange-pith-helmet-safari-explorer-hat-with-chin-strap-and-png-image_17814822.webp',
    publicUrl: encodeDauChanAssetUrl(
      'src/dauchandisan/08 trang phuc phu kien/pngtree-classic-orange-pith-helmet-safari-explorer-hat-with-chin-strap-and-png-image_17814822.webp',
    ),
    title: 'Phụ kiện nhà thám hiểm thực địa',
    caption: 'Ảnh tham chiếu mũ khám phá cho các chuyến đi thực địa khảo cổ và thiên nhiên Huế.',
    functionalType: 'COSTUME',
    verificationStatus: 'VERIFIED',
  },
};

/**
 * Verified geographic map references from `src/dauchandisan/00 ban do/`.
 */
export const GEOGRAPHIC_MAP_REFERENCES = {
  vietnamStandard: encodeDauChanAssetUrl(
    'src/dauchandisan/00 ban do/ban do viet nam/2-ban-do-viet-nam-la-hinh-anh-thu-nho-cua-lanh-tho-viet-nam-tren-mot-mat-phang.jpg',
  ),
  hueAdministrative: encodeDauChanAssetUrl(
    'src/dauchandisan/00 ban do/ban do hue/ban-do-hanh-chinh-tinh-thua-thien-hue.jpg',
  ),
  hueTourist: encodeDauChanAssetUrl('src/dauchandisan/00 ban do/ban do hue/ban_do_du_lich_hue_2f48bbe321.jpg'),
  fptCampusFloor1: encodeDauChanAssetUrl('src/dauchandisan/00 ban do/so do fpt hue/so do tang 1.jpg'),
  thuanHoaHistorical: encodeDauChanAssetUrl(
    'src/dauchandisan/00 ban do/ban do lich su/thuan-hoa-thua-tuyen-son-xuyen-hinh-the-chi-do-083657-150124-84.jpg',
  ),
} as const;

export function getStationVerifiedBackdropUrl(stationId: string): string | null {
  return STATION_VERIFIED_BACKDROPS[stationId]?.publicUrl ?? null;
}

export function getStationEducationalGallery(stationId: string): readonly CuratedAssetEntry[] {
  return STATION_EDUCATIONAL_GALLERIES[stationId] ?? [];
}
