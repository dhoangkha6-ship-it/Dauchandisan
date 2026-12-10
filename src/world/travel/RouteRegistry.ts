import type {
  MinimapWaypoint,
  TravelBackgroundLayerSpec,
  TravelCollisionGuard,
  TravelRouteDefinition,
  TravelSceneConfig,
} from './travelTypes';

function buildStandardLayers(
  midDesc: string,
  groundDesc: string,
  fgDesc: string,
): readonly TravelBackgroundLayerSpec[] {
  return [
    {
      id: 'far-sky',
      role: 'FAR_SKY_HORIZON',
      parallaxSpeed: 0.14,
      description: 'Bầu trời sáng tự nhiên TP. Huế, mây trôi nhẹ và chân trời xa',
    },
    {
      id: 'mid-plate',
      role: 'MID_ARCHITECTURE_PLATE',
      parallaxSpeed: 0.42,
      description: midDesc,
    },
    {
      id: 'ground-road',
      role: 'GROUND_ROAD',
      parallaxSpeed: 1.0,
      description: groundDesc,
    },
    {
      id: 'fg-mask',
      role: 'FOREGROUND_OCCLUSION',
      parallaxSpeed: 1.32,
      description: fgDesc,
    },
  ];
}

function buildRoadCollisionGuard(
  id: string,
  label: string,
  opts?: { preventsWaterCrossingWithoutBridge?: boolean; preventsWallPenetration?: boolean },
): readonly TravelCollisionGuard[] {
  return [
    {
      id,
      label,
      minY: 632,
      maxY: 742,
      preventsOffRoad: true,
      preventsWaterCrossingWithoutBridge: opts?.preventsWaterCrossingWithoutBridge ?? true,
      preventsWallPenetration: opts?.preventsWallPenetration ?? true,
    },
  ];
}

/**
 * Exact video-locked road sequence from FPT School Huế to Ngọ Môn – Đại Nội Huế.
 * Strictly routes via Cầu Phú Xuân and Cửa Ngăn (ĐT8B) — NEVER swaps with Cầu Trường Tiền.
 */
export const FPT_HUE_TO_HUE03_ROAD_SEQUENCE: readonly string[] = [
  'FPT School Huế',
  'Hoàng Quốc Việt',
  'Võ Chí Công (QL49)',
  'Tố Hữu',
  'Vòng xuyến Võ Nguyên Giáp',
  'Tố Hữu',
  'Tôn Đức Thắng',
  'Lê Quý Đôn',
  'Vòng xuyến Hùng Vương',
  'Đường Hà Nội',
  'Cầu Phú Xuân',
  'Đường Lê Duẩn',
  'Cửa Ngăn (ĐT8B)',
  'Khu vực đường Hai Mươi Ba Tháng Tám',
  'Quảng trường Ngọ Môn',
] as const;

