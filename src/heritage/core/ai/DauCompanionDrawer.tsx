import { useState } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import type {
  AiCompanionResponse,
  HintLevel,
} from '../../shared/types/heritageGameplay.types';

export interface DauCompanionDrawerProps {
  stationTitle: string;
  latestResponse: AiCompanionResponse | null;
  onRequestHint: (level: HintLevel) => void;
  onAskQuestion: (question: string) => void;
  onClose: () => void;
}

const HINT_BUTTONS: ReadonlyArray<{ level: HintLevel; label: string }> = [
  { level: 'HINT_L1', label: 'Mức 1 · Gợi mở' },
  { level: 'HINT_L2', label: 'Mức 2 · Quan sát' },
  { level: 'HINT_L3', label: 'Mức 3 · Cơ sở' },
  { level: 'HINT_L4', label: 'Mức 4 · Phản hồi' },
];

/**
 * Phase 09 §28–§31: Compact Robot AI DẤU Companion Drawer.
 * - Never obscures the center exploration stage.
 * - Provides 4-level pedagogical scaffolding + grounded question box.
 * - Explicitly displays `AI CONNECTION REQUIRED` disclosure badge.
 */
export function DauCompanionDrawer({
  stationTitle,
  latestResponse,
  onRequestHint,
  onAskQuestion,
  onClose,
}: DauCompanionDrawerProps) {
  const [question, setQuestion] = useState('');

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    onAskQuestion(q);
    setQuestion('');
  };

  return (
    <aside
      data-testid="dau-companion-drawer"
      aria-label="Trợ lý học tập Robot AI DẤU"
      className="fixed bottom-20 left-3 z-40 w-[min(370px,calc(100vw-24px))] overflow-hidden rounded-3xl border-2 border-[#d4a446] bg-[#faf4e4] text-[#17322b] shadow-2xl"
    >
      <header className="flex items-center justify-between gap-2 bg-[#173f33] px-4 py-3 text-[#fdf7e8]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#d4a446] text-[#17322b]">
            <Bot className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-display text-sm font-black">Robot AI DẤU</h3>
            <p className="truncate text-[10px] text-[#d5e4dc]">
              Đồng hành học tập · {stationTitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          data-testid="dau-close-btn"
          onClick={onClose}
          aria-label="Thu gọn Robot DẤU"
          className="rounded-lg bg-white/10 p-1 text-[#fdf7e8] hover:bg-white/20 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="space-y-3 p-3.5">
        <div className="rounded-xl border border-[#d4a446]/60 bg-[#fff7df] px-2.5 py-1.5 text-[10px] font-bold text-[#7c4d0b]">
          {latestResponse?.disclosureBadge ??
            'AI CONNECTION REQUIRED · Hỗ trợ sư phạm 4 mức theo trạng thái nhiệm vụ'}
        </div>

        {/* 4-Level Scaffolding Selector */}
        <div className="grid grid-cols-2 gap-1.5">
          {HINT_BUTTONS.map((btn) => (
            <button
              key={btn.level}
              type="button"
              data-testid={`dau-hint-${btn.level}`}
              onClick={() => onRequestHint(btn.level)}
              className="rounded-xl border border-[#d4c49f] bg-white px-2.5 py-1.5 text-left text-[11px] font-extrabold text-[#1c3d34] transition hover:border-[#18594b] hover:bg-[#edf6f2] cursor-pointer"
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Response Card */}
        <div
          data-testid="dau-response-box"
          className="max-h-48 overflow-y-auto rounded-2xl border border-[#dfd2b4] bg-white p-3 text-xs leading-relaxed text-[#243f37]"
        >
          {latestResponse ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#18594b]">
                <Sparkles className="h-3.5 w-3.5 text-[#c89632]" />
                <span>{latestResponse.levelLabel}</span>
              </div>
              <p>{latestResponse.message}</p>
              {latestResponse.guidingQuestion && (
                <p className="rounded-lg bg-[#f5efe0] px-2.5 py-1.5 text-[11px] font-semibold text-[#5e4214]">
                  Câu hỏi gợi mở: {latestResponse.guidingQuestion}
                </p>
              )}
              {latestResponse.suggestedResource && (
                <p className="text-[10px] text-[#5f746c]">
                  Tham chiếu: {latestResponse.suggestedResource}
                </p>
              )}
            </div>
          ) : (
            <p className="text-[#4b635b]">
              Chọn một mức gợi ý ở trên hoặc đặt câu hỏi. Robot DẤU chỉ gợi mở tư duy theo tư liệu đã phê duyệt và không làm thay nhiệm vụ hay cấp con dấu qua trò chuyện.
            </p>
          )}
        </div>

        {/* Grounded Question Input */}
        <form onSubmit={handleAsk} className="flex gap-1.5">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Hỏi Robot DẤU về nhiệm vụ..."
            className="min-w-0 flex-1 rounded-xl border border-[#cbb78c] bg-white px-3 py-1.5 text-xs text-[#17322b] focus:border-[#18594b] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Gửi câu hỏi cho Robot DẤU"
            className="inline-flex items-center justify-center rounded-xl bg-[#18594b] px-3 py-1.5 text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
}
