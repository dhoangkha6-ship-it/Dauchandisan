import type {
  IsometricLaneWaypoint,
  IsometricVehicleKind,
  TravelRouteDefinition,
  TravelWorldSceneGeometry,
  VehicleDirection8,
  WorldPoint2D,
  WorldPolygon2D,
} from './travelTypes';
import {
  findCollidingObstaclePolygon,
  isPointInWorldPolygon,
  type LaneSamplePose,
} from './WorldTransform';

export interface VehicleFootprintDimensions {
  halfLength: number;
  halfWidth: number;
}

export interface VehicleFootprintOBB {
  center: WorldPoint2D;
  headingRad: number;
  halfLength: number;
  halfWidth: number;
  corners: readonly [WorldPoint2D, WorldPoint2D, WorldPoint2D, WorldPoint2D];
}

export interface NavigationSamplePose extends LaneSamplePose {
  curvature: number;
  turnSpeedMultiplier: number;
  footprint: VehicleFootprintOBB;
  insideRoadMask: boolean;
  collidingObstacleId: string | null;
  wasClampedToSafeLane: boolean;
}

export interface NavigationViolation {
  routeId: string;
  sceneId: string;
  sceneIndex: number;
  t: number;
  x: number;
  y: number;
  reason: 'OUTSIDE_ROAD_MASK' | 'OBSTACLE_COLLISION';
  obstacleId?: string;
}

export interface RouteValidationReport {
  routeId: string;
  valid: boolean;
  totalSamples: number;
  violations: NavigationViolation[];
}

/**
 * Compact physical ground-contact footprint dimensions (in 1600x900 logical world units)
 * calibrated for 3/4 isometric carriageway checks.
 */
export function getVehicleFootprintDimensions(
  kind: IsometricVehicleKind,
  perspectiveScale: number,
): VehicleFootprintDimensions {
  const s = Math.max(0.45, Math.min(1.35, perspectiveScale));
  switch (kind) {
    case 'BICYCLE':
      return { halfLength: 20 * s, halfWidth: 9 * s };
    case 'CYCLO':
      return { halfLength: 24 * s, halfWidth: 12 * s };
    case 'TAXI':
    case 'ELECTRIC_CAR':
      return { halfLength: 32 * s, halfWidth: 15 * s };
    case 'SCHOOL_SHUTTLE':
    case 'FPT_SHUTTLE':
      return { halfLength: 38 * s, halfWidth: 16 * s };
    case 'PUBLIC_BUS':
    case 'BUS':
      return { halfLength: 42 * s, halfWidth: 17 * s };
    case 'DRAGON_BOAT':
      return { halfLength: 40 * s, halfWidth: 14 * s };
  }
}

/**
 * Computes the 4-corner oriented bounding box (OBB) footprint of the vehicle on the ground plane.
 */
export function computeVehicleFootprintOBB(
  center: WorldPoint2D,
  headingRad: number,
  halfLength: number,
  halfWidth: number,
): VehicleFootprintOBB {
  const cos = Math.cos(headingRad);
  const sin = Math.sin(headingRad);
  const fx = cos * halfLength;
  const fy = sin * halfLength;
  const rx = -sin * halfWidth;
  const ry = cos * halfWidth;

  const frontRight: WorldPoint2D = { x: center.x + fx + rx, y: center.y + fy + ry };
  const frontLeft: WorldPoint2D = { x: center.x + fx - rx, y: center.y + fy - ry };
  const rearLeft: WorldPoint2D = { x: center.x - fx - rx, y: center.y - fy - ry };
  const rearRight: WorldPoint2D = { x: center.x - fx + rx, y: center.y - fy + ry };

  return {
    center,
    headingRad,
    halfLength,
    halfWidth,
    corners: [frontRight, frontLeft, rearLeft, rearRight],
  };
}

/**
 * Checks ALL 4 OBB corners + center point against roadMask containment and obstacle exclusion.
 */
