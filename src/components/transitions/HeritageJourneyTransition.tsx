import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FastForward } from 'lucide-react';
import {
  resolveJourneyTransition,
  type JourneyTransitionSpec,
} from './journeyTransitionLogic';

function resolveDestinationArtwork(spec: JourneyTransitionSpec, pathname: string): string | null {
  if (spec.kind === 'SCENE_REVEAL' && spec.stationId) {
    switch (spec.stationId) {
      case 'HUE-01':
        return new URL('../../assets/images/hue01_phu_dien_tower_iso_1796562465954.jpg', import.meta.url).href;
      case 'HUE-02':
        return new URL('../../assets/images/hue_historical_vista_1796746804243.jpg', import.meta.url).href;
      case 'HUE-03':
        return new URL('../../assets/images/dai_noi_ngomon_v12_1796805420091.jpg', import.meta.url).href;
      case 'HUE-04':
        return new URL('../../assets/images/hue04_archive_gallery_v2_1796725439381.jpg', import.meta.url).href;
      case 'HUE-05':
        return new URL('../../assets/images/hue05_lang_sinh_workshop_v2_1796725440623.jpg', import.meta.url).href;
      case 'HUE-06':
        return new URL('../../assets/images/hue06_nha_ruong_cultural_v2_1796725441123.jpg', import.meta.url).href;
      case 'HUE-07':
        return new URL('../../assets/images/hue07_hue_nature_vista_v2_1796725440972.jpg', import.meta.url).href;
      case 'HUE-08':
        return new URL('../../assets/images/hue_modern_heritage_1796746805025.jpg', import.meta.url).href;
      default:
        return new URL('../../assets/images/hue_map_remaster_v12_1796805413868.jpg', import.meta.url).href;
    }
  }
  if (spec.kind === 'FOOTPRINTS_ZOOM') {
    return new URL('../../assets/images/hue_map_remaster_v12_1796805413868.jpg', import.meta.url).href;
  }
  if (spec.kind === 'PASSPORT_PAGE_TURN') {
    return new URL('../../assets/images/hue_map_remaster_v12_1796805413868.jpg', import.meta.url).href;
  }
  if (spec.kind === 'CLOUD_REVEAL') {
    return pathname.includes('/library')
      ? new URL('../../assets/images/fpt_library_wall_v12_1796805424264.jpg', import.meta.url).href
      : new URL('../../assets/images/fpt_campus_facade_v12_1796805427542.jpg', import.meta.url).href;
  }
  return null;
}

/**
 * Illustrated Cinematic Journey Transition Overlay (V7.0 Part D).
 * - Replaces all text-only gradient/compass slides with genuine illustrated destination artwork
 *   framed by gentle sunlit parting clouds and a sleek caption bar.
 * - Strictly NEVER runs on static Homepage (`/`), Teacher/Admin routes, or initial page load.
 */
