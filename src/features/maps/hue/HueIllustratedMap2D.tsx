import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Compass, FastForward, Footprints, School } from 'lucide-react';
const hueBirdseyeAdventureMap = new URL(
  '../../../assets/images/hue_birdseye_map_1796746807795.jpg',
  import.meta.url,
).href;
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
  /** When set, animates the glowing journey path from FPT School Huế to this station */
  travelingToStationId?: string | null;
  onCancelTravel?: () => void;
  onZoomChange: (nextZoom: number) => void;
  onPanChange: (nextPanX: number, nextPanY: number) => void;
  onSelectStation: (stationId: string) => void;
  onSelectStartingPoint: () => void;
}

/**
 * Legacy-compatible helper projecting a station/origin coordinate to % on the 16:9 bird's-eye Hue map.
 */
export function projectHueCoordTo2DPercent(pos: { x: number; z: number }): {
  leftPct: number;
  topPct: number;
} {
  // Check if pos matches a registered station or FPT School Huế
  for (const rec of HUE_STATION_GEO_REGISTRY) {
    const reg = HERITAGE_STATION_REGISTRY.find((s) => s.stationId === rec.stationId);
    if (reg && reg.mapPosition.x === pos.x && reg.mapPosition.z === pos.z) {
      return { leftPct: rec.canvasAnchorPct.xPct, topPct: rec.canvasAnchorPct.yPct };
    }
  }
  if (pos.x === 28 && pos.z === 30) {
    return {
      leftPct: FPT_SCHOOL_HUE_ORIGIN.canvasAnchorPct.xPct,
      topPct: FPT_SCHOOL_HUE_ORIGIN.canvasAnchorPct.yPct,
    };
  }
  const leftPct = Math.max(8, Math.min(92, 50 + pos.x * 1.15));
  const topPct = Math.max(12, Math.min(88, 52 + pos.z * 0.95));
  return { leftPct, topPct };
}

function buildSvgPolylinePoints(points: ReadonlyArray<{ xPct: number; yPct: number }>): string {
  return points.map((p) => `${(p.xPct / 100) * 1600},${(p.yPct / 100) * 900}`).join(' ');
}

function interpolatePolyline(
  points: ReadonlyArray<{ xPct: number; yPct: number }>,
  t: number,
): { xPct: number; yPct: number } {
  if (points.length === 0) return FPT_SCHOOL_HUE_ORIGIN.canvasAnchorPct;
  if (points.length === 1 || t <= 0) return points[0];
  if (t >= 1) return points[points.length - 1];

  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].xPct - points[i].xPct;
    const dy = points[i + 1].yPct - points[i].yPct;
    const d = Math.hypot(dx, dy);
    segLens.push(d);
    total += d;
  }
  let target = t * total;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const localT = segLens[i] > 0 ? target / segLens[i] : 0;
      return {
        xPct: points[i].xPct + (points[i + 1].xPct - points[i].xPct) * localT,
        yPct: points[i].yPct + (points[i + 1].yPct - points[i].yPct) * localT,
      };
    }
    target -= segLens[i];
  }
  return points[points.length - 1];
}

