import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Compass, X } from 'lucide-react';
import type { CharacterConfigModel } from '../character/types/character.types';
import {
  usePassportStore,
  type PassportRegionRecord,
  type PassportStampSlotRecord,
  type PassportSummaryStats,
} from '../../stores/passportStore';
import { createDefaultHueStampSlots } from './PassportConfig';
import { PassportCover } from './PassportCover';
import { PassportIdentityPage } from './PassportIdentityPage';
import { PassportJourneyPage } from './PassportJourneyPage';
import { PassportPageTransition } from './PassportPageTransition';
import { PassportStampPage } from './PassportStampPage';
import './passport.css';

export interface PassportViewerProps {
  mode: 'overlay' | 'page';
  character: CharacterConfigModel;
  explorerDisplayName?: string;
  explorerCode?: string | null;
  issuedAt?: string | null;
  regions?: PassportRegionRecord[];
  stampSlots?: PassportStampSlotRecord[];
  summary?: PassportSummaryStats;
  worldMapUnlocked?: boolean;
  reducedMotion?: boolean;
  onClose?: () => void;
  onReturnBack?: () => void;
  onGoToWorldMap?: () => void;
  initialView?: 'cover' | 'inside';
}

const DESKTOP_SPREADS = [
  { id: 'cover', label: 'Trang bìa' },
  { id: 'spread-1', label: 'Trang 01 – 02' },
  { id: 'spread-2', label: 'Trang 03 – 04' },
] as const;

const MOBILE_PAGES = [
  { id: 'cover', label: 'Bìa' },
  { id: 'page-1', label: 'Trang 01' },
  { id: 'page-2', label: 'Trang 02' },
  { id: 'page-3', label: 'Trang 03' },
  { id: 'page-4', label: 'Trang 04' },
] as const;

/**
 * Shared Heritage Passport Book Viewer (Module 09).
 * Used identically inside the 3D Library overlay AND on standalone `/student/passport`.
 * Desktop renders an authentic 2-page spread; mobile renders single-page tactile book view.
 */
