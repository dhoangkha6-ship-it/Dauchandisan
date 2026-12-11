import { useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  Eye,
  Footprints,
  Hand,
  PartyPopper,
  RotateCw,
  Smile,
  Sparkles,
} from 'lucide-react';
import { CharacterGender } from '../../../domain/types/enums';
import {
  OUTFIT_CATALOG,
  SKIN_TONE_CATALOG,
  HAIR_COLOR_CATALOG,
} from '../config/characterCatalog';
import type {
  CharacterAnimationState,
  CharacterConfigModel,
} from '../types/character.types';
import {
  ChibiSprite2D,
  type Chibi2DDirection,
  type Chibi2DPose,
} from '../../../components/character2d/ChibiSprite2D';

interface CharacterPreviewProps {
  draft: CharacterConfigModel;
  animationState?: CharacterAnimationState;
  onSelectAnimation?: (next: CharacterAnimationState) => void;
  reducedMotion: boolean;
}

const DIRECTION_CYCLE: Chibi2DDirection[] = ['front', 'right', 'back', 'left'];
const DIRECTION_LABELS: Record<Chibi2DDirection, string> = {
  front: 'Mặt trước',
  right: 'Quay phải',
  back: 'Mặt sau',
  left: 'Quay trái',
};

/**
 * Character Studio Interactive 2D Stage (V6.0):
 * - Unified multi-part animated 2D ChibiSprite2D with default FPT School Huế orange polo.
 * - All 6 live preview actions visibly animate the character:
 *   Đứng tự nhiên (IDLE), Vẫy tay (WAVE), Đi bộ (WALK), Quay 4 hướng (TURN), Mỉm cười (SMILE), Ăn mừng (CELEBRATE).
 * - Direct 4-direction rotation buttons so students can inspect FRONT / RIGHT / BACK / LEFT cleanly.
 */
