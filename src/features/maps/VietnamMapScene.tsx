import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Backpack,
  BookOpen,
  Compass,
  FastForward,
  Lock,
  MapPin,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import dauRobotArt from '../../assets/images/dau_companion_robot_1796363517223.jpg';
import { ROUTES } from '../../constants/routes';
import { PassportStatus } from '../../domain/types/enums';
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
  CAT_BA_GEO,
  CON_DAO_GEO,
  HOANG_SA_CENTER,
  HOANG_SA_ISLANDS,
  PHASE07_DAU_WORLD_MAP_SCRIPT,
  PHU_QUOC_GEO,
  TRUONG_SA_CENTER,
  TRUONG_SA_ISLANDS,
  VIETNAM_GEO_BOUNDS,
  VIETNAM_MAINLAND_GEO,
  VIETNAM_MAP_REGIONS,
  clampMapTransform,
  geoPolygonToSvgPoints,
  projectVietnamGeo,
  resolveProvinceUnlockState,
  type MapTransformState,
  type VietnamRegionMarker,
} from './vietnamMapData';

const INITIAL_TRANSFORM: MapTransformState = {
  scale: 1,
  translateX: 0,
  translateY: 0,
};

const WORLD_MAP_CINEMATIC_SEEN_KEY = 'dcds_phase07_worldmap_cinematic_seen_v1';
const WORLD_MAP_DAU_INTRO_SEEN_KEY = 'dcds_phase07_worldmap_dau_intro_seen_v1';

const PASSPORT_TO_MAP_SHOTS = [
  {
    id: 'wm-shot-1',
    badge: 'Cảnh 01 · Hộ chiếu Di sản',
    title: 'Mở trang hành trình Việt Nam',
    caption: 'Con dấu đầu tiên đang chờ được ghi lại từ vùng đất Cố đô Huế.',
    durationMs: 1700,
  },
  {
    id: 'wm-shot-2',
    badge: 'Cảnh 02 · Bản đồ Việt Nam',
    title: 'Dải đất hình chữ S & Biển Đông',
    caption: 'Từ đất liền đến Phú Quốc, Côn Đảo, Quần đảo Hoàng Sa và Quần đảo Trường Sa.',
    durationMs: 1850,
  },
  {
    id: 'wm-shot-3',
    badge: 'Cảnh 03 · Chặng khởi hành',
    title: 'Cố đô Huế đã sẵn sàng',
    caption: 'Tám điểm khám phá di sản Huế đang tỏa sáng chờ bước chân của bạn.',
    durationMs: 1650,
  },
] as const;

/**
 * Phase 07 — Cinematic 2.5D Vietnam Heritage World Map (`/student/world-map`).
 *
 * Layered Architecture (§VIII):
 * - Layer 1: Ocean backdrop with coastal bathymetry shelf & gentle current contours.
 * - Layer 2: Verified Geographic Base using real (lon, lat) coordinates — Mainland, Phú Quốc,
 *   Côn Đảo, Cát Bà, Quần đảo Hoàng Sa (east of Huế/Đà Nẵng), Quần đảo Trường Sa (southeast of Khánh Hòa).
 *   ZERO administrative-merger color coding & ZERO AI-distorted outlines.
 * - Layer 3: Subtle environmental atmosphere (soft clouds & birds, respects reducedMotion).
 * - Layer 4: Independent Heritage Landmark Markers for 12 reference localities (ONLY Huế unlocked).
 * - Layer 5: Interactive Pan, Wheel Zoom, Pinch-to-Zoom & Camera Focus/Reset.
 * - Layer 6: Minimalist Luxury Game HUD, Passport-to-Map Cinematic, Robot DẤU 4-Line Script,
 *   and integrated Passport Book Overlay.
 */
