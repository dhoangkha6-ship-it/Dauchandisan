import { useEffect, useState } from 'react';
import { BookOpenCheck, CheckCircle2, Compass, Sparkles, X } from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';
import { useWalletStore, type SideQuestEntry } from '../../stores/walletStore';
import { HeritageCoinIcon } from './HeritageCoinIcon';

export function SideQuestModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const token = useSessionStore((s) => s.accessToken);
  const { sideQuests, wallet, refreshSideQuests, submitSideQuest } = useWalletStore();

  const [activeQuest, setActiveQuest] = useState<SideQuestEntry | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    correct: boolean;
    message: string;
    explanation?: string;
    rewardApplied?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setResult(null);
    setSelectedIndex(null);
    void refreshSideQuests(token).then((list) => {
      if (list.length > 0 && !activeQuest) {
        setActiveQuest(list[0]);
      }
    });
  }, [open, token, refreshSideQuests]);

  if (!open) return null;

  const currentQuest = activeQuest
    ? sideQuests.find((q) => q.questId === activeQuest.questId) ?? sideQuests[0] ?? null
    : sideQuests[0] ?? null;

  const handleSelectQuest = (q: SideQuestEntry) => {
    setActiveQuest(q);
    setSelectedIndex(null);
    setResult(null);
  };

  const handleSubmit = async () => {
    if (!currentQuest || selectedIndex === null || submitting) return;
    setSubmitting(true);
    const res = await submitSideQuest(token, currentQuest.questId, selectedIndex);
    setSubmitting(false);
    setResult({
      correct: Boolean(res.correct),
      message: res.message ?? '',
      explanation: res.explanation,
      rewardApplied: res.rewardApplied,
    });
  };

  const completedCount = sideQuests.filter((q) => q.completed).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nhiệm vụ phụ giáo dục kiếm Xu Di sản"
      data-testid="side-quest-modal"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#14251E]/75 p-3 sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-[#2A7B63] bg-[#FFFCF5] text-[#1E332B] shadow-2xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7E8DF] bg-[#164E3F] px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
              <BookOpenCheck className="h-5 w-5 text-[#FDE68A]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-black">Nhiệm vụ phụ Học tập & Kỹ năng</h2>
              <p className="text-xs text-[#C7EFE0]">
                Hoàn thành nhiệm vụ giáo dục ngắn để ôn tập kiến thức và tích lũy Xu Di sản
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-extrabold tabular-nums">
              <HeritageCoinIcon className="h-4 w-4" />
              {wallet?.heritageCoins ?? 0} xu · {completedCount}/{sideQuests.length} hoàn thành
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng nhiệm vụ phụ"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/15 hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Quest List */}
          <div className="space-y-2 border-b border-[#E5DFCF] bg-[#F7F3E6] p-4 md:col-span-5 md:border-r md:border-b-0">
            {sideQuests.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#64748B]">
                Hiện chưa có nhiệm vụ phụ nào đang mở.
              </p>
            ) : (
              sideQuests.map((q) => {
                const isActive = currentQuest?.questId === q.questId;
                return (
                  <button
                    key={q.questId}
                    type="button"
                    data-testid={`side-quest-item-${q.questId}`}
                    onClick={() => handleSelectQuest(q)}
                    className={`w-full cursor-pointer rounded-2xl border p-3 text-left transition ${
                      isActive
                        ? 'border-[#164E3F] bg-white shadow-sm'
                        : 'border-[#E2D9C3] bg-[#FFFDF8] hover:border-[#94B4A7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-black text-[#1E332B]">{q.title}</p>
                      {q.completed && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-label="Đã hoàn thành" />
                      )}
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-[#5B7268]">
                      {q.locationLabel} · {q.category}
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-[11px] font-extrabold tabular-nums">
                      {q.completed ? (
                        <span className="text-[#15803D]">Đã nhận thưởng · Có thể ôn tập lại</span>
                      ) : (
                        <>
                          <span className="text-[#B45309]">+{q.rewardCoins} xu</span>
                          <span className="text-[#164E3F]">+{q.rewardPoints} điểm</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Active Challenge View */}
          <div className="p-5 md:col-span-7">
            {currentQuest ? (
              <div className="space-y-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#164E3F]">
                    {currentQuest.locationLabel}
                  </span>
                  <h3 className="mt-0.5 font-display text-lg font-black text-[#1E332B]">
                    {currentQuest.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#475F55]">{currentQuest.description}</p>
                </div>

                <div className="rounded-xl border border-[#CBE4D8] bg-[#EEF8F3] px-3.5 py-2.5 text-xs text-[#164E3F]">
                  <Compass className="mr-1.5 inline h-4 w-4" aria-hidden="true" />
                  <strong>Mục tiêu học tập:</strong> {currentQuest.learningGoal}
                </div>

                <div className="space-y-2.5">
                  <p className="text-sm font-extrabold text-[#1E293B]">{currentQuest.prompt.question}</p>
                  {currentQuest.prompt.options.map((opt, idx) => {
                    const checked = selectedIndex === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        data-testid={`side-quest-opt-${idx}`}
                        onClick={() => setSelectedIndex(idx)}
                        className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3 text-left text-sm font-semibold transition ${
                          checked
                            ? 'border-[#164E3F] bg-[#EEF9F3] text-[#164E3F]'
                            : 'border-[#DCE4DF] bg-white text-[#243A36] hover:bg-[#F8FAF9]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-black ${
                            checked ? 'border-[#164E3F] bg-[#164E3F] text-white' : 'border-[#94A3B8] text-[#64748B]'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {result && (
                  <div
                    role="status"
                    className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                      result.correct
                        ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534]'
                        : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                    }`}
                  >
                    <p className="font-black">{result.message}</p>
                    {result.explanation && <p className="mt-1">{result.explanation}</p>}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#475569]">
                    <Sparkles className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                    {currentQuest.completed
                      ? 'Chế độ ôn tập (không cộng thêm xu)'
                      : `Thưởng lần đầu: +${currentQuest.rewardPoints} điểm, +${currentQuest.rewardCoins} xu`}
                  </div>
                  <button
                    type="button"
                    disabled={selectedIndex === null || submitting}
                    data-testid="side-quest-submit-btn"
                    onClick={() => void handleSubmit()}
                    className="min-h-[42px] cursor-pointer whitespace-nowrap rounded-xl bg-[#164E3F] px-5 py-2 text-sm font-extrabold text-white hover:bg-[#1E6350] disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
                  >
                    {submitting ? 'Đang kiểm tra...' : 'Gửi đáp án'}
                  </button>
                </div>
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-[#64748B]">Chọn một nhiệm vụ phụ bên trái để bắt đầu.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