const FPT_HUE_TO_HUE03_SCENES: readonly TravelSceneConfig[] = [
  {
    sceneId: 'T01',
    routeId: 'FPT_HUE_TO_HUE03',
    title: 'Rời FPT School Huế',
    roadName: 'Cổng FPT School Huế → Hoàng Quốc Việt',
    durationSec: 5,
    environmentSummary: 'Cổng trường FPT School Huế, khối nhà trắng xám hiện đại, biển hiệu FPT và hàng cây xanh',
    sourceVideoTimestamp: '00:00',
    referenceAsset: 'fpt_campus_facade_v12_1796805427542.jpg',
    roadSurface: 'CAMPUS_PAVED',
    isBridgeCrossing: false,
    isCitadelGatePassage: false,
    isPedestrianDropoffApproach: false,
    backgroundLayers: buildStandardLayers(
      'Khối nhà trắng xám FPT School Huế, cổng trường và hàng cây xanh',
      'Lối ra cổng trường lát gạch và mặt đường nhựa Hoàng Quốc Việt',
      'Hàng cây xanh ven cổng trường chuyển động tiền cảnh',
    ),
    roadPath: { startX: 0, startY: 700, midX: 800, midY: 696, endX: 1600, endY: 696, turnSpeedFactor: 0.92, lateralCurvePx: 4 },
    vehiclePath: { startX: 460, startY: 702, midX: 660, midY: 698, endX: 700, endY: 698, turnSpeedFactor: 0.92, lateralCurvePx: 4 },
    entryAnchor: { x: 460, y: 702 },
    exitAnchor: { x: 700, y: 698 },
    transitionAnchor: 0.86,
    scaleProfile: { vehicleScale: 1.24, roadHorizonY: 575, vehicleLaneY: 698, plateAnchorY: 0.44 },
    cameraProfile: { zoom: 1.02, panY: 0, leadX: 0, archTunnelShadowPeak: 0 },
    collisionAreas: buildRoadCollisionGuard('guard-t01', 'Làn xe rời cổng FPT School Huế'),
    foregroundMasks: ['CAMPUS_GATE_TREES'],
    landmarkLabels: [
      {
        id: 'lm-fpt-depart',
        title: 'Khởi hành từ FPT School Huế',
        subtitle: 'Xuất phát theo tuyến đường thực tế đến Đại Nội Huế (7,5 km tham chiếu)',
        triggerAtSceneProgress: 0.14,
      },
    ],
    minimapStartPct: 0,
    minimapEndPct: 0.09,
  },
  {
    sceneId: 'T02',
    routeId: 'FPT_HUE_TO_HUE03',
    title: 'Đường Hoàng Quốc Việt',
    roadName: 'Đường Hoàng Quốc Việt',
    durationSec: 5,
    environmentSummary: 'Đường ven đô hai làn, hàng rào xanh, đồng ruộng và cây bụi ven đường, khu đô thị mới xa xa',
    sourceVideoTimestamp: '00:00–00:04',
    referenceAsset: 'hue_journey_t02_hoang_quoc_viet_1796828713887.jpg',
    roadSurface: 'SUBURBAN_ASPHALT',
    isBridgeCrossing: false,
    isCitadelGatePassage: false,
    isPedestrianDropoffApproach: false,
    backgroundLayers: buildStandardLayers(
      'Cánh đồng lúa ven đô Hoàng Quốc Việt, hàng rào xanh và cao ốc đô thị mới phía xa',
      'Mặt đường nhựa ven đô hai làn phẳng thoáng có vạch kẻ trắng',
      'Bụi cây ven đường và bóng cây lướt nhẹ ở tiền cảnh',
    ),
    roadPath: { startX: 0, startY: 696, midX: 800, midY: 694, endX: 1600, endY: 694, turnSpeedFactor: 1.0, lateralCurvePx: 3 },
    vehiclePath: { startX: 690, startY: 698, midX: 700, midY: 696, endX: 705, endY: 696, turnSpeedFactor: 1.0, lateralCurvePx: 3 },
    entryAnchor: { x: 690, y: 698 },
    exitAnchor: { x: 705, y: 696 },
    transitionAnchor: 0.86,
    scaleProfile: { vehicleScale: 1.24, roadHorizonY: 575, vehicleLaneY: 696, plateAnchorY: 0.48 },
    cameraProfile: { zoom: 1.0, panY: 0, leadX: 8, archTunnelShadowPeak: 0 },
    collisionAreas: buildRoadCollisionGuard('guard-t02', 'Làn xe đường Hoàng Quốc Việt'),
    foregroundMasks: ['SUBURBAN_HEDGES'],
    landmarkLabels: [],
    minimapStartPct: 0.09,
    minimapEndPct: 0.19,
  },
  {
    sceneId: 'T03',
    routeId: 'FPT_HUE_TO_HUE03',
    title: 'Đại lộ Võ Chí Công (QL49)',
    roadName: 'Võ Chí Công (QL49)',
    durationSec: 5,
    environmentSummary:
      'Đại lộ Võ Chí Công (QL49) góc nhìn 3/4 isometric: đồng cỏ xanh thoáng, nhà dân & gara 1–2 tầng thưa, dải phân cách trồng cọ cảnh và đèn đường đôi hướng về trung tâm',
    sourceVideoTimestamp: '00:05–00:09',
    referenceAsset: 'vo_chi_cong_isometric_v133_1796831020249.jpg',
    roadSurface: 'BOULEVARD_ASPHALT',
    isBridgeCrossing: false,
    isCitadelGatePassage: false,
    isPedestrianDropoffApproach: false,
    backgroundLayers: buildStandardLayers(
      'Toàn cảnh 3/4 isometric Đại lộ Võ Chí Công (QL49) với đồng cỏ thoáng, nhà 1–2 tầng thưa và dải phân cách cọ cảnh',
      'Mặt đường nhựa đại lộ tích hợp trực tiếp trong khung cảnh isometric thống nhất',
      'Tán cây ven vỉa hè góc dưới bên trái tạo lớp che khuất tiền cảnh tự nhiên',
    ),
    roadPath: { startX: 78, startY: 344, midX: 492, midY: 632, endX: 878, endY: 892, turnSpeedFactor: 1.0, lateralCurvePx: 0 },
    vehiclePath: { startX: 78, startY: 344, midX: 492, midY: 632, endX: 878, endY: 892, turnSpeedFactor: 1.0, lateralCurvePx: 0 },
    entryAnchor: { x: 78, y: 344 },
    exitAnchor: { x: 878, y: 892 },
    transitionAnchor: 0.88,
    scaleProfile: { vehicleScale: 1.0, roadHorizonY: 180, vehicleLaneY: 632, plateAnchorY: 0.5 },
    cameraProfile: { zoom: 1.12, panY: 0, leadX: 0, archTunnelShadowPeak: 0 },
    collisionAreas: buildRoadCollisionGuard('guard-t03', 'Làn xe đại lộ Võ Chí Công (QL49) — không leo vỉa hè hay dải phân cách'),
    foregroundMasks: ['PALM_MEDIAN_POLES'],
    landmarkLabels: [
      {
        id: 'lm-vo-chi-cong',
        title: 'Đại lộ Võ Chí Công (QL49)',
        subtitle: 'Tuyến đường rộng thoáng nối khu đô thị phía Đông về trung tâm TP. Huế',
        triggerAtSceneProgress: 0.22,
      },
    ],
    minimapStartPct: 0.19,
    minimapEndPct: 0.3,
    worldGeometry: {
      worldWidth: 1600,
      worldHeight: 900,
      worldScale: 0.065,
      groundPlane: [
        { x: 0, y: 120 },
        { x: 1600, y: 120 },
        { x: 1600, y: 900 },
        { x: 0, y: 900 },
      ],
      roadGeometry: [
        { x: 18, y: 274 },
        { x: 1190, y: 900 },
        { x: 648, y: 900 },
        { x: 0, y: 418 },
      ],
      roadCenterline: [
        { x: 56, y: 306 },
        { x: 472, y: 604 },
        { x: 925, y: 900 },
      ],
      vehicleLanePath: [
        { x: 78, y: 344, perspectiveScale: 0.58 },
        { x: 492, y: 632, perspectiveScale: 0.86 },
        { x: 878, y: 892, perspectiveScale: 1.12 },
      ],
      pedestrianPath: [
        { x: 12, y: 430 },
        { x: 324, y: 658 },
        { x: 636, y: 894 },
      ],
      obstaclePolygons: [
        {
          id: 't03-palm-median',
          label: 'Dải phân cách trồng cọ cảnh & cột đèn đôi',
          kind: 'MEDIAN',
          points: [
            { x: 42, y: 248 },
            { x: 120, y: 206 },
            { x: 1365, y: 900 },
            { x: 1198, y: 900 },
          ],
        },
        {
          id: 't03-near-sidewalk-trees',
          label: 'Vỉa hè & hàng cây ven đường Võ Chí Công',
          kind: 'SIDEWALK',
          points: [
            { x: 0, y: 446 },
            { x: 635, y: 900 },
            { x: 0, y: 900 },
          ],
        },
        {
          id: 't03-far-houses-fields',
          label: 'Nhà thấp tầng & đồng cỏ phía bên kia đường',
          kind: 'BUILDING',
          points: [
            { x: 265, y: 120 },
            { x: 1600, y: 120 },
            { x: 1600, y: 785 },
            { x: 1320, y: 660 },
          ],
        },
      ],
      foregroundMasks: [
        {
          id: 't03-fg-corner-foliage',
          label: 'Tán cây góc dưới bên trái',
          kind: 'FOREGROUND_MASK',
          points: [
            { x: 0, y: 655 },
            { x: 255, y: 775 },
            { x: 295, y: 900 },
            { x: 0, y: 900 },
          ],
        },
      ],
      entryAnchor: { x: 78, y: 344 },
      exitAnchor: { x: 878, y: 892 },
      cameraBounds: { minX: 0, minY: 0, maxX: 1600, maxY: 900 },
      cameraFollowZoom: 1.12,
    },
  },
  {
    sceneId: 'T04',
    routeId: 'FPT_HUE_TO_HUE03',
    title: 'Đường Tố Hữu & Vòng xuyến Võ Nguyên Giáp',
    roadName: 'Tố Hữu → Vòng xuyến Võ Nguyên Giáp → Tố Hữu',
    durationSec: 7,
    environmentSummary: 'Khu đô thị mới An Vân Dương, vòng xuyến Võ Nguyên Giáp, trường học và trục đại lộ hướng vào nội đô',
    sourceVideoTimestamp: '00:10–00:16',
    referenceAsset: 'hue_journey_t03_vo_chi_cong_1796828714452.jpg',
    roadSurface: 'BOULEVARD_ASPHALT',
    isBridgeCrossing: false,
    isCitadelGatePassage: false,
    isPedestrianDropoffApproach: false,
    backgroundLayers: buildStandardLayers(
      'Đô thị hiện đại đường Tố Hữu, cụm trường học và vòng xuyến Võ Nguyên Giáp',
      'Trục đường Tố Hữu uốn nhẹ qua vòng xuyến Võ Nguyên Giáp',
      'Hàng cây xanh và tiểu cảnh vòng xuyến tiền cảnh',
    ),
    roadPath: { startX: 0, startY: 694, midX: 800, midY: 706, endX: 1600, endY: 694, turnSpeedFactor: 0.78, lateralCurvePx: 14 },
    vehiclePath: { startX: 715, startY: 695, midX: 700, midY: 707, endX: 710, endY: 696, turnSpeedFactor: 0.78, lateralCurvePx: 14 },
    entryAnchor: { x: 715, y: 695 },
    exitAnchor: { x: 710, y: 696 },
    transitionAnchor: 0.86,
    scaleProfile: { vehicleScale: 1.22, roadHorizonY: 572, vehicleLaneY: 698, plateAnchorY: 0.56 },
    cameraProfile: { zoom: 1.0, panY: 0, leadX: 6, archTunnelShadowPeak: 0 },
    collisionAreas: buildRoadCollisionGuard('guard-t04', 'Làn xe Tố Hữu – vòng xuyến Võ Nguyên Giáp'),
    foregroundMasks: ['ROUNDABOUT_TREES', 'PALM_MEDIAN_POLES'],
    landmarkLabels: [
      {
        id: 'lm-modern-hue',
        title: 'Đô thị hiện đại của Huế',
        subtitle: 'Trục Tố Hữu – vòng xuyến Võ Nguyên Giáp kết nối khu đô thị mới với trung tâm',
        triggerAtSceneProgress: 0.25,
      },
    ],
    minimapStartPct: 0.3,
    minimapEndPct: 0.44,
  },
  {
    sceneId: 'T05',
    routeId: 'FPT_HUE_TO_HUE03',
    title: 'Tôn Đức Thắng – Lê Quý Đôn',
    roadName: 'Tôn Đức Thắng → Lê Quý Đôn',
    durationSec: 5,
    environmentSummary: 'Nhà phố Huế vàng kem mái ngói đỏ, cửa gỗ xanh, hàng cây rợp bóng mát và giao lộ nội đô',
    sourceVideoTimestamp: '00:17–00:19',
    referenceAsset: 'hue_journey_t05_urban_streets_1796828716403.jpg',
    roadSurface: 'URBAN_ASPHALT',
    isBridgeCrossing: false,
    isCitadelGatePassage: false,
    isPedestrianDropoffApproach: false,
    backgroundLayers: buildStandardLayers(
      'Dãy nhà phố Huế vàng kem mái ngói đỏ dọc Tôn Đức Thắng và Lê Quý Đôn',
      'Mặt đường nội đô rợp bóng cây với vỉa hè lát đá sáng',
      'Tán cây xanh ven phố đung đưa nhẹ ở tiền cảnh',
    ),
    roadPath: { startX: 0, startY: 696, midX: 800, midY: 698, endX: 1600, endY: 696, turnSpeedFactor: 0.88, lateralCurvePx: 7 },
    vehiclePath: { startX: 710, startY: 696, midX: 705, midY: 699, endX: 710, endY: 697, turnSpeedFactor: 0.88, lateralCurvePx: 7 },
    entryAnchor: { x: 710, y: 696 },
    exitAnchor: { x: 710, y: 697 },
    transitionAnchor: 0.86,
    scaleProfile: { vehicleScale: 1.25, roadHorizonY: 578, vehicleLaneY: 698, plateAnchorY: 0.5 },
    cameraProfile: { zoom: 1.02, panY: 2, leadX: 4, archTunnelShadowPeak: 0 },
    collisionAreas: buildRoadCollisionGuard('guard-t05', 'Làn xe Tôn Đức Thắng – Lê Quý Đôn'),
    foregroundMasks: ['URBAN_SHADE_TREES'],
    landmarkLabels: [],
    minimapStartPct: 0.44,
    minimapEndPct: 0.54,
  },
  {
    sceneId: 'T06',
    routeId: 'FPT_HUE_TO_HUE03',
    title: 'Vòng xuyến Hùng Vương – Đường Hà Nội',
    roadName: 'Vòng xuyến Hùng Vương → Đường Hà Nội',
    durationSec: 6,
    environmentSummary: 'Vòng xuyến trung tâm Hùng Vương rợp bóng cọ và hoa, rẽ ra đường Hà Nội hướng thẳng sông Hương',
    sourceVideoTimestamp: '00:19–00:27',
    referenceAsset: 'hue_journey_t06_hung_vuong_hanoi_1796828716168.jpg',
    roadSurface: 'URBAN_ASPHALT',
    isBridgeCrossing: false,
    isCitadelGatePassage: false,
    isPedestrianDropoffApproach: false,
    backgroundLayers: buildStandardLayers(
      'Vòng xuyến Hùng Vương trồng cọ cảnh, tòa nhà trung tâm và trục đường Hà Nội dẫn ra sông',
      'Làn xe ôm cong mượt quanh vòng xuyến Hùng Vương rồi thẳng tiến đường Hà Nội',
      'Cây xanh đô thị và viền vỉa hè trung tâm TP. Huế',
    ),
    roadPath: { startX: 0, startY: 696, midX: 800, midY: 710, endX: 1600, endY: 694, turnSpeedFactor: 0.74, lateralCurvePx: 16 },
    vehiclePath: { startX: 710, startY: 697, midX: 692, midY: 710, endX: 712, endY: 694, turnSpeedFactor: 0.74, lateralCurvePx: 16 },
    entryAnchor: { x: 710, y: 697 },
    exitAnchor: { x: 712, y: 694 },
    transitionAnchor: 0.86,
    scaleProfile: { vehicleScale: 1.24, roadHorizonY: 574, vehicleLaneY: 700, plateAnchorY: 0.46 },
    cameraProfile: { zoom: 1.0, panY: 0, leadX: 6, archTunnelShadowPeak: 0 },
    collisionAreas: buildRoadCollisionGuard('guard-t06', 'Làn xe vòng xuyến Hùng Vương – đường Hà Nội'),
    foregroundMasks: ['ROUNDABOUT_TREES'],
    landmarkLabels: [],
    minimapStartPct: 0.54,
    minimapEndPct: 0.65,
  },
  {
    sceneId: 'T07',
    routeId: 'FPT_HUE_TO_HUE03',
    title: 'Vượt Cầu Phú Xuân qua Sông Hương',
    roadName: 'Cầu Phú Xuân (Sông Hương)',
    durationSec: 7,
    environmentSummary: 'Cầu bê tông phẳng hiện đại với lan can thép thẳng, mặt nước sông Hương xanh ngọc lung linh, thuyền gỗ và hai bờ cây xanh',
    sourceVideoTimestamp: '00:28–00:31',
    referenceAsset: 'hue_journey_t07_phu_xuan_bridge_1796828718319.jpg',
    roadSurface: 'CONCRETE_BRIDGE_DECK',
    isBridgeCrossing: true,
    isCitadelGatePassage: false,
    isPedestrianDropoffApproach: false,
    backgroundLayers: buildStandardLayers(
      'Toàn cảnh Sông Hương xanh ngọc, thuyền gỗ xuôi dòng và công viên hai bờ nhìn từ Cầu Phú Xuân',
      'Mặt cầu bê tông phẳng hiện đại của Cầu Phú Xuân với dải vạch phân làn',
      'Lan can thép mạ kẽm thẳng và cột đèn Cầu Phú Xuân che khuất tự nhiên trước bánh xe',
    ),
    roadPath: { startX: 0, startY: 692, midX: 800, midY: 684, endX: 1600, endY: 692, turnSpeedFactor: 0.94, lateralCurvePx: -8 },
    vehiclePath: { startX: 712, startY: 694, midX: 720, midY: 686, endX: 712, endY: 694, turnSpeedFactor: 0.94, lateralCurvePx: -8 },
    entryAnchor: { x: 712, y: 694 },
    exitAnchor: { x: 712, y: 694 },
    transitionAnchor: 0.86,
    scaleProfile: { vehicleScale: 1.18, roadHorizonY: 562, vehicleLaneY: 690, plateAnchorY: 0.36 },
    // Camera opens slightly wider over Cầu Phú Xuân so both banks and Perfume River breathe naturally
    cameraProfile: { zoom: 0.95, panY: -12, leadX: 16, archTunnelShadowPeak: 0 },
    collisionAreas: buildRoadCollisionGuard('guard-t07-bridge', 'Làn xe trên mặt Cầu Phú Xuân — không vượt sông ngoài cầu', {
      preventsWaterCrossingWithoutBridge: true,
    }),
    foregroundMasks: ['PHU_XUAN_STRAIGHT_RAILING'],
    landmarkLabels: [
      {
        id: 'lm-song-huong',
        title: 'Sông Hương',
        subtitle: 'Dòng sông biểu tượng chia đôi bờ Nam hiện đại và bờ Bắc Kinh thành Huế',
        triggerAtSceneProgress: 0.16,
      },
      {
        id: 'lm-cau-phu-xuan',
        title: 'Cầu Phú Xuân',
        subtitle: 'Cầu bê tông trục chính nối đường Hà Nội sang đường Lê Duẩn vào Kinh thành',
        triggerAtSceneProgress: 0.56,
      },
    ],
    minimapStartPct: 0.65,
    minimapEndPct: 0.78,
  },
  {
    sceneId: 'T08',
    routeId: 'FPT_HUE_TO_HUE03',
    title: 'Đường Lê Duẩn – Qua Cửa Ngăn (ĐT8B)',
    roadName: 'Đường Lê Duẩn → Cửa Ngăn (ĐT8B)',
    durationSec: 6,
    environmentSummary: 'Công viên ven sông Lê Duẩn, cầu đá qua hào Hộ Thành Hào và cổng vòm gạch cổ Cửa Ngăn của Kinh thành Huế',
    sourceVideoTimestamp: '00:32–00:41',
    referenceAsset: 'hue_journey_t08_cua_ngan_gate_1796828717836.jpg',
    roadSurface: 'CITADEL_STONE_ROAD',
    isBridgeCrossing: false,
    isCitadelGatePassage: true,
    isPedestrianDropoffApproach: false,
    backgroundLayers: buildStandardLayers(
      'Hào nước sen Hộ Thành Hào, tường thành gạch rêu phong và cổng vòm Cửa Ngăn (Thể Nhơn)',
      'Đường Lê Duẩn rẽ vào cầu đá và lối qua vòm cổng gạch Cửa Ngăn',
      'Vòm gạch cổ Cửa Ngăn che khuất tự nhiên kèm chuyển sáng tối dịu khi xuyên cổng',
    ),
    roadPath: { startX: 0, startY: 696, midX: 800, midY: 698, endX: 1600, endY: 696, turnSpeedFactor: 0.72, lateralCurvePx: 5 },
    vehiclePath: { startX: 712, startY: 694, midX: 700, midY: 698, endX: 708, endY: 696, turnSpeedFactor: 0.72, lateralCurvePx: 5 },
    entryAnchor: { x: 712, y: 694 },
    exitAnchor: { x: 708, y: 696 },
    transitionAnchor: 0.86,
    scaleProfile: { vehicleScale: 1.22, roadHorizonY: 572, vehicleLaneY: 698, plateAnchorY: 0.45 },
    cameraProfile: { zoom: 1.03, panY: -4, leadX: 0, archTunnelShadowPeak: 0.42 },
    collisionAreas: buildRoadCollisionGuard('guard-t08-gate', 'Làn xe đi đúng lối vòm Cửa Ngăn — không xuyên tường thành', {
      preventsWallPenetration: true,
    }),
    foregroundMasks: ['CUA_NGAN_BRICK_ARCH', 'CITADEL_ANCIENT_TREES'],
    landmarkLabels: [
      {
        id: 'lm-kinh-thanh',
        title: 'Hệ thống thành lũy Kinh thành',
        subtitle: 'Tường gạch cổ và Hộ Thành Hào bảo vệ Kinh thành Huế xưa',
        triggerAtSceneProgress: 0.14,
      },
      {
        id: 'lm-cua-ngan',
        title: 'Cửa Ngăn',
        subtitle: 'Cửa Thể Nhơn — cổng gạch vòm dẫn vào không gian bên trong Kinh thành',
        triggerAtSceneProgress: 0.52,
      },
    ],
    minimapStartPct: 0.78,
    minimapEndPct: 0.9,
  },
  {
    sceneId: 'T09',
    routeId: 'FPT_HUE_TO_HUE03',
    title: 'Đường 23 Tháng 8 – Quảng trường Ngọ Môn',
    roadName: 'Đường 23 Tháng 8 → Điểm dừng trước Quảng trường Ngọ Môn',
    durationSec: 7,
    environmentSummary: 'Hàng cây cổ thụ rợp bóng đường 23 Tháng 8, mở ra tường thành, cầu đá và Ngọ Môn – Lầu Ngũ Phụng; xe dừng an toàn trước khu đi bộ',
    sourceVideoTimestamp: '00:41–00:51',
    referenceAsset: 'dai_noi_ngomon_v12_1796805420091.jpg',
    roadSurface: 'CITADEL_STONE_ROAD',
    isBridgeCrossing: false,
    isCitadelGatePassage: false,
    isPedestrianDropoffApproach: true,
    backgroundLayers: buildStandardLayers(
      'Tường thành Hoàng thành, cầu đá và Ngọ Môn – Lầu Ngũ Phụng tách biệt hoàn toàn với Cửa Ngăn',
      'Đường 23 Tháng 8 lát đá cổ và điểm dừng trả khách an toàn trước quảng trường đi bộ',
      'Tán cây cổ thụ đường 23 Tháng 8 mở rộng khung cảnh về phía Ngọ Môn',
    ),
    roadPath: { startX: 0, startY: 696, midX: 800, midY: 698, endX: 1600, endY: 700, turnSpeedFactor: 0.62, lateralCurvePx: 0 },
    vehiclePath: { startX: 708, startY: 696, midX: 700, midY: 699, endX: 660, endY: 702, turnSpeedFactor: 0.62, lateralCurvePx: 0 },
    entryAnchor: { x: 708, y: 696 },
    exitAnchor: { x: 660, y: 702 },
    transitionAnchor: 1.0,
    scaleProfile: { vehicleScale: 1.24, roadHorizonY: 572, vehicleLaneY: 700, plateAnchorY: 0.42 },
    cameraProfile: { zoom: 1.01, panY: -6, leadX: -10, archTunnelShadowPeak: 0 },
    collisionAreas: buildRoadCollisionGuard(
      'guard-t09-dropoff',
      'Điểm dừng trả khách trước khu vực đi bộ Quảng trường Ngọ Môn — xe không đi qua cổng Ngọ Môn',
      { preventsWallPenetration: true },
    ),
    foregroundMasks: ['CITADEL_ANCIENT_TREES'],
    landmarkLabels: [
      {
        id: 'lm-ngo-mon',
        title: 'Ngọ Môn',
        subtitle: 'Cổng chính phía Nam Hoàng thành Huế — xe dừng tại điểm trả khách để đi bộ vào Trạm 03',
        triggerAtSceneProgress: 0.34,
      },
    ],
    minimapStartPct: 0.9,
    minimapEndPct: 1.0,
  },
];

