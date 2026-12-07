import type {
  HintLevel,
  MinigameAttemptResult,
  MinigameModule,
  MinigameRuntimeCallbacks,
} from '../../../../shared/types/heritageGameplay.types';
import {
  getCachedHue01Image,
  HUE01_ASSETS,
  loadHue01Image,
  PRIMITIVE_ARTIFACT_CROPS,
} from '../../station.assets';
import {
  H01_M01_ARTIFACTS,
  type ArtifactFunctionCategory,
  type ExcavationArtifactSpec,
} from '../../station.content';

/**
 * Phase 10 §15: Mission H01_M01 — KHAI QUẬT BÍ MẬT ("Vệt chổi dưới lòng đất").
 *
 * Authentic Canvas excavation game:
 * - Wooden gridded excavation pit with 4 soil quadrants (never flat brown boxes).
 * - Real brush-sweep soil clearing per quadrant (grid of dirt cells erased under the brush)
 *   + animated airborne dust particles + tactile wooden archaeological brush cursor.
 * - Never auto-reveals artifacts before student actively brushes/sweeps.
 * - Accessible "Quét ô đang chọn" button & keyboard controls (Arrow/1-4 + Space to brush, A/B to classify).
 * - After each artifact is uncovered, student inspects it on the research desk & identifies its
 *   function (`Công cụ lao động` vs `Vật dụng sinh hoạt`), unlocking it into the Knowledge Journal.
 */

export interface ExcavationCellState {
  artifact: ExcavationArtifactSpec;
  /** 6x4 = 24 dirt sub-cells per quadrant; true = cleared */
  clearedGrid: boolean[];
  progress: number; // 0..1
  uncovered: boolean;
  classifiedCorrectly: boolean;
  attemptsOnCell: number;
}

export interface ExcavationLogicState {
  cells: ExcavationCellState[];
  selectedCellIndex: number;
  correctActions: number;
  incorrectActions: number;
  hintsUsed: number;
  lastFeedback: string;
  lastFeedbackKind: 'NEUTRAL' | 'SUCCESS' | 'HINT';
}

const GRID_COLS = 6;
const GRID_ROWS = 4;
const UNCOVER_THRESHOLD = 0.72;

export function createInitialExcavationState(): ExcavationLogicState {
  return {
    cells: H01_M01_ARTIFACTS.map((artifact) => ({
      artifact,
      clearedGrid: new Array<boolean>(GRID_COLS * GRID_ROWS).fill(false),
      progress: 0,
      uncovered: false,
      classifiedCorrectly: false,
      attemptsOnCell: 0,
    })),
    selectedCellIndex: 0,
    correctActions: 0,
    incorrectActions: 0,
    hintsUsed: 0,
    lastFeedback:
      'Di chuyển chổi khảo cổ trên từng ô đất (hoặc dùng nút Quét nhanh / phím Space) để làm lộ hiện vật cổ.',
    lastFeedbackKind: 'NEUTRAL',
  };
}

/**
 * Pure brushing math: clears dirt sub-cells within normalized local coordinates `(u, v) ∈ [0..1]`.
 */
export function applyExcavationBrush(
  state: ExcavationLogicState,
  cellIndex: number,
  u: number,
  v: number,
  brushRadius = 0.24,
): { newlyClearedCount: number; justUncovered: boolean } {
  const cell = state.cells[cellIndex];
  if (!cell || cell.uncovered) return { newlyClearedCount: 0, justUncovered: false };

  let newlyClearedCount = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const idx = r * GRID_COLS + c;
      if (cell.clearedGrid[idx]) continue;
      const cx = (c + 0.5) / GRID_COLS;
      const cy = (r + 0.5) / GRID_ROWS;
      if (Math.hypot(cx - u, cy - v) <= brushRadius) {
        cell.clearedGrid[idx] = true;
        newlyClearedCount++;
      }
    }
  }

  const totalCleared = cell.clearedGrid.filter(Boolean).length;
  cell.progress = totalCleared / cell.clearedGrid.length;
  let justUncovered = false;

  if (cell.progress >= UNCOVER_THRESHOLD) {
    cell.clearedGrid.fill(true);
    cell.progress = 1;
    cell.uncovered = true;
    justUncovered = true;
    state.selectedCellIndex = cellIndex;
    state.lastFeedback = `Đã phát hiện "${cell.artifact.name}"! Hãy quan sát hình dáng, chất liệu bên phải và xác định công dụng của hiện vật.`;
    state.lastFeedbackKind = 'SUCCESS';
  }
  return { newlyClearedCount, justUncovered };
}

