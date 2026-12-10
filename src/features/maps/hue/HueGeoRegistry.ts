import {
  HUE_PROVINCE_GIS_BBOX,
  projectWgs84ToHueCanvas,
} from './hueProvinceGisData';

/**
 * Independent Geographic Data Layer for Georeferenced Hand-Painted 2D Hue Heritage Map (V13.2).
 *
 * STRICT DATA HONESTY & GIS ALIGNMENT RULES:
 * - Stores verified WGS84 coordinates (latitude, longitude) for all 8 fixed representative Hue landmarks.
 * - `canvasAnchorPct` is computed strictly from `projectWgs84ToHueCanvas(lat, lon)` — NEVER hand-fudged!
 * - Keeps `FPT_SCHOOL_HUE_ORIGIN` exclusively for the separate Travel System (`TravelRouteManager`),
 *   NOT displayed on the Hue Heritage Map canvas.
 * - ONLY HUE-03 (Ngọ Môn, Đại Nội Huế) has verified road distance (7.5 km from owner's video reference).
 *   All other 7 stations retain `routeDistanceKm: null` and `UNVERIFIED_DISTANCE_TEXT`.
 */

export type GeoLocationType = 'PHYSICAL_SITE' | 'REPRESENTATIVE_LEARNING_POINT';
export type GeoVerificationStatus = 'VERIFIED_GEO' | 'TEACHER_CONFIRMED_ANCHOR';
export type GeoTravelMode = 'ROAD_VEHICLE' | 'BICYCLE' | 'WALKING' | null;

export interface HueGeoAnchorRecord {
  stationId: string;
  stationNumber: string;
  stationName: string;
  geographicAnchor: string;
  latitude: number;
  longitude: number;
  locationSource: string;
  locationType: GeoLocationType;
  verificationStatus: GeoVerificationStatus;
  /** Verified road route distance from FPT School Huế (km), or null if unverified */
  routeDistanceKm: number | null;
  travelMode: GeoTravelMode;
  /** Retained for Travel System compatibility; NOT drawn on the Hue Heritage Map overview */
  routeGeometryPct: ReadonlyArray<{ xPct: number; yPct: number }>;
  routeSource: string | null;
  /** Exact GIS-projected anchor (% on 16:9 Hue Heritage Map canvas) */
  canvasAnchorPct: { xPct: number; yPct: number };
  updatedAt: string;
}

export const UNVERIFIED_DISTANCE_TEXT = 'Chưa có dữ liệu khoảng cách xác minh';

const fptProjected = projectWgs84ToHueCanvas(16.4591559, 107.6295939);

export const FPT_SCHOOL_HUE_ORIGIN = {
  id: 'fpt-school-hue',
  label: 'FPT School Huế',
  address: 'Khu đô thị mới An Vân Dương, Thủy Thanh, TP. Huế',
  latitude: 16.4591559,
  longitude: 107.6295939,
  locationSource: 'Google Maps WGS84 xác minh bởi chủ dự án (V15.3 §10)',
  canvasAnchorPct: { xPct: fptProjected.xPct, yPct: fptProjected.yPct },
} as const;

function buildGeoRecord(
  input: Omit<HueGeoAnchorRecord, 'canvasAnchorPct' | 'routeGeometryPct'>,
): HueGeoAnchorRecord {
  const projected = projectWgs84ToHueCanvas(input.latitude, input.longitude);
  const anchor = { xPct: projected.xPct, yPct: projected.yPct };
  return {
    ...input,
    canvasAnchorPct: anchor,
    routeGeometryPct: [FPT_SCHOOL_HUE_ORIGIN.canvasAnchorPct, anchor],
  };
}

