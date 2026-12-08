import * as THREE from 'three';
import {
  createContactShadowTexture,
  createSignCanvasTexture,
} from '../../../../engine/three/threeRuntime';
import { HUE03_HOTSPOTS_3D, type Hue03Hotspot3D } from './hue03ReferenceManifest';

export interface ImperialCityMaterials {
  brickWall: THREE.MeshStandardMaterial;
  stonePlinth: THREE.MeshStandardMaterial;
  courtyardPaving: THREE.MeshStandardMaterial;
  royalPath: THREE.MeshStandardMaterial;
  yellowRoofTile: THREE.MeshStandardMaterial;
  greenRoofTile: THREE.MeshStandardMaterial;
  vermilionWood: THREE.MeshStandardMaterial;
  goldTrim: THREE.MeshStandardMaterial;
  darkTimber: THREE.MeshStandardMaterial;
  lawn: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  waterTexture: THREE.CanvasTexture;
}

export interface BuiltHotspotMarker {
  zone: Hue03Hotspot3D;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
}

export interface BuiltImperialCityWorld {
  root: THREE.Group;
  groundPickMeshes: THREE.Object3D[];
  hotspotMarkers: BuiltHotspotMarker[];
  waterTexture: THREE.CanvasTexture;
}

// ============================================================================
// PROCEDURAL PBR CANVAS TEXTURES (Hue Citadel Masonry, Glazed Tiles, Granite)
// ============================================================================

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function createHueBrickTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [albedo, ctx] = makeCanvas(512, 512);
  const [bump, bctx] = makeCanvas(512, 512);

  // Warm weathered Hue imperial limestone-brick mortar base
  ctx.fillStyle = '#9b9180';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const cols = 8;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r += 1) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c += 1) {
      const seed = (r * 31 + c * 17 + 100) % 100;
      const shade = 148 + (seed % 34) - 16;
      const moss = seed > 78 ? 14 : 0;
      ctx.fillStyle = `rgb(${shade + 12 - moss}, ${shade + 4}, ${shade - 12 - moss * 0.4})`;
      const x = c * colW + offset + 2;
      const y = r * rowH + 2;
      ctx.fillRect(x, y, colW - 4, rowH - 4);

      bctx.fillStyle = `rgb(${180 + (seed % 45)}, ${180 + (seed % 45)}, ${180 + (seed % 45)})`;
      bctx.fillRect(x, y, colW - 4, rowH - 4);
    }
  }

  // Subtle heritage weathering patina streaks
  const patina = ctx.createLinearGradient(0, 0, 0, 512);
  patina.addColorStop(0, 'rgba(65, 68, 55, 0.22)');
  patina.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  patina.addColorStop(1, 'rgba(72, 66, 52, 0.28)');
  ctx.fillStyle = patina;
  ctx.fillRect(0, 0, 512, 512);

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 2);
  map.anisotropy = anisotropy;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 2);

  return { map, bumpMap };
}

function createGlazedRoofTileTexture(
  primaryHex: string,
  highlightHex: string,
  shadowHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 512, 512);

  // Authentic tubular Vietnamese glazed tiles (`ngói ống lưu ly`) with vertical ribs & scalloped eaves
  const ribs = 16;
  const ribW = 512 / ribs;
  for (let i = 0; i < ribs; i += 1) {
    const x = i * ribW;
    const g = ctx.createLinearGradient(x, 0, x + ribW, 0);
    g.addColorStop(0, shadowHex);
    g.addColorStop(0.28, primaryHex);
    g.addColorStop(0.52, highlightHex);
    g.addColorStop(0.78, primaryHex);
    g.addColorStop(1, shadowHex);
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, ribW, 512);
  }

  // Horizontal overlapping tile courses
  ctx.strokeStyle = 'rgba(35, 24, 12, 0.28)';
  ctx.lineWidth = 3;
  for (let y = 32; y < 512; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = anisotropy;
  return tex;
}

function createFlagstoneTexture(
  baseA: string,
  baseB: string,
  grout: string,
  repeat: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 512, 512);
  const grid = 4;
  const cell = 512 / grid;
  for (let r = 0; r < grid; r += 1) {
    for (let c = 0; c < grid; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? baseA : baseB;
      ctx.fillRect(c * cell + 3, r * cell + 3, cell - 6, cell - 6);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = anisotropy;
  return tex;
}

function createWaterRippleTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#347d90');
  grad.addColorStop(0.5, '#489bb0');
  grad.addColorStop(1, '#2f7285');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 65; i += 1) {
    const x = (i * 89) % 512;
    const y = (i * 53) % 512;
    ctx.fillStyle = 'rgba(225, 248, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y, 24 + (i % 18), 4 + (i % 4), 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  tex.anisotropy = anisotropy;
  return tex;
}

