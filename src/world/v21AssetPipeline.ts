/**
 * MASTER PROMPT V21.0 §03, §18 & §19 — Verified V16.4 Visual Asset Pipeline.
 * Maps ALL 8 Heritage Stations and ALL 45 Learning Missions (`H01_M01`..`H08_M06`)
 * directly to real image files exposed under `public/dauchandisan/` (preserving exact
 * lowercase spaced folder names from GitHub commit `8414594`).
 */

export interface V21StationEnvironmentAsset {
  stationId: string;
  folderName: string;
  primaryBackdropUrl: string;
  landmarkName: string;
}

export interface V21MissionAssetMapping {
  missionId: string;
  stationId: string;
  sourceAssetPath: string;
  assetId: string;
  visibleRenderer: string;
  interactionType: string;
  completionCondition: string;
  rewardCoins: number;
}

export const V21_STATION_ENVIRONMENTS: readonly V21StationEnvironmentAsset[] = [
  {
    stationId: 'HUE-01',
    folderName: '03 boi canh 8 tram/thap phu dien',
    primaryBackdropUrl: '/dauchandisan/03 boi canh 8 tram/thap phu dien/i56_202139.jpg',
    landmarkName: 'Tháp Phú Diên',
  },
  {
    stationId: 'HUE-02',
    folderName: '03 boi canh 8 tram/trung tam van hoa huyen tran',
    primaryBackdropUrl: '/dauchandisan/03 boi canh 8 tram/trung tam van hoa huyen tran/2022_10_18HuyenTran3.jpg',
    landmarkName: 'Trung tâm Văn hóa Huyền Trân',
  },
  {
    stationId: 'HUE-03',
    folderName: '03 boi canh 8 tram/dai noi hue',
    primaryBackdropUrl: '/dauchandisan/03 boi canh 8 tram/dai noi hue/47ae3a0750d87acb7592d2ff9aaa0da8.jpg',
    landmarkName: 'Ngọ Môn – Đại Nội Huế',
  },
  {
    stationId: 'HUE-04',
    folderName: '03 boi canh 8 tram/bao tang ho chi minh',
    primaryBackdropUrl: '/dauchandisan/03 boi canh 8 tram/bao tang ho chi minh/bao-tang-ho-chi-minh-chi-nhanh-hue-ivivu-9.jpg',
    landmarkName: 'Bảo tàng Hồ Chí Minh tại Huế',
  },
  {
    stationId: 'HUE-05',
    folderName: '03 boi canh 8 tram/tranh lang sinh',
    primaryBackdropUrl: '/dauchandisan/03 boi canh 8 tram/tranh lang sinh/ANH-31.jpg',
    landmarkName: 'Tranh làng Sình – Nghệ nhân Kỳ Hữu Phước',
  },
  {
    stationId: 'HUE-06',
    folderName: '03 boi canh 8 tram/ben thuyen toa kham',
    primaryBackdropUrl: '/dauchandisan/03 boi canh 8 tram/ben thuyen toa kham/1303.ben_thuyen_du_lich_song_huong.jpg',
    landmarkName: 'Bến thuyền Tòa Khâm',
  },
  {
    stationId: 'HUE-07',
    folderName: '03 boi canh 8 tram/ru cha tam giang',
    primaryBackdropUrl:
      '/dauchandisan/03 boi canh 8 tram/ru cha tam giang/080630-toan-xa-dan-dien-co-hon-2500-ha-mat-nuoc-pha-tam-giang-trong-do-dia-phuong-dang-trien-khai-trong-khoang-150-ha-rung-ngap-man.jpg',
    landmarkName: 'Rừng ngập mặn Rú Chá – Phá Tam Giang',
  },
  {
    stationId: 'HUE-08',
    folderName: '03 boi canh 8 tram/cong vien thuong bac',
    primaryBackdropUrl:
      '/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/anh-chup-man-hinh-2022-11-11-luc-21-35-18-213921-111122-91.png',
    landmarkName: 'Công viên Thương Bạc',
  },
] as const;

