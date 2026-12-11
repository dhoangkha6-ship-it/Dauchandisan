import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Compass,
  Feather,
  GraduationCap,
  MapPin,
  MessageSquare,
  Play,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import { ROUTES } from '../../../../constants/routes';
import type { CharacterConfigModel } from '../../../../features/character';
import { passportService, PassportViewer } from '../../../../features/passport';
import { usePassportStore } from '../../../../stores/passportStore';
import { useSessionStore } from '../../../../stores/sessionStore';
import { AiLearningCompanion } from '../../../core/ai/AiLearningCompanion';
import { DauCompanionDrawer } from '../../../core/ai/DauCompanionDrawer';
import { ReflectionModal } from '../../../core/assessment/ReflectionModal';
import { HeritageAudioEngine } from '../../../core/audio/HeritageAudioEngine';
import { DiscoveryAndKnowledgeSystem } from '../../../core/discovery/DiscoverySystem';
import { KnowledgeJournalModal } from '../../../core/discovery/KnowledgeJournalModal';
import { createEventId, GameplayEventBus } from '../../../core/gameplay/GameplayEventBus';
import { CanvasMinigameHost } from '../../../core/minigames/CanvasMinigameHost';
import { heritageProgressService } from '../../../core/progress/HeritageProgressService';
import { QuestEngine } from '../../../core/quests/QuestEngine';
import { HeritageGameplayHUD } from '../../../shared/components/HeritageGameplayHUD';
import { StampRewardCinematic } from '../../../shared/components/StampRewardCinematic';
import { getArtifactById } from '../../../core/artifacts/artifactCatalog';
import { HeritageArtifactViewerModal } from '../../../core/artifacts/HeritageArtifactViewerModal';
import { ArrivalStationBanner } from '../../../core/journey/GuidedJourneyUI';
import type {
  AiCompanionResponse,
  AudioChannelSettings,
  DiscoveryRecord,
  HintLevel,
  LearningReflectionRecord,
  MinigameAttemptResult,
  MinigameModule,
  QuestRuntimeState,
} from '../../../shared/types/heritageGameplay.types';
import { createHue01Minigame } from '../minigames';
import {
  FirstPersonViewStage2D,
  type FirstPersonHotspot2D,
} from '../../../../world/components/FirstPersonViewStage2D';
import { getStationViewpoints } from '../../../../world/v21AssetPipeline';
import { HUE01_ASSET_DISCLOSURE_LABEL, HUE01_ASSETS, loadHue01Image } from '../station.assets';
import { evaluateHue01Completion } from '../station.completion';
import {
  HUE01_GRADE_POLICIES,
  HUE01_STATION_CONFIG,
  type Hue01MissionId,
  type StudentGradeBand,
} from '../station.config';
import {
  H01_M01_ARTIFACTS,
  H01_M02_ARTIFACTS,
  H01_M03_DOSSIER,
  H01_M04_TIMELINE_ERAS,
  H01_M05_CHAM_SITES,
  HUE01_DAU_HINTS,
  HUE01_KNOWLEDGE_RESOURCES,
} from '../station.content';
import {
  ARCHAEOLOGIST_COMPLETION_DIALOGUE,
  ARCHAEOLOGIST_MISSION_INTROS,
  ARCHAEOLOGIST_WELCOME_DIALOGUE,
  ROBOT_DAU_STATION01_GREETING,
  type Hue01DialogueStep,
} from '../station.dialogues';
import hue01MuseumBackdrop from '../../../../assets/images/hue01_archaeology_museum_v10_1796748589956.jpg';
import {
  Illustrated2DStage,
  type StageHotspotConfig,
  type StageNpcConfig,
} from '../../../core/scenes/Illustrated2DStage';
import { V10_SCENE_SPATIAL_CONFIGS, type Point2D } from '../../../core/scenes/WorldScaleSystem';
import {
  HUE01_ZONES,
  type Hue01ZoneAnchor,
  type WorldPoint,
} from '../station.navigation';
import { ensureHue01MissionsRegistered, HUE01_QUEST_DEFINITIONS } from '../station.quests';

const HUE01_MUSEUM_EXHIBITS: Record<
  Hue01MissionId,
  { pos: Point2D; standPos: Point2D; museumLabel: string; zoneId: string }
> = {
  H01_M01: {
    pos: { x: 50, y: 58 },
    standPos: { x: 49, y: 79 },
    museumLabel: 'Hố khai quật mô phỏng',
    zoneId: 'ZONE_B',
  },
  H01_M02: {
    pos: { x: 74, y: 55 },
    standPos: { x: 72, y: 76 },
    museumLabel: 'Tủ hiện vật Sa Huỳnh',
    zoneId: 'ZONE_C',
  },
  H01_M03: {
    pos: { x: 84, y: 69 },
    standPos: { x: 80, y: 86 },
    museumLabel: 'Phục dựng Mộ chum',
    zoneId: 'ZONE_D',
  },
  H01_M04: {
    pos: { x: 39, y: 43 },
    standPos: { x: 30, y: 66 },
    museumLabel: 'Dòng thời gian cổ đại',
    zoneId: 'ZONE_E',
  },
  H01_M05: {
    pos: { x: 64, y: 40 },
    standPos: { x: 64, y: 78 },
    museumLabel: 'Kiến trúc Tháp Phú Diên',
    zoneId: 'ZONE_F',
  },
};

export interface Hue01StationSceneProps {
  playerConfig: CharacterConfigModel;
}

declare global {
  interface Window {
    __HUE01_WORLD__?: {
      getSnapshot: () => {
        player: WorldPoint;
        activeZoneId: string | null;
        cinematicActive: boolean;
        completedMissions: string[];
        discoveriesCount: number;
        reflectionsCount: number;
        stampGranted: boolean;
      };
      skipCinematic: () => void;
      walkToZone: (zoneId: string) => void;
      openMission: (missionId: Hue01MissionId) => void;
    };
  }
}

