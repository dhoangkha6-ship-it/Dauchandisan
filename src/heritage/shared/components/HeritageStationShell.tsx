import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  FlaskConical,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import hue04ArchiveGallery from '../../../assets/images/hue04_archive_gallery_v2_1796725439381.jpg';
import { ROUTES } from '../../../constants/routes';
import { PassportStatus } from '../../../domain/types/enums';
import {
  CharacterRenderer,
  characterService,
  createDefaultCharacterDraft,
  type CharacterConfigModel,
} from '../../../features/character';
import { getHeritageStationById } from '../../../features/maps/hue/HeritageStationRegistry';
import { passportService, PassportViewer } from '../../../features/passport';
import { useCharacterStore } from '../../../stores/characterStore';
import { usePassportStore } from '../../../stores/passportStore';
import { useSessionStore } from '../../../stores/sessionStore';
import type {
  AiCompanionResponse,
  AudioChannelSettings,
  HintLevel,
  StationProgressSnapshot,
} from '../types/heritageGameplay.types';
import { GameplayEventBus } from '../../core/gameplay/GameplayEventBus';
import { DiscoveryAndKnowledgeSystem } from '../../core/discovery/DiscoverySystem';
import { AiLearningCompanion } from '../../core/ai/AiLearningCompanion';
import { HeritageAudioEngine } from '../../core/audio/HeritageAudioEngine';
import { heritageProgressService } from '../../core/progress/HeritageProgressService';
import { KnowledgeJournalModal } from '../../core/discovery/KnowledgeJournalModal';
import { DauCompanionDrawer } from '../../core/ai/DauCompanionDrawer';
import { HeritageGameplayHUD } from './HeritageGameplayHUD';
import { GameplaySandboxScene } from '../../sandbox/GameplaySandboxScene';
import { GradeLearningBadge, SourceCitationButton } from './SourceCitationButton';
import { inferStudentGradeFromClassCode } from '../../curriculum/curriculumRepository';

const Hue01StationSceneLazy = lazy(() =>
  import('../../stations/HUE_01/scenes/Hue01StationScene').then((m) => ({
    default: m.Hue01StationScene,
  })),
);

const Hue02StationSceneLazy = lazy(() =>
  import('../../stations/HUE_02/scenes/Hue02StationScene').then((m) => ({
    default: m.Hue02StationScene,
  })),
);

const Hue03StationSceneLazy = lazy(() =>
  import('../../stations/HUE_03/scenes/Hue03StationScene').then((m) => ({
    default: m.Hue03StationScene,
  })),
);

const Hue05StationSceneLazy = lazy(() =>
  import('../../stations/HUE_05/scenes/Hue05StationScene').then((m) => ({
    default: m.Hue05StationScene,
  })),
);

const Hue06StationSceneLazy = lazy(() =>
  import('../../stations/HUE_06/scenes/Hue06StationScene').then((m) => ({
    default: m.Hue06StationScene,
  })),
);

const Hue07StationSceneLazy = lazy(() =>
  import('../../stations/HUE_07/scenes/Hue07StationScene').then((m) => ({
    default: m.Hue07StationScene,
  })),
);

const Hue08StationSceneLazy = lazy(() =>
  import('../../stations/HUE_08/scenes/Hue08StationScene').then((m) => ({
    default: m.Hue08StationScene,
  })),
);

const FIVE_K_BLUEPRINT = [
  { code: 'K1', title: 'Khởi hành', desc: 'Nhân vật hướng dẫn địa phương & nhận nhiệm vụ' },
  { code: 'K2', title: 'Khám phá', desc: 'Quan sát không gian di sản & mở Sổ tay khám phá' },
  { code: 'K3', title: 'Kiểm chứng', desc: 'Trò chơi Canvas học tập độc lập (không trừ điểm)' },
  { code: 'K4', title: 'Kết nối', desc: 'Phản tư cá nhân & đề xuất hành động bảo tồn' },
  { code: 'K5', title: 'Khắc dấu', desc: 'Xác thực từ máy chủ & khắc con dấu vào Hộ chiếu' },
] as const;

