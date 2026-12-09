import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Compass,
  MapPin,
  Shirt,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import dauRobotArt from '../../../assets/images/dau_companion_robot_1796363517223.jpg';
import fptLibrarySceneArt from '../../../assets/images/fpt_library_2d_scene_v10_1796748591130.jpg';
import { ROUTES } from '../../../constants/routes';
import { PassportStatus } from '../../../domain/types/enums';
import {
  Illustrated2DStage,
  type StageHotspotConfig,
  type StageNpcConfig,
} from '../../../heritage/core/scenes/Illustrated2DStage';
import {
  V10_SCENE_SPATIAL_CONFIGS,
  type Point2D,
} from '../../../heritage/core/scenes/WorldScaleSystem';
import { useCharacterStore } from '../../../stores/characterStore';
import { usePassportStore } from '../../../stores/passportStore';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import { createDefaultCharacterDraft } from '../../character/config/characterCatalog';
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
import { DEFAULT_SCHOOL_PROGRESS, type SchoolProgressModel } from '../config/schoolSceneConfig';
import { schoolService } from '../services/school.service';
import {
  findFloorPlanPath,
  getFloorZoneDisplayMeta,
  type FloorZoneId,
  type IsoInteractionTargetId,
  type NearbyFloorInteraction,
} from './FloorPlanNavigation';
import type { FloorPoint } from './IsometricProjection';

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
    body: 'Khu vực tiểu cảnh hoa rực rỡ kỷ niệm Ngày Nhà giáo Việt Nam 20/11 nằm trang trọng tại Sảnh chính. Đây là điểm check-in văn hóa học đường của FPT School Huế — để vào Thư viện, em hãy rẽ sang phía bên trái sảnh và bước qua cửa kính tự động nhé!',
  },
  fstar_corner: {
    title: 'F-STAR CORNER · Góc Vinh Danh Học Sinh',
    subtitle: 'Khu vực phía trên bên trái (Ngoài vách kính Thư viện)',
    body: 'Không gian trưng bày những ngôi sao F-Star xuất sắc cùng chứng nhận Oxford Quality của FPT School Huế. Khu vực này nằm bên ngoài vách kính phía trên Thư viện và kết nối trực tiếp với Sảnh chính.',
  },
  lobby_piano: {
    title: 'Góc Âm nhạc Piano & Bàn Cờ Vua Sảnh chính',
    subtitle: 'Không gian sinh hoạt mở FPT School Huế',
    body: 'Đàn piano và bàn cờ vua khổ lớn tại Sảnh chính là nơi học sinh thư giãn, giao lưu nghệ thuật và rèn luyện tư duy sau mỗi giờ học.',
  },
  bookshelf_1: {
    title: 'Tủ sách số 1 · Lịch sử & Địa lí Việt Nam',
    subtitle: 'Thư viện FPT School Huế',
    body: 'Tập hợp tư liệu lịch sử dựng nước, bản đồ di sản và tri thức địa lí Việt Nam giúp nhà thám hiểm nhỏ chuẩn bị kiến thức cho hành trình khám phá.',
  },
  bookshelf_2: {
    title: 'Tủ sách số 2 · Di sản Văn hóa Cố đô Huế',
    subtitle: 'Thư viện FPT School Huế',
    body: 'Chuyên đề về Quần thể Di tích Cố đô Huế, Kinh thành, Nhã nhạc cung đình và kiến trúc lăng tẩm triều Nguyễn.',
  },
  bookshelf_3: {
    title: 'Tủ sách số 3 · Kiến thức Khám phá & Bảo tồn',
    subtitle: 'Thư viện FPT School Huế',
    body: 'Các đầu sách kỹ năng ghi chép thực địa, bảo tồn di sản văn hóa và phương pháp học tập trải nghiệm.',
  },
  bookshelf_4: {
    title: 'Tủ sách số 4 · Khoa học & Sáng tạo Học đường',
    subtitle: 'Thư viện FPT School Huế',
    body: 'Kho tàng sách khoa học, công nghệ sáng tạo và lịch sử thế giới nằm ngay bên cạnh dãy bàn đọc sách đón nắng.',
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
    text: 'Em hãy đi sang phía bên trái sảnh, bước qua cửa kính tự động vào Thư viện. Cô thủ thư đang chờ em tại quầy INFORMATION gần cửa vào nhé!',
    primaryLabel: 'Em đi vào Thư viện ngay!',
  },
];

