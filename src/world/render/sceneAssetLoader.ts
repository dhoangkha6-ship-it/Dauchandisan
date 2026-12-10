import type { WorldSceneId } from '../types';

/**
 * Lazy, per-scene hand-painted 2D RPG architectural backdrop plate loader (V12.1).
 * - Loads ONLY the requested active scene image on demand and caches it in memory.
 * - Never preloads all 8 stations when opening FPT School Huế.
 * - Completely safe in Node.js test environments (returns null when `Image` is unavailable).
 */
interface CachedPlate {
  img: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
}

const plateCache = new Map<WorldSceneId, CachedPlate>();

function resolveScenePlateUrl(sceneId: WorldSceneId): string {
  switch (sceneId) {
    case 'fpt_campus':
      return new URL('../../assets/images/fpt_campus_facade_v12_1796805427542.jpg', import.meta.url).href;
    case 'fpt_lobby':
      return new URL('../../assets/images/fpt_lobby_wall_v12_1796805421206.jpg', import.meta.url).href;
    case 'fpt_library':
      return new URL('../../assets/images/fpt_library_wall_v12_1796805424264.jpg', import.meta.url).href;
    case 'dai_noi_forecourt':
      return new URL('../../assets/images/dai_noi_ngomon_v12_1796805420091.jpg', import.meta.url).href;
  }
}

export function getSceneBackdropPlate(sceneId: WorldSceneId): HTMLImageElement | null {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  let entry = plateCache.get(sceneId);
  if (!entry) {
    const img = new Image();
    img.decoding = 'async';
    entry = { img, loaded: false, failed: false };
    img.onload = () => {
      if (entry) entry.loaded = true;
    };
    img.onerror = () => {
      if (entry) entry.failed = true;
    };
    img.src = resolveScenePlateUrl(sceneId);
    plateCache.set(sceneId, entry);
  }

  if (entry.loaded && !entry.failed && entry.img.naturalWidth > 0) {
    return entry.img;
  }
  return null;
}

/**
 * Draws a cached architectural plate into destination rectangle (dx, dy, dw, dh)
 * using proportional aspect-preserving crop from source rectangle (sxPct, syPct, swPct, shPct)
 * so imagery is NEVER stretched or distorted.
 */
export function drawPlateCropped(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  anchorY = 0.5,
): void {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;
  if (natW <= 0 || natH <= 0 || dw <= 0 || dh <= 0) return;

  const targetRatio = dw / dh;
  const sourceRatio = natW / natH;

  let sx = 0;
  let sy = 0;
  let sw = natW;
  let sh = natH;

  if (sourceRatio > targetRatio) {
    sw = natH * targetRatio;
    sx = (natW - sw) * 0.5;
  } else {
    sh = natW / targetRatio;
    sy = Math.max(0, Math.min(natH - sh, (natH - sh) * anchorY));
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}