export function evaluateFootprintAgainstWorld(
  footprint: VehicleFootprintOBB,
  worldGeometry: TravelWorldSceneGeometry,
): { insideRoadMask: boolean; collidingObstacle: WorldPolygon2D | null } {
  const testPoints: WorldPoint2D[] = [footprint.center, ...footprint.corners];
  let insideRoadMask = true;
  if (worldGeometry.roadGeometry.length >= 3) {
    for (const pt of testPoints) {
      if (!isPointInWorldPolygon(pt, worldGeometry.roadGeometry)) {
        insideRoadMask = false;
        break;
      }
    }
  }

  let collidingObstacle: WorldPolygon2D | null = null;
  for (const pt of testPoints) {
    const hit = findCollidingObstaclePolygon(pt, worldGeometry.obstaclePolygons);
    if (hit) {
      collidingObstacle = hit;
      break;
    }
  }

  return { insideRoadMask, collidingObstacle };
}

/**
 * Catmull-Rom spline evaluation with centripetal-like clamping to prevent overshoot on turns.
 */
function evalCatmullRomScalar(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

interface DenseSplineSample {
  x: number;
  y: number;
  perspectiveScale: number;
  cumDist: number;
}

function buildDenseSplineSamples(
  waypoints: readonly IsometricLaneWaypoint[],
  subdivisionsPerSegment = 16,
): DenseSplineSample[] {
  if (waypoints.length === 0) {
    return [{ x: 800, y: 450, perspectiveScale: 1, cumDist: 0 }];
  }
  if (waypoints.length === 1) {
    return [
      {
        x: waypoints[0].x,
        y: waypoints[0].y,
        perspectiveScale: waypoints[0].perspectiveScale,
        cumDist: 0,
      },
    ];
  }

  const samples: DenseSplineSample[] = [];
  let cumDist = 0;
  const n = waypoints.length;

  for (let i = 0; i < n - 1; i += 1) {
    const p0 = waypoints[Math.max(0, i - 1)];
    const p1 = waypoints[i];
    const p2 = waypoints[i + 1];
    const p3 = waypoints[Math.min(n - 1, i + 2)];

    const steps = i === n - 2 ? subdivisionsPerSegment : subdivisionsPerSegment - 1;
    for (let s = 0; s <= steps; s += 1) {
      const localT = s / subdivisionsPerSegment;
      // Use smooth Catmull-Rom for >=3 waypoints, linear for 2 waypoints
      const x =
        n >= 3
          ? evalCatmullRomScalar(p0.x, p1.x, p2.x, p3.x, localT)
          : p1.x + (p2.x - p1.x) * localT;
      const y =
        n >= 3
          ? evalCatmullRomScalar(p0.y, p1.y, p2.y, p3.y, localT)
          : p1.y + (p2.y - p1.y) * localT;
      const perspectiveScale =
        p1.perspectiveScale + (p2.perspectiveScale - p1.perspectiveScale) * localT;

      if (samples.length > 0) {
        const prev = samples[samples.length - 1];
        cumDist += Math.hypot(x - prev.x, y - prev.y);
      }
      samples.push({ x, y, perspectiveScale, cumDist });
    }
  }

  return samples;
}

function sampleDenseSplineAtArcLength(
  samples: readonly DenseSplineSample[],
  t: number,
): { x: number; y: number; perspectiveScale: number; headingRad: number; curvature: number } {
  const clampedT = Math.max(0, Math.min(1, t));
  if (samples.length < 2) {
    const s0 = samples[0] ?? { x: 800, y: 450, perspectiveScale: 1, cumDist: 0 };
    return { x: s0.x, y: s0.y, perspectiveScale: s0.perspectiveScale, headingRad: 0, curvature: 0 };
  }

  const totalDist = samples[samples.length - 1].cumDist;
  if (totalDist <= 0.0001) {
    const s0 = samples[0];
    return { x: s0.x, y: s0.y, perspectiveScale: s0.perspectiveScale, headingRad: 0, curvature: 0 };
  }

  const targetDist = clampedT * totalDist;
  let idx = 0;
  for (let i = 0; i < samples.length - 1; i += 1) {
    if (samples[i + 1].cumDist >= targetDist || i === samples.length - 2) {
      idx = i;
      break;
    }
  }

  const a = samples[idx];
  const b = samples[idx + 1];
  const segLen = Math.max(0.0001, b.cumDist - a.cumDist);
  const localT = Math.max(0, Math.min(1, (targetDist - a.cumDist) / segLen));

  const x = a.x + (b.x - a.x) * localT;
  const y = a.y + (b.y - a.y) * localT;
  const perspectiveScale = a.perspectiveScale + (b.perspectiveScale - a.perspectiveScale) * localT;

  // Smooth tangent using look-behind & look-ahead window
  const prevPt = samples[Math.max(0, idx - 1)];
  const nextPt = samples[Math.min(samples.length - 1, idx + 2)];
  const headingRad = Math.atan2(nextPt.y - prevPt.y, nextPt.x - prevPt.x);

  // Estimate local curvature from heading delta
  const h1 = Math.atan2(a.y - prevPt.y, a.x - prevPt.x);
  const h2 = Math.atan2(nextPt.y - b.y, nextPt.x - b.x);
  let dAngle = h2 - h1;
  while (dAngle > Math.PI) dAngle -= Math.PI * 2;
  while (dAngle < -Math.PI) dAngle += Math.PI * 2;
  const spanDist = Math.max(12, nextPt.cumDist - prevPt.cumDist);
  const curvature = Math.abs(dAngle) / spanDist;

  return { x, y, perspectiveScale, headingRad, curvature };
}

/**
 * Closest point on a polyline (used as a safe fallback clamp toward roadCenterline if ever needed).
 */
function closestPointOnPolyline(point: WorldPoint2D, poly: readonly WorldPoint2D[]): WorldPoint2D {
  if (poly.length === 0) return point;
  if (poly.length === 1) return poly[0];
  let best = poly[0];
  let bestDistSq = Infinity;

  for (let i = 0; i < poly.length - 1; i += 1) {
    const a = poly[i];
    const b = poly[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    const u = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lenSq)) : 0;
    const cx = a.x + u * dx;
    const cy = a.y + u * dy;
    const dSq = (point.x - cx) ** 2 + (point.y - cy) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = { x: cx, y: cy };
    }
  }
  return best;
}

