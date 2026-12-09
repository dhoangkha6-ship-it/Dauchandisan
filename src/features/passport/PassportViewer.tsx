import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Compass, Volume2, VolumeX, X } from 'lucide-react';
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
 * Shared Heritage Passport Illustrated Travel Journal Viewer (V7.0 Part A).
 * Bright sunlit Jade/Mint/Cream palette replacing dark rosewood/crimson styling.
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
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playPageTurnSound = useCallback(() => {
    if (!sfxEnabled || reducedMotion || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.085);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    } catch {
      // Optional audio feedback fails silently in headless/restricted contexts
    }
  }, [reducedMotion, sfxEnabled]);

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
    playPageTurnSound();
    if (isMobile) {
      setMobileIndex((i) => Math.max(0, i - 1));
    } else {
      setDesktopIndex((i) => Math.max(0, i - 1));
    }
  }, [isMobile, playPageTurnSound]);

  const goNext = useCallback(() => {
    playPageTurnSound();
    if (isMobile) {
      setMobileIndex((i) => Math.min(MOBILE_PAGES.length - 1, i + 1));
    } else {
      setDesktopIndex((i) => Math.min(DESKTOP_SPREADS.length - 1, i + 1));
    }
  }, [isMobile, playPageTurnSound]);

  const openInside = useCallback(() => {
    playPageTurnSound();
    setDesktopIndex(1);
    setMobileIndex(1);
  }, [playPageTurnSound]);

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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#BBDAD0] bg-[#FFF8E8] px-3 py-1.5 text-xs font-bold text-[#254037] shadow-xs transition hover:bg-[#D9EFE5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Quay lại phân cảnh</span>
            </button>
          ) : null}
          <span className="rounded-xl border border-[#BBDAD0] bg-[#FFF8E8] px-3 py-1.5 font-display text-xs font-extrabold text-[#2E6F5B]">
            Hộ chiếu Di sản · {activeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSfxEnabled((v) => !v)}
            aria-label={sfxEnabled ? 'Tắt âm thanh lật trang' : 'Bật âm thanh lật trang'}
            title={sfxEnabled ? 'Tắt âm thanh lật trang' : 'Bật âm thanh lật trang'}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#BBDAD0] bg-[#FFF8E8] text-[#254037] shadow-xs transition hover:bg-[#D9EFE5]"
          >
            {sfxEnabled ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          </button>

          {worldMapUnlocked && onGoToWorldMap ? (
            <button
              type="button"
              data-testid="passport-goto-worldmap-btn"
              onClick={onGoToWorldMap}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#357D68] px-3.5 py-1.5 text-xs font-extrabold text-[#FFF8E8] shadow-xs transition hover:bg-[#296554]"
            >
              <Compass className="h-3.5 w-3.5 text-[#F4C76A]" aria-hidden="true" />
              <span>Mở bản đồ khám phá</span>
            </button>
          ) : null}

          {onClose ? (
            <button
              type="button"
              data-testid="passport-close-btn"
              onClick={onClose}
              aria-label="Đóng hộ chiếu"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#BBDAD0] bg-[#FFF8E8] text-[#254037] shadow-xs transition hover:bg-[#D9EFE5]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Sunlit Mint & Parchment Travel Journal Desk Stage (NO dark rosewood!) */}
      <div className="relative rounded-3xl border-2 border-[#BBDAD0] bg-gradient-to-br from-[#D9EFE5] via-[#EBF6F0] to-[#F7F1DE] p-3 shadow-[0_20px_48px_rgba(37,77,64,0.18)] sm:p-5">
        <PassportPageTransition
          pageKey={`${isMobile ? 'm' : 'd'}-${currentIndex}`}
          reducedMotion={reducedMotion}
        >
          {currentIndex === 0 ? (
            <div className="flex justify-center py-2">
              <PassportCover
                explorerDisplayName={character.displayName || explorerDisplayName}
                explorerCode={explorerCode}
                earnedStampsCount={summary.earnedStampsCount}
                totalStampsCount={summary.totalSlotsCount || 8}
                onOpenBook={openInside}
              />
            </div>
          ) : !isMobile ? (
            /* Desktop 2-Page Travel Journal Spread */
            <div className="relative grid min-h-[460px] grid-cols-2 gap-0 overflow-hidden rounded-2xl border-2 border-[#357D68]/35 bg-[#F4EBD3] shadow-[0_12px_28px_rgba(37,77,64,0.14)]">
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
                  <PassportStampPage
                    pageNumber={3}
                    slots={hueSlotsPage3}
                    reducedMotion={reducedMotion}
                  />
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
                    onGoToWorldMap={onGoToWorldMap}
                  />
                ) : (
                  <PassportStampPage
                    pageNumber={4}
                    slots={hueSlotsPage4}
                    reducedMotion={reducedMotion}
                  />
                )}
              </div>
            </div>
          ) : (
            /* Mobile Single-Page Travel Journal View */
            <div className="min-h-[430px] rounded-2xl border-2 border-[#357D68]/35 bg-[#F4EBD3] p-2">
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
                  onGoToWorldMap={onGoToWorldMap}
                />
              )}
              {mobileIndex === 3 && (
                <PassportStampPage
                  pageNumber={3}
                  slots={hueSlotsPage3}
                  reducedMotion={reducedMotion}
                />
              )}
              {mobileIndex === 4 && (
                <PassportStampPage
                  pageNumber={4}
                  slots={hueSlotsPage4}
                  reducedMotion={reducedMotion}
                />
              )}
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
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#BBDAD0] bg-[#FFF8E8] px-3.5 py-2 text-xs font-extrabold text-[#254037] transition hover:bg-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-40"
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
                className={`h-2.5 cursor-pointer rounded-full transition-all ${
                  idx === currentIndex
                    ? 'w-7 bg-[#357D68]'
                    : 'w-2.5 bg-[#357D68]/30 hover:bg-[#357D68]/55'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            data-testid="passport-next-page-btn"
            disabled={currentIndex >= maxIndex}
            onClick={goNext}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#BBDAD0] bg-[#FFF8E8] px-3.5 py-2 text-xs font-extrabold text-[#254037] transition hover:bg-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-40"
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
        className="fixed inset-0 z-[135] flex items-center justify-center overflow-y-auto bg-[#20453A]/45 p-3 sm:p-5"
      >
        {bookContent}
      </div>
    );
  }

  return bookContent;
}
