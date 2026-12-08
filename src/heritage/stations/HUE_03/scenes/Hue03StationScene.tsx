import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  GraduationCap,
  Images,
  Landmark,
  Music,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { ROUTES } from '../../../../constants/routes';
import type { CharacterConfigModel } from '../../../../features/character';
import { passportService, PassportViewer } from '../../../../features/passport';
import { usePassportStore } from '../../../../stores/passportStore';
import { useUIStore } from '../../../../stores/uiStore';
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
import type {
  AiCompanionResponse,
  AudioChannelSettings,
  HintLevel,
  StationProgressSnapshot,
} from '../../../shared/types/heritageGameplay.types';
import {
  evaluateHue03Completion,
  HUE03_COMPETENCY_MAPPINGS,
  HUE03_GRADE_POLICIES,
  HUE03_MISSION_IDS,
  HUE03_REFERENCE_ASSETS,
  HUE03_STATION_CONFIG,
  type Hue03GradeBand,
  type Hue03MissionId,
} from '../station.config';
import {
  H03_M01_BUILDING_FUNCTIONS,
  H03_M01_THREE_RINGS,
  H03_M02_MOTIF_CATEGORIES,
  H03_M02_MOTIF_HOTSPOTS,
  H03_M03_ARTIFACTS,
  H03_M04_COURT_ORGANS,
  H03_M04_TIMELINE_MILESTONES,
  H03_M05_DISTINCTION_QUESTIONS,
  H03_M05_INSTRUMENTS,
  H03_M06_CONSERVATION_SCENARIOS,
  HUE03_DAU_HINTS,
  type MotifCategory,
  type NhaNhacEnsemble,
} from '../station.content';
import {
  clampHue03Movement,
  HUE03_PLAYER_SPAWN,
  HUE03_ZONES,
  renderHue03IsometricScene,
  unprojectHue03Iso,
  type Hue03Point,
  type Hue03ZoneSpec,
} from './Hue03IsometricRenderer';

interface Hue03StationSceneProps {
  playerConfig: CharacterConfigModel;
}

/**
 * Phase 12 — Official Station 03 (`HUE-03`: Giải mã Hoàng thành — Đại Nội Huế).
 * - Skippable arrival cinematic to Ngọ Môn (4.5s).
 * - 2.5D hand-painted isometric Đại Nội Huế (Ngọ Môn – Lầu Ngũ Phụng – Hồ Thái Dịch – Cầu Trung Đạo – Điện Thái Hòa).
 * - 6 interactive Grade 6/7/8 learning mini-games + 4 archival reference photos + SQLite persistence + idempotent stamp `STAMP-HUE-03`.
 */
