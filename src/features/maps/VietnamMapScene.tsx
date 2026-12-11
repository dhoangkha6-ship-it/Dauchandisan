import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Layers,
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
  clampMapTransform,
  type MapTransformState,
} from './vietnamMapData';

type VietnamMapLayerMode = 'fpt' | 'admin34';

export interface FptCampusMarkerSpec {
  id: string;
  regionId: string;
  name: string;
  campusLabel: string;
  subtitle: string;
  landmarkLabel: string;
  status: 'UNLOCKED' | 'DEVELOPING';
  totalStations: number;
  /** Exact anchor coordinates (%) on `/dauchandisan/00 ban do/ban do fpt/images.jpg` */
  fptPos: { xPct: number; yPct: number };
  /** Exact anchor coordinates (%) on `/dauchandisan/00 ban do/ban do viet nam/ban-do-viet-nam-vector-04.jpg` */
  adminPos: { xPct: number; yPct: number };
}

export const REAL_VIETNAM_MAP_ASSETS = {
  fptSchoolsMap: '/dauchandisan/00 ban do/ban do fpt/images.jpg',
  admin34ProvincesMap: '/dauchandisan/00 ban do/ban do viet nam/ban-do-viet-nam-vector-04.jpg',
} as const;

export const FPT_VIETNAM_CAMPUS_MARKERS: readonly FptCampusMarkerSpec[] = [
  {
    id: 'region-hue',
    regionId: 'region-hue',
    name: 'Thành phố Huế',
    campusLabel: 'FPT School Huế (#14)',
    subtitle:
      'Chặng khởi hành chính thức của hành trình Dấu Chân Di Sản — khám phá 8 trạm di sản cố đô Huế và sưu tầm đủ 8 dấu di sản.',
    landmarkLabel: 'Đại Nội Huế · Sông Hương · Phá Tam Giang',
    status: 'UNLOCKED',
    totalStations: 8,
    fptPos: { xPct: 56.5, yPct: 52.8 },
    adminPos: { xPct: 66.2, yPct: 48.0 },
  },
  {
    id: 'region-hanoi',
    regionId: 'region-hanoi',
    name: 'Hà Nội',
    campusLabel: 'FPT Schools Hà Nội (#1, #2, #12)',
    subtitle: 'Hệ thống cơ sở Hòa Lạc, Cầu Giấy và Bắc Từ Liêm — chặng khám phá di sản Thăng Long đang phát triển.',
    landmarkLabel: 'Hoàng thành Thăng Long · Văn Miếu',
    status: 'DEVELOPING',
    totalStations: 6,
    fptPos: { xPct: 48.0, yPct: 22.8 },
    adminPos: { xPct: 50.4, yPct: 21.6 },
  },
  {
    id: 'region-haiphong',
    regionId: 'region-haiphong',
    name: 'Hải Phòng · Bắc Ninh',
    campusLabel: 'FPT School Hải Phòng (#8) & Bắc Ninh (#7)',
    subtitle: 'Cụm trường vùng Duyên hải và Kinh Bắc — đang phát triển học liệu di sản địa phương.',
    landmarkLabel: 'Cát Bà · Dân ca Quan họ',
    status: 'DEVELOPING',
    totalStations: 5,
    fptPos: { xPct: 51.8, yPct: 24.4 },
    adminPos: { xPct: 56.6, yPct: 22.0 },
  },
  {
    id: 'region-thanhhoa',
    regionId: 'region-thanhhoa',
    name: 'Thanh Hóa',
    campusLabel: 'FPT School Thanh Hóa (#11)',
    subtitle: 'Vùng đất Thành Nhà Hồ và văn hóa Đông Sơn — chặng học liệu đang phát triển.',
    landmarkLabel: 'Thành Nhà Hồ · Trống đồng Đông Sơn',
    status: 'DEVELOPING',
    totalStations: 5,
    fptPos: { xPct: 46.8, yPct: 30.8 },
    adminPos: { xPct: 48.2, yPct: 27.6 },
  },
  {
    id: 'region-danang',
    regionId: 'region-danang',
    name: 'TP. Đà Nẵng',
    campusLabel: 'FPT Schools Đà Nẵng (#3, #4)',
    subtitle: 'Chặng di sản miền Trung kết nối Ngũ Hành Sơn và phố cổ Hội An — đang phát triển.',
    landmarkLabel: 'Ngũ Hành Sơn · Phố cổ Hội An',
    status: 'DEVELOPING',
    totalStations: 6,
    fptPos: { xPct: 59.5, yPct: 55.6 },
    adminPos: { xPct: 70.0, yPct: 52.2 },
  },
  {
    id: 'region-quynhon',
    regionId: 'region-quynhon',
    name: 'Quy Nhơn · Gia Lai',
    campusLabel: 'FPT School Quy Nhơn (#6)',
    subtitle: 'Vùng đất võ Bình Định và tháp Chăm cổ — đang phát triển.',
    landmarkLabel: 'Tháp Đôi · Không gian văn hóa Cồng chiêng',
    status: 'DEVELOPING',
    totalStations: 5,
    fptPos: { xPct: 64.2, yPct: 66.2 },
    adminPos: { xPct: 74.5, yPct: 62.6 },
  },
  {
    id: 'region-cantho',
    regionId: 'region-cantho',
    name: 'Cần Thơ · Đồng bằng Sông Cửu Long',
    campusLabel: 'FPT Schools Cần Thơ (#5), Hậu Giang (#13), Sóc Trăng (#15)',
    subtitle: 'Hành trình sông nước miệt vườn Nam Bộ — đang phát triển.',
    landmarkLabel: 'Chợ nổi Cái Răng · Đờn ca tài tử',
    status: 'DEVELOPING',
    totalStations: 6,
    fptPos: { xPct: 45.2, yPct: 90.8 },
    adminPos: { xPct: 53.6, yPct: 88.8 },
  },
];

