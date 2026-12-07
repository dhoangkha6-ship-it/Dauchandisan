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
import {
  H01_M02_ARTIFACTS,
  H01_M02_TRAYS,
  type ArchaeologicalCultureGroup,
  type ClassificationArtifactSpec,
} from '../../station.content';

/**
 * Phase 10 §16: Mission H01_M02 — PHÂN LOẠI HIỆN VẬT ("Phòng giám định bí ẩn").
 *
 * Illustrated archaeological examination lab:
 * - Warm wooden research desk with inspection lamp, magnifier zoom toggle, verified provenance
 *   dossier card, and 3 illustrated museum archive trays (Nguyên thủy / Sa Huỳnh / Chăm-pa).
 * - Supports both Drag-and-Drop onto trays AND Click/Keyboard selection (`1..6` select artifact,
 *   `Q/W/E` assign to tray, `M` toggle magnifier) so touch, mouse, and keyboard all work smoothly.
 * - Teaches provenance-based classification (e.g. stone Bệ thờ Vân Trạch Hòa belongs to Chăm-pa,
 *   NOT primitive stone age!).
 */

export interface ClassificationLogicState {
  placed: Record<string, ArchaeologicalCultureGroup>;
  selectedArtifactId: string | null;
  magnifierActive: boolean;
  correctActions: number;
  incorrectActions: number;
  hintsUsed: number;
  feedback: string;
  feedbackKind: 'NEUTRAL' | 'SUCCESS' | 'EXPLAIN';
}

export function createInitialClassificationState(): ClassificationLogicState {
  return {
    placed: {},
    selectedArtifactId: H01_M02_ARTIFACTS[0].id,
    magnifierActive: false,
    correctActions: 0,
    incorrectActions: 0,
    hintsUsed: 0,
    feedback:
      'Chọn hoặc kéo từng hiện vật vào một trong 3 khay lưu trữ. Đừng quên đọc thẻ xuất xứ & bật Kính lúp!',
    feedbackKind: 'NEUTRAL',
  };
}

