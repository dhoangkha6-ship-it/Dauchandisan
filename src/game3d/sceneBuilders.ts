/**
 * V19.0 Data-Driven 3D World Builders
 * Constructs authentic First-Person 3D scenes for:
 *  - FPT School Huế: Main Lobby (`fpt_lobby`), Library Gamma 1.01 (`fpt_library`), Outdoor Campus & Pickup (`fpt_campus`)
 *  - Flagship HUE-03 Imperial City (`HUE-03`) with Cửa Ngăn, Moat, Ngọ Môn, Lầu Ngũ Phụng & 4 Independent 3D Service Booths
 *  - Dedicated 3D worlds for all remaining stations (`HUE-01`, `HUE-02`, `HUE-04`, `HUE-05`, `HUE-06`, `HUE-07`, `HUE-08`)
 */
import * as THREE from 'three';
import {
  FPT_CAMPUS_REFERENCES,
  HUE03_SERVICE_REFERENCES,
  STATION_EDUCATIONAL_GALLERIES,
  STATION_VERIFIED_BACKDROPS,
} from '../world/assets/dauChanAssetCatalog';
import {
  createFramedPhotoExhibitMesh,
  createSignPlaqueMesh,
  type MaterialBank,
} from './materials';
import {
  createBookshelf3D,
  createFptShuttleBus3D,
  createHue03ServicePavilion3D,
  createHueTree3D,
  createMissionPedestal3D,
  createNpcAvatar3D,
} from './proceduralModels';
import type {
  AabbCollider,
  GameWorldSceneDef,
  PhotoExhibitDef,
  WorldInteractableDef,
  WorldNpcDef,
} from './types';

export interface StationMissionDescriptor {
  missionId: string;
  label: string;
  completed: boolean;
  locked?: boolean;
}

export interface BuiltWorldScene {
  def: GameWorldSceneDef;
  root: THREE.Group;
  npcGroups: Map<string, THREE.Group>;
  animatedBeacons: THREE.Object3D[];
  waterMeshes: THREE.Mesh[];
}

function addWallBox(
  root: THREE.Group,
  colliders: AabbCollider[],
  id: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  kind: AabbCollider['kind'] = 'WALL',
  addCollider = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  mesh.castShadow = h > 1.2;
  root.add(mesh);
  if (addCollider) {
    colliders.push({
      id,
      minX: x - w * 0.5,
      maxX: x + w * 0.5,
      minZ: z - d * 0.5,
      maxZ: z + d * 0.5,
      kind,
    });
  }
  return mesh;
}

/**
 * Helper to place perimeter natural foliage + extended terrain so outdoor scenes never look
 * boxed inside floating walls in an empty void.
 */
function addOutdoorHorizonPerimeter(
  root: THREE.Group,
  mats: MaterialBank,
  radius: number,
  treeCount: number,
  foliageHex = 0x3b7644,
): void {
  // Extended distant ground meadow
  const farGround = new THREE.Mesh(new THREE.PlaneGeometry(radius * 5.2, radius * 5.2), mats.groundGrass);
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.y = -0.04;
  farGround.receiveShadow = true;
  root.add(farGround);

  // Perimeter tree ring
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const dist = radius + 2.5 + ((i * 7) % 5);
    const tree = createHueTree3D(0.95 + ((i * 3) % 4) * 0.14, foliageHex);
    tree.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    root.add(tree);
  }
}

/**
 * Shear-free authentic Vietnamese / Hue imperial hipped roof.
 * Rotates the 4-sided pyramid/frustum 45deg INSIDE an unrotated parent group so rectangular
 * width/depth scaling never shears the roof diagonally!
 */
function createHueHippedRoof(
  width: number,
  depth: number,
  height: number,
  roofMat: THREE.Material,
  ridgeMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const baseRadius = Math.SQRT1_2; // Inscribed unit square = 1x1 when rotated 45deg
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 0.34, baseRadius, height, 4),
    roofMat,
  );
  body.rotation.y = Math.PI / 4;
  body.position.y = height * 0.5;

  const scaler = new THREE.Group();
  scaler.scale.set(width, 1, depth);
  scaler.add(body);
  group.add(scaler);

  // Decorative imperial horizontal ridge beam + corner eaves trim
  const ridgeLen = Math.max(0.8, width * 0.42);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(ridgeLen, 0.22, 0.26), ridgeMat);
  ridge.position.y = height + 0.08;
  group.add(ridge);

  for (const sx of [-ridgeLen * 0.5, ridgeLen * 0.5]) {
    const finial = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.24), ridgeMat);
    finial.position.set(sx, height + 0.22, 0);
    group.add(finial);
  }

  return group;
}

/* ============================================================================
 * 1. FPT SCHOOL HUẾ — STARTING WORLD (`fpt_lobby`, `fpt_library`, `fpt_campus`)
 * ========================================================================== */

