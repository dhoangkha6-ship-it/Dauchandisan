import type { SceneTransitionState } from '../core/SceneTransitionManager';
import {
  projectWorldPointToScreen,
  type NearbyInteractiveMatch,
  type RuntimeLivingNpc,
  type SpatialPlayerState,
  type Vec2M,
  type WorldObjectBlueprint,
  type WorldPortalBlueprint,
  type WorldSceneBlueprint,
} from '../world/SpatialWorldEngine';

/**
 * MASTER PROMPT V24.0 §05, §09, §10, §11, §12 — HiDPI Canvas 2D First-Person Spatial World Renderer.
 * Renders real perspective-projected tiled floors, extruded walls/furniture/stalls/trees/water,
 * animated living NPCs with contact shadows & speech bubbles, portals, corner minimap,
 * and seamlessly framed real reference vistas inside architectural horizons/windows.
 */

export interface RenderableHitTarget {
  id: string;
  hotspotId: string;
  label: string;
  screenX: number;
  screenY: number;
  radiusPx: number;
  kind: 'NPC' | 'OBJECT' | 'PORTAL';
}

export interface WorldRenderParams {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  scene: WorldSceneBlueprint;
  player: SpatialPlayerState;
  npcs: readonly RuntimeLivingNpc[];
  vistaImage: HTMLImageElement | HTMLCanvasElement | null;
  nearbyMatch: NearbyInteractiveMatch | null;
  transition: SceneTransitionState;
  nowMs: number;
  walkRipple: { x: number; z: number; startedAt: number } | null;
  highlightedHotspotIds?: readonly string[];
  completedHotspotIds?: readonly string[];
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<{ x: number; y: number }>,
  fill: string,
  stroke?: string,
  lineWidth = 1,
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawPerspectiveFloorAndWalls(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: WorldSceneBlueprint,
  player: SpatialPlayerState,
  vistaImage: HTMLImageElement | HTMLCanvasElement | null,
  nowMs: number,
): void {
  const horizonY = h * 0.44 + player.bobOffsetPx;
  const { theme } = scene;

  // 1. Sky or Indoor Ceiling
  const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(40, horizonY + 24));
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, Math.max(0, horizonY + 28));

  // Subtle architectural reference vista integrated into far skyline / back glass window
  const vistaReady =
    vistaImage instanceof HTMLCanvasElement
      ? vistaImage.width > 0 && vistaImage.height > 0
      : Boolean(vistaImage && vistaImage.complete && vistaImage.naturalWidth > 0);
  if (vistaImage && vistaReady) {
    ctx.save();
    const panOffset = ((player.yawRad + Math.PI / 2) / (Math.PI * 0.5)) * (w * 0.16);
    if (theme.isIndoor) {
      // Framed panoramic window strip along the upper back wall so interior looks bright & authentic
      const winTop = Math.max(12, horizonY - h * 0.34);
      const winH = h * 0.32;
      ctx.beginPath();
      ctx.rect(w * 0.08, winTop, w * 0.84, winH);
      ctx.clip();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(vistaImage, -w * 0.12 - panOffset, winTop - 16, w * 1.24, winH + 40);
      ctx.globalAlpha = 1;
      // Glass mullions & subtle reflection
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3;
      for (let i = 1; i <= 5; i += 1) {
        const mx = w * 0.08 + (w * 0.84 * i) / 6;
        ctx.beginPath();
        ctx.moveTo(mx, winTop);
        ctx.lineTo(mx, winTop + winH);
        ctx.stroke();
      }
      ctx.strokeStyle = theme.wallTrim;
      ctx.lineWidth = 4;
      ctx.strokeRect(w * 0.08, winTop, w * 0.84, winH);
    } else {
      // Outdoor atmospheric horizon vista softly blended into sky & distant landmarks
      const vistaH = Math.max(120, horizonY + 18);
      ctx.beginPath();
      ctx.rect(0, 0, w, vistaH);
      ctx.clip();
      ctx.globalAlpha = 0.56;
      ctx.drawImage(vistaImage, -w * 0.15 - panOffset, 0, w * 1.3, vistaH + 34);
      const mist = ctx.createLinearGradient(0, vistaH * 0.45, 0, vistaH);
      mist.addColorStop(0, 'rgba(255, 250, 238, 0)');
      mist.addColorStop(1, theme.skyBottom);
      ctx.globalAlpha = 1;
      ctx.fillStyle = mist;
      ctx.fillRect(0, vistaH * 0.45, w, vistaH * 0.55);
    }
    ctx.restore();
  }

  // Animated water horizon shimmer for riverside/lagoon stations (HUE-06, HUE-07, HUE-08)
  if (theme.hasWaterHorizon) {
    const waterGrad = ctx.createLinearGradient(0, horizonY - 12, 0, horizonY + 34);
    waterGrad.addColorStop(0, '#3C9DC2');
    waterGrad.addColorStop(1, '#206C8A');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY - 10, w, 40);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 6; r += 1) {
      const ry = horizonY - 4 + r * 5;
      const rx = ((nowMs * 0.025 * (r % 2 === 0 ? 1 : -0.7) + r * 240) % (w + 160)) - 80;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 68, ry);
      ctx.stroke();
    }
  }

  // 2. Ground plane base fill
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  floorGrad.addColorStop(0, theme.floorTileAlt);
  floorGrad.addColorStop(1, theme.floorBase);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // 3. True Perspective-Projected Floor Tiles (batched into 2 paths for silky 60 FPS!)
  const tileStep = 2;
  ctx.beginPath();
  for (let gx = 0; gx < scene.widthM; gx += tileStep) {
    for (let gz = 0; gz < scene.depthM; gz += tileStep) {
      if ((Math.floor(gx / tileStep) + Math.floor(gz / tileStep)) % 2 !== 0) continue;
      const p0 = projectWorldPointToScreen(gx, 0, gz, player, w, h);
      const p1 = projectWorldPointToScreen(gx + tileStep, 0, gz, player, w, h);
      const p2 = projectWorldPointToScreen(gx + tileStep, 0, gz + tileStep, player, w, h);
      const p3 = projectWorldPointToScreen(gx, 0, gz + tileStep, player, w, h);
      if (!p0.visible && !p1.visible && !p2.visible && !p3.visible) continue;
      if (p0.forwardDistM <= 0.45 || p1.forwardDistM <= 0.45 || p2.forwardDistM <= 0.45 || p3.forwardDistM <= 0.45) {
        continue;
      }
      ctx.moveTo(p0.screenX, p0.screenY);
      ctx.lineTo(p1.screenX, p1.screenY);
      ctx.lineTo(p2.screenX, p2.screenY);
      ctx.lineTo(p3.screenX, p3.screenY);
      ctx.closePath();
    }
  }
  ctx.fillStyle = theme.floorBase;
  ctx.fill();
  ctx.strokeStyle = 'rgba(50, 40, 28, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 4. Perimeter Architectural Back Wall & Side Walls (strictly perpendicular to ground plane!)
  const wallH = theme.isIndoor ? 3.5 : 1.1;
  const corners = [
    { x: 0, z: 0 },
    { x: scene.widthM, z: 0 },
    { x: scene.widthM, z: scene.depthM },
    { x: 0, z: scene.depthM },
  ];
  const segments: Array<[Vec2M, Vec2M, string]> = [
    [corners[0], corners[1], theme.wallColor],
    [corners[0], corners[3], theme.wallColor],
    [corners[1], corners[2], theme.wallColor],
  ];
  for (const [a, b, fill] of segments) {
    const ab = projectWorldPointToScreen(a.x, 0, a.z, player, w, h);
    const bb = projectWorldPointToScreen(b.x, 0, b.z, player, w, h);
    const at = projectWorldPointToScreen(a.x, wallH, a.z, player, w, h);
    const bt = projectWorldPointToScreen(b.x, wallH, b.z, player, w, h);
    if (ab.forwardDistM <= 0.5 || bb.forwardDistM <= 0.5) continue;
    ctx.save();
    ctx.globalAlpha = theme.isIndoor ? 0.62 : 0.35;
    drawPolygon(
      ctx,
      [
        { x: ab.screenX, y: ab.screenY },
        { x: bb.screenX, y: bb.screenY },
        { x: bt.screenX, y: bt.screenY },
        { x: at.screenX, y: at.screenY },
      ],
      fill,
      theme.wallTrim,
      2,
    );
    ctx.restore();
  }
}