function inferZoneFromStagePos(pos: Point2D): FloorZoneId {
  if (pos.x <= 53 && pos.y >= 49) return 'LIBRARY';
  if (pos.x <= 53 && pos.y < 49) return 'FSTAR_CORNER';
  if (pos.x > 66 && pos.y > 83) return 'MAIN_ENTRANCE';
  return 'MAIN_LOBBY';
}

function getPhase066DauGuidance(params: {
  zone: FloorZoneId;
  playerPos: Point2D;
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
      title: 'Bước vào Sảnh chính FPT School Huế',
      message:
        'Chúng ta đã đến FPT School Huế rồi! Hãy đi qua Sảnh lớn và rẽ trái vào Thư viện nhé.',
      actionHint: 'Nhấp sàn bên trái hoặc dùng phím A / ← hướng về Cửa kính Thư viện',
    };
  }

  if (zone === 'MAIN_LOBBY') {
    return {
      title: 'Thư viện ở ngay bên trái Sảnh!',
      message:
        'Bạn có thấy không gian Thư viện qua vách kính bên trái không? Hãy bước qua cửa kính để gặp cô thủ thư nhé!',
      actionHint: 'Đi qua lối cửa kính sang Thư viện bên trái',
    };
  }

  if (zone === 'FSTAR_CORNER') {
    return {
      title: 'Khu vực F-STAR CORNER',
      message:
        'Đây là góc vinh danh F-STAR CORNER nằm bên ngoài vách kính phía trên Thư viện. Để vào Thư viện, hãy quay lại Sảnh chính rồi bước qua cửa kính nhé!',
      actionHint: 'Đi về Sảnh chính → Cửa kính Thư viện',
    };
  }

  const distToLibrarian = Math.hypot(playerPos.x - 42, playerPos.y - 80);
  if (distToLibrarian < 16) {
    return {
      title: 'Quầy INFORMATION · Cô Thủ Thư',
      message:
        'Đây là nơi bạn sẽ nhận hộ chiếu di sản và chính thức bắt đầu hành trình khám phá.',
      actionHint: 'Nhấn [E] hoặc chạm vào Cô thủ thư tại quầy INFORMATION',
    };
  }

  return {
    title: 'Khám phá Thư viện FPT School Huế',
    message:
      'Bạn có thể khám phá các kệ sách và khu vực đọc sách. Cô thủ thư đang chờ bạn ở quầy thông tin gần cửa vào.',
    actionHint: 'Tiến tới quầy INFORMATION ở góc dưới bên phải Thư viện',
  };
}

// Natural walking & click-to-walk navigation (no shortcut teleport buttons)

/**
 * V10.0 Reconstructed Hand-Painted 2D FPT School Huế Main Lobby & Library
 * (`/student/school` & `/student/library`).
 * Uses `fpt_library_2d_scene_v10` + `Illustrated2DStage` + `WorldScaleSystem` walkable/collision polygons
 * + unified THCS `ChibiSprite2D` student + 2D Librarian & Male/Female Teachers.
 */