export function buildFptSchoolWorld3D(
  subScene: 'fpt_lobby' | 'fpt_library' | 'fpt_campus',
  mats: MaterialBank,
  textureLoader: THREE.TextureLoader,
  anisotropy: number,
  options: { passportReceived: boolean; onTextureLoaded?: () => void },
): BuiltWorldScene {
  const root = new THREE.Group();
  const colliders: AabbCollider[] = [];
  const npcs: WorldNpcDef[] = [];
  const interactables: WorldInteractableDef[] = [];
  const exhibits: PhotoExhibitDef[] = [];
  const npcGroups = new Map<string, THREE.Group>();
  const animatedBeacons: THREE.Object3D[] = [];
  const waterMeshes: THREE.Mesh[] = [];

  if (subScene === 'fpt_lobby') {
    // ── FPT SCHOOL HUẾ MAIN LOBBY (Default Spawn Point!) ──
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), mats.floorCreamTile);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    root.add(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), mats.wallPlasterWarm);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 4.6;
    root.add(ceiling);

    // Outer walls with real framed doorway openings:
    // North wall (z = -9): Honor Board + Nov 20 Floral Stage
    addWallBox(root, colliders, 'lobby_wall_north', 0, 2.3, -9, 24, 4.6, 0.4, mats.wallPlasterWarm);
    // East wall (x = 12): Sunlit floor-to-ceiling windows
    addWallBox(root, colliders, 'lobby_wall_east', 12, 2.3, 0, 0.4, 4.6, 18, mats.glassPanel);
    // West wall (x = -12) with REAL 3m doorway opening (z = -2.2..0.8) into Thư viện Gamma 1.01
    addWallBox(root, colliders, 'lobby_wall_west_n', -12, 2.3, -5.6, 0.4, 4.6, 6.8, mats.wallPlasterWarm);
    addWallBox(root, colliders, 'lobby_wall_west_s', -12, 2.3, 5.0, 0.4, 4.6, 8.0, mats.wallPlasterWarm);
    // Door jambs framing Library Glass Entrance
    addWallBox(root, colliders, 'lib_door_jamb_top', -11.95, 3.8, -0.7, 0.48, 1.6, 3.2, mats.heritageJadeAccent, 'WALL', false);
    const libSign = createSignPlaqueMesh('THƯ VIỆN GAMMA 1.01', '[E] BƯỚC VÀO THƯ VIỆN NHẬN HỘ CHIẾU', 3.1, 0.58, '#174E42', '#FFF9EB', '#F2C15A');
    libSign.rotation.y = Math.PI / 2;
    libSign.position.set(-11.68, 3.45, -0.7);
    root.add(libSign);

    // South wall (z = 9) with REAL 3.6m Main Glass Exit to Campus & Shuttle Pickup
    addWallBox(root, colliders, 'lobby_wall_south_w', -6.9, 2.3, 9, 10.2, 4.6, 0.4, mats.glassPanel);
    addWallBox(root, colliders, 'lobby_wall_south_e', 6.9, 2.3, 9, 10.2, 4.6, 0.4, mats.glassPanel);
    const exitSign = createSignPlaqueMesh('RA SÂN TRƯỜNG & ĐIỂM ĐÓN XE FPT', '[E] RA KHUÔN VIÊN TRƯỜNG', 3.4, 0.56, '#EF6C21', '#FFFFFF', '#FFF1D4');
    exitSign.rotation.y = Math.PI;
    exitSign.position.set(0, 3.45, 8.7);
    root.add(exitSign);

    // Central FPT Orange Emblem Column & Reception INFORMATION Desk
    addWallBox(root, colliders, 'fpt_info_desk', 3.8, 0.58, -4.6, 4.4, 1.16, 1.15, mats.woodNaturalOak, 'FURNITURE');
    const fptBand = new THREE.Mesh(new THREE.BoxGeometry(4.44, 0.24, 1.18), mats.fptOrangeAccent);
    fptBand.position.set(3.8, 0.92, -4.6);
    root.add(fptBand);
    const infoSign = createSignPlaqueMesh('QUẦY INFORMATION · FPT SCHOOL HUẾ', 'ĐIỂM KHỞI HÀNH DẤU CHÂN DI SẢN', 3.2, 0.52, '#EF6C21', '#FFFFFF', '#FFE8BD');
    infoSign.position.set(3.8, 2.45, -8.72);
    root.add(infoSign);

    // F-Star Corner (Northwest zone)
    addWallBox(root, colliders, 'fstar_stage', -7.2, 0.16, -6.4, 5.2, 0.32, 3.4, mats.heritageJadeAccent, 'FURNITURE');
    const fstarSign = createSignPlaqueMesh('F-STAR CORNER', 'GÓC SÁNG TẠO & VINH DANH HỌC SINH FPT', 3.0, 0.52, '#1C4B82', '#FFF9EE', '#F7C95C');
    fstarSign.position.set(-7.2, 2.65, -8.72);
    root.add(fstarSign);

    // Grand Piano (composite 4-part)
    const pianoGroup = new THREE.Group();
    const pianoBody = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 1.35), mats.woodDarkLacquer);
    pianoBody.position.y = 0.88;
    const pianoKeys = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.3), mats.wallPlasterWarm);
    pianoKeys.position.set(0, 0.78, 0.65);
    const pianoLid = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 1.2), mats.woodDarkLacquer);
    pianoLid.position.set(0, 1.38, -0.08);
    pianoLid.rotation.x = 0.28;
    pianoGroup.add(pianoBody, pianoKeys, pianoLid);
    for (const [lx, lz] of [[-0.7, -0.5], [0.7, -0.5], [0, 0.5]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.72, 8), mats.woodDarkLacquer);
      leg.position.set(lx, 0.36, lz);
      pianoGroup.add(leg);
    }
    pianoGroup.position.set(-6.4, 0, 3.6);
    root.add(pianoGroup);
    colliders.push({ id: 'grand_piano', minX: -7.4, maxX: -5.4, minZ: 2.7, maxZ: 4.5, kind: 'FURNITURE' });

    // Chess Table (composite)
    const chessTable = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.76, 1.2), mats.woodNaturalOak);
    chessTable.position.set(6.8, 0.38, 2.8);
    const chessBoard = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.68), mats.woodDarkLacquer);
    chessBoard.position.set(6.8, 0.78, 2.8);
    root.add(chessTable, chessBoard);
    colliders.push({ id: 'chess_table', minX: 6.1, maxX: 7.5, minZ: 2.1, maxZ: 3.5, kind: 'FURNITURE' });

    // Authentic Framed Photos from `01 truong fpt/` on Lobby walls
    const lobbyPhotos = FPT_CAMPUS_REFERENCES.slice(1, 5);
    lobbyPhotos.forEach((entry, idx) => {
      const ex: PhotoExhibitDef = {
        id: `lobby_exhibit_${idx}`,
        title: entry.title,
        caption: entry.caption,
        photoUrl: entry.publicUrl,
        position: { x: -4.2 + idx * 3.4, y: 1.95, z: -8.72 },
        rotationY: 0,
        width: 2.35,
        height: 1.48,
        interactableId: 'open_fpt_gallery',
      };
      exhibits.push(ex);
    });

    // NPCs in Lobby: Teacher Guide + Robot DẤU
    npcs.push(
      {
        id: 'npc_teacher_lobby',
        name: 'Cô giáo hướng dẫn',
        roleLabel: 'FPT School Huế',
        archetype: 'TEACHER',
        position: { x: 2.4, y: 0, z: -2.4 },
        facingYaw: -0.35,
        outfitColor: 0xef6c21,
        accentColor: 0x1c5947,
        interactableId: 'teacher_guide',
      },
      {
        id: 'npc_robot_dau_lobby',
        name: 'Robot DẤU',
        roleLabel: 'Bạn đồng hành AI',
        archetype: 'ROBOT_DAU',
        position: { x: -2.2, y: 0, z: -2.8 },
        facingYaw: 0.45,
        outfitColor: 0x1c5947,
        accentColor: 0xef6c21,
        interactableId: 'robot_dau',
      },
    );

    interactables.push(
      {
        id: 'teacher_guide',
        kind: 'NPC',
        label: 'Cô giáo hướng dẫn',
        promptText: '[E] Trò chuyện với Cô giáo hướng dẫn',
        position: { x: 2.4, y: 1.3, z: -2.4 },
        interactionRadius: 3.8,
      },
      {
        id: 'robot_dau',
        kind: 'NPC',
        label: 'Robot DẤU',
        promptText: '[E] Nghe Robot DẤU hướng dẫn điều khiển',
        position: { x: -2.2, y: 1.1, z: -2.8 },
        interactionRadius: 3.6,
      },
      {
        id: 'door_to_library',
        kind: 'DOOR',
        label: 'Cửa Thư viện Gamma 1.01',
        promptText: '[E] Mở cửa bước vào Thư viện Gamma 1.01',
        position: { x: -11.4, y: 1.5, z: -0.7 },
        interactionRadius: 3.6,
      },
      {
        id: 'door_to_campus',
        kind: 'DOOR',
        label: 'Cửa chính ra Sân trường & Điểm đón xe',
        promptText: '[E] Bước ra Sân trường & Điểm đón xe FPT',
        position: { x: 0, y: 1.5, z: 8.2 },
        interactionRadius: 3.8,
      },
      {
        id: 'open_fpt_gallery',
        kind: 'EXHIBIT',
        label: 'Bảng ảnh thật FPT School Huế',
        promptText: '[E] Quan sát bộ ảnh thật FPT School Huế (8 ảnh)',
        position: { x: -0.8, y: 1.8, z: -8.2 },
        interactionRadius: 4.0,
      },
    );

    const def: GameWorldSceneDef = {
      sceneId: 'fpt_lobby',
      title: 'Sảnh chính FPT School Huế',
      subtitle: 'Khởi đầu hành trình · Tầng 1 Khối Gamma',
      environmentType: 'INDOOR_SCHOOL',
      spawnPoint: { x: 0, y: 0, z: 4.2, yaw: 0 }, // Facing North directly toward Reception, Teacher & Robot DẤU!
      bounds: { minX: -11.5, maxX: 11.5, minZ: -8.6, maxZ: 8.6 },
      skyColor: 0xdbeff8,
      fogColor: 0xf4eee0,
      fogNear: 18,
      fogFar: 48,
      sunColor: 0xfff5de,
      sunIntensity: 1.5,
      hemiSkyColor: 0xe6f3ff,
      hemiGroundColor: 0xc2b295,
      hemiIntensity: 0.9,
      colliders,
      npcs,
      interactables,
      exhibits,
      portals: [],
    };
    return finalizeBuiltScene(def, root, npcGroups, animatedBeacons, waterMeshes, mats, textureLoader, anisotropy, options.onTextureLoaded);
  }

  if (subScene === 'fpt_library') {
    // ── THƯ VIỆN GAMMA 1.01 (Librarian & Heritage Passport Issuance!) ──
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), mats.floorWoodPlank);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    root.add(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), mats.wallPlasterWarm);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 4.2;
    root.add(ceiling);

    // Walls
    addWallBox(root, colliders, 'lib_wall_n', 0, 2.1, -8, 20, 4.2, 0.4, mats.wallPlasterWarm);
    addWallBox(root, colliders, 'lib_wall_s', 0, 2.1, 8, 20, 4.2, 0.4, mats.wallPlasterWarm);
    addWallBox(root, colliders, 'lib_wall_w', -10, 2.1, 0, 0.4, 4.2, 16, mats.glassPanel);
    // East wall with doorway back to Lobby
    addWallBox(root, colliders, 'lib_wall_e_n', 10, 2.1, -4.8, 0.4, 4.2, 6.4, mats.wallPlasterWarm);
    addWallBox(root, colliders, 'lib_wall_e_s', 10, 2.1, 4.8, 0.4, 4.2, 6.4, mats.wallPlasterWarm);

    const backLobbySign = createSignPlaqueMesh('QUAY LẠI SẢNH CHÍNH', '[E] BƯỚC RA SẢNH FPT', 2.8, 0.54, '#174E42', '#FFF9EB', '#F2C15A');
    backLobbySign.rotation.y = -Math.PI / 2;
    backLobbySign.position.set(9.72, 3.2, 0);
    root.add(backLobbySign);

    // Bookshelves anchored flush along North & South walls
    for (let i = -3; i <= 3; i += 2) {
      const shelfN = createBookshelf3D(mats, 2.4);
      shelfN.position.set(i * 1.45, 0, -7.52);
      root.add(shelfN);
      colliders.push({
        id: `shelf_n_${i}`,
        minX: i * 1.45 - 1.25,
        maxX: i * 1.45 + 1.25,
        minZ: -7.8,
        maxZ: -7.1,
        kind: 'FURNITURE',
      });
    }

    // Reading Tables with Wooden Legs, Chairs, Open Books & Warm Reading Lamps (center-south)
    for (const tx of [-3.2, 2.4]) {
      const tableGroup = new THREE.Group();
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.3), mats.woodNaturalOak);
      top.position.y = 0.76;
      tableGroup.add(top);
      for (const [lx, lz] of [[-1.12, -0.52], [1.12, -0.52], [-1.12, 0.52], [1.12, 0.52]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.74, 0.09), mats.woodDarkLacquer);
        leg.position.set(lx, 0.37, lz);
        tableGroup.add(leg);
      }
      // Open heritage notebook + brass desk lamp on top of table
      const openBook = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.04, 0.32),
        new THREE.MeshStandardMaterial({ color: 0xf9f3e3, roughness: 0.85 }),
      );
      openBook.position.set(-0.55, 0.83, 0.08);
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.06, 10), mats.brassMetal);
      lampBase.position.set(0.75, 0.84, -0.18);
      const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8), mats.brassMetal);
      lampStem.position.set(0.75, 1.03, -0.18);
      const lampShade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.18, 0.18, 12),
        new THREE.MeshStandardMaterial({ color: 0x1d6a52, emissive: 0x184e3c, emissiveIntensity: 0.4, roughness: 0.35 }),
      );
      lampShade.position.set(0.75, 1.24, -0.18);
      tableGroup.add(openBook, lampBase, lampStem, lampShade);

      // Two chairs tucked along table sides
      for (const cx of [-0.65, 0.65]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), mats.fptOrangeAccent);
        seat.position.set(cx, 0.45, -0.82);
        const backRest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.06), mats.woodDarkLacquer);
        backRest.position.set(cx, 0.68, -1.03);
        tableGroup.add(seat, backRest);
      }

      tableGroup.position.set(tx, 0, 3.6);
      root.add(tableGroup);
      colliders.push({
        id: `read_table_${tx}`,
        minX: tx - 1.35,
        maxX: tx + 1.35,
        minZ: 2.55,
        maxZ: 4.35,
        kind: 'FURNITURE',
      });
    }

    // Warm Ceiling Light Panels + FPT Orange Architectural Ribbing
    const lightPanelMat = new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xffe6b3,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    for (const lx of [-5.2, 0, 5.2]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.72), lightPanelMat);
      panel.position.set(lx, 4.14, 0);
      root.add(panel);
    }

    // Librarian Counter (West-Center) with FPT Orange Accent Strip
    addWallBox(root, colliders, 'librarian_desk', -4.2, 0.55, -2.2, 3.4, 1.1, 1.1, mats.woodDarkLacquer, 'FURNITURE');
    const deskStripe = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.16, 1.14), mats.fptOrangeAccent);
    deskStripe.position.set(-4.2, 0.94, -2.2);
    root.add(deskStripe);

    const libBanner = createSignPlaqueMesh(
      'QUẦY CÔ THỦ THƯ · THƯ VIỆN GAMMA 1.01',
      options.passportReceived ? 'ĐÃ CẤP HỘ CHIẾU DI SẢN' : '[E] GẶP CÔ THỦ THƯ NHẬN HỘ CHIẾU DI SẢN',
      3.5,
      0.56,
      '#1C5947',
      '#FFF9EB',
      '#F3C659',
    );
    libBanner.rotation.y = Math.PI / 2;
    libBanner.position.set(-3.2, 2.55, -2.2);
    root.add(libBanner);

    // Framed library authentic photos facing directly into the room!
    const libPhoto1 = FPT_CAMPUS_REFERENCES[4] || FPT_CAMPUS_REFERENCES[0];
    const libPhoto2 = FPT_CAMPUS_REFERENCES[5] || FPT_CAMPUS_REFERENCES[1] || libPhoto1;
    exhibits.push(
      {
        id: 'lib_real_photo_west',
        title: libPhoto1.title,
        caption: libPhoto1.caption,
        photoUrl: libPhoto1.publicUrl,
        position: { x: -9.72, y: 1.95, z: 1.6 },
        rotationY: Math.PI / 2,
        width: 2.8,
        height: 1.7,
        interactableId: 'open_fpt_gallery',
      },
      {
        id: 'lib_real_photo_south',
        title: libPhoto2.title,
        caption: libPhoto2.caption,
        photoUrl: libPhoto2.publicUrl,
        position: { x: 4.5, y: 1.95, z: 7.72 },
        rotationY: Math.PI,
        width: 2.8,
        height: 1.7,
        interactableId: 'open_fpt_gallery',
      },
    );

    npcs.push({
      id: 'npc_librarian',
      name: 'Cô Thủ thư',
      roleLabel: 'Thư viện Gamma 1.01',
      archetype: 'LIBRARIAN',
      position: { x: -4.2, y: 0, z: -3.2 },
      facingYaw: 0.25,
      outfitColor: 0x5c3d82,
      accentColor: 0xf4c659,
      interactableId: 'librarian_passport',
    });

    interactables.push(
      {
        id: 'librarian_passport',
        kind: 'NPC',
        label: 'Cô Thủ thư Thư viện Gamma 1.01',
        promptText: options.passportReceived
          ? '[E] Trò chuyện với Cô Thủ thư & xem Hộ chiếu Di sản'
          : '[E] Gặp Cô Thủ thư để nhận Hộ chiếu Di sản',
        position: { x: -4.2, y: 1.3, z: -2.2 },
        interactionRadius: 4.2,
      },
      {
        id: 'door_back_lobby',
        kind: 'DOOR',
        label: 'Cửa kính về Sảnh chính',
        promptText: '[E] Mở cửa quay lại Sảnh chính FPT School Huế',
        position: { x: 9.2, y: 1.5, z: 0 },
        interactionRadius: 3.8,
      },
      {
        id: 'open_fpt_gallery',
        kind: 'EXHIBIT',
        label: 'Tư liệu ảnh thật Thư viện & Trường FPT',
        promptText: '[E] Xem bộ ảnh thật Thư viện & FPT School Huế',
        position: { x: 4.5, y: 1.8, z: 7.0 },
        interactionRadius: 3.8,
      },
    );

    const def: GameWorldSceneDef = {
      sceneId: 'fpt_library',
      title: 'Thư viện Gamma 1.01 — FPT School Huế',
      subtitle: 'Nơi cấp Hộ chiếu Di sản & Sổ tay Khám phá',
      environmentType: 'INDOOR_SCHOOL',
      spawnPoint: { x: 7.2, y: 0, z: 0, yaw: Math.PI / 2 }, // Facing West directly toward Librarian Counter!
      bounds: { minX: -9.5, maxX: 9.5, minZ: -7.5, maxZ: 7.5 },
      skyColor: 0xdfeff7,
      fogColor: 0xf3ecdc,
      fogNear: 16,
      fogFar: 42,
      sunColor: 0xfff0cc,
      sunIntensity: 1.35,
      hemiSkyColor: 0xf0f6ff,
      hemiGroundColor: 0x9c7b55,
      hemiIntensity: 0.92,
      colliders,
      npcs,
      interactables,
      exhibits,
      portals: [],
    };
    return finalizeBuiltScene(def, root, npcGroups, animatedBeacons, waterMeshes, mats, textureLoader, anisotropy, options.onTextureLoaded);
  }

  // ── FPT SCHOOL HUẾ OUTDOOR CAMPUS, GATEHOUSE & SHUTTLE PICKUP (`fpt_campus`) ──
  addOutdoorHorizonPerimeter(root, mats, 26, 20, 0x458049);

  // Stone Courtyard & Asphalt Roadway along South Gate
  const courtyard = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), mats.floorStoneCourtyard);
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.position.y = 0.01;
  courtyard.receiveShadow = true;
  root.add(courtyard);

  const pickupRoad = new THREE.Mesh(new THREE.PlaneGeometry(48, 7.5), mats.roadAsphalt);
  pickupRoad.rotation.x = -Math.PI / 2;
  pickupRoad.position.set(0, 0.025, 13.5);
  pickupRoad.receiveShadow = true;
  root.add(pickupRoad);

  // FPT School Main Building Facade (North side, z = -11)
  addWallBox(root, colliders, 'fpt_facade_w', -9.2, 4.2, -11.5, 14, 8.4, 3.2, mats.wallPlasterWarm, 'BUILDING');
  addWallBox(root, colliders, 'fpt_facade_e', 9.2, 4.2, -11.5, 14, 8.4, 3.2, mats.wallPlasterWarm, 'BUILDING');
  addWallBox(root, colliders, 'fpt_facade_top', 0, 6.2, -11.5, 4.6, 4.4, 3.2, mats.fptOrangeAccent, 'BUILDING', false);
  const schoolSign = createSignPlaqueMesh('TRƯỜNG TH, THCS & THPT FPT HUẾ', 'KHU ĐÔ THỊ MỚI AN VÂN DƯƠNG', 6.4, 1.05, '#EF6C21', '#FFFFFF', '#FFF2D6');
  schoolSign.position.set(0, 5.4, -9.85);
  root.add(schoolSign);

  // Main Campus Arch Gate + Security Gatehouse
  addWallBox(root, colliders, 'gate_pillar_w', -5.2, 2.6, 8.6, 1.1, 5.2, 1.1, mats.fptOrangeAccent, 'BUILDING');
  addWallBox(root, colliders, 'gate_pillar_e', 5.2, 2.6, 8.6, 1.1, 5.2, 1.1, mats.fptOrangeAccent, 'BUILDING');
  addWallBox(root, colliders, 'gate_beam', 0, 4.9, 8.6, 11.6, 0.72, 1.0, mats.heritageJadeAccent, 'BUILDING', false);
  addWallBox(root, colliders, 'guard_house', -8.8, 1.5, 7.8, 3.2, 3.0, 2.8, mats.wallPlasterWarm, 'BUILDING');

  // Parked Composite 3D FPT School Shuttle at Pickup Zone!
  const shuttleBus = createFptShuttleBus3D(mats);
  shuttleBus.rotation.y = Math.PI / 2;
  shuttleBus.position.set(7.6, 0, 12.6);
  root.add(shuttleBus);
  colliders.push({ id: 'fpt_shuttle_bus', minX: 4.1, maxX: 11.1, minZ: 11.2, maxZ: 14.0, kind: 'BUILDING' });

  const pickupSign = createSignPlaqueMesh('ĐIỂM ĐÓN XE FPT SCHOOL HUẾ', '[E] CHỌN PHƯƠNG TIỆN & KHỞI HÀNH ĐI HUẾ', 3.4, 0.65, '#194D3E', '#FFF9EB', '#F4C659');
  pickupSign.position.set(4.5, 2.2, 9.6);
  root.add(pickupSign);

  // Authentic FPT Campus Overview Photo Board
  exhibits.push({
    id: 'campus_real_overview',
    title: FPT_CAMPUS_REFERENCES[0].title,
    caption: FPT_CAMPUS_REFERENCES[0].caption,
    photoUrl: FPT_CAMPUS_REFERENCES[0].publicUrl,
    position: { x: 8.8, y: 1.9, z: 2.2 },
    rotationY: -Math.PI / 2.6,
    width: 2.8,
    height: 1.75,
    interactableId: 'open_fpt_gallery',
  });

  npcs.push({
    id: 'npc_guard',
    name: 'Chú Bảo vệ',
    roleLabel: 'Cổng chính FPT School Huế',
    archetype: 'GUARD',
    position: { x: -6.4, y: 0, z: 7.6 },
    facingYaw: 0.75,
    outfitColor: 0x2d587c,
    accentColor: 0xf4c659,
    interactableId: 'guard_gate',
  });

  interactables.push(
    {
      id: 'vehicle_pickup_zone',
      kind: 'VEHICLE_PICKUP',
      label: 'Xe đưa đón FPT & Điểm khởi hành',
      promptText: '[E] Chọn điểm đến & Lên xe khám phá 8 trạm Di sản Huế',
      position: { x: 5.5, y: 1.5, z: 10.6 },
      interactionRadius: 5.2,
    },
    {
      id: 'guard_gate',
      kind: 'NPC',
      label: 'Chú Bảo vệ Cổng trường',
      promptText: '[E] Trò chuyện với Chú Bảo vệ Cổng trường',
      position: { x: -6.4, y: 1.3, z: 7.6 },
      interactionRadius: 3.8,
    },
    {
      id: 'door_back_lobby',
      kind: 'DOOR',
      label: 'Cửa chính vào Sảnh FPT School Huế',
      promptText: '[E] Bước vào Sảnh chính FPT School Huế',
      position: { x: 0, y: 1.5, z: -9.5 },
      interactionRadius: 4.0,
    },
    {
      id: 'open_fpt_gallery',
      kind: 'EXHIBIT',
      label: 'Toàn cảnh FPT School Huế',
      promptText: '[E] Xem bộ ảnh thật FPT School Huế',
      position: { x: 8.2, y: 1.8, z: 2.2 },
      interactionRadius: 4.0,
    },
  );

  const def: GameWorldSceneDef = {
    sceneId: 'fpt_campus',
    title: 'Khuôn viên & Điểm đón xe FPT School Huế',
    subtitle: 'Sân trường · Cổng chính · Bến xe đưa đón học sinh',
    environmentType: 'OUTDOOR_CAMPUS',
    spawnPoint: { x: 0, y: 0, z: -5.8, yaw: Math.PI }, // Facing South toward Campus Gate & FPT Shuttle!
    bounds: { minX: -16, maxX: 16, minZ: -10.2, maxZ: 15.8 },
    skyColor: 0x9cd1ef,
    fogColor: 0xd5ebf7,
    fogNear: 28,
    fogFar: 92,
    sunColor: 0xfff4d6,
    sunIntensity: 1.75,
    hemiSkyColor: 0xbce3fa,
    hemiGroundColor: 0x738a5e,
    hemiIntensity: 0.92,
    colliders,
    npcs,
    interactables,
    exhibits,
    portals: [],
  };

  return finalizeBuiltScene(def, root, npcGroups, animatedBeacons, waterMeshes, mats, textureLoader, anisotropy, options.onTextureLoaded);
}

