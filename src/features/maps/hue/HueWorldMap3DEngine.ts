import * as THREE from 'three';
import {
  addBalancedDaylightRig,
  createSunlitSkyDome,
  createThreeRuntime,
  scheduleNextFrame,
  type ThreeRuntimeContext,
} from '../../../engine/three/threeRuntime';
import {
  clampHueMapCameraState,
  computeHueCameraWorldPosition,
  DEFAULT_HUE_CAMERA_OVERVIEW,
  HUE_MAP_QUALITY_PROFILES,
  HUE_WORLD_BOUNDS,
  sampleCoastalLagoonFactor,
  sampleHueTerrainHeight,
  samplePerfumeRiverCenterZ,
  samplePerfumeRiverDistance,
  samplePerfumeRiverHalfWidth,
  type HueMapCameraState,
  type HueMapQualityTier,
} from './HueMapTerrainMath';
import {
  HERITAGE_STATION_REGISTRY,
  HUE_STARTING_POINT_3D,
  type StationVisualState,
} from './HeritageStationRegistry';
import {
  buildDragonBoatMiniature3D,
  buildFptSchoolHueMiniature3D,
  buildHueUrbanDistrict3D,
  buildImperialCitadelMiniature3D,
  buildPerfumeRiverBridge3D,
  buildRiversidePagodaMiniature3D,
  buildStationMedallionMarker3D,
  type StartingPointHandle,
  type StationMedallionHandle,
} from './HueWorldArchitecture3D';

export type HueMapCinematicPhase =
  | 'IDLE'
  | 'HUE_REVEAL'
  | 'STARTING_POINT'
  | 'EXPLORATION_OVERVIEW';

export interface HueWorldMapEngineCallbacks {
  onSelectStation: (stationId: string) => void;
  onSelectStartingPoint: () => void;
  onHoverChange?: (hoveredId: string | null) => void;
  onCinematicPhaseChange?: (phase: HueMapCinematicPhase) => void;
  onCinematicComplete?: () => void;
  onCameraSettled?: (state: HueMapCameraState) => void;
}

export interface HueWorldMapEngineOptions {
  container: HTMLElement;
  initialQuality: HueMapQualityTier;
  initialReducedMotion: boolean;
  initialStationStates: Record<string, StationVisualState>;
  initialCamera?: HueMapCameraState | null;
  playIntroCinematic: boolean;
  callbacks: HueWorldMapEngineCallbacks;
}

export interface HueWorldMapEngineController {
  focusOnStation: (stationId: string, instant?: boolean) => void;
  focusOnStartingPoint: (instant?: boolean) => void;
  resetOverview: (instant?: boolean) => void;
  zoomBy: (deltaDistance: number) => void;
  tiltBy: (deltaPolar: number) => void;
  orbitBy: (deltaAzimuth: number) => void;
  setSelectedId: (selectedId: string | null) => void;
  updateStationStates: (states: Record<string, StationVisualState>) => void;
  setQualityTier: (tier: HueMapQualityTier) => void;
  setReducedMotion: (reduced: boolean) => void;
  skipCinematic: () => void;
  getCameraState: () => HueMapCameraState;
  getDiagnostics: () => {
    isSoftwareGl: boolean;
    quality: HueMapQualityTier;
    cinematicPhase: HueMapCinematicPhase;
    selectedId: string | null;
    stationCount: number;
    camera: HueMapCameraState;
  };
  renderNow: () => void;
  dispose: () => void;
}

// Reusable scratch math objects (zero GC allocations inside render loop)
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _lookTarget = new THREE.Vector3();

/**
 * Generates a seamless, painterly organic grass & highland micro-grain texture
 * (strictly zero periodic stripes or dot chains).
 */
function createTerrainMicroTexture(anisotropy: number): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f2f3ee';
  ctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random PRNG (Mulberry32) so splotches have zero geometric periodicity
  let seed = 0x51a7c3d9;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Soft wrapped multi-scale watercolor meadow mottling
  const drawWrappedBlob = (x: number, y: number, r: number, color: string) => {
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = x + ox;
        const py = y + oy;
        if (px + r < 0 || px - r > size || py + r < 0 || py - r > size) continue;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(242,243,238,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 34;
    const warm = rand() > 0.5;
    drawWrappedBlob(x, y, r, warm ? 'rgba(255,250,234,0.18)' : 'rgba(196,214,186,0.16)');
  }

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 11;
    const light = rand() > 0.45;
    drawWrappedBlob(x, y, r, light ? 'rgba(255,255,248,0.11)' : 'rgba(130,152,118,0.09)');
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 7);
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Generates a calm Jade-Teal Perfume River gentle ripple canvas texture (no ocean waves).
 */
