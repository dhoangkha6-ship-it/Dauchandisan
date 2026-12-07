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

  // 1. East Side Face (x + w, y..y+h)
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
// EXTERIOR GROUND & ARCHITECTURAL SHELL (ALIGNED WITH OFFICIAL FPT SCHOOL HUẾ PHOTOS)
// ===========================================================================

export function drawExteriorCampusGround(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
): void {
  // Soft exterior plinth shadow under the architectural dollhouse cutaway
  fillQuad(ctx, w2s, -3, 7, 103, 104, 0, 'rgba(72, 61, 43, 0.14)');

  // Sunlit brick-and-stone entrance courtyard plaza south of Main Entrance (Y ∈ [100..118])
  fillQuad(ctx, w2s, 46, 100, 94, 118, 0, '#e8dcc9');
  // Subtle manicured lawn strips flanking courtyard (`FHU_toancanh.webp`)
  fillQuad(ctx, w2s, -2, 100, 46, 118, 0, '#bdd69e');
  fillQuad(ctx, w2s, 94, 100, 106, 118, 0, '#bdd69e');

  // Paved courtyard walkway joints
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 112, 88, 0.24)';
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

  // Official FPT School Huế 3-Step Entrance Bands (`Sảnh vào FPT Schools hiện đại.png`):
  // Orange (5 GIÁ TRỊ) · Green (1 THÔNG ĐIỆP) · Blue (3 KHÁC BIỆT)
  const stepBands: ReadonlyArray<[number, number, string]> = [
    [62.2, 67.4, '#f2741f'],
    [67.4, 72.6, '#2ea44f'],
    [72.6, 77.8, '#1d70c9'],
  ];
  for (let row = 0; row < 3; row++) {
    const y0 = 100.3 + row * 1.15;
    for (const [x0, x1, col] of stepBands) {
      fillQuad(ctx, w2s, x0, y0, x1, y0 + 0.92, 0.08, col);
    }
  }

  // Iconic 3D Orange "FPT EDUCATION · HUE CAMPUS" lawn emblem (`FHU_toancanh.webp` & `HUE-1.webp`)
  const signBase = w2s(24, 113.2, 0.5);
  ctx.save();
  ctx.fillStyle = 'rgba(255, 250, 240, 0.88)';
  ctx.strokeStyle = '#d96918';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(signBase.x - 58, signBase.y - 11, 116, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e06214';
  ctx.font = "800 10px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FPT EDUCATION · HUẾ', signBase.x, signBase.y + 0.5);
  ctx.restore();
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
  // Signature FPT sky-blue lower wainscot band (`Góc F-Star giữa dải ngân hà.png` & `Sảnh trường rực rỡ cùng góc 20_11.png`)
  drawWallFaceQuad(ctx, w2s, 17.6, 9.85, 99.2, 9.85, 0.2, 3.3, '#4ea3db');

  // Subtle exterior architectural white vertical louvers on upper North facade (`FHU_toancanh.webp`)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = Math.max(1.5, unitPx * 0.14);
  for (let lx = 20; lx <= 97; lx += 3.2) {
    const a = w2s(lx, 8.2, wallH - 0.1);
    const b = w2s(lx, 8.2, wallH - 2.6);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();

  // 2. West Wing Wall enclosing F-STAR CORNER left side (X = 17.5, Y ∈ [9.5..31])
  drawIsoBox(ctx, w2s, 16.0, 9.5, 1.6, 21.8, wallH, {
    top: '#f4efe4',
    front: '#ece4d6',
    side: '#f8f4ec',
    stroke: '#c8bca6',
  });
  for (const fy of [14.5, 22.5]) {
    drawWallFaceQuad(ctx, w2s, 17.68, fy, 17.68, fy + 5.2, 4.2, 8.4, '#262d38');
    drawWallFaceQuad(ctx, w2s, 17.72, fy + 0.4, 17.72, fy + 4.8, 4.6, 8.0, '#fff3dc');
    drawWallFaceQuad(ctx, w2s, 17.74, fy + 0.7, 17.74, fy + 4.5, 5.8, 7.6, '#70b4e8');
  }

  // 3. West Library Wall with Sunlit Windows, Sky-Blue Roller Blinds & Iconic House-Shaped Reading Nooks
  // (`Thư viện FPT Huế sống động.png`)
  drawIsoBox(ctx, w2s, -0.5, 37.5, 1.5, 62.5, 11.4, {
    top: '#f3ede0',
    front: '#e6ded0',
    side: '#faf5ea',
    stroke: '#c8bca6',
  });
  // 4 tall sunlit windows paired with Tables 1–4 + iconic FPT sky-blue roller blinds
  for (const wy of [41.5, 56.5, 71.5, 86.0]) {
    drawWallFaceQuad(ctx, w2s, 1.08, wy, 1.08, wy + 10.2, 2.8, 10.0, '#d8f1ff');
    drawWallFaceQuad(ctx, w2s, 1.1, wy + 0.4, 1.1, wy + 9.8, 2.9, 5.5, '#b6dfa2');
    drawWallFaceQuad(ctx, w2s, 1.12, wy, 1.12, wy + 10.2, 7.8, 10.0, '#6bb1e0');
    drawWallFaceQuad(ctx, w2s, 1.12, wy - 0.2, 1.12, wy + 10.4, 2.4, 2.85, '#f2e8d8');
  }

  // Iconic Wood-Framed House-Shaped Reading Nooks along Library North-West feature bay (`Thư viện FPT Huế sống động.png`)
  const nookPositions = [42.0, 57.0, 72.0];
  for (const ny of nookPositions) {
    const pBL = w2s(1.16, ny, 0.2);
    const pBR = w2s(1.16, ny + 4.2, 0.2);
    const pMR = w2s(1.16, ny + 4.2, 5.6);
    const pPeak = w2s(1.16, ny + 2.1, 7.6);
    const pML = w2s(1.16, ny, 5.6);
    ctx.save();
    ctx.fillStyle = 'rgba(235, 224, 206, 0.62)';
    ctx.strokeStyle = '#c49a6c';
    ctx.lineWidth = Math.max(1.8, unitPx * 0.14);
    ctx.beginPath();
    ctx.moveTo(pBL.x, pBL.y);
    ctx.lineTo(pBR.x, pBR.y);
    ctx.lineTo(pMR.x, pMR.y);
    ctx.lineTo(pPeak.x, pPeak.y);
    ctx.lineTo(pML.x, pML.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm hanging pendant lamp inside each house nook
    const lampCord = w2s(1.16, ny + 2.1, 6.2);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(pPeak.x, pPeak.y);
    ctx.lineTo(lampCord.x, lampCord.y);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lampCord.x, lampCord.y + 1.5, Math.max(2.2, unitPx * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. East Lobby Cutaway Wall (X = 99.0, Y ∈ [9.5..100])
  drawIsoBox(ctx, w2s, 98.6, 9.5, 1.5, 90.5, 7.8, {
    top: '#f2ece0',
    front: '#e3dacb',
    side: '#ebe3d5',
    stroke: '#c4b8a2',
  });

  // Subtle interior wall contact ambient occlusion
  fillQuad(ctx, w2s, 17.5, 9.8, 98.8, 11.4, 0.01, 'rgba(62, 54, 42, 0.10)');
  fillQuad(ctx, w2s, 1.0, 38.0, 2.5, 99.4, 0.01, 'rgba(62, 54, 42, 0.09)');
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

  fillQuad(ctx, w2s, 0.8, 33.8, 39.4, 36.2, 0.03, 'rgba(72, 92, 112, 0.16)');
  drawIsoBox(ctx, w2s, 0.8, y - 0.5, 38.6, 1.0, 0.65, {
    top: '#95a5b6',
    front: '#7b8c9e',
    side: '#647587',
    stroke: '#526273',
  });

  // Transparent glass panes with official Red / Green / Blue FPT safety stripe (`Thư viện qua vách kính rực rỡ.png`)
  drawWallFaceQuad(ctx, w2s, 1.0, y, 39.2, y, 0.65, h, 'rgba(176, 224, 248, 0.28)');
  drawWallFaceQuad(ctx, w2s, 1.0, y, 13.7, y, 3.6, 4.15, 'rgba(224, 62, 54, 0.68)');
  drawWallFaceQuad(ctx, w2s, 13.7, y, 26.4, y, 3.6, 4.15, 'rgba(46, 164, 79, 0.68)');
  drawWallFaceQuad(ctx, w2s, 26.4, y, 39.2, y, 3.6, 4.15, 'rgba(29, 112, 201, 0.68)');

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
  // Official Red / Green / Blue FPT glass ribbon (`Sảnh thư viện đón nắng.png`)
  const span = (maxY - minY) / 3;
  drawWallFaceQuad(ctx, w2s, x, minY, x, minY + span, 3.6, 4.15, 'rgba(224, 62, 54, 0.7)');
  drawWallFaceQuad(ctx, w2s, x, minY + span, x, minY + span * 2, 3.6, 4.15, 'rgba(46, 164, 79, 0.7)');
  drawWallFaceQuad(ctx, w2s, x, minY + span * 2, x, maxY, 3.6, 4.15, 'rgba(29, 112, 201, 0.7)');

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

  drawWallFaceQuad(ctx, w2s, x, 55.2, x, 85.8, h - 0.9, h + 0.5, '#284e40');
  const signCenter = w2s(x, 70.5, h + 0.6);
  ctx.save();
  const fontSize = Math.max(9.5, Math.round(unitPx * 0.64));
  ctx.font = `800 ${fontSize}px 'Be Vietnam Pro', system-ui, sans-serif`;
  const labelText = 'GAMMA 1.01 · THƯ VIỆN';
  const tw = ctx.measureText(labelText).width;
  const padX = Math.max(8, unitPx * 0.55);
  const boxH = fontSize + 9;
  ctx.fillStyle = '#b91c1c';
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(signCenter.x - tw / 2 - padX, signCenter.y - boxH / 2, tw + padX * 2, boxH, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, signCenter.x, signCenter.y + 0.5);
  ctx.restore();

  const topLeafStart = 55.8;
  const topLeafEnd = Math.max(topLeafStart + 2.2, 70.2 - slide);
  drawWallFaceQuad(ctx, w2s, x, topLeafStart, x, topLeafEnd, 0.2, h - 0.9, 'rgba(194, 234, 252, 0.34)');
  drawWallFaceQuad(ctx, w2s, x, topLeafStart, x, topLeafEnd, 3.6, 4.15, 'rgba(29, 112, 201, 0.68)');
  drawDoorHandle(ctx, w2s, x, topLeafEnd - 0.9, unitPx);

  const botLeafEnd = 85.2;
  const botLeafStart = Math.min(botLeafEnd - 2.2, 70.8 + slide);
  drawWallFaceQuad(ctx, w2s, x, botLeafStart, x, botLeafEnd, 0.2, h - 0.9, 'rgba(194, 234, 252, 0.34)');
  drawWallFaceQuad(ctx, w2s, x, botLeafStart, x, botLeafEnd, 3.6, 4.15, 'rgba(46, 164, 79, 0.68)');
  drawDoorHandle(ctx, w2s, x, botLeafStart + 0.9, unitPx);
}

export function drawCutawaySouthWall(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  minX: number,
  maxX: number,
  unitPx: number,
): void {
  drawIsoBox(ctx, w2s, minX, 99.1, maxX - minX, 1.4, 2.35, {
    top: '#f4eee2',
    front: '#64748b',
    side: '#475569',
    stroke: '#334155',
  });
  drawWallFaceQuad(ctx, w2s, minX, 99.8, maxX, 99.8, 2.35, 3.8, 'rgba(182, 224, 246, 0.22)');
  void unitPx;
}

export function drawMainEntranceDoorAndWelcomeArch(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  openAmount: number,
  unitPx: number,
): void {
  // Zone A: Main Glass Entrance (X ∈ [62.8..77.2], Y = 99.8)
  // Authentic Vibrant FPT Blue "Welcome to FPT SCHOOLS" overhead banner (`Sảnh vào FPT Schools hiện đại.png`)
  const y = 99.8;
  const h = 9.0;
  const slide = openAmount * 4.8;

  // Charcoal architectural columns with white louver accent (`FHU_toancanh.webp` & `Sảnh vào FPT Schools hiện đại.png`)
  drawIsoBox(ctx, w2s, 62.0, 99.0, 1.3, 1.6, h + 0.8, {
    top: '#ffffff',
    front: '#566370',
    side: '#3f4b57',
    stroke: '#2d3742',
  });
  drawIsoBox(ctx, w2s, 76.7, 99.0, 1.3, 1.6, h + 0.8, {
    top: '#ffffff',
    front: '#566370',
    side: '#3f4b57',
    stroke: '#2d3742',
  });

  const leftEnd = Math.max(64.2, 69.8 - slide);
  const rightStart = Math.min(75.8, 70.2 + slide);
  drawWallFaceQuad(ctx, w2s, 63.3, y, leftEnd, y, 0.2, h - 1.2, 'rgba(186, 228, 250, 0.36)');
  drawWallFaceQuad(ctx, w2s, rightStart, y, 76.7, y, 0.2, h - 1.2, 'rgba(186, 228, 250, 0.36)');

  // Official Vibrant FPT Blue Banner Box (`Sảnh vào FPT Schools hiện đại.png`)
  drawIsoBox(
    ctx,
    w2s,
    61.6,
    98.8,
    16.8,
    1.9,
    2.2,
    {
      top: '#ffffff',
      front: '#1767c4',
      side: '#104e98',
      stroke: '#0d3f7d',
    },
    h - 1.2,
  );

  const bannerCenter = w2s(70.0, 100.7, h + 0.15);
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.max(9.5, Math.round(unitPx * 0.68))}px 'Be Vietnam Pro', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Welcome to FPT SCHOOLS', bannerCenter.x, bannerCenter.y - 2);
  ctx.fillStyle = '#fde047';
  ctx.font = `700 ${Math.max(7.5, Math.round(unitPx * 0.44))}px 'Be Vietnam Pro', system-ui, sans-serif`;
  ctx.fillText('Trải nghiệm để trưởng thành', bannerCenter.x, bannerCenter.y + Math.max(8, unitPx * 0.56));
  ctx.restore();
}

export function drawCutawayCeilingAccents(
  ctx: CanvasRenderingContext2D,
  w2s: WorldToScreenFn,
  unitPx: number,
): void {
  // Open-roof architectural signature hints at upper cutaway frame (NEVER obscures playable floor!)
  ctx.save();
  ctx.globalAlpha = 0.64;

  // 1. Main Lobby Iconic Orange / White / Grey Ceiling Slats (`Sảnh trường rực rỡ cùng góc 20_11.png`)
  const beamColors = ['#ea580c', '#ffffff', '#6b7280', '#ea580c', '#ffffff', '#6b7280', '#ea580c'];
  for (let i = 0; i < beamColors.length; i++) {
    const bx = 45 + i * 7.6;
    const a = w2s(bx, 9.6, 12.6);
    const b = w2s(bx, 18.2, 12.6);
    ctx.strokeStyle = beamColors[i];
    ctx.lineWidth = Math.max(2.6, unitPx * 0.25);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // 2. Library Iconic Colorful Hanging Ring Lights (`Thư viện FPT Huế sống động.png` & `Thư viện qua vách kính rực rỡ.png`)
  const ringLights: ReadonlyArray<[number, number, string]> = [
    [9.5, 42.5, '#e53935'],
    [22.5, 41.5, '#fbc02d'],
    [33.0, 44.0, '#1e88e5'],
    [15.5, 53.5, '#ec6a9a'],
    [28.5, 52.5, '#f8fafc'],
  ];
  ctx.globalAlpha = 0.58;
  for (const [rx, ry, col] of ringLights) {
    const p = w2s(rx, ry, 12.4);
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2.2, unitPx * 0.22);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, unitPx * 1.15, unitPx * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
