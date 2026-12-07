/**
 * Pure geographic, terrain heightfield, river spline, camera clamping,
 * quality-tier, and Robot DẤU state-aware math for Phase 08 Huế 3D World Map.
 *
 * DISCLAIMER (Phase 08 §06):
 * Coordinate mapping is an educational stylized 3D miniature relief inspired by Huế
 * (Western Trường Sơn / Ngự Bình hills -> winding Sông Hương -> central plain ->
 * Eastern Tam Giang Lagoon & coast), NOT an absolute survey-grade GIS map.
 */

export type HueMapQualityTier = 'HIGH' | 'MEDIUM' | 'LOW';

export interface HueMapQualityProfile {
  tier: HueMapQualityTier;
  label: string;
  pixelRatioCap: number;
  enableShadows: boolean;
  terrainSegmentsX: number;
  terrainSegmentsZ: number;
  treeCount: number;
  cloudCount: number;
  boatCount: number;
  birdCount: number;
  waterRipples: boolean;
}

export const HUE_MAP_QUALITY_PROFILES: Record<HueMapQualityTier, HueMapQualityProfile> = {
  HIGH: {
    tier: 'HIGH',
    label: 'Cao',
    pixelRatioCap: 2,
    enableShadows: true,
    terrainSegmentsX: 120,
    terrainSegmentsZ: 88,
    treeCount: 380,
    cloudCount: 11,
    boatCount: 3,
    birdCount: 7,
    waterRipples: true,
  },
  MEDIUM: {
    tier: 'MEDIUM',
    label: 'Trung bình',
    pixelRatioCap: 1.5,
    enableShadows: true,
    terrainSegmentsX: 96,
    terrainSegmentsZ: 72,
    treeCount: 240,
    cloudCount: 7,
    boatCount: 2,
    birdCount: 4,
    waterRipples: true,
  },
  LOW: {
    tier: 'LOW',
    label: 'Nhẹ',
    pixelRatioCap: 1,
    enableShadows: false,
    terrainSegmentsX: 72,
    terrainSegmentsZ: 54,
    treeCount: 140,
    cloudCount: 4,
    boatCount: 1,
    birdCount: 0,
    waterRipples: false,
  },
};

export const HUE_WORLD_BOUNDS = {
  width: 124,
  depth: 90,
  halfWidth: 62,
  halfDepth: 45,
  playableMinX: -48,
  playableMaxX: 48,
  playableMinZ: -34,
  playableMaxZ: 34,
  waterLevelY: 0.0,
} as const;

export interface HueMapCameraState {
  targetX: number;
  targetZ: number;
  distance: number;
  polarAngle: number; // radians from vertical (0 = top down, ~1.18 = low oblique)
  azimuthAngle: number; // radians around Y
}

export const DEFAULT_HUE_CAMERA_OVERVIEW: HueMapCameraState = {
  targetX: -3.0,
  targetZ: 4.5,
  distance: 72,
  polarAngle: 0.87, // ~50 degrees — panoramic 3D view showcasing hills, river, Citadel, FPT School & all 8 stations
  azimuthAngle: 0.03,
};

export const HUE_CAMERA_LIMITS = {
  minTargetX: -38,
  maxTargetX: 38,
  minTargetZ: -26,
  maxTargetZ: 28,
  minDistance: 16,
  maxDistance: 88,
  minPolarAngle: 0.42, // ~24 deg from zenith
  maxPolarAngle: 1.18, // ~67 deg — never clips underground
  minAzimuthAngle: -0.95,
  maxAzimuthAngle: 0.95,
  minGroundClearance: 4.0,
} as const;

/**
 * Smooth Perfume River (Sông Hương) centerline Z as a function of world X (-62..+62).
 * Flows gently from Southwest upstream hills (x = -62, z ≈ +22) through central Huế
 * (curving past North-bank Imperial Citadel around x = -6..+8, z ≈ -2)
 * toward Northeast Tam Giang Lagoon & Thuận An estuary (x = +62, z ≈ -15).
 */
