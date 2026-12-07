import { ROUTES } from '../../constants/routes';

export interface GeoPoint {
  lon: number;
  lat: number;
}

export interface SvgPoint {
  x: number;
  y: number;
}

export interface MapTransformState {
  scale: number;
  translateX: number;
  translateY: number;
}

export type ProvinceUnlockState = 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED';

export interface VietnamRegionMarker {
  id: string;
  name: string;
  geo: GeoPoint;
  status: 'UNLOCKED' | 'LOCKED';
  targetRoute: string | null;
  hasNgoMonEmblem?: boolean;
  subtitle: string;
  totalStations: number;
  landmarkLabel: string;
  labelSide?: 'left' | 'right';
}

export interface ProvinceRegistryItem {
  provinceId: string;
  provinceName: string;
  administrativeReference: 'VIETNAM_34_REF_2025';
  mapAnchor: SvgPoint;
  geographicCoordinates: GeoPoint;
  landmarkAsset: string;
  landmarkSource: 'VECTOR_CREST_FALLBACK' | 'CUSTOM_PNG';
  interactionRegion: { radius: number };
  available: boolean;
  unlockCondition: string;
  destinationRoute: string | null;
  totalStations: number;
  verificationStatus: 'VERIFIED_GEO' | 'LANDMARK_ASSET_REQUIRED';
}

export interface ArchipelagoIsland {
  id: string;
  geo: GeoPoint;
  radius: number;
}

export interface HueMapPin {
  id: string;
  pinNumber: string;
  slotCode: string;
  /** SVG coordinates inside HueMapScene viewBox (1200 x 800) */
  x: number;
  y: number;
  zoneLabel: string;
  targetRoute: string;
}

export const WORLD_MAP_ASSET_STATUS = {
  geographicBase: 'VERIFIED_GEO_COORDINATES_SVG',
  referenceMapImage: 'MAP_ASSET_REQUIRED',
  customLandmarkImages: 'LANDMARK_ASSET_REQUIRED',
} as const;

/**
 * Exact 4-line Robot DẤU welcome script for Phase 07 Vietnam World Map (§VI).
 */
export const PHASE07_DAU_WORLD_MAP_SCRIPT: readonly { id: string; text: string }[] = [
  {
    id: 'wm_dau_01',
    text: 'Chào mừng bạn đến với Bản đồ Di sản Việt Nam!',
  },
  {
    id: 'wm_dau_02',
    text: 'Từ mảnh đất Cố đô Huế, hành trình khám phá những dấu ấn lịch sử và văn hóa của dân tộc chính thức bắt đầu.',
  },
  {
    id: 'wm_dau_03',
    text: 'Mỗi vùng đất bạn đi qua sẽ mở khóa những câu chuyện, nhiệm vụ và con dấu riêng trong Hộ chiếu Di sản.',
  },
  {
    id: 'wm_dau_04',
    text: 'Hãy chọn Huế trên bản đồ để khởi hành chặng khám phá đầu tiên nhé!',
  },
] as const;

/**
 * Geographic bounds for the interactive Vietnam map (degrees East & North).
 * Covers the entire Vietnam mainland plus Phu Quoc, Con Dao, Cat Ba, Hoang Sa, and Truong Sa
 * using one shared geographic projection without shifting any archipelago for convenience.
 */
export const VIETNAM_GEO_BOUNDS = {
  minLon: 101.6,
  maxLon: 117.4,
  minLat: 7.8,
  maxLat: 23.8,
  viewBoxWidth: 1000,
  viewBoxHeight: 1040,
  paddingX: 48,
  paddingY: 44,
} as const;

/**
 * Projects geographic longitude/latitude into the Vietnam SVG cartographic viewport.
 */
export function projectVietnamGeo(point: GeoPoint): SvgPoint {
  const { minLon, maxLon, minLat, maxLat, viewBoxWidth, viewBoxHeight, paddingX, paddingY } =
    VIETNAM_GEO_BOUNDS;
  const usableW = viewBoxWidth - paddingX * 2;
  const usableH = viewBoxHeight - paddingY * 2;
  const xRatio = (point.lon - minLon) / (maxLon - minLon);
  const yRatio = (maxLat - point.lat) / (maxLat - minLat);
  return {
    x: Number((paddingX + xRatio * usableW).toFixed(2)),
    y: Number((paddingY + yRatio * usableH).toFixed(2)),
  };
}

export function geoPolygonToSvgPoints(polygon: readonly GeoPoint[]): string {
  return polygon
    .map((pt) => {
      const p = projectVietnamGeo(pt);
      return `${p.x},${p.y}`;
    })
    .join(' ');
}

