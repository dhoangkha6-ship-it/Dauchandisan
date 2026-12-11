import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpDown,
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  GraduationCap,
  Maximize2,
  Minimize2,
  ScrollText,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { ROUTES } from '../../../../constants/routes';
import hue02MuseumBackdrop from '../../../../assets/images/hue02_historical_museum_v10_1796748592094.jpg';
import type { CharacterConfigModel } from '../../../../features/character';
import { passportService, PassportViewer } from '../../../../features/passport';
import { usePassportStore } from '../../../../stores/passportStore';
import {
  Illustrated2DStage,
  type StageHotspotConfig,
  type StageNpcConfig,
} from '../../../core/scenes/Illustrated2DStage';
import { V10_SCENE_SPATIAL_CONFIGS, type Point2D } from '../../../core/scenes/WorldScaleSystem';
import {
  FirstPersonViewStage2D,
  type FirstPersonHotspot2D,
} from '../../../../world/components/FirstPersonViewStage2D';
import { getStationViewpoints, getV21MissionAsset } from '../../../../world/v21AssetPipeline';
import { CanvasMissionEngine2D } from '../../../core/minigames/CanvasMissionEngine2D';
import { AiLearningCompanion } from '../../../core/ai/AiLearningCompanion';
import { DauCompanionDrawer } from '../../../core/ai/DauCompanionDrawer';
import { ReflectionModal } from '../../../core/assessment/ReflectionModal';
import { HeritageAudioEngine } from '../../../core/audio/HeritageAudioEngine';
import { DiscoveryAndKnowledgeSystem } from '../../../core/discovery/DiscoverySystem';
import { KnowledgeJournalModal } from '../../../core/discovery/KnowledgeJournalModal';
import { GameplayEventBus } from '../../../core/gameplay/GameplayEventBus';
import { heritageProgressService } from '../../../core/progress/HeritageProgressService';
import { HeritageGameplayHUD } from '../../../shared/components/HeritageGameplayHUD';
import { StampRewardCinematic } from '../../../shared/components/StampRewardCinematic';
import {
  ArrivalStationBanner,
  NpcGuideDialogue,
} from '../../../core/journey/GuidedJourneyUI';
import { findNextRequiredMissionId } from '../../../core/journey/missionSequenceController';
import {
  loadOrCreateMissionAttempt,
  shuffleItemsDeterministic,
  shuffleQuestionOptions,
} from '../../../core/quiz/randomizedAnswerEngine';
import type {
  AiCompanionResponse,
  AudioChannelSettings,
  HintLevel,
  StationProgressSnapshot,
} from '../../../shared/types/heritageGameplay.types';
import {
  evaluateHue02Completion,
  HUE02_COMPETENCY_MAPPINGS,
  HUE02_GRADE_POLICIES,
  HUE02_MISSION_IDS,
  HUE02_STATION_CONFIG,
  type Hue02GradeBand,
  type Hue02MissionId,
} from '../station.config';
import {
  H02_M01_TIMELINE_BY_GRADE,
  H02_M02_INFERENCE_QUESTION,
  H02_M02_THUAN_HOA_CARDS,
  H02_M03_FIGURES_BY_GRADE,
  H02_M04_EVIDENCE_BY_GRADE,
  HUE02_DAU_HINTS,
} from '../station.content';
import {
  HUE02_ZONES,
  type Hue02ZoneSpec,
} from './Hue02IsometricRenderer';

const HUE02_MUSEUM_EXHIBITS: Record<
  Hue02MissionId,
  { pos: Point2D; standPos: Point2D; museumLabel: string }
> = {
  H02_M01: {
    pos: { x: 52, y: 45 },
    standPos: { x: 52, y: 66 },
    museumLabel: 'Niên biểu Lịch sử',
  },
  H02_M02: {
    pos: { x: 38, y: 60 },
    standPos: { x: 52, y: 76 },
    museumLabel: 'Bản đồ Thuận Hóa',
  },
  H02_M03: {
    pos: { x: 70, y: 48 },
    standPos: { x: 67, y: 71 },
    museumLabel: 'Chân dung Nhân vật',
  },
  H02_M04: {
    pos: { x: 84, y: 62 },
    standPos: { x: 79, y: 83 },
    museumLabel: 'Tủ Sử liệu Cổ',
  },
  H02_M05: {
    pos: { x: 72, y: 79 },
    standPos: { x: 63, y: 89 },
    museumLabel: 'Bàn Khôi phục Sử ký',
  },
};

interface Hue02StationSceneProps {
  playerConfig: CharacterConfigModel;
}

/**
 * Phase 11 — Official Station 02 (`HUE-02`: Theo dòng lịch sử).
 * Complete 2.5D interactive archive scene + 5 bespoke GDĐP Grade 7/8 learning mini-games
 * + real SQLite persistence + server-verified idempotent stamp (`STAMP-HUE-02`).
 */