export const HUE_STATION_GEO_REGISTRY: ReadonlyArray<HueGeoAnchorRecord> = [
  buildGeoRecord({
    stationId: 'HUE-01',
    stationNumber: '01',
    stationName: 'Mật mã vùng đất cổ',
    geographicAnchor: 'Tháp Phú Diên (xã Phú Diên, huyện Phú Vang)',
    latitude: 16.5194,
    longitude: 107.7219,
    locationSource: 'Di tích kiến trúc Chăm Tháp Phú Diên (WGS84 xác minh)',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: null,
    travelMode: null,
    routeSource: null,
    updatedAt: '2026-12-09',
  }),
  buildGeoRecord({
    stationId: 'HUE-02',
    stationNumber: '02',
    stationName: 'Theo dòng lịch sử',
    geographicAnchor: 'Trung tâm Văn hóa Huyền Trân, 151 Thiên Thai, Huế',
    latitude: 16.4177941,
    longitude: 107.6084502,
    locationSource: 'Google Maps xác minh (https://maps.app.goo.gl/5tEBT6H22445B6Wp7) — 151 Thiên Thai, Huế',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: 8.8,
    travelMode: 'ROAD_VEHICLE',
    routeSource:
      'Google Maps xác minh (https://maps.app.goo.gl/5tEBT6H22445B6Wp7): FPT School Huế → rẽ trái Võ Chí Công/QL49 → rẽ trái Tam Thai → Chín Hầm → Trung tâm Văn hóa Huyền Trân (8.8 km · ~16 phút)',
    updatedAt: '2026-12-10',
  }),
  buildGeoRecord({
    stationId: 'HUE-03',
    stationNumber: '03',
    stationName: 'Cố đô triều Nguyễn',
    geographicAnchor: 'Ngọ Môn, Đại Nội Huế (Quần thể Di tích Cố đô Huế)',
    latitude: 16.4673,
    longitude: 107.579,
    locationSource: 'Ngọ Môn – Đại Nội Huế (WGS84 xác minh)',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: 7.5,
    travelMode: 'ROAD_VEHICLE',
    routeSource:
      'Video hành trình tham chiếu & ảnh lộ trình xác minh (/assets/verified/hue_fpt_to_citadel_route.jpg): FPT School Huế → Cầu Phú Xuân → Cửa Ngăn → Ngọ Môn (7.5 km)',
    updatedAt: '2026-12-09',
  }),
  buildGeoRecord({
    stationId: 'HUE-04',
    stationNumber: '04',
    stationName: 'Dấu chân người đi trước',
    geographicAnchor: 'Bảo tàng Hồ Chí Minh, 7 Lê Lợi (bờ Nam sông Hương)',
    latitude: 16.4631,
    longitude: 107.5844,
    locationSource: 'Bảo tàng Hồ Chí Minh TP. Huế, số 7 Lê Lợi (WGS84 xác minh)',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: null,
    travelMode: null,
    routeSource: null,
    updatedAt: '2026-12-09',
  }),
  buildGeoRecord({
    stationId: 'HUE-05',
    stationNumber: '05',
    stationName: 'Đôi tay giữ hồn di sản',
    geographicAnchor: 'Tranh làng Sình – Nghệ nhân Kỳ Hữu Phước (Lại Ân, Dương Nỗ, Huế)',
    latitude: 16.5225155,
    longitude: 107.5762058,
    locationSource: 'Google Maps xác minh (https://maps.app.goo.gl/4vZqJDRxwL9ScgH3A) — Lại Ân, Dương Nỗ, Huế',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: 15,
    travelMode: 'ROAD_VEHICLE',
    routeSource:
      'Google Maps xác minh (https://maps.app.goo.gl/4vZqJDRxwL9ScgH3A): FPT School Huế → rẽ phải Võ Chí Công/QL49 → Võ Văn Kiệt → QL49B → vòng xuyến lối ra thứ 3 vào ĐT2 → đường địa phương → đường xóm 8 (Coffee Nhật Huy) → nhà nghệ nhân Kỳ Hữu Phước (15 km · ~21 phút)',
    updatedAt: '2026-12-10',
  }),
  buildGeoRecord({
    stationId: 'HUE-06',
    stationNumber: '06',
    stationName: 'Thanh âm xứ Huế',
    geographicAnchor: 'Bến thuyền Tòa Khâm (49 Lê Lợi, bờ Nam sông Hương)',
    latitude: 16.4679,
    longitude: 107.5905,
    locationSource: 'Bến thuyền Tòa Khâm, 49 Lê Lợi, TP. Huế (WGS84 xác minh)',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: null,
    travelMode: null,
    routeSource: null,
    updatedAt: '2026-12-09',
  }),
  buildGeoRecord({
    stationId: 'HUE-07',
    stationNumber: '07',
    stationName: 'Huế: Bản hòa ca thiên nhiên',
    geographicAnchor: 'Rừng ngập mặn Rú Chá (xã Hương Phong, ven phá Tam Giang)',
    latitude: 16.5572,
    longitude: 107.6194,
    locationSource: 'Rừng ngập mặn nguyên sinh Rú Chá, Hương Phong, TP. Huế (WGS84 xác minh)',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: null,
    travelMode: null,
    routeSource: null,
    updatedAt: '2026-12-09',
  }),
  buildGeoRecord({
    stationId: 'HUE-08',
    stationNumber: '08',
    stationName: 'Huế hôm nay, Huế ngày mai',
    geographicAnchor: 'Công viên Thương Bạc (đường Trần Hưng Đạo, bờ Bắc sông Hương)',
    latitude: 16.4682,
    longitude: 107.5838,
    locationSource: 'Công viên Thương Bạc, đường Trần Hưng Đạo, TP. Huế (WGS84 xác minh)',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: null,
    travelMode: null,
    routeSource: null,
    updatedAt: '2026-12-09',
  }),
];

