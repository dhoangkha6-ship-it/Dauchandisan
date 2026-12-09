import { ArrowRight, Compass } from 'lucide-react';
import passportCoverHueArt from '../../assets/images/passport_cover_hue_v10_1796748591982.jpg';

interface PassportCoverProps {
  explorerDisplayName: string;
  explorerCode: string | null;
  earnedStampsCount?: number;
  totalStampsCount?: number;
  onOpenBook?: () => void;
  compact?: boolean;
}

/**
 * V10.0 §09 — Vibrant Cultural Heritage Travel Journal Cover.
 * Uses full-bleed hand-painted Huế heritage artwork (`passport_cover_hue_v10`)
 * styled as a bright cultural travel journal with zero administrative government header text.
 */
export function PassportCover({
  explorerDisplayName,
  explorerCode,
  earnedStampsCount,
  totalStampsCount = 8,
  onOpenBook,
  compact = false,
}: PassportCoverProps) {
  return (
    <div
      data-testid="passport-cover"
      className={`passport-journal-cover relative flex w-full flex-col items-center justify-between overflow-hidden rounded-r-[28px] rounded-l-[12px] border-2 border-[#F4C76A] text-[#FFF8E8] ${
        compact ? 'min-h-[320px] max-w-[270px] px-4 py-4' : 'min-h-[480px] max-w-[384px] px-6 py-6'
      }`}
    >
      {/* Full-bleed vibrant Huế Heritage Travel Journal Illustration */}
      <img
        src={passportCoverHueArt}
        alt="Bìa Hộ chiếu Di sản Cố đô Huế"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      {/* Top & bottom warm readability washes so cover title and explorer plate stay razor-sharp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#173D32]/82 via-[#173D32]/22 to-[#173D32]/88"
      />

      {/* Left stitched leather/linen bookbinding band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-4 border-r border-dashed border-[#F4C76A]/70 bg-[#1B493B]/80"
      />

      {/* Top Cultural Travel Journal Title (Strictly NO administrative state header) */}
      <div className="relative z-10 w-full pl-3 text-center">
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-[#F4C76A]/80 bg-[#1B493B]/80 px-3 py-0.5 text-[10px] font-extrabold tracking-[0.16em] text-[#FCE19D] uppercase shadow-sm">
          <Compass className="h-3 w-3 text-[#F4C76A]" aria-hidden="true" />
          <span>Dấu Chân Di Sản · Huế</span>
        </div>

        <h2
          className={`mt-2.5 text-center font-black tracking-wide text-[#FFF9EB] drop-shadow-[0_2px_8px_rgba(10,28,22,0.75)] ${
            compact ? 'text-xl' : 'text-[28px]'
          }`}
          style={{ fontFamily: "'Lora', Georgia, serif" }}
        >
          HỘ CHIẾU DI SẢN
        </h2>
        <p className="mt-0.5 text-center text-[11px] font-bold tracking-[0.12em] text-[#FCE8B8] uppercase">
          Nhật ký Khám phá Cố đô · FPT School Huế
        </p>
      </div>

      {/* Middle Breathing Space showing Ngọ Môn, Perfume River, Lotuses & Compass artwork */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center py-6">
        {typeof earnedStampsCount === 'number' && !compact && (
          <span className="rounded-full border border-[#F4C76A]/85 bg-[#1B493B]/88 px-3.5 py-1 text-xs font-extrabold text-[#FFF8E8] shadow-md backdrop-blur-xs">
            Bộ sưu tập: {earnedStampsCount}/{totalStampsCount} con dấu
          </span>
        )}
      </div>

      {/* Bottom Explorer Nameplate & Open Book Action */}
      <div className="relative z-10 w-full space-y-2.5 pl-3">
        <div className="rounded-2xl border border-[#F4C76A]/75 bg-[#173D32]/84 px-4 py-2.5 text-center shadow-lg backdrop-blur-xs">
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#D9EFE5] uppercase">
            Nhà thám hiểm di sản
          </p>
          <p className="mt-0.5 truncate text-base font-extrabold text-[#FFF8E8]">
            {explorerDisplayName || 'Học sinh FPT School Huế'}
          </p>
          {explorerCode && (
            <p className="mt-0.5 font-mono text-[11px] font-bold text-[#F8CC65]">{explorerCode}</p>
          )}
        </div>

        {onOpenBook && !compact && (
          <button
            type="button"
            data-testid="passport-open-book-btn"
            onClick={onOpenBook}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#F4C76A] px-4 py-2.5 text-sm font-black text-[#1A3B30] shadow-[0_8px_20px_rgba(12,35,28,0.38)] transition hover:bg-[#FAD687]"
          >
            <span>Mở Nhật ký Di sản</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
