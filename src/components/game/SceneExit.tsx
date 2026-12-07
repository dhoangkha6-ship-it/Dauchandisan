import { BookOpen, Lock } from 'lucide-react';
import { InteractionPrompt } from './InteractionPrompt';

export interface SceneExitProps {
  title: string;
  actionLabel: string;
  unlocked: boolean;
  isNear: boolean;
  onInteract: () => void;
  xPercent: number;
  yPercent: number;
  zIndex?: number;
  testId?: string;
}

/**
 * Reusable SceneExit signpost / portal hotspot (used for THƯ VIỆN in FPT School Huế
 * and future heritage doors/portals). Clearly marks transition points and honors mission gating.
 */
export function SceneExit({
  title,
  actionLabel,
  unlocked,
  isNear,
  onInteract,
  xPercent,
  yPercent,
  zIndex = 62,
  testId = 'scene-exit-library',
}: SceneExitProps) {
  return (
    <div
      data-testid={testId}
      data-unlocked={unlocked ? 'true' : 'false'}
      style={{
        left: `${xPercent}%`,
        top: `${yPercent}%`,
        zIndex,
      }}
      className="absolute -translate-x-1/2 -translate-y-full select-none"
    >
      <div className="flex flex-col items-center gap-1.5">
        {/* Heritage wooden signpost plaque */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInteract();
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-xs font-extrabold tracking-wide shadow-[0_6px_14px_rgba(32,18,6,0.3)] transition hover:scale-105 cursor-pointer ${
            unlocked
              ? 'border-[#b97719] bg-[#fff7dc] text-[#5e2d06]'
              : 'border-[#8f7958] bg-[#f7efe0] text-[#5c4a32]'
          }`}
        >
          {unlocked ? (
            <BookOpen className="h-3.5 w-3.5 text-[#c75d0c]" aria-hidden="true" />
          ) : (
            <Lock className="h-3.5 w-3.5 text-[#8a6f44]" aria-hidden="true" />
          )}
          <span>{title}</span>
        </button>

        {/* Contextual CTA when student approaches or mission is ready */}
        {(isNear || unlocked) && (
          <InteractionPrompt
            testId={`${testId}-cta`}
            label={unlocked ? actionLabel : 'Gặp cô giáo trước'}
            variant={unlocked ? 'exit' : 'locked'}
            icon={
              unlocked ? (
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Lock className="h-3 w-3" aria-hidden="true" />
              )
            }
            onClick={onInteract}
          />
        )}

        {/* Subtle glowing doorway floor beacon when unlocked */}
        {unlocked && (
          <span
            aria-hidden="true"
            className="mt-1 h-3 w-12 rounded-[100%] bg-[#fbbf24]/75 shadow-[0_0_16px_4px_rgba(251,191,36,0.75)] animate-pulse"
          />
        )}
      </div>
    </div>
  );
}
