import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { InteractionPrompt } from '../../components/game/InteractionPrompt';
import { computeLibraryDepthZ, computeLibraryPerspectiveScale } from './LibraryCollisionMap';
import { LIBRARY_LANDMARKS, LIBRARY_SCENE_METADATA } from './LibrarySceneConfig';

export interface LibraryNPCProps {
  isNear: boolean;
  isTalking: boolean;
  facingLeft: boolean;
  missionCompleted: boolean;
  reducedMotion: boolean;
  onInteract: () => void;
}

/**
 * Layer 05 – Librarian NPC (Quản thủ thư viện, Section 11).
 * Stands warmly behind/beside the Passport Counter with subtle idle breathing,
 * natural randomized blinking, head/body talk sway, mission '!' indicator before completion,
 * and proximity 'Trò chuyện' InteractionPrompt (never auto-opens dialogue!).
 */
export function LibraryNPC({
  isNear,
  isTalking,
  facingLeft,
  missionCompleted,
  reducedMotion,
  onInteract,
}: LibraryNPCProps) {
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      setIsBlinking(false);
      return;
    }

    let timeoutId: number | null = null;
    let closeId: number | null = null;

    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2800;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        closeId = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 145);
      }, delay);
    };

    scheduleBlink();
    return () => {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (closeId !== null) window.clearTimeout(closeId);
    };
  }, [reducedMotion]);

  // Visual sprite stands slightly behind desk depth Z so counter naturally occludes waist/skirt;
  // Floating head/nameplate interaction anchor sits above desk Z so clicks are never intercepted.
  const npcDepthZ = computeLibraryDepthZ(LIBRARY_LANDMARKS.librarianNpc.y) - 2;
  const npcScale = computeLibraryPerspectiveScale(LIBRARY_LANDMARKS.librarianNpc.y) * 1.02;

  return (
    <>
      {/* Visual Librarian Sprite (naturally occluded behind desk) */}
      <div
        data-depth-z={npcDepthZ}
        data-talking={isTalking ? 'true' : 'false'}
        style={{
          left: `${LIBRARY_LANDMARKS.librarianNpc.x}%`,
          top: `${LIBRARY_LANDMARKS.librarianNpc.y}%`,
          zIndex: npcDepthZ,
          transform: `translate(-50%, -92%) scale(${npcScale})`,
        }}
        className="pointer-events-none absolute flex flex-col items-center select-none"
      >
        <div
          className={`relative w-[108px] sm:w-[130px] ${
            isTalking
              ? 'lib-librarian-talk'
              : isNear
                ? 'lib-librarian-wave'
                : 'lib-librarian-idle'
          }`}
          style={{
            transform: facingLeft ? 'scaleX(-1)' : 'scaleX(1)',
          }}
        >
          <img
            src={LIBRARY_SCENE_METADATA.assets.librarianNpc}
            alt="Quản thủ thư viện FPT School Huế"
            draggable={false}
            className="relative w-full h-auto object-contain drop-shadow-[0_6px_12px_rgba(30,18,6,0.24)]"
          />

          {/* Subtle Eye-Blink Eyelid Overlay calibrated to librarian eye level */}
          {isBlinking && (
            <svg
              aria-hidden="true"
              viewBox="0 0 100 135"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <path
                d="M36 33 Q42 36 48 33"
                fill="none"
                stroke="#4a2c16"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M54 33 Q60 36 66 33"
                fill="none"
                stroke="#4a2c16"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>
      </div>

      {/* Unobstructed Clickable Librarian Interaction Target + Nameplate + '!' Indicator above desk */}
      <div
        style={{
          left: `${LIBRARY_LANDMARKS.librarianNpc.x}%`,
          top: `${LIBRARY_LANDMARKS.librarianNpc.y - 22}%`,
          zIndex: 62,
          transform: 'translate(-50%, -20%)',
        }}
        className="absolute flex flex-col items-center select-none"
      >
        {!missionCompleted && !isTalking && (
          <div
            aria-label="Có nhiệm vụ tại Quản thủ thư viện"
            data-testid="librarian-mission-badge"
            className="mb-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#9a4d06] bg-gradient-to-b from-[#ffe066] to-[#f59e0b] font-display text-sm font-black text-[#431c03] shadow-[0_4px_10px_rgba(32,18,6,0.3)]"
          >
            !
          </div>
        )}

        {isNear && !isTalking && (
          <div className="mb-1">
            <InteractionPrompt
              testId="librarian-talk-btn"
              label="Trò chuyện [E]"
              icon={<MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={onInteract}
            />
          </div>
        )}

        <button
          type="button"
          data-testid="library-npc-librarian"
          data-talking={isTalking ? 'true' : 'false'}
          onClick={(e) => {
            e.stopPropagation();
            onInteract();
          }}
          aria-label="Trò chuyện với Quản thủ thư viện"
          className="group flex flex-col items-center cursor-pointer focus:outline-none"
        >
          <span className="h-28 w-28 rounded-2xl transition group-hover:bg-[#fde68a]/15" aria-hidden="true" />
          <span className="-mt-1 rounded-lg border border-[#c69d54] bg-[#fffaf0]/95 px-2.5 py-0.5 text-[10px] font-extrabold text-[#1e3d2f] shadow-sm transition group-hover:border-[#9a5f14] group-hover:bg-[#fff4d6]">
            Quản thủ thư viện
          </span>
        </button>
      </div>
    </>
  );
}
