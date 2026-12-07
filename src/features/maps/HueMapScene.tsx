import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Compass, FastForward, ShieldAlert } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { CharacterGender, PassportStatus } from '../../domain/types/enums';
import { useCharacterStore } from '../../stores/characterStore';
import { useJourneyStore } from '../../stores/journeyStore';
import { usePassportStore } from '../../stores/passportStore';
import { useSessionStore } from '../../stores/sessionStore';
import { useUIStore } from '../../stores/uiStore';
import { createDefaultCharacterDraft } from '../character/config/characterCatalog';
import { characterService } from '../character/services/character.service';
import type { CharacterConfigModel } from '../character/types/character.types';
import { passportService, PassportViewer } from '../passport';
import {
  buildDauStateGuidance,
  type HueMapCameraState,
  type HueMapQualityTier,
} from './hue/HueMapTerrainMath';
import {
  getHeritageStationById,
  HERITAGE_STATION_REGISTRY,
  HUE_STARTING_POINT_3D,
  resolveStationVisualState,
  type HeritageStationSpec,
  type StationVisualState,
} from './hue/HeritageStationRegistry';
import {
  EMPTY_HUE_MAP_PROGRESS,
  fetchHueMapProgress,
  saveHueMapProgress,
  type HueMapProgressSnapshot,
} from './hue/HeritageProgressService';
import {
  createHueWorldMap3DEngine,
  type HueMapCinematicPhase,
  type HueWorldMapEngineController,
} from './hue/HueWorldMap3DEngine';
import { MapHUD } from './hue/MapHUD';
import { StationPreview } from './hue/StationPreview';
import { AIMapGuide } from './hue/AIMapGuide';

const CINEMATIC_BEAT_COPY: Record<
  Exclude<HueMapCinematicPhase, 'IDLE'>,
  { step: string; title: string; subtitle: string }
> = {
  HUE_REVEAL: {
    step: '01 · Toàn cảnh Cố đô Huế',
    title: 'Dòng sông Hương uốn lượn giữa núi đồi xanh mát',
    subtitle: 'Bản đồ thu nhỏ 3D đang mở ra hành trình khám phá di sản Huế.',
  },
  STARTING_POINT: {
    step: '02 · Điểm xuất phát',
    title: 'FPT School Huế',
    subtitle: 'Từ mái trường thân quen, bạn mang theo Hộ chiếu Di sản bước vào hành trình.',
  },
  EXPLORATION_OVERVIEW: {
    step: '03 · 8 trạm khám phá',
    title: 'Tám con dấu thông hành đang chờ giải mã',
    subtitle: 'Chọn bất kỳ điểm đánh số nào từ 01 đến 08 để tự do khám phá.',
  },
};

declare global {
  interface Window {
    __HUE_WORLD_MAP__?: {
      focusStation: (stationId: string, instant?: boolean) => void;
      focusSchool: (instant?: boolean) => void;
      resetOverview: (instant?: boolean) => void;
      setQuality: (tier: HueMapQualityTier) => void;
      skipCinematic: () => void;
      openPassport: () => void;
      closeOverlays: () => void;
      getDiagnostics: () => ReturnType<HueWorldMapEngineController['getDiagnostics']> | null;
    };
  }
}

/**
 * Phase 08 — Real 3D Huế Heritage World Map (`/student/map/hue`).
 *
 * Modular 15-Layer Architecture:
 * - Isolated Three.js WebGL real 3D miniature Huế world (Layers 01–11)
 * - Minimalist Heritage HUD (Layer 12)
 * - Scripted state-aware Robot DẤU guide (Layer 13)
 * - Integrated Heritage Passport overlay synced with real SQLite stamps (Layer 14)
 * - Destination Preview & non-linear 5K transition guard (Layer 15)
 */
