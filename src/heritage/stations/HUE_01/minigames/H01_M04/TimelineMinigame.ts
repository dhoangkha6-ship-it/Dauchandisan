import type {
  MinigameAttemptResult,
  MinigameModule,
  MinigameRuntimeCallbacks,
} from '../../../../shared/types/heritageGameplay.types';
import {
  CHAM_ALBUM_CROPS,
  getCachedHue01Image,
  HUE01_ASSETS,
  loadHue01Image,
  PRIMITIVE_ARTIFACT_CROPS,
} from '../../station.assets';
import { H01_M04_TIMELINE_ERAS, type TimelineEraSpec } from '../../station.content';

/**
 * Phase 10 §18: Mission H01_M04 — DẤU VẾT THỜI GIAN ("Dòng chảy ký ức").
 *
 * Hand-painted historical parchment scroll & interactive timeline desk:
 * - Step 1: Arrange the 3 historical periods in relative chronological order along the scroll
 *   (Nguyên thủy → Văn hóa Sa Huỳnh → Lâm Ấp & Chăm-pa), visually showing continuity/overlap
 *   arrows rather than fake rigid single-year boundaries.
 * - Step 2: Pair the 3 illustrated archaeological evidence dossiers (Công cụ đá / Mộ chum /
 *   Kiến trúc Chăm) with their corresponding eras.
 * - Supports drag/click & keyboard (`1..3` pick card, `Q/W/E` place into slot 1/2/3).
 */

export interface TimelineLogicState {
  eraSlots: [TimelineEraSpec['id'] | null, TimelineEraSpec['id'] | null, TimelineEraSpec['id'] | null];
  evidenceSlots: [
    TimelineEraSpec['evidenceId'] | null,
    TimelineEraSpec['evidenceId'] | null,
    TimelineEraSpec['evidenceId'] | null,
  ];
  selectedEraId: TimelineEraSpec['id'] | null;
  selectedEvidenceId: TimelineEraSpec['evidenceId'] | null;
  correctActions: number;
  incorrectActions: number;
  hintsUsed: number;
  feedback: string;
  feedbackKind: 'NEUTRAL' | 'SUCCESS' | 'HINT';
}

const SHUFFLED_ERA_IDS: readonly TimelineEraSpec['id'][] = [
  'ERA_03_LAM_AP_CHAMPA',
  'ERA_01_NGUYEN_THUY',
  'ERA_02_SA_HUYNH',
];

const SHUFFLED_EVIDENCE_IDS: readonly TimelineEraSpec['evidenceId'][] = [
  'EV_MO_CHUM',
  'EV_KIEN_TRUC_CHAM',
  'EV_CONG_CU_DA',
];

export function createInitialTimelineState(): TimelineLogicState {
  return {
    eraSlots: [null, null, null],
    evidenceSlots: [null, null, null],
    selectedEraId: SHUFFLED_ERA_IDS[0],
    selectedEvidenceId: null,
    correctActions: 0,
    incorrectActions: 0,
    hintsUsed: 0,
    feedback:
      'Bước 1: Đặt 3 thẻ giai đoạn lịch sử theo trình tự tương đối từ sớm đến muộn trên cuộn giấy cổ.',
    feedbackKind: 'NEUTRAL',
  };
}

