import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Lock,
  MapPin,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { usePassportStore } from '../../stores/passportStore';
import { useSessionStore } from '../../stores/sessionStore';
import { PassportViewer } from '../passport/PassportViewer';
import { createDefaultCharacterDraft } from '../character/config/characterCatalog';
import type { CharacterConfigModel } from '../character/types/character.types';
import {
  CAT_BA_GEO,
  clampMapTransform,
  CON_DAO_GEO,
  HOANG_SA_CENTER,
  HOANG_SA_ISLANDS,
  PHU_QUOC_GEO,
  TRUONG_SA_CENTER,
  TRUONG_SA_ISLANDS,
  VIETNAM_MAINLAND_GEO,
  VIETNAM_MAP_REGIONS,
  type GeoPoint,
  type MapTransformState,
  type VietnamRegionMarker,
} from './vietnamMapData';

/**
 * 16:9 True-Aspect Geographic Projection for Vietnam Heritage Atlas (V12.1 §5).
 *
 * CRITICAL GEOGRAPHIC INTEGRITY:
 * - Uses verified WGS84 coordinates directly from `vietnamMapData.ts` (zero AI-redrawn borders/islands).
 * - Preserves true geographic aspect ratio via cos(16°) meridian scaling so Vietnam is NEVER stretched wide
 *   or squashed vertically inside the 16:9 (1920 x 1080) atlas frame.
 * - Reserves generous East Sea (Biển Đông) space so Hoàng Sa, Trường Sa, Phú Quốc, Côn Đảo & Cát Bà
 *   are completely unobstructed and accurately positioned relative to the mainland.
 */
const ATLAS_W = 1920;
const ATLAS_H = 1080;
const REF_LAT_RAD = (16.0 * Math.PI) / 180;
const COS_REF_LAT = Math.cos(REF_LAT_RAD);

const GEO_SPAN_LAT = 24.3 - 7.3; // 17.0° N span
const MAP_DRAW_H = 976; // Leaves refined atlas frame margin top & bottom
const PX_PER_DEG_LAT = MAP_DRAW_H / GEO_SPAN_LAT;
const PX_PER_DEG_LON = PX_PER_DEG_LAT * COS_REF_LAT;

// Center mainland + archipelagos (lon ~102.0..116.2) cleanly in the middle-right of the 16:9 atlas
const ORIGIN_LON = 101.8;
const ORIGIN_LAT = 24.15;
const ATLAS_OFFSET_X = 635;
const ATLAS_OFFSET_Y = 52;

function projectAtlas16x9(pt: GeoPoint): { x: number; y: number } {
  return {
    x: Number((ATLAS_OFFSET_X + (pt.lon - ORIGIN_LON) * PX_PER_DEG_LON).toFixed(2)),
    y: Number((ATLAS_OFFSET_Y + (ORIGIN_LAT - pt.lat) * PX_PER_DEG_LAT).toFixed(2)),
  };
}

function buildSmoothClosedSvgPath(points: readonly GeoPoint[]): string {
  const pts = points.map(projectAtlas16x9);
  if (pts.length < 3) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % pts.length];
    const mx = ((p0.x + p1.x) * 0.5).toFixed(2);
    const my = ((p0.y + p1.y) * 0.5).toFixed(2);
    if (i === 0) {
      const prev = pts[pts.length - 1];
      const smx = ((prev.x + p0.x) * 0.5).toFixed(2);
      const smy = ((prev.y + p0.y) * 0.5).toFixed(2);
      d = `M ${smx} ${smy} Q ${p0.x} ${p0.y} ${mx} ${my}`;
    } else {
      d += ` Q ${p0.x} ${p0.y} ${mx} ${my}`;
    }
  }
  return `${d} Z`;
}

function buildOpenSvgPath(points: readonly GeoPoint[]): string {
  const pts = points.map(projectAtlas16x9);
  if (pts.length < 2) return '';
  return pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
}

/** Major authentic river courses for cartographic depth */
const RED_RIVER_GEO: readonly GeoPoint[] = [
  { lon: 103.95, lat: 22.48 },
  { lon: 104.88, lat: 21.72 },
  { lon: 105.84, lat: 21.03 },
  { lon: 106.56, lat: 20.28 },
];

const MEKONG_RIVER_GEO: readonly GeoPoint[] = [
  { lon: 105.12, lat: 10.95 },
  { lon: 105.68, lat: 10.48 },
  { lon: 106.28, lat: 10.18 },
  { lon: 106.7, lat: 9.95 },
];

const PERFUME_RIVER_GEO: readonly GeoPoint[] = [
  { lon: 107.28, lat: 16.36 },
  { lon: 107.56, lat: 16.46 },
  { lon: 107.65, lat: 16.54 },
];

/** Selective 6 regional heritage anchors so the map stays clean & uncluttered (§5) */
const DISPLAYED_REGION_IDS = [
  'region-hue',
  'region-hanoi',
  'region-halong',
  'region-danang',
  'region-khanhhoa',
  'region-hcm',
] as const;