export function samplePerfumeRiverCenterZ(x: number): number {
  const t = Math.max(-1, Math.min(1, x / 62));
  const baseSlope = -16.5 * t + 1.5;
  const primaryBend = Math.sin(x * 0.068 + 0.45) * 5.2;
  const gentleMeander = Math.cos(x * 0.135 - 0.6) * 1.9;
  return baseSlope + primaryBend + gentleMeander;
}

/**
 * Half-width of the Perfume River at world X.
 * Narrower in upstream hills (West), widens gracefully through downtown Huế and opens toward the Eastern estuary.
 */
export function samplePerfumeRiverHalfWidth(x: number): number {
  const eastFactor = Math.max(0, Math.min(1, (x + 56) / 112));
  const centralBroadening = Math.exp(-Math.pow((x - 4) / 22, 2)) * 1.3;
  const estuaryFlare = Math.pow(Math.max(0, (x - 24) / 38), 1.8) * 5.4;
  return 2.6 + eastFactor * 1.9 + centralBroadening + estuaryFlare;
}

/**
 * Signed distance to the Perfume River edge (<= 0 means inside river channel, > 0 means on land).
 */
export function samplePerfumeRiverDistance(x: number, z: number): number {
  const centerZ = samplePerfumeRiverCenterZ(x);
  const halfW = samplePerfumeRiverHalfWidth(x);
  return Math.abs(z - centerZ) - halfW;
}

/**
 * Checks whether a point lies in the Eastern Tam Giang Lagoon / coastal water expanse.
 */
export function sampleCoastalLagoonFactor(x: number, z: number): number {
  const coastEdgeX = 39 + Math.sin(z * 0.095) * 4.2 + Math.cos(z * 0.17) * 1.8;
  const d = (x - coastEdgeX) / 6.5;
  if (d <= 0) return 0;
  if (d >= 1) return 1;
  return d * d * (3 - 2 * d);
}

/**
 * Smooth radial hill helper (Gaussian dome).
 */
function hill(x: number, z: number, cx: number, cz: number, rx: number, rz: number, h: number): number {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  const d2 = dx * dx + dz * dz;
  if (d2 > 6.5) return 0;
  return h * Math.exp(-d2);
}

/**
 * Continuous stylized 3D Huế terrain heightfield `y = sampleHueTerrainHeight(x, z)`.
 * Water surface sits at `y = 0.0`.
 * - Riverbed drops smoothly to `-1.15m` below water level.
 * - Central Huế plains sit around `+0.65m .. +1.7m`.
 * - Southern & Western pine hills (Ngự Bình / Vọng Cảnh / Trường Sơn foothills) rise to `+6.5m .. +14.5m`.
 * - Eastern coast slopes gently down into Tam Giang Lagoon & Biển Đông (`-0.9m`).
 */
export function sampleHueTerrainHeight(x: number, z: number): number {
  // Base gentle east-to-west slope (west = foothills, east = coastal plain)
  const westRise = Math.max(0, (-x - 8) / 54);
  let elevation = 0.72 + Math.pow(westRise, 1.55) * 4.4;

  // Natural rolling foothills & iconic Huế topography
  elevation += hill(x, z, -44, 10, 17, 16, 8.8); // Western Trường Sơn spur
  elevation += hill(x, z, -48, -14, 18, 15, 7.6); // Northwestern ridge
  elevation += hill(x, z, -30, 26, 16, 12, 6.2); // Southwest pine hills (Thiên An / Vọng Cảnh region)
  elevation += hill(x, z, -12, 24, 12, 9.5, 4.1); // Ngự Bình-inspired flat-topped southern hill
  elevation += hill(x, z, -38, 32, 14, 11, 7.4); // Far SW upstream range
  elevation += hill(x, z, 6, 30, 14, 9, 2.5); // Soft southern rise
  elevation += hill(x, z, -24, -27, 16, 11, 4.4); // Northern rolling hills behind Citadel
  elevation += hill(x, z, 2, -29, 15, 9, 3.0); // Northeastern ridge

  // Subtle organic micro-undulation (deterministic sin/cos — zero randomness!)
  const micro =
    Math.sin(x * 0.14 + z * 0.11) * 0.28 +
    Math.cos(x * 0.23 - z * 0.19) * 0.16;
  elevation += micro;

  // Flatten central Huế urban plain & Citadel plateau gently for crisp architectural grounding
  const citadelPlateau = Math.exp(-Math.pow((x + 6) / 14, 2) - Math.pow((z + 11.5) / 10, 2));
  elevation = elevation * (1 - citadelPlateau * 0.72) + 1.05 * (citadelPlateau * 0.72);

  // Flatten FPT School Huế southeast campus terrace cleanly so the miniature campus sits flush
  const fptPlateau = Math.exp(-Math.pow((x - 20) / 8.5, 2) - Math.pow((z - 12.5) / 7.5, 2));
  elevation = elevation * (1 - fptPlateau * 0.85) + 0.98 * (fptPlateau * 0.85);

  // Carve Perfume River valley & riverbed cleanly below waterLevelY = 0
  const riverDist = samplePerfumeRiverDistance(x, z);
  if (riverDist < 4.8) {
    // t = 0 deep inside river, t = 1 at outer bank edge
    const bankT = Math.max(0, Math.min(1, (riverDist + 1.4) / 6.2));
    const smoothBank = bankT * bankT * (3 - 2 * bankT);
    const riverbedY = -1.15;
    elevation = riverbedY + (elevation - riverbedY) * smoothBank;
  }

  // Carve Eastern Tam Giang Lagoon & Biển Đông shoreline
  const coastFactor = sampleCoastalLagoonFactor(x, z);
  if (coastFactor > 0) {
    const lagoonY = -0.95;
    elevation = elevation * (1 - coastFactor) + lagoonY * coastFactor;
  }

  return Number(elevation.toFixed(4));
}

