import { SceneTransition } from '../../../components/animation/SceneTransition';

export interface WelcomeTransitionProps {
  active: boolean;
  reducedMotion: boolean;
}

/**
 * Warm bright daylight transition curtain reusing Phase 01's SceneTransition
 * when navigating cleanly from `/` to `/welcome`, `/login`, or `/about`.
 */
export function WelcomeTransition({ active, reducedMotion }: WelcomeTransitionProps) {
  if (!active) return null;

  return (
    <SceneTransition sceneKey="welcome-exit-curtain" reducedMotion={reducedMotion}>
      <div
        role="status"
        aria-live="polite"
        aria-label="Đang mở hành trình"
        className={[
          'fixed inset-0 z-[55] flex items-center justify-center bg-[#fff8eb]/88 backdrop-blur-[3px]',
          reducedMotion ? '' : 'transition-opacity duration-300',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className="rounded-full border border-[#e2c48c] bg-[#fffdf7] px-5 py-2 text-sm font-semibold text-[#5a391a] shadow-sm">
          Đang mở hành trình...
        </span>
      </div>
    </SceneTransition>
  );
}
