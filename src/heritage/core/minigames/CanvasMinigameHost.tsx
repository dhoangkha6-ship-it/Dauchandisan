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
import { stripMissionCodePrefix } from '../../shared/components/FullscreenMissionPlayer';
import { getV21MissionAsset } from '../../../world/v21AssetPipeline';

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
 * Creates a crisp HiDPI canvas adapter so existing 820x460 logical canvas minigames
 * render at physical retina/desktop resolution (up to 2.5x DPR) with sharp text,
 * sharp imagery, and exact pointer hit-testing.
 */
function createHiDpiCanvasProxy(realCanvas: HTMLCanvasElement, dpr: number): HTMLCanvasElement {
  realCanvas.width = Math.round(BASE_CANVAS_WIDTH * dpr);
  realCanvas.height = Math.round(BASE_CANVAS_HEIGHT * dpr);

  const ctx = realCanvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }

  return new Proxy(realCanvas, {
    get(target, prop, receiver) {
      if (prop === 'width') return BASE_CANVAS_WIDTH;
      if (prop === 'height') return BASE_CANVAS_HEIGHT;
      if (prop === 'getContext') {
        return (contextId: string, options?: unknown) => {
          const context = target.getContext(contextId as '2d', options as CanvasRenderingContext2DSettings);
          if (contextId === '2d' && context) {
            context.setTransform(dpr, 0, 0, dpr, 0, 0);
            context.imageSmoothingEnabled = true;
            context.imageSmoothingQuality = 'high';
          }
          return context;
        };
      }
      const value = Reflect.get(target, prop, target);
      if (typeof value === 'function') {
        return value.bind(target);
      }
      return value ?? Reflect.get(target, prop, receiver);
    },
  });
}

