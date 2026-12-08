import { useState } from 'react';
import {
  ArrowLeft,
  Backpack,
  BookOpen,
  Bot,
  ChevronDown,
  ChevronUp,
  Compass,
  Minus,
  Plus,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  HUE_MAP_QUALITY_PROFILES,
  type HueMapQualityTier,
} from './HueMapTerrainMath';
import { HERITAGE_STATION_REGISTRY } from './HeritageStationRegistry';

export interface MapHUDProps {
  explorerName: string;
  explorerInitial: string;
  earnedStampsCount: number;
  totalStations: number;
  qualityTier: HueMapQualityTier;
  reducedMotion: boolean;
  guideOpen: boolean;
  selectedStationId: string | null;
  onBackToVietnam: () => void;
  onOpenPassport: () => void;
  onOpenInventory: () => void;
  onToggleGuide: () => void;
  onChangeQuality: (tier: HueMapQualityTier) => void;
  onToggleReducedMotion: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onTiltToggle: () => void;
  onResetCamera: () => void;
  onQuickSelectStation: (stationId: string) => void;
  onQuickSelectSchool: () => void;
}

/**
 * Phase 08 §20 Minimalist Heritage World Map HUD.
 * - Top-left: `DẤU CHÂN DI SẢN` + return to Vietnam Map.
 * - Top-right: Explorer avatar/nickname + live real stamp progress `X/8`.
 * - Bottom center collapsible dock: Passport, Inventory, Robot DẤU, Settings/Quality (`Cao`/`TB`/`Nhẹ`),
 *   Camera Zoom/Tilt/Reset, plus accessible keyboard-friendly station picker (`01`..`08` — NO spoiler names!).
 * - ZERO `backdrop-filter`, ZERO pulsating dots, 100% unobstructed center 3D viewport.
 */
