import { useState } from 'react';
import { WELCOME_SCENE_LAYERS } from '../config/welcome.config';
import { SceneLayer } from './SceneLayer';

const WATER_GLINTS = [
  { left: '14%', top: '28%', width: '58px', delay: '0s' },
  { left: '34%', top: '42%', width: '74px', delay: '1.2s' },
  { left: '52%', top: '24%', width: '50px', delay: '2.1s' },
  { left: '26%', top: '62%', width: '82px', delay: '0.7s' },
  { left: '64%', top: '54%', width: '62px', delay: '1.8s' },
  { left: '42%', top: '76%', width: '68px', delay: '2.9s' },
];

export function EnvironmentRenderer() {
  const [landscapeFailed, setLandscapeFailed] = useState(false);
  const [boatFailed, setBoatFailed] = useState(false);

  const landscapeLayer = WELCOME_SCENE_LAYERS.find((l) => l.id === 'layer-00-clean-landscape')!;
  const cloudsLayer = WELCOME_SCENE_LAYERS.find((l) => l.id === 'layer-01-clouds-sunlight')!;
  const waterLayer = WELCOME_SCENE_LAYERS.find((l) => l.id === 'layer-05-water-surface')!;
  const boatLayer = WELCOME_SCENE_LAYERS.find((l) => l.id === 'layer-06-sailing-boat')!;

  return (
    <>
      {/* Layer 00: Clean Vietnamese Heritage Panorama (no UI, characters, or text baked in) */}
      <SceneLayer layer={landscapeLayer}>
        {!landscapeFailed && landscapeLayer.filePath ? (
          <img
            src={landscapeLayer.filePath}
            alt=""
            referrerPolicy="no-referrer"
            decoding="async"
            fetchPriority="high"
            onError={() => setLandscapeFailed(true)}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-[#49aef7] via-[#8fd5ff] to-[#67bfae]" />
        )}
      </SceneLayer>

      {/* Layer 01: Independent Soft Drifting Sky Clouds */}
      <SceneLayer layer={cloudsLayer}>
        <div className="welcome-cloud welcome-cloud--one" />
        <div className="welcome-cloud welcome-cloud--two" />
        <div className="welcome-cloud welcome-cloud--three" />
      </SceneLayer>

      {/* Layer 05: Gentle Sunlit Water Shimmer confined strictly to the river channel */}
      <SceneLayer layer={waterLayer} className="hidden sm:block">
        {WATER_GLINTS.map((glint, index) => (
          <span
            key={index}
            className="welcome-water-glint"
            style={{
              left: glint.left,
              top: glint.top,
              width: glint.width,
              animationDelay: glint.delay,
            }}
          />
        ))}
      </SceneLayer>

      {/* Layer 06: Independent Traditional Wooden Junk Boat gliding gently on the open river */}
      {!boatFailed && boatLayer.filePath && (
        <SceneLayer layer={boatLayer} className="hidden sm:block">
          <img
            src={boatLayer.filePath}
            alt=""
            referrerPolicy="no-referrer"
            decoding="async"
            onError={() => setBoatFailed(true)}
            className="welcome-boat-motion"
          />
        </SceneLayer>
      )}
    </>
  );
}
