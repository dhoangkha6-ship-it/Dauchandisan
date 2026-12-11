import {
  Bug,
  Compass,
  Eye,
  FastForward,
  Gauge,
  MapPin,
  Navigation,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { TransportModeId, VehicleViewMode } from '../types';
import type {
  TravelRouteDefinition,
  TravelSpeedMultiplier,
  TravelTickSnapshot,
} from './travelTypes';

const MODE_LABELS: Record<TransportModeId, string> = {
  WALK: 'Đi bộ',
  BICYCLE: 'Xe đạp học sinh',
  SCHOOL_SHUTTLE: 'Xe đưa đón FPT',
  BUS: 'Xe buýt Huế',
  CYCLO: 'Xích lô Huế',
  ELECTRIC_CAR: 'Xe điện di sản',
  DRAGON_BOAT: 'Thuyền rồng sông Hương',
  TAXI: 'Taxi Huế',
};

export interface TravelHUDProps {
  route: TravelRouteDefinition;
  snapshot: TravelTickSnapshot;
  pointCostPaid: number;
  viewMode: VehicleViewMode;
  speedMultiplier: TravelSpeedMultiplier;
  isMuted: boolean;
  isPaused?: boolean;
  canToggleDebug?: boolean;
  debugTrajectoryEnabled?: boolean;
  onToggleMute: () => void;
  onTogglePause?: () => void;
  onToggleSpeed: () => void;
  onToggleViewMode: () => void;
  onToggleDebugTrajectory?: () => void;
  onSkip: () => void;
}

/**
 * Interpolates live vehicle marker (x, y) along the illustrative 2D Hue route minimap.
 */
function interpolateMinimapPosition(
  route: TravelRouteDefinition,
  globalProgress: number,
): { x: number; y: number } {
  const pts = route.minimapWaypoints;
  if (pts.length === 0) return { x: 0.5, y: 0.5 };
  if (pts.length === 1) return { x: pts[0].x, y: pts[0].y };

  const clamped = Math.max(0, Math.min(1, globalProgress));
  const scaled = clamped * (pts.length - 1);
  const idx = Math.min(pts.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const a = pts[idx];
  const b = pts[idx + 1];
  return {
    x: a.x + (b.x - a.x) * localT,
    y: a.y + (b.y - a.y) * localT,
  };
}

/**
 * TravelHUD
 * Minimalist, non-obstructive HUD over the full-bleed 2D Travel World.
 * - Zero modal clutter, zero page scrolling, clear typography.
 * - Includes an explicit illustrative 2D route minimap (honestly labeled as illustrative, NOT GIS).
 * - Displays subtle optional educational landmark captions at key Hue waypoints.
 */
export function TravelHUD({
  route,
  snapshot,
  pointCostPaid,
  viewMode,
  speedMultiplier,
  isMuted,
  isPaused = false,
  canToggleDebug = false,
  debugTrajectoryEnabled = false,
  onToggleMute,
  onTogglePause,
  onToggleSpeed,
  onToggleViewMode,
  onToggleDebugTrajectory,
  onSkip,
}: TravelHUDProps) {
  const progressPct = Math.round(snapshot.globalProgress * 100);
  const hasVerifiedRouteMap = route.referenceDistanceKm !== null;
  const vehicleDot = interpolateMinimapPosition(route, snapshot.globalProgress);
  const polylinePoints = route.minimapWaypoints
    .map((p) => `${(p.x * 200).toFixed(1)},${(p.y * 116).toFixed(1)}`)
    .join(' ');

  // V14.0 §04 — Road name signage for first ~2.5s of each segment + upcoming turn notice before next segment
  const showEnteringRoadSign = snapshot.sceneProgress <= 0.44;
  const showUpcomingTurnSign =
    Boolean(snapshot.nextScene) && snapshot.sceneProgress >= 0.76 && snapshot.sceneProgress < 0.99;
  const activeRoadSignTitle = showUpcomingTurnSign && snapshot.nextScene
    ? snapshot.scene.turnInstruction ?? `Sắp vào ${snapshot.nextScene.roadSignLabel ?? snapshot.nextScene.roadName}`
    : snapshot.scene.roadSignLabel ?? snapshot.scene.roadName;
  const activeRoadSignTag = showUpcomingTurnSign ? 'Sắp chuyển đoạn' : 'Đang đi trên';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between overflow-hidden p-3 sm:p-4">
      {/* Top Bar: Slim Route, Current Road & Progress on Left + Compact Controls on Right */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left Slim Journey Plaque */}
        <div
          data-testid="travel-hud-header"
          className="pointer-events-auto max-w-md rounded-2xl border border-[#D5A64A]/85 bg-[#FFFDF8]/95 px-3 py-2 text-[#1B332B] shadow-lg"
        >
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#164E3F] text-[#F5C451]">
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold tracking-wide text-[#9C2824] uppercase">
                <span>
                  {snapshot.scene.sceneId} · {MODE_LABELS[snapshot.mode]}
                </span>
                <span className="text-[#94A3B8]">•</span>
                <span className="text-[#164E3F]">
                  {viewMode === 'INTERIOR_WINDOW' ? 'Góc nhìn hành khách' : 'Góc nhìn ngoài xe'}
                </span>
                {route.referenceDistanceKm !== null && (
                  <>
                    <span className="text-[#94A3B8]">•</span>
                    <span className="text-[#164E3F] tabular-nums">
                      {route.referenceDistanceKm.toFixed(1)} km · ~{route.referenceDrivingMinutes}p
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs font-black text-[#1B332B]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#F26F1D]" aria-hidden="true" />
                <span className="truncate" data-testid="travel-current-road">
                  {snapshot.scene.roadName}
                </span>
              </div>
            </div>
            <span className="shrink-0 rounded-lg bg-[#EEF6F2] px-2 py-0.5 text-[11px] font-black text-[#164E3F] tabular-nums">
              {progressPct}%
            </span>
          </div>

          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5DEC9]">
            <div
              className="h-full rounded-full bg-[#F26F1D] transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Top-Right Compact Controls + Upper-Right Minimap Column (never overlaps lower cabin seats) */}
        <div className="flex flex-col items-end gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#D5A64A]/85 bg-[#FFFDF8]/95 p-1.5 text-[#1B332B] shadow-lg">
          <button
            type="button"
            data-testid="transit-mute-btn"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Bật âm thanh hành trình' : 'Tắt âm thanh hành trình'}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#D4E3DC] bg-[#F4FAF7] text-[#164E3F] transition hover:bg-[#E2F2EB]"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-[#9C2824]" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#164E3F]" aria-hidden="true" />
            )}
          </button>

          {onTogglePause && (
            <button
              type="button"
              data-testid="transit-pause-btn"
              onClick={onTogglePause}
              aria-label={isPaused ? 'Tiếp tục hành trình' : 'Tạm dừng hành trình'}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-[#D4E3DC] bg-[#F4FAF7] px-2.5 text-xs font-black text-[#164E3F] transition hover:bg-[#E2F2EB]"
            >
              {isPaused ? (
                <Play className="h-3.5 w-3.5 text-[#1E9E5A]" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5 text-[#F26F1D]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isPaused ? 'Tiếp tục' : 'Tạm dừng'}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="transit-speed-btn"
            onClick={onToggleSpeed}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-[#D4E3DC] bg-[#F4FAF7] px-2.5 text-xs font-black text-[#164E3F] transition hover:bg-[#E2F2EB]"
          >
            <Gauge className="h-3.5 w-3.5 text-[#F26F1D]" aria-hidden="true" />
            <span>{speedMultiplier}x</span>
          </button>

          <button
            type="button"
            data-testid="transit-toggle-camera-btn"
            onClick={onToggleViewMode}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D4E3DC] bg-[#F4FAF7] px-2.5 text-xs font-extrabold text-[#164E3F] transition hover:bg-[#E2F2EB]"
          >
            <Eye className="h-3.5 w-3.5 text-[#F26F1D]" aria-hidden="true" />
            <span className="hidden sm:inline">
              {viewMode === 'EXTERIOR_FOLLOW' ? 'Trong xe' : 'Ngoài xe'}
            </span>
          </button>

          {canToggleDebug && onToggleDebugTrajectory && (
            <button
              type="button"
              data-testid="transit-debug-trajectory-btn"
              onClick={onToggleDebugTrajectory}
              title="Developer Trajectory Debug (Ctrl+Shift+D)"
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border px-2 text-xs font-black transition ${
                debugTrajectoryEnabled
                  ? 'border-[#16A34A] bg-[#DCFCE7] text-[#14532D]'
                  : 'border-[#D4E3DC] bg-[#F4FAF7] text-[#475569] hover:bg-[#E2F2EB]'
              }`}
            >
              <Bug className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Debug</span>
            </button>
          )}

          <button
            type="button"
            data-testid="transit-skip-long-road-btn"
            onClick={onSkip}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#164E3F] px-3 text-xs font-extrabold text-[#FFFDF5] shadow-sm transition hover:bg-[#1E6350]"
          >
            <FastForward className="h-3.5 w-3.5 text-[#F5C451]" aria-hidden="true" />
            <span>Bỏ qua</span>
          </button>
        </div>

        {hasVerifiedRouteMap ? (
          <div
            data-testid="travel-illustrative-minimap"
            className="pointer-events-auto w-48 rounded-2xl border border-[#D5A64A]/85 bg-[#FFFDF8]/95 p-2 text-[#1B332B] shadow-lg sm:w-52"
          >
            <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-extrabold tracking-wide text-[#3C584F] uppercase">
              <span className="inline-flex items-center gap-1">
                <Compass className="h-3 w-3 text-[#F26F1D]" aria-hidden="true" />
                Sơ đồ mô phỏng
              </span>
              <span className="font-black text-[#164E3F] tabular-nums">
                {snapshot.sceneIndex + 1}/{route.scenes.length}
              </span>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-[#D8CEB8] bg-[#EEF5EE]">
              <svg
                viewBox="0 0 200 116"
                className="block h-[82px] w-full"
                role="img"
                aria-label={`Sơ đồ tuyến đường mô phỏng từ ${route.origin} đến ${route.destination}`}
              >
                {/* Route-specific schematic terrain backdrop (NEVER hardcodes Cầu Phú Xuân on H02 or H05!) */}
                {route.routeId === 'FPT_HUE_TO_HUE03' && (
                  <>
                    <path
                      d="M 0 64 Q 58 46, 102 42 T 200 22"
                      fill="none"
                      stroke="#64B8B0"
                      strokeWidth="12"
                      strokeLinecap="round"
                      opacity="0.55"
                    />
                    <rect
                      x="14"
                      y="8"
                      width="44"
                      height="28"
                      rx="3"
                      fill="#E7DBC4"
                      stroke="#8A7960"
                      strokeWidth="1.5"
                    />
                  </>
                )}
                {route.routeId === 'FPT_TO_H02' && (
                  <>
                    {/* Southern foothills & Ngũ Phong hills */}
                    <path
                      d="M 0 78 Q 55 58, 105 84 T 200 105 L 200 116 L 0 116 Z"
                      fill="#C6DEB4"
                      opacity="0.7"
                    />
                    <circle cx="48" cy="96" r="14" fill="#99C287" opacity="0.6" />
                  </>
                )}
                {route.routeId === 'FPT_TO_H05' && (
                  <>
                    {/* Lower Perfume River / Tam Giang village delta */}
                    <path
                      d="M 0 28 Q 72 18, 132 34 T 200 12"
                      fill="none"
                      stroke="#64B8B0"
                      strokeWidth="10"
                      strokeLinecap="round"
                      opacity="0.48"
                    />
                    {/* Roundabout marker on QL49B -> ĐT2 */}
                    <circle
                      cx="112"
                      cy="42"
                      r="5.5"
                      fill="#FFFDF5"
                      stroke="#164E3F"
                      strokeWidth="1.4"
                    />
                  </>
                )}

                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke="#164E3F"
                  strokeWidth="2.5"
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {route.minimapWaypoints
                  .filter((wp) => wp.isMajorLandmark)
                  .map((wp) => (
                    <circle
                      key={wp.id}
                      cx={wp.x * 200}
                      cy={wp.y * 116}
                      r="3"
                      fill="#FFFDF5"
                      stroke="#164E3F"
                      strokeWidth="1.5"
                    />
                  ))}

                {/* Dynamic route-specific labels */}
                {route.routeId === 'FPT_HUE_TO_HUE03' ? (
                  <>
                    <text x="150" y="109" fontSize="7" fontWeight="800" fill="#1B332B">
                      FPT Huế
                    </text>
                    <text x="84" y="45" fontSize="6.5" fontWeight="800" fill="#0F5C52">
                      Cầu Phú Xuân
                    </text>
                    <text x="20" y="16" fontSize="6.5" fontWeight="800" fill="#7C2D12">
                      Ngọ Môn
                    </text>
                  </>
                ) : route.routeId === 'FPT_TO_H02' ? (
                  <>
                    <text x="148" y="20" fontSize="7" fontWeight="800" fill="#1B332B">
                      FPT Huế
                    </text>
                    <text x="92" y="72" fontSize="6.5" fontWeight="800" fill="#164E3F">
                      Tam Thai
                    </text>
                    <text x="14" y="108" fontSize="6.5" fontWeight="800" fill="#7C2D12">
                      Huyền Trân
                    </text>
                  </>
                ) : route.routeId === 'FPT_TO_H05' ? (
                  <>
                    <text x="148" y="109" fontSize="7" fontWeight="800" fill="#1B332B">
                      FPT Huế
                    </text>
                    <text x="118" y="40" fontSize="6.5" fontWeight="800" fill="#0F5C52">
                      VX → ĐT2
                    </text>
                    <text x="14" y="16" fontSize="6.5" fontWeight="800" fill="#7C2D12">
                      Làng Sình
                    </text>
                  </>
                ) : (
                  <>
                    <text x="148" y="109" fontSize="7" fontWeight="800" fill="#1B332B">
                      FPT Huế
                    </text>
                    <text x="16" y="16" fontSize="6.5" fontWeight="800" fill="#7C2D12">
                      {route.destination.slice(0, 14)}
                    </text>
                  </>
                )}

                <circle
                  cx={vehicleDot.x * 200}
                  cy={vehicleDot.y * 116}
                  r="6"
                  fill="rgba(242, 111, 29, 0.28)"
                />
                <circle
                  cx={vehicleDot.x * 200}
                  cy={vehicleDot.y * 116}
                  r="3.6"
                  fill="#F26F1D"
                  stroke="#FFFDF5"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto rounded-xl border border-[#D5A64A]/80 bg-[#FFFDF8]/95 px-3 py-1.5 text-[11px] font-bold text-[#355349] shadow-md">
            Chặng {snapshot.sceneIndex + 1}/{route.scenes.length} · {snapshot.scene.title}
          </div>
        )}
        </div>
      </div>

      {/* V14.0 §04 — Dynamic Road Name & Turn Signage (sourced strictly from RouteRegistry) */}
      {(showEnteringRoadSign || showUpcomingTurnSign) && (
        <div
          data-testid="travel-road-sign-banner"
          className="pointer-events-none mx-auto mt-1 flex items-center gap-2.5 rounded-2xl border-2 border-[#F5C451] bg-[#144B3C]/95 px-4 py-2 text-[#FFFDF5] shadow-xl"
        >
          <span className="rounded-lg bg-[#F5C451] px-2 py-0.5 text-[10px] font-black tracking-wide text-[#133A2E] uppercase">
            {activeRoadSignTag}
          </span>
          <span className="text-sm font-black tracking-tight sm:text-base">
            {activeRoadSignTitle}
          </span>
        </div>
      )}

      {/* Bottom Area: Clean non-obstructive Landmark Caption only (zero overlap with cabin seats) */}
      <div className="flex items-end justify-center pb-1">
        {snapshot.activeLandmark && (
          <div
            data-testid="travel-landmark-caption"
            className="pointer-events-none mx-auto max-w-md rounded-2xl border border-[#F5C451]/90 bg-[#14372D]/95 px-4 py-2 text-[#FFFDF5] shadow-xl"
          >
            <div className="flex items-center gap-2 text-xs font-black text-[#F5C451]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{snapshot.activeLandmark.title}</span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#E6F2EC]">
              {snapshot.activeLandmark.subtitle}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
