import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Box,
  HelpCircle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export interface FullscreenMissionPlayerProps {
  /** Human-readable mission title (never pass raw missionId codes here). */
  title: string;
  /** Optional short station context subtitle (e.g., "Trạm 5 · Đôi tay giữ hồn di sản"). */
  stationSubtitle?: string;
  /** Progress label (e.g., "Nhiệm vụ 2 / 4"). */
  progressLabel?: string;
  /** Optional NPC intro sentence giving natural context before interaction. */
  npcSpeaker?: string;
  npcIntro?: string;
  /** Optional testid for automated verification. */
  testId?: string;
  /** Optional audio mute state & handler. */
  muted?: boolean;
  onToggleMute?: () => void;
  /** Optional hint request handler. */
  onRequestHint?: () => void;
  /** Optional 3D/photo artifact viewer trigger. */
  artifactButtonLabel?: string;
  onOpenArtifactViewer?: () => void;
  /** Optional public source citation node. */
  sourceSlot?: ReactNode;
  /** Called when the student exits (preserves any saved progress). */
  onExit: () => void;
  /** Main interactive mission workspace (60–75% of viewport). */
  children: ReactNode;
}

/**
 * Master Prompt V9.0 §06 — Shared Fullscreen MissionPlayer.
 * - Opens every mission in true 100dvh immersive fullscreen (no cramped centered card modal).
 * - Compact top bar: mission name, progress, audio toggle, pause, browser Fullscreen API toggle, exit.
 * - 16:9 desktop-optimized center canvas/interaction stage with V9.0 classroom-readable typography.
 * - Preserves student progress on exit and supports ESC/Pause cleanly.
 */
export function FullscreenMissionPlayer({
  title,
  stationSubtitle,
  progressLabel,
  npcSpeaker,
  npcIntro,
  testId = 'fullscreen-mission-player',
  muted = false,
  onToggleMute,
  onRequestHint,
  artifactButtonLabel,
  onOpenArtifactViewer,
  sourceSlot,
  onExit,
  children,
}: FullscreenMissionPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleBrowserFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen API may be restricted in some embedded/iframe environments; 100dvh still fills viewport.
    }
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid={testId}
      data-mission-mode="FULLSCREEN_IMMERSIVE"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#FFF9EC] text-[#243A36]"
    >
      {/* Compact Top Control Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#DFCCA3] bg-[#1E4B3E] px-4 py-2.5 text-[#FFF9EC] shadow-sm sm:px-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {progressLabel && (
              <span className="rounded-lg bg-[#F8CC65] px-2.5 py-0.5 text-xs font-extrabold text-[#1E3B33]">
                {progressLabel}
              </span>
            )}
            {stationSubtitle && (
              <span className="truncate text-xs font-semibold text-[#D9EFE6] sm:text-sm">
                {stationSubtitle}
              </span>
            )}
          </div>
          <h2
            className="mt-0.5 truncate font-display font-bold leading-snug text-[#FFF9EC]"
            style={{ fontSize: 'clamp(1.25rem, 1.9vw, 1.85rem)' }}
          >
            {title}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {sourceSlot}

          {onOpenArtifactViewer && (
            <button
              type="button"
              onClick={onOpenArtifactViewer}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#F8CC65]/55 bg-[#2A6352] px-3 py-1.5 text-xs font-bold text-[#FFF9EC] hover:bg-[#347763] sm:text-sm"
            >
              <Box className="h-4 w-4 text-[#F8CC65]" aria-hidden="true" />
              <span className="hidden md:inline">{artifactButtonLabel || 'Quan sát hiện vật 3D'}</span>
            </button>
          )}

          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-white/12 p-2 hover:bg-white/22"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            aria-label={paused ? 'Tiếp tục nhiệm vụ' : 'Tạm dừng nhiệm vụ'}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white/12 px-2.5 py-2 text-xs font-bold hover:bg-white/22 sm:text-sm"
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            <span className="hidden sm:inline">{paused ? 'Tiếp tục' : 'Tạm dừng'}</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleBrowserFullscreen()}
            aria-label={isBrowserFullscreen ? 'Thoát toàn màn hình trình duyệt' : 'Toàn màn hình trình duyệt'}
            className="hidden cursor-pointer items-center justify-center rounded-xl bg-white/12 p-2 hover:bg-white/22 sm:inline-flex"
          >
            {isBrowserFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            data-testid="mission-player-exit"
            onClick={onExit}
            aria-label="Thoát nhiệm vụ và lưu tiến trình"
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#A8382B] px-3 py-2 text-xs font-bold text-[#FFF9EC] hover:bg-[#8E2D22] sm:text-sm"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Thoát</span>
          </button>
        </div>
      </header>

      {/* Main Immersive Workspace (65–75%+ viewport, 16:9 desktop-friendly) */}
      <div className="relative flex-1 overflow-y-auto px-4 py-4 sm:px-8 sm:py-5">
        <div className="mx-auto flex h-full w-full max-w-[1320px] flex-col gap-4">
          {npcIntro && (
            <div
              className="rounded-2xl border border-[#C9E3D7] bg-[#EEF8F3] px-4 py-3 font-medium leading-relaxed text-[#1A4B3E]"
              style={{ fontSize: 'var(--text-npc-dialogue)' }}
            >
              {npcSpeaker ? <strong>{npcSpeaker}: </strong> : null}“{npcIntro}”
            </div>
          )}

          <div className="flex-1">{children}</div>
        </div>

        {/* Clean Pause Overlay */}
        {paused && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#142B24]/75 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-3xl border-2 border-[#F8CC65] bg-[#FFFCF5] p-6 text-center shadow-2xl">
              <h3 className="font-display text-2xl font-bold text-[#1E4B3E]">Đang tạm dừng</h3>
              <p className="mt-2 text-base text-[#3E5953]">
                Tiến trình của em đang được giữ nguyên. Em có thể tiếp tục hoặc quay lại trạm bất cứ lúc nào.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1E4B3E] px-5 py-2.5 text-base font-bold text-[#FFF9EC] hover:bg-[#163A30]"
                >
                  <Play className="h-4 w-4" />
                  <span>Tiếp tục khám phá</span>
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D9C092] bg-[#FFF8E8] px-5 py-2.5 text-base font-bold text-[#243A36] hover:bg-[#F3E5C8]"
                >
                  <span>Quay lại trạm</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact Bottom Action & Support Bar */}
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E6D6B3] bg-[#FFFDF7] px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2">
          {onRequestHint && (
            <button
              type="button"
              onClick={onRequestHint}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DFCCA3] bg-[#FFF8E8] px-3.5 py-2 text-sm font-bold text-[#28584C] hover:bg-[#F4E6C8]"
            >
              <HelpCircle className="h-4 w-4 text-[#C68419]" aria-hidden="true" />
              <span>Gợi ý học tập</span>
            </button>
          )}
        </div>
        <span className="text-xs font-medium text-[#58726B] sm:text-sm">
          Tiến trình được tự động bảo lưu khi em hoàn thành hoặc thoát nhiệm vụ.
        </span>
      </footer>
    </div>
  );
}