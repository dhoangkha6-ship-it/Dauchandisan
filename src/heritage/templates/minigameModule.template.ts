import type {
  MinigameArchetypeId,
  MinigameAttemptResult,
  MinigameModule,
  MinigameRuntimeCallbacks,
} from '../shared/types/heritageGameplay.types';
import { createEventId } from '../core/gameplay/GameplayEventBus';

/**
 * Phase 09 §49: Reusable HTML5 Canvas Minigame Starter Factory for the 45 independent games (Phase 10+).
 * Register lazily in `MinigameRegistry` so each game bundle loads only on demand.
 */
export function createMinigameModuleTemplate(config: {
  gameId: string;
  gameTitle: string;
  archetype: MinigameArchetypeId;
  stationId: string;
  questId: string;
  instructions: string;
  learningObjectives: readonly string[];
  maximumScore: number;
  passingScore: number;
}): MinigameModule {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let userId = '';
  let callbacks: MinigameRuntimeCallbacks | null = null;
  let startedAt = new Date().toISOString();
  let startMs = Date.now();
  let score = 0;

  const drawPlaceholderFrame = () => {
    if (!ctx || !canvas) return;
    ctx.fillStyle = '#f8f2e2';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#184f40';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(config.gameTitle, 32, 48);
    ctx.fillStyle = '#4c655d';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Template Canvas Module — Sẵn sàng triển khai cơ chế riêng ở Phase 10+.', 32, 82);
  };

  return {
    gameId: config.gameId,
    gameTitle: config.gameTitle,
    archetype: config.archetype,
    stationId: config.stationId,
    questId: config.questId,
    learningObjectives: config.learningObjectives,
    requiredAssets: [],
    instructions: config.instructions,
    difficultyConfig: { level: 'STANDARD', timed: false },
    scoringConfig: {
      mode: 'OBJECTIVE_COMPLETION',
      maximumScore: config.maximumScore,
      passingScore: config.passingScore,
    },
    completionRules: {
      requiredObjectives: [`OBJ_${config.gameId}`],
      allowUnlimitedRetry: true,
    },
    accessibilityConfig: {
      keyboardSupported: true,
      touchSupported: true,
      reducedMotionSafe: true,
      nonColorDependent: true,
    },
    initialize(targetCanvas, context) {
      canvas = targetCanvas;
      ctx = targetCanvas.getContext('2d');
      userId = context.userId;
      callbacks = context.callbacks;
      drawPlaceholderFrame();
    },
    async preload() {
      // Load game-specific sprites/assets here in Phase 10+
    },
    start() {
      startedAt = new Date().toISOString();
      startMs = Date.now();
      score = 0;
      callbacks?.onScoreChange(score, config.maximumScore);
      drawPlaceholderFrame();
    },
    pause() {
      // Pause timers / animation frame loop
    },
    resume() {
      // Resume timers / animation frame loop
    },
    restart() {
      this.start();
    },
    finish(): MinigameAttemptResult {
      const passed = score >= config.passingScore;
      return {
        attemptId: createEventId(`ATT-${config.gameId}`),
        userId,
        gameId: config.gameId,
        questId: config.questId,
        stationId: config.stationId,
        startedAt,
        finishedAt: new Date().toISOString(),
        durationSec: Math.max(1, Math.round((Date.now() - startMs) / 1000)),
        completedObjectives: passed ? [`OBJ_${config.gameId}`] : [],
        correctActions: score,
        incorrectActions: 0,
        hintsUsed: 0,
        score,
        maximumScore: config.maximumScore,
        completionStatus: passed ? 'PASSED' : 'NEEDS_RETRY',
        learningEvidence: {},
      };
    },
    destroy() {
      canvas = null;
      ctx = null;
      callbacks = null;
    },
  };
}
