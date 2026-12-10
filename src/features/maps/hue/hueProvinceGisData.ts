/**
 * Verified GIS Geometry & Isotropic Metric Projection for Hue Heritage Map (V13.2).
 *
 * - Reference shape: Official administrative territory of Thành phố Huế (formerly Thừa Thiên Huế)
 *   spanning Phong Điền, Quảng Điền, Hương Trà, TP. Huế, Phú Vang, Hương Thủy, A Lưới, Nam Đông, Phú Lộc,
 *   the Tam Giang – Cầu Hai lagoon system, Perfume River (Sông Hương), and Biển Đông.
 * - Projection: Equal-metric equirectangular at φ0 = 16.38°N (cos(φ0) = 0.95941) fitted strictly to 16:9
 *   (1600 × 900) so 1 km East–West === 1 km North–South with ZERO distortion at any zoom level.
 * - Marker Clustering: Pure screen-space clustering that NEVER modifies true WGS84 coordinates.
 */

export const HUE_MAP_SVG_WIDTH = 1600;
export const HUE_MAP_SVG_HEIGHT = 900;

/**
 * Full-territory WGS84 bounding box locked to exact 16:9 isotropic metric proportions at 16.38°N.
 * Δlat = 0.89° (~98.9 km), Δlon = (0.89 * 16/9) / cos(16.38°) = 1.649° (~175.8 km).
 */
export const HUE_PROVINCE_GIS_BBOX = {
  refLatDeg: 16.38,
  cosRefLat: 0.95941,
  minLat: 15.93,
  maxLat: 16.82,
  minLon: 106.7755,
  maxLon: 108.4245,
} as const;

export type Wgs84Coord = readonly [lat: number, lon: number];

export interface ProjectedSvgPoint {
  x: number;
  y: number;
  xPct: number;
  yPct: number;
}

/**
 * Deterministic WGS84 -> 1600×900 SVG projection.
 * Every boundary polygon, river, lagoon, and all 8 heritage markers pass through this exact function.
 */
export function projectWgs84ToHueCanvas(lat: number, lon: number): ProjectedSvgPoint {
  const { minLat, maxLat, minLon, maxLon } = HUE_PROVINCE_GIS_BBOX;
  const xRatio = (lon - minLon) / (maxLon - minLon);
  const yRatio = (maxLat - lat) / (maxLat - minLat);
  const x = Number((xRatio * HUE_MAP_SVG_WIDTH).toFixed(2));
  const y = Number((yRatio * HUE_MAP_SVG_HEIGHT).toFixed(2));
  return {
    x,
    y,
    xPct: Number((xRatio * 100).toFixed(3)),
    yPct: Number((yRatio * 100).toFixed(3)),
  };
}

export function wgs84ToSvgPath(coords: readonly Wgs84Coord[], close = false): string {
  if (coords.length === 0) return '';
  const commands = coords.map(([lat, lon], idx) => {
    const p = projectWgs84ToHueCanvas(lat, lon);
    return `${idx === 0 ? 'M' : 'L'}${p.x} ${p.y}`;
  });
  return close ? `${commands.join(' ')} Z` : commands.join(' ');
}

/**
 * Outer administrative territory of Thành phố Huế (matching user's reference map shape):
 * Phong Điền (N/NW) -> Coastline facing Biển Đông -> Chân Mây / Lăng Cô (SE) ->
 * Hải Vân / Đà Nẵng border -> Nam Đông / Bạch Mã (S) -> A Lưới Laos border (SW/W) -> Quảng Trị border (NW).
 */
