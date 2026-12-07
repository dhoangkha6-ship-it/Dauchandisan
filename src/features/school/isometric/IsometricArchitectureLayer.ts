import type { ScreenPoint } from './IsometricProjection';

export type WorldToScreenFn = (x: number, y: number, z?: number) => ScreenPoint;

// ===========================================================================
// LOW-LEVEL ISOMETRIC PRIMITIVE & AFFINE TEXTURE PROJECTION HELPERS
// ===========================================================================

export function traceQuadPath(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  z: number,
): void {
  const a = w2s(minX, minY, z);
  const b = w2s(maxX, minY, z);
  const c = w2s(maxX, maxY, z);
  const d = w2s(minX, maxY, z);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
}

export function fillQuad(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  z: number,
  fillStyle: string,
): void {
  ctx.save();
  ctx.fillStyle = fillStyle;
  traceQuadPath(ctx, w2s, minX, minY, maxX, maxY, z);
  ctx.fill();
  ctx.restore();
}

export function strokeQuad(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  z: number,
  strokeStyle: string,
  lineWidth: number,
): void {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  traceQuadPath(ctx, w2s, minX, minY, maxX, maxY, z);
  ctx.stroke();
  ctx.restore();
}

export function drawWallFaceQuad(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  zBot: number,
  zTop: number,
  fillStyle: string,
): void {
  const a = w2s(x1, y1, zBot);
  const b = w2s(x2, y2, zBot);
  const c = w2s(x2, y2, zTop);
  const d = w2s(x1, y1, zTop);
  ctx.save();
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Renders a crisp 3-face orthographic isometric volume (Top, South Front, East Side — visible under yaw = -22°).
 */
export function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  x: number,
  y: number,
  w: number,
  h: number,
  zHeight: number,
  colors: { top: string; front: string; side: string; stroke: string; lineWidth?: number },
  baseZ = 0,
): void {
  const zTop = baseZ + zHeight;
  const lw = colors.lineWidth ?? 1.25;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = colors.stroke;

  // 1. East Side Face (x + w, y..y+h) — visible because camera views from South-Southwest (yaw = -22°)
  const s1 = w2s(x + w, y, baseZ);
  const s2 = w2s(x + w, y + h, baseZ);
  const s3 = w2s(x + w, y + h, zTop);
  const s4 = w2s(x + w, y, zTop);
  ctx.fillStyle = colors.side;
  ctx.beginPath();
  ctx.moveTo(s1.x, s1.y);
  ctx.lineTo(s2.x, s2.y);
  ctx.lineTo(s3.x, s3.y);
  ctx.lineTo(s4.x, s4.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. South Front Face (x..x+w, y + h)
  const f1 = w2s(x, y + h, baseZ);
  const f2 = w2s(x + w, y + h, baseZ);
  const f3 = w2s(x + w, y + h, zTop);
  const f4 = w2s(x, y + h, zTop);
  ctx.fillStyle = colors.front;
  ctx.beginPath();
  ctx.moveTo(f1.x, f1.y);
  ctx.lineTo(f2.x, f2.y);
  ctx.lineTo(f3.x, f3.y);
  ctx.lineTo(f4.x, f4.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3. Top Roof Face (x..x+w, y..y+h, zTop)
  const t1 = w2s(x, y, zTop);
  const t2 = w2s(x + w, y, zTop);
  const t3 = w2s(x + w, y + h, zTop);
  const t4 = w2s(x, y + h, zTop);
  ctx.fillStyle = colors.top;
  ctx.beginPath();
  ctx.moveTo(t1.x, t1.y);
  ctx.lineTo(t2.x, t2.y);
  ctx.lineTo(t3.x, t3.y);
  ctx.lineTo(t4.x, t4.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Maps a rectangular crop of a hand-painted image onto ANY orthographic isometric parallelogram
 * defined by top-left (`pTL`), top-right (`pTR`), and bottom-left (`pBL`) screen points!
 */
export function drawImageInParallelogram(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  pTL: ScreenPoint,
  pTR: ScreenPoint,
  pBL: ScreenPoint,
): void {
  const ux = pTR.x - pTL.x;
  const uy = pTR.y - pTL.y;
  const vx = pBL.x - pTL.x;
  const vy = pBL.y - pTL.y;
  if (Math.hypot(ux, uy) < 1 || Math.hypot(vx, vy) < 1) return;

  ctx.save();
  ctx.transform(ux / sw, uy / sw, vx / sh, vy / sh, pTL.x, pTL.y);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  ctx.restore();
}

export function drawPaintedTileGrid(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  step: number,
  strokeStyle: string,
): void {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = minX; x <= maxX; x += step) {
    const a = w2s(x, minY, 0);
    const b = w2s(x, maxY, 0);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  for (let y = minY; y <= maxY; y += step) {
    const a = w2s(minX, y, 0);
    const b = w2s(maxX, y, 0);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
  ctx.restore();
}

// ===========================================================================
// EXTERIOR GROUND & ARCHITECTURAL SHELL (FPT SCHOOL HUE + LIBRARY V2)
// ===========================================================================

export function drawExteriorCampusGround(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
): void {
  // Soft exterior plinth shadow under the entire architectural dollhouse cutaway
  fillQuad(ctx, w2s, -3, 7, 103, 104, 0, 'rgba(72, 61, 43, 0.14)');

  // Sunlit stone entrance courtyard plaza south of Main Entrance (Y ∈ [100..118])
  fillQuad(ctx, w2s, 46, 100, 94, 118, 0, '#e8e0cf');
  // Subtle lawn strips flanking courtyard
  fillQuad(ctx, w2s, -2, 100, 46, 118, 0, '#c6dca8');
  fillQuad(ctx, w2s, 94, 100, 106, 118, 0, '#c6dca8');

  // Paved stone tiles on courtyard walkway
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 118, 96, 0.24)';
  ctx.lineWidth = 1;
  for (let x = 50; x <= 90; x += 5) {
    const a = w2s(x, 100, 0);
    const b = w2s(x, 118, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let y = 104; y <= 116; y += 4) {
    const a = w2s(46, y, 0);
    const b = w2s(94, y, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();

  // Colorful iconic 5-Value entrance steps leading into Main Door (X ∈ [62..78], Y ∈ [100..104.5])
  const stepColors = ['#ef5350', '#fb8c00', '#fdd835', '#43a047', '#1e88e5'];
  for (let i = 0; i < stepColors.length; i++) {
    const y0 = 100.2 + i * 0.82;
    fillQuad(ctx, w2s, 62.6, y0, 77.4, y0 + 0.78, 0.08, stepColors[i]);
  }
}

export function drawBackArchitecturalWalls(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  unitPx: number,
): void {
  const wallH = 12.2;

  // 1. North Back Wall behind F-STAR CORNER & Main Lobby (X ∈ [17.5..99.5], Y = 9.5)
  drawIsoBox(ctx, w2s, 17.5, 8.2, 82.0, 1.6, wallH, {
    top: '#f4efe4',
    front: '#fbf8f2',
    side: '#e7dfd0',
    stroke: '#c8bca6',
  });
  // Sky-blue wainscot stripe matching real FPT School Huế hallway walls
  drawWallFaceQuad(ctx, w2s, 17.6, 9.85, 99.2, 9.85, 0.2, 3.2, '#53a6dc');

  // 2. West Wing Wall enclosing F-STAR CORNER left side (X = 17.5, Y ∈ [9.5..31])
  drawIsoBox(ctx, w2s, 16.0, 9.5, 1.6, 21.8, wallH, {
    top: '#f4efe4',
    front: '#ece4d6',
    side: '#f8f4ec',
    stroke: '#c8bca6',
  });
  // Framed student activity photo prints along F-STAR left wall
  for (const fy of [14.5, 22.5]) {
    drawWallFaceQuad(ctx, w2s, 17.68, fy, 17.68, fy + 5.2, 4.2, 8.4, '#262d38');
    drawWallFaceQuad(ctx, w2s, 17.72, fy + 0.4, 17.72, fy + 4.8, 4.6, 8.0, '#fff3dc');
    drawWallFaceQuad(ctx, w2s, 17.74, fy + 0.7, 17.74, fy + 4.5, 5.8, 7.6, '#70b4e8');
  }

  // 3. West Library Wall with Sunlit Windows & Sky-Blue Roller Blinds (X = 0.6, Y ∈ [37.5..100])
  drawIsoBox(ctx, w2s, -0.5, 37.5, 1.5, 62.5, 11.4, {
    top: '#f3ede0',
    front: '#e6ded0',
    side: '#faf5ea',
    stroke: '#c8bca6',
  });
  // 4 tall sunlit windows paired with Tables 1–4 + iconic FPT sky-blue roller blinds!
  for (const wy of [41.5, 56.5, 71.5, 86.0]) {
    drawWallFaceQuad(ctx, w2s, 1.08, wy, 1.08, wy + 10.2, 2.8, 10.0, '#d8f1ff');
    // Soft green trees glimpsed outside sunlit window
    drawWallFaceQuad(ctx, w2s, 1.1, wy + 0.4, 1.1, wy + 9.8, 2.9, 5.5, '#b6dfa2');
    // Sky-blue roller blind rolled partly down at top of window
    drawWallFaceQuad(ctx, w2s, 1.12, wy, 1.12, wy + 10.2, 7.8, 10.0, '#6bb1e0');
    // Window sill
    drawWallFaceQuad(ctx, w2s, 1.12, wy - 0.2, 1.12, wy + 10.4, 2.4, 2.85, '#f2e8d8');
  }

  // 4. East Lobby Cutaway Wall (X = 99.0, Y ∈ [9.5..100], lower cutaway so Piano & Lobby stay open)
  drawIsoBox(ctx, w2s, 98.6, 9.5, 1.5, 90.5, 7.8, {
    top: '#f2ece0',
    front: '#e3dacb',
    side: '#ebe3d5',
    stroke: '#c4b8a2',
  });

  // Subtle interior wall contact ambient occlusion
  fillQuad(ctx, w2s, 17.5, 9.8, 98.8, 11.4, 0.01, 'rgba(62, 54, 42, 0.10)');
  fillQuad(ctx, w2s, 1.0, 38.0, 2.5, 99.4, 0.01, 'rgba(62, 54, 42, 0.09)');
  void unitPx;
}

export function drawUpperGlassPartition(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  unitPx: number,
): void {
  // Zone G: Solid Transparent Upper Glass Partition (X ∈ [0.8..39.2], Y = 34.5)
  // Separates Library from F-STAR CORNER — impassable collider!
  const h = 9.4;
  const y = 34.8;

  // Floor metallic track + subtle glass shadow
  fillQuad(ctx, w2s, 0.8, 33.8, 39.4, 36.2, 0.03, 'rgba(72, 92, 112, 0.16)');
  drawIsoBox(ctx, w2s, 0.8, y - 0.5, 38.6, 1.0, 0.65, {
    top: '#95a5b6',
    front: '#7b8c9e',
    side: '#647587',
    stroke: '#526273',
  });

  // Transparent glass panes with painterly reflections
  drawWallFaceQuad(ctx, w2s, 1.0, y, 39.2, y, 0.65, h, 'rgba(176, 224, 248, 0.28)');
  // Decorative translucent blue/green/orange safety stripe along glass middle
  drawWallFaceQuad(ctx, w2s, 1.0, y, 39.2, y, 3.6, 4.1, 'rgba(59, 150, 217, 0.42)');
  drawWallFaceQuad(ctx, w2s, 1.0, y, 39.2, y, 4.1, 4.4, 'rgba(242, 111, 29, 0.42)');

  // Anodized vertical mullions & top beam
  ctx.save();
  ctx.strokeStyle = '#6f8092';
  ctx.lineWidth = Math.max(1.5, unitPx * 0.11);
  for (let gx = 1.0; gx <= 39.2; gx += 6.35) {
    const bot = w2s(gx, y, 0.5);
    const top = w2s(gx, y, h);
    ctx.beginPath();
    ctx.moveTo(bot.x, bot.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
  }
  const topA = w2s(1.0, y, h);
  const topB = w2s(39.2, y, h);
  ctx.lineWidth = Math.max(2.2, unitPx * 0.16);
  ctx.beginPath();
  ctx.moveTo(topA.x, topA.y);
  ctx.lineTo(topB.x, topB.y);
  ctx.stroke();
  ctx.restore();
}

export function drawRightLibraryGlassSegment(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  minY: number,
  maxY: number,
  unitPx: number,
): void {
  const x = 39.0;
  const h = 9.2;
  drawIsoBox(ctx, w2s, x - 0.45, minY, 0.9, maxY - minY, 0.6, {
    top: '#95a5b6',
    front: '#7b8c9e',
    side: '#647587',
    stroke: '#526273',
  });
  drawWallFaceQuad(ctx, w2s, x, minY, x, maxY, 0.6, h, 'rgba(176, 224, 248, 0.28)');
  drawWallFaceQuad(ctx, w2s, x, minY, x, maxY, 3.6, 4.05, 'rgba(59, 150, 217, 0.45)');
  drawWallFaceQuad(ctx, w2s, x, minY, x, maxY, 4.05, 4.35, 'rgba(242, 111, 29, 0.45)');

  ctx.save();
  ctx.strokeStyle = '#68798a';
  ctx.lineWidth = Math.max(1.5, unitPx * 0.11);
  const step = (maxY - minY) / 3;
  for (let i = 0; i <= 3; i++) {
    const gy = minY + i * step;
    const b = w2s(x, gy, 0.5);
    const t = w2s(x, gy, h);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
  }
  const ta = w2s(x, minY, h);
  const tb = w2s(x, maxY, h);
  ctx.lineWidth = Math.max(2.2, unitPx * 0.16);
  ctx.beginPath();
  ctx.moveTo(ta.x, ta.y);
  ctx.lineTo(tb.x, tb.y);
  ctx.stroke();
  ctx.restore();
}

function drawDoorHandle(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  x: number,
  y: number,
  unitPx: number,
): void {
  const a = w2s(x, y, 2.8);
  const b = w2s(x, y, 5.2);
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(2, unitPx * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}

export function drawLibrarySlidingGlassDoor(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  openAmount: number,
  unitPx: number,
): void {
  // Zone F: Interactive Automatic Sliding Glass Entrance (X = 39, Y ∈ [55.5..85.5])
  const x = 39.0;
  const h = 9.2;
  const slide = openAmount * 9.2;

  // Overhead dark-teal aluminum doorway lintel + high-contrast emerald & gold "CỬA THƯ VIỆN" plaque
  drawWallFaceQuad(ctx, w2s, x, 55.2, x, 85.8, h - 0.9, h + 0.5, '#284e40');
  const signCenter = w2s(x, 70.5, h + 0.6);
  ctx.save();
  const fontSize = Math.max(10, Math.round(unitPx * 0.68));
  ctx.font = `800 ${fontSize}px 'Plus Jakarta Sans', sans-serif`;
  const labelText = 'CỬA THƯ VIỆN';
  const tw = ctx.measureText(labelText).width;
  const padX = Math.max(8, unitPx * 0.55);
  const boxH = fontSize + 9;
  ctx.fillStyle = '#224438';
  ctx.strokeStyle = '#f0cb75';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(signCenter.x - tw / 2 - padX, signCenter.y - boxH / 2, tw + padX * 2, boxH, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fbf7ee';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, signCenter.x, signCenter.y + 0.5);
  ctx.restore();

  // Top sliding door leaf (slides North toward Y = 55.5)
  const topLeafStart = 55.8;
  const topLeafEnd = Math.max(topLeafStart + 2.2, 70.2 - slide);
  drawWallFaceQuad(ctx, w2s, x, topLeafStart, x, topLeafEnd, 0.2, h - 0.9, 'rgba(194, 234, 252, 0.34)');
  drawDoorHandle(ctx, w2s, x, topLeafEnd - 0.9, unitPx);

  // Bottom sliding door leaf (slides South toward Y = 85.5)
  const botLeafEnd = 85.2;
  const botLeafStart = Math.min(botLeafEnd - 2.2, 70.8 + slide);
  drawWallFaceQuad(ctx, w2s, x, botLeafStart, x, botLeafEnd, 0.2, h - 0.9, 'rgba(194, 234, 252, 0.34)');
  drawDoorHandle(ctx, w2s, x, botLeafStart + 0.9, unitPx);
}

export function drawCutawaySouthWall(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  minX: number,
  maxX: number,
  unitPx: number,
): void {
  // Cutaway low architectural curb along South wall so Library interior & Lobby stay 100% readable!
  drawIsoBox(ctx, w2s, minX, 99.1, maxX - minX, 1.4, 2.35, {
    top: '#f4eee2',
    front: '#e3d9c7',
    side: '#d6cbb7',
    stroke: '#b7a98f',
  });
  // Subtle translucent glass ribbon hint atop curb
  drawWallFaceQuad(ctx, w2s, minX, 99.8, maxX, 99.8, 2.35, 3.8, 'rgba(182, 224, 246, 0.20)');
  void unitPx;
}

export function drawMainEntranceDoorAndWelcomeArch(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  openAmount: number,
  unitPx: number,
): void {
  // Zone A: Main Glass Entrance (X ∈ [62.8..77.2], Y = 99.8) + "WELCOME TO FPT SCHOOLS" Overhead Arch
  const y = 99.8;
  const h = 9.0;
  const slide = openAmount * 4.8;

  // Left & right steel entrance pillars
  drawIsoBox(ctx, w2s, 62.2, 99.0, 1.1, 1.6, h + 0.6, {
    top: '#52606d',
    front: '#3e4c59',
    side: '#323f4b',
    stroke: '#27323d',
  });
  drawIsoBox(ctx, w2s, 76.8, 99.0, 1.1, 1.6, h + 0.6, {
    top: '#52606d',
    front: '#3e4c59',
    side: '#323f4b',
    stroke: '#27323d',
  });

  // Sliding glass leaves
  const leftEnd = Math.max(64.2, 69.8 - slide);
  const rightStart = Math.min(75.8, 70.2 + slide);
  drawWallFaceQuad(ctx, w2s, 63.3, y, leftEnd, y, 0.2, h - 1.2, 'rgba(186, 228, 250, 0.36)');
  drawWallFaceQuad(ctx, w2s, rightStart, y, 76.7, y, 0.2, h - 1.2, 'rgba(186, 228, 250, 0.36)');

  // Signature Warm FPT Orange & Cream "WELCOME TO FPT SCHOOLS" Overhead Arch Header
  drawIsoBox(
    ctx,
    w2s,
    62.0,
    98.9,
    16.0,
    1.8,
    1.8,
    {
      top: '#f26f1d',
      front: '#fbf7ee',
      side: '#e3c79b',
      stroke: '#c45814',
    },
    h - 1.2,
  );

  const bannerCenter = w2s(70.0, 100.7, h - 0.2);
  ctx.save();
  ctx.fillStyle = '#c2410c';
  ctx.font = `800 ${Math.max(9, Math.round(unitPx * 0.66))}px 'Plus Jakarta Sans', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WELCOME TO FPT SCHOOLS', bannerCenter.x, bannerCenter.y);
  ctx.restore();
}

export function drawCutawayCeilingAccents(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  unitPx: number,
): void {
  // Open-roof architectural signature hints at ceiling edge (NEVER obscures playable floor!)
  ctx.save();
  ctx.globalAlpha = 0.55;

  // Subtle FPT red/white/grey ceiling accent beams at the very top edge of Main Lobby (Y = 10..16)
  const beamColors = ['#e04f43', '#ffffff', '#7b8794', '#f26f1d', '#ffffff', '#7b8794'];
  for (let i = 0; i < beamColors.length; i++) {
    const bx = 46 + i * 8.4;
    const a = w2s(bx, 9.6, 12.6);
    const b = w2s(bx, 17.5, 12.6);
    ctx.strokeStyle = beamColors[i];
    ctx.lineWidth = Math.max(2.5, unitPx * 0.24);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}