function createCalmWaterTexture(anisotropy: number): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture({ width: 4, height: 4 } as unknown as HTMLCanvasElement);
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#3a9196');
  grad.addColorStop(0.5, '#47a3a6');
  grad.addColorStop(1, '#36878e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Delicate calm water shimmer streaks
  ctx.strokeStyle = 'rgba(222, 248, 250, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 36; i++) {
    const y = (i / 36) * size + 4;
    const startX = ((i * 53) % size) - 20;
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.bezierCurveTo(startX + 24, y - 2, startX + 48, y + 2, startX + 74, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 8);
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Builds Layer 02: Continuous sculpted 3D Huế Terrain Mesh with vertex-colored elevation zones
 * (riverbank sand -> lush central plains -> mossy pine foothills -> sunlit western ridges).
 */
function buildHueTerrainMesh(
  segX: number,
  segZ: number,
  terrainTex: THREE.CanvasTexture,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'layer_02_hue_terrain';

  const terrainWidth = HUE_WORLD_BOUNDS.width + 58;
  const terrainDepth = HUE_WORLD_BOUNDS.depth + 52;
  const geo = new THREE.PlaneGeometry(
    terrainWidth,
    terrainDepth,
    segX + 18,
    segZ + 16,
  );
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cBed = new THREE.Color(0x2a696e);
  const cSand = new THREE.Color(0xdccba3);
  const cPlain = new THREE.Color(0x78a862);
  const cMoss = new THREE.Color(0x528252);
  const cRidge = new THREE.Color(0x3f6e4b);
  const cUrban = new THREE.Color(0xa3b47f);

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const vy = sampleHueTerrainHeight(vx, vz);
    pos.setY(i, vy);

    const riverDist = samplePerfumeRiverDistance(vx, vz);
    const coast = sampleCoastalLagoonFactor(vx, vz);

    if (vy < -0.15) {
      _color.copy(cBed);
    } else if (vy < 0.36 || (riverDist < 1.35 && vy < 0.52) || coast > 0.35) {
      _color.copy(cSand).lerp(cPlain, Math.max(0, Math.min(1, (vy + 0.1) / 0.6)));
    } else if (vy < 2.2) {
      // Gentle transition between central plain and subtle warm-green urban meadows
      const urbanFactor = Math.exp(-Math.pow((vx - 2) / 18, 2) - Math.pow((vz + 2) / 14, 2));
      _color.copy(cPlain).lerp(cUrban, urbanFactor * 0.42);
    } else if (vy < 6.0) {
      const t = (vy - 2.2) / 3.8;
      _color.copy(cPlain).lerp(cMoss, t);
    } else {
      const t = Math.min(1, (vy - 6.0) / 7.5);
      _color.copy(cMoss).lerp(cRidge, t);
    }

    colors[i * 3] = _color.r;
    colors[i * 3 + 1] = _color.g;
    colors[i * 3 + 2] = _color.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: terrainTex,
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.01,
  });

  const terrainMesh = new THREE.Mesh(geo, mat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Extended distant horizon valley/sea skirt blending softly into morning haze
  const skirt = new THREE.Mesh(
    new THREE.RingGeometry(82, 230, 56),
    new THREE.MeshStandardMaterial({
      color: 0x8bb899,
      roughness: 0.96,
      metalness: 0,
    }),
  );
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.y = -0.35;
  group.add(skirt);

  return group;
}

/**
 * Builds Layer 04: Curved riverside promenades along North & South banks of central Huế
 * (no artificial straight routes connecting all 8 stations!).
 */
function buildRiversidePromenades3D(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'layer_04_riverside_promenades';

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xc9bfa8,
    roughness: 0.86,
    metalness: 0.02,
  });

  const buildEmbankmentPath = (sideSign: 1 | -1, minX: number, maxX: number) => {
    const pts: THREE.Vector3[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const x = minX + (i / steps) * (maxX - minX);
      const centerZ = samplePerfumeRiverCenterZ(x);
      const halfW = samplePerfumeRiverHalfWidth(x);
      const z = centerZ + sideSign * (halfW + 1.9);
      const y = Math.max(0.42, sampleHueTerrainHeight(x, z)) + 0.08;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 52, 0.36, 6, false), roadMat);
    tube.scale.y = 0.25;
    tube.receiveShadow = true;
    group.add(tube);
  };

  buildEmbankmentPath(1, -22, 24); // South bank Lê Lợi-inspired promenade
  buildEmbankmentPath(-1, -24, 18); // North bank Trần Hưng Đạo-inspired promenade

  // Multi-span arch bridge spanning Sông Hương near downtown Huế
  group.add(buildPerfumeRiverBridge3D(2.8));

  return group;
}

/**
 * Builds Layer 05: Multi-part InstancedMesh Pine & Broadleaf Trees (ZERO bare green spheres!).
 * Uses deterministic placement avoiding river channel, Citadel courtyard, FPT School campus, and station pads.
 */