export function Hue03StationScene({ playerConfig }: Hue03StationSceneProps) {
  const navigate = useNavigate();
  const earnedStampsCount = usePassportStore((s) => s.summary.earnedStampsCount);
  const totalStampsCount = usePassportStore((s) => s.summary.totalSlotsCount || 8);
  const graphicsQuality = useUIStore((s) => s.graphicsQuality);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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

  const [showCinematic, setShowCinematic] = useState(true);
  const [gradeBand, setGradeBand] = useState<Hue03GradeBand>('GRADE_7');
  const [progress, setProgress] = useState<StationProgressSnapshot | null>(null);
  const [completedMissions, setCompletedMissions] = useState<Set<string>>(() => new Set());
  const [hasReflection, setHasReflection] = useState(false);
  const [stampEarned, setStampEarned] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [activeMission, setActiveMission] = useState<Hue03MissionId | null>(null);
  const [guideOpen, setGuideOpen] = useState(true);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [dauOpen, setDauOpen] = useState(false);
  const [dauResponse, setDauResponse] = useState<AiCompanionResponse | null>(null);
  const [stampModalOpen, setStampModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [audioSettings, setAudioSettings] = useState<AudioChannelSettings>(() =>
    audioRef.current!.getSettings(),
  );

  // Auto-finish 4.5s skippable arrival cinematic
  useEffect(() => {
    if (!showCinematic) return;
    const timer = window.setTimeout(() => setShowCinematic(false), 4500);
    return () => window.clearTimeout(timer);
  }, [showCinematic]);

  const playerRef = useRef({
    x: HUE03_PLAYER_SPAWN.x,
    y: HUE03_PLAYER_SPAWN.y,
    facingX: 0,
    facingY: -1,
    isWalking: false,
    target: null as Hue03Point | null,
  });
  const keysRef = useRef<Set<string>>(new Set());
  const nearestZoneRef = useRef<Hue03ZoneSpec | null>(HUE03_ZONES[0]);
  const [nearestZone, setNearestZone] = useState<Hue03ZoneSpec | null>(HUE03_ZONES[0]);
  const rippleRef = useRef<{ x: number; y: number; startedAt: number } | null>(null);
  const elapsedRef = useRef(0);
  const completedRef = useRef(completedMissions);
  completedRef.current = completedMissions;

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
      setHasReflection(snap.reflections.length > 0);
      setStampEarned(Boolean(snap.stampGranted));
      discoveryRef.current?.hydrateDiscoveries(snap.discoveries);
    });
    return () => {
      active = false;
      audioRef.current?.dispose();
    };
  }, []);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showCinematic || activeMission || reflectionOpen || journalOpen || passportOpen || dauOpen || stampModalOpen || galleryOpen) {
        return;
      }
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysRef.current.add(key);
        playerRef.current.target = null;
      } else if (key === 'enter' || key === 'e') {
        const z = nearestZoneRef.current;
        if (z?.isGuide) setGuideOpen(true);
        else if (z?.missionId) setActiveMission(z.missionId);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [showCinematic, activeMission, reflectionOpen, journalOpen, passportOpen, dauOpen, stampModalOpen, galleryOpen]);

  // Single requestAnimationFrame render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastZoneCheck = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsedRef.current += dt;

      const dpr = graphicsQuality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, graphicsQuality === 'high' ? 2 : 1.5);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(320, Math.round(rect.width * dpr));
      const targetH = Math.max(240, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const p = playerRef.current;
      let vx = 0;
      let vy = 0;
      const keys = keysRef.current;
      if (keys.has('w') || keys.has('arrowup')) { vx -= 1; vy -= 1; }
      if (keys.has('s') || keys.has('arrowdown')) { vx += 1; vy += 1; }
      if (keys.has('a') || keys.has('arrowleft')) { vx -= 1; vy += 1; }
      if (keys.has('d') || keys.has('arrowright')) { vx += 1; vy -= 1; }

      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy) || 1;
        const next = clampHue03Movement(
          { x: p.x, y: p.y },
          { x: p.x + (vx / len) * 22 * dt, y: p.y + (vy / len) * 22 * dt },
        );
        p.facingX = vx / len;
        p.facingY = vy / len;
        p.x = next.x;
        p.y = next.y;
        p.isWalking = true;
      } else if (p.target) {
        const dx = p.target.x - p.x;
        const dy = p.target.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1.2) {
          p.target = null;
          p.isWalking = false;
        } else {
          const step = Math.min(dist, 24 * dt);
          const next = clampHue03Movement(
            { x: p.x, y: p.y },
            { x: p.x + (dx / dist) * step, y: p.y + (dy / dist) * step },
          );
          p.facingX = dx / dist;
          p.facingY = dy / dist;
          p.x = next.x;
          p.y = next.y;
          p.isWalking = true;
        }
      } else {
        p.isWalking = false;
      }

      if (elapsedRef.current - lastZoneCheck > 0.2) {
        lastZoneCheck = elapsedRef.current;
        let closest: Hue03ZoneSpec | null = null;
        let bestDist = Infinity;
        for (const z of HUE03_ZONES) {
          const d = Math.hypot(p.x - z.interactPoint.x, p.y - z.interactPoint.y);
          if (d <= z.interactRadius && d < bestDist) {
            bestDist = d;
            closest = z;
          }
        }
        if (closest?.zoneId !== nearestZoneRef.current?.zoneId) {
          nearestZoneRef.current = closest;
          setNearestZone(closest);
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const zoom = rect.width < 640 ? 0.7 : rect.width < 1024 ? 0.86 : 1.02;
      renderHue03IsometricScene(ctx, {
        width: rect.width,
        height: rect.height,
        elapsedSec: elapsedRef.current,
        reducedMotion,
        camera: { x: 50, y: 52, zoom },
        player: {
          x: p.x,
          y: p.y,
          facingX: p.facingX,
          facingY: p.facingY,
          isWalking: p.isWalking,
          config: playerConfig,
        },
        completedMissions: completedRef.current,
        activeZoneId: nearestZoneRef.current?.zoneId ?? null,
        clickRipple: rippleRef.current,
      });
      ctx.restore();

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [graphicsQuality, playerConfig, reducedMotion]);

  const policy = HUE03_GRADE_POLICIES[gradeBand];
  const completionCheck = useMemo(
    () => evaluateHue03Completion(gradeBand, completedMissions, hasReflection),
    [gradeBand, completedMissions, hasReflection],
  );

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const zoom = rect.width < 640 ? 0.7 : rect.width < 1024 ? 0.86 : 1.02;
    const worldPt = unprojectHue03Iso(
      e.clientX - rect.left,
      e.clientY - rect.top,
      { x: 50, y: 52, zoom },
      rect.width,
      rect.height,
    );

    const clickedZone = HUE03_ZONES.find(
      (z) => Math.hypot(worldPt.x - z.center.x, worldPt.y - z.center.y) < 10.5,
    );
    if (clickedZone) {
      playerRef.current.target = { ...clickedZone.interactPoint };
      rippleRef.current = { x: clickedZone.interactPoint.x, y: clickedZone.interactPoint.y, startedAt: elapsedRef.current };
      if (clickedZone.isGuide) setGuideOpen(true);
      else if (clickedZone.missionId) setActiveMission(clickedZone.missionId);
      return;
    }

    const clamped = clampHue03Movement({ x: playerRef.current.x, y: playerRef.current.y }, worldPt);
    playerRef.current.target = clamped;
    rippleRef.current = { x: clamped.x, y: clamped.y, startedAt: elapsedRef.current };
  };

  const handleMissionSuccess = async (
    missionId: Hue03MissionId,
    summaryTitle: string,
    summaryBody: string,
    metrics: Record<string, string | number | boolean> = {},
  ) => {
    const nextDone = new Set(completedMissions);
    nextDone.add(missionId);
    setCompletedMissions(nextDone);

    const now = new Date().toISOString();
    await heritageProgressService.saveQuestState('HUE-03', {
      questId: missionId,
      stationId: 'HUE-03',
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
    await heritageProgressService.recordAttempt('HUE-03', {
      attemptId: `ATT_${missionId}_${Date.now()}`,
      userId: playerConfig.userId ?? 'student',
      gameId: missionId,
      questId: missionId,
      stationId: 'HUE-03',
      startedAt: now,
      finishedAt: now,
      durationSec: 35,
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
      stationId: 'HUE-03',
      sceneId: 'HUE_03_DAI_NOI_25D',
      objectId: missionId,
      questId: missionId,
      title: summaryTitle,
      summary: summaryBody,
      category: 'ARTIFACT_DISCOVERY',
      sourceReference: HUE03_COMPETENCY_MAPPINGS[missionId].sourcePages,
    });
    await heritageProgressService.recordDiscovery('HUE-03', discovery.record);
    setToast(`Hoàn thành ${missionId}: ${summaryTitle}!`);
    window.setTimeout(() => setToast(null), 4000);
  };

  const handleSaveReflection = async (payload: {
    impression: string;
    questionOrWonder: string;
    conservationAction: string;
  }) => {
    const ok = await heritageProgressService.saveReflection('HUE-03', {
      stationId: 'HUE-03',
      questId: 'H03_M06',
      impression: payload.impression,
      questionOrWonder: payload.questionOrWonder,
      conservationAction: payload.conservationAction,
    });
    if (ok) {
      setHasReflection(true);
      setReflectionOpen(false);
      setToast('Đã lưu ghi chép phản tư Trạm 03 vào hồ sơ học tập.');
      window.setTimeout(() => setToast(null), 3500);
    }
  };

  const handleClaimStamp = async () => {
    if (!completionCheck.eligible) {
      if (completionCheck.reflectionMissing && completionCheck.missingMissionIds.length === 0) {
        setReflectionOpen(true);
      } else {
        setToast(
          `Cần hoàn thành nhiệm vụ chính khóa (${completionCheck.missingMissionIds.join(', ')}) và phản tư trước khi khắc dấu.`,
        );
      }
      return;
    }
    const res = await heritageProgressService.requestStationCompletion('HUE-03', gradeBand);
    if (res.ok) {
      setStampEarned(true);
      setStampModalOpen(true);
      void passportService.loadMyPassport();
    } else {
      setToast(res.message || 'Máy chủ chưa xác nhận đủ điều kiện khắc dấu.');
    }
  };

  const handleRequestHint = (level: HintLevel) => {
    const missionKey: Hue03MissionId = activeMission ?? (completionCheck.missingMissionIds[0] ?? 'H03_M01');
    setDauResponse({
      level,
      levelLabel: 'Gợi ý kịch bản Robot DẤU (Trạm 03 · Đại Nội Huế)',
      message: HUE03_DAU_HINTS[missionKey][level],
      suggestedResource: HUE03_COMPETENCY_MAPPINGS[missionKey].sourcePages,
      connectionStatus: 'SCRIPTED_STATE_FALLBACK',
      disclosureBadge: 'Gợi ý kịch bản GDĐP lớp 6–7–8 (không tự chấm câu cam kết)',
    });
    setDauOpen(true);
  };

  const handleAskDau = (q: string) => {
    const resp = dauRef.current!.answerGroundedQuestion(
      {
        stationId: 'HUE-03',
        stationTitle: HUE03_STATION_CONFIG.stationTitle,
        sceneId: 'HUE_03_DAI_NOI_25D',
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
      data-testid="hue03-station-scene"
      className="relative h-screen w-screen overflow-hidden bg-[#d2c09d] text-[#1c2b26]"
    >
      {/* Arrival Cinematic approaching Ngọ Môn (4.5s, skippable immediately) */}
      {showCinematic && (
        <div
          data-testid="hue03-arrival-cinematic"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#DFF3FF] text-[#243A36]"
        >
          <img
            src={HUE03_REFERENCE_ASSETS.ngoMonKyDai}
            alt="Tư liệu toàn cảnh Kỳ Đài và Ngọ Môn – Đại Nội Huế"
            className="absolute inset-0 h-full w-full object-cover opacity-95 transition-transform duration-[4500ms] scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#243A36]/30 via-transparent to-[#FFF8E8]/20" />
          <div className="relative z-10 mx-4 max-w-2xl rounded-3xl border-2 border-[#F5BF53] bg-[#FFFCF5]/95 p-6 text-center shadow-2xl">
            <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-[#28584C]">
              TRẠM 03 · ĐẠI NỘI HUẾ · ĐẾN NGỌ MÔN
            </p>
            <h1 className="mt-2 font-display text-3xl font-black text-[#243A36]">Giải mã Hoàng thành</h1>
            <p className="mt-2 text-sm font-medium text-[#3F5C54]">
              “{HUE03_STATION_CONFIG.mainGuideOpeningLine}”
            </p>
            <button
              type="button"
              data-testid="hue03-skip-cinematic"
              onClick={() => setShowCinematic(false)}
              className="mt-5 rounded-2xl bg-gradient-to-b from-[#F9CE6E] to-[#E9A629] px-5 py-2.5 text-xs font-black text-[#243A36] shadow-md hover:brightness-105 cursor-pointer"
            >
              Vào không gian Đại Nội Huế ngay (Bỏ qua mở màn)
            </button>
          </div>
        </div>
      )}

      {/* Unified Phase 09 HUD */}
      <HeritageGameplayHUD
        stationLabel="Trạm 03 · Giải mã Hoàng thành"
        sceneLabel={`Đại Nội Huế · ${gradeBand === 'GRADE_6' ? 'Lớp 6' : gradeBand === 'GRADE_7' ? 'Lớp 7' : 'Lớp 8'} (${requiredDoneCount}/${policy.requiredMissionIds.length})`}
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

      {/* Interactive 2.5D Isometric Đại Nội Canvas */}
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        aria-label="Không gian 2.5D Đại Nội Huế Trạm 03 Giải mã Hoàng thành"
        className="block h-full w-full cursor-pointer"
      />

      {/* Grade 6 / 7 / 8 Track Switcher & 6-Mission Dock */}
      <aside className="pointer-events-auto fixed left-3 top-20 z-20 w-[312px] max-w-[calc(100vw-24px)] rounded-2xl border-2 border-[#c69943] bg-[#fdf8ec]/95 p-3 shadow-lg backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-[#8f2521]">
            <GraduationCap className="h-3.5 w-3.5" />
            Phân hóa Lớp 6 · 7 · 8
          </span>
          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#f3e4c2] px-2 py-0.5 text-[10px] font-extrabold text-[#6e460d] hover:bg-[#ead4a2] cursor-pointer"
          >
            <Images className="h-3 w-3" />
            <span>4 ảnh Đại Nội</span>
          </button>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1">
          {(['GRADE_6', 'GRADE_7', 'GRADE_8'] as const).map((g) => (
            <button
              key={g}
              type="button"
              data-testid={`hue03-grade-${g}`}
              onClick={() => setGradeBand(g)}
              className={`rounded-xl px-2 py-1.5 text-[11px] font-extrabold transition cursor-pointer ${
                gradeBand === g
                  ? 'bg-[#18594b] text-[#fff8e8] shadow-sm'
                  : 'border border-[#d8c49a] bg-white text-[#354c45] hover:bg-[#f6eedb]'
              }`}
            >
              {g === 'GRADE_6' ? 'Lớp 6' : g === 'GRADE_7' ? 'Lớp 7' : 'Lớp 8'}
            </button>
          ))}
        </div>

        <p className="mt-1.5 text-[11px] leading-snug text-[#465b54]">{policy.modeDescription}</p>

        {/* 6 Mission Buttons */}
        <div className="mt-2 space-y-1">
          {HUE03_MISSION_IDS.map((mid) => {
            const done = completedMissions.has(mid);
            const isExtended = policy.optionalExtendedMissionIds.includes(mid);
            const zone = HUE03_ZONES.find((z) => z.missionId === mid)!;
            return (
              <button
                key={mid}
                type="button"
                data-testid={`hue03-open-${mid}`}
                onClick={() => {
                  playerRef.current.target = { ...zone.interactPoint };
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
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                    isExtended ? 'bg-[#edf2f7] text-[#4a5568]' : 'bg-[#f4ead2] text-[#6c4812]'
                  }`}
                >
                  {isExtended ? 'Mở rộng' : 'Chính khóa'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 flex gap-1.5">
          <button
            type="button"
            data-testid="hue03-open-reflection"
            onClick={() => setReflectionOpen(true)}
            className="flex-1 rounded-xl border border-[#18594b] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#18594b] hover:bg-[#edf7f4] cursor-pointer"
          >
            {hasReflection ? '✓ Đã phản tư' : 'Ghi phản tư'}
          </button>
          <button
            type="button"
            data-testid="hue03-claim-stamp"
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
            <span>{stampEarned ? 'Đã khắc dấu' : 'Khắc dấu 03'}</span>
          </button>
        </div>
      </aside>

      {/* Proximity Action Pill */}
      {nearestZone && !activeMission && !showCinematic && (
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
            <span>Tương tác: {nearestZone.label} (Enter)</span>
          </button>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-16 right-4 z-40 max-w-sm rounded-2xl border-2 border-[#d4a446] bg-[#184f40] px-4 py-2.5 text-xs font-bold text-[#fff8e6] shadow-xl">
          {toast}
        </div>
      )}

      {/* Guide NPC Dialogue */}
      {guideOpen && !activeMission && !showCinematic && (
        <div
          data-testid="hue03-guide-dialogue"
          className="fixed bottom-20 left-1/2 z-30 w-[560px] max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-3xl border-2 border-[#c69943] bg-[#fdf8ec] p-4 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="rounded-lg bg-[#9c2824] px-2.5 py-0.5 text-[10px] font-black uppercase text-[#fff7e8]">
                {HUE03_STATION_CONFIG.mainGuideName}
              </span>
              <p className="mt-2 text-sm font-semibold leading-relaxed text-[#22342e]">
                “{HUE03_STATION_CONFIG.mainGuideOpeningLine}”
              </p>
              <p className="mt-1 text-[11px] text-[#556b63]">
                Sơ đồ học tập giản lược trục Ngọ Môn – Cầu Trung Đạo – Hồ Thái Dịch – Điện Thái Hòa. Em có thể đi qua cổng Ngọ Môn hoặc mở trực tiếp 6 điểm học tập.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="rounded-xl p-1 text-[#5e6e67] hover:bg-[#efe4cc] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Official Đại Nội Archival Reference Gallery Modal */}
      {galleryOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#243A36]/45 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border-2 border-[#d4a446] bg-[#fdf8ec] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e2d2b0] pb-3">
              <div>
                <h2 className="font-display text-lg font-black text-[#17322b]">
                  Tư liệu hình ảnh tham chiếu Đại Nội Huế (Chỉ hiển thị tại Trạm 03)
                </h2>
                <p className="text-xs text-[#4f645d]">
                  Tư liệu đối chiếu kiến trúc Ngọ Môn – Lầu Ngũ Phụng – 3 vòng thành Cố đô Huế.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGalleryOpen(false)}
                className="rounded-xl border border-[#cdb891] bg-white p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { src: HUE03_REFERENCE_ASSETS.ngoMonKyDai, caption: 'Toàn cảnh Kỳ Đài và Ngọ Môn – Lầu Ngũ Phụng' },
                { src: HUE03_REFERENCE_ASSETS.daiNoiOverview, caption: 'Góc nhìn toàn khu Hoàng thành Huế & hào nước' },
                { src: HUE03_REFERENCE_ASSETS.daiNoiTopdown, caption: 'Trục đối xứng Ngọ Môn – Hồ Thái Dịch – Điện Thái Hòa' },
                { src: HUE03_REFERENCE_ASSETS.kinhThanhAerial, caption: 'Cấu trúc tổng thể Kinh thành Huế nhìn từ trên cao' },
              ].map((img) => (
                <figure key={img.src} className="overflow-hidden rounded-2xl border border-[#d6c5a3] bg-white">
                  <img src={img.src} alt={img.caption} className="h-48 w-full object-cover" />
                  <figcaption className="p-2.5 text-xs font-bold text-[#273d36]">{img.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6 Bespoke 16:9 Mission Modals */}
      {activeMission && (
        <Hue03MissionModal
          missionId={activeMission}
          gradeBand={gradeBand}
          onClose={() => setActiveMission(null)}
          onRequestHint={() => handleRequestHint('HINT_L2')}
          onComplete={async (title, summary, metrics) => {
            await handleMissionSuccess(activeMission, title, summary, metrics);
            setActiveMission(null);
          }}
        />
      )}

      {reflectionOpen && (
        <ReflectionModal
          stationTitle={HUE03_STATION_CONFIG.stationTitle}
          onSubmit={handleSaveReflection}
          onClose={() => setReflectionOpen(false)}
        />
      )}

      {journalOpen && (
        <KnowledgeJournalModal
          stationTitle={HUE03_STATION_CONFIG.stationTitle}
          discoveries={discoveryRef.current?.getDiscoveries() ?? []}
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

/* ============================================================================
 * 6 BESPOKE 16:9 LEARNING MINI-GAMES FOR HUE-03 (H03_M01 .. H03_M06)
 * ========================================================================== */

function Hue03MissionModal({
  missionId,
  gradeBand,
  onClose,
  onRequestHint,
  onComplete,
}: {
  missionId: Hue03MissionId;
  gradeBand: Hue03GradeBand;
  onClose: () => void;
  onRequestHint: () => void;
  onComplete: (
    title: string,
    summary: string,
    metrics?: Record<string, string | number | boolean>,
  ) => Promise<void>;
}) {
  const meta = HUE03_COMPETENCY_MAPPINGS[missionId];
  return (
    <div
      data-testid={`hue03-modal-${missionId}`}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#243A36]/45 p-3 sm:p-5 backdrop-blur-xs"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-2 border-[#F5BF53] bg-[#FFFCF5] text-[#243A36] shadow-2xl">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EBD9B5] bg-[#28584C] px-5 py-3 text-[#FFF8E8]">
          <div>
            <p className="font-mono text-[11px] font-bold text-[#f4d482]">
              TRẠM 03 · ĐẠI NỘI HUẾ · {missionId} · NGUỒN: {meta.sourcePages}
            </p>
            <h2 className="font-display text-lg font-black">
              {missionId === 'H03_M01' && 'H03_M01 · Kiến trúc sư kinh đô'}
              {missionId === 'H03_M02' && 'H03_M02 · Truy tìm hoa văn'}
              {missionId === 'H03_M03' && 'H03_M03 · Giám định hiện vật'}
              {missionId === 'H03_M04' && 'H03_M04 · Sắp xếp bộ máy triều đình'}
              {missionId === 'H03_M05' && 'H03_M05 · Người nhạc công cung đình'}
              {missionId === 'H03_M06' && 'H03_M06 · Bảo vệ di sản'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRequestHint}
              className="rounded-xl border border-[#f4d482]/60 bg-[#216654] px-3 py-1.5 text-xs font-bold text-[#fff8e8] hover:bg-[#2a7a65] cursor-pointer"
            >
              Gợi ý Robot DẤU
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng nhiệm vụ"
              className="rounded-xl bg-white/15 p-1.5 text-white hover:bg-white/25 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-5">
          {missionId === 'H03_M01' && <M01CapitalArchitectGame onComplete={onComplete} />}
          {missionId === 'H03_M02' && <M02MotifHunterGame onComplete={onComplete} />}
          {missionId === 'H03_M03' && <M03ArtifactMuseumGame onComplete={onComplete} />}
          {missionId === 'H03_M04' && <M04RoyalCourtGame onComplete={onComplete} />}
          {missionId === 'H03_M05' && <M05CourtMusicGame onComplete={onComplete} />}
          {missionId === 'H03_M06' && (
            <M06HeritageProtectionGame gradeBand={gradeBand} onComplete={onComplete} />
          )}
        </div>
      </div>
    </div>
  );
}

/** H03_M01 — 3 Concentric Citadel Rings + 3 Building Functions */
function M01CapitalArchitectGame({
  onComplete,
}: {
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const [rings, setRings] = useState<{ OUTER: string; MIDDLE: string; INNER: string }>({
    OUTER: '',
    MIDDLE: '',
    INNER: '',
  });
  const [funcs, setFuncs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async () => {
    const ringsOk =
      rings.OUTER === 'RING_KINH_THANH' &&
      rings.MIDDLE === 'RING_HOANG_THANH' &&
      rings.INNER === 'RING_TU_CAM_THANH';
    const funcsOk = H03_M01_BUILDING_FUNCTIONS.every((b) => funcs[b.id] === b.correctFunctionId);
    if (!ringsOk) {
      setFeedback('Thứ tự 3 vòng thành từ ngoài vào trong chưa chuẩn (Kinh thành → Hoàng thành → Tử Cấm Thành). Lưu ý phân biệt rõ 3 vòng, không dùng đồng nghĩa!');
      return;
    }
    if (!funcsOk) {
      setFeedback('Hãy kiểm tra lại chức năng tương ứng của Ngọ Môn, Điện Thái Hòa và Tử Cấm Thành.');
      return;
    }
    await onComplete(
      'Kiến trúc sư kinh đô (3 vòng + 3 chức năng)',
      'Đã lắp ghép chuẩn sơ đồ 3 vòng Kinh thành – Hoàng thành – Tử Cấm Thành và chức năng Ngọ Môn, Điện Thái Hòa, Tử Cấm Thành.',
      { ringsOk: true, funcsOk: true },
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        {/* Interactive Concentric Ring Diagram */}
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4">
          <p className="text-xs font-extrabold text-[#184f40]">
            Phần 1: Lắp ghép 3 vòng thành từ NGOÀI vào TRONG (sơ đồ học tập giản lược, không theo tỉ lệ — căn cứ Hình 2.5):
          </p>
          <div className="mt-3 rounded-2xl border-4 border-[#9c7a44] bg-[#f7efd9] p-4">
            <label className="block text-xs font-black text-[#6c4812]">Vòng ngoài cùng:</label>
            <select
              data-testid="h03-m01-outer"
              value={rings.OUTER}
              onChange={(e) => setRings((p) => ({ ...p, OUTER: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#c69943] bg-white p-2 text-xs font-bold"
            >
              <option value="">-- Chọn vòng thành ngoài cùng --</option>
              {H03_M01_THREE_RINGS.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>

            <div className="mt-3 rounded-2xl border-4 border-[#b45309] bg-[#fdf3de] p-4">
              <label className="block text-xs font-black text-[#9a3412]">Vòng giữa:</label>
              <select
                data-testid="h03-m01-middle"
                value={rings.MIDDLE}
                onChange={(e) => setRings((p) => ({ ...p, MIDDLE: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#c69943] bg-white p-2 text-xs font-bold"
              >
                <option value="">-- Chọn vòng thành ở giữa --</option>
                {H03_M01_THREE_RINGS.map((r) => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>

              <div className="mt-3 rounded-2xl border-4 border-[#9c2824] bg-[#fff5f2] p-4">
                <label className="block text-xs font-black text-[#8f2521]">Vòng trong cùng:</label>
                <select
                  data-testid="h03-m01-inner"
                  value={rings.INNER}
                  onChange={(e) => setRings((p) => ({ ...p, INNER: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#c69943] bg-white p-2 text-xs font-bold"
                >
                  <option value="">-- Chọn vòng thành trong cùng --</option>
                  {H03_M01_THREE_RINGS.map((r) => (
                    <option key={r.id} value={r.id}>{r.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Building Functions + Reference Aerial */}
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-[#d6c5a3] bg-white">
            <img
              src={HUE03_REFERENCE_ASSETS.kinhThanhAerial}
              alt="Ảnh chụp từ trên cao cấu trúc Kinh thành Huế"
              className="h-36 w-full object-cover"
            />
            <p className="px-3 py-1.5 text-[11px] font-bold text-[#4a5f58]">
              Tư liệu tham chiếu cấu trúc 3 vòng Kinh thành – Hoàng thành – Tử Cấm Thành
            </p>
          </div>

          <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4 space-y-2.5">
            <p className="text-xs font-extrabold text-[#184f40]">Phần 2: Ghép 3 công trình với đúng chức năng:</p>
            {H03_M01_BUILDING_FUNCTIONS.map((b) => (
              <div key={b.id}>
                <label className="block text-xs font-black text-[#1d342d]">{b.name}</label>
                <select
                  data-testid={`h03-m01-fn-${b.id}`}
                  value={funcs[b.id] ?? ''}
                  onChange={(e) => setFuncs((p) => ({ ...p, [b.id]: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs font-semibold"
                >
                  <option value="">-- Chọn chức năng --</option>
                  {H03_M01_BUILDING_FUNCTIONS.map((opt) => (
                    <option key={opt.correctFunctionId} value={opt.correctFunctionId}>
                      {opt.functionLabel}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>

      {feedback && (
        <p className="rounded-xl border border-[#d4a446] bg-[#fff6df] px-3 py-2 text-xs font-bold text-[#6e460d]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          data-testid="h03-m01-submit"
          onClick={() => void handleSubmit()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#18594b] px-5 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
        >
          <Landmark className="h-3.5 w-3.5" />
          <span>Lưu sơ đồ Kiến trúc Kinh đô</span>
        </button>
      </div>
    </div>
  );
}

/** H03_M02 — Truy tìm hoa văn (4 hotspots: Rồng, Phụng, Hoa–lá–quả, Tượng quan) */
function M02MotifHunterGame({
  onComplete,
}: {
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const [opened, setOpened] = useState<Set<string>>(() => new Set(['MOTIF_DRAGON']));
  const [answers, setAnswers] = useState<Record<string, MotifCategory | ''>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (opened.size < H03_M02_MOTIF_HOTSPOTS.length) {
      setFeedback(`Em mới mở ${opened.size}/4 điểm quan sát hoa văn. Hãy nhấn mở quan sát đủ cả 4 chi tiết nhé!`);
      return;
    }
    const correct = H03_M02_MOTIF_HOTSPOTS.filter((m) => answers[m.id] === m.correctCategory).length;
    if (correct === H03_M02_MOTIF_HOTSPOTS.length) {
      await onComplete(
        'Truy tìm hoa văn (4/4)',
        'Đã quan sát và phân loại chính xác 4 nhóm hình tượng nghệ thuật: Rồng, Phụng, Hoa–lá–quả và Tượng quan.',
        { correctCount: 4 },
      );
    } else {
      setFeedback(`Đúng ${correct}/4 nhóm hình tượng. Gợi ý: Rồng và Phụng đều thuộc hình tượng động vật (hình tượng nghệ thuật)!`);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#354c45]">
        Mở đủ 4 thẻ hoa văn để quan sát đặc điểm, sau đó phân loại theo <strong>nhóm hình tượng nghệ thuật</strong> (tách biệt với chất liệu).
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        {H03_M02_MOTIF_HOTSPOTS.map((m) => {
          const isOpen = opened.has(m.id);
          return (
            <div key={m.id} className="rounded-2xl border-2 border-[#d6c5a3] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-[#1b332c]">{m.title}</h3>
                <button
                  type="button"
                  onClick={() => setOpened((prev) => new Set(prev).add(m.id))}
                  className="rounded-lg bg-[#f4e5c3] px-2.5 py-1 text-[11px] font-extrabold text-[#6e460d] cursor-pointer"
                >
                  {isOpen ? '✓ Đã mở quan sát' : 'Phóng to quan sát'}
                </button>
              </div>

              {isOpen && (
                <div className="mt-2.5 space-y-2">
                  <p className="text-xs leading-relaxed text-[#3f554e]">{m.description}</p>
                  <p className="text-[10px] italic text-[#7a6d59]">{m.sourceNote}</p>
                  <select
                    data-testid={`h03-m02-${m.id}`}
                    value={answers[m.id] ?? ''}
                    onChange={(e) => setAnswers((p) => ({ ...p, [m.id]: e.target.value as MotifCategory }))}
                    className="w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs font-bold"
                  >
                    <option value="">-- Phân loại nhóm hình tượng --</option>
                    {H03_M02_MOTIF_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {feedback && (
        <p className="rounded-xl border border-[#d4a446] bg-[#fff6df] px-3 py-2 text-xs font-bold text-[#6e460d]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          data-testid="h03-m02-submit"
          onClick={() => void handleSubmit()}
          className="rounded-xl bg-[#18594b] px-5 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
        >
          Lưu bộ sưu tập Hoa văn (4/4)
        </button>
      </div>
    </div>
  );
}

/** H03_M03 — Museum Viewer (5 artifacts with transparent provenance & honest ASSET_REQUIRED 3D disclosure) */
function M03ArtifactMuseumGame({
  onComplete,
}: {
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async () => {
    const score = H03_M03_ARTIFACTS.reduce((acc, art) => {
      const chosen = art.options.find((o) => o.id === answers[art.id]);
      return acc + (chosen?.isCorrect ? 1 : 0);
    }, 0);
    if (score === H03_M03_ARTIFACTS.length) {
      await onComplete(
        'Giám định hiện vật (5/5)',
        'Đã hoàn thành 5 hồ sơ giám định hiện vật Cố đô Huế kèm xuất xứ rõ ràng.',
        { inspectedCount: 5 },
      );
    } else {
      setFeedback(`Đạt ${score}/5 hồ sơ giám định. Hãy đọc kỹ xuất xứ và đặc trưng từng hiện vật rồi kiểm tra lại nhé!`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#0f766e]/30 bg-[#ecfdf5] px-3.5 py-2 text-xs font-semibold text-[#134e4a]">
        Lưu ý minh bạch tư liệu: Mô hình 3D hiện vật `.glb` đang ở trạng thái <strong>ASSET REQUIRED</strong> — tuyệt đối không giả xoay 360° từ ảnh 2D; hệ thống hiển thị ảnh tư liệu có nhãn nguồn và xuất xứ rõ ràng.
      </div>

      <div className="space-y-3">
        {H03_M03_ARTIFACTS.map((art, idx) => (
          <div key={art.id} className="grid gap-3 rounded-2xl border border-[#d6c5a3] bg-white p-3.5 md:grid-cols-[170px_1fr]">
            <div>
              <img
                src={art.referenceImageUrl}
                alt={art.referenceCaption}
                className="h-28 w-full rounded-xl object-cover"
              />
              <p className="mt-1 text-[10px] italic text-[#6d6253]">{art.sourceNote}</p>
            </div>
            <div>
              <p className="text-xs font-black text-[#17322b]">
                Hiện vật {idx + 1}/5 · {art.name}
              </p>
              <p className="mt-0.5 text-[11px] text-[#4d625a]">{art.provenanceNote}</p>
              <p className="mt-2 text-xs font-bold text-[#184f40]">{art.questionPrompt}</p>
              <div className="mt-1.5 grid gap-1.5 sm:grid-cols-3">
                {art.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`h03-m03-${art.id}-${opt.id}`}
                    onClick={() => setAnswers((p) => ({ ...p, [art.id]: opt.id }))}
                    className={`rounded-xl border p-2 text-left text-xs font-semibold transition cursor-pointer ${
                      answers[art.id] === opt.id
                        ? 'border-[#18594b] bg-[#e6f6f0] text-[#114539]'
                        : 'border-[#dfd0b1] bg-[#fdfaf2] hover:border-[#c69943]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {feedback && (
        <p className="rounded-xl border border-[#d4a446] bg-[#fff6df] px-3 py-2 text-xs font-bold text-[#6e460d]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          data-testid="h03-m03-submit"
          onClick={() => void handleSubmit()}
          className="rounded-xl bg-[#18594b] px-5 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
        >
          Lưu sổ Giám định hiện vật (5/5)
        </button>
      </div>
    </div>
  );
}

/** H03_M04 — Royal Court Structure (4 organs) + Timeline (1802, 1805, 1832) */
function M04RoyalCourtGame({
  onComplete,
}: {
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const [organMap, setOrganMap] = useState<Record<string, string>>({});
  const [timeMap, setTimeMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async () => {
    const organScore = H03_M04_COURT_ORGANS.filter((o) => organMap[o.id] === o.correctRoleId).length;
    const timeScore = H03_M04_TIMELINE_MILESTONES.filter((t) => timeMap[t.id] === t.correctEventId).length;
    if (organScore === 4 && timeScore === 3) {
      await onComplete(
        'Sắp xếp bộ máy triều đình (4 chức năng + 3 mốc)',
        'Đã hoàn thành sơ đồ giản lược bộ máy triều Nguyễn (Vua, Lục bộ, Quốc sử quán, Quốc Tử Giám) và 3 mốc 1802–1805–1832.',
        { organScore, timeScore },
      );
    } else {
      setFeedback(`Đạt ${organScore}/4 cơ quan và ${timeScore}/3 mốc thời gian. Hãy rà soát lại chức năng từng cơ quan nhé!`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4 space-y-2.5">
        <p className="text-xs font-extrabold text-[#184f40]">
          Phần 1: Ghép 4 bộ phận trong sơ đồ giản lược bộ máy triều đình nhà Nguyễn (không suy diễn quan hệ trực thuộc ngoài sách):
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {H03_M04_COURT_ORGANS.map((org) => (
            <div key={org.id} className="rounded-xl border border-[#e0cfa9] bg-[#fdfaf2] p-3">
              <p className="text-xs font-black text-[#1d342d]">{org.name}</p>
              <select
                data-testid={`h03-m04-${org.id}`}
                value={organMap[org.id] ?? ''}
                onChange={(e) => setOrganMap((p) => ({ ...p, [org.id]: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-[#cdb891] bg-white p-2 text-xs font-semibold"
              >
                <option value="">-- Chọn chức năng --</option>
                {H03_M04_COURT_ORGANS.map((opt) => (
                  <option key={opt.correctRoleId} value={opt.correctRoleId}>{opt.roleLabel}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4 space-y-2.5">
        <p className="text-xs font-extrabold text-[#184f40]">
          Phần 2: Ghép 3 mốc lịch sử triều Nguyễn và Kinh thành Huế:
        </p>
        <div className="space-y-2">
          {H03_M04_TIMELINE_MILESTONES.map((ms) => (
            <div key={ms.id} className="grid gap-2 sm:grid-cols-[90px_1fr] sm:items-center">
              <span className="rounded-xl bg-[#9c2824] px-3 py-1.5 text-center font-mono text-xs font-black text-[#fff7e8]">
                {ms.year}
              </span>
              <select
                data-testid={`h03-m04-${ms.id}`}
                value={timeMap[ms.id] ?? ''}
                onChange={(e) => setTimeMap((p) => ({ ...p, [ms.id]: e.target.value }))}
                className="rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs font-semibold"
              >
                <option value="">-- Chọn sự kiện năm {ms.year} --</option>
                {H03_M04_TIMELINE_MILESTONES.map((opt) => (
                  <option key={opt.correctEventId} value={opt.correctEventId}>{opt.eventLabel}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      {feedback && (
        <p className="rounded-xl border border-[#d4a446] bg-[#fff6df] px-3 py-2 text-xs font-bold text-[#6e460d]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          data-testid="h03-m04-submit"
          onClick={() => void handleSubmit()}
          className="rounded-xl bg-[#18594b] px-5 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
        >
          Kiểm tra Bộ máy & Mốc lịch sử
        </button>
      </div>
    </div>
  );
}

/** H03_M05 — Court Music Workshop (8 instruments into Đại nhạc / Tiểu nhạc + 2 distinction questions) */
function M05CourtMusicGame({
  onComplete,
}: {
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const [placement, setPlacement] = useState<Record<string, NhaNhacEnsemble>>({});
  const [qAnswers, setQAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async () => {
    const instScore = H03_M05_INSTRUMENTS.filter((i) => placement[i.id] === i.ensemble).length;
    const qScore = H03_M05_DISTINCTION_QUESTIONS.filter((q) => {
      const opt = q.options.find((o) => o.id === qAnswers[q.id]);
      return Boolean(opt?.isCorrect);
    }).length;
    if (instScore === 8 && qScore === 2) {
      await onComplete(
        'Người nhạc công cung đình (8/8 + 2 câu)',
        'Đã phân loại chuẩn 8 nhạc cụ vào dàn Đại nhạc và Tiểu nhạc cùng 2 câu phân biệt Nhã nhạc cung đình Huế.',
        { instScore: 8, qScore: 2 },
      );
    } else {
      setFeedback(`Đạt ${instScore}/8 nhạc cụ và ${qScore}/2 câu phân biệt. Gợi ý: Đại nhạc gồm các nhạc cụ âm lượng vang lớn (trống, não bạt, kèn bầu); Tiểu nhạc gồm các đàn dây và sáo!`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#b45309]/30 bg-[#fffbeb] px-3.5 py-2 text-xs font-semibold text-[#78350f]">
        Minh bạch tư liệu âm thanh: Bản ghi âm gốc Nhã nhạc cung đình có bản quyền ở trạng thái <strong>ASSET REQUIRED</strong> — hệ thống không phát âm thanh tổng hợp giả làm tiếng nhạc cụ thật và không tự động phát âm thanh.
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {H03_M05_INSTRUMENTS.map((ins) => {
          const picked = placement[ins.id];
          return (
            <div key={ins.id} className="flex flex-col justify-between rounded-2xl border border-[#d6c5a3] bg-white p-3">
              <div>
                <p className="text-xs font-black text-[#1d342d]">{ins.name}</p>
                <p className="mt-0.5 text-[11px] text-[#566a62]">{ins.brief}</p>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid={`h03-m05-${ins.id}-DAI`}
                  onClick={() => setPlacement((p) => ({ ...p, [ins.id]: 'DAI_NHAC' }))}
                  className={`rounded-lg px-2 py-1 text-[11px] font-extrabold cursor-pointer ${
                    picked === 'DAI_NHAC'
                      ? 'bg-[#9c2824] text-[#fff8e8]'
                      : 'border border-[#dfd0b1] bg-[#fdfaf2] text-[#354c45]'
                  }`}
                >
                  Đại nhạc
                </button>
                <button
                  type="button"
                  data-testid={`h03-m05-${ins.id}-TIEU`}
                  onClick={() => setPlacement((p) => ({ ...p, [ins.id]: 'TIEU_NHAC' }))}
                  className={`rounded-lg px-2 py-1 text-[11px] font-extrabold cursor-pointer ${
                    picked === 'TIEU_NHAC'
                      ? 'bg-[#18594b] text-[#fff8e8]'
                      : 'border border-[#dfd0b1] bg-[#fdfaf2] text-[#354c45]'
                  }`}
                >
                  Tiểu nhạc
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4 space-y-3">
        {H03_M05_DISTINCTION_QUESTIONS.map((q) => (
          <div key={q.id}>
            <p className="text-xs font-extrabold text-[#184f40]">{q.prompt}</p>
            <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
              {q.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`h03-m05-${q.id}-${opt.id}`}
                  onClick={() => setQAnswers((p) => ({ ...p, [q.id]: opt.id }))}
                  className={`rounded-xl border p-2.5 text-left text-xs font-semibold cursor-pointer ${
                    qAnswers[q.id] === opt.id
                      ? 'border-[#18594b] bg-[#e6f6f0] text-[#114539]'
                      : 'border-[#dfd0b1] bg-[#fdfaf2]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {feedback && (
        <p className="rounded-xl border border-[#d4a446] bg-[#fff6df] px-3 py-2 text-xs font-bold text-[#6e460d]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          data-testid="h03-m05-submit"
          onClick={() => void handleSubmit()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#18594b] px-5 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
        >
          <Music className="h-3.5 w-3.5" />
          <span>Lưu bộ sưu tập Nhã nhạc (8/8 + 2 câu)</span>
        </button>
      </div>
    </div>
  );
}

/** H03_M06 — Bảo vệ di sản (4 NPC dilemmas + Grade 7–8 personal commitment pending teacher review) */
function M06HeritageProtectionGame({
  gradeBand,
  onComplete,
}: {
  gradeBand: Hue03GradeBand;
  onComplete: (t: string, s: string, m?: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [commitment, setCommitment] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const requiresCommitment = gradeBand === 'GRADE_7' || gradeBand === 'GRADE_8';

  const handleSubmit = async () => {
    const goodCount = H03_M06_CONSERVATION_SCENARIOS.filter((s) => choices[s.id] === 'GOOD').length;
    if (goodCount < 4) {
      setFeedback(`Em đã chọn đúng ${goodCount}/4 tình huống bảo vệ di sản. Hãy đọc kỹ hệ quả từng lựa chọn để chọn ứng xử văn minh nhé!`);
      return;
    }
    if (requiresCommitment && commitment.trim().length < 10) {
      setFeedback('Với tuyến Lớp 7–8, hãy viết 1 câu cam kết bảo vệ di sản của bản thân (tối thiểu 10 ký tự) để lưu cho giáo viên đánh giá!');
      return;
    }

    if (commitment.trim().length > 0) {
      await heritageProgressService.saveReflection('HUE-03', {
        stationId: 'HUE-03',
        questId: 'H03_M06',
        impression: `[H03_M06 · Cam kết ${gradeBand}] ${commitment.trim()}`,
        questionOrWonder: 'Hoàn thành 4/4 tình huống bảo vệ di sản Đại Nội Huế',
        conservationAction: commitment.trim(),
      });
    }

    await onComplete(
      'Bảo vệ di sản (4/4 tình huống)',
      requiresCommitment
        ? 'Đã xử lý đúng 4/4 tình huống bảo vệ di sản và gửi câu cam kết cá nhân về hồ sơ giáo viên duyệt.'
        : 'Đã xử lý chuẩn xác 4/4 tình huống ứng xử văn minh bảo vệ di sản Cố đô Huế.',
      { goodCount: 4, hasCommitment: commitment.trim().length > 0 },
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {H03_M06_CONSERVATION_SCENARIOS.map((sc, idx) => {
          const picked = choices[sc.id];
          const pickedOpt = sc.options.find((o) => o.id === picked);
          return (
            <div key={sc.id} className="rounded-2xl border border-[#d6c5a3] bg-white p-4">
              <p className="text-[11px] font-black uppercase text-[#15803d]">
                Tình huống {idx + 1}/4 · {sc.npcTitle}
              </p>
              <p className="mt-1 text-xs font-bold text-[#1d342d]">{sc.situation}</p>
              <div className="mt-2.5 space-y-1.5">
                {sc.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`h03-m06-${sc.id}-${opt.id}`}
                    onClick={() => setChoices((p) => ({ ...p, [sc.id]: opt.id }))}
                    className={`flex w-full items-start justify-between gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold cursor-pointer ${
                      picked === opt.id
                        ? opt.isGood
                          ? 'border-[#15803d] bg-[#ecfdf5] text-[#14532d]'
                          : 'border-[#b91c1c] bg-[#fef2f2] text-[#7f1d1d]'
                        : 'border-[#dfd0b1] bg-[#fdfaf2] hover:border-[#c69943]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {picked === opt.id && opt.isGood && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803d]" />
                    )}
                  </button>
                ))}
              </div>
              {pickedOpt && (
                <p className="mt-2 text-[11px] italic text-[#4d6159]">→ {pickedOpt.consequence}</p>
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4">
        <label className="block text-xs font-extrabold text-[#184f40]">
          Câu cam kết bảo vệ di sản {requiresCommitment ? '(Bắt buộc đối với Lớp 7–8 · Giáo viên đánh giá, không chấm từ khóa)' : '(Khuyến khích cho Lớp 6)'}:
        </label>
        <textarea
          data-testid="h03-m06-commitment"
          rows={2}
          value={commitment}
          onChange={(e) => setCommitment(e.target.value)}
          placeholder="Ví dụ: Em cam kết giữ vệ sinh, không chạm hiện vật cấm và giới thiệu đúng lịch sử Cố đô Huế đến bạn bè..."
          className="mt-2 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2.5 text-xs text-[#1c322c]"
        />
      </div>

      {feedback && (
        <p className="rounded-xl border border-[#d4a446] bg-[#fff6df] px-3 py-2 text-xs font-bold text-[#6e460d]">
          {feedback}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          data-testid="h03-m06-submit"
          onClick={() => void handleSubmit()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803d] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#166534] cursor-pointer"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Hoàn thành Bảo vệ di sản</span>
        </button>
      </div>
    </div>
  );
}