export function HeritageJourneyTransition() {
  const location = useLocation();
  const prevPathRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const [activeSpec, setActiveSpec] = useState<JourneyTransitionSpec | null>(null);
  const [activePath, setActivePath] = useState(location.pathname);

  useEffect(() => {
    const prevPath = prevPathRef.current;
    const nextPath = location.pathname;
    prevPathRef.current = nextPath;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const navState = (location.state ?? null) as {
      skipRouteTransition?: boolean;
      arrivalTransportSession?: unknown;
    } | null;
    if (navState?.skipRouteTransition || navState?.arrivalTransportSession) {
      setActiveSpec(null);
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const spec = resolveJourneyTransition(prevPath, nextPath, reducedMotion);
    if (spec.kind === 'NONE') {
      setActiveSpec(null);
      return;
    }

    setActivePath(nextPath);
    setActiveSpec(spec);
    timerRef.current = window.setTimeout(() => {
      setActiveSpec(null);
      timerRef.current = null;
    }, spec.durationMs);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [location.pathname, location.state]);

  if (!activeSpec) return null;

  const isMinimalFade =
    activeSpec.kind === 'SOFT_FADE' ||
    activeSpec.kind === 'FAST_DISSOLVE' ||
    activeSpec.kind === 'SOFT_DISSOLVE' ||
    activeSpec.kind === 'REDUCED_FADE';

  if (isMinimalFade) {
    return (
      <div
        data-testid="heritage-journey-transition"
        data-transition-kind={activeSpec.kind}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[150] bg-[#FFF8E8]/55 transition-opacity duration-200"
      />
    );
  }

  const artwork = resolveDestinationArtwork(activeSpec, activePath);

  return (
    <div
      data-testid="heritage-journey-transition"
      data-transition-kind={activeSpec.kind}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[150] flex items-center justify-center overflow-hidden bg-[#D9EFE5]"
    >
      <style>{`
        @keyframes hj-art-zoom {
          0% { transform: scale(1.09); opacity: 0.72; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes hj-cloud-left {
          0% { transform: translateX(0%); opacity: 0.94; }
          100% { transform: translateX(-62%); opacity: 0; }
        }
        @keyframes hj-cloud-right {
          0% { transform: translateX(0%); opacity: 0.94; }
          100% { transform: translateX(62%); opacity: 0; }
        }
        .hj-art-zoom { animation: hj-art-zoom 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .hj-cloud-left { animation: hj-cloud-left 0.82s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .hj-cloud-right { animation: hj-cloud-right 0.82s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
      `}</style>

      {/* Full-bleed Illustrated Destination Artwork */}
      {artwork && (
        <img
          src={artwork}
          alt={activeSpec.headline || 'Cảnh di sản sắp mở ra'}
          className="hj-art-zoom absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* Soft cream vignette around edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,248,232,0.12) 0%, rgba(28,64,53,0.12) 60%, rgba(20,48,39,0.68) 100%)',
        }}
      />

      {/* Parting Morning Clouds */}
      <div
        aria-hidden="true"
        className="hj-cloud-left pointer-events-none absolute inset-y-0 left-0 w-1/2"
        style={{
          background:
            'radial-gradient(circle at 75% 50%, rgba(255,252,243,0.95) 0%, rgba(235,246,242,0.88) 55%, rgba(235,246,242,0) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="hj-cloud-right pointer-events-none absolute inset-y-0 right-0 w-1/2"
        style={{
          background:
            'radial-gradient(circle at 25% 50%, rgba(255,252,243,0.95) 0%, rgba(235,246,242,0.88) 55%, rgba(235,246,242,0) 100%)',
        }}
      />

      {/* Compact Destination Title Ribbon at Bottom */}
      <div className="relative z-10 mt-auto mb-8 flex w-full max-w-2xl items-center justify-between gap-4 rounded-2xl border border-[#F4C76A]/70 bg-[#FFF8E8]/94 px-5 py-3.5 text-[#1F4237] shadow-[0_16px_38px_rgba(20,48,39,0.3)] mx-4">
        <div className="min-w-0">
          <p
            className="truncate text-base font-black text-[#1F4237] sm:text-lg"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            {activeSpec.headline}
          </p>
          {activeSpec.subtitle && (
            <p className="truncate text-xs font-semibold text-[#357D68] sm:text-sm">
              {activeSpec.subtitle}
            </p>
          )}
        </div>

        {activeSpec.skippable && (
          <button
            type="button"
            data-testid="transition-skip-btn"
            onClick={() => setActiveSpec(null)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#357D68] px-3 py-1.5 text-xs font-extrabold text-[#FFF8E8] hover:bg-[#276351]"
          >
            <span>Bỏ qua</span>
            <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export function HeritageSuspenseScreen({
  title = 'Đang mở không gian di sản...',
  subtitle = 'Vui lòng chờ trong giây lát',
  testId,
}: {
  title?: string;
  subtitle?: string;
  testId?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid={testId}
      className="flex min-h-[55vh] w-full flex-col items-center justify-center bg-[#FFF8E8] px-6 py-12 text-center text-[#1F4237]"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#D9EFE5] border-t-[#357D68]" />
      <p
        className="mt-4 text-base font-black text-[#1F4237]"
        style={{ fontFamily: "'Lora', Georgia, serif" }}
      >
        {title}
      </p>
      <p className="mt-1 text-xs font-semibold text-[#5C7A70]">{subtitle}</p>
    </div>
  );
}