const HUE04_ARCHIVE_EXHIBITS = [
  {
    id: 'H04_M01',
    code: 'Tủ tư liệu 01 · Lớp 6 & 7',
    title: 'Văn học dân gian & Văn học viết Huế',
    summary:
      'Kho tàng ca dao, tục ngữ, truyền thuyết sông Hương – núi Ngự và thơ văn trung đại khắc họa tâm hồn tinh tế của người dân cố đô.',
    pinPos: { x: 24, y: 54 },
  },
  {
    id: 'H04_M02',
    code: 'Tủ tư liệu 02 · Lớp 8',
    title: 'Phong trào yêu nước trên đất Huế (1885–1945)',
    summary:
      'Những dấu ấn lịch sử kiên cường từ kinh biến 1885, phong trào chống thuế Trung Kì đến khí thế Cách mạng tháng Tám tại Thừa Thiên Huế.',
    pinPos: { x: 52, y: 46 },
  },
  {
    id: 'H04_M03',
    code: 'Tủ tư liệu 03 · Lớp 8',
    title: 'Tuổi trẻ Nguyễn Tất Thành tại Huế',
    summary:
      'Mười năm gắn bó của người thanh niên Nguyễn Tất Thành ở Dương Nỗ, Trường Quốc Học Huế — nơi hun đúc khát vọng tìm đường cứu nước.',
    pinPos: { x: 78, y: 56 },
  },
] as const;

/**
 * Phase 09 §09, §38 & §45: Shared Heritage Station Shell.
 * - Routes `/student/heritage/sandbox` to the isolated Internal Engine Sandbox.
 * - Enforces Passport Guard for all official stations (`HUE-01`..`HUE-08`).
 * - Mounts the unified Gameplay HUD, Knowledge Journal, Robot DẤU, Passport overlay,
 *   and SQLite progress hydration while honestly disclosing `CONTENT REQUIRED` & `ASSET REQUIRED`
 *   until Phase 10+ educational content packages are supplied.
 */
export function HeritageStationShell() {
  const { id, sceneId } = useParams<{ id: string; sceneId?: string }>();
  if (id === 'sandbox') {
    return <GameplaySandboxScene />;
  }
  return <OfficialHeritageStationView id={id} sceneId={sceneId} />;
}