/**
 * Verified S-shaped Vietnam mainland boundary polygon in real (lon, lat) coordinates.
 */
export const VIETNAM_MAINLAND_GEO: readonly GeoPoint[] = [
  { lon: 105.33, lat: 23.38 }, // Ha Giang (Lung Cu)
  { lon: 106.05, lat: 22.98 }, // Cao Bang
  { lon: 106.72, lat: 22.72 },
  { lon: 106.95, lat: 21.85 }, // Lang Son
  { lon: 108.05, lat: 21.52 }, // Mong Cai
  { lon: 107.45, lat: 21.05 }, // Quang Ninh / Ha Long
  { lon: 106.75, lat: 20.82 }, // Hai Phong
  { lon: 106.56, lat: 20.26 }, // Nam Dinh
  { lon: 105.92, lat: 19.78 }, // Thanh Hoa
  { lon: 105.72, lat: 18.82 }, // Nghe An
  { lon: 106.45, lat: 18.02 }, // Ha Tinh
  { lon: 106.64, lat: 17.46 }, // Quang Binh
  { lon: 107.18, lat: 16.92 }, // Quang Tri
  { lon: 107.62, lat: 16.52 }, // Hue coast (Thuan An)
  { lon: 108.22, lat: 16.07 }, // Da Nang
  { lon: 108.65, lat: 15.52 }, // Quang Nam
  { lon: 108.95, lat: 15.12 }, // Quang Ngai
  { lon: 109.25, lat: 13.78 }, // Quy Nhon (Binh Dinh)
  { lon: 109.45, lat: 12.88 }, // Phu Yen (Mui Dien)
  { lon: 109.22, lat: 12.24 }, // Nha Trang (Khanh Hoa)
  { lon: 109.12, lat: 11.55 }, // Ninh Thuan
  { lon: 108.25, lat: 10.92 }, // Phan Thiet (Binh Thuan)
  { lon: 107.12, lat: 10.35 }, // Vung Tau
  { lon: 106.72, lat: 10.02 }, // Ben Tre / Mekong mouths
  { lon: 106.25, lat: 9.52 }, // Soc Trang
  { lon: 105.55, lat: 9.02 }, // Bac Lieu
  { lon: 104.74, lat: 8.58 }, // Mui Ca Mau
  { lon: 104.82, lat: 9.25 }, // West Ca Mau
  { lon: 105.08, lat: 9.98 }, // Rach Gia
  { lon: 104.48, lat: 10.38 }, // Ha Tien
  { lon: 105.08, lat: 10.96 }, // An Giang border
  { lon: 105.92, lat: 11.02 }, // Long An border
  { lon: 106.12, lat: 11.58 }, // Tay Ninh
  { lon: 106.95, lat: 12.12 }, // Binh Phuoc
  { lon: 107.52, lat: 12.88 }, // Dak Lak
  { lon: 107.58, lat: 14.32 }, // Gia Lai / Kon Tum
  { lon: 107.62, lat: 15.25 }, // Ngoc Linh / Nam Giang
  { lon: 107.18, lat: 16.22 }, // A Luoi (Hue west border)
  { lon: 106.58, lat: 16.65 }, // Lao Bao
  { lon: 105.68, lat: 17.88 }, // Truong Son range
  { lon: 104.82, lat: 18.88 }, // Western Nghe An
  { lon: 104.18, lat: 19.62 }, // Que Phong
  { lon: 104.58, lat: 20.58 }, // Son La
  { lon: 103.22, lat: 20.92 }, // Dien Bien south
  { lon: 102.18, lat: 22.38 }, // Apachai (far west)
  { lon: 103.32, lat: 22.78 }, // Lai Chau / Lao Cai
  { lon: 104.35, lat: 22.88 }, // Lao Cai east
];

export const PHU_QUOC_GEO: readonly GeoPoint[] = [
  { lon: 103.85, lat: 10.42 },
  { lon: 104.04, lat: 10.36 },
  { lon: 104.06, lat: 10.08 },
  { lon: 103.94, lat: 10.01 },
  { lon: 103.84, lat: 10.22 },
];

export const CON_DAO_GEO: readonly GeoPoint[] = [
  { lon: 106.55, lat: 8.75 },
  { lon: 106.66, lat: 8.73 },
  { lon: 106.64, lat: 8.63 },
  { lon: 106.54, lat: 8.66 },
];