/* ============================================================================
 * 2. HUE-03 FLAGSHIP IMPERIAL CITY (`HUE-03`)
 * Cửa Ngăn Axis Archway → Moat → Kỳ Đài → Ngọ Môn Plaza → 4 Independent 3D Service Booths → Ngọ Môn & Lầu Ngũ Phụng
 * ========================================================================== */

export function buildHue03ImperialCityWorld3D(
  missions: readonly StationMissionDescriptor[],
  mats: MaterialBank,
  textureLoader: THREE.TextureLoader,
  anisotropy: number,
  onTextureLoaded?: () => void,
): BuiltWorldScene {
  const root = new THREE.Group();
  const colliders: AabbCollider[] = [];
  const npcs: WorldNpcDef[] = [];
  const interactables: WorldInteractableDef[] = [];
  const exhibits: PhotoExhibitDef[] = [];
  const npcGroups = new Map<string, THREE.Group>();
  const animatedBeacons: THREE.Object3D[] = [];
  const waterMeshes: THREE.Mesh[] = [];

  addOutdoorHorizonPerimeter(root, mats, 42, 26, 0x3b6e42);

  // Main Stone Ceremonial Axis & Ngọ Môn Plaza
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(46, 58), mats.floorStoneCourtyard);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.01, -4);
  plaza.receiveShadow = true;
  root.add(plaza);

  // ── 1. CỬA NGĂN APPROACH ARCHWAY (Player spawns just south of Cửa Ngăn and walks straight through along axis!) ──
  // Left & right thick brick bastions + overhead vaulted lintel (open 4.8m central corridor!)
  addWallBox(root, colliders, 'cua_ngan_left', -7.2, 2.8, 15.5, 9.6, 5.6, 3.8, mats.wallChamBrick, 'BUILDING');
  addWallBox(root, colliders, 'cua_ngan_right', 7.2, 2.8, 15.5, 9.6, 5.6, 3.8, mats.wallChamBrick, 'BUILDING');
  addWallBox(root, colliders, 'cua_ngan_arch_top', 0, 4.6, 15.5, 5.2, 2.2, 3.8, mats.wallChamBrick, 'BUILDING', false);
  const cuaNganSign = createSignPlaqueMesh('CỬA NGĂN · KINH THÀNH HUẾ', 'TRỤC CHÍNH DẪN VÀO QUẢNG TRƯỜNG NGỌ MÔN', 4.4, 0.72, '#6A231B', '#FFF7E4', '#E5B44A');
  cuaNganSign.position.set(0, 4.7, 17.46);
  root.add(cuaNganSign);

  // ── 2. HÀO NƯỚC (IMPERIAL MOAT) ON LEFT & RIGHT FLANKS WITH SOLID WATER COLLIDERS (Never walk on water!) ──
  const moatLeft = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), mats.waterSurface);
  moatLeft.rotation.x = -Math.PI / 2;
  moatLeft.position.set(-15.5, 0.03, -6);
  const moatRight = moatLeft.clone();
  moatRight.position.x = 15.5;
  root.add(moatLeft, moatRight);
  waterMeshes.push(moatLeft, moatRight);
  // Stone balustrades & water collision bounds
  addWallBox(root, colliders, 'moat_wall_left', -8.6, 0.55, -6, 0.45, 1.1, 16, mats.floorStoneCourtyard, 'WATER');
  addWallBox(root, colliders, 'moat_wall_right', 8.6, 0.55, -6, 0.45, 1.1, 16, mats.floorStoneCourtyard, 'WATER');

  // ── 3. NGỌ MÔN & LẦU NGŨ PHỤNG (Multi-tier composite Imperial Landmark straight ahead at z = -22!) ──
  // Massive U-shaped stone & ochre fortress base (with 5 portals)
  addWallBox(root, colliders, 'ngo_mon_base_center', 0, 2.5, -23.5, 22, 5.0, 5.2, mats.wallHeritageOchre, 'BUILDING');
  addWallBox(root, colliders, 'ngo_mon_wing_w', -12.5, 2.5, -18.5, 4.8, 5.0, 10.2, mats.wallHeritageOchre, 'BUILDING');
  addWallBox(root, colliders, 'ngo_mon_wing_e', 12.5, 2.5, -18.5, 4.8, 5.0, 10.2, mats.wallHeritageOchre, 'BUILDING');

  // 5 Arched Portal Recesses on Ngọ Môn facade
  for (let p = -2; p <= 2; p++) {
    const isCenter = p === 0;
    const arch = new THREE.Mesh(
      new THREE.BoxGeometry(isCenter ? 2.4 : 1.55, isCenter ? 3.4 : 2.6, 0.35),
      mats.woodDarkLacquer,
    );
    arch.position.set(p * 3.8, isCenter ? 1.7 : 1.3, -20.85);
    root.add(arch);
  }

  // Lầu Ngũ Phụng Upper Pavilion (Crimson colonnade + Authentic Shear-Free Two-Tier Golden Hue Roofs!)
  const upperHall = new THREE.Mesh(new THREE.BoxGeometry(16.4, 3.2, 4.4), mats.woodCrimsonColumn);
  upperHall.position.set(0, 6.6, -23.5);
  root.add(upperHall);

  const lowerCenterRoof = createHueHippedRoof(18.8, 6.4, 1.5, mats.roofImperialGold, mats.brassMetal);
  lowerCenterRoof.position.set(0, 8.15, -23.5);
  const upperCenterRoof = createHueHippedRoof(13.2, 4.4, 1.65, mats.roofImperialGold, mats.brassMetal);
  upperCenterRoof.position.set(0, 9.45, -23.5);
  root.add(lowerCenterRoof, upperCenterRoof);

  // Wing pavilions with crisp rectangular hipped terracotta roofs
  for (const wx of [-12.5, 12.5]) {
    const wHall = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.5, 8.6), mats.woodCrimsonColumn);
    wHall.position.set(wx, 6.25, -18.5);
    const wRoof = createHueHippedRoof(5.4, 10.4, 1.85, mats.roofTerracottaTile, mats.brassMetal);
    wRoof.position.set(wx, 7.45, -18.5);
    root.add(wHall, wRoof);
  }

  const ngoMonPlaque = createSignPlaqueMesh('NGỌ MÔN · LẦU NGŨ PHỤNG', 'HOÀNG THÀNH HUẾ · DI SẢN VĂN HÓA THẾ GIỚI', 5.8, 0.9, '#7B1F1B', '#FFF8E4', '#F3C859');
  ngoMonPlaque.position.set(0, 5.45, -20.75);
  root.add(ngoMonPlaque);

  // Distant Kỳ Đài (Flag Tower silhouette behind Cửa Ngăn to the South)
  const kyDaiBase = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 8), mats.wallChamBrick);
  kyDaiBase.position.set(0, 2.5, 31);
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 15, 10), mats.wallPlasterWarm);
  flagPole.position.set(0, 12.5, 31);
  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 2.1, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xda251d, roughness: 0.65 }),
  );
  flag.position.set(1.75, 18.4, 31);
  root.add(kyDaiBase, flagPole, flag);

  // ── 4. FOUR INDEPENDENT WALK-UP 3D SERVICE BOOTHS ON NGỌ MÔN PLAZA ──
  const servicePlacements: Array<{
    id: '03B_HATS' | '03C_AODAI' | '03E_TICKET' | '03F_VENDING';
    label: string;
    prompt: string;
    x: number;
    z: number;
    rotY: number;
    photoUrl: string;
  }> = [
    {
      id: '03B_HATS',
      label: 'Cửa hàng Nón lá Huế',
      prompt: '[E] Vào Cửa hàng Nón lá thử & mua nón',
      x: -11.5,
      z: 6.2,
      rotY: Math.PI / 2,
      photoUrl: HUE03_SERVICE_REFERENCES['03B_HATS'][0]?.publicUrl || '',
    },
    {
      id: '03C_AODAI',
      label: 'Tiệm thuê Áo dài Cố đô',
      prompt: '[E] Vào Tiệm Áo dài xem gương & thuê trang phục',
      x: -11.5,
      z: -0.5,
      rotY: Math.PI / 2,
      photoUrl: HUE03_SERVICE_REFERENCES['03C_AODAI'][0]?.publicUrl || '',
    },
    {
      id: '03E_TICKET',
      label: 'Quầy Vé Tham Quan Đại Nội',
      prompt: '[E] Tới Quầy vé nhận Vé học sinh (0 xu)',
      x: 11.5,
      z: 6.2,
      rotY: -Math.PI / 2,
      photoUrl: HUE03_SERVICE_REFERENCES['03E_TICKET'][0]?.publicUrl || '',
    },
    {
      id: '03F_VENDING',
      label: 'Máy bán nước tự động',
      prompt: '[E] Sử dụng Máy bán nước tự động & uống nước',
      x: 11.0,
      z: -0.2,
      rotY: -Math.PI / 2,
      photoUrl: HUE03_SERVICE_REFERENCES['03F_VENDING'][0]?.publicUrl || '',
    },
  ];

  for (const svc of servicePlacements) {
    const booth = createHue03ServicePavilion3D(svc.id, mats);
    booth.position.set(svc.x, 0, svc.z);
    booth.rotation.y = svc.rotY;
    root.add(booth);

    const halfW = svc.id === '03F_VENDING' ? 0.85 : 1.7;
    const halfD = svc.id === '03F_VENDING' ? 0.85 : 2.1;
    colliders.push({
      id: `collider_${svc.id}`,
      minX: svc.x - halfW,
      maxX: svc.x + halfW,
      minZ: svc.z - halfD,
      maxZ: svc.z + halfD,
      kind: 'BUILDING',
    });

    interactables.push({
      id: `service_${svc.id}`,
      kind: 'SERVICE',
      label: svc.label,
      promptText: svc.prompt,
      position: { x: svc.x + (svc.x < 0 ? 1.8 : -1.8), y: 1.4, z: svc.z },
      interactionRadius: 4.4,
      photoUrl: svc.photoUrl,
      payload: { serviceTab: svc.id },
    });
  }

  // ── 5. SIX INTERACTIVE MISSION PEDESTALS & AUTHENTIC FRAMED PHOTO EXHIBITS ──
  const pedestalCoords: Array<[number, number]> = [
    [-5.2, -13.2], // H03_M01 3-Ring Map
    [5.2, -13.2], // H03_M02 Motifs
    [-5.8, -17.4], // H03_M03 Artifacts
    [5.8, -17.4], // H03_M04 Dynasty Apparatus
    [-3.2, -9.2], // H03_M05 Nha Nhac
    [3.2, -9.2], // H03_M06 Conservation
  ];

  missions.forEach((m, idx) => {
    const [px, pz] = pedestalCoords[idx % pedestalCoords.length];
    const ped = createMissionPedestal3D(mats, `${m.missionId.replace('H03_', 'NV ')} · ${m.label}`, m.completed);
    ped.position.set(px, 0, pz);
    root.add(ped);
    const beacon = ped.getObjectByName('floatingBeacon');
    if (beacon) animatedBeacons.push(beacon);

    colliders.push({
      id: `ped_${m.missionId}`,
      minX: px - 0.55,
      maxX: px + 0.55,
      minZ: pz - 0.55,
      maxZ: pz + 0.55,
      kind: 'FURNITURE',
    });

    interactables.push({
      id: `mission_${m.missionId}`,
      kind: 'MISSION',
      label: m.label,
      promptText: m.completed
        ? `[E] Xem lại nhiệm vụ: ${m.label}`
        : `[E] Bắt đầu nhiệm vụ: ${m.label}`,
      position: { x: px, y: 1.4, z: pz },
      interactionRadius: 3.8,
      completed: m.completed,
      payload: { missionId: m.missionId },
    });
  });

  // Authentic Framed Photographs from `04 hoc lieu 45 nhiem vu/tram 3/`
  const tram3Gallery = STATION_EDUCATIONAL_GALLERIES['HUE-03'] || [];
  tram3Gallery.slice(0, 4).forEach((item, idx) => {
    const side = idx % 2 === 0 ? -1 : 1;
    const z = -11.5 - Math.floor(idx / 2) * 4.5;
    exhibits.push({
      id: `hue03_exhibit_${idx}`,
      title: item.title,
      caption: item.caption,
      photoUrl: item.publicUrl,
      position: { x: side * 7.6, y: 1.85, z },
      rotationY: side < 0 ? Math.PI / 2.2 : -Math.PI / 2.2,
      width: 2.3,
      height: 1.5,
      interactableId: 'open_station_gallery',
    });
  });

  // Heritage Guide NPC welcoming students at Ngọ Môn Plaza center
  npcs.push({
    id: 'npc_hue03_guide',
    name: 'Cô Hướng dẫn viên Đại Nội',
    roleLabel: 'Trạm 03 · Hoàng thành Huế',
    archetype: 'HERITAGE_GUIDE',
    position: { x: 0, y: 0, z: -5.5 },
    facingYaw: 0,
    outfitColor: 0x6b3b8c,
    accentColor: 0xf4c659,
    interactableId: 'station_guide_npc',
  });

  interactables.push(
    {
      id: 'station_guide_npc',
      kind: 'NPC',
      label: 'Cô Hướng dẫn viên Đại Nội',
      promptText: '[E] Trò chuyện với Cô Hướng dẫn viên Đại Nội',
      position: { x: 0, y: 1.3, z: -5.5 },
      interactionRadius: 4.2,
    },
    {
      id: 'open_station_gallery',
      kind: 'EXHIBIT',
      label: 'Triển lãm Tư liệu Ảnh thật Đại Nội Huế',
      promptText: '[E] Mở kho tư liệu ảnh thật & kính lúp hiện vật Đại Nội',
      position: { x: -7.2, y: 1.6, z: -11.5 },
      interactionRadius: 4.5,
    },
  );

  const def: GameWorldSceneDef = {
    sceneId: 'HUE-03',
    title: 'Trạm 03 · Đại Nội – Ngọ Môn Huế',
    subtitle: 'Cửa Ngăn → Quảng trường Ngọ Môn → Hoàng thành Huế',
    environmentType: 'IMPERIAL_CITY',
    // Spawn on central axis right in front of Cửa Ngăn looking straight North through the archway to Ngọ Môn!
    spawnPoint: { x: 0, y: 0, z: 18.6, yaw: 0 },
    bounds: { minX: -15.2, maxX: 15.2, minZ: -20.2, maxZ: 22.5 },
    skyColor: 0x92cae8,
    fogColor: 0xd9edf6,
    fogNear: 30,
    fogFar: 98,
    sunColor: 0xfff3d4,
    sunIntensity: 1.85,
    hemiSkyColor: 0xbce3f7,
    hemiGroundColor: 0x8d7d63,
    hemiIntensity: 0.9,
    colliders,
    npcs,
    interactables,
    exhibits,
    portals: [],
  };

  return finalizeBuiltScene(def, root, npcGroups, animatedBeacons, waterMeshes, mats, textureLoader, anisotropy, onTextureLoaded);
}