export function attemptArtifactClassification(
  state: ClassificationLogicState,
  artifactId: string,
  targetGroup: ArchaeologicalCultureGroup,
): { correct: boolean; allClassified: boolean; feedback: string } {
  const item = H01_M02_ARTIFACTS.find((a) => a.id === artifactId);
  if (!item) return { correct: false, allClassified: false, feedback: 'Không tìm thấy hiện vật.' };
  if (state.placed[artifactId]) {
    return {
      correct: true,
      allClassified: Object.keys(state.placed).length === H01_M02_ARTIFACTS.length,
      feedback: `"${item.name}" đã được xếp đúng vào khay lưu trữ.`,
    };
  }

  if (item.correctGroup === targetGroup) {
    state.placed[artifactId] = targetGroup;
    state.correctActions += 1;
    state.feedback = `Chính xác! ${item.explanation}`;
    state.feedbackKind = 'SUCCESS';
    const nextUnplaced = H01_M02_ARTIFACTS.find((a) => !state.placed[a.id]);
    state.selectedArtifactId = nextUnplaced ? nextUnplaced.id : null;
    return {
      correct: true,
      allClassified: Object.keys(state.placed).length === H01_M02_ARTIFACTS.length,
      feedback: state.feedback,
    };
  }

  state.incorrectActions += 1;
  state.feedback = `Chưa đúng khay cho "${item.name}"! Hãy kiểm tra lại xuất xứ: "${item.provenance}" — không chỉ dựa vào chất liệu đá, sắt hay gạch.`;
  state.feedbackKind = 'EXPLAIN';
  return { correct: false, allClassified: false, feedback: state.feedback };
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const TRAY_RECTS: ReadonlyArray<Rect & { groupId: ArchaeologicalCultureGroup }> = [
  { x: 24, y: 274, w: 246, h: 132, groupId: 'NGUYEN_THUY' },
  { x: 287, y: 274, w: 246, h: 132, groupId: 'SA_HUYNH' },
  { x: 550, y: 274, w: 246, h: 132, groupId: 'CHAM_PA' },
];

const MAGNIFIER_BTN_RECT: Rect = { x: 642, y: 74, w: 148, h: 32 };

function getArtifactCardRect(index: number): Rect {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return {
    x: 24 + col * 142,
    y: 66 + row * 94,
    w: 132,
    h: 84,
  };
}

function inRect(x: number, y: number, r: Rect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function drawClassificationThumb(
  ctx: CanvasRenderingContext2D,
  kind: ClassificationArtifactSpec['visualKind'],
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const prim = getCachedHue01Image(HUE01_ASSETS.artifacts.primitiveArtifactsPlate);
  const jar = getCachedHue01Image(HUE01_ASSETS.artifacts.saHuynhJarBurial);
  const cham = getCachedHue01Image(HUE01_ASSETS.artifacts.chamHeritageAlbumPlate);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.clip();
  ctx.fillStyle = '#f8f2e2';
  ctx.fillRect(x, y, w, h);

  if ((kind === 'riu_da' || kind === 'bon_da') && prim) {
    const crop = PRIMITIVE_ARTIFACT_CROPS[kind];
    ctx.drawImage(
      prim,
      crop.sx * prim.naturalWidth,
      crop.sy * prim.naturalHeight,
      crop.sw * prim.naturalWidth,
      crop.sh * prim.naturalHeight,
      x,
      y,
      w,
      h,
    );
  } else if (kind === 'mo_chum' && jar) {
    ctx.drawImage(jar, x, y, w, h);
  } else if (kind === 'be_tho' && cham) {
    const crop = CHAM_ALBUM_CROPS.be_tho_van_trach_hoa;
    ctx.drawImage(
      cham,
      crop.sx * cham.naturalWidth,
      crop.sy * cham.naturalHeight,
      crop.sw * cham.naturalWidth,
      crop.sh * cham.naturalHeight,
      x,
      y,
      w,
      h,
    );
  } else if (kind === 'luoi_liem_sat') {
    // Hand-painted iron sickle silhouette on cream parchment
    ctx.strokeStyle = '#4c4640';
    ctx.lineWidth = Math.max(4, w * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x + w * 0.52, y + h * 0.56, Math.min(w, h) * 0.34, Math.PI * 1.05, Math.PI * 2.1);
    ctx.stroke();
    ctx.strokeStyle = '#8b5e36';
    ctx.lineWidth = Math.max(4, w * 0.09);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.25, y + h * 0.72);
    ctx.lineTo(x + w * 0.42, y + h * 0.86);
    ctx.stroke();
  } else if (kind === 'gach_makara') {
    // Hand-painted terracotta Makara carved architectural brick relief
    ctx.fillStyle = '#b44d31';
    ctx.fillRect(x + w * 0.14, y + h * 0.18, w * 0.72, h * 0.64);
    ctx.strokeStyle = '#6f2715';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + w * 0.14, y + h * 0.18, w * 0.72, h * 0.64);
    // Stylized Makara spiral crest
    ctx.strokeStyle = '#f3cc97';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x + w * 0.48, y + h * 0.48, Math.min(w, h) * 0.19, 0.2, Math.PI * 1.7);
    ctx.stroke();
    ctx.fillStyle = '#f5d7a8';
    ctx.beginPath();
    ctx.arc(x + w * 0.55, y + h * 0.44, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function createH01M02ClassificationMinigame(): MinigameModule {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let callbacks: MinigameRuntimeCallbacks | null = null;
  let userId = '';
  let state = createInitialClassificationState();
  let startedAt = new Date().toISOString();
  let running = false;
  let paused = false;
  let finished = false;
  let rafId = 0;

  let draggingId: string | null = null;
  let dragPos = { x: 0, y: 0 };

  const getScore = () => Object.keys(state.placed).length;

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
    const score = getScore();
    return {
      attemptId: `ATT-H01_M02-${Date.now()}`,
      userId,
      gameId: 'H01_M02',
      questId: 'H01_M02',
      stationId: 'HUE-01',
      startedAt,
      finishedAt: now,
      durationSec: Math.max(1, Math.round((Date.parse(now) - Date.parse(startedAt)) / 1000)),
      completedObjectives: score >= 6 ? ['OBJ_H01_M02_PLAY'] : [],
      correctActions: state.correctActions,
      incorrectActions: state.incorrectActions,
      hintsUsed: state.hintsUsed,
      score,
      maximumScore: 6,
      completionStatus: status,
      learningEvidence: {
        sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–21 và 24–26',
        placedMapping: { ...state.placed },
      },
    };
  };

  const checkFinish = () => {
    const score = getScore();
    callbacks?.onScoreChange(score, 6);
    if (score >= 6 && !finished) {
      finished = true;
      running = false;
      callbacks?.onFinish(buildResult('PASSED'));
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!running || paused || finished) return;
    const pos = toCanvasXY(e);

    if (inRect(pos.x, pos.y, MAGNIFIER_BTN_RECT)) {
      state.magnifierActive = !state.magnifierActive;
      return;
    }

    // Check artifact cards
    for (let i = 0; i < H01_M02_ARTIFACTS.length; i++) {
      const art = H01_M02_ARTIFACTS[i];
      if (state.placed[art.id]) continue;
      if (inRect(pos.x, pos.y, getArtifactCardRect(i))) {
        state.selectedArtifactId = art.id;
        draggingId = art.id;
        dragPos = pos;
        return;
      }
    }

    // Click-to-place into tray using currently selected artifact
    if (state.selectedArtifactId) {
      for (const tray of TRAY_RECTS) {
        if (inRect(pos.x, pos.y, tray)) {
          attemptArtifactClassification(state, state.selectedArtifactId, tray.groupId);
          checkFinish();
          return;
        }
      }
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!draggingId) return;
    dragPos = toCanvasXY(e);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!draggingId) return;
    const pos = toCanvasXY(e);
    const id = draggingId;
    draggingId = null;
    for (const tray of TRAY_RECTS) {
      if (inRect(pos.x, pos.y, tray)) {
        attemptArtifactClassification(state, id, tray.groupId);
        checkFinish();
        return;
      }
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!running || paused || finished) return;
    if (e.key >= '1' && e.key <= '6') {
      const art = H01_M02_ARTIFACTS[Number(e.key) - 1];
      if (art && !state.placed[art.id]) state.selectedArtifactId = art.id;
    } else if (e.key.toLowerCase() === 'm') {
      state.magnifierActive = !state.magnifierActive;
    } else if (state.selectedArtifactId) {
      const map: Record<string, ArchaeologicalCultureGroup> = {
        q: 'NGUYEN_THUY',
        w: 'SA_HUYNH',
        e: 'CHAM_PA',
      };
      const grp = map[e.key.toLowerCase()];
      if (grp) {
        attemptArtifactClassification(state, state.selectedArtifactId, grp);
        checkFinish();
      }
    }
  };

  const renderFrame = () => {
    if (!ctx || !canvas) return;
    const W = canvas.width;
    const H = canvas.height;

    // Warm wood-paneled archaeological inspection lab desk
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#efe1c4');
    bg.addColorStop(1, '#d9bf93');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Top bar
    ctx.fillStyle = '#3b2b1d';
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = '#fff5df';
    ctx.font = '800 15px "Be Vietnam Pro", sans-serif';
    ctx.fillText('PHÒNG GIÁM ĐỊNH BÍ ẨN · Phân loại 6 hiện vật theo xuất xứ & ngữ cảnh', 22, 28);
    ctx.fillStyle = '#f5d285';
    ctx.textAlign = 'right';
    ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
    ctx.fillText(`Đã phân loại: ${getScore()}/6`, W - 22, 28);
    ctx.textAlign = 'left';

    // 6 Artifact Cards on the Left Workbench
    H01_M02_ARTIFACTS.forEach((art, i) => {
      const r = getArtifactCardRect(i);
      const isPlaced = Boolean(state.placed[art.id]);
      const isSel = state.selectedArtifactId === art.id;

      ctx!.fillStyle = isPlaced ? 'rgba(225, 236, 226, 0.7)' : '#fffaf0';
      ctx!.strokeStyle = isPlaced ? '#2d7a5e' : isSel ? '#c95a22' : '#c6ae82';
      ctx!.lineWidth = isSel ? 2.8 : 1.4;
      ctx!.beginPath();
      ctx!.roundRect(r.x, r.y, r.w, r.h, 10);
      ctx!.fill();
      ctx!.stroke();

      drawClassificationThumb(ctx!, art.visualKind, r.x + 8, r.y + 8, 52, 52);

      ctx!.fillStyle = isPlaced ? '#1e644b' : '#26201a';
      ctx!.font = '800 10.5px "Be Vietnam Pro", sans-serif';
      wrapText(ctx!, art.name, r.x + 66, r.y + 22, r.w - 72, 13);
      ctx!.fillStyle = '#75624c';
      ctx!.font = '700 9.5px "Be Vietnam Pro", sans-serif';
      ctx!.fillText(isPlaced ? '✓ Đã xếp khay' : `Phím [${i + 1}]`, r.x + 8, r.y + 74);
    });

    // Right Dossier & Magnifier Inspection Card
    ctx.fillStyle = '#fcf6e7';
    ctx.strokeStyle = '#c49d5a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(458, 62, 340, 192, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7e3322';
    ctx.font = '800 11.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText('HỒ SƠ XUẤT XỨ HIỆN VẬT', 472, 85);

    // Magnifier button
    ctx.fillStyle = state.magnifierActive ? '#18594b' : '#d6a549';
    ctx.beginPath();
    ctx.roundRect(
      MAGNIFIER_BTN_RECT.x,
      MAGNIFIER_BTN_RECT.y - 6,
      MAGNIFIER_BTN_RECT.w,
      MAGNIFIER_BTN_RECT.h,
      8,
    );
    ctx.fill();
    ctx.fillStyle = state.magnifierActive ? '#fff8ea' : '#2a2015';
    ctx.font = '800 11px "Be Vietnam Pro", sans-serif';
    ctx.fillText(
      state.magnifierActive ? 'Đang bật Kính lúp [M]' : 'Soi Kính lúp [M]',
      MAGNIFIER_BTN_RECT.x + 12,
      MAGNIFIER_BTN_RECT.y + 14,
    );

    const selected = H01_M02_ARTIFACTS.find((a) => a.id === state.selectedArtifactId);
    if (selected) {
      const thumbSize = state.magnifierActive ? 92 : 68;
      drawClassificationThumb(ctx, selected.visualKind, 472, 108, thumbSize, thumbSize);
      if (state.magnifierActive) {
        ctx.strokeStyle = '#c88c28';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(472 + thumbSize * 0.5, 108 + thumbSize * 0.5, thumbSize * 0.48, 0, Math.PI * 2);
        ctx.stroke();
      }
      const textX = 472 + thumbSize + 12;
      const textW = 316 - thumbSize - 14;
      ctx.fillStyle = '#18342c';
      ctx.font = '900 13.5px "Be Vietnam Pro", sans-serif';
      wrapText(ctx, selected.name, textX, 122, textW, 16);
      ctx.fillStyle = '#8b3520';
      ctx.font = '800 10.5px "Be Vietnam Pro", sans-serif';
      wrapText(ctx, `Xuất xứ: ${selected.provenance}`, textX, 152, textW, 14);
      ctx.fillStyle = '#3f4e48';
      ctx.font = '600 10.5px "Be Vietnam Pro", sans-serif';
      wrapText(ctx, selected.observationDetails, textX, 186, textW, 13.5);
    }

    // 3 Illustrated Museum Display Trays
    const trayKeys = ['[Q]', '[W]', '[E]'];
    TRAY_RECTS.forEach((tr, idx) => {
      const spec = H01_M02_TRAYS[idx];
      const itemsInTray = H01_M02_ARTIFACTS.filter((a) => state.placed[a.id] === spec.groupId);

      // Wooden museum case border
      ctx!.fillStyle = '#734b2b';
      ctx!.beginPath();
      ctx!.roundRect(tr.x - 4, tr.y - 4, tr.w + 8, tr.h + 8, 13);
      ctx!.fill();

      // Velvet/linen tray bed
      ctx!.fillStyle = spec.bgTint;
      ctx!.strokeStyle = spec.accentColor;
      ctx!.lineWidth = 2;
      ctx!.beginPath();
      ctx!.roundRect(tr.x, tr.y, tr.w, tr.h, 10);
      ctx!.fill();
      ctx!.stroke();

      // Header plate
      ctx!.fillStyle = spec.accentColor;
      ctx!.beginPath();
      ctx!.roundRect(tr.x + 8, tr.y + 8, tr.w - 16, 26, 7);
      ctx!.fill();
      ctx!.fillStyle = '#fff9ee';
      ctx!.font = '800 11.5px "Be Vietnam Pro", sans-serif';
      ctx!.fillText(`${trayKeys[idx]} ${spec.title}`, tr.x + 15, tr.y + 25);

      ctx!.fillStyle = '#4c4235';
      ctx!.font = '600 10px "Be Vietnam Pro", sans-serif';
      ctx!.fillText(spec.subtitle, tr.x + 12, tr.y + 49);

      // Placed miniature artifacts resting inside tray
      itemsInTray.forEach((it, pIdx) => {
        const px = tr.x + 12 + pIdx * 114;
        const py = tr.y + 60;
        drawClassificationThumb(ctx!, it.visualKind, px, py, 44, 44);
        ctx!.fillStyle = '#1b473a';
        ctx!.font = '800 9.5px "Be Vietnam Pro", sans-serif';
        wrapText(ctx!, `✓ ${it.name}`, px + 48, py + 15, 62, 12);
      });

      if (itemsInTray.length === 0) {
        ctx!.fillStyle = 'rgba(90, 74, 54, 0.55)';
        ctx!.font = '600 10.5px "Be Vietnam Pro", sans-serif';
        ctx!.fillText('Thả hoặc chạm khay để xếp hiện vật', tr.x + 16, tr.y + 92);
      }
    });

    // Bottom constructive feedback strip
    ctx.fillStyle =
      state.feedbackKind === 'SUCCESS'
        ? '#e2f3eb'
        : state.feedbackKind === 'EXPLAIN'
          ? '#fff1d6'
          : '#f8f0dc';
    ctx.strokeStyle = '#c9ae79';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(24, 416, 772, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#24362f';
    ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
    ctx.fillText(state.feedback.slice(0, 118), 36, 437);

    // Active dragged artifact ghost
    if (draggingId) {
      const dragged = H01_M02_ARTIFACTS.find((a) => a.id === draggingId);
      if (dragged) {
        ctx.save();
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = '#fff9ec';
        ctx.strokeStyle = '#c85a24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(dragPos.x - 56, dragPos.y - 34, 112, 68, 10);
        ctx.fill();
        ctx.stroke();
        drawClassificationThumb(ctx, dragged.visualKind, dragPos.x - 48, dragPos.y - 26, 48, 48);
        ctx.fillStyle = '#241c15';
        ctx.font = '800 10px "Be Vietnam Pro", sans-serif';
        wrapText(ctx, dragged.name, dragPos.x + 5, dragPos.y - 10, 48, 12);
        ctx.restore();
      }
    }
  };

  const loop = () => {
    if (!running) return;
    if (!paused) renderFrame();
    rafId = requestAnimationFrame(loop);
  };

  return {
    gameId: 'H01_M02',
    gameTitle: 'H01_M02 · Phòng giám định bí ẩn (Phân loại hiện vật)',
    archetype: 'GAME_TYPE_09_CLASSIFICATION_CHALLENGE',
    stationId: 'HUE-01',
    questId: 'H01_M02',
    learningObjectives: [
      'Phân biệt dấu tích thời nguyên thủy, văn hóa Sa Huỳnh và văn hóa Chăm-pa tại Huế.',
      'Biết sử dụng xuất xứ và ngữ cảnh khảo cổ để phân loại thay vì chỉ nhìn vào chất liệu.',
    ],
    requiredAssets: [
      HUE01_ASSETS.artifacts.primitiveArtifactsPlate,
      HUE01_ASSETS.artifacts.saHuynhJarBurial,
      HUE01_ASSETS.artifacts.chamHeritageAlbumPlate,
    ],
    instructions:
      'Chọn hiện vật, đọc thẻ xuất xứ (có thể bật Kính lúp [M]), sau đó kéo thả hoặc chạm vào đúng khay trưng bày (hoặc dùng phím Q/W/E).',
    difficultyConfig: { level: 'STANDARD', timed: false },
    scoringConfig: { mode: 'OBJECTIVE_COMPLETION', maximumScore: 6, passingScore: 6 },
    completionRules: { requiredObjectives: ['OBJ_H01_M02_PLAY'], allowUnlimitedRetry: true },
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
      state = createInitialClassificationState();
      void Promise.all([
        loadHue01Image(HUE01_ASSETS.artifacts.primitiveArtifactsPlate),
        loadHue01Image(HUE01_ASSETS.artifacts.saHuynhJarBurial),
        loadHue01Image(HUE01_ASSETS.artifacts.chamHeritageAlbumPlate),
      ]);
      el.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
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
      callbacks?.onScoreChange(getScore(), 6);
      rafId = requestAnimationFrame(loop);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    restart() {
      state = createInitialClassificationState();
      draggingId = null;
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
      return buildResult(getScore() >= 6 ? 'PASSED' : 'NEEDS_RETRY');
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

function wrapText(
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