export const CAT_BA_GEO: readonly GeoPoint[] = [
  { lon: 106.92, lat: 20.84 },
  { lon: 107.12, lat: 20.82 },
  { lon: 107.06, lat: 20.72 },
  { lon: 106.91, lat: 20.75 },
];

/**
 * Quần đảo Hoàng Sa (Paracel Islands) — accurate real coordinates (~16.0°N–17.1°N, 111.2°E–112.8°E),
 * located directly east of Huế / Đà Nẵng in the East Sea.
 */
export const HOANG_SA_ISLANDS: readonly ArchipelagoIsland[] = [
  { id: 'hs-phu-lam', geo: { lon: 112.34, lat: 16.84 }, radius: 4.5 },
  { id: 'hs-linh-con', geo: { lon: 112.74, lat: 16.67 }, radius: 3.5 },
  { id: 'hs-hoang-sa', geo: { lon: 111.61, lat: 16.53 }, radius: 4.2 },
  { id: 'hs-quang-hoa', geo: { lon: 111.71, lat: 16.45 }, radius: 3.4 },
  { id: 'hs-tri-ton', geo: { lon: 111.20, lat: 15.78 }, radius: 3.6 },
  { id: 'hs-bac', geo: { lon: 112.31, lat: 16.96 }, radius: 3.0 },
];

export const HOANG_SA_CENTER: GeoPoint = { lon: 111.98, lat: 16.55 };

/**
 * Quần đảo Trường Sa (Spratly Islands) — accurate real coordinates (~8.6°N–11.5°N, 111.9°E–115.8°E),
 * located southeast of Khánh Hòa / Ninh Thuận in the East Sea.
 */
export const TRUONG_SA_ISLANDS: readonly ArchipelagoIsland[] = [
  { id: 'ts-song-tu-tay', geo: { lon: 114.33, lat: 11.43 }, radius: 3.8 },
  { id: 'ts-thi-tu', geo: { lon: 114.28, lat: 11.05 }, radius: 3.5 },
  { id: 'ts-nam-yet', geo: { lon: 114.36, lat: 10.18 }, radius: 3.6 },
  { id: 'ts-sinh-ton', geo: { lon: 114.33, lat: 9.88 }, radius: 3.4 },
  { id: 'ts-truong-sa-lon', geo: { lon: 111.92, lat: 8.64 }, radius: 4.4 },
  { id: 'ts-an-bang', geo: { lon: 112.90, lat: 7.89 }, radius: 3.0 },
  { id: 'ts-da-lat', geo: { lon: 111.67, lat: 8.67 }, radius: 3.1 },
  { id: 'ts-phan-vinh', geo: { lon: 113.71, lat: 8.97 }, radius: 3.4 },
  { id: 'ts-toc-tan', geo: { lon: 114.08, lat: 8.81 }, radius: 3.0 },
  { id: 'ts-vinh-vien', geo: { lon: 115.80, lat: 10.73 }, radius: 3.3 },
];

export const TRUONG_SA_CENTER: GeoPoint = { lon: 113.75, lat: 9.92 };

/**
 * 12 Reference Heritage Localities across Vietnam (Phase 07 §9.2).
 * ONLY Huế is unlocked in the current journey phase; all other localities are neutrally locked
 * with ZERO administrative-merger color coding.
 */
