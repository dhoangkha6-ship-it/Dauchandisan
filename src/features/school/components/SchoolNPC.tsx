import { CheckCircle2, MessageCircle } from 'lucide-react';
import { CharacterGender } from '../../../domain/types/enums';
import { CharacterRenderer } from '../../../components/game/CharacterRenderer';
import { InteractionPrompt } from '../../../components/game/InteractionPrompt';
import type { CharacterAnimationState } from '../../character/types/character.types';

export interface SchoolNPCProps {
  xPercent: number;
  yPercent: number;
  scale: number;
  zIndex: number;
  isNear: boolean;
  isTalking: boolean;
  dialogueCompleted: boolean;
  facing: 'left' | 'right';
  reducedMotion: boolean;
  onInteract: () => void;
}

const TEACHER_BASE_CONFIG = {
  gender: CharacterGender.FEMALE,
  skinToneId: 'skin_natural' as const,
  hairColorId: 'hair_chestnut' as const,
  faceId: 'face_cheerful' as const,
  accessoryIds: [],
  displayName: 'Cô giáo hướng dẫn',
};

/**
 * FPT School Huế Guide Teacher NPC built strictly on top of the shared 2.5D Character Engine
 * (`rigOverride="teacher"` derived from approved `giao-vien-khong-logo` reference).
 * Supports IDLE, periodic BLINK, welcoming WAVE when student approaches, and TALK during dialogue.
 */
export function SchoolNPC({
  xPercent,
  yPercent,
  scale,
  zIndex,
  isNear,
  isTalking,
  dialogueCompleted,
  facing,
  reducedMotion,
  onInteract,
}: SchoolNPCProps) {
  const npcAnimState: CharacterAnimationState = isTalking
    ? 'TALK'
    : isNear && !dialogueCompleted
      ? 'WAVE'
      : 'IDLE';

  return (
    <div
      data-testid="school-npc-teacher"
      data-animation={npcAnimState}
      style={{
        left: `${xPercent}%`,
        top: `${yPercent}%`,
        zIndex,
        transform: `translate(-50%, -100%) scale(${scale})`,
        transformOrigin: '50% 100%',
      }}
      className="absolute select-none"
    >
      <div className="relative flex flex-col items-center">
        {/* Quest Indicator & Contextual Interaction Prompt */}
        <div className="mb-1 flex flex-col items-center gap-1">
          {!dialogueCompleted ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onInteract();
              }}
              aria-label="Cô giáo hướng dẫn có nhiệm vụ mới"
              data-testid="npc-quest-badge"
              className="school-quest-float flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#8a3e05] bg-gradient-to-b from-[#ffd55c] to-[#f58a14] text-base font-black text-[#3a1602] shadow-[0_4px_12px_rgba(32,16,4,0.34)] cursor-pointer"
            >
              !
            </button>
          ) : (
            <span
              data-testid="npc-quest-done"
              title="Đã nhận nhiệm vụ"
              className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#16422c] bg-[#e6f7ec] text-heritage-green shadow-sm"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          )}

          {isNear && !isTalking && (
            <InteractionPrompt
              testId="npc-talk-prompt"
              label={dialogueCompleted ? 'Nghe lại hướng dẫn' : 'Trò chuyện'}
              icon={<MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />}
              variant="npc"
              onClick={onInteract}
            />
          )}
        </div>

        {/* Clickable Teacher Character Sprite using Shared Articulated Character Engine */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInteract();
          }}
          aria-label="Trò chuyện với Cô giáo hướng dẫn"
          className="group relative h-[210px] w-[158px] cursor-pointer focus:outline-none sm:h-[248px] sm:w-[186px]"
        >
          <CharacterRenderer
            config={TEACHER_BASE_CONFIG}
            rigOverride="teacher"
            animationState={npcAnimState}
            facing={facing}
            isTalking={isTalking}
            enableBlink
            showShadow
            showAura={false}
            reducedMotion={reducedMotion}
            size="fill"
            className="transition-transform duration-150 group-hover:scale-[1.03]"
          />
        </button>

        {/* Subtle Ground Nameplate */}
        <span className="mt-0.5 rounded-lg border border-[#d6be90] bg-[#fffaf0]/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#3c2810] shadow-xs whitespace-nowrap">
          Cô giáo hướng dẫn
        </span>
      </div>
    </div>
  );
}
