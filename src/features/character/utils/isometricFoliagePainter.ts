/**
 * High-Fidelity Multi-Cluster Painterly Vegetation Renderers (Zero flat green circles!).
 * Shared across FPT School Huế, Library, and Heritage Station 2.5D Isometric Maps.
 */

export function drawPainterlyIndoorPlant(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  elapsedSec: number,
  hasFloorShadow = true,
): void {
  const sway = Math.sin(elapsedSec * 1.5 + x * 0.05) * radius * 0.08;
  ctx.save();

  if (hasFloorShadow) {
    const sh = ctx.createRadialGradient(x, y + radius * 0.1, radius * 0.1, x, y + radius * 0.1, radius * 1.35);
    sh.addColorStop(0, 'rgba(34, 30, 22, 0.24)');
    sh.addColorStop(1, 'rgba(34, 30, 22, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(x + radius * 0.12, y + radius * 0.12, radius * 1.25, radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tapered glazed ceramic planter with directional shading
  const potGrad = ctx.createLinearGradient(x - radius * 0.6, y - radius, x + radius * 0.6, y);
  potGrad.addColorStop(0, '#f8f1e3');
  potGrad.addColorStop(0.6, '#e7dbc6');
  potGrad.addColorStop(1, '#c7b59a');
  ctx.fillStyle = potGrad;
  ctx.strokeStyle = '#9c8669';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(x - radius * 0.64, y - radius * 0.98);
  ctx.lineTo(x + radius * 0.64, y - radius * 0.98);
  ctx.lineTo(x + radius * 0.46, y);
  ctx.quadraticCurveTo(x, y + radius * 0.14, x - radius * 0.46, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soil ellipse rim
  ctx.fillStyle = '#5c432b';
  ctx.beginPath();
  ctx.ellipse(x, y - radius * 0.96, radius * 0.56, radius * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Painterly pointed broadleaf fronds (back dark -> front sunlit)
  const fronds: ReadonlyArray<{ angle: number; len: number; width: number; color: string }> = [
    { angle: -2.25, len: 1.55, width: 0.42, color: '#275c34' },
    { angle: -1.9, len: 1.85, width: 0.44, color: '#2f6e3c' },
    { angle: -1.15, len: 1.8, width: 0.44, color: '#2f6e3c' },
    { angle: -0.82, len: 1.48, width: 0.4, color: '#265831' },
    { angle: -1.62, len: 2.1, width: 0.48, color: '#428c4b' },
    { angle: -1.38, len: 1.92, width: 0.45, color: '#58a85c' },
    { angle: -2.05, len: 1.45, width: 0.36, color: '#4d9852' },
    { angle: -1.0, len: 1.42, width: 0.36, color: '#64b565' },
  ];

  for (const f of fronds) {
    const tipX = x + Math.cos(f.angle) * radius * f.len + sway;
    const tipY = y - radius * 0.92 + Math.sin(f.angle) * radius * f.len;
    const midX = (x + tipX) * 0.5;
    const midY = (y - radius * 0.92 + tipY) * 0.5;
    const perpX = -(tipY - (y - radius * 0.92)) * f.width * 0.28;
    const perpY = (tipX - x) * f.width * 0.28;

    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(26, 58, 32, 0.45)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x, y - radius * 0.94);
    ctx.quadraticCurveTo(midX + perpX, midY + perpY, tipX, tipY);
    ctx.quadraticCurveTo(midX - perpX, midY - perpY, x, y - radius * 0.94);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(210, 242, 188, 0.35)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y - radius * 0.94);
    ctx.lineTo(midX * 0.4 + tipX * 0.6, midY * 0.4 + tipY * 0.6);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawPainterlyHeritageTree(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  scale: number,
  variant: 'PALM' | 'BANYAN' | 'SHRUB',
  elapsedSec: number,
  reducedMotion = false,
): void {
  const s = scale;
  const sway = reducedMotion ? 0 : Math.sin(elapsedSec * 1.35 + baseX * 0.04) * 2.4 * s;

  ctx.save();
  ctx.translate(baseX, baseY);

  // Soft directional dappled ground shadow
  const shGrad = ctx.createRadialGradient(5 * s, 2 * s, 3 * s, 5 * s, 2 * s, 28 * s);
  shGrad.addColorStop(0, 'rgba(54, 42, 24, 0.28)');
  shGrad.addColorStop(0.65, 'rgba(54, 42, 24, 0.12)');
  shGrad.addColorStop(1, 'rgba(54, 42, 24, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(5 * s, 2 * s, 26 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (variant === 'SHRUB') {
    const tufts: ReadonlyArray<[number, number, number, number, string]> = [
      [-10, -8, 10, 7.5, '#3b6434'],
      [8, -7, 9.5, 7, '#437039'],
      [0, -13, 11.5, 8.5, '#558746'],
      [-5, -14, 7.5, 5.5, '#72a858'],
      [5, -12, 6.5, 5, '#86bd68'],
    ];
    for (const [tx, ty, rx, ry, col] of tufts) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(tx * s + sway * 0.3, ty * s, rx * s, ry * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Tapered textured bark trunk with root flare
  const topY = -(variant === 'PALM' ? 58 : 44) * s;
  const baseW = (variant === 'PALM' ? 4.4 : 7.2) * s;
  const topW = (variant === 'PALM' ? 2.1 : 3.6) * s;

  const trunkGrad = ctx.createLinearGradient(-baseW, 0, baseW, topY);
  trunkGrad.addColorStop(0, '#8d6644');
  trunkGrad.addColorStop(0.55, '#6e4c30');
  trunkGrad.addColorStop(1, '#4c331e');
  ctx.fillStyle = trunkGrad;
  ctx.strokeStyle = '#3e2918';
  ctx.lineWidth = Math.max(0.9, 1.1 * s);
  ctx.beginPath();
  ctx.moveTo(-baseW, 1.5 * s);
  ctx.quadraticCurveTo(2 * s - baseW * 0.4, topY * 0.5, sway - topW, topY);
  ctx.lineTo(sway + topW, topY);
  ctx.quadraticCurveTo(3 * s + baseW * 0.4, topY * 0.5, baseW, 1.5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (variant === 'PALM') {
    const fronds = [-2.65, -2.05, -1.35, -0.65, 0.05, 0.72, 1.55, 2.35];
    for (let i = 0; i < fronds.length; i++) {
      const a = fronds[i];
      const len = (29 + (i % 2) * 6) * s;
      const ctrlX = sway + Math.cos(a) * len * 0.58;
      const ctrlY = topY + Math.sin(a) * len * 0.25 - 9 * s;
      const tipX = sway + Math.cos(a) * len;
      const tipY = topY + Math.sin(a) * len * 0.42 + 8 * s;

      ctx.fillStyle = i % 2 === 0 ? '#4d7f3e' : '#689e4e';
      ctx.strokeStyle = '#335929';
      ctx.lineWidth = 0.85 * s;
      ctx.beginPath();
      ctx.moveTo(sway, topY);
      ctx.quadraticCurveTo(ctrlX - Math.sin(a) * 4.5 * s, ctrlY - 3.5 * s, tipX, tipY);
      ctx.quadraticCurveTo(ctrlX + Math.sin(a) * 4.5 * s, ctrlY + 3.5 * s, sway, topY);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#5c3f26';
    ctx.lineWidth = 3.2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sway, topY + 6 * s);
    ctx.lineTo(sway - 12 * s, topY - 8 * s);
    ctx.moveTo(sway, topY + 5 * s);
    ctx.lineTo(sway + 12 * s, topY - 7 * s);
    ctx.stroke();

    const clusters: ReadonlyArray<[number, number, number, number, string]> = [
      [-17, -41, 16, 12, '#355c2e'],
      [16, -39, 15, 11.5, '#3b6633'],
      [0, -44, 20, 14, '#45763b'],
      [-13, -52, 15.5, 12, '#548945'],
      [12, -50, 15, 11.5, '#5d934c'],
      [-2, -60, 17, 13, '#6ea655'],
      [-9, -59, 10.5, 8, '#87be68'],
      [6, -57, 9.5, 7.2, '#92c872'],
    ];
    for (const [cx, cy, rx, ry, col] of clusters) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(sway + cx * s, cy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
