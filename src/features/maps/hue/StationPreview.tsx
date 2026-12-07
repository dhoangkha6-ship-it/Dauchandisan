import { ArrowRight, CheckCircle2, Clock, Compass, MapPin, School, ShieldAlert, X } from 'lucide-react';
import {
  HUE_STARTING_POINT_3D,
  type HeritageStationSpec,
  type StationVisualState,
} from './HeritageStationRegistry';
import {
  evaluateStationTransitionReadiness,
  OFFICIAL_FIVE_K_FRAMEWORK,
} from './MissionIntegrationAdapter';

export interface StationPreviewProps {
  mode: 'station' | 'starting_point';
  station: HeritageStationSpec | null;
  visualState?: StationVisualState;
  visited?: boolean;
  passportIssued: boolean;
  onEnterStation: (station: HeritageStationSpec) => void;
  onReturnToSchool: () => void;
  onClose: () => void;
}

const STATE_BADGE_MAP: Record<StationVisualState, { label: string; tone: string }> = {
  AVAILABLE: {
    label: 'Sẵn sàng khám phá',
    tone: 'bg-[#1a5c4e] text-[#f8f0dc] border-[#388a77]',
  },
  IN_PROGRESS: {
    label: 'Đang thực hiện',
    tone: 'bg-[#946314] text-[#fff8e6] border-[#d9a23b]',
  },
  COMPLETED: {
    label: 'Đã hoàn thành · Có con dấu',
    tone: 'bg-[#8f2521] text-[#fff6e2] border-[#d87c6a]',
  },
  CONTENT_PENDING: {
    label: 'Chờ tích hợp nội dung',
    tone: 'bg-[#2a544d] text-[#f5ecd8] border-[#6b9e93]',
  },
};

/**
 * Phase 08 §21 Steps 3–5 Destination Reveal & Journey Confirmation Card.
 * Positioned neatly in bottom-right safe area so the focused 3D landmark in the center remains clearly visible.
 * Strictly reveals configured metadata ONLY after selection, never awards fake stamps, and never links to blank routes.
 */
