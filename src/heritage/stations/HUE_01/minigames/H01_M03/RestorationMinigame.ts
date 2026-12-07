import type {
  MinigameAttemptResult,
  MinigameModule,
  MinigameRuntimeCallbacks,
} from '../../../../shared/types/heritageGameplay.types';
import { getCachedHue01Image, HUE01_ASSETS, loadHue01Image } from '../../station.assets';
import { H01_M03_DOSSIER } from '../../station.content';

/**
 * Phase 10 §17: Mission H01_M03 — PHỤC DỰNG CỔ VẬT ("Những mảnh ghép của quá khứ").
 *
 * Authentic 6-piece unified ceramic burial jar (`Mộ chum`) restoration workbench:
 * - Slices the single cohesive hand-painted `sa_huynh_jar_burial.jpg` into a 3×2 ceramic grid
 *   with subtle fracture lines (never 6 text boxes!).
 * - Each piece starts rotated (90°/180°/270°) in the ceramic tray; students select/drag,
 *   rotate 90° (`R` key or Rotate button), and snap into the target silhouette frame.
 * - Supports both Drag-and-Drop and Click-piece → Click-slot accessibility.
 * - After 6/6 pieces lock in, unlocks the `Cồn Ràng – Cửa Thiềng` artifact dossier & 3-question
 *   verification (Q1 & Q2 checked with constructive explanations; Q3 open-ended stored with
 *   teacher rubric metadata — NEVER brittle keyword matching!).
 * - Explicitly labeled: "Mô phỏng phục dựng phục vụ học tập".
 */

export interface RestorationPieceState {
  pieceIndex: number; // 0..5 (row * 3 + col)
  row: 0 | 1;
  col: 0 | 1 | 2;
  rotationDeg: 0 | 90 | 180 | 270;
  snapped: boolean;
}

export interface RestorationLogicState {
  phase: 'PUZZLE' | 'DOSSIER_CHECK';
  pieces: RestorationPieceState[];
  trayOrder: number[];
  selectedPieceIndex: number | null;
  q1AnswerId: string | null;
  q1Correct: boolean;
  q2AnswerId: string | null;
  q2Correct: boolean;
  q3OpenResponse: string;
  q3Submitted: boolean;
  correctActions: number;
  incorrectActions: number;
  hintsUsed: number;
  feedback: string;
  feedbackKind: 'NEUTRAL' | 'SUCCESS' | 'HINT';
}

const INITIAL_ROTATIONS: readonly (0 | 90 | 180 | 270)[] = [90, 180, 270, 270, 90, 180];
const INITIAL_TRAY_ORDER = [4, 1, 5, 0, 3, 2];

export function createInitialRestorationState(): RestorationLogicState {
  const pieces: RestorationPieceState[] = Array.from({ length: 6 }, (_, i) => ({
    pieceIndex: i,
    row: (i < 3 ? 0 : 1) as 0 | 1,
    col: (i % 3) as 0 | 1 | 2,
    rotationDeg: INITIAL_ROTATIONS[i],
    snapped: false,
  }));

  return {
    phase: 'PUZZLE',
    pieces,
    trayOrder: [...INITIAL_TRAY_ORDER],
    selectedPieceIndex: INITIAL_TRAY_ORDER[0],
    q1AnswerId: null,
    q1Correct: false,
    q2AnswerId: null,
    q2Correct: false,
    q3OpenResponse: '',
    q3Submitted: false,
    correctActions: 0,
    incorrectActions: 0,
    hintsUsed: 0,
    feedback:
      'Chọn một mảnh gốm, nhấn "Xoay 90°" (hoặc phím R) cho khớp hoa văn rồi kéo/chọn ô đích trên khung mộ chum.',
    feedbackKind: 'NEUTRAL',
  };
}

export function rotateRestorationPiece(state: RestorationLogicState, pieceIndex: number): number {
  const p = state.pieces[pieceIndex];
  if (!p || p.snapped) return p?.rotationDeg ?? 0;
  p.rotationDeg = ((p.rotationDeg + 90) % 360) as 0 | 90 | 180 | 270;
  state.feedback = `Đã xoay mảnh gốm #${pieceIndex + 1} đến góc ${p.rotationDeg}°. Quan sát đường cong và dải hoa văn để khớp chiều.`;
  state.feedbackKind = 'NEUTRAL';
  return p.rotationDeg;
}

