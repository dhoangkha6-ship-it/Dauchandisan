import type { ReactNode } from 'react';

export interface ParallaxLayerSlot {
  id: string;
  depth: 'background' | 'midground' | 'foreground';
  assetUrl: string | null;
  alt: string;
}

export interface SceneContainerProps {
  sceneId: string;
  title: string;
  layers?: ParallaxLayerSlot[];
  hud?: ReactNode;
  dialogue?: ReactNode;
  children: ReactNode;
}

/**
 * 2D Multi-layer SceneContainer designed to support parallax background/midground/foreground
 * assets in Phase 02+. In Phase 01, renders neutral structural frame without fabricated art.
 */
export function SceneContainer({
  sceneId,
  title,
  layers = [],
  hud,
  dialogue,
  children,
}: SceneContainerProps) {
  return (
    <section
      aria-label={title}
      data-scene-id={sceneId}
      className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#14231d]"
    >
      {/* Multi-layer 2D Parallax Slot Mounts (Background / Midground / Foreground) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {layers.map((layer) => (
          <div
            key={layer.id}
            data-layer-depth={layer.depth}
            className="absolute inset-0"
          />
        ))}
      </div>

      {/* HUD Slot */}
      {hud ? <div className="relative z-[40] shrink-0">{hud}</div> : null}

      {/* Main Full-Viewport Scene Content (V28.3.1: zero wasted margin/padding) */}
      <div className="relative z-[30] flex min-h-0 flex-1 w-full overflow-auto">{children}</div>

      {/* Dialogue Overlay Slot */}
      {dialogue ? <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-[45] px-4 pb-4 sm:px-6 sm:pb-6">{dialogue}</div> : null}
    </section>
  );
}
