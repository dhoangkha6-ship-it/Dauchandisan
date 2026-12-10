import { useState } from 'react';
import {
  ArrowLeft,
  Backpack,
  BookMarked,
  BookOpen,
  Bot,
  ClipboardList,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AudioChannelSettings } from '../types/heritageGameplay.types';
import { WalletHudAndModal } from '../../../features/economy/WalletHudAndModal';

export interface HeritageGameplayHUDProps {
  stationLabel: string;
  sceneLabel: string;
  isSandbox?: boolean;
  studentDisplayName: string;
  earnedStampsCount: number;
  totalStampsCount: number;
  activeQuestCount: number;
  discoveriesCount: number;
  audioSettings: AudioChannelSettings;
  reducedMotion: boolean;
  onBackToMap: () => void;
  onOpenPassport: () => void;
  onOpenInventory: () => void;
  onOpenJournal: () => void;
  onToggleQuests: () => void;
  onToggleDau: () => void;
  onUpdateAudio: (patch: Partial<AudioChannelSettings>) => void;
  onToggleReducedMotion: () => void;
}

/**
 * Phase 09 §38: Shared Minimalist Gameplay HUD for all Heritage Stations & Sandbox.
 * - Keeps >80% of the exploration viewport clean and unobstructed.
 * - Top-left: Back to Huế Map + Current Station / Scene title.
 * - Top-right: Student identity + Stamp journey counter (X/8).
 * - Bottom bar: Passport, Inventory, Knowledge Journal, Quests, Robot AI DẤU, Audio/Settings.
 */
