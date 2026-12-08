import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Lock,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import vietnamIllustratedMapImg from '../../assets/images/vietnam_illustrated_map_v7_1796738114406.jpg';
import { ROUTES } from '../../constants/routes';
import { usePassportStore } from '../../stores/passportStore';
import { useSessionStore } from '../../stores/sessionStore';
import { PassportViewer } from '../passport/PassportViewer';
import { createDefaultCharacterDraft } from '../character/config/characterCatalog';
import type { CharacterConfigModel } from '../character/types/character.types';
import {
  clampMapTransform,
  VIETNAM_MAP_REGIONS,
  type MapTransformState,
  type VietnamRegionMarker,
} from './vietnamMapData';

/**
 * Normalized percentage coordinates calibrated directly onto the 3:4 illustrated Vietnam map
 * (`vietnam_illustrated_map_v7_1796738114406.jpg`).
 * Placing pins inside the exact same aspect-[3/4] image wrapper guarantees zero drift on zoom/pan/resize!
 */
const ILLUSTRATED_REGION_COORDS: Record<string, { xPct: number; yPct: number }> = {
  'region-hue': { xPct: 56.2, yPct: 47.0 },
  'region-hanoi': { xPct: 41.2, yPct: 19.6 },
  'region-halong': { xPct: 48.0, yPct: 18.8 },
  'region-ninhbinh': { xPct: 42.4, yPct: 24.4 },
  'region-quangtri': { xPct: 52.8, yPct: 43.2 },
  'region-danang': { xPct: 58.6, yPct: 50.6 },
  'region-khanhhoa': { xPct: 64.2, yPct: 68.5 },
  'region-hcm': { xPct: 51.0, yPct: 75.8 },
};

const ARCHIPELAGO_LABELS = [
  { id: 'hoang-sa', label: 'Quần đảo Hoàng Sa', sub: '(Việt Nam)', xPct: 80.8, yPct: 47.2 },
  { id: 'truong-sa', label: 'Quần đảo Trường Sa', sub: '(Việt Nam)', xPct: 82.0, yPct: 87.2 },
  { id: 'phu-quoc', label: 'Phú Quốc', sub: '', xPct: 26.5, yPct: 84.0 },
  { id: 'con-dao', label: 'Côn Đảo', sub: '', xPct: 47.2, yPct: 91.5 },
] as const;

const DISPLAYED_REGION_IDS = [
  'region-hue',
  'region-hanoi',
  'region-halong',
  'region-danang',
  'region-khanhhoa',
  'region-hcm',
] as const;

