import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Compass, Footprints, ZoomIn } from 'lucide-react';
import { CharacterGender } from '../../../domain/types/enums';
import {
  HERITAGE_STATION_REGISTRY,
  type StationVisualState,
} from './HeritageStationRegistry';
import {
  FPT_SCHOOL_HUE_ORIGIN,
  getHueGeoRecord,
  HUE_STATION_GEO_REGISTRY,
} from './HueGeoRegistry';
import {
  computeHueMarkerClusters,
  HUE_CENTRAL_BRIDGES_WGS84,
  HUE_CITADEL_MOAT_WGS84,
  HUE_FOOTHILLS_ZONE_WGS84,
  HUE_IMPERIAL_CITY_WGS84,
  HUE_LAP_AN_LAGOON_WGS84,
  HUE_MAP_SVG_HEIGHT,
  HUE_MAP_SVG_WIDTH,
  HUE_MOUNTAIN_PEAKS_WGS84,
  HUE_RIVERS_WGS84,
  HUE_TAM_GIANG_LAGOON_WGS84,
  HUE_TERRITORY_BOUNDARY_WGS84,
  HUE_WESTERN_MOUNTAINS_WGS84,
  projectWgs84ToHueCanvas,
  wgs84ToSvgPath,
  type HueMarkerClusterNode,
} from './hueProvinceGisData';

export interface HueIllustratedMap2DProps {
  stationVisualStates: Record<string, StationVisualState>;
  selectedId: string | null;
  currentStationId: string | null;
  zoom: number;
  panX: number;
  panY: number;
  reducedMotion?: boolean;
  explorerGender?: CharacterGender | 'MALE' | 'FEMALE';
  explorerOutfitId?: string;
  explorerAccessoryIds?: string[];
  onZoomChange: (nextZoom: number) => void;
  onPanChange: (nextPanX: number, nextPanY: number) => void;
  onFocusCluster: (cluster: HueMarkerClusterNode) => void;
  onSelectStation: (stationId: string) => void;
}

/**
 * Legacy-compatible helper projecting a station/origin coordinate strictly via verified WGS84 GIS projection.
 */
export function projectHueCoordTo2DPercent(pos: { x: number; z: number }): {
  leftPct: number;
  topPct: number;
} {
  for (const rec of HUE_STATION_GEO_REGISTRY) {
    const reg = HERITAGE_STATION_REGISTRY.find((s) => s.stationId === rec.stationId);
    if (reg && reg.mapPosition.x === pos.x && reg.mapPosition.z === pos.z) {
      return { leftPct: rec.canvasAnchorPct.xPct, topPct: rec.canvasAnchorPct.yPct };
    }
  }
  if (pos.x === 20 && pos.z === 12.5) {
    return {
      leftPct: FPT_SCHOOL_HUE_ORIGIN.canvasAnchorPct.xPct,
      topPct: FPT_SCHOOL_HUE_ORIGIN.canvasAnchorPct.yPct,
    };
  }
  const leftPct = Math.max(8, Math.min(92, 50 + pos.x * 1.15));
  const topPct = Math.max(12, Math.min(86, 52 + pos.z * 0.95));
  return { leftPct, topPct };
}

/**
 * Computes human-readable dynamic metric scale bar for the isotropic 16:9 Hue GIS projection.
 * Full map width = 175.8 km at zoom 1.0 -> scales cleanly down to 500 m at high central-city zoom.
 */
function computeDynamicScaleBar(zoom: number, mapRenderedWidthPx: number): {
  label: string;
  widthPx: number;
} {
  const totalWidthKmAtZoom = 175.8 / Math.max(0.85, zoom);
  const pxPerKm = Math.max(1, mapRenderedWidthPx) / totalWidthKmAtZoom;
  const candidateKms = [50, 20, 10, 5, 2, 1, 0.5];
  let bestKm = 20;
  for (const km of candidateKms) {
    const px = km * pxPerKm;
    if (px >= 56 && px <= 132) {
      bestKm = km;
      break;
    }
  }
  const widthPx = Math.max(48, Math.min(136, Math.round(bestKm * pxPerKm)));
  const label = bestKm < 1 ? `${Math.round(bestKm * 1000)} m` : `${bestKm} km`;
  return { label, widthPx };
}

