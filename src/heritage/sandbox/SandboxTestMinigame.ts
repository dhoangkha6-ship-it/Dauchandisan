import type {
  MinigameAttemptResult,
  MinigameModule,
  MinigameRuntimeCallbacks,
} from '../shared/types/heritageGameplay.types';
import { createEventId } from '../core/gameplay/GameplayEventBus';

interface SandboxToken {
  id: string;
  label: string;
  shortCode: string;
  targetSlotId: string;
  placedSlotId: string | null;
}

interface SandboxSlot {
  id: string;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const INITIAL_SLOTS: readonly SandboxSlot[] = [
  {
    id: 'SLOT_K1',
    title: 'Bước 1 · Khởi hành (K1)',
    subtitle: 'Gặp người dẫn đường & nhận nhiệm vụ',
    x: 42,
    y: 236,
    w: 228,
    h: 138,
  },
  {
    id: 'SLOT_K2',
    title: 'Bước 2 · Khám phá (K2)',
    subtitle: 'Quan sát hiện vật & ghi Sổ tay',
    x: 296,
    y: 236,
    w: 228,
    h: 138,
  },
  {
    id: 'SLOT_K3',
    title: 'Bước 3 · Kiểm chứng (K3)',
    subtitle: 'Hoàn thành trò chơi thực hành Canvas',
    x: 550,
    y: 236,
    w: 228,
    h: 138,
  },
];

function createFreshTokens(): SandboxToken[] {
  return [
    {
      id: 'TOK_K2',
      label: 'Quan sát bảng tư liệu & lưu Sổ tay',
      shortCode: 'Thẻ A',
      targetSlotId: 'SLOT_K2',
      placedSlotId: null,
    },
    {
      id: 'TOK_K3',
      label: 'Chơi thử thách phân loại Canvas',
      shortCode: 'Thẻ B',
      targetSlotId: 'SLOT_K3',
      placedSlotId: null,
    },
    {
      id: 'TOK_K1',
      label: 'Trò chuyện hướng dẫn & nhận nhiệm vụ',
      shortCode: 'Thẻ C',
      targetSlotId: 'SLOT_K1',
      placedSlotId: null,
    },
  ];
}

/**
 * Phase 09 §24 & §45: Isolated Technical Verification Canvas Minigame.
 * - Explicitly marked `isTechnicalSandboxGame: true` (NOT one of the 45 official games).
 * - Uses zero invented historical content — tests classification of the 5K workflow itself.
 * - Supports click/tap AND keyboard accessibility (1/2/3 to select card, Q/W/E or Arrows+Enter to place).
 * - Clean lifecycle with zero leaked listeners or RAF loops on `destroy()`.
 */
export function createSandboxTestMinigame(): MinigameModule {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let userId = 'sandbox-student';
  let callbacks: MinigameRuntimeCallbacks | null = null;
  let tokens: SandboxToken[] = createFreshTokens();
  let selectedTokenId: string | null = null;
  let running = false;
  let paused = false;
  let startedAt = new Date().toISOString();
  let startMs = Date.now();
  let correctActions = 0;
  let incorrectActions = 0;
  let hintsUsed = 0;
  let statusBanner = 'Chọn một thẻ quy trình phía trên, rồi nhấp vào đúng ô bước 5K tương ứng phía dưới.';
  let bannerTone: 'info' | 'good' | 'warn' = 'info';

  const getTokenRect = (index: number) => ({
    x: 42 + index * 254,
    y: 86,
    w: 228,
    h: 92,
  });

  const drawRoundedRect = (
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  };

  const wrapText = (
    c: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number,
  ) => {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (c.measureText(test).width > maxWidth && line) {
        c.fillText(line, x, curY);
        line = words[i];
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) c.fillText(line, x, curY);
  };

  const render = () => {
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Warm parchment background
    ctx.fillStyle = '#f8f2e2';
    ctx.fillRect(0, 0, w, h);

    // Subtle border frame
    ctx.strokeStyle = '#d3be90';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 12, 12, w - 24, h - 24, 18);
    ctx.stroke();

    // Header banner inside Canvas
    ctx.fillStyle =
      bannerTone === 'good' ? '#e2f4ec' : bannerTone === 'warn' ? '#fdeee9' : '#efe6d0';
    drawRoundedRect(ctx, 32, 24, w - 64, 42, 12);
    ctx.fill();
    ctx.fillStyle =
      bannerTone === 'good' ? '#145846' : bannerTone === 'warn' ? '#8f2521' : '#29463e';
    ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(statusBanner, 48, 50);

    // Draw top draggable/clickable cards
    tokens.forEach((tok, idx) => {
      const rect = getTokenRect(idx);
      const isSelected = selectedTokenId === tok.id;
      const isPlaced = Boolean(tok.placedSlotId);

      ctx!.fillStyle = isPlaced ? '#dcece5' : isSelected ? '#fff3cf' : '#ffffff';
      ctx!.strokeStyle = isPlaced ? '#1b6d58' : isSelected ? '#c68816' : '#c8b489';
      ctx!.lineWidth = isSelected ? 3 : 1.75;
      drawRoundedRect(ctx!, rect.x, rect.y, rect.w, rect.h, 14);
      ctx!.fill();
      ctx!.stroke();

      // Badge
      ctx!.fillStyle = isPlaced ? '#18594b' : '#26463e';
      ctx!.font = 'bold 11px system-ui, sans-serif';
      ctx!.fillText(
        isPlaced ? `${tok.shortCode} · ĐÃ GHÉP ĐÚNG` : `${tok.shortCode} (Phím ${idx + 1})`,
        rect.x + 14,
        rect.y + 24,
      );

      ctx!.fillStyle = '#18322b';
      ctx!.font = '600 13px system-ui, sans-serif';
      wrapText(ctx!, tok.label, rect.x + 14, rect.y + 46, rect.w - 28, 18);
    });

    // Draw 3 target slots
    INITIAL_SLOTS.forEach((slot, idx) => {
      const placedToken = tokens.find((t) => t.placedSlotId === slot.id);
      ctx!.fillStyle = placedToken ? '#e4f4ed' : '#fbf7ec';
      ctx!.strokeStyle = placedToken ? '#18594b' : selectedTokenId ? '#c8922d' : '#c6b38b';
      ctx!.lineWidth = placedToken ? 2.5 : selectedTokenId ? 2.2 : 1.5;
      ctx!.setLineDash(placedToken ? [] : [6, 5]);
      drawRoundedRect(ctx!, slot.x, slot.y, slot.w, slot.h, 16);
      ctx!.fill();
      ctx!.stroke();
      ctx!.setLineDash([]);

      ctx!.fillStyle = '#184f40';
      ctx!.font = 'bold 14px system-ui, sans-serif';
      ctx!.fillText(slot.title, slot.x + 14, slot.y + 28);

      ctx!.fillStyle = '#4c655d';
      ctx!.font = '500 12px system-ui, sans-serif';
      wrapText(ctx!, slot.subtitle, slot.x + 14, slot.y + 50, slot.w - 28, 17);

      if (placedToken) {
        ctx!.fillStyle = '#18594b';
        drawRoundedRect(ctx!, slot.x + 12, slot.y + 84, slot.w - 24, 40, 10);
        ctx!.fill();
        ctx!.fillStyle = '#fff9eb';
        ctx!.font = 'bold 12px system-ui, sans-serif';
        ctx!.fillText(`✓ ${placedToken.shortCode} chính xác`, slot.x + 22, slot.y + 109);
      } else {
        ctx!.fillStyle = '#7d6a42';
        ctx!.font = '600 11px system-ui, sans-serif';
        const keyHint = idx === 0 ? 'Q' : idx === 1 ? 'W' : 'E';
        ctx!.fillText(`Nhấp để đặt thẻ (hoặc phím ${keyHint})`, slot.x + 14, slot.y + 116);
      }
    });

    // Footer tip
    ctx.fillStyle = '#5a7169';
    ctx.font = '500 12px system-ui, sans-serif';
    ctx.fillText(
      'Hỗ trợ chuột, cảm ứng và bàn phím: bấm 1/2/3 để chọn thẻ, Q/W/E để đặt vào Bước 1/2/3.',
      42,
      416,
    );
  };

