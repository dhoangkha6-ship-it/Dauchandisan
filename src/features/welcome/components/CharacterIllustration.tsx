import { useState } from 'react';
import { WELCOME_SCENE_LAYERS } from '../config/welcome.config';
import { SceneLayer } from './SceneLayer';

/**
 * Renders Layer 07 (soft contact shadow) and Layer 08 (independent Chibi explorer duo sprite)
 * with subtle natural breathing motion and mid-foreground 2.5D depth parallax.
 */
export function CharacterIllustration() {
  const [spriteFailed, setSpriteFailed] = useState(false);

  const shadowLayer = WELCOME_SCENE_LAYERS.find((l) => l.id === 'layer-07-character-shadow')!;
  const charLayer = WELCOME_SCENE_LAYERS.find((l) => l.id === 'layer-08-explorer-characters')!;

  if (spriteFailed || !charLayer.filePath) {
    return null;
  }

  return (
    <>
      {/* Layer 07: Soft Ambient Ground Shadow */}
      <SceneLayer layer={shadowLayer} className="hidden sm:block">
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(16, 48, 34, 0.34) 0%, rgba(16, 48, 34, 0.14) 52%, rgba(16, 48, 34, 0) 78%)',
          }}
        />
      </SceneLayer>

      {/* Layer 08: Independent Brand Explorer Duo Sprite */}
      <SceneLayer
        layer={charLayer}
        className="!left-1/2 !-translate-x-1/2 sm:!left-[0.8%] sm:!translate-x-0 !w-[270px] sm:!w-[clamp(260px,36vw,560px)]"
      >
        <img
          src={charLayer.filePath}
          alt="Hai nhân vật học sinh khám phá di sản"
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setSpriteFailed(true)}
          className="welcome-character-idle"
        />
      </SceneLayer>
    </>
  );
}
