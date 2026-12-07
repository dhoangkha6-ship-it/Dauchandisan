import { BookMarked, Compass, Lock, MapPin, Sparkles } from 'lucide-react';
import type { PassportRegionRecord, PassportSummaryStats } from '../../stores/passportStore';
import { PASSPORT_EXTENSION_SECTIONS } from './PassportConfig';

export interface PassportJourneyPageProps {
  regions: PassportRegionRecord[];
  summary: PassportSummaryStats;
  worldMapUnlocked: boolean;
}

/**
 * Page 02 – Hành trình khám phá (Module 09).
 * Antique cream parchment with rosewood typography, jade progress indicators, and crimson accents.
 */
export function PassportJourneyPage({
  regions,
  summary,
  worldMapUnlocked,
}: PassportJourneyPageProps) {
  const effectiveRegions =
    regions.length > 0
      ? regions
      : [
          {
            id: 'REG-HUE',
            code: 'VN-HUE',
            name: 'Huế',
            displayOrder: 1,
            unlocked: worldMapUnlocked,
            completedCount: 0,
            totalSlots: 8,
          },
        ];

  const totalSlots = Math.max(1, summary.totalSlotsCount || 8);
  const earnedCount = summary.earnedStampsCount || 0;
  const progressPct = Math.min(100, Math.round((earnedCount / totalSlots) * 100));

  return (
    <section
      data-testid="passport-page-journey"
      aria-label="Trang 02 – Hành trình khám phá"
      className="passport-paper-page relative flex h-full flex-col justify-between rounded-2xl border border-[#d4b679] p-4 sm:p-5"
    >
      <div className="flex items-center justify-between border-b border-[#dcc491] pb-2">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#7a1c1c] uppercase">
            Trang 02 · Tổng quan chặng đường
          </p>
          <h3 className="font-display text-base font-bold text-[#4e2e18] sm:text-lg">
            Hành trình khám phá
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg border border-[#b9d9cd] bg-[#e6f3ee] px-2 py-0.5 text-[10px] font-bold text-[#186651]">
          <Compass className="h-3 w-3" aria-hidden="true" />
          <span>{worldMapUnlocked ? 'Đã mở bản đồ' : 'Đang chuẩn bị'}</span>
        </span>
      </div>

      {/* Real Progress Counters */}
      <div className="my-3 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-[#e1cba0] bg-[#fffdf6] px-2.5 py-2 text-center">
            <p className="text-[10px] font-bold text-[#8a6432]">Địa phương</p>
            <p
              data-testid="passport-unlocked-regions-count"
              className="mt-0.5 font-display text-lg font-bold text-[#186651] tabular-nums"
            >
              {summary.unlockedRegionsCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#e1cba0] bg-[#fffdf6] px-2.5 py-2 text-center">
            <p className="text-[10px] font-bold text-[#8a6432]">Hoàn thành</p>
            <p
              data-testid="passport-completed-journeys-count"
              className="mt-0.5 font-display text-lg font-bold text-[#4e2e18] tabular-nums"
            >
              {summary.completedJourneysCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#e1cba0] bg-[#fffdf6] px-2.5 py-2 text-center">
            <p className="text-[10px] font-bold text-[#8a6432]">Con dấu</p>
            <p
              data-testid="passport-earned-stamps-count"
              className="mt-0.5 font-display text-lg font-bold text-[#7a1c1c] tabular-nums"
            >
              {earnedCount}/{totalSlots}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="rounded-xl border border-[#e1cba0] bg-[#fffdf6] px-3 py-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#4e2e18]">
            <span>Tiến độ sưu tầm dấu ấn</span>
            <span className="tabular-nums text-[#186651]">{progressPct}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#e9d9b8]">
            <div
              className="h-full rounded-full bg-[#186651] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Regions List */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold tracking-[0.14em] text-[#7a1c1c] uppercase">
            Vùng di sản
          </p>
          {effectiveRegions.map((region) => (
            <div
              key={region.id}
              data-testid={`passport-region-${region.code}`}
              className="flex items-center justify-between rounded-xl border border-[#dfd0ae] bg-[#fffaf0] px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    region.unlocked
                      ? 'bg-[#e6f3ee] text-[#186651]'
                      : 'bg-[#f0e5ce] text-[#8d6e40]'
                  }`}
                >
                  {region.unlocked ? (
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <p className="text-xs font-bold text-[#4e2e18]">Hành trình {region.name}</p>
                  <p className="text-[10px] font-medium text-[#7b5d36]">
                    {region.unlocked ? 'Đã mở khóa điểm khởi đầu' : 'Sẽ mở khóa sau hướng dẫn thư viện'}
                  </p>
                </div>
              </div>
              <span className="rounded-md border border-[#dfcaa0] bg-[#f7ebd1] px-2 py-0.5 font-mono text-[10px] font-bold text-[#7a1c1c] tabular-nums">
                {region.completedCount}/{region.totalSlots} dấu
              </span>
            </div>
          ))}
        </div>

        {/* Future-Ready Extensible Pages Strip */}
        <div className="rounded-xl border border-dashed border-[#d4b679] bg-[#f7edd6]/75 px-3 py-2">
          <p className="flex items-center gap-1 text-[10px] font-bold tracking-[0.12em] text-[#7a1c1c] uppercase">
            <BookMarked className="h-3 w-3" aria-hidden="true" />
            <span>Chặng mở rộng sẵn sàng</span>
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {PASSPORT_EXTENSION_SECTIONS.map((sec) => (
              <span
                key={sec.id}
                className="inline-flex items-center gap-1 rounded-md border border-[#e0cb9e] bg-[#fffcf4] px-2 py-0.5 text-[10px] font-semibold text-[#5a3b20]"
              >
                <Sparkles className="h-2.5 w-2.5 text-[#c08926]" aria-hidden="true" />
                <span>{sec.title}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#e1cda2] pt-2 text-[11px] text-[#6d4e2a]">
        <span className="font-semibold">Con dấu chỉ được đóng khi hoàn thành nhiệm vụ di sản</span>
        <span className="font-mono text-[10px] font-bold text-[#8a6432]">02</span>
      </div>
    </section>
  );
}