/* ============================================================================
 * 3. DEDICATED 3D WORLDS FOR STATIONS HUE-01, HUE-02, HUE-04..HUE-08
 * ========================================================================== */

interface Station3DThemeConfig {
  title: string;
  subtitle: string;
  guideName: string;
  guideRole: string;
  guideArchetype: WorldNpcDef['archetype'];
  guideOutfitHex: number;
  environmentType: GameWorldSceneDef['environmentType'];
  skyColor: number;
  fogColor: number;
  landmarkLabel: string;
  landmarkSubtitle: string;
  isIndoor?: boolean;
  hasRiver?: boolean;
}

const STATION_3D_CONFIGS: Record<string, Station3DThemeConfig> = {
  'HUE-01': {
    title: 'Trạm 01 · Tháp Phú Diên & Di chỉ Khảo cổ',
    subtitle: 'Không gian khảo cổ Chăm-pa & văn hóa Sa Huỳnh',
    guideName: 'Nhà khảo cổ học Minh Quân',
    guideRole: 'Trạm 01 · Tháp Phú Diên',
    guideArchetype: 'HERITAGE_GUIDE',
    guideOutfitHex: 0x8b5a2b,
    environmentType: 'HERITAGE_OUTDOOR',
    skyColor: 0x9bd2ee,
    fogColor: 0xe3efe8,
    landmarkLabel: 'THÁP CHĂM PHÚ DIÊN',
    landmarkSubtitle: 'DI TÍCH KIẾN TRÚC GẠCH CHĂM CỔ VEN BIỂN HUẾ',
  },
  'HUE-02': {
    title: 'Trạm 02 · Trung tâm Văn hóa Huyền Trân',
    subtitle: 'Theo dòng lịch sử mở cõi Thuận Hóa – Phú Xuân',
    guideName: 'Nhà sử học Thu Hà',
    guideRole: 'Trạm 02 · Đền Huyền Trân',
    guideArchetype: 'HERITAGE_GUIDE',
    guideOutfitHex: 0x8e2e24,
    environmentType: 'HERITAGE_OUTDOOR',
    skyColor: 0xa2d4ee,
    fogColor: 0xe8f0e9,
    landmarkLabel: 'ĐIỆN THỜ CÔNG CHÚA HUYỀN TRÂN',
    landmarkSubtitle: 'TRUNG TÂM VĂN HÓA HUYỀN TRÂN · NÚI NGŨ PHONG',
  },
  'HUE-04': {
    title: 'Trạm 04 · Bảo tàng Hồ Chí Minh & Ký ức Huế',
    subtitle: 'Phòng trưng bày tư liệu lịch sử & nhân vật xứ Huế',
    guideName: 'Cán bộ Bảo tàng Hoàng Nam',
    guideRole: 'Trạm 04 · Bảo tàng Huế',
    guideArchetype: 'HERITAGE_GUIDE',
    guideOutfitHex: 0x224c6b,
    environmentType: 'HERITAGE_INDOOR',
    skyColor: 0xe9dec8,
    fogColor: 0xf4ecdc,
    landmarkLabel: 'PHÒNG TRƯNG BÀY KÝ ỨC & TƯ LIỆU LỊCH SỬ HUẾ',
    landmarkSubtitle: 'KHÔNG GIAN TÌM HIỂU DANH NHÂN & PHONG TRÀO YÊU NƯỚC',
    isIndoor: true,
  },
  'HUE-05': {
    title: 'Trạm 05 · Xưởng tranh dân gian Làng Sình',
    subtitle: 'Không gian nghề mộc bản & thủ công truyền thống Huế',
    guideName: 'Nghệ nhân Làng Sình',
    guideRole: 'Trạm 05 · Xưởng khắc in',
    guideArchetype: 'ARTISAN',
    guideOutfitHex: 0x7b4728,
    environmentType: 'HERITAGE_INDOOR',
    skyColor: 0xe5d5ba,
    fogColor: 0xf2e6cf,
    landmarkLabel: 'XƯỞNG TRANH DÂN GIAN LÀNG SÌNH',
    landmarkSubtitle: 'BÀN KHẮC MỘC BẢN · GIẤY DÓ · PHẨM MÀU TỰ NHIÊN',
    isIndoor: true,
  },
  'HUE-06': {
    title: 'Trạm 06 · Bến Tòa Khâm & Không gian Ca Huế',
    subtitle: 'Thanh âm Sông Hương · Ca Huế · Nhã nhạc cung đình',
    guideName: 'Nghệ sĩ Ca Huế Thanh Trúc',
    guideRole: 'Trạm 06 · Bến Tòa Khâm',
    guideArchetype: 'HERITAGE_GUIDE',
    guideOutfitHex: 0x5c3678,
    environmentType: 'RIVERFRONT',
    skyColor: 0x99cce8,
    fogColor: 0xdcebf4,
    landmarkLabel: 'BẾN TÒA KHÂM · THUYỀN RỒNG SÔNG HƯƠNG',
    landmarkSubtitle: 'KHÔNG GIAN DI SẢN ÂM NHẠC & VĂN HỌC XỨ HUẾ',
    hasRiver: true,
  },
  'HUE-07': {
    title: 'Trạm 07 · Rú Chá & Đầm phá Tam Giang',
    subtitle: 'Rừng ngập mặn nguyên sinh · Địa lí & Sinh thái Huế',
    guideName: 'Kỹ sư Sinh thái Bảo Anh',
    guideRole: 'Trạm 07 · Rú Chá – Tam Giang',
    guideArchetype: 'HERITAGE_GUIDE',
    guideOutfitHex: 0x1e6049,
    environmentType: 'MANGROVE',
    skyColor: 0x98d4ea,
    fogColor: 0xd6eef0,
    landmarkLabel: 'ĐÀI QUAN SÁT RÚ CHÁ – PHÁ TAM GIANG',
    landmarkSubtitle: 'HỆ SINH THÁI RỪNG NGẬP MẶN & ĐẦM PHÁ LỚN NHẤT ĐÔNG NAM Á',
    hasRiver: true,
  },
  'HUE-08': {
    title: 'Trạm 08 · Công viên & Đình Thương Bạc',
    subtitle: 'Huế hôm nay – Huế ngày mai · Đô thị di sản bền vững',
    guideName: 'Kiến trúc sư Cộng đồng Gia Huy',
    guideRole: 'Trạm 08 · Không gian Thương Bạc',
    guideArchetype: 'HERITAGE_GUIDE',
    guideOutfitHex: 0x1b5e50,
    environmentType: 'RIVERFRONT',
    skyColor: 0x9bd2ee,
    fogColor: 0xdbf0f5,
    landmarkLabel: 'ĐÌNH THƯƠNG BẠC · BỜ BẮC SÔNG HƯƠNG',
    landmarkSubtitle: 'KHÔNG GIAN ĐÔ THỊ DI SẢN XANH – SÁNG – BỀN VỮNG',
    hasRiver: true,
  },
};

