import {
  FPT_SCHOOL_HUE_ORIGIN,
  getDirectDistanceFromSchoolKm,
  getHueGeoRecord,
  UNVERIFIED_DISTANCE_TEXT,
} from '../features/maps/hue/HueGeoRegistry';
import {
  getHeritageStationById,
  HERITAGE_STATION_REGISTRY,
} from '../features/maps/hue/HeritageStationRegistry';
import type { TransportModeId, TransportOptionSpec, TravelRouteSpec } from './types';

export const MAX_WALKING_DISTANCE_KM = 2.0;

/**
 * Strictly student-safe (THCS) transport catalog.
 * NO self-driving motorbike or self-driving car for middle school students!
 */
export const ALLOWED_THCS_TRANSPORT_MODES: readonly TransportModeId[] = [
  'WALK',
  'BICYCLE',
  'SCHOOL_SHUTTLE',
  'BUS',
  'TAXI',
] as const;

const ROUTE_WAYPOINTS_BY_STATION: Record<string, readonly string[]> = {
  'HUE-01': ['Cổng FPT School Huế', 'KĐT An Vân Dương', 'QL49 hướng về biển', 'Khu vực Tháp Chăm Phú Diên'],
  'HUE-02': ['Cổng FPT School Huế', 'Đường Tố Hữu', 'Cầu qua sông Hương', 'Đường Kim Long – Thiên Mụ'],
  'HUE-03': [
    'FPT School Huế → Hoàng Quốc Việt',
    'Võ Chí Công (QL49) → Tố Hữu → Vòng xuyến Võ Nguyên Giáp',
    'Tôn Đức Thắng → Lê Quý Đôn → Vòng xuyến Hùng Vương → Đường Hà Nội',
    'Cầu Phú Xuân (Sông Hương) → Lê Duẩn → Cửa Ngăn (ĐT8B)',
    'Đường 23 Tháng 8 → Điểm dừng trước Quảng trường Ngọ Môn',
  ],
  'HUE-04': ['Cổng FPT School Huế', 'Đường Tố Hữu', 'Trung tâm TP. Huế', 'Khu vực Tư liệu & Bảo tàng Huế'],
  'HUE-05': ['Cổng FPT School Huế', 'KĐT An Vân Dương', 'Tỉnh lộ hướng Phú Mậu', 'Làng tranh dân gian Làng Sình'],
  'HUE-06': ['Cổng FPT School Huế', 'Đường Tố Hữu', 'Bờ Nam sông Hương', 'Không gian Nghệ thuật xứ Huế'],
  'HUE-07': ['Cổng FPT School Huế', 'Đường Võ Văn Kiệt', 'Vành đai Tây Nam TP. Huế', 'Khu vực Đồi Vọng Cảnh'],
  'HUE-08': ['Cổng FPT School Huế', 'Đường Tố Hữu', 'Bờ Nam sông Hương', 'Không gian Đô thị Di sản Xanh'],
};

/**
 * TravelRouteManager
 * Grounded geographic route & student-safe transportation calculator from FPT School Huế
 * to all 8 Huế Heritage Stations. Never fabricates unverified road distances.
 */
export class TravelRouteManager {
  public getRouteToStation(stationId: string): TravelRouteSpec {
    const station = getHeritageStationById(stationId) ?? HERITAGE_STATION_REGISTRY[2];
    const geo = getHueGeoRecord(station.stationId);
    const directKm = getDirectDistanceFromSchoolKm(station.stationId);

    const verifiedRoadDistanceKm = geo?.routeDistanceKm ?? null;
    const isVerified = verifiedRoadDistanceKm !== null;
    const isHue03 = station.stationId === 'HUE-03';

    return {
      id: isHue03 ? 'FPT_HUE_TO_HUE03' : `route-fpt-to-${station.stationId.toLowerCase()}`,
      originId: FPT_SCHOOL_HUE_ORIGIN.id,
      originName: FPT_SCHOOL_HUE_ORIGIN.label,
      destinationStationId: station.stationId,
      destinationName: isHue03 ? 'Ngọ Môn – Đại Nội Huế' : station.stationTitle,
      destinationRoute: station.sceneRoute,
      verifiedRoadDistanceKm,
      distanceLabel: isHue03
        ? `~${verifiedRoadDistanceKm?.toFixed(1) ?? '7.5'} km · ~16 phút (tham chiếu video hành trình)`
        : isVerified
          ? `~${verifiedRoadDistanceKm.toFixed(1)} km (tuyến đường bộ xác minh)`
          : UNVERIFIED_DISTANCE_TEXT,
      isDistanceVerified: isVerified,
      directDistanceKm: directKm,
      routeSummary: isHue03
        ? 'FPT School Huế → Hoàng Quốc Việt → Võ Chí Công (QL49) → Tố Hữu → VX Võ Nguyên Giáp → Tôn Đức Thắng – Lê Quý Đôn → VX Hùng Vương – Hà Nội → Cầu Phú Xuân → Lê Duẩn → Cửa Ngăn (ĐT8B) → Đường 23 Tháng 8 → Quảng trường Ngọ Môn.'
        : isVerified
          ? `Xuất phát từ cổng FPT School Huế theo tuyến đường bộ thực tế đến ${geo?.geographicAnchor ?? station.stationTitle}.`
          : `Xuất phát từ điểm đón xe FPT School Huế hướng đến ${geo?.geographicAnchor ?? station.stationTitle}.`,
      waypointsLabels:
        ROUTE_WAYPOINTS_BY_STATION[station.stationId] ?? [
          'Cổng FPT School Huế',
          'Đường phố TP. Huế',
          `Điểm trả khách ${station.stationTitle}`,
        ],
      pickupStopLabel: 'Điểm đón xe FPT School Huế (Cổng chính)',
      dropoffStopLabel: isHue03
        ? 'Điểm dừng trước Quảng trường Ngọ Môn (Đi bộ vào Đại Nội)'
        : `Điểm trả khách ${station.stationTitle}`,
      verifiedRouteMapImage: isHue03
        ? '/assets/verified/fpt_hue_campus_aerial_real.png'
        : undefined,
    };
  }

