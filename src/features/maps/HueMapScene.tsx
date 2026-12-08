import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Compass, ShieldAlert } from 'lucide-react';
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
  HueIllustratedMap2D,
  projectHueCoordTo2DPercent,
} from './hue/HueIllustratedMap2D';
import { MapHUD } from './hue/MapHUD';
import { StationPreview } from './hue/StationPreview';
import { AIMapGuide } from './hue/AIMapGuide';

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
      getDiagnostics: () => {
        renderEngine: 'HAND_PAINTED_2D_HUE_MAP';
        zoom: number;
        panX: number;
        panY: number;
        selectedId: string | null;
        stationCount: number;
      };
    };
  }
}

/**
 * Master Prompt V5.0 — Hand-Painted 2D Illustrated Huế Heritage World Map (`/student/map/hue`).
 * - Zero Three.js world rendering: crisp, sunlit, storybook 2D Huế map with interactive pan/zoom.
 * - Preserves Passport guard, 8 anti-spoiler numbered pins ("01".."08"), FPT School Huế starting point,
 *   Robot DẤU guide, PassportViewer overlay, and SQLite `/api/maps/hue/progress` persistence.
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
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideLineIndex, setGuideLineIndex] = useState(0);
  const [passportOverlayOpen, setPassportOverlayOpen] = useState(false);
  const [zoom, setZoom] = useState<number>(1);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [travelingToStationId, setTravelingToStationId] = useState<string | null>(null);
  const travelTimerRef = useRef<number | null>(null);

  const accessTokenRef = useRef(accessToken);
  accessTokenRef.current = accessToken;

  useEffect(() => {
    return () => {
      if (travelTimerRef.current !== null) {
        window.clearTimeout(travelTimerRef.current);
      }
    };
  }, []);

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
          if (!hueProgress.introSeen && !autoStartRequested) {
            setGuideOpen(true);
            void saveHueMapProgress(accessTokenRef.current, { introSeen: true });
          }
        }
      } finally {
        if (active) setHydrating(false);
      }
    };

    void hydrate();
    return () => {
      active = false;
    };
  }, [setActiveLocation, autoStartRequested]);

  const passportIssued =
    passportState.passportStatus === PassportStatus.ISSUED || progress.passportIssued;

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

  const focusMapOn2DPos = useCallback((pos: { x: number; z: number }) => {
    const projected = projectHueCoordTo2DPercent(pos);
    // Pan gently so focused landmark stays clearly visible in center-left safe area (away from bottom-right card)
    const offsetX = (44 - projected.leftPct) * 4.2;
    const offsetY = (48 - projected.topPct) * 3.1;
    setZoom(1.22);
    setPanX(Math.max(-240, Math.min(240, Math.round(offsetX))));
    setPanY(Math.max(-170, Math.min(170, Math.round(offsetY))));
  }, []);

  const handleSelectStation = useCallback(
    (stationId: string) => {
      const station = getHeritageStationById(stationId);
      setSelectedId(stationId);
      setGuideOpen(false);
      if (station) {
        focusMapOn2DPos(station.mapPosition);
      }
      persistStationVisit(stationId);
    },
    [focusMapOn2DPos, persistStationVisit],
  );

  const handleSelectStartingPoint = useCallback(() => {
    setSelectedId('fpt-school-hue');
    setGuideOpen(false);
    focusMapOn2DPos(HUE_STARTING_POINT_3D.mapPosition);
  }, [focusMapOn2DPos]);

  const handleCloseSelection = useCallback(() => {
    setSelectedId(null);
    setZoom(1);
    setPanX(0);
    setPanY(0);
  }, []);

  useEffect(() => {
    if (hydrating || !passportIssued) return;
    document.body.dataset.state = 'playing';

    window.__HUE_WORLD_MAP__ = {
      focusStation: (stationId) => {
        handleSelectStation(stationId);
      },
      focusSchool: () => {
        handleSelectStartingPoint();
      },
      resetOverview: () => {
        handleCloseSelection();
      },
      setQuality: (tier) => setQualityTier(tier),
      skipCinematic: () => setGuideOpen(false),
      openPassport: () => setPassportOverlayOpen(true),
      closeOverlays: () => {
        setPassportOverlayOpen(false);
        setSelectedId(null);
        setGuideOpen(false);
        setZoom(1);
        setPanX(0);
        setPanY(0);
      },
      getDiagnostics: () => ({
        renderEngine: 'HAND_PAINTED_2D_HUE_MAP',
        zoom,
        panX,
        panY,
        selectedId,
        stationCount: HERITAGE_STATION_REGISTRY.length,
      }),
    };

    return () => {
      delete window.__HUE_WORLD_MAP__;
    };
  }, [
    hydrating,
    passportIssued,
    handleSelectStation,
    handleSelectStartingPoint,
    handleCloseSelection,
    zoom,
    panX,
    panY,
    selectedId,
  ]);

  const handleEnterStation = useCallback(
    (station: HeritageStationSpec) => {
      if (reducedMotion) {
        navigate(station.sceneRoute, {
          state: { fromHueMap: true, stationId: station.stationId },
        });
        return;
      }
      // Animated route travel preview from FPT School Huế to the chosen station before entering
      setSelectedId(null);
      setZoom(1.06);
      setPanX(0);
      setPanY(0);
      setTravelingToStationId(station.stationId);
      if (travelTimerRef.current !== null) {
        window.clearTimeout(travelTimerRef.current);
      }
      travelTimerRef.current = window.setTimeout(() => {
        setTravelingToStationId(null);
        navigate(station.sceneRoute, {
          state: { fromHueMap: true, stationId: station.stationId },
        });
      }, 1150);
    },
    [navigate, reducedMotion],
  );

  const handleSkipTravelNow = useCallback(() => {
    if (!travelingToStationId) return;
    if (travelTimerRef.current !== null) {
      window.clearTimeout(travelTimerRef.current);
      travelTimerRef.current = null;
    }
    const target = getHeritageStationById(travelingToStationId);
    setTravelingToStationId(null);
    if (target) {
      navigate(target.sceneRoute, {
        state: { fromHueMap: true, stationId: target.stationId },
      });
    }
  }, [navigate, travelingToStationId]);

  const handleReturnToSchool = useCallback(() => {
    navigate(HUE_STARTING_POINT_3D.targetRoute, {
      state: { returnedFromHueMap: true },
    });
  }, [navigate]);

  const selectedStation = useMemo(
    () => (selectedId && selectedId !== 'fpt-school-hue' ? getHeritageStationById(selectedId) : null),
    [selectedId],
  );

  if (hydrating) {
    return (
      <main
        data-testid="hue-map-loading"
        className="flex min-h-screen flex-col items-center justify-center bg-[#DFF2FB] px-4 text-[#243A36]"
      >
        <div className="flex max-w-md flex-col items-center rounded-3xl border-2 border-[#D5A64A] bg-[#FFFCF5] p-6 text-center shadow-[0_20px_48px_rgba(36,58,54,0.16)]">
          <Compass className="h-10 w-10 text-[#28584C]" aria-hidden="true" />
          <h1 className="mt-3 font-display text-xl font-black">Đang mở Bản đồ Di sản Huế…</h1>
          <p className="mt-2 text-base text-[#4B6159]">
            Đang đồng bộ Hộ chiếu Di sản và tiến trình khám phá của bạn.
          </p>
        </div>
      </main>
    );
  }

  // Passport Access Guard: Cannot bypass Library passport issuance via direct URL
  if (!passportIssued) {
    return (
      <main
        data-testid="hue-map-passport-guard"
        className="flex min-h-screen flex-col items-center justify-center bg-[#FFF8E8] px-4 py-10 text-[#243A36]"
      >
        <div className="w-full max-w-lg rounded-3xl border-2 border-[#D4A446] bg-[#FFFCF5] p-6 shadow-[0_20px_50px_rgba(36,58,54,0.14)] sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#9C2824] text-[#F8CC65]">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#9C2824]">
                Yêu cầu Hộ chiếu Di sản
              </p>
              <h1 className="font-display text-2xl font-black text-[#243A36]">
                Bạn chưa nhận Hộ chiếu Di sản
              </h1>
            </div>
          </div>

          <p className="mt-4 text-base leading-relaxed text-[#364D46]">
            Để bước vào Bản đồ Hành trình Di sản Huế và khám phá 8 trạm đánh số, hãy ghé Thư viện
            FPT School Huế gặp cô thủ thư để nhận cuốn Hộ chiếu Di sản đầu tiên nhé.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={ROUTES.STUDENT_LIBRARY}
              data-testid="hue-guard-go-library-link"
              className="inline-flex items-center gap-2 rounded-xl bg-[#28584C] px-5 py-3 text-base font-extrabold text-[#FFF8E8] shadow-xs transition hover:bg-[#1E473D]"
            >
              <BookOpen className="h-4 w-4 text-[#F8CC65]" aria-hidden="true" />
              <span>Đến Thư viện nhận Hộ chiếu</span>
            </Link>
            <Link
              to={ROUTES.STUDENT_WORLD_MAP}
              className="inline-flex items-center gap-2 rounded-xl border border-[#CFB88E] bg-white px-5 py-3 text-base font-bold text-[#243A36] hover:bg-[#FFF8E8]"
            >
              <span>Về Bản đồ Việt Nam</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      data-testid="hue-3d-world-map"
      data-render-engine="HAND_PAINTED_2D_HUE_MAP"
      data-cinematic-phase="IDLE"
      data-quality={qualityTier}
      data-selected-id={selectedId ?? ''}
      data-earned-stamps={earnedStampIds.length}
      className="relative h-screen w-screen overflow-hidden bg-[#D8EFFA] select-none"
    >
      {/* Full-Viewport Georeferenced Hand-Painted 2D Illustrated Huế Map */}
      <HueIllustratedMap2D
        stationVisualStates={stationVisualStates}
        selectedId={selectedId}
        currentStationId={progress.currentStationId}
        zoom={zoom}
        panX={panX}
        panY={panY}
        reducedMotion={reducedMotion}
        explorerGender={characterConfig.gender}
        explorerOutfitId={characterConfig.outfitId}
        explorerAccessoryIds={characterConfig.accessoryIds}
        travelingToStationId={travelingToStationId}
        onCancelTravel={handleSkipTravelNow}
        onZoomChange={setZoom}
        onPanChange={(nx, ny) => {
          setPanX(nx);
          setPanY(ny);
        }}
        onSelectStation={handleSelectStation}
        onSelectStartingPoint={handleSelectStartingPoint}
      />

      {/* Minimalist Heritage HUD */}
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
        onChangeQuality={setQualityTier}
        onToggleReducedMotion={() => setReducedMotion(!reducedMotion)}
        onZoomIn={() => setZoom((z) => Math.min(1.85, Number((z + 0.18).toFixed(2))))}
        onZoomOut={() => setZoom((z) => Math.max(0.88, Number((z - 0.18).toFixed(2))))}
        onTiltToggle={() => setZoom((z) => (z > 1.15 ? 1 : 1.32))}
        onResetCamera={handleCloseSelection}
        onQuickSelectStation={handleSelectStation}
        onQuickSelectSchool={handleSelectStartingPoint}
      />

      {/* Robot AI Guide DẤU */}
      <AIMapGuide
        open={guideOpen}
        lines={dauLines}
        lineIndex={guideLineIndex}
        onNext={() => setGuideLineIndex((i) => Math.min(dauLines.length - 1, i + 1))}
        onSkip={() => setGuideOpen(false)}
        onClose={() => setGuideOpen(false)}
      />

      {/* Destination Reveal Card: FPT School Huế or Selected Station */}
      {selectedId === 'fpt-school-hue' ? (
        <StationPreview
          mode="starting_point"
          station={null}
          passportIssued={passportIssued}
          onEnterStation={handleEnterStation}
          onReturnToSchool={handleReturnToSchool}
          onClose={handleCloseSelection}
        />
      ) : null}

      {selectedStation ? (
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

      {/* Reused Official Heritage Passport Book Overlay */}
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
