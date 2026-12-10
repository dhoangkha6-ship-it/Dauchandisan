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
import { useWalletStore } from '../../stores/walletStore';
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
import { getHueGeoRecord } from './hue/HueGeoRegistry';
import {
  HUE_MAP_SVG_HEIGHT,
  HUE_MAP_SVG_WIDTH,
  projectWgs84ToHueCanvas,
  type HueMarkerClusterNode,
} from './hue/hueProvinceGisData';
import { HueIllustratedMap2D } from './hue/HueIllustratedMap2D';
import { DestinationCard } from './hue/DestinationCard';
import { MapHUD } from './hue/MapHUD';
import { AIMapGuide } from './hue/AIMapGuide';
import {
  progressManager,
  transportManager,
  travelRouteManager,
  type TransportOptionSpec,
  type TravelRouteSpec,
} from '../../world';
import { TransportSelectorModal } from '../../world/components/TransportSelectorModal';

declare global {
  interface Window {
    __HUE_WORLD_MAP__?: {
      focusStation: (stationId: string, instant?: boolean) => void;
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
 * Computes exact CSS translate3d(panX, panY) so a target GIS point `(xPct, yPct)`
 * lands cleanly at screen focal point `(targetScreenXPct, targetScreenYPct)` at `targetZoom`.
 * Shifts slightly left (`36%`) when DestinationCard is open on the right so UI NEVER overlaps the pin!
 */
function computeSmoothCameraPanForGeoPoint(
  xPct: number,
  yPct: number,
  targetZoom: number,
  viewportW: number,
  viewportH: number,
  leaveRoomForRightCard: boolean,
): { panX: number; panY: number } {
  const stageW = Math.min(viewportW, (viewportH * HUE_MAP_SVG_WIDTH) / HUE_MAP_SVG_HEIGHT, 1720);
  const stageH = (stageW * HUE_MAP_SVG_HEIGHT) / HUE_MAP_SVG_WIDTH;

  const targetXPct = leaveRoomForRightCard && viewportW >= 768 ? 35 : 50;
  const targetYPct = 48;

  const dxNormalized = (50 - xPct) / 100;
  const dyNormalized = (50 - yPct) / 100;
  const cardShiftX = ((targetXPct - 50) / 100) * stageW;
  const cardShiftY = ((targetYPct - 50) / 100) * stageH;

  const panX = Math.round(dxNormalized * stageW * targetZoom + cardShiftX);
  const panY = Math.round(dyNormalized * stageH * targetZoom + cardShiftY);

  const maxPanX = Math.round(stageW * 0.48 * Math.max(0.6, targetZoom - 0.5));
  const maxPanY = Math.round(stageH * 0.48 * Math.max(0.6, targetZoom - 0.5));

  return {
    panX: Math.max(-maxPanX, Math.min(maxPanX, panX)),
    panY: Math.max(-maxPanY, Math.min(maxPanY, panY)),
  };
}

/**
 * V13.2 — Hue Heritage Map (`/student/map/hue`).
 * - Verified GIS-aligned hand-painted 2D 16:9 Hue territory map with 8 numbered stations (`01`..`08`).
 * - Screen-space auto-clustering for dense central Hue pins (03, 04, 06, 08) without altering coordinates.
 * - Unified `DestinationCard` for all 8 landmarks with unique bespoke 2D art, grade-tailored knowledge,
 *   real progress/stamp status, and "Bắt đầu hành trình" passing `destinationId` into TravelController.
 * - Zero FPT School pin on map, zero school-to-station route lines, zero travel animation baked into map.
 */
export function HueMapScene() {
  const navigate = useNavigate();
  const location = useLocation();

  const accessToken = useSessionStore((s) => s.accessToken);
  const sessionUserId = useSessionStore((s) => s.userId) || 'student-local';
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
  const [transportModalRoute, setTransportModalRoute] = useState<TravelRouteSpec | null>(null);
  const [transportBusy, setTransportBusy] = useState(false);
  const [transportError, setTransportError] = useState<string | null>(null);

  const wallet = useWalletStore((s) => s.wallet);
  const transportCosts = useWalletStore((s) => s.transportCosts);
  const refreshWallet = useWalletStore((s) => s.refreshWallet);
  const purchaseTransportTicket = useWalletStore((s) => s.purchaseTransportTicket);
  const refundTransportTicket = useWalletStore((s) => s.refundTransportTicket);
  const currentCoins = wallet?.heritageCoins ?? 200;

  const accessTokenRef = useRef(accessToken);
  accessTokenRef.current = accessToken;

  // Hydrate Passport, Character, and SQLite Hue Map Progress once on mount
  useEffect(() => {
    let active = true;
    setActiveLocation({ regionId: 'REG-HUE' });

    const hydrate = async () => {
      try {
        const [, , hueProgress] = await Promise.all([
          passportService.loadMyPassport().catch(() => null),
          characterService.fetchMyCharacter().catch(() => null),
          fetchHueMapProgress(accessTokenRef.current),
          refreshWallet(accessTokenRef.current).catch(() => null),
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

  // Smooth zoom & center onto any selected station's verified WGS84 coordinate
  const handleSelectStation = useCallback(
    (stationId: string) => {
      const geo = getHueGeoRecord(stationId);
      setSelectedId(stationId);
      setGuideOpen(false);
      if (geo) {
        const pt = projectWgs84ToHueCanvas(geo.latitude, geo.longitude);
        const isDenseCentral = ['HUE-03', 'HUE-04', 'HUE-06', 'HUE-08'].includes(stationId);
        const targetZoom = Math.max(zoom, isDenseCentral ? 11.5 : 2.8);
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
        const nextPan = computeSmoothCameraPanForGeoPoint(
          pt.xPct,
          pt.yPct,
          targetZoom,
          vw,
          vh,
          true,
        );
        setZoom(targetZoom);
        setPanX(nextPan.panX);
        setPanY(nextPan.panY);
      }
      persistStationVisit(stationId);
    },
    [persistStationVisit, zoom],
  );

  // Smooth zoom onto an auto-clustered marker group until its members separate cleanly
  const handleFocusCluster = useCallback((cluster: HueMarkerClusterNode) => {
    setGuideOpen(false);
    const targetZoom = Math.min(15.5, Math.max(4.5, cluster.recommendedExpandZoom));
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    const nextPan = computeSmoothCameraPanForGeoPoint(
      cluster.xPct,
      cluster.yPct,
      targetZoom,
      vw,
      vh,
      false,
    );
    setZoom(targetZoom);
    setPanX(nextPan.panX);
    setPanY(nextPan.panY);
  }, []);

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
      focusStation: (stationId) => handleSelectStation(stationId),
      resetOverview: () => handleCloseSelection(),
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
    handleCloseSelection,
    zoom,
    panX,
    panY,
    selectedId,
  ]);

  // "Bắt đầu hành trình" -> hands destinationId into existing TravelRouteManager / TransportSelectorModal -> TravelController
  const handleStartJourney = useCallback(
    (destinationId: string, _station: HeritageStationSpec) => {
      const route = travelRouteManager.getRouteToStation(destinationId);
      setTransportError(null);
      void refreshWallet(accessTokenRef.current);
      setTransportModalRoute(route);
      setSelectedId(null);
    },
    [refreshWallet],
  );

  const handleConfirmTransport = useCallback(
    async (option: TransportOptionSpec) => {
      if (!transportModalRoute || transportBusy) return;
      setTransportBusy(true);
      setTransportError(null);

      const session = transportManager.startJourney({
        route: transportModalRoute,
        mode: option.mode,
        pointCost: option.pointCost,
        scaledDurationSec: option.scaledDurationSec,
      });
      const txId = `trip_${session.sessionId}`;
      let chargedOnServer = false;

      try {
        if (option.pointCost > 0) {
          const result = await purchaseTransportTicket(accessTokenRef.current, {
            txId,
            transportMode: option.mode,
            stationId: transportModalRoute.destinationStationId,
          });
          if (!result.ok) {
            setTransportError(
              result.message ?? 'Không đủ Xu Di sản hoặc phương tiện không phù hợp với tuyến đường này.',
            );
            return;
          }
          chargedOnServer = true;
        }

        progressManager.saveTransportSession(sessionUserId, session, 0);
        setTransportModalRoute(null);
        navigate(`${ROUTES.STUDENT_SCHOOL}?scene=fpt_campus`, {
          state: {
            fromHueMap: true,
            startTransportSession: session,
            targetStationId: transportModalRoute.destinationStationId,
            destinationId: transportModalRoute.destinationStationId,
          },
        });
      } catch {
        if (chargedOnServer) {
          await refundTransportTicket(accessTokenRef.current, txId);
        }
        setTransportError('Có lỗi khi khởi hành. Xu Di sản của bạn đã được hoàn lại an toàn.');
      } finally {
        setTransportBusy(false);
      }
    },
    [
      navigate,
      purchaseTransportTicket,
      refundTransportTicket,
      sessionUserId,
      transportBusy,
      transportModalRoute,
    ],
  );

  const selectedStation = useMemo(
    () => (selectedId ? getHeritageStationById(selectedId) : null),
    [selectedId],
  );

  const selectedStationCompletedMissions = useMemo(() => {
    if (!selectedStation) return 0;
    const isDone =
      earnedStampIds.includes(selectedStation.stampId) ||
      completedStations.includes(selectedStation.stationId);
    if (isDone) return selectedStation.missionIds.length;
    if (progress.inProgressStations.includes(selectedStation.stationId)) {
      return Math.max(1, Math.floor(selectedStation.missionIds.length / 2));
    }
    return 0;
  }, [selectedStation, earnedStampIds, completedStations, progress.inProgressStations]);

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

  // Passport Access Guard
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
      className="relative h-screen w-screen overflow-hidden bg-[#BFE6F2] select-none"
    >
      {/* Full-Viewport GIS-Aligned Hand-Painted 2D Hue Heritage Map */}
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
        onZoomChange={setZoom}
        onPanChange={(nx, ny) => {
          setPanX(nx);
          setPanY(ny);
        }}
        onFocusCluster={handleFocusCluster}
        onSelectStation={handleSelectStation}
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
        onZoomIn={() => setZoom((z) => Math.min(16, Number((z * 1.32).toFixed(2))))}
        onZoomOut={() =>
          setZoom((z) => {
            const next = Math.max(1, Number((z / 1.32).toFixed(2)));
            if (next <= 1.02) {
              setPanX(0);
              setPanY(0);
            }
            return next;
          })
        }
        onTiltToggle={() => {
          if (zoom > 1.8) {
            handleCloseSelection();
          } else {
            const central = projectWgs84ToHueCanvas(16.4666, 107.5844);
            const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
            const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
            const nextPan = computeSmoothCameraPanForGeoPoint(central.xPct, central.yPct, 11.5, vw, vh, false);
            setZoom(11.5);
            setPanX(nextPan.panX);
            setPanY(nextPan.panY);
          }
        }}
        onResetCamera={handleCloseSelection}
        onQuickSelectStation={handleSelectStation}
        onQuickSelectSchool={() => navigate(`${ROUTES.STUDENT_SCHOOL}?scene=fpt_campus`)}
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

      {/* Unified DestinationCard used identically across ALL 8 fixed Hue Landmarks */}
      {selectedStation ? (
        <DestinationCard
          key={selectedStation.stationId}
          station={selectedStation}
          visualState={stationVisualStates[selectedStation.stationId] ?? 'AVAILABLE'}
          visited={progress.visitedStations.includes(selectedStation.stationId)}
          completedMissionCount={selectedStationCompletedMissions}
          totalMissionCount={selectedStation.missionIds.length}
          hasStamp={earnedStampIds.includes(selectedStation.stampId)}
          onStartJourney={handleStartJourney}
          onClose={handleCloseSelection}
        />
      ) : null}

      {/* Existing Transport Selector Modal -> hands off to TravelController (separate module) */}
      <TransportSelectorModal
        open={transportModalRoute !== null}
        route={transportModalRoute}
        options={
          transportModalRoute
            ? travelRouteManager.getTransportOptionsForRoute(
                transportModalRoute,
                currentCoins,
                transportCosts,
              )
            : []
        }
        journeyPoints={currentCoins}
        busy={transportBusy}
        errorMessage={transportError}
        onConfirm={(opt) => void handleConfirmTransport(opt)}
        onClose={() => {
          if (!transportBusy) {
            setTransportError(null);
            setTransportModalRoute(null);
          }
        }}
      />

      {/* Official Heritage Passport Book Overlay */}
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
