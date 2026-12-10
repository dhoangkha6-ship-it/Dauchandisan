import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  MapPin,
  Navigation,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  TransportModeId,
  TransportOptionSpec,
  TravelRouteSpec,
} from '../types';
import { HeritageCoinIcon } from '../../features/economy/HeritageCoinIcon';

export interface TransportSelectorModalProps {
  open: boolean;
  route: TravelRouteSpec | null;
  options: readonly TransportOptionSpec[];
  /** Current authoritative Xu Di sản balance (prop name kept compatible with existing callers) */
  journeyPoints: number;
  busy?: boolean;
  errorMessage?: string | null;
  onConfirm: (option: TransportOptionSpec) => void;
  onClose: () => void;
}

/** Crisp 2D Vehicle Illustration SVG for each transport mode */
function VehicleIllustration({ mode }: { mode: TransportModeId }) {
  return (
    <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#DFCCA3] bg-[#FFF8E7] p-1.5">
      <svg viewBox="0 0 64 48" className="h-full w-full" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        {mode === 'WALK' ? (
          <>
            <circle cx="32" cy="11" r="5" fill="#164E3F" />
            <path d="M32 17V30M32 21L24 27M32 21L40 26M32 30L25 41M32 30L39 41" stroke="#164E3F" strokeWidth="3.2" strokeLinecap="round" />
          </>
        ) : mode === 'BICYCLE' ? (
          <>
            <circle cx="17" cy="34" r="9" stroke="#1E293B" strokeWidth="2.4" fill="#FFFDF7" />
            <circle cx="47" cy="34" r="9" stroke="#1E293B" strokeWidth="2.4" fill="#FFFDF7" />
            <path d="M17 34L27 20H39L47 34M27 20L32 34H17M37 15H43" stroke="#059669" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : mode === 'SCHOOL_SHUTTLE' ? (
          <>
            <rect x="6" y="13" width="52" height="22" rx="5" fill="#F26F1D" stroke="#1E293B" strokeWidth="2" />
            <rect x="11" y="17" width="11" height="8" rx="1.5" fill="#E0F2FE" />
            <rect x="25" y="17" width="11" height="8" rx="1.5" fill="#E0F2FE" />
            <rect x="39" y="17" width="14" height="8" rx="1.5" fill="#E0F2FE" />
            <circle cx="18" cy="36" r="5" fill="#1E293B" />
            <circle cx="46" cy="36" r="5" fill="#1E293B" />
          </>
        ) : mode === 'BUS' ? (
          <>
            <rect x="6" y="13" width="52" height="22" rx="5" fill="#1D4ED8" stroke="#1E293B" strokeWidth="2" />
            <rect x="11" y="17" width="12" height="8" rx="1.5" fill="#DBEAFE" />
            <rect x="26" y="17" width="12" height="8" rx="1.5" fill="#DBEAFE" />
            <rect x="41" y="17" width="12" height="8" rx="1.5" fill="#DBEAFE" />
            <circle cx="18" cy="36" r="5" fill="#1E293B" />
            <circle cx="46" cy="36" r="5" fill="#1E293B" />
          </>
        ) : mode === 'CYCLO' ? (
          <>
            <path d="M14 29C14 19 20 14 29 14H34V29H14Z" fill="#B45309" stroke="#1E293B" strokeWidth="2" />
            <path d="M34 29H48L44 21H34" stroke="#1E293B" strokeWidth="2.2" />
            <circle cx="20" cy="35" r="7" stroke="#1E293B" strokeWidth="2.4" fill="#FFFDF7" />
            <circle cx="48" cy="35" r="7" stroke="#1E293B" strokeWidth="2.4" fill="#FFFDF7" />
          </>
        ) : mode === 'ELECTRIC_CAR' ? (
          <>
            <path d="M10 31V22L16 14H48L54 22V31H10Z" fill="#0F766E" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
            <rect x="17" y="17" width="12" height="8" rx="1.5" fill="#CCFBF1" />
            <rect x="33" y="17" width="14" height="8" rx="1.5" fill="#CCFBF1" />
            <circle cx="20" cy="34" r="5.5" fill="#1E293B" />
            <circle cx="44" cy="34" r="5.5" fill="#1E293B" />
          </>
        ) : mode === 'DRAGON_BOAT' ? (
          <>
            <path d="M7 30C15 39 49 39 57 28L52 24H13L7 30Z" fill="#B91C1C" stroke="#1E293B" strokeWidth="2" />
            <rect x="18" y="15" width="28" height="9" rx="2" fill="#FDE68A" stroke="#78350F" strokeWidth="1.8" />
            <path d="M52 24L59 17L55 26" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
            <path d="M6 41Q19 37 32 41T58 41" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M10 31L16 18H44L54 25V31H10Z" fill="#EAB308" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
            <rect x="20" y="21" width="18" height="6" rx="1.5" fill="#E0F2FE" />
            <circle cx="20" cy="34" r="5" fill="#1E293B" />
            <circle cx="44" cy="34" r="5" fill="#1E293B" />
          </>
        )}
      </svg>
    </div>
  );
}

/**
 * TransportSelectorModal (V12.0 Connected to Xu Di sản)
 * Shows vehicle illustration, name, Xu Di sản fare, simulated vs real-world time,
 * vehicle traits, current coin balance, projected remaining balance, and atomic confirm button.
 */
export function TransportSelectorModal({
  open,
  route,
  options,
  journeyPoints: currentCoins,
  busy = false,
  errorMessage = null,
  onConfirm,
  onClose,
}: TransportSelectorModalProps) {
  const defaultSelected =
    options.find((o) => o.recommended && !o.disabled)?.mode ??
    options.find((o) => !o.disabled)?.mode ??
    'SCHOOL_SHUTTLE';

  const [selectedMode, setSelectedMode] = useState<TransportModeId>(defaultSelected);
  const [showRoutePhoto, setShowRoutePhoto] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedMode(defaultSelected);
    }
  }, [open, defaultSelected, route?.destinationStationId]);

  if (!open || !route) return null;

  const activeOption =
    options.find((o) => o.mode === selectedMode && !o.disabled) ??
    options.find((o) => !o.disabled) ??
    options[0];

  const ticketCost = activeOption?.pointCost ?? 0;
  const projectedRemaining = currentCoins - ticketCost;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Chọn phương tiện di chuyển đến ${route.destinationName}`}
      data-testid="transport-selector-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#12261F]/70 p-4"
      onClick={busy ? undefined : onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-[#D5A64A] bg-[#FFFDF8] p-5 text-[#1B332B] shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Coin Balance HUD */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5DAC2] pb-4">
          <div className="min-w-0">
            <p className="text-xs font-extrabold tracking-wider text-[#9C2824] uppercase">
              Khởi hành từ FPT School Huế · Lựa chọn phương tiện phù hợp tuyến
            </p>
            <h2 className="mt-1 font-display text-xl font-black text-[#1B332B]">
              Chọn phương tiện đến {route.destinationName}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <div
              data-testid="transport-current-coins"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5C451] bg-[#FFF8E1] px-3 py-1.5 text-xs font-black text-[#92400E] tabular-nums"
            >
              <HeritageCoinIcon className="h-4 w-4" />
              <span>{currentCoins} xu</span>
            </div>
            <button
              type="button"
              disabled={busy}
              data-testid="transport-modal-close-btn"
              aria-label="Đóng bảng chọn phương tiện"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#D8CBB0] bg-white text-[#1B332B] hover:bg-[#F3EBD8]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Honest Route & Distance Summary */}
        <div className="mt-4 rounded-2xl border border-[#CFE0D8] bg-[#F2F8F5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#164E3F]">
              <Navigation className="h-4 w-4 text-[#F26F1D]" aria-hidden="true" />
              <span data-testid="transport-route-distance">{route.distanceLabel}</span>
            </div>
            <span className="text-[11px] font-bold text-[#254E41]">
              Hủy trước khi đi: không mất xu
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#345047]">{route.routeSummary}</p>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#254E41]">
            {route.waypointsLabels.map((wp, idx) => (
              <span key={wp} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-[#94A89F]">→</span>}
                <span className="rounded-md border border-[#D5E4DC] bg-white px-2 py-0.5">{wp}</span>
              </span>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#D7E6DE] pt-2.5 text-[11px] font-semibold text-[#3C5B51]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#F26F1D]" aria-hidden="true" />
              Đón khách: <strong className="text-[#1B332B]">{route.pickupStopLabel}</strong>
            </span>
            {route.verifiedRouteMapImage && (
              <button
                type="button"
                onClick={() => setShowRoutePhoto((v) => !v)}
                className="cursor-pointer font-extrabold text-[#164E3F] underline hover:text-[#F26F1D]"
              >
                {showRoutePhoto ? 'Ẩn ảnh thực tế khu vực trường' : 'Xem ảnh thực tế khu vực FPT School Huế'}
              </button>
            )}
          </div>

          {showRoutePhoto && route.verifiedRouteMapImage && (
            <img
              src={route.verifiedRouteMapImage}
              alt="Ảnh thực tế khuôn viên và tuyến đường FPT School Huế"
              className="mt-3 h-40 w-full rounded-xl border border-[#CFE0D8] object-cover"
            />
          )}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-bold text-[#991B1B]"
          >
            {errorMessage}
          </div>
        )}

        {/* Route-Validated Transport Modes */}
        <div className="mt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold tracking-wide text-[#425B52] uppercase">
              Phương tiện hợp lệ cho tuyến này ({options.length})
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#164E3F]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Luôn có Xe trường miễn phí (0 xu)
            </span>
          </div>

          {options.map((opt) => {
            const isSelected = activeOption?.mode === opt.mode && !opt.disabled;
            return (
              <button
                key={opt.mode}
                type="button"
                disabled={opt.disabled || busy}
                data-testid={`transport-option-${opt.mode}`}
                onClick={() => setSelectedMode(opt.mode)}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition ${
                  opt.disabled
                    ? 'cursor-not-allowed border-[#E5E0D5] bg-[#F4F2EC] text-[#7D8A85]'
                    : isSelected
                      ? 'cursor-pointer border-[#164E3F] bg-[#EBF6F1] text-[#143027]'
                      : 'cursor-pointer border-[#E2D6BD] bg-white text-[#1B332B] hover:border-[#C5A467] hover:bg-[#FFF9EB]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <VehicleIllustration mode={opt.mode} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold">{opt.label}</span>
                      {opt.recommended && !opt.disabled && (
                        <span className="rounded-md bg-[#F26F1D] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          Miễn phí · Khuyên dùng
                        </span>
                      )}
                      {opt.routeType === 'WATERWAY' && (
                        <span className="rounded-md bg-[#0284C7] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          Đường thủy
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs leading-snug opacity-90">
                      {opt.disabled && opt.disabledReason ? opt.disabledReason : opt.subtitle}
                    </p>
                    {opt.traits && (
                      <p className="mt-1 text-[11px] font-semibold text-[#516860]">{opt.traits}</p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1 text-right tabular-nums">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-black ${
                      opt.pointCost === 0 ? 'text-[#166534]' : 'text-[#9A3412]'
                    }`}
                  >
                    {opt.pointCost === 0 ? (
                      '0 xu (Miễn phí)'
                    ) : (
                      <>
                        <HeritageCoinIcon className="h-3.5 w-3.5" />
                        <span>{opt.pointCost} xu</span>
                      </>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#164E3F]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    <span>~{opt.scaledDurationSec}s mô phỏng</span>
                  </span>
                  {opt.realMinutesApprox !== null && (
                    <span className="text-[10px] font-semibold text-[#64748B]">
                      (Thực tế ~{opt.realMinutesApprox} phút)
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Balance Projection + Footer Actions */}
        <div className="mt-5 space-y-3 border-t border-[#E5DAC2] pt-4">
          <div
            data-testid="transport-balance-summary"
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5DAC2] bg-[#FAF4E5] px-4 py-2.5 text-xs tabular-nums"
          >
            <span>
              Xu hiện có: <strong className="text-[#92400E]">{currentCoins} xu</strong>
            </span>
            <span>
              Giá vé ({activeOption?.label}):{' '}
              <strong className="text-[#B91C1C]">
                {ticketCost === 0 ? '0 xu' : `-${ticketCost} xu`}
              </strong>
            </span>
            <span>
              Dự kiến còn lại:{' '}
              <strong
                data-testid="transport-projected-remaining"
                className={projectedRemaining >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'}
              >
                {projectedRemaining} xu
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={busy}
              data-testid="transport-cancel-btn"
              onClick={onClose}
              className="min-h-[44px] cursor-pointer rounded-xl border border-[#D4C5A6] bg-white px-4 py-2 text-sm font-bold text-[#324D44] hover:bg-[#F5EFE0]"
            >
              Hủy (Không mất xu)
            </button>
            <button
              type="button"
              disabled={!activeOption || activeOption.disabled || busy}
              data-testid="transport-confirm-btn"
              onClick={() => activeOption && onConfirm(activeOption)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-[#164E3F] px-5 py-2 text-sm font-extrabold text-[#FFFDF5] shadow-md transition hover:bg-[#1E6350] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check className="h-4 w-4 text-[#F5C451]" aria-hidden="true" />
              <span>{busy ? 'Đang xuất vé...' : 'Xác nhận khởi hành'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
