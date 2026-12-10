import { useState } from 'react';
import {
  Bike,
  Bus,
  CarTaxiFront,
  Check,
  Clock,
  Footprints,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  TransportModeId,
  TransportOptionSpec,
  TravelRouteSpec,
} from '../types';

export interface TransportSelectorModalProps {
  open: boolean;
  route: TravelRouteSpec | null;
  options: readonly TransportOptionSpec[];
  journeyPoints: number;
  onConfirm: (option: TransportOptionSpec) => void;
  onClose: () => void;
}

function ModeIcon({ mode }: { mode: TransportModeId }) {
  switch (mode) {
    case 'WALK':
      return <Footprints className="h-5 w-5" aria-hidden="true" />;
    case 'BICYCLE':
      return <Bike className="h-5 w-5" aria-hidden="true" />;
    case 'SCHOOL_SHUTTLE':
      return <Bus className="h-5 w-5" aria-hidden="true" />;
    case 'BUS':
      return <Bus className="h-5 w-5" aria-hidden="true" />;
    case 'TAXI':
      return <CarTaxiFront className="h-5 w-5" aria-hidden="true" />;
  }
}

/**
 * TransportSelectorModal
 * Clean, solid-surface modal allowing THCS students to choose a safe transport mode
 * from FPT School Huế to any of the 8 Huế Heritage Stations.
 * Displays strictly honest distance (verified 7.5 km for HUE-03; unverified notice otherwise).
 */
export function TransportSelectorModal({
  open,
  route,
  options,
  journeyPoints,
  onConfirm,
  onClose,
}: TransportSelectorModalProps) {
  const defaultSelected =
    options.find((o) => o.recommended && !o.disabled)?.mode ??
    options.find((o) => !o.disabled)?.mode ??
    'SCHOOL_SHUTTLE';

  const [selectedMode, setSelectedMode] = useState<TransportModeId>(defaultSelected);
  const [showRoutePhoto, setShowRoutePhoto] = useState(false);

  if (!open || !route) return null;

  const activeOption =
    options.find((o) => o.mode === selectedMode && !o.disabled) ??
    options.find((o) => !o.disabled) ??
    options[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Chọn phương tiện di chuyển đến ${route.destinationName}`}
      data-testid="transport-selector-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#12261F]/70 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-[#D5A64A] bg-[#FFFDF8] p-5 text-[#1B332B] shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5DAC2] pb-4">
          <div className="min-w-0">
            <p className="text-xs font-extrabold tracking-wider text-[#9C2824] uppercase">
              Khởi hành từ FPT School Huế · Không dịch chuyển tức thời
            </p>
            <h2 className="mt-1 font-display text-xl font-black text-[#1B332B]">
              Chọn phương tiện đến {route.destinationName}
            </h2>
          </div>
          <button
            type="button"
            data-testid="transport-modal-close-btn"
            aria-label="Đóng bảng chọn phương tiện"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#D8CBB0] bg-white text-[#1B332B] hover:bg-[#F3EBD8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Honest Route & Distance Summary */}
        <div className="mt-4 rounded-2xl border border-[#CFE0D8] bg-[#F2F8F5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#164E3F]">
              <Navigation className="h-4 w-4 text-[#F26F1D]" aria-hidden="true" />
              <span data-testid="transport-route-distance">{route.distanceLabel}</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl bg-[#FFFDF8] px-3 py-1 text-xs font-extrabold text-[#164E3F] border border-[#CFE0D8] tabular-nums">
              <Sparkles className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
              <span>Điểm hành trình: {journeyPoints}</span>
            </div>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#345047]">{route.routeSummary}</p>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#254E41]">
            {route.waypointsLabels.map((wp, idx) => (
              <span key={wp} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-[#94A89F]">→</span>}
                <span className="rounded-md bg-white px-2 py-0.5 border border-[#D5E4DC]">{wp}</span>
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

        {/* 5 THCS-Safe Transport Modes */}
        <div className="mt-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold tracking-wide text-[#425B52] uppercase">
              Phương tiện an toàn cho học sinh THCS
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#164E3F]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Đón tại cổng trường · Trả tại điểm tham quan
            </span>
          </div>

          {options.map((opt) => {
            const isSelected = activeOption?.mode === opt.mode && !opt.disabled;
            return (
              <button
                key={opt.mode}
                type="button"
                disabled={opt.disabled}
                data-testid={`transport-option-${opt.mode}`}
                onClick={() => setSelectedMode(opt.mode)}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition ${
                  opt.disabled
                    ? 'cursor-not-allowed border-[#E5E0D5] bg-[#F4F2EC] text-[#7D8A85]'
                    : isSelected
                      ? 'cursor-pointer border-[#164E3F] bg-[#EBF6F1] text-[#143027]'
                      : 'cursor-pointer border-[#E2D6BD] bg-white text-[#1B332B] hover:border-[#C5A467] hover:bg-[#FFF9EB]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      opt.disabled
                        ? 'bg-[#E2DFD7] text-[#7D8A85]'
                        : isSelected
                          ? 'bg-[#164E3F] text-[#F5C451]'
                          : 'bg-[#F5EFE2] text-[#164E3F]'
                    }`}
                  >
                    <ModeIcon mode={opt.mode} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold">{opt.label}</span>
                      {opt.recommended && !opt.disabled && (
                        <span className="rounded-md bg-[#F26F1D] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          Khuyên dùng
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs leading-snug opacity-85">
                      {opt.disabled && opt.disabledReason ? opt.disabledReason : opt.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1 text-right tabular-nums">
                  <span
                    className={`text-xs font-extrabold ${
                      opt.pointCost === 0 ? 'text-[#166534]' : 'text-[#9A3412]'
                    }`}
                  >
                    {opt.pointCost === 0 ? 'Miễn phí' : `${opt.pointCost} điểm`}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#516860]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {opt.realMinutesApprox !== null
                      ? `~${opt.realMinutesApprox} phút thực tế`
                      : `~${opt.scaledDurationSec}s hành trình`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E5DAC2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] cursor-pointer rounded-xl border border-[#D4C5A6] bg-white px-4 py-2 text-sm font-bold text-[#324D44] hover:bg-[#F5EFE0]"
          >
            Quay lại bản đồ
          </button>
          <button
            type="button"
            disabled={!activeOption || activeOption.disabled}
            data-testid="transport-confirm-btn"
            onClick={() => activeOption && onConfirm(activeOption)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-[#164E3F] px-5 py-2 text-sm font-extrabold text-[#FFFDF5] shadow-md transition hover:bg-[#1E6350] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check className="h-4 w-4 text-[#F5C451]" aria-hidden="true" />
            <span>Ra Điểm đón xe FPT & Khởi hành</span>
          </button>
        </div>
      </div>
    </div>
  );
}