export function buildHeritageStationWorld3D(
  stationId: string,
  missions: readonly StationMissionDescriptor[],
  mats: MaterialBank,
  textureLoader: THREE.TextureLoader,
  anisotropy: number,
  onTextureLoaded?: () => void,
): BuiltWorldScene {
  if (stationId === 'HUE-03') {
    return buildHue03ImperialCityWorld3D(missions, mats, textureLoader, anisotropy, onTextureLoaded);
  }

  const cfg = STATION_3D_CONFIGS[stationId] || STATION_3D_CONFIGS['HUE-08'];
  const root = new THREE.Group();
  const colliders: AabbCollider[] = [];
  const npcs: WorldNpcDef[] = [];
  const interactables: WorldInteractableDef[] = [];
  const exhibits: PhotoExhibitDef[] = [];
  const npcGroups = new Map<string, THREE.Group>();
  const animatedBeacons: THREE.Object3D[] = [];
  const waterMeshes: THREE.Mesh[] = [];

  if (cfg.isIndoor) {
    // Indoor Gallery (HUE-04) or Craft Workshop (HUE-05)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 22),
      stationId === 'HUE-05' ? mats.floorWoodPlank : mats.floorCreamTile,
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    root.add(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(24, 22), mats.wallPlasterWarm);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 4.8;
    root.add(ceiling);

    addWallBox(root, colliders, 'st_wall_n', 0, 2.4, -11, 24, 4.8, 0.4, mats.wallPlasterWarm);
    addWallBox(root, colliders, 'st_wall_s', 0, 2.4, 11, 24, 4.8, 0.4, mats.wallPlasterWarm);
    addWallBox(root, colliders, 'st_wall_w', -12, 2.4, 0, 0.4, 4.8, 22, mats.wallHeritageOchre);
    addWallBox(root, colliders, 'st_wall_e', 12, 2.4, 0, 0.4, 4.8, 22, mats.wallHeritageOchre);

    if (stationId === 'HUE-05') {
      // Làng Sình Woodblock Printing Tables & Drying Racks
      addWallBox(root, colliders, 'craft_bench_1', -4.5, 0.45, -3.5, 3.2, 0.9, 1.3, mats.woodNaturalOak, 'FURNITURE');
      addWallBox(root, colliders, 'craft_bench_2', 4.5, 0.45, -3.5, 3.2, 0.9, 1.3, mats.woodNaturalOak, 'FURNITURE');
      // Hanging printed paper sheets on overhead bamboo pole
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 10, 8), mats.woodNaturalOak);
      pole.rotation.z = Math.PI / 2;
      pole.position.set(0, 3.1, -6.5);
      root.add(pole);
    } else {
      // Museum display plinths (HUE-04)
      addWallBox(root, colliders, 'museum_vitrine_1', -4.8, 0.65, -2.0, 2.2, 1.3, 1.2, mats.woodDarkLacquer, 'FURNITURE');
      addWallBox(root, colliders, 'museum_vitrine_2', 4.8, 0.65, -2.0, 2.2, 1.3, 1.2, mats.woodDarkLacquer, 'FURNITURE');
    }

    const titlePlaque = createSignPlaqueMesh(cfg.landmarkLabel, cfg.landmarkSubtitle, 6.2, 0.92, '#1E4B3E', '#FFF8E8', '#E5B44A');
    titlePlaque.position.set(0, 3.65, -10.72);
    root.add(titlePlaque);
  } else {
    // Outdoor Heritage World (HUE-01, HUE-02, HUE-06, HUE-07, HUE-08)
    addOutdoorHorizonPerimeter(root, mats, 30, 22, stationId === 'HUE-07' ? 0x2f6d4f : 0x3f7b47);

    const floorMat =
      stationId === 'HUE-07'
        ? mats.floorWoodPlank
        : stationId === 'HUE-01'
          ? mats.floorTerracottaBrick
          : mats.floorStoneCourtyard;

    const plaza = new THREE.Mesh(
      new THREE.PlaneGeometry(stationId === 'HUE-07' ? 14 : 32, 34),
      floorMat,
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.015, -2);
    plaza.receiveShadow = true;
    root.add(plaza);

    // Distinct Signature Hero Landmark per Station (Composite 5-10 part 3D geometry!)
    if (stationId === 'HUE-01') {
      // Tháp Phú Diên Chăm Brick Tower (3 stepped terracotta tiers + sandstone lintel + archaeology dig pit)
      addWallBox(root, colliders, 'cham_tower_t1', 0, 2.2, -13.5, 5.2, 4.4, 5.2, mats.wallChamBrick, 'BUILDING');
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 3.8), mats.wallChamBrick);
      t2.position.set(0, 5.6, -13.5);
      const t3 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.8, 2.5), mats.wallChamBrick);
      t3.position.set(0, 7.6, -13.5);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.5, 4), mats.wallChamBrick);
      finial.rotation.y = Math.PI / 4;
      finial.position.set(0, 9.2, -13.5);
      root.add(t2, t3, finial);

      // Archaeological excavation sand pit (west side)
      const digFrame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 4.2), mats.woodNaturalOak);
      digFrame.position.set(-8.5, 0.12, -4.2);
      const digSand = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 3.6),
        new THREE.MeshStandardMaterial({ color: 0xd9be8a, roughness: 0.95 }),
      );
      digSand.rotation.x = -Math.PI / 2;
      digSand.position.set(-8.5, 0.26, -4.2);
      root.add(digFrame, digSand);
    } else if (stationId === 'HUE-02') {
      // Huyền Trân Ceremonial Temple Pavilion (double curved roof, crimson columns, steps)
      addWallBox(root, colliders, 'huyen_tran_base', 0, 0.6, -14.2, 12.5, 1.2, 7.5, mats.floorStoneCourtyard, 'BUILDING');
      const hall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.4, 5.2), mats.woodCrimsonColumn);
      hall.position.set(0, 2.9, -14.2);
      const roof1 = createHueHippedRoof(12.2, 7.6, 1.75, mats.roofTerracottaTile, mats.brassMetal);
      roof1.position.set(0, 4.55, -14.2);
      const roof2 = createHueHippedRoof(8.6, 5.4, 1.55, mats.roofImperialGold, mats.brassMetal);
      roof2.position.set(0, 6.15, -14.2);
      root.add(hall, roof1, roof2);
    } else if (stationId === 'HUE-08') {
      // Đình Thương Bạc Octagonal Pavilion by Perfume River!
      const baseOct = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.6, 8), mats.floorStoneCourtyard);
      baseOct.position.set(0, 0.3, -11.5);
      root.add(baseOct);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 10), mats.woodCrimsonColumn);
        col.position.set(Math.cos(a) * 3.6, 2.4, -11.5 + Math.sin(a) * 3.6);
        root.add(col);
      }
      const roofOct1 = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.2, 8), mats.roofTerracottaTile);
      roofOct1.position.set(0, 5.2, -11.5);
      const roofOct2 = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.7, 8), mats.roofImperialGold);
      roofOct2.position.set(0, 6.8, -11.5);
      root.add(roofOct1, roofOct2);
      colliders.push({ id: 'dinh_thuong_bac', minX: -4.2, maxX: 4.2, minZ: -15.6, maxZ: -7.4, kind: 'BUILDING' });
    } else if (stationId === 'HUE-06') {
      // Bến Tòa Khâm Pavilion + Moored Dragon Boat on Perfume River!
      const boatHull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 8.8), mats.woodDarkLacquer);
      boatHull.position.set(0, 0.45, -15.5);
      const boatCabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 5.4), mats.woodCrimsonColumn);
      boatCabin.position.set(0, 1.65, -15.5);
      const boatRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 5.6, 12, 1, false, 0, Math.PI), mats.roofImperialGold);
      boatRoof.rotation.z = Math.PI / 2;
      boatRoof.rotation.y = Math.PI / 2;
      boatRoof.position.set(0, 2.45, -15.5);
      root.add(boatHull, boatCabin, boatRoof);
    } else if (stationId === 'HUE-07') {
      // Rú Chá Mangrove Watchtower overlooking Tam Giang Lagoon
      addWallBox(root, colliders, 'rucha_tower_base', 0, 2.2, -13.5, 4.2, 4.4, 4.2, mats.woodNaturalOak, 'BUILDING');
      const watchRoof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.8, 4), mats.roofTerracottaTile);
      watchRoof.rotation.y = Math.PI / 4;
      watchRoof.position.set(0, 5.4, -13.5);
      root.add(watchRoof);
    }

    // River / Lagoon Water Plane & Solid Water Barrier (for HUE-06, HUE-07, HUE-08)
    if (cfg.hasRiver) {
      const river = new THREE.Mesh(new THREE.PlaneGeometry(110, 42), mats.waterSurface);
      river.rotation.x = -Math.PI / 2;
      river.position.set(0, 0.025, -31);
      root.add(river);
      waterMeshes.push(river);
      // Stone embankment guardrail preventing walking into river
      addWallBox(root, colliders, 'river_guardrail', 0, 0.55, -11.2, 32, 1.1, 0.45, mats.floorStoneCourtyard, 'WATER');
    }

    const landmarkPlaque = createSignPlaqueMesh(cfg.landmarkLabel, cfg.landmarkSubtitle, 5.6, 0.85, '#1B4B3E', '#FFF8E8', '#E5B44A');
    landmarkPlaque.position.set(0, 3.8, -10.5);
    root.add(landmarkPlaque);
  }

  // Place Authentic Station Photographs (`STATION_EDUCATIONAL_GALLERIES[stationId]`) in Framed 3D Stands
  const gallery = STATION_EDUCATIONAL_GALLERIES[stationId] || [STATION_VERIFIED_BACKDROPS[stationId]].filter(Boolean);
  gallery.slice(0, 4).forEach((item, idx) => {
    const side = idx % 2 === 0 ? -1 : 1;
    const z = -1.5 - Math.floor(idx / 2) * 5.2;
    exhibits.push({
      id: `${stationId}_exhibit_${idx}`,
      title: item.title,
      caption: item.caption,
      photoUrl: item.publicUrl,
      position: { x: side * (cfg.isIndoor ? 11.6 : 10.2), y: 1.9, z },
      rotationY: side < 0 ? Math.PI / 2 : -Math.PI / 2,
      width: 2.5,
      height: 1.6,
      interactableId: 'open_station_gallery',
    });
  });

  // Mission Pedestals arranged neatly in semi-circle along walkways
  missions.forEach((m, idx) => {
    const total = Math.max(1, missions.length);
    const angle = ((idx - (total - 1) * 0.5) / Math.max(1, total - 1)) * 1.65;
    const radius = cfg.isIndoor ? 6.6 : 7.6;
    const px = Math.sin(angle) * radius;
    const pz = -2.2 - Math.cos(angle) * (radius * 0.65);

    const ped = createMissionPedestal3D(mats, m.label, m.completed);
    ped.position.set(px, 0, pz);
    root.add(ped);
    const beacon = ped.getObjectByName('floatingBeacon');
    if (beacon) animatedBeacons.push(beacon);

    colliders.push({
      id: `ped_${m.missionId}`,
      minX: px - 0.55,
      maxX: px + 0.55,
      minZ: pz - 0.55,
      maxZ: pz + 0.55,
      kind: 'FURNITURE',
    });

    interactables.push({
      id: `mission_${m.missionId}`,
      kind: 'MISSION',
      label: m.label,
      promptText: m.completed
        ? `[E] Xem lại nhiệm vụ: ${m.label}`
        : `[E] Bắt đầu nhiệm vụ: ${m.label}`,
      position: { x: px, y: 1.4, z: pz },
      interactionRadius: 3.9,
      completed: m.completed,
      payload: { missionId: m.missionId },
    });
  });

  // Guide NPC welcoming the student right ahead of spawn
  npcs.push({
    id: `npc_guide_${stationId}`,
    name: cfg.guideName,
    roleLabel: cfg.guideRole,
    archetype: cfg.guideArchetype,
    position: { x: 0, y: 0, z: -1.8 },
    facingYaw: 0,
    outfitColor: cfg.guideOutfitHex,
    accentColor: 0xf4c659,
    interactableId: 'station_guide_npc',
  });

  interactables.push(
    {
      id: 'station_guide_npc',
      kind: 'NPC',
      label: cfg.guideName,
      promptText: `[E] Trò chuyện với ${cfg.guideName}`,
      position: { x: 0, y: 1.3, z: -1.8 },
      interactionRadius: 4.2,
    },
    {
      id: 'open_station_gallery',
      kind: 'EXHIBIT',
      label: 'Tư liệu ảnh thật địa danh',
      promptText: '[E] Quan sát bộ ảnh thật & hiện vật trạm',
      position: { x: cfg.isIndoor ? -10.2 : -9.4, y: 1.8, z: -1.5 },
      interactionRadius: 4.5,
    },
  );

  const def: GameWorldSceneDef = {
    sceneId: stationId,
    title: cfg.title,
    subtitle: cfg.subtitle,
    environmentType: cfg.environmentType,
    spawnPoint: { x: 0, y: 0, z: 7.4, yaw: 0 }, // Facing North directly toward Guide NPC & Signature Landmark!
    bounds: cfg.isIndoor
      ? { minX: -11.4, maxX: 11.4, minZ: -10.4, maxZ: 10.4 }
      : { minX: -14.5, maxX: 14.5, minZ: -10.5, maxZ: 13.5 },
    skyColor: cfg.skyColor,
    fogColor: cfg.fogColor,
    fogNear: cfg.isIndoor ? 18 : 26,
    fogFar: cfg.isIndoor ? 46 : 86,
    sunColor: 0xfff3d8,
    sunIntensity: cfg.isIndoor ? 1.4 : 1.75,
    hemiSkyColor: 0xcbe8fa,
    hemiGroundColor: 0x8a795d,
    hemiIntensity: 0.9,
    colliders,
    npcs,
    interactables,
    exhibits,
    portals: [],
  };

  return finalizeBuiltScene(def, root, npcGroups, animatedBeacons, waterMeshes, mats, textureLoader, anisotropy, onTextureLoaded);
}