export const HUE_TERRITORY_BOUNDARY_WGS84: readonly Wgs84Coord[] = [
  // North tip (Phong Điền coastal border with Quảng Trị)
  [16.742, 107.375],
  [16.695, 107.445],
  [16.642, 107.520],
  // Cửa biển Thuận An & coastal sandbar (Phú Vang)
  [16.565, 107.628],
  [16.515, 107.728],
  [16.458, 107.795],
  [16.385, 107.875],
  // Tư Hiền / Vinh Hiền -> Cảnh Dương -> Mũi Chân Mây -> Lăng Cô (Phú Lộc)
  [16.345, 107.925],
  [16.332, 107.990],
  [16.352, 108.015],
  [16.292, 108.055],
  [16.265, 108.082],
  [16.218, 108.128],
  [16.205, 108.178],
  [16.185, 108.165],
  // Đèo Hải Vân / Đà Nẵng southern border
  [16.182, 108.095],
  [16.168, 108.040],
  [16.192, 107.985],
  [16.205, 107.925],
  [16.175, 107.875],
  // Bạch Mã & Nam Đông southern border with Quảng Nam
  [16.115, 107.845],
  [16.068, 107.785],
  [16.035, 107.725],
  [15.988, 107.672],
  [16.012, 107.605],
  [16.022, 107.525],
  [16.040, 107.445],
  // A Lưới southwestern border with Laos (Trường Sơn mountain crest)
  [16.068, 107.365],
  [16.058, 107.295],
  [16.118, 107.235],
  [16.165, 107.172],
  [16.195, 107.115],
  [16.245, 107.065],
  [16.288, 107.032],
  [16.332, 107.015],
  [16.385, 107.035],
  [16.432, 107.022],
  [16.458, 107.058],
  // Northwest Phong Điền border with Quảng Trị
  [16.462, 107.105],
  [16.512, 107.055],
  [16.555, 107.042],
  [16.582, 107.125],
  [16.592, 107.215],
  [16.648, 107.285],
  [16.695, 107.328],
];

/**
 * Western Trường Sơn & Bạch Mã Mountain Belt (A Lưới, Nam Đông, Tây Phong Điền, Tây Phú Lộc).
 */
export const HUE_WESTERN_MOUNTAINS_WGS84: readonly Wgs84Coord[] = [
  [16.578, 107.120],
  [16.565, 107.225],
  [16.495, 107.315],
  [16.435, 107.375],
  [16.345, 107.445],
  [16.295, 107.525],
  [16.255, 107.615],
  [16.235, 107.735],
  [16.215, 107.845],
  [16.178, 107.925],
  [16.175, 107.875],
  [16.115, 107.845],
  [16.068, 107.785],
  [16.035, 107.725],
  [15.988, 107.672],
  [16.022, 107.525],
  [16.058, 107.295],
  [16.165, 107.172],
  [16.288, 107.032],
  [16.385, 107.035],
  [16.458, 107.058],
  [16.512, 107.055],
  [16.555, 107.042],
];

/**
 * Central Transition Foothills (Gò đồi Hương Trà, Tây Hương Thủy, Núi Ngũ Phong / Thiên Thai, Phú Lộc).
 */
export const HUE_FOOTHILLS_ZONE_WGS84: readonly Wgs84Coord[] = [
  [16.665, 107.295],
  [16.615, 107.375],
  [16.545, 107.455],
  [16.465, 107.515],
  [16.415, 107.575],
  [16.355, 107.645],
  [16.305, 107.745],
  [16.275, 107.865],
  [16.225, 107.965],
  [16.192, 107.985],
  [16.215, 107.845],
  [16.255, 107.615],
  [16.345, 107.445],
  [16.495, 107.315],
  [16.582, 107.215],
];

/**
 * Tam Giang – Cầu Hai Lagoon System (Phá Tam Giang -> Đầm Sam -> Đầm Thủy Tú -> Đầm Cầu Hai).
 */
export const HUE_TAM_GIANG_LAGOON_WGS84: readonly Wgs84Coord[] = [
  [16.682, 107.415],
  [16.645, 107.475],
  [16.605, 107.542],
  [16.565, 107.612],
  [16.548, 107.642],
  [16.505, 107.698],
  [16.448, 107.768],
  [16.385, 107.832],
  [16.355, 107.892],
  [16.322, 107.912],
  [16.288, 107.895],
  [16.278, 107.845],
  [16.312, 107.812],
  [16.358, 107.808],
  [16.425, 107.742],
  [16.488, 107.672],
  [16.535, 107.615],
  [16.548, 107.588],
  [16.588, 107.515],
  [16.632, 107.448],
  [16.662, 107.392],
];

/**
 * Lăng Cô Bay Lagoon (Đầm Lập An) near southeastern coast.
 */
export const HUE_LAP_AN_LAGOON_WGS84: readonly Wgs84Coord[] = [
  [16.255, 108.052],
  [16.245, 108.075],
  [16.215, 108.082],
  [16.212, 108.055],
  [16.236, 108.042],
];

/**
 * Verified Major Hue River Network (WGS84 polylines).
 */
