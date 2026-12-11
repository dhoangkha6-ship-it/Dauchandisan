import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bus,
  Compass,
  MapPin,
  Shirt,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import dauRobotArt from '../../../assets/images/dau_companion_robot_1796363517223.jpg';
import { ROUTES } from '../../../constants/routes';
import { PassportStatus } from '../../../domain/types/enums';
import { useCharacterStore } from '../../../stores/characterStore';
import { usePassportStore } from '../../../stores/passportStore';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import { useWalletStore } from '../../../stores/walletStore';
import {
  progressManager,
  transportManager,
  travelRouteManager,
  WORLD_SCENE_CATALOG,
  type ActiveTransportSession,
  type Direction8,
  type SceneInteractable,
  type TransportOptionSpec,
  type TravelRouteSpec,
  type Vec2,
  type WorldSceneId,
} from '../../../world';
import { WalletHudAndModal } from '../../economy/WalletHudAndModal';
import { OverlayRoot } from '../../../components/game/OverlayRoot';
import { HueStreetTransitScene } from '../../../world/components/HueStreetTransitScene';
import { IsometricWorldViewport } from '../../../world/components/IsometricWorldViewport';
import {
  FirstPersonViewStage2D,
  type FirstPersonHotspot2D,
} from '../../../world/components/FirstPersonViewStage2D';
import {
  V21_FPT_SCHOOL_VIEWPOINTS,
  V21_SCHOOL_FLOORPLAN_URL,
} from '../../../world/v21AssetPipeline';
import { TransportSelectorModal } from '../../../world/components/TransportSelectorModal';
import { resolveNpcProfile } from '../../../world/NPCRegistry';
import { resolveSceneMode } from '../../../world/SceneMode';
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
  type IsoInteractionTargetId,
} from './FloorPlanNavigation';
import type { FloorPoint } from './IsometricProjection';

export interface SchoolIsometricMapProps {
  initialArea: 'entrance' | 'library';
}

interface LandmarkModalContent {
  title: string;
  subtitle: string;
  body: string;
  photoUrl?: string;
}

type TeacherStep = 0 | 1 | 2;

const TEACHER_DIALOGUE_LINES: ReadonlyArray<{
  speaker: string;
  text: string;
  primaryLabel: string;
}> = [
  {
    speaker: 'Cô giáo hướng dẫn',
    text: 'Chào mừng em đến với FPT School Huế! Hành trình Dấu Chân Di Sản bắt đầu ngay từ không gian trường học thân quen này.',
    primaryLabel: 'Dạ, em đã sẵn sàng!',
  },
  {
    speaker: 'Cô giáo hướng dẫn',
    text: 'Trước khi ra cổng trường đón xe đi khám phá Đại Nội Huế và 8 trạm di sản, em hãy ghé Thư viện Gamma 1.01 bên trái sảnh gặp Cô Thủ thư để nhận Hộ chiếu Di sản nhé.',
    primaryLabel: 'Sau khi có Hộ chiếu thì sao ạ?',
  },
  {
    speaker: 'Cô giáo hướng dẫn',
    text: 'Khi đã có Hộ chiếu Di sản, em hãy bước ra cửa chính xuống Khuôn viên & Cổng trường, chọn điểm đến trên Bản đồ Huế và ra Điểm đón xe FPT để lên xe khởi hành!',
    primaryLabel: 'Em đã rõ, cảm ơn cô!',
  },
];

const GUARD_DIALOGUE = {
  speaker: 'Chú Bảo vệ Cổng FPT School Huế',
  subtitle: 'Khu vực Cổng chính & Điểm đón / trả khách',
  text: 'Chào em! Điểm đón xe đưa đón học sinh FPT, xe buýt Huế và taxi nằm ngay sát vỉa hè trước cổng trường. Em hãy mở Bản đồ Huế hoặc chạm vào biển Điểm đón xe FPT để chọn phương tiện an toàn đi tham quan Đại Nội Huế nhé!',
};

function resolveInitialSchoolScene(
  initialArea: 'entrance' | 'library',
  search: string,
  stateSession: ActiveTransportSession | null,
  savedScene: WorldSceneId,
): { sceneId: WorldSceneId; spawnId?: string } {
  const params = new URLSearchParams(search);
  const queryScene = params.get('scene');

  if (stateSession) {
    return { sceneId: 'fpt_campus', spawnId: 'from_lobby_exit' };
  }
  if (queryScene === 'fpt_campus' || queryScene === 'fpt_lobby' || queryScene === 'fpt_library') {
    return { sceneId: queryScene };
  }
  if (initialArea === 'library') {
    return { sceneId: 'fpt_library' };
  }
  if (savedScene === 'fpt_library' || savedScene === 'fpt_lobby' || savedScene === 'fpt_campus') {
    return { sceneId: savedScene };
  }
  return { sceneId: 'fpt_lobby' };
}

/**
 * Interactive 2D Hand-Painted Orthographic RPG World for FPT School Huế:
 * Connects Scene 03 (`fpt_library` Gamma 1.01) ↔ Scene 02 (`fpt_lobby` Tầng 1) ↔ Scene 01 (`fpt_campus` & Điểm đón xe)
 * + Full 15-step Pickup → Boarding → Hue Street Transit (Steps 2–10) to all 8 Hue Heritage Stations.
 */
