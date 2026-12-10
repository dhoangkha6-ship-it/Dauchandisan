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
import type { SpriteArchetype2D } from '../../../components/character2d/ChibiSprite2D';
import { OverlayRoot } from '../../../components/game/OverlayRoot';
import { resolveNpcProfile } from '../../../world/NPCRegistry';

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
 * V13.4 — Isolated DialogueModal rendered strictly inside OverlayRoot.
 *
 * Layout:
 * - Left: Contained 3:4 high-res NPC bust portrait from independent NPCRegistry (never full-body walking sprite).
 * - Right: NPC display name, role, step label, and high-contrast opaque dialogue body.
 * - Bottom: Primary mission start action, optional secondary action, Robot DẤU hint.
 * - Top-right: Accessible Close button.
 */
export function NpcGuideDialogue({
  npcId,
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
  npcId?: string;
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
  const npcProfile = resolveNpcProfile({
    npcId,
    archetype: String(guideArchetype),
    displayName: guideName,
  });
  const [portraitFailed, setPortraitFailed] = useState(false);

  return (
    <OverlayRoot layer="dialogue" testId="dialogue-overlay-root">
      {/* Subtle scrim isolating DialogueModal cleanly from background scene */}
      <div
        className="pointer-events-auto flex h-full w-full items-end justify-center bg-[#142620]/32 p-3 pb-5 sm:p-6 sm:pb-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          data-testid="guided-npc-dialogue"
          data-npc-id={npcProfile.npcId}
          data-npc-gender={npcProfile.gender}
          role="dialog"
          aria-modal="true"
          aria-label={`Hội thoại với ${guideName}`}
          className="animate-feedback-pop w-full max-w-[880px] overflow-hidden rounded-[26px] border-2 border-[#D9B672] bg-[#FFFCF5] p-5 shadow-[0_28px_64px_rgba(16,38,31,0.34)] sm:p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-stretch">
            {/* Left: Contained Bust Portrait Container (Never overflows or overlaps text/buttons) */}
            <div className="flex shrink-0 items-center gap-3.5 sm:w-[164px] sm:flex-col sm:items-center">
              <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-[#DFC085] bg-gradient-to-b from-[#F5EBD4] to-[#E9D9B8] shadow-inner sm:h-[208px] sm:w-[156px]">
                {!portraitFailed ? (
                  <img
                    src={npcProfile.portraitAsset}
                    alt={`Chân dung ${guideName} (${guideRole})`}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => setPortraitFailed(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center text-[#28584C]">
                    <Sparkles className="h-7 w-7 text-[#C78C26]" aria-hidden="true" />
                    <span className="mt-1.5 text-xs font-extrabold">{guideName}</span>
                  </div>
                )}
              </div>
              <div className="min-w-0 sm:w-full sm:text-center">
                <p className="truncate text-base font-extrabold text-[#1E352E]">{guideName}</p>
                <p className="mt-0.5 text-xs font-semibold text-[#516C64]">{guideRole}</p>
              </div>
            </div>

            {/* Right: Header, Opaque High-Contrast Dialogue Content & Bottom Actions */}
            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {stepLabel ? (
                      <p className="text-sm font-extrabold text-[#1E5948]">{stepLabel}</p>
                    ) : (
                      <p className="text-sm font-extrabold text-[#1E5948]">
                        {npcProfile.dialogueContent.roleHint}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="guided-npc-close-btn"
                    onClick={onClose}
                    aria-label="Đóng hộp thoại"
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#DFC89A] bg-[#FBF3E0] text-[#1E352E] transition hover:bg-[#F2E2BF]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="v5-npc-dialogue mt-2.5 font-semibold leading-relaxed text-[#1B3029]">
                  “{message}”
                </p>

                {secondaryNote && (
                  <p className="mt-3 rounded-xl border border-[#EBDCBC] bg-[#F9F2E1] px-4 py-2.5 text-sm font-semibold text-[#314D44]">
                    {secondaryNote}
                  </p>
                )}
              </div>

              {/* Bottom Action Bar */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#EFE3C8] pt-4">
                <button
                  type="button"
                  data-testid="guided-npc-primary-btn"
                  onClick={onPrimaryAction}
                  className="v5-game-btn inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#F5C557] to-[#E2A12B] px-5 py-2.5 text-sm font-extrabold text-[#1F312A] shadow-sm transition hover:brightness-105 sm:text-base"
                >
                  <span>{primaryActionLabel}</span>
                  <ArrowRight className="h-4.5 w-4.5 shrink-0" />
                </button>

                {secondaryActionLabel && onSecondaryAction && (
                  <button
                    type="button"
                    onClick={onSecondaryAction}
                    className="v5-game-btn inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border-2 border-[#235648] bg-[#FFFCF5] px-4 py-2.5 text-sm font-bold text-[#235648] transition hover:bg-[#E7F4EE]"
                  >
                    <span>{secondaryActionLabel}</span>
                  </button>
                )}

                {onAskDau && (
                  <button
                    type="button"
                    onClick={onAskDau}
                    className="inline-flex min-h-[46px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DFC89A] bg-[#FBF3E0] px-4 py-2.5 text-sm font-bold text-[#2D473F] transition hover:bg-[#F3E5C5]"
                  >
                    <HelpCircle className="h-4.5 w-4.5 text-[#235648]" />
                    <span>Gợi ý Robot DẤU</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </OverlayRoot>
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