/** Authentic vector regional heritage illustrations placed cleanly beside geographic anchors */
function RegionalHeritageMiniature({
  regionId,
  x,
  y,
}: {
  regionId: string;
  x: number;
  y: number;
}) {
  switch (regionId) {
    case 'region-hanoi':
      // Khuê Văn Các / Văn Miếu miniature (offset left of Hà Nội)
      return (
        <g transform={`translate(${x - 66}, ${y - 24})`} aria-hidden="true">
          <ellipse cx="0" cy="24" rx="22" ry="6" fill="#2A5847" opacity="0.22" />
          <rect x="-14" y="6" width="28" height="16" rx="2" fill="#E8C99B" stroke="#6E3B20" strokeWidth="1.4" />
          <rect x="-10" y="-8" width="20" height="14" fill="#A62B24" stroke="#5A1C16" strokeWidth="1.3" />
          <circle cx="0" cy="-1" r="4.5" fill="#FDE68A" stroke="#5A1C16" strokeWidth="1.2" />
          <path d="M-18 -7 Q0 -20 18 -7 Z" fill="#C4462A" stroke="#5A1C16" strokeWidth="1.4" />
          <path d="M-14 -13 Q0 -24 14 -13 Z" fill="#D45735" stroke="#5A1C16" strokeWidth="1.3" />
        </g>
      );
    case 'region-halong':
      // Vịnh Hạ Long limestone islets & traditional junk sail (offset right into gulf)
      return (
        <g transform={`translate(${x + 56}, ${y - 6})`} aria-hidden="true">
          <ellipse cx="0" cy="18" rx="26" ry="6" fill="#186E82" opacity="0.22" />
          <path d="M-20 15 Q-14 -8 -7 2 Q-2 -14 6 6 Q13 -4 18 15 Z" fill="#3B7D65" stroke="#1E4B3B" strokeWidth="1.3" />
          <path d="M-10 15 Q-4 -2 2 15 Z" fill="#529B7E" opacity="0.7" />
          <path d="M8 18 L24 18 L21 22 L11 22 Z" fill="#8C5327" stroke="#452510" strokeWidth="1" />
          <path d="M16 5 L23 16 L15 16 Z" fill="#FFF4D4" stroke="#8C5327" strokeWidth="1" />
        </g>
      );
    case 'region-hue':
      // Ngọ Môn · Lầu Ngũ Phụng golden imperial emblem (offset right-above Huế)
      return (
        <g transform={`translate(${x + 58}, ${y - 26})`} aria-hidden="true">
          <ellipse cx="0" cy="24" rx="30" ry="7" fill="#8E4E18" opacity="0.24" />
          <rect x="-24" y="8" width="48" height="14" rx="2" fill="#8A7E70" stroke="#4A4035" strokeWidth="1.4" />
          <rect x="-5" y="12" width="10" height="10" rx="4" fill="#D99B26" stroke="#52350B" strokeWidth="1.1" />
          <rect x="-17" y="13" width="6" height="9" rx="2.5" fill="#3A2920" />
          <rect x="11" y="13" width="6" height="9" rx="2.5" fill="#3A2920" />
          <rect x="-18" y="-2" width="36" height="10" fill="#9C2824" stroke="#521614" strokeWidth="1.2" />
          <path d="M-28 0 Q-16 -7 -10 -7 L10 -7 Q16 -7 28 0 Z" fill="#21785E" stroke="#144939" strokeWidth="1.2" />
          <path d="M-20 -6 Q0 -20 20 -6 Z" fill="#F2B830" stroke="#7A490D" strokeWidth="1.4" />
        </g>
      );
    case 'region-danang':
      // Chùa Cầu Hội An covered bridge miniature
      return (
        <g transform={`translate(${x + 58}, ${y + 12})`} aria-hidden="true">
          <ellipse cx="0" cy="16" rx="22" ry="5" fill="#1E6B7B" opacity="0.22" />
          <path d="M-18 14 Q0 6 18 14 L18 18 L-18 18 Z" fill="#B58B61" stroke="#593B1E" strokeWidth="1.2" />
          <rect x="-14" y="1" width="28" height="10" fill="#A63228" stroke="#571A14" strokeWidth="1.2" />
          <path d="M-20 2 Q0 -11 20 2 Z" fill="#C95932" stroke="#5A2210" strokeWidth="1.3" />
        </g>
      );
    case 'region-khanhhoa':
      // Tháp Bà Ponagar terracotta Cham tower miniature
      return (
        <g transform={`translate(${x + 54}, ${y - 4})`} aria-hidden="true">
          <ellipse cx="0" cy="22" rx="18" ry="5" fill="#245848" opacity="0.22" />
          <rect x="-11" y="4" width="22" height="17" rx="1.5" fill="#B85633" stroke="#612814" strokeWidth="1.3" />
          <rect x="-8" y="-5" width="16" height="10" rx="1" fill="#C7623C" stroke="#612814" strokeWidth="1.2" />
          <polygon points="0,-16 -6,-5 6,-5" fill="#D17047" stroke="#612814" strokeWidth="1.2" />
          <rect x="-3.5" y="11" width="7" height="10" rx="2.5" fill="#4A1F12" />
        </g>
      );
    case 'region-hcm':
      // Bến Nhà Rồng historic riverfront pavilion miniature
      return (
        <g transform={`translate(${x + 62}, ${y + 6})`} aria-hidden="true">
          <ellipse cx="0" cy="20" rx="24" ry="5.5" fill="#235746" opacity="0.22" />
          <rect x="-18" y="2" width="36" height="16" rx="2" fill="#F2D49B" stroke="#7A4F1E" strokeWidth="1.3" />
          <path d="M-22 3 L0 -8 L22 3 Z" fill="#B9402C" stroke="#5E1D13" strokeWidth="1.3" />
          <rect x="-12" y="8" width="5" height="7" rx="2" fill="#5E3A1A" />
          <rect x="-2.5" y="8" width="5" height="7" rx="2" fill="#5E3A1A" />
          <rect x="7" y="8" width="5" height="7" rx="2" fill="#5E3A1A" />
        </g>
      );
    default:
      return null;
  }
}