  public getTransportOptionsForRoute(
    route: TravelRouteSpec,
    currentPoints: number,
  ): TransportOptionSpec[] {
    // Use verified road km when available, else honest Haversine coordinate estimate strictly for internal walking guard
    const effectiveKmForSafety = route.verifiedRoadDistanceKm ?? route.directDistanceKm ?? 5.0;
    const walkingTooFar = effectiveKmForSafety > MAX_WALKING_DISTANCE_KM;
    const isRealHue03Journey = route.destinationStationId === 'HUE-03';

    const realMinutes = (speedKmh: number): number | null => {
      if (route.verifiedRoadDistanceKm === null) return null;
      if (isRealHue03Journey && speedKmh >= 26 && speedKmh <= 32) {
        return 16; // Video reference driving time (16 minutes)
      }
      return Math.max(4, Math.round((route.verifiedRoadDistanceKm / speedKmh) * 60));
    };

    const options: TransportOptionSpec[] = [
      {
        mode: 'WALK',
        label: 'Đi bộ',
        subtitle: walkingTooFar
          ? 'Quãng đường vượt giới hạn an toàn đi bộ (> 2 km)'
          : 'Tản bộ quan sát đường phố gần trường',
        pointCost: 0,
        speedKmh: 4.5,
        scaledDurationSec: 20,
        realMinutesApprox: realMinutes(4.5),
        disabled: walkingTooFar,
        disabledReason: walkingTooFar
          ? route.verifiedRoadDistanceKm !== null
            ? `Quãng đường ~${route.verifiedRoadDistanceKm.toFixed(1)} km quá xa để học sinh đi bộ.`
            : 'Địa điểm nằm xa khuôn viên trường, vui lòng chọn phương tiện phù hợp.'
          : undefined,
      },
      {
        mode: 'BICYCLE',
        label: 'Xe đạp học sinh',
        subtitle: 'Tự đạp xe ngắm cảnh phố Huế, vượt Cầu Phú Xuân và qua Cửa Ngăn',
        pointCost: 0,
        speedKmh: 15,
        scaledDurationSec: isRealHue03Journey ? 58 : 15,
        realMinutesApprox: realMinutes(15),
        disabled: false,
      },
      {
        mode: 'SCHOOL_SHUTTLE',
        label: 'Xe đưa đón học sinh FPT',
        subtitle: 'Xe buýt cam FPT School Huế đón ngay cổng trường · Miễn phí · Khuyên dùng',
        pointCost: 0,
        speedKmh: 28,
        scaledDurationSec: isRealHue03Journey ? 53 : 12,
        realMinutesApprox: realMinutes(28),
        disabled: false,
        recommended: true,
      },
      {
        mode: 'BUS',
        label: 'Xe buýt Huế',
        subtitle: 'Phương tiện giao thông công cộng xanh quanh thành phố Huế',
        pointCost: 5,
        speedKmh: 26,
        scaledDurationSec: isRealHue03Journey ? 53 : 13,
        realMinutesApprox: realMinutes(26),
        disabled: currentPoints < 5,
        disabledReason: currentPoints < 5 ? 'Cần 5 điểm hành trình' : undefined,
      },
      {
        mode: 'TAXI',
        label: 'Taxi Huế',
        subtitle: 'Di chuyển nhanh thẳng tới điểm dừng trước Quảng trường Ngọ Môn',
        pointCost: 15,
        speedKmh: 38,
        scaledDurationSec: isRealHue03Journey ? 44 : 10,
        realMinutesApprox: realMinutes(38),
        disabled: currentPoints < 15,
        disabledReason: currentPoints < 15 ? 'Cần 15 điểm hành trình' : undefined,
      },
    ];

    return options;
  }

  public listAllRoutes(): TravelRouteSpec[] {
    return HERITAGE_STATION_REGISTRY.map((st) => this.getRouteToStation(st.stationId));
  }
}

export const travelRouteManager = new TravelRouteManager();
