import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const userId = useSessionStore((s) => s.userId) || 'student-local';
  const loginIdentifier = useSessionStore((s) => s.loginIdentifier);
  const earnedStampsCount = usePassportStore((s) => s.summary.earnedStampsCount);
  const totalStampsCount = usePassportStore((s) => s.summary.totalSlotsCount || 8);
  const reducedMotion = useUIStore((s) => s.reducedMotion);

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
  const [playerPos, setPlayerPos] = useState({ x: 38, y: 80 });
  const [direction, setDirection] = useState<SpriteDirection2D>('RIGHT');
  const [isWalking, setIsWalking] = useState(false);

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

  const stageRef = useRef<HTMLElement | null>(null);
  const walkTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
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

  // Smooth WASD / Arrow movement inside the 2D Imperial City plaza
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeMission || inspectingArtifact || reflectionOpen || passportOpen || journalOpen || summaryOpen) {
        return;
      }
      const step = 3.2;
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
      setPlayerPos((prev) => ({
        x: Math.max(10, Math.min(90, prev.x + dx)),
        y: Math.max(58, Math.min(86, prev.y + dy)),
      }));
      setIsWalking(true);
      if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = window.setTimeout(() => setIsWalking(false), 260);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
    };
  }, [activeMission, inspectingArtifact, reflectionOpen, passportOpen, journalOpen, summaryOpen]);

  const walkToPoint = useCallback((tx: number, ty: number) => {
    setPlayerPos((prev) => {
      if (Math.abs(tx - prev.x) > Math.abs(ty - prev.y)) {
        setDirection(tx < prev.x ? 'LEFT' : 'RIGHT');
      } else {
        setDirection(ty < prev.y ? 'BACK' : 'FRONT');
      }
      return {
        x: Math.max(10, Math.min(90, tx)),
        y: Math.max(58, Math.min(86, ty)),
      };
    });
    setIsWalking(true);
    if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
    walkTimerRef.current = window.setTimeout(() => setIsWalking(false), 450);
  }, []);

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

  const guideDialogueOpen =
    !activeMission &&
    !inspectingArtifact &&
    !summaryOpen &&
    (journey.phase === 'MEET_GUIDE' ||
      journey.phase === 'INTRODUCTION' ||
      journey.phase === 'FEEDBACK' ||
      journey.phase === 'NEXT_ACTIVITY');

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

  return (
    <main
      ref={stageRef}
      data-testid="hue03-station-scene"
      data-render-engine="HAND_PAINTED_2D_GUIDED_ADVENTURE"
      className="relative h-screen w-screen overflow-hidden bg-[#FFF8E8] text-[#243A36] select-none"
    >
      {/* =====================================================================
          2D HAND-PAINTED IMPERIAL CITY ENVIRONMENT (Unmounted during MISSION_ACTIVE)
          ===================================================================== */}
      {!activeMission && (
        <div
          data-testid="hue03-2d-world-stage"
        onClick={(e) => {
          if (guideDialogueOpen || activeMission) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const xPct = ((e.clientX - rect.left) / rect.width) * 100;
          const yPct = ((e.clientY - rect.top) / rect.height) * 100;
          walkToPoint(xPct, yPct);
        }}
        className="relative h-full w-full cursor-pointer overflow-hidden"
      >
        {/* Background & Architecture 2D Illustrated Layer */}
        <img
          src={sceneBackdrop}
          alt={
            area === 'NGO_MON_PLAZA'
              ? 'Bối cảnh 2D Quảng trường Ngọ Môn và Lầu Ngũ Phụng Đại Nội Huế'
              : 'Bối cảnh 2D Sân trong Đại Nội Huế, Cầu Trung Đạo và Điện Thái Hòa'
          }
          className="h-full w-full object-cover object-center transition-opacity duration-300"
          draggable={false}
        />

        {/* Soft Daylight Atmosphere Wash (Bright Cream / Sky Blue — Zero Dark Overlay!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(163, 220, 242, 0.14) 0%, rgba(255, 248, 232, 0.04) 55%, rgba(255, 248, 232, 0.34) 100%)',
          }}
        />

        {/* Walkable Stone Courtyard Pathway Indicator */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,248,232,0) 0%, rgba(255,248,232,0.42) 100%)',
          }}
        />

        {/* Scene Area Connector Portal (Walk cleanly between Ngọ Môn Plaza & Inner Courtyard) */}
        <button
          type="button"
          data-testid="hue03-switch-area-btn"
          onClick={(e) => {
            e.stopPropagation();
            setArea((prev) => (prev === 'NGO_MON_PLAZA' ? 'INNER_COURTYARD' : 'NGO_MON_PLAZA'));
            walkToPoint(50, 76);
          }}
          className="pointer-events-auto absolute top-[50%] left-1/2 z-15 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-2 rounded-2xl border-2 border-[#F8CC65] bg-[#FFFCF5]/95 px-4 py-2.5 text-base font-extrabold text-[#243A36] shadow-lg transition hover:scale-105 cursor-pointer"
        >
          <MapPin className="h-5 w-5 text-[#9C2824]" />
          <span>
            {area === 'NGO_MON_PLAZA'
              ? 'Bước qua cổng Ngọ Môn → Sân trong Đại Nội'
              : '← Quay lại Quảng trường Ngọ Môn'}
          </span>
        </button>

        {/* 2D Guide NPC (Cô Minh Khuê — Prominent Gentle Ring Cue) */}
        <button
          type="button"
          data-testid="hue03-guide-npc"
          onClick={(e) => {
            e.stopPropagation();
            walkToPoint(54, 76);
            setJourney((j) => advanceGuidedJourney(j, { type: 'TALK_TO_GUIDE' }));
            playHeritageFeedbackTone('DISCOVER', audioEnabled);
          }}
          style={{ left: '58%', top: '72%' }}
          className="pointer-events-auto absolute z-20 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer group"
          aria-label="Gặp Cô Minh Khuê - Hướng dẫn viên Hoàng thành Huế"
        >
          <span className="mb-1 inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#F8CC65] bg-[#FFFCF5] px-3.5 py-1.5 text-sm font-extrabold text-[#243A36] shadow-md group-hover:bg-[#FDF1CF]">
            <Sparkles className="h-4 w-4 text-[#B77014]" />
            <span>{journey.hasMetGuide ? 'Cô Minh Khuê' : 'Chạm gặp Cô Minh Khuê'}</span>
          </span>
          <div className="relative">
            <span
              aria-hidden="true"
              className="animate-gentle-pulse absolute -bottom-1 left-1/2 h-6 w-20 -translate-x-1/2 rounded-full border-2 border-[#F8CC65] bg-[#F8CC65]/25"
            />
            <ChibiSprite2D
              archetype="GUIDE_IMPERIAL"
              sizePx={104}
              animState="IDLE"
              reducedMotion={reducedMotion}
              label="Cô Minh Khuê"
            />
          </div>
        </button>

        {/* ONLY THE CURRENT ACTIVE MISSION HOTSPOT GLOWS IN THE 2D SCENE (No cluttered list of locked tasks!) */}
        {journey.hasMetGuide && currentZone && currentZone.area === area && (
          <button
            type="button"
            data-testid={`hue03-active-hotspot-${currentZone.missionId}`}
            onClick={(e) => {
              e.stopPropagation();
              walkToPoint(currentZone.xPct, currentZone.yPct + 5);
              handleOpenCurrentMission(currentZone.missionId);
            }}
            style={{ left: `${currentZone.xPct}%`, top: `${currentZone.yPct}%` }}
            className="animate-float-slow pointer-events-auto absolute z-20 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer"
          >
            <span className="rounded-2xl border-2 border-[#28584C] bg-[#F8CC65] px-4 py-2 text-base font-extrabold text-[#243A36] shadow-xl">
              ★ {currentZone.label}
            </span>
            <span className="mt-1.5 h-4 w-4 rounded-full border-2 border-white bg-[#9C2824] shadow-md" />
          </button>
        )}

        {/* 2D Chibi Player Explorer Sprite (Depth-sorted smoothly over pathway) */}
        <div
          style={{
            left: `${playerPos.x}%`,
            top: `${playerPos.y}%`,
            transition: reducedMotion ? 'none' : 'left 340ms ease-out, top 340ms ease-out',
          }}
          className="pointer-events-none absolute z-25 -translate-x-1/2 -translate-y-full"
        >
          <ChibiSprite2D
            gender={playerConfig.gender}
            direction={direction}
            animState={isWalking ? 'WALK' : 'IDLE'}
            outfitId={playerConfig.outfitId}
            accessoryIds={playerConfig.accessoryIds}
            sizePx={112}
            reducedMotion={reducedMotion}
            label={playerConfig.displayName}
          />
        </div>
      </div>
      )}

      {/* =====================================================================
          BRIEF AUTO-COLLAPSING ARRIVAL BANNER (3.2s)
          ===================================================================== */}
      {!activeMission && (
        <ArrivalStationBanner
          stationNumber="03"
          title="GIẢI MÃ HOÀNG THÀNH"
          subtitle="Di chuyển đến gặp Cô Minh Khuê để bắt đầu hành trình khám phá Đại Nội Huế."
          visible={journey.phase === 'ARRIVAL'}
          onDismiss={() => setJourney((j) => advanceGuidedJourney(j, { type: 'FINISH_ARRIVAL' }))}
        />
      )}

      {/* =====================================================================
          MINIMALIST V5.0 HUD (Unmounted during MISSION_ACTIVE)
          ===================================================================== */}
      {!activeMission && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 p-3 sm:p-4">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(ROUTES.STUDENT_MAP_HUE)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 px-4 py-2 text-base font-extrabold text-[#243A36] shadow-md hover:bg-[#FFF8E8] cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5 text-[#28584C]" />
            <span>Bản đồ Huế</span>
          </button>

          <div className="hidden rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 px-4 py-2 text-base font-bold text-[#243A36] shadow-md md:flex md:items-center md:gap-2">
            <Compass className="h-5 w-5 text-[#9C2824]" />
            <span>
              Hoạt động {Math.min(requiredDoneCount + (currentZone ? 1 : 0), policy.requiredMissionIds.length)}/
              {policy.requiredMissionIds.length}
            </span>
            <span className="text-[#58726B]">·</span>
            <span className="text-[#28584C]">
              {gradeBand === 'GRADE_6' ? 'Lớp 6' : gradeBand === 'GRADE_7' ? 'Lớp 7' : 'Lớp 8'}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPassportOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 px-3.5 py-2 text-base font-extrabold text-[#243A36] shadow-md hover:bg-[#FFF8E8] cursor-pointer"
          >
            <BookOpen className="h-5 w-5 text-[#28584C]" />
            <span className="hidden sm:inline">Hộ chiếu ({earnedStampsCount}/{totalStampsCount})</span>
          </button>

          <button
            type="button"
            onClick={() => handleAskDau('HINT_L1')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 px-3.5 py-2 text-base font-extrabold text-[#28584C] shadow-md hover:bg-[#E5F3EC] cursor-pointer"
          >
            <HelpCircle className="h-5 w-5" />
            <span className="hidden sm:inline">Hỗ trợ</span>
          </button>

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

      {/* Subtle Bottom Utility Bar (Compact, never covers playfield) */}
      {!guideDialogueOpen && !activeMission && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex items-center justify-between gap-2 px-4">
          <button
            type="button"
            data-testid="hue03-open-extras-drawer"
            onClick={() => setExtrasDrawerOpen(true)}
            className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 px-4 py-2 text-base font-bold text-[#243A36] shadow-md hover:bg-[#FFF8E8] cursor-pointer"
          >
            <Images className="h-5 w-5 text-[#28584C]" />
            <span>Tư liệu & Mở rộng</span>
          </button>

          <div className="pointer-events-auto flex items-center gap-2">
            {cuuDinhArtifact && (
              <button
                type="button"
                data-testid="hue03-quick-artifact-viewer"
                onClick={() => setInspectingArtifact(cuuDinhArtifact)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 px-4 py-2 text-base font-bold text-[#243A36] shadow-md hover:bg-[#FFF8E8] cursor-pointer"
              >
                <Box className="h-5 w-5 text-[#9C2824]" />
                <span className="hidden sm:inline">Xem hiện vật 3D</span>
              </button>
            )}

            {journey.phase === 'STATION_COMPLETED' && (
              <button
                type="button"
                onClick={() => setSummaryOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-gradient-to-b from-[#F8CC65] to-[#E6A935] px-5 py-2 text-base font-extrabold text-[#243A36] shadow-lg cursor-pointer"
              >
                <Award className="h-5 w-5" />
                <span>{stampEarned ? 'Đã nhận dấu Trạm 03' : 'Tổng kết & Khắc dấu'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          GUIDED NPC DIALOGUE (Only appears when talking to Guide or after activity)
          ===================================================================== */}
      {guideDialogueOpen && activeGuideCopy && (
        <NpcGuideDialogue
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
    </main>
  );
}