/**
 * Illustrative 2D route waypoints for the HUD minimap (NOT GPS/GIS geometry).
 * Curves realistically south-east -> north-west across Perfume River at Cầu Phú Xuân -> Cửa Ngăn -> Ngọ Môn.
 */
const FPT_HUE_TO_HUE03_MINIMAP_WAYPOINTS: readonly MinimapWaypoint[] = [
  { id: 'wp-fpt', label: 'FPT School Huế', x: 0.88, y: 0.84, sceneId: 'T01', isMajorLandmark: true },
  { id: 'wp-hqv', label: 'Hoàng Quốc Việt', x: 0.80, y: 0.78, sceneId: 'T02' },
  { id: 'wp-vcc', label: 'Võ Chí Công (QL49)', x: 0.73, y: 0.68, sceneId: 'T03' },
  { id: 'wp-tohuu', label: 'Tố Hữu · VX Võ Nguyên Giáp', x: 0.62, y: 0.64, sceneId: 'T04' },
  { id: 'wp-tdt', label: 'Tôn Đức Thắng · Lê Quý Đôn', x: 0.52, y: 0.57, sceneId: 'T05' },
  { id: 'wp-hv', label: 'VX Hùng Vương · Hà Nội', x: 0.46, y: 0.49, sceneId: 'T06' },
  { id: 'wp-phuxuan', label: 'Cầu Phú Xuân', x: 0.39, y: 0.37, sceneId: 'T07', isMajorLandmark: true },
  { id: 'wp-cuangan', label: 'Lê Duẩn · Cửa Ngăn', x: 0.28, y: 0.27, sceneId: 'T08', isMajorLandmark: true },
  { id: 'wp-ngomon', label: 'Ngọ Môn (Trạm 03)', x: 0.16, y: 0.18, sceneId: 'T09', isMajorLandmark: true },
];

