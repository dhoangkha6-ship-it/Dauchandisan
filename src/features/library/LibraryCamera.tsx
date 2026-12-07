import type { ReactNode } from 'react';

export interface LibraryCameraProps {
  reducedMotion: boolean;
  tabHidden: boolean;
  children: ReactNode;
}

/**
 * Calm Wide-to-Main Library Camera Wrapper (Section 8 & 23).
 * Performs a subtle 620ms ease-out initial reveal without screen shake or distracting panning,
 * and pauses ambient animations when tab is hidden or Reduced Motion is enabled.
 */
export function LibraryCamera({ reducedMotion, tabHidden, children }: LibraryCameraProps) {
  return (
    <div
      data-testid="library-camera-rig"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
      className={`relative h-full w-full overflow-hidden ${
        reducedMotion ? '' : 'lib-camera-reveal'
      }`}
    >
      {children}
    </div>
  );
}
