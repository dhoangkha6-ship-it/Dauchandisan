import { Bot, ChevronRight, SkipForward, X } from 'lucide-react';
import type { DauDialogueLine } from './HueMapTerrainMath';

export interface AIMapGuideProps {
  open: boolean;
  lines: readonly DauDialogueLine[];
  lineIndex: number;
  onNext: () => void;
  onSkip: () => void;
  onClose: () => void;
}

/**
 * Phase 08 §17 Robot AI Guide DẤU.
 * Compact bottom-left heritage dialogue box so it NEVER covers the 8 exploration markers.
 * Segmented short lines, skippable, re-openable, state-aware, and transparently marked as scripted guidance.
 */
export function AIMapGuide({
  open,
  lines,
  lineIndex,
  onNext,
  onSkip,
  onClose,
}: AIMapGuideProps) {
  if (!open || lines.length === 0) return null;

  const safeIdx = Math.max(0, Math.min(lines.length - 1, lineIndex));
  const currentLine = lines[safeIdx];
  const isLast = safeIdx >= lines.length - 1;

  return (
    <section
      role="region"
      aria-label="Hướng dẫn từ Robot DẤU"
      data-testid="hue-dau-guide"
      className="pointer-events-auto fixed bottom-24 left-3 z-40 w-[min(360px,calc(100vw-24px))] rounded-2xl border-2 border-[#d5a64a] bg-[#fbf6ea]/97 p-3.5 text-[#1c322c] shadow-[0_14px_34px_rgba(12,24,20,0.4)] sm:left-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#e3b859] bg-[#184f44] text-[#f8d77f]">
            <Bot className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <p className="font-display text-xs font-black text-[#183831]">Robot DẤU</p>
            <p className="text-[10px] font-semibold text-[#60736c]">
              Hướng dẫn theo trạng thái · Kịch bản
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="hue-dau-close-btn"
          aria-label="Ẩn hội thoại Robot DẤU"
          onClick={onClose}
          className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#d6c29a] bg-[#f3e7ce] text-[#45311c] hover:bg-[#e8d5ae] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <p
        data-testid="hue-dau-line-text"
        className="mt-2.5 text-xs font-medium leading-relaxed text-[#253c36]"
      >
        “{currentLine.text}”
      </p>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-bold text-[#6e5a36]">
          {safeIdx + 1}/{lines.length}
        </span>

        <div className="flex items-center gap-1.5">
          {!isLast ? (
            <button
              type="button"
              data-testid="hue-dau-skip-btn"
              onClick={onSkip}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d6c29a] bg-white px-2.5 py-1 text-[11px] font-bold text-[#4a5c55] hover:bg-[#f3e8d2] cursor-pointer"
            >
              <SkipForward className="h-3 w-3" aria-hidden="true" />
              <span>Bỏ qua</span>
            </button>
          ) : null}

          <button
            type="button"
            data-testid="hue-dau-next-btn"
            onClick={isLast ? onClose : onNext}
            className="inline-flex items-center gap-1 rounded-lg bg-[#18594b] px-3 py-1 text-[11px] font-extrabold text-[#fff7e4] hover:bg-[#20705e] cursor-pointer"
          >
            <span>{isLast ? 'Bắt đầu chọn trạm' : 'Tiếp theo'}</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
