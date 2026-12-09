import { CheckCircle2, Compass } from 'lucide-react';
import type { PassportStampSlotRecord } from '../../stores/passportStore';
import {
  HERITAGE_TRAVEL_STAMP_SPECS,
  HeritageTravelStamp,
} from './HeritageTravelStamps';

interface PassportStampPageProps {
  pageNumber: 3 | 4;
  slots: PassportStampSlotRecord[];
  reducedMotion?: boolean;
}

function formatShortDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/**
 * V10.0 §09–§10 — Dynamic Illustrated Heritage Travel Journal Stamp Pages (Pages 03 & 04).
 * - Renders 8 completely distinct collectible travel stamps (unique shape, ink color, cultural icon, tilt).
 * - Organic travel journal composition with decorative compass/wave ink watermarks & date stamps.
 * - ZERO generic uniform cards or Lock icons.
 * - Strictly NEVER displays an earned stamp before the student completes the station.
 */
export function PassportStampPage({
  pageNumber,
  slots,
  reducedMotion = false,
}: PassportStampPageProps) {
  const rangeLabel = pageNumber === 3 ? 'Trạm 01 – 04' : 'Trạm 05 – 08';

  return (
    <article
      data-testid={`passport-stamp-page-${pageNumber}`}
      className="passport-journal-page relative flex h-full min-h-[450px] flex-col justify-between overflow-hidden rounded-2xl border border-[#CBE2D8] p-4 text-[#254037] sm:p-5"
    >
      {/* Subtle travel-journal watermark compass & Perfume River wave */}
      <svg
        aria-hidden="true"
        viewBox="0 0 360 440"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
      >
        <circle cx="305" cy="370" r="68" fill="none" stroke="#357D68" strokeWidth="1.8" strokeDasharray="4 4" />
        <path d="M305 310 L314 361 L365 370 L314 379 L305 430 L296 379 L245 370 L296 361 Z" fill="#357D68" />
        <path
          d="M16 218 Q95 194 176 220 T344 214"
          fill="none"
          stroke="#C15B32"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
      </svg>

      <header className="relative z-10 flex items-center justify-between border-b border-dashed border-[#B7D6C9] pb-2.5">
        <div>
          <p className="text-[10px] font-extrabold tracking-[0.2em] text-[#357D68] uppercase">
            Trang 0{pageNumber} · Nhật ký Con dấu Di sản
          </p>
          <h3
            className="text-base font-black text-[#1F4237]"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            Dấu ấn Cố đô ({rangeLabel})
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-xl bg-[#D9EFE5] px-2.5 py-1 text-[10px] font-extrabold text-[#245A4A]">
          <Compass className="h-3 w-3 text-[#357D68]" aria-hidden="true" />
          <span>
            {slots.filter((s) => s.earned).length}/{slots.length} dấu
          </span>
        </span>
      </header>

      {/* Dynamic staggered travel journal stamp canvas (2x2 organic placement with varied offsets) */}
      <div className="relative z-10 my-3 grid flex-1 grid-cols-2 gap-3">
        {slots.map((slot, idx) => {
          const code = slot.slotCode;
          const spec = HERITAGE_TRAVEL_STAMP_SPECS[code] ?? HERITAGE_TRAVEL_STAMP_SPECS['HUE-01'];
          const dateLabel = formatShortDate(slot.awardedAt);
          const staggerOffset = idx % 2 === 1 ? 'sm:translate-y-1.5' : 'sm:-translate-y-0.5';

          return (
            <div
              key={slot.stampId}
              data-testid={`passport-stamp-slot-${code}`}
              data-earned={slot.earned ? 'true' : 'false'}
              data-stamp-shape={spec.shape}
              className={`relative flex flex-col items-center justify-between rounded-2xl p-2.5 text-center transition ${staggerOffset} ${
                slot.earned ? 'passport-stamp-earned' : 'passport-stamp-well'
              }`}
            >
              <div className="flex w-full items-center justify-between text-[9px] font-extrabold">
                <span className="font-mono text-[#4D7366]">TRẠM {spec.stationNumber}</span>
                {slot.earned ? (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] text-[#FFF8E8]"
                    style={{ backgroundColor: spec.inkColor }}
                  >
                    <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                    Đã đóng dấu
                  </span>
                ) : (
                  <span className="text-[9px] font-semibold text-[#7A948B]">Ô chờ dấu</span>
                )}
              </div>

              {/* Unique Bespoke Cultural Travel Stamp */}
              <div className="my-1 flex items-center justify-center">
                <HeritageTravelStamp
                  stationId={code}
                  earned={slot.earned}
                  awardedDateLabel={dateLabel || undefined}
                  reducedMotion={reducedMotion}
                  sizePx={114}
                />
              </div>

              <div className="w-full border-t border-dashed border-[#CBE2D8]/80 pt-1.5">
                <p className="line-clamp-1 text-[11px] font-extrabold text-[#1F4237]">
                  {spec.locationNote}
                </p>
                <p className="mt-0.5 text-[9.5px] font-semibold text-[#647D74]">
                  {slot.earned
                    ? `Ghi dấu ${dateLabel || 'thành công'}`
                    : 'Hoàn thành trạm để khắc dấu'}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <footer className="relative z-10 text-center text-[10px] font-semibold italic text-[#5C7A70]">
        Mỗi con dấu mang hình dáng và sắc mực riêng của từng di sản Cố đô Huế.
      </footer>
    </article>
  );
}