/**
 * Vietnam Illustrated Heritage Map (V7.0 Part B):
 * - Replaces polygonal SVG map and text-only compass transition with full vertical hand-painted Vietnam map.
 * - Preserves exact 3:4 aspect ratio (never stretched), maximizing map height with sunlit ocean/parchment framing.
 * - Unified green terrain (zero administrative-merger color blocks), faithfully showing Hoàng Sa, Trường Sa, Phú Quốc & Côn Đảo.
 * - Info card stays hidden until the student clicks a locality (clicking Huế reveals concise card + "Khám phá Huế →").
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

  const dragRef = useRef<{ dragging: boolean; startX: number; startY: number; origX: number; origY: number }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const displayedRegions = VIETNAM_MAP_REGIONS.filter((r) =>
    (DISPLAYED_REGION_IDS as readonly string[]).includes(r.id),
  );

  const handleZoom = useCallback((delta: number) => {
    setTransform((prev) =>
      clampMapTransform(
        { ...prev, scale: Number((prev.scale + delta).toFixed(2)) },
        0.92,
        2.4,
        320,
      ),
    );
  }, []);

  const handleReset = useCallback(() => {
    setTransform({ scale: 1, translateX: 0, translateY: 0 });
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
        320,
      ),
    );
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const step = e.deltaY < 0 ? 0.14 : -0.14;
    handleZoom(step);
  };

  // Focus gently on Huế when clicked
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
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#CBEAF4] via-[#DCEFF4] to-[#E9F3EA] text-[#1F4237]"
    >
      {/* Top Floating Compact Navigation Header */}
      <header className="relative z-30 flex flex-wrap items-center justify-between gap-2 px-4 pt-3 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(ROUTES.STUDENT_SCHOOL)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#BBDAD0] bg-[#FFF8E8]/95 px-3 py-1.5 text-xs font-extrabold text-[#254037] shadow-xs transition hover:bg-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trở lại trường</span>
          </button>

          <div className="hidden items-center gap-2 rounded-xl border border-[#BBDAD0] bg-[#FFF8E8]/95 px-3.5 py-1.5 shadow-xs sm:inline-flex">
            <Compass className="h-4 w-4 text-[#357D68]" aria-hidden="true" />
            <span className="font-display text-xs font-black tracking-wide text-[#1F4237]">
              Bản đồ Di sản Việt Nam
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="vietnam-open-passport-btn"
            onClick={() => setPassportOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#357D68]/35 bg-[#FFF8E8]/95 px-3 py-1.5 text-xs font-extrabold text-[#255C4C] shadow-xs transition hover:bg-[#D9EFE5]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#357D68]" aria-hidden="true" />
            <span>Hộ chiếu ({passport.summary.earnedStampsCount}/8)</span>
          </button>

          <button
            type="button"
            data-testid="vietnam-quick-hue-btn"
            onClick={handleEnterHue}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#357D68] px-3.5 py-1.5 text-xs font-extrabold text-[#FFF8E8] shadow-xs transition hover:bg-[#286352]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#F4C76A]" aria-hidden="true" />
            <span>Khám phá Huế</span>
          </button>
        </div>
      </header>

      {/* Main Full-Height Illustrated Vietnam Map Viewport */}
      <main
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        className="relative flex flex-1 cursor-grab items-center justify-center overflow-hidden px-3 py-2 active:cursor-grabbing"
      >
        {/* Subtle compass watermark in ocean background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-6 left-6 hidden rounded-2xl border border-[#BBDAD0] bg-[#FFF8E8]/85 px-3.5 py-2 text-xs font-semibold text-[#2E5E4F] shadow-xs md:block"
        >
          Nhấn vào <strong className="text-[#C8662E]">Thành phố Huế</strong> trên bản đồ để bắt đầu hành trình 8 trạm di sản.
        </div>

        {/* Exact 3:4 Vertical Illustrated Vietnam Map Frame (Never Stretched!) */}
        <div
          className="relative flex h-full max-h-[calc(100dvh-76px)] items-center justify-center transition-transform duration-150 ease-out"
          style={{
            transform: `translate3d(${transform.translateX}px, ${transform.translateY}px, 0) scale(${transform.scale})`,
          }}
        >
          <div className="relative h-full aspect-[3/4] max-w-[92vw] overflow-hidden rounded-[26px] border-4 border-[#FFF8E8] bg-[#B7E1EE] shadow-[0_22px_54px_rgba(27,68,60,0.22)]">
            <img
              src={vietnamIllustratedMapImg}
              alt="Bản đồ minh họa Việt Nam với dải đất hình chữ S, Phú Quốc, Côn Đảo, Quần đảo Hoàng Sa và Quần đảo Trường Sa"
              draggable={false}
              className="h-full w-full select-none object-cover"
            />

            {/* Archipelago & Island Labels (Pinned in Normalized % inside exact image frame) */}
            {ARCHIPELAGO_LABELS.map((island) => (
              <div
                key={island.id}
                style={{ left: `${island.xPct}%`, top: `${island.yPct}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-center"
              >
                <span className="inline-block whitespace-nowrap rounded-lg bg-[#FFF8E8]/82 px-2 py-0.5 text-[10px] font-extrabold text-[#1D5364] shadow-xs">
                  {island.label}
                </span>
              </div>
            ))}

            {/* Interactive Locality Markers */}
            {displayedRegions.map((region) => {
              const coord = ILLUSTRATED_REGION_COORDS[region.id];
              if (!coord) return null;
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
                  style={{ left: `${coord.xPct}%`, top: `${coord.yPct}%` }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
                  aria-label={`${region.name} — ${isHue ? 'Đang mở khóa' : 'Mở khóa ở chặng tiếp theo'}`}
                >
                  {isHue ? (
                    <div className="relative flex flex-col items-center">
                      {/* Soft pulsing sun-gold aura around Huế */}
                      <span
                        aria-hidden="true"
                        className="absolute -inset-2 animate-ping rounded-full bg-[#F4C76A]/65"
                        style={{ animationDuration: '2.4s' }}
                      />
                      <span
                        className={`relative flex h-10 w-10 items-center justify-center rounded-full border-3 border-[#FFF8E8] bg-gradient-to-br from-[#F58220] to-[#D95B26] text-white shadow-[0_6px_16px_rgba(195,78,24,0.45)] transition group-hover:scale-110 ${
                          isSelected ? 'scale-115 ring-4 ring-[#F4C76A]' : ''
                        }`}
                      >
                        <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <span className="mt-1 whitespace-nowrap rounded-xl border border-[#F4C76A] bg-[#FFF8E8]/96 px-2.5 py-0.5 text-[11px] font-black text-[#1F4237] shadow-md">
                        Thành phố Huế
                      </span>
                    </div>
                  ) : (
                    <div className="relative flex flex-col items-center opacity-90 transition hover:opacity-100">
                      <span
                        className={`flex h-5.5 w-5.5 items-center justify-center rounded-full border-2 border-[#FFF8E8] bg-[#487568]/85 text-[#FFF8E8] shadow-sm transition group-hover:scale-115 ${
                          isSelected ? 'scale-115 bg-[#357D68] ring-2 ring-[#F4C76A]' : ''
                        }`}
                      >
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                      <span className="mt-0.5 whitespace-nowrap rounded-md bg-[#FFF8E8]/85 px-1.5 py-0.2 text-[9px] font-bold text-[#2F5146] shadow-xs">
                        {region.name}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-Left Compact Zoom Controls */}
        <div
          className="absolute bottom-4 left-4 z-20 flex items-center gap-1 rounded-2xl border border-[#BBDAD0] bg-[#FFF8E8]/95 p-1.5 shadow-md"
          role="group"
          aria-label="Điều khiển thu phóng bản đồ Việt Nam"
        >
          <button
            type="button"
            onClick={() => handleZoom(0.2)}
            aria-label="Phóng to bản đồ"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[#254037] hover:bg-[#D9EFE5]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-0.2)}
            aria-label="Thu nhỏ bản đồ"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[#254037] hover:bg-[#D9EFE5]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Đặt lại góc nhìn"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[#254037] hover:bg-[#D9EFE5]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* On-Demand Floating Locality Card (Hidden until user clicks a locality!) */}
        {selectedRegion && (
          <aside
            data-testid="vietnam-region-info-card"
            aria-label={`Thông tin ${selectedRegion.name}`}
            className="absolute right-4 bottom-4 z-30 w-[calc(100vw-2rem)] max-w-sm rounded-3xl border-2 border-[#F4C76A] bg-[#FFF8E8]/98 p-4 shadow-[0_18px_42px_rgba(24,58,48,0.24)] sm:right-6 sm:bottom-6"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${
                    selectedRegion.status === 'UNLOCKED'
                      ? 'bg-[#D9EFE5] text-[#245D4C]'
                      : 'bg-[#EEE8F7] text-[#5B4778]'
                  }`}
                >
                  {selectedRegion.status === 'UNLOCKED' ? 'Chặng đang mở khóa' : 'Chặng mở khóa tiếp theo'}
                </span>
                <h2
                  className="mt-1 text-lg font-black text-[#1F4237]"
                  style={{ fontFamily: "'Lora', Georgia, serif" }}
                >
                  {selectedRegion.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRegion(null)}
                aria-label="Đóng thẻ thông tin"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#4B6B60] hover:bg-[#E7F3EE]"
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
                className="mt-3.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#357D68] to-[#266150] px-4 py-2.5 text-sm font-black text-[#FFF8E8] shadow-md transition hover:brightness-105"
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