/**
 * Vietnam Heritage Atlas (V12.1 Remaster — §5):
 * - True 16:9 cartographic frame (1920 x 1080 SVG) with infinite sharpness at all zoom levels & resolutions.
 * - Strict separation between Geographic Geometry Layer (verified WGS84 coordinates, zero AI border redraw)
 *   and Heritage Illustration Layer (authentic regional heritage emblems).
 * - Preserves true S-shape proportions, Hoàng Sa, Trường Sa, Phú Quốc, Côn Đảo & Cát Bà.
 */
export function VietnamMapScene() {
  const navigate = useNavigate();
  const userId = useSessionStore((s) => s.userId);
  const displayName = useSessionStore((s) => s.displayName);
  const passport = usePassportStore();

  const [selectedRegion, setSelectedRegion] = useState<VietnamRegionMarker | null>(null);
  const [passportOpen, setPassportOpen] = useState(false);
  const [transform, setTransform] = useState<MapTransformState>({
    scale: 1,
    translateX: 0,
    translateY: 0,
  });

  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const displayedRegions = useMemo(
    () =>
      VIETNAM_MAP_REGIONS.filter((r) =>
        (DISPLAYED_REGION_IDS as readonly string[]).includes(r.id),
      ),
    [],
  );

  // Precompute verified geographic paths once (zero runtime overhead)
  const geoPaths = useMemo(() => {
    return {
      mainland: buildSmoothClosedSvgPath(VIETNAM_MAINLAND_GEO),
      phuQuoc: buildSmoothClosedSvgPath(PHU_QUOC_GEO),
      conDao: buildSmoothClosedSvgPath(CON_DAO_GEO),
      catBa: buildSmoothClosedSvgPath(CAT_BA_GEO),
      redRiver: buildOpenSvgPath(RED_RIVER_GEO),
      mekongRiver: buildOpenSvgPath(MEKONG_RIVER_GEO),
      perfumeRiver: buildOpenSvgPath(PERFUME_RIVER_GEO),
      hoangSaCenter: projectAtlas16x9(HOANG_SA_CENTER),
      truongSaCenter: projectAtlas16x9(TRUONG_SA_CENTER),
      phuQuocCenter: projectAtlas16x9({ lon: 103.95, lat: 10.22 }),
      conDaoCenter: projectAtlas16x9({ lon: 106.6, lat: 8.69 }),
      catBaCenter: projectAtlas16x9({ lon: 107.02, lat: 20.78 }),
      hoangSaIslands: HOANG_SA_ISLANDS.map((isl) => ({
        ...isl,
        pt: projectAtlas16x9(isl.geo),
      })),
      truongSaIslands: TRUONG_SA_ISLANDS.map((isl) => ({
        ...isl,
        pt: projectAtlas16x9(isl.geo),
      })),
    };
  }, []);

  const handleZoom = useCallback((delta: number) => {
    setTransform((prev) =>
      clampMapTransform(
        { ...prev, scale: Number((prev.scale + delta).toFixed(2)) },
        0.92,
        2.4,
        380,
      ),
    );
  }, []);

  const handleReset = useCallback(() => {
    setTransform({ scale: 1, translateX: 0, translateY: 0 });
  }, []);

  const handleFocusHue = useCallback(() => {
    const hueRegion = VIETNAM_MAP_REGIONS.find((r) => r.id === 'region-hue');
    if (hueRegion) {
      setSelectedRegion(hueRegion);
    }
    setTransform({ scale: 1.48, translateX: -65, translateY: 35 });
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: transform.translateX,
      origY: transform.translateY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setTransform((prev) =>
      clampMapTransform(
        {
          ...prev,
          translateX: dragRef.current.origX + dx,
          translateY: dragRef.current.origY + dy,
        },
        0.92,
        2.4,
        380,
      ),
    );
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const step = e.deltaY < 0 ? 0.16 : -0.16;
    handleZoom(step);
  };

  const handleSelectRegion = (region: VietnamRegionMarker) => {
    setSelectedRegion(region);
  };

  const handleEnterHue = () => {
    navigate(ROUTES.STUDENT_MAP_HUE);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedRegion(null);
        setPassportOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const passportCharacter: CharacterConfigModel = createDefaultCharacterDraft(
    userId,
    passport.explorerDisplayName || displayName || 'Nhà khám phá',
  );

  return (
    <div
      data-testid="vietnam-map-scene"
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#BCE5F2] via-[#D4EFF6] to-[#E6F4EC] text-[#1F4237]"
    >
      {/* Top Floating Compact Navigation Header */}
      <header className="relative z-30 flex flex-wrap items-center justify-between gap-2 px-4 pt-3 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(ROUTES.STUDENT_SCHOOL)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#BBDAD0] bg-[#FFF9EB] px-3.5 py-2 text-xs font-extrabold text-[#254037] shadow-xs transition hover:bg-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trở lại trường</span>
          </button>

          <div className="hidden items-center gap-2 rounded-xl border border-[#BBDAD0] bg-[#FFF9EB] px-3.5 py-2 shadow-xs sm:inline-flex">
            <Compass className="h-4 w-4 text-[#2E735F]" aria-hidden="true" />
            <span className="font-display text-xs font-black tracking-wide text-[#1F4237]">
              Bản đồ Du lịch Di sản Việt Nam
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="vietnam-open-passport-btn"
            onClick={() => setPassportOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#357D68]/35 bg-[#FFF9EB] px-3.5 py-2 text-xs font-extrabold text-[#255C4C] shadow-xs transition hover:bg-[#D9EFE5]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#357D68]" aria-hidden="true" />
            <span>Hộ chiếu ({passport.summary.earnedStampsCount}/8)</span>
          </button>

          <button
            type="button"
            data-testid="vietnam-quick-hue-btn"
            onClick={handleEnterHue}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#2B6E5B] px-3.5 py-2 text-xs font-extrabold text-[#FFF8E8] shadow-xs transition hover:bg-[#1F5646]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#F4C76A]" aria-hidden="true" />
            <span>Khám phá Huế</span>
          </button>
        </div>
      </header>

      {/* Main Full-Viewport 16:9 Illustrated Heritage Atlas */}
      <main
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        className="relative flex flex-1 cursor-grab items-center justify-center overflow-hidden px-3 py-2 active:cursor-grabbing"
      >
        {/* Exact 16:9 Heritage Atlas Container — Zero Territorial Distortion */}
        <div
          className="relative flex items-center justify-center transition-transform duration-150 ease-out will-change-transform"
          style={{
            transform: `translate3d(${transform.translateX}px, ${transform.translateY}px, 0) scale(${transform.scale})`,
          }}
        >
          <div className="relative aspect-[16/9] w-[min(96vw,calc((100dvh-86px)*16/9))] max-w-[1720px] overflow-hidden rounded-[24px] border-[4px] border-[#FFF8E8] bg-[#B4E0EE] shadow-[0_22px_56px_rgba(22,60,52,0.22)]">
            <svg
              viewBox={`0 0 ${ATLAS_W} ${ATLAS_H}`}
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label="Bản đồ địa lý và di sản Việt Nam tỷ lệ 16:9 với hình dáng chữ S chuẩn xác, Phú Quốc, Côn Đảo, Cát Bà, Quần đảo Hoàng Sa và Quần đảo Trường Sa"
              className="h-full w-full select-none"
            >
              <defs>
                {/* Sunlit East Sea ocean gradient */}
                <linearGradient id="vn-ocean-bg" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#CBEAF5" />
                  <stop offset="48%" stopColor="#A9DBEE" />
                  <stop offset="100%" stopColor="#89CBE2" />
                </linearGradient>

                {/* Warm parchment halo around western border & atlas vignette */}
                <radialGradient id="vn-sun-glow" cx="62%" cy="38%" r="58%">
                  <stop offset="0%" stopColor="#FFFBE8" stopOpacity="0.45" />
                  <stop offset="55%" stopColor="#D6F0F7" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#5AA6C2" stopOpacity="0.16" />
                </radialGradient>

                {/* Hand-painted mainland lush heritage terrain gradient */}
                <linearGradient id="vn-land-fill" x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#77B874" />
                  <stop offset="42%" stopColor="#8CC77E" />
                  <stop offset="72%" stopColor="#7CB974" />
                  <stop offset="100%" stopColor="#65A96A" />
                </linearGradient>

                {/* Coastal sandy shoal glow */}
                <filter id="vn-land-shadow" x="-12%" y="-12%" width="124%" height="124%">
                  <feDropShadow dx="5" dy="8" stdDeviation="7" floodColor="#1E5D70" floodOpacity="0.24" />
                </filter>

                {/* Soft highland terrain tint */}
                <linearGradient id="vn-highland-wash" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#4F915B" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#3B794B" stopOpacity="0.12" />
                </linearGradient>
              </defs>

              {/* LAYER 1: OCEAN, GRATICULE & ATLAS FRAME */}
              <g data-layer="atlas-ocean">
                <rect x="0" y="0" width={ATLAS_W} height={ATLAS_H} fill="url(#vn-ocean-bg)" />
                <rect x="0" y="0" width={ATLAS_W} height={ATLAS_H} fill="url(#vn-sun-glow)" />

                {/* Subtle Cartographic Latitude & Longitude Graticule */}
                <g stroke="#2B748A" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="6 8">
                  {[22, 20, 18, 16, 14, 12, 10, 8].map((lat) => {
                    const py = projectAtlas16x9({ lon: 108, lat }).y;
                    return <line key={`lat-${lat}`} x1="28" y1={py} x2={ATLAS_W - 28} y2={py} />;
                  })}
                  {[102, 104, 106, 108, 110, 112, 114, 116].map((lon) => {
                    const px = projectAtlas16x9({ lon, lat: 16 }).x;
                    return <line key={`lon-${lon}`} x1={px} y1="28" x2={px} y2={ATLAS_H - 28} />;
                  })}
                </g>

                {/* Delicate hand-drawn East Sea wave arcs */}
                <g stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="2" fill="none" strokeLinecap="round">
                  <path d="M1220 260 Q1246 250 1272 260 Q1298 270 1324 260" />
                  <path d="M1480 410 Q1508 400 1536 410 Q1564 420 1592 410" />
                  <path d="M1240 665 Q1268 655 1296 665 Q1324 675 1352 665" />
                  <path d="M1590 740 Q1616 730 1642 740 Q1668 750 1694 740" />
                  <path d="M510 815 Q536 805 562 815 Q588 825 614 815" />
                </g>

                {/* East Sea Cartographic Label */}
                <text
                  x="1335"
                  y="602"
                  fill="#1E6278"
                  fillOpacity="0.42"
                  fontSize="34"
                  fontWeight="800"
                  letterSpacing="12"
                  style={{ fontFamily: "'Lora', Georgia, serif", fontStyle: 'italic' }}
                >
                  BIỂN ĐÔNG
                </text>

                {/* Decorative Double-Rule Travel Atlas Border */}
                <rect
                  x="18"
                  y="18"
                  width={ATLAS_W - 36}
                  height={ATLAS_H - 36}
                  rx="16"
                  fill="none"
                  stroke="#E8D7B2"
                  strokeWidth="3"
                />
                <rect
                  x="26"
                  y="26"
                  width={ATLAS_W - 52}
                  height={ATLAS_H - 52}
                  rx="12"
                  fill="none"
                  stroke="#2B6B5A"
                  strokeOpacity="0.28"
                  strokeWidth="1.2"
                />
              </g>

              {/* LAYER 2: VERIFIED GEOGRAPHIC GEOMETRY (Mainland + All Verified Islands/Archipelagos) */}
              <g data-layer="geographic-base">
                {/* Soft shallow coastal turquoise ring around mainland */}
                <path
                  d={geoPaths.mainland}
                  fill="none"
                  stroke="#EAF8FA"
                  strokeOpacity="0.7"
                  strokeWidth="18"
                  strokeLinejoin="round"
                />

                {/* Verified S-shaped Vietnam Mainland */}
                <path
                  d={geoPaths.mainland}
                  fill="url(#vn-land-fill)"
                  stroke="#2D5F49"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                  filter="url(#vn-land-shadow)"
                />

                {/* Subtle Painterly Mountain Relief (Hoàng Liên Sơn & Trường Sơn Ranges) */}
                <g fill="none" stroke="#366E4C" strokeOpacity="0.34" strokeWidth="2.2" strokeLinecap="round">
                  {/* Hoàng Liên Sơn */}
                  <path d="M724 148 L740 132 L756 148 M758 164 L774 148 L790 164 M792 178 L806 164 L820 178" />
                  {/* Trường Sơn Bắc & Trung */}
                  <path d="M846 392 L858 378 L870 392 M890 442 L903 428 L916 442 M956 544 L970 528 L984 544 M974 606 L988 590 L1002 606 M982 672 L996 656 L1010 672" />
                </g>

                {/* Major Rivers (Sông Hồng, Sông Hương, Sông Mê Kông) */}
                <g fill="none" stroke="#4FA9C6" strokeLinecap="round" strokeLinejoin="round">
                  <path d={geoPaths.redRiver} strokeWidth="3.6" opacity="0.72" />
                  <path d={geoPaths.perfumeRiver} strokeWidth="3.2" opacity="0.82" />
                  <path d={geoPaths.mekongRiver} strokeWidth="4.2" opacity="0.76" />
                </g>

                {/* Verified Coastal Islands: Cát Bà, Phú Quốc, Côn Đảo */}
                <g filter="url(#vn-land-shadow)">
                  <path d={geoPaths.catBa} fill="#7EC079" stroke="#2D5F49" strokeWidth="1.8" />
                  <path d={geoPaths.phuQuoc} fill="#77B874" stroke="#2D5F49" strokeWidth="2.0" />
                  <path d={geoPaths.conDao} fill="#77B874" stroke="#2D5F49" strokeWidth="1.8" />
                </g>

                {/* Verified Archipelago 1: Quần đảo Hoàng Sa (Việt Nam) */}
                <g data-archipelago="hoang-sa">
                  <ellipse
                    cx={geoPaths.hoangSaCenter.x}
                    cy={geoPaths.hoangSaCenter.y}
                    rx="76"
                    ry="54"
                    fill="#D7F3F8"
                    fillOpacity="0.46"
                    stroke="#2B748A"
                    strokeOpacity="0.42"
                    strokeWidth="1.6"
                    strokeDasharray="5 5"
                  />
                  {geoPaths.hoangSaIslands.map((isl) => (
                    <g key={isl.id}>
                      <circle cx={isl.pt.x} cy={isl.pt.y} r={isl.radius + 3.2} fill="#EAF8FA" opacity="0.82" />
                      <circle
                        cx={isl.pt.x}
                        cy={isl.pt.y}
                        r={isl.radius}
                        fill="#6EB270"
                        stroke="#255843"
                        strokeWidth="1.3"
                      />
                    </g>
                  ))}
                  <g transform={`translate(${geoPaths.hoangSaCenter.x}, ${geoPaths.hoangSaCenter.y + 72})`}>
                    <rect x="-106" y="-15" width="212" height="36" rx="9" fill="#FFF9EB" fillOpacity="0.94" stroke="#C9B487" strokeWidth="1.4" />
                    <text x="0" y="0" textAnchor="middle" fill="#184C5C" fontSize="13.5" fontWeight="800">
                      Quần đảo Hoàng Sa
                    </text>
                    <text x="0" y="15" textAnchor="middle" fill="#3B6E7C" fontSize="11" fontWeight="700">
                      (Việt Nam)
                    </text>
                  </g>
                </g>

                {/* Verified Archipelago 2: Quần đảo Trường Sa (Việt Nam) */}
                <g data-archipelago="truong-sa">
                  <ellipse
                    cx={geoPaths.truongSaCenter.x}
                    cy={geoPaths.truongSaCenter.y}
                    rx="145"
                    ry="118"
                    fill="#D7F3F8"
                    fillOpacity="0.42"
                    stroke="#2B748A"
                    strokeOpacity="0.42"
                    strokeWidth="1.6"
                    strokeDasharray="5 5"
                  />
                  {geoPaths.truongSaIslands.map((isl) => (
                    <g key={isl.id}>
                      <circle cx={isl.pt.x} cy={isl.pt.y} r={isl.radius + 3} fill="#EAF8FA" opacity="0.82" />
                      <circle
                        cx={isl.pt.x}
                        cy={isl.pt.y}
                        r={isl.radius}
                        fill="#6EB270"
                        stroke="#255843"
                        strokeWidth="1.3"
                      />
                    </g>
                  ))}
                  <g transform={`translate(${geoPaths.truongSaCenter.x}, ${geoPaths.truongSaCenter.y + 132})`}>
                    <rect x="-108" y="-15" width="216" height="36" rx="9" fill="#FFF9EB" fillOpacity="0.94" stroke="#C9B487" strokeWidth="1.4" />
                    <text x="0" y="0" textAnchor="middle" fill="#184C5C" fontSize="13.5" fontWeight="800">
                      Quần đảo Trường Sa
                    </text>
                    <text x="0" y="15" textAnchor="middle" fill="#3B6E7C" fontSize="11" fontWeight="700">
                      (Việt Nam)
                    </text>
                  </g>
                </g>

                {/* Verified Island Labels: Phú Quốc, Côn Đảo, Cát Bà */}
                <g transform={`translate(${geoPaths.phuQuocCenter.x - 58}, ${geoPaths.phuQuocCenter.y + 14})`}>
                  <rect x="-46" y="-12" width="92" height="22" rx="6" fill="#FFF9EB" fillOpacity="0.92" stroke="#C9B487" strokeWidth="1.1" />
                  <text x="0" y="3" textAnchor="middle" fill="#1B4D5C" fontSize="12" fontWeight="800">
                    Phú Quốc
                  </text>
                </g>
                <g transform={`translate(${geoPaths.conDaoCenter.x + 64}, ${geoPaths.conDaoCenter.y + 8})`}>
                  <rect x="-42" y="-12" width="84" height="22" rx="6" fill="#FFF9EB" fillOpacity="0.92" stroke="#C9B487" strokeWidth="1.1" />
                  <text x="0" y="3" textAnchor="middle" fill="#1B4D5C" fontSize="12" fontWeight="800">
                    Côn Đảo
                  </text>
                </g>
                <g transform={`translate(${geoPaths.catBaCenter.x + 56}, ${geoPaths.catBaCenter.y + 4})`}>
                  <rect x="-34" y="-11" width="68" height="20" rx="6" fill="#FFF9EB" fillOpacity="0.9" stroke="#C9B487" strokeWidth="1" />
                  <text x="0" y="3" textAnchor="middle" fill="#1B4D5C" fontSize="11" fontWeight="700">
                    Cát Bà
                  </text>
                </g>
              </g>

              {/* LAYER 3: SEPARATED HERITAGE ILLUSTRATION LAYER (Authentic Regional Landmarks) */}
              <g data-layer="heritage-illustrations">
                {displayedRegions.map((region) => {
                  const pt = projectAtlas16x9(region.geo);
                  return (
                    <RegionalHeritageMiniature
                      key={`art-${region.id}`}
                      regionId={region.id}
                      x={pt.x}
                      y={pt.y}
                    />
                  );
                })}

                {/* Elegant Heritage Travel Atlas Cartouche (Left Margin of 16:9 Canvas) */}
                <g transform="translate(82, 118)" aria-hidden="true">
                  <rect
                    x="0"
                    y="0"
                    width="390"
                    height="208"
                    rx="20"
                    fill="#FFFBF0"
                    fillOpacity="0.94"
                    stroke="#D6BE8E"
                    strokeWidth="2.4"
                  />
                  <rect
                    x="10"
                    y="10"
                    width="370"
                    height="188"
                    rx="14"
                    fill="none"
                    stroke="#357D68"
                    strokeOpacity="0.28"
                    strokeWidth="1.2"
                  />
                  <text x="32" y="48" fill="#B45309" fontSize="13" fontWeight="800" letterSpacing="2">
                    TẬP BẢN ĐỒ HÀNH TRÌNH
                  </text>
                  <text
                    x="32"
                    y="86"
                    fill="#1C4236"
                    fontSize="30"
                    fontWeight="900"
                    style={{ fontFamily: "'Lora', Georgia, serif" }}
                  >
                    Dấu Chân Di Sản
                  </text>
                  <line x1="32" y1="104" x2="180" y2="104" stroke="#E5A93B" strokeWidth="2.5" strokeLinecap="round" />
                  <text x="32" y="134" fill="#3B5B51" fontSize="14.5" fontWeight="600">
                    Chọn Thành phố Huế trên bản đồ để khởi
                  </text>
                  <text x="32" y="156" fill="#3B5B51" fontSize="14.5" fontWeight="600">
                    hành chặng khám phá 8 trạm di sản cố đô.
                  </text>
                  <text x="32" y="182" fill="#2A6D5A" fontSize="12.5" fontWeight="800">
                    Tỷ lệ chuẩn địa lý · Hoàng Sa · Trường Sa (Việt Nam)
                  </text>
                </g>

                {/* Hand-Crafted Cartographic Compass Rose (Lower-Left Margin) */}
                <g transform="translate(172, 858)" aria-hidden="true">
                  <circle cx="0" cy="0" r="64" fill="#FFFBF0" fillOpacity="0.92" stroke="#CEB684" strokeWidth="2.2" />
                  <circle cx="0" cy="0" r="54" fill="none" stroke="#357D68" strokeOpacity="0.35" strokeWidth="1.2" />
                  <polygon points="0,-46 10,-10 0,-16 -10,-10" fill="#B83B28" />
                  <polygon points="0,46 10,10 0,16 -10,10" fill="#2B6B5A" />
                  <polygon points="46,0 10,10 16,0 10,-10" fill="#2B6B5A" />
                  <polygon points="-46,0 -10,10 -16,0 -10,-10" fill="#D59B38" />
                  <circle cx="0" cy="0" r="6" fill="#FFFBF0" stroke="#2B6B5A" strokeWidth="2" />
                  <text x="0" y="-50" textAnchor="middle" fill="#9C2824" fontSize="13" fontWeight="900">
                    B
                  </text>
                  <text x="0" y="61" textAnchor="middle" fill="#2B6B5A" fontSize="11" fontWeight="800">
                    N
                  </text>
                  <text x="56" y="4" textAnchor="middle" fill="#2B6B5A" fontSize="11" fontWeight="800">
                    Đ
                  </text>
                  <text x="-56" y="4" textAnchor="middle" fill="#2B6B5A" fontSize="11" fontWeight="800">
                    T
                  </text>
                </g>
              </g>
            </svg>

            {/* Interactive Locality Markers (Pinned in Exact Normalized % Matching SVG 1920x1080 Projection) */}
            {displayedRegions.map((region) => {
              const pt = projectAtlas16x9(region.geo);
              const leftPct = (pt.x / ATLAS_W) * 100;
              const topPct = (pt.y / ATLAS_H) * 100;
              const isHue = region.status === 'UNLOCKED';
              const isSelected = selectedRegion?.id === region.id;

              return (
                <button
                  key={region.id}
                  type="button"
                  data-testid={`vietnam-region-${region.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectRegion(region);
                  }}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
                  aria-label={`${region.name} — ${isHue ? 'Đang mở khóa' : 'Mở khóa ở chặng tiếp theo'}`}
                >
                  {isHue ? (
                    <div className="relative flex flex-col items-center">
                      <span
                        aria-hidden="true"
                        className="absolute -inset-2 animate-ping rounded-full bg-[#F4C76A]/65"
                        style={{ animationDuration: '2.4s' }}
                      />
                      <span
                        className={`relative flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#FFF8E8] bg-gradient-to-br from-[#F58220] to-[#D95B26] text-white shadow-[0_6px_16px_rgba(195,78,24,0.45)] transition group-hover:scale-110 ${
                          isSelected ? 'scale-115 ring-4 ring-[#F4C76A]' : ''
                        }`}
                      >
                        <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <span className="mt-1 whitespace-nowrap rounded-xl border border-[#F4C76A] bg-[#FFF9EB] px-2.5 py-0.5 text-[11px] font-black text-[#1F4237] shadow-md">
                        Thành phố Huế
                      </span>
                    </div>
                  ) : (
                    <div className="relative flex flex-col items-center transition hover:scale-105">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#FFF8E8] bg-[#366B5B] text-[#FFF8E8] shadow-sm transition group-hover:scale-115 ${
                          isSelected ? 'scale-115 bg-[#235747] ring-2 ring-[#F4C76A]' : ''
                        }`}
                      >
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                      <span className="mt-0.5 whitespace-nowrap rounded-md border border-[#D4C5A3] bg-[#FFF9EB]/95 px-1.5 py-0.5 text-[10px] font-extrabold text-[#26493E] shadow-xs">
                        {region.name}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-Left Compact Zoom & Overview Controls */}
        <div
          className="absolute bottom-4 left-4 z-20 flex items-center gap-1 rounded-2xl border border-[#BBDAD0] bg-[#FFF9EB] p-1.5 shadow-md"
          role="group"
          aria-label="Điều khiển thu phóng bản đồ Việt Nam"
        >
          <button
            type="button"
            onClick={() => handleZoom(0.22)}
            aria-label="Phóng to bản đồ"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#254037] hover:bg-[#D9EFE5]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-0.22)}
            aria-label="Thu nhỏ bản đồ"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#254037] hover:bg-[#D9EFE5]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleFocusHue}
            aria-label="Thu phóng vào Thành phố Huế"
            className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-xs font-extrabold text-[#255C4C] hover:bg-[#D9EFE5]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#D95B26]" aria-hidden="true" />
            <span>Huế</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Xem toàn cảnh Việt Nam"
            className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-xs font-extrabold text-[#254037] hover:bg-[#D9EFE5]"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Toàn cảnh</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Đặt lại góc nhìn"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#254037] hover:bg-[#D9EFE5]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* On-Demand Floating Locality Card (Hidden until user clicks a locality!) */}
        {selectedRegion && (
          <aside
            data-testid="vietnam-region-info-card"
            aria-label={`Thông tin ${selectedRegion.name}`}
            className="absolute right-4 bottom-4 z-30 w-[calc(100vw-2rem)] max-w-sm rounded-3xl border-2 border-[#E5B85C] bg-[#FFFBF0] p-4 shadow-[0_18px_42px_rgba(24,58,48,0.24)] sm:right-6 sm:bottom-6"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold text-[#2C6B57]">
                  {selectedRegion.status === 'UNLOCKED' ? 'Chặng đang mở khóa' : 'Chặng mở khóa tiếp theo'}
                </p>
                <h2
                  className="mt-0.5 text-lg font-black text-[#1F4237]"
                  style={{ fontFamily: "'Lora', Georgia, serif" }}
                >
                  {selectedRegion.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRegion(null)}
                aria-label="Đóng thẻ thông tin"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#4B6B60] hover:bg-[#E7F3EE]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#3D5B51]">
              {selectedRegion.subtitle}
            </p>
            <p className="mt-1.5 text-[11px] font-bold text-[#357D68]">
              Biểu tượng: {selectedRegion.landmarkLabel} · {selectedRegion.totalStations} trạm di sản
            </p>

            {selectedRegion.status === 'UNLOCKED' ? (
              <button
                type="button"
                data-testid="vietnam-enter-hue-btn"
                onClick={handleEnterHue}
                className="mt-3.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2D705C] to-[#1F5646] px-4 py-2.5 text-sm font-black text-[#FFF8E8] shadow-md transition hover:brightness-105"
              >
                <span>Khám phá Cố đô Huế</span>
                <ArrowRight className="h-4 w-4 text-[#F4C76A]" aria-hidden="true" />
              </button>
            ) : (
              <div className="mt-3.5 rounded-xl border border-[#DFD4EE] bg-[#F6F2FC] px-3 py-2 text-[11px] font-semibold text-[#554270]">
                Hãy hoàn thành chặng khám phá Thành phố Huế trước khi mở khóa địa phương này nhé!
              </div>
            )}
          </aside>
        )}
      </main>

      {/* Passport Quick Overlay */}
      {passportOpen && (
        <PassportViewer
          mode="overlay"
          character={passportCharacter}
          onClose={() => setPassportOpen(false)}
          onGoToWorldMap={() => setPassportOpen(false)}
        />
      )}
    </div>
  );
}