function createImperialMaterials(anisotropy: number): ImperialCityMaterials {
  const brick = createHueBrickTextures(anisotropy);
  const yellowRoof = createGlazedRoofTileTexture('#d9a324', '#f7d560', '#8f630e', anisotropy);
  const greenRoof = createGlazedRoofTileTexture('#24755f', '#46a88c', '#15473a', anisotropy);
  const courtyardTex = createFlagstoneTexture('#dfd0b3', '#d6c5a4', '#b4a282', 14, anisotropy);
  const royalPathTex = createFlagstoneTexture('#efe4cc', '#e5d6b8', '#bda982', 6, anisotropy);
  const waterTex = createWaterRippleTexture(anisotropy);

  return {
    brickWall: new THREE.MeshStandardMaterial({
      map: brick.map,
      bumpMap: brick.bumpMap,
      bumpScale: 0.14,
      roughness: 0.88,
      metalness: 0.04,
    }),
    stonePlinth: new THREE.MeshStandardMaterial({
      color: 0xc8bca5,
      roughness: 0.82,
      metalness: 0.05,
    }),
    courtyardPaving: new THREE.MeshStandardMaterial({
      map: courtyardTex,
      roughness: 0.86,
      metalness: 0.02,
    }),
    royalPath: new THREE.MeshStandardMaterial({
      map: royalPathTex,
      roughness: 0.78,
      metalness: 0.03,
    }),
    yellowRoofTile: new THREE.MeshStandardMaterial({
      map: yellowRoof,
      roughness: 0.34,
      metalness: 0.12,
    }),
    greenRoofTile: new THREE.MeshStandardMaterial({
      map: greenRoof,
      roughness: 0.36,
      metalness: 0.1,
    }),
    vermilionWood: new THREE.MeshStandardMaterial({
      color: 0x8f241f,
      roughness: 0.44,
      metalness: 0.06,
    }),
    goldTrim: new THREE.MeshStandardMaterial({
      color: 0xe6b53c,
      roughness: 0.32,
      metalness: 0.62,
    }),
    darkTimber: new THREE.MeshStandardMaterial({
      color: 0x4b2a1c,
      roughness: 0.62,
      metalness: 0.05,
    }),
    lawn: new THREE.MeshStandardMaterial({
      color: 0x7ca161,
      roughness: 0.92,
      metalness: 0.0,
    }),
    water: new THREE.MeshStandardMaterial({
      map: waterTex,
      roughness: 0.18,
      metalness: 0.16,
      transparent: true,
      opacity: 0.93,
    }),
    waterTexture: waterTex,
  };
}

// ============================================================================
// ARCHITECTURAL GEOMETRY HELPERS (Curved Upturned Roofs & Arched Portals)
// ============================================================================

/**
 * Creates a genuinely curved Vietnamese imperial hipped roof (`mái đao cong`)
 * with concave swoop and flared upturned eaves — ZERO flat box slabs!
 */
function createCurvedImperialRoof(
  width: number,
  depth: number,
  height: number,
  material: THREE.Material,
  ridgeMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();

  const segX = 18;
  const segZ = 12;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const ridgeHalfW = Math.max(width * 0.28, halfW - depth * 0.45);

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    // Distance from central hip ridge line (0 at ridge, 1 at eave edge)
    const dxRidge = Math.max(0, Math.abs(x) - ridgeHalfW) / Math.max(0.01, halfW - ridgeHalfW);
    const dzRidge = Math.abs(z) / halfD;
    const edgeFactor = Math.min(1, Math.max(dxRidge, dzRidge));

    // Concave Vietnamese tile swoop: steep near ridge, gently flaring outward near eaves
    const baseHeight = height * Math.pow(1 - edgeFactor, 1.48);

    // Upturned corner eave flare (`đầu đao cong`)
    const cornerProximity = Math.pow((Math.abs(x) / halfW) * (Math.abs(z) / halfD), 2.4);
    const eaveLift = cornerProximity * height * 0.34;

    pos.setY(i, baseHeight + eaveLift);
  }

  geo.computeVertexNormals();
  const roofMesh = new THREE.Mesh(geo, material);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Dark timber under-eave soffit board so the roof reads solid from ground level
  const soffit = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.92, 0.16, depth * 0.92),
    new THREE.MeshStandardMaterial({ color: 0x5c2319, roughness: 0.72 }),
  );
  soffit.position.y = 0.04;
  group.add(soffit);

  // Ornamental Golden Roof Ridge Beam (`bờ nóc`) + End Finials (`kìm nóc`)
  const ridgeLen = ridgeHalfW * 2.04;
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(ridgeLen, 0.24, 0.24), ridgeMat);
  ridgeBeam.position.set(0, height + 0.12, 0);
  group.add(ridgeBeam);

  // Two decorative curled ridge finials at either end of the main ridge
  for (const dir of [-1, 1]) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.56, 6), ridgeMat);
    finial.position.set(dir * (ridgeHalfW + 0.05), height + 0.36, 0);
    finial.rotation.z = dir * -0.28;
    group.add(finial);
  }

  return group;
}

