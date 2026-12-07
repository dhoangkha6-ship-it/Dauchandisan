import { Award, BookMarked, Compass, ShieldAlert } from 'lucide-react';

export interface StampRewardCinematicProps {
  stationTitle: string;
  stampLabel: string;
  stampId: string;
  stampImageUrl?: string;
  completedMissionsSummary?: readonly string[];
  discoveriesCount?: number;
  isSandboxPreview: boolean;
  onOpenPassport: () => void;
  onReturnToMap: () => void;
  onClose: () => void;
}

/**
 * Phase 09 §34 & Phase 10 §27–§28: Dignified Stamp Reward Feedback Modal.
 * - Celebrates genuine completion with an ink-seal visual metaphor (supports custom engraved seal artwork).
 * - Strictly distinguishes `isSandboxPreview` (never grants real Passport stamps).
 */
export function StampRewardCinematic({
  stationTitle,
  stampLabel,
  stampId,
  stampImageUrl,
  completedMissionsSummary,
  discoveriesCount,
  isSandboxPreview,
  onOpenPassport,
  onReturnToMap,
  onClose,
}: StampRewardCinematicProps) {
  return (
    <div
      data-testid="stamp-reward-cinematic"
      role="dialog"
      aria-modal="true"
      aria-label={isSandboxPreview ? 'Mô phỏng khắc dấu trong Sandbox' : 'Khắc dấu Hộ chiếu Di sản'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231d]/86 p-4"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#d4a446] bg-[#faf3e2] text-center text-[#17322b] shadow-2xl">
        {isSandboxPreview ? (
          <div className="flex items-center justify-center gap-2 bg-[#8f2521] px-4 py-2 text-[11px] font-extrabold text-[#fff4dd]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>SANDBOX TEST MODE — KHÔNG CẤP DẤU THẬT VÀO HỘ CHIẾU</span>
          </div>
        ) : (
          <div className="bg-[#184f40] px-4 py-2 text-[11px] font-extrabold tracking-wide text-[#f7dca0]">
            HOÀN THÀNH TRẠM DI SẢN · ĐÃ XÁC THỰC TỪ MÁY CHỦ
          </div>
        )}

        <div className="p-6">
          {/* Restrained Heritage Ink Seal Emblem */}
          {stampImageUrl ? (
            <div className="mx-auto flex flex-col items-center">
              <div className="h-32 w-32 overflow-hidden rounded-full border-4 border-double border-[#9c2824] bg-[#fffaf0] shadow-md">
                <img
                  src={stampImageUrl}
                  alt={`Con dấu thành tựu giáo dục ${stampLabel}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="mt-1.5 font-mono text-[10px] font-black tracking-wider text-[#9c2824]">
                TRẠM 01 · {stampId} · BIỂU TƯỢNG GIÁO DỤC
              </span>
            </div>
          ) : (
            <div className="mx-auto flex h-28 w-28 flex-col items-center justify-center rounded-full border-4 border-double border-[#9c2824] bg-[#fffaf0] text-[#9c2824] shadow-inner">
              <Award className="h-8 w-8" aria-hidden="true" />
              <span className="mt-1 font-mono text-[10px] font-black tracking-wider">
                {stampId}
              </span>
            </div>
          )}

          <h2 className="mt-3.5 font-display text-xl font-black text-[#17322b]">
            {isSandboxPreview
              ? 'Kiểm chứng hiệu ứng Khắc dấu thành công'
              : `Đã khắc dấu: ${stampLabel}`}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#3f5850]">
            {isSandboxPreview
              ? `Chuỗi 5K kỹ thuật tại "${stationTitle}" đã chạy trọn vẹn. Vì đây là môi trường Sandbox nội bộ, Hộ chiếu Di sản và cơ sở dữ liệu thật hoàn toàn không bị thay đổi.`
              : `Chúc mừng em đã hoàn thành trọn vẹn hành trình khám phá tại "${stationTitle}". Con dấu chính thức đã được lưu bền vững vào Hộ chiếu Di sản của em.`}
          </p>

          {completedMissionsSummary && completedMissionsSummary.length > 0 && (
            <div className="mt-3 rounded-2xl border border-[#dfd2b4] bg-white p-3 text-left text-[11px]">
              <p className="font-extrabold text-[#184f40]">
                Nhiệm vụ đã hoàn thành ({completedMissionsSummary.length})
                {typeof discoveriesCount === 'number' ? ` · ${discoveriesCount} ghi nhận Sổ tay` : ''}
              </p>
              <ul className="mt-1 space-y-0.5 text-[#365148]">
                {completedMissionsSummary.map((item) => (
                  <li key={item}>✓ {item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              data-testid="stamp-cinematic-open-passport-btn"
              onClick={onOpenPassport}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
            >
              <BookMarked className="h-3.5 w-3.5" />
              <span>Xem Hộ chiếu Di sản</span>
            </button>
            <button
              type="button"
              onClick={onReturnToMap}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#c89e4c] bg-white px-4 py-2 text-xs font-extrabold text-[#17322b] hover:bg-[#f2e8d2] cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Về Bản đồ Huế</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="stamp-cinematic-close-btn"
            onClick={onClose}
            className="mt-3 text-xs font-bold text-[#536c64] underline hover:text-[#17322b] cursor-pointer"
          >
            Ở lại không gian hiện tại
          </button>
        </div>
      </div>
    </div>
  );
}