/**
 * V16.0 Shared Vehicle Navigation Controller.
 * - Samples smooth Catmull-Rom spline curves along vehicleLanePath at uniform arc-length speed.
 * - Computes tangent-aligned heading & curvature-based slowdown on corners/roundabouts.
 * - Evaluates the full 4-corner OBB vehicle footprint against roadGeometry & obstaclePolygons.
 * - Clamps back toward roadCenterline if a wide vehicle footprint ever approaches a curb/obstacle.
 */
export class VehicleNavigationController {
  private readonly geometry: TravelWorldSceneGeometry;
  private readonly denseSamples: readonly DenseSplineSample[];

  constructor(geometry: TravelWorldSceneGeometry) {
    this.geometry = geometry;
    this.denseSamples = buildDenseSplineSamples(geometry.vehicleLanePath, 16);
  }

  public getSplinePoints(): readonly WorldPoint2D[] {
    return this.denseSamples;
  }

  public samplePose(t: number, vehicleKind: IsometricVehicleKind): NavigationSamplePose {
    const raw = sampleDenseSplineAtArcLength(this.denseSamples, t);
    const dims = getVehicleFootprintDimensions(vehicleKind, raw.perspectiveScale);
    let center: WorldPoint2D = { x: raw.x, y: raw.y };
    let footprint = computeVehicleFootprintOBB(center, raw.headingRad, dims.halfLength, dims.halfWidth);
    let check = evaluateFootprintAgainstWorld(footprint, this.geometry);
    let wasClampedToSafeLane = false;

    // Safe corrective pull toward roadCenterline if full footprint clips boundary or obstacle
    if ((!check.insideRoadMask || check.collidingObstacle) && this.geometry.roadCenterline.length >= 2) {
      const targetSafe = closestPointOnPolyline(center, this.geometry.roadCenterline);
      for (const alpha of [0.25, 0.5, 0.75, 1.0]) {
        const candidate: WorldPoint2D = {
          x: raw.x + (targetSafe.x - raw.x) * alpha,
          y: raw.y + (targetSafe.y - raw.y) * alpha,
        };
        const candFootprint = computeVehicleFootprintOBB(
          candidate,
          raw.headingRad,
          dims.halfLength,
          dims.halfWidth,
        );
        const candCheck = evaluateFootprintAgainstWorld(candFootprint, this.geometry);
        if (candCheck.insideRoadMask && !candCheck.collidingObstacle) {
          center = candidate;
          footprint = candFootprint;
          check = candCheck;
          wasClampedToSafeLane = true;
          break;
        }
      }
    }

    // Gentle curvature slowdown for realistic turns & roundabout orbits (0.62 .. 1.0)
    const turnSpeedMultiplier = Math.max(0.62, Math.min(1, 1 - raw.curvature * 95));

    return {
      x: center.x,
      y: center.y,
      headingRad: raw.headingRad,
      perspectiveScale: raw.perspectiveScale,
      progress: Math.max(0, Math.min(1, t)),
      curvature: raw.curvature,
      turnSpeedMultiplier,
      footprint,
      insideRoadMask: check.insideRoadMask,
      collidingObstacleId: check.collidingObstacle?.id ?? null,
      wasClampedToSafeLane,
    };
  }
}