/**
 * V11.3 MissionStage Canvas Host (Portaled to document.body).
 * - Full-viewport 100vw x 100dvh with crisp HiDPI canvas scaling & ResizeObserver fit.
 * - Opaque high-contrast #194C42 / #FFF9ED / #20332E surfaces (ZERO blur, ZERO washed-out overlays).
 * - Strips technical mission IDs (H01_M03 etc.) from all student-facing headings.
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

  const cleanGameTitle = stripMissionCodePrefix(module.gameTitle);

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

  // ResizeObserver: fill available 16:9 workspace crisply without shrinking to small boxes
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

    const dpr =
      typeof window !== 'undefined'
        ? Math.min(2.5, Math.max(2, window.devicePixelRatio || 2))
        : 2;
    const hiDpiCanvas = createHiDpiCanvasProxy(canvas, dpr);

    module.initialize(hiDpiCanvas, {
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
  const v21Asset = getV21MissionAsset(module.gameId);

  const hostNode = (
    <div
      ref={hostRef}
      data-testid="canvas-minigame-host"
      data-mission-mode="FULLSCREEN_IMMERSIVE"
      data-layout-mode="CANVAS_FULLSTAGE"
      role="dialog"
      aria-modal="true"
      aria-label={cleanGameTitle}
      className="fixed inset-0 z-[100] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#FFF9ED] text-[#20332E] opacity-100"
    >
      <div className="flex h-full w-full flex-col overflow-hidden">
        {/* Solid High-Contrast Top Bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-[#D9A441] bg-[#194C42] px-4 py-2.5 text-[#FFF9ED] sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#D9A441] px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-[#20332E]">
                {archetypeInfo.label}
              </span>
            </div>
            <h2
              className="mt-0.5 truncate font-display font-bold leading-snug text-[#FFF9ED]"
              style={{ fontSize: 'var(--text-mission-title, clamp(1.65rem, 2.15vw, 2.15rem))' }}
            >
              {cleanGameTitle}
            </h2>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-2">
            <span
              data-testid="minigame-score-badge"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-[#D9A441] bg-[#133A32] px-3.5 text-sm font-extrabold text-[#FFF9ED]"
            >
              Tiến độ: {score.current}/{score.max}
            </span>
            {phase === 'PLAYING' || phase === 'PAUSED' ? (
              <>
                <button
                  type="button"
                  onClick={handlePauseToggle}
                  aria-label={phase === 'PAUSED' ? 'Tiếp tục trò chơi' : 'Tạm dừng trò chơi'}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#3E7A6D] bg-[#225D51] px-3 py-2 text-sm font-bold text-[#FFF9ED] hover:bg-[#2A6F61]"
                >
                  {phase === 'PAUSED' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  <span className="hidden sm:inline">{phase === 'PAUSED' ? 'Tiếp tục' : 'Tạm dừng'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  aria-label="Chơi lại từ đầu"
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#3E7A6D] bg-[#225D51] px-3 py-2 text-sm font-bold text-[#FFF9ED] hover:bg-[#2A6F61]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span className="hidden sm:inline">Làm lại</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestHint('HINT_L1')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#F28B30] px-3.5 py-2 text-sm font-extrabold text-[#20332E] hover:bg-[#FF9C45]"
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
              className="hidden min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#3E7A6D] bg-[#225D51] p-2 text-[#FFF9ED] hover:bg-[#2A6F61] sm:inline-flex"
            >
              {isBrowserFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              data-testid="minigame-close-btn"
              onClick={onClose}
              aria-label="Đóng trò chơi và quay lại không gian"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#A8382B] px-3.5 py-2 text-sm font-extrabold text-[#FFF9ED] hover:bg-[#8E2D22]"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Thoát</span>
            </button>
          </div>
        </header>

        {/* Full-Stage Crisp HiDPI Canvas Viewport */}
        <div
          ref={stageBoxRef}
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#F5EAD3] p-2 opacity-100"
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
            className="rounded-xl border-2 border-[#C5AA78] bg-[#FFF9ED] shadow-md touch-none"
          />

          {/* Stage: Solid High-Contrast Intro Overlay with Verified Real V16.4 Archaeological Visual */}
          {phase === 'INTRO' && (
            <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-[#FFF9ED] p-4 text-[#20332E] opacity-100 sm:p-6">
              <div className="w-full max-w-3xl rounded-3xl border-2 border-[#D9A441] bg-white p-6 text-center shadow-lg sm:p-7">
                {v21Asset ? (
                  <div className="mx-auto mb-4 overflow-hidden rounded-2xl border-2 border-[#DFCBA4] bg-[#FAF4E5]">
                    <img
                      src={v21Asset.sourceAssetPath}
                      alt={cleanGameTitle}
                      data-testid={`v21-mission-asset-${module.gameId}`}
                      className="h-44 w-full object-cover sm:h-52"
                    />
                    <p className="bg-[#194C42] px-3 py-1.5 text-xs font-extrabold text-[#F8CC65]">
                      Tư liệu trực quan thực tế · {v21Asset.completionCondition}
                    </p>
                  </div>
                ) : (
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#194C42] text-[#D9A441]">
                    <Sparkles className="h-8 w-8" />
                  </div>
                )}
                <h3 className="mt-2 font-display text-2xl font-bold text-[#194C42] sm:text-3xl">
                  {cleanGameTitle}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[#20332E] sm:text-lg">
                  {module.instructions}
                </p>
                <div className="mt-4 rounded-2xl border-2 border-[#DFCBA4] bg-[#FFF9ED] p-4 text-left text-sm text-[#20332E] sm:text-base">
                  <p className="font-extrabold text-[#194C42]">Mục tiêu học tập:</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 font-medium text-[#344D46]">
                    {module.learningObjectives.map((obj) => (
                      <li key={obj}>{obj}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  data-testid="minigame-start-btn"
                  onClick={handleStart}
                  className="mt-5 inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-2xl bg-[#194C42] px-8 py-3 text-base font-extrabold text-[#FFF9ED] shadow-md transition hover:bg-[#133A32] sm:text-lg"
                >
                  <Play className="h-5 w-5 text-[#D9A441]" />
                  <span>Bắt đầu thử thách</span>
                </button>
              </div>
            </div>
          )}

          {/* Stage: Solid High-Contrast Paused Overlay */}
          {phase === 'PAUSED' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#194C42] p-6 text-[#FFF9ED] opacity-100">
              <div className="w-full max-w-md rounded-3xl border-2 border-[#D9A441] bg-[#FFF9ED] p-7 text-center text-[#20332E] shadow-xl">
                <h3 className="font-display text-2xl font-bold text-[#194C42]">Đang tạm dừng</h3>
                <p className="mt-2 text-lg text-[#344D46]">
                  Tiến độ lượt chơi của em vẫn được giữ nguyên.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={handlePauseToggle}
                    className="min-h-[46px] cursor-pointer rounded-xl bg-[#194C42] px-6 py-2.5 text-base font-extrabold text-[#FFF9ED] hover:bg-[#133A32]"
                  >
                    Tiếp tục chơi
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="min-h-[46px] cursor-pointer rounded-xl border-2 border-[#C5AA78] bg-white px-5 py-2.5 text-base font-bold text-[#20332E] hover:bg-[#F5E7C8]"
                  >
                    Làm lại
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Stage: Solid High-Contrast Pedagogical Feedback & Non-Punitive Retry */}
          {phase === 'RESULT' && lastResult && feedback && (
            <div
              data-testid="minigame-result-overlay"
              className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-[#FFF9ED] p-5 text-[#20332E] opacity-100"
            >
              <div className="w-full max-w-2xl space-y-4 rounded-3xl border-2 border-[#D9A441] bg-white p-6 shadow-xl sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-xl px-4 py-1.5 text-sm font-extrabold ${
                      feedback.passed
                        ? 'bg-[#194C42] text-[#FFF9ED]'
                        : 'border border-[#D9A441] bg-[#FFF3D6] text-[#795039]'
                    }`}
                  >
                    {feedback.passed ? 'ĐẠT YÊU CẦU' : 'CẦN THỬ LẠI · KHÔNG TRỪ ĐIỂM'}
                  </span>
                  <span className="text-lg font-extrabold text-[#194C42]">
                    {lastResult.score}/{lastResult.maximumScore}
                  </span>
                </div>

                <h3 className="font-display text-2xl font-bold text-[#20332E] sm:text-3xl">
                  {feedback.headline}
                </h3>

                <div className="space-y-2.5 rounded-2xl border-2 border-[#DFCBA4] bg-[#FFF9ED] p-4 text-base">
                  <p className="font-extrabold text-[#194C42]">Điểm em làm tốt:</p>
                  {feedback.strengths.map((s) => (
                    <p key={s} className="leading-relaxed text-[#20332E]">
                      • {s}
                    </p>
                  ))}
                  {feedback.improvements.length > 0 && (
                    <>
                      <p className="pt-2 font-extrabold text-[#9E3026]">Gợi ý cải thiện:</p>
                      {feedback.improvements.map((m) => (
                        <p key={m} className="leading-relaxed text-[#344D46]">
                          • {m}
                        </p>
                      ))}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex min-h-[46px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#C5AA78] bg-[#FFF9ED] px-5 py-2.5 text-base font-bold text-[#20332E] hover:bg-[#F5E7C8]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Thử lại để rèn luyện thêm</span>
                  </button>
                  <button
                    type="button"
                    data-testid="minigame-return-scene-btn"
                    onClick={onClose}
                    className="min-h-[46px] cursor-pointer rounded-xl bg-[#194C42] px-6 py-2.5 text-base font-extrabold text-[#FFF9ED] hover:bg-[#133A32]"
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