/**
 * Creates a masonry bastion block pierced by genuine semicircular arched tunnels (`cửa vòm`).
 */
function createArchedBastionFacade(
  totalWidth: number,
  height: number,
  depth: number,
  arches: Array<{ centerX: number; width: number; archHeight: number }>,
  material: THREE.Material,
): THREE.Mesh {
  const shape = new THREE.Shape();
  const halfW = totalWidth * 0.5;

  shape.moveTo(-halfW, 0);

  // Sort arches left-to-right and cut semicircular openings along bottom edge
  const sorted = [...arches].sort((a, b) => a.centerX - b.centerX);
  for (const arch of sorted) {
    const halfArch = arch.width * 0.5;
    const springY = Math.max(0.6, arch.archHeight - halfArch);
    shape.lineTo(arch.centerX - halfArch, 0);
    shape.lineTo(arch.centerX - halfArch, springY);
    shape.absarc(arch.centerX, springY, halfArch, Math.PI, 0, true);
    shape.lineTo(arch.centerX + halfArch, 0);
  }

  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, height);
  shape.lineTo(-halfW, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth * 0.5);

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a complete multi-part timber pavilion unit (vermilion columns + granite column bases +
 * carved wooden veranda railings + upper gallery + double-tier curved tiled roof).
 */