/**
 * Phase 10: Official Interactive Station 01 Scene — MẬT MÃ VÙNG ĐẤT CỔ (`HUE-01` / `HUE_01`).
 *
 * Integrates:
 * - 2.5D Hand-Painted Orthographic Isometric Map (`Hue01IsometricRenderer`) with Tháp Phú Diên + 6 zones.
 * - Skippable 4.5s Pan/Zoom Arrival Cinematic (§10).
 * - Free WASD / Arrow / Click-to-Move A* / Touch D-Pad exploration (§21).
 * - Main Guide `Nhà khảo cổ học` (§12, §26) + 5 independent living heritage NPCs (§13).
 * - 5 Independent Bespoke Canvas Minigames (`H01_M01`..`H01_M05`) preserving exact player position (§22).
 * - Grounded Knowledge Journal (§24), Robot AI DẤU 4-level hints (§23), Grade 6/7/8 mode (§25),
 *   Reflection (§26), and Server-Validated Idempotent `NHÀ KHẢO CỔ NHÍ` Stamp Cinematic (§27–§28).
 */
export function Hue01StationScene({ playerConfig }: Hue01StationSceneProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionUserId = useSessionStore((s) => s.userId) || 'student-local';
  const earnedStampsCount = usePassportStore((s) => s.summary.earnedStampsCount);
  const totalStampsCount = usePassportStore((s) => s.summary.totalSlotsCount || 8);

  // Persistent Phase 09 Core Engine Instances (created once per scene mount)
  const busRef = useRef<GameplayEventBus | null>(null);
  const questEngineRef = useRef<QuestEngine | null>(null);
  const discoveryRef = useRef<DiscoveryAndKnowledgeSystem | null>(null);
  const dauRef = useRef<AiLearningCompanion | null>(null);
  const audioRef = useRef<HeritageAudioEngine | null>(null);

  if (!busRef.current) {
    ensureHue01MissionsRegistered();
    busRef.current = new GameplayEventBus();
    questEngineRef.current = new QuestEngine(busRef.current);
    questEngineRef.current.registerQuests(HUE01_QUEST_DEFINITIONS);
    discoveryRef.current = new DiscoveryAndKnowledgeSystem(busRef.current);
    for (const res of HUE01_KNOWLEDGE_RESOURCES) {
      discoveryRef.current.registerKnowledgeResource(res);
    }
    dauRef.current = new AiLearningCompanion(discoveryRef.current);
    audioRef.current = new HeritageAudioEngine();
  }

  // Museum 2D state refs (lightweight, zero canvas thrash)
  const playerPosRef = useRef<WorldPoint>({ ...V10_SCENE_SPATIAL_CONFIGS.hue01Museum.spawnPoint });
  const cinematicActiveRef = useRef(searchParams.get('autostart') !== '1');
  const completedMissionsRef = useRef<Set<string>>(new Set());
  const activeZoneIdRef = useRef<string | null>('ZONE_A');
  const [externalWalkReq, setExternalWalkReq] = useState<{
    target: Point2D;
    seq: number;
    onArrived?: () => void;
  } | null>(null);

  // React UI state
  const [cinematicActive, setCinematicActive] = useState(searchParams.get('autostart') !== '1');
  const [arrivalVisible, setArrivalVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [gradeBand, setGradeBand] = useState<StudentGradeBand>('GRADE_6');
  const [questStates, setQuestStates] = useState<Record<string, QuestRuntimeState>>(() =>
    questEngineRef.current!.getAllStates(),
  );
  const [discoveries, setDiscoveries] = useState<DiscoveryRecord[]>([]);
  const [reflections, setReflections] = useState<LearningReflectionRecord[]>([]);
  const [attempts, setAttempts] = useState<MinigameAttemptResult[]>([]);
  const [stampGranted, setStampGranted] = useState(false);

  const [nearestZone, setNearestZone] = useState<Hue01ZoneAnchor | null>(HUE01_ZONES[0]);
  const [dialogueQueue, setDialogueQueue] = useState<readonly Hue01DialogueStep[] | null>(null);
  const [dialogueIndex, setDialogueIndex] = useState(0);

  const [activeMinigame, setActiveMinigame] = useState<{
    missionId: Hue01MissionId;
    module: MinigameModule;
  } | null>(null);

  const [questPanelOpen, setQuestPanelOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [dauOpen, setDauOpen] = useState(false);
  const [dauResponse, setDauResponse] = useState<AiCompanionResponse | null>({
    level: 'HINT_L1',
    levelLabel: 'Lời chào từ Robot DẤU · Trạm 01',
    message: ROBOT_DAU_STATION01_GREETING,
    guidingQuestion: 'Em đã sẵn sàng tới gặp Nhà khảo cổ học ở Khu vực A chưa?',
    connectionStatus: 'SCRIPTED_STATE_FALLBACK',
    disclosureBadge: 'AI CONNECTION REQUIRED · Gợi ý theo kịch bản GDĐP lớp 6',
  });
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [stampCinematicOpen, setStampCinematicOpen] = useState(false);
  const [artifactViewerId, setArtifactViewerId] = useState<string | null>(null);
  const [inventoryToast, setInventoryToast] = useState<string | null>(null);
  const [audioSettings, setAudioSettings] = useState<AudioChannelSettings>(() =>
    audioRef.current!.getSettings(),
  );

  // Sync completed missions Set ref for Canvas renderer
  const completedMissionIds = useMemo(
    () =>
      Object.values(questStates)
        .filter((q) => q.state === 'COMPLETED')
        .map((q) => q.questId),
    [questStates],
  );
  useEffect(() => {
    completedMissionsRef.current = new Set(completedMissionIds);
  }, [completedMissionIds]);

  const completionEval = useMemo(
    () =>
      evaluateHue01Completion({
        grade: gradeBand,
        questStates,
        reflectionsCount: reflections.length,
        hasIssuedPassport: true,
        stampAlreadyGranted: stampGranted,
      }),
    [gradeBand, questStates, reflections.length, stampGranted],
  );

  // Lazy-load Tháp Phú Diên isometric environment asset upon entering Station 01 (§32)
  useEffect(() => {
    void loadHue01Image(HUE01_ASSETS.environments.phuDienTowerIso).catch(() => null);
  }, []);

  // Hydrate persistent SQLite progress for HUE-01
  useEffect(() => {
    let mounted = true;
    void heritageProgressService.fetchStationProgress('HUE-01').then((snap) => {
      if (!mounted || !snap) return;
      questEngineRef.current?.hydrateStates(snap.quests);
      discoveryRef.current?.hydrateDiscoveries(snap.discoveries);
      setQuestStates({ ...questEngineRef.current!.getAllStates() });
      setDiscoveries(snap.discoveries);
      setReflections(snap.reflections);
      setAttempts(snap.attempts);
      setStampGranted(snap.stampGranted);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      questEngineRef.current?.destroy();
      audioRef.current?.dispose();
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setInventoryToast(msg);
    window.setTimeout(() => {
      setInventoryToast((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  // Launch an independent Canvas minigame cleanly while preserving player position (§22)
  const launchMissionMinigame = useCallback((missionId: Hue01MissionId) => {
    const qe = questEngineRef.current!;
    const current = qe.getState(missionId);
    if (current && (current.state === 'AVAILABLE' || current.state === 'NOT_STARTED')) {
      qe.acceptQuest(missionId);
      const acceptedState = qe.getState(missionId);
      if (acceptedState) {
        void heritageProgressService.saveQuestState('HUE-01', acceptedState);
      }
      setQuestStates({ ...qe.getAllStates() });
    }
    const mod = createHue01Minigame(missionId);
    void mod.preload().catch(() => null);
    setDialogueQueue(null);
    setActiveMinigame({ missionId, module: mod });
  }, []);

  const openZoneInteraction = useCallback(
    (zone: Hue01ZoneAnchor) => {
      if (zone.isMainGuideZone) {
        if (completionEval.allMandatoryMissionsDone && !stampGranted) {
          setDialogueQueue(ARCHAEOLOGIST_COMPLETION_DIALOGUE);
          setDialogueIndex(0);
        } else {
          setDialogueQueue(ARCHAEOLOGIST_WELCOME_DIALOGUE);
          setDialogueIndex(0);
        }
        return;
      }
      if (zone.associatedMissionId) {
        setDialogueQueue([ARCHAEOLOGIST_MISSION_INTROS[zone.associatedMissionId]]);
        setDialogueIndex(0);
      }
    },
    [completionEval.allMandatoryMissionsDone, stampGranted],
  );

  // Record verified discoveries unlocked by completing a specific mission (§24 — never pre-unlocked!)
  const unlockMissionDiscoveries = useCallback(async (missionId: Hue01MissionId) => {
    const ds = discoveryRef.current!;
    const payloads: Array<{
      objectId: string;
      category: DiscoveryRecord['category'];
      title: string;
      summary: string;
      sourceReference: string;
    }> = [];

    if (missionId === 'H01_M01') {
      for (const a of H01_M01_ARTIFACTS) {
        payloads.push({
          objectId: `ART_${a.id.toUpperCase()}`,
          category: 'ARTIFACT_DISCOVERY',
          title: `${a.name} (${a.functionLabel})`,
          summary: `${a.material}. ${a.educationalNote}`,
          sourceReference: a.sourceReference,
        });
      }
    } else if (missionId === 'H01_M02') {
      for (const a of H01_M02_ARTIFACTS) {
        payloads.push({
          objectId: `CLS_${a.id.toUpperCase()}`,
          category: 'KNOWLEDGE_COMPARISON',
          title: `Hồ sơ giám định: ${a.name}`,
          summary: `${a.provenance}. ${a.explanation}`,
          sourceReference: a.sourceReference,
        });
      }
    } else if (missionId === 'H01_M03') {
      payloads.push({
        objectId: 'MO_CHUM_SA_HUYNH',
        category: 'ARTIFACT_DISCOVERY',
        title: `${H01_M03_DOSSIER.artifactTitle} (Mô phỏng phục dựng)`,
        summary: H01_M03_DOSSIER.summary,
        sourceReference: H01_M03_DOSSIER.sourceReference,
      });
    } else if (missionId === 'H01_M04') {
      for (const era of H01_M04_TIMELINE_ERAS) {
        payloads.push({
          objectId: `ERA_${era.id}`,
          category: 'HISTORICAL_EVIDENCE',
          title: `Dấu mốc: ${era.eraTitle}`,
          summary: `${era.timeExpression}. Minh chứng: ${era.evidenceTitle}. ${era.continuityNote}`,
          sourceReference: era.sourceReference,
        });
      }
    } else if (missionId === 'H01_M05') {
      for (const s of H01_M05_CHAM_SITES) {
        payloads.push({
          objectId: `CHAM_${s.id.toUpperCase()}`,
          category: 'VISUAL_OBSERVATION',
          title: `${s.title} · ${s.featureText}`,
          summary: `${s.presentationMode}. ${s.observationSummary}`,
          sourceReference: s.sourceReference,
        });
      }
    }

    for (const p of payloads) {
      const { record, isNew } = ds.recordDiscovery({
        stationId: 'HUE-01',
        sceneId: 'HUE-01-ENTRY',
        questId: missionId,
        ...p,
      });
      if (isNew) {
        await heritageProgressService.recordDiscovery('HUE-01', record);
      }
    }
    setDiscoveries(ds.getDiscoveries('HUE-01'));
  }, []);

  const handleAttemptFinished = useCallback(
    async (result: MinigameAttemptResult) => {
      setAttempts((prev) => [result, ...prev]);
      await heritageProgressService.recordAttempt('HUE-01', result);

      busRef.current!.emit({
        eventId: createEventId(`mg-finish-${result.gameId}`),
        type: 'MINIGAME_FINISHED',
        stationId: 'HUE-01',
        sceneId: 'HUE-01-ENTRY',
        source: 'Hue01StationScene',
        payload: { result },
      });

      const qe = questEngineRef.current!;
      if (result.completionStatus === 'PASSED') {
        qe.completeQuestIfEligible(result.questId);
        const updated = qe.getState(result.questId);
        if (updated) {
          await heritageProgressService.saveQuestState('HUE-01', updated);
        }
        setQuestStates({ ...qe.getAllStates() });
        await unlockMissionDiscoveries(result.questId as Hue01MissionId);
      }
    },
    [unlockMissionDiscoveries],
  );

  const handleRequestHint = useCallback(
    (level: HintLevel) => {
      const currentMission: Hue01MissionId =
        activeMinigame?.missionId ??
        (nearestZone?.associatedMissionId as Hue01MissionId | undefined) ??
        (HUE01_QUEST_DEFINITIONS.find((q) => questStates[q.questId]?.state !== 'COMPLETED')
          ?.questId as Hue01MissionId | undefined) ??
        'H01_M01';

      const hintSpec = HUE01_DAU_HINTS[currentMission][level];
      const levelLabels: Record<HintLevel, string> = {
        HINT_L1: `Mức 1 · Gợi mở (${currentMission})`,
        HINT_L2: `Mức 2 · Quan sát (${currentMission})`,
        HINT_L3: `Mức 3 · Cơ sở GDĐP (${currentMission})`,
        HINT_L4: `Mức 4 · Phản hồi tổng kết (${currentMission})`,
      };

      setDauResponse({
        level,
        levelLabel: levelLabels[level],
        message: hintSpec.message,
        guidingQuestion: hintSpec.guidingQuestion,
        suggestedResource: hintSpec.sourceRef,
        connectionStatus: 'SCRIPTED_STATE_FALLBACK',
        disclosureBadge: 'AI CONNECTION REQUIRED · Gợi ý sư phạm 4 mức (GDĐP 6)',
      });
      setDauOpen(true);
    },
    [activeMinigame?.missionId, nearestZone?.associatedMissionId, questStates],
  );

  const handleAskDau = useCallback((question: string) => {
    const resp = dauRef.current!.answerGroundedQuestion(
      {
        stationId: 'HUE-01',
        stationTitle: HUE01_STATION_CONFIG.stationTitle,
        sceneId: 'HUE-01-ENTRY',
        activeQuest: null,
        questState: null,
        unlockedDiscoveries: discoveryRef.current!.getDiscoveries('HUE-01'),
        recentAttempts: [],
        hintsUsed: 0,
        isSandbox: false,
      },
      question,
    );
    setDauResponse(resp);
  }, []);

  const handleRequestOfficialStamp = useCallback(async () => {
    const res = await heritageProgressService.requestStationCompletion('HUE-01');
    if (res.ok) {
      setStampGranted(true);
      await passportService.loadMyPassport().catch(() => null);
      setStampCinematicOpen(true);
      return;
    }
    showToast(res.message || 'Chưa đủ điều kiện khắc con dấu Trạm 01.');
  }, [showToast]);

  const handleSubmitReflection = useCallback(
    async (payload: { impression: string; questionOrWonder: string; conservationAction: string }) => {
      const rec = discoveryRef.current!.addReflection({
        stationId: 'HUE-01',
        ...payload,
      });
      await heritageProgressService.saveReflection('HUE-01', {
        stationId: 'HUE-01',
        ...payload,
      });
      setReflections((prev) => [rec, ...prev]);
      setReflectionOpen(false);

      if (completionEval.allMandatoryMissionsDone) {
        await handleRequestOfficialStamp();
      } else {
        showToast('Đã lưu phản tư vào Sổ tay khám phá! Hoàn thành đủ 5/5 nhiệm vụ để khắc dấu NHÀ KHẢO CỔ NHÍ.');
      }
    },
    [completionEval.allMandatoryMissionsDone, handleRequestOfficialStamp, showToast],
  );

  // Auto-dismiss brief arrival banner after 3.8s
  useEffect(() => {
    if (!cinematicActive) return;
    const t = window.setTimeout(() => {
      cinematicActiveRef.current = false;
      setCinematicActive(false);
    }, reducedMotion ? 300 : 3800);
    return () => window.clearTimeout(t);
  }, [cinematicActive, reducedMotion]);

  // Keyboard [E] shortcut to interact with nearest exhibit / Archaeologist
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeMinigame || dialogueQueue) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 'e' && nearestZone) {
        e.preventDefault();
        openZoneInteraction(nearestZone);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMinigame, dialogueQueue, nearestZone, openZoneInteraction]);

  // Sync nearest museum bay when student moves inside the 2D museum gallery
  const handleStagePlayerMove = useCallback((pos: Point2D) => {
    playerPosRef.current = { x: pos.x, y: pos.y };
    let closestZone: Hue01ZoneAnchor = HUE01_ZONES[0];
    let bestDist = Math.hypot(pos.x - 24, pos.y - 79);

    for (const [mid, ex] of Object.entries(HUE01_MUSEUM_EXHIBITS) as Array<
      [Hue01MissionId, (typeof HUE01_MUSEUM_EXHIBITS)[Hue01MissionId]]
    >) {
      const d = Math.hypot(pos.x - ex.standPos.x, pos.y - ex.standPos.y);
      if (d < bestDist) {
        bestDist = d;
        const found = HUE01_ZONES.find((z) => z.associatedMissionId === mid);
        if (found) closestZone = found;
      }
    }

    if (closestZone.zoneId !== activeZoneIdRef.current) {
      activeZoneIdRef.current = closestZone.zoneId;
      setNearestZone(closestZone);
    }
  }, []);

  // Expose invisible QA bridge for deterministic verification
  useEffect(() => {
    window.__HUE01_WORLD__ = {
      getSnapshot: () => ({
        player: { ...playerPosRef.current },
        activeZoneId: activeZoneIdRef.current,
        cinematicActive: cinematicActiveRef.current,
        completedMissions: Array.from(completedMissionsRef.current),
        discoveriesCount: discoveries.length,
        reflectionsCount: reflections.length,
        stampGranted,
      }),
      skipCinematic: () => {
        cinematicActiveRef.current = false;
        setCinematicActive(false);
      },
      walkToZone: (zoneId: string) => {
        const z = HUE01_ZONES.find((item) => item.zoneId === zoneId);
        if (!z) return;
        cinematicActiveRef.current = false;
        setCinematicActive(false);
        const stand = z.associatedMissionId
          ? HUE01_MUSEUM_EXHIBITS[z.associatedMissionId].standPos
          : { x: 29, y: 84 };
        playerPosRef.current = { ...stand };
        activeZoneIdRef.current = z.zoneId;
        setNearestZone(z);
        setExternalWalkReq({ target: stand, seq: Date.now() });
      },
      openMission: (missionId: Hue01MissionId) => {
        cinematicActiveRef.current = false;
        setCinematicActive(false);
        launchMissionMinigame(missionId);
      },
    };
    return () => {
      delete window.__HUE01_WORLD__;
    };
  }, [discoveries.length, launchMissionMinigame, reflections.length, stampGranted]);

  // Build clean 2D Museum NPCs & Exhibit Hotspots (zero floating M01–M05 codes!)
  const museumNpcs = useMemo<StageNpcConfig[]>(
    () => [
      {
        id: 'hue01-archaeologist-npc',
        name: 'Nhà khảo cổ học',
        role: 'Hướng dẫn viên Bảo tàng Khảo cổ',
        archetype: 'guide_archaeologist',
        pos: { x: 24, y: 79 },
        interactStandPos: { x: 30, y: 84 },
        direction: 'right',
        pose: dialogueQueue ? 'talk' : 'idle',
        isAdult: true,
        highlight: true,
        testId: 'hue01-archaeologist-npc',
        onInteract: () => {
          const guideZone = HUE01_ZONES.find((z) => z.isMainGuideZone) ?? HUE01_ZONES[0];
          openZoneInteraction(guideZone);
        },
      },
    ],
    [dialogueQueue, openZoneInteraction],
  );

  const museumHotspots = useMemo<StageHotspotConfig[]>(() => {
    const nextUnfinished = HUE01_QUEST_DEFINITIONS.find(
      (q) => questStates[q.questId]?.state !== 'COMPLETED',
    )?.questId;

    return (Object.entries(HUE01_MUSEUM_EXHIBITS) as Array<
      [Hue01MissionId, (typeof HUE01_MUSEUM_EXHIBITS)[Hue01MissionId]]
    >).map(([missionId, ex]) => {
      const done = completedMissionIds.includes(missionId);
      const zone = HUE01_ZONES.find((z) => z.associatedMissionId === missionId);
      return {
        id: missionId,
        label: ex.museumLabel,
        pos: ex.pos,
        interactStandPos: ex.standPos,
        completed: done,
        active: !done && nextUnfinished === missionId,
        testId: `hue01-exhibit-${missionId}`,
        onInteract: () => {
          if (zone) openZoneInteraction(zone);
          else launchMissionMinigame(missionId);
        },
      };
    });
  }, [completedMissionIds, launchMissionMinigame, openZoneInteraction, questStates]);

  const activeDialogue = dialogueQueue ? dialogueQueue[dialogueIndex] : null;
  const handleDialoguePrimary = () => {
    if (!activeDialogue || !dialogueQueue) return;
    if (activeDialogue.actionType === 'NEXT' && dialogueIndex < dialogueQueue.length - 1) {
      setDialogueIndex((i) => i + 1);
      return;
    }
    if (activeDialogue.actionType === 'ACCEPT_M01') {
      const qe = questEngineRef.current!;
      qe.acceptQuest('H01_M01');
      const st = qe.getState('H01_M01');
      if (st) void heritageProgressService.saveQuestState('HUE-01', st);
      setQuestStates({ ...qe.getAllStates() });
      setDialogueQueue(null);
      showToast('Đã nhận nhiệm vụ đầu tiên! Hãy di chuyển tới Khu vực B – Hố khai quật mô phỏng.');
      return;
    }
    if (activeDialogue.actionType === 'LAUNCH_MISSION' && activeDialogue.missionId) {
      launchMissionMinigame(activeDialogue.missionId);
      return;
    }
    if (activeDialogue.actionType === 'OPEN_REFLECTION') {
      setDialogueQueue(null);
      setReflectionOpen(true);
      return;
    }
    setDialogueQueue(null);
  };

  return (
    <main
      data-testid="hue01-station-scene"
      data-station-id="HUE-01"
      className="relative h-screen w-screen overflow-hidden bg-[#ead9b1] select-none"
    >
      {/* V21.0 FINAL §04 & §18 — True 2D First-Person Eye-Level Tháp Phú Diên Stage */}
      <FirstPersonViewStage2D
        stageTestId="hue01-first-person-stage"
        locationTitle="Trạm 01 · Tháp Phú Diên – Mật mã vùng đất cổ"
        locationSubtitle="Di tích khảo cổ Sa Huỳnh & Champa ven biển Phú Vang"
        viewpoints={getStationViewpoints('HUE-01')}
        hotspots={([
          {
            id: 'npc_archaeologist',
            viewpointId: 'h01_tower_front',
            label: 'Nhà khảo cổ học',
            subtitle: 'Hướng dẫn khai quật & giải mã Tháp Phú Diên',
            xPct: 30,
            yPct: 58,
            kind: 'npc',
            highlighted: completedMissionIds.length === 0,
          },
          {
            id: 'H01_M01',
            viewpointId: 'h01_tower_front',
            label: 'NV1 · Khai quật công cụ đá cổ',
            subtitle: 'Khai quật và phân loại di vật đá',
            xPct: 68,
            yPct: 56,
            kind: 'mission',
            completed: completedMissionIds.includes('H01_M01'),
            highlighted: !completedMissionIds.includes('H01_M01'),
          },
          {
            id: 'H01_M02',
            viewpointId: 'h01_excavation',
            label: 'NV2 · Mộ chum Cồn Ràng – Sa Huỳnh',
            subtitle: 'Quan sát và phân loại hiện vật Sa Huỳnh',
            xPct: 34,
            yPct: 60,
            kind: 'mission',
            completed: completedMissionIds.includes('H01_M02'),
            highlighted: completedMissionIds.includes('H01_M01') && !completedMissionIds.includes('H01_M02'),
          },
          {
            id: 'H01_M03',
            viewpointId: 'h01_excavation',
            label: 'NV3 · Phục dựng mảnh ghép cổ vật',
            subtitle: 'Ghép hoàn thiện hiện vật khảo cổ',
            xPct: 70,
            yPct: 60,
            kind: 'mission',
            completed: completedMissionIds.includes('H01_M03'),
            highlighted: completedMissionIds.includes('H01_M02') && !completedMissionIds.includes('H01_M03'),
          },
          {
            id: 'H01_M04',
            viewpointId: 'h01_panorama',
            label: 'NV4 · Dòng thời gian di chỉ cổ',
            subtitle: 'Sắp xếp các lớp văn hóa tiền sử – sơ sử Huế',
            xPct: 35,
            yPct: 60,
            kind: 'mission',
            completed: completedMissionIds.includes('H01_M04'),
            highlighted: completedMissionIds.includes('H01_M03') && !completedMissionIds.includes('H01_M04'),
          },
          {
            id: 'H01_M05',
            viewpointId: 'h01_panorama',
            label: 'NV5 · Bí mật kiến trúc Tháp Phú Diên',
            subtitle: 'Giải mã kỹ thuật xây gạch cổ Champa',
            xPct: 68,
            yPct: 60,
            kind: 'mission',
            completed: completedMissionIds.includes('H01_M05'),
            highlighted: completedMissionIds.includes('H01_M04') && !completedMissionIds.includes('H01_M05'),
          },
        ] as FirstPersonHotspot2D[])}
        reducedMotion={reducedMotion}
        controlsDisabled={Boolean(activeMinigame || dialogueQueue || reflectionOpen || passportOpen)}
        onHotspotSelect={(hotspotId) => {
          if (hotspotId === 'npc_archaeologist') {
            const guideZone = HUE01_ZONES.find((z) => z.isMainGuideZone);
            if (guideZone) openZoneInteraction(guideZone);
            return;
          }
          launchMissionMinigame(hotspotId as Hue01MissionId);
        }}
      />

      {!cinematicActive && (
        <ArrivalStationBanner
          stationNumber="01"
          title="Mật mã vùng đất cổ"
          subtitle="Khám phá Tháp Phú Diên cùng Nhà khảo cổ học"
          visible={arrivalVisible}
          onDismiss={() => setArrivalVisible(false)}
        />
      )}

      {/* Compact 3D Artifact Inspection Trigger (Lazy Three.js Modal Only) */}
      {!cinematicActive && !activeMinigame && (
        <div className="fixed left-4 top-20 z-25 flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="hue01-open-3d-artifact-btn"
            onClick={() => setArtifactViewerId('ART_SA_HUYNH_JAR')}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#F8CC65] bg-[#FFFCF5]/95 px-3.5 py-2 text-sm font-extrabold text-[#243A36] shadow-md transition hover:bg-[#FFF3D1] cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-[#C86A12]" />
            <span>Quan sát Mộ chum 3D</span>
          </button>
          <button
            type="button"
            onClick={() => setArtifactViewerId('ART_PRIMITIVE_STONE_TOOLS')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD0B1] bg-[#FFFCF5]/95 px-3.5 py-2 text-sm font-bold text-[#28584C] shadow-md transition hover:bg-[#EDF8F3] cursor-pointer"
          >
            <span>Ảnh Công cụ đá cổ</span>
          </button>
        </div>
      )}

      {/* Arrival Sunlit Banner (brief, skippable anytime — V5.0 Bright Daylight) */}
      {cinematicActive && (
        <div
          data-testid="hue01-arrival-cinematic"
          className="pointer-events-none fixed inset-x-0 top-20 bottom-6 z-40 flex flex-col items-center justify-between px-4"
        >
          <div className="rounded-3xl border-2 border-[#F8CC65] bg-[#FFFCF5]/97 px-7 py-5 text-center text-[#243A36] shadow-2xl">
            <p className="font-mono text-sm font-black tracking-widest text-[#28584C]">
              TRẠM DI SẢN 01 · THÁP PHÚ DIÊN · HUẾ
            </p>
            <h1 className="v5-mission-title mt-1.5 text-[#243A36]">
              MẬT MÃ VÙNG ĐẤT CỔ
            </h1>
            <p className="mt-1.5 text-base font-semibold text-[#4B635B]">
              Không gian di tích đại diện &amp; khu trải nghiệm khảo cổ mô phỏng · Tài liệu GDĐP lớp 6
            </p>
          </div>

          <button
            type="button"
            data-testid="hue01-skip-cinematic-btn"
            onClick={() => {
              cinematicActiveRef.current = false;
              setCinematicActive(false);
            }}
            className="v5-game-btn pointer-events-auto mb-6 inline-flex items-center gap-2 rounded-2xl border-2 border-[#F8CC65] bg-[#28584C] px-6 py-3 text-[#FFF8E8] shadow-xl hover:bg-[#1E473D] cursor-pointer"
          >
            <SkipForward className="h-5 w-5 text-[#F8CC65]" />
            <span>Bắt đầu khám phá ngay</span>
          </button>
        </div>
      )}

      {/* Contextual Proximity Interaction Prompt (Bottom-Right above HUD) */}
      {!cinematicActive && !activeMinigame && !dialogueQueue && nearestZone && (
        <div
          data-testid="hue01-zone-prompt"
          className="fixed bottom-[184px] inset-x-3 z-30 rounded-2xl border-2 border-[#F8CC65] bg-[#FFFCF5]/97 p-4 sm:inset-x-auto sm:bottom-20 sm:right-4 sm:w-[360px] text-[#243A36] shadow-xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-block rounded-lg bg-[#FFF3D1] px-2.5 py-0.5 text-xs font-extrabold text-[#7A4B12]">
                {nearestZone.classificationLabel}
              </span>
              <h2 className="mt-1 font-display text-lg font-black text-[#243A36]">{nearestZone.title}</h2>
            </div>
            <MapPin className="h-5 w-5 shrink-0 text-[#9C3424]" />
          </div>
          <p className="mt-1.5 line-clamp-2 sm:line-clamp-none text-sm leading-relaxed text-[#3E5850]">
            {nearestZone.description}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#6E5C44]">
              Phím [E] hoặc nhấn nút bên cạnh
            </span>
            <button
              type="button"
              data-testid="hue01-zone-interact-btn"
              onClick={() => openZoneInteraction(nearestZone)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#9B3424] px-4 py-2 text-sm font-extrabold text-[#FFF8EA] shadow-sm hover:bg-[#B23D2B] cursor-pointer"
            >
              {nearestZone.isMainGuideZone ? (
                <>
                  <MessageSquare className="h-4 w-4" />
                  <span>Trò chuyện</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>
                    {nearestZone.associatedMissionId &&
                    completedMissionIds.includes(nearestZone.associatedMissionId)
                      ? 'Chơi lại'
                      : 'Khám phá'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Compact Completion Ready Banner when 5/5 missions are done */}
      {!cinematicActive && !activeMinigame && completionEval.allMandatoryMissionsDone && !stampGranted && (
        <div
          data-testid="hue01-ready-for-stamp-banner"
          className="fixed left-4 top-36 z-30 max-w-sm rounded-2xl border-2 border-[#F8CC65] bg-[#FFFCF5]/97 p-4 text-[#243A36] shadow-xl"
        >
          <div className="flex items-center gap-2 text-base font-black text-[#28584C]">
            <Award className="h-5 w-5 text-[#C86A12]" />
            <span>Hoàn thành 5/5 nhiệm vụ Trạm 01!</span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-[#3E5850]">
            {completionEval.hasReflection
              ? 'Em đã hoàn tất phản tư và sẵn sàng xác thực máy chủ để khắc con dấu NHÀ KHẢO CỔ NHÍ!'
              : 'Ghi chép phản tư ngắn (K4) để khắc con dấu NHÀ KHẢO CỔ NHÍ vào Hộ chiếu Di sản.'}
          </p>
          <button
            type="button"
            data-testid="hue01-claim-stamp-btn"
            onClick={() => {
              if (completionEval.hasReflection) {
                void handleRequestOfficialStamp();
              } else {
                setReflectionOpen(true);
              }
            }}
            className="mt-3 w-full rounded-xl bg-[#F8CC65] px-4 py-2.5 text-sm font-black text-[#243A36] hover:bg-[#F5BF53] cursor-pointer"
          >
            {completionEval.hasReflection ? 'Khắc con dấu NHÀ KHẢO CỔ NHÍ' : 'Mở Phản tư & Nhận con dấu'}
          </button>
        </div>
      )}

      {/* Subtle Touch Hint on Mobile */}
      {!cinematicActive && !activeMinigame && (
        <div className="pointer-events-none fixed bottom-[82px] left-3 z-25 rounded-xl border border-[#DFC697] bg-[#FFFCF5]/92 px-3 py-1.5 text-xs font-bold text-[#243A36] shadow sm:hidden">
          Chạm sàn bảo tàng hoặc tủ trưng bày để di chuyển
        </div>
      )}

      {/* Subtle Toast Feedback */}
      {inventoryToast && (
        <div className="fixed left-1/2 top-20 z-40 -translate-x-1/2 rounded-2xl border border-[#d4a446] bg-[#18382e]/96 px-4 py-2 text-xs font-bold text-[#fff8e6] shadow-xl">
          {inventoryToast}
        </div>
      )}

      {/* Archaeologist Dialogue Modal (§12 & §26) */}
      {activeDialogue && (
        <div
          data-testid="hue01-dialogue-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Hội thoại với Nhà khảo cổ học"
          className="fixed inset-x-0 bottom-20 z-40 mx-auto w-[min(640px,calc(100vw-24px))] rounded-3xl border-2 border-[#d4a446] bg-[#fcf6e8] p-5 text-[#1b332b] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#9c3424] px-2.5 py-0.5 text-[11px] font-extrabold text-[#fff8eb]">
                <Compass className="h-3 w-3" />
                <span>{activeDialogue.speaker}</span>
              </span>
              <p className="mt-1 text-[11px] font-semibold text-[#6b573f]">{activeDialogue.role}</p>
            </div>
            <button
              type="button"
              onClick={() => setDialogueQueue(null)}
              aria-label="Đóng hội thoại"
              className="rounded-lg p-1 text-[#5c4a35] hover:bg-[#ede2ca] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="v5-npc-dialogue mt-3 text-[#243A36]">
            “{activeDialogue.text}”
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#7B674C]">
              {HUE01_ASSET_DISCLOSURE_LABEL}
            </span>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setDialogueQueue(null)}
                className="rounded-xl border border-[#CBB78C] bg-white px-4 py-2.5 text-base font-bold text-[#354C44] hover:bg-[#F4ECD8] cursor-pointer"
              >
                Khám phá tiếp
              </button>
              <button
                type="button"
                data-testid="hue01-dialogue-primary-btn"
                onClick={handleDialoguePrimary}
                className="rounded-xl bg-[#28584C] px-5 py-2.5 text-base font-extrabold text-[#FFF8E8] hover:bg-[#1E473D] cursor-pointer"
              >
                {activeDialogue.primaryActionLabel || 'Tiếp tục'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Station 01 Missions & Differentiated Grade Panel (§03, §05, §25) */}
      {questPanelOpen && (
        <aside
          data-testid="hue01-quest-drawer"
          aria-label="Danh sách 5 nhiệm vụ Trạm 01"
          className="fixed bottom-20 right-3 z-40 max-h-[72vh] w-[min(410px,calc(100vw-24px))] overflow-y-auto rounded-3xl border-2 border-[#d4a446] bg-[#fcf6e8] p-4 text-[#17322b] shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#dfd1b2] pb-2.5">
            <div>
              <h2 className="font-display text-sm font-black">
                5 Nhiệm vụ Trạm 01 · Mật mã vùng đất cổ
              </h2>
              <p className="text-[11px] text-[#566a62]">
                Tiến độ: {completedMissionIds.length}/5 · {completionEval.statusMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuestPanelOpen(false)}
              aria-label="Đóng bảng nhiệm vụ"
              className="rounded-lg p-1 text-[#566a62] hover:bg-[#ece1c8] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Differentiated Learning Grade Mode Selector (§25) */}
          <div className="mt-3 rounded-2xl border border-[#dfd2b4] bg-white p-2.5 text-[11px]">
            <div className="flex items-center gap-1.5 font-extrabold text-[#184f40]">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Chế độ khối lớp (cấu hình giáo viên):</span>
            </div>
            <div className="mt-1.5 grid grid-cols-3 gap-1">
              {(['GRADE_6', 'GRADE_7', 'GRADE_8'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeBand(g)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-extrabold cursor-pointer ${
                    gradeBand === g
                      ? 'bg-[#18594b] text-[#fff8e6]'
                      : 'bg-[#f4ecd8] text-[#354c44] hover:bg-[#e8dcbe]'
                  }`}
                >
                  {g === 'GRADE_6' ? 'Lớp 6' : g === 'GRADE_7' ? 'Lớp 7 (MR)' : 'Lớp 8 (MR)'}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-[#556961]">
              {HUE01_GRADE_POLICIES[gradeBand].modeDescription}
            </p>
          </div>

          <div className="mt-3 space-y-2">
            {HUE01_QUEST_DEFINITIONS.map((q) => {
              const st = questStates[q.questId];
              const isDone = st?.state === 'COMPLETED';
              const zone = HUE01_ZONES.find((z) => z.zoneId === q.zoneId);
              return (
                <div
                  key={q.questId}
                  data-testid={`hue01-quest-card-${q.questId}`}
                  className={`rounded-2xl border p-3 text-xs ${
                    isDone
                      ? 'border-[#8dc6ae] bg-[#eef8f3]'
                      : 'border-[#dfd2b4] bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] font-black text-[#8f2e20]">
                        {q.questId} · {q.fiveKCompetencies.join(' · ')}
                      </span>
                      <h3 className="font-display text-xs font-black text-[#17322b]">
                        {q.missionNumber}. {q.questTitle} — {q.gameSubtitle}
                      </h3>
                      <p className="mt-0.5 text-[10px] text-[#5d7068]">{q.curriculumReference}</p>
                    </div>
                    {isDone && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#196b52]" />}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {zone && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuestPanelOpen(false);
                          const ex = HUE01_MUSEUM_EXHIBITS[q.questId as Hue01MissionId];
                          if (ex) {
                            setExternalWalkReq({ target: ex.standPos, seq: Date.now() });
                          }
                        }}
                        className="rounded-lg border border-[#cbb78c] bg-[#faf4e4] px-2.5 py-1 text-[10.5px] font-bold text-[#354c44] hover:bg-[#efe2c4] cursor-pointer"
                      >
                        Đi tới khu trưng bày
                      </button>
                    )}
                    <button
                      type="button"
                      data-testid={`hue01-launch-${q.questId}`}
                      onClick={() => {
                        setQuestPanelOpen(false);
                        launchMissionMinigame(q.questId as Hue01MissionId);
                      }}
                      className="rounded-lg bg-[#18594b] px-2.5 py-1 text-[10.5px] font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
                    >
                      {isDone ? 'Chơi lại' : 'Thực hiện ngay'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-[#dfd1b2] pt-3">
            <button
              type="button"
              data-testid="hue01-open-reflection-btn"
              onClick={() => {
                setQuestPanelOpen(false);
                setReflectionOpen(true);
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#c89e4c] bg-[#fff9ea] px-3 py-2 text-xs font-extrabold text-[#7a4b0b] hover:bg-[#f5e6c0] cursor-pointer"
            >
              <Feather className="h-3.5 w-3.5" />
              <span>Phản tư (K4)</span>
            </button>
            <button
              type="button"
              data-testid="hue01-drawer-stamp-btn"
              onClick={() => {
                setQuestPanelOpen(false);
                if (stampGranted) {
                  setStampCinematicOpen(true);
                } else {
                  void handleRequestOfficialStamp();
                }
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#9b3424] px-3 py-2 text-xs font-extrabold text-[#fff8eb] hover:bg-[#b13d2b] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{stampGranted ? 'Xem Con dấu 01' : 'Khắc dấu 01 (K5)'}</span>
            </button>
          </div>
        </aside>
      )}

      {/* Shared Phase 09 Minimalist HUD (unmounted during MISSION_ACTIVE) */}
      {!activeMinigame && (
        <HeritageGameplayHUD
          stationLabel={`Trạm 01 · ${HUE01_STATION_CONFIG.stationTitle}`}
          sceneLabel={`Tháp Phú Diên · ${completedMissionIds.length}/5 nhiệm vụ · ${HUE01_GRADE_POLICIES[gradeBand].label}`}
          studentDisplayName={playerConfig.displayName}
          earnedStampsCount={earnedStampsCount}
          totalStampsCount={totalStampsCount}
          activeQuestCount={5 - completedMissionIds.length}
          discoveriesCount={discoveries.length}
          audioSettings={audioSettings}
          reducedMotion={reducedMotion}
          onBackToMap={() => navigate(ROUTES.STUDENT_MAP_HUE)}
          onOpenPassport={() => setPassportOpen(true)}
          onOpenInventory={() =>
            showToast(
              `Túi đồ khảo cổ: Chổi khảo cổ, Kính lúp, Hộ chiếu Di sản và ${discoveries.length} hồ sơ hiện vật đã ghi nhận.`,
            )
          }
          onOpenJournal={() => setJournalOpen(true)}
          onToggleQuests={() => setQuestPanelOpen((v) => !v)}
          onToggleDau={() => setDauOpen((v) => !v)}
          onUpdateAudio={(patch) => setAudioSettings(audioRef.current!.updateSettings(patch))}
          onToggleReducedMotion={() => setReducedMotion((v) => !v)}
        />
      )}

      {/* Independent Canvas Minigame Host (§22) */}
      {activeMinigame && (
        <CanvasMinigameHost
          module={activeMinigame.module}
          userId={sessionUserId}
          reducedMotion={reducedMotion}
          priorAttempts={attempts.filter((a) => a.gameId === activeMinigame.missionId)}
          onRequestHint={handleRequestHint}
          onAttemptFinished={(res) => void handleAttemptFinished(res)}
          onClose={() => setActiveMinigame(null)}
        />
      )}

      {/* Robot AI DẤU Companion Drawer (§23) */}
      {dauOpen && (
        <DauCompanionDrawer
          stationTitle={HUE01_STATION_CONFIG.stationTitle}
          latestResponse={dauResponse}
          onRequestHint={handleRequestHint}
          onAskQuestion={handleAskDau}
          onClose={() => setDauOpen(false)}
        />
      )}

      {/* Archaeological Knowledge Journal Modal (§24) */}
      {journalOpen && (
        <KnowledgeJournalModal
          stationTitle={`${HUE01_STATION_CONFIG.stationTitle} · Nhật ký khảo cổ`}
          discoveries={discoveries}
          reflections={reflections}
          resources={HUE01_KNOWLEDGE_RESOURCES}
          onOpenReflection={() => {
            setJournalOpen(false);
            setReflectionOpen(true);
          }}
          onClose={() => setJournalOpen(false)}
        />
      )}

      {/* Station Reflection & Heritage Conservation Modal (§26) */}
      {reflectionOpen && (
        <ReflectionModal
          stationTitle={HUE01_STATION_CONFIG.stationTitle}
          onSubmit={(payload) => void handleSubmitReflection(payload)}
          onClose={() => setReflectionOpen(false)}
        />
      )}

      {/* Official NHÀ KHẢO CỔ NHÍ Stamp Reward Cinematic (§27–§28) */}
      {stampCinematicOpen && (
        <StampRewardCinematic
          stationTitle={HUE01_STATION_CONFIG.stationTitle}
          stampLabel={HUE01_STATION_CONFIG.stamp.name}
          stampId={HUE01_STATION_CONFIG.stamp.stampId}
          stampImageUrl={HUE01_STATION_CONFIG.stamp.imageUrl}
          completedMissionsSummary={HUE01_QUEST_DEFINITIONS.map(
            (q) => `${q.questId} · ${q.questTitle}`,
          )}
          discoveriesCount={discoveries.length}
          isSandboxPreview={false}
          onOpenPassport={() => {
            setStampCinematicOpen(false);
            setPassportOpen(true);
          }}
          onReturnToMap={() => {
            setStampCinematicOpen(false);
            navigate(ROUTES.STUDENT_MAP_HUE);
          }}
          onClose={() => setStampCinematicOpen(false)}
        />
      )}

      {/* Heritage Passport Overlay */}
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
      {/* Dedicated Lazy-Loaded 3D / High-Res Heritage Artifact Viewer */}
      {artifactViewerId && (
        <HeritageArtifactViewerModal
          artifact={getArtifactById(artifactViewerId) ?? null}
          reducedMotion={reducedMotion}
          onClose={() => setArtifactViewerId(null)}
        />
      )}
    </main>
  );
}