export function StationPreview({
  mode,
  station,
  visualState = 'CONTENT_PENDING',
  visited = false,
  passportIssued,
  onEnterStation,
  onReturnToSchool,
  onClose,
}: StationPreviewProps) {
  if (mode === 'starting_point') {
    return (
      <aside
        role="region"
        aria-label="Thông tin điểm xuất phát FPT School Huế"
        data-testid="hue-starting-point-card"
        className="pointer-events-auto fixed right-3 bottom-24 z-40 w-[min(360px,calc(100vw-24px))] rounded-2xl border-2 border-[#e0a84b] bg-[#fbf6ea]/97 p-4 text-[#1d312b] shadow-[0_18px_42px_rgba(12,24,20,0.42)] sm:right-5 sm:bottom-24"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ea6a22] text-white shadow-xs">
              <School className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#b54d14]">
                Điểm xuất phát hành trình
              </p>
              <h2 className="font-display text-base font-black text-[#18352f]">
                {HUE_STARTING_POINT_3D.label}
              </h2>
            </div>
          </div>
          <button
            type="button"
            data-testid="hue-preview-close-btn"
            aria-label="Đóng thẻ thông tin"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d6c29a] bg-[#f3e7ce] text-[#45311c] hover:bg-[#e8d5ae] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[#354c45]">
          {HUE_STARTING_POINT_3D.description}
        </p>

        <div className="mt-3 rounded-xl border border-[#dfd0b1] bg-[#f3ead6] px-3 py-2 text-[11px] font-semibold text-[#475d55]">
          Không tính vào 8 trạm di sản · Quay lại trường vẫn giữ nguyên Hộ chiếu và tiến trình.
        </div>

        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            data-testid="hue-return-school-btn"
            onClick={onReturnToSchool}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#18594b] px-3.5 py-2 text-xs font-extrabold text-[#fff8e8] shadow-xs transition hover:bg-[#20705e] cursor-pointer"
          >
            <span>Quay lại trường học</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#d0bc95] bg-white px-3 py-2 text-xs font-bold text-[#2b453e] hover:bg-[#f5ebd6] cursor-pointer"
          >
            Về bản đồ
          </button>
        </div>
      </aside>
    );
  }

  if (!station) return null;

  const readiness = evaluateStationTransitionReadiness({
    stationId: station.stationId,
    passportIssued,
  });
  const badge = STATE_BADGE_MAP[visualState];

  const primaryCtaLabel =
    visualState === 'COMPLETED'
      ? 'Khám phá lại trạm'
      : visualState === 'IN_PROGRESS'
        ? 'Tiếp tục nhiệm vụ'
        : readiness.canEnterGameplayScene
          ? 'Bắt đầu khám phá'
          : 'Xem khung trạm (Chờ nội dung)';

  return (
    <aside
      role="region"
      aria-label={`Thông tin Trạm khám phá ${station.stationNumber}`}
      data-testid="hue-station-preview-card"
      data-station-id={station.stationId}
      className="pointer-events-auto fixed right-3 bottom-24 z-40 w-[min(372px,calc(100vw-24px))] rounded-2xl border-2 border-[#d4a446] bg-[#fbf6ea]/97 p-4 text-[#1d312b] shadow-[0_18px_42px_rgba(12,24,20,0.44)] sm:right-5 sm:bottom-24"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#e4bc62] bg-[#195448] font-display text-lg font-black text-[#fff4d4] shadow-xs">
            {station.stationNumber}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${badge.tone}`}>
                {badge.label}
              </span>
              {visited && visualState !== 'COMPLETED' ? (
                <span className="rounded-md bg-[#ebe0c6] px-1.5 py-0.5 text-[10px] font-bold text-[#5e4725]">
                  Đã ghé xem
                </span>
              ) : null}
            </div>
            <h2 className="mt-1 font-display text-sm font-black leading-snug text-[#18352f]">
              {station.stationTitle}
            </h2>
          </div>
        </div>
        <button
          type="button"
          data-testid="hue-preview-close-btn"
          aria-label="Đóng thẻ trạm"
          onClick={onClose}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#d6c29a] bg-[#f3e7ce] text-[#45311c] hover:bg-[#e8d5ae] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Stylized Location Reference */}
      <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-bold text-[#3f6259]">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8f2521]" aria-hidden="true" />
        <span>
          {station.geographicPosition.relativeZone} · {station.geographicPosition.bankOrTerrain}
        </span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[#354c45]">{station.stationDescription}</p>

      {/* 5K Readiness Strip (Honest Content Pending Disclosure) */}
      <div className="mt-3 rounded-xl border border-[#dfd0b1] bg-[#f3ead6] p-2.5">
        <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#5b4322]">
          <span className="inline-flex items-center gap-1">
            <Compass className="h-3 w-3 text-[#8f2521]" aria-hidden="true" />
            Khung học tập 5K · Con dấu {station.stationNumber}
          </span>
          <span>{readiness.registeredMissionCount}/5 chặng</span>
        </div>
        <div className="mt-1.5 grid grid-cols-5 gap-1">
          {OFFICIAL_FIVE_K_FRAMEWORK.map((stage) => (
            <div
              key={stage.code}
              className="rounded-lg border border-[#d8c7a3] bg-[#fbf7ee] px-1 py-1 text-center"
            >
              <p className="font-mono text-[10px] font-black text-[#195448]">{stage.code}</p>
              <p className="truncate text-[9px] font-semibold text-[#556861]">{stage.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Honest Pending Notice or Stamp Notice */}
      {!readiness.canEnterGameplayScene ? (
        <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#d9b878] bg-[#fff5de] px-2.5 py-2 text-[11px] leading-snug text-[#6a4414]">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b46d14]" aria-hidden="true" />
          <span>{readiness.message}</span>
        </div>
      ) : null}

      <div className="mt-2 flex items-center gap-1.5 text-[10px] font-semibold text-[#5a6c65]">
        {visualState === 'COMPLETED' ? (
          <>
            <CheckCircle2 className="h-3.5 w-3.5 text-[#1a6b54]" aria-hidden="true" />
            <span>Đã đồng bộ con dấu {station.stationNumber} trong Hộ chiếu Di sản.</span>
          </>
        ) : (
          <>
            <ShieldAlert className="h-3.5 w-3.5 text-[#8f2521]" aria-hidden="true" />
            <span>Con dấu chỉ được khắc khi hoàn thành nhiệm vụ chính thức tại trạm.</span>
          </>
        )}
      </div>

      {/* Actions */}
      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          data-testid="hue-enter-station-btn"
          onClick={() => onEnterStation(station)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#18594b] px-3.5 py-2 text-xs font-extrabold text-[#fff8e8] shadow-xs transition hover:bg-[#20705e] cursor-pointer"
        >
          <span>{primaryCtaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-testid="hue-back-to-map-btn"
          onClick={onClose}
          className="rounded-xl border border-[#d0bc95] bg-white px-3 py-2 text-xs font-bold text-[#2b453e] hover:bg-[#f5ebd6] cursor-pointer"
        >
          Quay lại bản đồ
        </button>
      </div>
    </aside>
  );
}