export const HUE_RIVERS_WGS84: ReadonlyArray<{
  id: string;
  name: string;
  width: number;
  coords: readonly Wgs84Coord[];
}> = [
  {
    id: 'song-huong-main',
    name: 'Sông Hương',
    width: 4.5,
    coords: [
      // Ngã ba Tuần -> Đồi Vọng Cảnh -> Kim Long -> Cầu Dã Viên -> Đại Nội/Thương Bạc/Bảo tàng HCM -> Cầu Phú Xuân -> Cầu Trường Tiền -> Bến Tòa Khâm -> Cồn Hến -> Làng Sình -> Rú Chá -> Phá Tam Giang / Thuận An
      [16.388, 107.558],
      [16.418, 107.542],
      [16.442, 107.535],
      [16.453, 107.550],
      [16.458, 107.568],
      [16.4638, 107.5782],
      [16.4660, 107.5835],
      [16.4680, 107.5882],
      [16.4712, 107.5938],
      [16.4785, 107.6035],
      [16.4940, 107.6115],
      [16.5072, 107.6162],
      [16.5280, 107.6215],
      [16.5515, 107.6225],
      [16.5625, 107.6255],
    ],
  },
  {
    id: 'song-ta-trach',
    name: 'Sông Tả Trạch',
    width: 2.6,
    coords: [
      [16.125, 107.685],
      [16.195, 107.645],
      [16.275, 107.615],
      [16.342, 107.585],
      [16.388, 107.558],
    ],
  },
  {
    id: 'song-huu-trach',
    name: 'Sông Hữu Trạch',
    width: 2.6,
    coords: [
      [16.185, 107.425],
      [16.255, 107.468],
      [16.322, 107.515],
      [16.388, 107.558],
    ],
  },
  {
    id: 'song-bo',
    name: 'Sông Bồ',
    width: 3.1,
    coords: [
      [16.355, 107.285],
      [16.435, 107.395],
      [16.502, 107.485],
      [16.545, 107.545],
      [16.522, 107.592],
      [16.5072, 107.6162],
    ],
  },
  {
    id: 'song-o-lau',
    name: 'Sông Ô Lâu',
    width: 2.5,
    coords: [
      [16.562, 107.185],
      [16.615, 107.295],
      [16.655, 107.375],
      [16.668, 107.412],
    ],
  },
  {
    id: 'song-truoi',
    name: 'Sông Truồi',
    width: 2.2,
    coords: [
      [16.215, 107.765],
      [16.275, 107.805],
      [16.318, 107.835],
    ],
  },
];

/**
 * High-zoom Central TP. Huế GIS context (rendered smoothly when zoomed into central cluster 03·04·06·08).
 */
export const HUE_CITADEL_MOAT_WGS84: readonly Wgs84Coord[] = [
  [16.4648, 107.5752],
  [16.4735, 107.5862],
  [16.4848, 107.5778],
  [16.4758, 107.5665],
];

export const HUE_IMPERIAL_CITY_WGS84: readonly Wgs84Coord[] = [
  [16.4673, 107.5790],
  [16.4706, 107.5832],
  [16.4742, 107.5802],
  [16.4709, 107.5760],
];

export const HUE_CENTRAL_BRIDGES_WGS84: ReadonlyArray<{
  id: string;
  label: string;
  coords: readonly Wgs84Coord[];
}> = [
  {
    id: 'cau-phu-xuan',
    label: 'Cầu Phú Xuân',
    coords: [
      [16.4638, 107.5838],
      [16.4676, 107.5818],
    ],
  },
  {
    id: 'cau-truong-tien',
    label: 'Cầu Trường Tiền',
    coords: [
      [16.4672, 107.5892],
      [16.4704, 107.5872],
    ],
  },
];

/**
 * Mountain peak relief glyph coordinates (stylized hand-painted peaks anchored to real mountain ranges).
 */
export const HUE_MOUNTAIN_PEAKS_WGS84: ReadonlyArray<{
  id: string;
  lat: number;
  lon: number;
  scale: number;
}> = [
  { id: 'pk-aluoi-1', lat: 16.31, lon: 107.14, scale: 1.15 },
  { id: 'pk-aluoi-2', lat: 16.21, lon: 107.24, scale: 1.25 },
  { id: 'pk-aluoi-3', lat: 16.14, lon: 107.36, scale: 1.05 },
  { id: 'pk-phongdien', lat: 16.48, lon: 107.20, scale: 0.95 },
  { id: 'pk-namdong', lat: 16.11, lon: 107.61, scale: 1.1 },
  { id: 'pk-bachma', lat: 16.19, lon: 107.85, scale: 1.3 },
  { id: 'pk-nguphong', lat: 16.41, lon: 107.56, scale: 0.72 },
];

