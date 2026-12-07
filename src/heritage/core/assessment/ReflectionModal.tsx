import { useState } from 'react';
import { Feather, Send, X } from 'lucide-react';

export interface ReflectionModalProps {
  stationTitle: string;
  isSandbox?: boolean;
  onSubmit: (payload: {
    impression: string;
    questionOrWonder: string;
    conservationAction: string;
  }) => void;
  onClose: () => void;
}

/**
 * Phase 09 §37: Structured Reflection & Heritage Conservation Modal (Stage K4 — Kết nối).
 * Captures student's authentic reflection, curiosity questions, and practical conservation pledge.
 */
export function ReflectionModal({
  stationTitle,
  isSandbox = false,
  onSubmit,
  onClose,
}: ReflectionModalProps) {
  const [impression, setImpression] = useState('');
  const [questionOrWonder, setQuestionOrWonder] = useState('');
  const [conservationAction, setConservationAction] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const imp = impression.trim();
    const wonder = questionOrWonder.trim();
    const action = conservationAction.trim();

    if (imp.length < 6 || action.length < 6) {
      setError(
        'Em hãy viết ít nhất một câu ngắn cho điều ấn tượng và hành động bảo tồn thiết thực nhé.',
      );
      return;
    }

    setError(null);
    onSubmit({
      impression: imp,
      questionOrWonder: wonder || 'Em muốn tìm hiểu thêm tư liệu chính thức ở giai đoạn tiếp theo.',
      conservationAction: action,
    });
  };

  return (
    <div
      data-testid="reflection-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Phản tư và Hành động bảo tồn di sản"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14241e]/82 p-3 sm:p-5"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl overflow-hidden rounded-3xl border-2 border-[#d4a446] bg-[#faf4e4] text-[#17322b] shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-[#dfd2b4] bg-[#184336] px-5 py-3.5 text-[#fdf7e8]">
          <div className="flex items-center gap-2.5">
            <Feather className="h-5 w-5 text-[#f4d482]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-black">
                Phản tư học tập & Bảo tồn di sản
              </h2>
              <p className="text-xs text-[#d3e2da]">
                {stationTitle} {isSandbox ? '· (Chế độ Sandbox không lưu vào hồ sơ thật)' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu phản tư"
            className="rounded-xl border border-white/20 bg-white/10 p-1.5 text-[#fdf7e8] hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-3.5 p-5 text-xs">
          <label className="block">
            <span className="font-extrabold text-[#184f40]">
              1. Điều em ấn tượng nhất trong trải nghiệm này là gì? *
            </span>
            <textarea
              data-testid="reflection-impression-input"
              rows={2}
              value={impression}
              onChange={(e) => setImpression(e.target.value)}
              placeholder="Ví dụ: Em ấn tượng với cách quan sát chi tiết và đối chiếu nguồn tư liệu trước khi kết luận..."
              className="mt-1 w-full rounded-xl border border-[#cbb78c] bg-white px-3 py-2 text-xs text-[#1a332b] focus:border-[#18594b] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="font-extrabold text-[#7a4d0e]">
              2. Điều em còn băn khoăn hoặc muốn tìm hiểu thêm?
            </span>
            <textarea
              data-testid="reflection-wonder-input"
              rows={2}
              value={questionOrWonder}
              onChange={(e) => setQuestionOrWonder(e.target.value)}
              placeholder="Ghi lại câu hỏi để trao đổi cùng thầy cô hoặc tra cứu thêm tài liệu GDĐP..."
              className="mt-1 w-full rounded-xl border border-[#cbb78c] bg-white px-3 py-2 text-xs text-[#1a332b] focus:border-[#18594b] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="font-extrabold text-[#8f2521]">
              3. Một hành động bảo tồn di sản thiết thực mà em có thể làm? *
            </span>
            <textarea
              data-testid="reflection-action-input"
              rows={2}
              value={conservationAction}
              onChange={(e) => setConservationAction(e.target.value)}
              placeholder="Ví dụ: Giữ gìn vệ sinh di tích, tôn trọng nội quy tham quan và chia sẻ thông tin chính xác..."
              className="mt-1 w-full rounded-xl border border-[#cbb78c] bg-white px-3 py-2 text-xs text-[#1a332b] focus:border-[#18594b] focus:outline-none"
            />
          </label>

          {error && (
            <p className="rounded-xl border border-[#d68884] bg-[#fdf0ef] px-3 py-2 text-xs font-bold text-[#8f2521]">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#cbb78c] bg-white px-4 py-2 text-xs font-bold text-[#2b453e] hover:bg-[#f2e8d2] cursor-pointer"
            >
              Để sau
            </button>
            <button
              type="submit"
              data-testid="reflection-submit-btn"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Lưu vào Sổ tay khám phá</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