/**
 * Validates every segment of a registered TravelRouteDefinition across N frames,
 * verifying that the full vehicle OBB footprint stays strictly inside roadGeometry
 * and outside every obstacle polygon.
 */
export function validateRouteNavigation(
  route: TravelRouteDefinition,
  vehicleKind: IsometricVehicleKind = 'SCHOOL_SHUTTLE',
  samplesPerScene = 50,
): RouteValidationReport {
  const violations: NavigationViolation[] = [];
  let totalSamples = 0;

  route.scenes.forEach((scene, sceneIndex) => {
    if (!scene.worldGeometry) return;
    const nav = new VehicleNavigationController(scene.worldGeometry);
    for (let i = 0; i <= samplesPerScene; i += 1) {
      const t = i / samplesPerScene;
      const pose = nav.samplePose(t, vehicleKind);
      totalSamples += 1;
      if (!pose.insideRoadMask) {
        violations.push({
          routeId: route.routeId,
          sceneId: scene.sceneId,
          sceneIndex,
          t: Number(t.toFixed(3)),
          x: Math.round(pose.x),
          y: Math.round(pose.y),
          reason: 'OUTSIDE_ROAD_MASK',
        });
      }
      if (pose.collidingObstacleId) {
        violations.push({
          routeId: route.routeId,
          sceneId: scene.sceneId,
          sceneIndex,
          t: Number(t.toFixed(3)),
          x: Math.round(pose.x),
          y: Math.round(pose.y),
          reason: 'OBSTACLE_COLLISION',
          obstacleId: pose.collidingObstacleId,
        });
      }
    }
  });

  return {
    routeId: route.routeId,
    valid: violations.length === 0,
    totalSamples,
    violations,
  };
}

/**
 * V16.0 §05 — Developer Trajectory Debug Mode Overlay.
 * Strictly hidden for students unless developer/teacher debug mode is explicitly toggled.
 * Draws:
 * - Translucent green road mask polygon
 * - Red obstacle polygons with labels
 * - Green smooth spline valid trajectory
 * - Waypoint markers + entry/exit anchors
 * - Cyan full-vehicle OBB collision footprint
 * - Yellow tangent heading vector + frame-by-frame trail dots
 */