/**
 * Computes camera world position from orbital spherical coordinates around (targetX, groundY, targetZ)
 * and clamps it so the camera NEVER leaves map bounds or clips below the terrain surface.
 */
export function clampHueMapCameraState(input: HueMapCameraState): HueMapCameraState {
  const targetX = Math.max(
    HUE_CAMERA_LIMITS.minTargetX,
    Math.min(HUE_CAMERA_LIMITS.maxTargetX, Number.isFinite(input.targetX) ? input.targetX : 0),
  );
  const targetZ = Math.max(
    HUE_CAMERA_LIMITS.minTargetZ,
    Math.min(HUE_CAMERA_LIMITS.maxTargetZ, Number.isFinite(input.targetZ) ? input.targetZ : 0),
  );
  const distance = Math.max(
    HUE_CAMERA_LIMITS.minDistance,
    Math.min(HUE_CAMERA_LIMITS.maxDistance, Number.isFinite(input.distance) ? input.distance : 56),
  );
  const polarAngle = Math.max(
    HUE_CAMERA_LIMITS.minPolarAngle,
    Math.min(
      HUE_CAMERA_LIMITS.maxPolarAngle,
      Number.isFinite(input.polarAngle) ? input.polarAngle : DEFAULT_HUE_CAMERA_OVERVIEW.polarAngle,
    ),
  );
  const azimuthAngle = Math.max(
    HUE_CAMERA_LIMITS.minAzimuthAngle,
    Math.min(
      HUE_CAMERA_LIMITS.maxAzimuthAngle,
      Number.isFinite(input.azimuthAngle) ? input.azimuthAngle : 0,
    ),
  );

  return {
    targetX: Number(targetX.toFixed(3)),
    targetZ: Number(targetZ.toFixed(3)),
    distance: Number(distance.toFixed(3)),
    polarAngle: Number(polarAngle.toFixed(4)),
    azimuthAngle: Number(azimuthAngle.toFixed(4)),
  };
}

export function computeHueCameraWorldPosition(state: HueMapCameraState): {
  x: number;
  y: number;
  z: number;
  targetY: number;
} {
  const clamped = clampHueMapCameraState(state);
  const targetY = Math.max(0.4, sampleHueTerrainHeight(clamped.targetX, clamped.targetZ) + 0.5);
  const horiz = clamped.distance * Math.sin(clamped.polarAngle);
  const camX = clamped.targetX + horiz * Math.sin(clamped.azimuthAngle);
  const camZ = clamped.targetZ + horiz * Math.cos(clamped.azimuthAngle);
  const rawY = targetY + clamped.distance * Math.cos(clamped.polarAngle);
  const terrainUnderCam = Math.max(0, sampleHueTerrainHeight(camX, camZ));
  const safeY = Math.max(rawY, terrainUnderCam + HUE_CAMERA_LIMITS.minGroundClearance);

  return {
    x: Number(camX.toFixed(3)),
    y: Number(safeY.toFixed(3)),
    z: Number(camZ.toFixed(3)),
    targetY: Number(targetY.toFixed(3)),
  };
}

