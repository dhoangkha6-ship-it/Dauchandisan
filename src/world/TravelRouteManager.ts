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
  'SCHOOL_SHUTTLE',
  'BICYCLE',
  'BUS',
  'CYCLO',
  'ELECTRIC_CAR',
  'DRAGON_BOAT',
  'TAXI',
] as const;

const WATERWAY_STATIONS = new Set(['HUE-02', 'HUE-06', 'HUE-08']);

const ROUTE_WAYPOINTS_BY_STATION: Record<string, readonly string[]> = {
  'HUE-01': ['Cổng FPT School Huế', 'KĐT An Vân Dương', 'QL49 hướng về biển', 'Khu vực Tháp Chăm Phú Diên'],
  'HUE-02': [
    'Cổng FPT School Huế → rẽ trái Võ Chí Công / QL49 (5,1 km)',
    'Rẽ trái Đường Tam Thai (2,8 km)',
    'Rẽ trái khu vực di tích Chín Hầm (400 m)',
    'Trung tâm Văn hóa Huyền Trân (151 Thiên Thai)',
  ],
  'HUE-03': [
    'FPT School Huế → Hoàng Quốc Việt → Võ Chí Công (QL49) → Tố Hữu → VX Võ Nguyên Giáp',
    'Tôn Đức Thắng → Lê Quý Đôn → VX Hùng Vương → Đường Hà Nội → Cầu Phú Xuân',
    'Đường Lê Duẩn → Điểm dừng / gửi xe trước Cửa Ngăn (xuống xe đi bộ)',
    'Phố dịch vụ (Nón lá, Áo dài, Máy bán nước) → Đi bộ xuyên Cửa Ngăn',
    'Khu xếp hàng & Quầy vé (sau Cửa Ngăn) → Kiểm tra vé → Ngọ Môn – Đại Nội Huế',
  ],
  'HUE-04': ['Cổng FPT School Huế', 'Đường Tố Hữu', 'Trung tâm TP. Huế', 'Khu vực Tư liệu & Bảo tàng Huế'],
  'HUE-05': ['Cổng FPT School Huế', 'KĐT An Vân Dương', 'Tỉnh lộ hướng Phú Mậu', 'Làng tranh dân gian Làng Sình'],
  'HUE-06': ['Cổng FPT School Huế', 'Đường Tố Hữu', 'Bến Tòa Khâm · Bờ Nam sông Hương', 'Không gian Nghệ thuật xứ Huế'],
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
        ? 'Điểm dừng / gửi xe trước Cửa Ngăn (Đường Lê Duẩn — xuống xe đi bộ qua Phố dịch vụ & Cửa Ngăn)'
        : `Điểm trả khách ${station.stationTitle}`,
      verifiedRouteMapImage: isHue03
        ? '/assets/verified/fpt_hue_campus_aerial_real.png'
        : undefined,
    };
  }

  public getTransportOptionsForRoute(
    route: TravelRouteSpec,
    currentCoins: number,
    dynamicFares?: Record<string, number>,
  ): TransportOptionSpec[] {
    const effectiveKmForSafety = route.verifiedRoadDistanceKm ?? route.directDistanceKm ?? 5.0;
    const walkingTooFar = effectiveKmForSafety > MAX_WALKING_DISTANCE_KM;
    const isRealHue03Journey = route.destinationStationId === 'HUE-03';
    const supportsWaterway = WATERWAY_STATIONS.has(route.destinationStationId);

    const fareOf = (mode: string, fallback: number): number => {
      if (mode === 'WALK' || mode === 'SCHOOL_SHUTTLE') return 0;
      const val = dynamicFares?.[mode];
      return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : fallback;
    };

    const realMinutes = (speedKmh: number): number | null => {
      if (route.verifiedRoadDistanceKm === null) return null;
      if (isRealHue03Journey && speedKmh >= 26 && speedKmh <= 32) {
        return 16; // Video reference driving time (16 minutes)
      }
      return Math.max(4, Math.round((route.verifiedRoadDistanceKm / speedKmh) * 60));
    };

    const bikeCost = fareOf('BICYCLE', 10);
    const busCost = fareOf('BUS', 20);
    const cycloCost = fareOf('CYCLO', 25);
    const electricCost = fareOf('ELECTRIC_CAR', 35);
    const boatCost = fareOf('DRAGON_BOAT', 50);

    const options: TransportOptionSpec[] = [
      {
        mode: 'WALK',
        label: 'Đi bộ',
        subtitle: walkingTooFar
          ? 'Quãng đường vượt giới hạn an toàn đi bộ (> 2 km)'
          : 'Tản bộ quan sát đường phố gần trường · Miễn phí',
        traits: 'Đường bộ ngắn · 0 xu · Quan sát trực tiếp',
        routeType: 'ROAD',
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
        mode: 'SCHOOL_SHUTTLE',
        label: 'Xe đưa đón học sinh FPT',
        subtitle: 'Phương án miễn phí luôn sẵn sàng cho học sinh ngay cả khi hết xu',
        traits: 'Đường bộ · Miễn phí (0 xu) · An toàn · Luôn khả dụng',
        routeType: 'ROAD',
        pointCost: 0,
        speedKmh: 28,
        scaledDurationSec: isRealHue03Journey ? 53 : 12,
        realMinutesApprox: realMinutes(28),
        disabled: false,
        recommended: true,
      },
      {
        mode: 'BICYCLE',
        label: 'Xe đạp',
        subtitle: 'Tự đạp xe ngắm cảnh phố Huế, thân thiện môi trường',
        traits: 'Đường bộ · Nhịp chậm · Vận động xanh',
        routeType: 'ROAD',
        pointCost: bikeCost,
        speedKmh: 15,
        scaledDurationSec: isRealHue03Journey ? 58 : 15,
        realMinutesApprox: realMinutes(15),
        disabled: currentCoins < bikeCost,
        disabledReason: currentCoins < bikeCost ? `Cần ${bikeCost} Xu Di sản (có thể đi Xe trường miễn phí)` : undefined,
      },
      {
        mode: 'BUS',
        label: 'Xe buýt',
        subtitle: 'Phương tiện giao thông công cộng chạy đúng tuyến đường bộ Huế',
        traits: 'Đường bộ · Công cộng · Ổn định',
        routeType: 'ROAD',
        pointCost: busCost,
        speedKmh: 26,
        scaledDurationSec: isRealHue03Journey ? 53 : 13,
        realMinutesApprox: realMinutes(26),
        disabled: currentCoins < busCost,
        disabledReason: currentCoins < busCost ? `Cần ${busCost} Xu Di sản` : undefined,
      },
      {
        mode: 'CYCLO',
        label: 'Xích lô',
        subtitle: 'Trải nghiệm văn hóa Xích lô Huế thong dong ngắm phố cổ và hàng cây xanh',
        traits: 'Đường bộ · Góc nhìn thoáng · Bản sắc Huế',
        routeType: 'ROAD',
        pointCost: cycloCost,
        speedKmh: 13,
        scaledDurationSec: isRealHue03Journey ? 60 : 16,
        realMinutesApprox: realMinutes(13),
        disabled: currentCoins < cycloCost,
        disabledReason: currentCoins < cycloCost ? `Cần ${cycloCost} Xu Di sản` : undefined,
      },
      {
        mode: 'ELECTRIC_CAR',
        label: 'Xe điện',
        subtitle: 'Xe điện du lịch xanh êm ái, không khói bụi quanh khu di sản Huế',
        traits: 'Đường bộ · Êm ái · Không khí thải',
        routeType: 'ROAD',
        pointCost: electricCost,
        speedKmh: 34,
        scaledDurationSec: isRealHue03Journey ? 46 : 11,
        realMinutesApprox: realMinutes(34),
        disabled: currentCoins < electricCost,
        disabledReason: currentCoins < electricCost ? `Cần ${electricCost} Xu Di sản` : undefined,
      },
    ];

    // Waterway-only vehicle strictly shown on verified Perfume River routes (HUE-02, HUE-06, HUE-08)
    if (supportsWaterway) {
      options.push({
        mode: 'DRAGON_BOAT',
        label: 'Thuyền rồng',
        subtitle: 'Tuyến đường thủy dọc sông Hương thơ mộng ghé bến thuyền di sản',
        traits: 'Đường thủy sông Hương · Ngắm cảnh ven sông · Đặc trưng Huế',
        routeType: 'WATERWAY',
        pointCost: boatCost,
        speedKmh: 16,
        scaledDurationSec: 18,
        realMinutesApprox: realMinutes(16),
        disabled: currentCoins < boatCost,
        disabledReason: currentCoins < boatCost ? `Cần ${boatCost} Xu Di sản` : undefined,
      });
    }

    return options;
  }

  public listAllRoutes(): TravelRouteSpec[] {
    return HERITAGE_STATION_REGISTRY.map((st) => this.getRouteToStation(st.stationId));
  }
}

export const travelRouteManager = new TravelRouteManager();
