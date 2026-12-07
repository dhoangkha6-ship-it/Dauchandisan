import * as THREE from 'three';
import { createSignCanvasTexture } from '../../../engine/three/threeRuntime';
import {
  sampleHueTerrainHeight,
  samplePerfumeRiverCenterZ,
  samplePerfumeRiverHalfWidth,
} from './HueMapTerrainMath';
import type { HeritageStationSpec, StationVisualState } from './HeritageStationRegistry';

/**
 * Composite 3–12 part procedural 3D architectural & landmark builders for the
 * Phase 08 Huế Real 3D Miniature World Map.
 *
 * Palette harmonized with Phase 08 §05:
 * - Jade River `#3b8f94`
 * - Moss Green `#4d7d52`
 * - Ancient Gold `#d99f36`
 * - Vermilion Crimson `#8f2521`
 * - Warm Wood `#7a5332`
 * - Cream Ivory `#f5ecd8`
 *
 * ZERO single-primitive placeholders; every structure is grounded bottom-center flush
 * onto `sampleHueTerrainHeight(x, z)`.
 */

export interface StationMedallionHandle {
  stationId: string;
  stationNumber: string;
  root: THREE.Group;
  coinGroup: THREE.Group;
  ringMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  baseY: number;
  ringMat: THREE.MeshStandardMaterial;
  faceMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  beamMat: THREE.MeshBasicMaterial;
  updateVisualState: (state: StationVisualState) => void;
}

export interface StartingPointHandle {
  root: THREE.Group;
  beaconRing: THREE.Mesh;
  hitMesh: THREE.Mesh;
  baseY: number;
}

/**
 * Generates a razor-sharp circular imperial seal medallion texture showing ONLY "01".."08".
 * Strictly respects Phase 08 §11 Anti-Spoiler Lock (ZERO heritage names on the map!).
 */
