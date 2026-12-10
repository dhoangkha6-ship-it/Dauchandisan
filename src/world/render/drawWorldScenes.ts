import type { SceneDepthProp, WorldSceneId } from '../types';
import { getSceneBackdropPlate } from './sceneAssetLoader';

/**
 * Helper: Draws a portion of a hand-painted architectural backdrop plate with ZERO stretching
 * (source crop aspect matches destination rect aspect) and soft feathered side blending
 * so it merges seamlessly into surrounding painted sky/walls/ground.
 */
function drawFeatheredPlate(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sxPct: number,
  syPct: number,
  swPct: number,
  shPct: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  featherSidePx = 28,
): void {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;
  if (natW <= 0 || natH <= 0) return;

  const sx = Math.round(natW * sxPct);
  const sy = Math.round(natH * syPct);
  const sw = Math.round(natW * swPct);
  const sh = Math.round(natH * shPct);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);

  if (featherSidePx > 0) {
    // Subtle grounding shadow along bottom join so wall meets floor naturally
    const botGrad = ctx.createLinearGradient(0, dy + dh - 14, 0, dy + dh);
    botGrad.addColorStop(0, 'rgba(28, 38, 34, 0)');
    botGrad.addColorStop(1, 'rgba(28, 38, 34, 0.16)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(dx, dy + dh - 14, dw, 14);
  }
  ctx.restore();
}

/**
 * Painterly multi-layered hand-painted foliage cluster with gentle wind sway (`timeSec`).
 */
function drawPainterlyTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  foliageDark: string,
  foliageMid: string,
  foliageLight: string,
  timeSec = 0,
  blossomColor?: string,
): void {
  const sway = Math.sin(timeSec * 1.15 + cx * 0.015) * 2.4;

  // Soft dappled ground shadow
  ctx.save();
  ctx.fillStyle = 'rgba(22, 46, 34, 0.18)';
  ctx.beginPath();
  ctx.ellipse(cx + 12, cy + radius * 0.78, radius * 1.05, radius * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hand-inked trunk with bark highlight
  ctx.fillStyle = '#6E4E3A';
  ctx.strokeStyle = '#3C281C';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy - 6);
  ctx.quadraticCurveTo(cx - 9, cy + radius * 0.42, cx - 11, cy + radius * 0.76);
  ctx.lineTo(cx + 10, cy + radius * 0.76);
  ctx.quadraticCurveTo(cx + 8, cy + radius * 0.42, cx + 6, cy - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Deep shadow canopy layer
  ctx.translate(sway, 0);
  ctx.fillStyle = foliageDark;
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 4, radius * 0.86, 0, Math.PI * 2);
  ctx.arc(cx - radius * 0.56, cy + 8, radius * 0.66, 0, Math.PI * 2);
  ctx.arc(cx + radius * 0.6, cy + 7, radius * 0.64, 0, Math.PI * 2);
  ctx.fill();

  // Mid sunlit foliage tufts
  ctx.fillStyle = foliageMid;
  ctx.beginPath();
  ctx.arc(cx, cy - 10, radius * 0.9, 0, Math.PI * 2);
  ctx.arc(cx - radius * 0.54, cy - 2, radius * 0.66, 0, Math.PI * 2);
  ctx.arc(cx + radius * 0.52, cy - 1, radius * 0.62, 0, Math.PI * 2);
  ctx.fill();

  // Warm upper-left morning sunlight highlights
  ctx.fillStyle = foliageLight;
  ctx.beginPath();
  ctx.arc(cx - radius * 0.24, cy - radius * 0.36, radius * 0.48, 0, Math.PI * 2);
  ctx.arc(cx + radius * 0.22, cy - radius * 0.24, radius * 0.38, 0, Math.PI * 2);
  ctx.arc(cx - radius * 0.55, cy - radius * 0.14, radius * 0.32, 0, Math.PI * 2);
  ctx.fill();

  // Subtle hand-painted botanical ink outline accents
  ctx.strokeStyle = 'rgba(24, 58, 38, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy - 10, radius * 0.9, Math.PI * 1.05, Math.PI * 1.92);
  ctx.stroke();

  if (blossomColor) {
    ctx.fillStyle = blossomColor;
    const spots = [
      [-0.48, -0.34, 7.5],
      [0.08, -0.54, 8.5],
      [0.44, -0.2, 7.2],
      [-0.2, 0.04, 6.8],
      [0.24, 0.12, 7.4],
      [-0.6, 0.06, 6.0],
    ];
    for (const [sx, sy, br] of spots) {
      ctx.beginPath();
      ctx.arc(cx + sx * radius, cy + sy * radius, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPottedPlant(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(24, 38, 32, 0.16)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // White ceramic planter
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-11, -16);
  ctx.lineTo(11, -16);
  ctx.lineTo(8, 3);
  ctx.lineTo(-8, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lush leaves
  const leaves = [
    [-9, -28, -0.55],
    [0, -34, 0],
    [9, -28, 0.55],
    [-13, -21, -0.9],
    [13, -21, 0.9],
  ];
  for (const [lx, ly, rot] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = rot === 0 ? '#4AA366' : '#2E7D4F';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// =========================================================================
// SORTABLE LIBRARY PROPS (Modern Bright FPT School Huế Library — §9)
// =========================================================================
function drawLibraryShelfProp(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  num: string,
  title: string,
): void {
  ctx.save();
  // Soft directional floor shadow
  ctx.fillStyle = 'rgba(30, 42, 48, 0.16)';
  ctx.beginPath();
  ctx.roundRect(sx + 8, sy + 14, 192, 84, 10);
  ctx.fill();

  // White modern FPT library bookcase body
  const bodyGrad = ctx.createLinearGradient(sx, sy, sx, sy + 88);
  bodyGrad.addColorStop(0, '#FFFFFF');
  bodyGrad.addColorStop(1, '#E8EEF2');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(sx, sy, 190, 88, 9);
  ctx.fill();
  ctx.stroke();

  // Iconic FPT Orange curved end-cap trim on right & top accent (matching reference Th__vi_n_k__s__2_v__1)
  ctx.fillStyle = '#F26F1D';
  ctx.beginPath();
  ctx.roundRect(sx + 166, sy + 2, 22, 84, [2, 8, 8, 2]);
  ctx.fill();

  // Recessed interior shelf compartments
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(sx + 8, sy + 10, 152, 30);
  ctx.fillRect(sx + 8, sy + 48, 152, 30);

  // Hand-painted colorful book spines with varying heights & light highlights
  const bookPalette = [
    '#E04F43',
    '#F58220',
    '#2A8C6E',
    '#2563EB',
    '#EAB308',
    '#7C3AED',
    '#0EA5E9',
    '#EC4899',
  ];
  for (let i = 0; i < 15; i++) {
    const bx = sx + 11 + i * 9.8;
    const h1 = 21 + ((i * 7 + sy) % 7);
    const h2 = 21 + ((i * 11 + sy) % 7);

    ctx.fillStyle = bookPalette[(i + sy) % bookPalette.length];
    ctx.fillRect(bx, sy + 39 - h1, 7.6, h1);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(bx, sy + 39 - h1, 2, h1);

    ctx.fillStyle = bookPalette[(i * 3 + sy) % bookPalette.length];
    ctx.fillRect(bx, sy + 77 - h2, 7.6, h2);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(bx, sy + 77 - h2, 2, h2);
  }

  // White shelf divider bar
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(sx + 6, sy + 40, 158, 7);

  // Signature Red Circle/Tab Number Badge ("2" / "1") on end-cap + clean title plate
  ctx.fillStyle = '#D92D20';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx + 177, sy + 24, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Number(num)), sx + 177, sy + 24.5);

  // Clean shelf header tag above bookcase
  ctx.fillStyle = '#1E3A5F';
  ctx.beginPath();
  ctx.roundRect(sx + 8, sy - 14, 150, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#FFFDF7';
  ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`KỆ ${num} · ${title}`, sx + 15, sy - 4);
  ctx.restore();
}

function drawLibraryRoundTableProp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
): void {
  ctx.save();
  // Iconic blue & crisp white modern FPT library reading chairs (Prompt §9: "Ghế đọc xanh và trắng")
  const chairs: ReadonlyArray<{ x: number; y: number; fill: string; stroke: string; angle: number }> = [
    { x: cx - 64, y: cy, fill: '#38BDF8', stroke: '#0369A1', angle: -Math.PI / 2 },
    { x: cx + 64, y: cy, fill: '#F8FAFC', stroke: '#64748B', angle: Math.PI / 2 },
    { x: cx, y: cy - 46, fill: '#F8FAFC', stroke: '#64748B', angle: 0 },
    { x: cx, y: cy + 46, fill: '#38BDF8', stroke: '#0369A1', angle: Math.PI },
  ];

  for (const ch of chairs) {
    ctx.save();
    ctx.translate(ch.x, ch.y);
    // Chair shadow
    ctx.fillStyle = 'rgba(28, 42, 48, 0.14)';
    ctx.beginPath();
    ctx.ellipse(2, 5, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Seat shell
    ctx.fillStyle = ch.fill;
    ctx.strokeStyle = ch.stroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Curved backrest highlight
    ctx.rotate(ch.angle);
    ctx.fillStyle = ch.stroke;
    ctx.beginPath();
    ctx.roundRect(-11, -13, 22, 5, 3);
    ctx.fill();
    ctx.restore();
  }

  // Table soft grounded drop shadow
  ctx.fillStyle = 'rgba(28, 42, 48, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx + 5, cy + 10, 58, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Modern sleek white tabletop with subtle beveled edge
  const topGrad = ctx.createRadialGradient(cx - 16, cy - 12, 6, cx, cy, 62);
  topGrad.addColorStop(0, '#FFFFFF');
  topGrad.addColorStop(1, '#E9EFF4');
  ctx.fillStyle = topGrad;
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 56, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Open illustrated Huế heritage textbook + notebook & pencil on table
  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = '#C2410C';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cx - 22, cy - 12, 34, 22, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 12);
  ctx.lineTo(cx - 5, cy + 10);
  ctx.stroke();

  // Small blue notebook
  ctx.fillStyle = '#0EA5E9';
  ctx.beginPath();
  ctx.roundRect(cx + 16, cy - 6, 14, 18, 2);
  ctx.fill();

  ctx.restore();
}

function drawLibraryInfoDeskProp(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  // Grounded soft shadow
  ctx.fillStyle = 'rgba(26, 38, 44, 0.2)';
  ctx.beginPath();
  ctx.roundRect(896, 630, 250, 120, 32);
  ctx.fill();

  // Sculptural FPT Orange curved outer shell (matching Qu_y_th__vi_n_FPT__m__p_e1e4beb0.png)
  const orangeGrad = ctx.createLinearGradient(888, 618, 1136, 740);
  orangeGrad.addColorStop(0, '#FB923C');
  orangeGrad.addColorStop(0.5, '#F26F1D');
  orangeGrad.addColorStop(1, '#D9540B');
  ctx.fillStyle = orangeGrad;
  ctx.strokeStyle = '#9A3412';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(888, 618, 248, 122, 30);
  ctx.fill();
  ctx.stroke();

  // Crisp glossy white upper counter surface
  const whiteGrad = ctx.createLinearGradient(898, 624, 898, 696);
  whiteGrad.addColorStop(0, '#FFFFFF');
  whiteGrad.addColorStop(1, '#EEF2F6');
  ctx.fillStyle = whiteGrad;
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(898, 625, 228, 70, 22);
  ctx.fill();
  ctx.stroke();

  // Librarian laptop + green-and-gold Heritage Passport stack on counter
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(928, 642, 42, 28, 4);
  ctx.fill();
  ctx.fillStyle = '#7DD3FC';
  ctx.fillRect(932, 646, 34, 19);

  // Stack of Heritage Passports
  ctx.fillStyle = '#164E3F';
  ctx.strokeStyle = '#F5C451';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(1058, 642, 32, 24, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F5C451';
  ctx.beginPath();
  ctx.arc(1074, 654, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Crisp white "INFORMATION" lettering on the orange front curve
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 16px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('INFORMATION', 1012, 713);
  ctx.fillStyle = '#FEF3C7';
  ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('QUẦY HỘ CHIẾU DI SẢN · GAMMA 1.01', 1012, 728);
  ctx.restore();
}

// =========================================================================
// SCENE 03 — THƯ VIỆN FPT SCHOOL HUẾ (GAMMA 1.01) — V12.1 REMASTER
// =========================================================================
function drawFptLibraryBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec = 0,
): void {
  // Layer 1: Warm sunlit architectural interior base
  ctx.fillStyle = '#EBF2F7';
  ctx.fillRect(0, 0, w, h);

  // Layer 2: Contemporary bright FPT library large-format stone/ceramic tile floor (NO classic dark wood!)
  const floorGrad = ctx.createLinearGradient(90, 225, 1260, 860);
  floorGrad.addColorStop(0, '#F6F3EC');
  floorGrad.addColorStop(0.55, '#ECE7DC');
  floorGrad.addColorStop(1, '#DFD8C8');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(88, 225, 1172, 635);

  // Crisp subtle porcelain tile grid
  ctx.strokeStyle = 'rgba(130, 140, 148, 0.17)';
  ctx.lineWidth = 1.1;
  for (let gx = 120; gx < 1260; gx += 78) {
    ctx.beginPath();
    ctx.moveTo(gx, 225);
    ctx.lineTo(gx, 860);
    ctx.stroke();
  }
  for (let gy = 250; gy < 860; gy += 66) {
    ctx.beginPath();
    ctx.moveTo(88, gy);
    ctx.lineTo(1260, gy);
    ctx.stroke();
  }

  // Layer 3: Warm golden morning sunlight streaming diagonally from left sunlit windows
  const sunShift = Math.sin(timeSec * 0.4) * 6;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const sy = 255 + i * 135;
    const beamGrad = ctx.createLinearGradient(88, sy, 520, sy + 110);
    beamGrad.addColorStop(0, 'rgba(255, 245, 205, 0.42)');
    beamGrad.addColorStop(0.65, 'rgba(255, 245, 205, 0.14)');
    beamGrad.addColorStop(1, 'rgba(255, 245, 205, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(88, sy);
    ctx.lineTo(490 + sunShift, sy + 72);
    ctx.lineTo(445 + sunShift, sy + 148);
    ctx.lineTo(88, sy + 76);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Left sunlit glass window sill & blue-trim wall edge (`x = 0..108`)
  const leftWallGrad = ctx.createLinearGradient(0, 0, 108, 0);
  leftWallGrad.addColorStop(0, '#B9DCF2');
  leftWallGrad.addColorStop(0.75, '#E0F2FE');
  leftWallGrad.addColorStop(1, '#94B8D1');
  ctx.fillStyle = leftWallGrad;
  ctx.fillRect(0, 0, 108, h);

  // Sunlit window panes along left edge
  for (let wy = 245; wy < 820; wy += 126) {
    const paneGrad = ctx.createLinearGradient(12, wy, 96, wy + 105);
    paneGrad.addColorStop(0, '#FFF8DC');
    paneGrad.addColorStop(1, '#DDF4FF');
    ctx.fillStyle = paneGrad;
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.4;
    ctx.fillRect(14, wy, 78, 108);
    ctx.strokeRect(14, wy, 78, 108);
  }
  drawPottedPlant(ctx, 74, 345, 0.95);
  drawPottedPlant(ctx, 74, 525, 0.95);
  drawPottedPlant(ctx, 74, 725, 0.95);

  // Layer 4: Back wall architecture — Sky-blue FPT School Huế library elevation + 3 oak house reading nooks
  const backWallGrad = ctx.createLinearGradient(108, 0, 1244, 325);
  backWallGrad.addColorStop(0, '#96C2DF');
  backWallGrad.addColorStop(0.5, '#89B8D8');
  backWallGrad.addColorStop(1, '#7CADCE');
  ctx.fillStyle = backWallGrad;
  ctx.fillRect(108, 0, 1138, 325);

  // Composite our crisp hand-painted FPT Library backdrop plate (3 oak house reading nooks + sky-blue FPT wall)
  const plate = getSceneBackdropPlate('fpt_library');
  if (plate) {
    // Left sunlit window & blue blinds corner (`sx: 0..0.38`, `sy: 0.08..0.80`) -> (`x: 0..205, y: 0..325`)
    drawFeatheredPlate(ctx, plate, 0.0, 0.06, 0.39, 0.74, 0, 0, 212, 325, 0);
    // Main 3 oak house reading nooks + FPT SCHOOLS wall (`sx: 0.39..1.0`, `sy: 0.14..0.81`) -> (`x: 210..868, y: 0..325`)
    // Exact alignment: Nook 1 center ~315 (Minh Khang at 300), Nook 2 center ~535 (seat_reading_nook at 520), Nook 3 ~755!
    drawFeatheredPlate(ctx, plate, 0.39, 0.14, 0.61, 0.67, 210, 0, 658, 325, 16);
  } else {
    // Graceful vector fallback while image loads
    const nookPositions = [228, 444, 660];
    nookPositions.forEach((nx) => {
      ctx.fillStyle = '#D4A56A';
      ctx.strokeStyle = '#7C5329';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(nx + 96, 120);
      ctx.lineTo(nx + 192, 178);
      ctx.lineTo(nx + 192, 320);
      ctx.lineTo(nx, 320);
      ctx.lineTo(nx, 178);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F7E7CE';
      ctx.beginPath();
      ctx.moveTo(nx + 96, 138);
      ctx.lineTo(nx + 174, 186);
      ctx.lineTo(nx + 174, 304);
      ctx.lineTo(nx + 18, 304);
      ctx.lineTo(nx + 18, 186);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#F26F1D';
      ctx.fillRect(nx + 24, 272, 144, 26);
    });
  }

  // Right segment of library back wall (`x: 868..1244`) — matching sky-blue wall + clean FPT Library sign & poster
  ctx.fillStyle = '#89B8D8';
  ctx.fillRect(868, 0, 376, 325);
  // Subtle wall wainscot molding
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(868, 314, 376, 11);

  // Framed architectural signage board
  ctx.fillStyle = '#164E3F';
  ctx.strokeStyle = '#F5C451';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(910, 112, 296, 78, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFDF5';
  ctx.font = '900 15.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('THƯ VIỆN FPT SCHOOL HUẾ', 944, 144);
  ctx.fillStyle = '#F5C451';
  ctx.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PHÒNG GAMMA 1.01 · KHÔNG GIAN ĐỌC MỞ', 944, 168);

  // Decorative framed Huế Heritage wall poster below sign
  ctx.fillStyle = '#FFF8E8';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.fillRect(956, 212, 92, 76);
  ctx.strokeRect(956, 212, 92, 76);
  ctx.fillStyle = '#E5A926';
  ctx.fillRect(964, 222, 76, 40);
  ctx.fillStyle = '#9C2824';
  ctx.fillRect(976, 240, 52, 18);
  ctx.fillStyle = '#1E3A5F';
  ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DI SẢN HUẾ', 974, 278);

  drawPottedPlant(ctx, 1152, 316, 1.05);

  // Outside hallway visible through crystal-clear right glass partition (`x = 1266..1600`)
  const hallFloorGrad = ctx.createLinearGradient(1266, 225, 1600, 860);
  hallFloorGrad.addColorStop(0, '#CBD5E1');
  hallFloorGrad.addColorStop(1, '#94A3B8');
  ctx.fillStyle = hallFloorGrad;
  ctx.fillRect(1266, 225, 334, 675);

  // Subtle checkered sảnh tiles visible outside the glass wall
  for (let rx = 1272; rx < 1600; rx += 56) {
    for (let ry = 230; ry < 880; ry += 56) {
      if ((Math.floor(rx / 56) + Math.floor(ry / 56)) % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(rx, ry, 56, 56);
      }
    }
  }

  // F-Star Corner visible through upper right glass wall
  const galGrad = ctx.createLinearGradient(1288, 36, 1580, 220);
  galGrad.addColorStop(0, '#171647');
  galGrad.addColorStop(0.55, '#33256B');
  galGrad.addColorStop(1, '#194378');
  ctx.fillStyle = galGrad;
  ctx.fillRect(1280, 28, 305, 195);
  ctx.fillStyle = '#FEF08A';
  for (let s = 0; s < 18; s++) {
    ctx.beginPath();
    ctx.arc(1296 + ((s * 59) % 270), 46 + ((s * 37) % 155), s % 3 === 0 ? 2.4 : 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('F-STAR CORNER', 1352, 122);
  ctx.fillStyle = '#FDE68A';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Sảnh chính Tầng 1 · FPT Huế', 1356, 146);

  // Full-Height Crystal-Clear Glass Partition Wall (`x = 1244..1268`) with FPT safety stripe
  const drawGlassSegment = (gy: number, gh: number) => {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.fillRect(1244, gy, 22, gh);
    ctx.strokeRect(1244, gy, 22, gh);
    // FPT tri-color safety glass stripe (blue / orange / green)
    const midY = gy + gh * 0.5;
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(1246, midY - 12, 18, 6);
    ctx.fillStyle = '#F26F1D';
    ctx.fillRect(1246, midY - 4, 18, 6);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(1246, midY + 4, 18, 6);
  };
  drawGlassSegment(210, 224);
  drawGlassSegment(576, 284);

  // Double Glass Door Threshold (`y = 438..572`) — crisp inviting mat & door-swing arcs
  ctx.fillStyle = 'rgba(22, 101, 78, 0.14)';
  ctx.fillRect(1224, 438, 62, 134);
  ctx.strokeStyle = '#164E3F';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(1226, 440, 58, 130);
  ctx.setLineDash([]);
  // Chrome door handles
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(1249, 442, 6, 24);
  ctx.fillRect(1249, 544, 6, 24);
}

function drawFptLibraryForeground(ctx: CanvasRenderingContext2D, timeSec = 0): void {
  // Iconic colorful circular LED ring lamps overhead (Prompt §9: "Đèn vòng nhiều màu")
  const rings = [
    { x: 310, y: 54, r: 44, c: '#EF4444' },
    { x: 520, y: 46, r: 50, c: '#3B82F6' },
    { x: 740, y: 58, r: 46, c: '#FACC15' },
    { x: 965, y: 48, r: 44, c: '#F472B6' },
    { x: 1140, y: 56, r: 42, c: '#F26F1D' },
  ];
  const glowPulse = 0.42 + Math.sin(timeSec * 1.4) * 0.08;
  for (const ring of rings) {
    ctx.save();
    // Thin suspension rods
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ring.x - ring.r * 0.65, 0);
    ctx.lineTo(ring.x - ring.r * 0.65, ring.y);
    ctx.moveTo(ring.x + ring.r * 0.65, 0);
    ctx.lineTo(ring.x + ring.r * 0.65, ring.y);
    ctx.stroke();

    // Soft warm glow halo
    ctx.strokeStyle = `rgba(255, 248, 214, ${glowPulse})`;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.r, ring.r * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp colored ring body
    ctx.strokeStyle = ring.c;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.r, ring.r * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bright LED filament
    ctx.strokeStyle = '#FFFDF5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.r - 3, ring.r * 0.34 - 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// =========================================================================
// SCENE 02 — SẢNH CHÍNH FPT SCHOOL HUẾ (TẦNG 1) — V12.1 REMASTER
// =========================================================================
function drawLobbyPianoProp(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  // Grounded floor shadow
  ctx.fillStyle = 'rgba(18, 24, 30, 0.24)';
  ctx.beginPath();
  ctx.roundRect(728, 294, 134, 22, 6);
  ctx.fill();

  // Glossy black upright piano cabinet with specular highlight
  const bodyGrad = ctx.createLinearGradient(722, 206, 858, 304);
  bodyGrad.addColorStop(0, '#27272A');
  bodyGrad.addColorStop(0.45, '#111113');
  bodyGrad.addColorStop(1, '#1F2024');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#3F3F46';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(722, 206, 136, 98, 6);
  ctx.fill();
  ctx.stroke();

  // Gold brass trim & music sheet stand
  ctx.fillStyle = '#F5C451';
  ctx.fillRect(776, 216, 28, 3);
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(756, 224, 68, 24);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1;
  for (let ly = 230; ly <= 242; ly += 4) {
    ctx.beginPath();
    ctx.moveTo(762, ly);
    ctx.lineTo(818, ly);
    ctx.stroke();
  }

  // Ivory & ebony keyboard
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(732, 258, 116, 18);
  ctx.strokeStyle = '#CBD5E1';
  for (let wx = 742; wx < 846; wx += 10) {
    ctx.beginPath();
    ctx.moveTo(wx, 258);
    ctx.lineTo(wx, 276);
    ctx.stroke();
  }
  ctx.fillStyle = '#18181B';
  for (let kx = 739; kx < 840; kx += 12) {
    ctx.fillRect(kx, 258, 5.5, 11);
  }

  // Brass pedals
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(781, 294, 4, 8);
  ctx.fillRect(788, 294, 4, 8);
  ctx.fillRect(795, 294, 4, 8);

  // Small piano bench slightly in front
  ctx.fillStyle = '#27272A';
  ctx.strokeStyle = '#52525B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(754, 304, 72, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLobbyBackdrop2011Prop(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  // Grounded podium shadow
  ctx.fillStyle = 'rgba(24, 24, 28, 0.22)';
  ctx.beginPath();
  ctx.roundRect(1042, 312, 276, 22, 8);
  ctx.fill();

  // Matte slate-charcoal architectural stage backdrop (matching real S_nh_tr__ng_r_c_r__c_ng_g_c_20_11)
  const stageGrad = ctx.createLinearGradient(1035, 92, 1315, 310);
  stageGrad.addColorStop(0, '#363D45');
  stageGrad.addColorStop(1, '#262C33');
  ctx.fillStyle = stageGrad;
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(1035, 92, 280, 212, 12);
  ctx.fill();
  ctx.stroke();

  // Golden warm spotlight glow behind 20/11
  const glow = ctx.createRadialGradient(1175, 175, 12, 1175, 175, 115);
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
  glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(1038, 96, 274, 204);

  // Vivid orange-red tiered celebration podium
  ctx.fillStyle = '#E04F25';
  ctx.beginPath();
  ctx.roundRect(1030, 286, 290, 38, 8);
  ctx.fill();
  ctx.fillStyle = '#F97316';
  ctx.fillRect(1038, 288, 274, 12);

  // Crisp festive typography ("Chào mừng ngày Nhà giáo Việt Nam" + 3D "20/11")
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FDE68A';
  ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CHÀO MỪNG NGÀY NHÀ GIÁO VIỆT NAM', 1175, 130);

  // Sculptural 3D "20/11" lettering
  ctx.fillStyle = '#9A3412';
  ctx.font = '900 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('20/11', 1178, 190);
  ctx.fillStyle = '#FFFDF5';
  ctx.fillText('20/11', 1175, 187);

  ctx.fillStyle = '#FDBA74';
  ctx.font = '800 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TRI ÂN THẦY CÔ FPT SCHOOL HUẾ', 1175, 224);

  // Rich floral arrangement along podium front (sunflowers, orange roses, foliage)
  const blooms = ['#F97316', '#FACC15', '#FB923C', '#EF4444', '#FDE047', '#F26F1D'];
  for (let i = 0; i < 14; i++) {
    const fx = 1052 + i * 19;
    const fy = 282 + (i % 3) * 6;
    ctx.fillStyle = '#2E7D4F';
    ctx.beginPath();
    ctx.arc(fx, fy + 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = blooms[i % blooms.length];
    ctx.beginPath();
    ctx.arc(fx, fy, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFptLobbyBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec = 0,
): void {
  // Layer 1: Crisp checkered light-grey & charcoal porcelain lobby floor (NO milky white haze!)
  const tileSize = 68;
  for (let gy = 230; gy < h; gy += tileSize) {
    for (let gx = 175; gx < 1425; gx += tileSize) {
      const row = Math.floor((gy - 230) / tileSize);
      const col = Math.floor((gx - 175) / tileSize);
      const isLight = (row + col) % 2 === 0;
      ctx.fillStyle = isLight ? '#E7E4DC' : '#C8CCD0';
      ctx.fillRect(gx, gy, tileSize, tileSize);
      ctx.strokeStyle = 'rgba(82, 92, 102, 0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, gy, tileSize, tileSize);
    }
  }

  // Subtle architectural floor border trim framing the grand lobby
  ctx.fillStyle = '#525C68';
  ctx.fillRect(190, 246, 1210, 6);

  // Layer 2: Diagonal golden morning sunbeams from the sunlit courtyard glass wall
  const sunDrift = Math.sin(timeSec * 0.35) * 5;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const bx = 560 + i * 215 + sunDrift;
    const beam = ctx.createLinearGradient(bx, 250, bx - 160, 680);
    beam.addColorStop(0, 'rgba(255, 244, 198, 0.38)');
    beam.addColorStop(0.55, 'rgba(255, 244, 198, 0.14)');
    beam.addColorStop(1, 'rgba(255, 244, 198, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx, 250);
    ctx.lineTo(bx + 125, 250);
    ctx.lineTo(bx - 40, 680);
    ctx.lineTo(bx - 165, 680);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Layer 3: Upper Architectural Elevation — Compositing our hand-painted FPT Lobby plate!
  const plate = getSceneBackdropPlate('fpt_lobby');
  if (plate) {
    // True-aspect unstretched band: sx: 0..1, sy: 0.21..0.67 (sh=353, ratio=3.90) -> dw=1190, dh=305 at (198, 0)
    drawFeatheredPlate(ctx, plate, 0.0, 0.21, 1.0, 0.46, 198, 0, 1192, 302, 20);
  } else {
    // Fallback wall while plate loads
    ctx.fillStyle = '#F3EFE6';
    ctx.fillRect(196, 36, 1196, 218);
    const fstarGrad = ctx.createLinearGradient(220, 65, 600, 285);
    fstarGrad.addColorStop(0, '#161442');
    fstarGrad.addColorStop(0.5, '#3E277D');
    fstarGrad.addColorStop(1, '#1A4B84');
    ctx.fillStyle = fstarGrad;
    ctx.beginPath();
    ctx.roundRect(225, 68, 380, 218, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('F-STAR CORNER', 310, 152);
  }

  // Left Wing: Warm Library interior visible through crystal-clear Gamma 1.01 glass wall (`x = 0..190`)
  const libFloor = ctx.createLinearGradient(0, 210, 178, 860);
  libFloor.addColorStop(0, '#F5EFE2');
  libFloor.addColorStop(1, '#E2D6BE');
  ctx.fillStyle = libFloor;
  ctx.fillRect(0, 0, 180, h);

  // Subtle glimpse of library books & sky-blue wall through left glass
  ctx.fillStyle = '#89B8D8';
  ctx.fillRect(0, 0, 178, 225);
  ctx.fillStyle = '#F26F1D';
  ctx.fillRect(16, 290, 76, 46);
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(82, 665, 22, 0, Math.PI * 2);
  ctx.fill();

  // Left Glass Wall Partition with FPT tri-color safety glass stripe (`x = 166..190`)
  const drawLobbyGlass = (gy: number, gh: number) => {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.36)';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.fillRect(166, gy, 24, gh);
    ctx.strokeRect(166, gy, 24, gh);
    const my = gy + gh * 0.5;
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(168, my - 12, 20, 6);
    ctx.fillStyle = '#F26F1D';
    ctx.fillRect(168, my - 4, 20, 6);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(168, my + 4, 20, 6);
  };
  drawLobbyGlass(225, 200);
  drawLobbyGlass(575, 285);

  // Library Gamma 1.01 architectural sign plate
  ctx.fillStyle = '#164E3F';
  ctx.strokeStyle = '#F5C451';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(22, 470, 130, 56, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFDF5';
  ctx.font = '900 12.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('THƯ VIỆN', 52, 493);
  ctx.fillStyle = '#F5C451';
  ctx.font = '800 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('GAMMA 1.01', 46, 513);

  // Giant Lobby Floor Chessboard (`x = 656, y = 474`) with beveled oak frame & subtle reflection
  const chessX = 656;
  const chessY = 474;
  const sq = 32;
  ctx.save();
  ctx.fillStyle = 'rgba(24, 32, 36, 0.14)';
  ctx.fillRect(chessX + 6, chessY + 8, sq * 8, sq * 6);

  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#FAF7F0' : '#263330';
      ctx.fillRect(chessX + c * sq, chessY + r * sq, sq, sq);
    }
  }
  ctx.strokeStyle = '#9C7A4C';
  ctx.lineWidth = 4;
  ctx.strokeRect(chessX, chessY, sq * 8, sq * 6);

  // Hand-painted chess pawns/rooks resting near board edges (visual polish, walkable)
  const pieces: ReadonlyArray<[number, number, string]> = [
    [chessX + 16, chessY + 16, '#FFFDF7'],
    [chessX + 240, chessY + 16, '#1E293B'],
    [chessX + 144, chessY + 112, '#FFFDF7'],
    [chessX + 176, chessY + 80, '#1E293B'],
  ];
  for (const [px, py, pcol] of pieces) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(px + 2, py + 7, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pcol;
    ctx.strokeStyle = pcol === '#FFFDF7' ? '#64748B' : '#94A3B8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(px, py + 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py - 6, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Right Wing: Glass-fronted Gamma 1.02 (Tuyển sinh) & Gamma 1.04 (Công tác Học sinh)
  ctx.fillStyle = '#D5DEE4';
  ctx.fillRect(1390, 0, 210, h);
  const drawOfficeBay = (oy: number, code: string, label: string, accent: string) => {
    ctx.fillStyle = '#EDF3F6';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(1295, oy, 130, 154, 8);
    ctx.fill();
    ctx.stroke();

    // Accent header strip
    ctx.fillStyle = accent;
    ctx.fillRect(1297, oy + 2, 126, 26);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(code, 1314, oy + 19);

    ctx.fillStyle = '#1E3A5F';
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, 1314, oy + 64);

    // Interior desk silhouette inside office
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(1312, oy + 92, 92, 34);
  };
  drawOfficeBay(388, 'GAMMA 1.02', 'Tuyển sinh', '#F26F1D');
  drawOfficeBay(558, 'GAMMA 1.04', 'CT Học sinh', '#164E3F');

  // Indoor potted palms framing lobby pillars
  drawPottedPlant(ctx, 646, 336, 1.0);
  drawPottedPlant(ctx, 1352, 355, 1.0);

  // Main Glass Entrance Threshold at bottom (`x = 686..914, y = 796..858`)
  ctx.fillStyle = 'rgba(242, 111, 29, 0.16)';
  ctx.fillRect(686, 796, 228, 62);
  ctx.strokeStyle = '#F26F1D';
  ctx.lineWidth = 3;
  ctx.strokeRect(686, 796, 228, 62);
  ctx.fillStyle = '#9A3412';
  ctx.font = '900 12.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▼ CỬA KÍNH RA KHUÔN VIÊN & ĐIỂM ĐÓN XE ▼', 800, 830);
  ctx.textAlign = 'left';
}

function drawFptLobbyForeground(ctx: CanvasRenderingContext2D, w: number): void {
  // Iconic rhythmic FPT orange / crisp white / slate-grey acoustic ceiling slats along top edge
  const colors = ['#F26F1D', '#FFFFFF', '#64748B', '#FFFFFF'];
  ctx.save();
  ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
  ctx.fillRect(0, 0, w, 34);
  for (let i = 0; i < 19; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(42 + i * 82, 0, 52, 32);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.fillRect(42 + i * 82, 28, 52, 4);
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.fillRect(0, 34, w, 6);
  ctx.restore();
}

// =========================================================================
// SCENE 01 — KHUÔN VIÊN & CỔNG FPT SCHOOL HUẾ + ĐIỂM ĐÓN XE — V12.1 REMASTER
// =========================================================================
function drawCampusFlowerBedProp(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  fw: number,
  fh: number,
): void {
  ctx.save();
  // Soft drop shadow
  ctx.fillStyle = 'rgba(24, 42, 30, 0.18)';
  ctx.beginPath();
  ctx.roundRect(fx + 6, fy + 8, fw, fh, 20);
  ctx.fill();

  // Hand-painted light granite stone curb
  ctx.fillStyle = '#D5CFC2';
  ctx.strokeStyle = '#7E7667';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 18);
  ctx.fill();
  ctx.stroke();

  // Lush layered lawn grass inside planter
  const grassGrad = ctx.createLinearGradient(fx, fy, fx, fy + fh);
  grassGrad.addColorStop(0, '#5BB06A');
  grassGrad.addColorStop(1, '#3D8A52');
  ctx.fillStyle = grassGrad;
  ctx.beginPath();
  ctx.roundRect(fx + 8, fy + 8, fw - 16, fh - 16, 13);
  ctx.fill();

  // Trimmed ornamental shrubs & colorful Huế garden blooms
  const blooms = ['#F97316', '#FACC15', '#EC4899', '#FFFDF5', '#FB923C'];
  for (let i = 0; i < 16; i++) {
    const bx = fx + 28 + ((i * 53) % (fw - 56));
    const by = fy + 26 + ((i * 31) % (fh - 52));
    ctx.fillStyle = '#2F6F42';
    ctx.beginPath();
    ctx.arc(bx, by + 3, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = blooms[i % blooms.length];
    ctx.beginPath();
    ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCampusGateAndGuardProp(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  // Modern white-and-slate architectural perimeter fence (left & right of main gate)
  const drawFenceWing = (x: number, width: number) => {
    ctx.fillStyle = 'rgba(20, 32, 42, 0.18)';
    ctx.fillRect(x, 608, width, 10);
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.fillRect(x, 586, width, 22);
    ctx.strokeRect(x, 586, width, 22);
    // Vertical steel pickets
    ctx.fillStyle = '#334155';
    for (let px = x + 16; px < x + width - 12; px += 22) {
      ctx.fillRect(px, 578, 4, 24);
    }
  };
  drawFenceWing(140, 515);
  drawFenceWing(945, 515);

  // Iconic FPT School Huế Curved White & Orange Gate Arch + 3-color FPT pillar accents
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2.2;
  ctx.fillRect(650, 550, 34, 64);
  ctx.strokeRect(650, 550, 34, 64);
  ctx.fillRect(916, 550, 34, 64);
  ctx.strokeRect(916, 550, 34, 64);

  // FPT tri-color stripes on gate pillars
  for (const px of [655, 921]) {
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(px, 562, 24, 7);
    ctx.fillStyle = '#F26F1D';
    ctx.fillRect(px, 572, 24, 7);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(px, 582, 24, 7);
  }

  // Sculptural overhead gate header beam
  const beamGrad = ctx.createLinearGradient(644, 534, 956, 564);
  beamGrad.addColorStop(0, '#1E3A5F');
  beamGrad.addColorStop(0.5, '#173052');
  beamGrad.addColorStop(1, '#1E3A5F');
  ctx.fillStyle = beamGrad;
  ctx.strokeStyle = '#F26F1D';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(642, 534, 316, 32, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 13.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FPT SCHOOL HUẾ · CỔNG CHÍNH', 800, 550);

  // Guard Booth (`x = 960..1064`) — crisp modern glass & slate roof
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(962, 552, 98, 64, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1E3A5F';
  ctx.beginPath();
  ctx.roundRect(954, 544, 114, 13, 4);
  ctx.fill();
  ctx.fillStyle = '#BAE6FD';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.5;
  ctx.fillRect(974, 565, 74, 24);
  ctx.strokeRect(974, 565, 74, 24);
  ctx.restore();
}

function drawFptCampusBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec = 0,
): void {
  // Layer 1: Bright Huế morning sky with gentle drifting hand-painted clouds
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 280);
  skyGrad.addColorStop(0, '#6BC1EE');
  skyGrad.addColorStop(0.6, '#A8DEF7');
  skyGrad.addColorStop(1, '#E6F5FC');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, 285);

  // Soft distant Huế misty hills & lush An Vân Dương green fields flanking the campus
  ctx.fillStyle = '#8FB7A8';
  ctx.beginPath();
  ctx.moveTo(0, 175);
  ctx.quadraticCurveTo(180, 128, 360, 168);
  ctx.lineTo(360, 278);
  ctx.lineTo(0, 278);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1240, 168);
  ctx.quadraticCurveTo(1420, 126, 1600, 172);
  ctx.lineTo(1600, 278);
  ctx.lineTo(1240, 278);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#88C478';
  ctx.fillRect(0, 195, 340, 85);
  ctx.fillRect(1260, 195, 340, 85);

  // Drifting painterly clouds
  const cloudDrift = (timeSec * 10) % 1800;
  const drawCloud = (cx: number, cy: number, s: number) => {
    const x = ((cx + cloudDrift) % 1800) - 100;
    ctx.fillStyle = 'rgba(255, 253, 248, 0.85)';
    ctx.beginPath();
    ctx.arc(x, cy, 24 * s, 0, Math.PI * 2);
    ctx.arc(x + 22 * s, cy - 8 * s, 28 * s, 0, Math.PI * 2);
    ctx.arc(x + 48 * s, cy, 22 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(140, 56, 1.0);
  drawCloud(1360, 64, 0.9);

  // Layer 2: Sunlit Sandstone Campus Courtyard & Walkable Plaza (`y = 260..758`)
  const plazaGrad = ctx.createLinearGradient(0, 260, 0, 755);
  plazaGrad.addColorStop(0, '#F5EBDA');
  plazaGrad.addColorStop(0.55, '#ECE0CA');
  plazaGrad.addColorStop(1, '#E2D4BA');
  ctx.fillStyle = plazaGrad;
  ctx.fillRect(0, 260, w, 498);

  // Subtle hand-painted sandstone paving stone seams
  ctx.strokeStyle = 'rgba(138, 120, 92, 0.16)';
  ctx.lineWidth = 1;
  for (let gx = 120; gx < w; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, 285);
    ctx.lineTo(gx, 748);
    ctx.stroke();
  }
  for (let gy = 290; gy < 748; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Layer 3: Composite our authentic Hand-Painted FPT School Huế Twin Louvered Building Plate!
  // Exact zero-stretch crop (`sy: 0.22..0.84`, aspect = 2.89) centered at x=800 -> `dx=320, dw=960, dh=332`
  // Central blue "Welcome to FPT SCHOOLS" glass lobby lands at x=680..920 matching steps & door!
  const plate = getSceneBackdropPlate('fpt_campus');
  if (plate) {
    drawFeatheredPlate(ctx, plate, 0.0, 0.22, 1.0, 0.62, 320, -52, 960, 332, 24);
  } else {
    // Graceful architectural fallback while loading
    const drawLouverBlock = (bx: number, bw: number) => {
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(bx, 38, bw, 224);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(bx, 38, bw, 16);
      ctx.fillRect(bx, 134, bw, 14);
      ctx.fillRect(bx, 222, bw, 14);
      for (let lx = bx + 12; lx < bx + bw - 8; lx += 16) {
        ctx.fillRect(lx, 54, 6, 168);
      }
    };
    drawLouverBlock(330, 330);
    drawLouverBlock(940, 330);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(670, 155, 260, 46);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FPT SCHOOLS', 800, 185);
    ctx.textAlign = 'left';
  }

  // Central Ceremonial Walkway leading from Lobby Entrance Steps to Main Gate (`x = 670..930`)
  const walkGrad = ctx.createLinearGradient(670, 290, 930, 290);
  walkGrad.addColorStop(0, '#DFD2BC');
  walkGrad.addColorStop(0.5, '#EDE2CE');
  walkGrad.addColorStop(1, '#DFD2BC');
  ctx.fillStyle = walkGrad;
  ctx.fillRect(670, 290, 260, 458);
  ctx.strokeStyle = '#C4B396';
  ctx.lineWidth = 2;
  ctx.strokeRect(670, 290, 260, 458);

  // Iconic FPT Colorful 5-Values Entrance Steps (`x = 684..916, y = 250..302`) — aligns with `trans-campus-to-lobby`
  const stepColors = ['#F26F1D', '#2563EB', '#16A34A', '#EAB308'];
  const stepTexts = ['5 GIÁ TRỊ CỐT LÕI', '1 THÔNG ĐIỆP', '3 KHÁC BIỆT', 'VÀO SẢNH CHÍNH TẦNG 1'];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  stepColors.forEach((col, i) => {
    const sy = 248 + i * 14;
    ctx.fillStyle = col;
    ctx.fillRect(686, sy, 228, 13);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(stepTexts[i], 800, sy + 7);
  });
  ctx.restore();

  // Sidewalk & Curb along front pickup zone (`y = 625..755`)
  ctx.fillStyle = '#E6DEC9';
  ctx.fillRect(0, 625, w, 126);
  for (let cx = 0; cx < w; cx += 48) {
    ctx.fillStyle = (cx / 48) % 2 === 0 ? '#F59E0B' : '#334155';
    ctx.fillRect(cx, 748, 48, 10);
  }

  // FPT Shuttle Pickup Stop Signboard (`x = 918..1054`)
  ctx.fillStyle = '#164E3F';
  ctx.strokeStyle = '#F5C451';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(918, 670, 136, 36, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F5C451';
  ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ĐIỂM ĐÓN XE FPT', 986, 692);
  ctx.textAlign = 'left';

  // Textured Asphalt Street + Crosswalk (`y = 758..900`)
  const roadGrad = ctx.createLinearGradient(0, 758, 0, h);
  roadGrad.addColorStop(0, '#3D4C5E');
  roadGrad.addColorStop(1, '#2B3746');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 758, w, h - 758);

  // Subtle center dashed road markings & pedestrian zebra crosswalk
  ctx.fillStyle = '#F8FAFC';
  for (let rx = 20; rx < w; rx += 96) {
    if (rx > 700 && rx < 880) continue;
    ctx.fillRect(rx, 825, 52, 6);
  }
  for (let cy = 768; cy < 888; cy += 22) {
    ctx.fillRect(746, cy, 108, 11);
  }
}

function drawFptCampusForeground(ctx: CanvasRenderingContext2D, timeSec = 0): void {
  // Multi-layered hand-painted canopy trees gently swaying in the Huế breeze
  drawPainterlyTree(ctx, 250, 410, 56, '#1E5B3D', '#2F7D56', '#67B87B', timeSec);
  drawPainterlyTree(ctx, 435, 425, 48, '#1B5236', '#286E4B', '#5DAE72', timeSec + 1.2);
  drawPainterlyTree(ctx, 1165, 425, 48, '#1B5236', '#286E4B', '#5DAE72', timeSec + 2.1);
  drawPainterlyTree(ctx, 1345, 410, 56, '#1E5B3D', '#2F7D56', '#67B87B', timeSec + 0.6);
  // Subtle flanking perimeter trees framing outer edges
  drawPainterlyTree(ctx, 84, 248, 52, '#215B3E', '#358459', '#70BE82', timeSec + 1.7);
  drawPainterlyTree(ctx, 1516, 248, 52, '#215B3E', '#358459', '#70BE82', timeSec + 0.4);
}

// =========================================================================
// SCENE 04 — QUẢNG TRƯỜNG NGỌ MÔN & ĐIỂM TRẢ KHÁCH ĐẠI NỘI HUẾ — V12.1
// =========================================================================
function drawDaiNoiSteleProp(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = 'rgba(26, 20, 14, 0.22)';
  ctx.beginPath();
  ctx.ellipse(560, 468, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7C2D12';
  ctx.strokeStyle = '#F5C451';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(536, 410, 48, 58, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(542, 418, 36, 36);
  ctx.fillStyle = '#9C2824';
  ctx.fillRect(547, 425, 26, 3);
  ctx.fillRect(547, 433, 22, 2.5);
  ctx.fillRect(547, 440, 24, 2.5);
  ctx.restore();
}

function drawDaiNoiBridgeRailsProp(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  // Carved Thanh stone balustrades flanking Trung Đạo stone bridge
  const drawRail = (rx: number) => {
    ctx.fillStyle = '#8C8070';
    ctx.strokeStyle = '#4B4239';
    ctx.lineWidth = 1.8;
    ctx.fillRect(rx, 524, 14, 128);
    ctx.strokeRect(rx, 524, 14, 128);

    // Carved stone lotus finials
    for (const by of [532, 588, 644]) {
      ctx.fillStyle = '#D99B26';
      ctx.beginPath();
      ctx.arc(rx + 7, by, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };
  drawRail(686);
  drawRail(900);
  ctx.restore();
}

function drawDaiNoiForecourtBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec = 0,
): void {
  // Layer 1: Golden Huế morning sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 320);
  skyGrad.addColorStop(0, '#F5C98B');
  skyGrad.addColorStop(0.45, '#FDE7BC');
  skyGrad.addColorStop(1, '#FFF6E3');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, 320);

  // Flanking royal grove behind ramparts
  ctx.fillStyle = '#538654';
  ctx.fillRect(0, 165, 320, 160);
  ctx.fillRect(1280, 165, 320, 160);

  // Layer 2: Hand-painted Ngọ Môn Forecourt Thanh stone & heritage brick plaza (`y = 315..755`)
  const plazaGrad = ctx.createLinearGradient(0, 315, 0, 755);
  plazaGrad.addColorStop(0, '#E3C39E');
  plazaGrad.addColorStop(0.5, '#DEC6A8');
  plazaGrad.addColorStop(1, '#D6C5AA');
  ctx.fillStyle = plazaGrad;
  ctx.fillRect(0, 315, w, 440);

  // Crisp terracotta brick & Thanh stone axial grid
  ctx.strokeStyle = 'rgba(116, 86, 62, 0.2)';
  ctx.lineWidth = 1.1;
  for (let fx = 0; fx < w; fx += 58) {
    ctx.beginPath();
    ctx.moveTo(fx, 325);
    ctx.lineTo(fx, 748);
    ctx.stroke();
  }
  for (let fy = 325; fy < 748; fy += 38) {
    ctx.beginPath();
    ctx.moveTo(0, fy);
    ctx.lineTo(w, fy);
    ctx.stroke();
  }

  // Central Thanh-stone axial royal avenue leading to Ngọ Môn
  ctx.fillStyle = '#DDD5C5';
  ctx.fillRect(720, 330, 160, 420);
  ctx.strokeStyle = '#9C917E';
  ctx.lineWidth = 2;
  ctx.strokeRect(720, 330, 160, 420);

  // Layer 3: Composite our hand-painted Ngọ Môn & Lầu Ngũ Phụng architectural plate!
  // Zero-stretch crop (`sy: 0.14..0.76`, ratio=2.89) -> `dw=1024, dh=354` centered at x=800 (`dx=288, dy=0`)
  const plate = getSceneBackdropPlate('dai_noi_forecourt');
  if (plate) {
    drawFeatheredPlate(ctx, plate, 0.0, 0.14, 1.0, 0.62, 288, 0, 1024, 354, 24);
  } else {
    ctx.fillStyle = '#7A6E62';
    ctx.fillRect(140, 195, 1320, 140);
    ctx.fillStyle = '#E5A926';
    ctx.fillRect(580, 72, 440, 62);
  }

  // Layer 4: Animated Emerald Imperial Moat with drifting ripples & pink Huế lotus blossoms
  const shimmer = Math.sin(timeSec * 1.8) * 5;
  const drawMoat = (mx: number, mw: number) => {
    const waterGrad = ctx.createLinearGradient(mx, 535, mx, 642);
    waterGrad.addColorStop(0, '#1F6C6B');
    waterGrad.addColorStop(0.55, '#2E8B87');
    waterGrad.addColorStop(1, '#3CA69F');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(mx, 536, mw, 106);

    // Carved stone moat coping walls
    ctx.fillStyle = '#9E9382';
    ctx.fillRect(mx, 530, mw, 10);
    ctx.fillRect(mx, 638, mw, 10);

    // Water sparkles & lotus pads
    ctx.strokeStyle = 'rgba(255, 253, 242, 0.38)';
    ctx.lineWidth = 1.6;
    for (let rx = mx + 36; rx < mx + mw - 40; rx += 88) {
      ctx.beginPath();
      ctx.moveTo(rx + shimmer, 572);
      ctx.lineTo(rx + 36 + shimmer, 572);
      ctx.stroke();

      // Lotus pad
      ctx.fillStyle = '#2E7D4F';
      ctx.beginPath();
      ctx.ellipse(rx + 22, 608, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (Math.floor(rx / 88) % 2 === 0) {
        ctx.fillStyle = '#F472B6';
        ctx.beginPath();
        ctx.arc(rx + 22, 605, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  drawMoat(0, 692);
  drawMoat(908, w - 908);

  // Central Carved Stone Bridge Deck (Walkable passage x: 692..908)
  ctx.fillStyle = '#E0D6C3';
  ctx.fillRect(692, 526, 216, 124);

  // Drop-off stop banner
  ctx.fillStyle = '#9C2824';
  ctx.strokeStyle = '#F5C451';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(700, 670, 200, 36, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FDE68A';
  ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ĐIỂM TRẢ KHÁCH ĐẠI NỘI HUẾ', 800, 692);
  ctx.textAlign = 'left';

  // Curb & Boulevard road
  for (let cx = 0; cx < w; cx += 48) {
    ctx.fillStyle = (cx / 48) % 2 === 0 ? '#F5C451' : '#475569';
    ctx.fillRect(cx, 748, 48, 10);
  }
  const roadGrad = ctx.createLinearGradient(0, 758, 0, h);
  roadGrad.addColorStop(0, '#3D4C5E');
  roadGrad.addColorStop(1, '#2B3746');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 758, w, h - 758);
  ctx.fillStyle = '#F8FAFC';
  for (let rx = 20; rx < w; rx += 92) {
    ctx.fillRect(rx, 824, 52, 6);
  }
}

function drawDaiNoiForecourtForeground(ctx: CanvasRenderingContext2D, timeSec = 0): void {
  drawPainterlyTree(ctx, 130, 410, 62, '#1E543A', '#2E7652', '#5FA974', timeSec, '#EF4444');
  drawPainterlyTree(ctx, 1470, 410, 62, '#1E543A', '#2E7652', '#5FA974', timeSec + 1.4, '#EF4444');
  drawPainterlyTree(ctx, 145, 700, 52, '#205B3E', '#338158', '#66B47C', timeSec + 0.8, '#F97316');
  drawPainterlyTree(ctx, 1455, 700, 52, '#205B3E', '#338158', '#66B47C', timeSec + 2.0, '#F97316');
}

/**
 * Returns all depth-sortable architectural/furniture props for a scene (V11.3.1 §6).
 * Preserves all exact IDs and depthY thresholds so collision & Y-sorting remain 100% invariant.
 */
export function getWorldSceneDepthProps(sceneId: WorldSceneId): readonly SceneDepthProp[] {
  switch (sceneId) {
    case 'fpt_library':
      return [
        {
          id: 'lib_shelf_02',
          label: 'Kệ sách số 2',
          depthY: 472,
          bounds: { x: 155, y: 385, width: 190, height: 88 },
        },
        {
          id: 'lib_shelf_01',
          label: 'Kệ sách số 1',
          depthY: 648,
          bounds: { x: 155, y: 560, width: 190, height: 88 },
        },
        {
          id: 'lib_table_a',
          label: 'Bàn đọc sách tròn A',
          depthY: 514,
          bounds: { x: 494, y: 428, width: 132, height: 92 },
        },
        {
          id: 'lib_table_b',
          label: 'Bàn đọc sách tròn B',
          depthY: 712,
          bounds: { x: 494, y: 626, width: 132, height: 92 },
        },
        {
          id: 'lib_info_desk',
          label: 'Quầy INFORMATION',
          depthY: 738,
          bounds: { x: 888, y: 618, width: 248, height: 122 },
        },
      ];
    case 'fpt_lobby':
      return [
        {
          id: 'lobby_piano',
          label: 'Đàn Piano Upright',
          depthY: 304,
          bounds: { x: 722, y: 206, width: 136, height: 98 },
        },
        {
          id: 'lobby_backdrop_2011',
          label: 'Backdrop & Cổng hoa 20/11',
          depthY: 324,
          bounds: { x: 1035, y: 92, width: 280, height: 232 },
        },
      ];
    case 'fpt_campus':
      return [
        {
          id: 'campus_flowerbed_left',
          label: 'Bồn hoa bên trái',
          depthY: 490,
          bounds: { x: 200, y: 370, width: 305, height: 120 },
        },
        {
          id: 'campus_flowerbed_right',
          label: 'Bồn hoa bên phải',
          depthY: 490,
          bounds: { x: 1095, y: 370, width: 305, height: 120 },
        },
        {
          id: 'campus_gate_fence',
          label: 'Cổng trường & Nhà bảo vệ',
          depthY: 616,
          bounds: { x: 140, y: 540, width: 1320, height: 76 },
        },
      ];
    case 'dai_noi_forecourt':
      return [
        {
          id: 'dainoi_stele',
          label: 'Bia tư liệu Ngọ Môn',
          depthY: 468,
          bounds: { x: 536, y: 412, width: 48, height: 56 },
        },
        {
          id: 'dainoi_bridge_rails',
          label: 'Lan can Cầu đá Ngọ Môn',
          depthY: 652,
          bounds: { x: 686, y: 524, width: 228, height: 128 },
        },
      ];
  }
}

export function drawWorldSceneDepthProp(
  ctx: CanvasRenderingContext2D,
  sceneId: WorldSceneId,
  propId: string,
): void {
  if (sceneId === 'fpt_library') {
    if (propId === 'lib_shelf_02') drawLibraryShelfProp(ctx, 155, 385, '02', 'Di sản Cố đô Huế');
    else if (propId === 'lib_shelf_01') drawLibraryShelfProp(ctx, 155, 560, '01', 'Lịch sử Việt Nam');
    else if (propId === 'lib_table_a') drawLibraryRoundTableProp(ctx, 560, 474);
    else if (propId === 'lib_table_b') drawLibraryRoundTableProp(ctx, 560, 672);
    else if (propId === 'lib_info_desk') drawLibraryInfoDeskProp(ctx);
  } else if (sceneId === 'fpt_lobby') {
    if (propId === 'lobby_piano') drawLobbyPianoProp(ctx);
    else if (propId === 'lobby_backdrop_2011') drawLobbyBackdrop2011Prop(ctx);
  } else if (sceneId === 'fpt_campus') {
    if (propId === 'campus_flowerbed_left') drawCampusFlowerBedProp(ctx, 200, 370, 305, 120);
    else if (propId === 'campus_flowerbed_right') drawCampusFlowerBedProp(ctx, 1095, 370, 305, 120);
    else if (propId === 'campus_gate_fence') drawCampusGateAndGuardProp(ctx);
  } else if (sceneId === 'dai_noi_forecourt') {
    if (propId === 'dainoi_stele') drawDaiNoiSteleProp(ctx);
    else if (propId === 'dainoi_bridge_rails') drawDaiNoiBridgeRailsProp(ctx);
  }
}

export function drawWorldSceneBackground(
  ctx: CanvasRenderingContext2D,
  sceneId: WorldSceneId,
  width: number,
  height: number,
  timeSec = 0,
): void {
  switch (sceneId) {
    case 'fpt_library':
      drawFptLibraryBackground(ctx, width, height, timeSec);
      break;
    case 'fpt_lobby':
      drawFptLobbyBackground(ctx, width, height, timeSec);
      break;
    case 'fpt_campus':
      drawFptCampusBackground(ctx, width, height, timeSec);
      break;
    case 'dai_noi_forecourt':
      drawDaiNoiForecourtBackground(ctx, width, height, timeSec);
      break;
  }
}

export function drawWorldSceneForeground(
  ctx: CanvasRenderingContext2D,
  sceneId: WorldSceneId,
  width: number,
  timeSec = 0,
): void {
  switch (sceneId) {
    case 'fpt_library':
      drawFptLibraryForeground(ctx, timeSec);
      break;
    case 'fpt_lobby':
      drawFptLobbyForeground(ctx, width);
      break;
    case 'fpt_campus':
      drawFptCampusForeground(ctx, timeSec);
      break;
    case 'dai_noi_forecourt':
      drawDaiNoiForecourtForeground(ctx, timeSec);
      break;
  }
}