function buildPavilionUnit(opts: {
  width: number;
  depth: number;
  colHeight: number;
  colsX: number;
  colsZ: number;
  roofMat: THREE.Material;
  mats: ImperialCityMaterials;
  twoStory?: boolean;
  plaqueTitle?: string;
}): THREE.Group {
  const { width, depth, colHeight, colsX, colsZ, roofMat, mats, twoStory, plaqueTitle } = opts;
  const group = new THREE.Group();

  // Floor platform
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.6, 0.34, depth + 0.6),
    mats.stonePlinth,
  );
  floor.position.y = 0.17;
  floor.receiveShadow = true;
  group.add(floor);

  // Inner timber hall core (set back from the open veranda colonnade)
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.72, colHeight * 0.94, depth * 0.64),
    mats.vermilionWood,
  );
  core.position.y = 0.34 + colHeight * 0.47;
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  // Golden timber lattice doors / windows along front & back of core
  const bayCount = Math.max(3, colsX - 1);
  for (let b = 0; b < bayCount; b += 1) {
    const bx = -width * 0.3 + (b / Math.max(1, bayCount - 1)) * (width * 0.6);
    for (const side of [-1, 1]) {
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.14, colHeight * 0.68, 0.08),
        mats.darkTimber,
      );
      panel.position.set(bx, 0.34 + colHeight * 0.44, side * (depth * 0.32 + 0.03));
      group.add(panel);
    }
  }

  // Perimeter Vermilion Lacquered Columns with Granite Plinth Bases
  const colGeo = new THREE.CylinderGeometry(0.18, 0.21, colHeight, 12);
  const baseGeo = new THREE.CylinderGeometry(0.26, 0.3, 0.24, 10);
  const colPositionsX: number[] = [];
  for (let ix = 0; ix < colsX; ix += 1) {
    colPositionsX.push(-width * 0.46 + (ix / Math.max(1, colsX - 1)) * (width * 0.92));
  }
  const colPositionsZ: number[] = [];
  for (let iz = 0; iz < colsZ; iz += 1) {
    colPositionsZ.push(-depth * 0.44 + (iz / Math.max(1, colsZ - 1)) * (depth * 0.88));
  }

  for (let ix = 0; ix < colPositionsX.length; ix += 1) {
    for (let iz = 0; iz < colPositionsZ.length; iz += 1) {
      const isEdge =
        ix === 0 || ix === colPositionsX.length - 1 || iz === 0 || iz === colPositionsZ.length - 1;
      if (!isEdge) continue;
      const cx = colPositionsX[ix];
      const cz = colPositionsZ[iz];

      const plinth = new THREE.Mesh(baseGeo, mats.stonePlinth);
      plinth.position.set(cx, 0.44, cz);
      group.add(plinth);

      const col = new THREE.Mesh(colGeo, mats.vermilionWood);
      col.position.set(cx, 0.34 + colHeight * 0.5, cz);
      col.castShadow = true;
      group.add(col);
    }
  }

  // Carved Red Veranda Railings along front & back edges
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.92, 0.1, 0.1),
      mats.vermilionWood,
    );
    rail.position.set(0, 1.15, side * depth * 0.44);
    group.add(rail);
  }

  // Lower curved tiled roof tier (`mái hạ`)
  const lowerRoof = createCurvedImperialRoof(
    width + 2.4,
    depth + 2.4,
    twoStory ? 1.55 : 2.1,
    roofMat,
    mats.goldTrim,
  );
  lowerRoof.position.y = 0.34 + colHeight;
  group.add(lowerRoof);

  // Optional gilded royal plaque (`NGỌ MÔN` / `ĐIỆN THÁI HÒA`)
  if (plaqueTitle) {
    const plaqueTex = createSignCanvasTexture({
      title: plaqueTitle,
      bg: '#781915',
      fg: '#f8d76b',
      border: '#e6b53c',
      width: 512,
      height: 160,
    });
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.9, 0.16),
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4, metalness: 0.25 }),
    );
    plaque.position.set(0, 0.34 + colHeight - 0.15, depth * 0.48 + 0.15);
    group.add(plaque);
  }

  // Optional Upper Second Story (`Lầu Ngũ Phụng` center pavilion / `trùng thiềm`)
  if (twoStory) {
    const upperW = width * 0.72;
    const upperD = depth * 0.68;
    const upperH = colHeight * 0.72;
    const upperBaseY = 0.34 + colHeight + 1.05;

    const upperBody = new THREE.Mesh(
      new THREE.BoxGeometry(upperW, upperH, upperD),
      mats.vermilionWood,
    );
    upperBody.position.y = upperBaseY + upperH * 0.5;
    upperBody.castShadow = true;
    group.add(upperBody);

    // Upper-story carved wooden clerestory bays (`ô hộc` & golden pilasters) on front & back
    const upperBays = 5;
    for (let b = 0; b < upperBays; b += 1) {
      const ux = -upperW * 0.36 + (b / (upperBays - 1)) * (upperW * 0.72);
      for (const side of [-1, 1]) {
        const winFrame = new THREE.Mesh(
          new THREE.BoxGeometry(upperW * 0.13, upperH * 0.54, 0.09),
          mats.darkTimber,
        );
        winFrame.position.set(ux, upperBaseY + upperH * 0.52, side * (upperD * 0.5 + 0.03));
        group.add(winFrame);

        const goldSill = new THREE.Mesh(
          new THREE.BoxGeometry(upperW * 0.145, 0.08, 0.12),
          mats.goldTrim,
        );
        goldSill.position.set(ux, upperBaseY + upperH * 0.24, side * (upperD * 0.5 + 0.04));
        group.add(goldSill);
      }
    }

    // Upper clerestory gold trim cornice
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(upperW + 0.28, 0.2, upperD + 0.28),
      mats.goldTrim,
    );
    trim.position.y = upperBaseY + upperH;
    group.add(trim);

    const upperRoof = createCurvedImperialRoof(
      upperW + 2.6,
      upperD + 2.6,
      2.35,
      roofMat,
      mats.goldTrim,
    );
    upperRoof.position.y = upperBaseY + upperH;
    group.add(upperRoof);
  }

  return group;
}

// ============================================================================
// MAIN WORLD BUILDER — ĐẠI NỘI HUẾ (NGỌ MÔN – LẦU NGŨ PHỤNG – ĐIỆN THÁI HÒA)
// ============================================================================