export const VIETNAM_MAP_REGIONS: readonly VietnamRegionMarker[] = [
  {
    id: 'region-hue',
    name: 'Huế',
    geo: { lon: 107.59, lat: 16.46 },
    status: 'UNLOCKED',
    targetRoute: ROUTES.STUDENT_MAP_HUE,
    hasNgoMonEmblem: true,
    subtitle: 'Hành trình khám phá vùng đất di sản Cố đô Huế',
    totalStations: 8,
    landmarkLabel: 'Ngọ Môn · Quần thể Di tích Cố đô Huế',
    labelSide: 'right',
  },
  {
    id: 'region-hanoi',
    name: 'Hà Nội',
    geo: { lon: 105.84, lat: 21.03 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Hoàng thành Thăng Long & Văn Miếu – Quốc Tử Giám · Mở khóa ở chặng tiếp theo',
    totalStations: 6,
    landmarkLabel: 'Hoàng thành Thăng Long',
    labelSide: 'left',
  },
  {
    id: 'region-halong',
    name: 'Quảng Ninh',
    geo: { lon: 107.18, lat: 20.95 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Di sản Thiên nhiên Thế giới Vịnh Hạ Long · Mở khóa ở chặng tiếp theo',
    totalStations: 5,
    landmarkLabel: 'Vịnh Hạ Long',
    labelSide: 'right',
  },
  {
    id: 'region-phutho',
    name: 'Phú Thọ',
    geo: { lon: 105.28, lat: 21.38 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Khu di tích lịch sử Đền Hùng · Đất Tổ cội nguồn · Mở khóa ở chặng tiếp theo',
    totalStations: 4,
    landmarkLabel: 'Đền Hùng',
    labelSide: 'left',
  },
  {
    id: 'region-ninhbinh',
    name: 'Ninh Bình',
    geo: { lon: 105.97, lat: 20.25 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Quần thể Danh thắng Tràng An & Cố đô Hoa Lư · Mở khóa ở chặng tiếp theo',
    totalStations: 5,
    landmarkLabel: 'Tràng An · Hoa Lư',
    labelSide: 'right',
  },
  {
    id: 'region-thanhhoa',
    name: 'Thanh Hóa',
    geo: { lon: 105.62, lat: 19.82 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Thành Nhà Hồ & Khu di tích Lam Kinh · Mở khóa ở chặng tiếp theo',
    totalStations: 4,
    landmarkLabel: 'Thành Nhà Hồ',
    labelSide: 'right',
  },
  {
    id: 'region-nghean',
    name: 'Nghệ An',
    geo: { lon: 105.42, lat: 18.78 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Khu di tích Kim Liên & Dân ca Ví, Giặm · Mở khóa ở chặng tiếp theo',
    totalStations: 4,
    landmarkLabel: 'Làng Sen Kim Liên',
    labelSide: 'left',
  },
  {
    id: 'region-quangtri',
    name: 'Quảng Trị',
    geo: { lon: 107.12, lat: 16.92 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Thành cổ Quảng Trị & Cầu Hiền Lương – Bến Hải · Mở khóa ở chặng tiếp theo',
    totalStations: 4,
    landmarkLabel: 'Hiền Lương · Thành cổ',
    labelSide: 'left',
  },
  {
    id: 'region-danang',
    name: 'Đà Nẵng',
    geo: { lon: 108.25, lat: 15.96 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Ngũ Hành Sơn, Phố cổ Hội An & Thánh địa Mỹ Sơn · Mở khóa ở chặng tiếp theo',
    totalStations: 6,
    landmarkLabel: 'Hội An · Mỹ Sơn',
    labelSide: 'right',
  },
  {
    id: 'region-khanhhoa',
    name: 'Khánh Hòa',
    geo: { lon: 109.18, lat: 12.24 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Tháp Bà Ponagar & Di sản văn hóa biển đảo · Mở khóa ở chặng tiếp theo',
    totalStations: 4,
    landmarkLabel: 'Tháp Bà Ponagar',
    labelSide: 'right',
  },
  {
    id: 'region-lamdong',
    name: 'Lâm Đồng',
    geo: { lon: 108.42, lat: 11.94 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Không gian Văn hóa Cồng chiêng Tây Nguyên & Đà Lạt · Mở khóa ở chặng tiếp theo',
    totalStations: 4,
    landmarkLabel: 'Cồng chiêng Tây Nguyên',
    labelSide: 'left',
  },
  {
    id: 'region-hcm',
    name: 'TP. Hồ Chí Minh',
    geo: { lon: 106.70, lat: 10.78 },
    status: 'LOCKED',
    targetRoute: null,
    subtitle: 'Dinh Độc Lập, Bến Nhà Rồng & Kiến trúc đô thị · Mở khóa ở chặng tiếp theo',
    totalStations: 6,
    landmarkLabel: 'Bến Nhà Rồng · Dinh Độc Lập',
    labelSide: 'right',
  },
];

/**
 * Extensible Province Registry matching Phase 07 §XVII schema.
 * Ready for future province unlocks without changing the underlying geographic base.
 */
export const PROVINCE_HERITAGE_REGISTRY: readonly ProvinceRegistryItem[] = VIETNAM_MAP_REGIONS.map(
  (region) => ({
    provinceId: region.id,
    provinceName: region.name,
    administrativeReference: 'VIETNAM_34_REF_2025',
    mapAnchor: projectVietnamGeo(region.geo),
    geographicCoordinates: region.geo,
    landmarkAsset: `/assets/maps/landmarks/${region.id.replace('region-', '')}.png`,
    landmarkSource: 'VECTOR_CREST_FALLBACK',
    interactionRegion: { radius: region.status === 'UNLOCKED' ? 32 : 16 },
    available: region.status === 'UNLOCKED',
    unlockCondition:
      region.status === 'UNLOCKED'
        ? 'PASSPORT_ISSUED'
        : 'COMPLETE_PREVIOUS_HERITAGE_CHAPTER',
    destinationRoute: region.targetRoute,
    totalStations: region.totalStations,
    verificationStatus: 'LANDMARK_ASSET_REQUIRED',
  }),
);

export function resolveProvinceUnlockState(params: {
  available: boolean;
  completedStations: number;
  totalStations: number;
}): ProvinceUnlockState {
  if (!params.available) return 'LOCKED';
  if (params.totalStations > 0 && params.completedStations >= params.totalStations) {
    return 'COMPLETED';
  }
  if (params.completedStations > 0) {
    return 'IN_PROGRESS';
  }
  return 'AVAILABLE';
}

/**
 * Hue Exploration Map (SC-13 to SC-15):
 * Starting point is FPT School Huế; 8 exploration pins display ONLY numbers 01..08 directly on the map.
 */
export const HUE_STARTING_POINT = {
  id: 'fpt-school-hue',
  label: 'FPT School Huế',
  subtitle: 'Điểm xuất phát hành trình',
  x: 782,
  y: 534,
} as const;

export const HUE_EXPLORATION_PINS: readonly HueMapPin[] = [
  {
    id: 'HUE-01',
    pinNumber: '01',
    slotCode: 'HUE-01',
    x: 560,
    y: 336,
    zoneLabel: 'Khu vực Bắc sông Hương · Điểm 01',
    targetRoute: '/student/heritage/HUE-01',
  },
  {
    id: 'HUE-02',
    pinNumber: '02',
    slotCode: 'HUE-02',
    x: 416,
    y: 422,
    zoneLabel: 'Dọc bờ Bắc sông Hương · Điểm 02',
    targetRoute: '/student/heritage/HUE-02',
  },
  {
    id: 'HUE-03',
    pinNumber: '03',
    slotCode: 'HUE-03',
    x: 330,
    y: 556,
    zoneLabel: 'Đồi thông Tây Nam · Điểm 03',
    targetRoute: '/student/heritage/HUE-03',
  },
  {
    id: 'HUE-04',
    pinNumber: '04',
    slotCode: 'HUE-04',
    x: 486,
    y: 590,
    zoneLabel: 'Vùng đồi Nam sông Hương · Điểm 04',
    targetRoute: '/student/heritage/HUE-04',
  },
  {
    id: 'HUE-05',
    pinNumber: '05',
    slotCode: 'HUE-05',
    x: 248,
    y: 656,
    zoneLabel: 'Thượng nguồn sông Hương · Điểm 05',
    targetRoute: '/student/heritage/HUE-05',
  },
  {
    id: 'HUE-06',
    pinNumber: '06',
    slotCode: 'HUE-06',
    x: 642,
    y: 438,
    zoneLabel: 'Trung tâm bờ Nam · Điểm 06',
    targetRoute: '/student/heritage/HUE-06',
  },
  {
    id: 'HUE-07',
    pinNumber: '07',
    slotCode: 'HUE-07',
    x: 736,
    y: 294,
    zoneLabel: 'Cửa ngõ Đông Bắc · Điểm 07',
    targetRoute: '/student/heritage/HUE-07',
  },
  {
    id: 'HUE-08',
    pinNumber: '08',
    slotCode: 'HUE-08',
    x: 924,
    y: 386,
    zoneLabel: 'Phá đầm phía Đông · Điểm 08',
    targetRoute: '/student/heritage/HUE-08',
  },
];

export function clampMapTransform(
  transform: MapTransformState,
  minScale = 0.85,
  maxScale = 2.8,
  maxOffset = 460,
): MapTransformState {
  const scale = Math.max(minScale, Math.min(maxScale, transform.scale));
  const limit = maxOffset * scale;
  return {
    scale: Number(scale.toFixed(3)),
    translateX: Math.max(-limit, Math.min(limit, transform.translateX)),
    translateY: Math.max(-limit, Math.min(limit, transform.translateY)),
  };
}

/**
 * Computes a centered camera transform focused on a selected Hue map pin inside the 1200x800 viewBox.
 */
export function computeHuePinFocusTransform(pin: HueMapPin, targetScale = 1.65): MapTransformState {
  const centerX = 600;
  const centerY = 400;
  return clampMapTransform(
    {
      scale: targetScale,
      translateX: (centerX - pin.x) * targetScale,
      translateY: (centerY - pin.y) * targetScale,
    },
    0.9,
    2.5,
    520,
  );
}

export function canAccessHueExploration(passportIssued: boolean): boolean {
  return passportIssued;
}
