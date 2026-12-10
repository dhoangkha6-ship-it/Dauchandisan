import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Compass,
  ListChecks,
  MapPin,
  Maximize2,
  Minimize2,
  Sparkles,
  X,
} from 'lucide-react';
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

  return (
    <main
      data-testid={`station-scene-${spec.stationId}`}
      data-render-engine="HAND_PAINTED_2D_GUIDED_STATION"
      className={`min-h-screen bg-gradient-to-b ${palette.sky} px-3 pb-24 pt-20 text-[#243A36]`}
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

      {/* Exploration World & Top Strip — Completely unmounted during MISSION_ACTIVE (V11.2.1 §6) */}
      {!activeMission && (
      <div className="mx-auto max-w-6xl space-y-3">
        {/* Clean Minimal Top Station Strip (No permanent mission list!) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/95 px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1 font-mono text-sm font-black text-[#FFF8E8]"
              style={{ backgroundColor: palette.accent }}
            >
              <MapPin className="h-4 w-4 text-[#F8CC65]" />
              <span>TRẠM {spec.stationNumber}</span>
            </span>
            <h1 className="font-display text-xl font-black text-[#243A36] sm:text-2xl">
              {spec.stationTitle}
            </h1>
            <GradeLearningBadge stationId={spec.stationId} studentGrade={studentGrade} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl border border-[#BCE0CF] bg-[#EEF8F3] px-3 py-1.5 font-mono text-sm font-extrabold text-[#28584C]">
              {GRADE_LABELS[studentGrade]}: {requiredCompletedCount}/{requiredForGrade.length}
            </span>

            <button
              type="button"
              data-testid={`open-journey-drawer-${spec.stationId}`}
              onClick={() => setDrawerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7C39A] bg-[#FFF8E8] px-3.5 py-1.5 text-sm font-extrabold text-[#243A36] hover:bg-[#F3E5C8] cursor-pointer"
            >
              <ListChecks className="h-4 w-4 text-[#28584C]" />
              <span>Lộ trình & Mở rộng</span>
            </button>

            <button
              type="button"
              data-testid={`claim-stamp-open-${spec.stationId}`}
              onClick={() => setReflectionOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-extrabold cursor-pointer ${
                progress?.stampGranted
                  ? 'border border-emerald-400 bg-emerald-100 text-emerald-900'
                  : allRequiredDone
                    ? 'bg-[#9C2824] text-[#FFF8E8] shadow-sm'
                    : 'border border-[#D7C39A] bg-white text-[#4B625A]'
              }`}
            >
              <Award className="h-4 w-4" />
              <span>{progress?.stampGranted ? `✓ ${spec.stampName}` : `Khắc dấu`}</span>
            </button>
          </div>
        </div>

        {stampBanner && (
          <div className="rounded-2xl border-2 border-[#F8CC65] bg-[#FFF8DC] px-4 py-3 text-base font-extrabold text-[#7C4D0B] shadow-sm">
            {stampBanner}
          </div>
        )}
        {statusNotice && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#79B98A] bg-[#EEF9F3] px-4 py-3 text-base font-bold text-[#1E5346]">
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              aria-label="Đóng thông báo"
              className="rounded-lg p-1 hover:bg-[#DCEFE4] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Unobstructed Hand-Painted 2D Exploration Stage */}
        <section
          ref={worldStageRef}
          aria-label={`Không gian khám phá 2D ${spec.stationTitle}`}
          onClick={(e) => {
            if (
              npcDialogOpen ||
              interactionPhase === 'FACING_NPC' ||
              interactionPhase === 'TALKING'
            ) {
              return;
            }
            const rect = e.currentTarget.getBoundingClientRect();
            const nx =
              ((e.clientX - rect.left - stageBox.offsetX) / Math.max(1, stageBox.renderedWidth)) *
              100;
            const ny =
              ((e.clientY - rect.top - stageBox.offsetY) / Math.max(1, stageBox.renderedHeight)) *
              100;
            walkTo(nx, ny);
          }}
          className={`relative aspect-[16/9] min-h-[430px] w-full overflow-hidden rounded-3xl border-2 border-[#EBD9B5] shadow-xl select-none cursor-crosshair ${
            worldFullscreen ? 'fixed inset-3 z-40 aspect-auto h-[calc(100vh-24px)] w-[calc(100vw-24px)]' : ''
          }`}
          style={{ backgroundColor: palette.ground }}
        >
          {/* Fullscreen Classroom Projection Toggle */}
          <button
            type="button"
            aria-label={worldFullscreen ? 'Thu gọn khung cảnh' : 'Mở rộng toàn màn hình'}
            onClick={(e) => {
              e.stopPropagation();
              toggleWorldFullscreen();
            }}
            className="absolute right-3 top-3 z-30 inline-flex items-center gap-1.5 rounded-xl border border-[#EBD9B5] bg-[#FFFCF5]/95 px-3 py-2 text-sm font-extrabold text-[#28584C] shadow-md transition hover:bg-[#FFF8E8] cursor-pointer"
          >
            {worldFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            <span className="hidden sm:inline">{worldFullscreen ? 'Thu gọn' : 'Toàn màn hình'}</span>
          </button>

          {/* Cover-Synced Artwork & World Entity Layer (resize-invariant 0..100% coordinate space) */}
          <div
            style={{
              left: `${stageBox.offsetX}px`,
              top: `${stageBox.offsetY}px`,
              width: `${stageBox.renderedWidth}px`,
              height: `${stageBox.renderedHeight}px`,
            }}
            className="absolute"
          >
            {/* Bright Hand-Painted Station Environment or Illustrated Hue Future City Panorama */}
            {palette.backdrop ? (
              <>
                <img
                  src={palette.backdrop}
                  alt={palette.landmark}
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#243A36]/18 via-transparent to-[#FFF8E8]/10"
                />
              </>
            ) : (
              <svg viewBox="0 0 1200 675" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
                <defs>
                  <linearGradient id={`sky-${spec.stationId}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A3DCF2" />
                    <stop offset="50%" stopColor="#DFF3FF" />
                    <stop offset="100%" stopColor="#FFF8E8" />
                  </linearGradient>
                  <linearGradient id={`river-${spec.stationId}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#65BDE2" />
                    <stop offset="50%" stopColor="#A3DCF2" />
                    <stop offset="100%" stopColor="#5BB3D9" />
                  </linearGradient>
                </defs>
                <rect width="1200" height="675" fill={`url(#sky-${spec.stationId})`} />
                <circle cx="980" cy="110" r="46" fill="#F8CC65" opacity="0.92" />
                <g fill="#FFFFFF" opacity="0.9">
                  <ellipse cx="210" cy="110" rx="68" ry="22" />
                  <ellipse cx="640" cy="95" rx="74" ry="20" />
                </g>
                <path d="M0,255 Q210,165 440,235 Q710,155 960,225 Q1090,195 1200,235 L1200,320 L0,320 Z" fill="#99CEA5" opacity="0.7" />
                <path d="M0,295 Q280,225 560,275 Q850,215 1200,270 L1200,360 L0,360 Z" fill="#79B98A" opacity="0.78" />
                <g transform="translate(150,225)">
                  <polygon points="70,0 148,38 -8,38" fill="#A8422D" />
                  <rect x="14" y="38" width="112" height="50" rx="4" fill="#FFF8E8" stroke="#C8933A" strokeWidth="2.5" />
                  <rect x="52" y="54" width="36" height="34" fill="#28584C" />
                </g>
                <g transform="translate(815,215)">
                  <rect x="0" y="18" width="54" height="72" rx="6" fill="#FFFCF5" stroke="#79B98A" strokeWidth="2.5" />
                  <rect x="64" y="0" width="66" height="90" rx="6" fill="#E8F8EE" stroke="#28584C" strokeWidth="2.5" />
                  <rect x="140" y="28" width="56" height="62" rx="6" fill="#FFF8E8" stroke="#F09B78" strokeWidth="2.5" />
                </g>
                <path d="M0,340 Q320,312 640,345 T1200,330 L1200,432 Q840,454 540,420 T0,435 Z" fill={`url(#river-${spec.stationId})`} />
                <path d="M320,365 Q410,315 500,365 Q590,315 680,365 Q770,315 860,365" fill="none" stroke="#FFFCF5" strokeWidth="5" opacity="0.92" />
                <line x1="295" y1="368" x2="885" y2="368" stroke="#FFF8E8" strokeWidth="7" strokeLinecap="round" />
                <path d="M0,430 Q420,400 760,432 T1200,420 L1200,675 L0,675 Z" fill="#A8D8A8" />
                <path d="M90,545 Q420,470 670,535 T1120,495" fill="none" stroke="#FFF8E8" strokeWidth="36" strokeLinecap="round" opacity="0.92" />
              </svg>
            )}

            {/* V13.4 Isolated WorldCharacterLayer — Strictly hidden during NPC_DIALOGUE / MISSION_ACTIVE / MENU_OPEN */}
            {(modePolicy.showWorldNpcs || modePolicy.showWorldPlayer || modePolicy.showWorldInteractables) && (
              <div
                data-layer="world-character-layer"
                data-scene-mode={sceneMode}
                className="pointer-events-none absolute inset-0"
              >
                {/* 2D Hand-Painted Guide NPC (Feet-Grounded, Realistic Adult Scale beside table, auto-turns to student) */}
                {modePolicy.showWorldNpcs && (() => {
                  const npcSizePx = computeCharacterHeightPx(
                    npcFootPos.y,
                    stageHeightPx,
                    stationSpatial.perspective,
                    true,
                    debugOverride,
                  );
                  const npcZ = computeDepthZIndex(npcFootPos.y, 20);
                  return (
                    <button
                      type="button"
                      data-testid={`npc-guide-${spec.stationId}`}
                      aria-label={`Trò chuyện với ${spec.npc.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        approachGuideNpc('GREETING');
                      }}
                      style={{ left: `${npcFootPos.x}%`, top: `${npcFootPos.y}%`, zIndex: npcZ }}
                      className="pointer-events-auto group absolute -translate-x-1/2 -translate-y-full flex flex-col items-center cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className="mb-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#F8CC65] bg-[#28584C] text-[#FFF8E8] shadow-md transition group-hover:scale-110"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#F8CC65]" />
                      </span>
                      <ChibiSprite2D
                        archetype={palette.guideArchetype}
                        direction={npcDir}
                        animState={interactionPhase === 'TALKING' ? 'TALK' : 'IDLE'}
                        sizePx={npcSizePx}
                        showShadow
                        reducedMotion={reducedMotion}
                        label={spec.npc.name}
                      />
                    </button>
                  );
                })()}

                {/* Guided Active Hotspot(s): Clean Icon Marker Only */}
                {modePolicy.showWorldInteractables &&
                  spec.missions.map((m) => {
                    const done = Boolean(completedMissions[m.missionId]);
                    const isActiveNext = nextGuidedMission?.missionId === m.missionId;
                    if (!isActiveNext && !done) return null;
                    const cue = getMissionVisualCue(m.missionId, spec.stationId);
                    return (
                      <button
                        key={m.missionId}
                        type="button"
                        data-testid={`zone-pin-${m.missionId}`}
                        aria-label={done ? `Đã hoàn thành: ${m.zoneLabel}` : `Khám phá: ${m.zoneLabel}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          const standFloor = resolveWalkablePosition(
                            { x: m.zonePos.x, y: Math.min(93, m.zonePos.y + 12) },
                            playerPosRef.current,
                            stationSpatial,
                          );
                          walkTo(standFloor.x, standFloor.y, () => setActiveMission(m));
                        }}
                        style={{ left: `${m.zonePos.x}%`, top: `${m.zonePos.y}%` }}
                        className={`pointer-events-auto absolute z-18 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-2xl border-2 p-2 shadow-lg transition hover:scale-110 cursor-pointer ${
                          done
                            ? 'border-[#79B98A] bg-[#EEFAF2]/95 text-[#1E4738]'
                            : 'border-[#F8CC65] bg-[#FFFCF5]/98 text-[#243A36] ring-4 ring-[#F8CC65]/45'
                        }`}
                      >
                        <div className="relative shrink-0 rounded-xl bg-white p-1 shadow-xs">
                          <HeritageMotifIcon motif={cue.motif} className="h-8 w-8" />
                          <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow">
                            {done ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#559B72]" />
                            ) : (
                              <Sparkles className="h-3.5 w-3.5 text-[#D69A2B]" />
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}

                {/* Student's Unified THCS 2D Avatar (Feet-Grounded, Perspective Scaled, Y-Sorted) */}
                {modePolicy.showWorldPlayer && (() => {
                  const studentSizePx = computeCharacterHeightPx(
                    playerPos.y,
                    stageHeightPx,
                    stationSpatial.perspective,
                    false,
                    debugOverride,
                  );
                  const studentZ = computeDepthZIndex(playerPos.y, 20);
                  return (
                    <div
                      style={{
                        left: `${playerPos.x}%`,
                        top: `${playerPos.y}%`,
                        zIndex: studentZ,
                      }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
                    >
                      <ChibiSprite2D
                        gender={playerConfig.gender}
                        direction={playerDir}
                        animState={isWalking ? 'WALK' : 'IDLE'}
                        outfitId={playerConfig.outfitId}
                        accessoryIds={playerConfig.accessoryIds}
                        skinToneId={playerConfig.skinToneId}
                        hairColorId={playerConfig.hairColorId}
                        faceId={playerConfig.faceId}
                        sizePx={studentSizePx}
                        showShadow
                        reducedMotion={reducedMotion}
                        label={playerConfig.displayName}
                      />
                    </div>
                  );
                })()}

                {/* True Foreground Occlusion Cutouts when student walks behind tables/vitrines */}
                {modePolicy.showWorldPlayer &&
                  stationSpatial.occlusionZones?.map((oz) => {
                    if (playerPos.y >= oz.splitY) return null;
                    const zIndex = computeDepthZIndex(oz.splitY + 2, 20);
                    if (palette.backdrop) {
                      const topPct = oz.bounds.y;
                      const rightPct = Math.max(0, 100 - (oz.bounds.x + oz.bounds.width));
                      const bottomPct = Math.max(0, 100 - (oz.bounds.y + oz.bounds.height));
                      const leftPct = oz.bounds.x;
                      return (
                        <img
                          key={oz.id}
                          src={palette.backdrop}
                          alt=""
                          aria-hidden="true"
                          style={{
                            zIndex,
                            clipPath: `inset(${topPct}% ${rightPct}% ${bottomPct}% ${leftPct}%)`,
                          }}
                          className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                        />
                      );
                    }
                    return (
                      <div
                        key={oz.id}
                        aria-hidden="true"
                        style={{
                          left: `${oz.bounds.x}%`,
                          top: `${oz.bounds.y}%`,
                          width: `${oz.bounds.width}%`,
                          height: `${oz.bounds.height}%`,
                          zIndex,
                        }}
                        className="pointer-events-none absolute rounded-xl bg-gradient-to-b from-transparent via-[#28584C]/12 to-[#28584C]/22"
                      />
                    );
                  })}
              </div>
            )}

            {/* Admin-Only Scene Debug SVG Layer (Strictly hidden for STUDENT accounts) */}
            {debugAllowed && debugEnabled && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-30 h-full w-full"
              >
                {stationSpatial.walkablePolygons.map((poly, idx) => (
                  <polygon
                    key={`walk-${idx}`}
                    points={poly.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="rgba(34,197,94,0.16)"
                    stroke="#16A34A"
                    strokeWidth="0.45"
                  />
                ))}
                {stationSpatial.collisionPolygons.map((poly, idx) => (
                  <polygon
                    key={`obs-${idx}`}
                    points={poly.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="rgba(239,68,68,0.28)"
                    stroke="#DC2626"
                    strokeWidth="0.45"
                  />
                ))}
                {activePathDebug.length > 0 && (
                  <polyline
                    points={[playerPos, ...activePathDebug].map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="0.55"
                    strokeDasharray="1.2 0.8"
                  />
                )}
                <circle
                  cx={npcFootPos.x}
                  cy={npcFootPos.y}
                  r="1.4"
                  fill="rgba(37,99,235,0.35)"
                  stroke="#2563EB"
                  strokeWidth="0.35"
                />
                <circle
                  cx={playerPos.x}
                  cy={playerPos.y}
                  r="1.3"
                  fill="rgba(234,88,12,0.45)"
                  stroke="#EA580C"
                  strokeWidth="0.4"
                />
              </svg>
            )}
          </div>

          {/* Real Multiplayer Peers, Friend Interaction, Moderated Chat & Temporary Bubbles (Unmounted during MISSION_ACTIVE / DIALOGUE / MENU) */}
          {!activeMission && modePolicy.showWorldInteractables && (
            <SocialAndPresenceOverlay roomId={`station_${spec.stationId}`} playerPos={playerPos} />
          )}

          {/* Minimal Bottom Helper Prompt */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-25 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-xl border border-[#EBD9B5] bg-[#FFFCF5]/95 px-3.5 py-1.5 text-sm font-bold text-[#243A36] shadow-xs">
              Chạm để di chuyển hoặc gặp <strong>{spec.npc.name}</strong> để bắt đầu
            </span>
            {nextGuidedMission && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  approachGuideNpc('INTRO_MISSION');
                }}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl bg-[#28584C] px-4 py-2 text-sm font-extrabold text-[#FFF8E8] shadow-md hover:bg-[#1E473D] cursor-pointer"
              >
                <Compass className="h-4 w-4 text-[#F8CC65]" />
                <span>Tiếp tục: {nextGuidedMission.zoneLabel}</span>
              </button>
            )}
          </div>

          {/* Admin-only Scene Calibration Debug Panel (NEVER shown to STUDENT accounts) */}
          {debugAllowed && !activeMission && (
            <SceneDebugControlPanel
              sceneId={stationSpatial.sceneId}
              sceneName={stationSpatial.sceneName}
              scaleConfig={{
                baseCharacterScale: stationSpatial.perspective.baseCharacterScale ?? 1,
                farScale: stationSpatial.perspective.farScale ?? 0.92,
                nearScale: stationSpatial.perspective.nearScale ?? 1.08,
              }}
              override={debugOverride}
              enabled={debugEnabled}
              onToggle={() => setDebugEnabled((v) => !v)}
              onChangeOverride={setDebugOverride}
            />
          )}
        </section>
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

      {/* Unified Minimalist Gameplay HUD — Unmounted during MISSION_ACTIVE (V11.3) */}
      {!activeMission && (
        <HeritageGameplayHUD
          stationLabel={`Trạm ${spec.stationNumber} · ${spec.stationTitle}`}
          sceneLabel={`Tuyến ${GRADE_LABELS[studentGrade]} (${requiredCompletedCount}/${requiredForGrade.length})`}
          studentDisplayName={playerConfig.displayName}
          earnedStampsCount={earnedStampsCount}
          totalStampsCount={totalStampsCount}
          activeQuestCount={Math.max(0, requiredForGrade.length - requiredCompletedCount)}
          discoveriesCount={progress?.discoveries.length ?? 0}
          audioSettings={audioSettings}
          reducedMotion={reducedMotion}
          onBackToMap={() => navigate(ROUTES.STUDENT_MAP_HUE)}
          onOpenPassport={() => setPassportOpen(true)}
          onOpenInventory={() =>
            setStatusNotice(`Hành trang hiện giữ Hộ chiếu Di sản và Sổ tay khám phá (${progress?.discoveries.length ?? 0} ghi nhận).`)
          }
          onOpenJournal={() => setJournalOpen(true)}
          onToggleQuests={() => setDrawerOpen((v) => !v)}
          onToggleDau={() => setDauOpen((v) => !v)}
          onUpdateAudio={(patch) => setAudioSettings(audioRef.current!.updateSettings(patch))}
          onToggleReducedMotion={() => setReducedMotion((v) => !v)}
        />
      )}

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