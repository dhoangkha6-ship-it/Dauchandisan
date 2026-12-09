/**
 * Independent Geographic Data Layer for Georeferenced Hand-Painted 2D Hue Adventure Map (V6.0 Part A).
 *
 * STRICT DATA HONESTY RULES:
 * - Stores real WGS84 coordinates (latitude, longitude) for FPT School Huế origin and all 8 stations.
 * - Explicitly distinguishes PHYSICAL_SITE vs REPRESENTATIVE_LEARNING_POINT (for thematic stations).
 * - Explicitly distinguishes mathematical direct Haversine distance vs verified road route distance.
 * - NEVER fabricates road distances or copies 7.5 km to unverified stations:
 *   ONLY HUE-03 (Imperial City / Đại Nội Huế) has verified road distance (7.5 km from user's Reference Image 01).
 *   All other stations have `routeDistanceKm: null` and display "Chưa có dữ liệu khoảng cách xác minh".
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
  /** Calibrated road polyline waypoints (% on 16:9 bird's-eye Hue map canvas) */
  routeGeometryPct: ReadonlyArray<{ xPct: number; yPct: number }>;
  routeSource: string | null;
  /** Calibrated visual anchor (% on North-up bird's-eye Hue map canvas) */
  canvasAnchorPct: { xPct: number; yPct: number };
  updatedAt: string;
}

export const UNVERIFIED_DISTANCE_TEXT = 'Chưa có dữ liệu khoảng cách xác minh';

export const FPT_SCHOOL_HUE_ORIGIN = {
  id: 'fpt-school-hue',
  label: 'FPT School Huế',
  address: 'Khu đô thị mới An Vân Dương, Thủy Thanh, TP. Huế',
  latitude: 16.4470,
  longitude: 107.6195,
  locationSource: 'Tổ hợp Giáo dục FPT Huế (An Vân Dương, Huế)',
  canvasAnchorPct: { xPct: 72.4, yPct: 72.2 },
} as const;

