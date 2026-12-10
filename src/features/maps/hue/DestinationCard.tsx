import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import type { HeritageStationSpec, StationVisualState } from './HeritageStationRegistry';
import { getHueGeoRecord } from './HueGeoRegistry';
import {
  getHueLandmarkProfile,
  resolveHueLandmarkArtworkUrl,
  type MiddleSchoolGrade,
} from './hueLandmarkCatalog';

export interface DestinationCardProps {
  station: HeritageStationSpec;
  visualState: StationVisualState;
  visited: boolean;
  completedMissionCount: number;
  totalMissionCount: number;
  hasStamp: boolean;
  defaultGrade?: MiddleSchoolGrade;
  onStartJourney: (destinationId: string, station: HeritageStationSpec) => void;
  onClose: () => void;
}

const GRADE_OPTIONS: ReadonlyArray<{ id: MiddleSchoolGrade; label: string }> = [
  { id: '6', label: 'Lớp 6' },
  { id: '7', label: 'Lớp 7' },
  { id: '8', label: 'Lớp 8' },
];

/**
 * Unified DestinationCard (V13.2 §C & §D).
 * Used identically for all 8 fixed Hue Heritage Stations (`HUE-01` .. `HUE-08`):
 * 1. Unique bespoke hand-painted 2D landmark illustration
 * 2. Station Name
 * 3. Actual Landmark Name & Verified Coordinates
 * 4. Reason to explore the landmark
 * 5. Grade-appropriate knowledge (Lớp 6 / Lớp 7 / Lớp 8)
 * 6. Real mission progress & stamp status
 * 7. "Bắt đầu hành trình" CTA passing `destinationId` into TravelController
 */