export function buildHue03ImperialCityWorld(anisotropy: number): BuiltImperialCityWorld {
  const root = new THREE.Group();
  const groundPickMeshes: THREE.Object3D[] = [];
  const mats = createImperialMaterials(anisotropy);

  // 1. EXPANSIVE ROYAL LAWN & HORIZON TERRAIN
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), mats.lawn);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.18;
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // 2. CEREMONIAL GRANITE COURTYARDS (South Plaza + Inner Esplanade + Sân Đại Triều Nghi)
  const addCourtyard = (w: number, d: number, x: number, z: number, mat: THREE.Material) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), mat);
    slab.position.set(x, -0.11, z);
    slab.receiveShadow = true;
    root.add(slab);
    groundPickMeshes.push(slab);
  };

  // Quảng trường Ngọ Môn (South Forecourt)
  addCourtyard(74, 24, 0, 31.5, mats.courtyardPaving);
  // Inner forecourt between Kim Thủy moat and Ngọ Môn bastion
  addCourtyard(56, 9, 0, 9.2, mats.courtyardPaving);
  // Courtyard immediately north of Ngọ Môn
  addCourtyard(64, 9.2, 0, -6.5, mats.courtyardPaving);
  // Sân Đại Triều Nghi (Grand Esplanade north of Hồ Thái Dịch)
  addCourtyard(64, 17, 0, -29.5, mats.courtyardPaving);

  // Central Ceremonial Royal Axis (`Đường Ngự Đạo`)
  const royalAxis = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.25, 76), mats.royalPath);
  royalAxis.position.set(0, -0.09, 2.5);
  royalAxis.receiveShadow = true;
  root.add(royalAxis);
  groundPickMeshes.push(royalAxis);

  // 3. OUTER KIM THỦY MOAT (`Hồ Ngoại Kim Thủy`) & STONE APPROACH BRIDGE
  const buildWaterBasin = (w: number, d: number, x: number, z: number) => {
    const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.water);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(x, -0.05, z);
    root.add(waterMesh);

    // Carved stone embankment edges (north & south coping)
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.42, 0.55), mats.stonePlinth);
      curb.position.set(x, 0.05, z + side * (d * 0.5));
      curb.receiveShadow = true;
      root.add(curb);
    }

    // Floating lotus pads & pink lotus blossoms
    const padGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.04, 10);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x3b7a4a, roughness: 0.78 });
    const flowerGeo = new THREE.ConeGeometry(0.18, 0.24, 6);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.5 });
    for (let i = 0; i < 8; i += 1) {
      const px = x - w * 0.36 + (i / 7) * (w * 0.72);
      const pz = z + Math.sin(i * 1.9) * (d * 0.28);
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(px, -0.02, pz);
      root.add(pad);
      if (i % 2 === 0) {
        const flower = new THREE.Mesh(flowerGeo, flowerMat);
        flower.position.set(px + 0.1, 0.1, pz);
        root.add(flower);
      }
    }
  };

  buildWaterBasin(46, 6.0, -27.5, 16.5);
  buildWaterBasin(46, 6.0, 27.5, 16.5);

  // Stone bridge over Kim Thủy Moat
  const outerBridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.45, 7.2), mats.royalPath);
  outerBridgeDeck.position.set(0, -0.04, 16.5);
  outerBridgeDeck.receiveShadow = true;
  root.add(outerBridgeDeck);
  groundPickMeshes.push(outerBridgeDeck);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 7.2), mats.stonePlinth);
    rail.position.set(side * 4.4, 0.48, 16.5);
    rail.castShadow = true;
    root.add(rail);
  }

  // 4. ĐÀI CỔNG NGỌ MÔN (Authentic U-Shaped Imperial Bastion with 5 Arched Portals)
  const bastionGroup = new THREE.Group();
  const mainBastionHeight = 5.2;

  // Main South-North wall pierced by Central Royal Gate (Ngọ Môn) + Tả/Hữu Giáp Môn
  const mainBastion = createArchedBastionFacade(
    48,
    mainBastionHeight,
    7.8,
    [
      { centerX: 0, width: 4.5, archHeight: 3.9 }, // Cửa giữa (Ngọ Môn)
      { centerX: -7.8, width: 2.5, archHeight: 3.1 }, // Tả Giáp Môn
      { centerX: 7.8, width: 2.5, archHeight: 3.1 }, // Hữu Giáp Môn
    ],
    mats.brickWall,
  );
  mainBastion.position.set(0, 0, 0.5);
  bastionGroup.add(mainBastion);

  // Two protruding U-shaped south wing bastions (each with Tả/Hữu Dịch Môn arched portal)
  for (const dir of [-1, 1]) {
    const wing = createArchedBastionFacade(
      9.2,
      mainBastionHeight,
      7.4,
      [{ centerX: 0, width: 2.3, archHeight: 2.9 }],
      mats.brickWall,
    );
    wing.position.set(dir * 19.4, 0, 7.6);
    bastionGroup.add(wing);

    // Stepped granite plinth base around wing
    const wingPlinth = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.65, 8.0), mats.stonePlinth);
    wingPlinth.position.set(dir * 19.4, 0.32, 7.6);
    bastionGroup.add(wingPlinth);
  }

  // Granite cornice band & protective stone parapet battlements atop Ngọ Môn bastion
  const corniceMain = new THREE.Mesh(new THREE.BoxGeometry(49.2, 0.36, 8.5), mats.stonePlinth);
  corniceMain.position.set(0, mainBastionHeight, 0.5);
  bastionGroup.add(corniceMain);

  for (const side of [-1, 1]) {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(48.4, 0.85, 0.42), mats.stonePlinth);
    parapet.position.set(0, mainBastionHeight + 0.55, 0.5 + side * 3.95);
    bastionGroup.add(parapet);
  }
  root.add(bastionGroup);

  // 5. LẦU NGŨ PHỤNG (Five-Phoenix Pavilion perched atop Ngọ Môn at Y = 5.38)
  const lauNguPhung = new THREE.Group();
  lauNguPhung.position.set(0, mainBastionHeight + 0.18, 0.5);

  // 5a. Central Royal 2-Story Pavilion — GOLDEN YELLOW GLAZED ROOF (`Ngói Hoàng Lưu Ly`)
  const centerPavilion = buildPavilionUnit({
    width: 14.2,
    depth: 6.4,
    colHeight: 3.1,
    colsX: 6,
    colsZ: 3,
    roofMat: mats.yellowRoofTile,
    mats,
    twoStory: true,
    plaqueTitle: 'NGỌ MÔN',
  });
  lauNguPhung.add(centerPavilion);

  // 5b. Left & Right Flanking Galleries — JADE GREEN GLAZED ROOFS (`Ngói Thanh Lưu Ly`)
  for (const dir of [-1, 1]) {
    const sideGallery = buildPavilionUnit({
      width: 10.6,
      depth: 5.6,
      colHeight: 2.65,
      colsX: 4,
      colsZ: 3,
      roofMat: mats.greenRoofTile,
      mats,
      twoStory: false,
    });
    sideGallery.position.set(dir * 12.6, 0, 0);
    lauNguPhung.add(sideGallery);

    // 5c. Forward Wing Pavilions completing the iconic U-shaped Five-Phoenix silhouette
    const wingPavilion = buildPavilionUnit({
      width: 7.4,
      depth: 6.2,
      colHeight: 2.75,
      colsX: 3,
      colsZ: 3,
      roofMat: mats.greenRoofTile,
      mats,
      twoStory: false,
    });
    wingPavilion.position.set(dir * 19.4, 0, 7.1);
    lauNguPhung.add(wingPavilion);
  }
  root.add(lauNguPhung);

  // 6. HỒ THÁI DỊCH (Inner Lotus Lake) & CẦU TRUNG ĐẠO (Ceremonial Stone Bridge)
  buildWaterBasin(34, 11.4, -21.2, -16.3);
  buildWaterBasin(34, 11.4, 21.2, -16.3);

  const bridgeGroup = new THREE.Group();
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.5, 13.0), mats.royalPath);
  bridgeDeck.position.set(0, 0.04, -16.3);
  bridgeDeck.receiveShadow = true;
  bridgeGroup.add(bridgeDeck);
  groundPickMeshes.push(bridgeDeck);

  // Carved stone balustrades & ceremonial gold-topped approach pillars (`Cổng Cầu Trung Đạo`)
  for (const side of [-1, 1]) {
    const balustrade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 12.6), mats.stonePlinth);
    balustrade.position.set(side * 3.7, 0.62, -16.3);
    balustrade.castShadow = true;
    bridgeGroup.add(balustrade);

    for (const endZ of [-10.2, -22.4]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.8, 0.7), mats.vermilionWood);
      pillar.position.set(side * 3.7, 1.9, endZ);
      pillar.castShadow = true;
      bridgeGroup.add(pillar);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), mats.goldTrim);
      cap.position.set(side * 3.7, 3.95, endZ);
      bridgeGroup.add(cap);
    }
  }
  // Ornate arch lintel at south entrance of Cầu Trung Đạo
  const bridgeLintel = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.5, 0.55), mats.goldTrim);
  bridgeLintel.position.set(0, 3.55, -10.2);
  bridgeGroup.add(bridgeLintel);
  root.add(bridgeGroup);

  // 7. ĐIỆN THÁI HÒA (Palace of Supreme Harmony on North Axis)
  const dienThaiHoa = new THREE.Group();
  dienThaiHoa.position.set(0, 0, -40.5);

  // Two-tier stepped stone ceremonial terrace
  const terrace1 = new THREE.Mesh(new THREE.BoxGeometry(34, 1.1, 13.5), mats.stonePlinth);
  terrace1.position.y = 0.55;
  terrace1.receiveShadow = true;
  dienThaiHoa.add(terrace1);

  const terrace2 = new THREE.Mesh(new THREE.BoxGeometry(30, 0.95, 11.2), mats.stonePlinth);
  terrace2.position.y = 1.55;
  terrace2.receiveShadow = true;
  dienThaiHoa.add(terrace2);

  // Central royal staircase
  const stairs = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.8, 3.4), mats.royalPath);
  stairs.position.set(0, 0.9, 6.8);
  dienThaiHoa.add(stairs);

  const palaceHall = buildPavilionUnit({
    width: 24,
    depth: 9.2,
    colHeight: 3.4,
    colsX: 8,
    colsZ: 4,
    roofMat: mats.yellowRoofTile,
    mats,
    twoStory: true,
    plaqueTitle: 'ĐIỆN THÁI HÒA',
  });
  palaceHall.position.y = 2.02;
  dienThaiHoa.add(palaceHall);
  root.add(dienThaiHoa);

  // 8. PERIMETER HOÀNG THÀNH CITADEL WALLS (Framing horizon cleanly)
  const wallGeoSide = new THREE.BoxGeometry(1.8, 4.2, 92);
  for (const dir of [-1, 1]) {
    const sideWall = new THREE.Mesh(wallGeoSide, mats.brickWall);
    sideWall.position.set(dir * 44, 2.0, -4);
    root.add(sideWall);
  }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(90, 4.4, 2.0), mats.brickWall);
  backWall.position.set(0, 2.1, -54);
  root.add(backWall);

  // 9. SCULPTED ROYAL TREES (`InstancedMesh` trunks + layered organic canopies)
  const treeCoords: Array<[number, number, number]> = [
    [-32, 34, 1.15],
    [-25, 36, 0.95],
    [25, 36, 1.05],
    [32, 34, 1.1],
    [-34, 24, 1.0],
    [34, 24, 1.12],
    [-32, 6, 1.05],
    [32, 6, 1.0],
    [-32, -6, 1.1],
    [32, -6, 1.08],
    [-34, -28, 1.18],
    [34, -28, 1.14],
    [-26, -34, 0.96],
    [26, -34, 1.02],
    [-38, -44, 1.25],
    [38, -44, 1.22],
    [-22, -48, 1.15],
    [22, -48, 1.12],
    [0, -51, 1.3],
    [-39, 12, 1.05],
    [39, 12, 1.05],
  ];

  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.28, 0.42, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.9 }),
    treeCoords.length,
  );
  const canopyLowerInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(2.35, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
    treeCoords.length,
  );
  const canopyUpperInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.75, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
    treeCoords.length,
  );

  const dummy = new THREE.Object3D();
  const greens = [0x4c8248, 0x5d9352, 0x3f7543, 0x6ba059];
  treeCoords.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 1.5 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 3.9 * sc, tz);
    dummy.scale.set(sc * 1.12, sc * 0.86, sc * 1.12);
    dummy.updateMatrix();
    canopyLowerInst.setMatrixAt(idx, dummy.matrix);
    canopyLowerInst.setColorAt(idx, new THREE.Color(greens[idx % greens.length]));

    dummy.position.set(tx + 0.45 * sc, 5.1 * sc, tz - 0.35 * sc);
    dummy.scale.set(sc * 0.95, sc * 0.82, sc * 0.95);
    dummy.updateMatrix();
    canopyUpperInst.setMatrixAt(idx, dummy.matrix);
    canopyUpperInst.setColorAt(idx, new THREE.Color(greens[(idx + 1) % greens.length]));
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyLowerInst.instanceMatrix.needsUpdate = true;
  canopyUpperInst.instanceMatrix.needsUpdate = true;
  if (canopyLowerInst.instanceColor) canopyLowerInst.instanceColor.needsUpdate = true;
  if (canopyUpperInst.instanceColor) canopyUpperInst.instanceColor.needsUpdate = true;
  root.add(trunkInst, canopyLowerInst, canopyUpperInst);

  // 10. GROUNDED 3D MISSION KIOSKS & INTERACTIVE HOTSPOT BEACONS
  const hotspotMarkers: BuiltHotspotMarker[] = [];
  const shadowTex = createContactShadowTexture();

  for (const zone of HUE03_HOTSPOTS_3D) {
    const group = new THREE.Group();
    group.position.set(zone.position.x, 0, zone.position.z);

    // Glowing heritage ground ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(zone.accentColor),
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.55, 28), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.05;
    group.add(ringMesh);

    if (!zone.isGuide) {
      // Sculpted wooden heritage display pedestal / kiosk
      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.05, 1.3),
        mats.darkTimber,
      );
      pedestal.position.y = 0.52;
      pedestal.castShadow = true;
      group.add(pedestal);

      const topTable = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.14, 1.55),
        mats.royalPath,
      );
      topTable.position.y = 1.1;
      group.add(topTable);

      // Decorative lantern cap posts
      for (const sx of [-0.95, 0.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.7, 8), mats.vermilionWood);
        post.position.set(sx, 1.85, -0.58);
        group.add(post);
      }
      // Small canopy roof over kiosk
      const miniRoof = createCurvedImperialRoof(2.8, 2.0, 0.65, mats.yellowRoofTile, mats.goldTrim);
      miniRoof.position.set(0, 2.68, -0.2);
      group.add(miniRoof);
    }

    // Floating crystalline diamond beacon above landmark
    const beaconMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(zone.accentColor),
      emissive: new THREE.Color(zone.accentColor),
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.4,
    });
    const beaconMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), beaconMat);
    beaconMesh.position.y = zone.isGuide ? 2.65 : 3.95;
    group.add(beaconMesh);

    // Grounded signage plate
    const signTex = createSignCanvasTexture({
      title: zone.shortLabel,
      bg: '#fff9ec',
      fg: '#243a36',
      border: zone.accentColor,
      width: 512,
      height: 116,
    });
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.74),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }),
    );
    signBoard.position.y = zone.isGuide ? 3.45 : 4.75;
    group.add(signBoard);

    // Invisible spacious raycast collider cylinder for effortless click picking
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 1.8, 4.6, 10),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.position.y = 2.3;
    hitMesh.userData = { zoneId: zone.zoneId };
    group.add(hitMesh);

    // Ground shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 3.0),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);

    root.add(group);
    hotspotMarkers.push({ zone, group, ringMesh, beaconMesh, hitMesh });
  }

  return {
    root,
    groundPickMeshes,
    hotspotMarkers,
    waterTexture: mats.waterTexture,
  };
}