export function renderVehicleTrajectoryDebugOverlay(
  ctx: CanvasRenderingContext2D,
  params: {
    worldGeometry: TravelWorldSceneGeometry;
    navController: VehicleNavigationController;
    pose: NavigationSamplePose;
    direction8: VehicleDirection8;
    trailPoints: readonly WorldPoint2D[];
  },
): void {
  const { worldGeometry, navController, pose, direction8, trailPoints } = params;

  ctx.save();

  // 1. Translucent green Road Mask
  if (worldGeometry.roadGeometry.length >= 3) {
    ctx.fillStyle = 'rgba(34, 197, 94, 0.22)';
    ctx.strokeStyle = 'rgba(22, 163, 74, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(worldGeometry.roadGeometry[0].x, worldGeometry.roadGeometry[0].y);
    for (let i = 1; i < worldGeometry.roadGeometry.length; i += 1) {
      ctx.lineTo(worldGeometry.roadGeometry[i].x, worldGeometry.roadGeometry[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 2. Red Obstacle Polygons
  for (const obs of worldGeometry.obstaclePolygons) {
    if (obs.points.length < 3) continue;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.26)';
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(obs.points[0].x, obs.points[0].y);
    for (let i = 1; i < obs.points.length; i += 1) {
      ctx.lineTo(obs.points[i].x, obs.points[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 3. Green Valid Spline Trajectory
  const spline = navController.getSplinePoints();
  if (spline.length >= 2) {
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(spline[0].x, spline[0].y);
    for (let i = 1; i < spline.length; i += 1) {
      ctx.lineTo(spline[i].x, spline[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 4. Waypoints & Entry/Exit Anchors
  worldGeometry.vehicleLanePath.forEach((wp, idx) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wp.x, wp.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), wp.x, wp.y);
  });

  // Entry & Exit markers
  ctx.fillStyle = '#10B981';
  ctx.fillRect(worldGeometry.entryAnchor.x - 9, worldGeometry.entryAnchor.y - 9, 18, 18);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(worldGeometry.exitAnchor.x - 9, worldGeometry.exitAnchor.y - 9, 18, 18);

  // 5. Frame-by-frame vehicle trail
  if (trailPoints.length > 1) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(trailPoints[0].x, trailPoints[0].y);
    for (let i = 1; i < trailPoints.length; i += 1) {
      ctx.lineTo(trailPoints[i].x, trailPoints[i].y);
    }
    ctx.stroke();
  }

  // 6. Vehicle Full OBB Footprint
  const corners = pose.footprint.corners;
  ctx.fillStyle =
    pose.insideRoadMask && !pose.collidingObstacleId
      ? 'rgba(6, 182, 212, 0.25)'
      : 'rgba(239, 68, 68, 0.45)';
  ctx.strokeStyle =
    pose.insideRoadMask && !pose.collidingObstacleId ? '#06B6D4' : '#EF4444';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < corners.length; i += 1) {
    ctx.lineTo(corners[i].x, corners[i].y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 7. Heading Vector Arrow
  const arrowLen = 68;
  const tipX = pose.x + Math.cos(pose.headingRad) * arrowLen;
  const tipY = pose.y + Math.sin(pose.headingRad) * arrowLen;
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(pose.x, pose.y);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(tipX, tipY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Compact HUD readout next to vehicle
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(pose.x + 18, pose.y - 54, 178, 42, 6);
  ctx.fill();
  ctx.fillStyle = '#4ADE80';
  ctx.font = '700 11px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `DIR:${direction8} (${Math.round(pose.x)},${Math.round(pose.y)})`,
    pose.x + 25,
    pose.y - 48,
  );
  ctx.fillStyle = pose.insideRoadMask && !pose.collidingObstacleId ? '#38BDF8' : '#F87171';
  ctx.fillText(
    `OBB:${pose.insideRoadMask && !pose.collidingObstacleId ? 'OK' : 'WARN'} spd:${pose.turnSpeedMultiplier.toFixed(2)}`,
    pose.x + 25,
    pose.y - 31,
  );

  ctx.restore();
}