export function VietnamMapScene() {
  const navigate = useNavigate();
  const location = useLocation();

  const sessionDisplayName = useSessionStore((s) => s.displayName);
  const charState = useCharacterStore();
  const passportState = usePassportStore();
  const setActiveLocation = useJourneyStore((s) => s.setActiveLocation);
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const setReducedMotion = useUIStore((s) => s.setReducedMotion);

  const [hydrating, setHydrating] = useState(true);
  const [transform, setTransform] = useState<MapTransformState>(INITIAL_TRANSFORM);
  const [selectedRegion, setSelectedRegion] = useState<VietnamRegionMarker>(
    VIETNAM_MAP_REGIONS[0],
  );
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [passportOverlayOpen, setPassportOverlayOpen] = useState(false);
  const [transitioningToHue, setTransitioningToHue] = useState(false);

  // Active pointers for smooth drag pan + 2-finger touch pinch-to-zoom
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOriginRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const pinchOriginRef = useRef<{ dist: number; scale: number } | null>(null);

  // Hydrate persisted Passport & Character from SQLite
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await Promise.all([
          charState.isInitialized
            ? Promise.resolve(null)
            : characterService.fetchMyCharacter().catch(() => null),
          passportService.loadMyPassport().catch(() => null),
        ]);
      } finally {
        if (!cancelled) setHydrating(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasPassport = passportState.passportStatus === PassportStatus.ISSUED;
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const arrivedFromPassport = searchParams.get('from') === 'passport';
  const autostartSkip = searchParams.get('autostart') === '1';

  // Scene 07.01: Passport-to-Map Cinematic (skippable, respects reducedMotion, plays once per session)
  const [cinematicActive, setCinematicActive] = useState<boolean>(() => {
    if (reducedMotion || autostartSkip) return false;
    try {
      if (arrivedFromPassport) return true;
      return window.sessionStorage.getItem(WORLD_MAP_CINEMATIC_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [cinematicShotIdx, setCinematicShotIdx] = useState(0);

  // Scene 07.02: Robot DẤU 4-Line World Map Welcome Dialogue + On-Demand Helper
  const [dauScriptIdx, setDauScriptIdx] = useState<number | null>(null);
  const [dauLockedNote, setDauLockedNote] = useState<string | null>(null);

  const finishCinematic = useCallback(() => {
    setCinematicActive(false);
    setCinematicShotIdx(0);
    try {
      window.sessionStorage.setItem(WORLD_MAP_CINEMATIC_SEEN_KEY, '1');
      const seenDau = window.sessionStorage.getItem(WORLD_MAP_DAU_INTRO_SEEN_KEY) === '1';
      if (!seenDau && !autostartSkip) {
        setDauScriptIdx(0);
      }
    } catch {
      if (!autostartSkip) setDauScriptIdx(0);
    }
  }, [autostartSkip]);

  // If cinematic skipped on mount (e.g. reducedMotion), still launch DẤU intro once unless autostart=1
  useEffect(() => {
    if (hydrating || !hasPassport || cinematicActive || autostartSkip) return;
    try {
      if (window.sessionStorage.getItem(WORLD_MAP_DAU_INTRO_SEEN_KEY) !== '1') {
        setDauScriptIdx(0);
      }
    } catch {
      // ignore storage errors
    }
  }, [autostartSkip, cinematicActive, hasPassport, hydrating]);

  // Advance Passport-to-Map cinematic shots automatically
  useEffect(() => {
    if (!cinematicActive || !hasPassport) return;
    const shot = PASSPORT_TO_MAP_SHOTS[cinematicShotIdx];
    if (!shot) {
      finishCinematic();
      return;
    }
    const timer = window.setTimeout(() => {
      if (cinematicShotIdx + 1 < PASSPORT_TO_MAP_SHOTS.length) {
        setCinematicShotIdx((i) => i + 1);
      } else {
        finishCinematic();
      }
    }, shot.durationMs);
    return () => window.clearTimeout(timer);
  }, [cinematicActive, cinematicShotIdx, finishCinematic, hasPassport]);

  // Escape key closes modals or skips cinematic
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cinematicActive) {
          finishCinematic();
        } else if (passportOverlayOpen) {
          setPassportOverlayOpen(false);
        } else if (dauScriptIdx !== null) {
          setDauScriptIdx(null);
          try {
            window.sessionStorage.setItem(WORLD_MAP_DAU_INTRO_SEEN_KEY, '1');
          } catch {
            // ignore
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cinematicActive, dauScriptIdx, finishCinematic, passportOverlayOpen]);

  const characterConfig = useMemo<CharacterConfigModel>(() => {
    const fallback = createDefaultCharacterDraft(
      charState.characterId ?? 'local',
      charState.displayName || sessionDisplayName || 'Nhà khám phá trẻ',
    );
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
      accessoryIds: charState.accessories,
      displayName: charState.displayName || sessionDisplayName || 'Nhà khám phá trẻ',
    };
  }, [
    charState.accessories,
    charState.appearance,
    charState.characterId,
    charState.displayName,
    charState.gender,
    charState.outfitId,
    sessionDisplayName,
  ]);

  // Real Hue stamp progress from Passport store
  const hueCompletedStamps = useMemo(
    () => passportState.stampSlots.filter((s) => s.earned).length,
    [passportState.stampSlots],
  );
  const hueTotalStamps = passportState.stampSlots.length || 8;

  const selectedUnlockState = useMemo(
    () =>
      resolveProvinceUnlockState({
        available: selectedRegion.status === 'UNLOCKED',
        completedStations: selectedRegion.id === 'region-hue' ? hueCompletedStamps : 0,
        totalStations: selectedRegion.id === 'region-hue' ? hueTotalStamps : selectedRegion.totalStations,
      }),
    [hueCompletedStamps, hueTotalStamps, selectedRegion],
  );

  // Projected Geography Polygons
  const mainlandPoints = useMemo(() => geoPolygonToSvgPoints(VIETNAM_MAINLAND_GEO), []);
  const phuQuocPoints = useMemo(() => geoPolygonToSvgPoints(PHU_QUOC_GEO), []);
  const conDaoPoints = useMemo(() => geoPolygonToSvgPoints(CON_DAO_GEO), []);
  const catBaPoints = useMemo(() => geoPolygonToSvgPoints(CAT_BA_GEO), []);

  const hoangSaCenterPt = useMemo(() => projectVietnamGeo(HOANG_SA_CENTER), []);
  const truongSaCenterPt = useMemo(() => projectVietnamGeo(TRUONG_SA_CENTER), []);

  const handleZoom = useCallback((delta: number) => {
    setTransform((prev) =>
      clampMapTransform({
        ...prev,
        scale: prev.scale + delta,
      }),
    );
  }, []);

  const handleResetView = useCallback(() => {
    setTransform(INITIAL_TRANSFORM);
  }, []);

  // Mouse drag pan + 2-finger pinch-to-zoom
  const handlePointerDown = useCallback(
    (e: PointerEvent<SVGSVGElement>) => {
      if ((e.target as HTMLElement).closest('button, [data-map-interactive="true"]')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointersRef.current.size === 2) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchOriginRef.current = { dist: Math.max(1, dist), scale: transform.scale };
        dragOriginRef.current = null;
        setDragging(true);
      } else {
        setDragging(true);
        dragOriginRef.current = {
          x: e.clientX,
          y: e.clientY,
          tx: transform.translateX,
          ty: transform.translateY,
        };
      }
    },
    [transform.scale, transform.translateX, transform.translateY],
  );

  const handlePointerMove = useCallback((e: PointerEvent<SVGSVGElement>) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2 && pinchOriginRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scaleFactor = dist / pinchOriginRef.current.dist;
      const nextScale = pinchOriginRef.current.scale * scaleFactor;
      setTransform((prev) => clampMapTransform({ ...prev, scale: nextScale }));
      return;
    }

    const origin = dragOriginRef.current;
    if (!origin) return;
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    setTransform((prev) =>
      clampMapTransform({
        ...prev,
        translateX: origin.tx + dx,
        translateY: origin.ty + dy,
      }),
    );
  }, []);

  const handlePointerUp = useCallback((e: PointerEvent<SVGSVGElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchOriginRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      setDragging(false);
      dragOriginRef.current = null;
    }
  }, []);

  const handleWheel = useCallback((e: WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.18 : -0.18;
    setTransform((prev) =>
      clampMapTransform({
        ...prev,
        scale: prev.scale + delta,
      }),
    );
  }, []);

  const handleSelectRegion = useCallback((region: VietnamRegionMarker) => {
    setSelectedRegion(region);
    const pt = projectVietnamGeo(region.geo);
    setTransform(
      clampMapTransform({
        scale: region.status === 'UNLOCKED' ? 1.52 : 1.24,
        translateX: (VIETNAM_GEO_BOUNDS.viewBoxWidth / 2 - pt.x) * 1.12,
        translateY: (VIETNAM_GEO_BOUNDS.viewBoxHeight / 2 - pt.y) * 1.12,
      }),
    );
    if (region.status === 'LOCKED') {
      setDauLockedNote(
        `Vùng di sản ${region.name} (${region.landmarkLabel}) sẽ mở khóa ở các chặng tiếp theo. Hiện tại hãy chọn Huế để khởi hành chặng đầu tiên nhé!`,
      );
    } else {
      setDauLockedNote(null);
    }
  }, []);

  const handleEnterHue = useCallback(() => {
    if (!hasPassport) return;
    setActiveLocation({ regionId: 'HUE' });
    const huePt = projectVietnamGeo(VIETNAM_MAP_REGIONS[0].geo);
    setTransitioningToHue(true);
    setTransform(
      clampMapTransform({
        scale: 2.25,
        translateX: (VIETNAM_GEO_BOUNDS.viewBoxWidth / 2 - huePt.x) * 1.7,
        translateY: (VIETNAM_GEO_BOUNDS.viewBoxHeight / 2 - huePt.y) * 1.7,
      }),
    );
    window.setTimeout(
      () => {
        navigate(ROUTES.STUDENT_MAP_HUE);
      },
      reducedMotion ? 80 : 380,
    );
  }, [hasPassport, navigate, reducedMotion, setActiveLocation]);

  const handleAdvanceDauScript = () => {
    if (dauScriptIdx === null) return;
    if (dauScriptIdx + 1 < PHASE07_DAU_WORLD_MAP_SCRIPT.length) {
      setDauScriptIdx(dauScriptIdx + 1);
    } else {
      setDauScriptIdx(null);
      try {
        window.sessionStorage.setItem(WORLD_MAP_DAU_INTRO_SEEN_KEY, '1');
      } catch {
        // ignore
      }
    }
  };

  // Graticule coordinates (lon & lat lines)
  const lonLines = [104, 106, 108, 110, 112, 114, 116];
  const latLines = [10, 12, 14, 16, 18, 20, 22];

  const activeShot = PASSPORT_TO_MAP_SHOTS[cinematicShotIdx] ?? PASSPORT_TO_MAP_SHOTS[0];
  const activeDauLine =
    dauScriptIdx !== null ? PHASE07_DAU_WORLD_MAP_SCRIPT[dauScriptIdx] : null;
  const hoveredRegion = hoveredRegionId
    ? VIETNAM_MAP_REGIONS.find((r) => r.id === hoveredRegionId) ?? null
    : null;

  return (
    <div
      data-testid="vietnam-map-scene"
      data-passport-issued={hasPassport ? 'true' : 'false'}
      data-cinematic-active={cinematicActive && hasPassport ? 'true' : 'false'}
      className={`relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#87CEEB] text-[#243A36] select-none transition-opacity duration-300 ${
        transitioningToHue ? 'opacity-20' : 'opacity-100'
      }`}
    >
      {/* ==================== SCENE 07.01: PASSPORT-TO-MAP CINEMATIC ==================== */}
      {hasPassport && cinematicActive && (
        <div
          data-testid="worldmap-cinematic-overlay"
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#DFF3FF] via-[#FFF8E8] to-[#E5F3EC] p-6 sm:p-10"
        >
          {/* Decorative Heritage Compass Watermark */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-15">
            <Compass className="h-[460px] w-[460px] text-[#28584C]" aria-hidden="true" />
          </div>

          <div className="relative z-10 flex items-center justify-between">
            <span className="rounded-xl border border-[#EBD9B5] bg-[#FFFCF5]/95 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.18em] text-[#28584C] uppercase shadow-xs">
              {activeShot.badge}
            </span>
            <button
              type="button"
              data-testid="worldmap-cinematic-skip-btn"
              onClick={finishCinematic}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#EBD9B5] bg-[#28584C] px-4 py-2 text-xs font-bold text-[#FFF8E8] shadow-md transition hover:bg-[#1E473D]"
            >
              <FastForward className="h-4 w-4 text-[#F5BF53]" aria-hidden="true" />
              <span>Bỏ qua</span>
            </button>
          </div>

          {/* Center Visual Stage */}
          <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center text-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-[#F5BF53] bg-gradient-to-br from-[#28584C] to-[#559B72] shadow-[0_14px_38px_rgba(40,88,76,0.28)]">
              {cinematicShotIdx === 0 ? (
                <BookOpen className="h-11 w-11 text-[#FFF8E8]" aria-hidden="true" />
              ) : cinematicShotIdx === 1 ? (
                <Compass className="h-11 w-11 text-[#FFF8E8]" aria-hidden="true" />
              ) : (
                <MapPin className="h-11 w-11 text-[#FFF8E8]" aria-hidden="true" />
              )}
            </div>
            <h1 className="mt-6 font-display text-3xl font-bold text-[#243A36] sm:text-4xl">
              {activeShot.title}
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#48635C]">
              {activeShot.caption}
            </p>
          </div>

          {/* Shot Progress Indicators */}
          <div className="relative z-10 flex items-center justify-center gap-2">
            {PASSPORT_TO_MAP_SHOTS.map((shot, idx) => (
              <span
                key={shot.id}
                className={`h-2 rounded-full transition-all ${
                  idx === cinematicShotIdx
                    ? 'w-9 bg-[#E98B59]'
                    : idx < cinematicShotIdx
                      ? 'w-3 bg-[#559B72]'
                      : 'w-2 bg-[#28584C]/25'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* ==================== TOP BRIGHT DAYLIGHT GAME HUD ==================== */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[#EBD9B5] bg-[#FFFCF5]/95 px-4 py-2.5 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            to={ROUTES.STUDENT_LIBRARY}
            data-testid="vietnam-map-back-library"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] px-3 py-1.5 text-xs font-bold text-[#28584C] transition-colors hover:border-[#28584C] hover:bg-[#E5F3EC]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#E98B59]" aria-hidden="true" />
            <span>Thư viện FPT Huế</span>
          </Link>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold tracking-[0.18em] text-[#559B72] uppercase">
              Dấu Chân Di Sản · Bản đồ Việt Nam
            </p>
            <h1 className="truncate font-display text-sm font-bold text-[#243A36] sm:text-base">
              Khám phá vùng đất di sản Việt Nam
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Student Explorer Chip */}
          <span className="hidden items-center gap-1.5 rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] px-3 py-1.5 text-xs font-bold text-[#243A36] md:inline-flex">
            <Award className="h-3.5 w-3.5 text-[#E98B59]" aria-hidden="true" />
            <span>{characterConfig.displayName}</span>
            <span className="font-mono text-[11px] font-extrabold text-[#28584C]">
              {hueCompletedStamps}/{hueTotalStamps} dấu
            </span>
          </span>

          {/* Integrated Passport Overlay Button */}
          {hasPassport ? (
            <button
              type="button"
              data-testid="vietnam-map-passport-btn"
              onClick={() => setPassportOverlayOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#F5BF53] bg-gradient-to-r from-[#F5BF53] to-[#E98B59] px-3 py-1.5 text-xs font-extrabold text-[#243A36] shadow-xs transition hover:brightness-105"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#243A36]" aria-hidden="true" />
              <span>Hộ chiếu Di sản</span>
            </button>
          ) : (
            <Link
              to={ROUTES.STUDENT_LIBRARY}
              data-testid="vietnam-map-passport-link"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#28584C]/25 bg-[#28584C] px-3 py-1.5 text-xs font-bold text-[#FFF8E8] transition-colors hover:bg-[#1E473D]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#F5BF53]" aria-hidden="true" />
              <span>Nhận Hộ chiếu</span>
            </Link>
          )}

          {/* Inventory / Wardrobe Link */}
          <Link
            to={ROUTES.STUDENT_CHARACTER}
            data-testid="vietnam-map-inventory-link"
            title="Tủ đồ & Nhân vật"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] px-2.5 py-1.5 text-xs font-bold text-[#28584C] transition-colors hover:bg-[#E5F3EC]"
          >
            <Backpack className="h-3.5 w-3.5 text-[#E98B59]" aria-hidden="true" />
            <span className="hidden sm:inline">Tủ đồ</span>
          </Link>

          <button
            type="button"
            onClick={() => setReducedMotion(!reducedMotion)}
            aria-pressed={reducedMotion}
            title="Giảm chuyển động"
            className="inline-flex cursor-pointer items-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] p-1.5 text-[#28584C] transition-colors hover:bg-[#E5F3EC]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* ==================== LAYERED 2.5D CARTOGRAPHIC VIEWPORT ==================== */}
      <div className="relative flex-1 overflow-hidden">
        <svg
          data-testid="vietnam-map-svg"
          role="img"
          aria-label="Bản đồ địa lý Việt Nam hiển thị đất liền, Phú Quốc, Côn Đảo, Cát Bà, Quần đảo Hoàng Sa, Quần đảo Trường Sa và 12 địa phương di sản với Huế đang mở khóa"
          viewBox={`0 0 ${VIETNAM_GEO_BOUNDS.viewBoxWidth} ${VIETNAM_GEO_BOUNDS.viewBoxHeight}`}
          className={`h-full w-full touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
        >
          <defs>
            {/* Layer 1: Bright Daylight Azure Ocean Gradient */}
            <radialGradient id="vn-sea-bg" cx="46%" cy="44%" r="72%">
              <stop offset="0%" stopColor="#9EDDF6" />
              <stop offset="52%" stopColor="#6EC1E4" />
              <stop offset="100%" stopColor="#4A9EC4" />
            </radialGradient>

            {/* Layer 2: Sunlit Lush Stylized Terrain Gradient (Unified Palette — ZERO Merger Color Coding) */}
            <linearGradient id="vn-land-fill" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#85C784" />
              <stop offset="48%" stopColor="#559B72" />
              <stop offset="100%" stopColor="#3F825E" />
            </linearGradient>

            {/* Subtle Sunlit Highland Rim */}
            <linearGradient id="vn-highland-tint" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF8D6" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#28584C" stopOpacity="0.16" />
            </linearGradient>

            <clipPath id="vn-mainland-clip">
              <polygon points={mainlandPoints} />
            </clipPath>

            <filter id="vn-land-shadow" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#1E5D7A" floodOpacity="0.32" />
            </filter>

            <radialGradient id="hue-beacon-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFE17D" stopOpacity="0.82" />
              <stop offset="65%" stopColor="#F5BF53" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#F5BF53" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* LAYER 1: OCEAN LAYER */}
          <rect
            x="0"
            y="0"
            width={VIETNAM_GEO_BOUNDS.viewBoxWidth}
            height={VIETNAM_GEO_BOUNDS.viewBoxHeight}
            fill="url(#vn-sea-bg)"
          />

          {/* Interactive Pan / Zoom / Pinch World Group */}
          <g
            transform={`translate(${transform.translateX} ${transform.translateY}) translate(${VIETNAM_GEO_BOUNDS.viewBoxWidth / 2} ${VIETNAM_GEO_BOUNDS.viewBoxHeight / 2}) scale(${transform.scale}) translate(${-VIETNAM_GEO_BOUNDS.viewBoxWidth / 2} ${-VIETNAM_GEO_BOUNDS.viewBoxHeight / 2})`}
            style={{
              transition:
                dragging || reducedMotion
                  ? 'none'
                  : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Subtle Ocean Current Waves & Compass Rose */}
            <g opacity="0.16" stroke="#a6d5e0" fill="none" strokeWidth="1.2">
              <path d="M 620 260 q 28 -10 56 0 t 56 0" />
              <path d="M 700 410 q 30 -9 60 0 t 60 0" />
              <path d="M 590 660 q 26 -9 52 0 t 52 0" />
              <path d="M 740 810 q 28 -10 56 0 t 56 0" />
            </g>

            {/* Nautical Graticule */}
            <g opacity="0.2" stroke="#91AEB4" strokeWidth="0.8" strokeDasharray="4 6">
              {lonLines.map((lon) => {
                const top = projectVietnamGeo({ lon, lat: VIETNAM_GEO_BOUNDS.maxLat });
                const bot = projectVietnamGeo({ lon, lat: VIETNAM_GEO_BOUNDS.minLat });
                return (
                  <g key={`lon-${lon}`}>
                    <line x1={top.x} y1={top.y} x2={bot.x} y2={bot.y} />
                    <text
                      x={top.x + 4}
                      y={top.y + 14}
                      fill="#cfe2e6"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {lon}°Đ
                    </text>
                  </g>
                );
              })}
              {latLines.map((lat) => {
                const left = projectVietnamGeo({ lon: VIETNAM_GEO_BOUNDS.minLon, lat });
                const right = projectVietnamGeo({ lon: VIETNAM_GEO_BOUNDS.maxLon, lat });
                return (
                  <g key={`lat-${lat}`}>
                    <line x1={left.x} y1={left.y} x2={right.x} y2={right.y} />
                    <text
                      x={left.x + 4}
                      y={left.y - 4}
                      fill="#cfe2e6"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {lat}°B
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Sea Name */}
            <text
              x={projectVietnamGeo({ lon: 112.9, lat: 13.7 }).x}
              y={projectVietnamGeo({ lon: 112.9, lat: 13.7 }).y}
              fill="#b8dce6"
              opacity="0.48"
              fontSize="21"
              fontWeight="700"
              letterSpacing="9"
              textAnchor="middle"
              className="font-display"
            >
              BIỂN ĐÔNG
            </text>

            {/* Coastal Shallow Continental Shelf Glow */}
            <polygon
              points={mainlandPoints}
              fill="none"
              stroke="#6cb5c6"
              strokeWidth="22"
              strokeLinejoin="round"
              opacity="0.22"
            />
            <polygon
              points={mainlandPoints}
              fill="none"
              stroke="#9ad4df"
              strokeWidth="9"
              strokeLinejoin="round"
              opacity="0.24"
            />

            {/* LAYER 2: VERIFIED GEOGRAPHIC BASE + STYLIZED TERRAIN ART */}
            <g filter="url(#vn-land-shadow)">
              <polygon
                data-testid="vietnam-mainland-polygon"
                points={mainlandPoints}
                fill="url(#vn-land-fill)"
                stroke="#F8F1DD"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />

              {/* Clipped Terrain Relief: Truong Son Mountain Spine, Deltas & Sunlit Contours */}
              <g clipPath="url(#vn-mainland-clip)">
                <rect
                  x="0"
                  y="0"
                  width={VIETNAM_GEO_BOUNDS.viewBoxWidth}
                  height={VIETNAM_GEO_BOUNDS.viewBoxHeight}
                  fill="url(#vn-highland-tint)"
                />
                {/* Truong Son & Northwest mountain ridge line */}
                <path
                  d={`M ${projectVietnamGeo({ lon: 103.4, lat: 22.2 }).x} ${projectVietnamGeo({ lon: 103.4, lat: 22.2 }).y} Q ${projectVietnamGeo({ lon: 104.9, lat: 20.4 }).x} ${projectVietnamGeo({ lon: 104.9, lat: 20.4 }).y}, ${projectVietnamGeo({ lon: 105.5, lat: 18.9 }).x} ${projectVietnamGeo({ lon: 105.5, lat: 18.9 }).y} T ${projectVietnamGeo({ lon: 107.3, lat: 15.8 }).x} ${projectVietnamGeo({ lon: 107.3, lat: 15.8 }).y} T ${projectVietnamGeo({ lon: 108.1, lat: 12.6 }).x} ${projectVietnamGeo({ lon: 108.1, lat: 12.6 }).y}`}
                  fill="none"
                  stroke="#284E40"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray="7 7"
                  opacity="0.45"
                />
                {/* Subtle golden warm coastal glow near Central Vietnam / Hue */}
                <circle
                  cx={projectVietnamGeo({ lon: 107.59, lat: 16.46 }).x}
                  cy={projectVietnamGeo({ lon: 107.59, lat: 16.46 }).y}
                  r="48"
                  fill="url(#hue-beacon-glow)"
                />
              </g>

              {/* Phú Quốc */}
              <polygon
                points={phuQuocPoints}
                fill="url(#vn-land-fill)"
                stroke="#F8F1DD"
                strokeWidth="1.6"
              />
              <text
                x={projectVietnamGeo({ lon: 103.55, lat: 9.85 }).x}
                y={projectVietnamGeo({ lon: 103.55, lat: 9.85 }).y}
                fill="#F8F1DD"
                fontSize="11"
                fontWeight="600"
                textAnchor="middle"
              >
                Phú Quốc
              </text>

              {/* Côn Đảo */}
              <polygon
                points={conDaoPoints}
                fill="url(#vn-land-fill)"
                stroke="#F8F1DD"
                strokeWidth="1.4"
              />
              <text
                x={projectVietnamGeo({ lon: 106.7, lat: 8.38 }).x}
                y={projectVietnamGeo({ lon: 106.7, lat: 8.38 }).y}
                fill="#F8F1DD"
                fontSize="11"
                fontWeight="600"
                textAnchor="middle"
              >
                Côn Đảo
              </text>

              {/* Cát Bà */}
              <polygon
                points={catBaPoints}
                fill="url(#vn-land-fill)"
                stroke="#F8F1DD"
                strokeWidth="1.3"
              />
            </g>

            {/* QUẦN ĐẢO HOÀNG SA — accurately placed east of Huế / Đà Nẵng */}
            <g data-testid="archipelago-hoang-sa">
              <ellipse
                cx={hoangSaCenterPt.x}
                cy={hoangSaCenterPt.y}
                rx="64"
                ry="48"
                fill="#4fa0b2"
                fillOpacity="0.14"
                stroke="#E5A237"
                strokeWidth="1.2"
                strokeDasharray="5 4"
                opacity="0.76"
              />
              {HOANG_SA_ISLANDS.map((island) => {
                const pt = projectVietnamGeo(island.geo);
                return (
                  <circle
                    key={island.id}
                    cx={pt.x}
                    cy={pt.y}
                    r={island.radius}
                    fill="#7fb084"
                    stroke="#F8F1DD"
                    strokeWidth="1.2"
                  />
                );
              })}
              <text
                x={hoangSaCenterPt.x}
                y={hoangSaCenterPt.y + 66}
                fill="#F8F1DD"
                fontSize="13"
                fontWeight="700"
                textAnchor="middle"
                className="font-display"
              >
                Quần đảo Hoàng Sa
              </text>
              <text
                x={hoangSaCenterPt.x}
                y={hoangSaCenterPt.y + 82}
                fill="#E5A237"
                fontSize="10.5"
                fontWeight="600"
                textAnchor="middle"
              >
                (Việt Nam)
              </text>
            </g>

            {/* QUẦN ĐẢO TRƯỜNG SA — accurately placed southeast of Khánh Hòa */}
            <g data-testid="archipelago-truong-sa">
              <ellipse
                cx={truongSaCenterPt.x}
                cy={truongSaCenterPt.y}
                rx="132"
                ry="110"
                fill="#4fa0b2"
                fillOpacity="0.14"
                stroke="#E5A237"
                strokeWidth="1.2"
                strokeDasharray="5 4"
                opacity="0.76"
              />
              {TRUONG_SA_ISLANDS.map((island) => {
                const pt = projectVietnamGeo(island.geo);
                return (
                  <circle
                    key={island.id}
                    cx={pt.x}
                    cy={pt.y}
                    r={island.radius}
                    fill="#7fb084"
                    stroke="#F8F1DD"
                    strokeWidth="1.2"
                  />
                );
              })}
              <text
                x={truongSaCenterPt.x}
                y={truongSaCenterPt.y + 128}
                fill="#F8F1DD"
                fontSize="13"
                fontWeight="700"
                textAnchor="middle"
                className="font-display"
              >
                Quần đảo Trường Sa
              </text>
              <text
                x={truongSaCenterPt.x}
                y={truongSaCenterPt.y + 144}
                fill="#E5A237"
                fontSize="10.5"
                fontWeight="600"
                textAnchor="middle"
              >
                (Việt Nam)
              </text>
            </g>

            {/* LAYER 3: SUBTLE ENVIRONMENTAL ATMOSPHERE (Soft Clouds & Seabirds, respects reducedMotion) */}
            {!reducedMotion && (
              <g pointerEvents="none" opacity="0.22" fill="#F8F1DD">
                <g>
                  <ellipse cx="640" cy="210" rx="44" ry="12" />
                  <ellipse cx="662" cy="204" rx="28" ry="10" />
                </g>
                <g>
                  <ellipse cx="780" cy="610" rx="52" ry="13" />
                  <ellipse cx="808" cy="603" rx="30" ry="10" />
                </g>
                {/* Tiny sea-bird silhouettes over Biển Đông */}
                <path
                  d="M 555 435 q 5 -5 10 0 q 5 -5 10 0"
                  fill="none"
                  stroke="#F8F1DD"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <path
                  d="M 575 446 q 4 -4 8 0 q 4 -4 8 0"
                  fill="none"
                  stroke="#F8F1DD"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* LAYER 4: INDEPENDENT HERITAGE LANDMARK MARKERS (12 Localities — ONLY HUẾ UNLOCKED) */}
            {VIETNAM_MAP_REGIONS.map((region) => {
              const pt = projectVietnamGeo(region.geo);
              const isSelected = selectedRegion.id === region.id;
              const isHovered = hoveredRegionId === region.id;
              const isUnlocked = region.status === 'UNLOCKED';
              const labelOnLeft = region.labelSide === 'left';

              return (
                <g
                  key={region.id}
                  data-map-interactive="true"
                  data-testid={`vietnam-region-${region.id}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${region.name} — ${isUnlocked ? 'Đã mở khóa' : 'Chưa mở khóa'}`}
                  transform={`translate(${pt.x} ${pt.y})`}
                  className="cursor-pointer focus:outline-none"
                  onMouseEnter={() => setHoveredRegionId(region.id)}
                  onMouseLeave={() => setHoveredRegionId((curr) => (curr === region.id ? null : curr))}
                  onClick={() => handleSelectRegion(region)}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                      ev.preventDefault();
                      handleSelectRegion(region);
                    }
                  }}
                >
                  {isUnlocked ? (
                    <>
                      {/* Warm Imperial Gold Aura (Huế ONLY) */}
                      <circle
                        cx="0"
                        cy="0"
                        r={isSelected || isHovered ? 38 : 30}
                        fill="#E5A237"
                        fillOpacity="0.24"
                        stroke="#E5A237"
                        strokeWidth="1.8"
                      />
                      {/* Hue Crimson & Gold Medallion */}
                      <circle
                        cx="0"
                        cy="0"
                        r="21"
                        fill="#7a1c1c"
                        stroke="#F8F1DD"
                        strokeWidth="2.5"
                      />
                      {/* Miniature Ngọ Môn Pavilion Crest */}
                      <g transform="translate(-11 -10) scale(0.92)" fill="#E5A237">
                        <path d="M2 14h20v5H2z" fill="#F8F1DD" opacity="0.94" />
                        <path d="M5 10h14v4H5z" fill="#E5A237" />
                        <path d="M1 10.5L12 5l11 5.5H1z" fill="#E5A237" />
                        <path d="M4.5 6.5L12 2.5l7.5 4H4.5z" fill="#f7cf78" />
                        <rect x="10.2" y="15" width="3.6" height="4" rx="1.6" fill="#7a1c1c" />
                      </g>
                      <rect
                        x="26"
                        y="-14"
                        width="74"
                        height="26"
                        rx="13"
                        fill="#14332a"
                        stroke="#E5A237"
                        strokeWidth="1.7"
                      />
                      <text
                        x="63"
                        y="3"
                        fill="#F8F1DD"
                        fontSize="13"
                        fontWeight="800"
                        textAnchor="middle"
                        className="font-display"
                      >
                        HUẾ
                      </text>
                    </>
                  ) : (
                    <>
                      <circle
                        cx="0"
                        cy="0"
                        r={isSelected || isHovered ? 11 : 8}
                        fill={isSelected ? '#365e69' : '#25444e'}
                        stroke={isSelected || isHovered ? '#E5A237' : '#cfe2e6'}
                        strokeWidth="1.6"
                        opacity="0.92"
                      />
                      <circle cx="0" cy="0" r="2.8" fill="#a8c9d0" />
                      <text
                        x={labelOnLeft ? -13 : 13}
                        y="4"
                        fill="#e4f1f3"
                        fontSize="11"
                        fontWeight="600"
                        textAnchor={labelOnLeft ? 'end' : 'start'}
                        opacity={isSelected || isHovered ? '1' : '0.86'}
                      >
                        {region.name}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Subtle Hover Tooltip (top-center) */}
        {hoveredRegion && !cinematicActive && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-xl border border-[#E5A237]/45 bg-[#102b36]/95 px-3.5 py-1.5 text-center shadow-lg">
            <p className="text-xs font-bold text-[#F8F1DD]">
              {hoveredRegion.name} ·{' '}
              <span className="text-[#E5A237]">{hoveredRegion.landmarkLabel}</span>
            </p>
          </div>
        )}

        {/* Right Zoom & Reset Controls */}
        <div
          aria-label="Điều khiển thu phóng bản đồ"
          className="absolute top-4 right-4 z-20 flex flex-col gap-1.5 rounded-2xl border border-[#F8F1DD]/20 bg-[#102b36]/92 p-1.5 shadow-xl"
        >
          <button
            type="button"
            data-testid="vietnam-map-zoom-in"
            onClick={() => handleZoom(0.28)}
            aria-label="Phóng to bản đồ"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#F8F1DD] transition-colors hover:bg-[#1e4d5e]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="vietnam-map-zoom-out"
            onClick={() => handleZoom(-0.28)}
            aria-label="Thu nhỏ bản đồ"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#F8F1DD] transition-colors hover:bg-[#1e4d5e]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="vietnam-map-reset"
            onClick={handleResetView}
            aria-label="Đặt lại góc nhìn toàn cảnh"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#E5A237] transition-colors hover:bg-[#1e4d5e]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Bottom-Left Compact Robot DẤU Companion Trigger + Locked-Province Friendly Note */}
        <div className="absolute bottom-4 left-4 z-20 flex max-w-xs flex-col items-start gap-2">
          {dauLockedNote && !activeDauLine && (
            <div
              data-testid="worldmap-dau-locked-note"
              className="rounded-2xl border border-[#E5A237]/50 bg-[#102b36]/95 px-3.5 py-2.5 text-xs leading-relaxed text-[#F8F1DD] shadow-xl"
            >
              <div className="flex items-start justify-between gap-2">
                <p>{dauLockedNote}</p>
                <button
                  type="button"
                  onClick={() => setDauLockedNote(null)}
                  aria-label="Đóng gợi ý của DẤU"
                  className="shrink-0 cursor-pointer rounded-md p-0.5 text-[#cfe2e6] hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            data-testid="worldmap-dau-trigger-btn"
            onClick={() => {
              setDauLockedNote(null);
              setDauScriptIdx(0);
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-[#E5A237]/60 bg-[#102b36]/95 px-3 py-2 text-xs font-bold text-[#F8F1DD] shadow-xl transition hover:bg-[#183e4d]"
          >
            <img
              src={dauRobotArt}
              alt="Robot đồng hành DẤU"
              className="h-7 w-7 rounded-full border border-[#E5A237] object-cover"
            />
            <span>Nghe DẤU giới thiệu bản đồ</span>
          </button>
        </div>

        {/* Bottom-Right Minimalist Luxury Province Selection Card (§XIII) */}
        <aside
          data-testid="vietnam-map-region-card"
          className="absolute right-4 bottom-4 z-20 w-[min(92vw,350px)] rounded-2xl border border-[#E5A237]/45 bg-[#102b36]/95 p-4 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.16em] text-[#E5A237] uppercase">
                {selectedRegion.status === 'UNLOCKED' ? (
                  <>
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {selectedUnlockState === 'COMPLETED'
                        ? 'Đã hoàn thành chặng'
                        : selectedUnlockState === 'IN_PROGRESS'
                          ? 'Đang khám phá'
                          : 'Vùng di sản đã mở khóa'}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    <span>Vùng di sản sắp ra mắt</span>
                  </>
                )}
              </span>
              <h2 className="mt-0.5 font-display text-2xl font-bold text-[#F8F1DD]">
                {selectedRegion.name.toUpperCase()}
              </h2>
            </div>
            <span className="rounded-lg border border-[#F8F1DD]/15 bg-[#1b4656] px-2 py-0.5 font-mono text-[10px] text-[#cfe2e6]">
              {Math.round(transform.scale * 100)}%
            </span>
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#dcebed]">
            {selectedRegion.subtitle}
          </p>

          {selectedRegion.status === 'UNLOCKED' ? (
            <>
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[#F8F1DD]/15 bg-[#173c4a] px-3 py-2 text-xs">
                <div>
                  <p className="text-[10px] font-semibold text-[#9ec4ce] uppercase">Điểm khám phá</p>
                  <p className="font-bold text-[#F8F1DD]">{hueTotalStamps} điểm khám phá</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-[#9ec4ce] uppercase">Tiến trình</p>
                  <p className="font-bold text-[#E5A237]">
                    {hueCompletedStamps} / {hueTotalStamps} con dấu
                  </p>
                </div>
              </div>

              {hasPassport ? (
                <button
                  type="button"
                  data-testid="enter-hue-map-btn"
                  onClick={handleEnterHue}
                  className="mt-3.5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d89328] via-[#E5A237] to-[#c7801c] px-4 py-2.5 text-sm font-bold text-[#1d2b24] shadow-lg transition-transform hover:scale-[1.01] active:scale-[0.99]"
                >
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {hueCompletedStamps > 0 ? 'Tiếp tục hành trình' : 'Bắt đầu hành trình'}
                  </span>
                </button>
              ) : (
                <div className="mt-3 rounded-xl border border-[#E5A237]/35 bg-[#1c404b] p-3 text-xs text-[#F8F1DD]">
                  <p className="font-semibold text-[#E5A237]">Cần Hộ chiếu Di sản để vào Huế</p>
                  <p className="mt-1 text-[#dcebed]/90">
                    Hãy đến Thư viện FPT School Huế gặp Cô Thủ Thư để nhận Hộ chiếu Di sản trước khi
                    mở khóa hành trình Huế.
                  </p>
                  <Link
                    to={ROUTES.STUDENT_LIBRARY}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#E5A237] px-3 py-1.5 text-xs font-bold text-[#1d2b24]"
                  >
                    <span>Đến Thư viện nhận Hộ chiếu</span>
                  </Link>
                </div>
              )}
            </>
          ) : (
            <div className="mt-3 rounded-xl border border-[#F8F1DD]/15 bg-[#183c48] px-3 py-2.5 text-xs text-[#cfe2e6]">
              <p className="font-semibold text-[#F8F1DD]">{selectedRegion.landmarkLabel}</p>
              <p className="mt-1">
                Vùng di sản này sẽ mở khóa sau khi hoàn thành chặng trước. Chọn{' '}
                <button
                  type="button"
                  onClick={() => handleSelectRegion(VIETNAM_MAP_REGIONS[0])}
                  className="cursor-pointer font-bold text-[#E5A237] underline"
                >
                  Huế
                </button>{' '}
                để bắt đầu hành trình ngay.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* ==================== SCENE 07.02: ROBOT DẤU 4-LINE SCRIPT DIALOGUE ==================== */}
      {activeDauLine && !cinematicActive && (
        <div
          role="dialog"
          aria-label="Robot DẤU giới thiệu Bản đồ Di sản Việt Nam"
          data-testid="worldmap-dau-dialog"
          className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-2xl rounded-2xl border-2 border-[#E5A237] bg-[#F8F1DD] p-4 text-[#241a0d] shadow-2xl sm:p-5"
        >
          <div className="flex items-start gap-3.5">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-[#E5A237] bg-[#183b2f] shadow-sm">
              <img src={dauRobotArt} alt="Robot DẤU" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-[#284E40]">DẤU</p>
                  <p className="text-[11px] font-semibold text-[#714b32]">
                    Người bạn đồng hành di sản · Bản đồ Việt Nam
                  </p>
                </div>
                <span className="rounded-lg bg-[#ecdfc2] px-2 py-0.5 text-[11px] font-bold text-[#6c5229]">
                  {(dauScriptIdx ?? 0) + 1}/{PHASE07_DAU_WORLD_MAP_SCRIPT.length}
                </span>
              </div>

              <p className="mt-2 text-sm leading-relaxed font-medium text-[#2c2011]">
                {activeDauLine.text}
              </p>

              <div className="mt-3.5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDauScriptIdx(null);
                    try {
                      window.sessionStorage.setItem(WORLD_MAP_DAU_INTRO_SEEN_KEY, '1');
                    } catch {
                      // ignore
                    }
                  }}
                  className="cursor-pointer rounded-xl border border-[#dfd0b1] bg-white px-3 py-1.5 text-xs font-bold text-[#5d4728] hover:bg-[#f2e7cc]"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  data-testid="worldmap-dau-next-btn"
                  onClick={handleAdvanceDauScript}
                  className="cursor-pointer rounded-xl bg-[#284E40] px-4 py-1.5 text-xs font-bold text-[#F8F1DD] shadow-xs hover:bg-[#346553]"
                >
                  {(dauScriptIdx ?? 0) + 1 < PHASE07_DAU_WORLD_MAP_SCRIPT.length
                    ? 'Tiếp tục'
                    : 'Khám phá bản đồ'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== INTEGRATED PASSPORT OVERLAY (§XVI) ==================== */}
      {passportOverlayOpen && (
        <PassportViewer
          mode="overlay"
          character={characterConfig}
          explorerDisplayName={characterConfig.displayName}
          explorerCode={passportState.explorerCode}
          issuedAt={passportState.issuedAt}
          regions={passportState.regions}
          stampSlots={passportState.stampSlots}
          summary={passportState.summary}
          worldMapUnlocked={passportState.worldMapUnlocked}
          reducedMotion={reducedMotion}
          onClose={() => setPassportOverlayOpen(false)}
        />
      )}
    </div>
  );
}