function buildHueVegetationInstanced(maxTrees: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'layer_05_hue_vegetation';

  const treeSpots: Array<{ x: number; y: number; z: number; scale: number; isPine: boolean; seed: number }> = [];

  // Deterministic Fibonacci-like scatter across Hue terrain
  const totalCandidates = maxTrees * 3;
  for (let i = 0; i < totalCandidates && treeSpots.length < maxTrees; i++) {
    const u = ((i * 0.61803398875) % 1) * 2 - 1;
    const v = (((i * 0.38196601125 + 0.17) * 1.37) % 1) * 2 - 1;
    const x = u * 54;
    const z = v * 39;

    const y = sampleHueTerrainHeight(x, z);
    if (y < 0.48) continue; // Keep out of river & lagoon
    if (samplePerfumeRiverDistance(x, z) < 2.2) continue;

    // Keep Citadel interior clear
    if (Math.abs(x + 6) < 8.8 && Math.abs(z + 11.5) < 7.8) continue;
    // Keep FPT School Huế campus terrace clear
    if (Math.abs(x - HUE_STARTING_POINT_3D.mapPosition.x) < 6.4 && Math.abs(z - HUE_STARTING_POINT_3D.mapPosition.z) < 5.6) {
      continue;
    }
    // Keep station medallion anchor pads breathing cleanly
    let nearStation = false;
    for (const s of HERITAGE_STATION_REGISTRY) {
      const dx = x - s.mapPosition.x;
      const dz = z - s.mapPosition.z;
      if (dx * dx + dz * dz < 8.2) {
        nearStation = true;
        break;
      }
    }
    if (nearStation) continue;

    // Pines prefer western & southern hills (y > 2.0); tropical trees populate riverbanks & plains
    const isPine = y > 2.0 || (x < -14 && z > 8);
    const scale = 0.72 + ((i * 29) % 100) / 210; // ~0.72..1.19
    treeSpots.push({ x, y, z, scale, isPine, seed: i });
  }

  const pines = treeSpots.filter((t) => t.isPine);
  const broadleafs = treeSpots.filter((t) => !t.isPine);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b31, roughness: 0.88 });
  const pineLowMat = new THREE.MeshStandardMaterial({ color: 0x3f6e47, roughness: 0.82 });
  const pineHighMat = new THREE.MeshStandardMaterial({ color: 0x4f8452, roughness: 0.78 });
  const leafMainMat = new THREE.MeshStandardMaterial({ color: 0x548b4b, roughness: 0.82 });
  const leafTopMat = new THREE.MeshStandardMaterial({ color: 0x6ba259, roughness: 0.78 });

  // Multi-tier Pine InstancedMeshes (trunk + 3 stacked tapered bough cones)
  if (pines.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.08, 0.16, 0.9, 6);
    trunkGeo.translate(0, 0.45, 0);
    const bough1Geo = new THREE.ConeGeometry(0.66, 1.05, 7);
    bough1Geo.translate(0, 1.1, 0);
    const bough2Geo = new THREE.ConeGeometry(0.5, 0.95, 7);
    bough2Geo.translate(0, 1.65, 0);
    const bough3Geo = new THREE.ConeGeometry(0.32, 0.75, 7);
    bough3Geo.translate(0, 2.15, 0);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pines.length);
    const b1 = new THREE.InstancedMesh(bough1Geo, pineLowMat, pines.length);
    const b2 = new THREE.InstancedMesh(bough2Geo, pineHighMat, pines.length);
    const b3 = new THREE.InstancedMesh(bough3Geo, pineHighMat, pines.length);

    pines.forEach((p, idx) => {
      _dummy.position.set(p.x, p.y - 0.06, p.z);
      _dummy.rotation.set(0, (p.seed * 1.7) % (Math.PI * 2), 0);
      _dummy.scale.setScalar(p.scale);
      _dummy.updateMatrix();
      trunks.setMatrixAt(idx, _dummy.matrix);
      b1.setMatrixAt(idx, _dummy.matrix);
      b2.setMatrixAt(idx, _dummy.matrix);
      b3.setMatrixAt(idx, _dummy.matrix);

      const tint = 0.88 + ((p.seed * 17) % 24) / 100;
      _color.setRGB(0.26 * tint, 0.48 * tint, 0.3 * tint);
      b1.setColorAt(idx, _color);
      _color.setRGB(0.33 * tint, 0.57 * tint, 0.35 * tint);
      b2.setColorAt(idx, _color);
      b3.setColorAt(idx, _color);
    });

    [trunks, b1, b2, b3].forEach((im) => {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      im.castShadow = true;
      group.add(im);
    });
  }

  // Multi-lobe Broadleaf Tropical Tree InstancedMeshes (trunk + asymmetric 3-lobe dodecahedron canopy)
  if (broadleafs.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.09, 0.18, 0.95, 6);
    trunkGeo.translate(0, 0.45, 0);
    const lobeAGeo = new THREE.DodecahedronGeometry(0.62, 1);
    lobeAGeo.scale(1.15, 0.78, 1.05);
    lobeAGeo.translate(-0.14, 1.18, 0.08);
    const lobeBGeo = new THREE.DodecahedronGeometry(0.52, 1);
    lobeBGeo.scale(1.0, 0.82, 1.12);
    lobeBGeo.translate(0.28, 1.05, -0.14);
    const lobeCGeo = new THREE.DodecahedronGeometry(0.46, 1);
    lobeCGeo.scale(1.05, 0.86, 0.96);
    lobeCGeo.translate(0.04, 1.54, -0.02);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, broadleafs.length);
    const lA = new THREE.InstancedMesh(lobeAGeo, leafMainMat, broadleafs.length);
    const lB = new THREE.InstancedMesh(lobeBGeo, leafMainMat, broadleafs.length);
    const lC = new THREE.InstancedMesh(lobeCGeo, leafTopMat, broadleafs.length);

    broadleafs.forEach((b, idx) => {
      _dummy.position.set(b.x, b.y - 0.05, b.z);
      _dummy.rotation.set(0, (b.seed * 2.3) % (Math.PI * 2), 0);
      _dummy.scale.setScalar(b.scale);
      _dummy.updateMatrix();
      trunks.setMatrixAt(idx, _dummy.matrix);
      lA.setMatrixAt(idx, _dummy.matrix);
      lB.setMatrixAt(idx, _dummy.matrix);
      lC.setMatrixAt(idx, _dummy.matrix);

      const warm = 0.86 + ((b.seed * 31) % 28) / 100;
      _color.setRGB(0.35 * warm, 0.59 * warm, 0.31 * warm);
      lA.setColorAt(idx, _color);
      lB.setColorAt(idx, _color);
      _color.setRGB(0.44 * warm, 0.68 * warm, 0.36 * warm);
      lC.setColorAt(idx, _color);
    });

    [trunks, lA, lB, lC].forEach((im) => {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      im.castShadow = true;
      group.add(im);
    });
  }

  return group;
}

/**
 * Builds Layer 08 volumetric 3D drifting cloud clusters (soft cream-white multi-puff clouds).
 */
function buildCloudCluster3D(): THREE.Group {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfffcf6,
    roughness: 0.96,
    metalness: 0,
    transparent: true,
    opacity: 0.82,
  });
  const puffs: Array<[number, number, number, number]> = [
    [0, 0, 0, 1.8],
    [1.65, -0.18, 0.25, 1.35],
    [-1.55, -0.22, -0.15, 1.4],
    [0.55, 0.38, -0.35, 1.25],
    [-0.55, 0.25, 0.45, 1.15],
  ];
  for (const [x, y, z, r] of puffs) {
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    p.position.set(x, y, z);
    p.scale.set(1.25, 0.56, 0.95);
    cloud.add(p);
  }
  return cloud;
}

