import { Footprints } from 'lucide-react';
import { LIBRARY_LANDMARKS } from './LibrarySceneConfig';

export interface LibraryPortalProps {
  isNearDoor: boolean;
  onWalkToDoor: () => void;
}

/**
 * Khu vực A – Cửa thư viện (Physical Walk-Through Return Portal to FPT School Huế, Section 21).
 * Strictly NO 'Lối ra' or 'Ra khỏi thư viện' HUD button!
 * Instead renders an integrated wooden doorway floor mat / sunlight threshold on the floor:
 * walking across it (WASD/Arrows or clicking the doorway threshold) saves progress and returns
 * naturally outside the library entrance in `/student/school?from=library`.
 */
export function LibraryPortal({ isNearDoor, onWalkToDoor }: LibraryPortalProps) {
  return (
    <div
      data-testid="library-school-door-portal"
      data-near={isNearDoor ? 'true' : 'false'}
      style={{
        left: `${LIBRARY_LANDMARKS.schoolDoorPortal.x}%`,
        top: `${LIBRARY_LANDMARKS.schoolDoorPortal.y}%`,
        zIndex: 16,
      }}
      className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 select-none"
    >
      <button
        type="button"
        data-testid="library-door-threshold"
        onClick={(e) => {
          e.stopPropagation();
          onWalkToDoor();
        }}
        aria-label="Cửa thư viện trở ra sân trường FPT School Huế"
        title="Bước qua cửa thư viện để trở ra sân trường"
        className="group relative flex flex-col items-center cursor-pointer focus:outline-none"
      >
        {/* Subtle inlaid wooden welcome mat / sunlit doorway threshold on floor */}
        <span
          aria-hidden="true"
          className={`flex h-9 w-24 items-center justify-center rounded-[100%] border-2 transition-all sm:h-10 sm:w-28 ${
            isNearDoor
              ? 'border-[#e8a838] bg-[#fef3c7]/55 shadow-[0_0_18px_4px_rgba(245,180,60,0.45)] scale-105'
              : 'border-[#c69d54]/75 bg-[#f7e5b8]/35 group-hover:border-[#e59a24] group-hover:bg-[#fef3c7]/50'
          }`}
        >
          <Footprints
            className={`h-4 w-4 transition ${
              isNearDoor ? 'text-[#8a4708]' : 'text-[#7c5620]/80 group-hover:text-[#8a4708]'
            }`}
            aria-hidden="true"
          />
        </span>

        {/* Environmental floor caption visible only on proximity or hover — NEVER a big exit button */}
        <span
          className={`pointer-events-none mt-0.5 whitespace-nowrap rounded-md border border-[#d6b87c]/90 bg-[#fffaf0]/92 px-2 py-0.5 text-[10px] font-bold text-[#5c4019] shadow-xs transition-opacity ${
            isNearDoor ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
          }`}
        >
          Cửa sân trường
        </span>
      </button>
    </div>
  );
}