export function placeRestorationPiece(
  state: RestorationLogicState,
  pieceIndex: number,
  targetSlotIndex: number,
): { snapped: boolean; allPiecesSnapped: boolean; feedback: string } {
  const p = state.pieces[pieceIndex];
  if (!p) return { snapped: false, allPiecesSnapped: false, feedback: 'Mảnh gốm không hợp lệ.' };
  if (p.snapped) {
    return {
      snapped: true,
      allPiecesSnapped: state.pieces.every((item) => item.snapped),
      feedback: 'Mảnh này đã được ghép hoàn chỉnh.',
    };
  }

  if (pieceIndex !== targetSlotIndex) {
    state.incorrectActions += 1;
    state.feedback =
      'Vị trí ô ghép chưa khớp đường cong thân chum! Mảnh vẫn giữ nguyên trên khay để em điều chỉnh tiếp.';
    state.feedbackKind = 'HINT';
    return { snapped: false, allPiecesSnapped: false, feedback: state.feedback };
  }

  if (p.rotationDeg !== 0) {
    state.incorrectActions += 1;
    state.feedback =
      'Đúng vị trí ô rồi, nhưng chiều hoa văn của mảnh gốm còn xoay lệch! Hãy nhấn "Xoay 90°" (phím R) rồi đặt lại nhé.';
    state.feedbackKind = 'HINT';
    return { snapped: false, allPiecesSnapped: false, feedback: state.feedback };
  }

  p.snapped = true;
  state.correctActions += 1;
  const allPiecesSnapped = state.pieces.every((item) => item.snapped);
  if (allPiecesSnapped) {
    state.phase = 'DOSSIER_CHECK';
    state.selectedPieceIndex = null;
    state.feedback =
      'Hoàn thành ghép 6/6 mảnh mộ chum! Hồ sơ Cồn Ràng – Cửa Thiềng đã mở, hãy trả lời 3 câu kiểm tra trọng tâm.';
    state.feedbackKind = 'SUCCESS';
  } else {
    const next = state.trayOrder.find((idx) => !state.pieces[idx].snapped) ?? null;
    state.selectedPieceIndex = next;
    state.feedback = `Khớp mảnh #${pieceIndex + 1}! Hoa văn và đường cong gốm đã liền mạch.`;
    state.feedbackKind = 'SUCCESS';
  }
  return { snapped: true, allPiecesSnapped, feedback: state.feedback };
}

export function submitRestorationChoiceQuestion(
  state: RestorationLogicState,
  questionKey: 'q1' | 'q2',
  optionId: string,
): { correct: boolean; feedback: string } {
  const qSpec = questionKey === 'q1' ? H01_M03_DOSSIER.questions[0] : H01_M03_DOSSIER.questions[1];
  const opt = qSpec.options?.find((o) => o.id === optionId);
  if (!opt) return { correct: false, feedback: 'Lựa chọn không hợp lệ.' };

  if (questionKey === 'q1') {
    state.q1AnswerId = optionId;
    if (opt.isCorrect) {
      if (!state.q1Correct) state.correctActions += 1;
      state.q1Correct = true;
    } else {
      state.incorrectActions += 1;
    }
  } else {
    state.q2AnswerId = optionId;
    if (opt.isCorrect) {
      if (!state.q2Correct) state.correctActions += 1;
      state.q2Correct = true;
    } else {
      state.incorrectActions += 1;
    }
  }

  state.feedback = opt.feedback;
  state.feedbackKind = opt.isCorrect ? 'SUCCESS' : 'HINT';
  return { correct: opt.isCorrect, feedback: opt.feedback };
}

/**
 * Q3 open-ended reflection saved for teacher rubric review (§17 — NEVER brittle keyword matching).
 */