function OfficialHeritageStationView({
  id,
  sceneId,
}: {
  id: string | undefined;
  sceneId?: string;
}) {
  const navigate = useNavigate();
  const passportStatus = usePassportStore((s) => s.passportStatus);
  const earnedStampsCount = usePassportStore((s) => s.summary.earnedStampsCount);
  const totalStampsCount = usePassportStore((s) => s.summary.totalSlotsCount || 8);
  const sessionUserId = useSessionStore((s) => s.userId);
  const sessionDisplayName = useSessionStore((s) => s.displayName);
  const sessionLoginId = useSessionStore((s) => s.loginIdentifier);
  const charState = useCharacterStore();
  const studentGrade = useMemo(
    () => inferStudentGradeFromClassCode(sessionLoginId),
    [sessionLoginId],
  );

  const station = getHeritageStationById(id);

  const playerConfig = useMemo<CharacterConfigModel>(() => {
    const resolvedName = charState.displayName?.trim() || sessionDisplayName?.trim() || 'Nhà thám hiểm';
    const fallback = createDefaultCharacterDraft(sessionUserId, resolvedName);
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
      accessoryIds: charState.accessories.length > 0 ? charState.accessories : fallback.accessoryIds,
      displayName: resolvedName,
    };
  }, [
    charState.accessories,
    charState.appearance,
    charState.characterId,
    charState.displayName,
    charState.gender,
    charState.outfitId,
    sessionDisplayName,
    sessionUserId,
  ]);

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

  const [hydratingPassport, setHydratingPassport] = useState(
    passportStatus !== PassportStatus.ISSUED,
  );
  const [progress, setProgress] = useState<StationProgressSnapshot | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [dauOpen, setDauOpen] = useState(false);
  const [dauResponse, setDauResponse] = useState<AiCompanionResponse | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [selectedExhibitId, setSelectedExhibitId] = useState<string>(HUE04_ARCHIVE_EXHIBITS[0].id);
  const [audioSettings, setAudioSettings] = useState<AudioChannelSettings>(() =>
    audioRef.current!.getSettings(),
  );

  // Hydrate character & passport from server on direct URL visit or reload so Passport Guard never false-blocks
  useEffect(() => {
    let active = true;
    if (!charState.isInitialized) {
      void characterService.fetchMyCharacter().catch(() => null);
    }
    if (passportStatus === PassportStatus.ISSUED) {
      setHydratingPassport(false);
      return;
    }
    setHydratingPassport(true);
    void passportService
      .loadMyPassport()
      .catch(() => null)
      .finally(() => {
        if (active) setHydratingPassport(false);
      });
    return () => {
      active = false;
    };
  }, [charState.isInitialized, passportStatus]);

  useEffect(() => {
    let active = true;
    if (passportStatus === PassportStatus.ISSUED && station) {
      void heritageProgressService.fetchStationProgress(station.stationId).then((snap) => {
        if (!active || !snap) return;
        setProgress(snap);
        discoveryRef.current?.hydrateDiscoveries(snap.discoveries);
      });
    }
    return () => {
      active = false;
    };
  }, [passportStatus, station]);

  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
    };
  }, []);

  if (hydratingPassport) {
    return (
      <main
        data-testid="heritage-station-loading"
        className="flex min-h-screen items-center justify-center bg-[#efe6d2] px-4 py-10 text-[#18342d]"
      >
        <div className="rounded-3xl border-2 border-[#d4a446] bg-[#fbf6ea] px-6 py-5 text-center shadow-md">
          <p className="font-display text-sm font-black text-[#18594b]">
            Đang đồng bộ Hộ chiếu Di sản & dữ liệu trạm...
          </p>
        </div>
      </main>
    );
  }

  if (passportStatus !== PassportStatus.ISSUED) {
    return (
      <main
        data-testid="heritage-station-passport-guard"
        className="flex min-h-screen items-center justify-center bg-[#efe6d2] px-4 py-10 text-[#18342d]"
      >
        <div className="w-full max-w-lg rounded-3xl border-2 border-[#d4a446] bg-[#fbf6ea] p-6 shadow-md">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#8f2521]">
            Kiểm soát truy cập trạm di sản
          </p>
          <h1 className="mt-1 font-display text-xl font-black">
            Cần Hộ chiếu Di sản để truy cập trạm {id ?? ''}
          </h1>
          <p className="mt-2 text-sm text-[#3c524b]">
            Vui lòng nhận Hộ chiếu Di sản tại Thư viện FPT School Huế rồi chọn trạm từ Bản đồ Huế.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to={ROUTES.STUDENT_LIBRARY}
              className="rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8]"
            >
              Về Thư viện nhận Hộ chiếu
            </Link>
            <Link
              to={ROUTES.STUDENT_MAP_HUE}
              className="rounded-xl border border-[#cfb88e] bg-white px-4 py-2 text-xs font-bold text-[#2b453e]"
            >
              Về Bản đồ Huế
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!station) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#efe6d2] px-4 py-10 text-[#18342d]">
        <div className="w-full max-w-md rounded-3xl border-2 border-[#d4a446] bg-[#fbf6ea] p-6 text-center shadow-md">
          <h1 className="font-display text-xl font-black">Không tìm thấy mã trạm di sản</h1>
          <p className="mt-2 text-xs text-[#4b645b]">
            Mã trạm "{id}" không nằm trong danh mục 8 trạm di sản Huế (HUE-01 đến HUE-08).
          </p>
          <Link
            to={ROUTES.STUDENT_MAP_HUE}
            className="mt-4 inline-flex rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8]"
          >
            Quay lại Bản đồ Huế
          </Link>
        </div>
      </main>
    );
  }

  // Phase 10: Official Published Station 01 — Mật mã vùng đất cổ (lazy-loaded on demand §32)
  if (station.stationId === 'HUE-01') {
    return (
      <div className="relative">
        <div className="fixed right-3 top-16 z-30 flex flex-wrap items-center gap-1.5">
          <GradeLearningBadge stationId="HUE-01" studentGrade={studentGrade} />
          <SourceCitationButton stationId="HUE-01" />
        </div>
        <Suspense
          fallback={
            <main className="flex min-h-screen items-center justify-center bg-[#efe6d2] px-4 py-10 text-[#18342d]">
              <div className="rounded-3xl border-2 border-[#d4a446] bg-[#fbf6ea] px-6 py-5 text-center shadow-md">
                <p className="font-display text-sm font-black text-[#18594b]">
                  Đang tải không gian 2.5D Trạm 01 · Mật mã vùng đất cổ...
                </p>
              </div>
            </main>
          }
        >
          <Hue01StationSceneLazy playerConfig={playerConfig} />
        </Suspense>
      </div>
    );
  }

  // Phase 11: Official Published Station 02 — Theo dòng lịch sử (lazy-loaded)
  if (station.stationId === 'HUE-02') {
    return (
      <div className="relative">
        <div className="fixed right-3 top-16 z-30 flex flex-wrap items-center gap-1.5">
          <GradeLearningBadge stationId="HUE-02" studentGrade={studentGrade} />
          <SourceCitationButton stationId="HUE-02" />
        </div>
        <Suspense
          fallback={
            <main className="flex min-h-screen items-center justify-center bg-[#efe6d2] px-4 py-10 text-[#18342d]">
              <div className="rounded-3xl border-2 border-[#d4a446] bg-[#fbf6ea] px-6 py-5 text-center shadow-md">
                <p className="font-display text-sm font-black text-[#18594b]">
                  Đang tải không gian 2.5D Trạm 02 · Theo dòng lịch sử...
                </p>
              </div>
            </main>
          }
        >
          <Hue02StationSceneLazy playerConfig={playerConfig} />
        </Suspense>
      </div>
    );
  }

  // Phase 12: Official Published Station 03 — Giải mã Hoàng thành (Đại Nội Huế, lazy-loaded)
  if (station.stationId === 'HUE-03') {
    return (
      <div className="relative">
        <div className="fixed right-3 top-16 z-30 flex flex-wrap items-center gap-1.5">
          <GradeLearningBadge stationId="HUE-03" studentGrade={studentGrade} />
          <SourceCitationButton stationId="HUE-03" />
        </div>
        <Suspense
          fallback={
            <main className="flex min-h-screen items-center justify-center bg-[#efe6d2] px-4 py-10 text-[#18342d]">
              <div className="rounded-3xl border-2 border-[#d4a446] bg-[#fbf6ea] px-6 py-5 text-center shadow-md">
                <p className="font-display text-sm font-black text-[#18594b]">
                  Đang tải không gian 2.5D Trạm 03 · Giải mã Hoàng thành...
                </p>
              </div>
            </main>
          }
        >
          <Hue03StationSceneLazy playerConfig={playerConfig} />
        </Suspense>
      </div>
    );
  }

  // Phase 14–17: Official Published Stations 05, 06, 07, 08 (lazy-loaded on demand)
  const lazyStations: Record<string, { label: string; node: React.ReactNode }> = {
    'HUE-05': { label: 'Trạm 05 · Đôi tay giữ hồn di sản', node: <Hue05StationSceneLazy playerConfig={playerConfig} /> },
    'HUE-06': { label: 'Trạm 06 · Thanh âm xứ Huế', node: <Hue06StationSceneLazy playerConfig={playerConfig} /> },
    'HUE-07': { label: 'Trạm 07 · Huế – Bản hòa ca thiên nhiên', node: <Hue07StationSceneLazy playerConfig={playerConfig} /> },
    'HUE-08': { label: 'Trạm 08 · Huế hôm nay – Huế ngày mai', node: <Hue08StationSceneLazy playerConfig={playerConfig} /> },
  };
  if (lazyStations[station.stationId]) {
    const entry = lazyStations[station.stationId];
    return (
      <Suspense
        fallback={
          <main className="flex min-h-screen items-center justify-center bg-[#efe6d2] px-4 py-10 text-[#18342d]">
            <div className="rounded-3xl border-2 border-[#d4a446] bg-[#fbf6ea] px-6 py-5 text-center shadow-md">
              <p className="font-display text-sm font-black text-[#18594b]">
                Đang tải không gian 2.5D {entry.label}...
              </p>
            </div>
          </main>
        }
      >
        {entry.node}
      </Suspense>
    );
  }

  const handleRequestHint = (level: HintLevel) => {
    const resp = dauRef.current!.getScaffoldedHint(
      {
        stationId: station.stationId,
        stationTitle: station.stationTitle,
        sceneId: sceneId || `${station.stationId}_ENTRY`,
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
        stationId: station.stationId,
        stationTitle: station.stationTitle,
        sceneId: sceneId || `${station.stationId}_ENTRY`,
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
      data-testid="heritage-station-shell"
      data-station-id={station.stationId}
      className="min-h-screen bg-gradient-to-b from-[#DFF3FF] via-[#FFF8E8] to-[#F3E7CE] px-4 pb-28 pt-24 text-[#243A36]"
    >
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Station Hero Card */}
        <section className="overflow-hidden rounded-3xl border-2 border-[#d4a446] bg-[#fffcf4] shadow-lg">
          <div className="grid gap-5 p-6 md:grid-cols-[1fr_210px] md:items-center">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-xl bg-[#18594b] px-3 py-1 font-mono text-xs font-black text-[#fff8e6]">
                  <MapPin className="h-3.5 w-3.5 text-[#f4d482]" />
                  <span>TRẠM {station.stationNumber} · {station.stationId}</span>
                </span>
                <span className="rounded-xl border border-[#d4a446] bg-[#fff5d8] px-2.5 py-1 text-[11px] font-extrabold text-[#7d4e0b]">
                  NỀN TẢNG GDĐP ĐÃ NẠP · Chờ GV xuất bản nhiệm vụ
                </span>
                <GradeLearningBadge stationId={station.stationId} studentGrade={studentGrade} />
                <SourceCitationButton stationId={station.stationId} />
              </div>

              <h1 className="font-display text-2xl font-black text-[#17322b]">
                {station.stationTitle}
              </h1>
              <p className="text-sm leading-relaxed text-[#38534a]">
                {station.stationDescription}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  to="/student/heritage/sandbox"
                  data-testid="open-sandbox-from-station-btn"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#18594b] px-4 py-2.5 text-xs font-extrabold text-[#fff8e8] shadow-sm hover:bg-[#1f6d5c]"
                >
                  <FlaskConical className="h-4 w-4 text-[#f4d482]" />
                  <span>Trải nghiệm Phòng Kiểm thử Engine (Sandbox Phase 09)</span>
                </Link>
                <Link
                  to={ROUTES.STUDENT_MAP_HUE}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#cbb78c] bg-white px-4 py-2.5 text-xs font-extrabold text-[#244139] hover:bg-[#f4ecd8]"
                >
                  <Compass className="h-4 w-4" />
                  <span>Chọn trạm khác trên Bản đồ Huế</span>
                </Link>
              </div>
            </div>

            {/* Explorer Companion Preview */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e3d6b8] bg-[#f7efe0] p-3">
              <div className="h-44 w-28">
                <CharacterRenderer
                  config={playerConfig}
                  animationState="IDLE"
                  reducedMotion={reducedMotion}
                  size="fill"
                />
              </div>
              <p className="mt-1 text-xs font-extrabold text-[#184f40]">
                {playerConfig.displayName}
              </p>
              <p className="text-[11px] text-[#556e66]">
                Trạng thái trạm: {progress?.stampGranted ? 'Đã khắc dấu' : 'Chờ gói nội dung'}
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Sunlit Archive Gallery Panorama (HUE-04 Preview Hall) */}
        {station.stationId === 'HUE-04' && (
          <section
            aria-label="Phòng Lưu trữ & Trưng bày Tư liệu Huế"
            className="overflow-hidden rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] shadow-lg"
          >
            <div className="relative aspect-[16/9] min-h-[300px] w-full overflow-hidden">
              <img
                src={hue04ArchiveGallery}
                alt="Không gian Phòng Lưu trữ Di sản Huế tràn ngập ánh sáng"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#243A36]/35 via-transparent to-transparent"
              />

              {HUE04_ARCHIVE_EXHIBITS.map((ex) => {
                const active = selectedExhibitId === ex.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExhibitId(ex.id)}
                    style={{ left: `${ex.pinPos.x}%`, top: `${ex.pinPos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-left shadow-lg transition hover:scale-105 cursor-pointer ${
                      active
                        ? 'border-[#F5BF53] bg-[#28584C] text-[#FFF8E8]'
                        : 'border-[#F5BF53] bg-[#FFFCF5]/95 text-[#243A36]'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#F5BF53]" />
                    <span className="text-[11px] font-extrabold whitespace-nowrap">{ex.id}</span>
                  </button>
                );
              })}

              <div className="absolute bottom-3 left-3 right-3 rounded-2xl border border-[#EBD9B5] bg-[#FFFCF5]/95 p-3.5 shadow-md">
                {HUE04_ARCHIVE_EXHIBITS.filter((e) => e.id === selectedExhibitId).map((ex) => (
                  <div key={ex.id} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-[#D69A2B]" />
                        <span className="font-mono text-[10px] font-black uppercase text-[#28584C]">
                          {ex.code}
                        </span>
                      </div>
                      <h2 className="mt-0.5 font-display text-sm sm:text-base font-black text-[#243A36]">
                        {ex.title}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#425E56]">{ex.summary}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Honest Phase 09 Architecture & 5K Readiness Grid */}
        <section className="rounded-3xl border border-[#EBD9B5] bg-[#FFFCF5] p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4.5 w-4.5 text-[#18594b]" />
              <h2 className="font-display text-base font-black text-[#17322b]">
                Khung Heritage Gameplay Engine 5K đã sẵn sàng kết nối
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#18594b]">
              <ShieldCheck className="h-4 w-4" />
              <span>Không cấp con dấu khi chưa hoàn thành nhiệm vụ chính thức</span>
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-5">
            {FIVE_K_BLUEPRINT.map((stage) => (
              <div
                key={stage.code}
                className="rounded-2xl border border-[#e2d6bc] bg-[#faf5e8] p-3.5 text-xs"
              >
                <span className="inline-block rounded-lg bg-[#18594b] px-2 py-0.5 font-mono text-[11px] font-black text-[#f7dca0]">
                  {stage.code}
                </span>
                <p className="mt-2 font-display text-sm font-black text-[#17322b]">
                  {stage.title}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#4b655c]">{stage.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#e0c27d] bg-[#fff8e4] p-3.5 text-xs text-[#543a0d]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#a06712]" />
            <p className="leading-relaxed">
              <strong>Minh bạch học liệu:</strong> Gói nội dung lịch sử, nhân vật hướng dẫn địa phương và chuỗi trò chơi Canvas chính thức cho <strong>{station.stationId}</strong> sẽ được tích hợp ở Phase 10+ từ tài liệu Giáo dục địa phương lớp 6–7–8 được phê duyệt. Hệ thống không tự tạo câu hỏi hay trích dẫn giả.
            </p>
          </div>
        </section>

        {infoNotice && (
          <div className="rounded-2xl border border-[#d4a446] bg-[#fff9ea] px-4 py-3 text-xs font-bold text-[#614210]">
            {infoNotice}
          </div>
        )}
      </div>

      {/* Shared Minimalist HUD */}
      <HeritageGameplayHUD
        stationLabel={`Trạm di sản ${station.stationNumber}`}
        sceneLabel={station.geographicPosition.relativeZone}
        studentDisplayName={playerConfig.displayName}
        earnedStampsCount={earnedStampsCount}
        totalStampsCount={totalStampsCount}
        activeQuestCount={0}
        discoveriesCount={progress?.discoveries.length ?? 0}
        audioSettings={audioSettings}
        reducedMotion={reducedMotion}
        onBackToMap={() => navigate(ROUTES.STUDENT_MAP_HUE)}
        onOpenPassport={() => setPassportOpen(true)}
        onOpenInventory={() =>
          setInfoNotice(
            'Túi đồ hành trang hiện giữ Hộ chiếu Di sản và Sổ tay khám phá. Vật phẩm của trạm này sẽ mở khi gói nội dung Phase 10+ được nạp.',
          )
        }
        onOpenJournal={() => setJournalOpen(true)}
        onToggleQuests={() =>
          setInfoNotice(
            `Trạm ${station.stationId} đang ở trạng thái CONTENT REQUIRED (0 nhiệm vụ chính thức được xuất bản). Hãy mở Sandbox Phase 09 để kiểm chứng luồng nhiệm vụ.`,
          )
        }
        onToggleDau={() => setDauOpen((v) => !v)}
        onUpdateAudio={(patch) => setAudioSettings(audioRef.current!.updateSettings(patch))}
        onToggleReducedMotion={() => setReducedMotion((v) => !v)}
      />

      {dauOpen && (
        <DauCompanionDrawer
          stationTitle={station.stationTitle}
          latestResponse={dauResponse}
          onRequestHint={handleRequestHint}
          onAskQuestion={handleAskDau}
          onClose={() => setDauOpen(false)}
        />
      )}

      {journalOpen && (
        <KnowledgeJournalModal
          stationTitle={station.stationTitle}
          discoveries={progress?.discoveries ?? []}
          reflections={progress?.reflections ?? []}
          resources={discoveryRef.current!.listApprovedResources(station.stationId)}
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