import { LIBRARY_SCENE_METADATA } from './LibrarySceneConfig';

export interface LibraryEnvironmentProps {
  reducedMotion: boolean;
}

const SUNLIT_DUST_MOTES = [
  { id: 'd1', left: '16%', top: '34%', size: 5, delay: '0s', duration: '8.5s' },
  { id: 'd2', left: '22%', top: '48%', size: 4, delay: '-2.2s', duration: '9.8s' },
  { id: 'd3', left: '29%', top: '39%', size: 6, delay: '-4.4s', duration: '10.5s' },
  { id: 'd4', left: '34%', top: '56%', size: 4, delay: '-1.5s', duration: '9.2s' },
  { id: 'd5', left: '24%', top: '63%', size: 5, delay: '-5.8s', duration: '11s' },
  { id: 'd6', left: '41%', top: '44%', size: 4, delay: '-3.1s', duration: '8.8s' },
];

/**
 * Multi-Layer Library Environment (Layers 01–03, Layer 07 Foreground Depth, Layer 08 Atmosphere).
 * Renders the sunlit wooden Vietnamese school library architecture, warm diagonal window sunbeams,
 * gentle floating dust motes in the sunlight zone, and subtle foreground foliage depth framing.
 */
export function LibraryEnvironment({ reducedMotion }: LibraryEnvironmentProps) {
  return (
    <>
      {/* LAYERS 01–03: Interior Architecture (Walls, Tall Windows, Ceiling Beams, Distant Shelves & Walkable Wood Floor) */}
      <img
        src={LIBRARY_SCENE_METADATA.assets.interiorBg}
        alt="Không gian Thư viện FPT School Huế"
        draggable={false}
        className="pointer-events-none absolute inset-0 z-[1] h-full w-full object-cover object-center"
      />

      {/* LAYER 08A: Warm Natural Morning Sunbeams from Left Arched Windows */}
      <div
        aria-hidden="true"
        data-testid="library-atmosphere-sunbeams"
        className="lib-sunbeam-breathe pointer-events-none absolute inset-0 z-[72]"
        style={{
          background:
            'linear-gradient(122deg, rgba(255, 232, 168, 0.22) 0%, rgba(255, 224, 150, 0.1) 28%, transparent 56%)',
        }}
      />

      {/* LAYER 08B: Quiet Sunlit Dust Motes (strictly inside window light region) */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          data-testid="library-atmosphere-dust"
          className="pointer-events-none absolute inset-0 z-[73] overflow-hidden"
        >
          {SUNLIT_DUST_MOTES.map((mote) => (
            <span
              key={mote.id}
              className="lib-dust-float absolute rounded-full bg-[#fff5cf]"
              style={{
                left: mote.left,
                top: mote.top,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                boxShadow: '0 0 8px 2px rgba(255, 229, 148, 0.65)',
                animationDelay: mote.delay,
                animationDuration: mote.duration,
              }}
            />
          ))}
        </div>
      )}

      {/* LAYER 07: Foreground Depth Props (Subtle swaying indoor leaf silhouette bottom-left + warm book nook depth) */}
      <div
        aria-hidden="true"
        data-testid="library-foreground-depth"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[75] flex items-end justify-between"
      >
        {/* Subtle bottom-left indoor plant canopy sway for foreground parallax depth */}
        <svg
          viewBox="0 0 180 120"
          className="lib-leaf-sway h-24 w-36 opacity-85 sm:h-32 sm:w-48"
        >
          <path
            d="M14 120 C24 88, 52 60, 96 42 C66 64, 48 92, 44 120 Z"
            fill="#3e6b38"
          />
          <path
            d="M0 120 C8 76, 26 42, 62 18 C36 52, 24 82, 22 120 Z"
            fill="#4f8145"
          />
          <path
            d="M36 120 C56 96, 88 82, 128 76 C92 92, 68 106, 58 120 Z"
            fill="#2f562c"
          />
        </svg>

        {/* Subtle warm vignette along bottom edge so floor meets HUD cleanly */}
        <div
          className="h-10 flex-1"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, rgba(28, 18, 8, 0.16) 100%)',
          }}
        />
      </div>
    </>
  );
}