export const HUE_STATION_GEO_REGISTRY: ReadonlyArray<HueGeoAnchorRecord> = [
  {
    stationId: 'HUE-01',
    stationNumber: '01',
    stationName: 'Dấu tích Cổ đại Huế',
    geographicAnchor: 'Tháp Chăm Phú Diên & tầng văn hóa Sa Huỳnh – Chăm Pa',
    latitude: 16.5194,
    longitude: 107.7219,
    locationSource: 'Di tích Tháp Chăm Phú Diên (huyện Phú Vang, Huế)',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: null,
    travelMode: null,
    routeGeometryPct: [
      { xPct: 72.4, yPct: 72.2 },
      { xPct: 79.5, yPct: 58.0 },
      { xPct: 84.0, yPct: 41.0 },
      { xPct: 86.2, yPct: 24.5 },
    ],
    routeSource: null,
    canvasAnchorPct: { xPct: 86.2, yPct: 24.5 },
    updatedAt: '2026-12-08',
  },
  {
    stationId: 'HUE-02',
    stationNumber: '02',
    stationName: 'Dòng chảy Lịch sử Huế',
    geographicAnchor: 'Cụm di tích bờ Bắc sông Hương – Chùa Thiên Mụ (Thuận Hóa – Phú Xuân)',
    latitude: 16.4533,
    longitude: 107.5450,
    locationSource: 'Điểm đại diện chủ đề Thuận Hóa – Phú Xuân (khu vực Thiên Mụ, Kim Long)',
    locationType: 'REPRESENTATIVE_LEARNING_POINT',
    verificationStatus: 'TEACHER_CONFIRMED_ANCHOR',
    routeDistanceKm: null,
    travelMode: null,
    routeGeometryPct: [
      { xPct: 72.4, yPct: 72.2 },
      { xPct: 55.0, yPct: 60.5 },
      { xPct: 46.2, yPct: 52.8 },
      { xPct: 33.5, yPct: 57.5 },
      { xPct: 16.8, yPct: 54.0 },
    ],
    routeSource: null,
    canvasAnchorPct: { xPct: 16.8, yPct: 54.0 },
    updatedAt: '2026-12-08',
  },
  {
    stationId: 'HUE-03',
    stationNumber: '03',
    stationName: 'Cố đô Triều Nguyễn',
    geographicAnchor: 'Hoàng thành Huế – Ngọ Môn (Quần thể Di tích Cố đô Huế)',
    latitude: 16.4698,
    longitude: 107.5784,
    locationSource: 'Ngọ Môn – Hoàng thành Huế (WGS84 xác minh + Ảnh tham chiếu 01–04)',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: 7.5,
    travelMode: 'ROAD_VEHICLE',
    routeGeometryPct: [
      { xPct: 72.4, yPct: 72.2 },
      { xPct: 62.5, yPct: 62.0 },
      { xPct: 54.2, yPct: 54.6 },
      { xPct: 46.2, yPct: 52.2 },
      { xPct: 40.5, yPct: 42.6 },
      { xPct: 35.0, yPct: 34.4 },
    ],
    routeSource: 'Tuyến đường bộ xác minh từ Tổ hợp Giáo dục FPT đến Hoàng thành Huế (/assets/verified/hue_fpt_to_citadel_route.jpg)',
    canvasAnchorPct: { xPct: 35.0, yPct: 34.4 },
    updatedAt: '2026-12-09',
  },
  {
    stationId: 'HUE-04',
    stationNumber: '04',
    stationName: 'Ký ức Đấu tranh & Phát triển',
    geographicAnchor: 'Không gian tư liệu lịch sử cách mạng trung tâm TP. Huế',
    latitude: 16.4628,
    longitude: 107.5906,
    locationSource: 'Điểm học tập đại diện khu vực Bảo tàng & Lưu niệm trung tâm Huế',
    locationType: 'REPRESENTATIVE_LEARNING_POINT',
    verificationStatus: 'TEACHER_CONFIRMED_ANCHOR',
    routeDistanceKm: null,
    travelMode: null,
    routeGeometryPct: [
      { xPct: 72.4, yPct: 72.2 },
      { xPct: 60.0, yPct: 58.2 },
      { xPct: 53.5, yPct: 46.5 },
      { xPct: 52.5, yPct: 26.8 },
    ],
    routeSource: null,
    canvasAnchorPct: { xPct: 52.5, yPct: 26.8 },
    updatedAt: '2026-12-08',
  },
  {
    stationId: 'HUE-05',
    stationNumber: '05',
    stationName: 'Hồn chữ & Làng nghề Huế',
    geographicAnchor: 'Làng tranh dân gian Làng Sình (Phú Mậu, TP. Huế)',
    latitude: 16.5065,
    longitude: 107.6138,
    locationSource: 'Làng nghề tranh dân gian Làng Sình (hạ lưu sông Hương, Huế)',
    locationType: 'PHYSICAL_SITE',
    verificationStatus: 'VERIFIED_GEO',
    routeDistanceKm: null,
    travelMode: null,
    routeGeometryPct: [
      { xPct: 72.4, yPct: 72.2 },
      { xPct: 68.0, yPct: 54.0 },
      { xPct: 66.5, yPct: 39.2 },
      { xPct: 66.8, yPct: 25.0 },
    ],
    routeSource: null,
    canvasAnchorPct: { xPct: 66.8, yPct: 25.0 },
    updatedAt: '2026-12-08',
  },
  {
    stationId: 'HUE-06',
    stationNumber: '06',
    stationName: 'Âm sắc & Nghệ thuật Huế',
    geographicAnchor: 'Không gian Ca Huế, Nhã nhạc & Nhà rường bên bờ Nam sông Hương',
    latitude: 16.4614,
    longitude: 107.5882,
    locationSource: 'Điểm học tập đại diện không gian văn hóa – nghệ thuật trung tâm Huế',
    locationType: 'REPRESENTATIVE_LEARNING_POINT',
    verificationStatus: 'TEACHER_CONFIRMED_ANCHOR',
    routeDistanceKm: null,
    travelMode: null,
    routeGeometryPct: [
      { xPct: 72.4, yPct: 72.2 },
      { xPct: 63.0, yPct: 65.5 },
      { xPct: 55.2, yPct: 58.6 },
    ],
    routeSource: null,
    canvasAnchorPct: { xPct: 55.2, yPct: 58.6 },
    updatedAt: '2026-12-08',
  },
  {
    stationId: 'HUE-07',
    stationNumber: '07',
    stationName: 'Thiên nhiên & Hệ sinh thái Huế',
    geographicAnchor: 'Đồi Vọng Cảnh – Thượng nguồn sông Hương & vành đai xanh Tây Nam Huế',
    latitude: 16.4258,
    longitude: 107.5542,
    locationSource: 'Điểm học tập đại diện hệ sinh thái sông Hương – đồi núi Tây Nam Huế',
    locationType: 'REPRESENTATIVE_LEARNING_POINT',
    verificationStatus: 'TEACHER_CONFIRMED_ANCHOR',
    routeDistanceKm: null,
    travelMode: null,
    routeGeometryPct: [
      { xPct: 72.4, yPct: 72.2 },
      { xPct: 54.0, yPct: 78.0 },
      { xPct: 37.5, yPct: 77.2 },
      { xPct: 23.0, yPct: 74.5 },
    ],
    routeSource: null,
    canvasAnchorPct: { xPct: 23.0, yPct: 74.5 },
    updatedAt: '2026-12-08',
  },
  {
    stationId: 'HUE-08',
    stationNumber: '08',
    stationName: 'Huế Hôm Nay & Tương Lai',
    geographicAnchor: 'Không gian đô thị di sản xanh dọc sông Hương & Cầu Trường Tiền',
    latitude: 16.4646,
    longitude: 107.5955,
    locationSource: 'Điểm học tập đại diện đô thị di sản xanh trung tâm TP. Huế',
    locationType: 'REPRESENTATIVE_LEARNING_POINT',
    verificationStatus: 'TEACHER_CONFIRMED_ANCHOR',
    routeDistanceKm: null,
    travelMode: null,
    routeGeometryPct: [
      { xPct: 72.4, yPct: 72.2 },
      { xPct: 68.5, yPct: 58.0 },
      { xPct: 64.2, yPct: 48.2 },
    ],
    routeSource: null,
    canvasAnchorPct: { xPct: 64.2, yPct: 48.2 },
    updatedAt: '2026-12-08',
  },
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

/**
 * Computes direct straight-line distance from FPT School Huế to a station based purely on WGS84 coordinates.
 */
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

/**
 * Strictly honest road-route distance formatter:
 * Returns verified km ONLY when `routeDistanceKm` is genuinely verified; otherwise returns
 * the exact required fallback: "Chưa có dữ liệu khoảng cách xác minh".
 */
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
 * Geographic WGS84 bounding box projection utility for unit testing & external GIS synchronization.
 */
export const HUE_GEO_BBOX = {
  minLon: 107.515,
  maxLon: 107.745,
  minLat: 16.405,
  maxLat: 16.540,
} as const;

export function projectGeoToHueMap(lat: number, lon: number): { xPct: number; yPct: number } {
  const xPct = ((lon - HUE_GEO_BBOX.minLon) / (HUE_GEO_BBOX.maxLon - HUE_GEO_BBOX.minLon)) * 100;
  const yPct = ((HUE_GEO_BBOX.maxLat - lat) / (HUE_GEO_BBOX.maxLat - HUE_GEO_BBOX.minLat)) * 100;
  return {
    xPct: Number(Math.max(4, Math.min(96, xPct)).toFixed(2)),
    yPct: Number(Math.max(4, Math.min(96, yPct)).toFixed(2)),
  };
}