export function PassportViewer({
  mode,
  character,
  explorerDisplayName: propDisplayName,
  explorerCode: propExplorerCode,
  issuedAt: propIssuedAt,
  regions: propRegions,
  stampSlots: propStampSlots,
  summary: propSummary,
  worldMapUnlocked: propWorldMapUnlocked,
  reducedMotion = false,
  onClose,
  onReturnBack,
  onGoToWorldMap,
  initialView = 'cover',
}: PassportViewerProps) {
  const store = usePassportStore();
  const explorerDisplayName = propDisplayName ?? store.explorerDisplayName;
  const explorerCode = propExplorerCode ?? store.explorerCode;
  const issuedAt = propIssuedAt ?? store.issuedAt;
  const regions = propRegions ?? store.regions;
  const stampSlots = propStampSlots?.length ? propStampSlots : store.stampSlots;
  const summary = propSummary ?? store.summary;
  const worldMapUnlocked = propWorldMapUnlocked ?? store.worldMapUnlocked;

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [desktopIndex, setDesktopIndex] = useState(initialView === 'inside' ? 1 : 0);
  const [mobileIndex, setMobileIndex] = useState(initialView === 'inside' ? 1 : 0);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const effectiveSlots = useMemo(
    () => (stampSlots.length > 0 ? stampSlots : createDefaultHueStampSlots()),
    [stampSlots],
  );
  const hueSlotsPage3 = useMemo(() => effectiveSlots.slice(0, 4), [effectiveSlots]);
  const hueSlotsPage4 = useMemo(() => effectiveSlots.slice(4, 8), [effectiveSlots]);

  const maxIndex = isMobile ? MOBILE_PAGES.length - 1 : DESKTOP_SPREADS.length - 1;
  const currentIndex = isMobile ? mobileIndex : desktopIndex;

  const goPrev = useCallback(() => {
    if (isMobile) {
      setMobileIndex((i) => Math.max(0, i - 1));
    } else {
      setDesktopIndex((i) => Math.max(0, i - 1));
    }
  }, [isMobile]);

  const goNext = useCallback(() => {
    if (isMobile) {
      setMobileIndex((i) => Math.min(MOBILE_PAGES.length - 1, i + 1));
    } else {
      setDesktopIndex((i) => Math.min(DESKTOP_SPREADS.length - 1, i + 1));
    }
  }, [isMobile]);

  const openInside = useCallback(() => {
    setDesktopIndex(1);
    setMobileIndex(1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === 'Escape' && mode === 'overlay' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, mode, onClose]);

  const pagesMeta = isMobile ? MOBILE_PAGES : DESKTOP_SPREADS;
  const activeLabel = pagesMeta[currentIndex]?.label ?? 'Trang bìa';

  const bookContent = (
    <div
      data-testid="passport-viewer"
      data-mode={mode}
      data-page-index={currentIndex}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="relative mx-auto flex w-full max-w-4xl flex-col"
    >
      {/* Top Action Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {mode === 'page' && onReturnBack ? (
            <button
              type="button"
              data-testid="passport-return-btn"
              onClick={onReturnBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6b676] bg-[#fbf4e2] px-3 py-1.5 text-xs font-bold text-[#4e2e18] shadow-xs transition hover:bg-[#f2e2be] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Quay lại phân cảnh</span>
            </button>
          ) : null}
          <span className="rounded-xl border border-[#d6b46e] bg-[#fbf4e2] px-3 py-1.5 font-display text-xs font-bold text-[#7a1c1c]">
            Hộ chiếu Di sản · {activeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {worldMapUnlocked && onGoToWorldMap ? (
            <button
              type="button"
              data-testid="passport-goto-worldmap-btn"
              onClick={onGoToWorldMap}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#124c3c] bg-[#186651] px-3.5 py-1.5 text-xs font-extrabold text-[#fff7e2] shadow-xs transition hover:bg-[#1f7d64] cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-[#f6d37b]" aria-hidden="true" />
              <span>Mở bản đồ khám phá</span>
            </button>
          ) : null}

          {onClose ? (
            <button
              type="button"
              data-testid="passport-close-btn"
              onClick={onClose}
              aria-label="Đóng hộ chiếu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#d4b270] bg-[#fbf4e2] text-[#4e2e18] shadow-xs transition hover:bg-[#f0dec0] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Main Rosewood Collector Desk Stage */}
      <div className="relative rounded-3xl border-2 border-[#c89e4c]/65 bg-[#331a10]/95 p-3 shadow-[0_24px_54px_rgba(20,8,4,0.52)] sm:p-5">
        <PassportPageTransition
          pageKey={`${isMobile ? 'm' : 'd'}-${currentIndex}`}
          reducedMotion={reducedMotion}
        >
          {currentIndex === 0 ? (
            <div className="flex justify-center py-2">
              <PassportCover
                explorerDisplayName={character.displayName || explorerDisplayName}
                explorerCode={explorerCode}
                onOpenBook={openInside}
              />
            </div>
          ) : !isMobile ? (
            /* Desktop 2-Page Collectible Book Spread */
            <div className="relative grid min-h-[460px] grid-cols-2 gap-0 overflow-hidden rounded-2xl border-2 border-[#c89e4c] bg-[#efe0be] shadow-[inset_0_0_24px_rgba(78,46,24,0.16)]">
              <div className="p-2.5 sm:p-3">
                {desktopIndex === 1 ? (
                  <PassportIdentityPage
                    character={character}
                    explorerDisplayName={explorerDisplayName}
                    explorerCode={explorerCode}
                    issuedAt={issuedAt}
                    reducedMotion={reducedMotion}
                  />
                ) : (
                  <PassportStampPage pageNumber={3} slots={hueSlotsPage3} />
                )}
              </div>

              {/* Center Book Spine Shadow */}
              <div
                aria-hidden="true"
                className="passport-book-spine pointer-events-none absolute inset-y-0 left-1/2 z-10 w-6 -translate-x-1/2"
              />

              <div className="p-2.5 sm:p-3">
                {desktopIndex === 1 ? (
                  <PassportJourneyPage
                    regions={regions}
                    summary={summary}
                    worldMapUnlocked={worldMapUnlocked}
                  />
                ) : (
                  <PassportStampPage pageNumber={4} slots={hueSlotsPage4} />
                )}
              </div>
            </div>
          ) : (
            /* Mobile Single-Page Collectible Book View */
            <div className="min-h-[430px] rounded-2xl border-2 border-[#c89e4c] bg-[#efe0be] p-2">
              {mobileIndex === 1 && (
                <PassportIdentityPage
                  character={character}
                  explorerDisplayName={explorerDisplayName}
                  explorerCode={explorerCode}
                  issuedAt={issuedAt}
                  reducedMotion={reducedMotion}
                />
              )}
              {mobileIndex === 2 && (
                <PassportJourneyPage
                  regions={regions}
                  summary={summary}
                  worldMapUnlocked={worldMapUnlocked}
                />
              )}
              {mobileIndex === 3 && <PassportStampPage pageNumber={3} slots={hueSlotsPage3} />}
              {mobileIndex === 4 && <PassportStampPage pageNumber={4} slots={hueSlotsPage4} />}
            </div>
          )}
        </PassportPageTransition>

        {/* Bottom Page Navigation Bar */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="passport-prev-page-btn"
            disabled={currentIndex <= 0}
            onClick={goPrev}
            className="inline-flex items-center gap-1 rounded-xl border border-[#d6b673]/75 bg-[#fbf4e2] px-3.5 py-2 text-xs font-extrabold text-[#4e2e18] transition hover:bg-[#f2e2be] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Trang trước</span>
          </button>

          {/* Direct Page Selector Indicators */}
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Chọn trang hộ chiếu">
            {pagesMeta.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={idx === currentIndex}
                aria-label={p.label}
                data-testid={`passport-tab-${p.id}`}
                onClick={() => (isMobile ? setMobileIndex(idx) : setDesktopIndex(idx))}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  idx === currentIndex
                    ? 'w-7 bg-[#e4bc67]'
                    : 'w-2.5 bg-[#fbf4e2]/45 hover:bg-[#fbf4e2]/80'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            data-testid="passport-next-page-btn"
            disabled={currentIndex >= maxIndex}
            onClick={goNext}
            className="inline-flex items-center gap-1 rounded-xl border border-[#d6b673]/75 bg-[#fbf4e2] px-3.5 py-2 text-xs font-extrabold text-[#4e2e18] transition hover:bg-[#f2e2be] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <span>Trang sau</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  if (mode === 'overlay') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hộ chiếu Di sản"
        data-testid="passport-overlay-backdrop"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose?.();
        }}
        className="fixed inset-0 z-[135] flex items-center justify-center overflow-y-auto bg-[#1b0e0a]/84 p-3 sm:p-5"
      >
        {bookContent}
      </div>
    );
  }

  return bookContent;
}
