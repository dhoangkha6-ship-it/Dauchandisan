import type { ReactNode } from 'react';

export interface SceneTransitionProps {
  sceneKey: string;
  reducedMotion?: boolean;
  children: ReactNode;
}

export function SceneTransition({
  sceneKey,
  reducedMotion = false,
  children,
}: SceneTransitionProps) {
  return (
    <div
      key={sceneKey}
      data-scene-key={sceneKey}
      className={reducedMotion ? '' : 'transition-opacity duration-300 ease-out'}
    >
      {children}
    </div>
  );
}
