import { useEffect, useRef, useState } from 'react';
import {
  HelpCircle,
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
 * Phase 09 §20, §22, §24 & §25: Shared Canvas Minigame Host.
 * - Mounts any independent `MinigameModule` onto an isolated HTML5 `<canvas>`.
 * - Provides accessible Pause / Resume / Restart / Hint / Exit controls.
 * - Displays constructive non-punitive learning feedback + unlimited Retry on completion.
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'INTRO' | 'PLAYING' | 'PAUSED' | 'RESULT'>('INTRO');
  const [score, setScore] = useState({ current: 0, max: module.scoringConfig.maximumScore });
  const [lastResult, setLastResult] = useState<MinigameAttemptResult | null>(null);
  const [feedback, setFeedback] = useState<AssessmentFeedback | null>(null);
  const callbacksRef = useRef({ onRequestHint, onAttemptFinished, priorAttempts });
  callbacksRef.current = { onRequestHint, onAttemptFinished, priorAttempts };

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

  return (
    <div
      data-testid="canvas-minigame-host"
      role="dialog"
      aria-modal="true"
      aria-label={module.gameTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#12221c]/88 p-3 sm:p-6"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-[#d4a446] bg-[#faf4e4] text-[#17322b] shadow-2xl">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfd1b2] bg-[#18382e] px-5 py-3 text-[#fbf5e6]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#d4a446]/20 px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-[#f4d482]">
                {archetypeInfo.label}
              </span>
              {module.isTechnicalSandboxGame && (
                <span className="rounded-lg bg-[#8f2521] px-2 py-0.5 text-[10px] font-bold text-[#fff4dd]">
                  Kiểm thử kỹ thuật · Không thuộc 45 trò chơi chính thức
                </span>
              )}
            </div>
            <h2 className="mt-0.5 truncate font-display text-base font-black sm:text-lg">
              {module.gameTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span
              data-testid="minigame-score-badge"
              className="rounded-xl border border-[#d4a446]/60 bg-[#122a22] px-3 py-1 text-xs font-extrabold text-[#f7dca0]"
            >
              Tiến độ: {score.current}/{score.max}
            </span>
            {phase === 'PLAYING' || phase === 'PAUSED' ? (
              <>
                <button
                  type="button"
                  onClick={handlePauseToggle}
                  aria-label={phase === 'PAUSED' ? 'Tiếp tục trò chơi' : 'Tạm dừng trò chơi'}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#d4a446]/50 bg-[#234d40] px-2.5 py-1.5 text-xs font-bold text-[#fbf5e6] hover:bg-[#2c5e4e] cursor-pointer"
                >
                  {phase === 'PAUSED' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  <span>{phase === 'PAUSED' ? 'Tiếp tục' : 'Tạm dừng'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  aria-label="Chơi lại từ đầu"
                  className="inline-flex items-center gap-1 rounded-xl border border-[#d4a446]/50 bg-[#234d40] px-2.5 py-1.5 text-xs font-bold text-[#fbf5e6] hover:bg-[#2c5e4e] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Làm lại</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestHint('HINT_L1')}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#d4a446] bg-[#d4a446]/20 px-2.5 py-1.5 text-xs font-bold text-[#fae09e] hover:bg-[#d4a446]/30 cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>Gợi ý</span>
                </button>
              </>
            ) : null}
            <button
              type="button"
              data-testid="minigame-close-btn"
              onClick={onClose}
              aria-label="Đóng trò chơi và quay lại không gian"
              className="rounded-xl border border-white/20 bg-white/10 p-1.5 text-[#fbf5e6] hover:bg-white/20 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Canvas Viewport */}
        <div className="relative flex flex-1 items-center justify-center bg-[#efe6d0] p-3 sm:p-4">
          <canvas
            ref={canvasRef}
            width={820}
            height={460}
            data-testid="minigame-canvas"
            className="h-auto max-h-[58vh] w-full max-w-[820px] rounded-2xl border border-[#cbb78c] bg-[#f7f1e0] shadow-inner touch-none"
          />

          {/* Stage: Brief Intro Overlay */}
          {phase === 'INTRO' && (
            <div className="absolute inset-4 flex items-center justify-center rounded-2xl bg-[#163028]/92 p-6 text-[#fbf5e6]">
              <div className="max-w-lg text-center">
                <Sparkles className="mx-auto h-8 w-8 text-[#ecc76b]" />
                <h3 className="mt-2 font-display text-xl font-black">{module.gameTitle}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#e6dec9]">{module.instructions}</p>
                <div className="mt-3 rounded-2xl border border-[#d4a446]/40 bg-[#1e4338] p-3 text-left text-xs text-[#f2e8cf]">
                  <p className="font-bold text-[#f3cf78]">Mục tiêu học tập:</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {module.learningObjectives.map((obj) => (
                      <li key={obj}>{obj}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  data-testid="minigame-start-btn"
                  onClick={handleStart}
                  className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#d4a446] px-6 py-2.5 text-sm font-black text-[#173028] shadow-md hover:bg-[#e5b657] cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  <span>Bắt đầu thử thách</span>
                </button>
              </div>
            </div>
          )}

          {/* Stage: Paused Overlay */}
          {phase === 'PAUSED' && (
            <div className="absolute inset-4 flex items-center justify-center rounded-2xl bg-[#163028]/88 p-6 text-[#fbf5e6]">
              <div className="text-center">
                <h3 className="font-display text-xl font-black">Đang tạm dừng</h3>
                <p className="mt-1 text-xs text-[#dfd5be]">
                  Tiến độ lượt chơi của em vẫn được giữ nguyên.
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={handlePauseToggle}
                    className="rounded-xl bg-[#d4a446] px-4 py-2 text-xs font-extrabold text-[#163028] cursor-pointer"
                  >
                    Tiếp tục chơi
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="rounded-xl border border-white/30 px-4 py-2 text-xs font-bold text-[#fbf5e6] cursor-pointer"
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
              className="absolute inset-4 flex items-center justify-center overflow-y-auto rounded-2xl bg-[#fbf6e9]/96 p-5 text-[#17322b] shadow-lg"
            >
              <div className="w-full max-w-lg space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-xl px-3 py-1 text-xs font-extrabold ${
                      feedback.passed
                        ? 'bg-[#195b4c] text-[#fff8e6]'
                        : 'bg-[#d4a446]/25 text-[#7a4f0a]'
                    }`}
                  >
                    {feedback.passed ? 'ĐẠT YÊU CẦU' : 'CẦN THỬ LẠI · KHÔNG TRỪ ĐIỂM'}
                  </span>
                  <span className="text-sm font-black text-[#17322b]">
                    {lastResult.score}/{lastResult.maximumScore}
                  </span>
                </div>

                <h3 className="font-display text-lg font-black">{feedback.headline}</h3>

                <div className="rounded-2xl border border-[#d7cab0] bg-white p-3 text-xs space-y-1.5">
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

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#cbb78c] bg-white px-4 py-2 text-xs font-extrabold text-[#1c3b32] hover:bg-[#f4ecd8] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Thử lại để rèn luyện thêm</span>
                  </button>
                  <button
                    type="button"
                    data-testid="minigame-return-scene-btn"
                    onClick={onClose}
                    className="rounded-xl bg-[#18594b] px-5 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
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
}
