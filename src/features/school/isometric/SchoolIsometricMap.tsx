import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Layers,
  Map,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Shirt,
  Sparkles,
  X,
} from 'lucide-react';
import dauRobotArt from '../../../assets/images/dau_companion_robot_1796363517223.jpg';
import { ROUTES } from '../../../constants/routes';
import { CharacterGender, PassportStatus } from '../../../domain/types/enums';
import { useCharacterStore } from '../../../stores/characterStore';
import { usePassportStore } from '../../../stores/passportStore';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import {
  createDefaultCharacterDraft,
  HAIR_COLOR_CATALOG,
  OUTFIT_CATALOG,
  SKIN_TONE_CATALOG,
} from '../../character/config/characterCatalog';
import { characterService } from '../../character/services/character.service';
import type { CharacterConfigModel } from '../../character/types/character.types';
import { DAU_COMPANION_IDENTITY } from '../../companion/dauCompanionConfig';
import { libraryApi } from '../../library/libraryApi';
import { LibraryDialogue } from '../../library/LibraryDialogue';
import {
  DEFAULT_LIBRARY_PROGRESS,
  type LibraryDialogueChoice,
  type LibraryDialogueNodeId,
  type LibraryProgressModel,
} from '../../library/LibrarySceneConfig';
import { PassportReveal, passportService, PassportViewer } from '../../passport';
import { FptHueWorld3DScene } from '../components/FptHueWorld3DScene';
import { DEFAULT_SCHOOL_PROGRESS, type SchoolProgressModel } from '../config/schoolSceneConfig';
import { schoolService } from '../services/school.service';
import {
  computeIsometricDoorStates,
  findFloorPlanPath,
  findNearestFloorPlanInteraction,
  FLOORPLAN_ANCHORS,
  FLOORPLAN_V2,
  getFloorPlanZone,
  getFloorZoneDisplayMeta,
  resolveFloorPlanCollision,
  type FloorZoneId,
  type IsoInteractionTargetId,
  type NearbyFloorInteraction,
} from './FloorPlanNavigation';
import {
  createInitialIsoCamera,
  panIsoCameraByScreenDelta,
  screenToWorld,
  updateIsoCamera,
  type FloorPoint,
  type IsoCameraState,
} from './IsometricProjection';
import { IsometricRenderer, type IsoPlayerRenderState } from './IsometricRenderer';
import {
  createLivingIsoNpcs,
  updateLivingIsoNpcs,
  vectorToCardinal8,
  type Cardinal8,
  type IsoActorAnimState,
  type LivingIsoNpc,
} from './LivingNpcSystem';

export interface SchoolIsometricMapProps {
  initialArea: 'entrance' | 'library';
}

interface LandmarkModalContent {
  title: string;
  subtitle: string;
  body: string;
  canOpenWorldMap?: boolean;
}

const ISO_LANDMARK_CARDS: Record<
  Exclude<IsoInteractionTargetId, 'teacher' | 'librarian'>,
  LandmarkModalContent
> = {
  nov20_stage: {
    title: 'Tiểu cảnh 20/11 · Tri ân Thầy Cô',
    subtitle: 'Sảnh chính FPT School Huế (Góc trên bên phải)',
    body: 'Khu vực tiểu cảnh hoa rực rỡ kỷ niệm Ngày Nhà giáo Việt Nam 20/11 nằm trang trọng tại Sảnh chính. Đây là điểm check-in văn hóa học đường của FPT School Huế — để vào Thư viện, em hãy quay sang phía bên trái sảnh và bước qua cửa kính tự động nhé!',
  },
  fstar_corner: {
    title: 'F-STAR CORNER · Góc Vinh Danh Học Sinh',
    subtitle: 'Khu vực phía trên bên trái (Ngoài vách kính Thư viện)',
    body: 'Không gian trưng bày những ngôi sao F-Star xuất sắc cùng chứng nhận Oxford Quality của FPT School Huế. Khu vực này nằm bên ngoài vách kính phía trên Thư viện và kết nối trực tiếp với Sảnh chính qua lối đi phía trên.',
  },
  lobby_piano: {
    title: 'Góc Âm nhạc Piano & Bàn Cờ Vua Sảnh chính',
    subtitle: 'Không gian sinh hoạt mở FPT School Huế',
    body: 'Đàn piano và bàn cờ vua khổ lớn tại Sảnh chính là nơi học sinh thư giãn, giao lưu nghệ thuật và rèn luyện tư duy sau mỗi giờ học.',
  },
  bookshelf_1: {
    title: 'Tủ sách số 1 · Lịch sử & Địa lí Việt Nam',
    subtitle: 'Thư viện FPT School Huế (Kệ ngang hàng dưới)',
    body: 'Tập hợp tư liệu lịch sử dựng nước, bản đồ di sản và tri thức địa lí Việt Nam giúp nhà thám hiểm nhỏ chuẩn bị kiến thức cho hành trình khám phá.',
  },
  bookshelf_2: {
    title: 'Tủ sách số 2 · Di sản Văn hóa Cố đô Huế',
    subtitle: 'Thư viện FPT School Huế (Kệ ngang hàng trên)',
    body: 'Chuyên đề về Quần thể Di tích Cố đô Huế, Kinh thành, Nhã nhạc cung đình và kiến trúc lăng tẩm triều Nguyễn.',
  },
  bookshelf_3: {
    title: 'Tủ sách số 3 · Kiến thức Khám phá & Bảo tồn',
    subtitle: 'Thư viện FPT School Huế (Kệ dọc phía trong)',
    body: 'Các đầu sách kỹ năng ghi chép thực địa, bảo tồn di sản văn hóa và phương pháp học tập trải nghiệm.',
  },
  bookshelf_4: {
    title: 'Tủ sách số 4 · Khoa học & Sáng tạo Học đường',
    subtitle: 'Thư viện FPT School Huế (Kệ dọc gần dãy bàn đọc)',
    body: 'Kho tàng sách khoa học, công nghệ sáng tạo và lịch sử thế giới nằm ngay bên cạnh 4 bàn đọc sách đón nắng.',
  },
};

type TeacherStep = 0 | 1 | 2;

const TEACHER_DIALOGUE_LINES: ReadonlyArray<{
  speaker: string;
  text: string;
  primaryLabel: string;
}> = [
  {
    speaker: 'Cô giáo hướng dẫn',
    text: 'Chào mừng em đến với FPT School Huế! Hành trình Dấu Chân Di Sản của em chính thức bắt đầu từ ngôi trường ngập nắng này.',
    primaryLabel: 'Dạ, em đã sẵn sàng!',
  },
  {
    speaker: 'Cô giáo hướng dẫn',
    text: 'Trước khi lên đường khám phá các địa danh lịch sử trên Bản đồ Việt Nam, em cần vào Thư viện gặp cô thủ thư để nhận cuốn Hộ chiếu Di sản.',
    primaryLabel: 'Thư viện nằm ở đâu ạ?',
  },
  {
    speaker: 'Cô giáo hướng dẫn',
    text: 'Em hãy bước thẳng qua cửa kính chính vào Sảnh lớn, nhìn ngay sang bên trái sẽ thấy cửa kính tự động vào Thư viện. Cô thủ thư đang chờ em tại quầy INFORMATION gần cửa vào nhé!',
    primaryLabel: 'Em đi vào Thư viện ngay!',
  },
];

function resolveCharacterPalette(cfg: CharacterConfigModel): {
  skinColor: string;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
} {
  const skin =
    SKIN_TONE_CATALOG.find((s) => s.id === cfg.skinToneId)?.swatchColor ?? '#f5cfa8';
  const hair =
    HAIR_COLOR_CATALOG.find((h) => h.id === cfg.hairColorId)?.swatchColor ?? '#3b2416';
  const outfit = OUTFIT_CATALOG.find((o) => o.id === cfg.outfitId);
  const shirtColor = outfit?.swatchColor ?? '#f26f1d';
  const pantsColor = cfg.outfitId === 'outfit_white_shirt' ? '#1e293b' : '#243046';
  return { skinColor: skin, hairColor: hair, shirtColor, pantsColor };
}

