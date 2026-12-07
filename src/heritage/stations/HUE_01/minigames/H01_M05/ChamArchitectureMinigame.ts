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
} from '../../station.assets';
import { H01_M05_CHAM_SITES, type ChamSiteSpec } from '../../station.content';

/**
 * Phase 10 §19: Mission H01_M05 — GIẢI MÃ KIẾN TRÚC CHĂM ("Những bí mật trên viên gạch cổ").
 *
 * Interactive 4-Hotspot Observatory & Documentary Album with real magnifying glass zoom:
 * - Clearly distinguishes `Tháp Phú Diên` (main representative scene) from `Tháp đôi Liễu Cốc`,
 *   `Thành Lồi`, and `Bệ thờ Vân Trạch Hòa` (presented via documentary album — NEVER placed
 *   physically next to each other!).
 * - Students inspect all 4 hotspots with the interactive optical magnifier lens (mouse/touch
 *   hover over the documentary plate + keyboard `1..4` to open hotspots, `A/B/C/D` to match
 *   each site's verified architectural/cultural characteristic).
 */

export interface ChamArchitectureLogicState {
  activeSiteId: ChamSiteSpec['id'];
  inspectedSiteIds: ChamSiteSpec['id'][];
  matchedSiteFeatures: Partial<Record<ChamSiteSpec['id'], string>>;
  magnifierZoomOn: boolean;
  correctActions: number;
  incorrectActions: number;
  hintsUsed: number;
  feedback: string;
  feedbackKind: 'NEUTRAL' | 'SUCCESS' | 'HINT';
}

const FEATURE_CHOICES: readonly { featureId: string; label: string }[] = [
  { featureId: 'feat_thanh_loi', label: '[A] Dấu tích công trình quân sự cổ' },
  { featureId: 'feat_phu_dien', label: '[B] Kiến trúc gạch, mặt bằng hình chữ nhật' },
  {
    featureId: 'feat_van_trach_hoa',
    label: '[C] Hiện vật bằng đá với họa tiết liên quan Hin-đu giáo',
  },
  { featureId: 'feat_lieu_coc', label: '[D] Hai tháp gạch nằm gần nhau' },
];

export function createInitialChamArchState(): ChamArchitectureLogicState {
  return {
    activeSiteId: 'thap_phu_dien',
    inspectedSiteIds: ['thap_phu_dien'],
    matchedSiteFeatures: {},
    magnifierZoomOn: true,
    correctActions: 0,
    incorrectActions: 0,
    hintsUsed: 0,
    feedback:
      'Mở đủ 4 hotspot tư liệu bên trái (rê kính lúp lên ảnh để phóng đại chi tiết) và ghép đúng đặc điểm tiêu biểu bên phải.',
    feedbackKind: 'NEUTRAL',
  };
}

export function inspectChamHotspot(
  state: ChamArchitectureLogicState,
  siteId: ChamSiteSpec['id'],
): ChamSiteSpec {
  const site = H01_M05_CHAM_SITES.find((s) => s.id === siteId) ?? H01_M05_CHAM_SITES[0];
  state.activeSiteId = site.id;
  if (!state.inspectedSiteIds.includes(site.id)) {
    state.inspectedSiteIds.push(site.id);
    state.correctActions += 1;
  }
  state.feedback = `${site.title} (${site.presentationMode}): ${site.magnifierHighlight}`;
  state.feedbackKind = 'NEUTRAL';
  return site;
}

export function matchChamSiteFeature(
  state: ChamArchitectureLogicState,
  siteId: ChamSiteSpec['id'],
  featureId: string,
): { correct: boolean; allDone: boolean; feedback: string } {
  const site = H01_M05_CHAM_SITES.find((s) => s.id === siteId);
  if (!site) return { correct: false, allDone: false, feedback: 'Di tích không hợp lệ.' };

  if (!state.inspectedSiteIds.includes(siteId)) {
    state.inspectedSiteIds.push(siteId);
  }

  if (state.matchedSiteFeatures[siteId]) {
    return {
      correct: true,
      allDone: isChamArchCompleted(state),
      feedback: `Đặc điểm của ${site.title} đã được xác nhận.`,
    };
  }

  if (site.correctFeatureId === featureId) {
    state.matchedSiteFeatures[siteId] = featureId;
    state.correctActions += 1;
    const allDone = isChamArchCompleted(state);
    if (!allDone) {
      const nextSite = H01_M05_CHAM_SITES.find((s) => !state.matchedSiteFeatures[s.id]);
      if (nextSite) {
        state.activeSiteId = nextSite.id;
        if (!state.inspectedSiteIds.includes(nextSite.id)) {
          state.inspectedSiteIds.push(nextSite.id);
        }
      }
    }
    state.feedback = allDone
      ? 'Xuất sắc! Em đã khám phá đủ 4 hồ sơ dấu tích văn hóa Chăm-pa tại Huế và giải mã đúng toàn bộ đặc điểm!'
      : `Chính xác! ${site.title}: "${site.featureText}" (${site.sourceReference}).`;
    state.feedbackKind = 'SUCCESS';
    return { correct: true, allDone, feedback: state.feedback };
  }

  state.incorrectActions += 1;
  state.feedback = `Chưa khớp với "${site.title}"! Hãy dùng kính lúp quan sát kỹ tư liệu: ${site.magnifierHighlight}`;
  state.feedbackKind = 'HINT';
  return { correct: false, allDone: false, feedback: state.feedback };
}

