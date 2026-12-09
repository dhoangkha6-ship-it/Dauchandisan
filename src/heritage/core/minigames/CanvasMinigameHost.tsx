import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  HelpCircle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AssessmentFeedback,
  HintLevel,
  MinigameAttemptResult,
  MinigameModule,
} from '../../shared/types/heritageGameplay.types';
import { evaluateMinigameAttempt } from '../assessment/AssessmentEngine';
import { MINIGAME_ARCHETYPE_CATALOG } from './MinigameFramework';

const BASE_CANVAS_WIDTH = 820;
const BASE_CANVAS_HEIGHT = 460;
const BASE_ASPECT = BASE_CANVAS_WIDTH / BASE_CANVAS_HEIGHT;

export interface CanvasMinigameHostProps {
  module: MinigameModule;
  userId: string;
  reducedMotion: boolean;
  priorAttempts: readonly MinigameAttemptResult[];
  onRequestHint: (level: HintLevel) => void;
  onAttemptFinished: (result: MinigameAttemptResult) => void;
  onClose: () => void;
}

/**
 * V11.2.1 MissionStage Canvas Host (Portaled to document.body).
 * - Mounts any independent `MinigameModule` onto a responsive full-stage HTML5 `<canvas>`
 *   using ResizeObserver to fill ~85–90% of the viewport cleanly while preserving exact pointer coords.
 * - Strictly invokes `module.destroy()` on close/unmount so zero game loops or listeners leak.
 */
