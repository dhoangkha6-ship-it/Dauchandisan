import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Compass,
  HelpCircle,
  ListChecks,
  X,
} from 'lucide-react';
import { LayeredFirstPerson2DViewport } from '../../../world/LayeredFirstPerson2DViewport';
import {
  buildStationFirstPersonScene,
  type FirstPersonWorldEntity,
} from '../../../world/v21FirstPersonScenes';
import hue04Backdrop from '../../../assets/images/hue04_archive_gallery_v2_1796725439381.jpg';
import hue05Backdrop from '../../../assets/images/hue05_lang_sinh_workshop_v2_1796725440623.jpg';
import hue06Backdrop from '../../../assets/images/hue06_nha_ruong_cultural_v2_1796725441123.jpg';
import hue07Backdrop from '../../../assets/images/hue07_hue_nature_vista_v2_1796725440972.jpg';
import {
  ChibiSprite2D,
  type SpriteArchetype2D,
  type SpriteDirection2D,
} from '../../../components/character2d/ChibiSprite2D';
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
  type SceneSpatialMetadata,
} from '../../core/scenes/WorldScaleSystem';
import {
  canUseSceneDebug,
  computeCoverProjection,
  loadSceneDebugOverride,
  type CoverProjectionMetrics,
} from '../../../world/SceneDebugManager';
import { SceneDebugControlPanel } from '../../../world/components/SceneDebugOverlay';
import { getSceneModePolicy, resolveSceneMode } from '../../../world/SceneMode';
import type { NpcInteractionLifecycle, SceneDebugOverride } from '../../../world/types';
import { getMissionVisualCue } from '../visuals/heritageVisualRegistry';
import { HeritageMotifIcon } from '../visuals/HeritageVisualCueCard';
import { ROUTES } from '../../../constants/routes';
import type { CharacterConfigModel } from '../../../features/character';
import { PassportViewer, passportService } from '../../../features/passport';
import { usePassportStore } from '../../../stores/passportStore';
import { useSessionStore } from '../../../stores/sessionStore';
import { inferStudentGradeFromClassCode } from '../../curriculum/curriculumRepository';
import { GRADE_LABELS, type CurriculumGradeLevel } from '../../curriculum/curriculumTypes';
import { AiLearningCompanion } from '../../core/ai/AiLearningCompanion';
import { DauCompanionDrawer } from '../../core/ai/DauCompanionDrawer';
import { HeritageAudioEngine } from '../../core/audio/HeritageAudioEngine';
import { DiscoveryAndKnowledgeSystem } from '../../core/discovery/DiscoverySystem';
import { KnowledgeJournalModal } from '../../core/discovery/KnowledgeJournalModal';
import { GameplayEventBus } from '../../core/gameplay/GameplayEventBus';
import {
  ArrivalStationBanner,
  NpcGuideDialogue,
  StationCompletionSummaryModal,
} from '../../core/journey/GuidedJourneyUI';
import {
  computeSequentialMissionStatuses,
  findNextRequiredMissionId,
} from '../../core/journey/missionSequenceController';
import { heritageProgressService } from '../../core/progress/HeritageProgressService';
import { HeritageGameplayHUD } from '../components/HeritageGameplayHUD';
import { FullscreenMissionPlayer } from '../components/FullscreenMissionPlayer';
import { getV21MissionAsset } from '../../../world/v21AssetPipeline';
import { GradeLearningBadge, SourceCitationButton } from '../components/SourceCitationButton';
import { SocialAndPresenceOverlay } from '../../../features/social/SocialAndPresenceOverlay';
import type {
  AiCompanionResponse,
  AudioChannelSettings,
  HintLevel,
  StationProgressSnapshot,
} from '../types/heritageGameplay.types';
import { CulturalCardEditorGame } from '../minigames/CulturalCardEditorGame';
import { PaintingWorkshopGame } from '../minigames/PaintingWorkshopGame';
import {
  CategorySortingGame,
  ChartDataLabGame,
  HotspotMatchingGame,
  MissionStaticHintBar,
  ScenarioDecisionGame,
  SequenceTimelineGame,
} from '../minigames/SharedInteractiveGames';
import { SustainableCityBuilderGame } from '../minigames/SustainableCityBuilderGame';
import type {
  IsometricStationThemeSpec,
  MissionCompletionResult,
  SharedMissionSpec,
} from '../minigames/sharedGameTypes';

const THEME_PALETTES: Record<
  IsometricStationThemeSpec['worldTheme'],
  {
    sky: string;
    ground: string;
    water: string;
    accent: string;
    landmark: string;
    guideArchetype: Exclude<SpriteArchetype2D, 'STUDENT_BOY' | 'STUDENT_GIRL'>;
    backdrop?: string;
  }
