import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Navigation,
  School,
  X,
} from 'lucide-react';
import {
  HUE_STARTING_POINT_3D,
  type HeritageStationSpec,
  type StationVisualState,
} from './HeritageStationRegistry';
import {
  evaluateStationTransitionReadiness,
  OFFICIAL_FIVE_K_FRAMEWORK,
} from './MissionIntegrationAdapter';
import {
  formatVerifiedRoadDistance,
  FPT_SCHOOL_HUE_ORIGIN,
  getDirectDistanceFromSchoolKm,
  getHueGeoRecord,
} from './HueGeoRegistry';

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
    tone: 'bg-[#357D68] text-[#FFF8E8] border-[#357D68]',
  },
  IN_PROGRESS: {
    label: 'Đang khám phá',
    tone: 'bg-[#E59220] text-[#FFF8E8] border-[#E59220]',
  },
  COMPLETED: {
    label: 'Đã nhận con dấu',
    tone: 'bg-[#2B6E4F] text-[#FFF8E8] border-[#2B6E4F]',
  },
  CONTENT_PENDING: {
    label: 'Đang chuẩn bị hoạt động',
    tone: 'bg-[#EEE8F7] text-[#554270] border-[#D5C6EC]',
  },
};

/**
 * Station Destination Preview Card (V6.0 + V7.0):
 * - Bright Jade/Mint/Cream travel journal aesthetic.
 * - Shows verified geographic anchor & coordinates + STRICTLY HONEST road distance:
 *   displays verified km ONLY when verified (HUE-03: ~7.5 km), otherwise displays
 *   "Chưa có dữ liệu khoảng cách xác minh" (plus honest Haversine coordinate reference).
 * - ZERO internal teacher/publishing jargon ("Chờ GV xuất bản", "CONTENT PENDING", etc.).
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
        className="pointer-events-auto fixed right-3 bottom-20 z-40 w-[min(368px,calc(100vw-24px))] rounded-3xl border-2 border-[#F4C76A] bg-[#FFF8E8]/97 p-4 text-[#1F4237] shadow-[0_18px_42px_rgba(25,58,49,0.28)] sm:right-5 sm:bottom-20"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F58220] text-white shadow-xs">
              <School className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-extrabold tracking-wider text-[#C65B0C] uppercase">
                Điểm xuất phát hành trình
              </p>
              <h2 className="font-display text-base font-black text-[#1F4237]">
                {FPT_SCHOOL_HUE_ORIGIN.label}
              </h2>
            </div>
          </div>
          <button
            type="button"
            data-testid="hue-preview-close-btn"
            aria-label="Đóng thẻ thông tin"
            onClick={onClose}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#D4E4DC] bg-white text-[#2E5449] hover:bg-[#D9EFE5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[#3A594F]">
          {HUE_STARTING_POINT_3D.description}
        </p>

        <div className="mt-2.5 rounded-2xl border border-[#CFE4DA] bg-[#EAF6F0] px-3 py-2 text-[11px] font-semibold text-[#2B594B]">
          {FPT_SCHOOL_HUE_ORIGIN.address}
        </div>

        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            data-testid="hue-return-school-btn"
            onClick={onReturnToSchool}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#357D68] px-3.5 py-2.5 text-xs font-extrabold text-[#FFF8E8] shadow-xs transition hover:bg-[#276351]"
          >
            <span>Quay lại trường học</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-[#C6DFD4] bg-white px-3 py-2.5 text-xs font-bold text-[#254037] hover:bg-[#EAF6F0]"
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
  const geo = getHueGeoRecord(station.stationId);
  const roadDistance = formatVerifiedRoadDistance(station.stationId);
  const directKm = getDirectDistanceFromSchoolKm(station.stationId);

  const primaryCtaLabel =
    visualState === 'COMPLETED'
      ? 'Khám phá lại trạm'
      : visualState === 'IN_PROGRESS'
        ? 'Tiếp tục hành trình'
        : readiness.canEnterGameplayScene
          ? 'Bắt đầu khám phá'
          : 'Ghé xem không gian trạm';

  return (
    <aside
      role="region"
      aria-label={`Thông tin Trạm khám phá ${station.stationNumber}`}
      data-testid="hue-station-preview-card"
      data-station-id={station.stationId}
      className="pointer-events-auto fixed right-3 bottom-20 z-40 w-[min(384px,calc(100vw-24px))] rounded-3xl border-2 border-[#F4C76A] bg-[#FFF8E8]/98 p-4 text-[#1F4237] shadow-[0_20px_48px_rgba(25,58,49,0.28)] sm:right-5 sm:bottom-20"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#F4C76A] bg-[#357D68] font-display text-lg font-black text-[#FFF8E8] shadow-xs">
            {station.stationNumber}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-extrabold ${badge.tone}`}>
                {badge.label}
              </span>
              {visited && visualState !== 'COMPLETED' ? (
                <span className="rounded-lg bg-[#D9EFE5] px-1.5 py-0.5 text-[10px] font-bold text-[#255C4C]">
                  Đã ghé thăm
                </span>
              ) : null}
            </div>
            <h2 className="mt-1 font-display text-sm font-black leading-snug text-[#1F4237]">
              {station.stationTitle}
            </h2>
          </div>
        </div>
        <button
          type="button"
          data-testid="hue-preview-close-btn"
          aria-label="Đóng thẻ trạm"
          onClick={onClose}
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#D4E4DC] bg-white text-[#2E5449] hover:bg-[#D9EFE5]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Verified Geographic Anchor + Honest Distance Panel */}
      <div className="mt-3 space-y-1.5 rounded-2xl border border-[#CBE2D8] bg-white/92 p-3 text-[11px]">
        <div className="flex items-start gap-1.5 font-bold text-[#275A4B]">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E9996F]" aria-hidden="true" />
          <span>{geo?.geographicAnchor ?? station.geographicPosition.relativeZone}</span>
        </div>

        <div className="flex items-start gap-1.5 text-[#3F5E54]" data-testid="hue-station-road-distance">
          <Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#357D68]" aria-hidden="true" />
          <div>
            <span className="font-bold">Từ FPT School Huế: </span>
            <span className={roadDistance.isVerified ? 'font-extrabold text-[#1F5A48]' : 'font-semibold text-[#647D74]'}>
              {roadDistance.label}
            </span>
            {directKm !== null && (
              <span className="block text-[10px] text-[#6B847B]">
                Khoảng cách đường chim bay (tọa độ): ~{directKm.toFixed(1)} km ·{' '}
                {geo?.locationType === 'PHYSICAL_SITE' ? 'Địa điểm thực tế' : 'Điểm học tập đại diện'}
              </span>
            )}
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-[#38564C]">{station.stationDescription}</p>

      {/* Compact 5K Framework Strip */}
      <div className="mt-3 rounded-2xl border border-[#E5D7B7] bg-[#FFF4DC]/75 p-2.5">
        <div className="flex items-center justify-between text-[10px] font-extrabold text-[#6E4C14]">
          <span className="inline-flex items-center gap-1">
            <Compass className="h-3 w-3 text-[#357D68]" aria-hidden="true" />
            Hành trình 5K · Con dấu {station.stationNumber}
          </span>
        </div>
        <div className="mt-1.5 grid grid-cols-5 gap-1">
          {OFFICIAL_FIVE_K_FRAMEWORK.map((stage) => (
            <div
              key={stage.code}
              className="rounded-lg border border-[#E2D4B4] bg-white px-1 py-1 text-center"
            >
              <p className="font-mono text-[10px] font-black text-[#357D68]">{stage.code}</p>
              <p className="truncate text-[9px] font-semibold text-[#567067]">{stage.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Friendly Preparation Notice (Zero Internal/Teacher Jargon!) */}
      {!readiness.canEnterGameplayScene ? (
        <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#DFD4EE] bg-[#F7F3FC] px-3 py-2 text-[11px] leading-snug text-[#544070]">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7D63A8]" aria-hidden="true" />
          <span>Hoạt động tại trạm này đang được chuẩn bị và sẽ sớm sẵn sàng để em khám phá.</span>
        </div>
      ) : visualState === 'COMPLETED' ? (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-[#2A6E53]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Em đã sưu tầm con dấu {station.stationNumber} vào Hộ chiếu Di sản!</span>
        </div>
      ) : null}

      {/* Actions */}
      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          data-testid="hue-enter-station-btn"
          onClick={() => onEnterStation(station)}
          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#357D68] px-3.5 py-2.5 text-xs font-black text-[#FFF8E8] shadow-xs transition hover:bg-[#276351]"
        >
          <span>{primaryCtaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#F4C76A]" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-testid="hue-back-to-map-btn"
          onClick={onClose}
          className="cursor-pointer rounded-xl border border-[#C6DFD4] bg-white px-3 py-2.5 text-xs font-bold text-[#254037] hover:bg-[#EAF6F0]"
        >
          Quay lại
        </button>
      </div>
    </aside>
  );
}