export function CanvasMinigameHost({
  module,
  userId,
  reducedMotion,
  priorAttempts,
  onRequestHint,
  onAttemptFinished,
  onClose,
}: CanvasMinigameHostProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'INTRO' | 'PLAYING' | 'PAUSED' | 'RESULT'>('INTRO');
  const [score, setScore] = useState({ current: 0, max: module.scoringConfig.maximumScore });
  const [lastResult, setLastResult] = useState<MinigameAttemptResult | null>(null);
  const [feedback, setFeedback] = useState<AssessmentFeedback | null>(null);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);
  const [canvasDisplaySize, setCanvasDisplaySize] = useState<{ width: number; height: number } | null>(
    null,
  );
  const callbacksRef = useRef({ onRequestHint, onAttemptFinished, priorAttempts });
  callbacksRef.current = { onRequestHint, onAttemptFinished, priorAttempts };

  // Lock page scroll and track Browser Fullscreen API state
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onFsChange = () => setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  // ResizeObserver: compute largest crisp 16:9 canvas fit inside the available gameplay viewport
  useEffect(() => {
    const box = stageBoxRef.current;
    if (!box) return;
    const recompute = () => {
      const pad = 16;
      const availW = Math.max(320, box.clientWidth - pad);
      const availH = Math.max(220, box.clientHeight - pad);
      let w = availW;
      let h = w / BASE_ASPECT;
      if (h > availH) {
        h = availH;
        w = h * BASE_ASPECT;
      }
      setCanvasDisplaySize({ width: Math.floor(w), height: Math.floor(h) });
    };
    recompute();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', recompute);
      return () => window.removeEventListener('resize', recompute);
    }
    const ro = new ResizeObserver(recompute);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const toggleBrowserFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && hostRef.current?.requestFullscreen) {
        await hostRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // 100dvh fills viewport even when browser Fullscreen API is unavailable
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    module.initialize(canvas, {
      userId,
      reducedMotion,
      callbacks: {
        onScoreChange: (current, max) => setScore({ current, max }),
        onHintRequested: (level) => callbacksRef.current.onRequestHint(level),
        onFinish: (result) => {
          setLastResult(result);
          const fb = evaluateMinigameAttempt(result, callbacksRef.current.priorAttempts);
          setFeedback(fb);
          setPhase('RESULT');
          callbacksRef.current.onAttemptFinished(result);
        },
      },
    });

    return () => {
      module.destroy();
    };
  }, [module, reducedMotion, userId]);

  const handleStart = () => {
    setLastResult(null);
    setFeedback(null);
    setPhase('PLAYING');
    module.start();
  };

  const handlePauseToggle = () => {
    if (phase === 'PLAYING') {
      module.pause();
      setPhase('PAUSED');
    } else if (phase === 'PAUSED') {
      module.resume();
      setPhase('PLAYING');
    }
  };

  const handleRestart = () => {
    setLastResult(null);
    setFeedback(null);
    setPhase('PLAYING');
    module.restart();
  };

  const archetypeInfo = MINIGAME_ARCHETYPE_CATALOG[module.archetype];

  const hostNode = (
    <div
      ref={hostRef}
      data-testid="canvas-minigame-host"
      data-mission-mode="FULLSCREEN_IMMERSIVE"
      data-layout-mode="CANVAS_FULLSTAGE"
      role="dialog"
      aria-modal="true"
      aria-label={module.gameTitle}
      className="fixed inset-0 z-[100] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#faf4e4] text-[#17322b]"
    >
      <div className="flex h-full w-full flex-col overflow-hidden">
        {/* Compact Top Bar (~7–9% viewport height) */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#dfd1b2] bg-[#18382e] px-4 py-2 text-[#fbf5e6] sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#d4a446]/25 px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-[#f4d482]">
                {archetypeInfo.label}
              </span>
            </div>
            <h2
              className="mt-0.5 truncate font-display font-black leading-snug"
              style={{ fontSize: 'clamp(1.3rem, 2vw, 1.95rem)' }}
            >
              {module.gameTitle}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span
              data-testid="minigame-score-badge"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-[#d4a446]/60 bg-[#122a22] px-3.5 text-sm font-extrabold text-[#f7dca0]"
            >
              Tiến độ: {score.current}/{score.max}
            </span>
            {phase === 'PLAYING' || phase === 'PAUSED' ? (
              <>
                <button
                  type="button"
                  onClick={handlePauseToggle}
                  aria-label={phase === 'PAUSED' ? 'Tiếp tục trò chơi' : 'Tạm dừng trò chơi'}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#d4a446]/50 bg-[#234d40] px-3 py-2 text-xs font-bold text-[#fbf5e6] hover:bg-[#2c5e4e] sm:text-sm"
                >
                  {phase === 'PAUSED' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  <span className="hidden sm:inline">{phase === 'PAUSED' ? 'Tiếp tục' : 'Tạm dừng'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  aria-label="Chơi lại từ đầu"
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#d4a446]/50 bg-[#234d40] px-3 py-2 text-xs font-bold text-[#fbf5e6] hover:bg-[#2c5e4e] sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span className="hidden sm:inline">Làm lại</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestHint('HINT_L1')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#d4a446] bg-[#d4a446]/20 px-3 py-2 text-xs font-bold text-[#fae09e] hover:bg-[#d4a446]/30 sm:text-sm"
                >
                  <HelpCircle className="h-4 w-4" />
                  <span className="hidden sm:inline">Gợi ý</span>
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={() => void toggleBrowserFullscreen()}
              aria-label={isBrowserFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình trình duyệt'}
              className="hidden min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 p-2 text-[#fbf5e6] hover:bg-white/20 sm:inline-flex"
            >
              {isBrowserFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              data-testid="minigame-close-btn"
              onClick={onClose}
              aria-label="Đóng trò chơi và quay lại không gian"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#A8382B] px-3.5 py-2 text-xs font-bold text-[#fff8e8] hover:bg-[#8E2D22] sm:text-sm"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Thoát</span>
            </button>
          </div>
        </header>

        {/* Full-Stage Responsive Canvas Viewport (~88–92% viewport height) */}
        <div
          ref={stageBoxRef}
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#efe6d0] p-2"
        >
          <canvas
            ref={canvasRef}
            width={BASE_CANVAS_WIDTH}
            height={BASE_CANVAS_HEIGHT}
            data-testid="minigame-canvas"
            style={
              canvasDisplaySize
                ? { width: `${canvasDisplaySize.width}px`, height: `${canvasDisplaySize.height}px` }
                : { width: '100%', height: '100%' }
            }
            className="rounded-xl border border-[#cbb78c] bg-[#f7f1e0] shadow-md touch-none"
          />

          {/* Stage: Brief Intro Overlay */}
          {phase === 'INTRO' && (
            <div className="absolute inset-2 flex items-center justify-center rounded-xl bg-[#163028]/92 p-6 text-[#fbf5e6]">
              <div className="max-w-2xl text-center">
                <Sparkles className="mx-auto h-9 w-9 text-[#ecc76b]" />
                <h3 className="mt-2 font-display text-2xl font-black sm:text-3xl">{module.gameTitle}</h3>
                <p className="mt-3 text-base leading-relaxed text-[#e6dec9] sm:text-lg">
                  {module.instructions}
                </p>
                <div className="mt-4 rounded-2xl border border-[#d4a446]/40 bg-[#1e4338] p-4 text-left text-sm text-[#f2e8cf] sm:text-base">
                  <p className="font-bold text-[#f3cf78]">Mục tiêu học tập:</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5">
                    {module.learningObjectives.map((obj) => (
                      <li key={obj}>{obj}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  data-testid="minigame-start-btn"
                  onClick={handleStart}
                  className="mt-6 inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-2xl bg-[#d4a446] px-7 py-3 text-base font-black text-[#173028] shadow-md hover:bg-[#e5b657]"
                >
                  <Play className="h-5 w-5" />
                  <span>Bắt đầu thử thách</span>
                </button>
              </div>
            </div>
          )}

          {/* Stage: Paused Overlay */}
          {phase === 'PAUSED' && (
            <div className="absolute inset-2 flex items-center justify-center rounded-xl bg-[#163028]/88 p-6 text-[#fbf5e6]">
              <div className="text-center">
                <h3 className="font-display text-2xl font-black">Đang tạm dừng</h3>
                <p className="mt-2 text-base text-[#dfd5be]">
                  Tiến độ lượt chơi của em vẫn được giữ nguyên.
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={handlePauseToggle}
                    className="min-h-[44px] cursor-pointer rounded-xl bg-[#d4a446] px-5 py-2.5 text-sm font-extrabold text-[#163028]"
                  >
                    Tiếp tục chơi
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-white/30 px-5 py-2.5 text-sm font-bold text-[#fbf5e6]"
                  >
                    Làm lại
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Stage: Pedagogical Feedback & Non-Punitive Retry Overlay */}
          {phase === 'RESULT' && lastResult && feedback && (
            <div
              data-testid="minigame-result-overlay"
              className="absolute inset-2 flex items-center justify-center overflow-y-auto rounded-xl bg-[#fbf6e9]/96 p-5 text-[#17322b] shadow-lg"
            >
              <div className="w-full max-w-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-xl px-3.5 py-1.5 text-sm font-extrabold ${
                      feedback.passed
                        ? 'bg-[#195b4c] text-[#fff8e6]'
                        : 'bg-[#d4a446]/25 text-[#7a4f0a]'
                    }`}
                  >
                    {feedback.passed ? 'ĐẠT YÊU CẦU' : 'CẦN THỬ LẠI · KHÔNG TRỪ ĐIỂM'}
                  </span>
                  <span className="text-base font-black text-[#17322b]">
                    {lastResult.score}/{lastResult.maximumScore}
                  </span>
                </div>

                <h3 className="font-display text-2xl font-black">{feedback.headline}</h3>

                <div className="space-y-2 rounded-2xl border border-[#d7cab0] bg-white p-4 text-sm sm:text-base">
                  <p className="font-extrabold text-[#195b4c]">Điểm em làm tốt:</p>
                  {feedback.strengths.map((s) => (
                    <p key={s} className="text-[#2c463f]">
                      • {s}
                    </p>
                  ))}
                  {feedback.improvements.length > 0 && (
                    <>
                      <p className="pt-1 font-extrabold text-[#8f2521]">Gợi ý cải thiện:</p>
                      {feedback.improvements.map((m) => (
                        <p key={m} className="text-[#4a3b34]">
                          • {m}
                        </p>
                      ))}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbb78c] bg-white px-5 py-2.5 text-sm font-extrabold text-[#1c3b32] hover:bg-[#f4ecd8]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Thử lại để rèn luyện thêm</span>
                  </button>
                  <button
                    type="button"
                    data-testid="minigame-return-scene-btn"
                    onClick={onClose}
                    className="min-h-[44px] cursor-pointer rounded-xl bg-[#18594b] px-6 py-2.5 text-sm font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c]"
                  >
                    Quay lại không gian khám phá
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(hostNode, document.body);
  }
  return hostNode;
}