/**
 * Accessible sweep helper (button or Space key): clears one pass of dirt cells on the selected quadrant.
 */
export function sweepSelectedQuadrantStep(
  state: ExcavationLogicState,
  cellIndex = state.selectedCellIndex,
): { newlyClearedCount: number; justUncovered: boolean } {
  const cell = state.cells[cellIndex];
  if (!cell || cell.uncovered) return { newlyClearedCount: 0, justUncovered: false };

  const uncleared: number[] = [];
  cell.clearedGrid.forEach((done, idx) => {
    if (!done) uncleared.push(idx);
  });
  const count = Math.min(7, uncleared.length);
  for (let i = 0; i < count; i++) {
    cell.clearedGrid[uncleared[i]] = true;
  }
  const totalCleared = cell.clearedGrid.filter(Boolean).length;
  cell.progress = totalCleared / cell.clearedGrid.length;
  let justUncovered = false;

  if (cell.progress >= UNCOVER_THRESHOLD) {
    cell.clearedGrid.fill(true);
    cell.progress = 1;
    cell.uncovered = true;
    justUncovered = true;
    state.selectedCellIndex = cellIndex;
    state.lastFeedback = `Đã phát hiện "${cell.artifact.name}"! Hãy chọn đúng công dụng ở bảng nghiên cứu bên phải.`;
    state.lastFeedbackKind = 'SUCCESS';
  } else {
    state.lastFeedback = `Đang quét lớp đất cát tại Ô 0${cellIndex + 1} (${Math.round(cell.progress * 100)}%)...`;
    state.lastFeedbackKind = 'NEUTRAL';
  }
  return { newlyClearedCount: count, justUncovered };
}

/**
 * Pure function classification check (unlimited non-punitive retries).
 */
export function submitArtifactFunctionGuess(
  state: ExcavationLogicState,
  cellIndex: number,
  guess: ArtifactFunctionCategory,
): { correct: boolean; allDone: boolean; feedback: string } {
  const cell = state.cells[cellIndex];
  if (!cell) return { correct: false, allDone: false, feedback: 'Ô hiện vật không hợp lệ.' };
  if (!cell.uncovered) {
    return {
      correct: false,
      allDone: false,
      feedback: 'Em cần quét sạch lớp đất để làm lộ hiện vật trước khi xác định công dụng nhé!',
    };
  }
  if (cell.classifiedCorrectly) {
    return {
      correct: true,
      allDone: state.cells.every((c) => c.classifiedCorrectly),
      feedback: `"${cell.artifact.name}" đã được ghi nhận vào Sổ tay khám phá.`,
    };
  }

  cell.attemptsOnCell += 1;
  if (guess === cell.artifact.correctFunction) {
    cell.classifiedCorrectly = true;
    state.correctActions += 1;
    state.lastFeedback = `Chính xác! ${cell.artifact.educationalNote}`;
    state.lastFeedbackKind = 'SUCCESS';
    const nextPending = state.cells.findIndex((c) => !c.classifiedCorrectly);
    if (nextPending >= 0) {
      state.selectedCellIndex = nextPending;
    }
    return {
      correct: true,
      allDone: state.cells.every((c) => c.classifiedCorrectly),
      feedback: state.lastFeedback,
    };
  }

  state.incorrectActions += 1;
  state.lastFeedback = `Chưa phù hợp! Gợi ý từ Robot DẤU: ${cell.artifact.visualClue} Em hãy quan sát lại và thử chọn lại nhé (không trừ điểm).`;
  state.lastFeedbackKind = 'HINT';
  return { correct: false, allDone: false, feedback: state.lastFeedback };
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
}

interface CanvasRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PIT_CELL_RECTS: readonly CanvasRect[] = [
  { x: 34, y: 74, w: 204, h: 146 },
  { x: 254, y: 74, w: 204, h: 146 },
  { x: 34, y: 236, w: 204, h: 146 },
  { x: 254, y: 236, w: 204, h: 146 },
];

const BTN_SWEEP_RECT: CanvasRect = { x: 34, y: 400, w: 196, h: 38 };
const BTN_TOOL_RECT: CanvasRect = { x: 500, y: 294, w: 288, h: 42 };
const BTN_DAILY_RECT: CanvasRect = { x: 500, y: 346, w: 288, h: 42 };