  const buildResult = (): MinigameAttemptResult => {
    const score = tokens.filter((t) => t.placedSlotId === t.targetSlotId).length;
    const maxScore = tokens.length;
    const passed = score === maxScore;
    const finishedAt = new Date().toISOString();
    const durationSec = Math.max(1, Math.round((Date.now() - startMs) / 1000));

    return {
      attemptId: createEventId('ATT-SANDBOX'),
      userId,
      gameId: 'SANDBOX_TEST_GAME_01',
      questId: 'SANDBOX_QUEST_01',
      stationId: 'SANDBOX-INTERNAL',
      startedAt,
      finishedAt,
      durationSec,
      completedObjectives: passed ? ['OBJ_SANDBOX_MINIGAME'] : [],
      correctActions,
      incorrectActions,
      hintsUsed,
      score,
      maximumScore: maxScore,
      completionStatus: passed ? 'PASSED' : 'NEEDS_RETRY',
      learningEvidence: {
        matchedSlots: tokens.map((t) => ({ id: t.id, placed: t.placedSlotId })),
        isTechnicalSandboxGame: true,
      },
    };
  };

  const tryPlaceSelectedIntoSlot = (slot: SandboxSlot) => {
    if (!running || paused || !selectedTokenId) return;
    const tok = tokens.find((t) => t.id === selectedTokenId);
    if (!tok || tok.placedSlotId) return;

    if (tok.targetSlotId === slot.id) {
      tok.placedSlotId = slot.id;
      selectedTokenId = null;
      correctActions += 1;
      const currentScore = tokens.filter((t) => t.placedSlotId === t.targetSlotId).length;
      callbacks?.onScoreChange(currentScore, tokens.length);
      statusBanner = `Chính xác! "${tok.label}" thuộc về ${slot.title}.`;
      bannerTone = 'good';
      render();

      if (currentScore === tokens.length) {
        running = false;
        const result = buildResult();
        callbacks?.onFinish(result);
      }
    } else {
      incorrectActions += 1;
      statusBanner = `Chưa khớp bước "${slot.title}". Hãy đọc lại mô tả thẻ "${tok.shortCode}" và thử ô khác nhé!`;
      bannerTone = 'warn';
      render();
    }
  };