function createMedallionFaceTexture(
  stationNumber: string,
  state: StationVisualState,
  anisotropy: number,
): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const palettes: Record<
    StationVisualState,
    { bgInner: string; bgOuter: string; rim: string; text: string; badge?: string }
  > = {
    AVAILABLE: {
      bgInner: '#216b5d',
      bgOuter: '#12423a',
      rim: '#ecc76b',
      text: '#fdf6e4',
    },
    IN_PROGRESS: {
      bgInner: '#8a5d14',
      bgOuter: '#5b3908',
      rim: '#f7d676',
      text: '#fff9ea',
    },
    COMPLETED: {
      bgInner: '#8f2421',
      bgOuter: '#5e1412',
      rim: '#f5d274',
      text: '#fff7e0',
      badge: '✓',
    },
    CONTENT_PENDING: {
      bgInner: '#255c55',
      bgOuter: '#173d39',
      rim: '#deb868',
      text: '#f8f0dc',
    },
  };
  const pal = palettes[state];

  const grad = ctx.createRadialGradient(cx, cy - 22, 16, cx, cy, size * 0.5);
  grad.addColorStop(0, pal.bgInner);
  grad.addColorStop(1, pal.bgOuter);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle decorative inner imperial coin borders
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.45, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(248, 224, 152, 0.52)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.37, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Four cardinal heritage knot accents
  ctx.fillStyle = pal.rim;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * size * 0.41, cy + Math.sin(a) * size * 0.41, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp station number 01..08 ONLY
  ctx.fillStyle = pal.text;
  ctx.font = '800 102px "Be Vietnam Pro", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stationNumber, cx, pal.badge ? cy - 8 : cy + 4);

  if (pal.badge) {
    ctx.fillStyle = '#f6d57a';
    ctx.font = '800 38px "Be Vietnam Pro", sans-serif';
    ctx.fillText(pal.badge, cx, cy + 68);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Layer 10: Builds one sculpted 3D Imperial Seal Heritage Station Marker (`01`..`08`).
 * Hovering golden-rimmed jade coin + lotus base ring + vertical tether pin + invisible raycast hitbox.
 */
export function buildStationMedallionMarker3D(
  station: HeritageStationSpec,
  initialState: StationVisualState,
  anisotropy: number,
): StationMedallionHandle {
  const root = new THREE.Group();
  root.name = `station_marker_${station.stationId}`;
  const groundY = Math.max(0.45, sampleHueTerrainHeight(station.mapPosition.x, station.mapPosition.z));
  root.position.set(station.mapPosition.x, groundY, station.mapPosition.z);

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xdfb454,
    metalness: 0.72,
    roughness: 0.28,
  });

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x205d52,
    metalness: 0.2,
    roughness: 0.52,
  });

  // 1. Hillside-anchored architectural lotus pedestal (deep tapered skirt prevents floating edges on slopes)
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.48, 1.5, 24), baseMat);
  pedestal.position.y = -0.48;
  pedestal.receiveShadow = true;
  root.add(pedestal);

  const pedestalCap = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.24, 0.16, 24), rimMat);
  pedestalCap.position.y = 0.24;
  pedestalCap.receiveShadow = true;
  root.add(pedestalCap);

  // 2. Glowing state halo ring just above ground
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xebc66c,
    emissive: 0x6e4f12,
    emissiveIntensity: 0.35,
    metalness: 0.55,
    roughness: 0.32,
  });
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.085, 10, 32), ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = 0.28;
  root.add(ringMesh);

  // 3. Delicate golden vertical tether pin
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 2.75, 12), rimMat);
  stem.position.y = 1.58;
  root.add(stem);

  // Subtle vertical light guide sheath (non-flashing)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xf4d88c,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 2.6, 16, 1, true), beamMat);
  beam.position.y = 1.52;
  root.add(beam);

  // 4. Sculpted hovering Imperial Seal Coin (upright front & back faces stay 100% legible)
  const coinGroup = new THREE.Group();
  coinGroup.position.y = 3.92;

  // Outer carved golden coin rim
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.16, 14, 36), rimMat);
  coinGroup.add(outerRim);

  // Top imperial crown finial bead
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), rimMat);
  finial.position.y = 1.76;
  coinGroup.add(finial);

  // Solid metallic coin core thickness
  const coinEdge = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.26, 32), rimMat);
  coinEdge.rotation.x = Math.PI / 2;
  coinEdge.castShadow = true;
  coinGroup.add(coinEdge);

  // Upright front & back CircleGeometry faces (guarantees upright 01..08 UVs with zero 90-deg rotation!)
  const faceTex = createMedallionFaceTexture(station.stationNumber, initialState, anisotropy);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.38,
    metalness: 0.16,
  });
  const frontFace = new THREE.Mesh(new THREE.CircleGeometry(1.43, 32), faceMat);
  frontFace.position.z = 0.142;
  coinGroup.add(frontFace);

  const backFace = new THREE.Mesh(new THREE.CircleGeometry(1.43, 32), faceMat);
  backFace.position.z = -0.142;
  backFace.rotation.y = Math.PI;
  coinGroup.add(backFace);

  root.add(coinGroup);

  // 5. Generous invisible raycast proxy sphere for effortless mouse & touch picking
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 3.6;
  hitMesh.userData = {
    interactionType: 'station',
    stationId: station.stationId,
    stationNumber: station.stationNumber,
  };
  root.add(hitMesh);

  let currentFaceTex = faceTex;
  const updateVisualState = (nextState: StationVisualState) => {
    const nextTex = createMedallionFaceTexture(station.stationNumber, nextState, anisotropy);
    faceMat.map = nextTex;
    faceMat.needsUpdate = true;
    currentFaceTex.dispose();
    currentFaceTex = nextTex;

    if (nextState === 'COMPLETED') {
      ringMat.color.setHex(0xd9483b);
      ringMat.emissive.setHex(0x6b1714);
      rimMat.color.setHex(0xf6cf68);
    } else if (nextState === 'IN_PROGRESS') {
      ringMat.color.setHex(0xf5c851);
      ringMat.emissive.setHex(0x8c5a0e);
      rimMat.color.setHex(0xf9d56e);
    } else {
      ringMat.color.setHex(0x4eb8a6);
      ringMat.emissive.setHex(0x1b5c52);
      rimMat.color.setHex(0xdfb454);
    }
  };

  updateVisualState(initialState);

  return {
    stationId: station.stationId,
    stationNumber: station.stationNumber,
    root,
    coinGroup,
    ringMesh,
    hitMesh,
    baseY: groundY,
    ringMat,
    faceMat,
    rimMat,
    beamMat,
    updateVisualState,
  };
}

