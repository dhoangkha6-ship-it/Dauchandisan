import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  CheckCircle2,
  HelpCircle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export type MissionStageLayoutMode =
  | 'DEFAULT'
  | 'ARTIFACT_INSPECTION'
  | 'PUZZLE_RESTORATION'
  | 'TIMELINE'
  | 'SIMULATION'
  | 'INVESTIGATION'
  | 'QUIZ';

/**
 * Strips raw technical mission ID prefixes (e.g. "H01_M03 · ", "H02_M03: ", "H06_M01 - ")
 * so student-facing MissionStage headers never expose internal codes.
 */
export function stripMissionCodePrefix(rawTitle: string): string {
  return rawTitle
    .replace(/^\s*H\d{2}_M\d{2}\s*[·:\-–—]\s*/i, '')
    .replace(/\s*\(H\d{2}_M\d{2}\)\s*/gi, ' ')
    .trim();
}

export interface MissionHeaderProps {
  title: string;
  stationSubtitle?: string;
  progressLabel?: string;
  muted?: boolean;
  paused?: boolean;
  isBrowserFullscreen?: boolean;
  artifactButtonLabel?: string;
  sourceSlot?: ReactNode;
  onToggleMute?: () => void;
  onRequestHint?: () => void;
  onRestart?: () => void;
  onTogglePause?: () => void;
  onToggleFullscreen?: () => void;
  onOpenArtifactViewer?: () => void;
  onExit: () => void;
}

export function MissionHeader({
  title,
  stationSubtitle,
  progressLabel,
  muted = false,
  paused = false,
  isBrowserFullscreen = false,
  artifactButtonLabel,
  sourceSlot,
  onToggleMute,
  onRequestHint,
  onRestart,
  onTogglePause,
  onToggleFullscreen,
  onOpenArtifactViewer,
  onExit,
}: MissionHeaderProps) {
  const cleanTitle = stripMissionCodePrefix(title);
  return (
    <header
      data-testid="mission-stage-header"
      className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-[#D9A441] bg-[#194C42] px-4 py-2.5 text-[#FFF9ED] opacity-100 sm:px-6"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {progressLabel && (
            <span className="rounded-lg bg-[#D9A441] px-2.5 py-0.5 text-sm font-extrabold text-[#20332E]">
              {progressLabel}
            </span>
          )}
          {stationSubtitle && (
            <span className="truncate text-sm font-semibold text-[#E8F4EE]">
              {stationSubtitle}
            </span>
          )}
        </div>
        <h2
          className="mt-0.5 truncate font-display font-bold leading-snug text-[#FFF9ED]"
          style={{ fontSize: 'var(--text-mission-title, clamp(1.75rem, 2.25vw, 2.25rem))' }}
        >
          {cleanTitle}
        </h2>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-2">
        {sourceSlot}

        {onOpenArtifactViewer && (
          <button
            type="button"
            onClick={onOpenArtifactViewer}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#D9A441] bg-[#246356] px-3.5 py-2 text-sm font-bold text-[#FFF9ED] transition hover:bg-[#2C7667]"
          >
            <Box className="h-4 w-4 text-[#F8CC65]" aria-hidden="true" />
            <span className="hidden md:inline">{artifactButtonLabel || 'Quan sát hiện vật 3D'}</span>
          </button>
        )}

        {onRequestHint && (
          <button
            type="button"
            onClick={onRequestHint}
            aria-label="Mở gợi ý học tập"
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#F28B30] px-3.5 py-2 text-sm font-extrabold text-[#20332E] transition hover:bg-[#FF9C45]"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Gợi ý</span>
          </button>
        )}

        {onToggleMute && (
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#3E7A6D] bg-[#225D51] p-2 text-[#FFF9ED] transition hover:bg-[#2A6F61]"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        )}

        {onRestart && (
          <button
            type="button"
            onClick={onRestart}
            aria-label="Làm lại nhiệm vụ"
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#3E7A6D] bg-[#225D51] px-3 py-2 text-sm font-bold text-[#FFF9ED] transition hover:bg-[#2A6F61]"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">Làm lại</span>
          </button>
        )}

        {onTogglePause && (
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? 'Tiếp tục nhiệm vụ' : 'Tạm dừng nhiệm vụ'}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#3E7A6D] bg-[#225D51] px-3 py-2 text-sm font-bold text-[#FFF9ED] transition hover:bg-[#2A6F61]"
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            <span className="hidden sm:inline">{paused ? 'Tiếp tục' : 'Tạm dừng'}</span>
          </button>
        )}

        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isBrowserFullscreen ? 'Thoát toàn màn hình trình duyệt' : 'Toàn màn hình trình duyệt'}
            className="hidden min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#3E7A6D] bg-[#225D51] p-2 text-[#FFF9ED] transition hover:bg-[#2A6F61] sm:inline-flex"
          >
            {isBrowserFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        )}

        <button
          type="button"
          data-testid="mission-player-exit"
          onClick={onExit}
          aria-label="Thoát nhiệm vụ và lưu tiến trình"
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#A8382B] px-3.5 py-2 text-sm font-extrabold text-[#FFF9ED] transition hover:bg-[#8E2D22]"
        >
          <X className="h-4 w-4" />
          <span className="hidden sm:inline">Thoát</span>
        </button>
      </div>
    </header>
  );
}

