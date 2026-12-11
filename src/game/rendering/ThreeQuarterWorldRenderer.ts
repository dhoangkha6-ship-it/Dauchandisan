import type { SceneTransitionState } from '../core/SceneTransitionManager';
import type {
  NearbyInteractiveMatch,
  RuntimeLivingNpc,
  SpatialPlayerState,
  Vec2M,
  WorldObjectBlueprint,
  WorldPortalBlueprint,
  WorldSceneBlueprint,
} from '../world/SpatialWorldEngine';
import type { RenderableHitTarget } from './PerspectiveWorldRenderer';

/**
 * MASTER PROMPT V28.0 §03, §05, §06, §09, §10, §11 — Premium Hand-Painted 3/4 2D Adventure RPG Renderer.
 *
 * Uses the exact same WorldSceneBlueprint, SpatialPlayerState, swept collision, and LivingNPCStateMachine
 * as PerspectiveWorldRenderer — zero duplicate engines — while giving students a rich 3/4 RPG view where:
 * - Their customized 2D student avatar (FPT polo / Áo dài / Nón lá / hair / skin / walk cycle) is visible
 * - All architecture, furniture, market stalls, trees, ponds, NPCs, and the player are strictly depth-sorted by foot Z
 * - Click-to-walk unprojects directly onto the 3/4 ground plane
 */

export interface PlayerAvatarAppearance2D {
  displayName?: string;
  gender?: 'MALE' | 'FEMALE';
  skinColor: string;
  hairColor: string;
  hairStyleId?: string;
  shirtColor: string;
  pantsColor: string;
  hasAoDai?: boolean;
  aoDaiColor?: string;
  hasConicalHat?: boolean;
}

export interface ThreeQuarterCameraMetrics {
  pixelsPerMeterX: number;
  pixelsPerMeterZ: number;
  cameraWorldX: number;
  cameraWorldZ: number;
  originX: number;
  originY: number;
}

export interface ThreeQuarterRenderParams {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  scene: WorldSceneBlueprint;
  player: SpatialPlayerState;
  playerAvatar: PlayerAvatarAppearance2D;
  npcs: readonly RuntimeLivingNpc[];
  nearbyMatch: NearbyInteractiveMatch | null;
  transition: SceneTransitionState;
  nowMs: number;
  walkRipple: { x: number; z: number; startedAt: number } | null;
  highlightedHotspotIds?: readonly string[];
  completedHotspotIds?: readonly string[];
}

export function computeThreeQuarterCamera(
  w: number,
  h: number,
  scene: WorldSceneBlueprint,
  player: SpatialPlayerState,
): ThreeQuarterCameraMetrics {
  // V28.4 §8-9 — True Fullscreen RPG Camera:
  // Ensure the world fills 100% of viewport width & height edge-to-edge (ZERO empty side margins!)
  // while maintaining authentic 3/4 RPG aspect ratio (0.72 foreshortening) and smooth player follow.
  const minCoverX = w / Math.max(8, scene.widthM);
  const minCoverZ = (h * 0.78) / Math.max(8, scene.depthM * 0.72);
  const targetComfortScale = Math.max(76, Math.min(128, Math.max(minCoverX, minCoverZ)));
  const pixelsPerMeterX = targetComfortScale;
  const pixelsPerMeterZ = pixelsPerMeterX * 0.72; // Classic 3/4 RPG foreshortening (never stretched!)

  const halfVisW = (w * 0.5) / pixelsPerMeterX;
  const halfVisZ = (h * 0.39) / pixelsPerMeterZ;

  const cameraWorldX =
    scene.widthM <= halfVisW * 2
      ? scene.widthM * 0.5
      : Math.max(halfVisW, Math.min(scene.widthM - halfVisW, player.x));

  const cameraWorldZ =
    scene.depthM <= halfVisZ * 2
      ? scene.depthM * 0.5
      : Math.max(halfVisZ, Math.min(scene.depthM - halfVisZ, player.z));

  const originX = w * 0.5 - cameraWorldX * pixelsPerMeterX;
  const originY = Math.min(h * 0.22, h * 0.60 - cameraWorldZ * pixelsPerMeterZ);

  return {
    pixelsPerMeterX,
    pixelsPerMeterZ,
    cameraWorldX,
    cameraWorldZ,
    originX,
    originY,
  };
}

export function projectThreeQuarter(
  wx: number,
  wz: number,
  wy: number,
  cam: ThreeQuarterCameraMetrics,
): { x: number; y: number } {
  return {
    x: cam.originX + wx * cam.pixelsPerMeterX,
    y: cam.originY + wz * cam.pixelsPerMeterZ - wy * cam.pixelsPerMeterX * 0.78,
  };
}