/**
 * Georeferenced Hand-Painted 2D Bird's-Eye View Huế Adventure Map (V6.0 Part A).
 * - Multi-layer 2D cartographic composition:
 *   1. North-up bird's-eye illustrated Huế city canvas (Perfume River, Imperial City moat, Trường Tiền bridge, Tam Giang lagoon, Trường Sơn hills, An Vân Dương campus)
 *   2. Animated ambient Perfume River water shimmer & tiny sampan boats
 *   3. Soft drifting translucent clouds
 *   4. Georeferenced route preview paths from FPT School Huế to selected/traveling station
 *   5. Anti-spoiler numbered station pins (`01`..`08`) + FPT School Huế origin pin with live Chibi explorer
 *   6. Cartographic Compass Rose (North indicator) + Real km Scale Bar
 *   7. Brief panoramic cloud-parting arrival reveal (skippable, bypassed on reducedMotion)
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
  explorerOutfitId = 'uniform_default',
  explorerAccessoryIds = ['acc_backpack'],
  travelingToStationId = null,
  onCancelTravel,
  onZoomChange,
  onPanChange,
  onSelectStation,
  onSelectStartingPoint,
}: HueIllustratedMap2DProps) {
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 });

  // Brief panoramic arrival reveal (focuses FPT School Huế briefly then reveals whole city)
  const [arrivalActive, setArrivalActive] = useState(!reducedMotion);
  const [travelProgress, setTravelProgress] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      setArrivalActive(false);
      return;
    }
    const timer = window.setTimeout(() => setArrivalActive(false), 1250);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  // Animate explorer marker along route polyline during station travel preview
  useEffect(() => {
    if (!travelingToStationId) {
      setTravelProgress(0);
      return;
    }
    if (reducedMotion) {
      setTravelProgress(1);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const duration = 1150;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setTravelProgress(t);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [travelingToStationId, reducedMotion]);

  const activeRouteStationId = travelingToStationId || (selectedId && selectedId !== 'fpt-school-hue' ? selectedId : null);
  const activeGeoRecord = useMemo(
    () => (activeRouteStationId ? getHueGeoRecord(activeRouteStationId) : undefined),
    [activeRouteStationId],
  );

  const explorerTravelPos = useMemo(() => {
    if (travelingToStationId && activeGeoRecord) {
      return interpolatePolyline(activeGeoRecord.routeGeometryPct, travelProgress);
    }
    if (currentStationId) {
      const rec = getHueGeoRecord(currentStationId);
      if (rec) return rec.canvasAnchorPct;
    }
    return FPT_SCHOOL_HUE_ORIGIN.canvasAnchorPct;
  }, [travelingToStationId, activeGeoRecord, travelProgress, currentStationId]);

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
    const nextX = Math.max(-340, Math.min(340, dragRef.current.origPanX + dx));
    const nextY = Math.max(-220, Math.min(220, dragRef.current.origPanY + dy));
    onPanChange(nextX, nextY);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    const nextZoom = Math.max(0.88, Math.min(2.0, Number((zoom + delta).toFixed(2))));
    onZoomChange(nextZoom);
  };

  // Scale bar length scales proportionally with current map zoom (~110px = 2 km at zoom 1.0)
  const scaleBarPx = Math.round(92 * Math.max(0.85, Math.min(1.8, zoom)));

  return (
    <div
      data-testid="hue-illustrated-map-2d"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
      className="relative flex h-full w-full cursor-grab items-center justify-center overflow-hidden bg-gradient-to-b from-[#CBEAF4] via-[#DDF1F4] to-[#E6F2E4] active:cursor-grabbing"
    >
      <style>{`
        @keyframes hue-cloud-drift-a {
          0% { transform: translateX(-8%); }
          50% { transform: translateX(8%); }
          100% { transform: translateX(-8%); }
        }
        @keyframes hue-cloud-drift-b {
          0% { transform: translateX(6%); }
          50% { transform: translateX(-7%); }
          100% { transform: translateX(6%); }
        }
        @keyframes hue-boat-glide {
          0% { transform: translate(0px, 0px); }
          50% { transform: translate(26px, -11px); }
          100% { transform: translate(0px, 0px); }
        }
        @keyframes hue-water-shimmer {
          0%, 100% { opacity: 0.25; }
          50% { opacity: 0.65; }
        }
        @keyframes hue-route-dash {
          to { stroke-dashoffset: -42; }
        }
        .hue-cloud-a { animation: hue-cloud-drift-a 26s ease-in-out infinite; }
        .hue-cloud-b { animation: hue-cloud-drift-b 32s ease-in-out infinite; }
        .hue-boat { animation: hue-boat-glide 16s ease-in-out infinite; }
        .hue-shimmer { animation: hue-water-shimmer 4.2s ease-in-out infinite; }
        .hue-route-flow { animation: hue-route-dash 1.3s linear infinite; }
      `}</style>

      {/* Transformed 16:9 Bird's-Eye Illustrated Huế World Map Canvas */}
      <div
        className="relative aspect-[16/9] w-[min(100vw,172vh)] max-w-[1680px] transition-transform duration-500 ease-out"
        style={{
          transform: arrivalActive
            ? 'translate3d(-110px, -85px, 0) scale(1.28)'
            : `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`,
        }}
      >
        {/* Layer 1: Hand-Painted Georeferenced Bird's-Eye Hue Map Artwork */}
        <img
          src={hueBirdseyeAdventureMap}
          alt="Bản đồ 2D nhìn từ trên cao thành phố Huế với Sông Hương, Hoàng thành Huế, Cầu Trường Tiền, Phá Tam Giang và Tổ hợp Giáo dục FPT Huế"
          draggable={false}
          className="h-full w-full select-none rounded-[26px] border-4 border-[#FFF8E8] object-cover shadow-[0_24px_60px_rgba(25,58,49,0.24)]"
        />

        {/* Layer 2 & 3: Subtle Ambient Perfume River Water Ripples, Boats & Active Georeferenced Route */}
        <svg
          viewBox="0 0 1600 900"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {/* Ambient water shimmer ripples along Perfume River */}
          {!reducedMotion && (
            <g className="hue-shimmer" stroke="#FFFDF6" strokeWidth="2.4" strokeLinecap="round" fill="none">
              <path d="M295 522 Q325 516 355 523" />
              <path d="M510 555 Q545 548 580 556" />
              <path d="M895 438 Q928 430 960 439" />
              <path d="M1075 318 Q1112 311 1146 320" />
            </g>
          )}

          {/* Tiny animated traditional dragon/sampan boat gliding gently along Perfume River */}
          <g className={reducedMotion ? '' : 'hue-boat'}>
            <ellipse cx="942" cy="402" rx="14" ry="4.5" fill="#C97B32" stroke="#3B251B" strokeWidth="1.6" />
            <rect x="936" y="396" width="11" height="5" rx="2" fill="#FFF4D4" stroke="#3B251B" strokeWidth="1.2" />
          </g>

          {/* Faint dotted exploratory network connecting FPT School Huế to the city center */}
          <polyline
            points="1158,650 1000,558 867,491 739,470 560,310"
            fill="none"
            stroke="#FFF8E8"
            strokeWidth="3"
            strokeDasharray="6 8"
            opacity="0.52"
          />

          {/* Highlighted route path from FPT School Huế to selected or traveling station */}
          {activeGeoRecord && (
            <g>
              <polyline
                points={buildSvgPolylinePoints(activeGeoRecord.routeGeometryPct)}
                fill="none"
                stroke="#FFF8E8"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.88"
              />
              <polyline
                points={buildSvgPolylinePoints(activeGeoRecord.routeGeometryPct)}
                fill="none"
                stroke="#F58220"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="12 9"
                className={reducedMotion ? '' : 'hue-route-flow'}
              />
            </g>
          )}
        </svg>

        {/* Layer 4: Subtle Ambient Drifting Morning Clouds */}
        {!reducedMotion && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px]" aria-hidden="true">
            <div
              className="hue-cloud-a absolute top-[6%] left-[12%] h-16 w-48 rounded-full opacity-50"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(255,253,246,0.92) 0%, rgba(255,253,246,0) 72%)',
              }}
            />
            <div
              className="hue-cloud-b absolute top-[18%] right-[14%] h-14 w-44 rounded-full opacity-45"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(255,253,246,0.9) 0%, rgba(255,253,246,0) 72%)',
              }}
            />
          </div>
        )}

        {/* Layer 5: Geographic Landmark Watermark Tag (Sông Hương) */}
        <div
          aria-hidden="true"
          style={{ left: '50.5%', top: '46.2%' }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 -rotate-18"
        >
          <span className="rounded-full bg-[#1C6B7C]/72 px-2.5 py-0.5 text-[10px] font-extrabold tracking-widest text-[#FFF8E8] uppercase shadow-xs">
            Sông Hương
          </span>
        </div>

        {/* Layer 6: FPT School Huế Starting Origin Pin (SE An Vân Dương Campus) */}
        <button
          type="button"
          data-testid="hue-pin-fpt-school-hue"
          onClick={(e) => {
            e.stopPropagation();
            onSelectStartingPoint();
          }}
          style={{
            left: `${FPT_SCHOOL_HUE_ORIGIN.canvasAnchorPct.xPct}%`,
            top: `${FPT_SCHOOL_HUE_ORIGIN.canvasAnchorPct.yPct}%`,
          }}
          className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
          aria-label="FPT School Huế — Điểm xuất phát hành trình"
        >
          <div className="relative flex flex-col items-center">
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-2xl border-3 border-[#FFF8E8] bg-gradient-to-br from-[#F58220] to-[#D95E0F] text-white shadow-[0_8px_20px_rgba(195,86,12,0.45)] transition group-hover:scale-110 ${
                selectedId === 'fpt-school-hue' ? 'scale-115 ring-4 ring-[#F4C76A]' : ''
              }`}
            >
              <School className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="mt-1 whitespace-nowrap rounded-xl border border-[#F58220]/40 bg-[#FFF8E8]/96 px-2.5 py-0.5 text-[11px] font-black text-[#8F3F08] shadow-md">
              FPT School Huế
            </span>
          </div>
        </button>

        {/* Layer 7: 8 Anti-Spoiler Georeferenced Numbered Heritage Pins ("01".."08") */}
        {HUE_STATION_GEO_REGISTRY.map((geo) => {
          const state = stationVisualStates[geo.stationId] ?? 'AVAILABLE';
          const isSelected = selectedId === geo.stationId;
          const isCompleted = state === 'COMPLETED';
          const isInProgress = state === 'IN_PROGRESS';

          const pinBg = isCompleted
            ? 'bg-gradient-to-br from-[#D48A1E] to-[#B0640E] border-[#FFF3C9] text-[#FFFDF5]'
            : isInProgress
              ? 'bg-gradient-to-br from-[#E9996F] to-[#C8663B] border-[#FFF8E8] text-white'
              : 'bg-gradient-to-br from-[#357D68] to-[#235948] border-[#FFF8E8] text-[#FFF8E8]';

          return (
            <button
              key={geo.stationId}
              type="button"
              data-testid={`hue-pin-${geo.stationId}`}
              data-station-number={geo.stationNumber}
              data-visual-state={state}
              onClick={(e) => {
                e.stopPropagation();
                onSelectStation(geo.stationId);
              }}
              style={{
                left: `${geo.canvasAnchorPct.xPct}%`,
                top: `${geo.canvasAnchorPct.yPct}%`,
              }}
              aria-label={`Trạm khám phá ${geo.stationNumber}`}
              className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
            >
              <div className="relative flex flex-col items-center">
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute -inset-2 animate-ping rounded-full bg-[#F4C76A]/75"
                    style={{ animationDuration: '2s' }}
                  />
                )}
                <span
                  className={`relative flex h-10 w-10 items-center justify-center rounded-full border-3 font-display text-sm font-black shadow-[0_8px_18px_rgba(22,52,44,0.34)] transition group-hover:scale-112 ${pinBg} ${
                    isSelected ? 'scale-118 ring-4 ring-[#F4C76A]' : ''
                  }`}
                >
                  {geo.stationNumber}
                </span>
                {isCompleted && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-white bg-[#2E8B57] text-white shadow-xs">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  </span>
                )}
              </div>
            </button>
          );
        })}

        {/* Layer 8: V11.3 Clean Explorer Footprint Medallion Marker (never places full-body sprite on roofs/water) */}
        <div
          data-testid="hue-map-explorer-avatar"
          data-marker-type="explorer-medallion"
          aria-label={
            travelingToStationId
              ? 'Dấu chân nhà thám hiểm đang di chuyển theo hành trình'
              : `Vị trí nhà thám hiểm (${explorerGender === 'FEMALE' ? 'nữ sinh' : 'nam sinh'})`
          }
          style={{
            left: `${explorerTravelPos.xPct}%`,
            top: `${explorerTravelPos.yPct}%`,
          }}
          className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 transition-all duration-150"
        >
          <div className="relative flex flex-col items-center">
            {travelingToStationId && !reducedMotion && (
              <span
                aria-hidden="true"
                className="absolute -inset-2 animate-ping rounded-full bg-[#F28B30]/55"
              />
            )}
            <span
              className={`relative flex h-11 w-11 items-center justify-center rounded-full border-3 border-[#FFF9ED] shadow-[0_6px_16px_rgba(25,76,66,0.45)] ${
                travelingToStationId
                  ? 'bg-[#F28B30] text-[#FFF9ED] ring-3 ring-[#D9A441]'
                  : 'bg-[#194C42] text-[#D9A441] ring-3 ring-[#D9A441]/85'
              }`}
            >
              <Footprints className="h-5 w-5" aria-hidden="true" />
            </span>
            <span
              aria-hidden="true"
              className="mt-0.5 h-2 w-6 rounded-full bg-[#20332E]/35"
            />
          </div>
        </div>
      </div>

      {/* Layer 9: Cartographic Compass Rose (North Indicator) + Real Scale Bar */}
      <div
        data-testid="hue-map-cartography-legend"
        className="pointer-events-none absolute bottom-4 left-4 z-30 hidden items-center gap-3 rounded-2xl border border-[#BBDAD0] bg-[#FFF8E8]/94 px-3.5 py-2 text-[#1F4237] shadow-md sm:flex"
      >
        <div className="flex items-center gap-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#357D68]/35 bg-[#D9EFE5] text-[#225848]">
            <Compass className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <p className="text-[10px] font-black tracking-wider text-[#357D68]">BẮC (N) ↑</p>
            <p className="text-[9px] font-semibold text-[#5B756C]">Chuẩn địa lý Huế</p>
          </div>
        </div>

        <div className="h-6 w-px bg-[#CBE0D7]" aria-hidden="true" />

        {/* Real proportional km scale bar */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between text-[9px] font-bold text-[#426358]">
            <span>0</span>
            <span>~2 km</span>
          </div>
          <div
            className="mt-0.5 flex h-1.5 overflow-hidden rounded-full border border-[#357D68]/60"
            style={{ width: `${scaleBarPx}px` }}
          >
            <span className="h-full w-1/2 bg-[#357D68]" />
            <span className="h-full w-1/2 bg-[#FFF8E8]" />
          </div>
        </div>
      </div>

      {/* Layer 10: Brief Panoramic Cloud-Parting Arrival Curtain (Skippable) */}
      {arrivalActive && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-end justify-center pb-12">
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-[#F4C76A] bg-[#FFF8E8]/95 px-4 py-2.5 shadow-lg">
            <span className="text-xs font-extrabold text-[#1F4237]">
              Khởi hành từ FPT School Huế · Toàn cảnh bản đồ 8 trạm di sản
            </span>
            <button
              type="button"
              onClick={() => setArrivalActive(false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#357D68] px-2.5 py-1 text-[11px] font-bold text-[#FFF8E8]"
            >
              <span>Bỏ qua</span>
              <FastForward className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Active Route-Travel Banner (with instant Skip into station) */}
      {travelingToStationId && activeGeoRecord && (
        <div
          data-testid="hue-route-travel-banner"
          className="absolute bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl border-2 border-[#F4C76A] bg-[#FFF8E8]/96 px-4 py-2.5 text-[#1F4237] shadow-xl"
        >
          <span className="text-xs font-extrabold">
            Đang di chuyển từ FPT School Huế đến Trạm {activeGeoRecord.stationNumber} · {activeGeoRecord.stationName}...
          </span>
          {onCancelTravel && (
            <button
              type="button"
              onClick={onCancelTravel}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#357D68] px-3 py-1 text-[11px] font-black text-[#FFF8E8]"
            >
              <span>Vào ngay</span>
              <FastForward className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