/**
 * Layer 09: Builds the recognizable miniature 3D FPT School Huế Campus (Starting Point).
 * Inspired directly by the official FPT School Huế architectural photos:
 * - Two white-louver modernist 4-story wings arranged around a central green courtyard
 * - Recessed cool-blue glass balconies & dark charcoal window reveals
 * - Iconic warm orange FPT Education entrance gateway & landscaped front terrace
 * - Clean `"FPT School Huế"` nameplate plaque (explicitly allowed by Phase 08 §10!)
 */
export function buildFptSchoolHueMiniature3D(
  x: number,
  z: number,
  anisotropy: number,
): StartingPointHandle {
  const root = new THREE.Group();
  root.name = 'starting_point_fpt_school_hue';
  const groundY = Math.max(0.55, sampleHueTerrainHeight(x, z));
  root.position.set(x, groundY, z);

  const whiteFacadeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f3ee,
    roughness: 0.68,
    metalness: 0.04,
  });
  const charcoalGlassMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d5e,
    roughness: 0.22,
    metalness: 0.45,
  });
  const fptOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xe96621,
    roughness: 0.45,
    metalness: 0.12,
  });
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c3,
    roughness: 0.84,
    metalness: 0.02,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0x5c9652,
    roughness: 0.88,
    metalness: 0.0,
  });
  const courtBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2e8599,
    roughness: 0.72,
    metalness: 0.05,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xe6b84c,
    metalness: 0.68,
    roughness: 0.28,
  });

  // 1. Landscaped campus terrace plinth
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.36, 7.6), plazaMat);
  terrace.position.y = 0.18;
  terrace.receiveShadow = true;
  root.add(terrace);

  // Green front lawn strip & mini sports court (from aerial FPT School Huế campus reference)
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.06, 2.1), lawnMat);
  lawn.position.set(0, 0.39, 2.4);
  root.add(lawn);

  const sportCourt = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.06, 2.0), courtBlueMat);
  sportCourt.position.set(-2.7, 0.39, -0.3);
  root.add(sportCourt);

  // 2. Helper to build a modernist FPT white-louver academic block with vertical fins & balconies
  const buildFptWing = (w: number, h: number, d: number, px: number, pz: number, rotY = 0) => {
    const wing = new THREE.Group();
    wing.position.set(px, 0.36, pz);
    wing.rotation.y = rotY;

    // Dark recessed glass core
    const core = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, h - 0.14, d - 0.18), charcoalGlassMat);
    core.position.y = h / 2;
    core.castShadow = true;
    core.receiveShadow = true;
    wing.add(core);

    // 4 horizontal crisp white slab balconies
    for (let floor = 0; floor <= 3; floor++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, d), whiteFacadeMat);
      slab.position.y = 0.1 + floor * ((h - 0.18) / 3);
      slab.castShadow = true;
      slab.receiveShadow = true;
      wing.add(slab);
    }

    // Vertical white architectural louvers along front & back facades
    const louverCount = Math.max(4, Math.floor(w * 2.1));
    for (let i = 0; i < louverCount; i++) {
      const lx = -w * 0.45 + (i / (louverCount - 1)) * (w * 0.9);
      const finFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, h - 0.1, 0.12), whiteFacadeMat);
      finFront.position.set(lx, h / 2, d / 2 - 0.02);
      wing.add(finFront);

      const finBack = finFront.clone();
      finBack.position.z = -d / 2 + 0.02;
      wing.add(finBack);
    }

    // Recessed rooftop skylight parapet
    const skylight = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 0.14, d * 0.42), charcoalGlassMat);
    skylight.position.y = h + 0.04;
    wing.add(skylight);

    root.add(wing);
  };

  // Main North & East Academic Wings (iconic U/L modernist FPT School Huế silhouette)
  buildFptWing(4.4, 2.25, 2.0, 1.35, -1.85, 0);
  buildFptWing(2.4, 2.05, 3.2, 2.75, 0.55, 0);
  buildFptWing(3.2, 1.85, 1.75, -2.2, -2.05, 0.04);

  // 3. Central circular campus courtyard plaza ring
  const plazaRing = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.22, 0.08, 24), goldAccentMat);
  plazaRing.position.set(0.15, 0.4, 0.35);
  root.add(plazaRing);

  // 4. Iconic Orange FPT Education Entrance Sign Wall facing south-west
  const gateWall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.62, 0.22), fptOrangeMat);
  gateWall.position.set(0.2, 0.68, 3.25);
  gateWall.castShadow = true;
  root.add(gateWall);

  // 5. Crisp floating `"FPT School Huế"` badge plaque (distinct starting point sign)
  const signTex = createSignCanvasTexture({
    title: 'FPT School Huế',
    subtitle: 'ĐIỂM XUẤT PHÁT',
    width: 512,
    height: 160,
    bg: '#163f38',
    bgEnd: '#0f2c27',
    titleColor: '#fff8e8',
    subtitleColor: '#f5cb6c',
    border: '#e5b856',
    accentStripColor: '#ea6a22',
    anisotropy,
  });
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.9, 1.52),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }),
  );
  signMesh.position.set(0.2, 4.45, 0.1);
  root.add(signMesh);

  // Slender golden stem linking badge down to courtyard
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.4, 10), goldAccentMat);
  flagPole.position.set(0.2, 2.1, 0.1);
  root.add(flagPole);

  // 6. Soft golden starting-point beacon ring around campus perimeter
  const beaconRing = new THREE.Mesh(
    new THREE.TorusGeometry(5.65, 0.11, 10, 48),
    new THREE.MeshStandardMaterial({
      color: 0xf4c253,
      emissive: 0x995812,
      emissiveIntensity: 0.35,
      metalness: 0.6,
      roughness: 0.3,
    }),
  );
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.y = 0.22;
  root.add(beaconRing);

  // Invisible raycast proxy box covering the campus & sign
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(10.4, 5.8, 8.4),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 2.7;
  hitMesh.userData = {
    interactionType: 'starting_point',
    id: 'fpt-school-hue',
  };
  root.add(hitMesh);

  return { root, beaconRing, hitMesh, baseY: groundY };
}