/**
 * Exact §23 contextual Robot AI DẤU messages locked to the Authoritative Floor Plan
 * (ZERO Hallway #5, ZERO behind-20/11).
 */
function getPhase066DauGuidance(params: {
  zone: FloorZoneId;
  playerPos: FloorPoint;
  hasPassport: boolean;
  worldMapUnlocked: boolean;
}): { title: string; message: string; actionHint: string } {
  const { zone, playerPos, hasPassport, worldMapUnlocked } = params;

  if (hasPassport && worldMapUnlocked) {
    return {
      title: 'Hộ chiếu Di sản đã sẵn sàng!',
      message:
        'Tuyệt vời! Bạn đã nhận Hộ chiếu Di sản từ cô thủ thư rồi. Hãy mở Bản đồ Việt Nam hoặc tiếp tục tham quan F-STAR CORNER và các kệ sách trong trường nhé!',
      actionHint: 'Mở Bản đồ Việt Nam hoặc xem lại Hộ chiếu',
    };
  }

  if (zone === 'MAIN_ENTRANCE') {
    return {
      title: 'Bước qua Cổng chính',
      message:
        'Chúng ta đã đến FPT School Huế rồi! Hãy bước qua cửa chính để bắt đầu hành trình nhé.',
      actionHint: 'Đi thẳng lên (W / ↑) qua cửa kính chính vào Sảnh lớn',
    };
  }

  if (zone === 'MAIN_LOBBY') {
    return {
      title: 'Thư viện ở ngay bên trái Sảnh!',
      message:
        'Bạn có thấy khu vực thư viện ở bên trái không? Hãy đi sang trái và bước qua cửa kính để gặp cô thủ thư nhé!',
      actionHint: 'Rẽ trái (A / ←) hướng về Cửa kính Thư viện',
    };
  }

  if (zone === 'FSTAR_CORNER') {
    return {
      title: 'Khu vực F-STAR CORNER',
      message:
        'Đây là góc vinh danh F-STAR CORNER nằm bên ngoài vách kính phía trên Thư viện. Để vào Thư viện, hãy quay lại Sảnh chính rồi bước qua cửa kính bên trái nhé!',
      actionHint: 'Đi về Sảnh chính → Cửa kính Thư viện',
    };
  }

  // Inside LIBRARY
  const distToLibrarian = Math.hypot(playerPos.x - 26.2, playerPos.y - 77.2);
  if (distToLibrarian < 14.5) {
    return {
      title: 'Quầy INFORMATION · Cô Thủ Thư',
      message:
        'Đây là nơi bạn sẽ nhận hộ chiếu di sản và chính thức bắt đầu hành trình khám phá.',
      actionHint: 'Nhấn [E] hoặc chạm vào nút gặp Cô thủ thư',
    };
  }

  return {
    title: 'Khám phá Thư viện FPT School Huế',
    message:
      'Bạn có thể khám phá các kệ sách và khu vực đọc sách. Cô thủ thư đang chờ bạn ở quầy thông tin gần cửa vào.',
    actionHint: 'Tiến tới quầy INFORMATION ở góc dưới bên phải Thư viện',
  };
}

interface QuickDestination {
  id: string;
  label: string;
  point: FloorPoint;
  interactOnArrival?: IsoInteractionTargetId;
}

const QUICK_DESTINATIONS: readonly QuickDestination[] = [
  { id: 'entrance', label: 'Cổng chính', point: { x: 70, y: 106 } },
  { id: 'nov20', label: 'Sảnh 20/11', point: { x: 70, y: 36 }, interactOnArrival: 'nov20_stage' },
  { id: 'library_door', label: 'Vào Thư viện', point: { x: 32.5, y: 70 } },
  { id: 'librarian', label: 'Quầy Thủ thư', point: { x: 26.2, y: 76.5 }, interactOnArrival: 'librarian' },
  { id: 'fstar', label: 'F-STAR', point: { x: 29, y: 26 }, interactOnArrival: 'fstar_corner' },
];

/**
 * Phase 06.6 — Authoritative 2.5D Hand-Painted Isometric Game Map for FPT School Huế
 * (`/student/school` & `/student/library`).
 *
 * Strictly reconstructs the official Floor Plan without mirroring:
 *   - Bottom-Right: Main School Entrance + Teacher Guide
 *   - Right Half: Main Lobby (Giant Chessboard, Upright Piano, Plants)
 *   - Upper-Right: Nov 20 Floral Decoration Stage (standalone, NOT a portal)
 *   - Upper-Left: F-STAR CORNER (outside Library, reached via external upper lobby walkway)
 *   - Lower-Left: Sunlit Library (4 Vertical Reading Tables on left, Vertical Shelves 4 & 3,
 *                 Horizontal Shelves 2 & 1, Lower-Right Curved INFORMATION Desk + Librarian)
 *   - Right Boundary of Library: Automatic Sliding Double Glass Entrance (ONLY doorway into Library)
 *   - Top Boundary of Library: Solid Transparent Upper Glass Partition (impassable)
 */
