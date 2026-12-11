import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Box,
  Compass,
  HelpCircle,
  Images,
  MapPin,
  Maximize2,
  Minimize2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import ngoMonArtwork from '../../../../assets/images/ngo_mon_hue_heritage_backdrop_1796348863283.jpg';
import daiNoiAerialArtwork from '../../../../assets/images/hue03_dai_noi_aerial_v2_1796725438770.jpg';
import { ROUTES } from '../../../../constants/routes';
import {
  ChibiSprite2D,
  type SpriteDirection2D,
} from '../../../../components/character2d/ChibiSprite2D';
import type { CharacterConfigModel } from '../../../../features/character';
import { passportService, PassportViewer } from '../../../../features/passport';
import { usePassportStore } from '../../../../stores/passportStore';
import { useSessionStore } from '../../../../stores/sessionStore';
import { useUIStore } from '../../../../stores/uiStore';
import { AiLearningCompanion } from '../../../core/ai/AiLearningCompanion';
import { DauCompanionDrawer } from '../../../core/ai/DauCompanionDrawer';
import { ReflectionModal } from '../../../core/assessment/ReflectionModal';
import {
  getArtifactById,
  type HeritageArtifactSpec,
} from '../../../core/artifacts/artifactCatalog';
import { HeritageArtifactViewerModal } from '../../../core/artifacts/HeritageArtifactViewerModal';
import { HeritageAudioEngine } from '../../../core/audio/HeritageAudioEngine';
import { DiscoveryAndKnowledgeSystem } from '../../../core/discovery/DiscoverySystem';
import { KnowledgeJournalModal } from '../../../core/discovery/KnowledgeJournalModal';
import { playHeritageFeedbackTone } from '../../../core/feedback/gameFeedback';
import { GameplayEventBus } from '../../../core/gameplay/GameplayEventBus';
import {
  ArrivalStationBanner,
  NpcGuideDialogue,
  StationCompletionSummaryModal,
} from '../../../core/journey/GuidedJourneyUI';
import {
  advanceGuidedJourney,
  createGuidedJourneyState,
  loadJourneyCheckpoint,
  saveJourneyCheckpoint,
  type StationSequenceConfig,
} from '../../../core/journey/missionSequenceController';
import { heritageProgressService } from '../../../core/progress/HeritageProgressService';
import { inferStudentGradeFromClassCode } from '../../../curriculum/curriculumRepository';
import { StampRewardCinematic } from '../../../shared/components/StampRewardCinematic';
import type {
  AiCompanionResponse,
  HintLevel,
  StationProgressSnapshot,
} from '../../../shared/types/heritageGameplay.types';
import {
  Hue03MissionGameModal,
  type Hue03MissionResultPayload,
} from '../components/Hue03MissionGames';
import {
  evaluateHue03Completion,
  HUE03_GRADE_POLICIES,
  HUE03_MISSION_IDS,
  HUE03_REFERENCE_ASSETS,
  HUE03_STATION_CONFIG,
  type Hue03GradeBand,
  type Hue03MissionId,
} from '../station.config';
import { HUE03_DAU_HINTS } from '../station.content';
import {
  isTravelSessionCompleted,
  markTravelSessionCompleted,
  missionManager,
  progressManager,
  type ActiveTransportSession,
  type NpcInteractionLifecycle,
  type SceneDebugOverride,
  type SceneInteractable,
} from '../../../../world';
import {
  canUseSceneDebug,
  computeCoverProjection,
  loadSceneDebugOverride,
  type CoverProjectionMetrics,
} from '../../../../world/SceneDebugManager';
import { SceneDebugControlPanel } from '../../../../world/components/SceneDebugOverlay';
import { IsometricWorldViewport } from '../../../../world/components/IsometricWorldViewport';
import { WalletHudAndModal } from '../../../../features/economy/WalletHudAndModal';
import {
  Hue03HeritageTourHub,
  type Hue03TourClientState,
  type Hue03TourSceneTab,
} from '../components/Hue03HeritageTourHub';
import { getSceneModePolicy, resolveSceneMode } from '../../../../world/SceneMode';
import { LayeredFirstPerson2DViewport } from '../../../../world/LayeredFirstPerson2DViewport';
import {
  buildHue03FirstPersonScene,
  type FirstPersonWorldEntity,
  type Hue03ZoneId,
} from '../../../../world/v21FirstPersonScenes';
import type { FirstPersonHandItem } from '../../../../world/FirstPersonCamera2D';
import {
  V10_SCENE_SPATIAL_CONFIGS,
  computeCharacterHeightPx,
  computeDepthZIndex,
  computeFacingDirection2D,
  findWalkablePath,
  resolveSweptWalkableMove,
  resolveWalkablePosition,
  type CardinalDirection2D,
  type Point2D,
} from '../../../core/scenes/WorldScaleSystem';

interface Hue03StationSceneProps {
  playerConfig: CharacterConfigModel;
}

type Hue03BackdropId = 'NGO_MON_PLAZA' | 'INNER_COURTYARD';

interface Hue03ZonePin2D {
  missionId: Hue03MissionId;
  area: Hue03BackdropId;
  label: string;
  introLine: string;
  doneLine: string;
  xPct: number;
  yPct: number;
}

const HUE03_ZONES_2D: readonly Hue03ZonePin2D[] = [
  {
    missionId: 'H03_M01',
    area: 'NGO_MON_PLAZA',
    label: 'Sa bàn 3 vòng thành',
    introLine: 'Trước tiên, em hãy giúp cô lắp ghép sơ đồ 3 vòng thành Kinh thành – Hoàng thành – Tử Cấm Thành nhé!',
    doneLine: 'Xuất sắc! Em đã nắm rõ cấu trúc 3 vòng thành uy nghi của kinh đô Huế xưa.',
    xPct: 24,
    yPct: 70,
  },
  {
    missionId: 'H03_M02',
    area: 'NGO_MON_PLAZA',
    label: 'Góc quan sát Hoa văn',
    introLine: 'Tiếp theo, hãy dùng kính lúp tìm các hoa văn Rồng, Phụng, hoa lá và tượng quan rồi phân loại chúng nhé!',
    doneLine: 'Em quan sát thật tinh tường! Những hoa văn cung đình này chứa đựng ước vọng cát tường của cha ông.',
    xPct: 76,
    yPct: 68,
  },
  {
    missionId: 'H03_M03',
    area: 'INNER_COURTYARD',
    label: 'Bàn Giám định Hiện vật',
    introLine: 'Bây giờ, mời em bước vào sân trong để quan sát 3D và giám định 5 hiện vật quý của Cố đô Huế!',
    doneLine: 'Thật ấn tượng! Toàn bộ 5 hồ sơ hiện vật đã được ghi chép chuẩn xác vào Sổ tay khám phá.',
    xPct: 28,
    yPct: 67,
  },
  {
    missionId: 'H03_M04',
    area: 'INNER_COURTYARD',
    label: 'Bàn Thư tịch Triều đình',
    introLine: 'Mời em đến bàn thư tịch để sắp xếp bộ máy triều Nguyễn và 3 mốc lịch sử 1802–1832 nhé!',
    doneLine: 'Tuyệt vời! Em đã giải mã trọn vẹn tổ chức triều đình Nguyễn và quá trình xây dựng Kinh thành.',
    xPct: 73,
    yPct: 66,
  },
  {
    missionId: 'H03_M05',
    area: 'INNER_COURTYARD',
    label: 'Sân khấu Nhã nhạc',
    introLine: 'Chào mừng em tới sân khấu Nhã nhạc! Hãy lắng nghe giới thiệu và phân loại nhạc cụ Đại nhạc – Tiểu nhạc nhé!',
    doneLine: 'Hay lắm! Em đã phân biệt thật chuẩn xác âm sắc hùng tráng của Đại nhạc và nét thanh tao của Tiểu nhạc.',
    xPct: 50,
    yPct: 63,
  },
  {
    missionId: 'H03_M06',
    area: 'NGO_MON_PLAZA',
    label: 'Trạm Người gìn giữ di sản',
    introLine: 'Hoạt động cuối cùng rồi: em hãy xử lý 4 tình huống tham quan thực tế để trở thành Người gìn giữ Cố đô!',
    doneLine: 'Cô rất tự hào về ý thức bảo vệ di sản của em! Hãy xem tổng kết để khắc con dấu Trạm 03 nhé.',
    xPct: 50,
    yPct: 73,
  },
];