/**
 * Layer 07: Unlabeled Imperial Citadel miniature complex on the North bank of Sông Hương.
 * Multi-part composite Vietnamese heritage architecture: moat, stone ramparts,
 * corner watchtowers, Ngọ Môn-inspired triple-arch pavilion, tiered golden-tile roofs,
 * and Flag Tower (Kỳ Đài). Strictly unlabeled on the map (anti-spoiler lock!).
 */
export function buildImperialCitadelMiniature3D(cx: number, cz: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'hue_citadel_miniature_unlabeled';
  const groundY = Math.max(0.75, sampleHueTerrainHeight(cx, cz));
  group.position.set(cx, groundY, cz);

  const stoneWallMat = new THREE.MeshStandardMaterial({
    color: 0x8e8372,
    roughness: 0.86,
    metalness: 0.04,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0x8f2521,
    roughness: 0.62,
    metalness: 0.08,
  });
  const goldRoofMat = new THREE.MeshStandardMaterial({
    color: 0xd49a34,
    roughness: 0.42,
    metalness: 0.25,
  });
  const terracottaRoofMat = new THREE.MeshStandardMaterial({
    color: 0xa6462b,
    roughness: 0.58,
    metalness: 0.08,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xf1e5cc,
    roughness: 0.78,
    metalness: 0.02,
  });
  const moatWaterMat = new THREE.MeshStandardMaterial({
    color: 0x3b8f94,
    roughness: 0.24,
    metalness: 0.16,
  });

  // 1. Protective square moat apron + raised stone courtyard terrace
  const moat = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.1, 13.0), moatWaterMat);
  moat.position.y = 0.05;
  group.add(moat);

  const innerYard = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.26, 11.0), creamMat);
  innerYard.position.y = 0.16;
  innerYard.receiveShadow = true;
  group.add(innerYard);

  // 2. Four citadel stone rampart walls with recessed battlements
  const wallH = 0.85;
  const wallThick = 0.62;
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(13.4, wallH, wallThick), stoneWallMat);
  northWall.position.set(0, 0.26 + wallH / 2, -5.2);
  northWall.castShadow = true;
  group.add(northWall);

  const westWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, 10.6), stoneWallMat);
  westWall.position.set(-6.4, 0.26 + wallH / 2, 0);
  westWall.castShadow = true;
  group.add(westWall);

  const eastWall = westWall.clone();
  eastWall.position.x = 6.4;
  group.add(eastWall);

  // South wall split around ceremonial gate
  const southLeft = new THREE.Mesh(new THREE.BoxGeometry(4.4, wallH, wallThick), stoneWallMat);
  southLeft.position.set(-4.5, 0.26 + wallH / 2, 5.2);
  group.add(southLeft);
  const southRight = southLeft.clone();
  southRight.position.x = 4.5;
  group.add(southRight);

  // 3. Helper: Multi-tier Vietnamese Pavilion with double sweeping roofs
  const addVietnamesePavilion = (
    px: number,
    pz: number,
    w: number,
    d: number,
    h: number,
    roofMat: THREE.Material,
  ) => {
    const pav = new THREE.Group();
    pav.position.set(px, 0.26, pz);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.34, d + 0.45), stoneWallMat);
    plinth.position.y = 0.17;
    pav.add(plinth);

    const hall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), crimsonMat);
    hall.position.y = 0.34 + h / 2;
    hall.castShadow = true;
    pav.add(hall);

    // Lower hipped roof tier
    const lowerRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.max(w, d) * 0.48, Math.max(w, d) * 0.78, 0.56, 4),
      roofMat,
    );
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    lowerRoof.position.y = 0.34 + h + 0.26;
    lowerRoof.castShadow = true;
    pav.add(lowerRoof);

    // Upper clerestory & secondary sweeping roof tier
    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.42, d * 0.62), creamMat);
    upperBody.position.y = 0.34 + h + 0.62;
    pav.add(upperBody);

    const upperRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, Math.max(w, d) * 0.52, 0.58, 4),
      roofMat,
    );
    upperRoof.rotation.y = Math.PI / 4;
    upperRoof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    upperRoof.position.y = 0.34 + h + 1.02;
    upperRoof.castShadow = true;
    pav.add(upperRoof);

    group.add(pav);
  };

  // Southern ceremonial U-shaped Gate Pavilion (Ngọ Môn-inspired silhouette)
  const gateBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.05, 1.8), stoneWallMat);
  gateBase.position.set(0, 0.26 + 0.525, 5.05);
  gateBase.castShadow = true;
  group.add(gateBase);

  const gateUpper = new THREE.Group();
  gateUpper.position.set(0, 1.05, 0);
  addVietnamesePavilion(0, 5.05, 3.6, 1.25, 0.85, goldRoofMat);
  // Wing arms flanking the main gate
  addVietnamesePavilion(-2.2, 5.55, 1.15, 1.25, 0.68, terracottaRoofMat);
  addVietnamesePavilion(2.2, 5.55, 1.15, 1.25, 0.68, terracottaRoofMat);
  group.add(gateUpper);

  // Central Audience Palace inside the walled enclosure
  addVietnamesePavilion(0, 0.2, 4.4, 2.6, 1.05, goldRoofMat);
  // Flanking symmetrical courtyard halls
  addVietnamesePavilion(-3.9, -1.8, 2.2, 1.5, 0.78, terracottaRoofMat);
  addVietnamesePavilion(3.9, -1.8, 2.2, 1.5, 0.78, terracottaRoofMat);
  addVietnamesePavilion(0, -3.3, 3.2, 1.65, 0.85, goldRoofMat);

  // 4. Stepped Flag Tower (Kỳ Đài-inspired monument south of the moat)
  const flagTower = new THREE.Group();
  flagTower.position.set(0, 0, 7.6);
  const tier1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 2.6), stoneWallMat);
  tier1.position.y = 0.275;
  flagTower.add(tier1);
  const tier2 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.5, 1.85), stoneWallMat);
  tier2.position.y = 0.78;
  flagTower.add(tier2);
  const tier3 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 1.15), stoneWallMat);
  tier3.position.y = 1.25;
  flagTower.add(tier3);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.08, 3.1, 10),
    new THREE.MeshStandardMaterial({ color: 0xddd4c2, roughness: 0.45, metalness: 0.3 }),
  );
  pole.position.y = 2.95;
  flagTower.add(pole);
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.66, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xc22b23, roughness: 0.65 }),
  );
  banner.position.set(0.55, 4.15, 0);
  flagTower.add(banner);
  group.add(flagTower);

  return group;
}