export function unprojectThreeQuarterClickToWorld(
  screenX: number,
  screenY: number,
  w: number,
  h: number,
  scene: WorldSceneBlueprint,
  player: SpatialPlayerState,
): Vec2M {
  const cam = computeThreeQuarterCamera(w, h, scene, player);
  const wx = (screenX - cam.originX) / cam.pixelsPerMeterX;
  const wz = (screenY - cam.originY) / cam.pixelsPerMeterZ;
  return {
    x: Math.max(0.8, Math.min(scene.widthM - 0.8, wx)),
    z: Math.max(0.8, Math.min(scene.depthM - 0.8, wz)),
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function drawWorldBackdropAndFloor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: WorldSceneBlueprint,
  cam: ThreeQuarterCameraMetrics,
  nowMs: number,
): void {
  const { theme } = scene;

  // 1. Atmospheric sunlit backdrop surrounding the world bounds
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, theme.skyTop);
  bgGrad.addColorStop(0.5, theme.skyBottom);
  bgGrad.addColorStop(1, shadeHex(theme.floorBase, 0.78));
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const tl = projectThreeQuarter(0, 0, 0, cam);
  const br = projectThreeQuarter(scene.widthM, scene.depthM, 0, cam);
  const floorW = br.x - tl.x;
  const floorH = br.y - tl.y;

  // 2. Vertical Back Architectural Wall (standing cleanly perpendicular to floor!)
  const wallH = cam.pixelsPerMeterX * (theme.isIndoor ? 2.65 : 1.75);
  const wallGrad = ctx.createLinearGradient(0, tl.y - wallH, 0, tl.y);
  wallGrad.addColorStop(0, shadeHex(theme.wallColor, 1.04));
  wallGrad.addColorStop(1, shadeHex(theme.wallColor, 0.88));
  ctx.fillStyle = wallGrad;
  ctx.fillRect(tl.x, tl.y - wallH, floorW, wallH);

  // Wall crown molding & baseboard trim
  ctx.fillStyle = theme.wallTrim;
  ctx.fillRect(tl.x, tl.y - wallH, floorW, 7);
  ctx.fillRect(tl.x, tl.y - 10, floorW, 10);

  if (theme.isIndoor) {
    // Sunlit modern FPT School glass windows / vertical mullions along upper back wall
    const winCount = Math.max(3, Math.floor(scene.widthM / 4.2));
    const margin = floorW * 0.06;
    const gap = 16;
    const winW = (floorW - margin * 2 - gap * (winCount - 1)) / winCount;
    const winH = wallH * 0.56;
    const winY = tl.y - wallH * 0.8;

    for (let i = 0; i < winCount; i += 1) {
      const wx = tl.x + margin + i * (winW + gap);
      const glassGrad = ctx.createLinearGradient(wx, winY, wx, winY + winH);
      glassGrad.addColorStop(0, '#BAE6FD');
      glassGrad.addColorStop(0.65, '#E0F2FE');
      glassGrad.addColorStop(1, '#FEF9C3');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(wx, winY, winW, winH);

      // Diagonal glass reflection sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.moveTo(wx + winW * 0.12, winY);
      ctx.lineTo(wx + winW * 0.34, winY);
      ctx.lineTo(wx + winW * 0.18, winY + winH);
      ctx.lineTo(wx, winY + winH);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = theme.wallTrim;
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, winY, winW, winH);
    }
  } else {
    // Outdoor Hue heritage horizon: distant misty Ngự Bình hills + layered garden trees peeking over wall
    ctx.fillStyle = 'rgba(84, 134, 118, 0.36)';
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y - 10);
    ctx.quadraticCurveTo(tl.x + floorW * 0.22, tl.y - wallH * 0.92, tl.x + floorW * 0.48, tl.y - wallH * 0.34);
    ctx.quadraticCurveTo(tl.x + floorW * 0.74, tl.y - wallH * 0.98, tl.x + floorW, tl.y - wallH * 0.25);
    ctx.lineTo(tl.x + floorW, tl.y - 10);
    ctx.closePath();
    ctx.fill();

    // Lush hand-painted garden trees & bamboo peeking above the courtyard wall
    for (let tx = tl.x + 48; tx < tl.x + floorW - 36; tx += 140) {
      const sway = Math.sin(nowMs * 0.0016 + tx * 0.02) * 2;
      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.ellipse(tx + sway, tl.y - 46, 36, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(tx - 8 + sway, tl.y - 54, 20, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Weathered Hue terracotta courtyard wall with curved Vietnamese roof eaves (ngói âm dương)
    ctx.fillStyle = shadeHex(theme.wallColor, 0.94);
    ctx.fillRect(tl.x, tl.y - 38, floorW, 38);
    ctx.fillStyle = '#9A3412';
    ctx.fillRect(tl.x - 6, tl.y - 48, floorW + 12, 12);
    // Scalloped terracotta roof tile ridges
    ctx.fillStyle = '#C2410C';
    for (let rx = tl.x; rx < tl.x + floorW - 8; rx += 16) {
      ctx.beginPath();
      ctx.arc(rx + 8, tl.y - 36, 7, 0, Math.PI);
      ctx.fill();
    }
    // Warm hanging Hue silk lanterns along the eaves
    for (let lx = tl.x + floorW * 0.2; lx <= tl.x + floorW * 0.82; lx += floorW * 0.3) {
      const lSway = Math.sin(nowMs * 0.0024 + lx) * 1.8;
      ctx.strokeStyle = '#7C2D12';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx, tl.y - 36);
      ctx.lineTo(lx + lSway, tl.y - 24);
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(lx + lSway, tl.y - 17, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(lx + lSway - 3, tl.y - 26, 6, 3);
      ctx.fillRect(lx + lSway - 3, tl.y - 9, 6, 3);
    }
  }

  // 3. Hand-Painted Ground Floor (warm honey wood planks indoors / staggered terracotta brick courtyard outdoors — ZERO checkerboard!)
  ctx.save();
  ctx.beginPath();
  ctx.rect(tl.x, tl.y, floorW, floorH);
  ctx.clip();

  const floorGrad = ctx.createRadialGradient(
    tl.x + floorW * 0.5,
    tl.y + floorH * 0.42,
    floorW * 0.08,
    tl.x + floorW * 0.5,
    tl.y + floorH * 0.5,
    floorW * 0.72,
  );
  floorGrad.addColorStop(0, shadeHex(theme.floorBase, 1.07));
  floorGrad.addColorStop(0.65, theme.floorBase);
  floorGrad.addColorStop(1, shadeHex(theme.floorBase, 0.88));
  ctx.fillStyle = floorGrad;
  ctx.fillRect(tl.x, tl.y, floorW, floorH);

  if (theme.isIndoor) {
    // Soft horizontal honey-wood / sunlit architectural floor seams (NO checkerboard!)
    const rowStep = Math.max(22, cam.pixelsPerMeterZ * 0.9);
    ctx.strokeStyle = 'rgba(72, 52, 30, 0.07)';
    ctx.lineWidth = 1;
    for (let y = tl.y + rowStep; y < tl.y + floorH; y += rowStep) {
      ctx.beginPath();
      ctx.moveTo(tl.x, y);
      ctx.lineTo(tl.x + floorW, y);
      ctx.stroke();
    }
    // Subtle heritage welcome runner mat down the center
    const rugW = floorW * 0.24;
    const rugX = tl.x + (floorW - rugW) * 0.5;
    ctx.fillStyle = 'rgba(22, 78, 63, 0.1)';
    drawRoundedRect(ctx, rugX, tl.y + 22, rugW, floorH - 44, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    // Staggered warm Hue courtyard brick-bond lines (organic hand-painted feel, ZERO checkerboard!)
    const brickH = Math.max(24, cam.pixelsPerMeterZ * 0.85);
    const brickW = brickH * 2.1;
    ctx.strokeStyle = 'rgba(92, 58, 32, 0.1)';
    ctx.lineWidth = 1;
    let rowIdx = 0;
    for (let y = tl.y + brickH; y < tl.y + floorH; y += brickH) {
      ctx.beginPath();
      ctx.moveTo(tl.x, y);
      ctx.lineTo(tl.x + floorW, y);
      ctx.stroke();
      const offset = (rowIdx % 2) * (brickW * 0.5);
      for (let x = tl.x + offset; x < tl.x + floorW; x += brickW) {
        ctx.beginPath();
        ctx.moveTo(x, y - brickH);
        ctx.moveTo(x, y - brickH);
        ctx.moveTo(x, y - brickH);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      rowIdx += 1;
    }
    // Hand-painted stone stepping slabs down the central courtyard walkway
    const cxPath = tl.x + floorW * 0.5;
    for (let sy = tl.y + 42; sy < tl.y + floorH - 36; sy += 56) {
      ctx.fillStyle = 'rgba(255, 248, 232, 0.26)';
      ctx.strokeStyle = 'rgba(120, 86, 48, 0.16)';
      ctx.lineWidth = 1.2;
      drawRoundedRect(ctx, cxPath - 44, sy, 88, 34, 9);
      ctx.fill();
      ctx.stroke();
    }
    // Hand-painted lush garden grass border along back wall
    ctx.fillStyle = '#3F7D4C';
    ctx.fillRect(tl.x, tl.y, floorW, 14);
    for (let gx = tl.x + 24; gx < tl.x + floorW - 20; gx += 68) {
      ctx.fillStyle = '#2E6B3E';
      ctx.beginPath();
      ctx.arc(gx, tl.y + 10, 13, Math.PI, 0);
      ctx.arc(gx + 15, tl.y + 12, 9, Math.PI, 0);
      ctx.fill();
    }
  }

  // Indoor diagonal sunlight floor shafts or outdoor soft stone central pathway
  if (theme.isIndoor) {
    ctx.fillStyle = 'rgba(255, 248, 214, 0.14)';
    for (let i = 0; i < 3; i += 1) {
      const sx = tl.x + floorW * (0.14 + i * 0.3);
      ctx.beginPath();
      ctx.moveTo(sx, tl.y);
      ctx.lineTo(sx + floorW * 0.15, tl.y);
      ctx.lineTo(sx + floorW * 0.25, tl.y + floorH * 0.62);
      ctx.lineTo(sx + floorW * 0.08, tl.y + floorH * 0.62);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Subtle sunlit walkway down center leading toward landmark
    const pathLeft = projectThreeQuarter(scene.widthM * 0.38, 0, 0, cam).x;
    const pathRight = projectThreeQuarter(scene.widthM * 0.62, 0, 0, cam).x;
    ctx.fillStyle = 'rgba(255, 246, 224, 0.22)';
    ctx.fillRect(pathLeft, tl.y, pathRight - pathLeft, floorH);
  }

  // Soft ambient occlusion strip along wall-floor junction
  const aoGrad = ctx.createLinearGradient(0, tl.y, 0, tl.y + 24);
  aoGrad.addColorStop(0, 'rgba(18, 28, 24, 0.22)');
  aoGrad.addColorStop(1, 'rgba(18, 28, 24, 0)');
  ctx.fillStyle = aoGrad;
  ctx.fillRect(tl.x, tl.y, floorW, 24);
  ctx.restore();

  // Crisp outer world frame border
  ctx.strokeStyle = theme.wallTrim;
  ctx.lineWidth = 3;
  ctx.strokeRect(tl.x, tl.y, floorW, floorH);

  // Subtle floating dust / sunlit petals
  ctx.fillStyle = 'rgba(255, 250, 224, 0.35)';
  for (let i = 0; i < 8; i += 1) {
    const px = tl.x + ((i * 197 + nowMs * 0.012) % Math.max(80, floorW));
    const py = tl.y + ((i * 89 + Math.sin(nowMs * 0.0014 + i) * 18) % Math.max(60, floorH));
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPortal3Q(
  ctx: CanvasRenderingContext2D,
  portal: WorldPortalBlueprint,
  cam: ThreeQuarterCameraMetrics,
  isNear: boolean,
  nowMs: number,
): RenderableHitTarget {
  const base = projectThreeQuarter(portal.x, portal.z, 0, cam);
  const pw = Math.max(54, portal.widthM * cam.pixelsPerMeterX);
  const ph = Math.max(64, portal.heightM * cam.pixelsPerMeterX * 0.68);
  const left = base.x - pw / 2;
  const top = base.y - ph;

  ctx.save();
  // Ground welcome glow mat
  const pulse = 0.88 + Math.sin(nowMs * 0.005) * 0.12;
  ctx.fillStyle = isNear ? 'rgba(245, 184, 46, 0.34)' : 'rgba(245, 184, 46, 0.16)';
  ctx.beginPath();
  ctx.ellipse(base.x, base.y + 4, pw * 0.56 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  if (portal.kind === 'ARCHWAY') {
    // Authentic Vietnamese Hue brick archway with terracotta eaves
    ctx.fillStyle = '#6B584A';
    ctx.strokeStyle = '#3E3128';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, left - 12, top - 10, pw + 24, ph + 10, 8);
    ctx.fill();
    ctx.stroke();

    // Inner dark vaulted passage
    ctx.fillStyle = '#231C18';
    ctx.beginPath();
    ctx.moveTo(left + 6, base.y);
    ctx.lineTo(left + 6, top + ph * 0.42);
    ctx.arc(base.x, top + ph * 0.42, pw * 0.5 - 6, Math.PI, 0, false);
    ctx.lineTo(left + pw - 6, base.y);
    ctx.closePath();
    ctx.fill();

    // Curved terracotta tiled roof above archway
    ctx.fillStyle = '#A8382B';
    ctx.beginPath();
    ctx.moveTo(left - 24, top - 4);
    ctx.quadraticCurveTo(base.x, top - 34, left + pw + 24, top - 4);
    ctx.lineTo(left + pw + 14, top + 6);
    ctx.lineTo(left - 14, top + 6);
    ctx.closePath();
    ctx.fill();
  } else {
    // Glass / wooden door portal frame
    ctx.fillStyle = portal.accentColor;
    ctx.strokeStyle = '#1E3A32';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, left, top, pw, ph, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    drawRoundedRect(ctx, left + 7, top + 7, pw - 14, ph - 14, 4);
    ctx.fill();

    // Door handles
    ctx.fillStyle = '#F5B82E';
    ctx.fillRect(base.x - 5, top + ph * 0.46, 3, 14);
    ctx.fillRect(base.x + 2, top + ph * 0.46, 3, 14);
  }

  // Crisp sign plaque
  const label = portal.label;
  ctx.font = '700 11.5px "Be Vietnam Pro", sans-serif';
  const tw = ctx.measureText(label).width + 18;
  const bx = base.x - tw / 2;
  const by = top - 30;
  ctx.fillStyle = isNear ? '#164E3F' : 'rgba(255, 252, 244, 0.96)';
  ctx.strokeStyle = isNear ? '#F5B82E' : '#C8B084';
  ctx.lineWidth = isNear ? 2 : 1.3;
  drawRoundedRect(ctx, bx, by, tw, 24, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isNear ? '#FFFDF5' : '#1E3B33';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, base.x, by + 12.5);
  ctx.restore();

  return {
    id: portal.id,
    hotspotId: portal.hotspotId,
    label: portal.label,
    screenX: base.x,
    screenY: base.y - ph * 0.5,
    radiusPx: Math.max(36, pw * 0.55),
    kind: 'PORTAL',
  };
}

function drawWorldObject3Q(
  ctx: CanvasRenderingContext2D,
  obj: WorldObjectBlueprint,
  cam: ThreeQuarterCameraMetrics,
  nowMs: number,
  isNear: boolean,
  isHighlighted: boolean,
  isCompleted: boolean,
): RenderableHitTarget | null {
  const halfW = obj.widthM * 0.5;
  const halfD = obj.depthM * 0.5;
  const topLeft = projectThreeQuarter(obj.x - halfW, obj.z - halfD, 0, cam);
  const botRight = projectThreeQuarter(obj.x + halfW, obj.z + halfD, 0, cam);
  const footW = Math.max(18, botRight.x - topLeft.x);
  const footD = Math.max(12, botRight.y - topLeft.y);
  const cx = (topLeft.x + botRight.x) * 0.5;
  const footY = botRight.y;
  const extrudeH = Math.max(10, obj.heightM * cam.pixelsPerMeterX * 0.62);

  ctx.save();

  const lowerLabel = obj.label.toLowerCase();
  const isDryingRack = lowerLabel.includes('giàn phơi') || lowerLabel.includes('giấy dó');

  if (isDryingRack) {
    // Hand-painted Vietnamese bamboo drying rack with 3 fluttering Làng Sình folk paintings on dó paper!
    const rackTop = topLeft.y - extrudeH * 0.72;
    const rackH = footD + extrudeH * 0.72;
    const flutter = Math.sin(nowMs * 0.003) * 2.2;

    // Ground contact shadow
    ctx.fillStyle = 'rgba(20, 30, 22, 0.22)';
    drawRoundedRect(ctx, topLeft.x + 6, topLeft.y + 6, footW, footD, 8);
    ctx.fill();

    // Vertical bamboo A-frame posts
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(topLeft.x + 8, topLeft.y);
    ctx.lineTo(topLeft.x + 8, rackTop);
    ctx.moveTo(botRight.x - 8, botRight.y);
    ctx.lineTo(botRight.x - 8, rackTop + footD);
    ctx.moveTo(topLeft.x + 8, rackTop + 6);
    ctx.lineTo(botRight.x - 8, rackTop + footD + 6);
    ctx.stroke();

    // Bamboo top pole
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, rackTop);
    ctx.lineTo(cx, footY - 10);
    ctx.stroke();

    // 3 hanging colorful Làng Sình folk paintings fluttering gently
    const sheetFills = ['#FEF3C7', '#FEE2E2', '#E0F2FE'];
    const motifColors = ['#B91C1C', '#1D4ED8', '#15803D'];
    const sheetH = Math.max(30, (rackH - 36) / 3.4);
    for (let s = 0; s < 3; s += 1) {
      const sy = rackTop + 14 + s * (sheetH + 12);
      const sx = topLeft.x + 6 + flutter * (s % 2 === 0 ? 1 : -1);
      const sw = Math.max(38, footW - 12);
      ctx.fillStyle = sheetFills[s];
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, sx, sy, sw, sheetH, 3);
      ctx.fill();
      ctx.stroke();
      // Decorative folk art emblem & border inside each sheet
      ctx.strokeStyle = motifColors[s];
      ctx.lineWidth = 1.2;
      ctx.strokeRect(sx + 4, sy + 4, sw - 8, sheetH - 8);
      ctx.fillStyle = motifColors[s];
      ctx.beginPath();
      ctx.arc(sx + sw * 0.5, sy + sheetH * 0.48, Math.min(7, sw * 0.16), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D97706';
      ctx.fillRect(sx + sw * 0.25, sy + sheetH * 0.72, sw * 0.5, 3);
    }
  } else if (obj.kind === 'WATER') {
    // Animated emerald Hue lotus pond / river with lily pads & pink lotus blossoms
    const waterGrad = ctx.createLinearGradient(topLeft.x, topLeft.y, topLeft.x, botRight.y);
    waterGrad.addColorStop(0, '#0F766E');
    waterGrad.addColorStop(0.55, '#14B8A6');
    waterGrad.addColorStop(1, '#0D9488');
    ctx.fillStyle = waterGrad;
    drawRoundedRect(ctx, topLeft.x, topLeft.y, footW, footD, 14);
    ctx.fill();

    ctx.strokeStyle = '#9CA3AF';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Animated water shimmer ripples
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i += 1) {
      const rx = topLeft.x + footW * (0.2 + i * 0.28) + Math.sin(nowMs * 0.002 + i) * 5;
      const ry = topLeft.y + footD * (0.32 + (i % 2) * 0.36);
      ctx.beginPath();
      ctx.moveTo(rx - 10, ry);
      ctx.lineTo(rx + 10, ry);
      ctx.stroke();
    }

    // Lotus pads & blossoms
    const padX = cx - footW * 0.16;
    const padY = topLeft.y + footD * 0.52;
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.ellipse(padX, padY, 10, 6, 0, 0.2, Math.PI * 1.9);
    ctx.fill();
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(padX + 2, padY - 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (obj.kind === 'TREE') {
    // Layered hand-painted tropical Vietnamese tree (NEVER a plain circle!)
    ctx.fillStyle = 'rgba(18, 32, 24, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, footY - 2, footW * 0.62, footD * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tapered woody trunk with root flare
    const trunkH = extrudeH * 0.62;
    ctx.fillStyle = '#6B4226';
    ctx.beginPath();
    ctx.moveTo(cx - 8, footY - 2);
    ctx.quadraticCurveTo(cx - 5, footY - trunkH * 0.5, cx - 4, footY - trunkH);
    ctx.lineTo(cx + 4, footY - trunkH);
    ctx.quadraticCurveTo(cx + 5, footY - trunkH * 0.5, cx + 8, footY - 2);
    ctx.closePath();
    ctx.fill();

    // Multi-tier shaded foliage clusters with warm golden top-light
    const sway = Math.sin(nowMs * 0.0018 + obj.x) * 2.2;
    const cy = footY - trunkH - 12;
    const rx = Math.max(24, footW * 0.58);
    ctx.fillStyle = '#14532D';
    ctx.beginPath();
    ctx.ellipse(cx + sway * 0.5, cy + 6, rx * 0.96, rx * 0.64, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.28 + sway, cy - 2, rx * 0.62, rx * 0.48, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + rx * 0.26 + sway, cy - 4, rx * 0.6, rx * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.1 + sway, cy - rx * 0.24, rx * 0.48, rx * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Contact shadow under architectural structure / furniture
    ctx.fillStyle = 'rgba(18, 28, 24, 0.22)';
    drawRoundedRect(ctx, topLeft.x + 4, topLeft.y + 6, footW, footD, 6);
    ctx.fill();

    // Front vertical face (extruded cleanly upward from foot footprint)
    const frontY = footY - extrudeH;
    const frontGrad = ctx.createLinearGradient(0, frontY, 0, footY);
    frontGrad.addColorStop(0, obj.primaryColor);
    frontGrad.addColorStop(1, shadeHex(obj.primaryColor, 0.78));
    ctx.fillStyle = frontGrad;
    ctx.strokeStyle = shadeHex(obj.primaryColor, 0.55);
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, topLeft.x, frontY, footW, extrudeH, 4);
    ctx.fill();
    ctx.stroke();

    // Top 3/4 face (gives unmistakable 2.5D depth!)
    const topY = topLeft.y - extrudeH;
    ctx.fillStyle = obj.roofColor ?? shadeHex(obj.primaryColor, 1.15);
    drawRoundedRect(ctx, topLeft.x, topY, footW, footD, 4);
    ctx.fill();
    ctx.stroke();

    // Kind-specific handcrafted visual details
    if (obj.kind === 'BOOKSHELF') {
      // Rows of colorful library book spines on the front face
      const colors = ['#DC2626', '#2563EB', '#D97706', '#059669', '#7C3AED', '#F59E0B'];
      const rows = Math.max(2, Math.min(4, Math.floor(extrudeH / 16)));
      for (let r = 0; r < rows; r += 1) {
        const sy = frontY + 5 + r * ((extrudeH - 10) / rows);
        ctx.fillStyle = '#4A2E1B';
        ctx.fillRect(topLeft.x + 4, sy + 10, footW - 8, 2.5);
        for (let bx = topLeft.x + 6; bx < topLeft.x + footW - 10; bx += 7) {
          ctx.fillStyle = colors[Math.abs(Math.floor(bx + r * 3)) % colors.length];
          ctx.fillRect(bx, sy, 5, 10);
        }
      }
    } else if (obj.kind === 'SHOP_STALL') {
      // Striped heritage awning canopy over market stall
      const stripes = Math.max(4, Math.floor(footW / 14));
      const sw = footW / stripes;
      for (let s = 0; s < stripes; s += 1) {
        ctx.fillStyle = s % 2 === 0 ? (obj.roofColor ?? '#B91C1C') : '#FEF3C7';
        ctx.fillRect(topLeft.x + s * sw, topY, sw, footD + 6);
      }
      ctx.strokeStyle = '#7C2D12';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(topLeft.x, topY, footW, footD + 6);
    } else if (obj.kind === 'DISPLAY_CASE') {
      // Ornate carved wooden Hue museum vitrine with diagonal glass reflections & folk scroll/artifact
      ctx.fillStyle = 'rgba(224, 242, 254, 0.62)';
      ctx.fillRect(topLeft.x + 5, frontY + 4, footW - 10, extrudeH * 0.56);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.moveTo(topLeft.x + 9, frontY + 4);
      ctx.lineTo(topLeft.x + 19, frontY + 4);
      ctx.lineTo(topLeft.x + 11, frontY + 4 + extrudeH * 0.56);
      ctx.lineTo(topLeft.x + 5, frontY + 4 + extrudeH * 0.56);
      ctx.closePath();
      ctx.fill();
      // Velvet stand & painted heritage scroll inside
      ctx.fillStyle = '#991B1B';
      ctx.fillRect(cx - 12, frontY + extrudeH * 0.42, 24, 6);
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(cx - 9, frontY + extrudeH * 0.16, 18, extrudeH * 0.28);
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.arc(cx, frontY + extrudeH * 0.29, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (obj.kind === 'COUNTER') {
      // Curved FPT orange/white reception arch + warm wood countertop highlight
      ctx.fillStyle = obj.accentColor;
      drawRoundedRect(ctx, topLeft.x + 8, frontY + extrudeH * 0.24, footW - 16, extrudeH * 0.56, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(topLeft.x + 6, topY + 3, footW - 12, 4);
      // Small decorative tabletop potted plant on right edge
      ctx.fillStyle = '#B45309';
      ctx.fillRect(topLeft.x + footW - 16, topY - 4, 8, 7);
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.arc(topLeft.x + footW - 12, topY - 7, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (obj.kind === 'ARCH_PILLAR') {
      // Fluted architectural column shading + stone capital & plinth
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(topLeft.x + footW * 0.18, frontY + 4, footW * 0.2, extrudeH - 8);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.14)';
      ctx.fillRect(topLeft.x + footW * 0.68, frontY + 4, footW * 0.22, extrudeH - 8);
      ctx.fillStyle = obj.accentColor;
      ctx.fillRect(topLeft.x - 2, frontY, footW + 4, 5);
      ctx.fillRect(topLeft.x - 2, footY - 6, footW + 4, 6);
    } else if (obj.kind === 'DESK' || obj.kind === 'WORKBENCH' || obj.kind === 'BENCH') {
      const lower = obj.label.toLowerCase();
      if (lower.includes('piano')) {
        // Grand / upright piano ivory & ebony keyboard strip
        ctx.fillStyle = '#FFFDF5';
        ctx.fillRect(topLeft.x + 6, frontY + extrudeH * 0.36, footW - 12, 9);
        ctx.fillStyle = '#111827';
        for (let kx = topLeft.x + 10; kx < topLeft.x + footW - 12; kx += 7) {
          ctx.fillRect(kx, frontY + extrudeH * 0.36, 3.5, 5.5);
        }
      } else if (lower.includes('giàn phơi') || lower.includes('giấy dó')) {
        // Bamboo drying rack with 3 colorful hanging Làng Sình folk paintings fluttering gently!
        const flutter = Math.sin(nowMs * 0.003) * 2;
        ctx.fillStyle = '#A16207';
        ctx.fillRect(topLeft.x + 4, topY + 4, footW - 8, 5);
        const sheetColors = ['#FEF3C7', '#FEE2E2', '#E0F2FE'];
        const accentColors = ['#B91C1C', '#1D4ED8', '#15803D'];
        for (let s = 0; s < 3; s += 1) {
          const sy = topY + 12 + s * (footD * 0.28);
          ctx.fillStyle = sheetColors[s];
          ctx.strokeStyle = '#92400E';
          ctx.lineWidth = 1.2;
          drawRoundedRect(ctx, topLeft.x + 8 + flutter * (s % 2 === 0 ? 1 : -1), sy, footW - 16, Math.max(16, footD * 0.22), 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = accentColors[s];
          ctx.beginPath();
          ctx.arc(cx, sy + Math.max(8, footD * 0.11), 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Artisan woodblock printing table: carved woodblock + dó paper sheet + pigment bowls (red/indigo/ochre)
        ctx.fillStyle = '#FFFDF5';
        ctx.strokeStyle = '#D6C49E';
        ctx.lineWidth = 1;
        ctx.fillRect(cx - 22, topY + footD * 0.2, 24, Math.max(12, footD * 0.56));
        ctx.strokeRect(cx - 22, topY + footD * 0.2, 24, Math.max(12, footD * 0.56));
        // Folk art red/jade woodblock motif on paper
        ctx.fillStyle = '#B91C1C';
        ctx.fillRect(cx - 17, topY + footD * 0.32, 14, 4);
        ctx.fillStyle = '#15803D';
        ctx.fillRect(cx - 15, topY + footD * 0.48, 10, 4);
        // Natural mineral pigment bowls (Đỏ son, Chàm, Vàng nghệ)
        const bowlColors = ['#DC2626', '#1D4ED8', '#D97706'];
        bowlColors.forEach((bc, bi) => {
          const bx = cx + 12 + bi * 11;
          const by = topY + footD * 0.48;
          ctx.fillStyle = '#44403C';
          ctx.beginPath();
          ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = bc;
          ctx.beginPath();
          ctx.arc(bx, by - 0.5, 3, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
  }

  // Interactive hotspot halo & anti-overlap smart label (full plaque only when near/highlighted; clean golden gem otherwise!)
  let hit: RenderableHitTarget | null = null;
  if (obj.hotspotId) {
    const pulse = 0.9 + Math.sin(nowMs * 0.006 + obj.x) * 0.1;
    if (isNear || isHighlighted) {
      ctx.strokeStyle = isCompleted ? '#10B981' : '#F5B82E';
      ctx.lineWidth = isNear ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(cx, footY + 2, footW * 0.55 * pulse, footD * 0.5 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // V28.3 §11: Strictly decouple ObjectLabel/BookTooltip from player head anchor!
    // Never float bookshelf/object labels above the player's head — show compact diegetic marker on the object
    // and only draw a non-overlapping plaque when the player is near AND the object is not a bookshelf behind the player.
    const labelY = Math.max(88, Math.min(topLeft.y - extrudeH, footY - extrudeH) - 18);
    const isBookObject = obj.kind === 'BOOKSHELF' || obj.kind === 'DISPLAY_CASE';
    if (isNear && !isBookObject) {
      const label = obj.badgeText ? `${obj.label} · ${obj.badgeText}` : obj.label;
      ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
      const tw = ctx.measureText(label).width + 16;
      const bx = cx - tw / 2;
      ctx.fillStyle = '#164E3F';
      ctx.strokeStyle = '#F5B82E';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, bx, labelY, tw, 22, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, labelY + 11.5);
    } else {
      // Compact diegetic golden diamond marker anchored strictly to the object itself (zero overlap with player head!)
      const bobY = labelY + 8 + Math.sin(nowMs * 0.004 + obj.x) * 2.5;
      ctx.fillStyle = isNear ? '#FBBF24' : isCompleted ? '#10B981' : '#F5B82E';
      ctx.strokeStyle = '#14332A';
      ctx.lineWidth = isNear ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, bobY - (isNear ? 8 : 6.5));
      ctx.lineTo(cx + (isNear ? 7 : 5.5), bobY);
      ctx.lineTo(cx, bobY + (isNear ? 8 : 6.5));
      ctx.lineTo(cx - (isNear ? 7 : 5.5), bobY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    hit = {
      id: obj.id,
      hotspotId: obj.hotspotId,
      label: obj.label,
      screenX: cx,
      screenY: footY - extrudeH * 0.5,
      radiusPx: Math.max(34, Math.max(footW, extrudeH) * 0.52),
      kind: 'OBJECT',
    };
  }

  ctx.restore();
  return hit;
}

function drawCharacterSprite3Q(
  ctx: CanvasRenderingContext2D,
  params: {
    x: number;
    y: number;
    name: string;
    roleBadge?: string;
    skinColor: string;
    hairColor: string;
    hairStyleId?: string;
    gender?: 'MALE' | 'FEMALE';
    shirtColor: string;
    pantsColor: string;
    hasAoDai?: boolean;
    aoDaiColor?: string;
    hasConicalHat?: boolean;
    facingLeft: boolean;
    facingBack: boolean;
    walkPhase: number;
    isMoving: boolean;
    isPlayer: boolean;
    isNear: boolean;
    speech?: string | null;
  },
): void {
  const {
    x,
    y,
    name,
    roleBadge,
    skinColor,
    hairColor,
    hairStyleId,
    gender,
    shirtColor,
    pantsColor,
    hasAoDai,
    aoDaiColor,
    hasConicalHat,
    facingLeft,
    facingBack,
    walkPhase,
    isMoving,
    isPlayer,
    isNear,
    speech,
  } = params;

  const swing = isMoving ? Math.sin(walkPhase) * 6 : 0;
  const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * 3.2 : Math.sin(walkPhase * 0.35) * 0.8;

  ctx.save();
  // Grounded contact shadow + subtle player golden locator ring
  if (isPlayer) {
    ctx.strokeStyle = 'rgba(245, 184, 46, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 20, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(15, 25, 22, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const bodyY = y - bob;

  // Animated legs & sneakers
  ctx.strokeStyle = pantsColor;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 5, bodyY - 18);
  ctx.lineTo(x - 5 - swing * 0.55, bodyY - 3);
  ctx.moveTo(x + 5, bodyY - 18);
  ctx.lineTo(x + 5 + swing * 0.55, bodyY - 3);
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.ellipse(x - 5 - swing * 0.55, bodyY - 2, 4.5, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 5 + swing * 0.55, bodyY - 2, 4.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso (Flowing Áo dài or FPT polo uniform)
  if (hasAoDai) {
    const dress = aoDaiColor ?? shirtColor;
    ctx.fillStyle = dress;
    ctx.strokeStyle = shadeHex(dress, 0.72);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 10, bodyY - 39);
    ctx.lineTo(x + 10, bodyY - 39);
    ctx.quadraticCurveTo(x + 14 + swing * 0.25, bodyY - 20, x + 12 + swing * 0.35, bodyY - 7);
    ctx.lineTo(x - 12 + swing * 0.35, bodyY - 7);
    ctx.quadraticCurveTo(x - 14 + swing * 0.25, bodyY - 20, x - 10, bodyY - 39);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = shirtColor;
    ctx.strokeStyle = shadeHex(shirtColor, 0.72);
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, x - 11, bodyY - 39, 22, 23, 7);
    ctx.fill();
    ctx.stroke();

    // Polo collar detail
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(x - 5, bodyY - 39);
    ctx.lineTo(x, bodyY - 33);
    ctx.lineTo(x + 5, bodyY - 39);
    ctx.closePath();
    ctx.fill();
  }

  // Swinging arms
  ctx.strokeStyle = skinColor;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(x - 11, bodyY - 35);
  ctx.lineTo(x - 14, bodyY - 22 + swing * 0.45);
  ctx.moveTo(x + 11, bodyY - 35);
  ctx.lineTo(x + 14, bodyY - 22 - swing * 0.45);
  ctx.stroke();

  // Head & detailed hair silhouette
  const headY = bodyY - 51;
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = '#7C5338';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, headY, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair silhouette matched to AvatarProfile hairStyleId & gender (V28.3 §03/§05)
  const isLongHair =
    hairStyleId === 'hair_long_straight' ||
    hairStyleId === 'hair_wavy_medium' ||
    hairStyleId === 'hair_twin_braids' ||
    hairStyleId === 'hair_bob_classic' ||
    hairStyleId === 'hair_ponytail_high' ||
    hairStyleId === 'hair_low_ponytail' ||
    (gender === 'FEMALE' && !hairStyleId);

  if (isLongHair) {
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    if (hairStyleId === 'hair_ponytail_high') {
      ctx.ellipse(x + (facingLeft ? 10 : -10), headY - 2, 5.5, 13, facingLeft ? -0.25 : 0.25, 0, Math.PI * 2);
    } else if (hairStyleId === 'hair_bob_classic') {
      ctx.roundRect(x - 13.5, headY - 2, 27, 17, 7);
    } else {
      ctx.roundRect(x - 13.5, headY - 2, 27, 25, 8);
    }
    ctx.fill();
  }

  // Hair cap
  ctx.fillStyle = hairColor;
  ctx.beginPath();
  if (facingBack) {
    ctx.arc(x, headY - 1, 13.2, 0, Math.PI * 2);
  } else {
    ctx.arc(x, headY - 2, 13, Math.PI * 0.92, Math.PI * 2.08);
    ctx.quadraticCurveTo(x + 6, headY - 4, x, headY - 6);
    ctx.quadraticCurveTo(x - 6, headY - 4, x - 13, headY - 2);
  }
  ctx.fill();

  // Eyes & warm smile when not facing away
  if (!facingBack) {
    const eyeShift = facingLeft ? -2.2 : 2.2;
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(x - 4 + eyeShift * 0.4, headY + 1, 1.8, 0, Math.PI * 2);
    ctx.arc(x + 4 + eyeShift * 0.4, headY + 1, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x + eyeShift * 0.3, headY + 4.5, 3, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // Authentic Vietnamese Nón lá conical hat anchored cleanly to head
  if (hasConicalHat) {
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - 20, headY - 6);
    ctx.lineTo(x, headY - 22);
    ctx.lineTo(x + 20, headY - 6);
    ctx.quadraticCurveTo(x, headY - 2, x - 20, headY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Nameplate above head
  const tagText = roleBadge ? `${name}` : name;
  ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
  const tw = ctx.measureText(tagText).width + 14;
  const tagY = headY - (hasConicalHat ? 44 : 34);
  ctx.fillStyle = isPlayer
    ? '#164E3F'
    : isNear
      ? '#9C2824'
      : 'rgba(255, 252, 244, 0.92)';
  ctx.strokeStyle = isPlayer || isNear ? '#F5B82E' : '#C8B084';
  ctx.lineWidth = 1.4;
  drawRoundedRect(ctx, x - tw / 2, tagY, tw, 20, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isPlayer || isNear ? '#FFFDF5' : '#1E3B33';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, x, tagY + 10.5);

  // Living NPC speech bubble
  if (speech) {
    ctx.font = '600 11px "Be Vietnam Pro", sans-serif';
    const sw = Math.min(220, ctx.measureText(speech).width + 20);
    const sy = tagY - 28;
    ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.4;
    drawRoundedRect(ctx, x - sw / 2, sy, sw, 23, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E3B33';
    ctx.fillText(speech.length > 34 ? `${speech.slice(0, 32)}…` : speech, x, sy + 12);
  }

  ctx.restore();
}

/**
 * Renders one crisp 60 FPS frame of the Premium Hand-Painted 3/4 2D Adventure RPG world.
 * Returns clickable hit targets for mouse/touch interaction.
 */
export function renderThreeQuarterWorldFrame(params: ThreeQuarterRenderParams): RenderableHitTarget[] {
  const {
    ctx,
    w,
    h,
    scene,
    player,
    playerAvatar,
    npcs,
    nearbyMatch,
    transition,
    nowMs,
    walkRipple,
    highlightedHotspotIds = [],
    completedHotspotIds = [],
  } = params;

  const cam = computeThreeQuarterCamera(w, h, scene, player);
  const hitTargets: RenderableHitTarget[] = [];

  // 1. Background sky/walls & tiled floor
  drawWorldBackdropAndFloor(ctx, w, h, scene, cam, nowMs);

  // 2. Click-to-walk golden destination ripple on floor
  if (walkRipple) {
    const age = (nowMs - walkRipple.startedAt) / 650;
    if (age >= 0 && age < 1) {
      const rp = projectThreeQuarter(walkRipple.x, walkRipple.z, 0, cam);
      ctx.save();
      ctx.strokeStyle = `rgba(245, 184, 46, ${(1 - age).toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, 10 + age * 28, 5 + age * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Collect all depth-sorted world drawables (Objects, Portals, Living NPCs, Player Avatar)
  type DrawItem = { sortZ: number; draw: () => void };
  const drawables: DrawItem[] = [];

  for (const portal of scene.portals) {
    drawables.push({
      sortZ: portal.z,
      draw: () => {
        const hit = drawPortal3Q(
          ctx,
          portal,
          cam,
          nearbyMatch?.hotspotId === portal.hotspotId,
          nowMs,
        );
        hitTargets.push(hit);
      },
    });
  }

  for (const obj of scene.objects) {
    // Water stays on floor layer so bridges/boats/characters render cleanly above it
    const sortZ = obj.kind === 'WATER' ? -100 : obj.z + obj.depthM * 0.5;
    drawables.push({
      sortZ,
      draw: () => {
        const hit = drawWorldObject3Q(
          ctx,
          obj,
          cam,
          nowMs,
          Boolean(obj.hotspotId && nearbyMatch?.hotspotId === obj.hotspotId),
          Boolean(obj.hotspotId && highlightedHotspotIds.includes(obj.hotspotId)),
          Boolean(obj.hotspotId && completedHotspotIds.includes(obj.hotspotId)),
        );
        if (hit) hitTargets.push(hit);
      },
    });
  }

  for (const npc of npcs) {
    drawables.push({
      sortZ: npc.z,
      draw: () => {
        const p = projectThreeQuarter(npc.x, npc.z, 0, cam);
        const isNear = Boolean(npc.hotspotId && nearbyMatch?.hotspotId === npc.hotspotId);
        drawCharacterSprite3Q(ctx, {
          x: p.x,
          y: p.y,
          name: npc.name,
          roleBadge: npc.roleLabel,
          skinColor: npc.skinColor,
          hairColor: npc.hairColor,
          shirtColor: npc.shirtColor,
          pantsColor: npc.pantsColor,
          hasAoDai: npc.hasAoDai,
          hasConicalHat: npc.hasConicalHat,
          facingLeft: Math.cos(npc.yawRad) < 0,
          facingBack: Math.sin(npc.yawRad) < -0.5,
          walkPhase: npc.walkPhase,
          isMoving: npc.state === 'PATROL' || npc.state === 'WALK_TO' || npc.state === 'RETURN',
          isPlayer: false,
          isNear,
          speech: npc.activeSpeech,
        });
        if (npc.hotspotId) {
          hitTargets.push({
            id: npc.id,
            hotspotId: npc.hotspotId,
            label: npc.name,
            screenX: p.x,
            screenY: p.y - 34,
            radiusPx: 34,
            kind: 'NPC',
          });
        }
      },
    });
  }

  // Player's own customized 2D RPG avatar!
  drawables.push({
    sortZ: player.z,
    draw: () => {
      const p = projectThreeQuarter(player.x, player.z, 0, cam);
      drawCharacterSprite3Q(ctx, {
        x: p.x,
        y: p.y,
        name: playerAvatar.displayName || 'Em',
        skinColor: playerAvatar.skinColor,
        hairColor: playerAvatar.hairColor,
        hairStyleId: playerAvatar.hairStyleId,
        gender: playerAvatar.gender,
        shirtColor: playerAvatar.shirtColor,
        pantsColor: playerAvatar.pantsColor,
        hasAoDai: playerAvatar.hasAoDai,
        aoDaiColor: playerAvatar.aoDaiColor,
        hasConicalHat: playerAvatar.hasConicalHat,
        facingLeft: Math.cos(player.yawRad) < 0,
        facingBack: Math.sin(player.yawRad) < -0.5,
        walkPhase: player.walkDistanceM * 4.5,
        isMoving: player.isMoving,
        isPlayer: true,
        isNear: false,
      });
    },
  });

  // Strict back-to-front Painter's Algorithm sort!
  drawables.sort((a, b) => a.sortZ - b.sortZ);
  for (const item of drawables) {
    item.draw();
  }

  // 4. Contextual scene transition overlay (door walk / archway pass)
  if (transition.phase !== 'IDLE' && transition.curtainAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(16, 36, 30, ${Math.min(0.88, transition.curtainAlpha).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    if (transition.label && transition.curtainAlpha > 0.3) {
      ctx.fillStyle = '#FFFDF5';
      ctx.font = '800 18px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(transition.label, w * 0.5, h * 0.5);
    }
    ctx.restore();
  }

  return hitTargets;
}
