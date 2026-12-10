import { UserRole } from '../domain/types/enums';
import type { SceneDebugOverride, Vec2 } from './types';

const STORAGE_KEY_PREFIX = 'dcds_scene_debug_v1131_';

export interface CoverProjectionMetrics {
  renderedWidth: number;
  renderedHeight: number;
  offsetX: number;
  offsetY: number;
  scale: number;
}

/**
 * Computes exact CSS `object-cover` rendered box metrics for content of (contentWidth x contentHeight)
 * inside a container of (containerWidth x containerHeight).
 * Ensures clicks, character feet anchors, and polygon overlays NEVER drift when resizing the viewport.
 */
export function computeCoverProjection(
  containerWidth: number,
  containerHeight: number,
  contentWidth: number,
  contentHeight: number,
): CoverProjectionMetrics {
  const cw = Math.max(1, containerWidth);
  const ch = Math.max(1, containerHeight);
  const iw = Math.max(1, contentWidth);
  const ih = Math.max(1, contentHeight);

  const scale = Math.max(cw / iw, ch / ih);
  const renderedWidth = iw * scale;
  const renderedHeight = ih * scale;
  const offsetX = (cw - renderedWidth) * 0.5;
  const offsetY = (ch - renderedHeight) * 0.5;

  return { renderedWidth, renderedHeight, offsetX, offsetY, scale };
}

/**
 * Projects a pointer click inside an `object-cover` canvas back into exact world coordinates,
 * taking both CSS cover cropping AND camera zoom/pan into account.
 */
export function screenToWorldCoverCoord(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  worldWidth: number,
  worldHeight: number,
  camX: number,
  camY: number,
  camZoom: number,
): Vec2 {
  const proj = computeCoverProjection(rect.width, rect.height, worldWidth, worldHeight);
  const localX = clientX - rect.left;
  const localY = clientY - rect.top;

  const canvasX = (localX - proj.offsetX) / proj.scale;
  const canvasY = (localY - proj.offsetY) / proj.scale;

  const safeZoom = Math.max(0.25, camZoom);
  return {
    x: camX + (canvasX - worldWidth * 0.5) / safeZoom,
    y: camY + (canvasY - worldHeight * 0.5) / safeZoom,
  };
}

/**
 * Role guard for Scene Debug Mode (V11.3.1 §11).
 * Strictly visible ONLY to ADMIN / SUPER_ADMIN accounts — NEVER exposed to STUDENT accounts.
 */
export function canUseSceneDebug(role: UserRole | string | null | undefined): boolean {
  if (!role) return false;
  if (role === UserRole.STUDENT || role === 'STUDENT') return false;
  return (
    role === UserRole.ADMIN ||
    role === UserRole.SUPER_ADMIN ||
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN'
  );
}

export function loadSceneDebugOverride(sceneId: string): SceneDebugOverride | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${sceneId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SceneDebugOverride;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSceneDebugOverride(override: SceneDebugOverride): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      `${STORAGE_KEY_PREFIX}${override.sceneId}`,
      JSON.stringify(override),
    );
  } catch {
    // Ignore storage quota issues
  }
}

export function clearSceneDebugOverride(sceneId: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(`${STORAGE_KEY_PREFIX}${sceneId}`);
  } catch {
    // Ignore
  }
}
