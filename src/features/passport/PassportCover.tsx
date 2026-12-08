import { ArrowRight } from 'lucide-react';

interface PassportCoverProps {
  explorerDisplayName: string;
  explorerCode: string | null;
  onOpenBook?: () => void;
  compact?: boolean;
}

/**
 * Illustrated Jade Heritage Travel Journal Cover (V7.0 Part A).
 * Soft jade #357D68 cover, sun gold #F4C76A emblem, compass & footprint trail motif.
 */
export function PassportCover({
  explorerDisplayName,
  explorerCode,
  onOpenBook,
  compact = false,
}: PassportCoverProps) {
  return (
    <div
      data-testid="passport-cover"
      className={`passport-journal-cover relative flex w-full flex-col items-center justify-between overflow-hidden rounded-r-[28px] rounded-l-[12px] border-2 border-[#F4C76A]/80 text-[#FFF8E8] ${
        compact ? 'min-h-[300px] max-w-[260px] px-5 py-5' : 'min-h-[455px] max-w-[368px] px-7 py-7'
      }`}
    >
      {/* Left stitched leather/linen binding band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-5 border-r border-dashed border-[#F4C76A]/55 bg-[#205344]/60"
      />

      {/* Delicate decorative golden corner flourishes */}
      <svg
        aria-hidden="true"
        viewBox="0 0 360 450"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
      >
        <rect
          x="30"
          y="16"
          width="314"
          height="418"
          rx="18"
          fill="none"
          stroke="#F4C76A"
          strokeWidth="1.5"
          strokeDasharray="6 5"
        />
        {/* Subtle journey trail arc */}
        <path
          d="M52 365 Q182 325 320 356"
          fill="none"
          stroke="#D9EFE5"
          strokeWidth="1.6"
          strokeDasharray="4 6"
        />
      </svg>

      {/* Top Edition Header */}
      <div className="relative z-10 text-center">
        <p className="text-[10px] font-extrabold tracking-[0.26em] text-[#D9EFE5] uppercase">
          CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
        </p>
        <p className="mt-1 text-[11px] font-bold tracking-[0.14em] text-[#F4C76A]">
          FPT SCHOOL HUẾ · NHẬT KÝ HÀNH TRÌNH
        </p>
      </div>

      {/* Central Illustrated Compass & Footprint Medallion */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#F4C76A] bg-[#FFF8E8]/12 shadow-[0_0_28px_rgba(244,199,106,0.22)]">
          <svg viewBox="0 0 110 110" className="h-24 w-24" aria-hidden="true">
            <circle cx="55" cy="55" r="46" fill="none" stroke="#F4C76A" strokeWidth="1.6" strokeDasharray="3 4" />
            <circle cx="55" cy="55" r="35" fill="#FFF8E8" fillOpacity="0.1" stroke="#F4C76A" strokeWidth="1.8" />
            {/* 4-point compass star */}
            <path d="M55 15 L62 48 L95 55 L62 62 L55 95 L48 62 L15 55 L48 48 Z" fill="#F4C76A" />
            <circle cx="55" cy="55" r="10" fill="#2E6F5B" stroke="#FFF8E8" strokeWidth="2" />
            {/* Tiny coral footprint inside medallion */}
            <ellipse cx="55" cy="57" rx="3.4" ry="4.8" fill="#E9996F" />
            <circle cx="52.5" cy="50.5" r="1.2" fill="#E9996F" />
            <circle cx="55.3" cy="49.7" r="1.2" fill="#E9996F" />
            <circle cx="58" cy="50.8" r="1.1" fill="#E9996F" />
          </svg>
        </div>

        <h2
          className="mt-4 text-center text-[26px] font-black tracking-wide text-[#FFF8E8]"
          style={{ fontFamily: "'Lora', Georgia, serif" }}
        >
          HỘ CHIẾU DI SẢN
        </h2>
        <p className="mt-1 text-center text-xs font-semibold tracking-wider text-[#D9EFE5]">
          DẤU CHÂN DI SẢN · KHÁM PHÁ CỐ ĐÔ HUẾ
        </p>
      </div>

      {/* Explorer Nameplate Ribbon & Open Button */}
      <div className="relative z-10 w-full space-y-3 pl-3">
        <div className="rounded-2xl border border-[#F4C76A]/65 bg-[#FFF8E8]/14 px-4 py-2.5 text-center">
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#D9EFE5] uppercase">
            Nhà khám phá trẻ
          </p>
          <p className="mt-0.5 truncate text-base font-extrabold text-[#FFF8E8]">
            {explorerDisplayName || 'Học sinh FPT School Huế'}
          </p>
          {explorerCode && (
            <p className="mt-0.5 font-mono text-[11px] font-bold text-[#F4C76A]">{explorerCode}</p>
          )}
        </div>

        {onOpenBook && !compact && (
          <button
            type="button"
            data-testid="passport-open-book-btn"
            onClick={onOpenBook}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#F4C76A] px-4 py-2.5 text-sm font-black text-[#1F4237] shadow-[0_8px_20px_rgba(18,52,42,0.28)] transition hover:bg-[#FAD687]"
          >
            <span>Mở Hộ chiếu Di sản</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