export function placeTimelineEra(
  state: TimelineLogicState,
  eraId: TimelineEraSpec['id'],
  slotIndex: 0 | 1 | 2,
): { correct: boolean; allErasPlaced: boolean; feedback: string } {
  const spec = H01_M04_TIMELINE_ERAS.find((e) => e.id === eraId);
  if (!spec) return { correct: false, allErasPlaced: false, feedback: 'Giai đoạn không hợp lệ.' };
  if (state.eraSlots[slotIndex] === eraId) {
    return {
      correct: true,
      allErasPlaced: state.eraSlots.every(Boolean),
      feedback: 'Mốc thời gian này đã được đặt đúng vị trí.',
    };
  }

  if (spec.orderIndex === slotIndex) {
    state.eraSlots[slotIndex] = eraId;
    state.correctActions += 1;
    const allErasPlaced = state.eraSlots.every(Boolean);
    if (allErasPlaced) {
      state.selectedEraId = null;
      state.selectedEvidenceId = SHUFFLED_EVIDENCE_IDS[0];
      state.feedback =
        'Đã khôi phục 3 dấu mốc tương đối! Bước 2: Ghép 3 hồ sơ minh chứng hiện vật vào đúng giai đoạn trên cuộn giấy.';
    } else {
      const next = SHUFFLED_ERA_IDS.find((id) => !state.eraSlots.includes(id)) ?? null;
      state.selectedEraId = next;
      state.feedback = `Chính xác! "${spec.eraTitle}" (${spec.timeExpression}) — ${spec.continuityNote}`;
    }
    state.feedbackKind = 'SUCCESS';
    return { correct: true, allErasPlaced, feedback: state.feedback };
  }

  state.incorrectActions += 1;
  state.feedback = `Vị trí mốc số ${slotIndex + 1} chưa khớp với "${spec.eraTitle}". Gợi ý: đối chiếu trình tự tương đối trong Sổ tay (nguyên thủy → kim khí Sa Huỳnh → Lâm Ấp & Chăm-pa).`;
  state.feedbackKind = 'HINT';
  return { correct: false, allErasPlaced: false, feedback: state.feedback };
}

export function placeTimelineEvidence(
  state: TimelineLogicState,
  evidenceId: TimelineEraSpec['evidenceId'],
  slotIndex: 0 | 1 | 2,
): { correct: boolean; allComplete: boolean; feedback: string } {
  const targetEra = H01_M04_TIMELINE_ERAS[slotIndex];
  if (!state.eraSlots[slotIndex]) {
    state.feedback = 'Em hãy đặt đúng dấu mốc giai đoạn vào ô này trước khi ghép minh chứng hiện vật nhé!';
    state.feedbackKind = 'HINT';
    return { correct: false, allComplete: false, feedback: state.feedback };
  }
  if (state.evidenceSlots[slotIndex] === evidenceId) {
    return {
      correct: true,
      allComplete: state.eraSlots.every(Boolean) && state.evidenceSlots.every(Boolean),
      feedback: 'Minh chứng này đã được ghép đúng.',
    };
  }

  if (targetEra.evidenceId === evidenceId) {
    state.evidenceSlots[slotIndex] = evidenceId;
    state.correctActions += 1;
    const allComplete = state.eraSlots.every(Boolean) && state.evidenceSlots.every(Boolean);
    const nextEv = SHUFFLED_EVIDENCE_IDS.find((id) => !state.evidenceSlots.includes(id)) ?? null;
    state.selectedEvidenceId = nextEv;
    state.feedback = allComplete
      ? 'Tuyệt vời! Toàn bộ dòng chảy ký ức và sự tiếp nối – giao thoa văn hóa vùng đất Huế cổ đã được khôi phục!'
      : `Khớp minh chứng! "${targetEra.evidenceTitle}" gắn liền với "${targetEra.eraTitle}".`;
    state.feedbackKind = 'SUCCESS';
    return { correct: true, allComplete, feedback: state.feedback };
  }

  state.incorrectActions += 1;
  state.feedback = `Minh chứng này chưa tương ứng với "${targetEra.eraTitle}". Hãy xem lại hiện vật tiêu biểu của giai đoạn này trong Sổ tay nhé!`;
  state.feedbackKind = 'HINT';
  return { correct: false, allComplete: false, feedback: state.feedback };
}

