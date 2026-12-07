import { Award, Lock } from 'lucide-react';
import type { PassportStampSlotRecord } from '../../stores/passportStore';
import { formatPassportDateVi } from './PassportConfig';

export interface PassportStampPageProps {
  pageNumber: 3 | 4;
  slots: PassportStampSlotRecord[];
  regionName?: string;
}

/**
 * Pages 03–04 – 8-Slot Hue Stamp Spread (Module 09).
 * Renders 4 numbered stamp frames per page (01–04 on Page 03, 05–08 on Page 04).
 * Empty slots remain strictly muted, numbered frames (HUE-01..08) with ZERO invented heritage names
 * and ZERO pre-awarded stamps.
 */
export function PassportStampPage({
  pageNumber,
  slots,
  regionName = 'Huế',
}: PassportStampPageProps) {
  const pageLabel = pageNumber === 3 ? 'Trang 03' : 'Trang 04';
  const rangeLabel = pageNumber === 3 ? 'Ô dấu 01 – 04' : 'Ô dấu 05 – 08';

  return (
    <section
      data-testid={`passport-page-stamps-${pageNumber}`}
      aria-label={`${pageLabel} – Dấu chân di sản (${regionName})`}
      className="passport-paper-page relative flex h-full flex-col justify-between rounded-2xl border border-[#d4b679] p-4 sm:p-5"
    >
      <div className="flex items-center justify-between border-b border-[#dcc491] pb-2">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#7a1c1c] uppercase">
            {pageLabel} · {rangeLabel}
          </p>
          <h3 className="font-display text-base font-bold text-[#4e2e18] sm:text-lg">
            Dấu chân di sản — {regionName}
          </h3>
        </div>
        <span className="rounded-lg border border-[#d6b267] bg-[#f7ebd0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#7a1c1c]">
          VN-HUE
        </span>
      </div>

      {/* 2x2 Collectible Stamp Seal Grid */}
      <div className="my-3 grid flex-1 grid-cols-2 gap-3">
        {slots.map((slot) => {
          const padded = String(slot.slotNumber).padStart(2, '0');
          const isHue01Earned = slot.earned && slot.stampId === 'STAMP-HUE-01';
          return (
            <div
              key={slot.stampId}
              data-testid={`passport-stamp-slot-${padded}`}
              data-earned={slot.earned ? 'true' : 'false'}
              className={`flex flex-col items-center justify-center rounded-2xl border px-2.5 py-3 text-center transition ${
                slot.earned
                  ? 'border-[#b88628] bg-[#fff8e6] shadow-xs'
                  : 'border-dashed border-[#ceb27d] bg-[#f8efda]/70'
              }`}
            >
              {/* Circular Tactile Stamp Seal Well */}
              <div
                className={`relative flex h-16 w-16 items-center justify-center rounded-full border-2 ${
                  slot.earned
                    ? 'border-[#7a1c1c] bg-[#fbeeee] text-[#7a1c1c] shadow-inner'
                    : 'border-dashed border-[#c2a56e] bg-[#f3e7cc] text-[#9b7f4b]'
                }`}
              >
                {isHue01Earned ? (
                  <img
                    src="/assets/heritage/hue_01/stamp/nha_khao_co_nhi_seal.jpg"
                    alt="Dấu di sản Nhà khảo cổ nhí"
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : slot.earned ? (
                  <Award className="h-7 w-7 text-[#7a1c1c]" aria-hidden="true" />
                ) : (
                  <Lock className="h-5 w-5 text-[#9a7c4b]" aria-hidden="true" />
                )}
                <span className="absolute -bottom-1.5 rounded-full border border-[#d2b579] bg-[#fffbf0] px-1.5 py-0.2 font-mono text-[9px] font-extrabold text-[#4e2e18]">
                  {padded}
                </span>
              </div>

              <p className="mt-2.5 font-mono text-[11px] font-extrabold tracking-wide text-[#4e2e18]">
                {isHue01Earned ? 'NHÀ KHẢO CỔ NHÍ' : slot.slotCode}
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-[#84673c]">
                {slot.earned
                  ? `Đạt ngày ${formatPassportDateVi(slot.awardedAt)}`
                  : 'Chưa đóng dấu'}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-[#e1cda2] pt-2 text-[11px] text-[#6d4e2a]">
        <span className="font-semibold">Ô trống dành cho hành trình di sản Huế</span>
        <span className="font-mono text-[10px] font-bold text-[#8a6432]">
          {pageNumber === 3 ? '03' : '04'}
        </span>
      </div>
    </section>
  );
}