export function CharacterPreview({
  draft,
  onSelectAnimation,
  reducedMotion,
}: CharacterPreviewProps) {
  const [pose, setPose] = useState<Chibi2DPose>('idle');
  const [direction, setDirection] = useState<Chibi2DDirection>('front');
  const [autoTurning, setAutoTurning] = useState(false);

  const outfitMeta =
    OUTFIT_CATALOG.find((item) => item.id === draft.outfitId) ?? OUTFIT_CATALOG[0];
  const skinMeta =
    SKIN_TONE_CATALOG.find((item) => item.id === draft.skinToneId) ?? SKIN_TONE_CATALOG[0];
  const hairMeta =
    HAIR_COLOR_CATALOG.find((item) => item.id === draft.hairColorId) ?? HAIR_COLOR_CATALOG[0];

  useEffect(() => {
    if (!autoTurning || reducedMotion) return;
    const timer = window.setInterval(() => {
      setDirection((prev) => {
        const nextIdx = (DIRECTION_CYCLE.indexOf(prev) + 1) % DIRECTION_CYCLE.length;
        return DIRECTION_CYCLE[nextIdx];
      });
    }, 950);
    return () => window.clearInterval(timer);
  }, [autoTurning, reducedMotion]);

  const handleSelectAction = (nextPose: Chibi2DPose) => {
    setAutoTurning(false);
    setPose(nextPose);
    const mapToAnim: Record<Chibi2DPose, CharacterAnimationState> = {
      idle: 'IDLE',
      walk: 'WALK',
      run: 'RUN',
      wave: 'WAVE',
      talk: 'TALK',
      observe: 'POINT',
      read: 'IDLE',
      interact: 'RECEIVE',
      smile: 'IDLE',
      celebrate: 'CELEBRATE',
      sit: 'SIT',
      pickup: 'RECEIVE',
      point: 'POINT',
    };
    onSelectAnimation?.(mapToAnim[nextPose] ?? 'IDLE');
  };

  const handleTurn4Way = () => {
    if (reducedMotion) {
      const nextIdx = (DIRECTION_CYCLE.indexOf(direction) + 1) % DIRECTION_CYCLE.length;
      setDirection(DIRECTION_CYCLE[nextIdx]);
      return;
    }
    if (autoTurning) {
      setAutoTurning(false);
    } else {
      const nextIdx = (DIRECTION_CYCLE.indexOf(direction) + 1) % DIRECTION_CYCLE.length;
      setDirection(DIRECTION_CYCLE[nextIdx]);
      setAutoTurning(true);
    }
  };

  return (
    <section
      aria-label="Sân khấu xem trước nhân vật 2D"
      className="relative flex h-full min-h-[450px] flex-col justify-between overflow-hidden rounded-[26px] border-2 border-[#d6c29a] bg-gradient-to-b from-[#DFF3FF] via-[#FFF9EC] to-[#F1E6CC] p-4 shadow-[0_14px_34px_rgba(22,36,30,0.1)] sm:p-5"
    >
      {/* Top nameplate + direction pill */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-2xl border border-[#d6c29a] bg-white/92 px-3 py-1.5 shadow-xs">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F58220]" aria-hidden="true" />
          <span className="text-xs font-extrabold text-[#17322b]">
            {draft.displayName.trim() ||
              (draft.gender === CharacterGender.FEMALE ? 'Nữ sinh FPT Huế' : 'Nam sinh FPT Huế')}
          </span>
        </div>

        {/* 4-direction manual selector */}
        <div
          className="inline-flex items-center gap-1 rounded-2xl border border-[#d6c29a] bg-white/92 p-1 shadow-xs"
          role="group"
          aria-label="Chọn góc nhìn 4 hướng"
        >
          {DIRECTION_CYCLE.map((dir) => (
            <button
              key={dir}
              type="button"
              data-testid={`char-dir-${dir}`}
              onClick={() => {
                setAutoTurning(false);
                setDirection(dir);
              }}
              className={`cursor-pointer rounded-xl px-2 py-1 text-[11px] font-extrabold transition ${
                direction === dir
                  ? 'bg-[#357D68] text-[#FFF8E8]'
                  : 'text-[#4B615A] hover:bg-[#EDF6F2]'
              }`}
            >
              {DIRECTION_LABELS[dir]}
            </button>
          ))}
        </div>
      </div>

      {/* Central Illustrated Pedestal Stage */}
      <div className="relative my-3 flex flex-1 flex-col items-center justify-center">
        {/* Soft sunlit archway halo behind character */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-64 w-64 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255,250,234,0.92) 0%, rgba(217,239,229,0.5) 56%, rgba(217,239,229,0) 76%)',
          }}
        />

        {/* Illustrated circular stone courtyard pedestal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 h-11 w-56 rounded-[50%] border-2 border-[#D2BE95] bg-gradient-to-b from-[#F5E9CE] to-[#DFCCA4] shadow-inner"
        />

        <div className="relative z-10 flex items-end justify-center pb-5">
          <ChibiSprite2D
            gender={draft.gender}
            outfitId={draft.outfitId}
            accessoryIds={draft.accessoryIds}
            skinToneId={draft.skinToneId}
            hairStyleId={draft.hairStyleId}
            hairColorId={draft.hairColorId}
            faceId={draft.faceId}
            pose={pose}
            direction={direction}
            sizePx={238}
            reducedMotion={reducedMotion}
            showGroundShadow
          />
        </div>
      </div>

      {/* Live Preview Action Bar (6 interactive animations) + Outfit Summary */}
      <div className="relative z-10 space-y-2.5">
        <div
          className="grid grid-cols-4 gap-1.5 sm:grid-cols-8"
          role="group"
          aria-label="Hành động xem trước nhân vật"
        >
          <button
            type="button"
            data-testid="preview-action-idle"
            onClick={() => handleSelectAction('idle')}
            className={`inline-flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
              pose === 'idle' && !autoTurning
                ? 'border-[#357D68] bg-[#357D68] text-[#FFF8E8]'
                : 'border-[#D9C7A3] bg-white/95 text-[#2F463F] hover:bg-[#EDF6F2]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Đứng</span>
          </button>

          <button
            type="button"
            data-testid="preview-action-wave"
            onClick={() => handleSelectAction('wave')}
            className={`inline-flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
              pose === 'wave'
                ? 'border-[#357D68] bg-[#357D68] text-[#FFF8E8]'
                : 'border-[#D9C7A3] bg-white/95 text-[#2F463F] hover:bg-[#EDF6F2]'
            }`}
          >
            <Hand className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Vẫy tay</span>
          </button>

          <button
            type="button"
            data-testid="preview-action-walk"
            onClick={() => handleSelectAction('walk')}
            className={`inline-flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
              pose === 'walk'
                ? 'border-[#357D68] bg-[#357D68] text-[#FFF8E8]'
                : 'border-[#D9C7A3] bg-white/95 text-[#2F463F] hover:bg-[#EDF6F2]'
            }`}
          >
            <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Đi bộ</span>
          </button>

          <button
            type="button"
            data-testid="preview-action-observe"
            onClick={() => handleSelectAction('observe')}
            className={`inline-flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
              pose === 'observe'
                ? 'border-[#357D68] bg-[#357D68] text-[#FFF8E8]'
                : 'border-[#D9C7A3] bg-white/95 text-[#2F463F] hover:bg-[#EDF6F2]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quan sát</span>
          </button>

          <button
            type="button"
            data-testid="preview-action-read"
            onClick={() => handleSelectAction('read')}
            className={`inline-flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
              pose === 'read'
                ? 'border-[#357D68] bg-[#357D68] text-[#FFF8E8]'
                : 'border-[#D9C7A3] bg-white/95 text-[#2F463F] hover:bg-[#EDF6F2]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Đọc sách</span>
          </button>

          <button
            type="button"
            data-testid="preview-action-turn"
            onClick={handleTurn4Way}
            className={`inline-flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
              autoTurning
                ? 'border-[#F58220] bg-[#F58220] text-white'
                : 'border-[#D9C7A3] bg-white/95 text-[#2F463F] hover:bg-[#EDF6F2]'
            }`}
          >
            <RotateCw className={`h-3.5 w-3.5 ${autoTurning ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>4 hướng</span>
          </button>

          <button
            type="button"
            data-testid="preview-action-smile"
            onClick={() => handleSelectAction('smile')}
            className={`inline-flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
              pose === 'smile'
                ? 'border-[#357D68] bg-[#357D68] text-[#FFF8E8]'
                : 'border-[#D9C7A3] bg-white/95 text-[#2F463F] hover:bg-[#EDF6F2]'
            }`}
          >
            <Smile className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mỉm cười</span>
          </button>

          <button
            type="button"
            data-testid="preview-action-celebrate"
            onClick={() => handleSelectAction('celebrate')}
            className={`inline-flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
              pose === 'celebrate'
                ? 'border-[#E6932C] bg-[#E6932C] text-white'
                : 'border-[#D9C7A3] bg-white/95 text-[#2F463F] hover:bg-[#EDF6F2]'
            }`}
          >
            <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ăn mừng</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2D3B2] bg-white/90 px-3.5 py-2 text-[11px] text-[#355249]">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <Sparkles className="h-3.5 w-3.5 text-[#F58220]" aria-hidden="true" />
            <span>{outfitMeta.label}</span>
          </span>
          <span className="font-medium text-[#5E7069]">
            Da: {skinMeta.label} · Tóc: {hairMeta.label} · {draft.accessoryIds.length} phụ kiện
          </span>
        </div>
      </div>
    </section>
  );
}