export function MapHUD({
  explorerName,
  explorerInitial,
  earnedStampsCount,
  totalStations,
  qualityTier,
  reducedMotion,
  guideOpen,
  selectedStationId,
  onBackToVietnam,
  onOpenPassport,
  onOpenInventory,
  onToggleGuide,
  onChangeQuality,
  onToggleReducedMotion,
  onZoomIn,
  onZoomOut,
  onTiltToggle,
  onResetCamera,
  onQuickSelectStation,
  onQuickSelectSchool,
}: MapHUDProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Left Brand + Back | Right Explorer + Real Stamp Progress */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left Cluster */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex items-center gap-2.5 rounded-2xl border border-[#EBD9B5] bg-[#FFFCF5]/96 px-3.5 py-2 shadow-[0_8px_22px_rgba(36,58,54,0.16)]">
            <Compass className="h-4 w-4 text-[#E98B59]" aria-hidden="true" />
            <div className="leading-tight">
              <p className="font-display text-xs font-extrabold tracking-wider text-[#243A36] sm:text-sm">
                DẤU CHÂN DI SẢN
              </p>
              <p className="text-[11px] font-semibold text-[#28584C]">
                Bản đồ 2D Cố đô Huế · Minh họa giáo dục
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="hue-back-vietnam-btn"
            onClick={onBackToVietnam}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-[#d6b267]/85 bg-[#fbf5e6]/95 px-3 py-2 text-xs font-extrabold text-[#1c3d35] shadow-[0_6px_18px_rgba(15,28,24,0.24)] transition hover:bg-[#f2e4c4] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#8f2521]" aria-hidden="true" />
            <span className="hidden sm:inline">Bản đồ Việt Nam</span>
            <span className="sm:hidden">Việt Nam</span>
          </button>
        </div>

        {/* Top-Right Cluster: Explorer Avatar + Nickname + Live Stamp Progress X/8 */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-[#cfa54e]/85 bg-[#fbf5e6]/95 px-3 py-1.5 shadow-[0_8px_22px_rgba(15,28,24,0.28)]">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#d4a546] bg-[#1a4c42] font-display text-sm font-black text-[#f8d77f]"
          >
            {explorerInitial}
          </div>
          <div className="min-w-0 leading-tight">
            <p
              data-testid="hue-hud-explorer-name"
              className="max-w-[130px] truncate text-xs font-extrabold text-[#1c352e]"
            >
              {explorerName}
            </p>
            <p className="text-[10px] font-semibold text-[#5a6c65]">Nhà thám hiểm</p>
          </div>
          <div className="mx-0.5 h-6 w-px bg-[#d9c496]" aria-hidden="true" />
          <div
            data-testid="hue-hud-stamp-progress"
            aria-label={`Tiến trình con dấu: ${earnedStampsCount} trên ${totalStations}`}
            className="flex items-center gap-1.5 rounded-xl bg-[#8f2521] px-2.5 py-1 text-[#fff6e2]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#f6d376]" aria-hidden="true" />
            <span className="font-display text-xs font-black tabular-nums">
              {earnedStampsCount}/{totalStations}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Unified Collapsible Control Dock */}
      <div className="pointer-events-none flex flex-col items-center gap-1.5">
        {/* Settings Popover (Quality Tiers HIGH / MEDIUM / LOW + Reduced Motion) */}
        {settingsOpen && !dockCollapsed ? (
          <div
            role="dialog"
            aria-label="Cài đặt đồ họa bản đồ 3D"
            data-testid="hue-settings-popover"
            className="pointer-events-auto mb-1 w-full max-w-sm rounded-2xl border border-[#EBD9B5] bg-[#FFFCF5]/98 p-3.5 text-[#243A36] shadow-[0_14px_34px_rgba(36,58,54,0.22)]"
          >
            <div className="flex items-center justify-between border-b border-[#EBD9B5] pb-2">
              <div className="flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#E98B59]" aria-hidden="true" />
                <span className="font-display text-sm font-extrabold tracking-wide">
                  Cài đặt hiển thị bản đồ
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg px-2 py-0.5 text-[11px] font-bold text-[#48635C] hover:bg-[#FFF8E8] cursor-pointer"
              >
                Đóng
              </button>
            </div>

            <div className="mt-2.5">
              <p className="text-[11px] font-semibold text-[#48635C]">Mức chất lượng đồ họa</p>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(['HIGH', 'MEDIUM', 'LOW'] as HueMapQualityTier[]).map((tier) => {
                  const active = qualityTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      data-testid={`hue-quality-${tier.toLowerCase()}`}
                      aria-pressed={active}
                      onClick={() => onChangeQuality(tier)}
                      className={`rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                        active
                          ? 'border-[#E98B59] bg-[#F5BF53] text-[#243A36]'
                          : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#28584C] hover:bg-[#E5F3EC]'
                      }`}
                    >
                      {HUE_MAP_QUALITY_PROFILES[tier].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EBD9B5] pt-2.5">
              <div>
                <p className="text-xs font-bold text-[#243A36]">Giảm chuyển động</p>
                <p className="text-[10px] text-[#48635C]">Dừng mây trôi, thuyền & lướt camera</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reducedMotion}
                data-testid="hue-reduced-motion-toggle"
                onClick={onToggleReducedMotion}
                className={`rounded-xl border px-3 py-1 text-xs font-extrabold transition cursor-pointer ${
                  reducedMotion
                    ? 'border-[#E98B59] bg-[#F5BF53] text-[#243A36]'
                    : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#28584C]'
                }`}
              >
                {reducedMotion ? 'Đang bật' : 'Tắt'}
              </button>
            </div>
          </div>
        ) : null}

        {/* Collapse/Expand Zen Toggle */}
        <button
          type="button"
          data-testid="hue-dock-toggle-btn"
          onClick={() => setDockCollapsed((v) => !v)}
          aria-expanded={!dockCollapsed}
          className="pointer-events-auto inline-flex items-center gap-1 rounded-t-xl border border-b-0 border-[#EBD9B5] bg-[#FFFCF5]/95 px-3 py-0.5 text-[10px] font-bold text-[#28584C] shadow-xs transition hover:bg-[#FFF8E8] cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
              <span>Hiện bảng điều khiển</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
              <span>Thu gọn để ngắm toàn cảnh bản đồ</span>
            </>
          )}
        </button>

        {!dockCollapsed ? (
          <div
            data-testid="hue-bottom-dock"
            className="pointer-events-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EBD9B5] bg-[#FFFCF5]/96 px-3 py-2 text-[#243A36] shadow-[0_14px_34px_rgba(36,58,54,0.2)]"
          >
            {/* Primary Adventure Tools: Passport, Inventory, Robot DẤU, Settings */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="hue-open-passport-btn"
                onClick={onOpenPassport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E98B59] bg-gradient-to-r from-[#F5BF53] to-[#E98B59] px-3 py-1.5 text-xs font-extrabold text-[#243A36] transition hover:brightness-105 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#243A36]" aria-hidden="true" />
                <span>Hộ chiếu</span>
              </button>

              <button
                type="button"
                data-testid="hue-open-inventory-btn"
                onClick={onOpenInventory}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] px-2.5 py-1.5 text-xs font-bold text-[#28584C] transition hover:bg-[#E5F3EC] cursor-pointer"
              >
                <Backpack className="h-3.5 w-3.5 text-[#E98B59]" aria-hidden="true" />
                <span className="hidden sm:inline">Túi đồ</span>
              </button>

              <button
                type="button"
                data-testid="hue-toggle-guide-btn"
                aria-pressed={guideOpen}
                onClick={onToggleGuide}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  guideOpen
                    ? 'border-[#28584C] bg-[#28584C] text-[#FFF8E8]'
                    : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#28584C] hover:bg-[#E5F3EC]'
                }`}
              >
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                <span>DẤU</span>
              </button>

              <button
                type="button"
                data-testid="hue-toggle-settings-btn"
                aria-pressed={settingsOpen}
                aria-label="Cài đặt hiển thị bản đồ"
                onClick={() => setSettingsOpen((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  settingsOpen
                    ? 'border-[#28584C] bg-[#28584C] text-[#FFF8E8]'
                    : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#28584C] hover:bg-[#E5F3EC]'
                }`}
              >
                <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Cài đặt</span>
              </button>
            </div>

            {/* Accessible Keyboard & Touch Station Bar (Strictly Numbers 01..08 — ZERO Spoiler Names!) */}
            <nav
              aria-label="Chọn nhanh 8 trạm khám phá và điểm xuất phát"
              className="flex flex-wrap items-center gap-1"
            >
              <button
                type="button"
                data-testid="hue-quick-school-btn"
                aria-label="Điểm xuất phát FPT School Huế"
                onClick={onQuickSelectSchool}
                className={`rounded-lg border px-2 py-1 text-[11px] font-extrabold transition cursor-pointer ${
                  selectedStationId === 'fpt-school-hue'
                    ? 'border-[#E98B59] bg-[#E98B59] text-white'
                    : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#B84E1A] hover:bg-[#FDF1CF]'
                }`}
              >
                FPT
              </button>
              {HERITAGE_STATION_REGISTRY.map((station) => {
                const isSelected = selectedStationId === station.stationId;
                return (
                  <button
                    key={station.stationId}
                    type="button"
                    data-testid={`hue-station-btn-${station.stationNumber}`}
                    aria-label={`Trạm khám phá ${station.stationNumber}`}
                    aria-pressed={isSelected}
                    onClick={() => onQuickSelectStation(station.stationId)}
                    className={`h-7 w-7 rounded-lg border font-display text-[11px] font-black tabular-nums transition cursor-pointer ${
                      isSelected
                        ? 'border-[#E98B59] bg-[#F5BF53] text-[#243A36]'
                        : 'border-[#EBD9B5] bg-[#FFF8E8] text-[#28584C] hover:border-[#28584C] hover:bg-[#E5F3EC]'
                    }`}
                  >
                    {station.stationNumber}
                  </button>
                );
              })}
            </nav>

            {/* Camera Controls: Zoom In / Zoom Out / Tilt / Reset */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="hue-zoom-in-btn"
                aria-label="Phóng to bản đồ"
                onClick={onZoomIn}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] text-[#28584C] transition hover:bg-[#E5F3EC] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="hue-zoom-out-btn"
                aria-label="Thu nhỏ bản đồ"
                onClick={onZoomOut}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] text-[#28584C] transition hover:bg-[#E5F3EC] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="hue-tilt-btn"
                aria-label="Phóng to nhanh"
                onClick={onTiltToggle}
                className="rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] px-2.5 py-1.5 text-xs font-bold text-[#28584C] transition hover:bg-[#E5F3EC] cursor-pointer"
              >
                Thu phóng
              </button>
              <button
                type="button"
                data-testid="hue-reset-camera-btn"
                aria-label="Đặt lại góc nhìn toàn cảnh"
                onClick={onResetCamera}
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#28584C]/30 bg-[#28584C] px-2.5 text-[11px] font-extrabold text-[#FFF8E8] transition hover:bg-[#1E473D] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">Toàn cảnh</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
