import * as THREE from 'three';
import {
  CAMPUS_LANDMARKS,
  CAMPUS_OBSTACLES,
  computeDoorOpenFactors,
  findCampusPath,
  findNearestCampusInteraction,
  getCampusZone,
  getZoneDisplayLabel,
  isInsideFStarHallway,
  resolveCampusCollision,
  type CampusInteractiveTargetId,
  type CampusZoneId,
  type NearbyInteraction,
  type Vec2XZ,
} from './CampusNavigation3D';
import {
  CharacterRig3D,
  type CharacterRig3DAppearance,
  type Rig3DAnimationState,
} from './CharacterRig3D';
import {
  computeLocalAvoidanceVector,
  GRAPHICS_QUALITY_PROFILES,
  METRIC_SCALE_SPEC_3D,
  type CameraViewMode,
  type GraphicsQualityTier,
} from './Phase063WorldConfig';
import {
  PHASE064_VIDEO_POLICY,
  resolveCameraWallPullIn,
} from './Phase064VideoLayoutSpec';
import { RobotCompanion3D, type RobotCompanionMood } from './RobotCompanion3D';
import {
  addBalancedDaylightRig,
  createCorridorFiveValuesTexture,
  createFloral2011Texture,
  createFptReceptionWallTexture,
  createFStarCornerTexture,
  createSignCanvasTexture,
  createSunlitSkyDome,
  createTileGridTexture,
  createWoodGrainTexture,
  disposeSceneResources,
} from './threeRuntime';

interface LivingNpcAgent {
  id: string;
  zone: CampusZoneId;
  rig: CharacterRig3D;
  waypoints: readonly Vec2XZ[];
  waypointIndex: number;
  mode: 'WALK' | 'IDLE' | 'TALK' | 'HOLD_BOOK' | 'SIT';
  timer: number;
  speed: number;
  baseYaw: number;
  seatY: number;
  priority: number; // Lower = kept visible even on MEDIUM/LOW quality
}

export interface CampusWorldCallbacks {
  onZoneChange?: (zone: CampusZoneId) => void;
  onSubZoneLabelChange?: (label: string, inFStarHallway: boolean) => void;
  onNearbyInteractionChange?: (interaction: NearbyInteraction | null) => void;
  onCinematicComplete?: () => void;
  onInteractTarget?: (targetId: CampusInteractiveTargetId) => void;
  onClickRobot?: () => void;
  onPassportHandoffComplete?: () => void;
}

export interface CampusWorldSnapshot {
  zone: CampusZoneId;
  subZoneLabel: string;
  inFStarHallway: boolean;
  playerPos: Vec2XZ;
  cinematicActive: boolean;
  cinematicProgress: number;
  cameraMode: CameraViewMode;
  qualityTier: GraphicsQualityTier;
  activeNpcCount: number;
  fpsEstimate: number;
}

/**
 * Unified Real 3D FPT School Huế World (Phase 06.3 — Real 3D Environment Reconstruction).
 * Continuously connects all 8 reference spaces in one sunlit metric 3D environment (1 unit = 1m):
 *   Scene 01: Front Courtyard & Multi-Story FPT School Huế Facade
 *   Scene 02: Sunlit Main Lobby with Sculpted 20/11 Floral Stage, Chessboard & Upright Piano
 *   Scene 03: F-STAR CORNER Display & Galaxy Honor Wall
 *   Scene 04 & 08: 5-Values Corridor & Transparent Glass Library Wall (live view of indoor NPCs)
 *   Scene 05, 06, 07: Sunlit Library Interior, Curved INFORMATION Counter & Bookshelves #1 / #2
 * Zero baked humans anywhere — every person is an independent articulated 3D character.
 */
export class CampusWorld3D {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly playerRig: CharacterRig3D;
  public readonly teacherRig: CharacterRig3D;
  public readonly librarianRig: CharacterRig3D;
  public readonly robot: RobotCompanion3D;

  private readonly callbacks: CampusWorldCallbacks;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly walkPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly scratchVecA = new THREE.Vector3();
  private readonly scratchCamPos = new THREE.Vector3();
  private readonly scratchCamLook = new THREE.Vector3();
  private readonly currentCamLook = new THREE.Vector3();
  private readonly npcPositionsScratch: Vec2XZ[] = [];

  private readonly clickables: THREE.Object3D[] = [];
  private readonly npcs: LivingNpcAgent[] = [];
  private readonly sunbeamGroup = new THREE.Group();
  private readonly exteriorFacadeCutaway = new THREE.Group();
  private readonly libraryFrontCutaway = new THREE.Group();

  private mainDoorLeft!: THREE.Mesh;
  private mainDoorRight!: THREE.Mesh;
  private libDoorLeft!: THREE.Mesh;
  private libDoorRight!: THREE.Mesh;
  private deskPassportProp!: THREE.Group;
  private flyingPassportProp!: THREE.Group;
  private discoveryGlowRing!: THREE.Mesh;
  private clickMarker!: THREE.Mesh;
  private clickMarkerLife = 0;

  private playerPos: Vec2XZ;
  private playerYaw = Math.PI; // Facing North (-Z) into school
  private pathQueue: Vec2XZ[] = [];
  private pendingTargetOnArrive: CampusInteractiveTargetId | null = null;
  private keys = new Set<string>();
  private movementLocked = false;
  private oneShotPlayerAnim: { state: Rig3DAnimationState; timer: number } | null = null;
  private teacherAnimOverride: Rig3DAnimationState | null = null;
  private librarianAnimOverride: Rig3DAnimationState | null = null;

  private mainDoorOpenVal = 0;
  private libDoorOpenVal = 0;

  // Interactive 3rd-person, Panoramic & Dialogue camera controls (Phase 06.4 §11)
  private cameraMode: CameraViewMode = 'FOLLOW';
  private dialogueFocusTarget: 'teacher' | 'librarian' | null = null;
  private orbitYawOffset = 0;
  private orbitPitchDeg = 18;
  private orbitDistanceFactor = 1.0;
  private currentWalkSpeed = 0;

  // Graphics Quality Tier (HIGH / MEDIUM / LOW — Phase 06.3 §22)
  private qualityTier: GraphicsQualityTier = 'HIGH';
  private activeNpcCount = 20;

  // Cinematic 4-phase campus intro (Phase 06.3 §19 — 6.8s, skippable)
  private cinematicActive = false;
  private cinematicTime = 0;
  private readonly cinematicDuration = 6.8;

  // Physical hand-to-hand 3D passport transfer animation
  private handoffActive = false;
  private handoffTime = 0;
  private readonly handoffDuration = 1.65;

  private currentZone: CampusZoneId;
  private currentSubZoneLabel = '';
  private currentNearbyId: CampusInteractiveTargetId | null = null;
  private reducedMotion = false;
  private fpsSamples = 0;
  private fpsAccum = 0;
  private fpsEstimate = 60;

  constructor(
    scene: THREE.Scene,
    aspect: number,
    playerAppearance: CharacterRig3DAppearance,
    options: {
      initialZone: 'courtyard' | 'library';
      playCinematic: boolean;
      reducedMotion?: boolean;
      passportAlreadyIssued?: boolean;
      isSoftwareGl?: boolean;
      qualityTier?: GraphicsQualityTier;
      initialCameraMode?: CameraViewMode;
      callbacks?: CampusWorldCallbacks;
    },
  ) {
    this.scene = scene;
    this.callbacks = options.callbacks ?? {};
    this.reducedMotion = Boolean(options.reducedMotion);
    this.qualityTier = options.qualityTier ?? 'HIGH';
    this.cameraMode = options.initialCameraMode ?? 'FOLLOW';

    this.camera = new THREE.PerspectiveCamera(
      PHASE064_VIDEO_POLICY.indoorCameraFovDeg,
      aspect,
      0.2,
      180,
    );

    // Bright sunlit Hue morning sky dome + gentle airy horizon fog
    this.scene.background = new THREE.Color(0xcce8fc);
    this.scene.fog = new THREE.Fog(0xdaf0fc, 54, 138);
    this.scene.add(createSunlitSkyDome(132));

    addBalancedDaylightRig(this.scene, {
      sunPosition: [26, 32, 22],
      sunIntensity: 1.48,
      hemiIntensity: 0.78,
      castShadow: !options.isSoftwareGl,
      shadowBounds: 36,
      shadowMapSize: GRAPHICS_QUALITY_PROFILES[this.qualityTier].shadowMapSize,
    });

    // Calibrated warm indoor daylight fills so Library & F-STAR Corner across glass look sunlit & crisp
    const lobbySunFill = new THREE.PointLight(0xffefd6, 0.76, 24, 1.45);
    lobbySunFill.position.set(0, 4.4, 1.0);
    const fstarFill = new THREE.PointLight(0xfff1d8, 0.92, 22, 1.35);
    fstarFill.position.set(10.4, 3.8, -21.2);
    const corridorLight = new THREE.PointLight(0xf8fbff, 0.68, 18, 1.45);
    corridorLight.position.set(1.5, 3.9, -11.4);
    const libSunLeft = new THREE.PointLight(0xffecc9, 1.02, 26, 1.35);
    libSunLeft.position.set(-6.0, 4.1, -21.5);
    const libWarmCenter = new THREE.PointLight(0xfff4df, 0.92, 26, 1.35);
    libWarmCenter.position.set(1.2, 4.2, -26.5);
    this.scene.add(lobbySunFill, fstarFill, corridorLight, libSunLeft, libWarmCenter);

    // 1. Build entire seamless FPT School Huế 3D architecture (all 8 spaces)
    this.scene.add(this.exteriorFacadeCutaway, this.libraryFrontCutaway, this.sunbeamGroup);
    this.buildCourtyardAndExterior();
    this.buildMainEntranceAndLobby();
    this.buildCorridorFiveValues();
    this.buildGlassLibraryFacadeAndInterior(Boolean(options.passportAlreadyIssued));
    this.buildSoftSunbeamShafts();

    // 2. Build Interactive Target Click Marker
    const ringGeo = new THREE.RingGeometry(0.28, 0.42, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe69524,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.clickMarker = new THREE.Mesh(ringGeo, ringMat);
    this.clickMarker.rotation.x = -Math.PI / 2;
    this.clickMarker.position.y = 0.04;
    this.scene.add(this.clickMarker);

    // 3. Spawn Player Character
    const spawn =
      options.initialZone === 'library'
        ? CAMPUS_LANDMARKS.playerLibrarySpawn
        : CAMPUS_LANDMARKS.playerCourtyardSpawn;
    this.playerPos = { x: spawn.x, z: spawn.z };
    this.currentZone = getCampusZone(this.playerPos);
    this.currentSubZoneLabel = getZoneDisplayLabel(this.currentZone, this.playerPos);

    this.playerRig = new CharacterRig3D(playerAppearance, { includeShadow: true });
    this.playerRig.root.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);

    // 4. Spawn Independent 3D Teacher Guide OUTSIDE in Front Courtyard
    this.teacherRig = new CharacterRig3D(
      {
        gender: 'FEMALE',
        roleArchetype: 'TEACHER',
        skinToneId: 'skin_natural',
      },
      { includeShadow: true },
    );
    this.teacherRig.root.position.set(
      CAMPUS_LANDMARKS.teacherPos.x,
      0,
      CAMPUS_LANDMARKS.teacherPos.z,
    );
    this.teacherRig.root.rotation.y = -0.35;
    this.teacherRig.root.userData.interactId = 'teacher';
    this.scene.add(this.teacherRig.root);
    this.clickables.push(this.teacherRig.root);

    // 5. Spawn Independent 3D Female Librarian behind curved INFORMATION Counter on LEFT side (ZERO baked human!)
    this.librarianRig = new CharacterRig3D(
      {
        gender: 'FEMALE',
        roleArchetype: 'LIBRARIAN',
        skinToneId: 'skin_bright',
      },
      { includeShadow: true },
    );
    this.librarianRig.root.position.set(
      CAMPUS_LANDMARKS.librarianPos.x,
      0,
      CAMPUS_LANDMARKS.librarianPos.z,
    );
    this.librarianRig.root.rotation.y = Math.PI / 2;
    this.librarianRig.root.userData.interactId = 'librarian';
    this.scene.add(this.librarianRig.root);
    this.clickables.push(this.librarianRig.root);

    // 6. Spawn Floating AI Companion Robot "DẤU"
    this.robot = new RobotCompanion3D();
    this.robot.root.position.set(this.playerPos.x + 1.05, 0, this.playerPos.z + 0.55);
    this.robot.root.userData.isRobot = true;
    this.scene.add(this.robot.root);
    this.clickables.push(this.robot.root);

    // 7. Spawn 20 Independent Living 3D Student NPCs across Courtyard, Lobby, Corridor & Library
    this.spawnLivingStudentNpcs();
    this.applyQualityTier(this.qualityTier);

    // 8. Configure initial Camera / Cinematic state
    if (options.playCinematic && !this.reducedMotion && options.initialZone === 'courtyard') {
      this.cinematicActive = true;
      this.cinematicTime = 0;
      this.applyCinematicCamera(0);
    } else {
      this.cinematicActive = false;
      this.snapCameraImmediate();
    }
  }

  // ============================================================================
  // COMPOSITE 3D VEGETATION & PROP HELPERS (3–12 PARTS, ZERO SINGLE SPHERES!)
  // ============================================================================