/**
 * 65–75% Visual / Interactive Workspace container inside MissionStage.
 */
export function MissionWorkspace({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      data-testid="mission-stage-workspace"
      className={`flex min-h-0 flex-1 flex-col rounded-2xl border-2 border-[#DFCBA4] bg-white p-4 text-[#20332E] opacity-100 shadow-sm sm:p-5 ${className}`}
    >
      {children}
    </section>
  );
}

/**
 * 25–35% Guided Learning / Tool Control Panel inside MissionStage.
 */
export function MissionInteractionPanel({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <aside
      data-testid="mission-stage-interaction-panel"
      className={`flex min-h-0 flex-col rounded-2xl border-2 border-[#DFCBA4] bg-[#FFF9ED] p-4 text-[#20332E] opacity-100 shadow-sm sm:p-5 ${className}`}
    >
      {children}
    </aside>
  );
}

/**
 * Bottom Action Bar shown only when contextual actions or guidance are needed.
 */
export function MissionActionBar({
  guidance,
  children,
}: {
  guidance?: string;
  children?: ReactNode;
}) {
  return (
    <footer
      data-testid="mission-stage-action-bar"
      className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t-2 border-[#DFCBA4] bg-[#FFFDF7] px-4 py-2.5 text-[#20332E] opacity-100 sm:px-6"
    >
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      {guidance && (
        <span className="text-sm font-semibold text-[#4C645D]">{guidance}</span>
      )}
    </footer>
  );
}

/**
 * High-contrast opaque Mission Result card (never blurred, never washed out).
 */
export function MissionResult({
  passed,
  title,
  summary,
  scoreLabel,
  onRetry,
  onContinue,
}: {
  passed: boolean;
  title: string;
  summary: string;
  scoreLabel?: string;
  onRetry?: () => void;
  onContinue: () => void;
}) {
  return (
    <div
      data-testid="mission-stage-result"
      className="flex flex-1 items-center justify-center bg-[#FFF9ED] p-6 opacity-100"
    >
      <div className="w-full max-w-2xl rounded-3xl border-2 border-[#D9A441] bg-white p-6 text-[#20332E] shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-1.5 text-sm font-extrabold ${
              passed
                ? 'bg-[#194C42] text-[#FFF9ED]'
                : 'bg-[#FFF3D6] text-[#795039] border border-[#D9A441]'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{passed ? 'HOÀN THÀNH NHIỆM VỤ' : 'THỬ LẠI ĐỂ NẮM VỮNG HƠN'}</span>
          </span>
          {scoreLabel && (
            <span className="text-lg font-extrabold text-[#194C42]">{scoreLabel}</span>
          )}
        </div>
        <h3 className="mt-4 font-display text-2xl font-bold text-[#20332E] sm:text-3xl">
          {title}
        </h3>
        <p className="mt-3 text-lg leading-relaxed text-[#344D46]">{summary}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#C5AA78] bg-[#FFF9ED] px-5 py-2.5 text-base font-bold text-[#20332E] hover:bg-[#F5E7C8]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Làm lại</span>
            </button>
          )}
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl bg-[#194C42] px-6 py-2.5 text-base font-extrabold text-[#FFF9ED] hover:bg-[#133A32]"
          >
            <span>Tiếp tục hành trình</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export interface FullscreenMissionPlayerProps {
  /** Human-readable mission title (never pass raw missionId codes here). */
  title: string;
  /** Optional short station context subtitle (e.g., "Trạm 5 · Đôi tay giữ hồn di sản"). */
  stationSubtitle?: string;
  /** Progress label (e.g., "Nhiệm vụ 2 / 4"). */
  progressLabel?: string;
  /** Layout preset tailored to mission archetype (V11.3). */
  layoutMode?: MissionStageLayoutMode;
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
  /** Optional restart handler. */
  onRestart?: () => void;
  /** Optional 3D/photo artifact viewer trigger. */
  artifactButtonLabel?: string;
  onOpenArtifactViewer?: () => void;
  /** Optional public source citation node. */
  sourceSlot?: ReactNode;
  /** Optional compact footer slot; when omitted, gameplay claims full height. */
  footerSlot?: ReactNode;
  /** Called when the student exits (preserves any saved progress). */
  onExit: () => void;
  /** Main interactive mission workspace (full viewport). */
  children: ReactNode;
}

/**
 * Master Prompt V11.3 — Unified High-Contrast Fullscreen MissionStage (Portaled to document.body).
 * - Strict opacity: 1, solid #FFF9ED / #FFFFFF opaque surfaces, ZERO backdrop-blur / glassmorphism.
 * - Full viewport 100vw x 100dvh, zero inherited max-width or transform scale shrinkage.
 * - Automatically strips technical mission IDs from student headers.
 */
export function FullscreenMissionPlayer({
  title,
  stationSubtitle,
  progressLabel,
  layoutMode = 'DEFAULT',
  npcSpeaker,
  npcIntro,
  testId = 'fullscreen-mission-player',
  muted = false,
  onToggleMute,
  onRequestHint,
  onRestart,
  artifactButtonLabel,
  onOpenArtifactViewer,
  sourceSlot,
  footerSlot,
  onExit,
  children,
}: FullscreenMissionPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  const cleanTitle = stripMissionCodePrefix(title);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleBrowserFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // 100dvh fills viewport even when browser Fullscreen API is unavailable
    }
  }, []);

  const showFooter = Boolean(footerSlot);

  const stageNode = (
    <div
      ref={containerRef}
      data-testid={testId}
      data-mission-mode="FULLSCREEN_IMMERSIVE"
      data-layout-mode={layoutMode}
      role="dialog"
      aria-modal="true"
      aria-label={cleanTitle}
      className="fixed inset-0 z-[100] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#FFF9ED] text-[#20332E] opacity-100"
    >
      <MissionHeader
        title={cleanTitle}
        stationSubtitle={stationSubtitle}
        progressLabel={progressLabel}
        muted={muted}
        paused={paused}
        isBrowserFullscreen={isBrowserFullscreen}
        artifactButtonLabel={artifactButtonLabel}
        sourceSlot={sourceSlot}
        onToggleMute={onToggleMute}
        onRequestHint={onRequestHint}
        onRestart={onRestart}
        onTogglePause={() => setPaused((v) => !v)}
        onToggleFullscreen={() => void toggleBrowserFullscreen()}
        onOpenArtifactViewer={onOpenArtifactViewer}
        onExit={onExit}
      />

      {/* Full-Bleed Solid Opaque Gameplay Area (zero dimmed overlay, zero cramped max-width) */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#FFF9ED] px-4 py-3 opacity-100 sm:px-6 sm:py-4">
        <div className="flex min-h-full w-full flex-1 flex-col gap-3">
          {npcIntro && (
            <div
              className="shrink-0 rounded-2xl border-2 border-[#B5D6C9] bg-[#EBF7F2] px-4 py-3 font-medium leading-relaxed text-[#20332E]"
              style={{ fontSize: 'var(--text-npc-dialogue, clamp(1.125rem, 1.3vw, 1.3125rem))' }}
            >
              {npcSpeaker ? <strong className="text-[#194C42]">{npcSpeaker}: </strong> : null}“{npcIntro}”
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </div>

        {/* High-Contrast Solid Pause Overlay (ZERO backdrop-blur) */}
        {paused && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#194C42] p-4 opacity-100">
            <div className="w-full max-w-md rounded-3xl border-2 border-[#D9A441] bg-[#FFF9ED] p-6 text-center text-[#20332E] shadow-2xl">
              <h3 className="font-display text-2xl font-bold text-[#194C42]">Đang tạm dừng</h3>
              <p className="mt-2 text-lg leading-relaxed text-[#344D46]">
                Tiến trình của em đang được giữ nguyên. Em có thể tiếp tục hoặc quay lại trạm bất cứ lúc nào.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl bg-[#194C42] px-5 py-2.5 text-base font-extrabold text-[#FFF9ED] hover:bg-[#133A32]"
                >
                  <Play className="h-4 w-4" />
                  <span>Tiếp tục khám phá</span>
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#C5AA78] bg-white px-5 py-2.5 text-base font-bold text-[#20332E] hover:bg-[#F5E7C8]"
                >
                  <span>Quay lại trạm</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Bar shown only when needed */}
      {showFooter && (
        <MissionActionBar guidance="Tiến trình được tự động bảo lưu khi em hoàn thành hoặc thoát nhiệm vụ.">
          {footerSlot}
        </MissionActionBar>
      )}
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(stageNode, document.body);
  }
  return stageNode;
}