/**
 * Builds a grounded stylized 3D explorer or heritage NPC actor with articulated limbs
 * and bottom-center contact shadow (feet touch Y = 0 exactly).
 */
export function buildStylized3DActor(opts: {
  shirtColor: number;
  pantsColor: number;
  skinColor?: number;
  hairColor?: number;
  trimColor?: number;
  isGuide?: boolean;
  scale?: number;
}): {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
} {
  const {
    shirtColor,
    pantsColor,
    skinColor = 0xf2c8a4,
    hairColor = 0x2b1e17,
    trimColor = 0xf5bf53,
    isGuide = false,
    scale = 1,
  } = opts;

  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.58 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.7 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.4 });

  // Soft contact shadow directly on Y = 0.02
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  // Articulated legs (pivoting at hip Y = 0.72)
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.72, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), pantsMat);
    leg.position.y = -0.32;
    leg.castShadow = true;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.34), shoeMat);
    shoe.position.set(0, -0.65, 0.05);
    pivot.add(shoe);
    group.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);

  // Torso (ao dai robe or student uniform)
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, isGuide ? 0.34 : 0.28, isGuide ? 0.92 : 0.68, 12),
    shirtMat,
  );
  torso.position.y = isGuide ? 1.02 : 1.06;
  torso.castShadow = true;
  group.add(torso);

  // Collar / scarf trim
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.41;
  group.add(collar);

  // Backpack for student explorers
  if (!isGuide) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.2), trimMat);
    pack.position.set(0, 1.08, -0.28);
    pack.castShadow = true;
    group.add(pack);
  }

  // Arms pivoting at shoulder Y = 1.34
  const makeArm = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.34, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.36, 4, 8), shirtMat);
    arm.position.y = -0.22;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
    hand.position.y = -0.45;
    pivot.add(hand);
    group.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-0.34);
  const rightArm = makeArm(0.34);

  // Head + Hair Cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), skinMat);
  head.position.y = 1.72;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.295, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hair.position.y = 1.75;
  group.add(hair);

  // Crisp expressive eyes facing +Z
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c1410 });
  for (const ex of [-0.095, 0.095]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eye.position.set(ex, 1.72, 0.25);
    group.add(eye);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm };
}