export function getHueGeoRecord(stationId: string): HueGeoAnchorRecord | undefined {
  return HUE_STATION_GEO_REGISTRY.find((r) => r.stationId === stationId);
}

/**
 * Pure mathematical Haversine formula computing direct (straight-line) distance in km
 * between two WGS84 latitude/longitude points. Never presented as road route distance!
 */
export function computeHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export function getDirectDistanceFromSchoolKm(stationId: string): number | null {
  const rec = getHueGeoRecord(stationId);
  if (!rec) return null;
  return computeHaversineKm(
    FPT_SCHOOL_HUE_ORIGIN.latitude,
    FPT_SCHOOL_HUE_ORIGIN.longitude,
    rec.latitude,
    rec.longitude,
  );
}

export function formatVerifiedRoadDistance(stationId: string): {
  isVerified: boolean;
  label: string;
  routeSource: string | null;
} {
  const rec = getHueGeoRecord(stationId);
  if (!rec || rec.routeDistanceKm === null) {
    return {
      isVerified: false,
      label: UNVERIFIED_DISTANCE_TEXT,
      routeSource: null,
    };
  }
  return {
    isVerified: true,
    label: `~${rec.routeDistanceKm.toFixed(1)} km (tuyến đường bộ xác minh)`,
    routeSource: rec.routeSource,
  };
}

/**
 * Geographic WGS84 bounding box synced strictly to the full-territory isotropic GIS projection.
 */
export const HUE_GEO_BBOX = {
  minLon: HUE_PROVINCE_GIS_BBOX.minLon,
  maxLon: HUE_PROVINCE_GIS_BBOX.maxLon,
  minLat: HUE_PROVINCE_GIS_BBOX.minLat,
  maxLat: HUE_PROVINCE_GIS_BBOX.maxLat,
} as const;

export function projectGeoToHueMap(lat: number, lon: number): { xPct: number; yPct: number } {
  const p = projectWgs84ToHueCanvas(lat, lon);
  return {
    xPct: Number(Math.max(4, Math.min(96, p.xPct)).toFixed(2)),
    yPct: Number(Math.max(4, Math.min(96, p.yPct)).toFixed(2)),
  };
}