export function HueMapScene() {
  const navigate = useNavigate();
  const location = useLocation();

  const accessToken = useSessionStore((s) => s.accessToken);
  const sessionDisplayName = useSessionStore((s) => s.displayName);
  const charState = useCharacterStore();
  const passportState = usePassportStore();
  const setActiveLocation = useJourneyStore((s) => s.setActiveLocation);
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const setReducedMotion = useUIStore((s) => s.setReducedMotion);

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const autoStartRequested = searchParams.get('autostart') === '1';

  const [hydrating, setHydrating] = useState(true);
  const [progress, setProgress] = useState<HueMapProgressSnapshot>(EMPTY_HUE_MAP_PROGRESS);
  const [qualityTier, setQualityTier] = useState<HueMapQualityTier>('HIGH');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cinematicPhase, setCinematicPhase] = useState<HueMapCinematicPhase>('IDLE');
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideLineIndex, setGuideLineIndex] = useState(0);
  const [passportOverlayOpen, setPassportOverlayOpen] = useState(false);
  const [tiltSteep, setTiltSteep] = useState(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HueWorldMapEngineController | null>(null);
  const accessTokenRef = useRef(accessToken);
  accessTokenRef.current = accessToken;

  // Hydrate Passport, Character, and real SQLite Hue Map Progress once on mount
  useEffect(() => {
    let active = true;
    setActiveLocation({ regionId: 'REG-HUE' });

    const hydrate = async () => {
      try {
        const [, , hueProgress] = await Promise.all([
          passportService.loadMyPassport().catch(() => null),
          characterService.fetchMyCharacter().catch(() => null),
          fetchHueMapProgress(accessTokenRef.current),
        ]);
        if (!active) return;
        if (hueProgress) {
          setProgress(hueProgress);
        }
      } finally {
        if (active) setHydrating(false);
      }
    };

    void hydrate();
    return () => {
      active = false;
    };
  }, [setActiveLocation]);

  const passportIssued =
    passportState.passportStatus === PassportStatus.ISSUED || progress.passportIssued;

  // Merge real Passport stamps with SQLite map progress so visited !== completed !== stamped
  const earnedStampIds = useMemo(() => {
    const merged = new Set<string>([
      ...passportState.earnedStampIds,
      ...progress.earnedStamps,
    ]);
    return Array.from(merged);
  }, [passportState.earnedStampIds, progress.earnedStamps]);

  const completedStations = useMemo(() => {
    const merged = new Set<string>([
      ...passportState.completedHeritageIds,
      ...progress.completedStations,
    ]);
    return Array.from(merged);
  }, [passportState.completedHeritageIds, progress.completedStations]);

  const stationVisualStates = useMemo<Record<string, StationVisualState>>(() => {
    const map: Record<string, StationVisualState> = {};
    for (const st of HERITAGE_STATION_REGISTRY) {
      map[st.stationId] = resolveStationVisualState({
        station: st,
        earnedStampIds,
        completedStations,
        inProgressStations: progress.inProgressStations,
      });
    }
    return map;
  }, [earnedStampIds, completedStations, progress.inProgressStations]);

  const dauLines = useMemo(
    () =>
      buildDauStateGuidance({
        earnedStampsCount: earnedStampIds.length,
        totalStations: HERITAGE_STATION_REGISTRY.length,
        inProgressCount: progress.inProgressStations.length,
        visitedCount: progress.visitedStations.length,
      }),
    [earnedStampIds.length, progress.inProgressStations.length, progress.visitedStations.length],
  );

  // Build authentic CharacterConfigModel for the reused PassportViewer overlay
  const characterConfig = useMemo<CharacterConfigModel>(() => {
    const fallback = createDefaultCharacterDraft(charState.gender ?? CharacterGender.MALE);
    return {
      ...fallback,
      id: charState.characterId ?? fallback.id,
      displayName:
        charState.displayName ||
        passportState.explorerDisplayName ||
        sessionDisplayName ||
        fallback.displayName,
      gender: charState.gender ?? fallback.gender,
      outfitId:
        (charState.outfitId as CharacterConfigModel['outfitId'] | null) ?? fallback.outfitId,
      accessoryIds:
        charState.accessories.length > 0
          ? (charState.accessories as CharacterConfigModel['accessoryIds'])
          : fallback.accessoryIds,
    };
  }, [charState, passportState.explorerDisplayName, sessionDisplayName]);

  const explorerName = characterConfig.displayName || 'Nhà thám hiểm';
  const explorerInitial = explorerName.trim().charAt(0).toUpperCase() || 'D';

  // Handlers stored in refs so WebGL mount effect NEVER tears down on React state changes
  const persistStationVisit = useCallback((stationId: string) => {
    setProgress((prev) => ({
      ...prev,
      currentStationId: stationId,
      visitedStations: prev.visitedStations.includes(stationId)
        ? prev.visitedStations
        : [...prev.visitedStations, stationId],
    }));

    void saveHueMapProgress(accessTokenRef.current, {
      currentStationId: stationId,
      visitStationId: stationId,
      introSeen: true,
    }).then((updated) => {
      if (updated) setProgress(updated);
    });
  }, []);

  const handleSelectStation = useCallback(
    (stationId: string, instant = false) => {
      setSelectedId(stationId);
      setGuideOpen(false);
      engineRef.current?.focusOnStation(stationId, instant);
      persistStationVisit(stationId);
    },
    [persistStationVisit],
  );

  const handleSelectStartingPoint = useCallback((instant = false) => {
    setSelectedId('fpt-school-hue');
    setGuideOpen(false);
    engineRef.current?.focusOnStartingPoint(instant);
  }, []);

  const handleCloseSelection = useCallback(() => {
    setSelectedId(null);
    engineRef.current?.resetOverview(false);
  }, []);

  const handleCinematicComplete = useCallback(() => {
    setCinematicPhase('IDLE');
    setGuideLineIndex(0);
    setGuideOpen(true);
    setProgress((prev) => ({ ...prev, introSeen: true }));
    void saveHueMapProgress(accessTokenRef.current, { introSeen: true });
  }, []);

  const handleCameraSettled = useCallback((camState: HueMapCameraState) => {
    void saveHueMapProgress(accessTokenRef.current, { mapCameraState: camState });
  }, []);

  const callbacksRef = useRef({
    onSelectStation: (id: string) => handleSelectStation(id, false),
    onSelectStartingPoint: () => handleSelectStartingPoint(false),
    onCinematicPhaseChange: (phase: HueMapCinematicPhase) => setCinematicPhase(phase),
    onCinematicComplete: handleCinematicComplete,
    onCameraSettled: handleCameraSettled,
  });
  callbacksRef.current = {
    onSelectStation: (id: string) => handleSelectStation(id, false),
    onSelectStartingPoint: () => handleSelectStartingPoint(false),
    onCinematicPhaseChange: (phase: HueMapCinematicPhase) => setCinematicPhase(phase),
    onCinematicComplete: handleCinematicComplete,
    onCameraSettled: handleCameraSettled,
  };

  // Mount Three.js Real 3D World Engine ONCE once hydration passes Passport guard
  useEffect(() => {
    if (hydrating || !passportIssued) return;
    const container = canvasMountRef.current;
    if (!container) return;

    const shouldPlayIntro = !autoStartRequested && !reducedMotion && !progress.introSeen;

    const engine = createHueWorldMap3DEngine({
      container,
      initialQuality: qualityTier,
      initialReducedMotion: reducedMotion,
      initialStationStates: stationVisualStates,
      initialCamera: progress.mapCameraState,
      playIntroCinematic: shouldPlayIntro,
      callbacks: {
        onSelectStation: (id) => callbacksRef.current.onSelectStation(id),
        onSelectStartingPoint: () => callbacksRef.current.onSelectStartingPoint(),
        onCinematicPhaseChange: (phase) => callbacksRef.current.onCinematicPhaseChange(phase),
        onCinematicComplete: () => callbacksRef.current.onCinematicComplete(),
        onCameraSettled: (cam) => callbacksRef.current.onCameraSettled(cam),
      },
    });
    engineRef.current = engine;

    if (!shouldPlayIntro) {
      setCinematicPhase('IDLE');
      // On first entry with ?autostart=1 or reducedMotion, open Robot DẤU concisely if never seen
      if (!progress.introSeen && !autoStartRequested) {
        setGuideOpen(true);
      }
    }

    document.body.dataset.state = 'playing';

    window.__HUE_WORLD_MAP__ = {
      focusStation: (stationId, instant = true) => {
        handleSelectStation(stationId, instant);
      },
      focusSchool: (instant = true) => {
        handleSelectStartingPoint(instant);
      },
      resetOverview: (instant = true) => {
        setSelectedId(null);
        engine.resetOverview(instant);
      },
      setQuality: (tier) => {
        setQualityTier(tier);
        engine.setQualityTier(tier);
      },
      skipCinematic: () => engine.skipCinematic(),
      openPassport: () => setPassportOverlayOpen(true),
      closeOverlays: () => {
        setPassportOverlayOpen(false);
        setSelectedId(null);
        setGuideOpen(false);
        engine.resetOverview(true);
      },
      getDiagnostics: () => engine.getDiagnostics(),
    };

    return () => {
      delete window.__HUE_WORLD_MAP__;
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mounted once after hydration + passport confirmation so HUD changes never tear down WebGL
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrating, passportIssued]);

  // Sync dynamic station visual states into live 3D medallions without rebuilding WebGL
  useEffect(() => {
    engineRef.current?.updateStationStates(stationVisualStates);
  }, [stationVisualStates]);

  useEffect(() => {
    engineRef.current?.setSelectedId(selectedId);
  }, [selectedId]);

  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  const handleChangeQuality = useCallback((tier: HueMapQualityTier) => {
    setQualityTier(tier);
    engineRef.current?.setQualityTier(tier);
  }, []);

  const handleEnterStation = useCallback(
    (station: HeritageStationSpec) => {
      navigate(station.sceneRoute, {
        state: { fromHueMap: true, stationId: station.stationId },
      });
    },
    [navigate],
  );

  const handleReturnToSchool = useCallback(() => {
    // Returns to FPT School Huế WITHOUT re-issuing passport or resetting progress (§10)
    navigate(HUE_STARTING_POINT_3D.targetRoute, {
      state: { returnedFromHueMap: true },
    });
  }, [navigate]);

  const handleTiltToggle = useCallback(() => {
    setTiltSteep((prev) => {
      const next = !prev;
      engineRef.current?.tiltBy(next ? 0.24 : -0.24);
      return next;
    });
  }, []);

  const selectedStation = useMemo(
    () => (selectedId && selectedId !== 'fpt-school-hue' ? getHeritageStationById(selectedId) : null),
    [selectedId],
  );

  // Loading state while hydrating passport & progress
  if (hydrating) {
    return (
      <main
        data-testid="hue-map-loading"
        className="flex min-h-screen flex-col items-center justify-center bg-[#d7ecfa] px-4 text-[#16362f]"
      >
        <div className="flex max-w-md flex-col items-center rounded-3xl border-2 border-[#d5a64a] bg-[#fbf6ea] p-6 text-center shadow-[0_20px_48px_rgba(14,34,29,0.18)]">
          <Compass className="h-9 w-9 text-[#18594b]" aria-hidden="true" />
          <h1 className="mt-3 font-display text-lg font-black">Đang mở Bản đồ 3D Cố đô Huế…</h1>
          <p className="mt-1.5 text-xs text-[#4b6159]">
            Đang đồng bộ Hộ chiếu Di sản và tiến trình khám phá của bạn.
          </p>
        </div>
      </main>
    );
  }

  // Passport Access Guard (Phase 08 §26): Cannot bypass Library passport issuance via direct URL
  if (!passportIssued) {
    return (
      <main
        data-testid="hue-map-passport-guard"
        className="flex min-h-screen flex-col items-center justify-center bg-[#efe6d2] px-4 py-10 text-[#18342d]"
      >
        <div className="w-full max-w-lg rounded-3xl border-2 border-[#d4a446] bg-[#fbf6ea] p-6 shadow-[0_20px_50px_rgba(32,20,8,0.16)] sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8f2521] text-[#f8d77f]">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8f2521]">
                Yêu cầu Hộ chiếu Di sản
              </p>
              <h1 className="font-display text-xl font-black text-[#18342d]">
                Bạn chưa nhận Hộ chiếu Di sản
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#364d46]">
            Để bước vào Bản đồ 3D Hành trình Di sản Huế và khám phá 8 trạm đánh số, hãy ghé Thư viện
            FPT School Huế gặp người quản thủ để nhận cuốn Hộ chiếu Di sản đầu tiên nhé.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Link
              to={ROUTES.STUDENT_LIBRARY}
              data-testid="hue-guard-go-library-link"
              className="inline-flex items-center gap-2 rounded-xl bg-[#18594b] px-4 py-2.5 text-sm font-extrabold text-[#fff8e8] shadow-xs transition hover:bg-[#20705e]"
            >
              <BookOpen className="h-4 w-4 text-[#f5d274]" aria-hidden="true" />
              <span>Đến Thư viện nhận Hộ chiếu</span>
            </Link>
            <Link
              to={ROUTES.STUDENT_WORLD_MAP}
              className="inline-flex items-center gap-2 rounded-xl border border-[#cfb88e] bg-white px-4 py-2.5 text-sm font-bold text-[#2b453e] hover:bg-[#f4e9d2]"
            >
              <span>Về Bản đồ Việt Nam</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const activeBeat = cinematicPhase !== 'IDLE' ? CINEMATIC_BEAT_COPY[cinematicPhase] : null;

  return (
    <main
      data-testid="hue-3d-world-map"
      data-cinematic-phase={cinematicPhase}
      data-quality={qualityTier}
      data-selected-id={selectedId ?? ''}
      data-earned-stamps={earnedStampIds.length}
      className="relative h-screen w-screen overflow-hidden bg-[#d5ecfa] select-none"
    >
      {/* Isolated Full-Viewport Real 3D WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="hue-3d-canvas-container"
        aria-label="Không gian Bản đồ 3D Di sản Huế với Sông Hương, đồi núi, FPT School Huế và 8 trạm khám phá"
        className="absolute inset-0 h-full w-full"
      />

      {/* Skippable Cinematic Intro Caption Strip (Phase 08 §09) */}
      {activeBeat ? (
        <div
          data-testid="hue-cinematic-overlay"
          className="pointer-events-none fixed inset-x-0 bottom-7 z-50 flex justify-center px-4"
        >
          <div className="pointer-events-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#e0b254] bg-[#14312b]/95 px-4 py-3 text-[#fbf4e4] shadow-[0_18px_42px_rgba(8,20,17,0.52)]">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#f3ca6b]">
                {activeBeat.step}
              </p>
              <h1 className="mt-0.5 font-display text-sm font-black sm:text-base">
                {activeBeat.title}
              </h1>
              <p className="mt-0.5 text-xs text-[#cde4dc]">{activeBeat.subtitle}</p>
            </div>
            <button
              type="button"
              data-start="true"
              data-testid="hue-skip-cinematic-btn"
              onClick={() => engineRef.current?.skipCinematic()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#f5d072] bg-[#d49e38] px-3.5 py-2 text-xs font-black text-[#182822] shadow-xs transition hover:bg-[#e5b149] cursor-pointer"
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bỏ qua giới thiệu</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Layer 12: Minimalist Heritage HUD (hidden during opening cinematic) */}
      {!activeBeat ? (
        <MapHUD
          explorerName={explorerName}
          explorerInitial={explorerInitial}
          earnedStampsCount={earnedStampIds.length}
          totalStations={HERITAGE_STATION_REGISTRY.length}
          qualityTier={qualityTier}
          reducedMotion={reducedMotion}
          guideOpen={guideOpen}
          selectedStationId={selectedId}
          onBackToVietnam={() => navigate(ROUTES.STUDENT_WORLD_MAP)}
          onOpenPassport={() => setPassportOverlayOpen(true)}
          onOpenInventory={() => navigate(ROUTES.STUDENT_INVENTORY)}
          onToggleGuide={() => {
            setGuideOpen((open) => {
              if (!open) setGuideLineIndex(0);
              return !open;
            });
          }}
          onChangeQuality={handleChangeQuality}
          onToggleReducedMotion={() => setReducedMotion(!reducedMotion)}
          onZoomIn={() => engineRef.current?.zoomBy(-9)}
          onZoomOut={() => engineRef.current?.zoomBy(9)}
          onTiltToggle={handleTiltToggle}
          onResetCamera={handleCloseSelection}
          onQuickSelectStation={(id) => handleSelectStation(id, false)}
          onQuickSelectSchool={() => handleSelectStartingPoint(false)}
        />
      ) : null}

      {/* Layer 13: Robot AI Guide DẤU (State-Aware Scripted Guidance) */}
      {!activeBeat ? (
        <AIMapGuide
          open={guideOpen}
          lines={dauLines}
          lineIndex={guideLineIndex}
          onNext={() => setGuideLineIndex((i) => Math.min(dauLines.length - 1, i + 1))}
          onSkip={() => setGuideOpen(false)}
          onClose={() => setGuideOpen(false)}
        />
      ) : null}

      {/* Layer 15: Destination Reveal Card (Selected Station or FPT School Huế Starting Point) */}
      {!activeBeat && selectedId === 'fpt-school-hue' ? (
        <StationPreview
          mode="starting_point"
          station={null}
          passportIssued={passportIssued}
          onEnterStation={handleEnterStation}
          onReturnToSchool={handleReturnToSchool}
          onClose={handleCloseSelection}
        />
      ) : null}

      {!activeBeat && selectedStation ? (
        <StationPreview
          mode="station"
          station={selectedStation}
          visualState={stationVisualStates[selectedStation.stationId]}
          visited={progress.visitedStations.includes(selectedStation.stationId)}
          passportIssued={passportIssued}
          onEnterStation={handleEnterStation}
          onReturnToSchool={handleReturnToSchool}
          onClose={handleCloseSelection}
        />
      ) : null}

      {/* Layer 14: Reused Official Heritage Passport Book Overlay */}
      {passportOverlayOpen ? (
        <PassportViewer
          mode="overlay"
          character={characterConfig}
          explorerDisplayName={explorerName}
          explorerCode={passportState.explorerCode}
          issuedAt={passportState.issuedAt}
          regions={passportState.regions}
          stampSlots={passportState.stampSlots}
          summary={passportState.summary}
          worldMapUnlocked={passportState.worldMapUnlocked}
          reducedMotion={reducedMotion}
          onClose={() => setPassportOverlayOpen(false)}
        />
      ) : null}
    </main>
  );
}