> = {
  HISTORICAL_ARCHIVE: {
    sky: 'from-[#F4E6CE] via-[#FFF9ED] to-[#ECE0CA]',
    ground: '#E7D5B6',
    water: '#3BA3C8',
    accent: '#8B3A2B',
    landmark: 'Phòng trưng bày Ký ức & Nhân vật Lịch sử xứ Huế',
    guideArchetype: 'GUIDE_HISTORIAN',
    backdrop: hue04Backdrop,
  },
  CRAFT_WORKSHOP: {
    sky: 'from-[#DFF3FF] via-[#FFF9ED] to-[#F3E6CC]',
    ground: '#EBD9B5',
    water: '#3BA3C8',
    accent: '#A8422D',
    landmark: 'Xưởng tranh Làng Sình & Không gian làng nghề Huế',
    guideArchetype: 'GUIDE_ARTISAN',
    backdrop: hue05Backdrop,
  },
  CULTURAL_NHA_RUONG: {
    sky: 'from-[#E4F2FC] via-[#FFF9ED] to-[#EFE5F6]',
    ground: '#E8DEC8',
    water: '#3BA3C8',
    accent: '#5B3E8C',
    landmark: 'Nhà rường Huế · Thư phòng & Không gian thanh âm xứ Huế',
    guideArchetype: 'GUIDE_HISTORIAN',
    backdrop: hue06Backdrop,
  },
  NATURE_RESERVE: {
    sky: 'from-[#C8EBFA] via-[#EEFAFB] to-[#DFF2E5]',
    ground: '#BCE0C2',
    water: '#2A9D8F',
    accent: '#194C42',
    landmark: 'Thiên nhiên Huế: Rừng Bạch Mã → Sông Hương → Đầm phá Tam Giang',
    guideArchetype: 'GUIDE_ECOLOGIST',
    backdrop: hue07Backdrop,
  },
  HERITAGE_CITY: {
    sky: 'from-[#CBEBFB] via-[#F2FAF9] to-[#FFF9ED]',
    ground: '#DCEFD9',
    water: '#3BA3C8',
    accent: '#194C42',
    landmark: 'Mô hình đô thị di sản Huế Xanh – Sáng – Bền vững bên bờ Sông Hương',
    guideArchetype: 'GUIDE_PLANNER',
  },
};

const THEME_SPATIAL_CONFIGS: Record<
  IsometricStationThemeSpec['worldTheme'],
  SceneSpatialMetadata
> = {
  HISTORICAL_ARCHIVE: V10_SCENE_SPATIAL_CONFIGS.hue04Archive,
  CRAFT_WORKSHOP: V10_SCENE_SPATIAL_CONFIGS.hue05Workshop,
  CULTURAL_NHA_RUONG: V10_SCENE_SPATIAL_CONFIGS.hue06CulturalHouse,
  NATURE_RESERVE: V10_SCENE_SPATIAL_CONFIGS.hue07NatureReserve,
  HERITAGE_CITY: V10_SCENE_SPATIAL_CONFIGS.hue08HeritageCity,
};

/**
 * Master Prompt V5.0 — Guided 2D Hand-Painted Station Scene (powers HUE-05, HUE-06, HUE-07, HUE-08).
 * - Unobstructed sunlit 2D arrival with brief auto-collapsing ArrivalStationBanner.
 * - 2D ChibiSprite2D student avatar + 2D Guide NPC introducing ONLY the current active mission sequentially.
 * - Optional mission replay & grade switcher tucked cleanly inside collapsible "Lộ trình & Mở rộng" drawer.
 */