export function SchoolIsometricMap({ initialArea }: SchoolIsometricMapProps) {
  const navigate = useNavigate();
  const charState = useCharacterStore();
  const passportState = usePassportStore();
  const sessionDisplayName = useSessionStore((s) => s.displayName ?? '');
  const reducedMotion = useUIStore((s) => s.reducedMotion);

  // Persistent Progress State
  const [schoolProgress, setSchoolProgress] = useState<SchoolProgressModel>(DEFAULT_SCHOOL_PROGRESS);
  const [libraryProgress, setLibraryProgress] = useState<LibraryProgressModel>(DEFAULT_LIBRARY_PROGRESS);
  const [hydrating, setHydrating] = useState(true);

  const initialSpawn: Point2D =
    initialArea === 'library'
      ? { x: 38, y: 60 }
      : { ...V10_SCENE_SPATIAL_CONFIGS.fptLibrary.spawnPoint };

  const [zone, setZone] = useState<FloorZoneId>(inferZoneFromStagePos(initialSpawn));
  const [playerPosSnapshot, setPlayerPosSnapshot] = useState<Point2D>(initialSpawn);
  const playerPosRef = useRef<Point2D>(initialSpawn);
  const [nearby, setNearby] = useState<NearbyFloorInteraction | null>(null);
  const [dauHelpOpen, setDauHelpOpen] = useState(false);
  const [externalWalkReq, setExternalWalkReq] = useState<{
    target: Point2D;
    seq: number;
    onArrived?: () => void;
  } | null>(null);

  // Teacher, Librarian, Landmark, Passport States
  const [teacherStep, setTeacherStep] = useState<TeacherStep | null>(null);
  const [librarianOpen, setLibrarianOpen] = useState(false);
  const [librarianNodeId, setLibrarianNodeId] = useState<LibraryDialogueNodeId>('welcome_01');
  const [issuingPassport, setIssuingPassport] = useState(false);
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

  const hasPassport =
    passportState.passportStatus === PassportStatus.ISSUED || libraryProgress.passportReceived;

  const isModalOpen =
    dauHelpOpen ||
    teacherStep !== null ||
    librarianOpen ||
    revealOpen ||
    passportOverlayOpen ||
    activeLandmark !== null;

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

  const handleInteractTarget = useCallback(
    (id: IsoInteractionTargetId) => {
      if (id === 'teacher') {
        handleOpenTeacher();
        return;
      }
      if (id === 'librarian') {
        handleOpenLibrarian();
        return;
      }
      setActiveLandmark(ISO_LANDMARK_CARDS[id]);
    },
    [handleOpenLibrarian, handleOpenTeacher],
  );

  // Sync player zone & nearest prompt as student moves through the 2D school/library
  const handleStagePlayerMove = useCallback(
    (pos: Point2D) => {
      playerPosRef.current = pos;
      setPlayerPosSnapshot(pos);
      const nextZone = inferZoneFromStagePos(pos);
      if (nextZone !== zone) {
        setZone(nextZone);
        if (nextZone === 'LIBRARY' && !libraryProgress.libraryIntroStarted) {
          void libraryApi
            .saveProgress({ libraryIntroStarted: true, lastVisitedRoute: ROUTES.STUDENT_LIBRARY })
            .then((saved) => setLibraryProgress(saved))
            .catch(() => {});
        }
      }

      const dLibrarian = Math.hypot(pos.x - 40, pos.y - 80);
      const dTeacher = Math.hypot(pos.x - 76, pos.y - 74);
      if (dLibrarian < 16) {
        setNearby({
          id: 'librarian',
          label: 'Cô thủ thư',
          actionPrompt: 'Trò chuyện với Cô thủ thư (Quầy INFORMATION)',
          distance: dLibrarian,
        });
      } else if (dTeacher < 16) {
        setNearby({
          id: 'teacher',
          label: 'Cô giáo hướng dẫn',
          actionPrompt: 'Trò chuyện với Cô giáo hướng dẫn',
          distance: dTeacher,
        });
      } else {
        setNearby(null);
      }
    },
    [libraryProgress.libraryIntroStarted, zone],
  );

  // Keyboard shortcuts (E / H / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Escape') {
        setDauHelpOpen(false);
        setActiveLandmark(null);
        setTeacherStep(null);
        setLibrarianOpen(false);
        return;
      }
      if (e.code === 'KeyH') {
        e.preventDefault();
        setDauHelpOpen((prev) => !prev);
        return;
      }
      if (e.code === 'KeyE' && !isModalOpen && nearby) {
        e.preventDefault();
        handleInteractTarget(nearby.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleInteractTarget, isModalOpen, nearby]);

  // QA Bridge (`window.__FPT_ISO_WORLD__`) kept compatible
  useEffect(() => {
    const bridge = {
      getSnapshot: () => ({
        renderTech: 'V10_HAND_PAINTED_2D_ILLUSTRATED_STAGE',
        playerPos: {
          x: Number(playerPosRef.current.x.toFixed(2)),
          y: Number(playerPosRef.current.y.toFixed(2)),
        },
        zone,
        nearby,
        passportIssued: hasPassport,
      }),
      walkToPoint: (x: number, y: number) =>
        setExternalWalkReq({ target: { x, y }, seq: Date.now() }),
      computePath: (toX: number, toY: number) =>
        findFloorPlanPath(playerPosRef.current as FloorPoint, { x: toX, y: toY }),
      interactTarget: (id: IsoInteractionTargetId) => handleInteractTarget(id),
    };
    (window as unknown as Record<string, unknown>).__FPT_ISO_WORLD__ = bridge;
    return () => {
      delete (window as unknown as Record<string, unknown>).__FPT_ISO_WORLD__;
    };
  }, [handleInteractTarget, hasPassport, nearby, zone]);

  // Unified 2D NPCs (Librarian + Female Teacher + Male Teacher matching THCS 2D style)
  const schoolNpcs = useMemo<StageNpcConfig[]>(
    () => [
      {
        id: 'fpt-librarian-npc',
        name: 'Cô thủ thư',
        role: 'Quầy INFORMATION · Thư viện FPT School Huế',
        archetype: 'librarian',
        pos: { x: 43, y: 80 },
        interactStandPos: { x: 38, y: 84 },
        direction: 'left',
        pose: librarianOpen ? 'talk' : 'wave',
        isAdult: true,
        highlight: !hasPassport,
        testId: 'fpt-librarian-npc',
        onInteract: handleOpenLibrarian,
      },
      {
        id: 'fpt-teacher-female-npc',
        name: 'Cô giáo hướng dẫn',
        role: 'Sảnh chính FPT School Huế',
        archetype: 'teacher_female',
        pos: { x: 80, y: 74 },
        interactStandPos: { x: 74, y: 78 },
        direction: 'left',
        pose: teacherStep !== null ? 'talk' : 'idle',
        isAdult: true,
        highlight: !schoolProgress.schoolIntroCompleted,
        testId: 'fpt-teacher-female-npc',
        onInteract: handleOpenTeacher,
      },
      {
        id: 'fpt-teacher-male-npc',
        name: 'Thầy giáo Đồng hành',
        role: 'Cố vấn Hành trình Di sản',
        archetype: 'teacher_male',
        pos: { x: 69, y: 54 },
        interactStandPos: { x: 64, y: 58 },
        direction: 'front',
        pose: 'idle',
        isAdult: true,
        testId: 'fpt-teacher-male-npc',
        onInteract: handleOpenTeacher,
      },
    ],
    [
      handleOpenLibrarian,
      handleOpenTeacher,
      hasPassport,
      librarianOpen,
      schoolProgress.schoolIntroCompleted,
      teacherStep,
    ],
  );

  // Clean interactive school/library landmarks
  const schoolHotspots = useMemo<StageHotspotConfig[]>(
    () => [
      {
        id: 'bookshelf_2',
        label: 'Kệ sách Cố đô Huế',
        pos: { x: 18, y: 49 },
        interactStandPos: { x: 18, y: 54 },
        icon: <BookOpen className="h-5 w-5 text-[#28584C]" />,
        onInteract: () => setActiveLandmark(ISO_LANDMARK_CARDS.bookshelf_2),
      },
      {
        id: 'fstar_corner',
        label: 'F-STAR CORNER',
        pos: { x: 43, y: 31 },
        interactStandPos: { x: 58, y: 52 },
        icon: <Star className="h-5 w-5 text-[#D97706]" />,
        onInteract: () => setActiveLandmark(ISO_LANDMARK_CARDS.fstar_corner),
      },
      {
        id: 'nov20_stage',
        label: 'Tiểu cảnh 20/11',
        pos: { x: 81, y: 45 },
        interactStandPos: { x: 78, y: 55 },
        icon: <Sparkles className="h-5 w-5 text-[#C2410C]" />,
        onInteract: () => setActiveLandmark(ISO_LANDMARK_CARDS.nov20_stage),
      },
    ],
    [],
  );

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
    flashToast('Hãy đi sang trái qua cửa kính vào Thư viện gặp Cô thủ thư tại quầy INFORMATION nhé!');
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
          setLibrarianOpen(false);

          if (bundle.alreadyIssued && libraryProgress.libraryIntroCompleted) {
            setPassportOverlayOpen(true);
            flashToast('Em đã sở hữu Hộ chiếu Di sản này rồi!');
          } else {
            setRevealOpen(true);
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

  const zoneMeta = getFloorZoneDisplayMeta(zone);
  const dauGuidance = getPhase066DauGuidance({
    zone,
    playerPos: playerPosSnapshot,
    hasPassport,
    worldMapUnlocked: libraryProgress.worldMapUnlocked,
  });
  const activeTeacherLine = teacherStep !== null ? TEACHER_DIALOGUE_LINES[teacherStep] : null;

  return (
    <div
      data-testid="school-isometric-map"
      className="relative h-[calc(100vh-4rem)] min-h-[600px] w-full overflow-hidden select-none bg-[#ece6d5]"
    >
      {/* Full-Bleed Hand-Painted 2D FPT School Huế Lobby & Library Stage */}
      <Illustrated2DStage
        testId="fpt-library-2d-stage"
        backdropSrc={fptLibrarySceneArt}
        backdropAlt="Không gian 2D Sảnh chính và Thư viện FPT School Huế"
        spatial={V10_SCENE_SPATIAL_CONFIGS.fptLibrary}
        playerConfig={characterConfig}
        initialPos={initialSpawn}
        externalWalkRequest={externalWalkReq}
        npcs={schoolNpcs}
        hotspots={schoolHotspots}
        disabled={isModalOpen}
        reducedMotion={reducedMotion}
        playerPoseOverride={librarianOpen || teacherStep !== null ? 'talk' : null}
        onPlayerMove={handleStagePlayerMove}
      />

      {/* ==================== TOP-LEFT COMPACT ZONE & QUEST CARD ==================== */}
      <div className="pointer-events-none fixed top-[4.6rem] left-4 z-25 flex max-w-xs flex-col gap-2">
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
                  : 'Đi sang trái qua cửa kính vào Thư viện gặp cô thủ thư.'}
          </div>
        </div>
      </div>

      {/* ==================== TOP-RIGHT COMPACT ACTIONS ==================== */}
      <div className="fixed top-[4.6rem] right-4 z-25 flex flex-wrap items-center justify-end gap-2">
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f4f3c] px-3 py-1.5 text-xs font-bold text-[#fff8e6] shadow-sm hover:bg-[#2a6750] cursor-pointer"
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
      </div>

      {/* ==================== TOAST NOTIFICATION ==================== */}
      {toastText && (
        <div
          role="status"
          className="pointer-events-none fixed top-20 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-[#e5a237] bg-[#1f4f3c]/95 px-4 py-2 text-xs font-semibold text-[#fbf7ee] shadow-lg"
        >
          {toastText}
        </div>
      )}

      {/* ==================== PROXIMITY INTERACTION PROMPT ==================== */}
      {nearby && !isModalOpen && (
        <div className="fixed bottom-20 left-1/2 z-25 -translate-x-1/2">
          <button
            type="button"
            data-testid="iso-interact-prompt-btn"
            onClick={() => handleInteractTarget(nearby.id)}
            className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#e5a237] bg-[#1f4f3c] px-4 py-2 text-xs font-bold text-[#fff8e6] shadow-xl transition hover:scale-[1.02] hover:bg-[#2a6750] cursor-pointer"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#f59e0b] text-[11px] font-black text-[#1d2e26]">
              E
            </span>
            <span>{nearby.actionPrompt}</span>
          </button>
        </div>
      )}

      {/* ==================== BOTTOM COMPACT HELPER BAR ==================== */}
      <div className="fixed right-4 bottom-4 left-4 z-25 mx-auto flex max-w-3xl justify-center">
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#dec9a0] bg-[#fcf9f2]/96 px-3.5 py-2 shadow-lg">
          <button
            type="button"
            data-testid="iso-dau-helper-btn"
            onClick={() => setDauHelpOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#f26f1d] px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#dc5d10] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Robot DẤU (H)</span>
          </button>
          <span className="text-xs font-medium text-[#5c482e]">
            WASD / Mũi tên hoặc chạm sàn để di chuyển · Chạm Cô thủ thư tại quầy INFORMATION để nhận Hộ chiếu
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
              referrerPolicy="no-referrer"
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
              <p className="mt-2 text-[11px] font-bold text-[#1f4f3c]">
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
                  setExternalWalkReq({ target: { x: 42, y: 58 }, seq: Date.now() });
                }}
                className="rounded-xl bg-[#1f4f3c] px-3 py-1.5 text-xs font-bold text-[#fff8e6] hover:bg-[#2a6750] cursor-pointer"
              >
                Dẫn đường vào Thư viện
              </button>
            )}
            {zone === 'LIBRARY' && !hasPassport && (
              <button
                type="button"
                onClick={() => {
                  setDauHelpOpen(false);
                  setExternalWalkReq({
                    target: { x: 38, y: 84 },
                    seq: Date.now(),
                    onArrived: handleOpenLibrarian,
                  });
                }}
                className="rounded-xl bg-[#1f4f3c] px-3 py-1.5 text-xs font-bold text-[#fff8e6] hover:bg-[#2a6750] cursor-pointer"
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
                className="rounded-xl bg-[#1f4f3c] px-3 py-1.5 text-xs font-bold text-[#fff8e6] hover:bg-[#2a6750] cursor-pointer"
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
              <p className="text-sm font-extrabold text-[#1f4f3c]">{activeTeacherLine.speaker}</p>
              <p className="text-[11px] font-semibold text-[#714b32]">Sảnh chính FPT School Huế</p>
            </div>
            <span className="rounded-lg bg-[#ecdfc2] px-2 py-0.5 text-[11px] font-bold text-[#6c5229]">
              {(teacherStep ?? 0) + 1}/{TEACHER_DIALOGUE_LINES.length}
            </span>
          </div>

          <p className="mt-2.5 text-base leading-relaxed font-medium text-[#2c2011]">
            {activeTeacherLine.text}
          </p>

          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setTeacherStep(null)}
              className="rounded-xl border border-[#dfd0b1] bg-white px-3.5 py-2 text-xs font-bold text-[#5d4728] hover:bg-[#f2e7cc] cursor-pointer"
            >
              Để sau
            </button>
            <button
              type="button"
              data-testid="teacher-dialogue-next-btn"
              onClick={() => void handleAdvanceTeacher()}
              className="rounded-xl bg-[#1f4f3c] px-4 py-2 text-xs font-bold text-[#fff8e6] hover:bg-[#2a6750] cursor-pointer"
            >
              {activeTeacherLine.primaryLabel || 'Tiếp tục'}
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
              className="mt-1 text-lg font-bold text-[#1f4f3c]"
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
