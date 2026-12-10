import type { Point2D, SceneSpatialMetadata } from '../heritage/core/scenes/WorldScaleSystem';
import { findWalkablePath, isWalkablePoint } from '../heritage/core/scenes/WorldScaleSystem';

export interface NavigationGuidanceState {
  active: boolean;
  enabled: boolean;
  targetLabel: string;
  targetPoint: Point2D | null;
  waypoints: readonly Point2D[];
  distanceRemainingPct: number;
  arrived: boolean;
}

const ARRIVAL_THRESHOLD_PCT = 4.2;

/**
 * V15.0 §04 — Unified Navigation Guidance System.
 * Computes obstacle-avoiding floor paths across Campus, Lobby, Library, and all 8 Hue Stations
 * using `findWalkablePath` (strictly avoiding chess tables, desks, bookshelves, glass walls,
 * potted plants, lotus ponds, and non-walkable zones).
 */
export function computeNavigationGuidance(params: {
  playerFoot: Point2D;
  targetPoint: Point2D | null;
  targetLabel?: string;
  spatial: SceneSpatialMetadata;
  enabled: boolean;
  arrivalRadiusPct?: number;
}): NavigationGuidanceState {
  const {
    playerFoot,
    targetPoint,
    targetLabel = 'Điểm tương tác',
    spatial,
    enabled,
    arrivalRadiusPct = ARRIVAL_THRESHOLD_PCT,
  } = params;

  if (!enabled || !targetPoint) {
    return {
      active: false,
      enabled,
      targetLabel,
      targetPoint,
      waypoints: [],
      distanceRemainingPct: 0,
      arrived: false,
    };
  }

  const directDist = Math.hypot(targetPoint.x - playerFoot.x, targetPoint.y - playerFoot.y);
  if (directDist <= arrivalRadiusPct) {
    return {
      active: false,
      enabled,
      targetLabel,
      targetPoint,
      waypoints: [],
      distanceRemainingPct: 0,
      arrived: true,
    };
  }

  // Compute obstacle-avoiding path via existing WorldScaleSystem pathfinder
  const rawPath = findWalkablePath(playerFoot, targetPoint, spatial);
  // Guarantee every intermediate waypoint strictly avoids non-walkable obstacles
  const safeWaypoints = rawPath.filter((pt) => isWalkablePoint(pt, spatial));
  const fullPath: Point2D[] =
    safeWaypoints.length > 0 ? [playerFoot, ...safeWaypoints] : [playerFoot];

  let totalDist = 0;
  for (let i = 1; i < fullPath.length; i += 1) {
    totalDist += Math.hypot(
      fullPath[i].x - fullPath[i - 1].x,
      fullPath[i].y - fullPath[i - 1].y,
    );
  }

  return {
    active: fullPath.length >= 2,
    enabled,
    targetLabel,
    targetPoint,
    waypoints: fullPath,
    distanceRemainingPct: Number(totalDist.toFixed(2)),
    arrived: false,
  };
}

/**
 * Generates evenly spaced glowing footstep/arrow markers along the obstacle-free path
 * for SVG or Canvas floor overlays.
 */
export function sampleGuidanceMarkers(
  waypoints: readonly Point2D[],
  stepPct = 4.5,
): Array<{ x: number; y: number; angleDeg: number }> {
  if (waypoints.length < 2) return [];
  const markers: Array<{ x: number; y: number; angleDeg: number }> = [];
  let carry = stepPct * 0.5;

  for (let i = 1; i < waypoints.length; i += 1) {
    const a = waypoints[i - 1];
    const b = waypoints[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 0.01) continue;
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

    let d = carry;
    while (d <= segLen) {
      const t = d / segLen;
      markers.push({
        x: Number((a.x + dx * t).toFixed(2)),
        y: Number((a.y + dy * t).toFixed(2)),
        angleDeg: Number(angleDeg.toFixed(1)),
      });
      d += stepPct;
    }
    carry = d - segLen;
  }

  return markers;
}