export function computeChamArchScore(state: ChamArchitectureLogicState): number {
  const inspected = state.inspectedSiteIds.length;
  const matched = Object.keys(state.matchedSiteFeatures).length;
  return inspected + matched; // max 8 (4 hotspots + 4 matches)
}

export function isChamArchCompleted(state: ChamArchitectureLogicState): boolean {
  return (
    state.inspectedSiteIds.length === 4 &&
    Object.keys(state.matchedSiteFeatures).length === 4
  );
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const HOTSPOT_TAB_RECTS: readonly (Rect & { siteId: ChamSiteSpec['id'] })[] = [
  { x: 22, y: 62, w: 184, h: 42, siteId: 'thap_phu_dien' },
  { x: 214, y: 62, w: 184, h: 42, siteId: 'thap_doi_lieu_coc' },
  { x: 406, y: 62, w: 184, h: 42, siteId: 'thanh_loi' },
  { x: 598, y: 62, w: 198, h: 42, siteId: 'be_tho_van_trach_hoa' },
];

const VIEWPORT_PLATE_RECT: Rect = { x: 24, y: 118, w: 392, h: 266 };
const MAGNIFIER_TOGGLE_RECT: Rect = { x: 268, y: 348, w: 140, h: 28 };

function getFeatureBtnRect(idx: number): Rect {
  return { x: 434, y: 214 + idx * 42, w: 362, h: 35 };
}

function inRect(x: number, y: number, r: Rect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function createH01M05ChamArchitectureMinigame(): MinigameModule {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let callbacks: MinigameRuntimeCallbacks | null = null;
  let userId = '';
  let state = createInitialChamArchState();
  let startedAt = new Date().toISOString();
  let running = false;
  let paused = false;
  let finished = false;
  let rafId = 0;
  let lensPos = { x: 220, y: 245 };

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
    const score = computeChamArchScore(state);
    return {
      attemptId: `ATT-H01_M05-${Date.now()}`,
      userId,
      gameId: 'H01_M05',
      questId: 'H01_M05',
      stationId: 'HUE-01',
      startedAt,
      finishedAt: now,
      durationSec: Math.max(1, Math.round((Date.parse(now) - Date.parse(startedAt)) / 1000)),
      completedObjectives: isChamArchCompleted(state) ? ['OBJ_H01_M05_PLAY'] : [],
      correctActions: state.correctActions,
      incorrectActions: state.incorrectActions,
      hintsUsed: state.hintsUsed,
      score,
      maximumScore: 8,
      completionStatus: status,
      learningEvidence: {
        sourceReference: 'Tài liệu GDĐP lớp 6, trang 23–27',
        inspectedSites: [...state.inspectedSiteIds],
        matchedFeatures: { ...state.matchedSiteFeatures },
      },
    };
  };

  const syncProgress = () => {
    const score = computeChamArchScore(state);
    callbacks?.onScoreChange(score, 8);
    if (isChamArchCompleted(state) && !finished) {
      finished = true;
      running = false;
      callbacks?.onFinish(buildResult('PASSED'));
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!running || paused || finished) return;
    const pos = toCanvasXY(e);

    if (inRect(pos.x, pos.y, MAGNIFIER_TOGGLE_RECT)) {
      state.magnifierZoomOn = !state.magnifierZoomOn;
      return;
    }

    for (const tab of HOTSPOT_TAB_RECTS) {
      if (inRect(pos.x, pos.y, tab)) {
        inspectChamHotspot(state, tab.siteId);
        syncProgress();
        return;
      }
    }

    for (let i = 0; i < FEATURE_CHOICES.length; i++) {
      if (inRect(pos.x, pos.y, getFeatureBtnRect(i))) {
        matchChamSiteFeature(state, state.activeSiteId, FEATURE_CHOICES[i].featureId);
        syncProgress();
        return;
      }
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!running || paused || finished) return;
    const pos = toCanvasXY(e);
    if (inRect(pos.x, pos.y, VIEWPORT_PLATE_RECT)) {
      lensPos = pos;
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!running || paused || finished) return;
    if (e.key >= '1' && e.key <= '4') {
      const idx = Number(e.key) - 1;
      inspectChamHotspot(state, H01_M05_CHAM_SITES[idx].id);
      syncProgress();
    } else if (e.key.toLowerCase() === 'm') {
      state.magnifierZoomOn = !state.magnifierZoomOn;
    } else {
      const map: Record<string, string> = {
        a: FEATURE_CHOICES[0].featureId,
        b: FEATURE_CHOICES[1].featureId,
        c: FEATURE_CHOICES[2].featureId,
        d: FEATURE_CHOICES[3].featureId,
      };
      const fId = map[e.key.toLowerCase()];
      if (fId) {
        matchChamSiteFeature(state, state.activeSiteId, fId);
        syncProgress();
      }
    }
  };

  const renderFrame = () => {
    if (!ctx || !canvas) return;
    const W = canvas.width;
    const H = canvas.height;

    // Warm brick-terracotta & cream museum gallery backdrop
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f4e6cb');
    bg.addColorStop(1, '#e4cba1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Header
    ctx.fillStyle = '#7b2c20';
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = '#fff6e2';
    ctx.font = '800 15px "Be Vietnam Pro", sans-serif';
    ctx.fillText('NHỮNG BÍ MẬT TRÊN VIÊN GẠCH CỔ · Kiến trúc & Album Chăm-pa (GDĐP 6, tr. 23–27)', 20, 28);
    ctx.fillStyle = '#f8d78b';
    ctx.textAlign = 'right';
    ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
    ctx.fillText(`Giải mã: ${computeChamArchScore(state)}/8`, W - 20, 28);
    ctx.textAlign = 'left';

    // 4 Hotspot Selector Tabs across top
    HOTSPOT_TAB_RECTS.forEach((tab, idx) => {
      const site = H01_M05_CHAM_SITES[idx];
      const isAct = state.activeSiteId === site.id;
      const isMatched = Boolean(state.matchedSiteFeatures[site.id]);
      const isInspected = state.inspectedSiteIds.includes(site.id);

      ctx!.fillStyle = isMatched ? '#19664f' : isAct ? '#9c3626' : '#fffaf0';
      ctx!.strokeStyle = isMatched ? '#124e3b' : isAct ? '#e2b554' : '#c6a56c';
      ctx!.lineWidth = isAct ? 2.6 : 1.4;
      ctx!.beginPath();
      ctx!.roundRect(tab.x, tab.y, tab.w, tab.h, 9);
      ctx!.fill();
      ctx!.stroke();

      ctx!.fillStyle = isMatched || isAct ? '#fff9ec' : '#2d241b';
      ctx!.font = '800 11px "Be Vietnam Pro", sans-serif';
      const prefix = isMatched ? '✓ ' : isInspected ? '● ' : `[${idx + 1}] `;
      ctx!.fillText(`${prefix}${site.title}`, tab.x + 10, tab.y + 18);
      ctx!.font = '600 9.5px "Be Vietnam Pro", sans-serif';
      ctx!.fillStyle = isMatched || isAct ? '#f7e5c1' : '#6c5a44';
      ctx!.fillText(
        idx === 0 ? 'Địa điểm đại diện chính' : 'Album tư liệu (nơi khác)',
        tab.x + 10,
        tab.y + 33,
      );
    });

    const activeSite = H01_M05_CHAM_SITES.find((s) => s.id === state.activeSiteId)!;
    const crop = CHAM_ALBUM_CROPS[activeSite.id];
    const plate = getCachedHue01Image(HUE01_ASSETS.artifacts.chamHeritageAlbumPlate);

    // Left Documentary Inspection Viewport with Optical Magnifier Lens
    ctx.fillStyle = '#5e3c24';
    ctx.beginPath();
    ctx.roundRect(
      VIEWPORT_PLATE_RECT.x - 4,
      VIEWPORT_PLATE_RECT.y - 4,
      VIEWPORT_PLATE_RECT.w + 8,
      VIEWPORT_PLATE_RECT.h + 8,
      14,
    );
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(
      VIEWPORT_PLATE_RECT.x,
      VIEWPORT_PLATE_RECT.y,
      VIEWPORT_PLATE_RECT.w,
      VIEWPORT_PLATE_RECT.h,
      10,
    );
    ctx.clip();

    if (plate) {
      const srcX = crop.sx * plate.naturalWidth;
      const srcY = crop.sy * plate.naturalHeight;
      const srcW = crop.sw * plate.naturalWidth;
      const srcH = crop.sh * plate.naturalHeight;
      ctx.drawImage(
        plate,
        srcX,
        srcY,
        srcW,
        srcH,
        VIEWPORT_PLATE_RECT.x,
        VIEWPORT_PLATE_RECT.y,
        VIEWPORT_PLATE_RECT.w,
        VIEWPORT_PLATE_RECT.h,
      );

      // Real optical magnifying glass zoom lens over the active vignette
      if (state.magnifierZoomOn) {
        const lx = Math.max(
          VIEWPORT_PLATE_RECT.x + 48,
          Math.min(VIEWPORT_PLATE_RECT.x + VIEWPORT_PLATE_RECT.w - 48, lensPos.x),
        );
        const ly = Math.max(
          VIEWPORT_PLATE_RECT.y + 48,
          Math.min(VIEWPORT_PLATE_RECT.y + VIEWPORT_PLATE_RECT.h - 48, lensPos.y),
        );
        const radius = 50;
        const u = (lx - VIEWPORT_PLATE_RECT.x) / VIEWPORT_PLATE_RECT.w;
        const v = (ly - VIEWPORT_PLATE_RECT.y) / VIEWPORT_PLATE_RECT.h;
        const zoomFactor = 1.9;
        const zSrcW = srcW / zoomFactor;
        const zSrcH = srcH / zoomFactor;

        ctx.save();
        ctx.beginPath();
        ctx.arc(lx, ly, radius, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(
          plate,
          srcX + u * srcW - zSrcW * 0.5,
          srcY + v * srcH - zSrcH * 0.5,
          zSrcW,
          zSrcH,
          lx - radius,
          ly - radius,
          radius * 2,
          radius * 2,
        );
        ctx.restore();

        // Brass magnifier rim
        ctx.strokeStyle = '#d4a446';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(lx, ly, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#6c411d';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(lx + radius * 0.72, ly + radius * 0.72);
        ctx.lineTo(lx + radius * 1.15, ly + radius * 1.15);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#efe0c0';
      ctx.fillRect(
        VIEWPORT_PLATE_RECT.x,
        VIEWPORT_PLATE_RECT.y,
        VIEWPORT_PLATE_RECT.w,
        VIEWPORT_PLATE_RECT.h,
      );
    }

    // Caption badge on plate
    ctx.fillStyle = 'rgba(28, 39, 34, 0.86)';
    ctx.fillRect(VIEWPORT_PLATE_RECT.x, VIEWPORT_PLATE_RECT.y, VIEWPORT_PLATE_RECT.w, 26);
    ctx.fillStyle = '#f8e6bd';
    ctx.font = '700 10.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText(
      `Minh họa tư liệu · ${activeSite.title} (${activeSite.presentationMode})`,
      VIEWPORT_PLATE_RECT.x + 10,
      VIEWPORT_PLATE_RECT.y + 17,
    );
    ctx.restore();

    // Magnifier toggle button
    ctx.fillStyle = state.magnifierZoomOn ? '#18594b' : '#d4a446';
    ctx.beginPath();
    ctx.roundRect(
      MAGNIFIER_TOGGLE_RECT.x,
      MAGNIFIER_TOGGLE_RECT.y,
      MAGNIFIER_TOGGLE_RECT.w,
      MAGNIFIER_TOGGLE_RECT.h,
      8,
    );
    ctx.fill();
    ctx.fillStyle = state.magnifierZoomOn ? '#fff8ea' : '#261d14';
    ctx.font = '800 10.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText(
      state.magnifierZoomOn ? 'Kính lúp: BẬT [M]' : 'Kính lúp: TẮT [M]',
      MAGNIFIER_TOGGLE_RECT.x + 16,
      MAGNIFIER_TOGGLE_RECT.y + 18,
    );

    // Right Analysis & Feature Matching Panel
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#c8a66a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(426, 114, 376, 274, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7e2f20';
    ctx.font = '900 13.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText(`HỒ SƠ QUAN SÁT: ${activeSite.title.toUpperCase()}`, 438, 136);
    ctx.fillStyle = '#334942';
    ctx.font = '600 10.5px "Be Vietnam Pro", sans-serif';
    wrapCanvasText(ctx, activeSite.observationSummary, 438, 155, 352, 14);
    ctx.fillStyle = '#18594b';
    ctx.font = '800 11px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Chọn đặc điểm tiêu biểu khớp với di tích/hiện vật này:', 438, 205);

    FEATURE_CHOICES.forEach((choice, i) => {
      const r = getFeatureBtnRect(i);
      const isThisMatchedHere = state.matchedSiteFeatures[activeSite.id] === choice.featureId;
      const isUsedElsewhere =
        !isThisMatchedHere &&
        Object.values(state.matchedSiteFeatures).includes(choice.featureId);

      ctx!.fillStyle = isThisMatchedHere
        ? '#19664f'
        : isUsedElsewhere
          ? '#eae4d6'
          : '#fdf7e7';
      ctx!.strokeStyle = isThisMatchedHere ? '#124c3a' : '#c9ae7b';
      ctx!.lineWidth = 1.5;
      ctx!.beginPath();
      ctx!.roundRect(r.x, r.y, r.w, r.h, 8);
      ctx!.fill();
      ctx!.stroke();

      ctx!.fillStyle = isThisMatchedHere
        ? '#fff9ec'
        : isUsedElsewhere
          ? '#7f786b'
          : '#233831';
      ctx!.font = '700 11px "Be Vietnam Pro", sans-serif';
      ctx!.fillText(
        isThisMatchedHere ? `✓ ${choice.label}` : choice.label,
        r.x + 12,
        r.y + 22,
      );
    });

    // Bottom feedback strip
    ctx.fillStyle =
      state.feedbackKind === 'SUCCESS'
        ? '#e2f3eb'
        : state.feedbackKind === 'HINT'
          ? '#fff1d6'
          : '#f8f0dc';
    ctx.strokeStyle = '#c8aa74';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(22, 404, W - 44, 42, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#24362f';
    ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
    wrapCanvasText(ctx, state.feedback, 34, 420, W - 68, 15);
  };

  const loop = () => {
    if (!running) return;
    if (!paused) renderFrame();
    rafId = requestAnimationFrame(loop);
  };

  return {
    gameId: 'H01_M05',
    gameTitle: 'H01_M05 · Những bí mật trên viên gạch cổ (Giải mã kiến trúc Chăm)',
    archetype: 'GAME_TYPE_05_EVIDENCE_INVESTIGATION',
    stationId: 'HUE-01',
    questId: 'H01_M05',
    learningObjectives: [
      'Nhận biết 4 dấu tích văn hóa Chăm-pa tại Huế: Tháp Phú Diên, Tháp đôi Liễu Cốc, Thành Lồi, Bệ thờ Vân Trạch Hòa.',
      'Phân biệt cảnh tái hiện đại diện (Tháp Phú Diên) và các di tích ở địa điểm khác trong album tư liệu.',
    ],
    requiredAssets: [HUE01_ASSETS.artifacts.chamHeritageAlbumPlate],
    instructions:
      'Mở đủ 4 hotspot tư liệu Chăm-pa (phím 1–4), di chuyển kính lúp trên ảnh để soi chi tiết và ghép đúng đặc điểm tiêu biểu cho từng địa điểm/hiện vật (phím A–D).',
    difficultyConfig: { level: 'STANDARD', timed: false },
    scoringConfig: { mode: 'OBJECTIVE_COMPLETION', maximumScore: 8, passingScore: 8 },
    completionRules: { requiredObjectives: ['OBJ_H01_M05_PLAY'], allowUnlimitedRetry: true },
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
      state = createInitialChamArchState();
      void loadHue01Image(HUE01_ASSETS.artifacts.chamHeritageAlbumPlate);
      el.addEventListener('pointerdown', onPointerDown);
      el.addEventListener('pointermove', onPointerMove);
      window.addEventListener('keydown', onKeyDown);
      renderFrame();
    },
    async preload() {
      await loadHue01Image(HUE01_ASSETS.artifacts.chamHeritageAlbumPlate);
    },
    start() {
      startedAt = new Date().toISOString();
      running = true;
      paused = false;
      finished = false;
      callbacks?.onScoreChange(computeChamArchScore(state), 8);
      rafId = requestAnimationFrame(loop);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    restart() {
      state = createInitialChamArchState();
      startedAt = new Date().toISOString();
      running = true;
      paused = false;
      finished = false;
      callbacks?.onScoreChange(computeChamArchScore(state), 8);
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    },
    finish() {
      running = false;
      return buildResult(isChamArchCompleted(state) ? 'PASSED' : 'NEEDS_RETRY');
    },
    destroy() {
      running = false;
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      if (canvas) {
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
      }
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