/**
 * Layer 07: Unlabeled 7-tier octagonal riverside pagoda (upstream North bluff silhouette).
 */
export function buildRiversidePagodaMiniature3D(x: number, z: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'hue_riverside_pagoda_unlabeled';
  const groundY = Math.max(0.65, sampleHueTerrainHeight(x, z));
  group.position.set(x, groundY, z);

  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xa4543d,
    roughness: 0.78,
    metalness: 0.04,
  });
  const eavesMat = new THREE.MeshStandardMaterial({
    color: 0x5c4738,
    roughness: 0.62,
    metalness: 0.08,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xd9cdb8,
    roughness: 0.85,
  });
  const spireMat = new THREE.MeshStandardMaterial({
    color: 0xe3b852,
    metalness: 0.72,
    roughness: 0.25,
  });

  // Stone terrace
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 0.45, 8), baseMat);
  plinth.position.y = 0.22;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 7 tapering octagonal tiers
  let curY = 0.45;
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const rad = 1.05 * (1 - t * 0.56);
    const tierH = 0.44 * (1 - t * 0.26);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.94, rad, tierH, 8), brickMat);
    body.position.y = curY + tierH / 2;
    body.castShadow = true;
    group.add(body);

    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.82, rad * 1.32, 0.16, 8),
      eavesMat,
    );
    roof.position.y = curY + tierH + 0.06;
    group.add(roof);

    curY += tierH + 0.08;
  }

  // Golden lotus finial spire
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 8), spireMat);
  spire.position.y = curY + 0.36;
  group.add(spire);

  return group;
}