/**
 * Mounts NPCs (with NPC colliders so player cannot walk through NPCs!) and Framed Photo Exhibits into the scene root.
 */
function finalizeBuiltScene(
  def: GameWorldSceneDef,
  root: THREE.Group,
  npcGroups: Map<string, THREE.Group>,
  animatedBeacons: THREE.Object3D[],
  waterMeshes: THREE.Mesh[],
  mats: MaterialBank,
  textureLoader: THREE.TextureLoader,
  anisotropy: number,
  onTextureLoaded?: () => void,
): BuiltWorldScene {
  // Add NPCs + solid NPC colliders
  for (const npc of def.npcs) {
    const npcMesh = createNpcAvatar3D(npc, mats);
    root.add(npcMesh);
    npcGroups.set(npc.id, npcMesh);
    def.colliders.push({
      id: `npc_collider_${npc.id}`,
      minX: npc.position.x - 0.45,
      maxX: npc.position.x + 0.45,
      minZ: npc.position.z - 0.45,
      maxZ: npc.position.z + 0.45,
      kind: 'NPC',
    });
  }

  // Mount Framed Authentic Photo Exhibits
  for (const ex of def.exhibits) {
    const frame = createFramedPhotoExhibitMesh(
      ex.photoUrl,
      ex.width,
      ex.height,
      mats,
      textureLoader,
      anisotropy,
      onTextureLoaded,
    );
    frame.position.set(ex.position.x, ex.position.y, ex.position.z);
    frame.rotation.y = ex.rotationY;

    // Grounded easel / stand legs if outdoor freestanding exhibit
    if (def.environmentType !== 'INDOOR_SCHOOL' && def.environmentType !== 'HERITAGE_INDOOR') {
      const standPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, ex.position.y - ex.height * 0.5, 8), mats.woodDarkLacquer);
      standPostL.position.set(-ex.width * 0.38, -(ex.height * 0.5 + (ex.position.y - ex.height * 0.5) * 0.5), -0.05);
      const standPostR = standPostL.clone();
      standPostR.position.x = ex.width * 0.38;
      frame.add(standPostL, standPostR);
    }

    root.add(frame);
  }

  return { def, root, npcGroups, animatedBeacons, waterMeshes };
}
