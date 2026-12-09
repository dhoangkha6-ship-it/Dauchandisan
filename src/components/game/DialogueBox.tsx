import { useEffect, useState } from 'react';
import { ChevronRight, MessageSquare, Sparkles, X } from 'lucide-react';
import { Button } from '../ui/Button';

export interface DialogueBoxProps {
  speakerName: string;
  speakerRole?: string;
  text: string;
  portraitSrc?: string;
  portraitAlt?: string;
  stepIndex?: number;
  totalSteps?: number;
  onContinue?: () => void;
  onBack?: () => void;
  onClose?: () => void;
  continueLabel?: string;
  backLabel?: string;
  isFinalAction?: boolean;
  typewriter?: boolean;
  reducedMotion?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Reusable Game Dialogue System (V10.0 hardened contrast & accessibility).
 * Features: NPC portrait, speaker plate, optional typewriter reveal with instant click-to-skip,
 * progress indicator (e.g. 2/4), guaranteed non-empty high-contrast button labels, and Back support.
 */
export function DialogueBox({
  speakerName,
  speakerRole,
  text,
  portraitSrc,
  portraitAlt,
  stepIndex,
  totalSteps,
  onContinue,
  onBack,
  onClose,
  continueLabel = 'Tiếp tục',
  backLabel = 'Quay lại',
  isFinalAction = false,
  typewriter = false,
  reducedMotion = false,
  disabled = false,
  className = '',
}: DialogueBoxProps) {
  const shouldAnimateText = typewriter && !reducedMotion;
  const [visibleChars, setVisibleChars] = useState<number>(
    shouldAnimateText ? 0 : text.length,
  );

  useEffect(() => {
    if (!shouldAnimateText) {
      setVisibleChars(text.length);
      return;
    }
    setVisibleChars(0);
    const interval = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev >= text.length) {
          window.clearInterval(interval);
          return text.length;
        }
        return prev + 2;
      });
    }, 18);
    return () => window.clearInterval(interval);
  }, [text, shouldAnimateText]);

  const isTyping = shouldAnimateText && visibleChars < text.length;
  const displayedText = isTyping ? text.slice(0, visibleChars) : text;
  const safeContinueLabel = continueLabel && continueLabel.trim().length > 0 ? continueLabel.trim() : 'Tiếp tục';
  const safeBackLabel = backLabel && backLabel.trim().length > 0 ? backLabel.trim() : 'Quay lại';

  const handlePrimaryClick = () => {
    if (isTyping) {
      setVisibleChars(text.length);
      return;
    }
    onContinue?.();
  };

  return (
    <div
      role="dialog"
      aria-label={`Hội thoại từ ${speakerName}`}
      data-testid="game-dialogue-box"
      onClick={() => {
        if (isTyping) setVisibleChars(text.length);
      }}
      className={`relative rounded-2xl border-2 border-[#b9873b] bg-[#fffaf0] p-4 shadow-[0_14px_34px_rgba(32,20,8,0.34)] sm:p-5 ${className}`}
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        {/* NPC Portrait Frame */}
        {portraitSrc ? (
          <div className="hidden h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[#c99b4f] bg-gradient-to-b from-[#fef4d8] to-[#f4dfb0] shadow-inner sm:block">
            <img
              src={portraitSrc}
              alt={portraitAlt ?? speakerName}
              draggable={false}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top scale-[1.35] translate-y-1.5"
            />
          </div>
        ) : null}

        <div className="min-w-0 flex-1">
          {/* Speaker Header & Step Progress */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f4f3c] px-3 py-1 text-xs font-extrabold text-[#fff7e2] shadow-xs">
                <MessageSquare className="h-3.5 w-3.5 text-[#f6d57a]" aria-hidden="true" />
                <span>{speakerName}</span>
              </span>
              {speakerRole ? (
                <span className="text-xs font-semibold text-[#5f4622]">{speakerRole}</span>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              {typeof stepIndex === 'number' && typeof totalSteps === 'number' ? (
                <span
                  data-testid="dialogue-progress"
                  className="rounded-lg border border-[#d6ba84] bg-[#f8edd5] px-2.5 py-0.5 text-xs font-extrabold text-[#4f3815] tabular-nums"
                >
                  {stepIndex + 1}/{totalSteps}
                </span>
              ) : null}

              {onClose ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                  }}
                  aria-label="Đóng hội thoại"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d4b680] bg-[#fbf3e1] text-[#4b3516] transition hover:bg-[#f1e1be] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Dialogue Body */}
          <p
            data-testid="dialogue-text"
            className="mt-2.5 min-h-[3.2rem] whitespace-pre-line text-base leading-relaxed font-medium text-[#1f160b] sm:text-[17px]"
          >
            {displayedText}
          </p>

          {/* Footer Hint & Action CTA */}
          {onContinue || onBack ? (
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#6e542e]">
                {isTyping ? 'Bấm vào khung thoại để hiện toàn bộ câu ngay' : 'Bấm nút bên phải để tiếp tục'}
              </span>

              <div className="flex items-center gap-2">
                {onBack ? (
                  <button
                    type="button"
                    data-testid="dialogue-back-btn"
                    disabled={disabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      onBack();
                    }}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-[#c9a96f] bg-[#f8ecd1] px-3.5 py-2 text-xs font-extrabold text-[#432e12] transition hover:bg-[#efddb5] disabled:opacity-60 cursor-pointer sm:text-sm"
                  >
                    <span>{safeBackLabel}</span>
                  </button>
                ) : null}

                {onContinue ? (
                  isFinalAction && !isTyping ? (
                    <button
                      type="button"
                      data-testid="dialogue-accept-mission-btn"
                      disabled={disabled}
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrimaryClick();
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-[#9a4706] bg-gradient-to-b from-[#ffb92e] to-[#e6730a] px-4 py-2 text-sm font-extrabold text-[#2b1403] shadow-[0_3px_0_#8a3e05] transition hover:brightness-105 active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{safeContinueLabel}</span>
                    </button>
                  ) : (
                    <Button
                      size="sm"
                      variant="primary"
                      data-testid="dialogue-continue-btn"
                      className="shrink-0 whitespace-nowrap bg-[#1f4f3c] text-[#fff8e6] hover:bg-[#2b6850]"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrimaryClick();
                      }}
                      disabled={disabled}
                    >
                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <span>{isTyping ? 'Hiện ngay' : safeContinueLabel}</span>
                        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </span>
                    </Button>
                  )
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