export function SchoolIsometricMap({ initialArea }: SchoolIsometricMapProps) {
  const navigate = useNavigate();
  const charState = useCharacterStore();
  const passportState = usePassportStore();
  const sessionDisplayName = useSessionStore((s) => s.displayName ?? '');
  const reducedMotion = useUIStore((s) => s.reducedMotion);

  // Preserved legacy 3D fallback toggle (§03 Protection Lock)
  const [useLegacy3D, setUseLegacy3D] = useState(false);

  // Canvas & Renderer Refs
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<IsometricRenderer | null>(null);

  // Persistent Progress State
  const [schoolProgress, setSchoolProgress] = useState<SchoolProgressModel>(DEFAULT_SCHOOL_PROGRESS);
  const [libraryProgress, setLibraryProgress] = useState<LibraryProgressModel>(DEFAULT_LIBRARY_PROGRESS);
  const [hydrating, setHydrating] = useState(true);

  // HUD & Interactive States
  const initialSpawn: FloorPoint =
    initialArea === 'library'
      ? { x: FLOORPLAN_V2.spawns.library.x, y: FLOORPLAN_V2.spawns.library.y }
      : { x: FLOORPLAN_V2.spawns.entrance.x, y: FLOORPLAN_V2.spawns.entrance.y };

  const [zone, setZone] = useState<FloorZoneId>(getFloorPlanZone(initialSpawn));
  const [playerPosSnapshot, setPlayerPosSnapshot] = useState<FloorPoint>(initialSpawn);
  const [nearby, setNearby] = useState<NearbyFloorInteraction | null>(null);
  const [overviewMode, setOverviewMode] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [dauHelpOpen, setDauHelpOpen] = useState(false);

  // Teacher, Librarian, Landmark, Passport States
  const [teacherStep, setTeacherStep] = useState<TeacherStep | null>(null);
  const [librarianOpen, setLibrarianOpen] = useState(false);
  const [librarianNodeId, setLibrarianNodeId] = useState<LibraryDialogueNodeId>('welcome_01');
  const [issuingPassport, setIssuingPassport] = useState(false);
  const [passportHandoffActive, setPassportHandoffActive] = useState(false);
  const [revealOpen, setRevealOpen] = useState(false);
  const [passportOverlayOpen, setPassportOverlayOpen] = useState(false);
  const [openPostPassportAfterOverlay, setOpenPostPassportAfterOverlay] = useState(false);
  const [activeLandmark, setActiveLandmark] = useState<LandmarkModalContent | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const flashToast = useCallback((msg: string, ms = 3600) => {
    setToastText(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
      toastTimerRef.current = null;
    }, ms);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Synchronized Character Profile from SQLite Store
  const characterConfig = useMemo<CharacterConfigModel>(() => {
    const fallback = createDefaultCharacterDraft(
      charState.characterId ?? 'local',
      charState.displayName || sessionDisplayName || 'Nhà khám phá trẻ',
    );
    return {
      ...fallback,
      id: charState.characterId ?? fallback.id,
      gender: charState.gender ?? fallback.gender,
      baseCharacterId:
        (charState.appearance.baseCharacterId as CharacterConfigModel['baseCharacterId']) ||
        fallback.baseCharacterId,
      skinToneId:
        (charState.appearance.skinToneId as CharacterConfigModel['skinToneId']) ||
        fallback.skinToneId,
      hairStyleId:
        (charState.appearance.hairStyleId as CharacterConfigModel['hairStyleId']) ||
        fallback.hairStyleId,
      hairColorId:
        (charState.appearance.hairColorId as CharacterConfigModel['hairColorId']) ||
        fallback.hairColorId,
      faceId: (charState.appearance.faceId as CharacterConfigModel['faceId']) || fallback.faceId,
      outfitId: (charState.outfitId as CharacterConfigModel['outfitId']) || fallback.outfitId,
      accessoryIds: charState.accessories,
      displayName: charState.displayName || sessionDisplayName || 'Nhà khám phá trẻ',
    };
  }, [
    charState.accessories,
    charState.appearance,
    charState.characterId,
    charState.displayName,
    charState.gender,
    charState.outfitId,
    sessionDisplayName,
  ]);

  const playerPalette = useMemo(() => resolveCharacterPalette(characterConfig), [characterConfig]);

  const hasPassport =
    passportState.passportStatus === PassportStatus.ISSUED || libraryProgress.passportReceived;

  // Mutable Game Engine State (isolated from React render cycle for 60 FPS smoothness)
  const simRef = useRef<{
    camera: IsoCameraState;
    playerPos: FloorPoint;
    playerFacing: Cardinal8;
    playerAnim: IsoActorAnimState;
    playerPhase: number;
    blinkTimer: number;
    isBlinking: boolean;
    robotPos: FloorPoint;
    npcs: LivingIsoNpc[];
    path: FloorPoint[];
    pendingInteract: IsoInteractionTargetId | null;
    keys: Set<string>;
    mainDoorOpen: number;
    libraryDoorOpen: number;
    clickRipple: { pos: FloorPoint; age: number } | null;
    handoffTimer: number | null;
    elapsedSec: number;
    overviewMode: boolean;
    movementLocked: boolean;
    teacherTalking: boolean;
    librarianTalking: boolean;
    reducedMotion: boolean;
    passportIssued: boolean;
    nearby: NearbyFloorInteraction | null;
    zone: FloorZoneId;
    playerVisual: {
      displayName: string;
      gender: 'MALE' | 'FEMALE';
      skinColor: string;
      hairColor: string;
      shirtColor: string;
      pantsColor: string;
      hasBackpack: boolean;
      hasCamera: boolean;
      hasGlasses: boolean;
    };
  }>({
    camera: createInitialIsoCamera(initialSpawn, 1.04),
    playerPos: { ...initialSpawn },
    playerFacing: initialArea === 'library' ? 'W' : 'N',
    playerAnim: 'IDLE',
    playerPhase: 0,
    blinkTimer: 2.2,
    isBlinking: false,
    robotPos: { x: initialSpawn.x + 3.2, y: initialSpawn.y + 1.4 },
    npcs: createLivingIsoNpcs(),
    path: [],
    pendingInteract: null,
    keys: new Set<string>(),
    mainDoorOpen: 0,
    libraryDoorOpen: 0,
    clickRipple: null,
    handoffTimer: null,
    elapsedSec: 0,
    overviewMode: false,
    movementLocked: false,
    teacherTalking: false,
    librarianTalking: false,
    reducedMotion,
    passportIssued: hasPassport,
    nearby: null,
    zone: getFloorPlanZone(initialSpawn),
    playerVisual: {
      displayName: characterConfig.displayName || 'Nhà khám phá trẻ',
      gender: characterConfig.gender === CharacterGender.FEMALE ? 'FEMALE' : 'MALE',
      skinColor: playerPalette.skinColor,
      hairColor: playerPalette.hairColor,
      shirtColor: playerPalette.shirtColor,
      pantsColor: playerPalette.pantsColor,
      hasBackpack:
        characterConfig.accessoryIds.length === 0 ||
        characterConfig.accessoryIds.some((a) => a.includes('backpack')),
      hasCamera: characterConfig.accessoryIds.some((a) => a.includes('camera')),
      hasGlasses: characterConfig.accessoryIds.some((a) => a.includes('glasses')),
    },
  });

  // Sync live appearance & flags into simulation ref without tearing down canvas loop
  useEffect(() => {
    simRef.current.playerVisual = {
      displayName: characterConfig.displayName || 'Nhà khám phá trẻ',
      gender: characterConfig.gender === CharacterGender.FEMALE ? 'FEMALE' : 'MALE',
      skinColor: playerPalette.skinColor,
      hairColor: playerPalette.hairColor,
      shirtColor: playerPalette.shirtColor,
      pantsColor: playerPalette.pantsColor,
      hasBackpack:
        characterConfig.accessoryIds.length === 0 ||
        characterConfig.accessoryIds.some((a) => a.includes('backpack')),
      hasCamera: characterConfig.accessoryIds.some((a) => a.includes('camera')),
      hasGlasses: characterConfig.accessoryIds.some((a) => a.includes('glasses')),
    };
  }, [characterConfig, playerPalette]);

  useEffect(() => {
    simRef.current.passportIssued = hasPassport;
  }, [hasPassport]);

  useEffect(() => {
    simRef.current.reducedMotion = reducedMotion;
  }, [reducedMotion]);

  const isModalOpen =
    dauHelpOpen ||
    teacherStep !== null ||
    librarianOpen ||
    passportHandoffActive ||
    revealOpen ||
    passportOverlayOpen ||
    activeLandmark !== null;

  useEffect(() => {
    simRef.current.movementLocked = isModalOpen;
    simRef.current.teacherTalking = teacherStep !== null;
    simRef.current.librarianTalking = librarianOpen || passportHandoffActive;
    if (isModalOpen) {
      simRef.current.keys.clear();
    }
  }, [isModalOpen, teacherStep, librarianOpen, passportHandoffActive]);

  // Hydrate persisted SQLite Character, School, Library & Passport state
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [, sProg, lProg] = await Promise.all([
          charState.isInitialized
            ? Promise.resolve(null)
            : characterService.fetchMyCharacter().catch(() => null),
          schoolService.fetchProgress().catch(() => DEFAULT_SCHOOL_PROGRESS),
          libraryApi.getProgress().catch(() => DEFAULT_LIBRARY_PROGRESS),
          passportService.loadMyPassport().catch(() => null),
        ]);
        if (cancelled) return;
        setSchoolProgress(sProg);
        setLibraryProgress(lProg);

        if (initialArea === 'entrance' && !sProg.schoolIntroStarted) {
          void schoolService
            .saveProgress({ schoolIntroStarted: true, lastVisitedRoute: ROUTES.STUDENT_SCHOOL })
            .then((saved) => {
              if (!cancelled) setSchoolProgress(saved);
            })
            .catch(() => {});
        }
        if (initialArea === 'library' && !lProg.libraryIntroStarted) {
          void libraryApi
            .saveProgress({ libraryIntroStarted: true, lastVisitedRoute: ROUTES.STUDENT_LIBRARY })
            .then((saved) => {
              if (!cancelled) setLibraryProgress(saved);
            })
            .catch(() => {});
        }
      } finally {
        if (!cancelled) setHydrating(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Interaction Handlers
  const handleOpenTeacher = useCallback(() => {
    setActiveLandmark(null);
    setDauHelpOpen(false);
    const startStep: TeacherStep = schoolProgress.schoolIntroCompleted ? 2 : 0;
    setTeacherStep(startStep);
    if (!schoolProgress.teacherMet) {
      void schoolService
        .saveProgress({
          schoolIntroStarted: true,
          teacherMet: true,
          lastVisitedRoute: ROUTES.STUDENT_SCHOOL,
        })
        .then((saved) => setSchoolProgress(saved))
        .catch(() => {});
    }
  }, [schoolProgress.schoolIntroCompleted, schoolProgress.teacherMet]);

  const handleOpenLibrarian = useCallback(() => {
    setActiveLandmark(null);
    setDauHelpOpen(false);
    if (hasPassport && libraryProgress.libraryIntroCompleted) {
      setLibrarianNodeId('returning_greeting');
      setLibrarianOpen(true);
      return;
    }
    if (hasPassport && !libraryProgress.libraryIntroCompleted) {
      setLibrarianNodeId('post_passport_04');
      setLibrarianOpen(true);
      return;
    }
    setLibrarianNodeId('welcome_01');
    setLibrarianOpen(true);
    if (!libraryProgress.librarianMet) {
      void libraryApi
        .saveProgress({
          libraryIntroStarted: true,
          librarianMet: true,
          lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
        })
        .then((saved) => setLibraryProgress(saved))
        .catch(() => {});
    }
  }, [hasPassport, libraryProgress.librarianMet, libraryProgress.libraryIntroCompleted]);

  const handleInteractTargetRef = useRef<(id: IsoInteractionTargetId) => void>(() => {});
  handleInteractTargetRef.current = (id: IsoInteractionTargetId) => {
    if (id === 'teacher') {
      handleOpenTeacher();
      return;
    }
    if (id === 'librarian') {
      handleOpenLibrarian();
      return;
    }
    setActiveLandmark(ISO_LANDMARK_CARDS[id]);
  };

  // Zone transitions persist progress seamlessly
  const handleZoneEnteredRef = useRef<(nextZone: FloorZoneId) => void>(() => {});
  handleZoneEnteredRef.current = (nextZone: FloorZoneId) => {
    setZone(nextZone);
    if (nextZone === 'LIBRARY' && !libraryProgress.libraryIntroStarted) {
      void libraryApi
        .saveProgress({ libraryIntroStarted: true, lastVisitedRoute: ROUTES.STUDENT_LIBRARY })
        .then((saved) => setLibraryProgress(saved))
        .catch(() => {});
    }
  };

  // Toggle Overview Mode (`Toàn cảnh sơ đồ`)
  const applyOverviewMode = useCallback((enabled: boolean, snapImmediate = false) => {
    setOverviewMode(enabled);
    const sim = simRef.current;
    sim.overviewMode = enabled;
    sim.camera.targetZoom = enabled ? 0.68 : 1.05;
    if (enabled) {
      sim.camera.targetFocusX = 46;
      sim.camera.targetFocusY = 56;
      sim.camera.panOffsetX = 0;
      sim.camera.panOffsetY = 0;
      if (snapImmediate) {
        sim.camera.focusX = 46;
        sim.camera.focusY = 56;
        sim.camera.zoom = 0.68;
      }
    } else if (snapImmediate) {
      sim.camera.focusX = sim.playerPos.x;
      sim.camera.focusY = sim.playerPos.y;
      sim.camera.targetFocusX = sim.playerPos.x;
      sim.camera.targetFocusY = sim.playerPos.y;
      sim.camera.zoom = 1.05;
    }
  }, []);

  const walkToPoint = useCallback(
    (target: FloorPoint, interactOnArrival?: IsoInteractionTargetId) => {
      const sim = simRef.current;
      const path = findFloorPlanPath(sim.playerPos, target);
      sim.path = path;
      sim.pendingInteract = interactOnArrival ?? null;
      sim.clickRipple = { pos: target, age: 0 };
      if (sim.overviewMode) {
        applyOverviewMode(false);
      }
      if (path.length === 0 && interactOnArrival) {
        handleInteractTargetRef.current(interactOnArrival);
      }
    },
    [applyOverviewMode],
  );

  // Main High-DPI 2.5D Isometric Render & Simulation Loop
  useEffect(() => {
    if (useLegacy3D) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    if (!rendererRef.current) {
      rendererRef.current = new IsometricRenderer();
    }
    const renderer = rendererRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = Math.max(container.clientWidth, 1);
    let height = Math.max(container.clientHeight, 1);

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(container.clientWidth, 1);
      height = Math.max(container.clientHeight, 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudSync = 0;

    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.08);
      lastTime = now;
      const sim = simRef.current;
      sim.elapsedSec += dt;

      // 1. Player natural blinking
      sim.blinkTimer -= dt;
      if (sim.blinkTimer <= 0) {
        if (sim.isBlinking) {
          sim.isBlinking = false;
          sim.blinkTimer = 2.8 + (sim.elapsedSec % 2.1);
        } else {
          sim.isBlinking = true;
          sim.blinkTimer = 0.13;
        }
      }

      // 2. Player movement (WASD / Arrows cancel active click path; otherwise follow A* waypoints)
      let moving = false;
      if (!sim.movementLocked) {
        let kx = 0;
        let ky = 0;
        if (sim.keys.has('KeyA') || sim.keys.has('ArrowLeft')) kx -= 1;
        if (sim.keys.has('KeyD') || sim.keys.has('ArrowRight')) kx += 1;
        if (sim.keys.has('KeyW') || sim.keys.has('ArrowUp')) ky -= 1;
        if (sim.keys.has('KeyS') || sim.keys.has('ArrowDown')) ky += 1;

        const brisk = sim.keys.has('ShiftLeft') || sim.keys.has('ShiftRight');
        const walkSpeed = brisk ? 16.5 : 12.6;

        if (kx !== 0 || ky !== 0) {
          sim.path = [];
          sim.pendingInteract = null;
          if (sim.overviewMode) {
            sim.overviewMode = false;
            sim.camera.targetZoom = 1.05;
            setOverviewMode(false);
          }
          const len = Math.hypot(kx, ky);
          const nx = (kx / len) * walkSpeed * dt;
          const ny = (ky / len) * walkSpeed * dt;
          const resolved = resolveFloorPlanCollision(
            sim.playerPos,
            sim.playerPos.x + nx,
            sim.playerPos.y + ny,
            1.2,
          );
          const movedDist = Math.hypot(resolved.x - sim.playerPos.x, resolved.y - sim.playerPos.y);
          sim.playerPos.x = resolved.x;
          sim.playerPos.y = resolved.y;
          sim.playerFacing = vectorToCardinal8(kx, ky, sim.playerFacing);
          if (movedDist > 0.01) moving = true;
        } else if (sim.path.length > 0) {
          const wp = sim.path[0];
          const dx = wp.x - sim.playerPos.x;
          const dy = wp.y - sim.playerPos.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.75) {
            sim.path.shift();
            if (sim.path.length === 0 && sim.pendingInteract) {
              const targetToOpen = sim.pendingInteract;
              sim.pendingInteract = null;
              handleInteractTargetRef.current(targetToOpen);
            }
          } else {
            const step = Math.min(dist, walkSpeed * dt);
            const resolved = resolveFloorPlanCollision(
              sim.playerPos,
              sim.playerPos.x + (dx / dist) * step,
              sim.playerPos.y + (dy / dist) * step,
              1.18,
            );
            const movedDist = Math.hypot(resolved.x - sim.playerPos.x, resolved.y - sim.playerPos.y);
            sim.playerPos.x = resolved.x;
            sim.playerPos.y = resolved.y;
            sim.playerFacing = vectorToCardinal8(dx, dy, sim.playerFacing);
            if (movedDist > 0.008) {
              moving = true;
            } else {
              // Avoid stalling if blocked near destination
              sim.path.shift();
            }
          }
        }
      }

      // 3. Player animation state & Passport handoff arc
      if (sim.handoffTimer !== null) {
        sim.handoffTimer += dt;
        sim.playerAnim = 'RECEIVE_PASSPORT';
        if (sim.handoffTimer >= 1.35) {
          sim.handoffTimer = null;
          setPassportHandoffActive(false);
          setRevealOpen(true);
        }
      } else {
        sim.playerAnim = moving ? 'WALK' : 'IDLE';
      }
      sim.playerPhase += dt * (moving ? 1.85 : 0.8);

      // 4. Companion Robot DẤU smooth trailing hover behind/beside student
      const desiredRobotX = sim.playerPos.x + (sim.playerPos.x > 82 ? -3.4 : 3.2);
      const desiredRobotY = sim.playerPos.y + (sim.playerPos.y > 104 ? -2.2 : 1.6);
      const rEase = 1 - Math.exp(-dt * 3.4);
      sim.robotPos.x += (desiredRobotX - sim.robotPos.x) * rEase;
      sim.robotPos.y += (desiredRobotY - sim.robotPos.y) * rEase;

      // 5. Update 14 Living Independent NPCs
      updateLivingIsoNpcs(sim.npcs, sim.playerPos, dt, {
        teacherTalking: sim.teacherTalking,
        librarianTalking: sim.librarianTalking,
        reducedMotion: sim.reducedMotion,
      });

      // 6. Automatic Sliding Doors (Main Entrance & Right Library Glass Entrance)
      const actorList: FloorPoint[] = [sim.playerPos, ...sim.npcs.map((n) => n.pos)];
      const doorTargets = computeIsometricDoorStates(actorList);
      const doorEase = 1 - Math.exp(-dt * 6.5);
      sim.mainDoorOpen += (doorTargets.mainDoorOpen - sim.mainDoorOpen) * doorEase;
      sim.libraryDoorOpen += (doorTargets.libraryDoorOpen - sim.libraryDoorOpen) * doorEase;

      // 7. Click ripple decay
      if (sim.clickRipple) {
        sim.clickRipple.age += dt;
        if (sim.clickRipple.age > 0.8) sim.clickRipple = null;
      }

      // 8. Smooth Follow / Overview Camera
      updateIsoCamera(sim.camera, sim.playerPos, dt, 2.4, sim.overviewMode);

      // 9. Zone & Nearby Interaction detection
      const nextZone = getFloorPlanZone(sim.playerPos);
      if (nextZone !== sim.zone) {
        sim.zone = nextZone;
        handleZoneEnteredRef.current(nextZone);
      }

      const nextNearby = findNearestFloorPlanInteraction(sim.playerPos);
      const nearbyChanged =
        (sim.nearby?.id ?? null) !== (nextNearby?.id ?? null) ||
        Math.abs((sim.nearby?.distance ?? 0) - (nextNearby?.distance ?? 0)) > 1.2;
      if (nearbyChanged) {
        sim.nearby = nextNearby;
        setNearby(nextNearby);
      }

      // Throttled playerPos snapshot for DẤU contextual guidance (~5Hz)
      if (now - lastHudSync > 220) {
        lastHudSync = now;
        setPlayerPosSnapshot({ x: sim.playerPos.x, y: sim.playerPos.y });
      }

      // 10. Render Complete 8-Layer Hand-Painted 2.5D Isometric Frame
      const playerRender: IsoPlayerRenderState = {
        pos: sim.playerPos,
        facing: sim.playerFacing,
        animState: sim.playerAnim,
        animPhase: sim.playerPhase,
        isBlinking: sim.isBlinking,
        displayName: sim.playerVisual.displayName,
        gender: sim.playerVisual.gender,
        skinColor: sim.playerVisual.skinColor,
        hairColor: sim.playerVisual.hairColor,
        shirtColor: sim.playerVisual.shirtColor,
        pantsColor: sim.playerVisual.pantsColor,
        hasBackpack: sim.playerVisual.hasBackpack,
        hasCamera: sim.playerVisual.hasCamera,
        hasGlasses: sim.playerVisual.hasGlasses,
        holdingPassport: sim.passportIssued && sim.zone === 'LIBRARY',
      };

      renderer.render(ctx, width, height, {
        camera: sim.camera,
        player: playerRender,
        robotPos: sim.robotPos,
        npcs: sim.npcs,
        mainDoorOpen: sim.mainDoorOpen,
        libraryDoorOpen: sim.libraryDoorOpen,
        passportIssued: sim.passportIssued,
        passportHandoffProgress:
          sim.handoffTimer !== null ? Math.min(1, sim.handoffTimer / 1.35) : null,
        clickRipple: sim.clickRipple,
        nearby: sim.nearby,
        elapsedSec: sim.elapsedSec,
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [useLegacy3D]);

  // Keyboard Controls (WASD / Arrows / E / H / V / Escape)
  useEffect(() => {
    if (useLegacy3D) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Escape') {
        setDauHelpOpen(false);
        setActiveLandmark(null);
        setTeacherStep(null);
        setLibrarianOpen(false);
        return;
      }

      if (e.code === 'KeyV' && !isModalOpen) {
        e.preventDefault();
        applyOverviewMode(!simRef.current.overviewMode);
        return;
      }

      if (e.code === 'KeyH') {
        e.preventDefault();
        setDauHelpOpen((prev) => !prev);
        return;
      }

      if (e.code === 'KeyE' && !isModalOpen && simRef.current.nearby) {
        e.preventDefault();
        handleInteractTargetRef.current(simRef.current.nearby.id);
        return;
      }

      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'ShiftLeft',
          'ShiftRight',
        ].includes(e.code)
      ) {
        simRef.current.keys.add(e.code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.code);
    };

    const onBlur = () => {
      simRef.current.keys.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [applyOverviewMode, isModalOpen, useLegacy3D]);

  // QA & Automated Walkthrough Bridge (`window.__FPT_ISO_WORLD__`)
  useEffect(() => {
    const bridge = {
      getSnapshot: () => {
        const sim = simRef.current;
        return {
          renderTech: '2.5D_HAND_PAINTED_ISOMETRIC_PHASE_06_6',
          playerPos: { x: Number(sim.playerPos.x.toFixed(2)), y: Number(sim.playerPos.y.toFixed(2)) },
          zone: sim.zone,
          overviewMode: sim.overviewMode,
          zoom: Number(sim.camera.zoom.toFixed(2)),
          mainDoorOpen: Number(sim.mainDoorOpen.toFixed(2)),
          libraryDoorOpen: Number(sim.libraryDoorOpen.toFixed(2)),
          npcCount: sim.npcs.length,
          seatedNpcCount: sim.npcs.filter((n) => n.behavior === 'SIT_READ').length,
          nearby: sim.nearby,
          passportIssued: sim.passportIssued,
          remainingWaypoints: sim.path.length,
        };
      },
      setOverviewMode: (enabled: boolean, snap = true) => applyOverviewMode(enabled, snap),
      walkToPoint: (x: number, y: number) => walkToPoint({ x, y }),
      walkToTarget: (id: IsoInteractionTargetId) => {
        const anchor = FLOORPLAN_ANCHORS.find((a) => a.id === id);
        if (anchor) walkToPoint(anchor.pos, id);
      },
      computePath: (toX: number, toY: number) =>
        findFloorPlanPath(simRef.current.playerPos, { x: toX, y: toY }),
      interactTarget: (id: IsoInteractionTargetId) => handleInteractTargetRef.current(id),
      teleportForQa: (x: number, y: number) => {
        const sim = simRef.current;
        sim.path = [];
        sim.pendingInteract = null;
        sim.playerPos.x = x;
        sim.playerPos.y = y;
        sim.camera.focusX = x;
        sim.camera.focusY = y;
        sim.camera.targetFocusX = x;
        sim.camera.targetFocusY = y;
        sim.camera.panOffsetX = 0;
        sim.camera.panOffsetY = 0;
        const z = getFloorPlanZone(sim.playerPos);
        sim.zone = z;
        handleZoneEnteredRef.current(z);
        setPlayerPosSnapshot({ x, y });
        const nb = findNearestFloorPlanInteraction(sim.playerPos);
        sim.nearby = nb;
        setNearby(nb);
      },
    };
    (window as unknown as Record<string, unknown>).__FPT_ISO_WORLD__ = bridge;
    return () => {
      delete (window as unknown as Record<string, unknown>).__FPT_ISO_WORLD__;
    };
  }, [applyOverviewMode, walkToPoint]);

  // Pointer Drag-to-Pan vs Click-to-Walk/Interact + Wheel Zoom
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    movedPx: 0,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isModalOpen) return;
    if ((e.target as HTMLElement).closest('button, [role="dialog"]')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      movedPx: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.movedPx += Math.hypot(dx, dy);

    if (dragRef.current.movedPx > 7 && containerRef.current) {
      panIsoCameraByScreenDelta(simRef.current.camera, dx, dy, containerRef.current.clientWidth);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const wasClick = dragRef.current.movedPx <= 7;
    dragRef.current.active = false;
    if (!wasClick || isModalOpen || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const worldPt = screenToWorld(sx, sy, simRef.current.camera, rect.width, rect.height);

    // Check if click landed near an interactive anchor
    let clickedAnchor: (typeof FLOORPLAN_ANCHORS)[number] | null = null;
    let bestDist = 7.2;
    for (const anchor of FLOORPLAN_ANCHORS) {
      const d = Math.hypot(worldPt.x - anchor.pos.x, worldPt.y - anchor.pos.y);
      if (d < bestDist) {
        bestDist = d;
        clickedAnchor = anchor;
      }
    }

    if (clickedAnchor) {
      const distPlayer = Math.hypot(
        simRef.current.playerPos.x - clickedAnchor.pos.x,
        simRef.current.playerPos.y - clickedAnchor.pos.y,
      );
      if (distPlayer <= clickedAnchor.radius + 1.2) {
        // Respect glass wall barrier even on direct click
        const validNearby = findNearestFloorPlanInteraction(simRef.current.playerPos);
        if (validNearby && validNearby.id === clickedAnchor.id) {
          handleInteractTargetRef.current(clickedAnchor.id);
          return;
        }
      }
      walkToPoint(clickedAnchor.pos, clickedAnchor.id);
    } else {
      walkToPoint(worldPt);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (isModalOpen) return;
    const sim = simRef.current;
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    sim.camera.targetZoom = Math.max(0.7, Math.min(1.55, sim.camera.targetZoom + delta));
  };

  // Teacher Dialogue Progression
  const handleAdvanceTeacher = async () => {
    if (teacherStep === null) return;
    if (teacherStep < 2) {
      setTeacherStep((teacherStep + 1) as TeacherStep);
      return;
    }
    setTeacherStep(null);
    try {
      const saved = await schoolService.saveProgress({
        schoolIntroStarted: true,
        teacherMet: true,
        dialogueCompleted: true,
        schoolIntroCompleted: true,
        libraryUnlocked: true,
        missionStatus: 'COMPLETED',
        lastVisitedRoute: ROUTES.STUDENT_SCHOOL,
      });
      setSchoolProgress(saved);
    } catch {
      setSchoolProgress((prev) => ({
        ...prev,
        teacherMet: true,
        dialogueCompleted: true,
        schoolIntroCompleted: true,
        libraryUnlocked: true,
        missionStatus: 'COMPLETED',
      }));
    }
    flashToast('Hãy bước qua cửa chính vào Sảnh lớn, rồi rẽ trái qua cửa kính vào Thư viện nhé!');
  };

  // Librarian Dialogue Choices & Idempotent SQLite Passport Issuance
  const handleLibrarianChoice = async (choice: LibraryDialogueChoice) => {
    if (choice.nextNodeId) {
      if (choice.nextNodeId === 'assign_passport_03') {
        void libraryApi
          .saveProgress({
            librarianMet: true,
            dialogueCompleted: true,
            lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
          })
          .then((saved) => setLibraryProgress(saved))
          .catch(() => {});
      }
      setLibrarianNodeId(choice.nextNodeId);
      return;
    }

    switch (choice.action) {
      case 'ISSUE_PASSPORT': {
        if (issuingPassport) return;
        setIssuingPassport(true);
        try {
          // Ensure library eligibility milestone is persisted in SQLite BEFORE atomic passport issuance
          const preSaved = await libraryApi
            .saveProgress({
              libraryIntroStarted: true,
              librarianMet: true,
              dialogueCompleted: true,
              rulesReviewed: true,
              lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
            })
            .catch(() => null);
          if (preSaved) setLibraryProgress(preSaved);

          const bundle = await passportService.issuePrimaryPassport();
          const saved = await libraryApi
            .saveProgress({
              libraryIntroStarted: true,
              librarianMet: true,
              dialogueCompleted: true,
              rulesReviewed: true,
              lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
            })
            .catch(() => null);
          if (saved) {
            setLibraryProgress(saved);
          } else {
            setLibraryProgress((prev) => ({
              ...prev,
              librarianMet: true,
              dialogueCompleted: true,
              passportReceived: true,
              rulesReviewed: true,
              missionStatus: 'PASSPORT_ISSUED',
            }));
          }
          simRef.current.passportIssued = true;
          setLibrarianOpen(false);

          if (bundle.alreadyIssued && libraryProgress.libraryIntroCompleted) {
            setPassportOverlayOpen(true);
            flashToast('Em đã sở hữu Hộ chiếu Di sản này rồi!');
          } else if (reducedMotion) {
            setRevealOpen(true);
          } else {
            // Smooth 2.5D flying passport handoff from Librarian Desk to Student
            setPassportHandoffActive(true);
            simRef.current.handoffTimer = 0;
          }
        } catch (err) {
          flashToast(
            err instanceof Error ? err.message : 'Chưa thể cấp Hộ chiếu Di sản. Vui lòng thử lại.',
          );
        } finally {
          setIssuingPassport(false);
        }
        break;
      }

      case 'CONTINUE_WORLD_MAP': {
        const saved = await libraryApi
          .saveProgress({
            libraryIntroStarted: true,
            librarianMet: true,
            dialogueCompleted: true,
            rulesReviewed: true,
            libraryIntroCompleted: true,
            worldMapUnlocked: true,
            lastVisitedRoute: ROUTES.STUDENT_WORLD_MAP,
          })
          .catch(() => null);
        if (saved) setLibraryProgress(saved);
        passportState.setWorldMapUnlocked(true);
        setLibrarianOpen(false);
        navigate(`${ROUTES.STUDENT_WORLD_MAP}?from=passport`);
        break;
      }

      case 'OPEN_PASSPORT': {
        setLibrarianOpen(false);
        setPassportOverlayOpen(true);
        passportState.clearJustReceivedHighlight();
        break;
      }

      case 'REPLAY_GUIDE': {
        setLibrarianNodeId('passport_intro_02');
        break;
      }

      default:
        setLibrarianOpen(false);
    }
  };

  const handleRevealViewPassport = () => {
    setRevealOpen(false);
    setOpenPostPassportAfterOverlay(!libraryProgress.worldMapUnlocked);
    setPassportOverlayOpen(true);
    passportState.clearJustReceivedHighlight();
  };

  const handleRevealContinueJourney = async () => {
    setRevealOpen(false);
    const saved = await libraryApi
      .saveProgress({
        rulesReviewed: true,
        libraryIntroCompleted: true,
        worldMapUnlocked: true,
        lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
      })
      .catch(() => null);
    if (saved) setLibraryProgress(saved);
    passportState.setWorldMapUnlocked(true);
    setLibrarianNodeId('post_passport_04');
    setLibrarianOpen(true);
  };

  const handleClosePassportOverlay = async () => {
    setPassportOverlayOpen(false);
    if (openPostPassportAfterOverlay) {
      setOpenPostPassportAfterOverlay(false);
      const saved = await libraryApi
        .saveProgress({
          rulesReviewed: true,
          libraryIntroCompleted: true,
          worldMapUnlocked: true,
          lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
        })
        .catch(() => null);
      if (saved) setLibraryProgress(saved);
      passportState.setWorldMapUnlocked(true);
      setLibrarianNodeId('post_passport_04');
      setLibrarianOpen(true);
    }
  };

  // Preserved legacy 3D toggle fallback (§03 Protection Lock)
  if (useLegacy3D) {
    return (
      <div className="relative h-full w-full">
        <FptHueWorld3DScene initialZone={initialArea === 'library' ? 'library' : 'courtyard'} />
        <button
          type="button"
          onClick={() => setUseLegacy3D(false)}
          className="fixed top-4 right-4 z-50 inline-flex items-center gap-1.5 rounded-xl border border-[#d6b36b] bg-[#284e40] px-3 py-1.5 text-xs font-bold text-[#f8f1dd] shadow-lg hover:bg-[#346553] cursor-pointer"
        >
          <Map className="h-3.5 w-3.5 text-[#f0cb75]" aria-hidden="true" />
          <span>Quay lại Bản đồ 2.5D Isometric</span>
        </button>
      </div>
    );
  }

  const zoneMeta = getFloorZoneDisplayMeta(zone);
  const dauGuidance = getPhase066DauGuidance({
    zone,
    playerPos: playerPosSnapshot,
    hasPassport,
    worldMapUnlocked: libraryProgress.worldMapUnlocked,
  });
  const activeTeacherLine = teacherStep !== null ? TEACHER_DIALOGUE_LINES[teacherStep] : null;

  const holdKey = (code: string, pressed: boolean) => {
    if (pressed) simRef.current.keys.add(code);
    else simRef.current.keys.delete(code);
  };

  return (
    <div
      ref={containerRef}
      data-testid="school-isometric-map"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      onWheel={handleWheel}
      className="relative h-[calc(100vh-4rem)] min-h-[600px] w-full overflow-hidden select-none bg-[#ece6d5]"
      style={{ touchAction: 'none' }}
    >
      {/* Full-bleed High-DPI 2.5D Hand-Painted Isometric Canvas */}
      <canvas
        ref={canvasRef}
        aria-label="Bản đồ 2.5D Isometric FPT School Huế — Sảnh chính và Thư viện"
        className="block h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* ==================== TOP-LEFT COMPACT ZONE & QUEST CARD ==================== */}
      <div className="pointer-events-none fixed top-[4.6rem] left-4 z-20 flex max-w-xs flex-col gap-2">
        <div className="pointer-events-auto rounded-2xl border border-[#dec9a0] bg-[#fcf9f2]/96 px-3.5 py-2.5 shadow-md">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#d97706]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-[#224438]">{zoneMeta.title}</p>
              <p className="truncate text-[11px] font-medium text-[#6c5436]">{zoneMeta.subtitle}</p>
            </div>
          </div>
          <div className="mt-2 border-t border-[#e9dcc0] pt-1.5 text-[11px] leading-snug text-[#3d2d18]">
            <span className="font-bold text-[#b45309]">Mục tiêu: </span>
            {hydrating
              ? 'Đang đồng bộ hành trình...'
              : hasPassport
                ? 'Đã có Hộ chiếu Di sản — mở Bản đồ Việt Nam để khởi hành!'
                : zone === 'LIBRARY'
                  ? 'Gặp cô thủ thư tại quầy INFORMATION để nhận Hộ chiếu Di sản.'
                  : 'Bước qua cửa chính vào Sảnh, rẽ trái qua cửa kính vào Thư viện.'}
          </div>
        </div>
      </div>

      {/* ==================== TOP-RIGHT COMPACT ACTIONS ==================== */}
      <div className="fixed top-[4.6rem] right-4 z-20 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          data-testid="iso-overview-toggle-btn"
          onClick={() => applyOverviewMode(!overviewMode)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold shadow-sm transition cursor-pointer ${
            overviewMode
              ? 'border-[#d97706] bg-[#284e40] text-[#f8f1dd]'
              : 'border-[#dec9a0] bg-[#fcf9f2]/92 text-[#224438] hover:bg-[#f3e9d2]'
          }`}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{overviewMode ? 'Theo chân nhân vật' : 'Toàn cảnh sơ đồ'}</span>
        </button>

        {hasPassport && (
          <button
            type="button"
            data-testid="iso-open-passport-btn"
            onClick={() => setPassportOverlayOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5a237] bg-[#fcf9f2]/95 px-3 py-1.5 text-xs font-bold text-[#224438] shadow-sm hover:bg-[#f6ebd3] cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#d97706]" aria-hidden="true" />
            <span>Hộ chiếu</span>
          </button>
        )}

        {(hasPassport || libraryProgress.worldMapUnlocked) && (
          <button
            type="button"
            data-testid="iso-open-worldmap-btn"
            onClick={() => navigate(ROUTES.STUDENT_WORLD_MAP)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#284e40] px-3 py-1.5 text-xs font-bold text-[#f8f1dd] shadow-sm hover:bg-[#346553] cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-[#f0cb75]" aria-hidden="true" />
            <span>Bản đồ Việt Nam</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate(ROUTES.STUDENT_CHARACTER)}
          className="hidden items-center gap-1.5 rounded-xl border border-[#dec9a0] bg-[#fcf9f2]/92 px-3 py-1.5 text-xs font-bold text-[#3f311c] shadow-sm hover:bg-[#f3e9d2] sm:inline-flex cursor-pointer"
        >
          <Shirt className="h-3.5 w-3.5 text-[#b45309]" aria-hidden="true" />
          <span>Tủ đồ</span>
        </button>

        <button
          type="button"
          onClick={() => setUseLegacy3D(true)}
          title="Chuyển sang không gian 3D Three.js trước đó"
          className="hidden items-center gap-1 rounded-xl border border-[#dec9a0] bg-[#fcf9f2]/88 px-2.5 py-1.5 text-[11px] font-semibold text-[#5e4a2d] shadow-sm hover:bg-[#f3e9d2] md:inline-flex cursor-pointer"
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>3D cũ</span>
        </button>
      </div>

      {/* ==================== TOAST NOTIFICATION ==================== */}
      {toastText && (
        <div
          role="status"
          className="pointer-events-none fixed top-20 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-[#e5a237] bg-[#284e40]/95 px-4 py-2 text-xs font-semibold text-[#fbf7ee] shadow-lg"
        >
          {toastText}
        </div>
      )}

      {/* ==================== PROXIMITY INTERACTION PROMPT ==================== */}
      {nearby && !isModalOpen && (
        <div className="fixed bottom-24 left-1/2 z-20 -translate-x-1/2">
          <button
            type="button"
            data-testid="iso-interact-prompt-btn"
            onClick={() => handleInteractTargetRef.current(nearby.id)}
            className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#e5a237] bg-[#284e40] px-4 py-2 text-xs font-bold text-[#f8f1dd] shadow-xl transition hover:scale-[1.02] hover:bg-[#336452] cursor-pointer"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#f59e0b] text-[11px] font-black text-[#1d2e26]">
              E
            </span>
            <span>{nearby.actionPrompt}</span>
          </button>
        </div>
      )}

      {/* ==================== MOBILE TOUCH D-PAD ==================== */}
      {!isModalOpen && (
        <div className="fixed bottom-24 left-4 z-20 grid grid-cols-3 gap-1 sm:hidden">
          <div />
          <button
            type="button"
            aria-label="Đi lên"
            onPointerDown={() => holdKey('ArrowUp', true)}
            onPointerUp={() => holdKey('ArrowUp', false)}
            onPointerLeave={() => holdKey('ArrowUp', false)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dec9a0] bg-[#fcf9f2]/92 text-[#224438] shadow"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Đi sang trái"
            onPointerDown={() => holdKey('ArrowLeft', true)}
            onPointerUp={() => holdKey('ArrowLeft', false)}
            onPointerLeave={() => holdKey('ArrowLeft', false)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dec9a0] bg-[#fcf9f2]/92 text-[#224438] shadow"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Đi xuống"
            onPointerDown={() => holdKey('ArrowDown', true)}
            onPointerUp={() => holdKey('ArrowDown', false)}
            onPointerLeave={() => holdKey('ArrowDown', false)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dec9a0] bg-[#fcf9f2]/92 text-[#224438] shadow"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Đi sang phải"
            onPointerDown={() => holdKey('ArrowRight', true)}
            onPointerUp={() => holdKey('ArrowRight', false)}
            onPointerLeave={() => holdKey('ArrowRight', false)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dec9a0] bg-[#fcf9f2]/92 text-[#224438] shadow"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ==================== BOTTOM COLLAPSIBLE EXPLORATION DOCK ==================== */}
      <div className="fixed right-4 bottom-4 left-4 z-20 mx-auto flex max-w-4xl flex-col items-center">
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#dec9a0] bg-[#fcf9f2]/96 px-3 py-2 shadow-lg">
          <button
            type="button"
            onClick={() => setDockExpanded((v) => !v)}
            aria-label={dockExpanded ? 'Thu gọn thanh điều khiển' : 'Mở thanh điều khiển'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e3d2b0] bg-white text-[#4b3820] hover:bg-[#f4e8cd] cursor-pointer"
          >
            {dockExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>

          {dockExpanded && (
            <>
              <div className="flex items-center gap-1 border-r border-[#e4d5b6] pr-2">
                {QUICK_DESTINATIONS.map((dest) => (
                  <button
                    key={dest.id}
                    type="button"
                    data-testid={`iso-quickwalk-${dest.id}`}
                    onClick={() => walkToPoint(dest.point, dest.interactOnArrival)}
                    className="rounded-lg border border-[#e5d6b7] bg-white px-2.5 py-1 text-[11px] font-bold text-[#2b4c3f] hover:border-[#d97706] hover:bg-[#fdf3de] cursor-pointer"
                  >
                    {dest.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 border-r border-[#e4d5b6] pr-2">
                <button
                  type="button"
                  aria-label="Thu nhỏ bản đồ"
                  onClick={() => {
                    simRef.current.camera.targetZoom = Math.max(
                      0.7,
                      simRef.current.camera.targetZoom - 0.14,
                    );
                  }}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e5d6b7] bg-white text-[#3f311c] hover:bg-[#f4e8cd] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Phóng to bản đồ"
                  onClick={() => {
                    simRef.current.camera.targetZoom = Math.min(
                      1.55,
                      simRef.current.camera.targetZoom + 0.14,
                    );
                  }}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e5d6b7] bg-white text-[#3f311c] hover:bg-[#f4e8cd] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Đặt lại góc nhìn"
                  onClick={() => applyOverviewMode(false, false)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e5d6b7] bg-white text-[#3f311c] hover:bg-[#f4e8cd] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            data-testid="iso-dau-helper-btn"
            onClick={() => setDauHelpOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#f26f1d] px-3 py-1 text-xs font-bold text-white shadow-sm hover:bg-[#dc5d10] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Robot DẤU (H)</span>
          </button>

          <span className="hidden pl-1 text-[10px] font-medium text-[#755e3d] lg:inline">
            WASD / Nhấp sàn để đi · Kéo để lia · Cuộn để thu phóng
          </span>
        </div>
      </div>

      {/* ==================== ROBOT DẤU CONTEXTUAL GUIDE MODAL ==================== */}
      {dauHelpOpen && (
        <div
          role="dialog"
          aria-label="Gợi ý từ Robot DẤU"
          data-testid="dau-helper-modal"
          className="fixed right-4 bottom-20 z-40 w-[calc(100%-2rem)] max-w-md rounded-2xl border-2 border-[#f26f1d] bg-[#fcf9f2] p-4 text-[#241a0d] shadow-2xl"
        >
          <div className="flex items-start gap-3">
            <img
              src={dauRobotArt}
              alt={DAU_COMPANION_IDENTITY.name}
              className="h-14 w-14 shrink-0 rounded-xl border border-[#e7cfa3] object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-[#c2540d]">
                  {DAU_COMPANION_IDENTITY.name} · {dauGuidance.title}
                </p>
                <button
                  type="button"
                  onClick={() => setDauHelpOpen(false)}
                  aria-label="Đóng gợi ý DẤU"
                  className="rounded-lg p-1 text-[#6e5534] hover:bg-[#efe4ca] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs leading-relaxed font-medium text-[#2c2011]">
                {dauGuidance.message}
              </p>
              <p className="mt-2 text-[11px] font-bold text-[#284e40]">
                Gợi ý: {dauGuidance.actionHint}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap justify-end gap-2">
            {zone !== 'LIBRARY' && (
              <button
                type="button"
                onClick={() => {
                  setDauHelpOpen(false);
                  walkToPoint({ x: 32.5, y: 70 });
                }}
                className="rounded-xl bg-[#284e40] px-3 py-1.5 text-xs font-bold text-[#f8f1dd] hover:bg-[#346553] cursor-pointer"
              >
                Dẫn đường vào Thư viện
              </button>
            )}
            {zone === 'LIBRARY' && !hasPassport && (
              <button
                type="button"
                onClick={() => {
                  setDauHelpOpen(false);
                  walkToPoint({ x: 26.2, y: 76.5 }, 'librarian');
                }}
                className="rounded-xl bg-[#284e40] px-3 py-1.5 text-xs font-bold text-[#f8f1dd] hover:bg-[#346553] cursor-pointer"
              >
                Đến quầy cô Thủ thư
              </button>
            )}
            {hasPassport && (
              <button
                type="button"
                onClick={() => {
                  setDauHelpOpen(false);
                  navigate(ROUTES.STUDENT_WORLD_MAP);
                }}
                className="rounded-xl bg-[#284e40] px-3 py-1.5 text-xs font-bold text-[#f8f1dd] hover:bg-[#346553] cursor-pointer"
              >
                Mở Bản đồ Việt Nam
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== TEACHER DIALOGUE ==================== */}
      {activeTeacherLine && (
        <div
          role="dialog"
          aria-label="Hội thoại với cô giáo hướng dẫn"
          data-testid="teacher-dialogue-box"
          className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-2xl rounded-2xl border-2 border-[#e5a237] bg-[#fbf7ee] p-4 text-[#241a0d] shadow-2xl sm:p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-extrabold text-[#284e40]">{activeTeacherLine.speaker}</p>
              <p className="text-[11px] font-semibold text-[#714b32]">Cổng chính FPT School Huế</p>
            </div>
            <span className="rounded-lg bg-[#ecdfc2] px-2 py-0.5 text-[11px] font-bold text-[#6c5229]">
              {(teacherStep ?? 0) + 1}/{TEACHER_DIALOGUE_LINES.length}
            </span>
          </div>

          <p className="mt-2.5 text-sm leading-relaxed font-medium text-[#2c2011]">
            {activeTeacherLine.text}
          </p>

          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setTeacherStep(null)}
              className="rounded-xl border border-[#dfd0b1] bg-white px-3 py-1.5 text-xs font-bold text-[#5d4728] hover:bg-[#f2e7cc] cursor-pointer"
            >
              Để sau
            </button>
            <button
              type="button"
              data-testid="teacher-dialogue-next-btn"
              onClick={() => void handleAdvanceTeacher()}
              className="rounded-xl bg-[#284e40] px-4 py-2 text-xs font-bold text-[#f8f1dd] hover:bg-[#346553] cursor-pointer"
            >
              {activeTeacherLine.primaryLabel}
            </button>
          </div>
        </div>
      )}

      {/* ==================== LIBRARIAN DIALOGUE ==================== */}
      {librarianOpen && (
        <LibraryDialogue
          open={librarianOpen}
          nodeId={librarianNodeId}
          reducedMotion={reducedMotion}
          busy={issuingPassport}
          onSelectChoice={(choice) => void handleLibrarianChoice(choice)}
          onClose={() => setLibrarianOpen(false)}
        />
      )}

      {/* ==================== LANDMARK INSPECTION MODAL ==================== */}
      {activeLandmark && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1c16]/45 p-4"
          onClick={() => setActiveLandmark(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border-2 border-[#e5a237] bg-[#fbf7ee] p-5 text-[#241a0d] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[11px] font-bold tracking-wider text-[#714b32] uppercase">
              {activeLandmark.subtitle}
            </p>
            <h2
              className="mt-1 text-lg font-bold text-[#284e40]"
              style={{ fontFamily: "'Lora', Georgia, serif" }}
            >
              {activeLandmark.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#382916]">{activeLandmark.body}</p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveLandmark(null)}
                className="rounded-xl border border-[#dfd0b1] bg-white px-3.5 py-2 text-xs font-bold text-[#5d4728] hover:bg-[#f2e7cc] cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PASSPORT REVEAL & VIEWER ==================== */}
      {revealOpen && (
        <PassportReveal
          open={revealOpen}
          character={characterConfig}
          explorerDisplayName={characterConfig.displayName || 'Nhà khám phá trẻ'}
          explorerCode={passportState.explorerCode}
          issuedAt={passportState.issuedAt}
          reducedMotion={reducedMotion}
          onViewPassport={handleRevealViewPassport}
          onContinueJourney={() => void handleRevealContinueJourney()}
        />
      )}

      {passportOverlayOpen && (
        <PassportViewer
          mode="overlay"
          character={characterConfig}
          explorerDisplayName={characterConfig.displayName || 'Nhà khám phá trẻ'}
          explorerCode={passportState.explorerCode}
          issuedAt={passportState.issuedAt}
          regions={passportState.regions}
          stampSlots={passportState.stampSlots}
          summary={passportState.summary}
          worldMapUnlocked={passportState.worldMapUnlocked}
          reducedMotion={reducedMotion}
          onClose={() => void handleClosePassportOverlay()}
          onGoToWorldMap={() => {
            setPassportOverlayOpen(false);
            navigate(`${ROUTES.STUDENT_WORLD_MAP}?from=passport`);
          }}
        />
      )}
    </div>
  );
}
