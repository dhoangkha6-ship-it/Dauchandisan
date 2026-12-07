import { useState } from 'react';
import { WELCOME_SCENE_LAYERS } from '../config/welcome.config';
import { SceneLayer } from './SceneLayer';

const SUNLIT_MOTES = [
  { left: '16%', top: '26%', size: 8, delay: '0s', duration: '9.2s' },
  { left: '34%', top: '18%', size: 6, delay: '1.6s', duration: '11.4s' },
  { left: '62%', top: '22%', size: 7, delay: '0.9s', duration: '10.6s' },
  { left: '78%', top: '34%', size: 6, delay: '2.4s', duration: '12.1s' },
  { left: '48%', top: '44%', size: 5, delay: '3.1s', duration: '9.8s' },
  { left: '25%', top: '52%', size: 7, delay: '1.9s', duration: '11.0s' },
];

/**
 * Renders Layer 09 (independent foreground sunlit leaves & lotus cluster swaying from natural anchor points)
 * and Layer 10 (warm golden sunlight glow & drifting atmospheric motes).
 */
export function AtmosphericEffects() {
  const [leavesFailed, setLeavesFailed] = useState(false);
  const [lotusFailed, setLotusFailed] = useState(false);

  const leavesLayer = WELCOME_SCENE_LAYERS.find((l) => l.id === 'layer-09a-leaves-top-left')!;
  const lotusLayer = WELCOME_SCENE_LAYERS.find((l) => l.id === 'layer-09b-lotus-foreground')!;
  const atmosphereLayer = WELCOME_SCENE_LAYERS.find((l) => l.id === 'layer-10-atmospheric-effects')!;

  return (
    <>
      {/* Layer 09a: Overhanging Sunlit Leaves Top-Left */}
      {!leavesFailed && leavesLayer.filePath && (
        <SceneLayer layer={leavesLayer} className="hidden md:block">
          <img
            src={leavesLayer.filePath}
            alt=""
            referrerPolicy="no-referrer"
            decoding="async"
            onError={() => setLeavesFailed(true)}
            className="welcome-leaves-sway"
          />
        </SceneLayer>
      )}

      {/* Layer 09b: Blooming Pink Lotus & Lily Pads Foreground Right */}
      {!lotusFailed && lotusLayer.filePath && (
        <SceneLayer layer={lotusLayer} className="hidden sm:block">
          <img
            src={lotusLayer.filePath}
            alt=""
            referrerPolicy="no-referrer"
            decoding="async"
            onError={() => setLotusFailed(true)}
            className="welcome-lotus-sway [mask-image:linear-gradient(to_right,transparent_0%,black_20%,black_100%)]"
          />
        </SceneLayer>
      )}

      {/* Layer 10: Warm Sunbeam & Floating Atmospheric Motes */}
      <SceneLayer layer={atmosphereLayer}>
        <div className="welcome-sunbeams" />
        {SUNLIT_MOTES.map((mote, index) => (
          <span
            key={index}
            className="welcome-mote"
            style={{
              left: mote.left,
              top: mote.top,
              width: `${mote.size}px`,
              height: `${mote.size}px`,
              animationDelay: mote.delay,
              animationDuration: mote.duration,
            }}
          />
        ))}
      </SceneLayer>
    </>
  );
}