/**
 * Layer 04: Authentic multi-span silver-steel arch bridge spanning Sông Hương
 * (inspired by Cầu Trường Tiền — grounded stone piers + 6 rhythmic parabolic arch spans).
 */
export function buildPerfumeRiverBridge3D(bridgeX: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'perfume_river_arch_bridge';

  const centerZ = samplePerfumeRiverCenterZ(bridgeX);
  const halfW = samplePerfumeRiverHalfWidth(bridgeX);
  const spanLength = halfW * 2 + 5.2;
  const startZ = centerZ - spanLength / 2;
  const deckY = 1.35;

  const pierMat = new THREE.MeshStandardMaterial({
    color: 0x9c9282,
    roughness: 0.82,
    metalness: 0.05,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x6f7378,
    roughness: 0.75,
    metalness: 0.08,
  });
  const archSteelMat = new THREE.MeshStandardMaterial({
    color: 0xd9e0e5,
    roughness: 0.34,
    metalness: 0.65,
  });

  // Main bridge roadway deck + warm cream walkways & stone approach abutments
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, spanLength), deckMat);
  deck.position.set(bridgeX, deckY, centerZ);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xded5c2,
    roughness: 0.72,
    metalness: 0.06,
  });
  for (const sideX of [-0.82, 0.82]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, spanLength), curbMat);
    curb.position.set(bridgeX + sideX, deckY + 0.08, centerZ);
    group.add(curb);
  }
  const centerLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.02, spanLength - 1.2),
    new THREE.MeshBasicMaterial({ color: 0xede6d1 }),
  );
  centerLine.position.set(bridgeX, deckY + 0.13, centerZ);
  group.add(centerLine);

  // 6 iconic rhythmic parabolic arch spans + grounded river piers + warm lamp caps
  const numSpans = 6;
  const singleSpan = spanLength / numSpans;
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xf4d378,
    emissive: 0x8f6618,
    emissiveIntensity: 0.3,
    roughness: 0.35,
  });

  for (let i = 0; i <= numSpans; i++) {
    const pz = startZ + i * singleSpan;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.7, 0.48), pierMat);
    pier.position.set(bridgeX, deckY - 1.3, pz);
    group.add(pier);

    if (i > 0 && i < numSpans) {
      for (const sideX of [-0.82, 0.82]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), lampMat);
        lamp.position.set(bridgeX + sideX, deckY + 0.42, pz);
        group.add(lamp);
      }
    }
  }

  for (let i = 0; i < numSpans; i++) {
    const z0 = startZ + i * singleSpan;
    const zMid = z0 + singleSpan * 0.5;
    const z1 = z0 + singleSpan;

    for (const sideX of [-0.74, 0.74]) {
      const archCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(bridgeX + sideX, deckY + 0.08, z0),
        new THREE.Vector3(bridgeX + sideX, deckY + 1.85, zMid),
        new THREE.Vector3(bridgeX + sideX, deckY + 0.08, z1),
      );
      const archTube = new THREE.Mesh(
        new THREE.TubeGeometry(archCurve, 14, 0.075, 6, false),
        archSteelMat,
      );
      archTube.castShadow = true;
      group.add(archTube);

      // Vertical truss struts inside arch
      for (const t of [0.25, 0.5, 0.75]) {
        const pt = archCurve.getPoint(t);
        const strutH = pt.y - deckY;
        const strut = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, strutH, 6),
          archSteelMat,
        );
        strut.position.set(pt.x, deckY + strutH / 2, pt.z);
        group.add(strut);
      }
    }
  }

  return group;
}