export const REAL_HUE_JOURNEY_ROUTE_HUE03: TravelRouteDefinition = {
  routeId: 'FPT_HUE_TO_HUE03',
  origin: 'FPT School Huế',
  destination: 'Ngọ Môn – Đại Nội Huế',
  stationId: 'HUE-03',
  referenceDistanceKm: 7.5,
  referenceDrivingMinutes: 16,
  source: 'Video hành trình do chủ dự án cung cấp',
  isIllustrativeRouteMap: true,
  illustrativeMapDisclaimer: 'Bản đồ tuyến minh họa 2D theo trình tự video tham chiếu (không phải dữ liệu giao thông trực tiếp hay chuẩn GIS).',
  roadSequence: FPT_HUE_TO_HUE03_ROAD_SEQUENCE,
  scenes: FPT_HUE_TO_HUE03_SCENES,
  defaultTotalDurationSec: FPT_HUE_TO_HUE03_SCENES.reduce((acc, s) => acc + s.durationSec, 0),
  minimapWaypoints: FPT_HUE_TO_HUE03_MINIMAP_WAYPOINTS,
};

const REGISTERED_ROUTES = new Map<string, TravelRouteDefinition>([
  [REAL_HUE_JOURNEY_ROUTE_HUE03.routeId, REAL_HUE_JOURNEY_ROUTE_HUE03],
]);

