import { Award, Compass, MapPin, Sparkles } from 'lucide-react';
import type {
  PassportRegionRecord,
  PassportSummaryStats,
} from '../../stores/passportStore';
import vietnamIllustratedMapImg from '../../assets/images/vietnam_illustrated_map_v7_1796738114406.jpg';

interface PassportJourneyPageProps {
  regions: PassportRegionRecord[];
  summary: PassportSummaryStats;
  worldMapUnlocked: boolean;
  onGoToWorldMap?: () => void;
}

/**
 * Page 02 — Journey Map & Progress Summary (V7.0 Part A).
 * Warm illustrated overview with Vietnam mini-map, Huế highlight, and clean stats (zero technical jargon).
 */
export function PassportJourneyPage({
  regions,
  summary,
  worldMapUnlocked,
  onGoToWorldMap,
}: PassportJourneyPageProps) {
  const totalStamps = Math.max(summary.totalSlotsCount || 8, 8);
  const earnedStamps = summary.earnedStampsCount || 0;
  const pct = Math.min(100, Math.round((earnedStamps / totalStamps) * 100));
  const activeRegion = regions.find((r) => r.unlocked) ?? {
    name: 'Thành phố Huế',
  };

  return (
    <article
      data-testid="passport-journey-page"
      className="passport-journal-page flex h-full min-h-[430px] flex-col justify-between rounded-2xl border border-[#CBE2D8] p-4 text-[#254037] sm:p-5"
    >
      {/* Header */}
      <header className="flex items-center justify-between border-b border-dashed border-[#B7D6C9] pb-2.5">
        <div>
          <p className="text-[10px] font-extrabold tracking-[0.2em] text-[#357D68] uppercase">
            Trang 02 · Bản đồ hành trình
          </p>
          <h3
            className="text-base font-black text-[#1F4237]"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            Dấu ấn trên dải đất chữ S
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-xl bg-[#FFF1D0] px-2.5 py-1 text-[11px] font-extrabold text-[#8A5610]">
          <Award className="h-3.5 w-3.5 text-[#E59220]" aria-hidden="true" />
          {earnedStamps}/{totalStamps} dấu
        </span>
      </header>

      {/* Center Illustrated Mini-Map + Highlights */}
      <div className="my-3 grid grid-cols-12 items-center gap-3">
        {/* Mini Vietnam Illustrated Map Frame */}
        <div className="relative col-span-5 overflow-hidden rounded-2xl border-2 border-[#C7DFD4] bg-[#CBEAF4] shadow-xs">
          <div className="relative aspect-[3/4] w-full">
            <img
              src={vietnamIllustratedMapImg}
              alt="Bản đồ minh họa hành trình Việt Nam"
              className="h-full w-full object-cover"
            />
            {/* Glowing Huế marker */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: '56.2%', top: '47%' }}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#FFF8E8] bg-[#E9996F] shadow-md">
                <span className="h-2 w-2 rounded-full bg-[#FFF8E8]" />
              </span>
            </div>
          </div>
        </div>

        {/* Clean Journey Stats */}
        <div className="col-span-7 space-y-2.5">
          <div className="rounded-2xl border border-[#D4E7DE] bg-white/92 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#357D68]">
              <MapPin className="h-3.5 w-3.5 text-[#E9996F]" aria-hidden="true" />
              <span>Chặng đang mở khóa</span>
            </div>
            <p className="mt-1 text-sm font-black text-[#1F4237]">{activeRegion.name}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#557066]">
              Khởi hành từ FPT School Huế, khám phá 8 trạm di sản đặc sắc của vùng đất Cố đô.
            </p>
          </div>

          {/* Progress Bar */}
          <div className="rounded-2xl border border-[#E8D9B5] bg-[#FFF8E4] p-3">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#6E4A14]">
              <span>Tiến độ sưu tầm con dấu</span>
              <span>{pct}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EAE0C8]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#357D68] via-[#F4C76A] to-[#E9996F] transition-all duration-500"
                style={{ width: `${Math.max(pct, earnedStamps > 0 ? 12 : 4)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[10px] font-semibold text-[#7A6238]">
              Hoàn thành hoạt động tại mỗi trạm để đóng dấu lưu niệm vào Trang 03 &amp; 04.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#DFD4EE] bg-[#F7F3FC] px-2.5 py-2 text-center">
              <p className="text-[10px] font-bold text-[#6A558A]">Trạm Huế</p>
              <p className="text-sm font-black text-[#473366]">08 trạm</p>
            </div>
            <div className="rounded-xl border border-[#D4E7DE] bg-[#ECF7F2] px-2.5 py-2 text-center">
              <p className="text-[10px] font-bold text-[#2F6D5B]">Con dấu</p>
              <p className="text-sm font-black text-[#1E4B3E]">{earnedStamps} đã nhận</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action or Hint */}
      {worldMapUnlocked && onGoToWorldMap ? (
        <button
          type="button"
          onClick={onGoToWorldMap}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#357D68] px-4 py-2.5 text-xs font-extrabold text-[#FFF8E8] shadow-xs transition hover:bg-[#2A6856]"
        >
          <Compass className="h-4 w-4 text-[#F4C76A]" aria-hidden="true" />
          <span>Mở Bản đồ Việt Nam để khởi hành</span>
        </button>
      ) : (
        <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EAF6F0] px-3 py-2 text-[11px] font-semibold text-[#2A5E4E]">
          <Sparkles className="h-3.5 w-3.5 text-[#E59220]" aria-hidden="true" />
          <span>Lật sang Trang 03 &amp; 04 để xem bộ sưu tập 8 con dấu di sản Huế</span>
        </div>
      )}
    </article>
  );
}
