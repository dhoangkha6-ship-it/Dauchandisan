import { BookOpen, Play } from 'lucide-react';
import { WELCOME_CONFIG } from '../config/welcome.config';

export interface WelcomeCTAProps {
  isAuthenticated: boolean;
  isTransitioning: boolean;
  onStartJourney: () => void;
  onViewAbout: () => void;
}

/**
 * Layer 12 — Real Interactive Primary & Secondary Game CTA Buttons.
 * Built strictly with HTML/CSS (zero image hotspots) with crisp tactile hover/pressed physics.
 */
export function WelcomeCTA({
  isAuthenticated,
  isTransitioning,
  onStartJourney,
  onViewAbout,
}: WelcomeCTAProps) {
  return (
    <div className="pointer-events-auto flex flex-col items-center gap-3 sm:gap-3.5">
      <button
        type="button"
        data-start="true"
        disabled={isTransitioning}
        onClick={onStartJourney}
        className="welcome-cta-primary flex min-h-[52px] min-w-[248px] items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-7 py-3 text-base font-extrabold tracking-tight sm:min-h-[58px] sm:min-w-[292px] sm:px-9 sm:text-lg disabled:opacity-75 cursor-pointer"
      >
        <Play className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
        <span>
          {isTransitioning
            ? 'Đang mở hành trình...'
            : isAuthenticated
              ? 'Tiếp tục hành trình'
              : WELCOME_CONFIG.primaryCtaLabel}
        </span>
      </button>

      <button
        type="button"
        disabled={isTransitioning}
        onClick={onViewAbout}
        className="welcome-cta-secondary flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2 text-xs font-bold sm:px-6 sm:text-sm disabled:opacity-75 cursor-pointer"
      >
        <BookOpen className="h-4 w-4 shrink-0 text-[#73421a]" aria-hidden="true" />
        <span>{WELCOME_CONFIG.secondaryCtaLabel}</span>
      </button>
    </div>
  );
}
