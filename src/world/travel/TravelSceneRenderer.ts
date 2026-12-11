import type { UnifiedAvatarProfile } from '../render/AvatarRenderer';
import { drawUnifiedCabinBackView2D } from '../render/AvatarRenderer';
import { renderFirstPersonVehicleCabin2D } from '../FirstPersonCamera2D';
import { drawIsometricVehicle34, drawVehicle2D, resolveVehicleDirection8 } from '../render/drawVehicle2D';
import type { TransportModeId, VehicleRuntimeState, VehicleViewMode } from '../types';
import { getTravelSceneImage } from './SceneAssetRegistry';
import type { TravelCameraState } from './TravelCamera';
import type {
  IsometricVehicleKind,
  RoadSurfaceStyle,
  TravelSceneConfig,
  TravelTickSnapshot,
  TravelWorldSceneGeometry,
  WorldPoint2D,
} from './travelTypes';
import {
  renderVehicleTrajectoryDebugOverlay,
  VehicleNavigationController,
} from './VehicleNavigationController';
import { WorldTransform } from './WorldTransform';

const navControllerCache = new WeakMap<TravelWorldSceneGeometry, VehicleNavigationController>();

function getCachedNavController(
  worldGeometry: TravelWorldSceneGeometry,
): VehicleNavigationController {
  let nav = navControllerCache.get(worldGeometry);
  if (!nav) {
    nav = new VehicleNavigationController(worldGeometry);
    navControllerCache.set(worldGeometry, nav);
  }
  return nav;
}

export const TRAVEL_LOGICAL_WIDTH = 1600;
export const TRAVEL_LOGICAL_HEIGHT = 900;

function mapTransportModeToIsometricKind(mode: TransportModeId): IsometricVehicleKind {
  switch (mode) {
    case 'BICYCLE':
    case 'WALK':
      return 'BICYCLE';
    case 'SCHOOL_SHUTTLE':
      return 'SCHOOL_SHUTTLE';
    case 'BUS':
      return 'BUS';
    case 'CYCLO':
      return 'CYCLO';
    case 'ELECTRIC_CAR':
      return 'ELECTRIC_CAR';
    case 'DRAGON_BOAT':
      return 'DRAGON_BOAT';
    case 'TAXI':
      return 'TAXI';
  }
}

/**
 * V13.3 Phase 2 — Unified 3/4 Isometric Pilot Scene Renderer (e.g. T03 Võ Chí Công – QL49).
 *
 * - Draws ONE full-bleed 16:9 hand-painted isometric scene directly across 1600×900 world space
 * - ZERO split-screen horizon cut and ZERO independent horizontal road bar at the bottom
 * - Drives the 3/4 isometric vehicle directly along worldGeometry.vehicleLanePath using shared WorldTransform
 * - Smoothly tracks vehicle inside cameraBounds with natural perspective scale & grounded shadows
 * - Applies depth-sorted foreground foliage occlusion masks naturally
 */