  const handlePointerDown = (e: PointerEvent) => {
    if (!canvas || !running || paused) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;

    for (let i = 0; i < tokens.length; i++) {
      const r = getTokenRect(i);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        const tok = tokens[i];
        if (!tok.placedSlotId) {
          selectedTokenId = tok.id;
          statusBanner = `Đã chọn ${tok.shortCode}: "${tok.label}". Hãy nhấp vào ô Bước 5K phù hợp phía dưới.`;
          bannerTone = 'info';
          render();
        }
        return;
      }
    }

    for (const slot of INITIAL_SLOTS) {
      if (px >= slot.x && px <= slot.x + slot.w && py >= slot.y && py <= slot.y + slot.h) {
        tryPlaceSelectedIntoSlot(slot);
        return;
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!running || paused) return;
    const key = e.key.toLowerCase();
    if (key === '1' || key === '2' || key === '3') {
      const idx = Number(key) - 1;
      const tok = tokens[idx];
      if (tok && !tok.placedSlotId) {
        selectedTokenId = tok.id;
        statusBanner = `Đã chọn ${tok.shortCode} bằng bàn phím. Bấm Q (Bước 1), W (Bước 2) hoặc E (Bước 3).`;
        bannerTone = 'info';
        render();
      }
    } else if (key === 'q') {
      tryPlaceSelectedIntoSlot(INITIAL_SLOTS[0]);
    } else if (key === 'w') {
      tryPlaceSelectedIntoSlot(INITIAL_SLOTS[1]);
    } else if (key === 'e') {
      tryPlaceSelectedIntoSlot(INITIAL_SLOTS[2]);
    }
  };

  const resetState = () => {
    tokens = createFreshTokens();
    selectedTokenId = null;
    correctActions = 0;
    incorrectActions = 0;
    hintsUsed = 0;
    startedAt = new Date().toISOString();
    startMs = Date.now();
    statusBanner =
      'Chọn một thẻ quy trình phía trên, rồi nhấp vào đúng ô bước 5K tương ứng phía dưới.';
    bannerTone = 'info';
    callbacks?.onScoreChange(0, tokens.length);
  };

  const module: MinigameModule = {
    gameId: 'SANDBOX_TEST_GAME_01',
    gameTitle: 'Thử thách Kỹ thuật: Sắp xếp Quy trình Khám phá 5K',
    archetype: 'GAME_TYPE_09_CLASSIFICATION_CHALLENGE',
    stationId: 'SANDBOX-INTERNAL',
    questId: 'SANDBOX_QUEST_01',
    isTechnicalSandboxGame: true,
    learningObjectives: [
      'Kiểm chứng khung CanvasMinigameHost (Pause, Restart, Hint, Feedback, Destroy).',
      'Xác nhận sự kiện MINIGAME_FINISHED tự động cập nhật QuestEngine.',
      'Hoàn toàn độc lập — không thuộc danh sách 45 trò chơi học tập chính thức.',
    ],
    requiredAssets: [],
    instructions:
      'Hãy ghép 3 thẻ hoạt động vào đúng 3 bước đầu tiên của mô hình học tập 5K (Khởi hành · Khám phá · Kiểm chứng). Em có thể dùng chuột, chạm màn hình hoặc phím 1/2/3 và Q/W/E.',
    difficultyConfig: { level: 'STANDARD', timed: false },
    scoringConfig: { mode: 'OBJECTIVE_COMPLETION', maximumScore: 3, passingScore: 3 },
    completionRules: { requiredObjectives: ['OBJ_SANDBOX_MINIGAME'], allowUnlimitedRetry: true },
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
      resetState();
      canvas.addEventListener('pointerdown', handlePointerDown);
      window.addEventListener('keydown', handleKeyDown);
      render();
    },
    async preload() {
      // Procedural parchment canvas needs no external image assets
    },
    start() {
      resetState();
      running = true;
      paused = false;
      render();
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      render();
    },
    restart() {
      resetState();
      running = true;
      paused = false;
      render();
    },
    finish() {
      running = false;
      return buildResult();
    },
    destroy() {
      running = false;
      paused = false;
      canvas?.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      canvas = null;
      ctx = null;
      callbacks = null;
    },
  };

  return module;
}