export function ReusableIsometricStationScene({
  spec,
  playerConfig,
}: {
  spec: IsometricStationThemeSpec;
  playerConfig: CharacterConfigModel;
}) {
  const navigate = useNavigate();
  const sessionToken = useSessionStore((s) => s.accessToken);
  const sessionLoginId = useSessionStore((s) => s.loginIdentifier);
  const sessionRole = useSessionStore((s) => s.role);
  const debugAllowed = canUseSceneDebug(sessionRole);
  const earnedStampsCount = usePassportStore((s) => s.summary.earnedStampsCount);
  const totalStampsCount = usePassportStore((s) => s.summary.totalSlotsCount || 8);

  const inferredGrade = inferStudentGradeFromClassCode(sessionLoginId);
  const [studentGrade, setStudentGrade] = useState<CurriculumGradeLevel>(
    inferredGrade ?? (spec.stationId === 'HUE-06' ? 'GRADE_6' : spec.stationId === 'HUE-08' ? 'GRADE_8' : 'GRADE_7'),
  );
  const [hasMetGuide, setHasMetGuide] = useState(false);

  // V11.1 §6: Always synchronize authoritative gradeLevel from server `/api/grade-access/me`
  useEffect(() => {
    let active = true;
    const headers: Record<string, string> = {};
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    void fetch('/api/grade-access/me', { headers, credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (!active || !d?.ok || !d?.membership?.gradeLevel) return;
        const lvl = Number(d.membership.gradeLevel);
        if (lvl === 6 || lvl === 7 || lvl === 8) {
          setStudentGrade(`GRADE_${lvl}` as CurriculumGradeLevel);
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [sessionToken]);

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

  const stationSpatial = THEME_SPATIAL_CONFIGS[spec.worldTheme];
  const [progress, setProgress] = useState<StationProgressSnapshot | null>(null);
  const [completedMissions, setCompletedMissions] = useState<Record<string, boolean>>({});
  const [playerPos, setPlayerPos] = useState(() => ({ ...stationSpatial.spawnPoint }));
  const [playerDir, setPlayerDir] = useState<SpriteDirection2D>('FRONT');
  const [npcDir, setNpcDir] = useState<SpriteDirection2D>('FRONT');
  const [interactionPhase, setInteractionPhase] = useState<NpcInteractionLifecycle>('IDLE');
  const [isWalking, setIsWalking] = useState(false);
  const [stageBox, setStageBox] = useState<CoverProjectionMetrics>({
    renderedWidth: 960,
    renderedHeight: 540,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
  });
  const [debugEnabled, setDebugEnabled] = useState(false);
  const [debugOverride, setDebugOverride] = useState<SceneDebugOverride | null>(() =>
    loadSceneDebugOverride(stationSpatial.sceneId),
  );
  const [activePathDebug, setActivePathDebug] = useState<Point2D[]>([]);
  const [arrivalVisible, setArrivalVisible] = useState(true);
  const [npcDialogOpen, setNpcDialogOpen] = useState(false);
  const [guideDialogueStep, setGuideDialogueStep] = useState<'GREETING' | 'INTRO_MISSION'>('GREETING');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [completionModalOpen, setCompletionModalOpen] = useState(false);
  const [activeMission, setActiveMission] = useState<SharedMissionSpec | null>(null);
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [reflectionImpression, setReflectionImpression] = useState('');
  const [reflectionAction, setReflectionAction] = useState('');
  const [stampBanner, setStampBanner] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [dauOpen, setDauOpen] = useState(false);
  const [dauResponse, setDauResponse] = useState<AiCompanionResponse | null>(null);
  const [audioSettings, setAudioSettings] = useState<AudioChannelSettings>(() =>
    audioRef.current!.getSettings(),
  );
  const [worldFullscreen, setWorldFullscreen] = useState(false);
  const [modalExpanded, setModalExpanded] = useState(false);
  const worldStageRef = useRef<HTMLElement | null>(null);
  const faceTimerRef = useRef<number | null>(null);

  const stageHeightPx = stageBox.renderedHeight;

  const sceneMode = resolveSceneMode({
    isMissionActive: Boolean(activeMission),
    isMissionResult: completionModalOpen,
    isDialogueOpen: npcDialogOpen && !activeMission,
    isMenuOpen: drawerOpen || reflectionOpen || passportOpen || journalOpen || dauOpen,
    isApproachingNpc:
      interactionPhase === 'APPROACHING_NPC' || interactionPhase === 'FACING_NPC',
  });
  const modePolicy = getSceneModePolicy(sceneMode);

  const npcFootPos = useMemo(
    () =>
      spec.worldTheme === 'CRAFT_WORKSHOP'
        ? { x: 78, y: 86 }
        : resolveWalkablePosition(
            { x: spec.npc.x, y: Math.max(78, spec.npc.y) },
            stationSpatial.spawnPoint,
            stationSpatial,
          ),
    [spec.worldTheme, spec.npc.x, spec.npc.y, stationSpatial],
  );

  useEffect(() => {
    setPlayerPos({ ...stationSpatial.spawnPoint });
    setNpcDir('FRONT');
    setInteractionPhase('IDLE');
    setActivePathDebug([]);
    setDebugOverride(loadSceneDebugOverride(stationSpatial.sceneId));
  }, [stationSpatial]);

  useEffect(() => {
    if (!npcDialogOpen) {
      setInteractionPhase((prev) => (prev === 'TALKING' ? 'IDLE' : prev));
      setNpcDir('FRONT');
    }
  }, [npcDialogOpen]);

  useEffect(() => {
    const el = worldStageRef.current;
    if (!el) return;
    const sync = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 100 && rect.height > 100) {
        const aspect = stationSpatial.backgroundAspectRatio || 16 / 9;
        setStageBox(computeCoverProjection(rect.width, rect.height, 1600, 1600 / aspect));
      }
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [worldFullscreen, activeMission, stationSpatial.backgroundAspectRatio]);

  const toggleWorldFullscreen = () => {
    const el = worldStageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => null);
      setWorldFullscreen(false);
    } else if (el.requestFullscreen) {
      void el
        .requestFullscreen()
        .then(() => setWorldFullscreen(true))
        .catch(() => setWorldFullscreen((v) => !v));
    } else {
      setWorldFullscreen((v) => !v);
    }
  };

  useEffect(() => {
    const onFsChange = () => setWorldFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const palette = THEME_PALETTES[spec.worldTheme];
  const requiredForGrade = useMemo(
    () => spec.gradeRequiredMissions[studentGrade] ?? spec.missions.map((m) => m.missionId),
    [spec.gradeRequiredMissions, spec.missions, studentGrade],
  );
  const completedIdsList = useMemo(
    () => Object.keys(completedMissions).filter((id) => completedMissions[id]),
    [completedMissions],
  );
  const requiredCompletedCount = requiredForGrade.filter((id) => completedMissions[id]).length;
  const allRequiredDone =
    requiredForGrade.length > 0 && requiredCompletedCount >= requiredForGrade.length;

  const nextGuidedMissionId = useMemo(
    () => findNextRequiredMissionId(requiredForGrade, completedIdsList),
    [requiredForGrade, completedIdsList],
  );
  const nextGuidedMission = useMemo(
    () => spec.missions.find((m) => m.missionId === nextGuidedMissionId) ?? null,
    [spec.missions, nextGuidedMissionId],
  );

  // Hydrate existing SQLite progress on mount
  useEffect(() => {
    let active = true;
    void heritageProgressService.fetchStationProgress(spec.stationId).then((snap) => {
      if (!active || !snap) return;
      setProgress(snap);
      discoveryRef.current?.hydrateDiscoveries(snap.discoveries);
      const doneMap: Record<string, boolean> = {};
      for (const [qid, qstate] of Object.entries(snap.quests)) {
        if (qstate.state === 'COMPLETED') doneMap[qid] = true;
      }
      setCompletedMissions(doneMap);
    });
    return () => {
      active = false;
    };
  }, [spec.stationId]);

  const playerPosRef = useRef<Point2D>({ ...stationSpatial.spawnPoint });
  const pathQueueRef = useRef<Point2D[]>([]);
  const walkArrivalCbRef = useRef<(() => void) | null>(null);
  const walkRafRef = useRef<number>(0);

  useEffect(() => {
    playerPosRef.current = { ...stationSpatial.spawnPoint };
    pathQueueRef.current = [];
    walkArrivalCbRef.current = null;
  }, [stationSpatial]);

  useEffect(() => {
    return () => {
      if (walkRafRef.current) window.cancelAnimationFrame(walkRafRef.current);
      if (faceTimerRef.current) window.clearTimeout(faceTimerRef.current);
    };
  }, []);

  const toSpriteDir = (d: CardinalDirection2D): SpriteDirection2D => {
    if (d === 'left') return 'LEFT';
    if (d === 'right') return 'RIGHT';
    if (d === 'back') return 'BACK';
    return 'FRONT';
  };

  // Keyboard WASD / Arrow movement inside the 2D sunlit world with substep swept collision guard
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        npcDialogOpen ||
        interactionPhase === 'FACING_NPC' ||
        interactionPhase === 'TALKING' ||
        activeMission ||
        reflectionOpen ||
        passportOpen ||
        journalOpen ||
        drawerOpen
      ) {
        return;
      }
      const step = 3.2;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        dx = -step;
        setPlayerDir('LEFT');
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        dx = step;
        setPlayerDir('RIGHT');
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        dy = -step;
        setPlayerDir('BACK');
      }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        dy = step;
        setPlayerDir('FRONT');
      }
      if (dx !== 0 || dy !== 0) {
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
        setIsWalking(true);
        setInteractionPhase('WALKING');
        const cur = playerPosRef.current;
        const safeNext = resolveSweptWalkableMove(
          cur,
          { x: cur.x + dx, y: cur.y + dy },
          stationSpatial,
          0.55,
        );
        playerPosRef.current = safeNext;
        setPlayerPos(safeNext);
        window.setTimeout(() => {
          setIsWalking(false);
          setInteractionPhase((prev) => (prev === 'WALKING' ? 'IDLE' : prev));
        }, 220);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeMission,
    drawerOpen,
    interactionPhase,
    journalOpen,
    npcDialogOpen,
    passportOpen,
    reflectionOpen,
    stationSpatial,
  ]);

  // V11.3.1 — A* Obstacle-Avoidance Pathfinding Walk with substep collision & facing alignment
  const walkTo = (
    x: number,
    y: number,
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
    const waypoints = findWalkablePath(start, { x, y }, stationSpatial);
    const finalDest =
      waypoints[waypoints.length - 1] ?? resolveWalkablePosition({ x, y }, start, stationSpatial);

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
        const resolved = resolveSweptWalkableMove(cur, candidate, stationSpatial, 0.55);
        playerPosRef.current = resolved;
        setPlayerPos(resolved);
        setPlayerDir(toSpriteDir(computeFacingDirection2D(cur, target, 'front')));
      }

      walkRafRef.current = window.requestAnimationFrame(stepFrame);
    };

    walkRafRef.current = window.requestAnimationFrame(stepFrame);
  };

  // V11.3.1 §8 — Full NPC interaction pipeline: APPROACHING_NPC -> FACING_NPC -> TALKING
  const approachGuideNpc = (step: 'GREETING' | 'INTRO_MISSION') => {
    const preferOffsetX = npcFootPos.x >= 50 ? -10 : 10;
    const standPoint = resolveWalkablePosition(
      { x: npcFootPos.x + preferOffsetX, y: Math.min(93, npcFootPos.y + 2) },
      playerPosRef.current,
      stationSpatial,
    );
    walkTo(
      standPoint.x,
      standPoint.y,
      () => {
        const arrivedPos = playerPosRef.current;
        setPlayerDir(toSpriteDir(computeFacingDirection2D(arrivedPos, npcFootPos, 'right')));
        setNpcDir(toSpriteDir(computeFacingDirection2D(npcFootPos, arrivedPos, 'left')));
        setInteractionPhase('FACING_NPC');
        const delayMs = reducedMotion ? 0 : 160;
        faceTimerRef.current = window.setTimeout(() => {
          faceTimerRef.current = null;
          setInteractionPhase('TALKING');
          setHasMetGuide(true);
          setGuideDialogueStep(step);
          setNpcDialogOpen(true);
        }, delayMs);
      },
      'APPROACH_NPC',
    );
  };

  const handleMissionComplete = async (result: MissionCompletionResult) => {
    const nextCompletedMap = { ...completedMissions, [result.missionId]: true };
    setCompletedMissions(nextCompletedMap);
    const mSpec = spec.missions.find((m) => m.missionId === result.missionId);

    const nowIso = new Date().toISOString();
    await heritageProgressService.saveQuestState(spec.stationId, {
      questId: result.missionId,
      stationId: spec.stationId,
      state: 'COMPLETED',
      acceptedAt: nowIso,
      completedAt: nowIso,
      objectives: {
        [result.missionId]: {
          objectiveId: result.missionId,
          currentCount: 1,
          requiredCount: 1,
          bestScore: result.score,
          completed: true,
          completedAt: nowIso,
        },
      },
    });
    await heritageProgressService.recordAttempt(spec.stationId, {
      attemptId: `ATT-${result.missionId}-${Date.now()}`,
      userId: playerConfig.userId || 'student',
      gameId: result.missionId,
      stationId: spec.stationId,
      questId: result.missionId,
      startedAt: nowIso,
      finishedAt: nowIso,
      durationSec: 30,
      completedObjectives: [result.missionId],
      score: result.score,
      maximumScore: result.maxScore,
      correctActions: result.correctActions,
      incorrectActions: result.incorrectActions,
      hintsUsed: 0,
      completionStatus: 'PASSED',
      learningEvidence: { summary: result.summaryText },
    });
    if (mSpec) {
      await heritageProgressService.recordDiscovery(spec.stationId, {
        discoveryId: `DISC-${spec.stationId}-${mSpec.missionId}`,
        stationId: spec.stationId,
        sceneId: mSpec.zoneId,
        objectId: mSpec.missionId,
        category: 'HISTORICAL_EVIDENCE',
        title: mSpec.title,
        summary: result.summaryText,
        sourceReference: `${mSpec.sourceRef} (Tr.in ${mSpec.printedPage} · PDF ${mSpec.pdfPage})`,
        questId: mSpec.missionId,
        discoveredAt: nowIso,
        completed: true,
      });
    }
    if (result.reviewStatus === 'PENDING_REVIEW') {
      await heritageProgressService.saveReflection(spec.stationId, {
        stationId: spec.stationId,
        questId: result.missionId,
        impression: result.summaryText,
        questionOrWonder: mSpec?.sourceRef ?? spec.stationTitle,
        conservationAction: result.artifactType ?? 'OPEN_SUBMISSION',
      });
    }
    const refreshed = await heritageProgressService.fetchStationProgress(spec.stationId);
    if (refreshed) setProgress(refreshed);

    if (result.artifactType && result.artifactPayload) {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
      void fetch('/api/passport/artifacts', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          stationId: spec.stationId,
          missionId: result.missionId,
          gradeLevel: studentGrade,
          artifactType: result.artifactType,
          title: mSpec?.title ?? result.missionId,
          payload: result.artifactPayload,
          reviewStatus: result.reviewStatus,
        }),
      }).catch(() => null);
    }

    setActiveMission(null);
    setModalExpanded(false);

    const updatedDoneCount = requiredForGrade.filter((id) => nextCompletedMap[id]).length;
    if (updatedDoneCount >= requiredForGrade.length) {
      setCompletionModalOpen(true);
    } else {
      setStatusNotice(
        result.reviewStatus === 'PENDING_REVIEW'
          ? `✓ Đã lưu "${mSpec?.title}" (chờ GV chấm Rubric)! Chạm ${spec.npc.name} hoặc điểm sáng tiếp theo để đi tiếp nhé.`
          : `✓ Xuất sắc! Hoàn thành "${mSpec?.title}". Hãy tiếp tục khám phá thử thách tiếp theo!`,
      );
    }
  };

  const handleSaveReflectionAndClaimStamp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reflectionImpression.trim().length < 6) return;
    await heritageProgressService.saveReflection(spec.stationId, {
      stationId: spec.stationId,
      impression: reflectionImpression.trim(),
      questionOrWonder: `Tuyến ${GRADE_LABELS[studentGrade]} · ${spec.stationTitle}`,
      conservationAction: reflectionAction.trim() || 'Giữ gìn và lan tỏa di sản Huế',
    });

    const stampRes = await heritageProgressService.requestStationCompletion(spec.stationId, studentGrade);
    if (stampRes.ok && stampRes.stampId) {
      setStampBanner(`🎉 Chúc mừng! Hộ chiếu đã khắc con dấu "${spec.stampName}" (${stampRes.stampId})!`);
      void passportService.loadMyPassport().catch(() => null);
      const refreshed = await heritageProgressService.fetchStationProgress(spec.stationId);
      if (refreshed) setProgress(refreshed);
      setReflectionOpen(false);
      setCompletionModalOpen(false);
      setPassportOpen(true);
    } else {
      setStatusNotice(
        stampRes.message ||
          `Hãy hoàn thành đủ nhiệm vụ tuyến ${GRADE_LABELS[studentGrade]} (${requiredCompletedCount}/${requiredForGrade.length}) để nhận con dấu ${spec.stampName}.`,
      );
      setReflectionOpen(false);
    }
  };

  const handleRequestHint = (level: HintLevel) => {
    const resp = dauRef.current!.getScaffoldedHint(
      {
        stationId: spec.stationId,
        stationTitle: spec.stationTitle,
        sceneId: activeMission?.zoneId ?? `${spec.stationId}_WORLD`,
        activeQuest: null,
        questState: null,
        unlockedDiscoveries: progress?.discoveries ?? [],
        recentAttempts: progress?.attempts ?? [],
        hintsUsed: progress?.hintsUsed ?? 0,
        isSandbox: false,
      },
      level,
    );
    setDauResponse(resp);
    setDauOpen(true);
  };

  const handleAskDau = (q: string) => {
    const resp = dauRef.current!.answerGroundedQuestion(
      {
        stationId: spec.stationId,
        stationTitle: spec.stationTitle,
        sceneId: activeMission?.zoneId ?? `${spec.stationId}_WORLD`,
        activeQuest: null,
        questState: null,
        unlockedDiscoveries: progress?.discoveries ?? [],
        recentAttempts: progress?.attempts ?? [],
        hintsUsed: progress?.hintsUsed ?? 0,
        isSandbox: false,
      },
      q,
    );
    setDauResponse(resp);
  };

  const fpStationScene = useMemo(
    () =>
      buildStationFirstPersonScene({
        stationId: spec.stationId,
        stationTitle: spec.stationTitle,
        stationSubtitle: `Trạm ${spec.stationNumber} · ${GRADE_LABELS[studentGrade]} (${requiredCompletedCount}/${requiredForGrade.length})`,
        npcName: spec.npc.name,
        npcRole: spec.npc.role,
        missions: spec.missions.map((m) => ({
          missionId: m.missionId,
          label: m.zoneLabel || m.title,
          completed: Boolean(completedMissions[m.missionId]),
          active: nextGuidedMission?.missionId === m.missionId,
        })),
      }),
    [
      spec.stationId,
      spec.stationTitle,
      spec.stationNumber,
      spec.npc.name,
      spec.npc.role,
      spec.missions,
      studentGrade,
      requiredCompletedCount,
      requiredForGrade.length,
      completedMissions,
      nextGuidedMission?.missionId,
    ],
  );

  const handleFpStationInteract = (entity: FirstPersonWorldEntity) => {
    if (entity.kind === 'NPC') {
      setHasMetGuide(true);
      setGuideDialogueStep('GREETING');
      setNpcDialogOpen(true);
      return;
    }
    if (entity.kind === 'MISSION_PEDESTAL' && entity.payload) {
      const m = spec.missions.find((item) => item.missionId === entity.payload);
      if (m) setActiveMission(m);
    }
  };

  return (
    <main
      data-testid={`station-scene-${spec.stationId}`}
      data-render-engine="V21_2D_FIRST_PERSON_STATION"
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#163028] text-[#243A36] select-none"
    >
      {/* Brief Auto-Collapsing Arrival Banner (Hidden during MISSION_ACTIVE) */}
      {!activeMission && (
        <ArrivalStationBanner
          stationNumber={spec.stationNumber}
          title={spec.stationTitle}
          subtitle={`Gặp ${spec.npc.name} để bắt đầu hành trình ${GRADE_LABELS[studentGrade]}`}
          visible={arrivalVisible}
          onDismiss={() => setArrivalVisible(false)}
        />
      )}

      {/* Full-Viewport V21 2D First-Person Station World — Unmounted during MISSION_ACTIVE */}
      {!activeMission && (
        <div
          ref={(el) => {
            worldStageRef.current = el;
          }}
          data-layer="world-character-layer"
          data-scene-mode={sceneMode}
          className="relative h-full w-full"
        >
          <LayeredFirstPerson2DViewport
            scene={fpStationScene}
            controlsDisabled={
              npcDialogOpen ||
              drawerOpen ||
              reflectionOpen ||
              passportOpen ||
              journalOpen ||
              dauOpen ||
              completionModalOpen
            }
            reducedMotion={reducedMotion}
            onInteractEntity={handleFpStationInteract}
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
                <button
                  type="button"
                  data-testid={`open-journey-drawer-${spec.stationId}`}
                  onClick={() => setDrawerOpen((v) => !v)}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#F8CC65]/55 bg-[#12322A]/90 px-3 text-xs font-extrabold text-[#FFF8E8] shadow-md hover:bg-[#194C42]"
                >
                  <ListChecks className="h-4 w-4 text-[#F8CC65]" />
                  <span>Lộ trình ({requiredCompletedCount}/{requiredForGrade.length})</span>
                </button>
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
                  onClick={() => handleRequestHint('HINT_L1')}
                  aria-label="Hỗ trợ Robot DẤU"
                  className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-xl border border-[#F8CC65]/55 bg-[#12322A]/90 px-2.5 text-xs font-extrabold text-[#FFF8E8] shadow-md hover:bg-[#194C42]"
                >
                  <HelpCircle className="h-4 w-4 text-[#F8CC65]" />
                  <span className="hidden xl:inline">DẤU</span>
                </button>
              </>
            }
            bottomLeftSlot={
              <div className="flex flex-wrap items-center gap-2">
                {nextGuidedMission && (
                  <button
                    type="button"
                    onClick={() => {
                      setHasMetGuide(true);
                      setGuideDialogueStep('INTRO_MISSION');
                      setNpcDialogOpen(true);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#F8CC65] bg-[#194C42]/92 px-3 py-1.5 text-xs font-extrabold text-[#FFF8E8] shadow-md hover:bg-[#225D51]"
                  >
                    <Compass className="h-4 w-4 text-[#F8CC65]" />
                    <span>Tiếp theo: {nextGuidedMission.zoneLabel}</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid={`claim-stamp-open-${spec.stationId}`}
                  onClick={() => setReflectionOpen(true)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold shadow-md ${
                    progress?.stampGranted
                      ? 'border border-emerald-400 bg-emerald-900/90 text-emerald-100'
                      : allRequiredDone
                        ? 'bg-[#F8CC65] text-[#17352D]'
                        : 'border border-[#F8CC65]/40 bg-[#12322A]/88 text-[#FFF8E8]'
                  }`}
                >
                  <Award className="h-4 w-4" />
                  <span>{progress?.stampGranted ? `✓ ${spec.stampName}` : 'Khắc dấu'}</span>
                </button>
              </div>
            }
          />

          {/* Real Multiplayer Peers Overlay */}
          {modePolicy.showWorldInteractables && (
            <SocialAndPresenceOverlay roomId={`station_${spec.stationId}`} playerPos={playerPos} />
          )}

          {/* Transient Toast Notices */}
          {(stampBanner || statusNotice) && (
            <div className="pointer-events-auto fixed left-1/2 top-20 z-35 flex max-w-lg -translate-x-1/2 items-center gap-2 rounded-2xl border-2 border-[#F8CC65] bg-[#143931]/95 px-4 py-2.5 text-sm font-bold text-[#FFF9ED] shadow-2xl">
              <span>{stampBanner || statusNotice}</span>
              <button
                type="button"
                onClick={() => {
                  setStampBanner(null);
                  setStatusNotice(null);
                }}
                aria-label="Đóng thông báo"
                className="cursor-pointer rounded-lg p-1 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Lộ trình & Mở rộng Drawer (Hidden by default on arrival!) */}
      {!activeMission && drawerOpen && (
        <aside
          data-testid={`journey-drawer-${spec.stationId}`}
          aria-label="Lộ trình và hoạt động mở rộng"
          className="fixed bottom-20 right-4 z-40 max-h-[75vh] w-[min(430px,calc(100vw-24px))] overflow-y-auto rounded-3xl border-2 border-[#F8CC65] bg-[#FFFCF5] p-5 text-[#243A36] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[#E7DCC3] pb-3">
            <div>
              <h2 className="font-display text-lg font-black">Lộ trình khám phá</h2>
              <p className="text-sm text-[#566A62]">Hoàn thành lần lượt các nhiệm vụ theo khối lớp của em.</p>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Đóng bảng lộ trình"
              className="rounded-xl p-1.5 hover:bg-[#EFE5CF] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-xl border border-[#BCE0CF] bg-[#EEF8F3] px-3 py-1.5 text-sm font-extrabold text-[#1E4B3E]">
              Tuyến chính khóa: {GRADE_LABELS[studentGrade]}
            </span>
            <SourceCitationButton stationId={spec.stationId} />
          </div>

          <div className="mt-4 space-y-2.5">
            {(() => {
              const completedIds = Object.keys(completedMissions).filter((id) => completedMissions[id]);
              const lockMap = computeSequentialMissionStatuses(
                requiredForGrade,
                completedIds,
                hasMetGuide || completedIds.length > 0,
                null,
              );
              return spec.missions
                .filter((m) => requiredForGrade.includes(m.missionId))
                .map((m, idx) => {
                  const status = lockMap[m.missionId] ?? 'LOCKED';
                  const done = status === 'COMPLETED';
                  const locked = status === 'LOCKED';
                  return (
                    <button
                      key={m.missionId}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        if (locked) return;
                        setDrawerOpen(false);
                        setActiveMission(m);
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition ${
                        locked
                          ? 'border-[#D7CEBC] bg-[#F2EDE0] text-[#4E4638] cursor-not-allowed'
                          : done
                            ? 'border-[#2E7D5C] bg-[#EFFAF3] cursor-pointer'
                            : 'border-[#D9A441] bg-white hover:border-[#F28B30] cursor-pointer'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold uppercase text-[#28584C]">
                          Chặng {idx + 1} · {done ? 'Đã hoàn thành' : locked ? 'Chưa mở khóa' : 'Sẵn sàng khám phá'}
                        </p>
                        <p className="text-base font-extrabold text-[#243A36]">{m.title}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-xl px-3 py-1 text-xs font-extrabold ${
                          locked
                            ? 'bg-[#D7CEBC] text-[#5B5344]'
                            : 'bg-[#28584C] text-[#FFF8E8]'
                        }`}
                      >
                        {done ? 'Xem lại' : locked ? 'Khóa' : 'Mở'}
                      </span>
                    </button>
                  );
                });
            })()}
          </div>
        </aside>
      )}

      {/* Guided 2D NPC Dialogue (Large 20–24px Instant Text) */}
      {npcDialogOpen && !activeMission && (
        <NpcGuideDialogue
          guideArchetype={palette.guideArchetype}
          guideName={spec.npc.name}
          guideRole={spec.npc.role}
          message={
            guideDialogueStep === 'GREETING'
              ? spec.npc.greeting
              : nextGuidedMission
                ? `Thử thách tiếp theo của em là "${nextGuidedMission.title}": ${nextGuidedMission.npcIntro}`
                : `Chúc mừng em đã hoàn thành toàn bộ nhiệm vụ tuyến ${GRADE_LABELS[studentGrade]} tại ${spec.stationTitle}! Hãy viết phản tư ngắn để khắc con dấu nhé.`
          }
          stepLabel={
            guideDialogueStep === 'GREETING'
              ? `Trạm ${spec.stationNumber} · Lời chào`
              : nextGuidedMission
                ? `Nhiệm vụ ${requiredCompletedCount + 1}/${requiredForGrade.length}`
                : 'Sẵn sàng khắc dấu'
          }
          primaryActionLabel={
            guideDialogueStep === 'GREETING' && nextGuidedMission
              ? 'Nghe hướng dẫn nhiệm vụ'
              : nextGuidedMission
                ? `Bắt đầu: ${nextGuidedMission.zoneLabel}`
                : 'Ghi phản tư & Khắc dấu'
          }
          secondaryActionLabel="Khám phá tiếp"
          onPrimaryAction={() => {
            if (guideDialogueStep === 'GREETING' && nextGuidedMission) {
              setGuideDialogueStep('INTRO_MISSION');
              return;
            }
            setNpcDialogOpen(false);
            if (nextGuidedMission) {
              setActiveMission(nextGuidedMission);
            } else {
              setReflectionOpen(true);
            }
          }}
          onSecondaryAction={() => setNpcDialogOpen(false)}
          onClose={() => setNpcDialogOpen(false)}
        />
      )}

      {/* Station Completion Celebration Summary */}
      {completionModalOpen && !reflectionOpen && (
        <StationCompletionSummaryModal
          stationName={spec.stationTitle}
          stampTitle={spec.stampName}
          completedTitles={spec.missions
            .filter((m) => Boolean(completedMissions[m.missionId]))
            .map((m) => m.title)}
          hasReflection={Boolean(progress?.reflections && progress.reflections.length > 0)}
          stampEarned={Boolean(progress?.stampGranted)}
          onOpenReflection={() => {
            setCompletionModalOpen(false);
            setReflectionOpen(true);
          }}
          onClaimStamp={() => {
            setCompletionModalOpen(false);
            setReflectionOpen(true);
          }}
          onReturnToMap={() => navigate(ROUTES.STUDENT_MAP_HUE)}
          onClose={() => setCompletionModalOpen(false)}
        />
      )}

      {/* Active Mission — Fullscreen Immersive MissionStage (V11.2.1) */}
      {activeMission && (
        <FullscreenMissionPlayer
          testId={`mission-modal-${activeMission.missionId}`}
          title={activeMission.title}
          stationSubtitle={`Trạm ${spec.stationNumber} · ${spec.stationTitle}`}
          progressLabel={`${GRADE_LABELS[studentGrade]} · ${requiredCompletedCount}/${requiredForGrade.length}`}
          layoutMode={
            activeMission.gameType === 'SEQUENCE_TIMELINE'
              ? 'TIMELINE'
              : activeMission.gameType === 'CITY_BUILDER' || activeMission.gameType === 'PAINTING_WORKSHOP'
                ? 'SIMULATION'
                : activeMission.gameType === 'HOTSPOT_MATCH'
                  ? 'INVESTIGATION'
                  : activeMission.gameType === 'SCENARIO_DECISION' || activeMission.gameType === 'CHART_DATA_LAB'
                    ? 'QUIZ'
                    : 'DEFAULT'
          }
          npcSpeaker={spec.npc.name}
          npcIntro={activeMission.npcIntro}
          muted={audioSettings.muted}
          onToggleMute={() => {
            const next = { ...audioSettings, muted: !audioSettings.muted };
            setAudioSettings(next);
          }}
          onRequestHint={() => handleRequestHint('HINT_L1')}
          sourceSlot={
            <SourceCitationButton stationId={spec.stationId} missionId={activeMission.missionId} />
          }
          onExit={() => {
            setModalExpanded(false);
            setActiveMission(null);
          }}
        >
          <div className="space-y-4">
            {/* V21.0 §19 — Verified Real Visual Learning Asset Rendered Directly in MissionStage */}
            {(() => {
              const v21Asset = getV21MissionAsset(activeMission.missionId);
              if (!v21Asset) return null;
              return (
                <div
                  data-testid={`v21-mission-visual-${activeMission.missionId}`}
                  className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#DFCCA3] bg-[#FFFDF7] p-3 shadow-xs"
                >
                  <img
                    src={v21Asset.sourceAssetPath}
                    alt={`Tư liệu hình ảnh ${activeMission.title}`}
                    className="h-24 w-36 shrink-0 rounded-xl border border-[#D5C39E] object-cover shadow-xs sm:h-28 sm:w-44"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-lg bg-[#EEF8F3] px-2.5 py-0.5 text-xs font-extrabold text-[#164E3F]">
                      Tư liệu trực quan · {v21Asset.interactionType}
                    </span>
                    <p className="mt-1 text-sm font-bold text-[#243A36]">
                      Mục tiêu hoàn thành: {v21Asset.completionCondition}
                    </p>
                  </div>
                </div>
              );
            })()}
            <MissionStaticHintBar hints={activeMission.staticHints} />

              {activeMission.gameType === 'HOTSPOT_MATCH' && (
                <HotspotMatchingGame
                  mission={activeMission}
                  studentGrade={studentGrade}
                  onComplete={(r) => void handleMissionComplete(r)}
                />
              )}
              {activeMission.gameType === 'CATEGORY_SORT' && (
                <CategorySortingGame
                  mission={activeMission}
                  studentGrade={studentGrade}
                  onComplete={(r) => void handleMissionComplete(r)}
                />
              )}
              {activeMission.gameType === 'SEQUENCE_TIMELINE' && (
                <SequenceTimelineGame
                  mission={activeMission}
                  studentGrade={studentGrade}
                  onComplete={(r) => void handleMissionComplete(r)}
                />
              )}
              {activeMission.gameType === 'CHART_DATA_LAB' && (
                <ChartDataLabGame
                  mission={activeMission}
                  studentGrade={studentGrade}
                  onComplete={(r) => void handleMissionComplete(r)}
                />
              )}
              {activeMission.gameType === 'SCENARIO_DECISION' && (
                <ScenarioDecisionGame
                  mission={activeMission}
                  studentGrade={studentGrade}
                  onComplete={(r) => void handleMissionComplete(r)}
                />
              )}
              {activeMission.gameType === 'PAINTING_WORKSHOP' && (
                <PaintingWorkshopGame
                  mission={activeMission}
                  onComplete={(r) => void handleMissionComplete(r)}
                />
              )}
              {activeMission.gameType === 'CULTURAL_CARD_EDITOR' && (
                <CulturalCardEditorGame
                  mission={activeMission}
                  studentGrade={studentGrade}
                  onComplete={(r) => void handleMissionComplete(r)}
                />
              )}
              {activeMission.gameType === 'CITY_BUILDER' && (
                <SustainableCityBuilderGame
                  mission={activeMission}
                  onComplete={(r) => void handleMissionComplete(r)}
                />
              )}
          </div>
        </FullscreenMissionPlayer>
      )}

      {/* K4–K5 Station Reflection & Server-Verified Stamp Modal */}
      {reflectionOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#194C42]/75 p-4"
        >
          <form
            onSubmit={(e) => void handleSaveReflectionAndClaimStamp(e)}
            className="w-full max-w-xl space-y-4 rounded-3xl border-2 border-[#D9A441] bg-[#FFF9ED] p-6 text-base text-[#20332E] shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-black text-[#194C42]">
                Phản tư & Khắc dấu {spec.stampName}
              </h3>
              <button
                type="button"
                onClick={() => setReflectionOpen(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#EFE5CF] p-2 text-[#20332E] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-base text-[#20332E]">
              Tiến độ tuyến <strong>{GRADE_LABELS[studentGrade]}</strong>:{' '}
              <strong>
                {requiredCompletedCount}/{requiredForGrade.length}
              </strong>{' '}
              nhiệm vụ.
            </p>
            <textarea
              rows={3}
              required
              value={reflectionImpression}
              onChange={(e) => setReflectionImpression(e.target.value)}
              placeholder="Điều em ấn tượng nhất sau khi khám phá trạm này..."
              className="w-full rounded-xl border-2 border-[#CDB891] bg-white p-3 text-base text-[#20332E]"
            />
            <input
              type="text"
              value={reflectionAction}
              onChange={(e) => setReflectionAction(e.target.value)}
              placeholder="Một việc em có thể làm để giữ gìn giá trị di sản này..."
              className="w-full rounded-xl border-2 border-[#CDB891] bg-white px-3.5 py-2.5 text-base text-[#20332E]"
            />
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReflectionOpen(false)}
                className="min-h-[44px] rounded-xl border-2 border-[#CDB891] bg-white px-4 py-2.5 text-base font-bold text-[#20332E] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={!allRequiredDone || reflectionImpression.trim().length < 6}
                className="min-h-[44px] rounded-xl bg-[#194C42] px-5 py-2.5 text-base font-extrabold text-[#FFF9ED] disabled:bg-[#C6BEB0] disabled:text-[#4E473D] cursor-pointer"
              >
                Xác thực & Khắc dấu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Legacy HeritageGameplayHUD removed in V21.0 — all HUD controls live cleanly inside LayeredFirstPerson2DViewport perimeter slots */}

      {dauOpen && (
        <DauCompanionDrawer
          stationTitle={spec.stationTitle}
          latestResponse={dauResponse}
          onRequestHint={handleRequestHint}
          onAskQuestion={handleAskDau}
          onClose={() => setDauOpen(false)}
        />
      )}

      {journalOpen && (
        <KnowledgeJournalModal
          stationTitle={spec.stationTitle}
          discoveries={progress?.discoveries ?? []}
          reflections={progress?.reflections ?? []}
          resources={discoveryRef.current!.listApprovedResources(spec.stationId)}
          onClose={() => setJournalOpen(false)}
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
    </main>
  );
}