function drawWorldObject25D(
  ctx: CanvasRenderingContext2D,
  obj: WorldObjectBlueprint,
  player: SpatialPlayerState,
  w: number,
  h: number,
  nowMs: number,
  isHighlighted: boolean,
  isCompleted: boolean,
  hitTargets: RenderableHitTarget[],
): void {
  const centerBase = projectWorldPointToScreen(obj.x, 0, obj.z, player, w, h);
  if (!centerBase.visible || centerBase.forwardDistM <= 0.6) return;

  const topCenter = projectWorldPointToScreen(obj.x, obj.heightM, obj.z, player, w, h);
  const drawW = Math.max(16, obj.widthM * centerBase.scale);
  const drawH = Math.max(12, centerBase.screenY - topCenter.screenY);
  const xLeft = centerBase.screenX - drawW * 0.5;
  const yTop = centerBase.screenY - drawH;

  ctx.save();

  // Contact shadow grounded directly on the floor plane
  ctx.fillStyle = 'rgba(18, 24, 20, 0.24)';
  ctx.beginPath();
  ctx.ellipse(centerBase.screenX, centerBase.screenY + 3, drawW * 0.54, Math.max(4, drawW * 0.13), 0, 0, Math.PI * 2);
  ctx.fill();

  if (obj.kind === 'WATER') {
    // Shimmering lotus pond / lagoon basin with low stone curb
    const hw = obj.widthM * 0.5;
    const hd = obj.depthM * 0.5;
    const p0 = projectWorldPointToScreen(obj.x - hw, 0.08, obj.z - hd, player, w, h);
    const p1 = projectWorldPointToScreen(obj.x + hw, 0.08, obj.z - hd, player, w, h);
    const p2 = projectWorldPointToScreen(obj.x + hw, 0.08, obj.z + hd, player, w, h);
    const p3 = projectWorldPointToScreen(obj.x - hw, 0.08, obj.z + hd, player, w, h);
    if (p0.forwardDistM > 0.4 && p1.forwardDistM > 0.4 && p2.forwardDistM > 0.4 && p3.forwardDistM > 0.4) {
      drawPolygon(
        ctx,
        [
          { x: p0.screenX, y: p0.screenY },
          { x: p1.screenX, y: p1.screenY },
          { x: p2.screenX, y: p2.screenY },
          { x: p3.screenX, y: p3.screenY },
        ],
        obj.primaryColor,
        '#B8A990',
        4,
      );
      // Animated water shimmer & lotus pads
      const rippleX = Math.sin(nowMs * 0.002 + obj.x) * 8;
      ctx.fillStyle = obj.accentColor;
      ctx.beginPath();
      ctx.ellipse(centerBase.screenX - drawW * 0.16 + rippleX * 0.3, centerBase.screenY - 6, Math.max(6, drawW * 0.09), Math.max(3, drawW * 0.03), 0, 0, Math.PI * 2);
      ctx.ellipse(centerBase.screenX + drawW * 0.14 - rippleX * 0.3, centerBase.screenY + 2, Math.max(5, drawW * 0.07), Math.max(3, drawW * 0.025), 0, 0, Math.PI * 2);
      ctx.fill();
      // Pink lotus blossom
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(centerBase.screenX - drawW * 0.16 + rippleX * 0.3, centerBase.screenY - 9, Math.max(2.5, drawW * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (obj.kind === 'TREE') {
    const sway = Math.sin(nowMs * 0.0022 + obj.x) * Math.min(6, drawW * 0.06);
    const trunkW = Math.max(6, drawW * 0.2);
    const trunkH = drawH * 0.55;
    ctx.fillStyle = obj.primaryColor;
    ctx.fillRect(centerBase.screenX - trunkW * 0.5, centerBase.screenY - trunkH, trunkW, trunkH);

    // Layered hand-painted foliage crown (never a single flat circle!)
    const crownY = centerBase.screenY - trunkH - drawH * 0.18;
    const r = Math.max(14, drawW * 0.55);
    ctx.fillStyle = '#1E5B3E';
    ctx.beginPath();
    ctx.arc(centerBase.screenX + sway * 0.5, crownY + r * 0.12, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = obj.accentColor;
    ctx.beginPath();
    ctx.arc(centerBase.screenX - r * 0.32 + sway, crownY, r * 0.68, 0, Math.PI * 2);
    ctx.arc(centerBase.screenX + r * 0.32 + sway, crownY + r * 0.04, r * 0.64, 0, Math.PI * 2);
    ctx.arc(centerBase.screenX + sway * 1.2, crownY - r * 0.34, r * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Architectural volume with shaded front face + top highlight bevel
  const bodyGrad = ctx.createLinearGradient(xLeft, yTop, xLeft, centerBase.screenY);
  bodyGrad.addColorStop(0, obj.primaryColor);
  bodyGrad.addColorStop(1, 'rgba(30, 24, 18, 0.25)');
  ctx.fillStyle = obj.primaryColor;
  ctx.beginPath();
  ctx.roundRect(xLeft, yTop, drawW, drawH, Math.min(8, drawW * 0.06));
  ctx.fill();
  ctx.fillStyle = bodyGrad;
  ctx.globalAlpha = 0.22;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = isHighlighted ? '#F5C451' : 'rgba(30, 24, 18, 0.38)';
  ctx.lineWidth = isHighlighted ? 3 : 1.5;
  ctx.stroke();

  if (obj.kind === 'BOOKSHELF') {
    // Wooden shelves packed with colorful vertical book spines
    const rows = 4;
    const bookColors = ['#B91C1C', '#1D4ED8', '#15803D', '#D97706', '#6D28D9', '#0F766E'];
    for (let r = 0; r < rows; r += 1) {
      const sy = yTop + ((r + 0.82) / rows) * drawH;
      ctx.fillStyle = '#4A2C14';
      ctx.fillRect(xLeft + 4, sy, drawW - 8, Math.max(2, drawH * 0.04));
      const bookCount = 6;
      const bw = (drawW - 14) / bookCount;
      for (let b = 0; b < bookCount; b += 1) {
        ctx.fillStyle = bookColors[(r * 3 + b) % bookColors.length];
        const bh = (drawH / rows) * (0.55 + ((b + r) % 3) * 0.08);
        ctx.fillRect(xLeft + 7 + b * bw, sy - bh, Math.max(2, bw - 2), bh);
      }
    }
  } else if (obj.kind === 'SHOP_STALL') {
    // Traditional pitched Hue tiled roof + hanging awning
    const roofColor = obj.roofColor ?? '#9E3E2A';
    const roofH = Math.max(12, drawH * 0.3);
    drawPolygon(
      ctx,
      [
        { x: xLeft - drawW * 0.1, y: yTop + 4 },
        { x: centerBase.screenX, y: yTop - roofH },
        { x: xLeft + drawW * 1.1, y: yTop + 4 },
      ],
      roofColor,
      '#4A1E14',
      1.5,
    );
    // Warm glowing interior doorway / shopfront window
    ctx.fillStyle = 'rgba(255, 246, 224, 0.82)';
    ctx.fillRect(xLeft + drawW * 0.16, yTop + drawH * 0.32, drawW * 0.68, drawH * 0.56);
    ctx.fillStyle = obj.accentColor;
    ctx.fillRect(xLeft + drawW * 0.1, yTop + drawH * 0.1, drawW * 0.8, Math.max(6, drawH * 0.14));
  } else if (obj.kind === 'COUNTER' || obj.kind === 'DESK' || obj.kind === 'WORKBENCH') {
    // Polished tabletop slab + accent front stripe
    ctx.fillStyle = obj.accentColor;
    ctx.fillRect(xLeft - 3, yTop, drawW + 6, Math.max(5, drawH * 0.16));
  } else if (obj.kind === 'DISPLAY_CASE') {
    // Glass display vitrine with golden frame
    ctx.fillStyle = 'rgba(219, 244, 255, 0.45)';
    ctx.fillRect(xLeft + drawW * 0.1, yTop + drawH * 0.1, drawW * 0.8, drawH * 0.55);
    ctx.strokeStyle = obj.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(xLeft + drawW * 0.1, yTop + drawH * 0.1, drawW * 0.8, drawH * 0.55);
  }

  // Interactive beacon & floating label when object is bound to a hotspot
  if (obj.hotspotId) {
    const labelY =
      obj.kind === 'COUNTER'
        ? centerBase.screenY - drawH * 0.44
        : yTop - (obj.kind === 'SHOP_STALL' ? drawH * 0.34 : 18);
    const pulse = 1 + Math.sin(nowMs * 0.005) * 0.08;
    const badgeBg = isCompleted
      ? 'rgba(15, 61, 46, 0.94)'
      : isHighlighted
        ? 'rgba(22, 78, 63, 0.96)'
        : 'rgba(255, 253, 247, 0.94)';
    const badgeFg = isCompleted || isHighlighted ? '#FFFDF5' : '#17382E';

    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    const textW = Math.min(210, ctx.measureText(obj.label).width + 24);
    ctx.fillStyle = badgeBg;
    ctx.strokeStyle = isCompleted ? '#34D399' : '#F5C451';
    ctx.lineWidth = isHighlighted ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(centerBase.screenX - textW * 0.5, labelY - 14, textW, 26, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = badgeFg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(obj.label, centerBase.screenX, labelY - 1, textW - 14);

    if (isHighlighted) {
      ctx.strokeStyle = '#F5C451';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(centerBase.screenX, labelY - 26, 7 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    hitTargets.push({
      id: obj.id,
      hotspotId: obj.hotspotId,
      label: obj.label,
      screenX: centerBase.screenX,
      screenY: Math.max(40, yTop + drawH * 0.45),
      radiusPx: Math.max(38, Math.min(90, drawW * 0.55)),
      kind: 'OBJECT',
    });
  }

  ctx.restore();
}

function drawPortal25D(
  ctx: CanvasRenderingContext2D,
  portal: WorldPortalBlueprint,
  player: SpatialPlayerState,
  w: number,
  h: number,
  nowMs: number,
  hitTargets: RenderableHitTarget[],
): void {
  const base = projectWorldPointToScreen(portal.x, 0, portal.z, player, w, h);
  if (!base.visible || base.forwardDistM <= 0.5) return;
  const top = projectWorldPointToScreen(portal.x, portal.heightM, portal.z, player, w, h);
  const drawW = Math.max(36, portal.widthM * base.scale);
  const drawH = Math.max(44, base.screenY - top.screenY);
  const xLeft = base.screenX - drawW * 0.5;
  const yTop = base.screenY - drawH;

  ctx.save();
  if (portal.kind === 'ARCHWAY') {
    // True perspective Cửa Ngăn brick vault archway with shadowed interior passage!
    const vaultGrad = ctx.createLinearGradient(base.screenX, yTop, base.screenX, base.screenY);
    vaultGrad.addColorStop(0, '#1B1410');
    vaultGrad.addColorStop(0.55, '#3A2E25');
    vaultGrad.addColorStop(1, '#D8C8A6');
    ctx.fillStyle = vaultGrad;
    ctx.beginPath();
    ctx.moveTo(xLeft, base.screenY);
    ctx.lineTo(xLeft, yTop + drawW * 0.42);
    ctx.arc(base.screenX, yTop + drawW * 0.42, drawW * 0.5, Math.PI, 0, false);
    ctx.lineTo(xLeft + drawW, base.screenY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9E3E2A';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else {
    // Glowing architectural glass double-door / transport portal frame
    const glow = 0.24 + Math.sin(nowMs * 0.004) * 0.08;
    ctx.fillStyle = `rgba(245, 196, 81, ${glow.toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(xLeft, yTop, drawW, drawH, 8);
    ctx.fill();
    ctx.strokeStyle = portal.accentColor;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Double door center seam
    ctx.beginPath();
    ctx.moveTo(base.screenX, yTop);
    ctx.lineTo(base.screenX, base.screenY);
    ctx.stroke();
  }

  // Crisp portal signboard above archway/door
  ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
  const tw = Math.min(235, ctx.measureText(portal.label).width + 26);
  ctx.fillStyle = 'rgba(124, 45, 18, 0.94)';
  ctx.strokeStyle = '#F5C451';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(base.screenX - tw * 0.5, yTop - 32, tw, 26, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFDF5';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(portal.label, base.screenX, yTop - 19, tw - 14);
  ctx.restore();

  hitTargets.push({
    id: portal.id,
    hotspotId: portal.hotspotId,
    label: portal.label,
    screenX: base.screenX,
    screenY: yTop + drawH * 0.5,
    radiusPx: Math.max(46, Math.min(110, drawW * 0.55)),
    kind: 'PORTAL',
  });
}

function drawLivingNpc25D(
  ctx: CanvasRenderingContext2D,
  npc: RuntimeLivingNpc,
  player: SpatialPlayerState,
  w: number,
  h: number,
  nowMs: number,
  hitTargets: RenderableHitTarget[],
): void {
  const base = projectWorldPointToScreen(npc.x, 0, npc.z, player, w, h);
  if (!base.visible || base.forwardDistM <= 0.65) return;

  const npcHeightM = npc.state === 'SIT' ? 1.28 : 1.62;
  const top = projectWorldPointToScreen(npc.x, npcHeightM, npc.z, player, w, h);
  const spriteH = Math.max(28, Math.min(h * 0.72, base.screenY - top.screenY));
  const spriteW = spriteH * 0.42;
  const isMoving = npc.state === 'PATROL' || npc.state === 'RETURN' || npc.state === 'WALK_TO';
  const stride = isMoving ? Math.sin(npc.walkPhase) * spriteH * 0.065 : 0;
  const bob = isMoving ? Math.abs(Math.sin(npc.walkPhase)) * spriteH * 0.025 : Math.sin(nowMs * 0.003 + npc.x) * 1.2;
  const cx = base.screenX;
  const fy = base.screenY - bob;

  ctx.save();

  // Contact shadow
  ctx.fillStyle = 'rgba(15, 23, 20, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, base.screenY + 2, spriteW * 0.52, Math.max(3, spriteW * 0.16), 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs / trousers + rounded shoes
  const legW = Math.max(4, spriteW * 0.21);
  const legH = spriteH * 0.31;
  ctx.fillStyle = npc.pantsColor;
  ctx.beginPath();
  ctx.roundRect(cx - spriteW * 0.23, fy - legH + stride * 0.35, legW, legH - 3, 3);
  ctx.roundRect(cx + spriteW * 0.03, fy - legH - stride * 0.35, legW, legH - 3, 3);
  ctx.fill();
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(cx - spriteW * 0.13, fy - 2 + stride * 0.25, legW * 0.65, Math.max(2.5, spriteH * 0.02), 0, 0, Math.PI * 2);
  ctx.ellipse(cx + spriteW * 0.13, fy - 2 - stride * 0.25, legW * 0.65, Math.max(2.5, spriteH * 0.02), 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso (Flowing full Áo dài OR FPT / heritage uniform with collar accent)
  const torsoY = fy - spriteH * 0.65;
  const torsoH = npc.hasAoDai ? spriteH * 0.56 : spriteH * 0.36;
  ctx.fillStyle = npc.shirtColor;
  if (npc.hasAoDai) {
    // Seamless flowing Áo dài front tà extending gracefully past knees
    ctx.beginPath();
    ctx.moveTo(cx - spriteW * 0.28, torsoY);
    ctx.lineTo(cx + spriteW * 0.28, torsoY);
    ctx.lineTo(cx + spriteW * 0.36, torsoY + torsoH);
    ctx.lineTo(cx - spriteW * 0.36, torsoY + torsoH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Traditional Mandarin collar trim
    ctx.fillStyle = '#F5C451';
    ctx.fillRect(cx - spriteW * 0.12, torsoY - 2, spriteW * 0.24, Math.max(3, spriteH * 0.022));
  } else {
    ctx.beginPath();
    ctx.roundRect(cx - spriteW * 0.3, torsoY, spriteW * 0.6, torsoH, Math.max(5, spriteW * 0.14));
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Crisp FPT / student polo collar V-accent
    ctx.fillStyle = '#F26F1D';
    ctx.beginPath();
    ctx.moveTo(cx - spriteW * 0.14, torsoY);
    ctx.lineTo(cx + spriteW * 0.14, torsoY);
    ctx.lineTo(cx, torsoY + spriteH * 0.065);
    ctx.closePath();
    ctx.fill();
  }

  // Arms swinging gently + skin-toned hands
  const armSwing = isMoving ? -stride * 0.55 : npc.state === 'INTERACT' || npc.state === 'TALK' ? -spriteH * 0.04 : 0;
  const leftHandX = cx - spriteW * 0.4;
  const leftHandY = torsoY + spriteH * 0.24 + armSwing;
  const rightHandX = cx + spriteW * 0.4;
  const rightHandY = torsoY + spriteH * 0.24 - armSwing;
  ctx.strokeStyle = npc.shirtColor;
  ctx.lineWidth = Math.max(3.5, spriteW * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - spriteW * 0.28, torsoY + spriteH * 0.06);
  ctx.lineTo(leftHandX, leftHandY);
  ctx.moveTo(cx + spriteW * 0.28, torsoY + spriteH * 0.06);
  ctx.lineTo(rightHandX, rightHandY);
  ctx.stroke();
  ctx.fillStyle = npc.skinColor;
  ctx.beginPath();
  ctx.arc(leftHandX, leftHandY + 1, Math.max(2.2, spriteW * 0.08), 0, Math.PI * 2);
  ctx.arc(rightHandX, rightHandY + 1, Math.max(2.2, spriteW * 0.08), 0, Math.PI * 2);
  ctx.fill();

  // Neck + Anime-storybook proportioned head & styled hair
  const headR = spriteH * 0.132;
  const headY = torsoY - headR * 0.96;
  ctx.fillStyle = npc.skinColor;
  ctx.fillRect(cx - headR * 0.24, torsoY - headR * 0.35, headR * 0.48, headR * 0.45);

  // Back hair silhouette (longer bob for Áo dài / female NPCs)
  ctx.fillStyle = npc.hairColor;
  ctx.beginPath();
  ctx.arc(cx, headY - headR * 0.08, headR * 1.12, 0, Math.PI * 2);
  ctx.fill();
  if (npc.hasAoDai) {
    ctx.beginPath();
    ctx.roundRect(cx - headR * 1.05, headY, headR * 2.1, headR * 1.45, headR * 0.5);
    ctx.fill();
  }

  // Face oval
  ctx.fillStyle = npc.skinColor;
  ctx.beginPath();
  ctx.ellipse(cx, headY + headR * 0.05, headR * 0.92, headR * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();

  // Styled bangs/fringe framing forehead
  ctx.fillStyle = npc.hairColor;
  ctx.beginPath();
  ctx.arc(cx, headY - headR * 0.14, headR * 0.98, Math.PI * 1.05, Math.PI * 1.95, false);
  ctx.lineTo(cx + headR * 0.55, headY - headR * 0.24);
  ctx.lineTo(cx + headR * 0.12, headY - headR * 0.42);
  ctx.lineTo(cx - headR * 0.28, headY - headR * 0.2);
  ctx.lineTo(cx - headR * 0.68, headY - headR * 0.34);
  ctx.closePath();
  ctx.fill();

  // Expressive dark eyes with white specular catchlights + rosy cheeks + warm smile
  const eyeOff = headR * 0.33;
  const eyeY = headY + headR * 0.04;
  const eyeR = Math.max(1.6, headR * 0.13);
  ctx.fillStyle = '#1E1B18';
  ctx.beginPath();
  ctx.arc(cx - eyeOff, eyeY, eyeR, 0, Math.PI * 2);
  ctx.arc(cx + eyeOff, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx - eyeOff + eyeR * 0.3, eyeY - eyeR * 0.3, Math.max(0.7, eyeR * 0.36), 0, Math.PI * 2);
  ctx.arc(cx + eyeOff + eyeR * 0.3, eyeY - eyeR * 0.3, Math.max(0.7, eyeR * 0.36), 0, Math.PI * 2);
  ctx.fill();

  // Soft rosy cheeks
  ctx.fillStyle = 'rgba(244, 114, 182, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx - eyeOff * 1.25, eyeY + headR * 0.22, headR * 0.18, headR * 0.1, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + eyeOff * 1.25, eyeY + headR * 0.22, headR * 0.18, headR * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm smile
  ctx.strokeStyle = '#9A3412';
  ctx.lineWidth = Math.max(1.2, headR * 0.075);
  ctx.beginPath();
  ctx.arc(cx, eyeY + headR * 0.22, headR * 0.2, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();

  // Traditional Nón lá if worn
  if (npc.hasConicalHat) {
    ctx.fillStyle = '#EBD399';
    ctx.strokeStyle = '#9C7A3C';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - headR * 1.68, headY - headR * 0.45);
    ctx.lineTo(cx, headY - headR * 1.62);
    ctx.lineTo(cx + headR * 1.68, headY - headR * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Nameplate & Speech bubble (never cluttered)
  const plateY = headY - headR * (npc.hasConicalHat ? 2.3 : 1.7);
  if (npc.hotspotId || base.forwardDistM < 8.5) {
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    const nw = Math.min(185, ctx.measureText(npc.name).width + 20);
    ctx.fillStyle = npc.hotspotId ? 'rgba(16, 46, 37, 0.94)' : 'rgba(255, 253, 247, 0.88)';
    ctx.strokeStyle = npc.hotspotId ? '#F5C451' : '#C8B898';
    ctx.lineWidth = npc.hotspotId ? 2 : 1;
    ctx.beginPath();
    ctx.roundRect(cx - nw * 0.5, plateY - 12, nw, 22, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = npc.hotspotId ? '#FFFDF5' : '#1B3A30';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(npc.name, cx, plateY - 1, nw - 10);
  }

  if (npc.activeSpeech && base.forwardDistM < 9.5) {
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    const sw = Math.min(230, ctx.measureText(npc.activeSpeech).width + 20);
    const sy = plateY - 40;
    ctx.fillStyle = 'rgba(255, 253, 247, 0.96)';
    ctx.strokeStyle = '#D9A74A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - sw * 0.5, sy, sw, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#17382E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(npc.activeSpeech, cx, sy + 12, sw - 12);
  }

  ctx.restore();

  if (npc.hotspotId) {
    hitTargets.push({
      id: npc.id,
      hotspotId: npc.hotspotId,
      label: npc.name,
      screenX: cx,
      screenY: fy - spriteH * 0.55,
      radiusPx: Math.max(36, Math.min(82, spriteH * 0.45)),
      kind: 'NPC',
    });
  }
}

function drawSpatialMinimap(
  ctx: CanvasRenderingContext2D,
  w: number,
  scene: WorldSceneBlueprint,
  player: SpatialPlayerState,
  npcs: readonly RuntimeLivingNpc[],
): void {
  const mapW = 148;
  const mapH = Math.round((scene.depthM / scene.widthM) * mapW);
  const mx = w - mapW - 14;
  const my = 76;

  ctx.save();
  ctx.fillStyle = 'rgba(13, 39, 31, 0.88)';
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(mx - 6, my - 22, mapW + 12, mapH + 28, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F5C451';
  ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('BẢN ĐỒ KHÔNG GIAN', mx, my - 11);

  const sx = mapW / scene.widthM;
  const sz = mapH / scene.depthM;

  // Walkable floor area
  ctx.fillStyle = 'rgba(229, 217, 193, 0.25)';
  ctx.fillRect(mx, my, mapW, mapH);

  // Solid obstacle footprints
  for (const obj of scene.objects) {
    ctx.fillStyle = obj.kind === 'WATER' ? 'rgba(56, 189, 248, 0.72)' : 'rgba(217, 167, 74, 0.55)';
    ctx.fillRect(
      mx + (obj.x - obj.widthM * 0.5) * sx,
      my + (obj.z - obj.depthM * 0.5) * sz,
      Math.max(3, obj.widthM * sx),
      Math.max(3, obj.depthM * sz),
    );
  }

  // Portals
  for (const portal of scene.portals) {
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(mx + portal.x * sx, my + portal.z * sz, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Living NPCs
  for (const npc of npcs) {
    ctx.fillStyle = npc.hotspotId ? '#34D399' : '#93C5FD';
    ctx.beginPath();
    ctx.arc(mx + npc.x * sx, my + npc.z * sz, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player position + FOV cone
  const px = mx + player.x * sx;
  const pz = my + player.z * sz;
  ctx.fillStyle = 'rgba(245, 196, 81, 0.28)';
  ctx.beginPath();
  ctx.moveTo(px, pz);
  ctx.arc(px, pz, 18, player.yawRad - 0.52, player.yawRad + 0.52);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F5C451';
  ctx.strokeStyle = '#0B1F19';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px, pz, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders one full HiDPI frame of the V24.0 2D First-Person Spatial World and returns
 * the projected interactive hit targets for direct pointer clicks.
 */
export function renderSpatialWorldFrame(params: WorldRenderParams): RenderableHitTarget[] {
  const {
    ctx,
    w,
    h,
    scene,
    player,
    npcs,
    vistaImage,
    nearbyMatch,
    transition,
    nowMs,
    walkRipple,
    highlightedHotspotIds = [],
    completedHotspotIds = [],
  } = params;

  const hitTargets: RenderableHitTarget[] = [];
  const highlightSet = new Set(highlightedHotspotIds);
  const completedSet = new Set(completedHotspotIds);

  ctx.save();
  if (transition.cameraZoomBoost > 1.001) {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(transition.cameraZoomBoost, transition.cameraZoomBoost);
    ctx.translate(-w * 0.5, -h * 0.5);
  }

  // 1. Perspective Floor, Walls, Sky & Integrated Reference Vista
  drawPerspectiveFloorAndWalls(ctx, w, h, scene, player, vistaImage, nowMs);

  // 2. Click-to-walk target ripple on the floor plane
  if (walkRipple && nowMs - walkRipple.startedAt < 900) {
    const p = projectWorldPointToScreen(walkRipple.x, 0.04, walkRipple.z, player, w, h);
    if (p.visible && p.forwardDistM > 0.4) {
      const age = (nowMs - walkRipple.startedAt) / 900;
      ctx.save();
      ctx.strokeStyle = `rgba(245, 196, 81, ${(1 - age).toFixed(3)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(p.screenX, p.screenY, 10 + age * 28, 4 + age * 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Depth-sorted rendering queue (Painter's Algorithm: farthest -> nearest!)
  type DepthEntry =
    | { dist: number; kind: 'OBJ'; item: WorldObjectBlueprint }
    | { dist: number; kind: 'PORTAL'; item: WorldPortalBlueprint }
    | { dist: number; kind: 'NPC'; item: RuntimeLivingNpc };

  const queue: DepthEntry[] = [];
  for (const obj of scene.objects) {
    queue.push({ dist: Math.hypot(obj.x - player.x, obj.z - player.z), kind: 'OBJ', item: obj });
  }
  for (const portal of scene.portals) {
    queue.push({ dist: Math.hypot(portal.x - player.x, portal.z - player.z), kind: 'PORTAL', item: portal });
  }
  for (const npc of npcs) {
    queue.push({ dist: Math.hypot(npc.x - player.x, npc.z - player.z), kind: 'NPC', item: npc });
  }
  queue.sort((a, b) => b.dist - a.dist);

  for (const entry of queue) {
    if (entry.kind === 'OBJ') {
      const isHl = Boolean(entry.item.hotspotId && highlightSet.has(entry.item.hotspotId));
      const isDone = Boolean(entry.item.hotspotId && completedSet.has(entry.item.hotspotId));
      drawWorldObject25D(ctx, entry.item, player, w, h, nowMs, isHl, isDone, hitTargets);
    } else if (entry.kind === 'PORTAL') {
      drawPortal25D(ctx, entry.item, player, w, h, nowMs, hitTargets);
    } else {
      drawLivingNpc25D(ctx, entry.item, player, w, h, nowMs, hitTargets);
    }
  }

  // 4. Subtle ambient sunlight tint
  ctx.fillStyle = scene.theme.ambientLight;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // 5. Spatial Minimap in top-right (safe from center viewport)
  if (w >= 640) {
    drawSpatialMinimap(ctx, w, scene, player, npcs);
  }

  // 6. Center proximity interaction prompt ([E] to interact)
  if (nearbyMatch && transition.phase === 'IDLE') {
    ctx.save();
    const promptText = `[E] Tương tác · ${nearbyMatch.label}`;
    ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
    const pw = Math.min(340, ctx.measureText(promptText).width + 32);
    const px = w * 0.5 - pw * 0.5;
    const py = h - 134;
    ctx.fillStyle = 'rgba(16, 46, 37, 0.94)';
    ctx.strokeStyle = '#F5C451';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, 32, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(promptText, w * 0.5, py + 16, pw - 16);
    ctx.restore();
  }

  // 7. Environment-Motivated Transition Overlay (doorway / archway pass)
  if (transition.curtainAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(12, 28, 22, ${transition.curtainAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    if (transition.label && transition.curtainAlpha > 0.35) {
      ctx.fillStyle = '#F5C451';
      ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(transition.label, w * 0.5, h * 0.5);
    }
    ctx.restore();
  }

  return hitTargets;
}