function pointInRect(px: number, py: number, r: CanvasRect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function createH01M01ExcavationMinigame(): MinigameModule {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let callbacks: MinigameRuntimeCallbacks | null = null;
  let userId = '';
  let reducedMotion = false;
  let state = createInitialExcavationState();
  let startedAt = new Date().toISOString();
  let running = false;
  let paused = false;
  let finished = false;
  let rafId = 0;
  let pointerDown = false;
  let pointerPos = { x: 140, y: 150 };
  let dustParticles: DustParticle[] = [];

  const getScore = () => state.cells.filter((c) => c.classifiedCorrectly).length;

  const toCanvasXY = (e: PointerEvent) => {
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const spawnDust = (x: number, y: number, count = 4) => {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      dustParticles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 44,
        vy: -15 - Math.random() * 28,
        life: 0.65,
        size: 3 + Math.random() * 4.5,
      });
    }
  };

  const completeIfReady = () => {
    const score = getScore();
    callbacks?.onScoreChange(score, 4);
    if (score >= 4 && !finished) {
      finished = true;
      running = false;
      const result = buildResult('PASSED');
      callbacks?.onFinish(result);
    }
  };

  const buildResult = (status: MinigameAttemptResult['completionStatus']): MinigameAttemptResult => {
    const now = new Date().toISOString();
    const durationSec = Math.max(
      1,
      Math.round((Date.parse(now) - Date.parse(startedAt)) / 1000),
    );
    const score = getScore();
    return {
      attemptId: `ATT-H01_M01-${Date.now()}`,
      userId,
      gameId: 'H01_M01',
      questId: 'H01_M01',
      stationId: 'HUE-01',
      startedAt,
      finishedAt: now,
      durationSec,
      completedObjectives: score >= 4 ? ['OBJ_H01_M01_PLAY'] : [],
      correctActions: state.correctActions,
      incorrectActions: state.incorrectActions,
      hintsUsed: state.hintsUsed,
      score,
      maximumScore: 4,
      completionStatus: status,
      learningEvidence: {
        simulationLabel: 'Mô phỏng khai quật khảo cổ phục vụ học tập',
        sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–17',
        artifactsClassified: state.cells.map((c) => ({
          id: c.artifact.id,
          name: c.artifact.name,
          uncovered: c.uncovered,
          classifiedCorrectly: c.classifiedCorrectly,
          functionLabel: c.artifact.functionLabel,
        })),
      },
    };
  };

  const handleBrushAt = (x: number, y: number) => {
    for (let i = 0; i < PIT_CELL_RECTS.length; i++) {
      const r = PIT_CELL_RECTS[i];
      if (pointInRect(x, y, r)) {
        state.selectedCellIndex = i;
        const u = (x - r.x) / r.w;
        const v = (y - r.y) / r.h;
        const res = applyExcavationBrush(state, i, u, v);
        if (res.newlyClearedCount > 0) {
          spawnDust(x, y, res.justUncovered ? 12 : 4);
        }
        return true;
      }
    }
    return false;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!running || paused || finished) return;
    const pos = toCanvasXY(e);
    pointerPos = pos;
    pointerDown = true;

    if (pointInRect(pos.x, pos.y, BTN_SWEEP_RECT)) {
      const res = sweepSelectedQuadrantStep(state);
      if (res.newlyClearedCount > 0) {
        const r = PIT_CELL_RECTS[state.selectedCellIndex];
        spawnDust(r.x + r.w * 0.5, r.y + r.h * 0.5, 10);
      }
      pointerDown = false;
      return;
    }

    if (pointInRect(pos.x, pos.y, BTN_TOOL_RECT)) {
      submitArtifactFunctionGuess(state, state.selectedCellIndex, 'CONG_CU_LAO_DONG');
      completeIfReady();
      pointerDown = false;
      return;
    }

    if (pointInRect(pos.x, pos.y, BTN_DAILY_RECT)) {
      submitArtifactFunctionGuess(state, state.selectedCellIndex, 'VAT_DUNG_SINH_HOAT');
      completeIfReady();
      pointerDown = false;
      return;
    }

    handleBrushAt(pos.x, pos.y);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!running || paused || finished) return;
    const pos = toCanvasXY(e);
    pointerPos = pos;
    if (pointerDown) {
      handleBrushAt(pos.x, pos.y);
    }
  };

  const onPointerUp = () => {
    pointerDown = false;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!running || paused || finished) return;
    if (e.key >= '1' && e.key <= '4') {
      state.selectedCellIndex = Number(e.key) - 1;
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      sweepSelectedQuadrantStep(state);
    } else if (e.key.toLowerCase() === 'a') {
      submitArtifactFunctionGuess(state, state.selectedCellIndex, 'CONG_CU_LAO_DONG');
      completeIfReady();
    } else if (e.key.toLowerCase() === 'b') {
      submitArtifactFunctionGuess(state, state.selectedCellIndex, 'VAT_DUNG_SINH_HOAT');
      completeIfReady();
    }
  };

  const drawArtifactCrop = (
    c: CanvasRenderingContext2D,
    artifactId: ExcavationArtifactSpec['id'],
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ) => {
    const plate = getCachedHue01Image(HUE01_ASSETS.artifacts.primitiveArtifactsPlate);
    const crop = PRIMITIVE_ARTIFACT_CROPS[artifactId];
    if (plate) {
      c.save();
      c.beginPath();
      c.roundRect(dx, dy, dw, dh, 10);
      c.clip();
      c.drawImage(
        plate,
        crop.sx * plate.naturalWidth,
        crop.sy * plate.naturalHeight,
        crop.sw * plate.naturalWidth,
        crop.sh * plate.naturalHeight,
        dx,
        dy,
        dw,
        dh,
      );
      c.restore();
    } else {
      c.fillStyle = '#d9c59d';
      c.fillRect(dx, dy, dw, dh);
    }
  };

  const renderFrame = (dt: number) => {
    if (!ctx || !canvas) return;
    const W = canvas.width;
    const H = canvas.height;

    // Warm archaeological field parchment table backdrop
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f3e5c4');
    bg.addColorStop(1, '#e2cba0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Header strip
    ctx.fillStyle = '#6c4324';
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = '#fff5df';
    ctx.font = '800 15px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('VỆT CHỔI DƯỚI LÒNG ĐẤT · Hố khai quật mô phỏng (GDĐP 6, tr. 15–17)', 22, 28);
    ctx.font = '700 12px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#f5d285';
    ctx.textAlign = 'right';
    ctx.fillText(`Đã ghi nhận: ${getScore()}/4 hiện vật`, W - 22, 28);
    ctx.textAlign = 'left';

    // Wooden Outer Pit Frame (Left panel)
    ctx.fillStyle = '#7e522e';
    ctx.strokeStyle = '#4e2f16';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(22, 60, 448, 332, 14);
    ctx.fill();
    ctx.stroke();

    // Draw 4 Excavation Quadrants
    const c = ctx;
    state.cells.forEach((cell, idx) => {
      const r = PIT_CELL_RECTS[idx];
      const isSelected = state.selectedCellIndex === idx;

      // Clean parchment sand bed beneath dirt
      c.fillStyle = '#f8f2e1';
      c.beginPath();
      c.roundRect(r.x, r.y, r.w, r.h, 8);
      c.fill();

      // Underlying hand-painted artifact illustration
      drawArtifactCrop(c, cell.artifact.id, r.x + 28, r.y + 12, r.w - 56, r.h - 24);

      // Soil & sand masking grid (only uncleared cells obscure the artifact)
      if (!cell.uncovered) {
        const cw = r.w / GRID_COLS;
        const ch = r.h / GRID_ROWS;
        for (let row = 0; row < GRID_ROWS; row++) {
          for (let col = 0; col < GRID_COLS; col++) {
            const gIdx = row * GRID_COLS + col;
            if (cell.clearedGrid[gIdx]) continue;
            const shade = (row + col) % 2 === 0 ? '#b7834d' : '#a7733f';
            c.fillStyle = shade;
            c.fillRect(r.x + col * cw - 0.5, r.y + row * ch - 0.5, cw + 1, ch + 1);
            // Subtle sand pebbles texture
            c.fillStyle = 'rgba(246, 224, 182, 0.35)';
            c.beginPath();
            c.arc(r.x + (col + 0.35) * cw, r.y + (row + 0.45) * ch, 2.2, 0, Math.PI * 2);
            c.fill();
          }
        }
      }

      // Quadrant string border & status tag
      c.strokeStyle = cell.classifiedCorrectly
        ? '#1d755a'
        : isSelected
          ? '#e8762c'
          : '#efe0be';
      c.lineWidth = isSelected ? 3 : 1.5;
      c.strokeRect(r.x, r.y, r.w, r.h);

      c.fillStyle = cell.classifiedCorrectly
        ? 'rgba(22, 92, 72, 0.92)'
        : 'rgba(56, 36, 20, 0.84)';
      c.beginPath();
      c.roundRect(r.x + 6, r.y + 6, 98, 22, 6);
      c.fill();
      c.fillStyle = '#fff6e0';
      c.font = '800 11px "Be Vietnam Pro", sans-serif';
      const tag = cell.classifiedCorrectly
        ? `✓ ${cell.artifact.name}`
        : cell.uncovered
          ? `Ô 0${idx + 1} · Đã lộ`
          : `Ô 0${idx + 1} · ${Math.round(cell.progress * 100)}%`;
      c.fillText(tag, r.x + 12, r.y + 20);
    });

    // Accessible Sweep Button under Pit
    ctx.fillStyle = '#c86026';
    ctx.beginPath();
    ctx.roundRect(BTN_SWEEP_RECT.x, BTN_SWEEP_RECT.y, BTN_SWEEP_RECT.w, BTN_SWEEP_RECT.h, 10);
    ctx.fill();
    ctx.fillStyle = '#fff8ea';
    ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
    ctx.fillText(
      `Quét ô 0${state.selectedCellIndex + 1} (Phím Space)`,
      BTN_SWEEP_RECT.x + 16,
      BTN_SWEEP_RECT.y + 23,
    );

    ctx.fillStyle = '#533922';
    ctx.font = '600 11px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Phím 1–4 đổi ô · Kéo chuột/tay để quét', 242, 423);

    // Right Research Desk Inspection Panel
    ctx.fillStyle = '#fcf6e8';
    ctx.strokeStyle = '#c7a46b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(486, 60, 316, 380, 14);
    ctx.fill();
    ctx.stroke();

    const active = state.cells[state.selectedCellIndex];
    ctx.fillStyle = '#7e3322';
    ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
    ctx.fillText(`BÀN NGHIÊN CỨU · Ô KHAI QUẬT 0${state.selectedCellIndex + 1}`, 502, 84);

    if (active.uncovered) {
      drawArtifactCrop(ctx, active.artifact.id, 560, 96, 168, 104);
      ctx.fillStyle = '#1b382f';
      ctx.font = '900 17px "Be Vietnam Pro", sans-serif';
      ctx.fillText(active.artifact.name, 502, 224);

      ctx.fillStyle = '#4f4030';
      ctx.font = '600 11.5px "Be Vietnam Pro", sans-serif';
      wrapCanvasText(ctx, `Chất liệu: ${active.artifact.material}`, 502, 244, 284, 16);
      wrapCanvasText(ctx, `Quan sát: ${active.artifact.visualClue}`, 502, 266, 284, 15);

      // Classification buttons
      const drawChoiceBtn = (rect: CanvasRect, label: string, selectedDone: boolean) => {
        ctx!.fillStyle = selectedDone ? '#19664f' : '#1e4a3d';
        ctx!.beginPath();
        ctx!.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
        ctx!.fill();
        ctx!.fillStyle = '#fff9eb';
        ctx!.font = '800 12.5px "Be Vietnam Pro", sans-serif';
        ctx!.fillText(label, rect.x + 14, rect.y + 25);
      };

      drawChoiceBtn(
        BTN_TOOL_RECT,
        '[A] Công cụ lao động',
        active.classifiedCorrectly && active.artifact.correctFunction === 'CONG_CU_LAO_DONG',
      );
      drawChoiceBtn(
        BTN_DAILY_RECT,
        '[B] Vật dụng sinh hoạt',
        active.classifiedCorrectly && active.artifact.correctFunction === 'VAT_DUNG_SINH_HOAT',
      );
    } else {
      ctx.fillStyle = '#6c5840';
      ctx.font = '700 13px "Be Vietnam Pro", sans-serif';
      wrapCanvasText(
        ctx,
        'Hãy quét sạch lớp đất cát trên ô này để hiện vật hiện lên bàn nghiên cứu.',
        502,
        155,
        282,
        20,
      );
    }

    // Bottom constructive feedback strip inside desk
    ctx.fillStyle =
      state.lastFeedbackKind === 'SUCCESS'
        ? '#e3f3ec'
        : state.lastFeedbackKind === 'HINT'
          ? '#fff2d8'
          : '#f3ead6';
    ctx.beginPath();
    ctx.roundRect(500, 396, 288, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#293933';
    ctx.font = '600 10.5px "Be Vietnam Pro", sans-serif';
    wrapCanvasText(ctx, state.lastFeedback, 508, 410, 272, 13);

    // Update & render dust particles
    dustParticles = dustParticles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) return false;
      ctx!.fillStyle = `rgba(214, 178, 128, ${Math.min(0.85, p.life)})`;
      ctx!.beginPath();
      ctx!.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx!.fill();
      return true;
    });

    // Archaeological wooden brush visual at pointer when over pit
    if (pointerPos.x < 470 && pointerPos.y > 60 && pointerPos.y < 395) {
      ctx.save();
      ctx.translate(pointerPos.x, pointerPos.y);
      ctx.rotate(-0.45);
      // Bristles
      ctx.fillStyle = '#e7cf9e';
      ctx.fillRect(-10, -2, 20, 14);
      // Brass ferrule
      ctx.fillStyle = '#c89b44';
      ctx.fillRect(-10, -8, 20, 6);
      // Wooden handle
      ctx.fillStyle = '#7e4823';
      ctx.beginPath();
      ctx.roundRect(-5, -36, 10, 28, 4);
      ctx.fill();
      ctx.restore();
    }
  };

  let lastTs = 0;
  const loop = (ts: number) => {
    if (!running) return;
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    if (!paused) {
      renderFrame(dt);
    }
    rafId = requestAnimationFrame(loop);
  };

  const module: MinigameModule = {
    gameId: 'H01_M01',
    gameTitle: 'H01_M01 · Vệt chổi dưới lòng đất (Khai quật bí mật)',
    archetype: 'GAME_TYPE_04_HIDDEN_OBJECT_DISCOVERY',
    stationId: 'HUE-01',
    questId: 'H01_M01',
    learningObjectives: [
      'Nhận biết dấu tích cư dân cổ trên vùng đất Huế qua 4 hiện vật khảo cổ.',
      'Phân biệt công cụ lao động bằng đá (Rìu đá, Bôn đá, Cuốc đá) và vật dụng sinh hoạt (Đồ gốm).',
      'Hiểu quy trình quan sát chất liệu và hình dáng trong khảo cổ học mô phỏng.',
    ],
    requiredAssets: [HUE01_ASSETS.artifacts.primitiveArtifactsPlate],
    instructions:
      'Kéo chổi khảo cổ trên 4 ô đất cát (hoặc nhấn nút Quét / phím Space) để làm lộ từng hiện vật, sau đó xác định đúng công dụng trên bàn nghiên cứu.',
    difficultyConfig: { level: 'STANDARD', timed: false },
    scoringConfig: { mode: 'OBJECTIVE_COMPLETION', maximumScore: 4, passingScore: 4 },
    completionRules: { requiredObjectives: ['OBJ_H01_M01_PLAY'], allowUnlimitedRetry: true },
    accessibilityConfig: {
      keyboardSupported: true,
      touchSupported: true,
      reducedMotionSafe: true,
      nonColorDependent: true,
    },
    initialize(el, context) {
      canvas = el;
      ctx = el.getContext('2d');
      userId = context.userId;
      reducedMotion = context.reducedMotion;
      callbacks = context.callbacks;
      state = createInitialExcavationState();
      void loadHue01Image(HUE01_ASSETS.artifacts.primitiveArtifactsPlate);
      el.addEventListener('pointerdown', onPointerDown);
      el.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      renderFrame(0.016);
    },
    async preload() {
      await loadHue01Image(HUE01_ASSETS.artifacts.primitiveArtifactsPlate);
    },
    start() {
      startedAt = new Date().toISOString();
      running = true;
      paused = false;
      finished = false;
      callbacks?.onScoreChange(getScore(), 4);
      lastTs = 0;
      rafId = requestAnimationFrame(loop);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    restart() {
      state = createInitialExcavationState();
      dustParticles = [];
      startedAt = new Date().toISOString();
      running = true;
      paused = false;
      finished = false;
      callbacks?.onScoreChange(0, 4);
      lastTs = 0;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    },
    finish() {
      running = false;
      return buildResult(getScore() >= 4 ? 'PASSED' : 'NEEDS_RETRY');
    },
    destroy() {
      running = false;
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      if (canvas) {
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
      }
    },
  };

  return module;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
): void {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

// Export hint helper signature used by tests
export type { HintLevel };
