import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Compass,
  MapPin,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import {
  CharacterRenderer,
  type CharacterConfigModel,
} from '../../../features/character';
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
import { heritageProgressService } from '../../core/progress/HeritageProgressService';
import { HeritageGameplayHUD } from '../components/HeritageGameplayHUD';
import { GradeLearningBadge, SourceCitationButton } from '../components/SourceCitationButton';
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
  { sky: string; ground: string; water: string; accent: string; landmark: string }
> = {
  CRAFT_WORKSHOP: {
    sky: 'from-[#f6e7c8] via-[#f9f1de] to-[#e7d6b3]',
    ground: '#d8c39b',
    water: '#5fa8a0',
    accent: '#9c2824',
    landmark: 'Xưởng gỗ truyền thống & Giàn phơi tranh (mô phỏng sư phạm)',
  },
  CULTURAL_NHA_RUONG: {
    sky: 'from-[#e5d9ee] via-[#f5eef8] to-[#e9dec9]',
    ground: '#d9cbb3',
    water: '#4f8ea8',
    accent: '#6c3483',
    landmark: 'Nhà rường Huế · Thư phòng & Không gian thanh âm xứ Huế',
  },
  NATURE_RESERVE: {
    sky: 'from-[#cde8f6] via-[#e4f3f7] to-[#cfe5d5]',
    ground: '#9cc29a',
    water: '#2a9d8f',
    accent: '#1b6b4b',
    landmark: 'Không gian thiên nhiên mô phỏng: Bạch Mã → Sông Hương → Tam Giang',
  },
  HERITAGE_CITY: {
    sky: 'from-[#d7ecf7] via-[#edf5f2] to-[#e4dec9]',
    ground: '#c9d7c5',
    water: '#38a3a5',
    accent: '#18594b',
    landmark: 'Mô hình đô thị di sản Huế thu nhỏ (không phải bản đồ quy hoạch chính thức)',
  },
};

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
  const earnedStampsCount = usePassportStore((s) => s.summary.earnedStampsCount);
  const totalStampsCount = usePassportStore((s) => s.summary.totalSlotsCount || 8);

  const inferredGrade = inferStudentGradeFromClassCode(sessionLoginId);
  const [studentGrade, setStudentGrade] = useState<CurriculumGradeLevel>(
    inferredGrade ?? (spec.stationId === 'HUE-06' ? 'GRADE_6' : spec.stationId === 'HUE-08' ? 'GRADE_8' : 'GRADE_7'),
  );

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

  const [progress, setProgress] = useState<StationProgressSnapshot | null>(null);
  const [completedMissions, setCompletedMissions] = useState<Record<string, boolean>>({});
  const [playerPos, setPlayerPos] = useState({ x: 50, y: 78 });
  const [isWalking, setIsWalking] = useState(false);
  const [npcDialogOpen, setNpcDialogOpen] = useState(false);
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

  const palette = THEME_PALETTES[spec.worldTheme];
  const requiredForGrade = spec.gradeRequiredMissions[studentGrade] ?? spec.missions.map((m) => m.missionId);
  const requiredCompletedCount = requiredForGrade.filter((id) => completedMissions[id]).length;
  const allRequiredDone =
    requiredForGrade.length > 0 && requiredCompletedCount >= requiredForGrade.length;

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

  // Keyboard WASD / Arrow movement inside the 2.5D world
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeMission || reflectionOpen || passportOpen || journalOpen) return;
      const step = 3.5;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dx = -step;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dx = step;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dy = -step;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dy = step;
      if (dx !== 0 || dy !== 0) {
        e.preventDefault();
        setIsWalking(true);
        setPlayerPos((p) => ({
          x: Math.max(8, Math.min(92, p.x + dx)),
          y: Math.max(24, Math.min(88, p.y + dy)),
        }));
        window.setTimeout(() => setIsWalking(false), 260);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMission, journalOpen, passportOpen, reflectionOpen]);

  const walkTo = (x: number, y: number, after?: () => void) => {
    setIsWalking(true);
    setPlayerPos({ x: Math.max(8, Math.min(92, x)), y: Math.max(24, Math.min(88, y)) });
    window.setTimeout(() => {
      setIsWalking(false);
      after?.();
    }, reducedMotion ? 40 : 280);
  };

  const handleMissionComplete = async (result: MissionCompletionResult) => {
    setCompletedMissions((prev) => ({ ...prev, [result.missionId]: true }));
    const mSpec = spec.missions.find((m) => m.missionId === result.missionId);

    // 1. Persist mission quest + attempt + discovery (+ pending_review reflection) to SQLite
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

    // 2. Persist creative artifact (painting / cultural card / city plan / chart) to SQLite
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
    setStatusNotice(
      result.reviewStatus === 'PENDING_REVIEW'
        ? `✓ Đã lưu "${mSpec?.title}" ở trạng thái chờ giáo viên chấm Rubric (pending_review)!`
        : `✓ Đã hoàn thành & đồng bộ SQLite nhiệm vụ "${mSpec?.title}"!`,
    );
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

  const nearNpc =
    Math.hypot(playerPos.x - spec.npc.x, playerPos.y - spec.npc.y) < 16;

  return (
    <main
      data-testid={`station-scene-${spec.stationId}`}
      className={`min-h-screen bg-gradient-to-b ${palette.sky} px-3 pb-24 pt-20 text-[#17322b]`}
    >
      <div className="mx-auto max-w-6xl space-y-3">
        {/* Compact Top Station Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d4a446]/80 bg-[#fffcf4]/95 px-4 py-2.5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 font-mono text-xs font-black text-[#fff8e8]"
              style={{ backgroundColor: palette.accent }}
            >
              <MapPin className="h-3.5 w-3.5 text-[#f7dca0]" />
              <span>TRẠM {spec.stationNumber} · {spec.stationId}</span>
            </span>
            <h1 className="font-display text-base sm:text-lg font-black text-[#17322b]">
              {spec.stationTitle}
            </h1>
            <GradeLearningBadge stationId={spec.stationId} studentGrade={studentGrade} />
            <SourceCitationButton stationId={spec.stationId} />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Chọn tuyến khối lớp"
              value={studentGrade}
              onChange={(e) => setStudentGrade(e.target.value as CurriculumGradeLevel)}
              className="rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-2.5 py-1 text-xs font-bold"
            >
              <option value="GRADE_6">Tuyến Lớp 6</option>
              <option value="GRADE_7">Tuyến Lớp 7</option>
              <option value="GRADE_8">Tuyến Lớp 8</option>
            </select>
            <span className="rounded-xl bg-[#eef7f4] px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#18594b]">
              Tuyến {GRADE_LABELS[studentGrade]}: {requiredCompletedCount}/{requiredForGrade.length}
            </span>
            <button
              type="button"
              data-testid={`claim-stamp-open-${spec.stationId}`}
              onClick={() => setReflectionOpen(true)}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 font-extrabold cursor-pointer ${
                progress?.stampGranted
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  : allRequiredDone
                    ? 'bg-[#9c2824] text-[#fff8e8] animate-pulse'
                    : 'border border-[#cdb891] bg-white text-[#4b625a]'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>{progress?.stampGranted ? `✓ ${spec.stampName}` : `Khắc dấu: ${spec.stampName}`}</span>
            </button>
          </div>
        </div>

        {stampBanner && (
          <div className="rounded-2xl border-2 border-[#d4a446] bg-[#fff8dc] px-4 py-2.5 text-xs font-extrabold text-[#7c4d0b] shadow-sm">
            {stampBanner}
          </div>
        )}
        {statusNotice && (
          <div className="rounded-2xl border border-[#18594b]/30 bg-[#eef7f4] px-4 py-2 text-xs font-bold text-[#18594b]">
            {statusNotice}
          </div>
        )}

        {/* 2.5D Hand-Painted Isometric Exploration World */}
        <section
          aria-label={`Không gian khám phá 2.5D ${spec.stationTitle}`}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / rect.width) * 100;
            const ny = ((e.clientY - rect.top) / rect.height) * 100;
            walkTo(nx, ny);
          }}
          className="relative aspect-[16/9] min-h-[380px] w-full overflow-hidden rounded-3xl border-2 border-[#c89f52] shadow-xl select-none cursor-crosshair"
          style={{ backgroundColor: palette.ground }}
        >
          {/* Layered Hand-Painted SVG Backdrop (Sky + Distant Mountains + River + Architecture) */}
          <svg viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none">
            <defs>
              <linearGradient id={`sky-${spec.stationId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={spec.worldTheme === 'CULTURAL_NHA_RUONG' ? '#d8c7e8' : '#bfe3f5'} />
                <stop offset="55%" stopColor="#f8f2e2" />
                <stop offset="100%" stopColor={palette.ground} />
              </linearGradient>
            </defs>
            <rect width="1200" height="675" fill={`url(#sky-${spec.stationId})`} />
            {/* Distant layered mountains */}
            <path d="M0,220 Q180,120 380,195 Q610,105 840,185 Q1040,125 1200,205 L1200,280 L0,280 Z" fill="#89a894" opacity="0.45" />
            <path d="M0,255 Q240,175 500,235 Q760,165 1020,230 L1200,220 L1200,320 L0,320 Z" fill="#6d927c" opacity="0.55" />
            {/* Ambient Waterway / River Shimmer */}
            <path d="M0,340 Q320,305 640,345 T1200,330 L1200,405 Q840,425 540,395 T0,410 Z" fill={palette.water} opacity="0.72" />
            {/* Isometric Courtyard & Natural Pathways */}
            <ellipse cx="600" cy="500" rx="540" ry="175" fill={palette.ground} opacity="0.95" />
            <path d="M180,520 Q420,450 620,515 T1040,475" fill="none" stroke="#efe4cc" strokeWidth="26" strokeLinecap="round" opacity="0.85" />
            {/* Central Traditional Architectural Pavilion (Nhà rường / Xưởng gỗ / Trạm nghiên cứu) */}
            <g transform="translate(520,210)">
              <polygon points="80,0 185,48 -25,48" fill={palette.accent} />
              <polygon points="80,12 170,50 -10,50" fill="#c98d3c" opacity="0.35" />
              <rect x="8" y="48" width="144" height="68" rx="4" fill="#7c4f2b" />
              <rect x="26" y="64" width="38" height="52" fill="#f7e8c6" />
              <rect x="96" y="64" width="38" height="36" fill="#f7e8c6" />
            </g>
            {/* Soft foliage accents */}
            <circle cx="110" cy="310" r="46" fill="#467c55" opacity="0.85" />
            <circle cx="155" cy="330" r="36" fill="#5b9668" opacity="0.9" />
            <circle cx="1090" cy="310" r="52" fill="#467c55" opacity="0.85" />
            <circle cx="1040" cy="335" r="38" fill="#5b9668" opacity="0.9" />
          </svg>

          {/* Interactive NPC Guide */}
          <button
            type="button"
            data-testid={`npc-guide-${spec.stationId}`}
            onClick={(e) => {
              e.stopPropagation();
              walkTo(spec.npc.x, Math.min(86, spec.npc.y + 8), () => setNpcDialogOpen(true));
            }}
            style={{ left: `${spec.npc.x}%`, top: `${spec.npc.y}%` }}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#f4d482] bg-[#18594b] text-[#fff8e8] shadow-lg transition group-hover:scale-110">
              <MessageCircle className="h-5 w-5" />
            </div>
            <span className="mt-1 rounded-lg bg-[#173f33]/90 px-2 py-0.5 text-[10px] font-extrabold text-[#fdf7e8] whitespace-nowrap shadow">
              {spec.npc.name}
            </span>
          </button>

          {/* Interactive Zone Hotspots on the Isometric World */}
          {spec.missions.map((m) => {
            const done = Boolean(completedMissions[m.missionId]);
            const isReq = requiredForGrade.includes(m.missionId);
            return (
              <button
                key={m.missionId}
                type="button"
                data-testid={`zone-pin-${m.missionId}`}
                onClick={(e) => {
                  e.stopPropagation();
                  walkTo(m.zonePos.x, Math.min(86, m.zonePos.y + 6), () => setActiveMission(m));
                }}
                style={{ left: `${m.zonePos.x}%`, top: `${m.zonePos.y}%` }}
                className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 px-2.5 py-1.5 text-left shadow-md transition hover:scale-105 cursor-pointer ${
                  done
                    ? 'border-emerald-400 bg-emerald-50/95 text-emerald-950'
                    : isReq
                      ? 'border-[#d4a446] bg-[#fffcf4]/95 text-[#17322b]'
                      : 'border-[#a78bfa] bg-[#f5f3ff]/95 text-[#4c1d95]'
                }`}
              >
                <div className="flex items-center gap-1 text-[10px] font-mono font-black">
                  {done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Sparkles className="h-3 w-3 text-[#c89632]" />}
                  <span>{m.missionId}</span>
                  {!isReq && <span className="rounded bg-purple-200/80 px-1 text-[9px]">Mở rộng</span>}
                </div>
                <p className="text-[11px] font-extrabold whitespace-nowrap">{m.zoneLabel}</p>
              </button>
            );
          })}

          {/* Student's Official Approved Chibi 3D Character Avatar */}
          <div
            style={{
              left: `${playerPos.x}%`,
              top: `${playerPos.y}%`,
              transition: reducedMotion ? 'none' : 'left 260ms ease-out, top 260ms ease-out',
            }}
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
          >
            <div className="h-24 w-16 drop-shadow-md">
              <CharacterRenderer
                config={playerConfig}
                animationState={isWalking ? 'WALK' : 'IDLE'}
                reducedMotion={reducedMotion}
                size="fill"
              />
            </div>
            <span className="rounded-md bg-[#17322b]/85 px-2 py-0.5 text-[10px] font-bold text-[#fff8e8] whitespace-nowrap">
              {playerConfig.displayName}
            </span>
          </div>

          {/* Bottom-Left Subtle Legend */}
          <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[10px]">
            <span className="rounded-lg bg-black/55 px-2.5 py-1 font-bold text-[#fff8e8]">
              {palette.landmark} · Nhấp chuột/chạm hoặc WASD để di chuyển
            </span>
            {nearNpc && !npcDialogOpen && (
              <span className="rounded-lg bg-[#18594b] px-2.5 py-1 font-bold text-[#fff8e8]">
                Đang ở gần {spec.npc.name} — chạm để trò chuyện
              </span>
            )}
          </div>
        </section>

        {/* Honest Disclaimer Banner */}
        <p className="text-center text-[11px] font-semibold text-[#475f57]">
          {spec.disclaimerBanner}
        </p>
      </div>

      {/* NPC Dialogue Popup */}
      {npcDialogOpen && (
        <div
          role="dialog"
          aria-label={`Hội thoại với ${spec.npc.name}`}
          className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-2xl rounded-3xl border-2 border-[#d4a446] bg-[#fffcf4] p-4 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-extrabold text-[#18594b]">
                {spec.npc.name} · {spec.npc.role}
              </p>
              <p className="mt-1 text-sm font-semibold leading-relaxed text-[#17322b]">
                “{spec.npc.greeting}”
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNpcDialogOpen(false)}
              className="rounded-lg bg-[#efe5cf] p-1 text-[#17322b] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Active Mission Modal */}
      {activeMission && (
        <div
          data-testid={`mission-modal-${activeMission.missionId}`}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5 backdrop-blur-xs"
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-[#d4a446] bg-[#fffcf4] shadow-2xl">
            <header className="flex flex-wrap items-center justify-between gap-2 bg-[#173f33] px-5 py-3.5 text-[#fdf7e8]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-lg bg-[#d4a446] px-2 py-0.5 font-mono text-[10px] font-black text-[#17322b]">
                    {activeMission.missionId}
                  </span>
                  <span className="text-[11px] font-bold text-[#d5e4dc]">
                    {activeMission.sourceRef} (Tr.in {activeMission.printedPage} · PDF {activeMission.pdfPage})
                  </span>
                </div>
                <h2 className="mt-0.5 font-display text-base sm:text-lg font-black">
                  {activeMission.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <SourceCitationButton stationId={spec.stationId} missionId={activeMission.missionId} />
                <button
                  type="button"
                  onClick={() => setActiveMission(null)}
                  aria-label="Đóng nhiệm vụ"
                  className="rounded-lg bg-white/15 p-1.5 hover:bg-white/25 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="overflow-y-auto p-4 sm:p-5 space-y-3.5">
              <p className="rounded-xl bg-[#eef7f4] px-3 py-2 text-xs font-semibold text-[#18594b]">
                <strong>{spec.npc.name}:</strong> “{activeMission.npcIntro}”
              </p>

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
          </div>
        </div>
      )}

      {/* K4–K5 Station Reflection & Server-Verified Stamp Modal */}
      {reflectionOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={(e) => void handleSaveReflectionAndClaimStamp(e)}
            className="w-full max-w-lg rounded-3xl border-2 border-[#d4a446] bg-[#fffcf4] p-5 shadow-2xl space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-black text-[#17322b]">
                K4–K5 · Phản tư & Khắc dấu {spec.stampName}
              </h3>
              <button
                type="button"
                onClick={() => setReflectionOpen(false)}
                className="rounded-lg bg-[#efe5cf] p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[#455e56]">
              Tiến độ bắt buộc tuyến <strong>{GRADE_LABELS[studentGrade]}</strong>:{' '}
              <strong>{requiredCompletedCount}/{requiredForGrade.length}</strong> nhiệm vụ. Con dấu chỉ được máy chủ xác thực và cấp một lần duy nhất (không trùng lặp).
            </p>
            <textarea
              rows={2}
              required
              value={reflectionImpression}
              onChange={(e) => setReflectionImpression(e.target.value)}
              placeholder="Điều em ấn tượng nhất sau khi khám phá trạm này..."
              className="w-full rounded-xl border border-[#cdb891] bg-white p-2.5"
            />
            <input
              type="text"
              value={reflectionAction}
              onChange={(e) => setReflectionAction(e.target.value)}
              placeholder="Một việc em có thể làm để giữ gìn giá trị di sản này..."
              className="w-full rounded-xl border border-[#cdb891] bg-white px-3 py-2"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReflectionOpen(false)}
                className="rounded-xl border border-[#cdb891] bg-white px-3.5 py-2 font-bold cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={!allRequiredDone || reflectionImpression.trim().length < 6}
                className="rounded-xl bg-[#9c2824] px-4 py-2 font-extrabold text-[#fff8e8] disabled:opacity-45 cursor-pointer"
              >
                Xác thực & Khắc dấu {spec.stampName}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Unified Minimalist Gameplay HUD */}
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
        onToggleQuests={() => setNpcDialogOpen((v) => !v)}
        onToggleDau={() => setDauOpen((v) => !v)}
        onUpdateAudio={(patch) => setAudioSettings(audioRef.current!.updateSettings(patch))}
        onToggleReducedMotion={() => setReducedMotion((v) => !v)}
      />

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