export function submitRestorationOpenQuestion(
  state: RestorationLogicState,
  responseText: string,
): { accepted: boolean; feedback: string } {
  const cleaned = responseText.trim();
  if (cleaned.length < 8) {
    state.feedback = 'Em hãy viết ít nhất một ý ngắn (từ 8 ký tự trở lên) để lưu vào hồ sơ cho giáo viên nhận xét nhé.';
    state.feedbackKind = 'HINT';
    return { accepted: false, feedback: state.feedback };
  }
  state.q3OpenResponse = cleaned;
  if (!state.q3Submitted) {
    state.correctActions += 1;
  }
  state.q3Submitted = true;
  state.feedback =
    'Đã lưu câu trả lời mở Câu 3 kèm tiêu chí rubric để giáo viên xem xét và nhận xét!';
  state.feedbackKind = 'SUCCESS';
  return { accepted: true, feedback: state.feedback };
}

export function computeRestorationScore(state: RestorationLogicState): number {
  const snappedCount = state.pieces.filter((p) => p.snapped).length;
  const qScore = (state.q1Correct ? 1 : 0) + (state.q2Correct ? 1 : 0) + (state.q3Submitted ? 1 : 0);
  return snappedCount + qScore; // max 9
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const BOARD_ORIGIN = { x: 42, y: 82 };
const SLOT_W = 104;
const SLOT_H = 148;
const ROTATE_BTN_RECT: Rect = { x: 400, y: 360, w: 190, h: 36 };
const SNAP_HELP_NOTE_RECT: Rect = { x: 604, y: 360, w: 190, h: 36 };

const Q3_STARTER_CHIPS: readonly string[] = [
  'Đồ tùy táng giúp hiểu nghề gốm, công cụ lao động và đời sống sinh hoạt của cư dân cổ.',
  'Đồ tùy táng thể hiện quan niệm tinh thần, tín ngưỡng mai táng và sự trân trọng người đã khuất.',
  'Qua chất liệu và hoa văn đồ tùy táng, ta thấy trình độ chế tác thủ công thời văn hóa Sa Huỳnh.',
];

function getSlotRect(slotIndex: number): Rect {
  const row = Math.floor(slotIndex / 3);
  const col = slotIndex % 3;
  return {
    x: BOARD_ORIGIN.x + col * SLOT_W,
    y: BOARD_ORIGIN.y + row * SLOT_H,
    w: SLOT_W,
    h: SLOT_H,
  };
}

function getTrayPieceRect(trayPosIdx: number): Rect {
  const col = trayPosIdx % 3;
  const row = Math.floor(trayPosIdx / 3);
  return {
    x: 400 + col * 132,
    y: 86 + row * 132,
    w: 120,
    h: 120,
  };
}

function inRect(x: number, y: number, r: Rect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function createH01M03RestorationMinigame(): MinigameModule {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let callbacks: MinigameRuntimeCallbacks | null = null;
  let userId = '';
  let state = createInitialRestorationState();
  let startedAt = new Date().toISOString();
  let running = false;
  let paused = false;
  let finished = false;
  let rafId = 0;

  let draggingPieceIndex: number | null = null;
  let dragPos = { x: 0, y: 0 };

  const toCanvasXY = (e: PointerEvent) => {
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const buildResult = (status: MinigameAttemptResult['completionStatus']): MinigameAttemptResult => {
    const now = new Date().toISOString();
    const score = computeRestorationScore(state);
    return {
      attemptId: `ATT-H01_M03-${Date.now()}`,
      userId,
      gameId: 'H01_M03',
      questId: 'H01_M03',
      stationId: 'HUE-01',
      startedAt,
      finishedAt: now,
      durationSec: Math.max(1, Math.round((Date.parse(now) - Date.parse(startedAt)) / 1000)),
      completedObjectives: score >= 9 ? ['OBJ_H01_M03_PLAY'] : [],
      correctActions: state.correctActions,
      incorrectActions: state.incorrectActions,
      hintsUsed: state.hintsUsed,
      score,
      maximumScore: 9,
      completionStatus: status,
      learningEvidence: {
        simulationLabel: H01_M03_DOSSIER.simulationLabel,
        sourceReference: H01_M03_DOSSIER.sourceReference,
        piecesRestored: state.pieces.filter((p) => p.snapped).length,
        q1Correct: state.q1Correct,
        q2Correct: state.q2Correct,
        q3OpenResponse: state.q3OpenResponse,
        q3RubricStatus: 'PENDING_TEACHER_RUBRIC_REVIEW',
        q3RubricCriteria: H01_M03_DOSSIER.questions[2].rubricCriteria,
      },
    };
  };

  const syncProgress = () => {
    const score = computeRestorationScore(state);
    callbacks?.onScoreChange(score, 9);
    if (score >= 9 && !finished) {
      finished = true;
      running = false;
      callbacks?.onFinish(buildResult('PASSED'));
    }
  };

  const drawJarSlice = (
    c: CanvasRenderingContext2D,
    pieceIndex: number,
    rotationDeg: number,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ) => {
    const img = getCachedHue01Image(HUE01_ASSETS.artifacts.saHuynhJarBurial);
    const row = Math.floor(pieceIndex / 3);
    const col = pieceIndex % 3;
    // Focus crop on jar bounds (14%..86% of square image)
    const baseSX = 0.14;
    const baseSY = 0.14;
    const baseSW = 0.72;
    const baseSH = 0.72;
    const sliceW = baseSW / 3;
    const sliceH = baseSH / 2;

    c.save();
    c.translate(dx + dw * 0.5, dy + dh * 0.5);
    c.rotate((rotationDeg * Math.PI) / 180);
    if (img) {
      c.drawImage(
        img,
        (baseSX + col * sliceW) * img.naturalWidth,
        (baseSY + row * sliceH) * img.naturalHeight,
        sliceW * img.naturalWidth,
        sliceH * img.naturalHeight,
        -dw * 0.5,
        -dh * 0.5,
        dw,
        dh,
      );
    } else {
      c.fillStyle = '#c57849';
      c.fillRect(-dw * 0.5, -dh * 0.5, dw, dh);
    }
    c.restore();
  };

  // Dossier phase clickable button rects
  const getDossierOptionRect = (qIdx: 0 | 1, optIdx: number): Rect => ({
    x: 24 + qIdx * 392,
    y: 196 + optIdx * 34,
    w: 374,
    h: 28,
  });

  const getQ3ChipRect = (idx: number): Rect => ({
    x: 24,
    y: 318 + idx * 28,
    w: 560,
    h: 24,
  });

  const Q3_SUBMIT_RECT: Rect = { x: 602, y: 344, w: 194, h: 42 };

  const onPointerDown = (e: PointerEvent) => {
    if (!running || paused || finished) return;
    const pos = toCanvasXY(e);

    if (state.phase === 'PUZZLE') {
      if (inRect(pos.x, pos.y, ROTATE_BTN_RECT) && state.selectedPieceIndex !== null) {
        rotateRestorationPiece(state, state.selectedPieceIndex);
        return;
      }

      // Clicking tray piece selects & begins drag
      for (let i = 0; i < state.trayOrder.length; i++) {
        const pieceIdx = state.trayOrder[i];
        if (state.pieces[pieceIdx].snapped) continue;
        if (inRect(pos.x, pos.y, getTrayPieceRect(i))) {
          state.selectedPieceIndex = pieceIdx;
          draggingPieceIndex = pieceIdx;
          dragPos = pos;
          return;
        }
      }

      // Clicking target slot places currently selected piece (accessibility click-to-place)
      if (state.selectedPieceIndex !== null) {
        for (let slotIdx = 0; slotIdx < 6; slotIdx++) {
          if (inRect(pos.x, pos.y, getSlotRect(slotIdx))) {
            placeRestorationPiece(state, state.selectedPieceIndex, slotIdx);
            syncProgress();
            return;
          }
        }
      }
      return;
    }

    // Phase: DOSSIER_CHECK
    for (let optIdx = 0; optIdx < 3; optIdx++) {
      if (inRect(pos.x, pos.y, getDossierOptionRect(0, optIdx))) {
        const opt = H01_M03_DOSSIER.questions[0].options![optIdx];
        submitRestorationChoiceQuestion(state, 'q1', opt.id);
        syncProgress();
        return;
      }
      if (inRect(pos.x, pos.y, getDossierOptionRect(1, optIdx))) {
        const opt = H01_M03_DOSSIER.questions[1].options![optIdx];
        submitRestorationChoiceQuestion(state, 'q2', opt.id);
        syncProgress();
        return;
      }
    }

    for (let i = 0; i < Q3_STARTER_CHIPS.length; i++) {
      if (inRect(pos.x, pos.y, getQ3ChipRect(i))) {
        state.q3OpenResponse = Q3_STARTER_CHIPS[i];
        state.feedback = 'Đã chọn ý phản hồi mẫu (em có thể gõ thêm bằng bàn phím rồi nhấn Lưu câu 3).';
        state.feedbackKind = 'NEUTRAL';
        return;
      }
    }

    if (inRect(pos.x, pos.y, Q3_SUBMIT_RECT)) {
      submitRestorationOpenQuestion(state, state.q3OpenResponse);
      syncProgress();
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (draggingPieceIndex === null) return;
    dragPos = toCanvasXY(e);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (draggingPieceIndex === null) return;
    const pos = toCanvasXY(e);
    const pieceIdx = draggingPieceIndex;
    draggingPieceIndex = null;
    for (let slotIdx = 0; slotIdx < 6; slotIdx++) {
      if (inRect(pos.x, pos.y, getSlotRect(slotIdx))) {
        placeRestorationPiece(state, pieceIdx, slotIdx);
        syncProgress();
        return;
      }
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!running || paused || finished) return;
    if (state.phase === 'PUZZLE') {
      if (e.key.toLowerCase() === 'r' && state.selectedPieceIndex !== null) {
        rotateRestorationPiece(state, state.selectedPieceIndex);
      } else if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        if (state.selectedPieceIndex !== null && e.shiftKey) {
          placeRestorationPiece(state, state.selectedPieceIndex, idx);
          syncProgress();
        } else if (!state.pieces[idx].snapped) {
          state.selectedPieceIndex = idx;
        }
      }
      return;
    }

    // Typing into Q3 open reflection box in Dossier phase
    if (state.phase === 'DOSSIER_CHECK') {
      if (e.key === 'Backspace') {
        state.q3OpenResponse = state.q3OpenResponse.slice(0, -1);
      } else if (e.key === 'Enter' && state.q3OpenResponse.trim().length >= 8) {
        submitRestorationOpenQuestion(state, state.q3OpenResponse);
        syncProgress();
      } else if (e.key.length === 1 && state.q3OpenResponse.length < 130) {
        state.q3OpenResponse += e.key;
      }
    }
  };

  const renderPuzzlePhase = (W: number, H: number) => {
    if (!ctx) return;

    // Warm wood & cream linen restoration workbench
    ctx.fillStyle = '#8b613c';
    ctx.fillRect(0, 46, W, H - 46);
    ctx.fillStyle = '#f5ecd9';
    ctx.strokeStyle = '#c8aa74';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(22, 60, 352, 344, 12);
    ctx.fill();
    ctx.stroke();

    // Subtle label: Educational Simulation
    ctx.fillStyle = '#7e3622';
    ctx.font = '800 10.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText('KHUNG PHỤC DỰNG MỘ CHUM · Mô phỏng phục vụ học tập', 38, 76);

    // Faint reference silhouette ghost behind slots
    const img = getCachedHue01Image(HUE01_ASSETS.artifacts.saHuynhJarBurial);
    if (img) {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.drawImage(
        img,
        0.14 * img.naturalWidth,
        0.14 * img.naturalHeight,
        0.72 * img.naturalWidth,
        0.72 * img.naturalHeight,
        BOARD_ORIGIN.x,
        BOARD_ORIGIN.y,
        SLOT_W * 3,
        SLOT_H * 2,
      );
      ctx.restore();
    }

    // 6 target slots on linen frame
    for (let slotIdx = 0; slotIdx < 6; slotIdx++) {
      const r = getSlotRect(slotIdx);
      const piece = state.pieces[slotIdx];
      if (piece.snapped) {
        drawJarSlice(ctx, piece.pieceIndex, 0, r.x, r.y, r.w, r.h);
        ctx.strokeStyle = 'rgba(26, 114, 86, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      } else {
        ctx.strokeStyle = '#bda172';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
        ctx.setLineDash([]);
        ctx.fillStyle = '#8d7352';
        ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
        ctx.fillText(`Ô #${slotIdx + 1}`, r.x + 8, r.y + 18);
      }
    }

    // Right Ceramic Shards Tray
    ctx.fillStyle = '#efe2c6';
    ctx.strokeStyle = '#c8aa74';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(388, 60, 412, 344, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4e351f';
    ctx.font = '800 11.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText('KHAY 6 MẢNH GỐM (Chọn mảnh → Xoay 90° → Đặt vào khung)', 400, 77);

    state.trayOrder.forEach((pieceIdx, posIdx) => {
      const p = state.pieces[pieceIdx];
      const r = getTrayPieceRect(posIdx);
      const isSelected = state.selectedPieceIndex === pieceIdx;

      ctx!.fillStyle = p.snapped ? 'rgba(218, 232, 222, 0.7)' : '#fffaf0';
      ctx!.strokeStyle = p.snapped ? '#247558' : isSelected ? '#c95620' : '#bfa375';
      ctx!.lineWidth = isSelected ? 3 : 1.5;
      ctx!.beginPath();
      ctx!.roundRect(r.x, r.y, r.w, r.h, 10);
      ctx!.fill();
      ctx!.stroke();

      if (!p.snapped) {
        drawJarSlice(ctx!, pieceIdx, p.rotationDeg, r.x + 14, r.y + 10, r.w - 28, r.h - 28);
        ctx!.fillStyle = '#5a3d24';
        ctx!.font = '800 10px "Be Vietnam Pro", sans-serif';
        ctx!.fillText(`Góc ${p.rotationDeg}°`, r.x + 8, r.y + r.h - 6);
      } else {
        ctx!.fillStyle = '#1d6c52';
        ctx!.font = '800 11px "Be Vietnam Pro", sans-serif';
        ctx!.fillText('✓ Đã khớp', r.x + 28, r.y + 64);
      }
    });

    // Rotate 90° button
    ctx.fillStyle = '#c85b24';
    ctx.beginPath();
    ctx.roundRect(ROTATE_BTN_RECT.x, ROTATE_BTN_RECT.y, ROTATE_BTN_RECT.w, ROTATE_BTN_RECT.h, 9);
    ctx.fill();
    ctx.fillStyle = '#fff9ec';
    ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
    ctx.fillText('↻ Xoay mảnh 90° [Phím R]', ROTATE_BTN_RECT.x + 16, ROTATE_BTN_RECT.y + 22);

    ctx.fillStyle = '#f8f0dc';
    ctx.beginPath();
    ctx.roundRect(SNAP_HELP_NOTE_RECT.x, SNAP_HELP_NOTE_RECT.y, SNAP_HELP_NOTE_RECT.w, SNAP_HELP_NOTE_RECT.h, 9);
    ctx.fill();
    ctx.fillStyle = '#5d472f';
    ctx.font = '700 10.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Kéo thả hoặc chạm ô đích', SNAP_HELP_NOTE_RECT.x + 16, SNAP_HELP_NOTE_RECT.y + 22);

    // Drag ghost
    if (draggingPieceIndex !== null) {
      const p = state.pieces[draggingPieceIndex];
      ctx.save();
      ctx.globalAlpha = 0.88;
      drawJarSlice(ctx, p.pieceIndex, p.rotationDeg, dragPos.x - 48, dragPos.y - 62, 96, 124);
      ctx.restore();
    }
  };

  const renderDossierPhase = (W: number, H: number) => {
    if (!ctx) return;

    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(0, 46, W, H - 46);

    // Completed jar portrait + Verified Dossier header
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#c49d5c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(22, 56, W - 44, 108, 12);
    ctx.fill();
    ctx.stroke();

    const img = getCachedHue01Image(HUE01_ASSETS.artifacts.saHuynhJarBurial);
    if (img) {
      ctx.drawImage(img, 34, 64, 92, 92);
    }

    ctx.fillStyle = '#184f40';
    ctx.font = '900 14px "Be Vietnam Pro", sans-serif';
    ctx.fillText('HỒ SƠ MỘ CHUM VĂN HÓA SA HUỲNH · Cồn Ràng & Cửa Thiềng', 140, 78);
    ctx.fillStyle = '#8b3520';
    ctx.font = '800 10.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText(H01_M03_DOSSIER.simulationLabel, 140, 95);
    ctx.fillStyle = '#364942';
    ctx.font = '600 11px "Be Vietnam Pro", sans-serif';
    wrapCanvasText(ctx, H01_M03_DOSSIER.summary, 140, 114, 645, 14.5);

    // Q1 & Q2 side by side
    ([0, 1] as const).forEach((qIdx) => {
      const q = H01_M03_DOSSIER.questions[qIdx];
      const baseX = 24 + qIdx * 392;
      ctx!.fillStyle = '#1b382f';
      ctx!.font = '800 11px "Be Vietnam Pro", sans-serif';
      wrapCanvasText(ctx!, q.question, baseX, 180, 372, 13.5);

      q.options!.forEach((opt, optIdx) => {
        const r = getDossierOptionRect(qIdx, optIdx);
        const chosen = (qIdx === 0 ? state.q1AnswerId : state.q2AnswerId) === opt.id;
        const ok = chosen && opt.isCorrect;
        ctx!.fillStyle = ok ? '#19664f' : chosen ? '#b95835' : '#fffdf8';
        ctx!.strokeStyle = ok ? '#145340' : '#cbb487';
        ctx!.lineWidth = 1.5;
        ctx!.beginPath();
        ctx!.roundRect(r.x, r.y, r.w, r.h, 7);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = chosen ? '#fff9eb' : '#263832';
        ctx!.font = '700 10.5px "Be Vietnam Pro", sans-serif';
        ctx!.fillText(opt.label, r.x + 10, r.y + 18);
      });
    });

    // Q3 Open-ended Rubric Question
    ctx.fillStyle = '#7e3322';
    ctx.font = '800 11px "Be Vietnam Pro", sans-serif';
    ctx.fillText(
      '3. Đồ tùy táng giúp tìm hiểu những khía cạnh nào của đời sống cư dân cổ? (Chọn gợi ý hoặc gõ bàn phím · Lưu rubric cho giáo viên)',
      24,
      309,
    );

    Q3_STARTER_CHIPS.forEach((chip, i) => {
      const r = getQ3ChipRect(i);
      const isActive = state.q3OpenResponse === chip;
      ctx!.fillStyle = isActive ? '#e3f3ec' : '#fffaf0';
      ctx!.strokeStyle = isActive ? '#18594b' : '#cbb487';
      ctx!.lineWidth = 1.3;
      ctx!.beginPath();
      ctx!.roundRect(r.x, r.y, r.w, r.h, 6);
      ctx!.fill();
      ctx!.stroke();
      ctx!.fillStyle = '#243a33';
      ctx!.font = '600 10px "Be Vietnam Pro", sans-serif';
      ctx!.fillText(chip, r.x + 8, r.y + 15);
    });

    // Submit Q3 button
    ctx.fillStyle = state.q3Submitted ? '#19664f' : '#184f40';
    ctx.beginPath();
    ctx.roundRect(Q3_SUBMIT_RECT.x, Q3_SUBMIT_RECT.y, Q3_SUBMIT_RECT.w, Q3_SUBMIT_RECT.h, 10);
    ctx.fill();
    ctx.fillStyle = '#fff9ec';
    ctx.font = '800 11.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText(
      state.q3Submitted ? '✓ Đã lưu hồ sơ Câu 3' : 'Lưu câu 3 & Hoàn tất',
      Q3_SUBMIT_RECT.x + 18,
      Q3_SUBMIT_RECT.y + 25,
    );

    if (state.q3OpenResponse) {
      ctx.fillStyle = '#4c3a25';
      ctx.font = '700 9.5px "Be Vietnam Pro", sans-serif';
      ctx.fillText(`Nội dung đang ghi: ${state.q3OpenResponse.slice(0, 74)}`, 24, 412);
    }
  };

  const renderFrame = () => {
    if (!ctx || !canvas) return;
    const W = canvas.width;
    const H = canvas.height;

    // Header bar
    ctx.fillStyle = '#5a2e1d';
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = '#fff6e2';
    ctx.font = '800 15px "Be Vietnam Pro", sans-serif';
    ctx.fillText('NHỮNG MẢNH GHÉP CỦA QUÁ KHỨ · Xưởng phục dựng mô phỏng (GDĐP 6, tr. 18–21)', 22, 28);
    ctx.fillStyle = '#f5d285';
    ctx.textAlign = 'right';
    ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
    ctx.fillText(`Tiến độ: ${computeRestorationScore(state)}/9`, W - 22, 28);
    ctx.textAlign = 'left';

    if (state.phase === 'PUZZLE') {
      renderPuzzlePhase(W, H);
    } else {
      renderDossierPhase(W, H);
    }

    // Bottom constructive feedback banner
    ctx.fillStyle =
      state.feedbackKind === 'SUCCESS'
        ? '#e2f3eb'
        : state.feedbackKind === 'HINT'
          ? '#fff1d6'
          : '#f8f0dc';
    ctx.strokeStyle = '#c8aa74';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(22, 420, W - 44, 30, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#24362f';
    ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
    ctx.fillText(state.feedback.slice(0, 120), 32, 439);
  };

  const loop = () => {
    if (!running) return;
    if (!paused) renderFrame();
    rafId = requestAnimationFrame(loop);
  };

  return {
    gameId: 'H01_M03',
    gameTitle: 'H01_M03 · Những mảnh ghép của quá khứ (Phục dựng cổ vật)',
    archetype: 'GAME_TYPE_01_ARTIFACT_RECONSTRUCTION',
    stationId: 'HUE-01',
    questId: 'H01_M03',
    learningObjectives: [
      'Phục dựng mô hình mộ chum văn hóa Sa Huỳnh từ 6 mảnh gốm thống nhất.',
      'Nhận biết di chỉ Cồn Ràng, Cửa Thiềng và ý nghĩa của đồ tùy táng.',
    ],
    requiredAssets: [HUE01_ASSETS.artifacts.saHuynhJarBurial],
    instructions:
      'Chọn mảnh gốm, xoay 90° (nút Xoay hoặc phím R) cho đúng chiều hoa văn rồi kéo/chọn ô đích để ghép hoàn chỉnh mộ chum, sau đó mở hồ sơ và trả lời 3 câu hỏi.',
    difficultyConfig: { level: 'STANDARD', timed: false },
    scoringConfig: { mode: 'RUBRIC', maximumScore: 9, passingScore: 9 },
    completionRules: { requiredObjectives: ['OBJ_H01_M03_PLAY'], allowUnlimitedRetry: true },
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
      callbacks = context.callbacks;
      state = createInitialRestorationState();
      void loadHue01Image(HUE01_ASSETS.artifacts.saHuynhJarBurial);
      el.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      renderFrame();
    },
    async preload() {
      await loadHue01Image(HUE01_ASSETS.artifacts.saHuynhJarBurial);
    },
    start() {
      startedAt = new Date().toISOString();
      running = true;
      paused = false;
      finished = false;
      callbacks?.onScoreChange(computeRestorationScore(state), 9);
      rafId = requestAnimationFrame(loop);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    restart() {
      state = createInitialRestorationState();
      draggingPieceIndex = null;
      startedAt = new Date().toISOString();
      running = true;
      paused = false;
      finished = false;
      callbacks?.onScoreChange(0, 9);
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    },
    finish() {
      running = false;
      return buildResult(computeRestorationScore(state) >= 9 ? 'PASSED' : 'NEEDS_RETRY');
    },
    destroy() {
      running = false;
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      if (canvas) canvas.removeEventListener('pointerdown', onPointerDown);
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
      }
    },
  };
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
