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
      className="relative min-h-[540px] w-full overflow-hidden rounded-2xl border border-[#c2b394] bg-[#efe6d1]"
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
      {hud ? <div className="relative z-[40]">{hud}</div> : null}

      {/* Main Scene Content */}
      <div className="relative z-[30] p-4 sm:p-6">{children}</div>

      {/* Dialogue Overlay Slot */}
      {dialogue ? <div className="relative z-[40] px-4 pb-4 sm:px-6 sm:pb-6">{dialogue}</div> : null}
    </section>
  );
}