/**
 * Layer 06: Builds organic low-rise Hue urban & garden houses (warm ivory walls + terracotta sloped roofs)
 * arranged naturally along the central North & South banks — avoiding river, Citadel, and FPT School footprints.
 */
export function buildHueUrbanDistrict3D(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'hue_urban_architecture_miniature';

  const wallColors = [0xf2e6cf, 0xe8d9bc, 0xf6eedf, 0xe3cfac];
  const roofColors = [0xa8472d, 0x923823, 0xb85838, 0x7c4328];

  const wallMats = wallColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0.02 }),
  );
  const roofMats = roofColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0.06 }),
  );
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.76 });

  // Deterministic curated clusters (central South bank town, riverside village, East bank neighborhoods)
  const houseSpecs: Array<[number, number, number, number, number, number]> = [
    // [x, z, w, h, d, rotY]
    [-2.5, 6.2, 1.5, 0.9, 1.1, 0.12],
    [-0.2, 7.6, 1.7, 1.1, 1.2, -0.06],
    [2.1, 8.9, 1.4, 0.95, 1.0, 0.18],
    [6.6, 5.1, 1.65, 1.05, 1.15, -0.14],
    [8.8, 6.5, 1.85, 1.2, 1.25, 0.08],
    [10.9, 4.9, 1.55, 0.95, 1.1, -0.1],
    [12.4, 7.4, 1.45, 0.9, 1.05, 0.22],
    [7.2, 9.6, 1.6, 1.0, 1.2, -0.05],
    [4.6, 11.4, 1.5, 0.92, 1.08, 0.14],
    [-5.8, 8.2, 1.55, 0.96, 1.12, -0.2],
    [-8.6, 9.8, 1.4, 0.85, 1.05, 0.1],
    [-14.2, 6.8, 1.35, 0.82, 0.98, 0.28],
    // North bank neighborhoods flanking the Citadel
    [5.8, -11.4, 1.65, 1.0, 1.15, 0.06],
    [8.4, -10.2, 1.5, 0.92, 1.1, -0.15],
    [10.8, -12.6, 1.75, 1.05, 1.2, 0.1],
    [13.4, -11.2, 1.5, 0.9, 1.05, -0.08],
    [-16.8, -10.5, 1.5, 0.9, 1.1, 0.2],
    [-18.6, -7.8, 1.4, 0.85, 1.02, -0.18],
    // Eastern suburban / garden village houses
    [21.5, 1.6, 1.45, 0.88, 1.05, 0.12],
    [24.4, 3.8, 1.5, 0.92, 1.08, -0.14],
    [26.8, 1.4, 1.35, 0.82, 0.96, 0.08],
    [23.2, -13.4, 1.45, 0.85, 1.02, -0.22],
    [26.5, -11.8, 1.4, 0.84, 1.0, 0.16],
    // Peaceful hillside garden pavilions (SW hills)
    [-21.5, 13.8, 1.5, 0.88, 1.15, 0.34],
    [-18.4, 16.5, 1.35, 0.82, 1.05, -0.26],
    [-33.5, 14.2, 1.45, 0.86, 1.1, 0.2],
  ];

  houseSpecs.forEach(([x, z, w, h, d, rotY], idx) => {
    const y = sampleHueTerrainHeight(x, z);
    if (y < 0.38) return; // Never place houses in water

    const house = new THREE.Group();
    house.position.set(x, y, z);
    house.rotation.y = rotY;

    // Stone foundation plinth so sloped terrain never exposes bottom gaps
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.45, d + 0.14), trimMat);
    base.position.y = 0.05;
    house.add(base);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      wallMats[idx % wallMats.length],
    );
    body.position.y = 0.22 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    // Traditional hipped terracotta roof with overhanging eaves
    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, Math.max(w, d) * 0.8, 0.56, 4),
      roofMats[idx % roofMats.length],
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    roof.position.y = 0.22 + h + 0.26;
    roof.castShadow = true;
    house.add(roof);

    // Wooden verandah porch strip
    const porch = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.1, 0.26), trimMat);
    porch.position.set(0, 0.26 + h * 0.55, d / 2 + 0.12);
    house.add(porch);

    group.add(house);
  });

  return group;
}

/**
 * Layer 08: Builds a miniature traditional Huế wooden dragon boat (Thuyền Rồng)
 * for gentle animated cruising along the Perfume River.
 */
export function buildDragonBoatMiniature3D(): THREE.Group {
  const boat = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4c28, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9b2a22, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe3b64e,
    metalness: 0.65,
    roughness: 0.3,
  });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.72 });

  // Curved slender hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.26, 0.62), woodMat);
  hull.position.y = 0.12;
  boat.add(hull);

  // Sculpted bow & stern tips
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.68, 6), goldMat);
  bow.rotation.z = -Math.PI / 2;
  bow.position.set(1.32, 0.22, 0);
  boat.add(bow);

  const stern = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 6), woodMat);
  stern.rotation.z = Math.PI / 2;
  stern.position.set(-1.26, 0.18, 0);
  boat.add(stern);

  // Cabin & curved royal canopy
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.54), creamMat);
  cabin.position.y = 0.38;
  boat.add(cabin);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.66), roofMat);
  canopy.position.y = 0.58;
  boat.add(canopy);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 0.14), goldMat);
  ridge.position.y = 0.67;
  boat.add(ridge);

  return boat;
}