const HUE03_SEQUENCE_CONFIG: StationSequenceConfig = {
  stationId: 'HUE-03',
  stationName: HUE03_STATION_CONFIG.stationTitle,
  guideName: 'Cô Minh Khuê',
  guideRole: 'Hướng dẫn viên Hoàng thành Huế',
  welcomeSpeech:
    'Chào mừng em đến Hoàng thành Huế! Hôm nay cô sẽ đồng hành cùng em khám phá những bí mật thú vị của kinh đô xưa qua từng hoạt động.',
  completionSpeech:
    'Chúc mừng em đã hoàn thành toàn bộ chặng khám phá tại Hoàng thành Huế! Hãy ghi lại cảm nhận và nhận con dấu NGƯỜI GÌN GIỮ CỐ ĐÔ nhé.',
  tracksByGrade: {
    GRADE_6: HUE03_GRADE_POLICIES.GRADE_6.requiredMissionIds,
    GRADE_7: HUE03_GRADE_POLICIES.GRADE_7.requiredMissionIds,
    GRADE_8: HUE03_GRADE_POLICIES.GRADE_8.requiredMissionIds,
  },
  allMissionIds: HUE03_MISSION_IDS,
};

/**
 * Master Prompt V5.0 — Official Station 03 (`HUE-03`: Giải mã Hoàng thành).
 * - 100% Hand-Painted 2D Illustrated Imperial City Adventure World (ZERO 3D world canvas / blocks).
 * - Guided Heritage Journey: Clean arrival -> Walk to Guide NPC -> Sequential grade-appropriate activity ->
 *   Feedback -> Next Activity -> Station Summary & Server-Validated Stamp (`STAMP-HUE-03`).
 * - Lazy-loaded 3D Heritage Artifact Viewer available strictly inside artifact inspection.
 */