export function HeritageGameplayHUD({
  stationLabel,
  sceneLabel,
  isSandbox = false,
  studentDisplayName,
  earnedStampsCount,
  totalStampsCount,
  activeQuestCount,
  discoveriesCount,
  audioSettings,
  reducedMotion,
  onBackToMap,
  onOpenPassport,
  onOpenInventory,
  onOpenJournal,
  onToggleQuests,
  onToggleDau,
  onUpdateAudio,
  onToggleReducedMotion,
}: HeritageGameplayHUDProps) {
  const [audioPopoverOpen, setAudioPopoverOpen] = useState(false);

  return (
    <>
      {/* Top Bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-2.5 sm:p-4">
        {/* Top-Left: Return to Map + Station Context */}
        <div className="pointer-events-auto flex min-w-0 flex-1 flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-testid="hud-back-to-map-btn"
            onClick={onBackToMap}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border border-[#d4a446]/80 bg-[#17392f]/96 px-2.5 py-1.5 text-[11px] font-extrabold text-[#fbf5e6] shadow-md transition hover:bg-[#1e4b3e] sm:px-3 sm:py-2 sm:text-xs cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#f4d482]" aria-hidden="true" />
            <span>Bản đồ Huế</span>
          </button>

          <div className="min-w-0 max-w-full rounded-2xl border border-[#d4a446]/70 bg-[#faf4e4]/97 px-3 py-1.5 text-[#17322b] shadow-md sm:px-3.5">
            <div className="flex items-center gap-2">
              <span className="truncate font-display text-xs font-black sm:text-sm">{stationLabel}</span>
              {isSandbox && (
                <span className="shrink-0 rounded-md bg-[#8f2521] px-1.5 py-0.5 text-[10px] font-extrabold text-[#fff4de]">
                  SANDBOX TEST
                </span>
              )}
            </div>
            <p className="truncate text-[10px] font-semibold text-[#476158] sm:text-[11px]">{sceneLabel}</p>
          </div>
        </div>

        {/* Top-Right: Heritage Wallet Coin HUD + Explorer Badge + Stamp Progress */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <WalletHudAndModal stampCount={earnedStampsCount} compact />
          <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-[#d4a446]/70 bg-[#17392f]/96 px-2.5 py-1.5 text-[#fbf5e6] shadow-md sm:px-3.5 sm:py-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#d4a446] font-display text-xs font-black text-[#17322b]">
              {(studentDisplayName || 'H').slice(0, 1).toUpperCase()}
            </div>
            <div className="hidden sm:block leading-tight">
              <p className="max-w-[130px] truncate text-xs font-extrabold">{studentDisplayName}</p>
              <p className="text-[10px] text-[#f3cf78]">
                Con dấu Huế: {earnedStampsCount}/{totalStampsCount}
              </p>
            </div>
            <span className="sm:hidden text-xs font-extrabold text-[#f3cf78]">
              {earnedStampsCount}/{totalStampsCount}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Compact Action Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-2.5 z-30 flex justify-center px-2 sm:bottom-3 sm:px-3">
        <div className="pointer-events-auto relative flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#d4a446]/75 bg-[#16362c]/96 px-2 py-1.5 text-[#fbf5e6] shadow-xl sm:gap-1.5 sm:px-2.5 sm:py-2">
          <button
            type="button"
            data-testid="hud-passport-btn"
            onClick={onOpenPassport}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition hover:bg-white/15 cursor-pointer"
          >
            <BookMarked className="h-3.5 w-3.5 text-[#f4d482]" />
            <span>Hộ chiếu</span>
          </button>

          <button
            type="button"
            data-testid="hud-inventory-btn"
            onClick={onOpenInventory}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition hover:bg-white/15 cursor-pointer"
          >
            <Backpack className="h-3.5 w-3.5 text-[#f4d482]" />
            <span>Túi đồ</span>
          </button>

          <button
            type="button"
            data-testid="hud-journal-btn"
            onClick={onOpenJournal}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition hover:bg-white/15 cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#f4d482]" />
            <span>Sổ tay ({discoveriesCount})</span>
          </button>

          <button
            type="button"
            data-testid="hud-quests-btn"
            onClick={onToggleQuests}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition hover:bg-white/15 cursor-pointer"
          >
            <ClipboardList className="h-3.5 w-3.5 text-[#f4d482]" />
            <span>Nhiệm vụ ({activeQuestCount})</span>
          </button>

          <button
            type="button"
            data-testid="hud-dau-btn"
            onClick={onToggleDau}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4a446]/22 px-2.5 py-1.5 text-xs font-extrabold text-[#fae09e] transition hover:bg-[#d4a446]/35 cursor-pointer"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Robot DẤU</span>
          </button>

          <button
            type="button"
            data-testid="hud-audio-btn"
            onClick={() => setAudioPopoverOpen((v) => !v)}
            aria-label="Cài đặt âm thanh và trợ năng"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition hover:bg-white/15 cursor-pointer"
          >
            {audioSettings.muted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#f59f9a]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#f4d482]" />
            )}
            <span className="hidden sm:inline">Âm thanh</span>
          </button>

          {/* 4-Channel Audio & Reduced Motion Popover */}
          {audioPopoverOpen && (
            <div
              data-testid="hud-audio-popover"
              className="absolute bottom-14 right-0 w-72 rounded-2xl border-2 border-[#d4a446] bg-[#faf4e4] p-4 text-xs text-[#17322b] shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-black">Âm thanh & Trợ năng</span>
                <button
                  type="button"
                  onClick={() => onUpdateAudio({ muted: !audioSettings.muted })}
                  className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold cursor-pointer ${
                    audioSettings.muted
                      ? 'bg-[#8f2521] text-[#fff6e5]'
                      : 'bg-[#18594b] text-[#fff8e8]'
                  }`}
                >
                  {audioSettings.muted ? 'Đang tắt tiếng' : 'Đang bật tiếng'}
                </button>
              </div>

              <div className="mt-3 space-y-2">
                {(
                  [
                    ['music', 'Nhạc nền'],
                    ['environment', 'Âm thanh môi trường'],
                    ['effects', 'Hiệu ứng tương tác'],
                    ['voice', 'Giọng đọc / Hội thoại'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block">
                    <div className="flex justify-between text-[11px] font-bold text-[#355148]">
                      <span>{label}</span>
                      <span>{Math.round(audioSettings[key] * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioSettings[key] * 100)}
                      onChange={(e) =>
                        onUpdateAudio({ [key]: Number(e.target.value) / 100 })
                      }
                      className="mt-0.5 w-full accent-[#18594b]"
                    />
                  </label>
                ))}
              </div>

              <label className="mt-3 flex items-center justify-between rounded-xl border border-[#dfd2b4] bg-white px-3 py-2 cursor-pointer">
                <span className="font-bold text-[#244139]">Giảm chuyển động</span>
                <input
                  type="checkbox"
                  checked={reducedMotion}
                  onChange={onToggleReducedMotion}
                  className="h-4 w-4 accent-[#18594b]"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
