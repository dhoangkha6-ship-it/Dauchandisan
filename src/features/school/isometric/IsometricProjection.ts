/**
 * Pure decoupled 2.5D Orthographic Isometric Projection & Camera Controller (Phase 06.6).
 * Preserves exact Authoritative Floor Plan orientation (ZERO mirroring):
 *   - Main Entrance: Lower-Right (X ≈ 70, Y ≈ 100)
 *   - Main Lobby: Right Half (X ∈ [39..100])
 *   - Nov 20 Decoration Board: Upper-Right (X ∈ [55..86], Y ∈ [11..30])
 *   - F-STAR CORNER: Upper-Left (X ∈ [19..39], Y ∈ [10..23])
 *   - Library: Lower-Left (X ∈ [0..39], Y ∈ [38..100])
 *   - Library Glass Entrance: Right boundary of Library (X = 39, Y ∈ [55..86])
 *
 * 100% pure TypeScript — unit-testable directly in Node (`node:test`).
 */

export interface FloorPoint {
  x: number;
  y: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface IsoCameraState {
  /** World point centered on screen */
  focusX: number;
  focusY: number;
  /** Target world focus for smooth follow easing */
  targetFocusX: number;
  targetFocusY: number;
  /** Manual drag pan offset in world units */
  panOffsetX: number;
  panOffsetY: number;
  /** Zoom factor [0.72..1.55] */
  zoom: number;
  targetZoom: number;
}

// Architectural orthographic isometric angles (yaw = -22 deg, elevation pitch = 38 deg)
// Gives genuine 2.5D isometric 3-face volume while keeping Left=Library, Right=Lobby, Top=20/11 & F-STAR, Bottom=Entrance!
const YAW_RAD = (-22 * Math.PI) / 180;
const PITCH_SIN = Math.sin((38 * Math.PI) / 180); // ~0.6157 vertical foreshortening
const COS_YAW = Math.cos(YAW_RAD); // ~0.9272
const SIN_YAW = Math.sin(YAW_RAD); // ~-0.3746

/** Base pixels per 1 normalized floorplan unit at zoom = 1.0 on a 1440px viewport */
export const BASE_WORLD_UNIT_PX = 14.2;
export const Z_HEIGHT_SCALE = 1.05;

/**
 * Projects a 3D world point (floor X, floor Y, elevation Z) into orthographic isometric space
 * centered around the floorplan midpoint (50, 56), before camera pan/zoom/viewport offset.
 */
export function worldToIsoLocal(x: number, y: number, z = 0): ScreenPoint {
  const dx = x - 50;
  const dy = y - 56;
  const rx = dx * COS_YAW - dy * SIN_YAW;
  const ry = dx * SIN_YAW + dy * COS_YAW;
  return {
    x: rx * BASE_WORLD_UNIT_PX,
    y: ry * PITCH_SIN * BASE_WORLD_UNIT_PX - z * BASE_WORLD_UNIT_PX * Z_HEIGHT_SCALE,
  };
}

/**
 * Exact algebraic inverse of `worldToIsoLocal` on the ground plane (z = 0) for pixel-perfect click-to-move.
 */
export function isoLocalToWorld(isoX: number, isoY: number): FloorPoint {
  const rx = isoX / BASE_WORLD_UNIT_PX;
  const ry = isoY / (PITCH_SIN * BASE_WORLD_UNIT_PX);
  const dx = rx * COS_YAW + ry * SIN_YAW;
  const dy = -rx * SIN_YAW + ry * COS_YAW;
  return {
    x: dx + 50,
    y: dy + 56,
  };
}

/**
 * Converts world coordinates (x, y, z) to canvas pixel coordinates for a given camera & viewport.
 */
export function worldToScreen(
  x: number,
  y: number,
  z: number,
  camera: IsoCameraState,
  viewportWidth: number,
  viewportHeight: number,
): ScreenPoint {
  const responsiveScale = Math.max(0.68, Math.min(1.22, viewportWidth / 1380));
  const effZoom = camera.zoom * responsiveScale;
  const pt = worldToIsoLocal(x, y, z);
  const camCenter = worldToIsoLocal(
    camera.focusX + camera.panOffsetX,
    camera.focusY + camera.panOffsetY,
    0,
  );
  return {
    x: viewportWidth * 0.5 + (pt.x - camCenter.x) * effZoom,
    y: viewportHeight * 0.52 + (pt.y - camCenter.y) * effZoom,
  };
}

/**
 * Exact inverse: converts canvas pixel coordinates (screenX, screenY) back to floorplan (x, y) on z = 0.
 */
export function screenToWorld(
  screenX: number,
  screenY: number,
  camera: IsoCameraState,
  viewportWidth: number,
  viewportHeight: number,
): FloorPoint {
  const responsiveScale = Math.max(0.68, Math.min(1.22, viewportWidth / 1380));
  const effZoom = camera.zoom * responsiveScale;
  const camCenter = worldToIsoLocal(
    camera.focusX + camera.panOffsetX,
    camera.focusY + camera.panOffsetY,
    0,
  );
  const isoX = camCenter.x + (screenX - viewportWidth * 0.5) / effZoom;
  const isoY = camCenter.y + (screenY - viewportHeight * 0.52) / effZoom;
  return isoLocalToWorld(isoX, isoY);
}

/**
 * Exact mathematical Painter's Algorithm depth key along the orthographic viewing vector.
 * Smaller depth = farther from camera (draw FIRST); larger depth = closer to camera (draw LAST).
 */
export function computeIsoDepthKey(x: number, y: number, layerBias = 0): number {
  const dx = x - 50;
  const dy = y - 56;
  return dx * SIN_YAW + dy * COS_YAW + layerBias;
}

export function createInitialIsoCamera(startPos: FloorPoint, initialZoom = 1.0): IsoCameraState {
  return {
    focusX: clampCameraX(startPos.x),
    focusY: clampCameraY(startPos.y),
    targetFocusX: clampCameraX(startPos.x),
    targetFocusY: clampCameraY(startPos.y),
    panOffsetX: 0,
    panOffsetY: 0,
    zoom: initialZoom,
    targetZoom: initialZoom,
  };
}

export function clampCameraX(x: number): number {
  return Math.max(12, Math.min(88, x));
}

export function clampCameraY(y: number): number {
  return Math.max(18, Math.min(98, y));
}

/**
 * Smooth camera step with dead zone, clamped bounds, and exponential damping.
 */
export function updateIsoCamera(
  camera: IsoCameraState,
  followTarget: FloorPoint,
  dt: number,
  deadZoneWorld = 2.4,
  overviewMode = false,
): void {
  if (overviewMode) {
    camera.targetFocusX = 46;
    camera.targetFocusY = 56;
    camera.panOffsetX = camera.panOffsetX * Math.exp(-dt * 6);
    camera.panOffsetY = camera.panOffsetY * Math.exp(-dt * 6);
  } else {
    const dx = followTarget.x - camera.targetFocusX;
    const dy = followTarget.y - camera.targetFocusY;
    const dist = Math.hypot(dx, dy);
    if (dist > deadZoneWorld) {
      const pull = (dist - deadZoneWorld) / dist;
      camera.targetFocusX = clampCameraX(camera.targetFocusX + dx * pull);
      camera.targetFocusY = clampCameraY(camera.targetFocusY + dy * pull);
    }
  }

  const ease = 1 - Math.exp(-Math.min(dt, 0.1) * 5.2);
  camera.focusX += (camera.targetFocusX - camera.focusX) * ease;
  camera.focusY += (camera.targetFocusY - camera.focusY) * ease;
  camera.zoom += (camera.targetZoom - camera.zoom) * ease;
}

export function panIsoCameraByScreenDelta(
  camera: IsoCameraState,
  deltaScreenX: number,
  deltaScreenY: number,
  viewportWidth: number,
): void {
  const responsiveScale = Math.max(0.68, Math.min(1.22, viewportWidth / 1380));
  const effZoom = camera.zoom * responsiveScale;
  const isoDx = -deltaScreenX / effZoom;
  const isoDy = -deltaScreenY / effZoom;
  const w0 = isoLocalToWorld(0, 0);
  const w1 = isoLocalToWorld(isoDx, isoDy);
  camera.panOffsetX = Math.max(-34, Math.min(34, camera.panOffsetX + (w1.x - w0.x)));
  camera.panOffsetY = Math.max(-34, Math.min(34, camera.panOffsetY + (w1.y - w0.y)));
}
