import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  HelpCircle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ChibiSprite2D,
  type SpriteArchetype2D,
} from '../../../components/character2d/ChibiSprite2D';

/**
 * Brief daylight station arrival banner that auto-collapses so the 2D scene stays unobstructed.
 */
export function ArrivalStationBanner({
  stationNumber,
  title,
  subtitle,
  visible,
  onDismiss,
}: {
  stationNumber: string;
  title: string;
  subtitle: string;
  visible: boolean;
  onDismiss: () => void;
}) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setFading(false);
    const fadeTimer = window.setTimeout(() => setFading(true), 2900);
    const hideTimer = window.setTimeout(() => onDismiss(), 3400);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible, onDismiss]);

  if (!visible) return null;

  return (
    <div
      data-testid="guided-arrival-banner"
      onClick={onDismiss}
      className={`pointer-events-auto fixed top-36 left-1/2 z-30 w-[min(92vw,580px)] -translate-x-1/2 cursor-pointer rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 px-6 py-4 text-center shadow-[0_18px_40px_rgba(36,58,54,0.16)] transition-opacity duration-400 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <p className="text-sm font-extrabold uppercase tracking-wider text-[#28584C]">
        Trạm {stationNumber} · Hành trình Khám phá 2D
      </p>
      <h1 className="v5-mission-title mt-1 font-bold text-[#243A36]">{title}</h1>
      <p className="mt-1 text-base font-medium text-[#3E5953]">{subtitle}</p>
    </div>
  );
}

/**
 * Classroom-legible 2D Guide NPC Dialogue Box (20–24px text, instant reveal, concise 1–3 sentences).
 */
export function NpcGuideDialogue({
  guideArchetype,
  guideName,
  guideRole,
  stepLabel,
  message,
  secondaryNote,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  onAskDau,
  onClose,
}: {
  guideArchetype: SpriteArchetype2D;
  guideName: string;
  guideRole: string;
  stepLabel?: string;
  message: string;
  secondaryNote?: string;
  primaryActionLabel: string;
  onPrimaryAction: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  onAskDau?: () => void;
  onClose: () => void;
}) {
  return (
    <div
      data-testid="guided-npc-dialogue"
      role="dialog"
      aria-label={`Hội thoại với ${guideName}`}
      className="animate-feedback-pop pointer-events-auto fixed bottom-20 left-1/2 z-40 w-[min(94vw,860px)] -translate-x-1/2 rounded-[28px] border-2 border-[#EBD9B5] bg-[#FFFCF5] p-5 shadow-[0_24px_56px_rgba(36,58,54,0.22)] sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        {/* High-res 2D Guide Portrait */}
        <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-center">
          <div className="flex h-24 w-24 items-end justify-center overflow-hidden rounded-2xl border-2 border-[#EBD9B5] bg-gradient-to-b from-[#DFF3FF] to-[#FFF8E8] pt-2 sm:h-32 sm:w-28">
            <ChibiSprite2D
              archetype={guideArchetype}
              sizePx={92}
              staticPose
              showShadow={false}
              label={guideName}
            />
          </div>
          <div className="sm:text-center">
            <p className="text-base font-extrabold text-[#243A36]">{guideName}</p>
            <p className="text-sm font-medium text-[#58726B]">{guideRole}</p>
          </div>
        </div>

        {/* Dialogue Body — Large 20–24px Readable Text, Instant Reveal */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            {stepLabel ? (
              <span className="text-sm font-extrabold text-[#28584C]">{stepLabel}</span>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp thoại"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="v5-npc-dialogue mt-2 font-semibold text-[#243A36]">“{message}”</p>

          {secondaryNote && (
            <p className="mt-2 rounded-2xl bg-[#FFF8E8] px-4 py-2.5 text-base font-medium text-[#3E5953]">
              {secondaryNote}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-testid="guided-npc-primary-btn"
              onClick={onPrimaryAction}
              className="v5-game-btn inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-gradient-to-b from-[#F8CC65] to-[#E6A935] px-6 py-3 font-extrabold text-[#243A36] shadow-sm transition hover:brightness-105 cursor-pointer"
            >
              <span>{primaryActionLabel}</span>
              <ArrowRight className="h-5 w-5" />
            </button>

            {secondaryActionLabel && onSecondaryAction && (
              <button
                type="button"
                onClick={onSecondaryAction}
                className="v5-game-btn inline-flex min-h-[48px] items-center gap-2 rounded-2xl border-2 border-[#28584C] bg-[#FFFCF5] px-5 py-3 font-bold text-[#28584C] hover:bg-[#E5F3EC] cursor-pointer"
              >
                <span>{secondaryActionLabel}</span>
              </button>
            )}

            {onAskDau && (
              <button
                type="button"
                onClick={onAskDau}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] px-4 py-2.5 text-base font-bold text-[#3E5953] hover:bg-[#F5ECD8] cursor-pointer"
              >
                <HelpCircle className="h-5 w-5 text-[#28584C]" />
                <span>Gợi ý Robot DẤU</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Station Completion Summary Modal — shown cleanly after required grade activities finish.
 */
export function StationCompletionSummaryModal({
  stationName,
  stampTitle,
  completedTitles,
  hasReflection,
  stampEarned,
  onOpenReflection,
  onClaimStamp,
  onReturnToMap,
  onClose,
}: {
  stationName: string;
  stampTitle: string;
  completedTitles: readonly string[];
  hasReflection: boolean;
  stampEarned: boolean;
  onOpenReflection: () => void;
  onClaimStamp: () => void;
  onReturnToMap: () => void;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="guided-station-summary"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#243A36]/45 p-4"
    >
      <div className="animate-feedback-pop max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-wider text-[#28584C]">
              Tổng kết hành trình · {stationName}
            </p>
            <h2 className="v5-mission-title mt-1 font-bold text-[#243A36]">
              Chúc mừng em đã hoàn thành chặng khám phá!
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tổng kết"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] p-5">
          <p className="text-base font-extrabold text-[#28584C]">
            Các hoạt động em vừa chinh phục ({completedTitles.length}):
          </p>
          <ul className="mt-3 space-y-2">
            {completedTitles.map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-lg font-semibold text-[#243A36]">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2F7D57]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {!hasReflection && (
            <button
              type="button"
              onClick={onOpenReflection}
              className="v5-game-btn inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[#28584C] bg-white px-5 py-3 font-extrabold text-[#28584C] hover:bg-[#E5F3EC] cursor-pointer"
            >
              <Sparkles className="h-5 w-5" />
              <span>Ghi lại cảm nhận & cam kết</span>
            </button>
          )}

          <button
            type="button"
            data-testid="guided-claim-stamp-btn"
            onClick={onClaimStamp}
            className={`v5-game-btn inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3 font-extrabold shadow-sm cursor-pointer ${
              stampEarned
                ? 'bg-[#2F7D57] text-[#FFF8E8]'
                : 'bg-gradient-to-b from-[#F8CC65] to-[#E6A935] text-[#243A36] hover:brightness-105'
            }`}
          >
            <Award className="h-5 w-5" />
            <span>{stampEarned ? `Đã khắc dấu: ${stampTitle}` : `Kiểm tra & Khắc dấu ${stampTitle}`}</span>
          </button>

          <button
            type="button"
            onClick={onReturnToMap}
            className="v5-game-btn inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] px-5 py-3 font-bold text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
          >
            <Compass className="h-5 w-5 text-[#28584C]" />
            <span>Về Bản đồ Huế</span>
          </button>
        </div>
      </div>
    </div>
  );
}
