import { Sparkles, Volume2, VolumeX } from 'lucide-react';
import { Tooltip } from '../../../components/ui/Tooltip';

export interface AccessibilityControlsProps {
  hasAudioAssets: boolean;
  isAudioPlaying: boolean;
  reducedMotion: boolean;
  disabled: boolean;
  onToggleAudio: () => void;
  onToggleReducedMotion: () => void;
}

/**
 * Supplemental compact utility controls (explicitly documented as small non-intrusive
 * accessibility additions outside the reference artwork layout per Section 13).
 */
export function AccessibilityControls({
  hasAudioAssets,
  isAudioPlaying,
  reducedMotion,
  disabled,
  onToggleAudio,
  onToggleReducedMotion,
}: AccessibilityControlsProps) {
  const audioLabel = hasAudioAssets
    ? isAudioPlaying
      ? 'Tắt âm thanh nền'
      : 'Bật âm thanh nền'
    : 'Âm thanh chưa khả dụng (AUDIO ASSET PENDING)';

  const motionLabel = reducedMotion
    ? 'Đang bật giảm chuyển động — Nhấn để bật lại hiệu ứng'
    : 'Giảm chuyển động';

  return (
    <div
      role="toolbar"
      aria-label="Điều khiển âm thanh và giảm chuyển động"
      data-testid="welcome-accessibility-controls"
      className="fixed bottom-3 right-3 z-[70] flex items-center gap-1.5 rounded-full border border-[#d6b47c]/80 bg-[#fffaf0]/92 px-2 py-1.5 shadow-[0_6px_20px_rgba(92,58,22,0.16)] backdrop-blur-xs"
    >
      <Tooltip content={audioLabel}>
        <button
          type="button"
          data-testid="welcome-audio-toggle"
          aria-label={audioLabel}
          aria-pressed={hasAudioAssets ? isAudioPlaying : false}
          disabled={!hasAudioAssets || disabled}
          onClick={onToggleAudio}
          className={[
            'inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d97706]',
            !hasAudioAssets
              ? 'cursor-not-allowed border-[#e4d4b7] bg-[#f5ecdc] text-[#9b856b] opacity-65'
              : isAudioPlaying
                ? 'cursor-pointer border-[#d97706] bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a]'
                : 'cursor-pointer border-[#e4d4b7] bg-white text-[#5c3d1e] hover:bg-[#fff3db]',
          ].join(' ')}
        >
          {hasAudioAssets && isAudioPlaying ? (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </Tooltip>

      <Tooltip content={motionLabel}>
        <button
          type="button"
          data-testid="welcome-reduced-motion-toggle"
          aria-label={motionLabel}
          aria-pressed={reducedMotion}
          disabled={disabled}
          onClick={onToggleReducedMotion}
          className={[
            'inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors cursor-pointer',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d97706]',
            reducedMotion
              ? 'border-[#d97706] bg-[#f59e0b]/20 text-[#7c3b08]'
              : 'border-[#e4d4b7] bg-white text-[#5c3d1e] hover:bg-[#fff3db]',
          ].join(' ')}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">
            {reducedMotion ? 'Đã giảm hiệu ứng' : 'Giảm hiệu ứng'}
          </span>
        </button>
      </Tooltip>
    </div>
  );
}