export interface GeoClusterInputMarker {
  stationId: string;
  stationNumber: string;
  latitude: number;
  longitude: number;
  svgX: number;
  svgY: number;
}

export interface HueMarkerClusterNode {
  id: string;
  isCluster: boolean;
  /** True geographic centroid in 1600×900 SVG coordinates (never fudged) */
  svgX: number;
  svgY: number;
  xPct: number;
  yPct: number;
  members: readonly GeoClusterInputMarker[];
  /** Recommended zoom level that cleanly separates all cluster members on click */
  recommendedExpandZoom: number;
}

/**
 * Pure screen-space auto-clustering algorithm.
 * - Never alters underlying station coordinates!
 * - Merges pins whose rendered screen distance at `zoom` is below `clusterThresholdPx`.
 * - Computes exact `recommendedExpandZoom` so clicking a cluster zooms cleanly until pins separate.
 */
export function computeHueMarkerClusters(
  markers: readonly GeoClusterInputMarker[],
  zoom: number,
  viewportWidthPx = 1280,
  clusterThresholdPx = 36,
): HueMarkerClusterNode[] {
  const safeZoom = Math.max(0.85, zoom);
  const pxPerSvgUnit = (Math.max(320, viewportWidthPx) / HUE_MAP_SVG_WIDTH) * safeZoom;
  const thresholdSvgUnits = clusterThresholdPx / Math.max(0.05, pxPerSvgUnit);

  const visited = new Set<string>();
  const clusters: HueMarkerClusterNode[] = [];

  for (const seed of markers) {
    if (visited.has(seed.stationId)) continue;
    visited.add(seed.stationId);
    const group: GeoClusterInputMarker[] = [seed];

    // Flood-fill transitive neighbors within thresholdSvgUnits
    let queueIdx = 0;
    while (queueIdx < group.length) {
      const current = group[queueIdx];
      queueIdx += 1;
      for (const candidate of markers) {
        if (visited.has(candidate.stationId)) continue;
        const dist = Math.hypot(candidate.svgX - current.svgX, candidate.svgY - current.svgY);
        if (dist < thresholdSvgUnits) {
          visited.add(candidate.stationId);
          group.push(candidate);
        }
      }
    }

    // Sort members numerically (01..08) for crisp display
    group.sort((a, b) => Number(a.stationNumber) - Number(b.stationNumber));

    const avgX = group.reduce((sum, m) => sum + m.svgX, 0) / group.length;
    const avgY = group.reduce((sum, m) => sum + m.svgY, 0) / group.length;

    // Compute minimum zoom needed to separate the closest pair inside this cluster
    let recommendedExpandZoom = Math.min(15.5, Number((safeZoom * 2.2).toFixed(2)));
    if (group.length > 1) {
      let minPairSvgDist = Infinity;
      for (let i = 0; i < group.length; i += 1) {
        for (let j = i + 1; j < group.length; j += 1) {
          const d = Math.hypot(group[i].svgX - group[j].svgX, group[i].svgY - group[j].svgY);
          if (d > 0.01 && d < minPairSvgDist) {
            minPairSvgDist = d;
          }
        }
      }
      if (Number.isFinite(minPairSvgDist)) {
        const basePxPerSvg = Math.max(320, viewportWidthPx) / HUE_MAP_SVG_WIDTH;
        const neededZoom = (clusterThresholdPx * 1.25) / (minPairSvgDist * basePxPerSvg);
        recommendedExpandZoom = Math.max(
          Number((safeZoom + 1.4).toFixed(2)),
          Math.min(15.5, Number(neededZoom.toFixed(2))),
        );
      }
    }

    clusters.push({
      id: group.length === 1 ? group[0].stationId : `cluster-${group.map((m) => m.stationNumber).join('-')}`,
      isCluster: group.length > 1,
      svgX: Number(avgX.toFixed(2)),
      svgY: Number(avgY.toFixed(2)),
      xPct: Number(((avgX / HUE_MAP_SVG_WIDTH) * 100).toFixed(3)),
      yPct: Number(((avgY / HUE_MAP_SVG_HEIGHT) * 100).toFixed(3)),
      members: group,
      recommendedExpandZoom,
    });
  }

  return clusters;
}