export const V21_MISSION_ASSET_PIPELINE: readonly V21MissionAssetMapping[] = [
  // === HUE-01 (5 missions) ===
  { missionId: 'H01_M01', stationId: 'HUE-01', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/riu-da-94.webp', assetId: 'v21_h01_m01', visibleRenderer: 'CanvasMinigameHost', interactionType: 'ARCHAEOLOGY_EXCAVATION', completionCondition: 'Khai quật và phân loại đủ công cụ đá', rewardCoins: 30 },
  { missionId: 'H01_M02', stationId: 'HUE-01', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/58Conrang01.jpg', assetId: 'v21_h01_m02', visibleRenderer: 'CanvasMinigameHost', interactionType: 'ARTIFACT_OBSERVATION', completionCondition: 'Nhận diện mộ chum Cồn Ràng – Sa Huỳnh', rewardCoins: 30 },
  { missionId: 'H01_M03', stationId: 'HUE-01', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/BeThoVanTrachHoa.jpg', assetId: 'v21_h01_m03', visibleRenderer: 'CanvasMinigameHost', interactionType: 'PUZZLE_RESTORATION', completionCondition: 'Phục dựng mảnh ghép hiện vật cổ', rewardCoins: 30 },
  { missionId: 'H01_M04', stationId: 'HUE-01', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/ditichthanhLoi-TTHue.jpg', assetId: 'v21_h01_m04', visibleRenderer: 'CanvasMinigameHost', interactionType: 'HISTORICAL_TIMELINE', completionCondition: 'Sắp xếp đúng các lớp thời gian di chỉ', rewardCoins: 30 },
  { missionId: 'H01_M05', stationId: 'HUE-01', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 1/thap-cham-7-19533915.jpg', assetId: 'v21_h01_m05', visibleRenderer: 'CanvasMinigameHost', interactionType: 'ARTIFACT_INSPECTION', completionCondition: 'Giải mã bí mật gạch cổ Tháp Phú Diên', rewardCoins: 30 },

  // === HUE-02 (5 missions) ===
  { missionId: 'H02_M01', stationId: 'HUE-02', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/bando-vuong-quoc-215820-081124-13.jpg', assetId: 'v21_h02_m01', visibleRenderer: 'Hue02MissionModal', interactionType: 'HISTORICAL_TIMELINE', completionCondition: 'Sắp xếp 4 mốc thời gian chính xác', rewardCoins: 30 },
  { missionId: 'H02_M02', stationId: 'HUE-02', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/HuyenTran.jpg', assetId: 'v21_h02_m02', visibleRenderer: 'Hue02MissionModal', interactionType: 'MAP_EXPLORATION', completionCondition: 'Ghép đúng mảnh ghép Thuận Hóa', rewardCoins: 30 },
  { missionId: 'H02_M03', stationId: 'HUE-02', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/Quang_Trung_statue_02.jpg', assetId: 'v21_h02_m03', visibleRenderer: 'Hue02MissionModal', interactionType: 'INVESTIGATION', completionCondition: 'Xác định đúng nhân vật lịch sử từ hồ sơ', rewardCoins: 30 },
  { missionId: 'H02_M04', stationId: 'HUE-02', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/Chuanguyenphucthai.jpg', assetId: 'v21_h02_m04', visibleRenderer: 'Hue02MissionModal', interactionType: 'INVESTIGATION', completionCondition: 'Phân tích đúng các tư liệu lịch sử', rewardCoins: 30 },
  { missionId: 'H02_M05', stationId: 'HUE-02', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 2/Nui-Ban-02.jpg', assetId: 'v21_h02_m05', visibleRenderer: 'Hue02MissionModal', interactionType: 'CHRONICLE_RESTORE', completionCondition: 'Hoàn thiện biên niên sử Thuận Hóa – Phú Xuân', rewardCoins: 30 },

  // === HUE-03 (6 missions) ===
  { missionId: 'H03_M01', stationId: 'HUE-03', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/ban-do-dai-noi-hue-05.jpg', assetId: 'v21_h03_m01', visibleRenderer: 'Hue03MissionGameModal', interactionType: 'INTERACTIVE_3RING_MAP', completionCondition: 'Gắn đúng Kinh thành, Hoàng thành, Tử Cấm thành trên bản đồ thực tế', rewardCoins: 30 },
  { missionId: 'H03_M02', stationId: 'HUE-03', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/Ngoi-Luu-Ly-tao-nen-ve-dep-rieng-cho-Lau-Ngu-Phung-Anh-Suu-tam.png', assetId: 'v21_h03_m02', visibleRenderer: 'Hue03MissionGameModal', interactionType: 'MAGNIFIER_HOTSPOT', completionCondition: 'Phát hiện và phân loại đủ hoa văn cung đình', rewardCoins: 30 },
  { missionId: 'H03_M03', stationId: 'HUE-03', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/du-dinh-1715240231424534642013.jpg', assetId: 'v21_h03_m03', visibleRenderer: 'Hue03MissionGameModal', interactionType: 'ARTIFACT_INSPECTION', completionCondition: 'Giám định chính xác hiện vật Cửu Đỉnh & Cố đô', rewardCoins: 30 },
  { missionId: 'H03_M04', stationId: 'HUE-03', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/4454-dien-thai-hoa--trai-tim-quyen-luc-cua-dai-noi-hue-012627.jpg', assetId: 'v21_h03_m04', visibleRenderer: 'Hue03MissionGameModal', interactionType: 'COURT_TIMELINE', completionCondition: 'Sắp xếp bộ máy triều đình & mốc 1802–1832', rewardCoins: 30 },
  { missionId: 'H03_M05', stationId: 'HUE-03', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/lau-ngu-phung-hue-4.jpg', assetId: 'v21_h03_m05', visibleRenderer: 'Hue03MissionGameModal', interactionType: 'INSTRUMENT_SORT', completionCondition: 'Phân loại dàn Đại nhạc – Tiểu nhạc Nhã nhạc Huế', rewardCoins: 30 },
  { missionId: 'H03_M06', stationId: 'HUE-03', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/NGO MON HUE 4.jpg', assetId: 'v21_h03_m06', visibleRenderer: 'Hue03MissionGameModal', interactionType: 'SCENARIO_DECISION', completionCondition: 'Hoàn thành tình huống ứng xử & cam kết bảo vệ di sản', rewardCoins: 30 },

  // === HUE-04 (5 missions) ===
  { missionId: 'H04_M01', stationId: 'HUE-04', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/6. NHA LUU NIEM DUONG NO (2).jpg', assetId: 'v21_h04_m01', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'HOTSPOT_MATCH', completionCondition: 'Khám phá địa danh lịch sử thời niên thiếu tại Huế', rewardCoins: 30 },
  { missionId: 'H04_M02', stationId: 'HUE-04', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/Chi_si_Thai_Phien.jpg', assetId: 'v21_h04_m02', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CATEGORY_SORT', completionCondition: 'Phân loại chứng cứ & nhân vật lịch sử', rewardCoins: 30 },
  { missionId: 'H04_M03', stationId: 'HUE-04', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/images (1).jpg', assetId: 'v21_h04_m03', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'SEQUENCE_TIMELINE', completionCondition: 'Sắp xếp mốc hoạt động cách mạng tại Huế', rewardCoins: 30 },
  { missionId: 'H04_M04', stationId: 'HUE-04', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/images (2).jpg', assetId: 'v21_h04_m04', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'INVESTIGATION', completionCondition: 'Phân tích hồ sơ tư liệu bảo tàng', rewardCoins: 30 },
  { missionId: 'H04_M05', stationId: 'HUE-04', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 4/images (10).jpg', assetId: 'v21_h04_m05', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'SCENARIO_DECISION', completionCondition: 'Vận dụng bài học lịch sử vào thực tiễn', rewardCoins: 30 },

  // === HUE-05 (6 missions) ===
  { missionId: 'H05_M01', stationId: 'HUE-05', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 5/images (1).jpg', assetId: 'v21_h05_m01', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'HOTSPOT_MATCH', completionCondition: 'Khám phá làng Sình – ván khắc – tranh thờ', rewardCoins: 30 },
  { missionId: 'H05_M02', stationId: 'HUE-05', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 5/images (10).jpg', assetId: 'v21_h05_m02', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CATEGORY_SORT', completionCondition: 'Phân loại nguyên liệu giấy dó & màu tự nhiên', rewardCoins: 30 },
  { missionId: 'H05_M03', stationId: 'HUE-05', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 5/images (11).jpg', assetId: 'v21_h05_m03', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'SEQUENCE_TIMELINE', completionCondition: 'Sắp xếp đúng quy trình làm tranh làng Sình', rewardCoins: 30 },
  { missionId: 'H05_M04', stationId: 'HUE-05', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 5/images (12).jpg', assetId: 'v21_h05_m04', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'PAINTING_WORKSHOP', completionCondition: 'In mộc bản, tô màu và hoàn thiện tranh làng Sình', rewardCoins: 30 },
  { missionId: 'H05_M05', stationId: 'HUE-05', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 5/images (13).jpg', assetId: 'v21_h05_m05', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CULTURAL_CARD_EDITOR', completionCondition: 'Thiết kế thẻ giới thiệu nghề truyền thống Huế', rewardCoins: 30 },
  { missionId: 'H05_M06', stationId: 'HUE-05', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 5/images (14).jpg', assetId: 'v21_h05_m06', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'SCENARIO_DECISION', completionCondition: 'Đề xuất giải pháp bảo tồn làng nghề', rewardCoins: 30 },

  // === HUE-06 (6 missions) ===
  { missionId: 'H06_M01', stationId: 'HUE-06', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 6/images (1).jpg', assetId: 'v21_h06_m01', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'HOTSPOT_MATCH', completionCondition: 'Khám phá truyện dân gian & ca dao xứ Huế', rewardCoins: 30 },
  { missionId: 'H06_M02', stationId: 'HUE-06', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 6/images (10).jpg', assetId: 'v21_h06_m02', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CATEGORY_SORT', completionCondition: 'Giải mã phương ngữ Huế chính xác', rewardCoins: 30 },
  { missionId: 'H06_M03', stationId: 'HUE-06', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 6/images (11).jpg', assetId: 'v21_h06_m03', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'HOTSPOT_MATCH', completionCondition: 'Nhận diện làn điệu Hò, Lí, Ca Huế', rewardCoins: 30 },
  { missionId: 'H06_M04', stationId: 'HUE-06', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 6/images (12).jpg', assetId: 'v21_h06_m04', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CATEGORY_SORT', completionCondition: 'Nhận diện nhạc cụ truyền thống Ca Huế', rewardCoins: 30 },
  { missionId: 'H06_M05', stationId: 'HUE-06', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 6/images (13).jpg', assetId: 'v21_h06_m05', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CULTURAL_CARD_EDITOR', completionCondition: 'Biên soạn thẻ giới thiệu văn học nghệ thuật Huế', rewardCoins: 30 },
  { missionId: 'H06_M06', stationId: 'HUE-06', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 6/images (14).jpg', assetId: 'v21_h06_m06', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'SCENARIO_DECISION', completionCondition: 'Ứng xử bảo tồn di sản âm nhạc phi vật thể', rewardCoins: 30 },

  // === HUE-07 (6 missions) ===
  { missionId: 'H07_M01', stationId: 'HUE-07', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/day-nui-dai-nhat-viet-nam-3.png', assetId: 'v21_h07_m01', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'MAP_EXPLORATION', completionCondition: 'Xác định lát cắt địa hình từ núi xuống biển', rewardCoins: 30 },
  { missionId: 'H07_M02', stationId: 'HUE-07', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/9.1.png', assetId: 'v21_h07_m02', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CHART_DATA_LAB', completionCondition: 'Phân tích đặc điểm khí hậu & sông ngòi Huế', rewardCoins: 30 },
  { missionId: 'H07_M03', stationId: 'HUE-07', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/images (1).jpg', assetId: 'v21_h07_m03', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CATEGORY_SORT', completionCondition: 'Phân loại khoáng sản & tài nguyên thiên nhiên', rewardCoins: 30 },
  { missionId: 'H07_M04', stationId: 'HUE-07', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/images (10).jpg', assetId: 'v21_h07_m04', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'HOTSPOT_MATCH', completionCondition: 'Khám phá hệ sinh thái rừng ngập mặn Rú Chá – Tam Giang', rewardCoins: 30 },
  { missionId: 'H07_M05', stationId: 'HUE-07', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/images (11).jpg', assetId: 'v21_h07_m05', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'SCENARIO_DECISION', completionCondition: 'Xử lý tình huống phòng tránh thiên tai', rewardCoins: 30 },
  { missionId: 'H07_M06', stationId: 'HUE-07', sourceAssetPath: '/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/images (12).jpg', assetId: 'v21_h07_m06', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CULTURAL_CARD_EDITOR', completionCondition: 'Lập kế hoạch bảo vệ hệ sinh thái địa phương', rewardCoins: 30 },

  // === HUE-08 (6 missions — uses verified 03 boi canh 8 tram/cong vien thuong bac because 04/tram 8 is absent) ===
  { missionId: 'H08_M01', stationId: 'HUE-08', sourceAssetPath: '/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/anh-chup-man-hinh-2022-11-11-luc-21-35-18-213921-111122-91.png', assetId: 'v21_h08_m01', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CHART_DATA_LAB', completionCondition: 'Phân tích cơ cấu dân cư và cộng đồng Huế', rewardCoins: 30 },
  { missionId: 'H08_M02', stationId: 'HUE-08', sourceAssetPath: '/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/anh-chup-man-hinh-2022-11-11-luc-21-35-18-213921-111122-91.png', assetId: 'v21_h08_m02', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CATEGORY_SORT', completionCondition: 'Phân loại ngành nghề kinh tế – du lịch Huế', rewardCoins: 30 },
  { missionId: 'H08_M03', stationId: 'HUE-08', sourceAssetPath: '/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/anh-chup-man-hinh-2022-11-11-luc-21-35-18-213921-111122-91.png', assetId: 'v21_h08_m03', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CITY_BUILDER', completionCondition: 'Quy hoạch không gian đô thị xanh bền vững', rewardCoins: 30 },
  { missionId: 'H08_M04', stationId: 'HUE-08', sourceAssetPath: '/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/anh-chup-man-hinh-2022-11-11-luc-21-35-18-213921-111122-91.png', assetId: 'v21_h08_m04', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'SCENARIO_DECISION', completionCondition: 'Cân bằng bảo tồn di sản và phát triển hiện đại', rewardCoins: 30 },
  { missionId: 'H08_M05', stationId: 'HUE-08', sourceAssetPath: '/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/anh-chup-man-hinh-2022-11-11-luc-21-35-18-213921-111122-91.png', assetId: 'v21_h08_m05', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CULTURAL_CARD_EDITOR', completionCondition: 'Viết thông điệp trách nhiệm công dân trẻ Huế', rewardCoins: 30 },
  { missionId: 'H08_M06', stationId: 'HUE-08', sourceAssetPath: '/dauchandisan/03 boi canh 8 tram/cong vien thuong bac/anh-chup-man-hinh-2022-11-11-luc-21-35-18-213921-111122-91.png', assetId: 'v21_h08_m06', visibleRenderer: 'FullscreenMissionPlayer', interactionType: 'CITY_BUILDER', completionCondition: 'Hoàn thiện dự án Huế hôm nay – Huế ngày mai', rewardCoins: 40 },
] as const;

export interface V21FirstPersonViewpoint {
  id: string;
  label: string;
  shortLabel?: string;
  imageUrl: string;
  description?: string;
}

export const V21_SCHOOL_FLOORPLAN_URL =
  '/dauchandisan/00 ban do/so do fpt hue/so do tang 1.jpg';

export const V21_FPT_SCHOOL_VIEWPOINTS: Record<
  'fpt_lobby' | 'fpt_library' | 'fpt_campus',
  readonly V21FirstPersonViewpoint[]
> = {
  fpt_lobby: [
    {
      id: 'lobby_entrance',
      label: 'Sảnh chính FPT School Huế',
      imageUrl: '/dauchandisan/01 truong fpt/images.jpg',
      description: 'Không gian sảnh đón học sinh tầng 1 với góc trưng bày và bàn cờ vua.',
    },
  ],
  fpt_library: [
    {
      id: 'library_main',
      label: 'Thư viện FPT School Huế (Gamma 1.01)',
      imageUrl: '/dauchandisan/01 truong fpt/images.jpg',
      description: 'Thư viện hiện đại với quầy Cô Thủ thư, kệ sách di sản và vách kính sáng.',
    },
  ],
  fpt_campus: [
    {
      id: 'campus_gate',
      label: 'Cổng & Khuôn viên FPT School Huế',
      imageUrl: '/dauchandisan/01 truong fpt/truong-fpt-school-hue.webp',
      description: 'Toàn cảnh mặt tiền FPT School Huế tại Khu đô thị An Vân Dương.',
    },
    {
      id: 'campus_shuttle_bay',
      label: 'Điểm đón Xe đưa đón FPT School',
      imageUrl: '/dauchandisan/07 phuong tien/dich-vu-xe-tuyen-6.webp',
      description: 'Khu vực tập kết phương tiện khởi hành đi khám phá 8 trạm di sản Huế.',
    },
  ],
};

export const V21_DAI_NOI_SERVICE_PHOTOS = {
  hatShop: '/dauchandisan/05 dich vu tham quan/may ban nuoc/BAN-GIAO-MAY-HUE-03-1024x683.jpg',
  aoDaiShop: '/dauchandisan/05 dich vu tham quan/may ban nuoc/BAN-GIAO-MAY-HUE-04-02-1024x683.jpg',
  vendingMachine: '/dauchandisan/05 dich vu tham quan/may ban nuoc/BAN-GIAO-MAY-HUE-03-1024x683.jpg',
  ticketBooth: '/dauchandisan/03 boi canh 8 tram/dai noi hue/47ae3a0750d87acb7592d2ff9aaa0da8.jpg',
} as const;

export const V21_STATION_VIEWPOINTS: Record<string, readonly V21FirstPersonViewpoint[]> =
  Object.fromEntries(
    V21_STATION_ENVIRONMENTS.map((env) => [
      env.stationId,
      [
        {
          id: `${env.stationId.toLowerCase()}_main`,
          label: env.landmarkName,
          imageUrl: env.primaryBackdropUrl,
          description: `Bối cảnh thực tế tại ${env.landmarkName}`,
        },
      ],
    ]),
  );

export function getStationViewpoints(stationId: string): readonly V21FirstPersonViewpoint[] {
  return V21_STATION_VIEWPOINTS[stationId] ?? [];
}

export function getV21MissionAsset(missionId: string): V21MissionAssetMapping | undefined {
  return V21_MISSION_ASSET_PIPELINE.find((m) => m.missionId === missionId);
}