export function registerTravelRoute(route: TravelRouteDefinition): void {
  REGISTERED_ROUTES.set(route.routeId, route);
}

export function getTravelRouteById(routeId: string): TravelRouteDefinition | null {
  return REGISTERED_ROUTES.get(routeId) ?? null;
}

/**
 * Resolves the registered 2D Travel World definition for any stationId.
 * HUE-03 returns the locked 9-scene FPT_HUE_TO_HUE03 journey; other stations
 * cleanly reuse the shared Hue city/bridge/urban scenes so the engine scales to all 8 stations.
 */
export function getTravelRouteDefinitionForStation(
  stationId: string,
  destinationName?: string,
): TravelRouteDefinition {
  for (const route of REGISTERED_ROUTES.values()) {
    if (route.stationId === stationId) {
      return route;
    }
  }

  // Scalable reusable template for other Hue stations until dedicated video routes are registered
  const baseScenes = FPT_HUE_TO_HUE03_SCENES.slice(0, 7).map((sc, idx, arr) => ({
    ...sc,
    routeId: `FPT_HUE_TO_${stationId.replace('-', '')}`,
    minimapStartPct: idx / arr.length,
    minimapEndPct: (idx + 1) / arr.length,
  }));

  return {
    routeId: `FPT_HUE_TO_${stationId.replace('-', '')}`,
    origin: 'FPT School Huế',
    destination: destinationName ?? `Trạm ${stationId}`,
    stationId,
    referenceDistanceKm: null,
    referenceDrivingMinutes: null,
    source: 'Tuyến minh họa 2D mở rộng từ hệ thống hành trình Huế',
    isIllustrativeRouteMap: true,
    illustrativeMapDisclaimer: 'Bản đồ tuyến minh họa 2D (chưa khóa dữ liệu GIS chi tiết cho trạm này).',
    roadSequence: [
      'FPT School Huế',
      'Hoàng Quốc Việt',
      'Võ Chí Công (QL49)',
      'Tố Hữu',
      'Trung tâm TP. Huế',
      destinationName ?? `Trạm ${stationId}`,
    ],
    scenes: baseScenes,
    defaultTotalDurationSec: baseScenes.reduce((acc, s) => acc + s.durationSec, 0),
    minimapWaypoints: FPT_HUE_TO_HUE03_MINIMAP_WAYPOINTS.slice(0, 7),
  };
}

export function listRegisteredTravelRoutes(): TravelRouteDefinition[] {
  return Array.from(REGISTERED_ROUTES.values());
}
