import type { VehicleRuntimeState } from '../types';
import type { IsometricVehicleKind } from '../travel/travelTypes';
import {
  drawUnifiedBicycleRider2D,
  drawUnifiedCabinWindowPassenger2D,
  drawUnifiedIsometricPassenger2D,
  resolveUnifiedAvatarProfile,
  type UnifiedAvatarProfile,
} from './AvatarRenderer';

function drawSpokedWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  angleRad: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  // Rubber tire
  ctx.fillStyle = '#27323F';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Metallic rim
  ctx.fillStyle = '#D7E0EA';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
  ctx.fill();

  // Rotating spokes
  ctx.strokeStyle = '#526273';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 0.54, Math.sin(a) * radius * 0.54);
    ctx.lineTo(-Math.cos(a) * radius * 0.54, -Math.sin(a) * radius * 0.54);
    ctx.stroke();
  }

  // Center hubcap
  ctx.fillStyle = '#27323F';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws an elliptical 3/4 isometric perspective wheel touching the asphalt cleanly.
 */
function drawIsometricPerspectiveWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleRad: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Tire tread depth thickness
  ctx.fillStyle = '#1F2933';
  ctx.beginPath();
  ctx.ellipse(-2.5, 1.5, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer rubber face
  ctx.fillStyle = '#2F3B47';
  ctx.strokeStyle = '#1B242D';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Perspective rim
  ctx.fillStyle = '#DDE5EE';
  ctx.beginPath();
  ctx.ellipse(0.6, 0, rx * 0.55, ry * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rotating perspective spokes
  ctx.strokeStyle = '#59697A';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i += 1) {
    const a = angleRad + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0.6 + Math.cos(a) * rx * 0.5, Math.sin(a) * ry * 0.5);
    ctx.lineTo(0.6 - Math.cos(a) * rx * 0.5, -Math.sin(a) * ry * 0.5);
    ctx.stroke();
  }

  ctx.fillStyle = '#2B3744';
  ctx.beginPath();
  ctx.ellipse(0.6, 0, rx * 0.18, ry * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export interface DrawIsometricVehicle34Options {
  kind: IsometricVehicleKind;
  x: number;
  y: number;
  /** Travel direction angle in radians (e.g. +0.60 rad for SE diagonal Võ Chí Công boulevard) */
  headingRad: number;
  perspectiveScale: number;
  wheelAngleRad: number;
  passengerBoarded: boolean;
  passengerProfile?: UnifiedAvatarProfile | null;
  headlightsOn?: boolean;
}

/**
 * V13.3 — True 3/4 Elevated Isometric 2D Hand-Painted Vehicle Renderer.
 *
 * Eliminates flat side-view rectangles with circle wheels:
 * - Sculpted 3-plane body (sunlit roof, painted side fuselage, angled front windshield/hood)
 * - Soft warm painterly ink outline (#2C3942) instead of harsh black borders
 * - Grounded directional shadow matching ambient Hue daylight
 * - Elliptical perspective wheels touching the road plane
 * - Full support for all 5 Hue vehicle archetypes:
 *   BICYCLE, CYCLO, SCHOOL_SHUTTLE/BUS, ELECTRIC_CAR/TAXI, DRAGON_BOAT
 */
export function drawIsometricVehicle34(
  ctx: CanvasRenderingContext2D,
  opts: DrawIsometricVehicle34Options,
): void {
  const passenger = opts.passengerProfile ?? resolveUnifiedAvatarProfile(null);
  const { kind, x, y, headingRad, perspectiveScale, wheelAngleRad, passengerBoarded } = opts;

  ctx.save();
  ctx.translate(x, y);
  // Subtle banking/yaw alignment along the 3/4 isometric carriageway (clamped for natural elevated look)
  const yaw = Math.max(-0.68, Math.min(0.68, headingRad * 0.72));
  ctx.rotate(yaw);
  ctx.scale(perspectiveScale, perspectiveScale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // ==================== 1. BICYCLE (3/4 Isometric Student Bike) ====================
  if (kind === 'BICYCLE') {
    // Soft grounded shadow under bike
    ctx.fillStyle = 'rgba(26, 40, 34, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Perspective wheels touching asphalt
    drawIsometricPerspectiveWheel(ctx, -26, 2, 12, 14.5, wheelAngleRad);
    drawIsometricPerspectiveWheel(ctx, 26, 2, 12, 14.5, wheelAngleRad);

    // Sculpted teal bicycle frame
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-26, 2);
    ctx.lineTo(-4, -18);
    ctx.lineTo(20, -18);
    ctx.lineTo(26, 2);
    ctx.moveTo(-4, -18);
    ctx.lineTo(0, 2);
    ctx.lineTo(-26, 2);
    ctx.moveTo(20, -18);
    ctx.lineTo(17, -32);
    ctx.lineTo(26, -33);
    ctx.stroke();

    // Woven bamboo front basket
    ctx.fillStyle = '#D9923B';
    ctx.strokeStyle = '#7C4A15';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(20, -29, 13, 11, 3);
    ctx.fill();
    ctx.stroke();

    // Saddle
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-10, -23, 12, 4.5, 2);
    ctx.fill();

    if (passengerBoarded) {
      drawUnifiedBicycleRider2D(ctx, passenger, wheelAngleRad);
    }

    ctx.restore();
    return;
  }

  // ==================== 2. CYCLO (3/4 Isometric Traditional Huế Cyclo) ====================
  if (kind === 'CYCLO') {
    ctx.fillStyle = 'rgba(26, 40, 34, 0.30)';
    ctx.beginPath();
    ctx.ellipse(4, 15, 58, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rear drive wheel + two front carriage wheels
    drawIsometricPerspectiveWheel(ctx, -38, 4, 12, 15, wheelAngleRad);
    drawIsometricPerspectiveWheel(ctx, 18, -4, 10, 12.5, wheelAngleRad);
    drawIsometricPerspectiveWheel(ctx, 26, 8, 11, 13.5, wheelAngleRad);

    // Metallic frame connecting rear driver to front carriage
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-38, 4);
    ctx.lineTo(-14, -16);
    ctx.lineTo(18, -8);
    ctx.stroke();

    // Sculpted traditional wooden-maroon passenger carriage
    ctx.fillStyle = '#8B2635';
    ctx.strokeStyle = '#4A1821';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2, -26);
    ctx.lineTo(32, -20);
    ctx.lineTo(38, -2);
    ctx.lineTo(4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Unified student passenger seated comfortably in front carriage
    if (passengerBoarded) {
      drawUnifiedIsometricPassenger2D(ctx, passenger, { seatX: 16, seatY: -18, scale: 1.05 });
    }

    // Iconic folding cream-crimson Huế sun canopy behind passenger
    ctx.fillStyle = '#F6EAD2';
    ctx.strokeStyle = '#7C4D2B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -24);
    ctx.quadraticCurveTo(-8, -54, 24, -52);
    ctx.lineTo(32, -40);
    ctx.quadraticCurveTo(8, -40, 2, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Friendly Cyclo driver in conical hat behind seat
    ctx.fillStyle = '#3A6B7C';
    ctx.beginPath();
    ctx.roundRect(-30, -36, 14, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#F5E1A4';
    ctx.strokeStyle = '#9A6F2B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-22, -52);
    ctx.lineTo(-34, -40);
    ctx.lineTo(-10, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    return;
  }

  // ==================== 3. DRAGON BOAT (Thuyền rồng Sông Hương 3/4 Isometric) ====================
  if (kind === 'DRAGON_BOAT') {
    // Water ripple shadow
    ctx.fillStyle = 'rgba(15, 76, 82, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 108, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted crimson & gold hull
    ctx.fillStyle = '#9C2824';
    ctx.strokeStyle = '#581C1C';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-98, -6);
    ctx.quadraticCurveTo(0, 24, 102, -4);
    ctx.lineTo(86, -24);
    ctx.lineTo(-84, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden dragon prow
    ctx.fillStyle = '#F5B82E';
    ctx.beginPath();
    ctx.moveTo(84, -18);
    ctx.quadraticCurveTo(108, -42, 114, -26);
    ctx.quadraticCurveTo(106, -12, 92, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Student seated under open pavilion
    if (passengerBoarded) {
      drawUnifiedIsometricPassenger2D(ctx, passenger, { seatX: 6, seatY: -22, scale: 1.05 });
    }

    // Layered imperial golden-red boat pavilion roof
    ctx.fillStyle = '#B83227';
    ctx.strokeStyle = '#6B2118';
    ctx.beginPath();
    ctx.moveTo(-64, -42);
    ctx.lineTo(62, -42);
    ctx.lineTo(48, -62);
    ctx.lineTo(-48, -62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F6C65B';
    ctx.fillRect(-46, -65, 92, 5);

    ctx.restore();
    return;
  }

  // ==================== 4. ELECTRIC CAR & TAXI (3/4 Isometric Sculpted Car) ====================
  if (kind === 'ELECTRIC_CAR' || kind === 'TAXI') {
    const isElectric = kind === 'ELECTRIC_CAR';
    const bodyPrimary = isElectric ? '#2A8C72' : '#F2B824';
    const bodyRoof = isElectric ? '#F7F3E6' : '#FDE073';
    const bodySideDark = isElectric ? '#1E6B56' : '#D49812';

    // Soft grounded shadow under wheels & chassis
    ctx.fillStyle = 'rgba(24, 34, 30, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-2, 16, 78, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle warm headlight cone
    if (opts.headlightsOn !== false) {
      const beam = ctx.createLinearGradient(68, -4, 145, 8);
      beam.addColorStop(0, 'rgba(255, 248, 196, 0.42)');
      beam.addColorStop(1, 'rgba(255, 248, 196, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(68, -10);
      ctx.lineTo(145, -18);
      ctx.lineTo(145, 22);
      ctx.lineTo(64, 10);
      ctx.closePath();
      ctx.fill();
    }

    // Far-side wheels (partially visible beneath chassis)
    drawIsometricPerspectiveWheel(ctx, -38, -2, 11, 13, wheelAngleRad);
    drawIsometricPerspectiveWheel(ctx, 44, -4, 11, 13, wheelAngleRad);

    // Lower sculpted fuselage (3/4 elevated angle: top hood + near side + front grille)
    const sideGrad = ctx.createLinearGradient(0, -34, 0, 14);
    sideGrad.addColorStop(0, bodyPrimary);
    sideGrad.addColorStop(1, bodySideDark);
    ctx.fillStyle = sideGrad;
    ctx.strokeStyle = '#2B3940';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-66, -12);
    ctx.lineTo(48, -14);
    ctx.lineTo(74, -4);
    ctx.lineTo(72, 12);
    ctx.lineTo(44, 18);
    ctx.lineTo(-56, 16);
    ctx.lineTo(-70, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top hood plane (sunlit)
    ctx.fillStyle = bodyRoof;
    ctx.beginPath();
    ctx.moveTo(28, -26);
    ctx.lineTo(66, -20);
    ctx.lineTo(74, -4);
    ctx.lineTo(42, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cabin greenhouse & angled windshield
    ctx.fillStyle = '#B7E2F7';
    ctx.strokeStyle = '#2C4A5E';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-48, -14);
    ctx.lineTo(-34, -46);
    ctx.lineTo(24, -46);
    ctx.lineTo(42, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Unified student seated behind beveled side window glass
    if (passengerBoarded) {
      drawUnifiedIsometricPassenger2D(ctx, passenger, {
        seatX: -6,
        seatY: -18,
        scale: 0.96,
        clipGlass: { x: -42, y: -44, w: 68, h: 28 },
      });
    }

    // Window glass specular highlight over passenger
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(-26, -44);
    ctx.lineTo(-8, -44);
    ctx.lineTo(-20, -16);
    ctx.lineTo(-34, -16);
    ctx.closePath();
    ctx.fill();

    // Sculpted isometric roof plane (sunlit top)
    ctx.fillStyle = bodyRoof;
    ctx.strokeStyle = '#2B3940';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-40, -52);
    ctx.lineTo(24, -52);
    ctx.lineTo(36, -44);
    ctx.lineTo(-30, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Roof badge (TAXI HUẾ or XE ĐIỆN HUẾ)
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#2B3940';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-16, -61, 36, 11, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isElectric ? '#164E3F' : '#B91C1C';
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isElectric ? 'XE ĐIỆN' : 'TAXI HUẾ', 2, -55.5);

    // Front headlights & taillights
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.ellipse(68, 2, 4.5, 3, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-68, -6, 5, 8);

    // Near-side elliptical wheels firmly grounded
    drawIsometricPerspectiveWheel(ctx, -32, 13, 12.5, 14.5, wheelAngleRad);
    drawIsometricPerspectiveWheel(ctx, 40, 14, 12.5, 14.5, wheelAngleRad);

    ctx.restore();
    return;
  }

  // ==================== 5. SCHOOL_SHUTTLE & BUS (3/4 Isometric FPT Shuttle / Huế Bus) ====================
  const isShuttle = kind === 'SCHOOL_SHUTTLE';
  const mainBody = isShuttle ? '#F26F1D' : '#1E7A61';
  const bodyShade = isShuttle ? '#CC5510' : '#145845';
  const roofTop = isShuttle ? '#FFF8EE' : '#EBF7F2';
  const accentBand = isShuttle ? '#FFFDF8' : '#F6C65B';

  // Soft grounded shadow under bus
  ctx.fillStyle = 'rgba(22, 32, 28, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-4, 20, 108, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm sunlight headlight glow
  if (opts.headlightsOn !== false) {
    const beam = ctx.createLinearGradient(98, 0, 185, 14);
    beam.addColorStop(0, 'rgba(255, 248, 196, 0.45)');
    beam.addColorStop(1, 'rgba(255, 248, 196, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(96, -12);
    ctx.lineTo(185, -24);
    ctx.lineTo(185, 28);
    ctx.lineTo(94, 14);
    ctx.closePath();
    ctx.fill();
  }

  // Sculpted 3/4 isometric bus side + curved front nose
  const busGrad = ctx.createLinearGradient(0, -68, 0, 18);
  busGrad.addColorStop(0, mainBody);
  busGrad.addColorStop(1, bodyShade);
  ctx.fillStyle = busGrad;
  ctx.strokeStyle = '#2A363D';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-98, -56);
  ctx.lineTo(74, -56);
  ctx.quadraticCurveTo(96, -54, 104, -28);
  ctx.lineTo(106, 8);
  ctx.quadraticCurveTo(104, 18, 86, 20);
  ctx.lineTo(-84, 18);
  ctx.quadraticCurveTo(-102, 16, -104, 2);
  ctx.lineTo(-102, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sunlit elevated roof deck (true 3/4 top-down depth!)
  ctx.fillStyle = roofTop;
  ctx.strokeStyle = '#33444D';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-88, -72);
  ctx.lineTo(76, -72);
  ctx.quadraticCurveTo(92, -70, 96, -56);
  ctx.lineTo(-96, -56);
  ctx.quadraticCurveTo(-94, -68, -88, -72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rooftop AC unit pod (authentic isometric rooftop detail)
  ctx.fillStyle = '#D7E2E8';
  ctx.strokeStyle = '#526570';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-24, -76, 52, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Signature cream/gold waist band
  ctx.fillStyle = accentBand;
  ctx.fillRect(-98, -12, 198, 9);

  // Side windows + panoramic front windshield
  ctx.fillStyle = '#BCE6FA';
  ctx.strokeStyle = '#2B4C61';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i += 1) {
    const wx = -88 + i * 38;
    ctx.beginPath();
    ctx.roundRect(wx, -49, 32, 28, 4.5);
    ctx.fill();
    ctx.stroke();
  }
  // Angled front panoramic windshield
  ctx.beginPath();
  ctx.moveTo(68, -49);
  ctx.lineTo(94, -46);
  ctx.lineTo(101, -18);
  ctx.lineTo(68, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Unified student seated clearly behind the 3rd window
  if (passengerBoarded) {
    const pWinX = -88 + 2 * 38;
    drawUnifiedIsometricPassenger2D(ctx, passenger, {
      seatX: pWinX + 16,
      seatY: -22,
      scale: 0.94,
      clipGlass: { x: pWinX + 1, y: -48, w: 30, h: 26 },
    });
  }

  // Diagonal sunlight gloss across windows
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  for (let i = 0; i < 4; i += 1) {
    const wx = -88 + i * 38;
    ctx.beginPath();
    ctx.moveTo(wx + 4, -48);
    ctx.lineTo(wx + 14, -48);
    ctx.lineTo(wx + 7, -22);
    ctx.lineTo(wx + 2, -22);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp brand lettering on waist band
  ctx.fillStyle = '#1E2D29';
  ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(isShuttle ? 'FPT SCHOOL HUẾ' : 'XE BUÝT XANH HUẾ', -88, -7.5);

  // Front headlights & rear taillights
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.ellipse(98, 2, 5.5, 3.8, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-102, -6, 6, 10);

  // Near-side elliptical perspective wheels grounded on asphalt
  drawIsometricPerspectiveWheel(ctx, -56, 16, 14.5, 16.5, wheelAngleRad);
  drawIsometricPerspectiveWheel(ctx, 56, 17, 14.5, 16.5, wheelAngleRad);

  ctx.restore();
}

/**
 * Hand-painted 2D semi-realistic Hue vehicle renderer (backward-compatible entry point
 * used by campus/forecourt pickup-dropoff scenes and legacy street segments).
 */
export function drawVehicle2D(
  ctx: CanvasRenderingContext2D,
  vehicle: VehicleRuntimeState,
  scale = 1,
  passengerProfile?: UnifiedAvatarProfile | null,
): void {
  const resolvedPassenger = passengerProfile ?? resolveUnifiedAvatarProfile(null);
  ctx.save();
  ctx.translate(vehicle.x, vehicle.y);
  ctx.scale(vehicle.facingRight ? scale : -scale, scale);

  if (vehicle.mode === 'BICYCLE' || vehicle.mode === 'WALK') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 46, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    drawSpokedWheel(ctx, -28, 4, 15, vehicle.wheelAngleRad);
    drawSpokedWheel(ctx, 28, 4, 15, vehicle.wheelAngleRad);

    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-28, 4);
    ctx.lineTo(-4, -18);
    ctx.lineTo(22, -18);
    ctx.lineTo(28, 4);
    ctx.moveTo(-4, -18);
    ctx.lineTo(0, 4);
    ctx.lineTo(-28, 4);
    ctx.moveTo(22, -18);
    ctx.lineTo(18, -32);
    ctx.lineTo(26, -32);
    ctx.stroke();

    ctx.fillStyle = '#D97706';
    ctx.fillRect(22, -29, 12, 10);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-10, -23, 12, 4);

    if (vehicle.passengerBoarded) {
      drawUnifiedBicycleRider2D(ctx, resolvedPassenger, vehicle.wheelAngleRad);
    }

    ctx.restore();
    return;
  }

  const isTaxi = vehicle.mode === 'TAXI';
  const bodyW = isTaxi ? 176 : 254;
  const bodyH = isTaxi ? 58 : 88;
  const halfW = bodyW / 2;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 18, halfW + 10, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  if (vehicle.headlightsOn) {
    const grad = ctx.createLinearGradient(halfW, -12, halfW + 95, -4);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(halfW - 2, -20);
    ctx.lineTo(halfW + 95, -34);
    ctx.lineTo(halfW + 95, 16);
    ctx.lineTo(halfW - 2, -4);
    ctx.closePath();
    ctx.fill();
  }

  const primaryColor =
    vehicle.mode === 'SCHOOL_SHUTTLE'
      ? '#F26F1D'
      : vehicle.mode === 'BUS'
        ? '#1E7A61'
        : '#F4B41A';
  const stripeColor =
    vehicle.mode === 'SCHOOL_SHUTTLE'
      ? '#FFFDF8'
      : vehicle.mode === 'BUS'
        ? '#F6C65B'
        : '#2C3942';

  ctx.fillStyle = primaryColor;
  ctx.strokeStyle = '#2C3942';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (isTaxi) {
    ctx.moveTo(-halfW + 8, 6);
    ctx.lineTo(-halfW + 4, -22);
    ctx.lineTo(-halfW + 34, -24);
    ctx.lineTo(-halfW + 56, -54);
    ctx.lineTo(halfW - 52, -54);
    ctx.lineTo(halfW - 28, -24);
    ctx.lineTo(halfW - 6, -20);
    ctx.lineTo(halfW - 4, 6);
    ctx.closePath();
  } else {
    ctx.roundRect(-halfW, -bodyH + 8, bodyW, bodyH, [14, 18, 8, 8]);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = stripeColor;
  ctx.fillRect(-halfW + 6, -22, bodyW - 12, 8);

  if (isTaxi) {
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#2C3942';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-20, -68, 40, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B91C1C';
    ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAXI HUẾ', 0, -61);
  }

  ctx.fillStyle = '#CBEAF8';
  ctx.strokeStyle = '#2B4C61';
  ctx.lineWidth = 1.5;
  if (isTaxi) {
    ctx.beginPath();
    ctx.roundRect(-34, -48, 36, 22, 4);
    ctx.roundRect(6, -48, 36, 22, 4);
    ctx.fill();
    ctx.stroke();
  } else {
    const winStartX = -halfW + 16;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.roundRect(winStartX + i * 44, -bodyH + 20, 36, 32, 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.roundRect(halfW - 38, -bodyH + 20, 32, 34, [4, 10, 4, 4]);
    ctx.fill();
    ctx.stroke();
  }

  if (vehicle.passengerBoarded) {
    const windowRect = isTaxi
      ? { x: -34, y: -48, w: 36, h: 22 }
      : { x: -halfW + 16 + 2 * 44, y: -bodyH + 20, w: 36, h: 32 };
    drawUnifiedCabinWindowPassenger2D(ctx, resolvedPassenger, windowRect);
  }

  const doorX = isTaxi ? 6 : halfW - 78;
  const doorY = isTaxi ? -48 : -bodyH + 22;
  const doorW = 34;
  const doorH = isTaxi ? 50 : 68;
  const openOffset = vehicle.doorOpenProgress * 22;

  if (vehicle.doorOpenProgress > 0.05) {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(doorX, doorY, doorW, doorH);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(doorX + 3, doorY + doorH - 6, doorW - 6, 4);
  }

  ctx.fillStyle = isTaxi ? '#FACC15' : '#FFFDF5';
  ctx.strokeStyle = '#2C3942';
  ctx.lineWidth = 1.5;
  ctx.fillRect(doorX - openOffset, doorY, doorW, doorH);
  ctx.strokeRect(doorX - openOffset, doorY, doorW, doorH);
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(doorX - openOffset + 4, doorY + 4, doorW - 8, doorH * 0.44);

  if (!isTaxi) {
    ctx.fillStyle = '#1E2D29';
    ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const label =
      vehicle.mode === 'SCHOOL_SHUTTLE'
        ? 'FPT SCHOOL HUẾ · XE ĐƯA ĐÓN'
        : 'XE BUÝT XANH TP. HUẾ';
    ctx.fillText(label, -halfW + 16, -18);
  }

  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(halfW - 8, -14, 8, 10);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-halfW, -14, 7, 10);

  const wheelOffset = isTaxi ? 54 : 78;
  drawSpokedWheel(ctx, -wheelOffset, 8, isTaxi ? 16 : 19, vehicle.wheelAngleRad);
  drawSpokedWheel(ctx, wheelOffset, 8, isTaxi ? 16 : 19, vehicle.wheelAngleRad);

  ctx.restore();
}