export function DestinationCard({
  station,
  visualState,
  visited,
  completedMissionCount,
  totalMissionCount,
  hasStamp,
  defaultGrade = '7',
  onStartJourney,
  onClose,
}: DestinationCardProps) {
  const [selectedGrade, setSelectedGrade] = useState<MiddleSchoolGrade>(defaultGrade);

  const landmark = getHueLandmarkProfile(station.stationId);
  const geo = getHueGeoRecord(station.stationId);
  const artworkUrl = resolveHueLandmarkArtworkUrl(station.stationId);

  const safeTotal = Math.max(1, totalMissionCount || station.missionIds.length || 5);
  const safeCompleted = hasStamp
    ? safeTotal
    : Math.min(safeTotal, Math.max(0, completedMissionCount));
  const progressPct = Math.round((safeCompleted / safeTotal) * 100);

  const stampBadge = hasStamp
    ? {
        label: `Đã nhận con dấu ${station.stationNumber}`,
        tone: 'border-[#2B6E4F] bg-[#E8F6EE] text-[#1D5A3E]',
      }
    : visualState === 'IN_PROGRESS' || visited
      ? {
          label: `Đang khám phá · Chưa đóng dấu ${station.stationNumber}`,
          tone: 'border-[#E59220]/70 bg-[#FFF5E2] text-[#9A5309]',
        }
      : {
          label: `Chưa nhận con dấu ${station.stationNumber}`,
          tone: 'border-[#C8DDD4] bg-[#F3FAF7] text-[#28584C]',
        };

  return (
    <aside
      role="region"
      aria-label={`Thông tin Trạm ${station.stationNumber} — ${landmark?.actualLandmarkName ?? station.stationTitle}`}
      data-testid="hue-destination-card"
      data-station-id={station.stationId}
      className="pointer-events-auto fixed top-16 right-3 bottom-20 z-40 flex w-[min(404px,calc(100vw-24px))] flex-col overflow-hidden rounded-3xl border-2 border-[#D9AA4C] bg-[#FFFDF7] text-[#1D3B32] shadow-[0_24px_56px_rgba(18,45,38,0.32)] sm:right-5"
    >
      {/* 1. Bespoke Hand-Painted 2D Landmark Illustration (16:9) */}
      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-[#DCEFE8]">
        <img
          src={artworkUrl}
          alt={landmark?.actualLandmarkName ?? station.stationTitle}
          decoding="async"
          className="h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#122D25]/80 via-[#122D25]/25 to-transparent"
        />

        {/* Station Number Badge */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-[#F5CA69] bg-[#174A3C] font-display text-sm font-black text-[#FFFDF5] shadow-md">
            {station.stationNumber}
          </span>
          {landmark?.terrainTag && (
            <span className="rounded-xl border border-[#FFF5DC]/50 bg-[#14372D]/85 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-[#FFF5DC]">
              {landmark.terrainTag}
            </span>
          )}
        </div>

        {/* Close Button */}
        <button
          type="button"
          data-testid="hue-preview-close-btn"
          aria-label="Đóng thẻ địa danh"
          onClick={onClose}
          className="absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#FFF8E8]/60 bg-[#14372D]/80 text-[#FFFDF5] transition hover:bg-[#1E5646]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Overlaid Station Title on Bottom Scrim */}
        <div className="absolute inset-x-3 bottom-2.5">
          <p className="text-[10px] font-extrabold tracking-wider text-[#F7CF72] uppercase">
            Trạm {station.stationNumber} · Hành trình Di sản Huế
          </p>
          <h2
            data-testid="destination-card-station-title"
            className="font-display text-base font-black leading-tight text-[#FFFDF6] drop-shadow-xs sm:text-lg"
          >
            {landmark?.stationTitle ?? station.stationTitle}
          </h2>
        </div>
      </div>

      {/* Scrollable Structured Body */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
        {/* 2. Actual Landmark Name & Verified WGS84 Location */}
        <div className="rounded-2xl border border-[#CBE2D8] bg-[#F5FBF8] p-3">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D96B27]" aria-hidden="true" />
            <div className="min-w-0">
              <p
                data-testid="destination-card-landmark-name"
                className="text-sm font-black text-[#173A30]"
              >
                {landmark?.actualLandmarkName ?? geo?.geographicAnchor}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#47685D]">
                {landmark?.landmarkAddress ?? geo?.geographicAnchor}
              </p>
              {geo && (
                <p
                  data-testid="destination-card-wgs84"
                  className="mt-1 font-mono text-[10px] font-bold text-[#356355]"
                >
                  Tọa độ xác minh: {geo.latitude.toFixed(4)}°N, {geo.longitude.toFixed(4)}°E
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 3. Reason to Explore */}
        <div>
          <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#8C3B14] uppercase">
            <Compass className="h-3.5 w-3.5 text-[#D96B27]" aria-hidden="true" />
            <span>Vì sao nên khám phá địa danh này?</span>
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#2F4E44]">
            {landmark?.whyExplore ?? station.stationDescription}
          </p>
        </div>

        {/* 4. Grade-Appropriate Knowledge (Lớp 6 / 7 / 8) */}
        <div className="rounded-2xl border border-[#E5D4AE] bg-[#FFF8E8] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#5C4110] uppercase">
              <GraduationCap className="h-3.5 w-3.5 text-[#1B5E4B]" aria-hidden="true" />
              <span>Kiến thức theo khối lớp</span>
            </h3>
            <div className="flex items-center gap-1" role="tablist" aria-label="Chọn khối lớp">
              {GRADE_OPTIONS.map((g) => {
                const active = selectedGrade === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`destination-grade-${g.id}`}
                    onClick={() => setSelectedGrade(g.id)}
                    className={`cursor-pointer rounded-lg px-2 py-0.5 text-[11px] font-extrabold transition ${
                      active
                        ? 'bg-[#174A3C] text-[#FFFDF5]'
                        : 'border border-[#DEC899] bg-white text-[#4E635B] hover:bg-[#F5EBD2]'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>
          <p
            data-testid="destination-card-grade-knowledge"
            className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed font-medium text-[#2E4B41]"
          >
            <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B5E4B]" aria-hidden="true" />
            <span>{landmark?.gradeKnowledge[selectedGrade] ?? station.learningObjectives[0]}</span>
          </p>
        </div>

        {/* 5. Mission Progress & Stamp Status */}
        <div className="rounded-2xl border border-[#D4E4DC] bg-white p-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-[#1E4438]">Tiến độ nhiệm vụ</span>
            <span
              data-testid="destination-card-mission-progress"
              className="font-display font-black text-[#174A3C] tabular-nums"
            >
              {safeCompleted}/{safeTotal} nhiệm vụ
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E6EFEA]">
            <div
              className="h-full rounded-full bg-[#247A5E] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div
            data-testid="destination-card-stamp-status"
            className={`mt-2.5 flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold ${stampBadge.tone}`}
          >
            {hasStamp ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{stampBadge.label}</span>
            {hasStamp && <Sparkles className="ml-auto h-3.5 w-3.5 text-[#D48A1E]" aria-hidden="true" />}
          </div>
        </div>
      </div>

      {/* 6. Primary CTA: "Bắt đầu hành trình" -> passes destinationId into TravelController */}
      <div className="flex shrink-0 items-center gap-2 border-t border-[#E6D9BC] bg-[#FFF9EB] px-4 py-3">
        <button
          type="button"
          data-testid="hue-enter-station-btn"
          onClick={() => onStartJourney(station.stationId, station)}
          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#174A3C] px-4 py-3 text-sm font-black text-[#FFFDF5] shadow-md transition hover:bg-[#1F614F]"
        >
          <span>Bắt đầu hành trình</span>
          <ArrowRight className="h-4 w-4 text-[#F5CA69]" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-testid="hue-back-to-map-btn"
          onClick={onClose}
          className="cursor-pointer rounded-2xl border border-[#C6DFD4] bg-white px-3.5 py-3 text-xs font-extrabold text-[#254037] transition hover:bg-[#EAF6F0]"
        >
          Đóng
        </button>
      </div>
    </aside>
  );
}