export function SchoolIsometricMap({ initialArea }: SchoolIsometricMapProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const charState = useCharacterStore();
  const passportState = usePassportStore();
  const accessToken = useSessionStore((s) => s.accessToken);
  const userId = useSessionStore((s) => s.userId) || 'student-local';
  const sessionDisplayName = useSessionStore((s) => s.displayName ?? '');
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const wallet = useWalletStore((s) => s.wallet);
  const transportCosts = useWalletStore((s) => s.transportCosts);
  const walletModalOpen = useWalletStore((s) => s.walletModalOpen);
  const shopModalOpen = useWalletStore((s) => s.shopModalOpen);
  const sideQuestModalOpen = useWalletStore((s) => s.sideQuestModalOpen);
  const setShopModalOpen = useWalletStore((s) => s.setShopModalOpen);
  const setSideQuestModalOpen = useWalletStore((s) => s.setSideQuestModalOpen);
  const refreshWallet = useWalletStore((s) => s.refreshWallet);
  const purchaseTransportTicket = useWalletStore((s) => s.purchaseTransportTicket);
  const refundTransportTicket = useWalletStore((s) => s.refundTransportTicket);
  const currentCoins = wallet?.heritageCoins ?? 200;

  const navState = (location.state ?? null) as {
    startTransportSession?: ActiveTransportSession;
  } | null;

  const savedWorld = useMemo(() => progressManager.load(userId), [userId]);

  const incomingTransport = useMemo<ActiveTransportSession | null>(() => {
    if (navState?.startTransportSession) return navState.startTransportSession;
    const persisted = savedWorld.activeTransport;
    if (
      persisted &&
      persisted.phase !== 'IDLE' &&
      persisted.phase !== 'STEP_11_ARRIVE_DROPOFF' &&
      persisted.phase !== 'STEP_12_DROPOFF_DOOR_OPEN' &&
      persisted.phase !== 'STEP_13_ALIGHTING' &&
      persisted.phase !== 'STEP_14_RESTORE_CONTROL' &&
      persisted.phase !== 'STEP_15_WALK_TO_ENTRANCE'
    ) {
      return persisted;
    }
    return null;
  }, [navState?.startTransportSession, savedWorld.activeTransport]);

  const initialResolution = useMemo(
    () =>
      resolveInitialSchoolScene(
        initialArea,
        location.search,
        incomingTransport,
        savedWorld.currentSceneId,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [currentSceneId, setCurrentSceneId] = useState<WorldSceneId>(initialResolution.sceneId);
  const [spawnId, setSpawnId] = useState<string | undefined>(initialResolution.spawnId);
  const [restoredPos, setRestoredPos] = useState<Vec2 | null>(() =>
    !incomingTransport && savedWorld.currentSceneId === initialResolution.sceneId
      ? savedWorld.playerPosition
      : null,
  );
  const [restoredFacing, setRestoredFacing] = useState<Direction8 | null>(() =>
    !incomingTransport && savedWorld.currentSceneId === initialResolution.sceneId
      ? savedWorld.playerFacing
      : null,
  );

  const playerPosRef = useRef<Vec2>(restoredPos ?? { x: 800, y: 500 });

  // Persistent Progress State
  const [schoolProgress, setSchoolProgress] = useState<SchoolProgressModel>(DEFAULT_SCHOOL_PROGRESS);
  const [libraryProgress, setLibraryProgress] = useState<LibraryProgressModel>(DEFAULT_LIBRARY_PROGRESS);
  const [hydrating, setHydrating] = useState(true);

  // Transportation State (Steps 2–10)
  const [activeTransport, setActiveTransport] = useState<ActiveTransportSession | null>(incomingTransport);
  const [streetTransitSession, setStreetTransitSession] = useState<ActiveTransportSession | null>(() =>
    incomingTransport &&
    (incomingTransport.phase === 'STEP_09_STREET_TRANSIT' ||
      incomingTransport.phase === 'STEP_10_TRANSIT_PROGRESS')
      ? incomingTransport
      : null,
  );
  const [transportModalRoute, setTransportModalRoute] = useState<TravelRouteSpec | null>(null);
  const [transportBusy, setTransportBusy] = useState(false);
  const [transportError, setTransportError] = useState<string | null>(null);

  // Dialogue & Modal State
  const [dauHelpOpen, setDauHelpOpen] = useState(false);
  const [teacherStep, setTeacherStep] = useState<TeacherStep | null>(null);
  const [guardDialogueOpen, setGuardDialogueOpen] = useState(false);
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

  // Sync incoming transport if navigated from HueMapScene while already mounted
  useEffect(() => {
    if (navState?.startTransportSession) {
      setCurrentSceneId('fpt_campus');
      setSpawnId('from_lobby_exit');
      setRestoredPos(null);
      setActiveTransport(navState.startTransportSession);
      setStreetTransitSession(null);
    }
  }, [navState?.startTransportSession]);

  // Character Config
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
    passportState.passportStatus === PassportStatus.ISSUED ||
    libraryProgress.passportReceived ||
    savedWorld.passportIssued;

  const isModalOpen =
    dauHelpOpen ||
    teacherStep !== null ||
    guardDialogueOpen ||
    librarianOpen ||
    revealOpen ||
    passportOverlayOpen ||
    activeLandmark !== null ||
    transportModalRoute !== null ||
    streetTransitSession !== null ||
    walletModalOpen ||
    shopModalOpen ||
    sideQuestModalOpen;

  const sceneMode = resolveSceneMode({
    isTraveling: Boolean(streetTransitSession),
    isDialogueOpen: teacherStep !== null || guardDialogueOpen || librarianOpen,
    isMenuOpen:
      dauHelpOpen ||
      revealOpen ||
      passportOverlayOpen ||
      activeLandmark !== null ||
      transportModalRoute !== null ||
      walletModalOpen ||
      shopModalOpen ||
      sideQuestModalOpen,
  });

  const teacherNpcProfile = useMemo(() => resolveNpcProfile({ npcId: 'npc_teacher_fpt' }), []);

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
    setGuardDialogueOpen(false);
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
    setGuardDialogueOpen(false);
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

  const handleSceneTransition = useCallback(
    (targetSceneId: WorldSceneId, targetSpawnId?: string) => {
      setRestoredPos(null);
      setRestoredFacing(null);
      setCurrentSceneId(targetSceneId);
      setSpawnId(targetSpawnId);

      if (targetSceneId === 'fpt_library' && !libraryProgress.libraryIntroStarted) {
        void libraryApi
          .saveProgress({ libraryIntroStarted: true, lastVisitedRoute: ROUTES.STUDENT_LIBRARY })
          .then((saved) => setLibraryProgress(saved))
          .catch(() => {});
      }
      flashToast(`Đã di chuyển đến: ${WORLD_SCENE_CATALOG[targetSceneId].title}`, 2400);
    },
    [flashToast, libraryProgress.libraryIntroStarted],
  );

  const handleWorldInteract = useCallback(
    (item: SceneInteractable) => {
      if (item.id === 'npc_librarian') {
        handleOpenLibrarian();
        return;
      }
      if (item.id === 'npc_lobby_teacher') {
        handleOpenTeacher();
        return;
      }
      if (item.id === 'npc_heritage_shop') {
        setShopModalOpen(true);
        return;
      }
      if (item.id === 'obj_side_quest_board') {
        setSideQuestModalOpen(true);
        return;
      }
      if (item.id === 'npc_campus_guard') {
        setGuardDialogueOpen(true);
        return;
      }
      if (item.id === 'gate_hue_city_map') {
        if (!hasPassport) {
          flashToast('Em hãy vào Thư viện Gamma 1.01 gặp Cô Thủ thư nhận Hộ chiếu Di sản trước nhé!');
          return;
        }
        navigate(ROUTES.STUDENT_MAP_HUE);
        return;
      }
      if (item.id === 'pickup_stop_fpt') {
        if (!hasPassport) {
          flashToast('Em hãy nhận Hộ chiếu Di sản tại Thư viện Gamma 1.01 trước khi đón xe nhé!');
          return;
        }
        setTransportError(null);
        void refreshWallet(accessToken);
        setTransportModalRoute(travelRouteManager.getRouteToStation('HUE-03'));
        return;
      }

      setActiveLandmark({
        title: item.label,
        subtitle: WORLD_SCENE_CATALOG[currentSceneId].title,
        body:
          item.description ??
          'Không gian học tập và sinh hoạt thực tế tại FPT School Huế.',
        photoUrl: item.referencePhotoUrl,
      });
    },
    [
      accessToken,
      currentSceneId,
      flashToast,
      handleOpenLibrarian,
      handleOpenTeacher,
      hasPassport,
      navigate,
      refreshWallet,
      setShopModalOpen,
      setSideQuestModalOpen,
    ],
  );

  const handleConfirmTransport = useCallback(
    async (option: TransportOptionSpec) => {
      if (!transportModalRoute || transportBusy) return;
      setTransportBusy(true);
      setTransportError(null);

      const session = transportManager.startJourney({
        route: transportModalRoute,
        mode: option.mode,
        pointCost: option.pointCost,
        scaledDurationSec: option.scaledDurationSec,
      });
      const txId = `trip_${session.sessionId}`;
      let chargedOnServer = false;

      try {
        if (option.pointCost > 0) {
          const result = await purchaseTransportTicket(accessToken, {
            txId,
            transportMode: option.mode,
            stationId: transportModalRoute.destinationStationId,
          });
          if (!result.ok) {
            setTransportError(
              result.message ?? 'Không đủ Xu Di sản hoặc phương tiện không phù hợp tuyến đường.',
            );
            return;
          }
          chargedOnServer = true;
        }

        progressManager.saveTransportSession(userId, session, 0);
        setTransportModalRoute(null);
        setCurrentSceneId('fpt_campus');
        setSpawnId('from_lobby_exit');
        setRestoredPos(null);
        setActiveTransport(session);
      } catch {
        if (chargedOnServer) {
          await refundTransportTicket(accessToken, txId);
        }
        setTransportError('Có lỗi khi khởi hành. Xu Di sản đã được hoàn lại an toàn.');
      } finally {
        setTransportBusy(false);
      }
    },
    [
      accessToken,
      purchaseTransportTicket,
      refundTransportTicket,
      transportBusy,
      transportModalRoute,
      userId,
    ],
  );

  const handleBeginStreetTransit = useCallback(
    (session: ActiveTransportSession) => {
      const updated: ActiveTransportSession = {
        ...session,
        phase: 'STEP_09_STREET_TRANSIT',
        canSkipLongRoad: true,
      };
      progressManager.saveTransportSession(userId, updated);
      setActiveTransport(updated);
      setStreetTransitSession(updated);
    },
    [userId],
  );

  const proceededSessionIdRef = useRef<string | null>(null);

  const handleProceedToDropoff = useCallback(
    (arrivedSession: ActiveTransportSession) => {
      if (proceededSessionIdRef.current === arrivedSession.sessionId) {
        return;
      }
      proceededSessionIdRef.current = arrivedSession.sessionId;
      const arrivalSession: ActiveTransportSession = {
        ...arrivedSession,
        phase: 'STEP_11_ARRIVE_DROPOFF',
        canSkipLongRoad: false,
        transitProgress: 1,
        vehicle: {
          ...arrivedSession.vehicle,
          passengerBoarded: true,
        },
      };
      progressManager.saveTransportSession(userId, arrivalSession);
      setStreetTransitSession(null);
      setActiveTransport(null);
      navigate(arrivalSession.destinationRoute, {
        state: {
          fromHueMap: true,
          skipRouteTransition: true,
          stationId: arrivalSession.destinationStationId,
          arrivalTransportSession: arrivalSession,
        },
      });
    },
    [navigate, userId],
  );

  // Keyboard shortcuts (H / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Escape') {
        setDauHelpOpen(false);
        setActiveLandmark(null);
        setTeacherStep(null);
        setGuardDialogueOpen(false);
        setLibrarianOpen(false);
        setTransportModalRoute(null);
        return;
      }
      if (e.code === 'KeyH') {
        e.preventDefault();
        setDauHelpOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // QA Bridge (`window.__FPT_ISO_WORLD__`) kept compatible
  useEffect(() => {
    const bridge = {
      getSnapshot: () => ({
        renderTech: '2D_ORTHOGRAPHIC_WORLD_ENGINE',
        sceneId: currentSceneId,
        playerPos: {
          x: Number(playerPosRef.current.x.toFixed(2)),
          y: Number(playerPosRef.current.y.toFixed(2)),
        },
        passportIssued: hasPassport,
        activeTransportPhase: activeTransport?.phase ?? 'IDLE',
      }),
      switchScene: (target: WorldSceneId) => handleSceneTransition(target),
      computePath: (toX: number, toY: number) =>
        findFloorPlanPath(playerPosRef.current as FloorPoint, { x: toX, y: toY }),
      interactTarget: (id: IsoInteractionTargetId) => {
        if (id === 'librarian') handleOpenLibrarian();
        else if (id === 'teacher') handleOpenTeacher();
      },
    };
    (window as unknown as Record<string, unknown>).__FPT_ISO_WORLD__ = bridge;
    return () => {
      delete (window as unknown as Record<string, unknown>).__FPT_ISO_WORLD__;
    };
  }, [
    activeTransport?.phase,
    currentSceneId,
    handleOpenLibrarian,
    handleOpenTeacher,
    handleSceneTransition,
    hasPassport,
  ]);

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
    flashToast(
      hasPassport
        ? 'Em hãy bước ra cửa chính phía dưới để ra Điểm đón xe FPT nhé!'
        : 'Em hãy đi sang trái qua cửa kính vào Thư viện Gamma 1.01 gặp Cô Thủ thư nhé!',
    );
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
          progressManager.markPassportIssued(userId);
          void refreshWallet(accessToken);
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
            lastVisitedRoute: ROUTES.STUDENT_MAP_HUE,
          })
          .catch(() => null);
        if (saved) setLibraryProgress(saved);
        passportState.setWorldMapUnlocked(true);
        setLibrarianOpen(false);
        navigate(ROUTES.STUDENT_MAP_HUE);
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

  const sceneDef = WORLD_SCENE_CATALOG[currentSceneId];
  const activeTeacherLine = teacherStep !== null ? TEACHER_DIALOGUE_LINES[teacherStep] : null;
  const highlightIds = useMemo(() => {
    if (!hasPassport) {
      return ['npc_librarian', 'door_lobby_to_library'];
    }
    return ['door_library_exit', 'door_lobby_to_campus', 'pickup_stop_fpt', 'gate_hue_city_map'];
  }, [hasPassport]);

  const streetTransitRoute = useMemo(
    () =>
      streetTransitSession
        ? travelRouteManager.getRouteToStation(streetTransitSession.destinationStationId)
        : null,
    [streetTransitSession],
  );

  const schoolKey =
    currentSceneId === 'fpt_library' || currentSceneId === 'fpt_campus'
      ? currentSceneId
      : 'fpt_lobby';

  const schoolFirstPersonViewpoints = V21_FPT_SCHOOL_VIEWPOINTS[schoolKey];

  const schoolFirstPersonHotspots = useMemo<FirstPersonHotspot2D[]>(() => {
    if (schoolKey === 'fpt_lobby') {
      return [
        {
          id: 'npc_lobby_teacher',
          viewpointId: 'lobby_main_hall',
          label: 'Cô giáo hướng dẫn',
          subtitle: 'Đón học sinh & hướng dẫn lộ trình',
          xPct: 36,
          yPct: 58,
          kind: 'npc',
          highlighted: !schoolProgress.teacherMet,
        },
        {
          id: 'portal_to_library',
          viewpointId: 'lobby_main_hall',
          label: 'Vào Thư viện Gamma 1.01',
          subtitle: !hasPassport ? 'Gặp Cô Thủ thư nhận Hộ chiếu' : 'Đọc tư liệu Huế',
          xPct: 72,
          yPct: 56,
          kind: 'portal',
          highlighted: !hasPassport,
          badgeText: !hasPassport ? 'Bước 1' : undefined,
        },
        {
          id: 'portal_to_campus',
          viewpointId: 'lobby_main_hall',
          label: 'Ra Sân trường & Điểm đón xe',
          subtitle: 'Khởi hành đi Đại Nội Huế',
          xPct: 54,
          yPct: 74,
          kind: 'portal',
          highlighted: hasPassport,
          badgeText: hasPassport ? 'Đi tiếp' : undefined,
        },
        {
          id: 'obj_side_quest_board',
          viewpointId: 'lobby_fstar_corner',
          label: 'Bảng Nhiệm vụ phụ & F-Star',
          subtitle: 'Nhận thêm Xu & Điểm Di sản',
          xPct: 48,
          yPct: 56,
          kind: 'landmark',
        },
        {
          id: 'npc_heritage_shop',
          viewpointId: 'lobby_20_11',
          label: 'Quầy Trang phục & Lưu niệm',
          subtitle: 'Đổi trang phục di sản bằng Xu',
          xPct: 52,
          yPct: 60,
          kind: 'service',
        },
        {
          id: 'portal_to_library',
          viewpointId: 'lobby_library_glass',
          label: 'Bước qua cửa kính vào Thư viện',
          subtitle: 'Phòng Gamma 1.01',
          xPct: 50,
          yPct: 58,
          kind: 'portal',
          highlighted: !hasPassport,
        },
      ];
    }

    if (schoolKey === 'fpt_library') {
      return [
        {
          id: 'npc_librarian',
          viewpointId: 'library_counter',
          label: 'Cô Thủ thư Gamma 1.01',
          subtitle: hasPassport ? 'Xem lại Hộ chiếu Di sản' : 'Nhận Hộ chiếu Di sản chính thức',
          xPct: 50,
          yPct: 55,
          kind: 'npc',
          highlighted: !hasPassport,
          badgeText: !hasPassport ? 'Nhận Hộ chiếu' : undefined,
        },
        {
          id: 'portal_to_lobby',
          viewpointId: 'library_counter',
          label: 'Quay lại Sảnh chính',
          subtitle: 'Tầng 1 FPT School Huế',
          xPct: 22,
          yPct: 70,
          kind: 'portal',
          highlighted: hasPassport,
        },
        {
          id: 'landmark_reading_desk',
          viewpointId: 'library_reading_hall',
          label: 'Kho Học liệu Giáo dục Địa phương',
          subtitle: 'Mở Bản đồ Huế & 8 Trạm Di sản',
          xPct: 54,
          yPct: 58,
          kind: 'landmark',
        },
        {
          id: 'obj_side_quest_board',
          viewpointId: 'library_shelves',
          label: 'Kệ tư liệu & Thử thách phụ',
          subtitle: 'Ôn tập lịch sử – địa lý Huế',
          xPct: 50,
          yPct: 56,
          kind: 'landmark',
        },
        {
          id: 'portal_to_lobby',
          viewpointId: 'library_sunlit_exit',
          label: 'Ra Sảnh chính FPT',
          subtitle: 'Tiếp tục xuống Sân trường đón xe',
          xPct: 50,
          yPct: 58,
          kind: 'portal',
          highlighted: hasPassport,
        },
      ];
    }

    return [
      {
        id: 'pickup_stop_fpt',
        viewpointId: 'campus_main_gate',
        label: 'Điểm đón xe FPT School Huế',
        subtitle: 'Chọn Xe đưa đón FPT, Xe buýt, Taxi hoặc Xe đạp',
        xPct: 62,
        yPct: 62,
        kind: 'transport',
        highlighted: hasPassport,
        badgeText: 'Lên xe',
      },
      {
        id: 'npc_campus_guard',
        viewpointId: 'campus_main_gate',
        label: 'Chú Bảo vệ Cổng trường',
        subtitle: 'Hướng dẫn đón xe an toàn',
        xPct: 30,
        yPct: 62,
        kind: 'npc',
      },
      {
        id: 'portal_to_lobby',
        viewpointId: 'campus_main_gate',
        label: 'Vào lại Sảnh chính FPT',
        subtitle: 'Quay lại Tầng 1 & Thư viện',
        xPct: 48,
        yPct: 44,
        kind: 'portal',
      },
      {
        id: 'pickup_stop_fpt',
        viewpointId: 'campus_pickup_lane',
        label: 'Đặt vé & Lên xe đi Đại Nội Huế',
        subtitle: 'Góc nhìn thứ nhất trong khoang hành khách',
        xPct: 52,
        yPct: 60,
        kind: 'transport',
        highlighted: hasPassport,
        badgeText: 'Khởi hành',
      },
      {
        id: 'gate_hue_city_map',
        viewpointId: 'campus_pickup_lane',
        label: 'Mở Bản đồ Di sản Huế (8 Trạm)',
        subtitle: 'Chọn trạm di sản bất kỳ để xuất phát',
        xPct: 24,
        yPct: 64,
        kind: 'landmark',
      },
    ];
  }, [schoolKey, hasPassport, schoolProgress.teacherMet]);

  const handleFirstPersonHotspot = useCallback(
    (hotspotId: string) => {
      if (hotspotId === 'portal_to_library') {
        handleSceneTransition('fpt_library', 'from_lobby_door');
        return;
      }
      if (hotspotId === 'portal_to_lobby') {
        handleSceneTransition('fpt_lobby', 'from_campus_entrance');
        return;
      }
      if (hotspotId === 'portal_to_campus') {
        handleSceneTransition('fpt_campus', 'from_lobby_exit');
        return;
      }
      if (hotspotId === 'landmark_reading_desk') {
        if (!hasPassport) {
          handleOpenLibrarian();
        } else {
          navigate(ROUTES.STUDENT_MAP_HUE);
        }
        return;
      }
      handleWorldInteract({
        id: hotspotId,
        label: hotspotId,
        kind: 'NPC',
        position: { x: 800, y: 500 },
        interactRadius: 120,
        prompt: 'Tương tác',
      });
    },
    [handleOpenLibrarian, handleSceneTransition, handleWorldInteract, hasPassport, navigate],
  );

  // Use IsometricWorldViewport ONLY during active vehicle boarding sequence on campus;
  // otherwise always render true 2D First-Person Eye-Level Exploration (`FirstPersonViewStage2D`).
  const showBoardingViewport = Boolean(activeTransport);

  return (
    <div
      data-testid="school-isometric-map"
      data-scene-id={currentSceneId}
      data-view-mode={showBoardingViewport ? 'BOARDING_2D' : 'FIRST_PERSON_2D'}
      className="relative h-[calc(100vh-4rem)] min-h-[600px] w-full overflow-hidden bg-[#1D3B32] select-none"
    >
      {showBoardingViewport ? (
        <IsometricWorldViewport
          userId={userId}
          sceneId={currentSceneId}
          spawnId={spawnId}
          initialPosition={restoredPos}
          initialFacing={restoredFacing}
          playerConfig={characterConfig}
          transportSession={activeTransport}
          sceneMode={sceneMode}
          controlsDisabled={isModalOpen}
          highlightInteractableIds={highlightIds}
          onSceneTransition={handleSceneTransition}
          onInteract={handleWorldInteract}
          onTransportPhaseUpdate={(next) => {
            setActiveTransport(next);
            progressManager.saveTransportSession(userId, next);
          }}
          onBeginStreetTransit={handleBeginStreetTransit}
          onPlayerPositionPersist={(_sid, pos) => {
            playerPosRef.current = pos;
          }}
        />
      ) : (
        <FirstPersonViewStage2D
          stageTestId="school-first-person-stage"
          locationTitle={sceneDef.title}
          locationSubtitle={sceneDef.subtitle}
          viewpoints={schoolFirstPersonViewpoints}
          hotspots={schoolFirstPersonHotspots}
          reducedMotion={reducedMotion}
          controlsDisabled={isModalOpen}
          floorplanImageUrl={V21_SCHOOL_FLOORPLAN_URL}
          floorplanTitle="Sơ đồ tầng 1 FPT"
          onHotspotSelect={handleFirstPersonHotspot}
        />
      )}

      {/* ==================== NON-OVERLAPPING TOP HUD BAR ==================== */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-25 flex items-start justify-between gap-3">
        {/* Top-Left Compact Location & Current Objective */}
        <div className="pointer-events-auto max-w-[290px] rounded-2xl border-2 border-[#D8C49B] bg-[#FFFDF8] px-3 py-2 text-[#1B332B] shadow-lg lg:max-w-[330px]">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#F26F1D]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-black text-[#164E3F]">{sceneDef.title}</p>
              <p className="truncate text-[11px] font-semibold text-[#556B63]">{sceneDef.subtitle}</p>
            </div>
          </div>

          <div className="mt-1.5 border-t border-[#E8DEC8] pt-1 text-[11px] leading-snug text-[#2D453D]">
            <span className="font-extrabold text-[#B45309]">Mục tiêu: </span>
            {hydrating
              ? 'Đang đồng bộ dữ liệu khám phá...'
              : !hasPassport
                ? currentSceneId === 'fpt_library'
                  ? 'Gặp Cô Thủ thư để nhận Hộ chiếu Di sản.'
                  : 'Vào Thư viện Gamma 1.01 nhận Hộ chiếu Di sản.'
                : currentSceneId === 'fpt_campus'
                  ? 'Chọn Điểm đón xe FPT hoặc Bản đồ Huế để khởi hành!'
                  : 'Ra Sân trường & Điểm đón xe để đi khám phá Đại Nội!'}
          </div>
        </div>

        {/* Top-Right Compact Actions (Single clean strip — zero overlap at 1024px/1366px/1920px) */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <WalletHudAndModal stampCount={passportState.summary.earnedStampsCount} />

          <button
            type="button"
            data-testid="iso-open-shop-btn"
            onClick={() => setShopModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D8A84E] bg-[#FFF8E1] px-2.5 py-1.5 text-xs font-extrabold text-[#92400E] shadow-sm hover:bg-[#FEF0C7]"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
            <span>Cửa hàng</span>
          </button>

          {hasPassport && (
            <button
              type="button"
              data-testid="iso-open-passport-btn"
              onClick={() => setPassportOverlayOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D8A84E] bg-[#FFFDF8] px-2.5 py-1.5 text-xs font-extrabold text-[#164E3F] shadow-sm hover:bg-[#F7EFE0]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
              <span>Hộ chiếu</span>
            </button>
          )}

          {hasPassport && (
            <button
              type="button"
              data-testid="iso-open-huemap-btn"
              onClick={() => navigate(ROUTES.STUDENT_MAP_HUE)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#164E3F] px-2.5 py-1.5 text-xs font-extrabold text-[#FFFDF5] shadow-sm hover:bg-[#1E6350]"
            >
              <Compass className="h-3.5 w-3.5 text-[#F5C451]" aria-hidden="true" />
              <span>Bản đồ Huế</span>
            </button>
          )}

          {hasPassport && currentSceneId === 'fpt_campus' && !activeTransport && (
            <button
              type="button"
              data-testid="campus-quick-transport-btn"
              onClick={() => {
                setTransportError(null);
                void refreshWallet(accessToken);
                setTransportModalRoute(travelRouteManager.getRouteToStation('HUE-03'));
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#F26F1D] px-2.5 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#D95B0E]"
            >
              <Bus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đón xe</span>
            </button>
          )}

          <button
            type="button"
            data-testid="iso-dau-helper-btn"
            onClick={() => setDauHelpOpen((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#F26F1D] bg-[#FFFDF8] px-2.5 py-1.5 text-xs font-extrabold text-[#C2410C] shadow-sm hover:bg-[#FFF0E5]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>DẤU</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(ROUTES.STUDENT_CHARACTER)}
            className="hidden cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D8C49B] bg-[#FFFDF8] px-2.5 py-1.5 text-xs font-bold text-[#1B332B] shadow-sm hover:bg-[#F5EFE0] xl:inline-flex"
          >
            <Shirt className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
            <span>Tủ đồ</span>
          </button>
        </div>
      </div>

      {/* ==================== TOAST NOTIFICATION ==================== */}
      {toastText && (
        <div
          role="status"
          className="pointer-events-none fixed top-20 left-1/2 z-30 -translate-x-1/2 rounded-xl border-2 border-[#F5C451] bg-[#164E3F] px-4 py-2 text-xs font-bold text-[#FFFDF5] shadow-xl"
        >
          {toastText}
        </div>
      )}

      {/* ==================== ROBOT DẤU CONTEXTUAL GUIDE MODAL ==================== */}
      {dauHelpOpen && (
        <div
          role="dialog"
          aria-label="Gợi ý từ Robot DẤU"
          data-testid="dau-helper-modal"
          className="fixed right-4 bottom-20 z-40 w-[calc(100%-2rem)] max-w-md rounded-2xl border-2 border-[#F26F1D] bg-[#FFFDF8] p-4 text-[#1B332B] shadow-2xl"
        >
          <div className="flex items-start gap-3">
            <img
              src={dauRobotArt}
              alt={DAU_COMPANION_IDENTITY.name}
              referrerPolicy="no-referrer"
              className="h-14 w-14 shrink-0 rounded-xl border border-[#E7CFA3] object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-[#C2540D]">
                  {DAU_COMPANION_IDENTITY.name} · {sceneDef.title}
                </p>
                <button
                  type="button"
                  onClick={() => setDauHelpOpen(false)}
                  aria-label="Đóng gợi ý DẤU"
                  className="cursor-pointer rounded-lg p-1 text-[#5E4E37] hover:bg-[#EFE4CA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs leading-relaxed font-medium text-[#2A3E36]">
                {!hasPassport
                  ? 'Em hãy di chuyển bằng phím WASD / Mũi tên hoặc chạm sàn tới Quầy INFORMATION trong Thư viện Gamma 1.01 để gặp Cô Thủ thư nhận Hộ chiếu Di sản nhé!'
                  : 'Em đã có Hộ chiếu Di sản! Hãy bước qua cửa kính ra Sảnh chính, xuống Khuôn viên cổng trường và ra Điểm đón xe FPT để đón xe đi khám phá Đại Nội Huế (7.5 km)!'}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap justify-end gap-2">
            {currentSceneId !== 'fpt_library' && !hasPassport && (
              <button
                type="button"
                onClick={() => {
                  setDauHelpOpen(false);
                  handleSceneTransition('fpt_library', 'from_lobby_door');
                }}
                className="cursor-pointer rounded-xl bg-[#164E3F] px-3 py-1.5 text-xs font-extrabold text-[#FFFDF5] hover:bg-[#1E6350]"
              >
                Vào Thư viện Gamma 1.01
              </button>
            )}
            {hasPassport && (
              <button
                type="button"
                onClick={() => {
                  setDauHelpOpen(false);
                  navigate(ROUTES.STUDENT_MAP_HUE);
                }}
                className="cursor-pointer rounded-xl bg-[#164E3F] px-3 py-1.5 text-xs font-extrabold text-[#FFFDF5] hover:bg-[#1E6350]"
              >
                Mở Bản đồ Thành phố Huế
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== TEACHER DIALOGUE (Isolated in OverlayRoot) ==================== */}
      {activeTeacherLine && (
        <OverlayRoot layer="dialogue" label="Hội thoại với cô giáo hướng dẫn">
          <div className="fixed inset-0 flex items-end justify-center bg-[#182924]/28 p-3 sm:p-5">
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Hội thoại với cô giáo hướng dẫn"
              data-testid="teacher-dialogue-box"
              className="relative w-full max-w-3xl overflow-hidden rounded-[26px] border-2 border-[#D5A64A] bg-[#FFFDF8] p-4 text-[#1B332B] shadow-[0_24px_60px_rgba(24,41,36,0.34)] sm:p-5"
            >
              <button
                type="button"
                onClick={() => setTeacherStep(null)}
                aria-label="Đóng hội thoại"
                className="absolute right-3.5 top-3.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#DFD0B1] bg-[#FFF8E8] text-[#243A36] hover:bg-[#F2E7CC]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex flex-col gap-4 sm:flex-row sm:items-stretch">
                <div className="flex shrink-0 flex-row items-center gap-3 sm:w-36 sm:flex-col sm:justify-start">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[#D5A64A] bg-[#F4E6CB] shadow-sm sm:h-44 sm:w-36">
                    <img
                      src={teacherNpcProfile.portraitAsset}
                      alt={teacherNpcProfile.displayName}
                      className="h-full w-full object-cover object-top"
                      draggable={false}
                    />
                  </div>
                  <div className="min-w-0 sm:hidden">
                    <p className="text-sm font-extrabold text-[#164E3F]">{activeTeacherLine.speaker}</p>
                    <p className="text-[11px] font-semibold text-[#6E5332]">Sảnh chính FPT School Huế</p>
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between pr-8 sm:pr-6">
                  <div>
                    <div className="hidden items-center justify-between gap-2 sm:flex">
                      <div>
                        <p className="text-base font-extrabold text-[#164E3F]">{activeTeacherLine.speaker}</p>
                        <p className="text-xs font-semibold text-[#6E5332]">Sảnh chính FPT School Huế</p>
                      </div>
                      <span className="rounded-lg bg-[#EFE4C8] px-2.5 py-1 text-xs font-bold text-[#6C5229] tabular-nums">
                        {(teacherStep ?? 0) + 1}/{TEACHER_DIALOGUE_LINES.length}
                      </span>
                    </div>
                    <p className="mt-2 rounded-2xl border border-[#EFE2C6] bg-[#FFF8EB] px-4 py-3 text-base leading-relaxed font-medium text-[#243931]">
                      {activeTeacherLine.text}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setTeacherStep(null)}
                      className="cursor-pointer rounded-xl border border-[#DFD0B1] bg-white px-4 py-2 text-xs font-bold text-[#4D3B22] hover:bg-[#F2E7CC]"
                    >
                      Để sau
                    </button>
                    <button
                      type="button"
                      data-testid="teacher-dialogue-next-btn"
                      onClick={() => void handleAdvanceTeacher()}
                      className="cursor-pointer rounded-xl bg-[#164E3F] px-4 py-2 text-xs font-extrabold text-[#FFFDF5] hover:bg-[#1E6350]"
                    >
                      {activeTeacherLine.primaryLabel}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </OverlayRoot>
      )}

      {/* ==================== CAMPUS GUARD DIALOGUE (Isolated in OverlayRoot) ==================== */}
      {guardDialogueOpen && (
        <OverlayRoot layer="dialogue" label="Hội thoại với chú bảo vệ">
          <div className="fixed inset-0 flex items-end justify-center bg-[#182924]/28 p-3 sm:p-5">
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Hội thoại với chú bảo vệ"
              className="relative w-full max-w-2xl rounded-[26px] border-2 border-[#D5A64A] bg-[#FFFDF8] p-5 text-[#1B332B] shadow-[0_24px_60px_rgba(24,41,36,0.34)]"
            >
              <button
                type="button"
                onClick={() => setGuardDialogueOpen(false)}
                aria-label="Đóng hội thoại"
                className="absolute right-3.5 top-3.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#DFD0B1] bg-[#FFF8E8] text-[#243A36] hover:bg-[#F2E7CC]"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-base font-extrabold text-[#164E3F] pr-10">{GUARD_DIALOGUE.speaker}</p>
              <p className="text-xs font-semibold text-[#6E5332]">{GUARD_DIALOGUE.subtitle}</p>
              <p className="mt-3 rounded-2xl border border-[#EFE2C6] bg-[#FFF8EB] px-4 py-3 text-sm leading-relaxed font-medium text-[#243931]">
                {GUARD_DIALOGUE.text}
              </p>
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setGuardDialogueOpen(false)}
                  className="cursor-pointer rounded-xl border border-[#DFD0B1] bg-white px-4 py-2 text-xs font-bold text-[#4D3B22] hover:bg-[#F2E7CC]"
                >
                  Đóng
                </button>
                {hasPassport && (
                  <button
                    type="button"
                    onClick={() => {
                      setGuardDialogueOpen(false);
                      setTransportError(null);
                      void refreshWallet(accessToken);
                      setTransportModalRoute(travelRouteManager.getRouteToStation('HUE-03'));
                    }}
                    className="cursor-pointer rounded-xl bg-[#F26F1D] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#D95B0E]"
                  >
                    Chọn xe đi Đại Nội Huế
                  </button>
                )}
              </div>
            </div>
          </div>
        </OverlayRoot>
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

      {/* ==================== LANDMARK INSPECTION MODAL (WITH REAL PHOTO) ==================== */}
      {activeLandmark && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1C16]/65 p-4"
          onClick={() => setActiveLandmark(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-3xl border-2 border-[#D5A64A] bg-[#FFFDF8] text-[#1B332B] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {activeLandmark.photoUrl && (
              <img
                src={activeLandmark.photoUrl}
                alt={activeLandmark.title}
                className="h-56 w-full object-cover"
              />
            )}
            <div className="p-5">
              <p className="text-[11px] font-extrabold tracking-wider text-[#9C2824] uppercase">
                {activeLandmark.subtitle}
              </p>
              <h2 className="mt-1 font-display text-lg font-black text-[#164E3F]">
                {activeLandmark.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#2C453D]">{activeLandmark.body}</p>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveLandmark(null)}
                  className="cursor-pointer rounded-xl bg-[#164E3F] px-4 py-2 text-xs font-extrabold text-[#FFFDF5] hover:bg-[#1E6350]"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TRANSPORT SELECTOR MODAL ==================== */}
      <TransportSelectorModal
        open={transportModalRoute !== null}
        route={transportModalRoute}
        options={
          transportModalRoute
            ? travelRouteManager.getTransportOptionsForRoute(
                transportModalRoute,
                currentCoins,
                transportCosts,
              )
            : []
        }
        journeyPoints={currentCoins}
        busy={transportBusy}
        errorMessage={transportError}
        onConfirm={(opt) => void handleConfirmTransport(opt)}
        onClose={() => {
          if (!transportBusy) {
            setTransportError(null);
            setTransportModalRoute(null);
          }
        }}
      />

      {/* ==================== STEPS 9 & 10: HUE STREET TRANSIT SCENE ==================== */}
      {streetTransitSession && streetTransitRoute && (
        <HueStreetTransitScene
          session={streetTransitSession}
          route={streetTransitRoute}
          playerConfig={characterConfig}
          onArrivedAtDropoff={handleProceedToDropoff}
          onSkipLongRoad={handleProceedToDropoff}
        />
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
            navigate(ROUTES.STUDENT_MAP_HUE);
          }}
        />
      )}
    </div>
  );
}