export function renderIsometricPilotScene(
  ctx: CanvasRenderingContext2D,
  params: {
    scene: TravelSceneConfig;
    worldGeometry: TravelWorldSceneGeometry;
    snapshot: TravelTickSnapshot;
    cameraState: TravelCameraState;
    avatarProfile: UnifiedAvatarProfile;
    viewMode: VehicleViewMode;
    nowMs: number;
    debugTrajectoryEnabled?: boolean;
    debugTrailPoints?: readonly WorldPoint2D[];
  },
): WorldPoint2D {
  const {
    scene,
    worldGeometry,
    snapshot,
    cameraState,
    avatarProfile,
    viewMode,
    nowMs,
    debugTrajectoryEnabled = false,
    debugTrailPoints = [],
  } = params;
  const w = worldGeometry.worldWidth;
  const h = worldGeometry.worldHeight;
  const vehicleKind = mapTransportModeToIsometricKind(snapshot.mode);

  // V16.0 §01–§03: Sample smooth spline + full vehicle OBB footprint validation via VehicleNavigationController
  const nav = getCachedNavController(worldGeometry);
  const pose = nav.samplePose(snapshot.sceneProgress, vehicleKind);

  // Shared WorldTransform camera smoothly tracking the vehicle inside cameraBounds
  const transform = new WorldTransform({
    worldWidth: w,
    worldHeight: h,
    worldScale: worldGeometry.worldScale,
    cameraBounds: worldGeometry.cameraBounds,
    initialZoom: worldGeometry.cameraFollowZoom,
  });
  transform.setCameraTargetImmediate({ x: pose.x + 60, y: pose.y - 25 }, worldGeometry.cameraFollowZoom);

  ctx.save();
  transform.applyToCanvas(ctx);

  // 1. Unified full-bleed 3/4 isometric environment plate (contains real asphalt carriageway, median palms & fields)
  const plate = getTravelSceneImage(scene.sceneId);
  if (plate && plate.naturalWidth > 0) {
    ctx.drawImage(plate, 0, 0, w, h);
  } else {
    drawWarmDaylightFallback(ctx, w, 240, scene);
  }

  // 2. Vehicle directly on the embedded asphalt lane (NO separate second road surface!)
  if (viewMode === 'EXTERIOR_FOLLOW') {
    const suspensionBob =
      !snapshot.isPaused && snapshot.effectiveSpeedFactor > 0.1
        ? Math.sin(nowMs * 0.018) * (1.2 * snapshot.effectiveSpeedFactor)
        : 0;

    drawIsometricVehicle34(ctx, {
      kind: vehicleKind,
      x: pose.x,
      y: pose.y + suspensionBob,
      headingRad: pose.headingRad,
      perspectiveScale: pose.perspectiveScale * scene.scaleProfile.vehicleScale,
      wheelAngleRad: snapshot.worldScrollPx * 0.052,
      passengerBoarded: true,
      passengerProfile: avatarProfile,
      headlightsOn: true,
    });
  }

  // 3. Natural foreground occlusion mask over roadside corner foliage (depth layering)
  if (plate && plate.naturalWidth > 0 && worldGeometry.foregroundMasks.length > 0) {
    for (const fg of worldGeometry.foregroundMasks) {
      if (fg.points.length < 3) continue;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(fg.points[0].x, fg.points[0].y);
      for (let i = 1; i < fg.points.length; i += 1) {
        ctx.lineTo(fg.points[i].x, fg.points[i].y);
      }
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(plate, 0, 0, w, h);
      ctx.restore();
    }
  }

  // 4. Natural archway tunnel light dip when passing inside Cửa Ngăn brick vault (V14.0 §08)
  if (scene.isCitadelGatePassage && cameraState.tunnelDarkness > 0.01) {
    ctx.fillStyle = `rgba(20, 14, 10, ${Math.min(0.45, cameraState.tunnelDarkness).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  // 5. V16.0 §05: Developer Trajectory Debug Overlay (hidden by default for students!)
  if (debugTrajectoryEnabled) {
    renderVehicleTrajectoryDebugOverlay(ctx, {
      worldGeometry,
      navController: nav,
      pose,
      direction8: resolveVehicleDirection8(pose.headingRad),
      trailPoints: debugTrailPoints,
    });
  }

  ctx.restore();

  // V21.0 §13 — First-Person 2D Passenger Interior / Bicycle Handlebars / Boat Prow Overlay
  if (viewMode !== 'EXTERIOR_FOLLOW') {
    renderFirstPersonVehicleCabin2D(ctx, {
      mode: snapshot.mode,
      w,
      h,
      nowMs,
      speedFactor: snapshot.effectiveSpeedFactor,
    });
  }

  return { x: pose.x, y: pose.y };
}

/**
 * Draws a hand-painted panoramic backdrop plate with gentle horizontal parallax pan
 * and aspect-preserving crop so architecture and landscapes NEVER stretch or blur.
 */
function drawPanoramicPlate(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  sceneProgress: number,
  anchorY: number,
  alpha = 1,
): void {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;
  if (natW <= 0 || natH <= 0 || dw <= 0 || dh <= 0 || alpha <= 0.005) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  // Crop slightly wider zoom (88% of source width) so we can pan smoothly from left -> right across the plate
  const targetRatio = dw / dh;
  const panSlackRatio = 0.88;
  let sw = natW * panSlackRatio;
  let sh = sw / targetRatio;

  if (sh > natH) {
    sh = natH;
    sw = Math.min(natW, sh * targetRatio);
  }

  const maxPanX = Math.max(0, natW - sw);
  const sx = maxPanX * Math.max(0, Math.min(1, sceneProgress));
  const sy = Math.max(0, Math.min(natH - sh, (natH - sh) * anchorY));

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

/**
 * Warm painterly fallback gradient if a plate is still asynchronously decoding on slow connections.
 */
function drawWarmDaylightFallback(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  scene: TravelSceneConfig,
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  if (scene.isBridgeCrossing) {
    sky.addColorStop(0, '#72BFE8');
    sky.addColorStop(0.65, '#C8EAF7');
    sky.addColorStop(1, '#E7F6F2');
  } else if (scene.isCitadelGatePassage || scene.isPedestrianDropoffApproach) {
    sky.addColorStop(0, '#85BEE0');
    sky.addColorStop(0.65, '#F4E5C7');
    sky.addColorStop(1, '#E6D6B8');
  } else {
    sky.addColorStop(0, '#6FBCE8');
    sky.addColorStop(0.68, '#CBE9F8');
    sky.addColorStop(1, '#F6ECD8');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizonY + 12);

  // Soft misty Ngự Bình mountains in far background
  ctx.fillStyle = 'rgba(104, 152, 138, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.quadraticCurveTo(w * 0.25, horizonY - 120, w * 0.52, horizonY - 35);
  ctx.quadraticCurveTo(w * 0.78, horizonY - 140, w, horizonY - 25);
  ctx.lineTo(w, horizonY + 12);
  ctx.closePath();
  ctx.fill();
}

/**
 * Subtle sunlit atmospheric clouds drifting smoothly across the upper sky.
 */
function drawAtmosphericClouds(
  ctx: CanvasRenderingContext2D,
  w: number,
  scrollPx: number,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 253, 245, 0.34)';
  const cloudPeriod = 540;
  const start = -((scrollPx * 0.08) % cloudPeriod);
  for (let x = start; x < w + cloudPeriod; x += cloudPeriod) {
    ctx.beginPath();
    ctx.ellipse(x + 120, 92, 92, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 168, 84, 62, 19, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 365, 132, 74, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Animated emerald Perfume River glints & subtle drifting wooden boat accent for T07 Cầu Phú Xuân.
 */
function drawPhuXuanRiverShimmer(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  nowMs: number,
  scrollPx: number,
  alpha: number,
): void {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Shimmering water highlights along river strip just above bridge deck
  const waterTop = horizonY - 96;
  const waterH = 92;
  const shimmerGrad = ctx.createLinearGradient(0, waterTop, 0, horizonY);
  shimmerGrad.addColorStop(0, 'rgba(30, 148, 136, 0.0)');
  shimmerGrad.addColorStop(0.55, 'rgba(42, 168, 156, 0.22)');
  shimmerGrad.addColorStop(1, 'rgba(20, 114, 108, 0.36)');
  ctx.fillStyle = shimmerGrad;
  ctx.fillRect(0, waterTop, w, waterH);

  // Moving sunlit ripples on Sông Hương
  ctx.strokeStyle = 'rgba(255, 252, 232, 0.45)';
  ctx.lineWidth = 2;
  const rippleStep = 140;
  const rStart = -((scrollPx * 0.28) % rippleStep);
  for (let rx = rStart; rx < w + rippleStep; rx += rippleStep) {
    const ry = waterTop + 26 + Math.sin(nowMs * 0.002 + rx * 0.02) * 8;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 46, ry);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Renders ground road deck synchronized to the active scene surface style.
 * - Flat concrete bridge deck on T07 Cầu Phú Xuân
 * - Stone heritage carriageway + pedestrian stop zone on T08/T09
 * - Sunlit urban/suburban asphalt with crisp lane markings on T01..T06
 */
function drawRoadSurface(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  scrollPx: number,
  surface: RoadSurfaceStyle,
  scene: TravelSceneConfig,
  sceneProgress: number,
): void {
  // Soft horizon blend band so plate meets sidewalk/road naturally without a harsh digital seam
  const seamGrad = ctx.createLinearGradient(0, horizonY - 24, 0, horizonY + 14);
  seamGrad.addColorStop(0, 'rgba(235, 224, 198, 0)');
  seamGrad.addColorStop(1, 'rgba(214, 202, 174, 0.92)');
  ctx.fillStyle = seamGrad;
  ctx.fillRect(0, horizonY - 24, w, 38);

  // Far curb / sidewalk / bridge concrete parapet edge
  if (surface === 'CONCRETE_BRIDGE_DECK') {
    // Far side straight concrete curb + straight galvanized guardrail behind vehicle
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, horizonY, w, 34);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(0, horizonY + 28, w, 6);

    // Far side straight steel bridge railing (STRICTLY straight, ZERO arches!)
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, horizonY - 26);
    ctx.lineTo(w, horizonY - 26);
    ctx.moveTo(0, horizonY - 11);
    ctx.lineTo(w, horizonY - 11);
    ctx.stroke();

    const postStep = 44;
    const postStart = -((scrollPx * 0.88) % postStep);
    ctx.lineWidth = 2;
    for (let px = postStart; px < w + postStep; px += postStep) {
      ctx.beginPath();
      ctx.moveTo(px, horizonY - 26);
      ctx.lineTo(px, horizonY + 2);
      ctx.stroke();
    }

    // Bridge lampposts on far curb
    const lampStep = 340;
    const lampStart = -((scrollPx * 0.88) % lampStep);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    for (let lx = lampStart; lx < w + lampStep; lx += lampStep) {
      ctx.beginPath();
      ctx.moveTo(lx, horizonY + 2);
      ctx.lineTo(lx, horizonY - 122);
      ctx.lineTo(lx + 18, horizonY - 132);
      ctx.stroke();
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.ellipse(lx + 21, horizonY - 131, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (surface === 'CITADEL_STONE_ROAD') {
    // Heritage stone-trimmed sidewalk
    ctx.fillStyle = '#D5C7AC';
    ctx.fillRect(0, horizonY, w, 38);
    ctx.fillStyle = '#A89779';
    ctx.fillRect(0, horizonY + 34, w, 5);
  } else {
    // Clean sunlit Hue urban/campus sidewalk
    ctx.fillStyle = '#E2D8C2';
    ctx.fillRect(0, horizonY, w, 38);
    ctx.fillStyle = '#B8AD95';
    ctx.fillRect(0, horizonY + 34, w, 5);
  }

  // Main roadway surface
  const roadTop = horizonY + 36;
  const roadH = h - roadTop;
  const roadGrad = ctx.createLinearGradient(0, roadTop, 0, h);
  if (surface === 'CONCRETE_BRIDGE_DECK') {
    roadGrad.addColorStop(0, '#5B6777');
    roadGrad.addColorStop(0.55, '#475569');
    roadGrad.addColorStop(1, '#334155');
  } else if (surface === 'CITADEL_STONE_ROAD') {
    roadGrad.addColorStop(0, '#5E6268');
    roadGrad.addColorStop(0.5, '#4B5056');
    roadGrad.addColorStop(1, '#373C42');
  } else {
    roadGrad.addColorStop(0, '#475467');
    roadGrad.addColorStop(0.55, '#344054');
    roadGrad.addColorStop(1, '#232D3B');
  }
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, roadTop, w, roadH);

  // Subtle sunlit road sheen
  ctx.fillStyle = 'rgba(255, 248, 225, 0.06)';
  ctx.fillRect(0, roadTop + 4, w, 32);

  // Dashed lane divider synced strictly to worldScrollPx
  const laneY = roadTop + Math.round(roadH * 0.44);
  const dashStep = 128;
  const dashStart = -(scrollPx % dashStep);
  ctx.fillStyle = surface === 'BOULEVARD_ASPHALT' ? '#FDE68A' : '#F1F5F9';
  for (let dx = dashStart; dx < w + dashStep; dx += dashStep) {
    ctx.fillRect(dx, laneY, 68, 7);
  }

  // Edge solid guide line
  ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.fillRect(0, roadTop + 12, w, 3);

  // On T09 (Ngọ Môn drop-off approach): draw clear pedestrian drop-off bay & stop bar ahead of the plaza!
  if (scene.isPedestrianDropoffApproach && sceneProgress > 0.45) {
    const appear = Math.min(1, (sceneProgress - 0.45) / 0.45);
    const stopBarX = w * (1.18 - appear * 0.52);

    ctx.save();
    // Stone-bordered pedestrian curb ahead (clearly marking where vehicles MUST stop!)
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(stopBarX, roadTop + 14, 14, roadH - 36);

    // Pedestrian crosswalk stripes toward Quảng trường Ngọ Môn
    ctx.fillStyle = 'rgba(255, 253, 244, 0.86)';
    for (let sy = roadTop + 26; sy < h - 42; sy += 34) {
      ctx.fillRect(stopBarX + 26, sy, 58, 18);
    }

    // Drop-off sign plaque
    ctx.fillStyle = '#164E3F';
    ctx.strokeStyle = '#F5C451';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(stopBarX - 10, horizonY - 58, 178, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF5';
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ĐIỂM DỪNG · QUẢNG TRƯỜNG NGỌ MÔN', stopBarX + 79, horizonY - 41);
    ctx.restore();
  }
}

/**
 * Layer 4 Foreground Occlusion Masks:
 * - T07 Cầu Phú Xuân: crisp straight galvanized bridge railing passing in front of the lower road/wheels
 * - T08 Cửa Ngăn: antique brick arched tunnel vault overhead + natural depth occlusion
 * - Other scenes: gentle roadside foliage/palms/shade trees passing in foreground
 */
function drawForegroundOcclusion(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scrollPx: number,
  scene: TravelSceneConfig,
  sceneProgress: number,
): void {
  // 1. T07 Cầu Phú Xuân foreground straight galvanized bridge railing (STRICTLY NO arches!)
  if (scene.foregroundMasks.includes('PHU_XUAN_STRAIGHT_RAILING')) {
    ctx.save();
    const railTop = h - 108;
    const railBottom = h - 16;

    // Subtle bridge sidewalk edge at very bottom
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, h - 22, w, 22);

    // Straight top & middle galvanized rails
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(0, railTop, w, 9);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, railTop, w, 3);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(0, railTop + 42, w, 5);

    // Repeating vertical straight balusters scrolling faster in foreground parallax
    const balusterStep = 46;
    const bStart = -((scrollPx * 1.24) % balusterStep);
    ctx.fillStyle = '#64748B';
    for (let bx = bStart; bx < w + balusterStep; bx += balusterStep) {
      ctx.fillRect(bx, railTop + 6, 5, railBottom - railTop);
    }

    // Heavier concrete/steel bridge railing stanchions
    const pillarStep = 276;
    const pStart = -((scrollPx * 1.24) % pillarStep);
    for (let px = pStart; px < w + pillarStep; px += pillarStep) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(px - 6, railTop - 4, 14, railBottom - railTop + 8);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(px - 4, railTop - 4, 4, railBottom - railTop + 8);
    }
    ctx.restore();
    return;
  }

  // 2. T08 Cửa Ngăn (ĐT8B) vaulted brick Citadel gate passing cleanly in front of the vehicle
  if (scene.foregroundMasks.includes('CUA_NGAN_BRICK_ARCH')) {
    // Arch sweeps from right -> left across screen as vehicle enters Cửa Ngăn (progress 0.34 -> 0.84)
    if (sceneProgress >= 0.32 && sceneProgress <= 0.86) {
      const t = (sceneProgress - 0.32) / 0.54;
      const archCenterX = w * (1.26 - t * 1.54);
      const wallWidth = 380;
      const archRadius = 152;
      const archSpringY = 582;

      ctx.save();
      // Left & right weathered brick fortress pillars framing the arched passage
      ctx.fillStyle = '#5D5248';
      ctx.strokeStyle = '#3B332C';
      ctx.lineWidth = 3;

      // Upper brick mass with circular arch cut-out
      ctx.beginPath();
      ctx.rect(archCenterX - wallWidth / 2, 130, wallWidth, h - 130);
      // Cut out arched roadway opening so vehicle drives cleanly THROUGH Cửa Ngăn!
      ctx.moveTo(archCenterX - archRadius, h);
      ctx.lineTo(archCenterX - archRadius, archSpringY);
      ctx.arc(archCenterX, archSpringY, archRadius, Math.PI, 0, false);
      ctx.lineTo(archCenterX + archRadius, h);
      ctx.closePath();
      ctx.fill('evenodd');

      // Brick course highlights & mossy weathered texture
      ctx.strokeStyle = 'rgba(214, 198, 174, 0.22)';
      ctx.lineWidth = 2;
      for (let by = 165; by < archSpringY - 30; by += 26) {
        ctx.beginPath();
        ctx.moveTo(archCenterX - wallWidth / 2 + 12, by);
        ctx.lineTo(archCenterX + wallWidth / 2 - 12, by);
        ctx.stroke();
      }

      // Curved brick voussoirs outlining the Cửa Ngăn arch
      ctx.strokeStyle = '#8C7A68';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(archCenterX, archSpringY, archRadius + 5, Math.PI, 0, false);
      ctx.stroke();

      // Traditional Vietnamese tiled watch-pavilion eaves crowning Cửa Ngăn
      ctx.fillStyle = '#9E3E2A';
      ctx.beginPath();
      ctx.moveTo(archCenterX - wallWidth * 0.56, 148);
      ctx.quadraticCurveTo(archCenterX, 78, archCenterX + wallWidth * 0.56, 148);
      ctx.lineTo(archCenterX + wallWidth * 0.46, 166);
      ctx.lineTo(archCenterX - wallWidth * 0.46, 166);
      ctx.closePath();
      ctx.fill();

      // Stone nameplate above Cửa Ngăn arch
      ctx.fillStyle = '#D6CBB8';
      ctx.fillRect(archCenterX - 72, 315, 144, 42);
      ctx.strokeStyle = '#4B4138';
      ctx.lineWidth = 2;
      ctx.strokeRect(archCenterX - 72, 315, 144, 42);
      ctx.fillStyle = '#3B3027';
      ctx.font = '900 16px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CỬA NGĂN', archCenterX, 336);
      ctx.restore();
    }
  }

  // 3. Soft roadside foreground foliage / palm fronds / ancient tree canopy silhouettes
  const foliageStep = 640;
  const fStart = -((scrollPx * 1.32) % foliageStep);
  ctx.save();
  for (let fx = fStart; fx < w + foliageStep; fx += foliageStep) {
    // Low roadside ornamental shrubs along bottom edge (never hides vehicle!)
    ctx.fillStyle = 'rgba(26, 78, 52, 0.72)';
    ctx.beginPath();
    ctx.arc(fx + 60, h + 10, 52, Math.PI, 0);
    ctx.arc(fx + 112, h + 16, 40, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = 'rgba(49, 122, 76, 0.65)';
    ctx.beginPath();
    ctx.arc(fx + 82, h + 12, 34, Math.PI, 0);
    ctx.fill();

    // High overhanging shade branch at top edge on tree-lined streets (T05, T08, T09)
    if (
      scene.foregroundMasks.includes('URBAN_SHADE_TREES') ||
      scene.foregroundMasks.includes('CITADEL_ANCIENT_TREES')
    ) {
      ctx.fillStyle = 'rgba(28, 86, 54, 0.36)';
      ctx.beginPath();
      ctx.arc(fx + 220, -14, 72, 0, Math.PI);
      ctx.arc(fx + 290, -22, 58, 0, Math.PI);
      ctx.fill();
    }
  }
  ctx.restore();
}

export interface RenderTravelFrameParams {
  ctx: CanvasRenderingContext2D;
  snapshot: TravelTickSnapshot;
  cameraState: TravelCameraState;
  vehicle: VehicleRuntimeState;
  avatarProfile: UnifiedAvatarProfile;
  viewMode: VehicleViewMode;
  cssW: number;
  cssH: number;
  dpr: number;
  projOffsetX: number;
  projOffsetY: number;
  projScale: number;
  nowMs: number;
  debugTrajectoryEnabled?: boolean;
  debugTrailPoints?: readonly WorldPoint2D[];
}

/**
 * Renders one crisp HiDPI 4-layer frame of the V13.1 Real Hue Journey.
 */
export function renderTravelSceneFrame({
  ctx,
  snapshot,
  cameraState,
  vehicle,
  avatarProfile,
  viewMode,
  cssW,
  cssH,
  dpr,
  projOffsetX,
  projOffsetY,
  projScale,
  nowMs,
  debugTrajectoryEnabled = false,
  debugTrailPoints = [],
}: RenderTravelFrameParams): WorldPoint2D | null {
  const w = TRAVEL_LOGICAL_WIDTH;
  const h = TRAVEL_LOGICAL_HEIGHT;
  let lastPose: WorldPoint2D | null = null;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, cssW, cssH);

  ctx.save();
  ctx.translate(projOffsetX, projOffsetY);
  ctx.scale(projScale, projScale);

  const { scene, nextScene, sceneProgress, transitionBlend, worldScrollPx } = snapshot;

  // V14.0/V16.0 Unified spline path-following renderer across all Hue scenes
  if (scene.worldGeometry) {
    lastPose = renderIsometricPilotScene(ctx, {
      scene,
      worldGeometry: scene.worldGeometry,
      snapshot,
      cameraState,
      avatarProfile,
      viewMode,
      nowMs,
      debugTrajectoryEnabled,
      debugTrailPoints,
    });
  } else {
    // Legacy camera transform for non-pilot scenes (Phase 3 rollout pending)
    ctx.save();
    ctx.translate(w * 0.5, h * 0.56);
    ctx.scale(cameraState.zoom, cameraState.zoom);
    ctx.translate(-w * 0.5 - cameraState.panX, -h * 0.56 - cameraState.panY);

    const horizonY = scene.scaleProfile.roadHorizonY;
    const plateHeight = horizonY + 46;

    // === LAYER 1: FAR BACKGROUND SKY & FALLBACK ===
    drawWarmDaylightFallback(ctx, w, horizonY, scene);

    // === LAYER 2: HAND-PAINTED SCENE PLATE WITH SEAMLESS CROSS-TRANSITION ===
    const activePlate = getTravelSceneImage(scene.sceneId);
    if (activePlate) {
      drawPanoramicPlate(
        ctx,
        activePlate,
        -40,
        -20,
        w + 80,
        plateHeight + 20,
        sceneProgress,
        scene.scaleProfile.plateAnchorY,
        1,
      );
    }

    if (nextScene && !nextScene.worldGeometry && transitionBlend > 0.005) {
      const nextPlate = getTravelSceneImage(nextScene.sceneId);
      if (nextPlate) {
        drawPanoramicPlate(
          ctx,
          nextPlate,
          -40,
          -20,
          w + 80,
          nextScene.scaleProfile.roadHorizonY + 66,
          0,
          nextScene.scaleProfile.plateAnchorY,
          transitionBlend,
        );
      }
    }

    drawAtmosphericClouds(ctx, w, worldScrollPx);

    if (scene.isBridgeCrossing || (nextScene?.isBridgeCrossing && transitionBlend > 0.1)) {
      const riverAlpha = scene.isBridgeCrossing ? 1 - transitionBlend : transitionBlend;
      drawPhuXuanRiverShimmer(ctx, w, horizonY, nowMs, worldScrollPx, riverAlpha);
    }

    // === LAYER 3: GROUND ROAD & UNIFIED VEHICLE + STUDENT AVATAR ===
    drawRoadSurface(ctx, w, h, horizonY, worldScrollPx, scene.roadSurface, scene, sceneProgress);

    const curveOffsetY =
      Math.sin(sceneProgress * Math.PI) * scene.vehiclePath.lateralCurvePx;
    const speedBob =
      snapshot.effectiveSpeedFactor > 0.12
        ? Math.sin(nowMs * 0.017) * (1.4 * snapshot.effectiveSpeedFactor)
        : 0;

    const vehicleX =
      scene.vehiclePath.startX +
      (scene.vehiclePath.endX - scene.vehiclePath.startX) * sceneProgress;
    const vehicleY = scene.scaleProfile.vehicleLaneY + curveOffsetY + speedBob;

    if (viewMode === 'EXTERIOR_FOLLOW') {
      drawVehicle2D(
        ctx,
        {
          ...vehicle,
          x: vehicleX,
          y: vehicleY,
          facingRight: true,
          wheelAngleRad: worldScrollPx * 0.048,
          doorOpenProgress: 0,
          passengerBoarded: true,
        },
        scene.scaleProfile.vehicleScale,
        avatarProfile,
      );
    }

    // === LAYER 4: FOREGROUND OCCLUSION MASKS ===
    drawForegroundOcclusion(ctx, w, h, worldScrollPx, scene, sceneProgress);

    if (cameraState.tunnelDarkness > 0.01) {
      ctx.fillStyle = `rgba(24, 18, 12, ${cameraState.tunnelDarkness.toFixed(3)})`;
      ctx.fillRect(-60, -60, w + 120, h + 120);
    }

    ctx.restore();
  }

  // V21.0 §13 Illustrated 2D First-Person Vehicle Cabin / Handlebar / Dragon Boat Prow View
  if (viewMode === 'INTERIOR_WINDOW' && !scene.worldGeometry) {
    renderFirstPersonVehicleCabin2D(ctx, {
      mode: snapshot.mode,
      w,
      h,
      nowMs,
      speedFactor: snapshot.effectiveSpeedFactor,
    });
  }

  ctx.restore();
  return lastPose;
}

export interface PerspectiveRoadProjectionResult {
  vanishX: number;
  horizonY: number;
  roadHalfWidthBottom: number;
  roadHalfWidthHorizon: number;
  curveBias: number;
}

/**
 * Computes bounded vanishing-point road projection for first-person Hue transit scenes
 * across straight avenues, bridges (Cầu Phú Xuân), gates (Cửa Ngăn), and roundabouts (Ngã Sáu).
 */
export function computePerspectiveRoadProjection(params: {
  w: number;
  h: number;
  scene: { title?: string; roadName?: string; isBridgeCrossing?: boolean };
  sceneProgress: number;
}): PerspectiveRoadProjectionResult {
  const { w, h, scene, sceneProgress } = params;
  const t = Math.max(0, Math.min(1, sceneProgress));
  const label = `${scene.title ?? ''} ${scene.roadName ?? ''}`.toLowerCase();
  const isRoundabout =
    label.includes('vòng xuyến') || label.includes('ngã sáu') || label.includes('bùng binh');

  let curveBias = 0;
  if (scene.isBridgeCrossing) {
    curveBias = Math.sin(t * Math.PI) * 0.06;
  } else if (isRoundabout) {
    curveBias = Math.sin(t * Math.PI) * 0.65;
  } else {
    curveBias = Math.sin(t * Math.PI) * 0.08;
  }

  const vanishX = w * 0.5 + curveBias * (w * 0.14);
  const horizonY = h * 0.44;
  const roadHalfWidthHorizon = Math.max(14, w * 0.022);
  const roadHalfWidthBottom = Math.max(roadHalfWidthHorizon * 10, w * 0.36);

  return {
    vanishX,
    horizonY,
    roadHalfWidthBottom,
    roadHalfWidthHorizon,
    curveBias,
  };
}