export function computeTimelineScore(state: TimelineLogicState): number {
  return (
    state.eraSlots.filter(Boolean).length + state.evidenceSlots.filter(Boolean).length
  );
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const ERA_SLOT_RECTS: readonly Rect[] = [
  { x: 54, y: 120, w: 222, h: 74 },
  { x: 300, y: 120, w: 222, h: 74 },
  { x: 546, y: 120, w: 222, h: 74 },
];

const EVIDENCE_SLOT_RECTS: readonly Rect[] = [
  { x: 54, y: 204, w: 222, h: 76 },
  { x: 300, y: 204, w: 222, h: 76 },
  { x: 546, y: 204, w: 222, h: 76 },
];

const DECK_CARD_RECTS: readonly Rect[] = [
  { x: 36, y: 314, w: 242, h: 86 },
  { x: 289, y: 314, w: 242, h: 86 },
  { x: 542, y: 314, w: 242, h: 86 },
];

function inRect(x: number, y: number, r: Rect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function drawEvidenceIcon(
  ctx: CanvasRenderingContext2D,
  evId: TimelineEraSpec['evidenceId'],
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const prim = getCachedHue01Image(HUE01_ASSETS.artifacts.primitiveArtifactsPlate);
  const jar = getCachedHue01Image(HUE01_ASSETS.artifacts.saHuynhJarBurial);
  const cham = getCachedHue01Image(HUE01_ASSETS.artifacts.chamHeritageAlbumPlate);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.clip();
  ctx.fillStyle = '#faf3e2';
  ctx.fillRect(x, y, w, h);

  if (evId === 'EV_CONG_CU_DA' && prim) {
    const c = PRIMITIVE_ARTIFACT_CROPS.riu_da;
    ctx.drawImage(prim, c.sx * prim.naturalWidth, c.sy * prim.naturalHeight, c.sw * prim.naturalWidth, c.sh * prim.naturalHeight, x, y, w, h);
  } else if (evId === 'EV_MO_CHUM' && jar) {
    ctx.drawImage(jar, x, y, w, h);
  } else if (evId === 'EV_KIEN_TRUC_CHAM' && cham) {
    const c = CHAM_ALBUM_CROPS.thap_phu_dien;
    ctx.drawImage(cham, c.sx * cham.naturalWidth, c.sy * cham.naturalHeight, c.sw * cham.naturalWidth, c.sh * cham.naturalHeight, x, y, w, h);
  }
  ctx.restore();
}

export function createH01M04TimelineMinigame(): MinigameModule {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let callbacks: MinigameRuntimeCallbacks | null = null;
  let userId = '';
  let state = createInitialTimelineState();
  let startedAt = new Date().toISOString();
  let running = false;
  let paused = false;
  let finished = false;
  let rafId = 0;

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
    const score = computeTimelineScore(state);
    return {
      attemptId: `ATT-H01_M04-${Date.now()}`,
      userId,
      gameId: 'H01_M04',
      questId: 'H01_M04',
      stationId: 'HUE-01',
      startedAt,
      finishedAt: now,
      durationSec: Math.max(1, Math.round((Date.parse(now) - Date.parse(startedAt)) / 1000)),
      completedObjectives: score >= 6 ? ['OBJ_H01_M04_PLAY'] : [],
      correctActions: state.correctActions,
      incorrectActions: state.incorrectActions,
      hintsUsed: state.hintsUsed,
      score,
      maximumScore: 6,
      completionStatus: status,
      learningEvidence: {
        sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–27',
        orderedEras: [...state.eraSlots],
        pairedEvidences: [...state.evidenceSlots],
      },
    };
  };

  const syncScore = () => {
    const score = computeTimelineScore(state);
    callbacks?.onScoreChange(score, 6);
    if (score >= 6 && !finished) {
      finished = true;
      running = false;
      callbacks?.onFinish(buildResult('PASSED'));
    }
  };

  const isEraPhaseDone = () => state.eraSlots.every(Boolean);

  const onPointerDown = (e: PointerEvent) => {
    if (!running || paused || finished) return;
    const pos = toCanvasXY(e);

    if (!isEraPhaseDone()) {
      for (let i = 0; i < SHUFFLED_ERA_IDS.length; i++) {
        const eraId = SHUFFLED_ERA_IDS[i];
        if (state.eraSlots.includes(eraId)) continue;
        if (inRect(pos.x, pos.y, DECK_CARD_RECTS[i])) {
          state.selectedEraId = eraId;
          return;
        }
      }
      if (state.selectedEraId) {
        for (let slot = 0; slot < 3; slot++) {
          if (inRect(pos.x, pos.y, ERA_SLOT_RECTS[slot])) {
            placeTimelineEra(state, state.selectedEraId, slot as 0 | 1 | 2);
            syncScore();
            return;
          }
        }
      }
      return;
    }

    // Evidence pairing phase
    for (let i = 0; i < SHUFFLED_EVIDENCE_IDS.length; i++) {
      const evId = SHUFFLED_EVIDENCE_IDS[i];
      if (state.evidenceSlots.includes(evId)) continue;
      if (inRect(pos.x, pos.y, DECK_CARD_RECTS[i])) {
        state.selectedEvidenceId = evId;
        return;
      }
    }
    if (state.selectedEvidenceId) {
      for (let slot = 0; slot < 3; slot++) {
        if (inRect(pos.x, pos.y, EVIDENCE_SLOT_RECTS[slot])) {
          placeTimelineEvidence(state, state.selectedEvidenceId, slot as 0 | 1 | 2);
          syncScore();
          return;
        }
      }
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!running || paused || finished) return;
    if (e.key >= '1' && e.key <= '3') {
      const idx = Number(e.key) - 1;
      if (!isEraPhaseDone()) {
        const id = SHUFFLED_ERA_IDS[idx];
        if (!state.eraSlots.includes(id)) state.selectedEraId = id;
      } else {
        const id = SHUFFLED_EVIDENCE_IDS[idx];
        if (!state.evidenceSlots.includes(id)) state.selectedEvidenceId = id;
      }
    } else {
      const slotMap: Record<string, 0 | 1 | 2> = { q: 0, w: 1, e: 2 };
      const slot = slotMap[e.key.toLowerCase()];
      if (slot === undefined) return;
      if (!isEraPhaseDone() && state.selectedEraId) {
        placeTimelineEra(state, state.selectedEraId, slot);
        syncScore();
      } else if (isEraPhaseDone() && state.selectedEvidenceId) {
        placeTimelineEvidence(state, state.selectedEvidenceId, slot);
        syncScore();
      }
    }
  };

  const renderFrame = () => {
    if (!ctx || !canvas) return;
    const W = canvas.width;
    const H = canvas.height;

    // Warm dark timber research table backdrop
    ctx.fillStyle = '#5c4129';
    ctx.fillRect(0, 0, W, H);

    // Header strip
    ctx.fillStyle = '#2c2016';
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = '#fff5df';
    ctx.font = '800 15px "Be Vietnam Pro", sans-serif';
    ctx.fillText('DÒNG CHẢY KÝ ỨC · Cuộn giấy lịch sử vùng đất Huế cổ (GDĐP 6, tr. 15–27)', 22, 28);
    ctx.fillStyle = '#f5d285';
    ctx.textAlign = 'right';
    ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
    ctx.fillText(`Khôi phục: ${computeTimelineScore(state)}/6`, W - 22, 28);
    ctx.textAlign = 'left';

    // Hand-painted unrolled parchment scroll with vermilion wooden rollers on left/right
    ctx.fillStyle = '#992d1f';
    ctx.beginPath();
    ctx.roundRect(14, 58, 22, 240, 8);
    ctx.roundRect(W - 36, 58, 22, 240, 8);
    ctx.fill();

    const scrollGrad = ctx.createLinearGradient(34, 62, W - 34, 294);
    scrollGrad.addColorStop(0, '#f8eed3');
    scrollGrad.addColorStop(0.5, '#fcf6e4');
    scrollGrad.addColorStop(1, '#f3e5c3');
    ctx.fillStyle = scrollGrad;
    ctx.strokeStyle = '#c59e58';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(34, 62, W - 68, 232, 6);
    ctx.fill();
    ctx.stroke();

    // Cultural continuity ribbon & arrow across scroll (emphasizing overlap/continuity, NOT rigid separation)
    ctx.fillStyle = '#7c3420';
    ctx.font = '800 11px "Be Vietnam Pro", sans-serif';
    ctx.fillText(
      'TRÌNH TỰ TƯƠNG ĐỐI · CÁC LỚP VĂN HÓA TIẾP NỐI & GIAO THOA (KHÔNG GÁN MỘT NIÊN ĐẠI DUY NHẤT)',
      56,
      84,
    );

    ctx.strokeStyle = '#c68d3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, 102);
    ctx.lineTo(758, 102);
    ctx.stroke();

    const slotKeys = ['[Q] Sớm nhất', '[W] Tiếp nối', '[E] Giai đoạn sau'];
    for (let i = 0; i < 3; i++) {
      const er = ERA_SLOT_RECTS[i];
      const evr = EVIDENCE_SLOT_RECTS[i];
      const placedEraId = state.eraSlots[i];
      const placedEvId = state.evidenceSlots[i];
      const eraSpec = placedEraId ? H01_M04_TIMELINE_ERAS.find((x) => x.id === placedEraId) : null;
      const evSpec = placedEvId ? H01_M04_TIMELINE_ERAS.find((x) => x.evidenceId === placedEvId) : null;

      // Timeline medallion dot
      ctx.fillStyle = placedEraId ? '#19664f' : '#c68d3a';
      ctx.beginPath();
      ctx.arc(er.x + er.w * 0.5, 102, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // Era slot box
      ctx.fillStyle = eraSpec ? '#e7f4ee' : '#fffdf6';
      ctx.strokeStyle = eraSpec ? '#19664f' : '#c8a76a';
      ctx.lineWidth = eraSpec ? 2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(er.x, er.y, er.w, er.h, 9);
      ctx.fill();
      ctx.stroke();

      if (eraSpec) {
        ctx.fillStyle = '#185443';
        ctx.font = '900 11.5px "Be Vietnam Pro", sans-serif';
        ctx.fillText(`✓ ${eraSpec.eraTitle}`, er.x + 10, er.y + 20);
        ctx.fillStyle = '#6c4921';
        ctx.font = '700 10px "Be Vietnam Pro", sans-serif';
        wrapCanvasText(ctx, eraSpec.timeExpression, er.x + 10, er.y + 37, er.w - 20, 13);
      } else {
        ctx.fillStyle = '#8b6d43';
        ctx.font = '800 11px "Be Vietnam Pro", sans-serif';
        ctx.fillText(`Mốc ${i + 1} · ${slotKeys[i]}`, er.x + 12, er.y + 30);
        ctx.font = '600 10px "Be Vietnam Pro", sans-serif';
        ctx.fillText('Chạm để đặt thẻ giai đoạn', er.x + 12, er.y + 50);
      }

      // Evidence slot box beneath era slot
      ctx.fillStyle = evSpec ? '#f8efe0' : 'rgba(255, 250, 238, 0.72)';
      ctx.strokeStyle = evSpec ? '#a85129' : '#d2bd92';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(evr.x, evr.y, evr.w, evr.h, 9);
      ctx.fill();
      ctx.stroke();

      if (evSpec) {
        drawEvidenceIcon(ctx, evSpec.evidenceId, evr.x + 8, evr.y + 10, 54, 54);
        ctx.fillStyle = '#7e301d';
        ctx.font = '800 10.5px "Be Vietnam Pro", sans-serif';
        wrapCanvasText(ctx, `✓ ${evSpec.evidenceTitle}`, evr.x + 68, evr.y + 22, evr.w - 76, 13);
      } else {
        ctx.fillStyle = '#927955';
        ctx.font = '700 10.5px "Be Vietnam Pro", sans-serif';
        ctx.fillText(
          isEraPhaseDone() ? `Chạm để ghép minh chứng ${slotKeys[i].slice(0, 3)}` : 'Chờ đặt mốc giai đoạn phía trên',
          evr.x + 12,
          evr.y + 42,
        );
      }
    }

    // Bottom Interactive Deck (Era Cards in Step 1, Evidence Dossiers in Step 2)
    ctx.fillStyle = '#f6e7c6';
    ctx.font = '800 11px "Be Vietnam Pro", sans-serif';
    ctx.fillText(
      isEraPhaseDone()
        ? 'BƯỚC 2 · CHỌN HỒ SƠ MINH CHỨNG (Phím 1–3) RỒI CHẠM Ô DƯỚI MỐC TƯƠNG ỨNG (Phím Q/W/E):'
        : 'BƯỚC 1 · CHỌN THẺ DẤU MỐC (Phím 1–3) RỒI CHẠM VỊ TRÍ TRÊN CUỘN GIẤY (Phím Q/W/E):',
      36,
      307,
    );

    if (!isEraPhaseDone()) {
      SHUFFLED_ERA_IDS.forEach((eraId, i) => {
        const spec = H01_M04_TIMELINE_ERAS.find((x) => x.id === eraId)!;
        const r = DECK_CARD_RECTS[i];
        const placed = state.eraSlots.includes(eraId);
        const sel = state.selectedEraId === eraId;

        ctx!.fillStyle = placed ? 'rgba(218, 232, 222, 0.7)' : '#fffaf0';
        ctx!.strokeStyle = placed ? '#237558' : sel ? '#e06725' : '#c9a66b';
        ctx!.lineWidth = sel ? 3 : 1.5;
        ctx!.beginPath();
        ctx!.roundRect(r.x, r.y, r.w, r.h, 10);
        ctx!.fill();
        ctx!.stroke();

        ctx!.fillStyle = '#1b382f';
        ctx!.font = '900 12px "Be Vietnam Pro", sans-serif';
        ctx!.fillText(`[${i + 1}] ${spec.eraTitle}`, r.x + 10, r.y + 24);
        ctx!.fillStyle = '#6c4d27';
        ctx!.font = '600 10px "Be Vietnam Pro", sans-serif';
        wrapCanvasText(ctx!, spec.timeExpression, r.x + 10, r.y + 44, r.w - 20, 13.5);
      });
    } else {
      SHUFFLED_EVIDENCE_IDS.forEach((evId, i) => {
        const spec = H01_M04_TIMELINE_ERAS.find((x) => x.evidenceId === evId)!;
        const r = DECK_CARD_RECTS[i];
        const placed = state.evidenceSlots.includes(evId);
        const sel = state.selectedEvidenceId === evId;

        ctx!.fillStyle = placed ? 'rgba(218, 232, 222, 0.7)' : '#fffaf0';
        ctx!.strokeStyle = placed ? '#237558' : sel ? '#e06725' : '#c9a66b';
        ctx!.lineWidth = sel ? 3 : 1.5;
        ctx!.beginPath();
        ctx!.roundRect(r.x, r.y, r.w, r.h, 10);
        ctx!.fill();
        ctx!.stroke();

        drawEvidenceIcon(ctx!, evId, r.x + 8, r.y + 12, 60, 60);
        ctx!.fillStyle = '#7e301d';
        ctx!.font = '900 11px "Be Vietnam Pro", sans-serif';
        wrapCanvasText(ctx!, `[${i + 1}] ${spec.evidenceTitle}`, r.x + 74, r.y + 22, r.w - 82, 13.5);
        ctx!.fillStyle = '#475750';
        ctx!.font = '600 9.5px "Be Vietnam Pro", sans-serif';
        wrapCanvasText(ctx!, spec.evidenceSummary, r.x + 74, r.y + 52, r.w - 82, 12);
      });
    }

    // Bottom feedback strip
    ctx.fillStyle =
      state.feedbackKind === 'SUCCESS'
        ? '#e2f3eb'
        : state.feedbackKind === 'HINT'
          ? '#fff1d6'
          : '#f8f0dc';
    ctx.beginPath();
    ctx.roundRect(36, 412, W - 72, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#24362f';
    ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
    ctx.fillText(state.feedback.slice(0, 118), 46, 434);
  };

  const loop = () => {
    if (!running) return;
    if (!paused) renderFrame();
    rafId = requestAnimationFrame(loop);
  };

  return {
    gameId: 'H01_M04',
    gameTitle: 'H01_M04 · Dòng chảy ký ức (Dấu vết thời gian)',
    archetype: 'GAME_TYPE_02_HISTORICAL_TIMELINE',
    stationId: 'HUE-01',
    questId: 'H01_M04',
    learningObjectives: [
      'Sắp xếp 3 dấu mốc lịch sử vùng đất Huế cổ theo trình tự tương đối.',
      'Ghép đúng 3 cụm minh chứng hiện vật và nhận biết sự kế thừa – giao thoa văn hóa.',
    ],
    requiredAssets: [
      HUE01_ASSETS.artifacts.primitiveArtifactsPlate,
      HUE01_ASSETS.artifacts.saHuynhJarBurial,
      HUE01_ASSETS.artifacts.chamHeritageAlbumPlate,
    ],
    instructions:
      'Bước 1: Chọn từng thẻ giai đoạn lịch sử và đặt theo trình tự tương đối lên cuộn giấy cổ. Bước 2: Ghép 3 hồ sơ minh chứng hiện vật vào đúng giai đoạn.',
    difficultyConfig: { level: 'STANDARD', timed: false },
    scoringConfig: { mode: 'OBJECTIVE_COMPLETION', maximumScore: 6, passingScore: 6 },
    completionRules: { requiredObjectives: ['OBJ_H01_M04_PLAY'], allowUnlimitedRetry: true },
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
      state = createInitialTimelineState();
      void Promise.all([
        loadHue01Image(HUE01_ASSETS.artifacts.primitiveArtifactsPlate),
        loadHue01Image(HUE01_ASSETS.artifacts.saHuynhJarBurial),
        loadHue01Image(HUE01_ASSETS.artifacts.chamHeritageAlbumPlate),
      ]);
      el.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('keydown', onKeyDown);
      renderFrame();
    },
    async preload() {
      await Promise.all([
        loadHue01Image(HUE01_ASSETS.artifacts.primitiveArtifactsPlate),
        loadHue01Image(HUE01_ASSETS.artifacts.saHuynhJarBurial),
        loadHue01Image(HUE01_ASSETS.artifacts.chamHeritageAlbumPlate),
      ]);
    },
    start() {
      startedAt = new Date().toISOString();
      running = true;
      paused = false;
      finished = false;
      callbacks?.onScoreChange(computeTimelineScore(state), 6);
      rafId = requestAnimationFrame(loop);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    restart() {
      state = createInitialTimelineState();
      startedAt = new Date().toISOString();
      running = true;
      paused = false;
      finished = false;
      callbacks?.onScoreChange(0, 6);
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    },
    finish() {
      running = false;
      return buildResult(computeTimelineScore(state) >= 6 ? 'PASSED' : 'NEEDS_RETRY');
    },
    destroy() {
      running = false;
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      if (canvas) canvas.removeEventListener('pointerdown', onPointerDown);
      if (typeof window !== 'undefined') {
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