export function Hue02StationScene({ playerConfig }: Hue02StationSceneProps) {
  const navigate = useNavigate();
  const earnedStampsCount = usePassportStore((s) => s.summary.earnedStampsCount);
  const totalStampsCount = usePassportStore((s) => s.summary.totalSlotsCount || 8);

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

  const [gradeBand, setGradeBand] = useState<Hue02GradeBand>('GRADE_7');
  const [progress, setProgress] = useState<StationProgressSnapshot | null>(null);
  const [completedMissions, setCompletedMissions] = useState<Set<string>>(() => new Set());
  const [hasReflection, setHasReflection] = useState(false);
  const [stampEarned, setStampEarned] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [activeMission, setActiveMission] = useState<Hue02MissionId | null>(null);
  const [arrivalVisible, setArrivalVisible] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [dauOpen, setDauOpen] = useState(false);
  const [dauResponse, setDauResponse] = useState<AiCompanionResponse | null>(null);
  const [stampModalOpen, setStampModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [chronicleOpen, setChronicleOpen] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AudioChannelSettings>(() =>
    audioRef.current!.getSettings(),
  );
  const [externalWalkReq, setExternalWalkReq] = useState<{
    target: Point2D;
    seq: number;
    onArrived?: () => void;
  } | null>(null);

  const nearestZoneRef = useRef<Hue02ZoneSpec | null>(HUE02_ZONES[0]);
  const [nearestZone, setNearestZone] = useState<Hue02ZoneSpec | null>(HUE02_ZONES[0]);

  // Hydrate persisted SQLite progress for HUE-02
  useEffect(() => {
    let active = true;
    void heritageProgressService.fetchStationProgress('HUE-02').then((snap) => {
      if (!active || !snap) return;
      setProgress(snap);
      const done = new Set<string>();
      for (const q of Object.values(snap.quests)) {
        if (q.state === 'COMPLETED') done.add(q.questId);
      }
      setCompletedMissions(done);
      setHasReflection(snap.reflections.length > 0);
      setStampEarned(Boolean(snap.stampGranted));
      discoveryRef.current?.hydrateDiscoveries(snap.discoveries);
    });
    return () => {
      active = false;
      audioRef.current?.dispose();
    };
  }, []);

  // Keyboard Enter/E shortcut to interact with nearest exhibit or Historian NPC
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        activeMission ||
        reflectionOpen ||
        journalOpen ||
        passportOpen ||
        dauOpen ||
        stampModalOpen
      ) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const key = e.key.toLowerCase();
      if (key === 'enter' || key === 'e') {
        const z = nearestZoneRef.current;
        if (z?.isGuide) setGuideOpen(true);
        else if (z?.missionId) setActiveMission(z.missionId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMission, reflectionOpen, journalOpen, passportOpen, dauOpen, stampModalOpen]);

  const handleStagePlayerMove = (pos: Point2D) => {
    let closest: Hue02ZoneSpec = HUE02_ZONES[0];
    let bestDist = Math.hypot(pos.x - 28, pos.y - 83);
    for (const [mid, ex] of Object.entries(HUE02_MUSEUM_EXHIBITS) as Array<
      [Hue02MissionId, (typeof HUE02_MUSEUM_EXHIBITS)[Hue02MissionId]]
    >) {
      const d = Math.hypot(pos.x - ex.standPos.x, pos.y - ex.standPos.y);
      if (d < bestDist) {
        bestDist = d;
        const found = HUE02_ZONES.find((z) => z.missionId === mid);
        if (found) closest = found;
      }
    }
    if (closest.zoneId !== nearestZoneRef.current?.zoneId) {
      nearestZoneRef.current = closest;
      setNearestZone(closest);
    }
  };

  const completionCheck = useMemo(
    () => evaluateHue02Completion(gradeBand, completedMissions, hasReflection),
    [gradeBand, completedMissions, hasReflection],
  );

  const policy = HUE02_GRADE_POLICIES[gradeBand];

  const museumNpcs = useMemo<StageNpcConfig[]>(
    () => [
      {
        id: 'hue02-historian-npc',
        name: HUE02_STATION_CONFIG.mainGuideName,
        role: 'Hướng dẫn viên Bảo tàng Lịch sử',
        archetype: 'guide_historian',
        pos: { x: 28, y: 83 },
        interactStandPos: { x: 35, y: 88 },
        direction: 'right',
        pose: guideOpen ? 'talk' : 'idle',
        isAdult: true,
        highlight: true,
        testId: 'hue02-historian-npc',
        onInteract: () => setGuideOpen(true),
      },
    ],
    [guideOpen],
  );

  const museumHotspots = useMemo<StageHotspotConfig[]>(() => {
    const nextReqId = findNextRequiredMissionId(
      policy.requiredMissionIds,
      Array.from(completedMissions),
    );
    return HUE02_MISSION_IDS.map((mid) => {
      const ex = HUE02_MUSEUM_EXHIBITS[mid];
      const done = completedMissions.has(mid);
      return {
        id: mid,
        label: ex.museumLabel,
        pos: ex.pos,
        interactStandPos: ex.standPos,
        completed: done,
        active: !done && nextReqId === mid,
        testId: `hue02-exhibit-${mid}`,
        onInteract: () => setActiveMission(mid),
      };
    });
  }, [completedMissions, policy.requiredMissionIds]);

  const handleMissionSuccess = async (
    missionId: Hue02MissionId,
    summaryTitle: string,
    summaryBody: string,
    metrics: Record<string, string | number | boolean> = {},
  ) => {
    const nextDone = new Set(completedMissions);
    nextDone.add(missionId);
    setCompletedMissions(nextDone);

    const now = new Date().toISOString();
    await heritageProgressService.saveQuestState('HUE-02', {
      questId: missionId,
      stationId: 'HUE-02',
      state: 'COMPLETED',
      acceptedAt: now,
      completedAt: now,
      objectives: {
        [`${missionId}_CORE`]: {
          objectiveId: `${missionId}_CORE`,
          currentCount: 1,
          requiredCount: 1,
          bestScore: 100,
          completed: true,
          completedAt: now,
        },
      },
    });
    await heritageProgressService.recordAttempt('HUE-02', {
      attemptId: `ATT_${missionId}_${Date.now()}`,
      userId: playerConfig.userId ?? 'student',
      gameId: missionId,
      questId: missionId,
      stationId: 'HUE-02',
      startedAt: now,
      finishedAt: now,
      durationSec: 30,
      completedObjectives: [`${missionId}_CORE`],
      correctActions: 1,
      incorrectActions: 0,
      hintsUsed: 0,
      score: 100,
      maximumScore: 100,
      completionStatus: 'PASSED',
      learningEvidence: { gradeBand, ...metrics },
    });
    const discovery = discoveryRef.current!.recordDiscovery({
      stationId: 'HUE-02',
      sceneId: 'HUE_02_ARCHIVE_25D',
      objectId: missionId,
      questId: missionId,
      title: summaryTitle,
      summary: summaryBody,
      category: 'HISTORICAL_EVIDENCE',
      sourceReference: HUE02_COMPETENCY_MAPPINGS[missionId].sourcePages,
    });
    await heritageProgressService.recordDiscovery('HUE-02', discovery.record);
    setToast(`Đã hoàn thành ${missionId}: ${summaryTitle}!`);
    window.setTimeout(() => setToast(null), 4000);
  };

  const handleSaveReflection = async (payload: {
    impression: string;
    questionOrWonder: string;
    conservationAction: string;
  }) => {
    const ok = await heritageProgressService.saveReflection('HUE-02', {
      stationId: 'HUE-02',
      questId: 'H02_M05',
      impression: payload.impression,
      questionOrWonder: payload.questionOrWonder,
      conservationAction: payload.conservationAction,
    });
    if (ok) {
      setHasReflection(true);
      setReflectionOpen(false);
      setToast('Đã lưu ghi chép phản tư Trạm 02 vào hồ sơ học tập.');
      window.setTimeout(() => setToast(null), 3500);
    }
  };

  const handleClaimStamp = async () => {
    if (!completionCheck.eligible) {
      if (completionCheck.reflectionMissing && completionCheck.missingMissionIds.length === 0) {
        setReflectionOpen(true);
      } else {
        setToast(
          `Còn thiếu nhiệm vụ chính khóa (${completionCheck.missingMissionIds.join(', ')}) hoặc phản tư trước khi khắc dấu.`,
        );
      }
      return;
    }
    const res = await heritageProgressService.requestStationCompletion('HUE-02', gradeBand);
    if (res.ok) {
      setStampEarned(true);
      setStampModalOpen(true);
      void passportService.loadMyPassport();
    } else {
      setToast(res.message || 'Máy chủ chưa xác nhận đủ điều kiện khắc dấu.');
    }
  };

  const handleRequestHint = (level: HintLevel) => {
    const missionKey: Hue02MissionId = activeMission ?? (completionCheck.missingMissionIds[0] ?? 'H02_M01');
    const hintText = HUE02_DAU_HINTS[missionKey][level];
    setDauResponse({
      level,
      levelLabel: 'Gợi ý kịch bản Robot DẤU (Trạm 02)',
      message: hintText,
      suggestedResource: HUE02_COMPETENCY_MAPPINGS[missionKey].sourcePages,
      connectionStatus: 'SCRIPTED_STATE_FALLBACK',
      disclosureBadge: 'Gợi ý kịch bản GDĐP lớp 7–8 (không tự chấm tự luận)',
    });
    setDauOpen(true);
  };

  const handleAskDau = (q: string) => {
    const resp = dauRef.current!.answerGroundedQuestion(
      {
        stationId: 'HUE-02',
        stationTitle: HUE02_STATION_CONFIG.stationTitle,
        sceneId: 'HUE_02_ARCHIVE_25D',
        activeQuest: null,
        questState: null,
        unlockedDiscoveries: discoveryRef.current?.getDiscoveries() ?? [],
        recentAttempts: progress?.attempts ?? [],
        hintsUsed: progress?.hintsUsed ?? 0,
        isSandbox: false,
      },
      q,
    );
    setDauResponse(resp);
  };

  const requiredDoneCount = policy.requiredMissionIds.filter((id) => completedMissions.has(id)).length;

  return (
    <main
      data-testid="hue02-station-scene"
      className="relative h-screen w-screen overflow-hidden bg-[#d8c5a0] text-[#1c2b26]"
    >
      {/* Unified Phase 09 HUD (unmounted during MISSION_ACTIVE) */}
      {!activeMission && (
        <HeritageGameplayHUD
          stationLabel="Trạm 02 · Theo dòng lịch sử"
          sceneLabel={`Tuyến ${gradeBand === 'GRADE_7' ? 'Lớp 7' : 'Lớp 8'}: ${requiredDoneCount}/${policy.requiredMissionIds.length} nhiệm vụ`}
          isSandbox={false}
          studentDisplayName={playerConfig.displayName}
          earnedStampsCount={earnedStampsCount}
          totalStampsCount={totalStampsCount}
          activeQuestCount={policy.requiredMissionIds.length - requiredDoneCount}
          discoveriesCount={discoveryRef.current?.getDiscoveries().length ?? 0}
          audioSettings={audioSettings}
          reducedMotion={reducedMotion}
          onBackToMap={() => navigate(ROUTES.STUDENT_MAP_HUE)}
          onOpenPassport={() => setPassportOpen(true)}
          onOpenInventory={() => navigate(ROUTES.STUDENT_INVENTORY)}
          onOpenJournal={() => setJournalOpen(true)}
          onToggleQuests={() => setGuideOpen((v) => !v)}
          onToggleDau={() => handleRequestHint('HINT_L1')}
          onUpdateAudio={(patch) => setAudioSettings(audioRef.current!.updateSettings(patch))}
          onToggleReducedMotion={() => setReducedMotion((v) => !v)}
        />
      )}

      {/* V21.0 FINAL §04 & §18 — True 2D First-Person Eye-Level Trung tâm Văn hóa Huyền Trân Stage */}
      <FirstPersonViewStage2D
        stageTestId="hue02-first-person-stage"
        locationTitle="Trạm 02 · Trung tâm Văn hóa Huyền Trân – Theo dòng lịch sử"
        locationSubtitle="Hành trình Thuận Hóa – Phú Xuân (1306–1788)"
        viewpoints={getStationViewpoints('HUE-02')}
        hotspots={([
          {
            id: 'npc_historian',
            viewpointId: 'h02_gate',
            label: HUE02_STATION_CONFIG.mainGuideName,
            subtitle: 'Người giữ sử liệu Thuận Hóa – Phú Xuân',
            xPct: 30,
            yPct: 58,
            kind: 'npc',
            highlighted: completedMissions.size === 0,
          },
          {
            id: 'H02_M01',
            viewpointId: 'h02_gate',
            label: 'NV1 · Cỗ máy thời gian',
            subtitle: 'Sắp xếp 4 mốc lịch sử Thuận Hóa – Phú Xuân',
            xPct: 68,
            yPct: 58,
            kind: 'mission',
            completed: completedMissions.has('H02_M01'),
            highlighted: !completedMissions.has('H02_M01'),
          },
          {
            id: 'H02_M02',
            viewpointId: 'h02_temple',
            label: 'NV2 · Mảnh ghép Thuận Hóa',
            subtitle: 'Ghép bản đồ & địa danh vùng đất 1306',
            xPct: 34,
            yPct: 60,
            kind: 'mission',
            completed: completedMissions.has('H02_M02'),
            highlighted: completedMissions.has('H02_M01') && !completedMissions.has('H02_M02'),
          },
          {
            id: 'H02_M03',
            viewpointId: 'h02_temple',
            label: 'NV3 · Nhân vật bí ẩn',
            subtitle: 'Giải mã hồ sơ danh nhân lịch sử xứ Huế',
            xPct: 70,
            yPct: 60,
            kind: 'mission',
            completed: completedMissions.has('H02_M03'),
            highlighted: completedMissions.has('H02_M02') && !completedMissions.has('H02_M03'),
          },
          {
            id: 'H02_M04',
            viewpointId: 'h02_shrine',
            label: 'NV4 · Sử liệu biết nói',
            subtitle: 'Phân tích nguồn tư liệu lịch sử gốc',
            xPct: 35,
            yPct: 60,
            kind: 'mission',
            completed: completedMissions.has('H02_M04'),
            highlighted: completedMissions.has('H02_M03') && !completedMissions.has('H02_M04'),
          },
          {
            id: 'H02_M05',
            viewpointId: 'h02_shrine',
            label: 'NV5 · Khôi phục sử ký',
            subtitle: 'Hoàn thiện Trang Sử ký Điện tử',
            xPct: 68,
            yPct: 60,
            kind: 'mission',
            completed: completedMissions.has('H02_M05'),
            highlighted: completedMissions.has('H02_M04') && !completedMissions.has('H02_M05'),
          },
        ] as FirstPersonHotspot2D[])}
        reducedMotion={reducedMotion}
        controlsDisabled={Boolean(activeMission || guideOpen || reflectionOpen || passportOpen)}
        onHotspotSelect={(hotspotId) => {
          if (hotspotId === 'npc_historian') {
            setGuideOpen(true);
            return;
          }
          setActiveMission(hotspotId as Hue02MissionId);
        }}
      />

      {/* Brief Auto-Collapsing Arrival Banner */}
      {!activeMission && (
        <ArrivalStationBanner
          stationNumber="02"
          title="Theo dòng lịch sử"
          subtitle="Gặp Người giữ sử liệu để khôi phục dòng sử Thuận Hóa – Phú Xuân"
          visible={arrivalVisible}
          onDismiss={() => setArrivalVisible(false)}
        />
      )}

      {/* Compact Top-Left Guided Controls (Unmounted during MISSION_ACTIVE) */}
      {!activeMission && (
        <div className="pointer-events-auto fixed left-3 top-20 z-25 flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="hue02-toggle-drawer-btn"
            onClick={() => setDrawerOpen((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#D9A441] bg-[#FFF9ED] px-4 py-2 text-sm font-extrabold text-[#20332E] shadow-md hover:bg-[#F5E7C8] cursor-pointer"
          >
            <GraduationCap className="h-4 w-4 text-[#194C42]" />
            <span>{drawerOpen ? 'Thu gọn lộ trình' : `Lộ trình ${gradeBand === 'GRADE_7' ? 'Lớp 7' : 'Lớp 8'} (${requiredDoneCount}/${policy.requiredMissionIds.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#194C42] bg-[#194C42] px-4 py-2 text-sm font-extrabold text-[#FFF9ED] shadow-md hover:bg-[#133A32] cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-[#D9A441]" />
            <span>Gặp Người giữ sử liệu</span>
          </button>
        </div>
      )}

      {/* Collapsible Grade 7 / Grade 8 Track Selector & Mission Drawer */}
      {drawerOpen && (
      <aside className="pointer-events-auto fixed left-3 top-34 z-30 w-[330px] max-w-[calc(100vw-24px)] rounded-2xl border-2 border-[#C69943] bg-[#FDF8EC]/98 p-4 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-[#8F2521]">
            <GraduationCap className="h-4 w-4" />
            Phân hóa Lớp 7 / Lớp 8
          </span>
          <span className="rounded-md bg-[#f5e7c6] px-1.5 py-0.5 text-[10px] font-bold text-[#6c4812]">
            Mô phỏng sư phạm
          </span>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {(['GRADE_7', 'GRADE_8'] as const).map((g) => (
            <button
              key={g}
              type="button"
              data-testid={`hue02-grade-${g}`}
              onClick={() => setGradeBand(g)}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                gradeBand === g
                  ? 'bg-[#18594b] text-[#fff8e8] shadow-sm'
                  : 'border border-[#d8c49a] bg-white text-[#354c45] hover:bg-[#f6eedb]'
              }`}
            >
              {g === 'GRADE_7' ? 'Lớp 7 (1306–1601)' : 'Lớp 8 (1687–1788)'}
            </button>
          ))}
        </div>

        <p className="mt-1.5 text-[11px] leading-snug text-[#465b54]">{policy.modeDescription}</p>

        {/* 5 Mission Direct Buttons */}
        <div className="mt-2.5 space-y-1">
          {HUE02_MISSION_IDS.map((mid) => {
            const done = completedMissions.has(mid);
            const isExtended = policy.optionalExtendedMissionIds.includes(mid);
            const zone = HUE02_ZONES.find((z) => z.missionId === mid)!;
            return (
              <button
                key={mid}
                type="button"
                data-testid={`hue02-open-${mid}`}
                onClick={() => {
                  const ex = HUE02_MUSEUM_EXHIBITS[mid];
                  if (ex) setExternalWalkReq({ target: ex.standPos, seq: Date.now() });
                  setDrawerOpen(false);
                  setActiveMission(mid);
                }}
                className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                  done
                    ? 'border-[#34a87e] bg-[#ecfdf5] text-[#145341]'
                    : 'border-[#dfd0b1] bg-white text-[#233832] hover:border-[#c69943] hover:bg-[#fffaf0]'
                }`}
              >
                <span className="font-bold">
                  {done ? '✓ ' : '• '}
                  {zone.shortLabel}
                </span>
                <span className="rounded-md bg-[#f4ead2] px-1.5 py-0.5 text-[10px] font-bold text-[#6c4812]">
                  {isExtended ? 'Mở rộng' : 'Chính khóa'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Reflection + Stamp Actions */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            data-testid="hue02-open-reflection"
            onClick={() => setReflectionOpen(true)}
            className="flex-1 rounded-xl border border-[#18594b] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#18594b] hover:bg-[#edf7f4] cursor-pointer"
          >
            {hasReflection ? '✓ Đã phản tư' : 'Ghi phản tư'}
          </button>
          <button
            type="button"
            data-testid="hue02-claim-stamp"
            onClick={() => void handleClaimStamp()}
            className={`flex-1 inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold cursor-pointer ${
              stampEarned
                ? 'bg-[#14634b] text-[#fff8e8]'
                : completionCheck.eligible
                  ? 'bg-[#9c2824] text-[#fff8e8] hover:bg-[#b5322e]'
                  : 'bg-[#d8ccb4] text-[#5e5648]'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>{stampEarned ? 'Đã khắc dấu' : 'Khắc dấu 02'}</span>
          </button>
        </div>

        {completedMissions.has('H02_M05') && (
          <button
            type="button"
            onClick={() => setChronicleOpen(true)}
            className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7c2d12] px-2.5 py-1.5 text-xs font-extrabold text-[#fff6e5] hover:bg-[#9a3412] cursor-pointer"
          >
            <ScrollText className="h-3.5 w-3.5" />
            <span>Xem Trang Sử ký Điện tử</span>
          </button>
        )}
      </aside>
      )}

      {/* Proximity Action Pill (bottom-center, zero floating "Lối vào/Lối ra" clutter) */}
      {nearestZone && !activeMission && (
        <div className="pointer-events-auto fixed bottom-5 left-1/2 z-20 -translate-x-1/2">
          <button
            type="button"
            onClick={() => {
              if (nearestZone.isGuide) setGuideOpen(true);
              else if (nearestZone.missionId) setActiveMission(nearestZone.missionId);
            }}
            className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#d4a446] bg-[#184f40]/95 px-5 py-2.5 text-xs font-extrabold text-[#fff8e6] shadow-xl hover:bg-[#1e6351] cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-[#f5d07a]" />
            <span>Tương tác: {nearestZone.label} (Nhấn Enter)</span>
          </button>
        </div>
      )}

      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-16 right-4 z-40 max-w-sm rounded-2xl border-2 border-[#d4a446] bg-[#184f40] px-4 py-2.5 text-xs font-bold text-[#fff8e6] shadow-xl">
          {toast}
        </div>
      )}

      {/* Guided 2D NPC Dialogue Card (Large 20–24px Instant Dialogue) */}
      {guideOpen && !activeMission && (() => {
        const nextMid = findNextRequiredMissionId(
          policy.requiredMissionIds,
          Array.from(completedMissions),
        ) as Hue02MissionId | null;
        const nextZone = nextMid ? HUE02_ZONES.find((z) => z.missionId === nextMid) : null;
        return (
          <NpcGuideDialogue
            guideArchetype="GUIDE_HISTORIAN"
            guideName={HUE02_STATION_CONFIG.mainGuideName}
            guideRole={`Hướng dẫn viên Trạm 02 · Tuyến ${gradeBand === 'GRADE_7' ? 'Lớp 7' : 'Lớp 8'}`}
            message={
              nextZone
                ? `${HUE02_STATION_CONFIG.mainGuideOpeningLine} Thử thách tiếp theo dành cho em là "${nextZone.label}".`
                : 'Tuyệt vời! Em đã hoàn tất các bàn tư liệu chính khóa của Trạm 02. Hãy ghi phản tư ngắn để khắc con dấu nhé!'
            }
            stepLabel={
              nextZone
                ? `Nhiệm vụ ${requiredDoneCount + 1}/${policy.requiredMissionIds.length}`
                : 'Hoàn thành tuyến học tập'
            }
            primaryActionLabel={nextZone ? `Bắt đầu: ${nextZone.shortLabel}` : 'Ghi phản tư & Khắc dấu'}
            secondaryActionLabel="Khám phá không gian"
            onPrimaryAction={() => {
              setGuideOpen(false);
              if (nextMid) {
                setActiveMission(nextMid);
              } else {
                setReflectionOpen(true);
              }
            }}
            onSecondaryAction={() => setGuideOpen(false)}
            onClose={() => setGuideOpen(false)}
          />
        );
      })()}

      {/* 16:9 Interactive Learning Mini-game Workbench Modal */}
      {activeMission && (
        <Hue02MissionModal
          missionId={activeMission}
          gradeBand={gradeBand}
          playerName={playerConfig.displayName}
          onClose={() => setActiveMission(null)}
          onRequestHint={() => handleRequestHint('HINT_L2')}
          onComplete={async (title, body, metrics) => {
            await handleMissionSuccess(activeMission, title, body, metrics);
            if (activeMission === 'H02_M05') setChronicleOpen(true);
            setActiveMission(null);
          }}
        />
      )}

      {/* Electronic Chronicle Page Artifact (H02_M05) */}
      {chronicleOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#194C42]/80 p-4"
        >
          <div className="w-full max-w-2xl rounded-3xl border-4 border-double border-[#9c2824] bg-[#fdf6e3] p-6 text-[#231914] shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#9c2824]">
                  TRANG SỬ KÝ ĐIỆN TỬ · DẤU CHÂN DI SẢN
                </p>
                <h2 className="mt-1 font-display text-2xl font-black">
                  Trạm 02: Theo dòng lịch sử ({gradeBand === 'GRADE_7' ? 'Tuyến Lớp 7' : 'Tuyến Lớp 8'})
                </h2>
                <p className="mt-0.5 text-xs text-[#644e3c]">
                  Người khôi phục: <strong>{playerConfig.displayName}</strong> · Ngày lập:{' '}
                  {new Date().toLocaleDateString('vi-VN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChronicleOpen(false)}
                className="rounded-xl border border-[#cdb790] bg-white p-1.5 text-[#4a3a2c] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl border border-[#dcc8a0] bg-[#fffcf4] p-4">
              {H02_M01_TIMELINE_BY_GRADE[gradeBand].map((row) => (
                <div key={row.id} className="grid grid-cols-[64px_1fr] gap-3 border-b border-[#efe3c8] pb-2 last:border-none last:pb-0">
                  <span className="font-mono text-sm font-black text-[#9c2824]">{row.year}</span>
                  <div>
                    <p className="text-xs font-extrabold text-[#1e2d28]">{row.eventTitle}</p>
                    <p className="text-[11px] text-[#4e5f58]">Ý nghĩa: {row.historicalSignificance}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] italic text-[#6d5945]">
              * Trang sử ký chỉ hiển thị biệt danh nhân vật và kiến thức đã khôi phục, bảo mật tuyệt đối dữ liệu cá nhân học sinh.
            </p>
          </div>
        </div>
      )}

      {/* Shared Modals */}
      {reflectionOpen && (
        <ReflectionModal
          stationTitle={HUE02_STATION_CONFIG.stationTitle}
          onSubmit={handleSaveReflection}
          onClose={() => setReflectionOpen(false)}
        />
      )}

      {journalOpen && (
        <KnowledgeJournalModal
          stationTitle={HUE02_STATION_CONFIG.stationTitle}
          discoveries={discoveryRef.current?.getDiscoveries() ?? []}
          reflections={progress?.reflections ?? []}
          resources={discoveryRef.current?.listApprovedResources('HUE-02') ?? []}
          onOpenReflection={() => {
            setJournalOpen(false);
            setReflectionOpen(true);
          }}
          onClose={() => setJournalOpen(false)}
        />
      )}

      {dauOpen && (
        <DauCompanionDrawer
          stationTitle={HUE02_STATION_CONFIG.stationTitle}
          latestResponse={dauResponse}
          onRequestHint={handleRequestHint}
          onAskQuestion={handleAskDau}
          onClose={() => setDauOpen(false)}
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

      {stampModalOpen && (
        <StampRewardCinematic
          stationTitle={HUE02_STATION_CONFIG.stationTitle}
          stampLabel={HUE02_STATION_CONFIG.stamp.name}
          stampId={HUE02_STATION_CONFIG.stamp.stampId}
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
    </main>
  );
}

/* ============================================================================
 * 5 BESPOKE 16:9 LEARNING MINI-GAMES FOR HUE-02 (H02_M01 .. H02_M05)
 * ========================================================================== */

function Hue02MissionModal({
  missionId,
  gradeBand,
  playerName,
  onClose,
  onRequestHint,
  onComplete,
}: {
  missionId: Hue02MissionId;
  gradeBand: Hue02GradeBand;
  playerName: string;
  onClose: () => void;
  onRequestHint: () => void;
  onComplete: (
    title: string,
    summary: string,
    metrics?: Record<string, string | number | boolean>,
  ) => Promise<void>;
}) {
  const meta = HUE02_COMPETENCY_MAPPINGS[missionId];
  const modalNode = (
    <div
      data-testid={`hue02-modal-${missionId}`}
      data-mission-mode="FULLSCREEN_IMMERSIVE"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#FFF9ED] text-[#20332E] opacity-100"
    >
      <div className="flex h-full w-full flex-col overflow-hidden">
        {/* Compact High-Contrast Top Bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-[#D9A441] bg-[#194C42] px-5 py-3 text-[#FFF9ED]">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold tracking-wide text-[#F8CC65]">
              Trạm 02 · Theo dòng lịch sử · {gradeBand === 'GRADE_7' ? 'Lớp 7' : 'Lớp 8'}
            </p>
            <h2
              className="mt-0.5 truncate font-display font-bold leading-snug text-[#FFF9ED]"
              style={{ fontSize: 'var(--text-mission-title, clamp(1.75rem, 2.25vw, 2.25rem))' }}
            >
              {missionId === 'H02_M01' && 'Cỗ máy thời gian'}
              {missionId === 'H02_M02' && 'Mảnh ghép Thuận Hóa'}
              {missionId === 'H02_M03' && 'Nhân vật bí ẩn'}
              {missionId === 'H02_M04' && 'Sử liệu biết nói'}
              {missionId === 'H02_M05' && 'Khôi phục sử ký'}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onRequestHint}
              className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl bg-[#F28B30] px-4 py-2 text-sm font-extrabold text-[#20332E] hover:bg-[#FF9C45]"
            >
              Gợi ý Robot DẤU
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng nhiệm vụ"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#A8382B] px-4 py-2 text-sm font-extrabold text-[#FFF9ED] hover:bg-[#8E2D22]"
            >
              <X className="h-5 w-5" />
              <span className="hidden sm:inline">Thoát</span>
            </button>
          </div>
        </header>

        {/* Full-Bleed Gameplay Body with Verified V16.4 Historical Visual Reference */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {(() => {
            const v21Asset = getV21MissionAsset(missionId);
            if (!v21Asset) return null;
            return (
              <div data-testid={`v21-mission-asset-${missionId}`} className="mb-4">
                <CanvasMissionEngine2D
                  missionId={missionId}
                  title={v21Asset.completionCondition}
                  compact
                />
              </div>
            );
          })()}
          {missionId === 'H02_M01' && (
            <M01TimelineGame gradeBand={gradeBand} onComplete={onComplete} />
          )}
          {missionId === 'H02_M02' && <M02ThuanHoaGame onComplete={onComplete} />}
          {missionId === 'H02_M03' && (
            <M03MysteryFigureGame gradeBand={gradeBand} onComplete={onComplete} />
          )}
          {missionId === 'H02_M04' && (
            <M04SpeakingSourcesGame gradeBand={gradeBand} onComplete={onComplete} />
          )}
          {missionId === 'H02_M05' && (
            <M05ChronicleRestoreGame
              gradeBand={gradeBand}
              playerName={playerName}
              onComplete={onComplete}
            />
          )}
        </div>

        {/* Compact Source Footer */}
        <footer className="shrink-0 border-t border-[#EBD9B5] bg-[#FFF8E8] px-5 py-2 text-xs font-medium text-[#58726B] sm:text-sm">
          Nguồn kiến thức: {meta.sourcePages}
        </footer>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}

/** H02_M01 — Interactive Timeline Ordering (4 milestones for Grade 7 or Grade 8) */
function M01TimelineGame({
  gradeBand,
  onComplete,
}: {
  gradeBand: Hue02GradeBand;
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const milestones = H02_M01_TIMELINE_BY_GRADE[gradeBand];
  const [slots, setSlots] = useState<Array<string | null>>([null, null, null, null]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [attempt] = useState(() => loadOrCreateMissionAttempt('student', `H02_M01_${gradeBand}`));
  const shuffled = useMemo(
    () => shuffleItemsDeterministic(milestones, `${attempt.attemptId}::H02_M01_${gradeBand}`),
    [milestones, attempt.attemptId, gradeBand],
  );

  const handlePlace = (slotIdx: number) => {
    if (!selectedCardId) return;
    setSlots((prev) => {
      const next = prev.map((id) => (id === selectedCardId ? null : id));
      next[slotIdx] = selectedCardId;
      return next;
    });
    setSelectedCardId(null);
    setFeedback(null);
  };

  const handleVerify = async () => {
    const correctCount = milestones.reduce((acc, m, idx) => acc + (slots[idx] === m.id ? 1 : 0), 0);
    if (correctCount === milestones.length) {
      setFeedback('Xuất sắc! Đạt 4/4 mốc thời gian chuẩn xác theo đúng trình tự lịch sử.');
      await onComplete(
        'Cỗ máy thời gian (4/4)',
        `Đã khôi phục chính xác 4 mốc lịch sử ${gradeBand === 'GRADE_7' ? 'Thuận Hóa (1306–1601)' : 'Phú Xuân – Tây Sơn (1687–1788)'}.`,
        { correctCount: 4 },
      );
    } else {
      setFeedback(
        `Đúng ${correctCount}/4 mốc. Hãy kiểm tra lại thứ tự năm tăng dần và phân biệt rõ các mốc chuyển giao – đổi tên nhé!`,
      );
    }
  };

  return (
    <div className="space-y-5 text-base">
      <p className="v5-learning-body font-semibold text-[#2E4D44]">
        Chọn một thẻ sự kiện ở hàng dưới rồi nhấn vào ô mốc năm tương ứng trên trục thời gian (1 → 4).
      </p>

      {/* Timeline Slots */}
      <div className="grid gap-3 md:grid-cols-4">
        {milestones.map((m, idx) => {
          const placed = milestones.find((item) => item.id === slots[idx]);
          return (
            <button
              key={m.id}
              type="button"
              data-testid={`m01-slot-${idx}`}
              onClick={() => handlePlace(idx)}
              className={`flex min-h-[156px] flex-col justify-between rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${
                placed
                  ? 'border-[#28584C] bg-[#EFFAF6]'
                  : 'border-dashed border-[#C69943] bg-[#FFFDF7] hover:bg-[#FBF1DA]'
              }`}
            >
              <span className="inline-flex w-fit rounded-lg bg-[#9C2824] px-3 py-1 font-mono text-sm font-black text-[#FFF7E8]">
                Mốc {idx + 1} · {m.year}
              </span>
              {placed ? (
                <div className="mt-2.5">
                  <p className="text-base font-extrabold text-[#17322B]">{placed.eventTitle}</p>
                  <p className="mt-1 text-sm leading-snug text-[#465E56]">{placed.eventDetail}</p>
                </div>
              ) : (
                <p className="mt-4 text-sm italic text-[#7A6D59]">
                  {selectedCardId ? 'Nhấn để đặt thẻ vào mốc này' : 'Chưa đặt sự kiện'}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Unplaced Cards */}
      <div className="rounded-2xl border-2 border-[#E0CFA9] bg-white p-4">
        <p className="mb-3 text-base font-extrabold text-[#28584C]">Kho thẻ sự kiện cần ghép:</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {shuffled.map((card) => {
            const isPlaced = slots.includes(card.id);
            const isSelected = selectedCardId === card.id;
            return (
              <button
                key={card.id}
                type="button"
                data-testid={`m01-card-${card.id}`}
                onClick={() => setSelectedCardId(card.id)}
                className={`rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-[#9C2824] bg-[#FFF3ED] ring-2 ring-[#9C2824]/30'
                    : isPlaced
                      ? 'border-[#C5DDD4] bg-[#F4FAF7] opacity-75'
                      : 'border-[#D6C5A3] bg-[#FDFAF2] hover:border-[#B48332]'
                }`}
              >
                <p className="text-base font-extrabold text-[#1B332C]">{card.eventTitle}</p>
                <p className="mt-1 text-sm leading-snug text-[#4D645C]">{card.eventDetail}</p>
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <p className="rounded-2xl border-2 border-[#F8CC65] bg-[#FFF6DF] px-4 py-3 text-base font-bold text-[#6E460D]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => {
            setSlots([null, null, null, null]);
            setFeedback(null);
          }}
          className="rounded-2xl border-2 border-[#CDB891] bg-white px-5 py-2.5 text-base font-bold text-[#354C45] cursor-pointer"
        >
          Làm lại
        </button>
        <button
          type="button"
          data-testid="m01-submit-btn"
          onClick={() => void handleVerify()}
          className="v5-game-btn rounded-2xl bg-[#28584C] px-6 py-2.5 text-[#FFF8E8] hover:bg-[#1E473D] cursor-pointer"
        >
          Kiểm tra 4 mốc thời gian
        </button>
      </div>
    </div>
  );
}

/** H02_M02 — Mảnh ghép Thuận Hóa (4 ordered cards + 1306 inference question) */
function M02ThuanHoaGame({
  onComplete,
}: {
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const [attempt] = useState(() => loadOrCreateMissionAttempt('student', 'H02_M02'));
  const [order, setOrder] = useState<string[]>(() =>
    shuffleItemsDeterministic(['TH_01', 'TH_02', 'TH_03', 'TH_04'], `${attempt.attemptId}::H02_M02_CARDS`),
  );
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const shuffledOptions = useMemo(
    () => shuffleQuestionOptions('H02_M02_Q1', H02_M02_INFERENCE_QUESTION.options, attempt.attemptId).options,
    [attempt.attemptId],
  );

  const moveCard = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    setOrder((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleSubmit = async () => {
    const cardsCorrect = order.every((id, idx) => id === H02_M02_THUAN_HOA_CARDS[idx].id);
    const chosen = H02_M02_INFERENCE_QUESTION.options.find((o) => o.id === selectedOpt);
    if (!cardsCorrect) {
      setFeedback('Thứ tự 4 mảnh ghép Thuận Hóa chưa đúng chiều thời gian (Trước 1306 → 1306 → 1307 → 1558). Hãy điều chỉnh bằng nút lên/xuống nhé!');
      return;
    }
    if (!chosen) {
      setFeedback('Hãy chọn đáp án cho câu hỏi suy luận về ý nghĩa năm 1306!');
      return;
    }
    if (!chosen.isCorrect) {
      setFeedback(chosen.feedback);
      return;
    }
    setFeedback(chosen.feedback);
    await onComplete(
      'Mảnh ghép Thuận Hóa',
      'Đã sắp xếp chuẩn 4 giai đoạn hình thành Thuận Hóa và nêu đúng ý nghĩa lịch sử năm 1306.',
      { cardsCorrect: true, inferenceCorrect: true },
    );
  };

  return (
    <div className="space-y-5 text-base">
      <div className="rounded-2xl border-2 border-[#E0CFA9] bg-white p-4">
        <p className="text-base font-extrabold text-[#28584C]">
          Bước 1: Sắp xếp 4 mảnh ghép theo đúng tiến trình lịch sử vùng đất Thuận Hóa:
        </p>
        <div className="mt-3 space-y-2.5">
          {order.map((id, idx) => {
            const card = H02_M02_THUAN_HOA_CARDS.find((c) => c.id === id)!;
            return (
              <div
                key={id}
                className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#D6C5A3] bg-[#FDFAF2] p-3.5"
              >
                <div>
                  <span className="rounded-lg bg-[#0F766E] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                    Chặng {idx + 1} · {card.periodTag}
                  </span>
                  <p className="mt-1.5 text-base font-semibold leading-snug text-[#1E342D]">{card.summary}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    aria-label={`Đưa chặng ${idx + 1} lên`}
                    onClick={() => moveCard(idx, -1)}
                    disabled={idx === 0}
                    className="rounded-xl border-2 border-[#C7B38B] bg-white px-3 py-1.5 text-base font-black disabled:opacity-40 cursor-pointer"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Đưa chặng ${idx + 1} xuống`}
                    onClick={() => moveCard(idx, 1)}
                    disabled={idx === order.length - 1}
                    className="rounded-xl border-2 border-[#C7B38B] bg-white px-3 py-1.5 text-base font-black disabled:opacity-40 cursor-pointer"
                  >
                    ↓
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border-2 border-[#E0CFA9] bg-white p-4">
        <p className="v5-question-text text-[#243A36]">
          Bước 2: {H02_M02_INFERENCE_QUESTION.prompt}
        </p>
        <div className="mt-3 space-y-2.5">
          {shuffledOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`m02-opt-${opt.id}`}
              data-option-id={opt.id}
              onClick={() => setSelectedOpt(opt.id)}
              className={`v5-answer-option block w-full rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${
                selectedOpt === opt.id
                  ? 'border-[#28584C] bg-[#ECF8F4] text-[#14473B]'
                  : 'border-[#DFD0B1] bg-[#FDFAF2] hover:border-[#C69943]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <p className="rounded-2xl border-2 border-[#F8CC65] bg-[#FFF6DF] px-4 py-3 text-base font-bold text-[#6E460D]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          data-testid="m02-submit-btn"
          onClick={() => void handleSubmit()}
          className="v5-game-btn inline-flex items-center gap-2 rounded-2xl bg-[#28584C] px-6 py-3 text-[#FFF8E8] hover:bg-[#1E473D] cursor-pointer"
        >
          <ArrowUpDown className="h-4 w-4" />
          <span>Xác nhận Mảnh ghép Thuận Hóa</span>
        </button>
      </div>
    </div>
  );
}

/** H02_M03 — Tủ hồ sơ Nhân vật bí ẩn (3/3 text dossier matching, zero face guessing) */
function M03MysteryFigureGame({
  gradeBand,
  onComplete,
}: {
  gradeBand: Hue02GradeBand;
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const figures = H02_M03_FIGURES_BY_GRADE[gradeBand];
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const [attempt] = useState(() => loadOrCreateMissionAttempt('student', `H02_M03_${gradeBand}`));
  const eventChoices = useMemo(
    () =>
      shuffleItemsDeterministic(
        figures.map((f) => ({ id: f.correctEventId, label: f.eventLabel })),
        `${attempt.attemptId}::H02_M03_${gradeBand}`,
      ),
    [figures, attempt.attemptId, gradeBand],
  );

  const handleSubmit = async () => {
    const score = figures.reduce((acc, f) => acc + (matches[f.id] === f.correctEventId ? 1 : 0), 0);
    if (score === figures.length) {
      await onComplete(
        'Nhân vật bí ẩn (3/3)',
        `Đã giải mã trọn vẹn 3 hồ sơ nhân vật lịch sử (${figures.map((f) => f.figureName).join(', ')}).`,
        { score },
      );
    } else {
      setFeedback(`Đúng ${score}/3 hồ sơ nhân vật. Hãy đối chiếu kỹ mốc năm và vai trò lịch sử của từng nhân vật!`);
    }
  };

  return (
    <div className="space-y-5 text-base">
      <p className="v5-learning-body font-semibold text-[#2E4D44]">
        Mở từng hồ sơ chữ viết trong tủ lưu trữ và ghép mỗi nhân vật lịch sử với đúng sự kiện tiêu biểu.
      </p>

      <div className="grid gap-3.5 md:grid-cols-3">
        {figures.map((fig) => (
          <div key={fig.id} className="flex flex-col justify-between rounded-2xl border-2 border-[#D4BE93] bg-white p-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C2D12] px-3 py-1.5 text-sm font-black text-[#FFF7E8]">
                <UserCheck className="h-4 w-4" />
                <span>{fig.figureName}</span>
              </div>
              <p className="mt-2.5 text-base leading-relaxed text-[#395048]">{fig.roleHint}</p>
              <p className="mt-1.5 text-xs italic text-[#7A6C5A]">{fig.sourceLabel}</p>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-extrabold text-[#28584C]">Chọn sự kiện gắn liền:</label>
              <select
                data-testid={`m03-select-${fig.id}`}
                value={matches[fig.id] ?? ''}
                onChange={(e) => setMatches((prev) => ({ ...prev, [fig.id]: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border-2 border-[#CDB891] bg-[#FDFAF2] p-2.5 text-sm font-bold text-[#1C322C]"
              >
                <option value="">-- Chọn sự kiện --</option>
                {eventChoices.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>

      {feedback && (
        <p className="rounded-2xl border-2 border-[#F8CC65] bg-[#FFF6DF] px-4 py-3 text-base font-bold text-[#6E460D]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          data-testid="m03-submit-btn"
          onClick={() => void handleSubmit()}
          className="v5-game-btn rounded-2xl bg-[#28584C] px-6 py-3 text-[#FFF8E8] hover:bg-[#1E473D] cursor-pointer"
        >
          Kiểm tra Tủ hồ sơ (3/3)
        </button>
      </div>
    </div>
  );
}

/** H02_M04 — Sử liệu biết nói (2 supporting evidence cards + 1-2 sentence explanation pending teacher rubric review) */
function M04SpeakingSourcesGame({
  gradeBand,
  onComplete,
}: {
  gradeBand: Hue02GradeBand;
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const task = H02_M04_EVIDENCE_BY_GRADE[gradeBand];
  const [attempt] = useState(() => loadOrCreateMissionAttempt('student', `H02_M04_${gradeBand}`));
  const shuffledCards = useMemo(
    () => shuffleItemsDeterministic(task.cards, `${attempt.attemptId}::H02_M04_${gradeBand}`),
    [task.cards, attempt.attemptId, gradeBand],
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [explanation, setExplanation] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const toggleCard = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id],
    );
  };

  const handleSubmit = async () => {
    if (selectedIds.length !== 2) {
      setFeedback('Vui lòng chọn đủ 2 thẻ dữ kiện hỗ trợ cho nhận định.');
      return;
    }
    const chosenCards = task.cards.filter((c) => selectedIds.includes(c.id));
    if (!chosenCards.every((c) => c.isSupportingEvidence)) {
      setFeedback('Có ít nhất 1 thẻ dữ kiện thuộc giai đoạn khác, chưa trực tiếp chứng minh nhận định. Hãy rà soát lại nhé!');
      return;
    }
    if (explanation.trim().length < 15) {
      setFeedback('Hãy viết ít nhất 1–2 câu ngắn (từ 15 ký tự trở lên) giải thích mối liên hệ giữa bằng chứng và nhận định để gửi giáo viên duyệt theo Rubric 0–2.');
      return;
    }
    // Persist student open explanation into reflections table so Teacher Assessment LMS (Phase 13) can grade it via Rubric 0–2!
    await heritageProgressService.saveReflection('HUE-02', {
      stationId: 'HUE-02',
      questId: 'H02_M04',
      impression: `[H02_M04 · ${gradeBand}] ${explanation.trim()}`,
      questionOrWonder: `Bằng chứng đã chọn: ${chosenCards.map((c) => c.text).join(' | ')}`,
      conservationAction: 'pending_review (Rubric 0–2 · Giáo viên duyệt)',
    });

    await onComplete(
      'Sử liệu biết nói (Chờ GV duyệt Rubric)',
      'Đã chọn đúng 2 bằng chứng diễn giải và nộp lập luận 1–2 câu về bảng đánh giá Rubric 0–2 của giáo viên.',
      { evidenceSelected: 2, reviewStatus: 'pending_review' },
    );
  };

  return (
    <div className="space-y-5 text-base">
      <div className="rounded-2xl border-2 border-[#1D4ED8]/30 bg-[#EFF6FF] p-4 v5-question-text text-[#1E3A8A]">
        {task.statement}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {shuffledCards.map((card) => {
          const active = selectedIds.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              data-testid={`m04-card-${card.id}`}
              onClick={() => toggleCard(card.id)}
              className={`rounded-2xl border-2 p-4 text-left transition cursor-pointer ${
                active
                  ? 'border-[#1D4ED8] bg-[#E0ECFF]'
                  : 'border-[#DCCAA5] bg-white hover:border-[#93B4F6]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-base font-bold leading-snug text-[#182E29]">{card.text}</p>
                {active && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1D4ED8]" />}
              </div>
              <p className="mt-1.5 text-sm italic text-[#556B63]">{card.paraphraseNote}</p>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border-2 border-[#DFD0B1] bg-white p-4">
        <label className="block text-base font-extrabold text-[#28584C]">{task.explanationPrompt}</label>
        <textarea
          data-testid="m04-explanation-input"
          rows={3}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="Ví dụ: Hai bằng chứng trên cho thấy..."
          className="mt-2.5 w-full rounded-xl border-2 border-[#CDB891] bg-[#FDFAF2] p-3 text-base text-[#1C322C]"
        />
        <div className="mt-3 rounded-xl bg-[#FAF3E0] p-3.5 text-sm text-[#5E4C36]">
          <p className="font-extrabold">Tiêu chí Rubric 0–2 (Giáo viên duyệt, không chấm từ khóa cứng):</p>
          <ul className="mt-1.5 space-y-1">
            {task.rubricLevels.map((r) => (
              <li key={r.score}>• {r.description}</li>
            ))}
          </ul>
        </div>
      </div>

      {feedback && (
        <p className="rounded-2xl border-2 border-[#F8CC65] bg-[#FFF6DF] px-4 py-3 text-base font-bold text-[#6E460D]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          data-testid="m04-submit-btn"
          onClick={() => void handleSubmit()}
          className="v5-game-btn inline-flex items-center gap-2 rounded-2xl bg-[#28584C] px-6 py-3 text-[#FFF8E8] hover:bg-[#1E473D] cursor-pointer"
        >
          <FileText className="h-4 w-4" />
          <span>Gửi lập luận cho thầy cô</span>
        </button>
      </div>
    </div>
  );
}

/** H02_M05 — Khôi phục sử ký (Match 4 rows: Year – Event – Significance + save Electronic Chronicle) */
function M05ChronicleRestoreGame({
  gradeBand,
  playerName,
  onComplete,
}: {
  gradeBand: Hue02GradeBand;
  playerName: string;
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const rows = H02_M01_TIMELINE_BY_GRADE[gradeBand];
  const [selectedSig, setSelectedSig] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const [attempt] = useState(() => loadOrCreateMissionAttempt('student', `H02_M05_${gradeBand}`));
  const sigChoices = useMemo(
    () =>
      shuffleItemsDeterministic(
        rows.map((r) => r.historicalSignificance),
        `${attempt.attemptId}::H02_M05_${gradeBand}`,
      ),
    [rows, attempt.attemptId, gradeBand],
  );

  const handleSubmit = async () => {
    const score = rows.reduce(
      (acc, r) => acc + (selectedSig[r.id] === r.historicalSignificance ? 1 : 0),
      0,
    );
    if (score === rows.length) {
      await onComplete(
        'Khôi phục sử ký (4/4)',
        `Đã hoàn chỉnh 4 bộ Mốc – Sự kiện – Ý nghĩa và lưu Trang Sử ký Điện tử cho ${playerName}.`,
        { chronicleRows: 4 },
      );
    } else {
      setFeedback(`Đúng ${score}/4 dòng sử ký. Hãy đối chiếu kỹ ý nghĩa lịch sử tương ứng với từng mốc sự kiện!`);
    }
  };

  return (
    <div className="space-y-5 text-base">
      <p className="v5-learning-body font-semibold text-[#2E4D44]">
        Ghép đủ 4 dòng <strong>Mốc năm – Sự kiện – Ý nghĩa lịch sử</strong> để khôi phục trọn vẹn Trang Sử ký Điện tử của Trạm 02.
      </p>

      <div className="space-y-3">
        {rows.map((r) => (
          <div
            key={r.id}
            className="grid gap-3 rounded-2xl border-2 border-[#D6C5A3] bg-white p-4 md:grid-cols-[88px_1fr_1.15fr] md:items-center"
          >
            <span className="inline-flex justify-center rounded-xl bg-[#9C2824] px-3 py-2 font-mono text-sm font-black text-[#FFF7E8]">
              {r.year}
            </span>
            <p className="text-base font-extrabold text-[#1A312B]">{r.eventTitle}</p>
            <select
              data-testid={`m05-select-${r.id}`}
              value={selectedSig[r.id] ?? ''}
              onChange={(e) => setSelectedSig((prev) => ({ ...prev, [r.id]: e.target.value }))}
              className="rounded-xl border-2 border-[#CDB891] bg-[#FDFAF2] p-2.5 text-sm font-bold text-[#1C322C]"
            >
              <option value="">-- Chọn ý nghĩa lịch sử --</option>
              {sigChoices.map((sig) => (
                <option key={sig} value={sig}>
                  {sig}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {feedback && (
        <p className="rounded-2xl border-2 border-[#F8CC65] bg-[#FFF6DF] px-4 py-3 text-base font-bold text-[#6E460D]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          data-testid="m05-submit-btn"
          onClick={() => void handleSubmit()}
          className="v5-game-btn inline-flex items-center gap-2 rounded-2xl bg-[#9C2824] px-6 py-3 text-[#FFF8E8] hover:bg-[#B5322E] cursor-pointer"
        >
          <BookOpen className="h-4 w-4" />
          <span>Lưu Trang Sử ký Điện tử (4/4)</span>
        </button>
      </div>
    </div>
  );
}