/**
 * Exact Phase 08 §17 segmented Vietnamese Robot AI DẤU intro dialogue.
 * Split into concise readable segments; skippable & re-openable; scripted state-based mode.
 */
export interface DauDialogueLine {
  id: string;
  text: string;
}

export const PHASE08_DAU_WELCOME_LINES: readonly DauDialogueLine[] = [
  {
    id: 'hue_dau_01',
    text: 'Chào mừng bạn đến với Huế!',
  },
  {
    id: 'hue_dau_02',
    text: 'Hành trình khám phá của chúng ta chính thức bắt đầu. Trên bản đồ có 8 điểm khám phá đang chờ bạn giải mã.',
  },
  {
    id: 'hue_dau_03',
    text: 'Mỗi địa điểm sẽ mang đến những câu chuyện, thử thách và trải nghiệm thú vị. Hãy lựa chọn một điểm bất kỳ và bắt đầu hành trình của riêng mình nhé!',
  },
  {
    id: 'hue_dau_04',
    text: 'Đừng quên mang theo hộ chiếu di sản. Mỗi khi hoàn thành một trạm, bạn sẽ nhận được một con dấu thông hành.',
  },
] as const;

export interface HueMapDauContext {
  earnedStampsCount: number;
  totalStations: number;
  inProgressCount: number;
  visitedCount: number;
}

/**
 * State-aware scripted guidance for Robot DẤU (Phase 08 §17).
 * Never auto-selects a station for the student and never fabricates completion state.
 */
export function buildDauStateGuidance(ctx: HueMapDauContext): readonly DauDialogueLine[] {
  const { earnedStampsCount, totalStations, inProgressCount, visitedCount } = ctx;

  if (earnedStampsCount >= totalStations && totalStations > 0) {
    return [
      {
        id: 'hue_dau_done_01',
        text: `Chúc mừng bạn đã sưu tầm đủ ${earnedStampsCount}/${totalStations} con dấu thông hành của hành trình khám phá Huế!`,
      },
      {
        id: 'hue_dau_done_02',
        text: 'Bạn có thể mở Hộ chiếu Di sản để xem lại toàn bộ con dấu hoặc chọn lại bất kỳ trạm nào để ôn tập.',
      },
    ];
  }

  if (inProgressCount > 0) {
    return [
      {
        id: 'hue_dau_prog_01',
        text: `Bạn đang có ${inProgressCount} trạm thực hiện dở và đã sở hữu ${earnedStampsCount}/${totalStations} con dấu.`,
      },
      {
        id: 'hue_dau_prog_02',
        text: 'Hãy chọn tiếp trạm có viền vàng hoặc khám phá tự do bất kỳ điểm đánh số nào bạn tò mò nhé!',
      },
    ];
  }

  if (earnedStampsCount > 0) {
    return [
      {
        id: 'hue_dau_part_01',
        text: `Tuyệt vời! Bạn đã khắc được ${earnedStampsCount}/${totalStations} con dấu trong Hộ chiếu Di sản.`,
      },
      {
        id: 'hue_dau_part_02',
        text: 'Các trạm còn lại đều đang mở tự do — bạn có thể chọn bất kỳ số nào từ 01 đến 08 để tiếp tục hành trình.',
      },
    ];
  }

  if (visitedCount > 0) {
    return [
      {
        id: 'hue_dau_vis_01',
        text: `Bạn vừa quan sát ${visitedCount} điểm khám phá trên bản đồ Huế (hiện có 0/${totalStations} con dấu).`,
      },
      {
        id: 'hue_dau_vis_02',
        text: 'Con dấu chỉ được đóng khi bạn hoàn thành thử thách tại từng trạm. Hãy xoay và thu phóng bản đồ để khám phá thêm nhé!',
      },
    ];
  }

  return PHASE08_DAU_WELCOME_LINES;
}
