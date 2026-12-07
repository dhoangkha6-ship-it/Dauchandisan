import type { CSSProperties, ReactNode } from 'react';
import type { SceneLayerConfig } from '../types/welcome.types';

export interface SceneLayerProps {
  layer: SceneLayerConfig;
  className?: string;
  children?: ReactNode;
}

/**
 * Reusable data-driven Scene Layer container driven by WELCOME_SCENE_LAYERS config.
 * Enforces non-blocking pointer-events and independent CSS parallax depth (--layer-depth).
 */
export function SceneLayer({ layer, className = '', children }: SceneLayerProps) {
  if (!layer.visible) return null;

  const style: CSSProperties & { '--layer-depth': string } = {
    left: layer.position.left,
    right: layer.position.right,
    top: layer.position.top,
    bottom: layer.position.bottom,
    width: layer.width,
    height: layer.height,
    zIndex: layer.zIndex,
    transformOrigin: layer.anchor,
    '--layer-depth': String(layer.parallaxFactor),
  };

  return (
    <div
      data-scene-layer={layer.id}
      data-layer-order={layer.layerOrder}
      aria-hidden="true"
      className={`welcome-scene-layer ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