/**
 * Builds distant soaring bird pair silhouettes for Layer 08 ambient Hue sky life.
 */
function buildSoaringBird3D(): THREE.Group {
  const bird = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x455a66, side: THREE.DoubleSide });
  const wingGeo = new THREE.BoxGeometry(0.55, 0.03, 0.16);

  const leftWing = new THREE.Mesh(wingGeo, mat);
  leftWing.position.x = -0.26;
  leftWing.rotation.z = 0.22;
  bird.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, mat);
  rightWing.position.x = 0.26;
  rightWing.rotation.z = -0.22;
  bird.add(rightWing);

  bird.userData = { leftWing, rightWing };
  return bird;
}

/**
 * Creates the full Phase 08 Real 3D Huế Miniature World Map engine.
 * Mounts once in an isolated DOM container; React HUD state never tears down the canvas.
 */
export function createHueWorldMap3DEngine(
  options: HueWorldMapEngineOptions,
): HueWorldMapEngineController {
  let currentQuality: HueMapQualityTier = options.initialQuality;
  let reducedMotion = options.initialReducedMotion;
  let selectedId: string | null = null;
  let hoveredId: string | null = null;
  let disposed = false;

  const runtime: ThreeRuntimeContext = createThreeRuntime({
    container: options.container,
    background: 0xd5ecfa,
    fogColor: 0xd5ecfa,
    fogNear: 96,
    fogFar: 215,
    exposure: 0.96,
    shadows: HUE_MAP_QUALITY_PROFILES[currentQuality].enableShadows,
  });

  const { renderer, scene } = runtime;
  scene.environmentIntensity = 0.42;

  const width = Math.max(options.container.clientWidth || 1280, 1);
  const height = Math.max(options.container.clientHeight || 720, 1);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 380);

  // Layer 01: Sunlit Morning Hue Sky Dome & Warm/Cool Balanced Daylight Rig
  const skyDome = createSunlitSkyDome(215);
  scene.add(skyDome);

  const lightRig = addBalancedDaylightRig(scene, {
    sunPosition: [44, 54, 32],
    shadowBounds: 64,
    sunIntensity: 1.72,
    hemiIntensity: 1.05,
    castShadow: HUE_MAP_QUALITY_PROFILES[currentQuality].enableShadows && !runtime.isSoftwareGl,
    shadowMapSize: 2048,
  });

  // Layer 02: Continuous Sculpted 3D Huế Terrain
  const terrainTex = createTerrainMicroTexture(runtime.maxAnisotropy);
  const terrainGroup = buildHueTerrainMesh(
    HUE_MAP_QUALITY_PROFILES[currentQuality].terrainSegmentsX,
    HUE_MAP_QUALITY_PROFILES[currentQuality].terrainSegmentsZ,
    terrainTex,
  );
  scene.add(terrainGroup);

  // Layer 03: Calm Reflective Jade-Teal Perfume River & Tam Giang Lagoon Water Plane
  const waterTex = createCalmWaterTexture(runtime.maxAnisotropy);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: waterTex,
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
    transparent: true,
    opacity: 0.92,
  });
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(HUE_WORLD_BOUNDS.width + 66, HUE_WORLD_BOUNDS.depth + 60, 1, 1),
    waterMat,
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = HUE_WORLD_BOUNDS.waterLevelY;
  waterMesh.receiveShadow = true;
  waterMesh.name = 'layer_03_perfume_river_water';
  scene.add(waterMesh);

  // Layer 04: Riverside Promenades & Multi-Arch Bridge
  const roadsAndBridge = buildRiversidePromenades3D();
  scene.add(roadsAndBridge);

  // Layer 05: Multi-Part Instanced Pine & Broadleaf Trees (rebuilt smoothly on quality tier change)
  let vegetationGroup = buildHueVegetationInstanced(HUE_MAP_QUALITY_PROFILES[currentQuality].treeCount);
  scene.add(vegetationGroup);

  // Layer 06 & 07: Unlabeled Imperial Citadel, 7-tier Riverside Pagoda, & Hue Urban Terracotta Districts
  const citadelGroup = buildImperialCitadelMiniature3D(-6.0, -11.5);
  scene.add(citadelGroup);

  const pagodaGroup = buildRiversidePagodaMiniature3D(-24.2, -1.8);
  scene.add(pagodaGroup);

  const urbanDistrict = buildHueUrbanDistrict3D();
  scene.add(urbanDistrict);

  // Layer 08: Drifting Volumetric Clouds along outer scenic mountain/lagoon horizons (never blocking Citadel/stations!)
  const clouds: Array<{ mesh: THREE.Group; speed: number; baseY: number }> = [];
  const cloudGroup = new THREE.Group();
  cloudGroup.name = 'layer_08_clouds';
  const scenicCloudSlots: Array<[number, number, number, number]> = [
    [-54, 23, -36, 0.92],
    [-26, 24, -40, 0.85],
    [8, 25, -42, 0.88],
    [38, 23, -36, 0.95],
    [56, 22, -12, 0.82],
    [58, 23, 18, 0.86],
    [-58, 24, -4, 0.9],
    [-54, 24, 34, 0.84],
  ];
  for (let i = 0; i < scenicCloudSlots.length; i++) {
    const [cx, cy, cz, sc] = scenicCloudSlots[i];
    const c = buildCloudCluster3D();
    c.position.set(cx, cy, cz);
    c.scale.setScalar(sc);
    cloudGroup.add(c);
    clouds.push({ mesh: c, speed: 0.36 + (i % 3) * 0.12, baseY: cy });
  }
  scene.add(cloudGroup);

  const boats: Array<{ mesh: THREE.Group; progressX: number; speed: number; dir: 1 | -1 }> = [];
  const boatGroup = new THREE.Group();
  boatGroup.name = 'layer_08_dragon_boats';
  const boatConfigs: Array<{ startX: number; speed: number; dir: 1 | -1 }> = [
    { startX: -14, speed: 0.85, dir: 1 },
    { startX: 14, speed: 0.72, dir: -1 },
    { startX: -32, speed: 0.65, dir: 1 },
  ];
  for (const cfg of boatConfigs) {
    const b = buildDragonBoatMiniature3D();
    boatGroup.add(b);
    boats.push({ mesh: b, progressX: cfg.startX, speed: cfg.speed, dir: cfg.dir });
  }
  scene.add(boatGroup);

  const birds: Array<{ mesh: THREE.Group; centerX: number; centerZ: number; radius: number; phase: number; alt: number }> = [];
  const birdGroup = new THREE.Group();
  birdGroup.name = 'layer_08_birds';
  for (let i = 0; i < 7; i++) {
    const bird = buildSoaringBird3D();
    birdGroup.add(bird);
    birds.push({
      mesh: bird,
      centerX: -18 + i * 7.5,
      centerZ: -12 + ((i * 11) % 26),
      radius: 5.5 + (i % 3) * 2.4,
      phase: i * 0.9,
      alt: 13.5 + (i % 3) * 1.8,
    });
  }
  scene.add(birdGroup);

  // Layer 09: FPT School Huế Starting Point Miniature 3D Campus
  const startingPointHandle: StartingPointHandle = buildFptSchoolHueMiniature3D(
    HUE_STARTING_POINT_3D.mapPosition.x,
    HUE_STARTING_POINT_3D.mapPosition.z,
    runtime.maxAnisotropy,
  );
  scene.add(startingPointHandle.root);

  // Layer 10: Exactly 8 Sculpted Imperial Seal Station Medallions (01..08)
  const stationHandles = new Map<string, StationMedallionHandle>();
  const interactiveMeshes: THREE.Object3D[] = [startingPointHandle.hitMesh];

  for (const station of HERITAGE_STATION_REGISTRY) {
    const state = options.initialStationStates[station.stationId] ?? 'CONTENT_PENDING';
    const handle = buildStationMedallionMarker3D(station, state, runtime.maxAnisotropy);
    scene.add(handle.root);
    stationHandles.set(station.stationId, handle);
    interactiveMeshes.push(handle.hitMesh);
  }

  // Apply initial quality visibility counts
  const applyQualityVisibility = (tier: HueMapQualityTier) => {
    const prof = HUE_MAP_QUALITY_PROFILES[tier];
    clouds.forEach((c, idx) => {
      c.mesh.visible = idx < prof.cloudCount;
    });
    boats.forEach((b, idx) => {
      b.mesh.visible = idx < prof.boatCount;
    });
    birds.forEach((b, idx) => {
      b.mesh.visible = idx < prof.birdCount;
    });
    renderer.setPixelRatio(
      runtime.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, prof.pixelRatioCap),
    );
    const useShadows = prof.enableShadows && !runtime.isSoftwareGl;
    renderer.shadowMap.enabled = useShadows;
    lightRig.keyLight.castShadow = useShadows;
  };
  applyQualityVisibility(currentQuality);

  // Layer 11: Smooth Damped 3D Camera & Skippable Cinematic Intro State
  const initialCam = clampHueMapCameraState(
    options.initialCamera ?? DEFAULT_HUE_CAMERA_OVERVIEW,
  );
  let camCurrent: HueMapCameraState = { ...initialCam };
  let camTarget: HueMapCameraState = { ...initialCam };

  let cinematicActive = options.playIntroCinematic && !reducedMotion;
  let cinematicElapsed = 0;
  let cinematicPhase: HueMapCinematicPhase = cinematicActive ? 'HUE_REVEAL' : 'IDLE';
  const CINEMATIC_DURATION = 5.8; // 5–7 seconds per Phase 08 §09

  if (cinematicActive) {
    // Start slightly elevated over Western Perfume River revealing Hue panorama
    camCurrent = {
      targetX: -12,
      targetZ: -4,
      distance: 70,
      polarAngle: 0.72,
      azimuthAngle: -0.26,
    };
    camTarget = { ...camCurrent };
    options.callbacks.onCinematicPhaseChange?.('HUE_REVEAL');
  }

  const applyCameraToThree = (state: HueMapCameraState) => {
    const pos = computeHueCameraWorldPosition(state);
    camera.position.set(pos.x, pos.y, pos.z);
    _lookTarget.set(state.targetX, pos.targetY, state.targetZ);
    camera.lookAt(_lookTarget);
  };
  applyCameraToThree(camCurrent);

  const finishCinematic = (snap = false) => {
    if (!cinematicActive) return;
    cinematicActive = false;
    cinematicPhase = 'IDLE';
    camTarget = { ...DEFAULT_HUE_CAMERA_OVERVIEW };
    if (snap) {
      camCurrent = { ...camTarget };
      applyCameraToThree(camCurrent);
    }
    options.callbacks.onCinematicPhaseChange?.('IDLE');
    options.callbacks.onCinematicComplete?.();
  };

  // Pointer & Touch Orbit/Pan/Zoom + Raycast Click Picking
  const dom = renderer.domElement;
  dom.style.touchAction = 'none';

  const activePointers = new Map<number, { x: number; y: number }>();
  let dragging = false;
  let dragMode: 'pan' | 'orbit' = 'pan';
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastY = 0;
  let movedDistance = 0;
  let pinchStartDist = 0;
  let lastHoverRaycastTime = 0;
  let settleTimer: number | null = null;

  const scheduleCameraSettleNotify = () => {
    if (settleTimer !== null) window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      if (!disposed && !cinematicActive) {
        options.callbacks.onCameraSettled?.({ ...camTarget });
      }
    }, 450);
  };

  const updatePointerNdc = (clientX: number, clientY: number) => {
    const rect = dom.getBoundingClientRect();
    _ndc.x = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
  };

  const pickInteractiveAt = (clientX: number, clientY: number): { type: 'station' | 'starting_point'; id: string } | null => {
    updatePointerNdc(clientX, clientY);
    _raycaster.setFromCamera(_ndc, camera);
    const hits = _raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length === 0) return null;
    const data = hits[0].object.userData as {
      interactionType?: string;
      stationId?: string;
      id?: string;
    };
    if (data.interactionType === 'station' && data.stationId) {
      return { type: 'station', id: data.stationId };
    }
    if (data.interactionType === 'starting_point') {
      return { type: 'starting_point', id: 'fpt-school-hue' };
    }
    return null;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (cinematicActive) finishCinematic(false);
    dom.setPointerCapture?.(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      dragging = true;
      // Right-click or Shift+drag orbits & tilts 3D view; Left-drag pans smoothly across Hue
      dragMode = e.button === 2 || e.shiftKey ? 'orbit' : 'pan';
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDistance = 0;
    } else if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (pinchStartDist > 0) {
        const delta = (pinchStartDist - dist) * 0.14;
        camTarget = clampHueMapCameraState({
          ...camTarget,
          distance: camTarget.distance + delta,
        });
        pinchStartDist = dist;
        scheduleCameraSettleNotify();
      }
      return;
    }

    if (dragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDistance += Math.hypot(dx, dy);

      if (dragMode === 'orbit') {
        camTarget = clampHueMapCameraState({
          ...camTarget,
          azimuthAngle: camTarget.azimuthAngle - dx * 0.0052,
          polarAngle: camTarget.polarAngle - dy * 0.0042,
        });
      } else {
        // World-aligned pan scaled by current zoom distance & azimuth angle
        const panScale = camTarget.distance * 0.00145;
        const cosA = Math.cos(camTarget.azimuthAngle);
        const sinA = Math.sin(camTarget.azimuthAngle);
        const worldDx = (-dx * cosA - dy * sinA) * panScale;
        const worldDz = (dx * sinA - dy * cosA) * panScale;
        camTarget = clampHueMapCameraState({
          ...camTarget,
          targetX: camTarget.targetX + worldDx,
          targetZ: camTarget.targetZ + worldDz,
        });
      }
      scheduleCameraSettleNotify();
      return;
    }

    // Throttled hover raycast (<= 20Hz)
    const now = performance.now();
    if (now - lastHoverRaycastTime < 55) return;
    lastHoverRaycastTime = now;

    const hit = pickInteractiveAt(e.clientX, e.clientY);
    const nextHover = hit ? hit.id : null;
    if (nextHover !== hoveredId) {
      hoveredId = nextHover;
      dom.style.cursor = nextHover ? 'pointer' : 'grab';
      options.callbacks.onHoverChange?.(nextHover);
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) pinchStartDist = 0;

    if (dragging && activePointers.size === 0) {
      dragging = false;
      const totalMove = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (totalMove < 7 && movedDistance < 10) {
        const hit = pickInteractiveAt(e.clientX, e.clientY);
        if (hit?.type === 'station') {
          options.callbacks.onSelectStation(hit.id);
        } else if (hit?.type === 'starting_point') {
          options.callbacks.onSelectStartingPoint();
        }
      }
    }
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (cinematicActive) finishCinematic(false);
    const step = Math.sign(e.deltaY) * Math.min(8, Math.max(2.5, Math.abs(e.deltaY) * 0.03));
    camTarget = clampHueMapCameraState({
      ...camTarget,
      distance: camTarget.distance + step,
    });
    scheduleCameraSettleNotify();
  };

  const onContextMenu = (e: MouseEvent) => e.preventDefault();

  // Keyboard navigation (WASD / Arrow pan, +/- zoom, R reset)
  const keysHeld = new Set<string>();
  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight' ||
        e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD') {
      keysHeld.add(e.code);
      if (cinematicActive) finishCinematic(false);
    } else if (e.key === '+' || e.key === '=') {
      camTarget = clampHueMapCameraState({ ...camTarget, distance: camTarget.distance - 6 });
    } else if (e.key === '-' || e.key === '_') {
      camTarget = clampHueMapCameraState({ ...camTarget, distance: camTarget.distance + 6 });
    } else if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) {
      camTarget = { ...DEFAULT_HUE_CAMERA_OVERVIEW };
    }
  };
  const onKeyUp = (e: KeyboardEvent) => keysHeld.delete(e.code);
  const onWindowBlur = () => {
    keysHeld.clear();
    dragging = false;
    activePointers.clear();
  };

  dom.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('wheel', onWheel, { passive: false });
  dom.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);

  const resizeObserver = new ResizeObserver(() => {
    if (disposed) return;
    const w = Math.max(options.container.clientWidth || 320, 1);
    const h = Math.max(options.container.clientHeight || 240, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderer.render(scene, camera);
  });
  resizeObserver.observe(options.container);

  // Pre-warm GPU shaders once (skipped on software WebGL)
  if (!runtime.isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Animation Loop (paced safely via `scheduleNextFrame` on SwiftShader)
  let cancelScheduledFrame: (() => void) | null = null;
  let lastTime = performance.now();
  let elapsedTotal = 0;

  const updateWorldFrame = (dt: number) => {
    elapsedTotal += dt;
    const animScale = reducedMotion ? 0 : 1;

    // 1. Cinematic Intro sequence (§09: Huế Reveal -> FPT School Huế -> Exploration Panorama)
    if (cinematicActive) {
      cinematicElapsed += dt;
      if (cinematicElapsed < 1.9) {
        if (cinematicPhase !== 'HUE_REVEAL') {
          cinematicPhase = 'HUE_REVEAL';
          options.callbacks.onCinematicPhaseChange?.('HUE_REVEAL');
        }
        camTarget = {
          targetX: -4,
          targetZ: -2,
          distance: 58,
          polarAngle: 0.8,
          azimuthAngle: -0.1,
        };
      } else if (cinematicElapsed < 3.9) {
        if (cinematicPhase !== 'STARTING_POINT') {
          cinematicPhase = 'STARTING_POINT';
          options.callbacks.onCinematicPhaseChange?.('STARTING_POINT');
        }
        camTarget = {
          targetX: HUE_STARTING_POINT_3D.mapPosition.x,
          targetZ: HUE_STARTING_POINT_3D.mapPosition.z,
          distance: 25,
          polarAngle: 0.88,
          azimuthAngle: 0.22,
        };
      } else if (cinematicElapsed < CINEMATIC_DURATION) {
        if (cinematicPhase !== 'EXPLORATION_OVERVIEW') {
          cinematicPhase = 'EXPLORATION_OVERVIEW';
          options.callbacks.onCinematicPhaseChange?.('EXPLORATION_OVERVIEW');
        }
        camTarget = { ...DEFAULT_HUE_CAMERA_OVERVIEW };
      } else {
        finishCinematic(false);
      }
    } else if (keysHeld.size > 0) {
      const speed = camTarget.distance * 0.45 * dt;
      let dx = 0;
      let dz = 0;
      if (keysHeld.has('ArrowLeft') || keysHeld.has('KeyA')) dx -= speed;
      if (keysHeld.has('ArrowRight') || keysHeld.has('KeyD')) dx += speed;
      if (keysHeld.has('ArrowUp') || keysHeld.has('KeyW')) dz -= speed;
      if (keysHeld.has('ArrowDown') || keysHeld.has('KeyS')) dz += speed;
      camTarget = clampHueMapCameraState({
        ...camTarget,
        targetX: camTarget.targetX + dx,
        targetZ: camTarget.targetZ + dz,
      });
    }

    // 2. Smooth exponential camera damping
    const dampLambda = reducedMotion ? 16 : 6.2;
    camCurrent.targetX = THREE.MathUtils.damp(camCurrent.targetX, camTarget.targetX, dampLambda, dt);
    camCurrent.targetZ = THREE.MathUtils.damp(camCurrent.targetZ, camTarget.targetZ, dampLambda, dt);
    camCurrent.distance = THREE.MathUtils.damp(camCurrent.distance, camTarget.distance, dampLambda, dt);
    camCurrent.polarAngle = THREE.MathUtils.damp(camCurrent.polarAngle, camTarget.polarAngle, dampLambda, dt);
    camCurrent.azimuthAngle = THREE.MathUtils.damp(camCurrent.azimuthAngle, camTarget.azimuthAngle, dampLambda, dt);
    applyCameraToThree(camCurrent);

    // 3. Calm Perfume River water texture drift
    if (animScale > 0 && HUE_MAP_QUALITY_PROFILES[currentQuality].waterRipples) {
      waterTex.offset.x = (elapsedTotal * 0.014) % 1;
      waterTex.offset.y = Math.sin(elapsedTotal * 0.35) * 0.015;
    }

    // 4. Slow drifting clouds
    if (animScale > 0) {
      for (const c of clouds) {
        if (!c.mesh.visible) continue;
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 68) c.mesh.position.x = -68;
      }
    }

    // 5. Gentle wooden dragon boats gliding along Sông Hương centerline
    for (const b of boats) {
      if (!b.mesh.visible) continue;
      if (animScale > 0) {
        b.progressX += b.speed * b.dir * dt;
        if (b.progressX > 31) b.progressX = -38;
        if (b.progressX < -38) b.progressX = 31;
      }
      const curZ = samplePerfumeRiverCenterZ(b.progressX);
      const nextZ = samplePerfumeRiverCenterZ(b.progressX + b.dir * 0.8);
      const heading = Math.atan2(-(nextZ - curZ), b.dir * 0.8);
      b.mesh.position.set(b.progressX, 0.04 + Math.sin(elapsedTotal * 1.4 + b.progressX) * 0.02 * animScale, curZ);
      b.mesh.rotation.y = heading;
    }

    // 6. Distant soaring birds
    if (animScale > 0) {
      for (const bird of birds) {
        if (!bird.mesh.visible) continue;
        const ang = elapsedTotal * 0.36 + bird.phase;
        const bx = bird.centerX + Math.cos(ang) * bird.radius;
        const bz = bird.centerZ + Math.sin(ang) * bird.radius;
        bird.mesh.position.set(bx, bird.alt + Math.sin(ang * 2) * 0.35, bz);
        bird.mesh.rotation.y = -ang;
        const flap = Math.sin(elapsedTotal * 5.2 + bird.phase) * 0.28;
        const lw = bird.mesh.userData.leftWing as THREE.Mesh;
        const rw = bird.mesh.userData.rightWing as THREE.Mesh;
        lw.rotation.z = 0.2 + flap;
        rw.rotation.z = -0.2 - flap;
      }
    }

    // 7. FPT School Huế starting point beacon gentle shimmer + billboard sign toward camera Y
    const spFocused = selectedId === 'fpt-school-hue' || hoveredId === 'fpt-school-hue';
    const spScale = spFocused ? 1.08 : 1.0;
    startingPointHandle.beaconRing.scale.setScalar(
      THREE.MathUtils.damp(startingPointHandle.beaconRing.scale.x, spScale, 7, dt),
    );

    // 8. Eight Station Medallions: face camera yaw, gentle bob, focus highlight, dim non-selected
    const hasStationFocus = selectedId !== null && selectedId !== 'fpt-school-hue';
    let stationIdx = 0;
    stationHandles.forEach((handle, stId) => {
      stationIdx += 1;
      const isSelected = selectedId === stId;
      const isHovered = hoveredId === stId;

      // Orient coin gently toward camera so numbers 01..08 are always crisp and readable
      const dx = camera.position.x - handle.root.position.x;
      const dz = camera.position.z - handle.root.position.z;
      handle.coinGroup.rotation.y = Math.atan2(dx, dz);

      const bob = animScale > 0 ? Math.sin(elapsedTotal * 1.75 + stationIdx * 0.85) * 0.16 : 0;
      const lift = isSelected ? 0.65 : isHovered ? 0.35 : 0;
      handle.coinGroup.position.y = THREE.MathUtils.damp(
        handle.coinGroup.position.y,
        3.85 + bob + lift,
        8,
        dt,
      );

      // Focus dim on unselected markers per Phase 08 §21 Step 2
      const targetCoinScale = isSelected ? 1.24 : isHovered ? 1.12 : hasStationFocus ? 0.82 : 1.0;
      const nextScale = THREE.MathUtils.damp(handle.coinGroup.scale.x, targetCoinScale, 8, dt);
      handle.coinGroup.scale.setScalar(nextScale);

      handle.beamMat.opacity = isSelected ? 0.34 : hasStationFocus ? 0.08 : 0.18;
      handle.faceMat.opacity = hasStationFocus && !isSelected ? 0.68 : 1.0;
      handle.faceMat.transparent = hasStationFocus && !isSelected;
    });
  };

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    updateWorldFrame(dt);
    renderer.render(scene, camera);

    cancelScheduledFrame = scheduleNextFrame(runtime, tick, 85);
  };

  // Render first frame immediately so screenshots never catch a blank canvas
  updateWorldFrame(0.016);
  renderer.render(scene, camera);
  cancelScheduledFrame = scheduleNextFrame(runtime, tick, 85);

  const focusOnPoint = (x: number, z: number, dist: number, polar: number, azim: number, instant = false) => {
    if (cinematicActive) finishCinematic(false);
    camTarget = clampHueMapCameraState({
      targetX: x,
      targetZ: z,
      distance: dist,
      polarAngle: polar,
      azimuthAngle: azim,
    });
    if (instant || reducedMotion) {
      camCurrent = { ...camTarget };
      applyCameraToThree(camCurrent);
      updateWorldFrame(0.016);
      renderer.render(scene, camera);
    }
    scheduleCameraSettleNotify();
  };

  return {
    focusOnStation: (stationId, instant = false) => {
      const station = HERITAGE_STATION_REGISTRY.find((s) => s.stationId === stationId);
      if (!station) return;
      selectedId = stationId;
      focusOnPoint(station.mapPosition.x, station.mapPosition.z, 24, 0.88, 0.1, instant);
    },
    focusOnStartingPoint: (instant = false) => {
      selectedId = 'fpt-school-hue';
      focusOnPoint(
        HUE_STARTING_POINT_3D.mapPosition.x,
        HUE_STARTING_POINT_3D.mapPosition.z,
        22,
        0.92,
        0.24,
        instant,
      );
    },
    resetOverview: (instant = false) => {
      selectedId = null;
      if (cinematicActive) finishCinematic(false);
      camTarget = { ...DEFAULT_HUE_CAMERA_OVERVIEW };
      if (instant || reducedMotion) {
        camCurrent = { ...camTarget };
        applyCameraToThree(camCurrent);
        updateWorldFrame(0.016);
        renderer.render(scene, camera);
      }
      scheduleCameraSettleNotify();
    },
    zoomBy: (deltaDistance) => {
      if (cinematicActive) finishCinematic(false);
      camTarget = clampHueMapCameraState({
        ...camTarget,
        distance: camTarget.distance + deltaDistance,
      });
      scheduleCameraSettleNotify();
    },
    tiltBy: (deltaPolar) => {
      if (cinematicActive) finishCinematic(false);
      camTarget = clampHueMapCameraState({
        ...camTarget,
        polarAngle: camTarget.polarAngle + deltaPolar,
      });
      scheduleCameraSettleNotify();
    },
    orbitBy: (deltaAzimuth) => {
      if (cinematicActive) finishCinematic(false);
      camTarget = clampHueMapCameraState({
        ...camTarget,
        azimuthAngle: camTarget.azimuthAngle + deltaAzimuth,
      });
      scheduleCameraSettleNotify();
    },
    setSelectedId: (nextId) => {
      selectedId = nextId;
    },
    updateStationStates: (states) => {
      stationHandles.forEach((handle, stId) => {
        const nextState = states[stId];
        if (nextState) handle.updateVisualState(nextState);
      });
    },
    setQualityTier: (tier) => {
      if (tier === currentQuality) return;
      currentQuality = tier;
      applyQualityVisibility(tier);

      // Rebuild instanced vegetation density cleanly for selected tier
      scene.remove(vegetationGroup);
      vegetationGroup.traverse((obj) => {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose?.();
      });
      vegetationGroup = buildHueVegetationInstanced(HUE_MAP_QUALITY_PROFILES[tier].treeCount);
      scene.add(vegetationGroup);
      renderer.render(scene, camera);
    },
    setReducedMotion: (next) => {
      reducedMotion = next;
      if (next && cinematicActive) finishCinematic(true);
    },
    skipCinematic: () => finishCinematic(true),
    getCameraState: () => ({ ...camTarget }),
    getDiagnostics: () => ({
      isSoftwareGl: runtime.isSoftwareGl,
      quality: currentQuality,
      cinematicPhase,
      selectedId,
      stationCount: stationHandles.size,
      camera: { ...camCurrent },
    }),
    renderNow: () => {
      if (disposed) return;
      updateWorldFrame(0.016);
      renderer.render(scene, camera);
    },
    dispose: () => {
      disposed = true;
      if (cancelScheduledFrame) cancelScheduledFrame();
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      runtime.dispose();
    },
  };
}