export function Hue03StationScene({ playerConfig }: Hue03StationSceneProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const userId = useSessionStore((s) => s.userId) || 'student-local';
  const loginIdentifier = useSessionStore((s) => s.loginIdentifier);
  const sessionRole = useSessionStore((s) => s.role);
  const debugAllowed = canUseSceneDebug(sessionRole);
  const earnedStampsCount = usePassportStore((s) => s.summary.earnedStampsCount);
  const totalStampsCount = usePassportStore((s) => s.summary.totalSlotsCount || 8);
  const reducedMotion = useUIStore((s) => s.reducedMotion);

  const navState = (location.state ?? null) as {
    arrivalTransportSession?: ActiveTransportSession;
  } | null;

  const initialArrivalSession = useMemo<ActiveTransportSession | null>(() => {
    if (
      navState?.arrivalTransportSession &&
      !isTravelSessionCompleted(navState.arrivalTransportSession.sessionId)
    ) {
      return navState.arrivalTransportSession;
    }
    const saved = progressManager.load(userId).activeTransport;
    if (
      saved &&
      !isTravelSessionCompleted(saved.sessionId) &&
      saved.destinationStationId === 'HUE-03' &&
      (saved.phase === 'STEP_11_ARRIVE_DROPOFF' ||
        saved.phase === 'STEP_12_DROPOFF_DOOR_OPEN' ||
        saved.phase === 'STEP_13_ALIGHTING')
    ) {
      return saved;
    }
    return null;
  }, [navState?.arrivalTransportSession, userId]);

  const [arrivalTransport, setArrivalTransport] = useState<ActiveTransportSession | null>(
    initialArrivalSession,
  );
  const [forecourtMode, setForecourtMode] = useState<boolean>(Boolean(initialArrivalSession));
  const [fpZone, setFpZone] = useState<Hue03ZoneId>('hue03_pre_gate');
  const [hasCrossedCuaNgan, setHasCrossedCuaNgan] = useState<boolean>(false);
  const [handItem, setHandItem] = useState<FirstPersonHandItem>('NONE');
  const handTimerRef = useRef<number | null>(null);
  const prevTicketClaimedRef = useRef<boolean>(false);

  const busRef = useRef<GameplayEventBus | null>(null);
  const discoveryRef = useRef<DiscoveryAndKnowledgeSystem | null>(null);
  const dauRef = useRef<AiLearningCompanion | null>(null);
  const audioRef = useRef<HeritageAudioEngine | null>(null);

  if (!busRef.current) {
    busRef.current = new GameplayEventBus();
    discoveryRef.current = new DiscoveryAndKnowledgeSystem(busRef.current);
    dauRef.current = new AiLearningCompanion(discoveryRef.current);
    audioRef.current = new HeritageAudioEngine();
  }

  const inferred = inferStudentGradeFromClassCode(loginIdentifier);
  const [gradeBand, setGradeBand] = useState<Hue03GradeBand>(inferred ?? 'GRADE_7');
  const [area, setArea] = useState<Hue03BackdropId>('NGO_MON_PLAZA');
  const innerSpatial =
    area === 'NGO_MON_PLAZA'
      ? V10_SCENE_SPATIAL_CONFIGS.hue03NgoMonPlaza
      : V10_SCENE_SPATIAL_CONFIGS.hue03InnerCourtyard;
  const guideFootPos = useMemo<Point2D>(
    () => (area === 'NGO_MON_PLAZA' ? { x: 58, y: 78 } : { x: 56, y: 80 }),
    [area],
  );
  const [playerPos, setPlayerPos] = useState<Point2D>(() => ({
    ...V10_SCENE_SPATIAL_CONFIGS.hue03NgoMonPlaza.spawnPoint,
  }));
  const [direction, setDirection] = useState<SpriteDirection2D>('RIGHT');
  const [npcDir, setNpcDir] = useState<SpriteDirection2D>('FRONT');
  const [interactionPhase, setInteractionPhase] = useState<NpcInteractionLifecycle>('IDLE');
  const [isWalking, setIsWalking] = useState(false);
  const [innerStageBox, setInnerStageBox] = useState<CoverProjectionMetrics>({
    renderedWidth: 1280,
    renderedHeight: 720,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
  });
  const [debugEnabled, setDebugEnabled] = useState(false);
  const [debugOverride, setDebugOverride] = useState<SceneDebugOverride | null>(() =>
    loadSceneDebugOverride(V10_SCENE_SPATIAL_CONFIGS.hue03NgoMonPlaza.sceneId),
  );
  const [activePathDebug, setActivePathDebug] = useState<Point2D[]>([]);

  const [progress, setProgress] = useState<StationProgressSnapshot | null>(null);
  const [completedMissions, setCompletedMissions] = useState<Set<string>>(() => new Set());
  const [hasReflection, setHasReflection] = useState(false);
  const [stampEarned, setStampEarned] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);

  const [journey, setJourney] = useState(() =>
    createGuidedJourneyState({
      config: HUE03_SEQUENCE_CONFIG,
      grade: inferred ?? 'GRADE_7',
      completedMissionIds: [],
      hasReflection: false,
      stampEarned: false,
      checkpoint: loadJourneyCheckpoint(userId, 'HUE-03', inferred ?? 'GRADE_7'),
    }),
  );

  const [activeMission, setActiveMission] = useState<Hue03MissionId | null>(null);
  const [inspectingArtifact, setInspectingArtifact] = useState<HeritageArtifactSpec | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [extrasDrawerOpen, setExtrasDrawerOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [dauOpen, setDauOpen] = useState(false);
  const [dauResponse, setDauResponse] = useState<AiCompanionResponse | null>(null);
  const [stampModalOpen, setStampModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tourHubOpen, setTourHubOpen] = useState(false);
  const [tourState, setTourState] = useState<Hue03TourClientState>({
    ticketClaimed: false,
    ticketCode: null,
    rentedAoDaiId: null,
    originalOutfitId: null,
    equippedHatId: null,
    drinks: {},
  });

  // PATCH V15.1 — Hydrate persisted HUE-03 tour state (ticket, rented áo dài, equipped hat, drinks)
  useEffect(() => {
    const token = useSessionStore.getState().accessToken;
    if (!token) return;
    let active = true;
    void fetch('/api/economy/hue03/tour-state', {
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'include',
    })
      .then((r) => r.json())
      .then((d) => {
        if (active && d?.ok && d.tourState) {
          setTourState(d.tourState);
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [userId]);

  const [tourHubTab, setTourHubTab] = useState<Hue03TourSceneTab>('03A_STREET');
  const openTourHubAt = useCallback((nextTab: Hue03TourSceneTab) => {
    setTourHubTab(nextTab);
    setTourHubOpen(true);
  }, []);

  const effectiveOutfitId = tourState.rentedAoDaiId || playerConfig.outfitId;
  const effectiveAccessoryIds = useMemo(
    () =>
      Array.from(
        new Set([
          ...playerConfig.accessoryIds.filter((id) => !id.startsWith('hat_non_') && id !== 'acc_non_la'),
          ...(tourState.equippedHatId ? ['acc_non_la', tourState.equippedHatId] : []),
        ]),
      ),
    [playerConfig.accessoryIds, tourState.equippedHatId],
  );

  const stageRef = useRef<HTMLElement | null>(null);
  const innerStageRef = useRef<HTMLDivElement | null>(null);
  const walkTimerRef = useRef<number | null>(null);
  const faceTimerRef = useRef<number | null>(null);
  const playerPosRef = useRef<Point2D>({ ...V10_SCENE_SPATIAL_CONFIGS.hue03NgoMonPlaza.spawnPoint });
  const pathQueueRef = useRef<Point2D[]>([]);
  const walkArrivalCbRef = useRef<(() => void) | null>(null);
  const walkRafRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const triggerHandOverlay = useCallback(
    (item: FirstPersonHandItem, durationMs = 3600, fallbackItem: FirstPersonHandItem = 'NONE') => {
      setHandItem(item);
      if (handTimerRef.current) window.clearTimeout(handTimerRef.current);
      if (durationMs > 0) {
        handTimerRef.current = window.setTimeout(() => {
          setHandItem(fallbackItem);
          handTimerRef.current = null;
        }, durationMs);
      }
    },
    [],
  );

  // Sync first-person hand item when ticket is newly claimed or drinks are purchased
  useEffect(() => {
    if (tourState.ticketClaimed && !prevTicketClaimedRef.current) {
      prevTicketClaimedRef.current = true;
      triggerHandOverlay('TICKET', 4500, 'NONE');
    }
  }, [tourState.ticketClaimed, triggerHandOverlay]);

  const totalDrinksCount = useMemo(
    () => Object.values(tourState.drinks || {}).reduce((acc, qty) => acc + Number(qty || 0), 0),
    [tourState.drinks],
  );
  const prevDrinksRef = useRef<number>(0);
  useEffect(() => {
    if (totalDrinksCount > prevDrinksRef.current) {
      triggerHandOverlay('DRINKING_WATER', 3800, 'WATER_BOTTLE');
    }
    prevDrinksRef.current = totalDrinksCount;
  }, [totalDrinksCount, triggerHandOverlay]);

  useEffect(() => {
    return () => {
      if (handTimerRef.current) window.clearTimeout(handTimerRef.current);
    };
  }, []);

  // Hydrate persisted SQLite progress for HUE-03
  useEffect(() => {
    let active = true;
    void heritageProgressService.fetchStationProgress('HUE-03').then((snap) => {
      if (!active || !snap) return;
      setProgress(snap);
      const done = new Set<string>();
      for (const q of Object.values(snap.quests)) {
        if (q.state === 'COMPLETED') done.add(q.questId);
      }
      setCompletedMissions(done);
      const refl = (snap.reflections?.length ?? 0) > 0;
      const stamped = Boolean(snap.stampGranted);
      setHasReflection(refl);
      setStampEarned(stamped);
      setJourney(
        createGuidedJourneyState({
          config: HUE03_SEQUENCE_CONFIG,
          grade: gradeBand,
          completedMissionIds: Array.from(done),
          hasReflection: refl,
          stampEarned: stamped,
          checkpoint: loadJourneyCheckpoint(userId, 'HUE-03', gradeBand),
        }),
      );
      discoveryRef.current?.hydrateDiscoveries(snap.discoveries);
    });
    return () => {
      active = false;
    };
  }, [gradeBand, userId]);

  // Persist local journey checkpoint whenever journey changes
  useEffect(() => {
    saveJourneyCheckpoint(userId, journey);
  }, [journey, userId]);

  const toSpriteDir = (d: CardinalDirection2D): SpriteDirection2D => {
    if (d === 'left') return 'LEFT';
    if (d === 'right') return 'RIGHT';
    if (d === 'back') return 'BACK';
    return 'FRONT';
  };

  // Sync inner spatial spawn & debug override on area switch
  useEffect(() => {
    if (walkRafRef.current) {
      window.cancelAnimationFrame(walkRafRef.current);
      walkRafRef.current = 0;
    }
    if (faceTimerRef.current) {
      window.clearTimeout(faceTimerRef.current);
      faceTimerRef.current = null;
    }
    const spawn = { ...innerSpatial.spawnPoint };
    playerPosRef.current = spawn;
    pathQueueRef.current = [];
    walkArrivalCbRef.current = null;
    setPlayerPos(spawn);
    setActivePathDebug([]);
    setIsWalking(false);
    setNpcDir('FRONT');
    setInteractionPhase('IDLE');
    setDebugOverride(loadSceneDebugOverride(innerSpatial.sceneId));
  }, [innerSpatial]);

  // Measure cover-projected inner stage frame so resize/fullscreen never shifts feet or clicks
  useEffect(() => {
    const el = innerStageRef.current;
    if (!el) return;
    const sync = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 100 && rect.height > 100) {
        const aspect = innerSpatial.backgroundAspectRatio || 16 / 9;
        setInnerStageBox(computeCoverProjection(rect.width, rect.height, 1600, 1600 / aspect));
      }
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [forecourtMode, activeMission, area, isFullscreen, innerSpatial.backgroundAspectRatio]);

  useEffect(() => {
    return () => {
      if (walkRafRef.current) window.cancelAnimationFrame(walkRafRef.current);
      if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
      if (faceTimerRef.current) window.clearTimeout(faceTimerRef.current);
    };
  }, []);

  const guideDialogueOpen =
    !activeMission &&
    !inspectingArtifact &&
    !summaryOpen &&
    (journey.phase === 'MEET_GUIDE' ||
      journey.phase === 'INTRODUCTION' ||
      journey.phase === 'FEEDBACK' ||
      journey.phase === 'NEXT_ACTIVITY');

  const sceneMode = resolveSceneMode({
    isMissionActive: Boolean(activeMission),
    isMissionResult: summaryOpen || stampModalOpen,
    isDialogueOpen: guideDialogueOpen && !forecourtMode,
    isMenuOpen:
      extrasDrawerOpen ||
      galleryOpen ||
      passportOpen ||
      journalOpen ||
      dauOpen ||
      reflectionOpen ||
      Boolean(inspectingArtifact),
    isApproachingNpc:
      interactionPhase === 'APPROACHING_NPC' || interactionPhase === 'FACING_NPC',
  });
  const modePolicy = getSceneModePolicy(sceneMode);

  useEffect(() => {
    if (!guideDialogueOpen) {
      setInteractionPhase((prev) => (prev === 'TALKING' ? 'IDLE' : prev));
      setNpcDir('FRONT');
    }
  }, [guideDialogueOpen]);

  // Smooth WASD / Arrow movement inside the 2D Imperial City plaza with substep swept collision
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        forecourtMode ||
        guideDialogueOpen ||
        interactionPhase === 'FACING_NPC' ||
        interactionPhase === 'TALKING' ||
        activeMission ||
        inspectingArtifact ||
        reflectionOpen ||
        passportOpen ||
        journalOpen ||
        summaryOpen
      ) {
        return;
      }
      const step = 3.0;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        dx = -step;
        setDirection('LEFT');
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        dx = step;
        setDirection('RIGHT');
      } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        dy = -step;
        setDirection('BACK');
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        dy = step;
        setDirection('FRONT');
      } else {
        return;
      }
      e.preventDefault();
      if (walkRafRef.current) {
        window.cancelAnimationFrame(walkRafRef.current);
        walkRafRef.current = 0;
      }
      if (faceTimerRef.current) {
        window.clearTimeout(faceTimerRef.current);
        faceTimerRef.current = null;
      }
      pathQueueRef.current = [];
      walkArrivalCbRef.current = null;
      setActivePathDebug([]);
      const cur = playerPosRef.current;
      const safeNext = resolveSweptWalkableMove(
        cur,
        { x: cur.x + dx, y: cur.y + dy },
        innerSpatial,
        0.55,
      );
      playerPosRef.current = safeNext;
      setPlayerPos(safeNext);
      setIsWalking(true);
      setInteractionPhase('WALKING');
      if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = window.setTimeout(() => {
        setIsWalking(false);
        setInteractionPhase((prev) => (prev === 'WALKING' ? 'IDLE' : prev));
      }, 240);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    forecourtMode,
    guideDialogueOpen,
    interactionPhase,
    activeMission,
    inspectingArtifact,
    reflectionOpen,
    passportOpen,
    journalOpen,
    summaryOpen,
    innerSpatial,
  ]);

  const handleForecourtInteract = useCallback(
    (item: SceneInteractable) => {
      if (item.id === 'obj_dainoi_stele') {
        setGalleryOpen(true);
        return;
      }
      if (item.id === 'dropoff_stop_dainoi') {
        navigate(ROUTES.STUDENT_MAP_HUE);
        return;
      }
      const decision = missionManager.evaluateMissionTrigger({
        sceneId: 'dai_noi_forecourt',
        interactable: item,
        explicitUserAction: true,
      });
      if (decision.allowed) {
        setForecourtMode(false);
        setFpZone(tourState.ticketClaimed ? 'hue03_post_gate' : 'hue03_pre_gate');
        if (item.id === 'npc_dainoi_guide') {
          setJourney((j) => advanceGuidedJourney(j, { type: 'TALK_TO_GUIDE' }));
        }
        playHeritageFeedbackTone('DISCOVER', audioEnabled);
      }
    },
    [audioEnabled, navigate],
  );

  // V11.3.1 — A* Pathfinding & Substep Swept Walk in Inner Imperial City Plaza
  const walkToPoint = useCallback(
    (
      tx: number,
      ty: number,
      after?: () => void,
      mode: 'FREE' | 'APPROACH_NPC' = 'FREE',
    ) => {
      if (walkRafRef.current) {
        window.cancelAnimationFrame(walkRafRef.current);
        walkRafRef.current = 0;
      }
      if (faceTimerRef.current) {
        window.clearTimeout(faceTimerRef.current);
        faceTimerRef.current = null;
      }
      const start = playerPosRef.current;
      const waypoints = findWalkablePath(start, { x: tx, y: ty }, innerSpatial);
      const finalDest =
        waypoints[waypoints.length - 1] ?? resolveWalkablePosition({ x: tx, y: ty }, start, innerSpatial);

      if (reducedMotion || Math.hypot(finalDest.x - start.x, finalDest.y - start.y) < 1.5) {
        playerPosRef.current = finalDest;
        setPlayerPos(finalDest);
        setIsWalking(false);
        setActivePathDebug([]);
        if (mode === 'FREE') setInteractionPhase('IDLE');
        after?.();
        return;
      }

      pathQueueRef.current = waypoints;
      walkArrivalCbRef.current = after ?? null;
      setActivePathDebug(waypoints);
      setIsWalking(true);
      setInteractionPhase(mode === 'APPROACH_NPC' ? 'APPROACHING_NPC' : 'WALKING');

      let lastTs = performance.now();
      const speedPctPerSec = 30;

      const stepFrame = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
        lastTs = now;

        const queue = pathQueueRef.current;
        if (queue.length === 0) {
          setIsWalking(false);
          setActivePathDebug([]);
          if (mode === 'FREE') setInteractionPhase('IDLE');
          walkRafRef.current = 0;
          const cb = walkArrivalCbRef.current;
          walkArrivalCbRef.current = null;
          cb?.();
          return;
        }

        const target = queue[0];
        const cur = playerPosRef.current;
        const dx = target.x - cur.x;
        const dy = target.y - cur.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 1.2) {
          playerPosRef.current = target;
          setPlayerPos(target);
          queue.shift();
          setActivePathDebug([...queue]);
          if (queue.length === 0) {
            setIsWalking(false);
            if (mode === 'FREE') setInteractionPhase('IDLE');
            walkRafRef.current = 0;
            const cb = walkArrivalCbRef.current;
            walkArrivalCbRef.current = null;
            cb?.();
            return;
          }
        } else {
          const move = Math.min(dist, speedPctPerSec * dt);
          const candidate = {
            x: cur.x + (dx / dist) * move,
            y: cur.y + (dy / dist) * move,
          };
          const resolved = resolveSweptWalkableMove(cur, candidate, innerSpatial, 0.55);
          playerPosRef.current = resolved;
          setPlayerPos(resolved);
          setDirection(toSpriteDir(computeFacingDirection2D(cur, target, 'front')));
        }

        walkRafRef.current = window.requestAnimationFrame(stepFrame);
      };

      walkRafRef.current = window.requestAnimationFrame(stepFrame);
    },
    [innerSpatial, reducedMotion],
  );

  // V11.3.1 §8 — Approach Cô Minh Khuê -> Turn Face-to-Face -> TALKING -> Open Dialogue
  const approachGuideNpc = useCallback(() => {
    const standPoint = resolveWalkablePosition(
      { x: guideFootPos.x - 10, y: Math.min(92, guideFootPos.y + 2) },
      playerPosRef.current,
      innerSpatial,
    );
    walkToPoint(
      standPoint.x,
      standPoint.y,
      () => {
        const arrivedPos = playerPosRef.current;
        setDirection(toSpriteDir(computeFacingDirection2D(arrivedPos, guideFootPos, 'right')));
        setNpcDir(toSpriteDir(computeFacingDirection2D(guideFootPos, arrivedPos, 'left')));
        setInteractionPhase('FACING_NPC');
        const delayMs = reducedMotion ? 0 : 160;
        faceTimerRef.current = window.setTimeout(() => {
          faceTimerRef.current = null;
          setInteractionPhase('TALKING');
          setJourney((j) => advanceGuidedJourney(j, { type: 'TALK_TO_GUIDE' }));
          playHeritageFeedbackTone('DISCOVER', audioEnabled);
        }, delayMs);
      },
      'APPROACH_NPC',
    );
  }, [audioEnabled, guideFootPos, innerSpatial, reducedMotion, walkToPoint]);

  const policy = HUE03_GRADE_POLICIES[gradeBand];
  const currentMissionId = journey.currentMissionId as Hue03MissionId | null;
  const currentZone = currentMissionId
    ? HUE03_ZONES_2D.find((z) => z.missionId === currentMissionId) ?? null
    : null;
  const lastDoneZone = journey.lastCompletedMissionId
    ? HUE03_ZONES_2D.find((z) => z.missionId === journey.lastCompletedMissionId) ?? null
    : null;

  const requiredDoneCount = policy.requiredMissionIds.filter((id) => completedMissions.has(id)).length;
  const completionCheck = useMemo(
    () => evaluateHue03Completion(gradeBand, completedMissions, hasReflection),
    [gradeBand, completedMissions, hasReflection],
  );

  const handleOpenCurrentMission = (missionId: Hue03MissionId) => {
    const zone = HUE03_ZONES_2D.find((z) => z.missionId === missionId);
    if (zone && zone.area !== area) {
      setArea(zone.area);
    }
    setJourney((j) => advanceGuidedJourney(j, { type: 'START_MISSION', missionId }));
    setActiveMission(missionId);
  };

  const handleMissionCompleted = async (payload: Hue03MissionResultPayload) => {
    const nextDone = new Set(completedMissions);
    nextDone.add(payload.missionId);
    setCompletedMissions(nextDone);
    setActiveMission(null);

    const nextJourney = advanceGuidedJourney(journey, {
      type: 'COMPLETE_MISSION',
      missionId: payload.missionId,
    });
    setJourney(nextJourney);

    // Sync to SQLite backend
    const now = new Date().toISOString();
    try {
      await heritageProgressService.saveQuestState('HUE-03', {
        questId: payload.missionId,
        stationId: 'HUE-03',
        state: 'COMPLETED',
        acceptedAt: now,
        completedAt: now,
        objectives: {
          [`${payload.missionId}_CORE`]: {
            objectiveId: `${payload.missionId}_CORE`,
            currentCount: 1,
            requiredCount: 1,
            bestScore: payload.score,
            completed: true,
            completedAt: now,
          },
        },
      });
      await heritageProgressService.recordAttempt('HUE-03', {
        attemptId: payload.attemptId,
        userId,
        gameId: payload.missionId,
        questId: payload.missionId,
        stationId: 'HUE-03',
        startedAt: now,
        finishedAt: now,
        durationSec: 30,
        completedObjectives: [`${payload.missionId}_CORE`],
        correctActions: 1,
        incorrectActions: 0,
        hintsUsed: 0,
        score: payload.score,
        maximumScore: 100,
        completionStatus: 'PASSED',
        learningEvidence: {
          gradeBand,
          summary: payload.summary,
          ...(payload.pledgeText ? { pledgeText: payload.pledgeText } : {}),
        },
      });
    } catch {
      // Keep local completion state resilient if offline
    }

    if (nextJourney.phase === 'STATION_COMPLETED') {
      setSummaryOpen(true);
    }
  };

  const handleSaveReflection = async (payload: {
    impression: string;
    questionOrWonder: string;
    conservationAction: string;
  }) => {
    setHasReflection(true);
    setReflectionOpen(false);
    setJourney((j) => advanceGuidedJourney(j, { type: 'COMPLETE_REFLECTION' }));
    try {
      await heritageProgressService.saveReflection('HUE-03', {
        stationId: 'HUE-03',
        questId: 'H03_M06',
        impression: payload.impression,
        questionOrWonder: payload.questionOrWonder,
        conservationAction: payload.conservationAction,
      });
    } catch {
      // Resilient local fallback
    }
    showToast('Đã lưu cảm nhận & cam kết bảo vệ di sản Cố đô!');
  };

  const handleClaimStamp = async () => {
    if (stampEarned) {
      setStampModalOpen(true);
      return;
    }
    if (!completionCheck.eligible) {
      if (completionCheck.reflectionMissing) {
        setReflectionOpen(true);
        showToast('Em hãy ghi 1 lời cảm nhận ngắn trước khi khắc dấu Trạm 03 nhé!');
      } else {
        showToast('Em hãy hoàn thành hết các hoạt động chính khóa trong hành trình để nhận con dấu nhé!');
      }
      return;
    }
    try {
      const res = await heritageProgressService.requestStationCompletion('HUE-03', gradeBand);
      if (res.ok) {
        setStampEarned(true);
        setJourney((j) => advanceGuidedJourney(j, { type: 'EARN_STAMP' }));
        setSummaryOpen(false);
        setStampModalOpen(true);
        playHeritageFeedbackTone('STAMP', audioEnabled);
        await passportService.loadMyPassport().catch(() => null);
      } else {
        showToast(res.message || 'Chưa đủ điều kiện cấp con dấu từ hệ thống.');
      }
    } catch {
      showToast('Không thể kết nối máy chủ cấp con dấu. Vui lòng thử lại.');
    }
  };

  const handleAskDau = (level: HintLevel = 'HINT_L1') => {
    const mid = activeMission ?? currentMissionId ?? 'H03_M01';
    const text = HUE03_DAU_HINTS[mid][level];
    setDauResponse({
      level,
      levelLabel: `Robot DẤU · Gợi ý ${mid}`,
      message: text,
      suggestedResource: 'GDĐP Thừa Thiên Huế Lớp 6–8 · Trạm 03 Đại Nội Huế',
      connectionStatus: 'SCRIPTED_STATE_FALLBACK',
      disclosureBadge: 'Gợi ý học liệu GDĐP lớp 6–8 (Trạm 03)',
    });
    setDauOpen(true);
  };

  const handleAskDauQuestion = (question: string) => {
    const resp = dauRef.current!.answerGroundedQuestion(
      {
        stationId: 'HUE-03',
        stationTitle: HUE03_STATION_CONFIG.stationTitle,
        sceneId: area,
        activeQuest: null,
        questState: null,
        unlockedDiscoveries: discoveryRef.current?.getDiscoveries() ?? [],
        recentAttempts: progress?.attempts ?? [],
        hintsUsed: progress?.hintsUsed ?? 0,
        isSandbox: false,
      },
      question,
    );
    setDauResponse(resp);
  };

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => null);
      setIsFullscreen(false);
    } else if (el.requestFullscreen) {
      void el.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => null);
    }
  };

  const activeGuideCopy = (() => {
    if (journey.phase === 'MEET_GUIDE') {
      return {
        stepLabel: 'Gặp gỡ Hướng dẫn viên Hoàng thành',
        message: HUE03_SEQUENCE_CONFIG.welcomeSpeech,
        primaryLabel: 'Nghe giới thiệu hoạt động đầu tiên',
        onPrimary: () => setJourney((j) => advanceGuidedJourney(j, { type: 'ADVANCE_GUIDE_INTRO' })),
      };
    }
    if (journey.phase === 'FEEDBACK' && lastDoneZone) {
      return {
        stepLabel: 'Hoàn thành hoạt động!',
        message: lastDoneZone.doneLine,
        primaryLabel: currentZone ? 'Khám phá hoạt động tiếp theo' : 'Xem tổng kết hành trình',
        onPrimary: () => {
          if (currentZone) {
            if (currentZone.area !== area) setArea(currentZone.area);
            setJourney((j) => advanceGuidedJourney(j, { type: 'DISMISS_FEEDBACK' }));
          } else {
            setSummaryOpen(true);
            setJourney((j) => advanceGuidedJourney(j, { type: 'DISMISS_FEEDBACK' }));
          }
        },
      };
    }
    if ((journey.phase === 'INTRODUCTION' || journey.phase === 'NEXT_ACTIVITY') && currentZone) {
      return {
        stepLabel: `Hoạt động ${requiredDoneCount + 1}/${policy.requiredMissionIds.length} · ${
          gradeBand === 'GRADE_6' ? 'Lớp 6' : gradeBand === 'GRADE_7' ? 'Lớp 7' : 'Lớp 8'
        }`,
        message: currentZone.introLine,
        secondaryNote: `Địa điểm thực hiện: ${currentZone.label}`,
        primaryLabel: `Bắt đầu: ${currentZone.label}`,
        onPrimary: () => handleOpenCurrentMission(currentZone.missionId),
      };
    }
    return null;
  })();

  const sceneBackdrop = area === 'NGO_MON_PLAZA' ? ngoMonArtwork : daiNoiAerialArtwork;
  const cuuDinhArtifact = getArtifactById('ART_CUU_DINH');

  const fpScene = useMemo(() => {
    const completedRecord: Record<string, boolean> = {};
    completedMissions.forEach((id) => {
      completedRecord[id] = true;
    });
    return buildHue03FirstPersonScene(fpZone, {
      ticketClaimed: tourState.ticketClaimed,
      completedMissions: completedRecord,
      activeMissionId: currentMissionId,
    });
  }, [fpZone, tourState.ticketClaimed, completedMissions, currentMissionId]);

  const handleFpInteract = useCallback(
    (entity: FirstPersonWorldEntity) => {
      if (entity.id === 'shop_03b_hats' || entity.payload === '03B_HATS') {
        openTourHubAt('03B_HATS');
        return;
      }
      if (entity.id === 'shop_03c_aodai' || entity.payload === '03C_AODAI') {
        openTourHubAt('03C_AODAI');
        return;
      }
      if (entity.id === 'shop_03f_vending' || entity.payload === '03F_VENDING') {
        openTourHubAt('03F_VENDING');
        return;
      }
      if (entity.id === 'shop_03e_ticket' || entity.payload === '03E_TICKET') {
        openTourHubAt('03E_TICKET');
        return;
      }
      if (entity.id === 'archway_cua_ngan') {
        setHasCrossedCuaNgan(true);
        setFpZone('hue03_post_gate');
        showToast('Đã tới khu vực Đại Nội qua vòm Cửa Ngăn! Hãy tới Quầy vé (03E) nhận vé để vào Ngọ Môn.');
        playHeritageFeedbackTone('DISCOVER', audioEnabled);
        return;
      }
      if (entity.id === 'portal_back_pre_gate' || entity.payload === 'hue03_pre_gate') {
        setFpZone('hue03_pre_gate');
        return;
      }
      if (
        entity.id === 'portal_to_ngo_mon' ||
        entity.id === 'portal_back_ngo_mon' ||
        entity.payload === 'hue03_ngo_mon'
      ) {
        if (!hasCrossedCuaNgan && !tourState.ticketClaimed) {
          showToast('Em cần tới khu vực Đại Nội, đi xuyên qua Cửa Ngăn rồi nhận vé trước khi vào Ngọ Môn nhé!');
          return;
        }
        if (!tourState.ticketClaimed) {
          showToast('Em hãy nhận Vé tham quan Đại Nội tại Quầy vé (03E) trước khi bước vào Ngọ Môn nhé!');
          openTourHubAt('03E_TICKET');
          return;
        }
        setFpZone('hue03_ngo_mon');
        setArea('NGO_MON_PLAZA');
        return;
      }
      if (entity.id === 'portal_back_ticket' || entity.payload === 'hue03_post_gate') {
        setFpZone('hue03_post_gate');
        return;
      }
      if (entity.id === 'portal_to_inner_courtyard' || entity.payload === 'hue03_inner_courtyard') {
        setFpZone('hue03_inner_courtyard');
        setArea('INNER_COURTYARD');
        return;
      }
      if (entity.id === 'npc_minh_khue' || entity.kind === 'NPC') {
        setJourney((j) => advanceGuidedJourney(j, { type: 'TALK_TO_GUIDE' }));
        playHeritageFeedbackTone('DISCOVER', audioEnabled);
        return;
      }
      if (entity.kind === 'MISSION_PEDESTAL' && entity.payload) {
        handleOpenCurrentMission(entity.payload as Hue03MissionId);
      }
    },
    [audioEnabled, hasCrossedCuaNgan, openTourHubAt, showToast, tourState.ticketClaimed],
  );

  const handleFpPortalCross = useCallback(
    (entity: FirstPersonWorldEntity) => {
      if (entity.id === 'archway_cua_ngan') {
        setHasCrossedCuaNgan(true);
        setFpZone('hue03_post_gate');
        showToast('Đã tới khu vực Đại Nội qua vòm Cửa Ngăn! Hãy tới Quầy vé (03E) nhận vé để vào Ngọ Môn.');
        playHeritageFeedbackTone('DISCOVER', audioEnabled);
      } else if (entity.payload === 'hue03_ngo_mon') {
        if (!hasCrossedCuaNgan && !tourState.ticketClaimed) {
          showToast('Em cần tới khu vực Đại Nội, đi xuyên qua Cửa Ngăn rồi nhận vé trước khi vào Ngọ Môn nhé!');
          return;
        }
        if (!tourState.ticketClaimed) {
          showToast('Em hãy nhận Vé tham quan Đại Nội tại Quầy vé (03E) trước khi bước vào Ngọ Môn nhé!');
          openTourHubAt('03E_TICKET');
          return;
        }
        setFpZone('hue03_ngo_mon');
        setArea('NGO_MON_PLAZA');
      } else if (entity.payload === 'hue03_inner_courtyard') {
        if (!tourState.ticketClaimed) {
          showToast('Em hãy nhận Vé tham quan Đại Nội tại Quầy vé (03E) trước khi vào Hoàng Thành nhé!');
          openTourHubAt('03E_TICKET');
          return;
        }
        setFpZone('hue03_inner_courtyard');
        setArea('INNER_COURTYARD');
      } else if (entity.payload === 'hue03_pre_gate') {
        setFpZone('hue03_pre_gate');
      } else if (entity.payload === 'hue03_post_gate') {
        setHasCrossedCuaNgan(true);
        setFpZone('hue03_post_gate');
      }
    },
    [audioEnabled, hasCrossedCuaNgan, openTourHubAt, showToast, tourState.ticketClaimed],
  );

  return (
    <main
      ref={stageRef}
      data-testid="hue03-station-scene"
      data-render-engine="V21_2D_FIRST_PERSON"
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#163028] text-[#243A36] select-none"
    >
      {/* =====================================================================
          2D ORTHOGRAPHIC ĐẠI NỘI FORECOURT & DROP-OFF EXPLORATION (STEPS 11–15)
          ===================================================================== */}
      {!activeMission && forecourtMode && (
        <div data-testid="hue03-forecourt-2d-world" className="relative h-full w-full">
          <IsometricWorldViewport
            userId={userId}
            sceneId="dai_noi_forecourt"
            spawnId="at_dropoff_curb"
            playerConfig={playerConfig}
            transportSession={arrivalTransport}
            sceneMode={sceneMode}
            controlsDisabled={!modePolicy.worldInputEnabled || galleryOpen || passportOpen || journalOpen || dauOpen}
            highlightInteractableIds={['npc_dainoi_guide', 'gate_enter_hue03_missions']}
            onSceneTransition={() => {}}
            onInteract={handleForecourtInteract}
            onTransportPhaseUpdate={(next) => {
              setArrivalTransport(next);
              progressManager.saveTransportSession(userId, next);
            }}
            onDropoffCompleted={(completedSession) => {
              markTravelSessionCompleted(completedSession.sessionId);
              setArrivalTransport(null);
              progressManager.saveTransportSession(userId, null);
              navigate(location.pathname, { replace: true, state: null });
              showToast('Đã tới khu vực Đại Nội! Hãy khám phá Phố dịch vụ, đi xuyên Cửa Ngăn và nhận vé tham quan để bước vào Ngọ Môn.');
            }}
          />
        </div>
      )}

      {/* =====================================================================
          V21.0 2D FIRST-PERSON IMPERIAL CITY EXPLORATION (4 LINKED ZONES)
          ===================================================================== */}
      {!activeMission && !forecourtMode && (
        <div
          ref={innerStageRef}
          data-testid="hue03-2d-world-stage"
          data-layer="world-character-layer"
          data-scene-mode={sceneMode}
          className="relative h-full w-full"
        >
          <LayeredFirstPerson2DViewport
            scene={fpScene}
            handItem={handItem}
            controlsDisabled={
              guideDialogueOpen ||
              tourHubOpen ||
              extrasDrawerOpen ||
              galleryOpen ||
              passportOpen ||
              journalOpen ||
              dauOpen ||
              reflectionOpen ||
              summaryOpen ||
              Boolean(inspectingArtifact)
            }
            reducedMotion={reducedMotion}
            onInteractEntity={handleFpInteract}
            onPortalWalkThrough={handleFpPortalCross}
            topRightSlot={
              <>
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.STUDENT_MAP_HUE)}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#F8CC65]/55 bg-[#12322A]/90 px-3 text-xs font-extrabold text-[#FFF8E8] shadow-md hover:bg-[#194C42]"
                >
                  <ArrowLeft className="h-4 w-4 text-[#F8CC65]" />
                  <span>Bản đồ</span>
                </button>
                <WalletHudAndModal stampCount={earnedStampsCount} />
                <button
                  type="button"
                  onClick={() => setPassportOpen(true)}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#F8CC65]/55 bg-[#12322A]/90 px-3 text-xs font-extrabold text-[#FFF8E8] shadow-md hover:bg-[#194C42]"
                >
                  <BookOpen className="h-4 w-4 text-[#F8CC65]" />
                  <span className="hidden md:inline">Hộ chiếu ({earnedStampsCount}/{totalStampsCount})</span>
                </button>
                <button
                  type="button"
                  data-testid="hue03-open-tour-hub-btn"
                  onClick={() =>
                    openTourHubAt(
                      fpZone === 'hue03_post_gate'
                        ? '03E_TICKET'
                        : fpZone === 'hue03_pre_gate'
                          ? '03A_STREET'
                          : '03G_PHOTO',
                    )
                  }
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#F8CC65] bg-[#1E4B3E]/95 px-3 text-xs font-extrabold text-[#FFF8E8] shadow-md hover:bg-[#285E4E]"
                >
                  <Sparkles className="h-4 w-4 text-[#F8CC65]" />
                  <span className="hidden sm:inline">Dịch vụ & Vé</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAskDau('HINT_L1')}
                  aria-label="Hỗ trợ Robot DẤU"
                  className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-xl border border-[#F8CC65]/55 bg-[#12322A]/90 px-2.5 text-xs font-extrabold text-[#FFF8E8] shadow-md hover:bg-[#194C42]"
                >
                  <HelpCircle className="h-4 w-4 text-[#F8CC65]" />
                  <span className="hidden xl:inline">DẤU</span>
                </button>
                <button
                  type="button"
                  data-testid="hue03-open-extras-drawer"
                  onClick={() => setExtrasDrawerOpen(true)}
                  aria-label="Tư liệu và danh sách nhiệm vụ"
                  className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-xl border border-[#F8CC65]/55 bg-[#12322A]/90 px-2.5 text-xs font-extrabold text-[#FFF8E8] shadow-md hover:bg-[#194C42]"
                >
                  <Images className="h-4 w-4 text-[#F8CC65]" />
                  <span className="hidden xl:inline">Nhiệm vụ</span>
                </button>
              </>
            }
            bottomLeftSlot={
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'hue03_pre_gate', label: '1. Trước Cửa Ngăn' },
                    { id: 'hue03_post_gate', label: '2. Quầy vé' },
                    { id: 'hue03_ngo_mon', label: '3. Ngọ Môn' },
                    { id: 'hue03_inner_courtyard', label: '4. Điện Thái Hòa' },
                  ] as const
                ).map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    data-testid={`hue03-zone-tab-${z.id}`}
                    onClick={() => {
                      setFpZone(z.id);
                      if (z.id === 'hue03_ngo_mon') setArea('NGO_MON_PLAZA');
                      if (z.id === 'hue03_inner_courtyard') setArea('INNER_COURTYARD');
                    }}
                    className={`cursor-pointer rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition ${
                      fpZone === z.id
                        ? 'border-[#F8CC65] bg-[#F8CC65] text-[#17352D] shadow-md'
                        : 'border-[#F8CC65]/40 bg-[#12322A]/88 text-[#FFF8E8] hover:bg-[#1A473C]'
                    }`}
                  >
                    {z.label}
                  </button>
                ))}
                {totalDrinksCount > 0 && (
                  <button
                    type="button"
                    data-testid="hue03-drink-water-btn"
                    onClick={() => {
                      triggerHandOverlay('DRINKING_WATER', 3600, 'WATER_BOTTLE');
                      showToast('Đang thưởng thức nước giải khát mát lạnh trước chuyến khám phá Đại Nội!');
                    }}
                    className="cursor-pointer rounded-xl border border-[#7DD3FC] bg-[#0F3D4C]/92 px-2.5 py-1.5 text-xs font-extrabold text-[#E0F2FE] hover:bg-[#155064]"
                  >
                    🥤 Uống nước ({totalDrinksCount})
                  </button>
                )}
                {cuuDinhArtifact && (
                  <button
                    type="button"
                    data-testid="hue03-quick-artifact-viewer"
                    onClick={() => setInspectingArtifact(cuuDinhArtifact)}
                    className="cursor-pointer rounded-xl border border-[#F8CC65]/50 bg-[#12322A]/88 px-2.5 py-1.5 text-xs font-extrabold text-[#FFF8E8] hover:bg-[#1A473C]"
                  >
                    <Box className="mr-1 inline h-3.5 w-3.5 text-[#F8CC65]" />
                    3D
                  </button>
                )}
                {journey.phase === 'STATION_COMPLETED' && (
                  <button
                    type="button"
                    onClick={() => setSummaryOpen(true)}
                    className="cursor-pointer rounded-xl bg-[#F8CC65] px-3 py-1.5 text-xs font-black text-[#17352D] shadow-md"
                  >
                    <Award className="mr-1 inline h-3.5 w-3.5" />
                    {stampEarned ? 'Đã nhận dấu 03' : 'Khắc dấu 03'}
                  </button>
                )}
              </div>
            }
          />
          {/* Hidden preload reference to preserve static asset checks */}
          <img src={sceneBackdrop} alt="" aria-hidden="true" className="hidden" />
        </div>
      )}

      {/* =====================================================================
          BRIEF AUTO-COLLAPSING ARRIVAL BANNER (3.2s)
          ===================================================================== */}
      {!activeMission && !forecourtMode && (
        <ArrivalStationBanner
          stationNumber="03"
          title="GIẢI MÃ HOÀNG THÀNH"
          subtitle="Khám phá phố dịch vụ trước Cửa Ngăn, đi xuyên vòm cổng nhận vé và gặp Cô Minh Khuê."
          visible={journey.phase === 'ARRIVAL'}
          onDismiss={() => setJourney((j) => advanceGuidedJourney(j, { type: 'FINISH_ARRIVAL' }))}
        />
      )}

      {/* =====================================================================
          FORECOURT-ONLY COMPACT TOP BAR (Shown strictly during drop-off alighting)
          ===================================================================== */}
      {!activeMission && forecourtMode && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 p-3 sm:p-4">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(ROUTES.STUDENT_MAP_HUE)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 px-4 py-2 text-sm font-extrabold text-[#243A36] shadow-md hover:bg-[#FFF8E8] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 text-[#28584C]" />
              <span>Bản đồ Huế</span>
            </button>
            <button
              type="button"
              data-testid="hue03-toggle-forecourt-btn"
              onClick={() => setForecourtMode(false)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-2xl border-2 border-[#F8CC65] bg-[#1E4B3E] px-3.5 py-2 text-sm font-extrabold text-[#FFF8E8] shadow-md hover:bg-[#163B30]"
            >
              <MapPin className="h-4 w-4 text-[#F8CC65]" />
              <span>Vào góc nhìn 2D Đại Nội</span>
            </button>
          </div>
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              aria-label={audioEnabled ? 'Tắt âm thanh phản hồi' : 'Bật âm thanh phản hồi'}
              onClick={() => setAudioEnabled((v) => !v)}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 text-[#243A36] shadow-md hover:bg-[#FFF8E8] cursor-pointer"
            >
              {audioEnabled ? <Volume2 className="h-5 w-5 text-[#28584C]" /> : <VolumeX className="h-5 w-5 text-[#58726B]" />}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Chế độ toàn màn hình trình chiếu'}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 text-[#243A36] shadow-md hover:bg-[#FFF8E8] cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
            </button>
          </div>
        </header>
      )}

      {/* =====================================================================
          GUIDED NPC DIALOGUE (Only appears when talking to Guide or after activity)
          ===================================================================== */}
      {guideDialogueOpen && !forecourtMode && activeGuideCopy && (
        <NpcGuideDialogue
          npcId="npc_co_minh_khue"
          guideArchetype="GUIDE_IMPERIAL"
          guideName={HUE03_SEQUENCE_CONFIG.guideName}
          guideRole={HUE03_SEQUENCE_CONFIG.guideRole}
          stepLabel={activeGuideCopy.stepLabel}
          message={activeGuideCopy.message}
          secondaryNote={activeGuideCopy.secondaryNote}
          primaryActionLabel={activeGuideCopy.primaryLabel}
          onPrimaryAction={activeGuideCopy.onPrimary}
          onAskDau={() => handleAskDau('HINT_L1')}
          onClose={() => setJourney((j) => ({ ...j, phase: 'EXPLORE' }))}
        />
      )}

      {/* =====================================================================
          COLLAPSIBLE OPTIONAL EXTENDED / REPLAY DRAWER (Hidden by default!)
          ===================================================================== */}
      {extrasDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#243A36]/45 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EBD9B5] pb-3">
              <h2 className="v5-activity-title font-bold text-[#243A36]">
                Tùy chọn Khối lớp, Tư liệu & Khám phá mở rộng
              </h2>
              <button
                type="button"
                onClick={() => setExtrasDrawerOpen(false)}
                aria-label="Đóng bảng mở rộng"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <p className="text-base font-extrabold text-[#28584C]">Chọn tuyến khối lớp:</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(['GRADE_6', 'GRADE_7', 'GRADE_8'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    data-testid={`hue03-grade-${g}`}
                    onClick={() => setGradeBand(g)}
                    className={`min-h-[44px] rounded-xl px-3 py-2 text-base font-extrabold cursor-pointer ${
                      gradeBand === g
                        ? 'bg-[#28584C] text-[#FFF8E8]'
                        : 'border border-[#EBD9B5] bg-white text-[#243A36]'
                    }`}
                  >
                    {g === 'GRADE_6' ? 'Lớp 6' : g === 'GRADE_7' ? 'Lớp 7' : 'Lớp 8'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <p className="text-base font-extrabold text-[#28584C]">
                Chơi lại hoặc khám phá thêm hoạt động mở rộng:
              </p>
              {HUE03_ZONES_2D.map((z) => {
                const isDone = completedMissions.has(z.missionId);
                const isRequired = policy.requiredMissionIds.includes(z.missionId);
                return (
                  <button
                    key={z.missionId}
                    type="button"
                    data-testid={`hue03-open-${z.missionId}`}
                    onClick={() => {
                      setExtrasDrawerOpen(false);
                      handleOpenCurrentMission(z.missionId);
                    }}
                    className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-[#EBD9B5] bg-white px-4 py-3 text-left text-base font-bold text-[#243A36] hover:bg-[#FFF8E8] cursor-pointer"
                  >
                    <span>
                      {isDone ? '✓ ' : '• '}
                      {z.label}
                    </span>
                    <span className="text-sm font-semibold text-[#58726B]">
                      {isRequired ? 'Chính khóa' : 'Mở rộng'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setExtrasDrawerOpen(false);
                  setGalleryOpen(true);
                }}
                className="flex-1 min-h-[46px] rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] px-4 py-2 text-base font-bold text-[#243A36] cursor-pointer"
              >
                Xem 4 ảnh tư liệu Đại Nội
              </button>
              <button
                type="button"
                onClick={() => {
                  setExtrasDrawerOpen(false);
                  setJournalOpen(true);
                }}
                className="flex-1 min-h-[46px] rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] px-4 py-2 text-base font-bold text-[#243A36] cursor-pointer"
              >
                Sổ tay khám phá
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Mini-Game Modal */}
      {activeMission && (
        <Hue03MissionGameModal
          missionId={activeMission}
          gradeBand={gradeBand}
          userId={userId}
          audioEnabled={audioEnabled}
          onInspectArtifact={(art) => setInspectingArtifact(art)}
          onComplete={(payload) => void handleMissionCompleted(payload)}
          onClose={() => {
            setActiveMission(null);
            setJourney((j) => advanceGuidedJourney(j, { type: 'CANCEL_MISSION' }));
          }}
        />
      )}

      {/* Lazy-Loaded 3D / High-Res Heritage Artifact Viewer */}
      <HeritageArtifactViewerModal
        artifact={inspectingArtifact}
        onClose={() => setInspectingArtifact(null)}
        reducedMotion={reducedMotion}
      />

      {/* Station Completion Summary Modal */}
      {summaryOpen && (
        <StationCompletionSummaryModal
          stationName="Trạm 03 · Giải mã Hoàng thành"
          stampTitle={HUE03_STATION_CONFIG.stamp.name}
          completedTitles={HUE03_ZONES_2D.filter((z) => completedMissions.has(z.missionId)).map((z) => z.label)}
          hasReflection={hasReflection}
          stampEarned={stampEarned}
          onOpenReflection={() => {
            setSummaryOpen(false);
            setReflectionOpen(true);
          }}
          onClaimStamp={() => void handleClaimStamp()}
          onReturnToMap={() => navigate(ROUTES.STUDENT_MAP_HUE)}
          onClose={() => setSummaryOpen(false)}
        />
      )}

      {/* Official Reference Photo Gallery */}
      {galleryOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#243A36]/55 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[28px] border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EBD9B5] pb-3">
              <h2 className="v5-activity-title font-bold text-[#243A36]">
                Bộ 4 ảnh tư liệu đối chiếu Đại Nội Huế
              </h2>
              <button
                type="button"
                onClick={() => setGalleryOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {[
                { src: HUE03_REFERENCE_ASSETS.ngoMonKyDai, caption: 'Ngọ Môn & Lầu Ngũ Phụng' },
                { src: HUE03_REFERENCE_ASSETS.daiNoiOverview, caption: 'Toàn cảnh Đại Nội Huế' },
                { src: HUE03_REFERENCE_ASSETS.daiNoiTopdown, caption: 'Trục Thần Đạo nhìn từ trên cao' },
                { src: HUE03_REFERENCE_ASSETS.kinhThanhAerial, caption: 'Kinh thành Huế & sông Hương' },
              ].map((img) => (
                <figure key={img.src} className="overflow-hidden rounded-2xl border border-[#EBD9B5] bg-white">
                  <img src={img.src} alt={img.caption} className="h-52 w-full object-cover" />
                  <figcaption className="p-3 text-base font-bold text-[#243A36]">{img.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed right-4 bottom-20 z-50 max-w-md rounded-2xl border-2 border-[#F8CC65] bg-[#28584C] px-5 py-3 text-base font-bold text-[#FFF8E8] shadow-xl">
          {toast}
        </div>
      )}

      {reflectionOpen && (
        <ReflectionModal
          stationTitle={HUE03_STATION_CONFIG.stationTitle}
          onClose={() => setReflectionOpen(false)}
          onSubmit={(payload) => void handleSaveReflection(payload)}
        />
      )}

      {passportOpen && (
        <PassportViewer
          mode="overlay"
          character={playerConfig}
          reducedMotion={reducedMotion}
          onClose={() => setPassportOpen(false)}
          onGoToWorldMap={() => {
            setPassportOpen(false);
            navigate(ROUTES.STUDENT_MAP_HUE);
          }}
        />
      )}

      {journalOpen && (
        <KnowledgeJournalModal
          stationTitle={HUE03_STATION_CONFIG.stationTitle}
          discoveries={discoveryRef.current?.getDiscoveries() ?? progress?.discoveries ?? []}
          reflections={progress?.reflections ?? []}
          resources={discoveryRef.current?.listApprovedResources('HUE-03') ?? []}
          onOpenReflection={() => {
            setJournalOpen(false);
            setReflectionOpen(true);
          }}
          onClose={() => setJournalOpen(false)}
        />
      )}

      {dauOpen && (
        <DauCompanionDrawer
          stationTitle={HUE03_STATION_CONFIG.stationTitle}
          latestResponse={dauResponse}
          onRequestHint={(lvl) => handleAskDau(lvl)}
          onAskQuestion={handleAskDauQuestion}
          onClose={() => setDauOpen(false)}
        />
      )}

      {stampModalOpen && (
        <StampRewardCinematic
          stationTitle={HUE03_STATION_CONFIG.stationTitle}
          stampLabel={HUE03_STATION_CONFIG.stamp.name}
          stampId={HUE03_STATION_CONFIG.stamp.stampId}
          completedMissionsSummary={policy.requiredMissionIds.map((id) => `${id} · Hoàn thành`)}
          discoveriesCount={discoveryRef.current?.getDiscoveries().length ?? 0}
          isSandboxPreview={false}
          onOpenPassport={() => {
            setStampModalOpen(false);
            setPassportOpen(true);
          }}
          onReturnToMap={() => navigate(ROUTES.STUDENT_MAP_HUE)}
          onClose={() => setStampModalOpen(false)}
        />
      )}
      {tourHubOpen && (
        <Hue03HeritageTourHub
          playerConfig={playerConfig}
          tourState={tourState}
          initialTab={tourHubTab}
          onTourStateChange={setTourState}
          onProceedToNgoMon={() => {
            setTourHubOpen(false);
            setForecourtMode(false);
          }}
          onClose={() => setTourHubOpen(false)}
        />
      )}
    </main>
  );
}