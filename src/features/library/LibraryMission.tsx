import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Circle, Sparkles } from 'lucide-react';
import {
  deriveLibraryMissionObjectives,
  LIBRARY_MISSION_CONFIG,
  type LibraryProgressModel,
} from './LibrarySceneConfig';

export interface LibraryMissionProps {
  progress: LibraryProgressModel;
}

/**
 * Compact Collapsible Library Mission Panel (`INTRO-LIBRARY-001` — Hộ chiếu nhà khám phá, Section 13 & 22).
 * Auto-collapses on narrow mobile viewports so the library remains unobstructed.
 */
export function LibraryMission({ progress }: LibraryMissionProps) {
  const [expanded, setExpanded] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true,
  );

  const objectives = deriveLibraryMissionObjectives(progress);
  const completedCount = objectives.filter((o) => o.done).length;

  return (
    <aside
      aria-label="Nhiệm vụ tại Thư viện"
      data-testid="library-mission-panel"
      data-mission-id={LIBRARY_MISSION_CONFIG.missionId}
      data-mission-status={progress.missionStatus}
      className="w-[180px] rounded-2xl border-2 border-[#c69d54] bg-[#fffaf0] shadow-[0_8px_22px_rgba(32,19,6,0.24)] sm:w-[258px]"
    >
      <button
        type="button"
        data-testid="library-mission-toggle"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-1.5 px-2.5 py-1.5 text-left sm:px-3 sm:py-2 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider text-heritage-green uppercase sm:gap-1.5 sm:text-[11px]">
          <Sparkles className="h-3.5 w-3.5 text-[#d97706]" aria-hidden="true" />
          <span>NHIỆM VỤ</span>
          <span className="rounded-md bg-[#e8f2ec] px-1.5 py-0.5 font-mono text-[10px] font-bold text-heritage-green tabular-nums">
            {completedCount}/{objectives.length}
          </span>
        </span>
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5 text-[#7a5d32]" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-[#7a5d32]" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-[#ebd9b5] px-3 pt-2 pb-2.5">
          <p className="font-display text-xs font-extrabold text-[#3c240c]">
            {LIBRARY_MISSION_CONFIG.shortTitle}
          </p>
          <ul className="mt-2 space-y-1.5">
            {objectives.map((step) => (
              <li
                key={step.id}
                data-testid={`library-mission-step-${step.id}`}
                data-done={step.done ? 'true' : 'false'}
                className={`flex items-start gap-1.5 text-[11px] leading-snug font-semibold sm:text-xs ${
                  step.done ? 'text-heritage-green line-through opacity-80' : 'text-[#4c371b]'
                }`}
              >
                {step.done ? (
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-heritage-green"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c99b4f]"
                    aria-hidden="true"
                  />
                )}
                <span>{step.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
