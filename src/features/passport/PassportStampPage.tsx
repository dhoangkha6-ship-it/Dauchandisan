import { CheckCircle2 } from 'lucide-react';
import type { PassportStampSlotRecord } from '../../stores/passportStore';

interface PassportStampPageProps {
  pageNumber: 3 | 4;
  slots: PassportStampSlotRecord[];
}

const STATION_ACCENTS: Record<
  string,
  { color: string; softBg: string; label: string }
> = {
  'HUE-01': { color: '#C96D3B', softBg: '#FDEEE6', label: 'Khảo cổ cổ đại' },
  'HUE-02': { color: '#357D68', softBg: '#E6F5EE', label: 'Dòng chảy lịch sử' },
  'HUE-03': { color: '#C8851E', softBg: '#FEF4DC', label: 'Cố đô triều Nguyễn' },
  'HUE-04': { color: '#7D63A8', softBg: '#F3EEFA', label: 'Ký ức cách mạng' },
  'HUE-05': { color: '#D1744B', softBg: '#FDEFE8', label: 'Làng nghề & văn học' },
  'HUE-06': { color: '#8A5CA8', softBg: '#F5EEFA', label: 'Âm nhạc & mỹ thuật' },
  'HUE-07': { color: '#2F8278', softBg: '#E4F5F2', label: 'Thiên nhiên & sông Hương' },
  'HUE-08': { color: '#3E8758', softBg: '#E8F6EC', label: 'Đô thị di sản xanh' },
};

/**
 * Unique delicate heritage silhouette motif per station (NO generic Lock icons!).
 * Strictly light monochrome watermark when unearned; vibrant emblem ONLY after student earns stamp.
 */
function StampStationMotif({
  heritageId,
  earned,
  color,
}: {
  heritageId: string;
  earned: boolean;
  color: string;
}) {
  const stroke = earned ? color : '#7BA698';
  const fillSoft = earned ? `${color}22` : '#D9EFE5';

  switch (heritageId) {
    case 'HUE-01':
      // Ancient Cham tower / Sa Huỳnh jar silhouette
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <path
            d="M22 48 L24 30 L27 22 L32 14 L37 22 L40 30 L42 48 Z"
            fill={fillSoft}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M18 48 H46 M26 30 H38 M28 22 H36" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M29 48 V39 Q32 36 35 39 V48" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'HUE-02':
      // Historical chronicle scroll
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="18" y="16" width="28" height="32" rx="4" fill={fillSoft} stroke={stroke} strokeWidth="2.2" />
          <circle cx="18" cy="18" r="4" fill="#FFF8E8" stroke={stroke} strokeWidth="2" />
          <circle cx="46" cy="46" r="4" fill="#FFF8E8" stroke={stroke} strokeWidth="2" />
          <path d="M24 26 H40 M24 33 H38 M24 40 H35" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'HUE-03':
      // Ngọ Môn Imperial Pavilion silhouette
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <path d="M12 48 H52 V37 H12 Z" fill={fillSoft} stroke={stroke} strokeWidth="2.2" />
          <path d="M16 37 L22 28 H42 L48 37 Z" fill={fillSoft} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M21 28 L32 17 L43 28 Z" fill={fillSoft} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M28 48 V41 Q32 38 36 41 V48" fill="#FFF8E8" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'HUE-04':
      // Open heritage archive book & star
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <path
            d="M14 22 Q23 18 32 23 Q41 18 50 22 V45 Q41 41 32 46 Q23 41 14 45 Z"
            fill={fillSoft}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line x1="32" y1="23" x2="32" y2="46" stroke={stroke} strokeWidth="2" />
          <path d="M32 11 L34 15 L38 15.5 L35 18 L36 21.5 L32 19.5 L28 21.5 L29 18 L26 15.5 L30 15 Z" fill={stroke} />
        </svg>
      );
    case 'HUE-05':
      // Làng Sình folk painting frame & blossom
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <rect x="15" y="15" width="34" height="34" rx="6" fill={fillSoft} stroke={stroke} strokeWidth="2.2" />
          <circle cx="32" cy="32" r="7" fill="#FFF8E8" stroke={stroke} strokeWidth="2" />
          <circle cx="32" cy="22" r="3" fill={stroke} opacity="0.65" />
          <circle cx="32" cy="42" r="3" fill={stroke} opacity="0.65" />
          <circle cx="22" cy="32" r="3" fill={stroke} opacity="0.65" />
          <circle cx="42" cy="32" r="3" fill={stroke} opacity="0.65" />
        </svg>
      );
    case 'HUE-06':
      // Traditional moon lute (Đàn nguyệt) & music note
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <circle cx="28" cy="38" r="12" fill={fillSoft} stroke={stroke} strokeWidth="2.2" />
          <line x1="36" y1="29" x2="48" y2="15" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          <circle cx="28" cy="38" r="3.5" fill="#FFF8E8" stroke={stroke} strokeWidth="1.8" />
          <path d="M44 36 V26 L51 24 V34" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'HUE-07':
      // Perfume River waves & Trường Sơn hills
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <path d="M12 37 L24 20 L35 34 L43 24 L53 37 Z" fill={fillSoft} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M12 44 Q20 40 28 44 T44 44 T54 44" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M16 50 Q24 47 32 50 T48 50" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'HUE-08':
    default:
      // Green heritage city & leaf arch
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          <path d="M14 44 Q32 30 50 44" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <rect x="22" y="25" width="9" height="17" rx="2" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <rect x="33" y="20" width="9" height="22" rx="2" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <path d="M16 28 C16 19, 25 18, 25 25 C25 29, 19 30, 16 28 Z" fill={stroke} opacity="0.6" />
        </svg>
      );
  }
}

function formatShortDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/**
 * Pages 03 & 04 — Illustrated Heritage Stamp Collection Wells (V7.0 Part A).
 * - 4 themed stamp wells per page (8 stations total).
 * - ZERO generic giant Lock cards.
 * - Strictly NEVER shows official earned stamp before student completes the station.
 */
export function PassportStampPage({ pageNumber, slots }: PassportStampPageProps) {
  const rangeLabel = pageNumber === 3 ? 'Trạm 01 – 04' : 'Trạm 05 – 08';

  return (
    <article
      data-testid={`passport-stamp-page-${pageNumber}`}
      className="passport-journal-page flex h-full min-h-[430px] flex-col justify-between rounded-2xl border border-[#CBE2D8] p-4 text-[#254037] sm:p-5"
    >
      <header className="flex items-center justify-between border-b border-dashed border-[#B7D6C9] pb-2.5">
        <div>
          <p className="text-[10px] font-extrabold tracking-[0.2em] text-[#357D68] uppercase">
            Trang 0{pageNumber} · Bộ sưu tập con dấu
          </p>
          <h3
            className="text-base font-black text-[#1F4237]"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            Dấu ấn Cố đô ({rangeLabel})
          </h3>
        </div>
        <span className="rounded-xl bg-[#D9EFE5] px-2.5 py-1 text-[10px] font-extrabold text-[#245A4A]">
          {slots.filter((s) => s.earned).length}/{slots.length} dấu
        </span>
      </header>

      <div className="my-3 grid flex-1 grid-cols-2 gap-3">
        {slots.map((slot) => {
          const code = slot.slotCode;
          const accent = STATION_ACCENTS[code] ?? {
            color: '#357D68',
            softBg: '#E8F5EF',
            label: 'Di sản Huế',
          };
          const shortCode = code.replace('HUE-', 'TRẠM ');

          return (
            <div
              key={slot.stampId}
              data-testid={`passport-stamp-slot-${code}`}
              data-earned={slot.earned ? 'true' : 'false'}
              className={`relative flex flex-col items-center justify-between rounded-2xl p-3 text-center transition ${
                slot.earned ? 'passport-stamp-earned' : 'passport-stamp-well'
              }`}
            >
              <div className="flex w-full items-center justify-between text-[9px] font-extrabold">
                <span className="font-mono text-[#4D7366]">{shortCode}</span>
                {slot.earned ? (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#357D68] px-1.5 py-0.5 text-[9px] text-[#FFF8E8]">
                    <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                    Đã nhận
                  </span>
                ) : (
                  <span className="text-[9px] font-semibold text-[#7A948B]">Ô chờ dấu</span>
                )}
              </div>

              {/* Circular Stamp Well */}
              <div
                className={`my-1.5 flex h-20 w-20 items-center justify-center rounded-full border-2 transition ${
                  slot.earned
                    ? 'rotate-[-5deg] shadow-sm'
                    : 'border-dashed border-[#A9C9BD] bg-[#F3FAF6]/80 opacity-85'
                }`}
                style={
                  slot.earned
                    ? {
                        borderColor: accent.color,
                        backgroundColor: accent.softBg,
                      }
                    : undefined
                }
              >
                <StampStationMotif
                  heritageId={code}
                  earned={slot.earned}
                  color={accent.color}
                />
              </div>

              <div className="w-full">
                <p className="line-clamp-1 text-[11px] font-extrabold text-[#1F4237]">
                  {accent.label}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-[#647D74]">
                  {slot.earned
                    ? `Đóng dấu ${formatShortDate(slot.awardedAt) || 'thành công'}`
                    : 'Chờ khám phá trạm'}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <footer className="text-center text-[10px] font-semibold text-[#5C7A70]">
        Mỗi ô dấu chỉ tỏa sáng sau khi em hoàn thành hành trình trải nghiệm tại trạm di sản tương ứng.
      </footer>
    </article>
  );
}