  private createCompositeTree(scale = 1.0, seed = 0): THREE.Group {
    const tree = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x765537, roughness: 0.92, metalness: 0.02 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x3b8e4a, roughness: 0.78, metalness: 0.02 }),
      new THREE.MeshStandardMaterial({ color: 0x52aa57, roughness: 0.74, metalness: 0.02 }),
      new THREE.MeshStandardMaterial({ color: 0x6dc267, roughness: 0.7, metalness: 0.02 }),
    ];

    // Tapered root base + main trunk + 2 angled primary branches
    const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.45, 10), trunkMat);
    rootFlare.position.y = 0.22;
    const mainTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 2.3, 10), trunkMat);
    mainTrunk.position.y = 1.4;
    mainTrunk.castShadow = true;
    const branchL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.15, 8), trunkMat);
    branchL.position.set(-0.36, 2.55, 0.12);
    branchL.rotation.z = 0.46;
    const branchR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 1.05, 8), trunkMat);
    branchR.position.set(0.38, 2.48, -0.14);
    branchR.rotation.z = -0.44;
    tree.add(rootFlare, mainTrunk, branchL, branchR);

    // 5 organically layered foliage clusters (varied tone & scale)
    const clusters = [
      { x: 0.0, y: 3.45, z: 0.0, r: 1.28, m: 0 },
      { x: -0.82, y: 3.05, z: 0.34, r: 0.94, m: 1 },
      { x: 0.85, y: 3.0, z: -0.26, r: 0.92, m: 1 },
      { x: 0.18, y: 3.92, z: 0.22, r: 0.86, m: 2 },
      { x: -0.24, y: 3.1, z: -0.68, r: 0.84, m: 0 },
    ];
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i];
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(c.r, 1),
        leafMats[(c.m + seed) % leafMats.length],
      );
      puff.position.set(c.x, c.y, c.z);
      puff.scale.set(1.08, 0.82, 1.04);
      puff.rotation.set(seed * 0.4 + i, i * 0.7, 0);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    }

    tree.scale.setScalar(scale);
    return tree;
  }

  private createPottedIndoorPlant(scale = 1.0): THREE.Group {
    const group = new THREE.Group();
    const potMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.36, metalness: 0.06 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.48 });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x4b3828, roughness: 0.95 });
    const leafDark = new THREE.MeshStandardMaterial({
      color: 0x2c7c41,
      roughness: 0.56,
      side: THREE.DoubleSide,
    });
    const leafBright = new THREE.MeshStandardMaterial({
      color: 0x4aa356,
      roughness: 0.52,
      side: THREE.DoubleSide,
    });

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.46, 16), potMat);
    pot.position.y = 0.23;
    pot.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.024, 8, 18), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.46;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), soilMat);
    soil.position.y = 0.43;
    group.add(pot, rim, soil);

    // 7 arching broad tropical foliage fronds radiating from center stems
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const stemH = 0.45 + (i % 3) * 0.14;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.018, stemH, 6),
        leafDark,
      );
      stem.position.set(Math.cos(ang) * 0.07, 0.44 + stemH * 0.45, Math.sin(ang) * 0.07);
      stem.rotation.z = -Math.cos(ang) * 0.26;
      stem.rotation.x = Math.sin(ang) * 0.26;

      const leaf = new THREE.Mesh(
        new THREE.CircleGeometry(0.18 + (i % 2) * 0.04, 10),
        i % 2 === 0 ? leafBright : leafDark,
      );
      leaf.scale.set(0.72, 1.35, 1);
      leaf.position.set(Math.cos(ang) * 0.22, 0.46 + stemH * 0.85, Math.sin(ang) * 0.22);
      leaf.rotation.set(-0.65 + (i % 2) * 0.22, -ang + Math.PI / 2, 0);
      group.add(stem, leaf);
    }

    group.scale.setScalar(scale);
    return group;
  }

  // ============================================================================
  // SCENE 01 — BRIGHT SUNLIT COURTYARD, HILLS & MULTI-STORY FPT SCHOOL HUẾ
  // ============================================================================

  private buildCourtyardAndExterior() {
    // Broad sun-warmed Hue green campus meadow + distant rolling hills (no void edges!)
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshStandardMaterial({ color: 0x8bc16e, roughness: 0.92 }),
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(0, -0.05, 0);
    lawn.receiveShadow = true;
    this.scene.add(lawn);

    // Soft distant Hue green hills framing the perimeter horizon (cleanly outside building footprint)
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x7cb475, roughness: 0.94 });
    const hillSpecs = [
      { x: -64, z: -26, r: 28, h: 11 },
      { x: 64, z: -20, r: 30, h: 12 },
      { x: -48, z: 50, r: 24, h: 8.5 },
      { x: 50, z: 52, r: 26, h: 9.2 },
      { x: 0, z: -92, r: 42, h: 14 },
    ];
    for (const h of hillSpecs) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(h.r, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
      hill.scale.set(1.4, h.h / h.r, 1.0);
      hill.position.set(h.x, -0.4, h.z);
      this.scene.add(hill);
    }

    // Perimeter campus treeline grove (natural outdoor boundary)
    const groveCoords = [
      [-34, 24], [-38, 12], [-34, 0], [34, 24], [38, 12], [34, 0],
      [-26, 36], [-14, 38], [14, 38], [26, 36],
    ];
    groveCoords.forEach(([tx, tz], idx) => {
      const t = this.createCompositeTree(1.15 + (idx % 3) * 0.18, idx);
      t.position.set(tx, -0.02, tz);
      this.scene.add(t);
    });

    // Bright sunlit paved stone courtyard plaza
    const plazaMat = new THREE.MeshStandardMaterial({
      map: createTileGridTexture('#e7ebf0', '#d5dce4', 256, 6),
      roughness: 0.82,
    });
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(38, 22), plazaMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0, 17.8);
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Sweeping warm orange campus promenade across courtyard
    const orangePathMat = new THREE.MeshStandardMaterial({ color: 0xf2b56b, roughness: 0.8 });
    const curvedWalkway = new THREE.Mesh(
      new THREE.RingGeometry(15.2, 17.8, 48, 1, Math.PI * 0.16, Math.PI * 0.68),
      orangePathMat,
    );
    curvedWalkway.rotation.x = -Math.PI / 2;
    curvedWalkway.position.set(0, 0.015, 32.8);
    curvedWalkway.receiveShadow = true;
    this.scene.add(curvedWalkway);

    // Central formal architectural stone-slate walkway leading to entrance steps
    const centerWalk = new THREE.Mesh(
      new THREE.PlaneGeometry(6.0, 12.2),
      new THREE.MeshStandardMaterial({
        map: createTileGridTexture('#8a92a1', '#757d8c', 512, 6),
        roughness: 0.78,
      }),
    );
    centerWalk.rotation.x = -Math.PI / 2;
    centerWalk.position.set(0, 0.018, 13.6);
    centerWalk.receiveShadow = true;
    this.scene.add(centerWalk);

    // Colorful 3-step entrance threshold (blue, orange, green — faithful to ENV_01)
    const stepSpecs = [
      { color: 0x2c83cc, label: '5 GIÁ TRỊ · 1 THÔNG ĐIỆP · 3 KHÁC BIỆT' },
      { color: 0xf47a24, label: 'FPT SCHOOLS HUẾ · TRẢI NGHIỆM ĐỂ TRƯỞNG THÀNH' },
      { color: 0x35ab5b, label: 'CHÀO MỪNG NHÀ KHÁM PHÁ DI SẢN' },
    ];
    for (let i = 0; i < stepSpecs.length; i++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(6.4 - i * 0.28, 0.1, 0.56),
        new THREE.MeshStandardMaterial({ color: stepSpecs[i].color, roughness: 0.62 }),
      );
      step.position.set(0, 0.05 + i * 0.025, 9.25 - i * 0.54);
      step.receiveShadow = true;
      this.scene.add(step);
    }

    // Iconic Arched FPT Campus Gate at South Courtyard edge (z = 27.2)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, 27.2);
    const gateWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });
    const gateOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf47824, roughness: 0.44 });

    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.7, 1.15), gateOrangeMat);
    leftPillar.position.set(-7.8, 2.35, 0);
    leftPillar.rotation.z = -0.14;
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.7, 1.15), gateOrangeMat);
    rightPillar.position.set(7.8, 2.35, 0);
    rightPillar.rotation.z = 0.14;
    const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(16.6, 1.08, 1.18), gateWhiteMat);
    gateBeam.position.set(0, 4.5, 0);
    gateGroup.add(leftPillar, rightPillar, gateBeam);

    const gateSign = new THREE.Mesh(
      new THREE.PlaneGeometry(11.2, 0.88),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('TỔ HỢP GIÁO DỤC FPT HUẾ', 'FPT SCHOOL HUẾ CAMPUS', {
          bg: '#f8fafc',
          fg: '#1f3b52',
          accent: '#f26f1d',
          width: 768,
          height: 112,
        }),
      }),
    );
    gateSign.position.set(0, 4.5, -0.62);
    gateSign.rotation.y = Math.PI;
    gateGroup.add(gateSign);
    this.scene.add(gateGroup);

    // Multi-story White & Warm Charcoal-Slate FPT School Huế Wings with Vertical White Louver Fins
    const buildFptBlock = (cx: number, cz: number, w: number, d: number, floors: number) => {
      const group = new THREE.Group();
      group.position.set(cx, 0, cz);
      const totalH = floors * 3.1;
      const darkWallMat = new THREE.MeshStandardMaterial({ color: 0x5d6773, roughness: 0.78 });
      const whiteSlabMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fb, roughness: 0.46 });
      const glassWinMat = new THREE.MeshPhysicalMaterial({
        color: 0x99d0ef,
        roughness: 0.14,
        metalness: 0.28,
        clearcoat: 0.85,
      });

      const core = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, totalH, d - 0.5), darkWallMat);
      core.position.y = totalH / 2;
      core.castShadow = true;
      core.receiveShadow = true;
      group.add(core);

      for (let f = 0; f <= floors; f++) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.52, d), whiteSlabMat);
        slab.position.y = f * 3.1 + 0.25;
        slab.castShadow = true;
        group.add(slab);
        if (f < floors) {
          const winBand = new THREE.Mesh(new THREE.BoxGeometry(w - 0.22, 1.58, d - 0.22), glassWinMat);
          winBand.position.y = f * 3.1 + 1.65;
          group.add(winBand);
        }
      }

      // Signature vertical white louver fins via InstancedMesh
      const finGeo = new THREE.BoxGeometry(0.14, totalH - 0.5, 0.3);
      const finCountX = Math.max(4, Math.floor(w / 1.3));
      const fins = new THREE.InstancedMesh(finGeo, whiteSlabMat, finCountX * 2);
      const dummy = new THREE.Object3D();
      let idx = 0;
      for (let i = 0; i < finCountX; i++) {
        const fx = -w / 2 + 0.65 + (i / (finCountX - 1)) * (w - 1.3);
        dummy.position.set(fx, totalH / 2, d / 2 + 0.04);
        dummy.updateMatrix();
        fins.setMatrixAt(idx++, dummy.matrix);

        dummy.position.set(fx, totalH / 2, -d / 2 - 0.04);
        dummy.updateMatrix();
        fins.setMatrixAt(idx++, dummy.matrix);
      }
      fins.instanceMatrix.needsUpdate = true;
      fins.computeBoundingSphere();
      group.add(fins);

      this.scene.add(group);
    };

    buildFptBlock(-18.2, 14.5, 13.5, 13.0, 4);
    buildFptBlock(18.2, 14.5, 13.5, 13.0, 4);

    // Upper central facade above Lobby (starts at y = 5.4 so indoor lobby stays open!)
    const upperCentral = new THREE.Group();
    upperCentral.position.set(0, 5.4, 1.2);
    const upperCore = new THREE.Mesh(
      new THREE.BoxGeometry(24.5, 9.2, 12.8),
      new THREE.MeshStandardMaterial({ color: 0x5c6672, roughness: 0.78 }),
    );
    upperCore.position.y = 4.6;
    upperCentral.add(upperCore);

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fb, roughness: 0.48 });
    const upperGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x99d1f0,
      roughness: 0.14,
      metalness: 0.25,
      clearcoat: 0.8,
    });
    for (let f = 0; f <= 3; f++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.55, 13.4), whiteMat);
      slab.position.y = f * 3.05;
      upperCentral.add(slab);
      if (f < 3) {
        const winRow = new THREE.Mesh(new THREE.BoxGeometry(24.7, 1.5, 13.0), upperGlassMat);
        winRow.position.y = f * 3.05 + 1.55;
        upperCentral.add(winRow);
      }
    }
    const upperFins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 9.1, 0.34), whiteMat, 20);
    const dObj = new THREE.Object3D();
    for (let i = 0; i < 20; i++) {
      dObj.position.set(-11.8 + (i / 19) * 23.6, 4.55, 6.72);
      dObj.updateMatrix();
      upperFins.setMatrixAt(i, dObj.matrix);
    }
    upperFins.instanceMatrix.needsUpdate = true;
    upperFins.computeBoundingSphere();
    upperCentral.add(upperFins);
    this.exteriorFacadeCutaway.add(upperCentral);

    // Courtyard white stone planters with layered flowers & multi-part composite shade trees
    const planterWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f6f2, roughness: 0.62 });
    const planterTrimMat = new THREE.MeshStandardMaterial({ color: 0xe3dfd6, roughness: 0.55 });
    const flowerPink = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.72 });
    const flowerGold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.72 });

    for (const side of [-1, 1]) {
      const planter = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.58, 2.5), planterWhiteMat);
      planter.position.set(side * 7.2, 0.29, 13.6);
      planter.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(5.16, 0.08, 2.66), planterTrimMat);
      cap.position.set(side * 7.2, 0.6, 13.6);
      this.scene.add(planter, cap);

      for (let t = -1; t <= 1; t++) {
        const shrub = this.createPottedIndoorPlant(1.05);
        shrub.position.set(side * 7.2 + t * 1.45, 0.35, 13.6);
        this.scene.add(shrub);

        const bloom = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.14, 0),
          t === 0 ? flowerGold : flowerPink,
        );
        bloom.position.set(side * 7.2 + t * 1.45, 1.05, 14.15);
        this.scene.add(bloom);
      }

      // Multi-part composite shade tree flanking courtyard
      const tree = this.createCompositeTree(1.12, side > 0 ? 1 : 2);
      tree.position.set(side * 10.1, 0, 18.2);
      this.scene.add(tree);
    }
  }

  // ============================================================================
  // SCENE 02 & 03 — SUNLIT MAIN LOBBY, 20/11 SCULPTURE, CHESSBOARD, PIANO & F-STAR
  // ============================================================================

  private buildMainEntranceAndLobby() {
    // 1. Vibrant Blue Main Entrance Banner ("Welcome to FPT SCHOOLS")
    const bannerMat = new THREE.MeshBasicMaterial({
      map: createSignCanvasTexture('Welcome to FPT SCHOOLS', 'Trải nghiệm để trưởng thành', {
        bg: '#0e70d2',
        bgEnd: '#0955a8',
        fg: '#ffffff',
        accent: '#f78520',
        width: 1024,
        height: 220,
      }),
    });
    const canopyBlue = new THREE.MeshStandardMaterial({ color: 0x0b5eb3, roughness: 0.42 });
    const canopyBanner = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.9, 0.36), [
      canopyBlue, canopyBlue, canopyBlue, canopyBlue, bannerMat, canopyBlue,
    ]);
    canopyBanner.position.set(0, 4.35, 7.65);
    this.exteriorFacadeCutaway.add(canopyBanner);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.68 });
    const blueWainscotMat = new THREE.MeshStandardMaterial({ color: 0x7cbde6, roughness: 0.66 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xb7dcf2,
      roughness: 0.08,
      metalness: 0.14,
      transparent: true,
      opacity: 0.32,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const exteriorWindowGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x5c8eb3,
      roughness: 0.12,
      metalness: 0.32,
      clearcoat: 0.9,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x56606d, roughness: 0.35, metalness: 0.65 });

    for (const side of [-1, 1]) {
      const facadePane = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.2, 0.24), wallMat);
      facadePane.position.set(side * 6.7, 2.6, 7.4);
      this.exteriorFacadeCutaway.add(facadePane);

      // Architectural recessed window bay with aluminum frame & vertical mullions
      const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 0.32), frameMat);
      frameOuter.position.set(side * 6.1, 2.15, 7.44);
      const frontWindow = new THREE.Mesh(new THREE.BoxGeometry(6.1, 2.95, 0.34), exteriorWindowGlassMat);
      frontWindow.position.set(side * 6.1, 2.15, 7.45);
      this.exteriorFacadeCutaway.add(frameOuter, frontWindow);

      for (const mx of [-2.0, 0.0, 2.0]) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.1, 0.38), frameMat);
        mullion.position.set(side * 6.1 + mx, 2.15, 7.46);
        this.exteriorFacadeCutaway.add(mullion);
      }

      // Flanking crisp white architectural entrance columns seated cleanly beneath the Welcome canopy banner
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 3.4, 0.56),
        new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.55 }),
      );
      pillar.position.set(side * 2.15, 1.7, 7.48);
      this.exteriorFacadeCutaway.add(pillar);
    }

    // Automatic Sliding Main Glass Doors (3.2m tall, realistic scale!)
    const doorGeo = new THREE.BoxGeometry(1.74, METRIC_SCALE_SPEC_3D.doorHeightMeters.mainDoor, 0.1);
    this.mainDoorLeft = new THREE.Mesh(doorGeo, glassMat);
    this.mainDoorLeft.position.set(-0.88, 1.6, 7.4);
    this.mainDoorRight = new THREE.Mesh(doorGeo, glassMat);
    this.mainDoorRight.position.set(0.88, 1.6, 7.4);

    const handleGeo = new THREE.CylinderGeometry(0.024, 0.024, 1.25, 10);
    const hL = new THREE.Mesh(handleGeo, frameMat);
    hL.position.set(0.68, 0, 0.08);
    this.mainDoorLeft.add(hL);
    const hR = new THREE.Mesh(handleGeo, frameMat);
    hR.position.set(-0.68, 0, 0.08);
    this.mainDoorRight.add(hR);
    this.scene.add(this.mainDoorLeft, this.mainDoorRight);

    // 2. Bright Checkered Grey & Ivory Lobby Floor (z: 7.4 -> -6.0)
    const lobbyFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(23.4, 13.6),
      new THREE.MeshStandardMaterial({
        map: createTileGridTexture('#e5eaf0', '#c2cbd5', 512, 8),
        roughness: 0.44,
        metalness: 0.06,
      }),
    );
    lobbyFloor.rotation.x = -Math.PI / 2;
    lobbyFloor.position.set(0, 0.01, 0.6);
    lobbyFloor.receiveShadow = true;
    this.scene.add(lobbyFloor);

    // Giant Black & White Checkered Chessboard Mat in Lobby Center (faithful to ENV_02!)
    const chessFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 3.2),
      new THREE.MeshStandardMaterial({
        map: createTileGridTexture({
          colorA: '#f8fafc',
          colorB: '#2b323d',
          groutColor: '#cbd5e1',
          size: 256,
          repeatX: 4,
          repeatY: 3,
          checker: true,
        }),
        roughness: 0.48,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    chessFloor.rotation.x = -Math.PI / 2;
    chessFloor.position.set(0, 0.025, 1.9);
    chessFloor.receiveShadow = true;
    this.scene.add(chessFloor);

    // Sculpted Floral "20/11" Celebration Stage in Center Lobby (faithful to ENV_02 — ZERO baked teacher!)
    const stageGroup = new THREE.Group();
    stageGroup.position.set(0, 0, -0.75);
    stageGroup.userData.interactId = 'piano_corner';

    const stageRedMat = new THREE.MeshStandardMaterial({ color: 0xe64833, roughness: 0.48 });
    const backdropDarkMat = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.55 });
    const floralMat = new THREE.MeshStandardMaterial({
      map: createFloral2011Texture(),
      roughness: 0.52,
    });

    const stagePlinth = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.24, 1.45), stageRedMat);
    stagePlinth.position.y = 0.12;
    stagePlinth.castShadow = true;
    stagePlinth.receiveShadow = true;

    const screenBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.35, 0.14), backdropDarkMat);
    screenBack.position.set(0, 1.4, -0.58);
    screenBack.castShadow = true;

    // 3D Sculpted "2", "0", "/", "1", "1" floral numerals standing on coral-red podium
    const shape2 = new THREE.Shape();
    shape2.moveTo(-0.34, 0.0);
    shape2.lineTo(0.34, 0.0);
    shape2.lineTo(0.34, 0.22);
    shape2.lineTo(-0.04, 0.22);
    shape2.lineTo(0.28, 0.64);
    shape2.quadraticCurveTo(0.38, 0.82, 0.34, 0.98);
    shape2.quadraticCurveTo(0.28, 1.18, 0.02, 1.18);
    shape2.quadraticCurveTo(-0.28, 1.18, -0.34, 0.92);
    shape2.lineTo(-0.14, 0.86);
    shape2.quadraticCurveTo(-0.1, 0.98, 0.02, 0.98);
    shape2.quadraticCurveTo(0.14, 0.98, 0.14, 0.86);
    shape2.quadraticCurveTo(0.14, 0.76, 0.04, 0.62);
    shape2.lineTo(-0.34, 0.16);
    shape2.closePath();

    const digit2Geo = new THREE.ExtrudeGeometry(shape2, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    const digit2 = new THREE.Mesh(digit2Geo, floralMat);
    digit2.position.set(-1.34, 0.24, -0.02);

    const digit0 = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.17, 12, 24), floralMat);
    digit0.position.set(-0.46, 0.84, 0.1);
    const slash = new THREE.Mesh(new THREE.BoxGeometry(0.17, 1.24, 0.22), floralMat);
    slash.position.set(0.26, 0.84, 0.1);
    slash.rotation.z = -0.28;
    const digit1a = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.16, 0.24), floralMat);
    digit1a.position.set(0.84, 0.82, 0.1);
    const digit1b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.16, 0.24), floralMat);
    digit1b.position.set(1.34, 0.82, 0.1);

    const floralBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.52),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('CHÀO MỪNG NGÀY NHÀ GIÁO VIỆT NAM', '20 / 11 · FPT SCHOOL HUẾ', {
          bg: '#262c36',
          fg: '#fff6e0',
          accent: '#f47824',
          width: 768,
          height: 128,
        }),
      }),
    );
    floralBanner.position.set(0, 2.05, -0.49);

    stageGroup.add(stagePlinth, screenBack, digit2, digit0, slash, digit1a, digit1b, floralBanner);
    this.scene.add(stageGroup);
    this.clickables.push(stageGroup);

    // Lobby Side Walls with cheerful sky-blue wainscoting + Full Indoor Ceiling Slab (prevents sky/hill leak)
    const lobbyWallTintedMat = new THREE.MeshStandardMaterial({ color: 0xeee8dc, roughness: 0.7 });
    for (const side of [-1, 1]) {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.4, 13.6), lobbyWallTintedMat);
      upper.position.set(side * 11.45, 2.7, 0.6);
      const wainscot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.35, 13.4), blueWainscotMat);
      wainscot.position.set(side * 11.42, 0.68, 0.6);
      this.scene.add(upper, wainscot);
    }

    const lobbyCeilingSlab = new THREE.Mesh(
      new THREE.BoxGeometry(23.2, 0.24, 13.8),
      new THREE.MeshStandardMaterial({ color: 0xe4dfd4, roughness: 0.85 }),
    );
    lobbyCeilingSlab.position.set(0, 5.38, 0.6);
    this.scene.add(lobbyCeilingSlab);

    // Lobby Ceiling: Iconic Orange, White & Charcoal Acoustic Linear Slats + Warm Light Strips
    const slatColors = [0xf26f1d, 0xf2eee6, 0x5c6673];
    for (let i = 0; i < 15; i++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.36, 13.0),
        new THREE.MeshStandardMaterial({ color: slatColors[i % 3], roughness: 0.56 }),
      );
      slat.position.set(-10.2 + i * 1.45, 5.12, 0.6);
      this.scene.add(slat);
    }

    // Upright Glossy Black School Piano on West Lobby Wall (faithful to ENV_02!)
    const pianoMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e222a,
      roughness: 0.16,
      metalness: 0.18,
      clearcoat: 0.9,
    });
    const pianoGroup = new THREE.Group();
    pianoGroup.position.set(-10.1, 0, 2.3);
    pianoGroup.userData.interactId = 'piano_corner';

    const pianoBody = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.38, 1.65), pianoMat);
    pianoBody.position.y = 0.69;
    pianoBody.castShadow = true;
    const keybed = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 1.56), pianoMat);
    keybed.position.set(0.38, 0.78, 0);
    const whiteKeys = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 1.38),
      new THREE.MeshStandardMaterial({ color: 0xfbfcfd, roughness: 0.3 }),
    );
    whiteKeys.position.set(0.44, 0.86, 0);
    const musicSheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.32, 0.44),
      new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.85 }),
    );
    musicSheet.position.set(0.38, 1.16, 0);
    musicSheet.rotation.z = -0.18;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.86), pianoMat);
    bench.position.set(1.02, 0.23, 0);

    // Colorful "Let's Music" plaque above Piano
    const musicSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.1),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture("Let's Music", 'GÓC ÂM NHẠC FPT SCHOOL HUẾ', {
          bg: '#fff9ee',
          fg: '#e65b1c',
          accent: '#2885d4',
          width: 512,
          height: 220,
        }),
      }),
    );
    musicSign.rotation.y = Math.PI / 2;
    musicSign.position.set(-1.12, 2.55, 0);

    // Potted green plant beside piano
    const pianoPlant = this.createPottedIndoorPlant(1.1);
    pianoPlant.position.set(-0.2, 0, -1.35);

    pianoGroup.add(pianoBody, keybed, whiteKeys, musicSheet, bench, musicSign, pianoPlant);
    this.scene.add(pianoGroup);
    this.clickables.push(pianoGroup);

    // Lobby White Planters with Potted Tropical Foliage
    const seatWhite = new THREE.MeshStandardMaterial({ color: 0xf7f6f2, roughness: 0.56 });
    for (const [px, pz] of [
      [-5.5, -0.5],
      [5.5, 3.1],
    ]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.54, 1.4), seatWhite);
      box.position.set(px, 0.27, pz);
      box.castShadow = true;
      box.receiveShadow = true;
      const pA = this.createPottedIndoorPlant(0.95);
      pA.position.set(px - 0.55, 0.25, pz);
      const pB = this.createPottedIndoorPlant(1.08);
      pB.position.set(px + 0.52, 0.25, pz);
      this.scene.add(box, pA, pB);
    }

    // East Lobby Gallery Wall (F-STAR CORNER now sits in its exact Phase 06.4 location across the Library glass wall!)
    const lobbyGalleryBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.2),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('FPT SCHOOL HUẾ · KHÔNG GIAN TRẢI NGHIỆM', 'THƯ VIỆN & F-STAR CORNER PHÍA TRƯỚC →', {
          bg: '#fff8ec',
          fg: '#1a3854',
          accent: '#f26f1d',
          width: 768,
          height: 256,
        }),
      }),
    );
    lobbyGalleryBanner.rotation.y = -Math.PI / 2;
    lobbyGalleryBanner.position.set(11.08, 2.45, 0.2);
    this.scene.add(lobbyGalleryBanner);

    // North Lobby Wall framing Corridor Entry (x ∈ [-4.15, 4.15] wide open!)
    for (const side of [-1, 1]) {
      const partition = new THREE.Mesh(new THREE.BoxGeometry(7.6, 5.4, 0.35), wallMat);
      partition.position.set(side * 7.95, 2.7, -6.0);
      this.scene.add(partition);
    }
  }

  // ============================================================================
  // SCENE 04 & 08 — BRIGHT 5-VALUES CORRIDOR & OPEN TURN TO EXTERIOR F-STAR HALLWAY
  // ============================================================================

  private buildCorridorFiveValues() {
    // Extended corridor floor connecting Lobby (-6.0) -> Library Door (-14.8) AND turning East (+X) around glass corner
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(19.2, 9.2),
      new THREE.MeshStandardMaterial({
        map: createTileGridTexture('#edf1f5', '#dae1e8', 512, 10),
        roughness: 0.46,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(5.2, 0.012, -10.4);
    floor.receiveShadow = true;
    this.scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xeee9df, roughness: 0.7 });
    const diagBlueMat = new THREE.MeshStandardMaterial({ color: 0x7cbde6, roughness: 0.68 });

    // West corridor wall runs full length (-6.0 -> -14.8)
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.2, 9.2), wallMat);
    westWall.position.set(-4.25, 2.6, -10.4);
    const westWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.4, 9.0), diagBlueMat);
    westWainscot.position.set(-4.22, 0.7, -10.4);
    this.scene.add(westWall, westWainscot);

    // East corridor wall ends at z = -10.6 so students can walk smoothly East around the glass corner to F-STAR CORNER!
    const eastWallSouth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.2, 4.8), wallMat);
    eastWallSouth.position.set(4.25, 2.6, -8.3);
    const eastWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.4, 4.7), diagBlueMat);
    eastWainscot.position.set(4.22, 0.7, -8.3);
    const southHallWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 5.2, 0.32), wallMat);
    southHallWall.position.set(9.4, 2.6, -10.6);
    const southHallWainscot = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.4, 0.38), diagBlueMat);
    southHallWainscot.position.set(9.4, 0.7, -10.6);
    this.scene.add(eastWallSouth, eastWainscot, southHallWall, southHallWainscot);

    // Corridor ceiling slab spanning both main corridor and eastern turnaround to F-STAR Hallway
    const corridorCeiling = new THREE.Mesh(
      new THREE.BoxGeometry(19.4, 0.24, 9.4),
      new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.85 }),
    );
    corridorCeiling.position.set(5.2, 5.12, -10.4);
    this.scene.add(corridorCeiling);

    // Iconic Green "5 GIÁ TRỊ" Mural on West Corridor Wall
    const mural = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 2.65),
      new THREE.MeshBasicMaterial({ map: createCorridorFiveValuesTexture() }),
    );
    mural.rotation.y = Math.PI / 2;
    mural.position.set(-4.01, 2.65, -10.4);
    this.scene.add(mural);

    // Wayfinding sign pointing East around glass corner to F-STAR CORNER
    const fstarWaySign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.88),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('F-STAR CORNER & BẢNG VINH DANH →', 'Đi vòng qua hành lang bên phải vách kính', {
          bg: '#1c2b59',
          fg: '#ffffff',
          accent: '#f26f1d',
          width: 640,
          height: 176,
        }),
      }),
    );
    fstarWaySign.position.set(8.6, 2.85, -10.82);
    fstarWaySign.rotation.y = Math.PI;
    this.scene.add(fstarWaySign);

    // Potted greenery flanking library glass corridor (faithful to ENV_04)
    for (const [px, pz] of [
      [-3.4, -13.6],
      [3.4, -13.6],
    ]) {
      const plant = this.createPottedIndoorPlant(1.05);
      plant.position.set(px, 0, pz);
      this.scene.add(plant);
    }
  }

  // ============================================================================
  // SCENE 05, 06, 07 — CROWN-JEWEL SUNLIT FPT SCHOOL HUẾ LIBRARY INTERIOR
  // ============================================================================

  private buildGlassLibraryFacadeAndInterior(passportAlreadyIssued: boolean) {
    const woodTex = createWoodGrainTexture('#e4bf8c', '#c69a62');
    const boothWoodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62 });

    // 1. Crystal-Clear Tempered Glass Partitions (Front Entrance z=-14.8 + Right Side Wall x=+6.2)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f7ff,
      roughness: 0.06,
      metalness: 0.08,
      transparent: true,
      opacity: 0.2,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const mullionMat = new THREE.MeshStandardMaterial({ color: 0xb6bec8, roughness: 0.26, metalness: 0.78 });
    const stripeRed = new THREE.MeshBasicMaterial({ color: 0xe6493e });
    const stripeBlue = new THREE.MeshBasicMaterial({ color: 0x2578cf });
    const stripeGreen = new THREE.MeshBasicMaterial({ color: 0x33a854 });

    // Front glass wall LEFT of main doors (x ∈ [-11.6, -1.9])
    const frontGlassLeft = new THREE.Mesh(new THREE.BoxGeometry(9.7, 4.6, 0.08), glassMat);
    frontGlassLeft.position.set(-6.75, 2.3, -14.8);
    this.scene.add(frontGlassLeft);
    // Front glass wall RIGHT of main doors stopping cleanly at glass corner x = +6.2 (x ∈ [+1.9, +6.2])
    const frontGlassRight = new THREE.Mesh(new THREE.BoxGeometry(4.3, 4.6, 0.08), glassMat);
    frontGlassRight.position.set(4.05, 2.3, -14.8);
    this.scene.add(frontGlassRight);

    for (const mx of [-9.4, -5.6, -1.95, 1.95, 4.2, 6.2]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.6, 0.12), mullionMat);
      mullion.position.set(mx, 2.3, -14.8);
      this.scene.add(mullion);
    }

    // Signature FPT red/blue/green horizontal stripes on front glass panels
    for (const [cx, w] of [
      [-6.75, 9.6],
      [4.05, 4.2],
    ]) {
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.11), stripeRed);
      s1.position.set(cx, 1.38, -14.8);
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.11), stripeBlue);
      s2.position.set(cx, 1.24, -14.8);
      const s3 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.11), stripeGreen);
      s3.position.set(cx, 1.1, -14.8);
      this.scene.add(s1, s2, s3);
    }

    // Header Sign + Glowing Green EXIT Sign above Library Double Glass Doors
    const libSign = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.82, 0.18),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('PHÒNG ĐỌC · THƯ VIỆN', 'GAMMA 1.01 · FPT SCHOOL HUẾ', {
          bg: '#ffffff',
          fg: '#1b3852',
          accent: '#f26f1d',
          width: 768,
          height: 120,
        }),
      }),
    );
    libSign.position.set(0, 3.88, -14.72);
    this.libraryFrontCutaway.add(libSign);

    const exitSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.34, 0.08),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('EXIT', undefined, {
          bg: '#118a43',
          fg: '#ffffff',
          width: 256,
          height: 96,
        }),
      }),
    );
    exitSign.position.set(0, 3.48, -14.94);
    this.scene.add(exitSign);

    // Double Sliding Glass Doors into Library (3.2m tall, centered at x = 0, z = -14.8)
    const libDoorGeo = new THREE.BoxGeometry(1.82, METRIC_SCALE_SPEC_3D.doorHeightMeters.libraryDoor, 0.09);
    this.libDoorLeft = new THREE.Mesh(libDoorGeo, glassMat);
    this.libDoorLeft.position.set(-0.92, 1.6, -14.8);
    this.libDoorRight = new THREE.Mesh(libDoorGeo, glassMat);
    this.libDoorRight.position.set(0.92, 1.6, -14.8);

    const longHandleGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.45, 10);
    const lh1 = new THREE.Mesh(longHandleGeo, mullionMat);
    lh1.position.set(0.72, 0.05, 0.08);
    this.libDoorLeft.add(lh1);
    const lh2 = new THREE.Mesh(longHandleGeo, mullionMat);
    lh2.position.set(-0.72, 0.05, 0.08);
    this.libDoorRight.add(lh2);
    this.scene.add(this.libDoorLeft, this.libDoorRight);

    // =========================================================================
    // CRITICAL PHASE 06.4 ELEMENT: RIGHT TRANSPARENT GLASS PARTITION WALL (x = +6.2)
    // Separates Library Interior (x < 6.2) from Exterior Hallway & F-STAR CORNER (x > 6.2)
    // Visualized crystal-clear so players see F-STAR CORNER & hallway NPCs LIVE through the glass!
    // =========================================================================
    const sideGlassWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.9, 17.6), glassMat);
    sideGlassWall.position.set(6.2, 2.45, -23.6);
    this.scene.add(sideGlassWall);

    // Sleek vertical stainless-steel mullions & frameless glass header/footer rails along x = +6.2
    const glassTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 17.8), mullionMat);
    glassTopRail.position.set(6.2, 4.92, -23.6);
    const glassBottomRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 17.8), mullionMat);
    glassBottomRail.position.set(6.2, 0.05, -23.6);
    this.scene.add(glassTopRail, glassBottomRail);

    for (let gz = -15.0; gz >= -32.2; gz -= 2.85) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.9, 0.1), mullionMat);
      m.position.set(6.2, 2.45, gz);
      this.scene.add(m);
    }

    // Decorative vertical handles & "THƯ VIỆN THÂN THIỆN" translucent banner on the side glass
    for (const hz of [-22.4, -22.7]) {
      const gh = new THREE.Mesh(longHandleGeo, mullionMat);
      gh.position.set(6.1, 1.35, hz);
      this.scene.add(gh);
    }
    const friendlyBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 1.5),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('THƯ VIỆN', 'THÂN THIỆN · FPT', {
          bg: '#2158b8',
          fg: '#ffffff',
          accent: '#f26f1d',
          width: 256,
          height: 360,
        }),
        side: THREE.DoubleSide,
      }),
    );
    friendlyBanner.rotation.y = -Math.PI / 2;
    friendlyBanner.position.set(6.14, 2.85, -25.6);
    this.scene.add(friendlyBanner);

    // Sleek silver 2-tier library book cart parked right outside the glass wall (matching photo!)
    const cartGroup = new THREE.Group();
    cartGroup.position.set(7.1, 0, -16.8);
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.25, metalness: 0.72 });
    const shelfB = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.92), steelMat);
    shelfB.position.y = 0.28;
    const shelfT = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.92), steelMat);
    shelfT.position.y = 0.78;
    for (const [cx, cz] of [
      [-0.24, -0.42],
      [0.24, -0.42],
      [-0.24, 0.42],
      [0.24, 0.42],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 8), steelMat);
      post.position.set(cx, 0.46, cz);
      cartGroup.add(post);
    }
    cartGroup.add(shelfB, shelfT);
    this.scene.add(cartGroup);

    // =========================================================================
    // 2. WARM CREAM SUNLIT LIBRARY FLOOR + EXTERIOR HALLWAY FLOOR (UNIFIED SPACE!)
    // =========================================================================
    const libFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(18.0, 18.2),
      new THREE.MeshStandardMaterial({
        map: createTileGridTexture('#efe5d4', '#dfd3be', 512, 10),
        roughness: 0.4,
        metalness: 0.04,
      }),
    );
    libFloor.rotation.x = -Math.PI / 2;
    libFloor.position.set(-2.7, 0.015, -23.7);
    libFloor.receiveShadow = true;
    this.scene.add(libFloor);

    // Exterior Sunlit Hallway Floor across the glass wall (x ∈ [+6.2, +14.6], z ∈ [-32.4, -14.8])
    const fstarHallFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 18.2),
      new THREE.MeshStandardMaterial({
        map: createTileGridTexture('#e8e4dc', '#d5d0c7', 512, 6),
        roughness: 0.42,
        metalness: 0.04,
      }),
    );
    fstarHallFloor.rotation.x = -Math.PI / 2;
    fstarHallFloor.position.set(10.5, 0.014, -23.7);
    fstarHallFloor.receiveShadow = true;
    this.scene.add(fstarHallFloor);

    // Warm golden diagonal morning sunlight pools across the library floor (matching photo!)
    const sunPatchMat = new THREE.MeshBasicMaterial({
      color: 0xffd57a,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i++) {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.2), sunPatchMat);
      patch.rotation.x = -Math.PI / 2;
      patch.rotation.z = -0.2;
      patch.position.set(-5.8 + i * 1.1, 0.026, -21.2 - i * 2.8);
      this.scene.add(patch);
    }

    const libWallMat = new THREE.MeshStandardMaterial({ color: 0xf2ece1, roughness: 0.7 });
    const libBackBlueMat = new THREE.MeshStandardMaterial({ color: 0x8eb8d5, roughness: 0.72 });
    const hallwayBlueWainscot = new THREE.MeshStandardMaterial({ color: 0x4ca2dc, roughness: 0.62 });

    const backLibWall = new THREE.Mesh(new THREE.BoxGeometry(26.8, 5.2, 0.35), libBackBlueMat);
    backLibWall.position.set(1.5, 2.6, -32.6);

    // Exterior F-STAR Hallway East Wall & North Wall
    const eastHallWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 22.4), libWallMat);
    eastHallWall.position.set(14.55, 2.6, -21.6);
    const northHallWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 5.2, 0.35), libWallMat);
    northHallWall.position.set(10.4, 2.6, -31.5);
    const northHallWainscot = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.35, 0.4), hallwayBlueWainscot);
    northHallWainscot.position.set(10.4, 0.68, -31.48);

    // Modern industrial-warm Library & Hallway ceiling slab
    const libCeiling = new THREE.Mesh(
      new THREE.BoxGeometry(27.0, 0.28, 18.8),
      new THREE.MeshStandardMaterial({ color: 0xbcc1c8, roughness: 0.84 }),
    );
    libCeiling.position.set(1.5, 5.25, -23.8);
    this.scene.add(backLibWall, eastHallWall, northHallWall, northHallWainscot, libCeiling);

    // Acoustic orange/white/grey ceiling baffles over the Exterior F-STAR Hallway (faithful to F-STAR photo!)
    const hallSlatColors = [0xf26f1d, 0xf2eee6, 0x67707c];
    for (let i = 0; i < 8; i++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.3, 17.4),
        new THREE.MeshStandardMaterial({ color: hallSlatColors[i % 3], roughness: 0.56 }),
      );
      slat.position.set(7.0 + i * 0.98, 4.98, -23.4);
      this.scene.add(slat);
    }

    // Recessed bright square LED grid light panels on Library ceiling
    const panelLightMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
    for (let px = -9.0; px <= 4.0; px += 4.3) {
      for (let pz = -17.4; pz >= -30.0; pz -= 4.1) {
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), panelLightMat);
        panel.rotation.x = Math.PI / 2;
        panel.position.set(px, 5.09, pz);
        this.scene.add(panel);
      }
    }

    // =========================================================================
    // 3. LEFT WALL (x = -11.6): SUNLIT WINDOWS WITH SKY-BLUE BLINDS + RECEPTION WALL
    // =========================================================================
    const blindBlueMat = new THREE.MeshStandardMaterial({ color: 0x6ea9d8, roughness: 0.78 });
    const leftWallLow = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.05, 18.4), libWallMat);
    leftWallLow.position.set(-11.6, 0.525, -23.8);
    const leftWallTop = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.85, 18.4), libWallMat);
    leftWallTop.position.set(-11.6, 4.78, -23.8);
    const leftWinGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.3, 18.0), glassMat);
    leftWinGlass.position.set(-11.6, 2.7, -23.8);
    const leftBlinds = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.08, 17.6), blindBlueMat);
    leftBlinds.position.set(-11.45, 3.82, -23.8);
    this.scene.add(leftWallLow, leftWallTop, leftWinGlass, leftBlinds);

    // Window mullions & sunlit potted plants along the reading zone windowsill (z = -22.5 -> -31.5)
    for (let wz = -22.8; wz >= -31.4; wz -= 2.8) {
      const mull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.4, 0.14), mullionMat);
      mull.position.set(-11.55, 2.7, wz);
      this.scene.add(mull);
      const sillPlant = this.createPottedIndoorPlant(0.68);
      sillPlant.position.set(-11.15, 1.04, wz + 0.9);
      this.scene.add(sillPlant);
    }

    // =========================================================================
    // 4. SIGNATURE COLORFUL CIRCULAR RING PENDANT LIGHTS OVERHEAD (11 RINGS!)
    // Exact match to "Thư viện FPT Huế sống động.png": Red, Yellow (with center globe), Blue, Pink, White
    // =========================================================================
    const rodMat = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.45, metalness: 0.65 });
    const globeMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    const ringSpecs: Array<{ x: number; z: number; r: number; color: number; hasGlobe?: boolean }> = [
      { x: -7.4, z: -17.6, r: 0.86, color: 0xe63939 },
      { x: -2.4, z: -17.4, r: 0.96, color: 0xe63939 },
      { x: 2.8, z: -17.8, r: 0.96, color: 0x1e78d6 },
      { x: -5.2, z: -20.8, r: 0.82, color: 0xee85b5 },
      { x: -0.2, z: -20.8, r: 1.04, color: 0xf7c318, hasGlobe: true },
      { x: 4.2, z: -21.2, r: 0.88, color: 0xf7f8fa },
      { x: -6.8, z: -24.8, r: 0.9, color: 0xf7f8fa },
      { x: -1.6, z: -25.2, r: 0.98, color: 0xf7c318, hasGlobe: true },
      { x: 3.4, z: -25.6, r: 0.86, color: 0xe63939 },
      { x: -4.2, z: -29.2, r: 0.84, color: 0xee85b5 },
      { x: 1.4, z: -29.4, r: 0.88, color: 0x1e78d6 },
    ];
    for (const rs of ringSpecs) {
      const ringGroup = new THREE.Group();
      ringGroup.position.set(rs.x, 4.35, rs.z);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(rs.r, 0.11, 12, 32),
        new THREE.MeshStandardMaterial({
          color: rs.color,
          emissive: rs.color,
          emissiveIntensity: 0.56,
          roughness: 0.28,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.82, 6), rodMat);
      rod.position.y = 0.41;
      ringGroup.add(ring, rod);
      if (rs.hasGlobe) {
        const spokeA = new THREE.Mesh(new THREE.BoxGeometry(rs.r * 1.9, 0.03, 0.05), rodMat);
        const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, rs.r * 1.9), rodMat);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), globeMat);
        globe.position.y = -0.14;
        ringGroup.add(spokeA, spokeB, globe);
      }
      this.scene.add(ringGroup);
    }

    // =========================================================================
    // 5. LEFT SIDE (x < 0): CURVED WHITE & ORANGE "INFORMATION" COUNTER + FPT RECEPTION WALL
    // Exact faithful match to "Quầy thư viện FPT ấm áp.png" & "Thư viện FPT Huế sống động.png" (ZERO baked human!)
    // =========================================================================
    const deskGroup = new THREE.Group();
    deskGroup.position.set(-7.15, 0, -19.2);
    deskGroup.rotation.y = Math.PI / 2; // Front curved orange arch & INFORMATION text face +X into central Library!
    deskGroup.userData.interactId = 'librarian';

    const deskWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfdfcf9, roughness: 0.34 });
    const deskOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf26f1d, roughness: 0.4 });
    const counterH = METRIC_SCALE_SPEC_3D.infoCounterHeightMeters;

    const deskMain = new THREE.Mesh(new THREE.BoxGeometry(3.85, counterH, 1.08), deskWhiteMat);
    deskMain.position.y = counterH / 2;
    deskMain.castShadow = true;
    deskMain.receiveShadow = true;
    const deskCurveL = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, counterH, 20), deskWhiteMat);
    deskCurveL.position.set(-1.92, counterH / 2, 0);
    const deskCurveR = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, counterH, 20), deskWhiteMat);
    deskCurveR.position.set(1.92, counterH / 2, 0);

    // Signature smooth orange semi-circular arch recessed on front of counter
    const archShape = new THREE.Shape();
    archShape.absarc(0, 0, 0.86, 0, Math.PI, false);
    archShape.lineTo(-0.86, 0);
    const orangeArch = new THREE.Mesh(
      new THREE.ExtrudeGeometry(archShape, {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 3,
      }),
      deskOrangeMat,
    );
    orangeArch.position.set(-0.35, 0.02, 0.5);

    const infoLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.36),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('INFORMATION', undefined, {
          bg: '#fdfcf9',
          fg: '#e04f26',
          width: 384,
          height: 96,
        }),
      }),
    );
    infoLabel.position.set(1.05, 0.78, 0.56);

    // Librarian Countertop Props: Laptop, Office Printer, Stacked Books & Potted Plant
    const deviceDarkMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.35, metalness: 0.35 });
    const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.28), deviceDarkMat);
    laptopBase.position.set(0.75, counterH + 0.015, -0.05);
    const laptopScreen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.02), deviceDarkMat);
    laptopScreen.position.set(0.75, counterH + 0.15, -0.2);
    laptopScreen.rotation.x = -0.2;
    const printer = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.38), deviceDarkMat);
    printer.position.set(-0.68, counterH + 0.13, -0.08);
    const deskPlant = this.createPottedIndoorPlant(0.56);
    deskPlant.position.set(1.75, counterH, 0.06);

    // FPT Education / FPT Schools / Trải Nghiệm Để Trưởng Thành Back Reception Wall (behind Librarian along West Wall)
    const backCabinet = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.45, 0.36), deskWhiteMat);
    backCabinet.position.set(0, 1.725, -3.55);
    const lowerOakCredenza = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.92, 0.56), boothWoodMat);
    lowerOakCredenza.position.set(0, 0.46, -3.4);
    const receptionMural = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, 2.05),
      new THREE.MeshBasicMaterial({ map: createFptReceptionWallTexture() }),
    );
    receptionMural.position.set(0, 2.15, -3.34);

    // Slanted 4-tier wooden magazine rack + framed "TỰ LẬP" poster + tall potted pothos plant (from ENV_06!)
    const magRack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.85, 0.42), boothWoodMat);
    magRack.position.set(-2.95, 0.925, -3.35);
    const tuLapPoster = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 1.02),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('TỰ LẬP', 'FPT SCHOOLS', {
          bg: '#1c56b8',
          fg: '#ffffff',
          accent: '#f26f1d',
          width: 256,
          height: 340,
        }),
      }),
    );
    tuLapPoster.position.set(3.25, 2.55, -3.34);
    const tallCornerPlant = this.createPottedIndoorPlant(1.38);
    tallCornerPlant.position.set(3.15, 0, -2.95);

    deskGroup.add(
      deskMain,
      deskCurveL,
      deskCurveR,
      orangeArch,
      infoLabel,
      laptopBase,
      laptopScreen,
      printer,
      deskPlant,
      backCabinet,
      lowerOakCredenza,
      receptionMural,
      magRack,
      tuLapPoster,
      tallCornerPlant,
    );
    this.scene.add(deskGroup);
    this.clickables.push(deskGroup);

    // 3D Crimson & Gold Heritage Passport resting visibly on top of the curved INFORMATION counter!
    this.deskPassportProp = this.createPassport3DProp();
    this.deskPassportProp.position.set(
      CAMPUS_LANDMARKS.passportDeskPropPos.x,
      counterH + 0.08,
      CAMPUS_LANDMARKS.passportDeskPropPos.z,
    );
    this.deskPassportProp.rotation.set(-Math.PI / 2 + 0.12, 0.45, 0);
    this.deskPassportProp.visible = !passportAlreadyIssued;
    this.scene.add(this.deskPassportProp);

    this.flyingPassportProp = this.createPassport3DProp();
    this.flyingPassportProp.visible = false;
    this.scene.add(this.flyingPassportProp);

    // =========================================================================
    // 6. RIGHT-FRONT (x > 0): LOW ORANGE-TRIMMED BOOKSHELVES #2 & #1 + CENTER-RIGHT DOUBLE BOOKCASE
    // Exact faithful match to "Thư viện FPT Huế sống động.png" & video 00:05–00:08!
    // =========================================================================
    const whiteShelfMat = new THREE.MeshStandardMaterial({ color: 0xfdfcf9, roughness: 0.44 });
    const orangeTrimMat = new THREE.MeshStandardMaterial({ color: 0xf26f1d, roughness: 0.4 });
    const bookColors = [0xe04f43, 0x2a6fe8, 0x1ea355, 0xf0ba18, 0x7c4de0, 0x11857c, 0xf27124];
    const bookGeo = new THREE.BoxGeometry(0.08, 0.25, 0.22);
    const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });

    const buildRightSideLowShelf = (
      x: number,
      z: number,
      shelfNumber: string,
      interactId: CampusInteractiveTargetId,
    ) => {
      const shelfGroup = new THREE.Group();
      shelfGroup.position.set(x, 0, z);
      shelfGroup.rotation.y = -Math.PI / 2; // Books & crisp number badge face -X into main Library aisle!
      shelfGroup.userData.interactId = interactId;

      const h = METRIC_SCALE_SPEC_3D.lowBookshelfHeightMeters;
      const w = 2.8;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.78), whiteShelfMat);
      body.position.y = h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      shelfGroup.add(body);

      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.1, 0.88), orangeTrimMat);
      topTrim.position.y = h + 0.03;
      const botTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.12, 0.88), orangeTrimMat);
      botTrim.position.y = 0.06;
      const sideTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.08, 0.88), orangeTrimMat);
      sideTrimL.position.set(-w / 2 - 0.02, h / 2 + 0.02, 0);
      const sideTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.08, 0.88), orangeTrimMat);
      sideTrimR.position.set(w / 2 + 0.02, h / 2 + 0.02, 0);
      shelfGroup.add(topTrim, botTrim, sideTrimL, sideTrimR);

      // Large crisp shelf number badge ("2" or "1")
      const numBadge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.46),
        new THREE.MeshBasicMaterial({
          map: createSignCanvasTexture(shelfNumber, undefined, {
            bg: '#f26f1d',
            fg: '#ffffff',
            width: 128,
            height: 128,
          }),
        }),
      );
      numBadge.rotation.y = Math.PI / 2;
      numBadge.position.set(w / 2 + 0.09, h - 0.32, 0);
      shelfGroup.add(numBadge);

      const topPlant = this.createPottedIndoorPlant(0.54);
      topPlant.position.set(-0.7, h + 0.08, 0);
      shelfGroup.add(topPlant);

      // 3 rows of colorful books packed on both aisle & glass sides
      const count = 3 * 13 * 2;
      const books = new THREE.InstancedMesh(bookGeo, bookMat, count);
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      let bi = 0;
      for (const side of [-1, 1]) {
        for (let row = 0; row < 3; row++) {
          for (let b = 0; b < 13; b++) {
            dummy.position.set(-1.14 + b * 0.19, 0.28 + row * 0.34, side * 0.36);
            dummy.scale.set(1, 0.82 + ((b * 5 + row) % 4) * 0.08, 1);
            dummy.updateMatrix();
            books.setMatrixAt(bi, dummy.matrix);
            col.setHex(bookColors[(b + row * 3 + (side > 0 ? 2 : 0)) % bookColors.length]);
            books.setColorAt(bi, col);
            bi++;
          }
        }
      }
      books.instanceMatrix.needsUpdate = true;
      if (books.instanceColor) books.instanceColor.needsUpdate = true;
      books.computeBoundingSphere();
      shelfGroup.add(books);

      this.scene.add(shelfGroup);
      this.clickables.push(shelfGroup);
    };

    // Bookshelf #2 in right-front near entrance, Bookshelf #1 right behind it along the glass wall
    buildRightSideLowShelf(4.7, -17.7, '2', 'bookshelf_2');
    buildRightSideLowShelf(4.7, -21.7, '1', 'bookshelf_1');

    // Center-Right Mid-Height Double-Sided Bookcase (signature foreground shelf in "Thư viện FPT Huế sống động.png")
    const centerCase = new THREE.Group();
    centerCase.position.set(1.4, 0, -25.6);
    centerCase.userData.interactId = 'bookshelf_1';
    const ch = 1.48;
    const cw = 3.1;
    const cBody = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 0.82), whiteShelfMat);
    cBody.position.y = ch / 2;
    cBody.castShadow = true;
    const cTop = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.12, 0.1, 0.92), orangeTrimMat);
    cTop.position.y = ch + 0.03;
    const cBot = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.12, 0.1, 0.92), orangeTrimMat);
    cBot.position.y = 0.05;
    const cSideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, ch + 0.06, 0.92), orangeTrimMat);
    cSideL.position.set(-cw / 2 - 0.02, ch / 2 + 0.02, 0);
    const cSideR = new THREE.Mesh(new THREE.BoxGeometry(0.1, ch + 0.06, 0.92), orangeTrimMat);
    cSideR.position.set(cw / 2 + 0.02, ch / 2 + 0.02, 0);
    const cPlant = this.createPottedIndoorPlant(0.56);
    cPlant.position.set(0.35, ch + 0.08, 0);
    centerCase.add(cBody, cTop, cBot, cSideL, cSideR, cPlant);

    const cBooks = new THREE.InstancedMesh(bookGeo, bookMat, 3 * 14 * 2);
    const cDummy = new THREE.Object3D();
    const cCol = new THREE.Color();
    let ci = 0;
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        for (let b = 0; b < 14; b++) {
          cDummy.position.set(-1.26 + b * 0.195, 0.32 + row * 0.41, side * 0.38);
          cDummy.scale.set(1, 0.84 + ((b * 7 + row) % 4) * 0.08, 1);
          cDummy.updateMatrix();
          cBooks.setMatrixAt(ci, cDummy.matrix);
          cCol.setHex(bookColors[(b + row * 2 + (side > 0 ? 1 : 4)) % bookColors.length]);
          cBooks.setColorAt(ci, cCol);
          ci++;
        }
      }
    }
    cBooks.instanceMatrix.needsUpdate = true;
    if (cBooks.instanceColor) cBooks.instanceColor.needsUpdate = true;
    cBooks.computeBoundingSphere();
    centerCase.add(cBooks);
    this.scene.add(centerCase);
    this.clickables.push(centerCase);

    // =========================================================================
    // 7. BACK WALL (z = -31.4): 3 WOODEN HOUSE-SHAPED GABLED READING BOOTHS + ORANGE ARMCHAIR
    // =========================================================================
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0x3b768f, roughness: 0.82 });
    const lampBlackMat = new THREE.MeshStandardMaterial({ color: 0x1f252d, roughness: 0.32, metalness: 0.3 });
    const bulbWarmMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });

    for (const bx of [-6.8, -2.8, 1.2]) {
      const booth = new THREE.Group();
      booth.position.set(bx, 0, -31.4);
      booth.userData.interactId = 'reading_booth';

      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.25, 1.6), boothWoodMat);
      sideL.position.set(-1.42, 1.125, 0);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.25, 1.6), boothWoodMat);
      sideR.position.set(1.42, 1.125, 0);
      const backP = new THREE.Mesh(new THREE.BoxGeometry(2.86, 2.25, 0.14), boothWoodMat);
      backP.position.set(0, 1.125, -0.76);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.44, 1.08), boothWoodMat);
      seat.position.set(0, 0.22, -0.2);
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.1, 1.02), cushionMat);
      cushion.position.set(0, 0.47, -0.2);

      const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 1.78), boothWoodMat);
      roofL.position.set(-0.74, 2.7, 0);
      roofL.rotation.z = 0.52;
      const roofR = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 1.78), boothWoodMat);
      roofR.position.set(0.74, 2.7, 0);
      roofR.rotation.z = -0.52;

      const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.24, 14), lampBlackMat);
      lamp.position.set(0, 2.48, 0.1);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), bulbWarmMat);
      bulb.position.set(0, 2.36, 0.1);

      booth.add(sideL, sideR, backP, seat, cushion, roofL, roofR, lamp, bulb);
      this.scene.add(booth);
      this.clickables.push(booth);
    }

    // Cozy Orange Lounge Armchair tucked in back-left sunlit corner (exact detail from photo!)
    const orangeChairMat = new THREE.MeshStandardMaterial({ color: 0xe66524, roughness: 0.78 });
    const loungeGroup = new THREE.Group();
    loungeGroup.position.set(-9.7, 0, -30.6);
    loungeGroup.rotation.y = 0.65;
    const lSeat = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.78), orangeChairMat);
    lSeat.position.y = 0.24;
    const lBack = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.18), orangeChairMat);
    lBack.position.set(0, 0.62, -0.32);
    loungeGroup.add(lSeat, lBack);
    this.scene.add(loungeGroup);

    // =========================================================================
    // 8. LEFT-MID SUNLIT READING ZONE: ROUND WHITE TABLES + SKY-BLUE & WHITE CHAIRS
    // =========================================================================
    const tableWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfd, roughness: 0.38 });
    const chairBlueMat = new THREE.MeshStandardMaterial({ color: 0x3b96d9, roughness: 0.52 });
    const openBookMat = new THREE.MeshStandardMaterial({ color: 0xfdf8ea, roughness: 0.85 });

    const buildRoundTableSet = (tx: number, tz: number) => {
      const tableH = METRIC_SCALE_SPEC_3D.readingTableHeightMeters;
      const chairH = METRIC_SCALE_SPEC_3D.chairSeatHeightMeters;

      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.06, 24), tableWhiteMat);
      top.position.set(tx, tableH, tz);
      top.castShadow = true;
      top.receiveShadow = true;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, tableH - 0.04, 12), boothWoodMat);
      leg.position.set(tx, (tableH - 0.04) / 2, tz);
      const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.04, 18), tableWhiteMat);
      tableBase.position.set(tx, 0.02, tz);

      const bookProp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.22), openBookMat);
      bookProp.position.set(tx + 0.18, tableH + 0.045, tz - 0.12);
      bookProp.rotation.y = 0.4;
      this.scene.add(top, leg, tableBase, bookProp);

      for (let c = 0; c < 4; c++) {
        const ang = (c * Math.PI) / 2 + 0.4;
        const cx = tx + Math.cos(ang) * 1.1;
        const cz = tz + Math.sin(ang) * 1.1;
        const mat = c % 2 === 0 ? chairBlueMat : tableWhiteMat;
        const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), mat);
        chairSeat.position.set(cx, chairH, cz);
        const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.05), mat);
        chairBack.position.set(
          cx + Math.cos(ang) * 0.19,
          chairH + 0.2,
          cz + Math.sin(ang) * 0.19,
        );
        chairBack.rotation.y = -ang + Math.PI / 2;
        const chairLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, chairH - 0.02, 8), boothWoodMat);
        chairLeg.position.set(cx, (chairH - 0.02) / 2, cz);
        this.scene.add(chairSeat, chairBack, chairLeg);
      }
    };
    buildRoundTableSet(-7.6, -24.8);
    buildRoundTableSet(-7.4, -28.4);

    // =========================================================================
    // 9. ACROSS THE TRANSPARENT GLASS WALL: F-STAR CORNER & BẢNG VINH DANH (x = +14.3, z = -21.2)
    // Positioned DIRECTLY OPPOSITE the Curved INFORMATION Counter so it is LIVE & VISIBLE through the glass!
    // =========================================================================
    const fStarGroup = new THREE.Group();
    fStarGroup.position.set(14.3, 0, -21.2);
    fStarGroup.userData.interactId = 'fstar_corner';

    const orangeFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 3.85, 7.6),
      new THREE.MeshStandardMaterial({ color: 0xf26f1d, roughness: 0.48 }),
    );
    orangeFrame.position.set(0.05, 2.25, 0);
    fStarGroup.add(orangeFrame);

    const galaxyWall = new THREE.Mesh(
      new THREE.PlaneGeometry(7.3, 3.55),
      new THREE.MeshBasicMaterial({ map: createFStarCornerTexture() }),
    );
    galaxyWall.rotation.y = -Math.PI / 2;
    galaxyWall.position.set(-0.05, 2.25, 0);
    fStarGroup.add(galaxyWall);

    // Signature Blue, Tilted Red, and Green Trophy Shelves (exact match to "Góc F-Star giữa dải ngân hà.png"!)
    const shelfSpecs = [
      { z: -2.35, w: 2.35, color: 0x1680d8, skew: 0 },
      { z: 0.0, w: 1.55, color: 0xe33a2b, skew: 0.1 },
      { z: 2.35, w: 2.35, color: 0x4ca62b, skew: 0 },
    ];
    const goldTrophyMat = new THREE.MeshStandardMaterial({
      color: 0xf2c14e,
      roughness: 0.22,
      metalness: 0.85,
    });
    for (const sp of shelfSpecs) {
      const unitMat = new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.44 });
      const unit = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.14, sp.w), unitMat);
      unit.position.set(-0.56, 0.57, sp.z);
      unit.rotation.x = sp.skew;
      unit.castShadow = true;

      // Golden trophy cup + framed certificate atop each display shelf
      const trophyBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 12), goldTrophyMat);
      trophyBase.position.set(-0.56, 1.22, sp.z + 0.42);
      const trophyCup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.05, 0.24, 12), goldTrophyMat);
      trophyCup.position.set(-0.56, 1.4, sp.z + 0.42);
      fStarGroup.add(unit, trophyBase, trophyCup);
    }

    // Center "OXFORD QUALITY · FPT" Navy Plaque atop the red middle shelf
    const oxfordPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.48, 0.72),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('OXFORD', 'QUALITY · FPT', {
          bg: '#1c355e',
          fg: '#ffffff',
          accent: '#f26f1d',
          width: 256,
          height: 192,
        }),
      }),
    );
    oxfordPlaque.position.set(-0.56, 1.4, 0);
    fStarGroup.add(oxfordPlaque);

    // Detailed recessed 3x3 oak multi-cubby trophy cabinet on the north flanking wall of F-STAR CORNER
    const cubbyGroup = new THREE.Group();
    cubbyGroup.position.set(-1.35, 2.35, -4.15);
    const cubbyBack = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 2.32, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xba8d58, roughness: 0.72 }),
    );
    cubbyBack.position.z = -0.19;
    cubbyGroup.add(cubbyBack);
    for (let r = 0; r <= 3; r++) {
      const shelfBoard = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.07, 0.44), boothWoodMat);
      shelfBoard.position.y = -1.14 + r * 0.76;
      cubbyGroup.add(shelfBoard);
    }
    for (let c = 0; c <= 3; c++) {
      const divider = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.34, 0.44), boothWoodMat);
      divider.position.x = -0.84 + c * 0.56;
      cubbyGroup.add(divider);
    }
    const cubbyProps: Array<[number, number, number]> = [
      [-0.56, -0.92, 0xf26f1d],
      [0.0, -0.92, 0x2563eb],
      [0.56, -0.92, 0x16a34a],
      [-0.56, -0.16, 0xeab308],
      [0.56, 0.6, 0xf26f1d],
    ];
    for (const [cx, cy, hex] of cubbyProps) {
      const boxProp = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.34, 0.24),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.48 }),
      );
      boxProp.position.set(cx, cy, 0.02);
      cubbyGroup.add(boxProp);
    }
    fStarGroup.add(cubbyGroup);

    // Framed school activity gallery photos flanking F-STAR CORNER (with warm photo prints inside frames)
    const photoFrameMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.4 });
    const gallerySpecs: Array<[number, number, number, string, string, string]> = [
      [-2.8, 2.3, -4.2, 'FPT SCHOOL HUẾ', 'NGÀY HỘI STEM', '#e8f4fc'],
      [-2.8, 1.35, -4.2, 'F-STAR HONORS', 'VINH DANH HỌC SINH', '#fff3e0'],
      [-2.4, 2.35, 4.1, 'HOẠT ĐỘNG TRẢI NGHIỆM', 'KHÁM PHÁ DI SẢN', '#eef8ec'],
      [-2.4, 1.35, 4.1, 'OXFORD QUALITY', 'FPT SCHOOLS', '#eef2ff'],
    ];
    for (const [fx, fy, fz, t1, t2, bg] of gallerySpecs) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.68, 0.06), photoFrameMat);
      frame.position.set(fx, fy, fz);
      const printMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 0.56),
        new THREE.MeshBasicMaterial({
          map: createSignCanvasTexture(t1, t2, {
            bg,
            fg: '#1f3d32',
            accent: '#f26f1d',
            width: 256,
            height: 160,
          }),
        }),
      );
      printMesh.position.set(fx, fy, fz + (fz < 0 ? 0.036 : -0.036));
      if (fz > 0) printMesh.rotation.y = Math.PI;
      fStarGroup.add(frame, printMesh);
    }

    this.scene.add(fStarGroup);
    this.clickables.push(fStarGroup);

    // =========================================================================
    // 10. DISCOVERY MAP CORNER STAND INSIDE LIBRARY ("Bản đồ Khám phá Việt Nam")
    // =========================================================================
    const mapStand = new THREE.Group();
    mapStand.position.set(CAMPUS_LANDMARKS.discoveryMapPos.x, 0, CAMPUS_LANDMARKS.discoveryMapPos.z);
    mapStand.userData.interactId = 'discovery_map';

    const standBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 0.85), boothWoodMat);
    standBase.position.y = 0.525;
    const mapBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 1.02, 0.1),
      new THREE.MeshBasicMaterial({
        map: createSignCanvasTexture('BẢN ĐỒ KHÁM PHÁ', 'HÀNH TRÌNH DI SẢN VIỆT NAM', {
          bg: '#165240',
          fg: '#f9e3a8',
          accent: '#e5b858',
          width: 384,
          height: 256,
        }),
      }),
    );
    mapBoard.position.set(0, 1.54, 0);
    mapBoard.rotation.y = -0.55;
    mapStand.add(standBase, mapBoard);
    this.scene.add(mapStand);
    this.clickables.push(mapStand);

    this.discoveryGlowRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.38, 28),
      new THREE.MeshBasicMaterial({
        color: 0xe5b858,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: passportAlreadyIssued ? 0.68 : 0.0,
      }),
    );
    this.discoveryGlowRing.rotation.x = -Math.PI / 2;
    this.discoveryGlowRing.position.set(
      CAMPUS_LANDMARKS.discoveryMapPos.x,
      0.04,
      CAMPUS_LANDMARKS.discoveryMapPos.z,
    );
    this.scene.add(this.discoveryGlowRing);
  }

  /**
   * Soft diagonal golden sunbeam shafts streaming gently through the Library sunlit windows
   * and Main Lobby entrance glass (user request: "màu sắc sáng, tự nhiên, có ánh nắng dịu").
   */
  private buildSoftSunbeamShafts() {
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff3cc,
      transparent: true,
      opacity: 0.085,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Diagonal sunbeams through left Library windows
    for (const bz of [-18.5, -22.5, -26.5, -30.2]) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 6.2), beamMat);
      beam.position.set(-8.6, 2.35, bz);
      beam.rotation.y = Math.PI / 2;
      beam.rotation.x = 0.56;
      this.sunbeamGroup.add(beam);
    }

    // Gentle sunlit atrium rays inside Main Lobby
    for (const lx of [-3.4, 3.4]) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.4), beamMat);
      beam.position.set(lx, 2.5, 4.4);
      beam.rotation.x = -0.45;
      this.sunbeamGroup.add(beam);
    }
  }

  private createPassport3DProp(): THREE.Group {
    const group = new THREE.Group();
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.32, 0.036),
      new THREE.MeshStandardMaterial({ color: 0x7a1c1c, roughness: 0.4, metalness: 0.16 }),
    );
    const goldMedallion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.042, 18),
      new THREE.MeshStandardMaterial({ color: 0xe6be68, roughness: 0.24, metalness: 0.8 }),
    );
    goldMedallion.rotation.x = Math.PI / 2;
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.3, 0.028),
      new THREE.MeshStandardMaterial({ color: 0xfbf4e2, roughness: 0.85 }),
    );
    pages.position.x = 0.01;
    group.add(cover, pages, goldMedallion);
    return group;
  }

  // ============================================================================
  // LIVING SCHOOL NPC SYSTEM — 20 INDEPENDENT 3D STUDENTS (5 BEHAVIOR GROUPS)
  // ============================================================================

  private spawnLivingStudentNpcs() {
    const presets: Array<{
      id: string;
      zone: CampusZoneId;
      gender: 'MALE' | 'FEMALE';
      outfitId: string;
      acc: string[];
      waypoints: Vec2XZ[];
      initialMode: LivingNpcAgent['mode'];
      baseYaw?: number;
      seatY?: number;
      heightScale?: number;
      priority: number;
    }> = [
      // Courtyard (6 active students — walking, chatting, arriving with backpacks)
      {
        id: 'stu_court_1',
        zone: 'courtyard',
        gender: 'FEMALE',
        outfitId: 'uniform_default',
        acc: ['acc_backpack'],
        waypoints: [
          { x: -5.4, z: 17.6 },
          { x: -1.8, z: 18.8 },
          { x: -3.2, z: 15.2 },
        ],
        initialMode: 'WALK',
        heightScale: 0.96,
        priority: 1,
      },
      {
        id: 'stu_court_2',
        zone: 'courtyard',
        gender: 'MALE',
        outfitId: 'uniform_default',
        acc: ['acc_glasses'],
        waypoints: [
          { x: 6.2, z: 17.5 },
          { x: 3.4, z: 16.0 },
          { x: 7.4, z: 19.2 },
        ],
        initialMode: 'WALK',
        heightScale: 1.03,
        priority: 2,
      },
      {
        id: 'stu_court_3',
        zone: 'courtyard',
        gender: 'FEMALE',
        outfitId: 'outfit_white_shirt',
        acc: ['acc_hair_ribbon'],
        waypoints: [{ x: -4.4, z: 10.6 }],
        initialMode: 'TALK',
        baseYaw: Math.PI / 2,
        heightScale: 0.95,
        priority: 3,
      },
      {
        id: 'stu_court_4',
        zone: 'courtyard',
        gender: 'MALE',
        outfitId: 'uniform_default',
        acc: ['acc_backpack'],
        waypoints: [{ x: -3.2, z: 10.6 }],
        initialMode: 'TALK',
        baseYaw: -Math.PI / 2,
        heightScale: 1.02,
        priority: 4,
      },
      {
        id: 'stu_court_5',
        zone: 'courtyard',
        gender: 'FEMALE',
        outfitId: 'outfit_ao_dai_white',
        acc: [],
        waypoints: [
          { x: 8.6, z: 15.8 },
          { x: 5.5, z: 18.4 },
        ],
        initialMode: 'WALK',
        heightScale: 0.99,
        priority: 11,
      },
      {
        id: 'stu_court_6',
        zone: 'courtyard',
        gender: 'MALE',
        outfitId: 'outfit_explorer',
        acc: ['acc_camera'],
        waypoints: [
          { x: -8.6, z: 16.8 },
          { x: -6.5, z: 19.6 },
        ],
        initialMode: 'IDLE',
        heightScale: 1.01,
        priority: 15,
      },

      // Lobby & F-STAR CORNER (5 students — walking past 20/11 stage, inspecting F-Star, playing/watching piano)
      {
        id: 'stu_lobby_1',
        zone: 'lobby',
        gender: 'FEMALE',
        outfitId: 'uniform_default',
        acc: ['acc_crossbody_bag'],
        waypoints: [
          { x: 6.8, z: 0.4 },
          { x: 5.4, z: -2.4 },
          { x: 7.4, z: -0.8 },
        ],
        initialMode: 'WALK',
        heightScale: 0.97,
        priority: 5,
      },
      {
        id: 'stu_lobby_2',
        zone: 'lobby',
        gender: 'MALE',
        outfitId: 'uniform_default',
        acc: ['acc_glasses'],
        waypoints: [{ x: -7.4, z: 2.3 }],
        initialMode: 'IDLE',
        baseYaw: -Math.PI / 2,
        heightScale: 1.0,
        priority: 9,
      },
      {
        id: 'stu_lobby_3',
        zone: 'lobby',
        gender: 'FEMALE',
        outfitId: 'outfit_white_shirt',
        acc: ['acc_backpack'],
        waypoints: [
          { x: -3.2, z: 4.0 },
          { x: -2.8, z: -3.4 },
          { x: 2.8, z: -3.4 },
          { x: 3.1, z: 4.0 },
        ],
        initialMode: 'WALK',
        heightScale: 0.96,
        priority: 6,
      },
      // Exterior Hallway & F-STAR CORNER (3 living students visible LIVE across the transparent Library glass wall!)
      {
        id: 'stu_fstar_1',
        zone: 'corridor',
        gender: 'MALE',
        outfitId: 'uniform_default',
        acc: ['acc_backpack'],
        waypoints: [{ x: 11.4, z: -22.4 }],
        initialMode: 'TALK',
        baseYaw: Math.PI / 2,
        heightScale: 1.02,
        priority: 12,
      },
      {
        id: 'stu_fstar_2',
        zone: 'corridor',
        gender: 'FEMALE',
        outfitId: 'uniform_default',
        acc: ['acc_hair_ribbon'],
        waypoints: [{ x: 11.2, z: -20.2 }],
        initialMode: 'TALK',
        baseYaw: Math.PI * 0.65,
        heightScale: 0.96,
        priority: 16,
      },
      {
        id: 'stu_fstar_walk_3',
        zone: 'corridor',
        gender: 'FEMALE',
        outfitId: 'outfit_white_shirt',
        acc: ['acc_crossbody_bag'],
        waypoints: [
          { x: 8.6, z: -16.8 },
          { x: 9.2, z: -25.8 },
          { x: 10.6, z: -18.2 },
        ],
        initialMode: 'WALK',
        heightScale: 0.97,
        priority: 10,
      },

      // Corridor (1 student walking between Lobby & Library Double Glass Doors)
      {
        id: 'stu_corr_2',
        zone: 'corridor',
        gender: 'FEMALE',
        outfitId: 'uniform_default',
        acc: ['acc_glasses'],
        waypoints: [
          { x: 2.1, z: -12.6 },
          { x: 2.1, z: -8.2 },
        ],
        initialMode: 'WALK',
        heightScale: 0.97,
        priority: 17,
      },

      // Library Interior (7 students — seated readers in gabled booths & left round tables + right shelf browsers + walkers!)
      {
        id: 'stu_lib_booth_1',
        zone: 'library',
        gender: 'FEMALE',
        outfitId: 'uniform_default',
        acc: ['acc_glasses'],
        waypoints: [{ x: -2.8, z: -31.15 }],
        initialMode: 'SIT',
        baseYaw: 0,
        seatY: 0.04,
        heightScale: 0.96,
        priority: 7,
      },
      {
        id: 'stu_lib_booth_2',
        zone: 'library',
        gender: 'MALE',
        outfitId: 'outfit_white_shirt',
        acc: [],
        waypoints: [{ x: -6.8, z: -31.15 }],
        initialMode: 'SIT',
        baseYaw: 0.12,
        seatY: 0.04,
        heightScale: 1.01,
        priority: 13,
      },
      {
        id: 'stu_lib_table_1',
        zone: 'library',
        gender: 'FEMALE',
        outfitId: 'uniform_default',
        acc: ['acc_hair_ribbon'],
        waypoints: [{ x: -6.58, z: -24.4 }],
        initialMode: 'SIT',
        baseYaw: -Math.PI / 2,
        seatY: 0.0,
        heightScale: 0.95,
        priority: 8,
      },
      {
        id: 'stu_lib_shelf_1',
        zone: 'library',
        gender: 'MALE',
        outfitId: 'uniform_default',
        acc: ['acc_glasses'],
        waypoints: [
          { x: 3.1, z: -18.2 },
          { x: 3.1, z: -22.0 },
        ],
        initialMode: 'HOLD_BOOK',
        baseYaw: Math.PI / 2,
        heightScale: 1.0,
        priority: 14,
      },
      {
        id: 'stu_lib_walk_1',
        zone: 'library',
        gender: 'FEMALE',
        outfitId: 'uniform_default',
        acc: ['acc_crossbody_bag'],
        waypoints: [
          { x: -2.2, z: -19.2 },
          { x: -2.6, z: -25.2 },
          { x: 0.8, z: -21.8 },
        ],
        initialMode: 'WALK',
        heightScale: 0.98,
        priority: 18,
      },
      {
        id: 'stu_lib_table_2',
        zone: 'library',
        gender: 'MALE',
        outfitId: 'outfit_white_shirt',
        acc: [],
        waypoints: [{ x: -6.38, z: -28.0 }],
        initialMode: 'SIT',
        baseYaw: -Math.PI / 2,
        seatY: 0.0,
        heightScale: 1.02,
        priority: 19,
      },
      {
        id: 'stu_lib_browse_2',
        zone: 'library',
        gender: 'FEMALE',
        outfitId: 'outfit_ao_dai_white',
        acc: [],
        waypoints: [
          { x: 1.6, z: -23.6 },
          { x: -1.6, z: -23.6 },
        ],
        initialMode: 'HOLD_BOOK',
        baseYaw: Math.PI,
        heightScale: 0.97,
        priority: 20,
      },
    ];

    for (let i = 0; i < presets.length; i++) {
      const p = presets[i];
      const rig = new CharacterRig3D(
        {
          gender: p.gender,
          skinToneId: i % 3 === 0 ? 'skin_bright' : 'skin_natural',
          hairColorId: i % 2 === 0 ? 'hair_dark_espresso' : 'hair_chestnut',
          outfitId: p.outfitId,
          accessoryIds: p.acc,
          roleArchetype: 'STUDENT',
          heightScale: p.heightScale ?? 1.0,
        },
        { includeShadow: true },
      );
      const start = p.waypoints[0];
      rig.root.position.set(start.x, p.seatY ?? 0, start.z);
      rig.root.rotation.y = p.baseYaw ?? 0;
      rig.setState(p.initialMode);
      this.scene.add(rig.root);

      this.npcs.push({
        id: p.id,
        zone: p.zone,
        rig,
        waypoints: p.waypoints,
        waypointIndex: p.waypoints.length > 1 ? 1 : 0,
        mode: p.initialMode,
        timer: 2.2 + (i % 5) * 1.15,
        speed: 1.25 + (i % 3) * 0.16, // Natural 1.25–1.57 m/s human school walking cadence
        baseYaw: p.baseYaw ?? 0,
        seatY: p.seatY ?? 0,
        priority: p.priority,
      });
    }
  }

  // ============================================================================
  // PUBLIC INTERACTIVE CONTROLS, CAMERA MODES & GRAPHICS QUALITY API
  // ============================================================================

  public applyQualityTier(tier: GraphicsQualityTier) {
    this.qualityTier = tier;
    const profile = GRAPHICS_QUALITY_PROFILES[tier];
    this.sunbeamGroup.visible = profile.enableSunbeams;
    let visibleCount = 0;
    for (const npc of this.npcs) {
      const show = npc.priority <= profile.maxActiveNpcs;
      npc.rig.root.visible = show;
      if (show) visibleCount++;
    }
    this.activeNpcCount = visibleCount;
  }

  public setCameraMode(mode: CameraViewMode, snapImmediate = false) {
    this.cameraMode = mode;
    if (mode !== 'DIALOGUE') {
      this.dialogueFocusTarget = null;
    }
    if (snapImmediate) {
      this.snapCameraImmediate();
    }
  }

  public setDialogueFocus(target: 'teacher' | 'librarian' | null) {
    this.dialogueFocusTarget = target;
    if (target) {
      this.cameraMode = 'DIALOGUE';
    } else if (this.cameraMode === 'DIALOGUE') {
      this.cameraMode = 'FOLLOW';
    }
  }

  public orbitCameraBy(deltaYawRad: number, deltaPitchDeg: number) {
    if (this.cinematicActive) return;
    this.orbitYawOffset = THREE.MathUtils.clamp(this.orbitYawOffset + deltaYawRad, -Math.PI * 0.72, Math.PI * 0.72);
    this.orbitPitchDeg = THREE.MathUtils.clamp(this.orbitPitchDeg + deltaPitchDeg, 10, 42);
  }

  public zoomCameraBy(delta: number) {
    if (this.cinematicActive) return;
    this.orbitDistanceFactor = THREE.MathUtils.clamp(this.orbitDistanceFactor + delta, 0.72, 1.55);
  }

  public resetCameraOrbit() {
    this.orbitYawOffset = 0;
    this.orbitPitchDeg = 18;
    this.orbitDistanceFactor = 1.0;
  }

  public teleportToZone(zone: CampusZoneId) {
    const destMap: Record<CampusZoneId, { x: number; z: number; yaw: number }> = {
      courtyard: { x: CAMPUS_LANDMARKS.playerCourtyardSpawn.x, z: CAMPUS_LANDMARKS.playerCourtyardSpawn.z, yaw: Math.PI },
      lobby: { x: 0.0, z: 4.8, yaw: Math.PI },
      corridor: { x: 0.0, z: -11.2, yaw: Math.PI },
      library: { x: CAMPUS_LANDMARKS.playerLibrarySpawn.x, z: CAMPUS_LANDMARKS.playerLibrarySpawn.z, yaw: Math.PI },
    };
    const d = destMap[zone];
    this.pathQueue = [];
    this.pendingTargetOnArrive = null;
    this.playerPos.x = d.x;
    this.playerPos.z = d.z;
    this.playerYaw = d.yaw;
    this.playerRig.root.position.set(d.x, 0, d.z);
    this.playerRig.root.rotation.y = d.yaw;
    this.currentZone = zone;
    this.currentSubZoneLabel = getZoneDisplayLabel(zone, this.playerPos);
    this.exteriorFacadeCutaway.visible = this.cinematicActive || zone === 'courtyard';
    this.libraryFrontCutaway.visible = this.cinematicActive || zone !== 'library';
    this.callbacks.onZoneChange?.(zone);
    this.callbacks.onSubZoneLabelChange?.(this.currentSubZoneLabel, isInsideFStarHallway(this.playerPos));
    this.snapCameraImmediate();
  }

  public teleportToFStarHallway() {
    this.pathQueue = [];
    this.pendingTargetOnArrive = null;
    this.playerPos.x = 9.4;
    this.playerPos.z = -21.2;
    this.playerYaw = Math.PI / 2;
    this.playerRig.root.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.currentZone = getCampusZone(this.playerPos);
    this.currentSubZoneLabel = getZoneDisplayLabel(this.currentZone, this.playerPos);
    this.exteriorFacadeCutaway.visible = false;
    this.libraryFrontCutaway.visible = true;
    this.callbacks.onZoneChange?.(this.currentZone);
    this.callbacks.onSubZoneLabelChange?.(this.currentSubZoneLabel, true);
    this.snapCameraImmediate();
  }

  public setReducedMotion(value: boolean) {
    this.reducedMotion = value;
    if (value && this.cinematicActive) {
      this.skipCinematic();
    }
  }

  public setMovementLocked(locked: boolean) {
    this.movementLocked = locked;
    if (locked) {
      this.pathQueue = [];
      this.keys.clear();
    }
  }

  public setRobotMood(mood: RobotCompanionMood) {
    this.robot.setMood(mood);
  }

  public setTeacherGesture(state: Rig3DAnimationState | null) {
    this.teacherAnimOverride = state;
  }

  public setLibrarianGesture(state: Rig3DAnimationState | null) {
    this.librarianAnimOverride = state;
  }

  public triggerPlayerOneShot(state: Rig3DAnimationState, durationSec = 1.8) {
    this.oneShotPlayerAnim = { state, timer: durationSec };
    this.playerRig.setState(state);
  }

  public setPassportIssuedVisual(issued: boolean) {
    if (this.deskPassportProp) {
      this.deskPassportProp.visible = !issued;
    }
    if (this.discoveryGlowRing) {
      (this.discoveryGlowRing.material as THREE.MeshBasicMaterial).opacity = issued ? 0.68 : 0;
    }
  }

  public playPassportHandoff() {
    this.handoffActive = true;
    this.handoffTime = 0;
    this.deskPassportProp.visible = false;
    this.flyingPassportProp.visible = true;
    this.librarianAnimOverride = 'RECEIVE';
    this.oneShotPlayerAnim = { state: 'RECEIVE', timer: this.handoffDuration + 0.4 };
    this.robot.setMood('HAPPY');
  }

  public updatePlayerAppearance(appearance: CharacterRig3DAppearance) {
    this.playerRig.rebuildAppearance(appearance);
  }

  public setKeyState(code: string, pressed: boolean) {
    if (pressed) {
      this.keys.add(code);
      this.pathQueue = [];
      this.pendingTargetOnArrive = null;
    } else {
      this.keys.delete(code);
    }
  }

  public skipCinematic() {
    if (!this.cinematicActive) return;
    this.cinematicActive = false;
    this.cinematicTime = this.cinematicDuration;
    this.snapCameraImmediate();
    this.callbacks.onCinematicComplete?.();
  }

  public replayCinematic() {
    if (this.reducedMotion) return;
    this.pathQueue = [];
    this.cinematicActive = true;
    this.cinematicTime = 0;
    this.applyCinematicCamera(0);
  }

  public isCinematicActive(): boolean {
    return this.cinematicActive;
  }

  public getSnapshot(): CampusWorldSnapshot {
    return {
      zone: this.currentZone,
      subZoneLabel: this.currentSubZoneLabel,
      inFStarHallway: isInsideFStarHallway(this.playerPos),
      playerPos: { ...this.playerPos },
      cinematicActive: this.cinematicActive,
      cinematicProgress: Math.min(1, this.cinematicTime / this.cinematicDuration),
      cameraMode: this.cameraMode,
      qualityTier: this.qualityTier,
      activeNpcCount: this.activeNpcCount,
      fpsEstimate: this.fpsEstimate,
    };
  }

  public walkToLandmark(targetId: CampusInteractiveTargetId) {
    if (this.cinematicActive) return;
    this.movementLocked = false;
    const targetMap: Record<CampusInteractiveTargetId, Vec2XZ> = {
      teacher: CAMPUS_LANDMARKS.teacherInteractPoint,
      librarian: CAMPUS_LANDMARKS.librarianInteractPoint,
      piano_corner: CAMPUS_LANDMARKS.pianoPos,
      fstar_corner: CAMPUS_LANDMARKS.fStarCornerPos,
      bookshelf_1: CAMPUS_LANDMARKS.bookshelf1InteractPoint,
      bookshelf_2: CAMPUS_LANDMARKS.bookshelf2InteractPoint,
      reading_booth: CAMPUS_LANDMARKS.readingBoothInteractPoint,
      discovery_map: CAMPUS_LANDMARKS.discoveryMapInteractPoint,
    };
    const dest = targetMap[targetId];
    const dist = Math.hypot(dest.x - this.playerPos.x, dest.z - this.playerPos.z);
    if (dist < 1.8) {
      this.pathQueue = [];
      this.callbacks.onInteractTarget?.(targetId);
      return;
    }
    this.pathQueue = findCampusPath(this.playerPos, dest);
    this.pendingTargetOnArrive = targetId;
  }

  public handleCanvasClick(clientX: number, clientY: number, rect: DOMRect) {
    if (this.cinematicActive || this.movementLocked) return;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const hits = this.raycaster.intersectObjects(this.clickables, true);
    if (hits.length > 0) {
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj) {
        if (obj.userData.isRobot) {
          this.callbacks.onClickRobot?.();
          return;
        }
        if (obj.userData.interactId) {
          this.walkToLandmark(obj.userData.interactId as CampusInteractiveTargetId);
          return;
        }
        obj = obj.parent;
      }
    }

    if (this.raycaster.ray.intersectPlane(this.walkPlane, this.scratchVecA)) {
      const gx = this.scratchVecA.x;
      const gz = this.scratchVecA.z;
      this.pathQueue = findCampusPath(this.playerPos, { x: gx, z: gz });
      this.pendingTargetOnArrive = null;

      if (this.pathQueue.length > 0) {
        const last = this.pathQueue[this.pathQueue.length - 1];
        this.clickMarker.position.set(last.x, 0.04, last.z);
        this.clickMarkerLife = 0.75;
      }
    }
  }

  // ============================================================================
  // FRAME TICK (ZERO PER-FRAME ALLOCATIONS)
  // ============================================================================

  public update(dt: number) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.12);

    this.fpsAccum += safeDt;
    this.fpsSamples++;
    if (this.fpsAccum >= 1.0) {
      this.fpsEstimate = Math.round(this.fpsSamples / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsSamples = 0;
    }

    // 1. Player locomotion (camera-aware WASD/Arrows or A* click-to-move)
    let moveSpeed = 0;
    if (!this.cinematicActive && !this.movementLocked && !this.handoffActive) {
      let ix = 0;
      let iz = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

      // Phase 06.4 §10: Natural human walking speed (1.35 m/s default, 1.50 m/s with Shift — strictly within 1.1–1.5 m/s)
      const isBrisk = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const targetWalkSpeed = isBrisk
        ? PHASE064_VIDEO_POLICY.maxWalkSpeedMetersPerSec
        : PHASE064_VIDEO_POLICY.naturalWalkSpeedMetersPerSec;

      if (ix !== 0 || iz !== 0) {
        this.currentWalkSpeed = THREE.MathUtils.damp(this.currentWalkSpeed, targetWalkSpeed, 10, safeDt);
        // Rotate movement relative to user's horizontal camera orbit angle
        const cosY = Math.cos(this.orbitYawOffset);
        const sinY = Math.sin(this.orbitYawOffset);
        const worldIx = ix * cosY + iz * sinY;
        const worldIz = -ix * sinY + iz * cosY;

        const len = Math.hypot(worldIx, worldIz);
        const vx = (worldIx / len) * this.currentWalkSpeed;
        const vz = (worldIz / len) * this.currentWalkSpeed;
        const nextPos = resolveCampusCollision(
          this.playerPos,
          this.playerPos.x + vx * safeDt,
          this.playerPos.z + vz * safeDt,
        );
        const actualDx = nextPos.x - this.playerPos.x;
        const actualDz = nextPos.z - this.playerPos.z;
        moveSpeed = Math.hypot(actualDx, actualDz) / safeDt;
        this.playerPos.x = nextPos.x;
        this.playerPos.z = nextPos.z;

        const targetYaw = Math.atan2(vx, vz);
        const yawDiff = Math.atan2(
          Math.sin(targetYaw - this.playerYaw),
          Math.cos(targetYaw - this.playerYaw),
        );
        this.playerRig.setTurnVelocity(yawDiff / safeDt);
        this.playerYaw += yawDiff * Math.min(1, safeDt * 10);
      } else if (this.pathQueue.length > 0) {
        this.currentWalkSpeed = THREE.MathUtils.damp(
          this.currentWalkSpeed,
          PHASE064_VIDEO_POLICY.naturalWalkSpeedMetersPerSec,
          9,
          safeDt,
        );
        const wp = this.pathQueue[0];
        const dx = wp.x - this.playerPos.x;
        const dz = wp.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.28) {
          this.pathQueue.shift();
          if (this.pathQueue.length === 0 && this.pendingTargetOnArrive) {
            const targetId = this.pendingTargetOnArrive;
            this.pendingTargetOnArrive = null;
            this.callbacks.onInteractTarget?.(targetId);
          }
        } else {
          const step = Math.min(dist, this.currentWalkSpeed * safeDt);
          const nextPos = resolveCampusCollision(
            this.playerPos,
            this.playerPos.x + (dx / dist) * step,
            this.playerPos.z + (dz / dist) * step,
          );
          const movedDist = Math.hypot(nextPos.x - this.playerPos.x, nextPos.z - this.playerPos.z);
          moveSpeed = movedDist / safeDt;
          this.playerPos.x = nextPos.x;
          this.playerPos.z = nextPos.z;

          if (movedDist < 0.004) {
            this.pathQueue.shift();
            if (this.pathQueue.length === 0 && this.pendingTargetOnArrive) {
              const targetId = this.pendingTargetOnArrive;
              this.pendingTargetOnArrive = null;
              this.callbacks.onInteractTarget?.(targetId);
            }
          }

          const targetYaw = Math.atan2(dx, dz);
          const yawDiff = Math.atan2(
            Math.sin(targetYaw - this.playerYaw),
            Math.cos(targetYaw - this.playerYaw),
          );
          this.playerRig.setTurnVelocity(yawDiff / safeDt);
          this.playerYaw += yawDiff * Math.min(1, safeDt * 10);
        }
      } else {
        this.currentWalkSpeed = THREE.MathUtils.damp(this.currentWalkSpeed, 0, 12, safeDt);
      }
    }

    // Sync player 3D transform & animation state
    this.playerRig.root.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.playerRig.root.rotation.y = this.playerYaw;

    if (this.oneShotPlayerAnim) {
      this.oneShotPlayerAnim.timer -= safeDt;
      if (this.oneShotPlayerAnim.timer <= 0) {
        this.oneShotPlayerAnim = null;
      } else {
        this.playerRig.setState(this.oneShotPlayerAnim.state);
      }
    }
    if (!this.oneShotPlayerAnim) {
      this.playerRig.setState(moveSpeed > 0.3 ? 'WALK' : 'IDLE');
    }
    this.playerRig.update(safeDt, moveSpeed, this.reducedMotion);

    // 2. Zone change, cutaway visibility & proximity checks
    const nextZone = getCampusZone(this.playerPos);
    if (nextZone !== this.currentZone) {
      this.currentZone = nextZone;
      this.callbacks.onZoneChange?.(nextZone);
    }
    const nextSubLabel = getZoneDisplayLabel(nextZone, this.playerPos);
    if (nextSubLabel !== this.currentSubZoneLabel) {
      this.currentSubZoneLabel = nextSubLabel;
      this.callbacks.onSubZoneLabelChange?.(nextSubLabel, isInsideFStarHallway(this.playerPos));
    }

    // Hide upper exterior facade only when camera is looking inside Lobby/Library so interiors are unobstructed
    this.exteriorFacadeCutaway.visible =
      this.cinematicActive || this.currentZone === 'courtyard';
    this.libraryFrontCutaway.visible =
      this.cinematicActive || this.currentZone !== 'library';

    const nearby = this.cinematicActive ? null : findNearestCampusInteraction(this.playerPos);
    const nearbyId = nearby?.id ?? null;
    if (nearbyId !== this.currentNearbyId) {
      this.currentNearbyId = nearbyId;
      this.callbacks.onNearbyInteractionChange?.(nearby);
    }

    // 3. Automatic Sliding Glass Doors
    this.npcPositionsScratch.length = 0;
    this.npcPositionsScratch.push(this.playerPos);
    for (const npc of this.npcs) {
      if (!npc.rig.root.visible) continue;
      this.npcPositionsScratch.push({ x: npc.rig.root.position.x, z: npc.rig.root.position.z });
    }
    const doorTargets = computeDoorOpenFactors(this.npcPositionsScratch);
    this.mainDoorOpenVal = THREE.MathUtils.damp(this.mainDoorOpenVal, doorTargets.mainEntranceOpen, 7, safeDt);
    this.libDoorOpenVal = THREE.MathUtils.damp(this.libDoorOpenVal, doorTargets.libraryDoorOpen, 7, safeDt);

    this.mainDoorLeft.position.x = -0.88 - this.mainDoorOpenVal * 1.48;
    this.mainDoorRight.position.x = 0.88 + this.mainDoorOpenVal * 1.48;
    this.libDoorLeft.position.x = -0.92 - this.libDoorOpenVal * 1.56;
    this.libDoorRight.position.x = 0.92 + this.libDoorOpenVal * 1.56;

    // 4. Independent 3D Teacher Guide NPC
    const tDx = this.playerPos.x - CAMPUS_LANDMARKS.teacherPos.x;
    const tDz = this.playerPos.z - CAMPUS_LANDMARKS.teacherPos.z;
    const tDist = Math.hypot(tDx, tDz);
    const teacherDesiredYaw = tDist < 6.5 ? Math.atan2(tDx, tDz) : -0.35;
    const tDiff = Math.atan2(
      Math.sin(teacherDesiredYaw - this.teacherRig.root.rotation.y),
      Math.cos(teacherDesiredYaw - this.teacherRig.root.rotation.y),
    );
    this.teacherRig.root.rotation.y += tDiff * Math.min(1, safeDt * 5.5);
    this.teacherRig.setState(
      this.teacherAnimOverride ?? (tDist < 4.8 && tDist > 2.2 ? 'WAVE' : 'IDLE'),
    );
    this.teacherRig.update(safeDt, 0, this.reducedMotion);

    // 5. Independent 3D Librarian NPC behind INFORMATION Counter
    const lDx = this.playerPos.x - CAMPUS_LANDMARKS.librarianPos.x;
    const lDz = this.playerPos.z - CAMPUS_LANDMARKS.librarianPos.z;
    const lDist = Math.hypot(lDx, lDz);
    const libDesiredYaw = lDist < 7.0 ? Math.atan2(lDx, lDz) : Math.PI / 2;
    const lDiff = Math.atan2(
      Math.sin(libDesiredYaw - this.librarianRig.root.rotation.y),
      Math.cos(libDesiredYaw - this.librarianRig.root.rotation.y),
    );
    this.librarianRig.root.rotation.y += lDiff * Math.min(1, safeDt * 5.5);
    this.librarianRig.setState(
      this.librarianAnimOverride ?? (lDist < 4.8 && lDist > 2.6 ? 'WAVE' : 'IDLE'),
    );
    this.librarianRig.update(safeDt, 0, this.reducedMotion);

    // 6. Physical Hand-to-Hand 3D Passport Transfer Animation
    if (this.handoffActive) {
      this.handoffTime += safeDt;
      const p = Math.min(1, this.handoffTime / this.handoffDuration);
      const ease = 1 - Math.pow(1 - p, 3);
      const startX = CAMPUS_LANDMARKS.librarianPos.x + 1.25;
      const startZ = CAMPUS_LANDMARKS.librarianPos.z;
      this.flyingPassportProp.position.set(
        THREE.MathUtils.lerp(startX, this.playerPos.x, ease),
        1.18 + Math.sin(p * Math.PI) * 0.42,
        THREE.MathUtils.lerp(startZ, this.playerPos.z, ease),
      );
      this.flyingPassportProp.rotation.y = p * Math.PI * 2;
      if (p >= 1) {
        this.handoffActive = false;
        this.flyingPassportProp.visible = false;
        this.librarianAnimOverride = null;
        this.setPassportIssuedVisual(true);
        this.callbacks.onPassportHandoffComplete?.();
      }
    }

    // 7. Floating AI Companion Robot "DẤU"
    const offsetAngle = this.playerYaw - 1.25;
    const robotTargetX = this.playerPos.x + Math.sin(offsetAngle) * 1.15;
    const robotTargetZ = this.playerPos.z + Math.cos(offsetAngle) * 1.15;
    this.robot.update(
      safeDt,
      robotTargetX,
      robotTargetZ,
      this.playerPos.x,
      this.playerPos.z,
      this.reducedMotion,
    );

    // 8. Living Student NPCs with Local Avoidance
    this.updateLivingNpcs(safeDt);

    // 9. Click ground ring pulse decay
    if (this.clickMarkerLife > 0) {
      this.clickMarkerLife = Math.max(0, this.clickMarkerLife - safeDt);
      const k = 1 - this.clickMarkerLife / 0.75;
      this.clickMarker.scale.setScalar(0.8 + k * 0.7);
      (this.clickMarker.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.72;
    }

    // 10. Camera Update (Cinematic -> Handoff -> Dialogue / Panoramic / 3rd-Person Follow)
    if (this.cinematicActive) {
      this.cinematicTime += safeDt;
      if (this.cinematicTime >= this.cinematicDuration) {
        this.skipCinematic();
      } else {
        this.applyCinematicCamera(this.cinematicTime);
      }
    } else {
      this.computeDesiredCamera(this.scratchCamPos, this.scratchCamLook);
      const dampRate = this.cameraMode === 'PANORAMIC' ? 4.2 : 6.0;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.scratchCamPos.x, dampRate, safeDt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.scratchCamPos.y, dampRate, safeDt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.scratchCamPos.z, dampRate, safeDt);
      this.currentCamLook.x = THREE.MathUtils.damp(this.currentCamLook.x, this.scratchCamLook.x, dampRate + 1.5, safeDt);
      this.currentCamLook.y = THREE.MathUtils.damp(this.currentCamLook.y, this.scratchCamLook.y, dampRate + 1.5, safeDt);
      this.currentCamLook.z = THREE.MathUtils.damp(this.currentCamLook.z, this.scratchCamLook.z, dampRate + 1.5, safeDt);
      this.camera.lookAt(this.currentCamLook);
    }
  }

  private computeDesiredCamera(outPos: THREE.Vector3, outLook: THREE.Vector3) {
    if (this.handoffActive) {
      const midX = (this.playerPos.x + CAMPUS_LANDMARKS.librarianPos.x) * 0.5;
      const midZ = (this.playerPos.z + CAMPUS_LANDMARKS.librarianPos.z) * 0.5;
      outPos.set(midX + 2.6, 2.0, midZ + 2.6);
      outLook.set(midX - 0.3, 1.25, midZ);
      return;
    }

    if (this.cameraMode === 'DIALOGUE' && this.dialogueFocusTarget) {
      if (this.dialogueFocusTarget === 'teacher') {
        const tx = CAMPUS_LANDMARKS.teacherPos.x;
        const tz = CAMPUS_LANDMARKS.teacherPos.z;
        outPos.set(tx - 1.7, 2.05, tz + 3.6);
        outLook.set(tx, 1.32, tz);
        return;
      }
      if (this.dialogueFocusTarget === 'librarian') {
        // Frames student + Librarian behind LEFT curved INFORMATION counter + FPT Education wall cleanly
        const lx = CAMPUS_LANDMARKS.librarianPos.x;
        const lz = CAMPUS_LANDMARKS.librarianPos.z;
        outPos.set(lx + 4.8, 1.88, lz + 2.6);
        outLook.set(lx + 0.6, 1.26, lz - 0.1);
        return;
      }
    }

    if (this.cameraMode === 'PANORAMIC') {
      const yaw = this.orbitYawOffset;
      if (this.currentZone === 'courtyard') {
        const dist = 23.5 * this.orbitDistanceFactor;
        outLook.set(0, 4.4, 8.2);
        outPos.set(Math.sin(yaw) * dist, 11.4, 8.2 + Math.cos(yaw) * dist);
        return;
      }
      if (this.currentZone === 'lobby') {
        const dist = 8.4 * this.orbitDistanceFactor;
        outLook.set(0, 1.55, -0.6);
        outPos.set(Math.sin(yaw) * dist * 0.65, 3.85, 6.2 + Math.cos(yaw) * 1.6);
        outPos.x = THREE.MathUtils.clamp(outPos.x, -9.8, 9.8);
        return;
      }
      if (isInsideFStarHallway(this.playerPos)) {
        // Panoramic view of F-STAR CORNER looking across the galaxy wall & back through the transparent Library glass
        outLook.set(13.2, 1.65, -21.2);
        outPos.set(7.6, 2.65, -16.8 + Math.sin(yaw) * 2.4);
        return;
      }
      if (this.currentZone === 'corridor') {
        outLook.set(0, 1.65, -20.5);
        outPos.set(Math.sin(yaw) * 2.2, 3.15, -8.2);
        return;
      }
      // Library panoramic vista: frames curved INFORMATION desk + Librarian LEFT, ring lights overhead,
      // Bookshelves #2/#1 + transparent glass wall + F-STAR RIGHT, and 3 wooden house booths BACK!
      outLook.set(-2.1, 1.48, -23.6);
      outPos.set(1.25 + Math.sin(yaw) * 3.0, 2.55, -14.98);
      outPos.x = THREE.MathUtils.clamp(outPos.x, -8.5, 5.1);
      return;
    }

    // Standard 3rd-Person Adventure Follow Camera with Wall/Glass Collision Pull-In (Phase 06.4 §11)
    const isOutdoor = this.currentZone === 'courtyard';
    const baseDist =
      (isOutdoor
        ? METRIC_SCALE_SPEC_3D.followCameraDistanceMeters.defaultOutdoor
        : 4.1) * this.orbitDistanceFactor;
    const pitchRad = THREE.MathUtils.degToRad(this.orbitPitchDeg);

    const horiz = Math.cos(pitchRad) * baseDist;
    const camY = Math.min(isOutdoor ? 9.5 : 3.9, 1.18 + Math.sin(pitchRad) * baseDist);

    const rawCamX = this.playerPos.x + Math.sin(this.orbitYawOffset) * horiz;
    const rawCamZ = this.playerPos.z + Math.cos(this.orbitYawOffset) * horiz;

    // Pull camera cleanly inward before any solid wall or transparent glass partition so it NEVER clips outside!
    // Exclude library front glass wall when standing inside library (libraryFrontCutaway is hidden cleanly)
    const cameraWallObstacles =
      this.currentZone === 'library'
        ? CAMPUS_OBSTACLES.filter((o) => o.id !== 'lib_glass_left' && o.id !== 'lib_glass_right')
        : CAMPUS_OBSTACLES;

    const pulled = isOutdoor
      ? { x: rawCamX, z: rawCamZ }
      : resolveCameraWallPullIn(
          this.playerPos,
          { x: rawCamX, z: rawCamZ },
          cameraWallObstacles,
          0.36,
        );

    let camX = pulled.x;
    let camZ = pulled.z;

    if (this.currentZone === 'library') {
      camX = THREE.MathUtils.clamp(camX, -10.8, 5.65);
      camZ = THREE.MathUtils.clamp(camZ, -31.8, -14.98);
    } else if (isInsideFStarHallway(this.playerPos)) {
      camX = THREE.MathUtils.clamp(camX, 6.75, 13.8);
      camZ = THREE.MathUtils.clamp(camZ, -30.8, -12.0);
    } else if (this.currentZone === 'lobby') {
      camX = THREE.MathUtils.clamp(camX, -10.6, 10.6);
    }

    outPos.set(camX, camY, camZ);
    // Look smoothly ahead of the student into the sunlit space (slightly toward East when in F-STAR Hallway)
    if (isInsideFStarHallway(this.playerPos)) {
      outLook.set(this.playerPos.x + 1.8, 1.32, this.playerPos.z - 0.6);
    } else if (this.currentZone === 'library' && this.playerPos.z > -19.5) {
      // At library entry, aim slightly across the central aisle so LEFT INFORMATION desk + RIGHT shelves are both in view
      outLook.set(this.playerPos.x - 1.0, 1.3, this.playerPos.z - 4.0);
    } else {
      outLook.set(this.playerPos.x, 1.24, this.playerPos.z - 1.2);
    }
  }

  private updateLivingNpcs(dt: number) {
    for (const npc of this.npcs) {
      if (!npc.rig.root.visible) continue;
      npc.timer -= dt;
      let npcSpeed = 0;

      if (npc.mode === 'SIT') {
        npc.rig.root.position.y = npc.seatY;
        npc.rig.setState('SIT');
        npc.rig.update(dt, 0, this.reducedMotion);
        continue;
      }

      if (npc.mode === 'WALK' && npc.waypoints.length > 1) {
        const target = npc.waypoints[npc.waypointIndex];
        const curPos = { x: npc.rig.root.position.x, z: npc.rig.root.position.z };
        const dx = target.x - curPos.x;
        const dz = target.z - curPos.z;
        const dist = Math.hypot(dx, dz);

        const distToPlayer = Math.hypot(
          this.playerPos.x - curPos.x,
          this.playerPos.z - curPos.z,
        );

        if (distToPlayer < 1.35) {
          npc.rig.setState('IDLE');
        } else if (dist < 0.35) {
          npc.waypointIndex = (npc.waypointIndex + 1) % npc.waypoints.length;
          npc.mode = npc.zone === 'library' && npc.id.includes('shelf') ? 'HOLD_BOOK' : 'IDLE';
          npc.timer = 2.0 + Math.random() * 2.8;
          npc.rig.setState(npc.mode);
        } else {
          const avoid = computeLocalAvoidanceVector(curPos, this.npcPositionsScratch, 1.05);
          const dirX = dx / dist + avoid.x * 0.45;
          const dirZ = dz / dist + avoid.z * 0.45;
          const norm = Math.hypot(dirX, dirZ) || 1;
          const step = Math.min(dist, npc.speed * dt);
          const next = resolveCampusCollision(
            curPos,
            curPos.x + (dirX / norm) * step,
            curPos.z + (dirZ / norm) * step,
            0.35,
          );
          npc.rig.root.position.x = next.x;
          npc.rig.root.position.z = next.z;
          npcSpeed = npc.speed;
          const desiredYaw = Math.atan2(dirX, dirZ);
          const diff = Math.atan2(
            Math.sin(desiredYaw - npc.rig.root.rotation.y),
            Math.cos(desiredYaw - npc.rig.root.rotation.y),
          );
          npc.rig.root.rotation.y += diff * Math.min(1, dt * 7);
          npc.rig.setState('WALK');
        }
      } else {
        if (npc.timer <= 0 && npc.waypoints.length > 1) {
          npc.mode = 'WALK';
          npc.timer = 6.5;
        }
        npc.rig.setState(
          npc.mode === 'TALK' ? 'TALK' : npc.mode === 'HOLD_BOOK' ? 'HOLD_BOOK' : 'IDLE',
        );
      }

      npc.rig.update(dt, npcSpeed, this.reducedMotion);
    }
  }

  private applyCinematicCamera(t: number) {
    // 6.8s sweeping sunlit panoramic campus arrival (Phase 06.3 §19)
    const ease = (u: number) => u * u * (3 - 2 * u);

    if (t < 2.5) {
      const u = ease(t / 2.5);
      this.scratchCamPos.set(
        THREE.MathUtils.lerp(-14, 9, u),
        THREE.MathUtils.lerp(18, 12.5, u),
        THREE.MathUtils.lerp(34, 26.5, u),
      );
      this.scratchCamLook.set(0, 3.6, 11.2);
    } else if (t < 4.8) {
      const u = ease((t - 2.5) / 2.3);
      this.scratchCamPos.set(
        THREE.MathUtils.lerp(9, 3.4, u),
        THREE.MathUtils.lerp(12.5, 6.2, u),
        THREE.MathUtils.lerp(26.5, 22.8, u),
      );
      this.scratchCamLook.set(
        THREE.MathUtils.lerp(0, 0.8, u),
        THREE.MathUtils.lerp(3.6, 1.8, u),
        THREE.MathUtils.lerp(11.2, 13.8, u),
      );
    } else {
      const u = ease(Math.min(1, (t - 4.8) / (this.cinematicDuration - 4.8)));
      const destPos = new THREE.Vector3();
      const destLook = new THREE.Vector3();
      this.computeDesiredCamera(destPos, destLook);
      this.scratchCamPos.set(
        THREE.MathUtils.lerp(3.4, destPos.x, u),
        THREE.MathUtils.lerp(6.2, destPos.y, u),
        THREE.MathUtils.lerp(22.8, destPos.z, u),
      );
      this.scratchCamLook.set(
        THREE.MathUtils.lerp(0.8, destLook.x, u),
        THREE.MathUtils.lerp(1.8, destLook.y, u),
        THREE.MathUtils.lerp(13.8, destLook.z, u),
      );
    }

    this.camera.position.copy(this.scratchCamPos);
    this.currentCamLook.copy(this.scratchCamLook);
    this.camera.lookAt(this.scratchCamLook);
  }

  private snapCameraImmediate() {
    this.computeDesiredCamera(this.scratchCamPos, this.scratchCamLook);
    this.camera.position.copy(this.scratchCamPos);
    this.currentCamLook.copy(this.scratchCamLook);
    this.camera.lookAt(this.currentCamLook);
  }

  public dispose() {
    disposeSceneResources(this.scene);
  }
}