/**
 * V13.2 — Georeferenced Hand-Painted 2D Hue Heritage Adventure Map (16:9).
 *
 * Strictly enforces:
 * - Verified isotropic WGS84 GIS geometry matching Thành phố Huế territory (ZERO distortion on zoom).
 * - Hand-painted relief bands: Western Mountains (Trường Sơn / A Lưới / Bạch Mã), Foothills,
 *   Alluvial Plains, Tam Giang – Cầu Hai Lagoon system, Hue Rivers, and East Sea (Biển Đông).
 * - ZERO FPT School Huế pin, ZERO school-to-station route lines, ZERO all-at-once station name clutter.
 * - Default view shows ONLY numbered markers 01–08 with screen-space auto-clustering for dense central pins
 *   (NEVER shifting coordinates to avoid overlap!).
 */
export function HueIllustratedMap2D({
  stationVisualStates,
  selectedId,
  currentStationId,
  zoom,
  panX,
  panY,
  reducedMotion = false,
  explorerGender = CharacterGender.MALE,
  onZoomChange,
  onPanChange,
  onFocusCluster,
  onSelectStation,
}: HueIllustratedMap2DProps) {
  const mapStageRef = useRef<HTMLDivElement | null>(null);
  const [stageWidthPx, setStageWidthPx] = useState(1280);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 });

  // Track rendered 16:9 map stage width for exact screen-space auto-clustering & metric scale bar
  useEffect(() => {
    const el = mapStageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 120) {
        setStageWidthPx(rect.width);
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Precompute all GIS SVG paths deterministically from verified WGS84 coordinates
  const gisPaths = useMemo(() => {
    return {
      territory: wgs84ToSvgPath(HUE_TERRITORY_BOUNDARY_WGS84, true),
      mountains: wgs84ToSvgPath(HUE_WESTERN_MOUNTAINS_WGS84, true),
      foothills: wgs84ToSvgPath(HUE_FOOTHILLS_ZONE_WGS84, true),
      tamGiangLagoon: wgs84ToSvgPath(HUE_TAM_GIANG_LAGOON_WGS84, true),
      lapAnLagoon: wgs84ToSvgPath(HUE_LAP_AN_LAGOON_WGS84, true),
      citadelMoat: wgs84ToSvgPath(HUE_CITADEL_MOAT_WGS84, true),
      imperialCity: wgs84ToSvgPath(HUE_IMPERIAL_CITY_WGS84, true),
      rivers: HUE_RIVERS_WGS84.map((r) => ({
        ...r,
        d: wgs84ToSvgPath(r.coords, false),
      })),
      bridges: HUE_CENTRAL_BRIDGES_WGS84.map((b) => ({
        ...b,
        d: wgs84ToSvgPath(b.coords, false),
        mid: projectWgs84ToHueCanvas(
          (b.coords[0][0] + b.coords[1][0]) / 2,
          (b.coords[0][1] + b.coords[1][1]) / 2,
        ),
      })),
      peaks: HUE_MOUNTAIN_PEAKS_WGS84.map((pk) => ({
        ...pk,
        ...projectWgs84ToHueCanvas(pk.lat, pk.lon),
      })),
    };
  }, []);

  // Project all 8 verified WGS84 stations and auto-cluster in screen space without altering coordinates
  const projectedStations = useMemo(
    () =>
      HUE_STATION_GEO_REGISTRY.map((geo) => {
        const pt = projectWgs84ToHueCanvas(geo.latitude, geo.longitude);
        return {
          stationId: geo.stationId,
          stationNumber: geo.stationNumber,
          latitude: geo.latitude,
          longitude: geo.longitude,
          svgX: pt.x,
          svgY: pt.y,
        };
      }),
    [],
  );

  const markerClusters = useMemo(
    () => computeHueMarkerClusters(projectedStations, zoom, stageWidthPx, 36),
    [projectedStations, zoom, stageWidthPx],
  );

  // Active visited station medallion anchor (never displays FPT School Huế on this map)
  const explorerStationPos = useMemo(() => {
    if (!currentStationId) return null;
    const rec = getHueGeoRecord(currentStationId);
    if (!rec) return null;
    return projectWgs84ToHueCanvas(rec.latitude, rec.longitude);
  }, [currentStationId]);

  const maxPanX = Math.round(stageWidthPx * 0.48 * Math.max(0.6, zoom - 0.55));
  const maxPanY = Math.round((stageWidthPx * 9) / 16 * 0.48 * Math.max(0.6, zoom - 0.55));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: panX,
      origPanY: panY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const nextX = Math.max(-maxPanX, Math.min(maxPanX, Math.round(dragRef.current.origPanX + dx)));
    const nextY = Math.max(-maxPanY, Math.min(maxPanY, Math.round(dragRef.current.origPanY + dy)));
    onPanChange(nextX, nextY);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    const nextZoom = Math.max(1, Math.min(16, Number((zoom * factor).toFixed(2))));
    onZoomChange(nextZoom);
  };

  const scaleBar = computeDynamicScaleBar(zoom, stageWidthPx);
  const showCentralDetail = zoom >= 2.6;
  // Counter-scale markers gently so numbered pins remain crisp & constant size from 1x -> 12x
  const pinInverseScale = Number((1 / Math.max(1, zoom)).toFixed(4));

  return (
    <div
      data-testid="hue-illustrated-map-2d"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
      className="relative flex h-full w-full cursor-grab items-center justify-center overflow-hidden bg-[#BFE6F2] active:cursor-grabbing"
    >
      <style>{`
        @keyframes hue-v132-cloud-drift {
          0% { transform: translateX(-18px); }
          50% { transform: translateX(18px); }
          100% { transform: translateX(-18px); }
        }
        @keyframes hue-v132-wave-pulse {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 0.72; }
        }
        .hue-v132-cloud { animation: hue-v132-cloud-drift 34s ease-in-out infinite; }
        .hue-v132-wave { animation: hue-v132-wave-pulse 5s ease-in-out infinite; }
      `}</style>

      {/* Uniform Isotropic 16:9 GIS Map Stage (ZERO aspect distortion at any zoom 1x..12x) */}
      <div
        ref={mapStageRef}
        data-testid="hue-gis-map-stage"
        data-zoom={zoom}
        className="relative aspect-[16/9] w-[min(100vw,177.78vh)] max-w-[1720px] transition-transform duration-500 ease-out will-change-transform"
        style={{
          transform: `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`,
        }}
      >
        {/* Crisp Resolution-Independent Hand-Painted GIS Relief Vector Canvas */}
        <svg
          viewBox={`0 0 ${HUE_MAP_SVG_WIDTH} ${HUE_MAP_SVG_HEIGHT}`}
          className="h-full w-full select-none rounded-[22px] border-3 border-[#FFF8E8] shadow-[0_24px_64px_rgba(16,49,42,0.28)]"
          role="img"
          aria-label="Bản đồ di sản 2D thành phố Huế theo dữ liệu địa lý xác minh: vùng núi phía Tây, gò đồi, đồng bằng, hệ thống sông Hương, phá Tam Giang – Cầu Hai và Biển Đông"
        >
          <defs>
            {/* Biển Đông luminous watercolor sea gradient */}
            <linearGradient id="hueSeaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9EDDF0" />
              <stop offset="55%" stopColor="#86D2EA" />
              <stop offset="100%" stopColor="#6DC4E0" />
            </linearGradient>

            {/* Neighboring inland parchment backdrop (Quảng Trị, Lào, Quảng Nam, Đà Nẵng) */}
            <linearGradient id="hueNeighborLandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F4E7C9" />
              <stop offset="100%" stopColor="#E9D7B2" />
            </linearGradient>

            {/* Alluvial plain & coastal sandbar sunlit jade-warm terrain */}
            <linearGradient id="huePlainGrad" x1="15%" y1="15%" x2="85%" y2="85%">
              <stop offset="0%" stopColor="#D7E9B8" />
              <stop offset="55%" stopColor="#C8E2A5" />
              <stop offset="100%" stopColor="#E4DFB0" />
            </linearGradient>

            {/* Central foothills transition olive-green wash */}
            <linearGradient id="hueFoothillsGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9FCA86" />
              <stop offset="100%" stopColor="#85B974" />
            </linearGradient>

            {/* Western Trường Sơn / A Lưới / Bạch Mã mountain relief gradient */}
            <linearGradient id="hueMountainGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#65A168" />
              <stop offset="60%" stopColor="#4F8D5D" />
              <stop offset="100%" stopColor="#447D56" />
            </linearGradient>

            {/* Tam Giang – Cầu Hai brackish lagoon turquoise gradient */}
            <linearGradient id="hueLagoonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#58BFD2" />
              <stop offset="100%" stopColor="#3DA8C0" />
            </linearGradient>

            {/* Soft parchment elevation shadow around Hue territory */}
            <filter id="hueTerritoryShadow" x="-8%" y="-8%" width="116%" height="116%">
              <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#3B4D3F" floodOpacity="0.26" />
            </filter>

            {/* Subtle hand-painted watercolor edge texture */}
            <clipPath id="hueTerritoryClip">
              <path d={gisPaths.territory} />
            </clipPath>
          </defs>

          {/* 1. Ocean Base (Biển Đông) */}
          <rect width={HUE_MAP_SVG_WIDTH} height={HUE_MAP_SVG_HEIGHT} fill="url(#hueSeaGrad)" />

          {/* 2. Neighboring Mainland Shelf (Quảng Trị, Lào, Quảng Nam, Đà Nẵng) matching reference map geometry */}
          <path
            d="M0 0 L570 0 L610 92 L582 145 L1085 520 L1328 655 L1410 662 L1390 738 L1600 738 L1600 900 L0 900 Z"
            fill="url(#hueNeighborLandGrad)"
          />

          {/* Subtle coastline wave contours along Biển Đông */}
          <g
            className={reducedMotion ? '' : 'hue-v132-wave'}
            fill="none"
            stroke="#EAF9FD"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.52"
          >
            <path d="M645 78 Q670 70 695 79" />
            <path d="M880 148 Q910 140 940 149" />
            <path d="M1110 265 Q1142 256 1175 266" />
            <path d="M1290 398 Q1322 390 1354 400" />
            <path d="M1420 538 Q1454 530 1488 540" />
          </g>

          {/* Subtle cartographic compass grid lines (100% light, non-obstructive) */}
          <g stroke="#296875" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="4 8">
            <line x1="0" y1="225" x2="1600" y2="225" />
            <line x1="0" y1="450" x2="1600" y2="450" />
            <line x1="0" y1="675" x2="1600" y2="675" />
            <line x1="400" y1="0" x2="400" y2="900" />
            <line x1="800" y1="0" x2="800" y2="900" />
            <line x1="1200" y1="0" x2="1200" y2="900" />
          </g>

          {/* 3. Hue Territory Base (Alluvial Plains + Coastal Sandbars) */}
          <g filter="url(#hueTerritoryShadow)">
            <path
              data-testid="hue-gis-territory-path"
              d={gisPaths.territory}
              fill="url(#huePlainGrad)"
              stroke="#B58B52"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          </g>

          {/* 4. Clipped Relief Bands inside Exact Hue Territory */}
          <g clipPath="url(#hueTerritoryClip)">
            {/* Central Foothills Transition Zone */}
            <path d={gisPaths.foothills} fill="url(#hueFoothillsGrad)" opacity="0.88" />

            {/* Western Trường Sơn / A Lưới / Nam Đông / Bạch Mã Mountains */}
            <path d={gisPaths.mountains} fill="url(#hueMountainGrad)" opacity="0.92" />

            {/* Subtle Coastal Sandbar golden highlight facing Biển Đông */}
            <path
              d="M595 82 L840 270 L1085 480 L1358 630 L1328 655 L1035 510 L810 295 L575 110 Z"
              fill="#F3DFA8"
              opacity="0.58"
            />

            {/* Hand-Painted Stylized Mountain Ridges (strictly anchored in real mountain regions) */}
            <g opacity="0.72">
              {gisPaths.peaks.map((pk) => {
                const s = pk.scale * 24;
                return (
                  <g key={pk.id} transform={`translate(${pk.x}, ${pk.y})`}>
                    <path
                      d={`M${-s} ${s * 0.52} L0 ${-s * 0.62} L${s} ${s * 0.52} Z`}
                      fill="#3F744C"
                    />
                    <path
                      d={`M0 ${-s * 0.62} L${s * 0.36} ${s * 0.52} L${s} ${s * 0.52} Z`}
                      fill="#2D5A39"
                      opacity="0.55"
                    />
                    <path
                      d={`M${-s * 0.34} ${-s * 0.16} L0 ${-s * 0.62} L${s * 0.22} ${-s * 0.18}`}
                      fill="none"
                      stroke="#BCE0B2"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
            </g>

            {/* 5. Tam Giang – Cầu Hai Lagoon System & Đầm Lập An */}
            <path
              data-testid="hue-gis-lagoon-path"
              d={gisPaths.tamGiangLagoon}
              fill="url(#hueLagoonGrad)"
              stroke="#2C8DA6"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d={gisPaths.lapAnLagoon}
              fill="url(#hueLagoonGrad)"
              stroke="#2C8DA6"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />

            {/* 6. Verified River Network (Sông Hương, Sông Bồ, Sông Ô Lâu, Sông Truồi) */}
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {gisPaths.rivers.map((river) => (
                <g key={river.id}>
                  <path
                    d={river.d}
                    stroke="#2A8AA4"
                    strokeWidth={river.width + 1.4}
                    opacity="0.75"
                  />
                  <path
                    d={river.d}
                    stroke="#7CE0F0"
                    strokeWidth={Math.max(1.2, river.width * 0.55)}
                    opacity="0.92"
                  />
                </g>
              ))}
            </g>

            {/* 7. High-Zoom Central TP. Huế Heritage Context (Kinh thành, Đại Nội, Cầu Phú Xuân, Cầu Trường Tiền) */}
            {showCentralDetail && (
              <g data-testid="hue-gis-central-detail" opacity={Math.min(1, (zoom - 2.4) / 1.4)}>
                {/* Kinh thành Huế moat & walls */}
                <path
                  d={gisPaths.citadelMoat}
                  fill="#E8D8B5"
                  fillOpacity="0.65"
                  stroke="#3E96AD"
                  strokeWidth={Math.max(0.5, 2.2 / zoom)}
                />
                {/* Hoàng thành / Đại Nội inner square */}
                <path
                  d={gisPaths.imperialCity}
                  fill="#E4A94B"
                  fillOpacity="0.45"
                  stroke="#9C3422"
                  strokeWidth={Math.max(0.4, 1.6 / zoom)}
                />
                {/* Bridges across Sông Hương */}
                {gisPaths.bridges.map((br) => (
                  <g key={br.id}>
                    <path
                      d={br.d}
                      stroke="#FFFDF5"
                      strokeWidth={Math.max(0.6, 3.2 / zoom)}
                      strokeLinecap="round"
                    />
                    <path
                      d={br.d}
                      stroke="#5C6B73"
                      strokeWidth={Math.max(0.4, 1.8 / zoom)}
                      strokeLinecap="round"
                    />
                    {zoom >= 4.2 && (
                      <text
                        x={br.mid.x}
                        y={br.mid.y - 3 / zoom}
                        textAnchor="middle"
                        fill="#1A3C34"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        fontWeight="800"
                        fontSize={10 / zoom}
                      >
                        {br.label}
                      </text>
                    )}
                  </g>
                ))}
              </g>
            )}
          </g>

          {/* Crisp Hue Outer Border Re-stroke */}
          <path
            d={gisPaths.territory}
            fill="none"
            stroke="#9A6D38"
            strokeWidth={Math.max(0.8, 2.4 / Math.sqrt(zoom))}
            strokeLinejoin="round"
          />

          {/* 8. Subtle Geographic Region Watermarks (NO landmark name clutter, matching reference map) */}
          <g
            fontFamily="Georgia, serif"
            fontWeight="700"
            letterSpacing="4"
            className="pointer-events-none select-none"
          >
            <text x="1115" y="136" fill="#0F5C75" fontSize="22" fontStyle="italic" opacity="0.88">
              BIỂN ĐÔNG
            </text>
            <text x="175" y="138" fill="#8C5930" fontSize="16" opacity="0.62">
              QUẢNG TRỊ
            </text>
            <text x="155" y="756" fill="#8C5930" fontSize="16" opacity="0.62">
              LÀO
            </text>
            <text x="795" y="882" fill="#8C5930" fontSize="14" opacity="0.58">
              QUẢNG NAM
            </text>
            <text x="1285" y="782" fill="#8C5930" fontSize="15" opacity="0.62">
              ĐÀ NẴNG
            </text>
            {zoom < 2.8 && (
              <>
                <text x="955" y="346" fill="#0B556B" fontSize="11.5" fontStyle="italic" letterSpacing="1.2" opacity="0.78">
                  Phá Tam Giang – Cầu Hai
                </text>
                <text x="735" y="420" fill="#175D6E" fontSize="11" fontStyle="italic" letterSpacing="1.2" opacity="0.8">
                  Sông Hương
                </text>
              </>
            )}
          </g>
        </svg>

        {/* Subtle Ambient Drifting Clouds (never obstructs pins or territory) */}
        {!reducedMotion && zoom < 2.2 && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px]" aria-hidden="true">
            <div
              className="hue-v132-cloud absolute top-[6%] right-[14%] h-14 w-44 rounded-full opacity-35"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(255,253,246,0.9) 0%, rgba(255,253,246,0) 72%)',
              }}
            />
          </div>
        )}

        {/* Georeferenced Numbered Heritage Markers ("01".."08") with Screen-Space Auto-Clustering */}
        {markerClusters.map((node) => {
          if (node.isCluster) {
            const hasSelectedInside = node.members.some((m) => m.stationId === selectedId);
            const completedInside = node.members.filter(
              (m) => stationVisualStates[m.stationId] === 'COMPLETED',
            ).length;

            return (
              <button
                key={node.id}
                type="button"
                data-testid={`hue-cluster-${node.id}`}
                data-cluster-count={node.members.length}
                onClick={(e) => {
                  e.stopPropagation();
                  onFocusCluster(node);
                }}
                style={{
                  left: `${node.xPct}%`,
                  top: `${node.yPct}%`,
                  transform: `translate(-50%, -50%) scale(${pinInverseScale})`,
                }}
                aria-label={`Cụm ${node.members.length} trạm di sản (${node.members.map((m) => m.stationNumber).join(', ')}) — Nhấn để phóng to tách điểm`}
                className="group absolute z-25 cursor-pointer focus:outline-none"
              >
                <div className="relative flex flex-col items-center">
                  <span
                    className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border-3 border-[#FFF8E8] bg-gradient-to-br from-[#1B5E4B] to-[#113D31] text-[#FFFDF5] shadow-[0_10px_24px_rgba(14,45,38,0.42)] transition group-hover:scale-110 ${
                      hasSelectedInside ? 'ring-4 ring-[#F5CA69]' : 'ring-2 ring-[#F5CA69]/75'
                    }`}
                  >
                    <span className="font-display text-sm leading-none font-black">
                      {node.members.length}
                    </span>
                    <ZoomIn className="mt-0.5 h-3 w-3 text-[#F5CA69]" aria-hidden="true" />
                  </span>
                  <span className="mt-1 whitespace-nowrap rounded-lg border border-[#D9AA4C]/80 bg-[#FFFDF6]/95 px-2 py-0.5 font-mono text-[10px] font-black text-[#174A3C] shadow-sm">
                    {node.members.map((m) => m.stationNumber).join('·')}
                    {completedInside > 0 ? ` (${completedInside}/${node.members.length})` : ''}
                  </span>
                </div>
              </button>
            );
          }

          const member = node.members[0];
          const state = stationVisualStates[member.stationId] ?? 'AVAILABLE';
          const isSelected = selectedId === member.stationId;
          const isCompleted = state === 'COMPLETED';
          const isInProgress = state === 'IN_PROGRESS';

          const pinTone = isCompleted
            ? 'bg-gradient-to-br from-[#D48A1E] to-[#A95F0B] border-[#FFF3C9] text-[#FFFDF5]'
            : isInProgress
              ? 'bg-gradient-to-br from-[#E68854] to-[#C45928] border-[#FFF8E8] text-white'
              : 'bg-gradient-to-br from-[#2C7A63] to-[#1A5241] border-[#FFF8E8] text-[#FFFDF5]';

          return (
            <button
              key={member.stationId}
              type="button"
              data-testid={`hue-pin-${member.stationId}`}
              data-station-number={member.stationNumber}
              data-visual-state={state}
              data-lat={member.latitude}
              data-lon={member.longitude}
              onClick={(e) => {
                e.stopPropagation();
                onSelectStation(member.stationId);
              }}
              style={{
                left: `${node.xPct}%`,
                top: `${node.yPct}%`,
                transform: `translate(-50%, -50%) scale(${pinInverseScale})`,
              }}
              aria-label={`Trạm khám phá ${member.stationNumber}`}
              className="group absolute z-20 cursor-pointer focus:outline-none"
            >
              <div className="relative flex flex-col items-center">
                {isSelected && !reducedMotion && (
                  <span
                    aria-hidden="true"
                    className="absolute -inset-2 animate-ping rounded-full bg-[#F5CA69]/75"
                    style={{ animationDuration: '2s' }}
                  />
                )}
                <span
                  className={`relative flex h-10 w-10 items-center justify-center rounded-full border-3 font-display text-sm font-black shadow-[0_8px_18px_rgba(16,46,38,0.36)] transition group-hover:scale-112 ${pinTone} ${
                    isSelected ? 'scale-116 ring-4 ring-[#F5CA69]' : ''
                  }`}
                >
                  {member.stationNumber}
                </span>
                {isCompleted && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-white bg-[#237A4B] text-white shadow-xs">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  </span>
                )}
              </div>
            </button>
          );
        })}

        {/* Clean Explorer Footprint Medallion Marker (shown subtly at last visited station, NEVER FPT School) */}
        {explorerStationPos && (
          <div
            data-testid="hue-map-explorer-avatar"
            data-marker-type="explorer-medallion"
            aria-label={`Vị trí gần nhất của nhà thám hiểm (${explorerGender === 'FEMALE' ? 'nữ sinh' : 'nam sinh'})`}
            style={{
              left: `${explorerStationPos.xPct}%`,
              top: `${explorerStationPos.yPct}%`,
              transform: `translate(-50%, -148%) scale(${pinInverseScale})`,
            }}
            className="pointer-events-none absolute z-30"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#FFFDF5] bg-[#164A3D] text-[#F5CA69] shadow-md">
              <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
        )}
      </div>

      {/* Cartographic Compass Rose + Dynamic Metric Scale Bar + Relief Legend */}
      <div
        data-testid="hue-map-cartography-legend"
        className="pointer-events-none absolute bottom-16 left-3 z-25 hidden items-center gap-3 rounded-2xl border border-[#BBDAD0] bg-[#FFFDF6]/94 px-3.5 py-2 text-[#1D3E34] shadow-md sm:flex"
      >
        <div className="flex items-center gap-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2C7A63]/35 bg-[#DDF2EA] text-[#1C5544]">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <p className="text-[10px] font-black tracking-wider text-[#1C5544]">BẮC (N) ↑</p>
            <p className="text-[9px] font-semibold text-[#547067]">Tọa độ GIS Huế</p>
          </div>
        </div>

        <div className="h-6 w-px bg-[#CBE0D7]" aria-hidden="true" />

        {/* Dynamic Isotropic Metric Scale Bar */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between text-[9px] font-bold text-[#3D5E53]">
            <span>0</span>
            <span>{scaleBar.label}</span>
          </div>
          <div
            className="mt-0.5 flex h-1.5 overflow-hidden rounded-full border border-[#2C7A63]/65"
            style={{ width: `${scaleBar.widthPx}px` }}
          >
            <span className="h-full w-1/2 bg-[#2C7A63]" />
            <span className="h-full w-1/2 bg-[#FFFDF6]" />
          </div>
        </div>

        <div className="hidden h-6 w-px bg-[#CBE0D7] lg:block" aria-hidden="true" />

        {/* 4-Band Hue Relief Key */}
        <div className="hidden items-center gap-2 text-[9px] font-bold text-[#425F56] lg:flex">
          <span className="inline-flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-sm bg-[#559360]" /> Núi Tây
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-sm bg-[#92C27E]" /> Gò đồi
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-sm bg-[#CFE5AA]" /> Đồng bằng
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-sm bg-[#4EB6CA]" /> Đầm phá
          </span>
        </div>
      </div>

      {/* V15.0 §07 — Always-Visible 8-Station Selector Bar (01–08) so dense central pins are never hidden */}
      <div
        data-testid="hue-map-8-station-bar"
        className="pointer-events-auto absolute right-3 bottom-3 z-20 flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#CBE0D7] bg-[#FFFDF8]/95 px-2.5 py-2 shadow-lg backdrop-blur-sm"
        aria-label="Danh sách 8 trạm di sản Huế"
      >
        {HERITAGE_STATION_REGISTRY.map((st, idx) => {
          const num = String(idx + 1).padStart(2, '0');
          const visual = stationVisualStates[st.stationId];
          const isSelected = selectedId === st.stationId;
          const isCompleted = visual === 'COMPLETED';
          return (
            <button
              key={st.stationId}
              type="button"
              data-testid={`hue-station-pill-${num}`}
              onClick={() => onSelectStation(st.stationId)}
              title={`Trạm ${num}`}
              className={`inline-flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center gap-1 rounded-xl border px-2 text-xs font-black transition ${
                isSelected
                  ? 'border-[#164E3F] bg-[#164E3F] text-[#FFFDF5] shadow-sm'
                  : isCompleted
                    ? 'border-[#1F7A5A] bg-[#E5F6EE] text-[#14533C] hover:bg-[#D2EFE1]'
                    : 'border-[#D5C39E] bg-[#FFF8E8] text-[#243A36] hover:bg-[#F5E6C4]'
              }`}
            >
              <span>{num}</span>
              {isCompleted && <CheckCircle2 className="h-3.5 w-3.5 text-[#1F7A5A]" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}