/**
 * V23.0 FINAL (§15) — Real Provided Vietnam Map (FPT Schools Map + 34 Provinces Admin Layer).
 *
 * Strictly enforces:
 * - Uses the exact real provided image `/dauchandisan/00 ban do/ban do fpt/images.jpg` as default.
 * - Optional switch to `/dauchandisan/00 ban do/ban do viet nam/ban-do-viet-nam-vector-04.jpg`.
 * - Preserves natural image aspect ratio (`object-contain`, zero stretch/crop), keeping Hoàng Sa & Trường Sa intact.
 * - Interactive FPT School markers anchored accurately in image percentage coordinates.
 * - FPT School Huế is highlighted and unlocked first; other campuses clearly show "Đang phát triển".
 */
export function VietnamMapScene() {
  const navigate = useNavigate();
  const userId = useSessionStore((s) => s.userId);
  const displayName = useSessionStore((s) => s.displayName);
  const passport = usePassportStore();

  const [layerMode, setLayerMode] = useState<VietnamMapLayerMode>('fpt');
  const [selectedCampus, setSelectedCampus] = useState<FptCampusMarkerSpec | null>(null);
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

  const activeMapSrc =
    layerMode === 'fpt'
      ? REAL_VIETNAM_MAP_ASSETS.fptSchoolsMap
      : REAL_VIETNAM_MAP_ASSETS.admin34ProvincesMap;

  const handleZoom = useCallback((delta: number) => {
    setTransform((prev) =>
      clampMapTransform(
        { ...prev, scale: Number((prev.scale + delta).toFixed(2)) },
        0.95,
        2.6,
        420,
      ),
    );
  }, []);

  const handleReset = useCallback(() => {
    setTransform({ scale: 1, translateX: 0, translateY: 0 });
  }, []);

  const handleFocusHue = useCallback(() => {
    const hueCampus = FPT_VIETNAM_CAMPUS_MARKERS.find((c) => c.id === 'region-hue') ?? null;
    setSelectedCampus(hueCampus);
    setTransform({ scale: 1.55, translateX: -55, translateY: -15 });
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
        0.95,
        2.6,
        420,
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

  const handleEnterHue = () => {
    navigate(ROUTES.STUDENT_MAP_HUE);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCampus(null);
        setPassportOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const passportCharacter: CharacterConfigModel = useMemo(
    () =>
      createDefaultCharacterDraft(
        userId,
        passport.explorerDisplayName || displayName || 'Nhà khám phá',
      ),
    [userId, passport.explorerDisplayName, displayName],
  );

  const markerInverseScale = Number((1 / Math.max(1, Math.sqrt(transform.scale))).toFixed(3));

  return (
    <div
      data-testid="vietnam-map-scene"
      data-map-source={activeMapSrc}
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#17352E] via-[#1E473D] to-[#132B25] text-[#FFF8E8]"
    >
      {/* Top Floating Compact Game Navigation Header */}
      <header className="relative z-30 flex flex-wrap items-center justify-between gap-2 border-b border-[#D8B467]/25 bg-[#122923]/92 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(ROUTES.STUDENT_SCHOOL)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D8B467]/40 bg-[#1B3F36] px-3.5 py-2 text-xs font-extrabold text-[#FFF8E8] shadow-xs transition hover:bg-[#235246]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#F4C76A]" aria-hidden="true" />
            <span>Trở lại trường</span>
          </button>

          <div className="hidden items-center gap-2 rounded-xl border border-[#D8B467]/30 bg-[#183830] px-3.5 py-2 sm:inline-flex">
            <Compass className="h-4 w-4 text-[#F4C76A]" aria-hidden="true" />
            <span className="font-display text-xs font-black tracking-wide text-[#FFF8E8]">
              Bản đồ Việt Nam · Hệ thống FPT Schools
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Layer Toggle: Real FPT Schools Map vs 34 Provinces Admin Map */}
          <div
            className="inline-flex items-center rounded-xl border border-[#D8B467]/35 bg-[#183830] p-0.5"
            role="group"
            aria-label="Chọn lớp bản đồ Việt Nam"
          >
            <button
              type="button"
              data-testid="vietnam-layer-fpt-btn"
              onClick={() => setLayerMode('fpt')}
              className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                layerMode === 'fpt'
                  ? 'bg-[#D97724] text-white shadow-xs'
                  : 'text-[#DCECE5] hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>FPT Schools</span>
            </button>
            <button
              type="button"
              data-testid="vietnam-layer-admin-btn"
              onClick={() => setLayerMode('admin34')}
              className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                layerMode === 'admin34'
                  ? 'bg-[#D97724] text-white shadow-xs'
                  : 'text-[#DCECE5] hover:text-white'
              }`}
            >
              <span>34 Tỉnh thành</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="vietnam-open-passport-btn"
            onClick={() => setPassportOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D8B467]/40 bg-[#1B3F36] px-3.5 py-2 text-xs font-extrabold text-[#FFF8E8] shadow-xs transition hover:bg-[#235246]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#F4C76A]" aria-hidden="true" />
            <span className="tabular-nums">Hộ chiếu ({passport.summary.earnedStampsCount}/8)</span>
          </button>

          <button
            type="button"
            data-testid="vietnam-quick-hue-btn"
            onClick={handleEnterHue}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#E07A22] to-[#C85A19] px-3.5 py-2 text-xs font-black text-white shadow-md transition hover:brightness-110"
          >
            <MapPin className="h-3.5 w-3.5 text-[#FFE5A0]" aria-hidden="true" />
            <span>Khám phá Huế</span>
          </button>
        </div>
      </header>

      {/* Main Full-Viewport Real Provided Map Stage */}
      <main
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        className="relative flex flex-1 cursor-grab items-center justify-center overflow-hidden px-3 py-3 active:cursor-grabbing"
      >
        <div
          className="relative flex items-center justify-center transition-transform duration-150 ease-out will-change-transform"
          style={{
            transform: `translate3d(${transform.translateX}px, ${transform.translateY}px, 0) scale(${transform.scale})`,
          }}
        >
          {/* Exact natural-aspect image wrapper so every marker stays locked to its exact pixel on the map */}
          <div
            data-testid="vietnam-real-map-frame"
            className="relative inline-block overflow-hidden rounded-[22px] border-[4px] border-[#E7C983] bg-[#FFFDF8] shadow-[0_24px_64px_rgba(4,16,13,0.55)]"
          >
            <img
              src={activeMapSrc}
              alt={
                layerMode === 'fpt'
                  ? 'Bản đồ Hệ thống Trường Phổ thông FPT tại Việt Nam với đầy đủ đất liền, Quần đảo Hoàng Sa và Quần đảo Trường Sa'
                  : 'Bản đồ 34 đơn vị hành chính cấp tỉnh thành Việt Nam với đầy đủ Quần đảo Hoàng Sa và Quần đảo Trường Sa'
              }
              draggable={false}
              data-testid="vietnam-real-map-image"
              className="block h-auto max-h-[calc(100dvh-110px)] w-auto max-w-[92vw] select-none object-contain"
            />

            {/* Interactive FPT Schools / Region Markers Locked to Real Image Coordinates */}
            {FPT_VIETNAM_CAMPUS_MARKERS.map((campus) => {
              const pos = layerMode === 'fpt' ? campus.fptPos : campus.adminPos;
              const isHue = campus.status === 'UNLOCKED';
              const isSelected = selectedCampus?.id === campus.id;

              return (
                <button
                  key={campus.id}
                  type="button"
                  data-testid={`vietnam-region-${campus.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCampus(campus);
                  }}
                  style={{
                    left: `${pos.xPct}%`,
                    top: `${pos.yPct}%`,
                    transform: `translate(-50%, -50%) scale(${markerInverseScale})`,
                  }}
                  className="group absolute z-20 cursor-pointer focus:outline-none"
                  aria-label={`${campus.campusLabel} — ${isHue ? 'Đang mở khóa' : 'Đang phát triển'}`}
                >
                  {isHue ? (
                    <div className="relative flex flex-col items-center">
                      <span
                        aria-hidden="true"
                        className="absolute -inset-2 animate-ping rounded-full bg-[#F59E0B]/70"
                        style={{ animationDuration: '2.2s' }}
                      />
                      <span
                        className={`relative flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-[#FFFDF5] bg-gradient-to-br from-[#F58220] to-[#C94816] text-white shadow-[0_6px_18px_rgba(195,68,20,0.65)] transition group-hover:scale-110 ${
                          isSelected ? 'scale-115 ring-4 ring-[#FDE68A]' : ''
                        }`}
                      >
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="pointer-events-none absolute top-1/2 left-10 -translate-y-1/2 whitespace-nowrap rounded-lg border border-[#F59E0B] bg-[#163A30] px-2 py-0.5 text-[10px] font-black text-[#FFF8E8] shadow-md">
                        FPT Huế · Mở khóa
                      </span>
                    </div>
                  ) : (
                    <div className="relative flex flex-col items-center transition hover:scale-110">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#FFFDF5] bg-[#1F4E42]/92 text-[#FFF8E8] shadow-sm transition ${
                          isSelected ? 'scale-115 bg-[#D97724] ring-2 ring-[#FDE68A]' : ''
                        }`}
                      >
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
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
          className="absolute bottom-4 left-4 z-20 flex items-center gap-1 rounded-2xl border border-[#D8B467]/40 bg-[#143029]/95 p-1.5 shadow-lg"
          role="group"
          aria-label="Điều khiển thu phóng bản đồ Việt Nam"
        >
          <button
            type="button"
            onClick={() => handleZoom(0.24)}
            aria-label="Phóng to bản đồ"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#FFF8E8] hover:bg-[#224F43]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-0.24)}
            aria-label="Thu nhỏ bản đồ"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#FFF8E8] hover:bg-[#224F43]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleFocusHue}
            aria-label="Thu phóng vào Thành phố Huế"
            className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-xs font-extrabold text-[#FDE68A] hover:bg-[#224F43]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#F58220]" aria-hidden="true" />
            <span>Huế</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Xem toàn cảnh Việt Nam"
            className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-xs font-extrabold text-[#FFF8E8] hover:bg-[#224F43]"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Toàn cảnh</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Đặt lại góc nhìn"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#FFF8E8] hover:bg-[#224F43]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* On-Demand Floating Campus / Region Card (Hidden until clicked) */}
        {selectedCampus && (
          <aside
            data-testid="vietnam-region-info-card"
            aria-label={`Thông tin ${selectedCampus.name}`}
            className="absolute right-4 bottom-4 z-30 w-[calc(100vw-2rem)] max-w-sm rounded-3xl border-2 border-[#E5B85C] bg-[#FFFBF0] p-4 text-[#1F4237] shadow-[0_18px_48px_rgba(7,22,18,0.45)] sm:right-6 sm:bottom-6"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold text-[#B45309]">
                  {selectedCampus.status === 'UNLOCKED'
                    ? 'Đang mở khóa · Điểm khởi hành'
                    : 'Đang phát triển'}
                </p>
                <h2
                  className="mt-0.5 text-lg font-black text-[#1F4237]"
                  style={{ fontFamily: "'Lora', Georgia, serif" }}
                >
                  {selectedCampus.campusLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCampus(null)}
                aria-label="Đóng thẻ thông tin"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#4B6B60] hover:bg-[#E7F3EE]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#3D5B51]">
              {selectedCampus.subtitle}
            </p>
            <p className="mt-1.5 text-[11px] font-bold text-[#256352]">
              Biểu tượng: {selectedCampus.landmarkLabel} · {selectedCampus.totalStations} trạm di sản
            </p>

            {selectedCampus.status === 'UNLOCKED' ? (
              <button
                type="button"
                data-testid="vietnam-enter-hue-btn"
                onClick={handleEnterHue}
                className="mt-3.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2D705C] to-[#1F5646] px-4 py-2.5 text-sm font-black text-[#FFF8E8] shadow-md transition hover:brightness-105"
              >
                <span>Khám phá Bản đồ Huế</span>
                <ArrowRight className="h-4 w-4 text-[#F4C76A]" aria-hidden="true" />
              </button>
            ) : (
              <div className="mt-3.5 rounded-xl border border-[#DFD4EE] bg-[#F6F2FC] px-3 py-2 text-[11px] font-semibold text-[#554270]">
                Chặng này đang được phát triển. Hãy hoàn thành chặng Thành phố Huế (FPT School Huế) trước nhé!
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
