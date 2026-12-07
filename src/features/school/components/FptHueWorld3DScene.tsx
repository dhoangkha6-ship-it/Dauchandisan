import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  FastForward,
  Film,
  Layers,
  MapPin,
  RotateCcw,
  Shirt,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { CharacterGender, PassportStatus } from '../../../domain/types/enums';
import dauRobotArt from '../../../assets/images/dau_companion_robot_1796363517223.jpg';
import {
  type CampusInteractiveTargetId,
  type CampusZoneId,
  type NearbyInteraction,
} from '../../../engine/three/CampusNavigation3D';
import {
  CampusWorld3D,
  type CampusWorldSnapshot,
} from '../../../engine/three/CampusWorld3D';
import {
  type CharacterRig3DAppearance,
  type Rig3DAnimationState,
} from '../../../engine/three/CharacterRig3D';
import {
  GRAPHICS_QUALITY_PROFILES,
  type CameraViewMode,
  type GraphicsQualityTier,
} from '../../../engine/three/Phase063WorldConfig';
import {
  createThreeRuntime,
  scheduleNextFrame,
} from '../../../engine/three/threeRuntime';
import { useCharacterStore } from '../../../stores/characterStore';
import { usePassportStore } from '../../../stores/passportStore';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import { createDefaultCharacterDraft } from '../../character/config/characterCatalog';
import { characterService } from '../../character/services/character.service';
import type { CharacterConfigModel } from '../../character/types/character.types';
import {
  DAU_COMPANION_IDENTITY,
  DAU_INTRO_SCRIPT,
  getDauContextualHint,
} from '../../companion/dauCompanionConfig';
import { libraryApi } from '../../library/libraryApi';
import {
  DEFAULT_LIBRARY_PROGRESS,
  type LibraryDialogueChoice,
  type LibraryDialogueNodeId,
  type LibraryProgressModel,
} from '../../library/LibrarySceneConfig';
import { LibraryDialogue } from '../../library/LibraryDialogue';
import { PassportReveal, passportService, PassportViewer } from '../../passport';
import { DEFAULT_SCHOOL_PROGRESS, type SchoolProgressModel } from '../config/schoolSceneConfig';
import { schoolService } from '../services/school.service';
import { FptHueWorldScene } from './FptHueWorldScene';

export interface FptHueWorld3DSceneProps {
  initialZone: 'courtyard' | 'library';
}

interface LandmarkCardInfo {
  title: string;
  subtitle: string;
  body: string;
  canOpenWorldMap?: boolean;
}

const LANDMARK_CARDS: Record<
  Exclude<CampusInteractiveTargetId, 'teacher' | 'librarian'>,
  LandmarkCardInfo
> = {
  piano_corner: {
    title: 'Sảnh chính 20/11 & Góc Âm nhạc FPT School Huế',
    subtitle: 'Không gian sinh hoạt mở ngập nắng',
    body: 'Từ sảnh lớn với tiểu cảnh hoa 20/11, bàn cờ vua khổng lồ và đàn piano, em có thể rẽ phải sang F-STAR CORNER hoặc đi thẳng vào hành lang 5 Giá trị để tới Thư viện.',
  },
  fstar_corner: {
    title: 'F-STAR CORNER · Góc Vinh Danh',
    subtitle: 'FPT Schools · Oxford Quality',
    body: 'Không gian vinh danh những ngôi sao học sinh tiêu biểu của FPT School Huế cùng chứng nhận chất lượng Oxford Quality và các giải thưởng sáng tạo.',
  },
  bookshelf_1: {
    title: 'Kệ sách số 1 · Lịch sử & Địa lí Việt Nam',
    subtitle: 'Thư viện FPT School Huế',
    body: 'Tập hợp tư liệu về lịch sử dựng nước, triều Nguyễn và hành trình địa lí Việt Nam — chuẩn bị kiến thức cho các chặng di sản sắp tới.',
  },
  bookshelf_2: {
    title: 'Kệ sách số 2 · Di sản Văn hóa Huế',
    subtitle: 'Thư viện FPT School Huế',
    body: 'Giới thiệu kiến trúc cố đô, Nhã nhạc cung đình và các giá trị văn hóa đặc sắc của mảnh đất Huế.',
  },
  reading_booth: {
    title: 'Góc đọc sách Nhà gỗ',
    subtitle: 'Khu vực đọc mở FPT School Huế',
    body: 'Ba khoang đọc sách mái nhà gỗ ấm áp bên cửa sổ đón nắng dịu — nơi học sinh đọc tư liệu và ghi chép hành trình sau mỗi trạm khám phá.',
  },
  discovery_map: {
    title: 'Bản đồ Khám phá Việt Nam',
    subtitle: 'Cổng mở đầu hành trình di sản',
    body: 'Sau khi nhận Hộ chiếu di sản từ cô thủ thư tại quầy INFORMATION, em có thể mở Bản đồ Việt Nam để khởi hành từ điểm đến Huế.',
    canOpenWorldMap: true,
  },
};

type TeacherStep = 0 | 1 | 2;

const TEACHER_DIALOGUE_STEPS: ReadonlyArray<{
  speaker: string;
  text: string;
  gesture: Rig3DAnimationState;
  primaryLabel: string;
}> = [
  {
    speaker: 'Cô giáo hướng dẫn',
    text: 'Chào mừng em đến với FPT School Huế! Hành trình Dấu Chân Di Sản của em chính thức bắt đầu từ ngôi trường này.',
    gesture: 'WAVE',
    primaryLabel: 'Dạ, em đã sẵn sàng!',
  },
  {
    speaker: 'Cô giáo hướng dẫn',
    text: 'Trước khi lên đường khám phá các địa điểm di sản trên Bản đồ Việt Nam, em cần đến Phòng Thư viện để gặp cô thủ thư và nhận cuốn Hộ chiếu di sản.',
    gesture: 'TALK',
    primaryLabel: 'Thư viện ở đâu ạ?',
  },
  {
    speaker: 'Cô giáo hướng dẫn',
    text: 'Em hãy đi thẳng lên bậc thềm ngũ sắc qua cửa kính chính, băng qua sảnh lớn 20/11 rồi đi dọc hành lang 5 Giá trị qua vách kính để vào Phòng Đọc GAMMA 1.01 nhé!',
    gesture: 'POINT',
    primaryLabel: 'Em đi vào thư viện ngay!',
  },
];

const ZONE_LABELS: Record<CampusZoneId, { name: string; sub: string }> = {
  courtyard: { name: 'Sân trước FPT School Huế', sub: 'Khuôn viên ngoài trời đón nắng sớm' },
  lobby: { name: 'Sảnh chính 20/11 & F-STAR', sub: 'Tầng 1 · Không gian sinh hoạt mở' },
  corridor: { name: 'Hành lang 5 Giá trị', sub: 'Vách kính nhìn xuyên vào Phòng Đọc' },
  library: { name: 'Thư viện · Phòng Đọc GAMMA 1.01', sub: 'Quầy INFORMATION & Khu đọc sách' },
};

const CINEMATIC_SEEN_STORAGE_KEY = 'dcds_school_3d_cinematic_seen_v1';

function mapConfigToRigAppearance(cfg: CharacterConfigModel): CharacterRig3DAppearance {
  return {
    gender: cfg.gender === CharacterGender.FEMALE ? 'FEMALE' : 'MALE',
    skinToneId: cfg.skinToneId,
    hairColorId: cfg.hairColorId,
    faceId: cfg.faceId,
    outfitId: cfg.outfitId,
    accessoryIds: cfg.accessoryIds,
    roleArchetype: 'STUDENT',
    heightScale: 1.0,
  };
}

/**
 * Phase 06.3 — Real 3D Environment Reconstruction for FPT School Huế (`/student/school` & `/student/library`).
 * Renders all 8 school & library spaces in one continuous bright, sunlit PBR Three.js 3D world
 * with 20 living articulated 3D NPCs, interactive 3rd-person orbit + panoramic camera modes,
 * 3 Graphics Quality tiers, and an optional toggle to the preserved 2.5D checkpoint scene.
 */
export function FptHueWorld3DScene({ initialZone }: FptHueWorld3DSceneProps) {
  const navigate = useNavigate();

  // Optional 1-click fallback to preserved Phase 06.2 2.5D scene (§03 Protection Lock)
  const [useLegacy25D, setUseLegacy25D] = useState(false);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<CampusWorld3D | null>(null);
  const rendererRef = useRef<ReturnType<typeof createThreeRuntime> | null>(null);

  const sessionDisplayName = useSessionStore((s) => s.displayName);
  const charState = useCharacterStore();
  const passportState = usePassportStore();
  const reducedMotion = useUIStore((s) => s.reducedMotion);

  const [hydrating, setHydrating] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [schoolProgress, setSchoolProgress] = useState<SchoolProgressModel>(DEFAULT_SCHOOL_PROGRESS);
  const [libraryProgress, setLibraryProgress] = useState<LibraryProgressModel>(
    DEFAULT_LIBRARY_PROGRESS,
  );

  const [zone, setZone] = useState<CampusZoneId>(initialZone);
  const [subZoneLabel, setSubZoneLabel] = useState<string>(ZONE_LABELS[initialZone].name);
  const [inFStarHallway, setInFStarHallway] = useState<boolean>(false);
  const [nearby, setNearby] = useState<NearbyInteraction | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraViewMode>(() => {
    try {
      return new URLSearchParams(window.location.search).get('camera') === 'panoramic'
        ? 'PANORAMIC'
        : 'FOLLOW';
    } catch {
      return 'FOLLOW';
    }
  });
  const [qualityTier, setQualityTier] = useState<GraphicsQualityTier>('HIGH');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // Cinematic 4-phase campus intro (skippable, plays once per session, honors ?autostart=1)
  const initialPlayCinematic = useMemo(() => {
    if (initialZone !== 'courtyard' || reducedMotion) return false;
    try {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('autostart') === '1' || qs.get('camera') === 'panoramic') return false;
      return window.sessionStorage.getItem(CINEMATIC_SEEN_STORAGE_KEY) !== '1';
    } catch {
      return false;
    }
  }, [initialZone, reducedMotion]);

  const [cinematicActive, setCinematicActive] = useState<boolean>(initialPlayCinematic);

  // Robot DẤU 4-Line Intro & On-Demand Helper
  const [dauIntroIndex, setDauIntroIndex] = useState<number | null>(null);
  const [dauHelpOpen, setDauHelpOpen] = useState(false);

  // Teacher & Librarian States
  const [teacherDialogueStep, setTeacherDialogueStep] = useState<TeacherStep | null>(null);
  const [librarianDialogueOpen, setLibrarianDialogueOpen] = useState(false);
  const [librarianNodeId, setLibrarianNodeId] = useState<LibraryDialogueNodeId>('welcome_01');
  const [issuingPassport, setIssuingPassport] = useState(false);
  const [passportHandoffActive, setPassportHandoffActive] = useState(false);

  // Passport Reveal & Book Viewer
  const [revealOpen, setRevealOpen] = useState(false);
  const [passportOverlayOpen, setPassportOverlayOpen] = useState(false);
  const [openPostPassportAfterOverlay, setOpenPostPassportAfterOverlay] = useState(false);

  // Landmark Card & Toast
  const [activeLandmarkCard, setActiveLandmarkCard] = useState<LandmarkCardInfo | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const flashToast = useCallback((msg: string, ms = 3600) => {
    setToastText(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
      toastTimerRef.current = null;
    }, ms);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Synchronized Character Profile from SQLite Store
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

  const rigAppearance = useMemo(() => mapConfigToRigAppearance(characterConfig), [characterConfig]);

  const hasPassport =
    passportState.passportStatus === PassportStatus.ISSUED || libraryProgress.passportReceived;

  // Hydrate persisted character, school, library & passport from SQLite
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [, sProg, lProg] = await Promise.all([
          charState.isInitialized
            ? Promise.resolve(null)
            : characterService.fetchMyCharacter().catch(() => null),
          schoolService.fetchProgress().catch(() => DEFAULT_SCHOOL_PROGRESS),
          libraryApi.getProgress().catch(() => DEFAULT_LIBRARY_PROGRESS),
          passportService.loadMyPassport().catch(() => null),
        ]);
        if (cancelled) return;
        setSchoolProgress(sProg);
        setLibraryProgress(lProg);

        if (initialZone === 'courtyard' && !sProg.schoolIntroStarted) {
          void schoolService
            .saveProgress({ schoolIntroStarted: true, lastVisitedRoute: ROUTES.STUDENT_SCHOOL })
            .then((saved) => {
              if (!cancelled) setSchoolProgress(saved);
            })
            .catch(() => {});
        }
        if (initialZone === 'library' && !lProg.libraryIntroStarted) {
          void libraryApi
            .saveProgress({ libraryIntroStarted: true, lastVisitedRoute: ROUTES.STUDENT_LIBRARY })
            .then((saved) => {
              if (!cancelled) setLibraryProgress(saved);
            })
            .catch(() => {});
        }
      } finally {
        if (!cancelled) setHydrating(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Interaction callbacks stored in refs so WebGL mount stays 100% isolated from React re-renders
  const handleOpenTeacher = useCallback(() => {
    setActiveLandmarkCard(null);
    setDauHelpOpen(false);
    const startStep: TeacherStep = schoolProgress.schoolIntroCompleted ? 2 : 0;
    setTeacherDialogueStep(startStep);
    worldRef.current?.setTeacherGesture(TEACHER_DIALOGUE_STEPS[startStep].gesture);
    worldRef.current?.setDialogueFocus('teacher');
    if (!schoolProgress.teacherMet) {
      void schoolService
        .saveProgress({
          schoolIntroStarted: true,
          teacherMet: true,
          lastVisitedRoute: ROUTES.STUDENT_SCHOOL,
        })
        .then((saved) => setSchoolProgress(saved))
        .catch(() => {});
    }
  }, [schoolProgress.schoolIntroCompleted, schoolProgress.teacherMet]);

  const handleOpenLibrarian = useCallback(() => {
    setActiveLandmarkCard(null);
    setDauHelpOpen(false);
    worldRef.current?.setLibrarianGesture('TALK');
    worldRef.current?.setDialogueFocus('librarian');

    if (hasPassport && libraryProgress.libraryIntroCompleted) {
      setLibrarianNodeId('returning_greeting');
      setLibrarianDialogueOpen(true);
      return;
    }
    if (hasPassport && !libraryProgress.libraryIntroCompleted) {
      setLibrarianNodeId('post_passport_04');
      setLibrarianDialogueOpen(true);
      return;
    }
    setLibrarianNodeId('welcome_01');
    setLibrarianDialogueOpen(true);
    if (!libraryProgress.librarianMet) {
      void libraryApi
        .saveProgress({
          libraryIntroStarted: true,
          librarianMet: true,
          lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
        })
        .then((saved) => setLibraryProgress(saved))
        .catch(() => {});
    }
  }, [hasPassport, libraryProgress.librarianMet, libraryProgress.libraryIntroCompleted]);

  const handleInteractTargetRef = useRef<(id: CampusInteractiveTargetId) => void>(() => {});
  handleInteractTargetRef.current = (targetId: CampusInteractiveTargetId) => {
    if (targetId === 'teacher') {
      handleOpenTeacher();
      return;
    }
    if (targetId === 'librarian') {
      handleOpenLibrarian();
      return;
    }
    if (targetId === 'discovery_map' && (hasPassport || libraryProgress.worldMapUnlocked)) {
      navigate(ROUTES.STUDENT_WORLD_MAP);
      return;
    }
    setActiveLandmarkCard(LANDMARK_CARDS[targetId]);
  };

  const handleZoneChangeRef = useRef<(next: CampusZoneId) => void>(() => {});
  handleZoneChangeRef.current = (next: CampusZoneId) => {
    setZone(next);
    if (next === 'library') {
      if (window.location.pathname !== ROUTES.STUDENT_LIBRARY) {
        window.history.replaceState(null, '', ROUTES.STUDENT_LIBRARY);
      }
      void libraryApi
        .saveProgress({
          libraryIntroStarted: true,
          lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
        })
        .then((saved) => setLibraryProgress(saved))
        .catch(() => {});
    } else if (next === 'courtyard') {
      if (window.location.pathname !== ROUTES.STUDENT_SCHOOL) {
        window.history.replaceState(null, '', ROUTES.STUDENT_SCHOOL);
      }
    }
  };

  const handleCinematicCompleteRef = useRef<() => void>(() => {});
  handleCinematicCompleteRef.current = () => {
    setCinematicActive(false);
    try {
      window.sessionStorage.setItem(CINEMATIC_SEEN_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setDauIntroIndex(0);
    worldRef.current?.setRobotMood('GREET');
  };

  const handlePassportHandoffCompleteRef = useRef<() => void>(() => {});
  handlePassportHandoffCompleteRef.current = () => {
    setPassportHandoffActive(false);
    worldRef.current?.setDialogueFocus(null);
    setRevealOpen(true);
  };

  const handleClickRobotRef = useRef<() => void>(() => {});
  handleClickRobotRef.current = () => {
    if (cinematicActive || dauIntroIndex !== null) return;
    setDauHelpOpen((prev) => !prev);
  };

  // Mount Three.js Runtime & Real 3D CampusWorld3D ONCE into isolated canvas container
  useEffect(() => {
    if (useLegacy25D) return;
    const container = canvasContainerRef.current;
    if (!container) return;

    let runtime: ReturnType<typeof createThreeRuntime> | null = null;
    try {
      runtime = createThreeRuntime(container, {
        background: 0xcbe8fc,
        exposure: 0.96,
        shadows: true,
        antialias: true,
      });
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'Trình duyệt không khởi tạo được WebGL 3D.',
      );
      return;
    }

    rendererRef.current = runtime;

    const width = Math.max(container.clientWidth || 1280, 1);
    const height = Math.max(container.clientHeight || 720, 1);

    const world = new CampusWorld3D(runtime.scene, width / height, rigAppearance, {
      initialZone,
      playCinematic: initialPlayCinematic,
      reducedMotion,
      passportAlreadyIssued: hasPassport,
      isSoftwareGl: runtime.isSoftwareGl,
      qualityTier,
      initialCameraMode: cameraMode,
      callbacks: {
        onZoneChange: (next) => handleZoneChangeRef.current(next),
        onSubZoneLabelChange: (label, inFStar) => {
          setSubZoneLabel(label);
          setInFStarHallway(inFStar);
        },
        onNearbyInteractionChange: (next) => setNearby(next),
        onCinematicComplete: () => handleCinematicCompleteRef.current(),
        onInteractTarget: (targetId) => handleInteractTargetRef.current(targetId),
        onClickRobot: () => handleClickRobotRef.current(),
        onPassportHandoffComplete: () => handlePassportHandoffCompleteRef.current(),
      },
    });
    worldRef.current = world;

    // Pre-compile shaders only on hardware GPU (skip on software WebGL per threejs skill)
    if (!runtime.isSoftwareGl) {
      runtime.renderer.compile(runtime.scene, world.camera);
    }

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !runtime) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 1);
      const h = Math.max(Math.floor(entry.contentRect.height), 1);
      world.camera.aspect = w / h;
      world.camera.updateProjectionMatrix();
      runtime.renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    // Render loop with WebGL2 fence sync pacing on software WebGL
    let stopped = false;
    let cancelScheduled: (() => void) | null = null;
    let lastTime = performance.now();

    const renderTick = () => {
      if (stopped || !runtime) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      world.update(dt);
      runtime.renderer.render(runtime.scene, world.camera);

      if (!stopped) {
        cancelScheduled = scheduleNextFrame(runtime, renderTick, 64);
      }
    };

    // Immediate first frame draw
    world.update(0.016);
    runtime.renderer.render(runtime.scene, world.camera);
    cancelScheduled = scheduleNextFrame(runtime, renderTick, 64);

    return () => {
      stopped = true;
      cancelScheduled?.();
      resizeObserver.disconnect();
      world.dispose();
      runtime?.dispose();
      worldRef.current = null;
      rendererRef.current = null;
    };
    // Intentionally mounted once per 3D/2.5D mode toggle so UI state updates never rebuild WebGL
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useLegacy25D]);

  // Sync live player appearance changes into 3D rig
  useEffect(() => {
    worldRef.current?.updatePlayerAppearance(rigAppearance);
  }, [rigAppearance]);

  // Sync passport visual on librarian desk & discovery map ring
  useEffect(() => {
    worldRef.current?.setPassportIssuedVisual(hasPassport);
  }, [hasPassport]);

  // Sync reducedMotion
  useEffect(() => {
    worldRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  // Sync camera mode
  const handleSelectCameraMode = useCallback((mode: CameraViewMode, snapImmediate = false) => {
    setCameraMode(mode);
    worldRef.current?.setCameraMode(mode, snapImmediate);
    if (snapImmediate && rendererRef.current && worldRef.current) {
      rendererRef.current.renderer.render(rendererRef.current.scene, worldRef.current.camera);
    }
  }, []);

  // Sync graphics quality tier (pixel ratio, sunbeams, active NPC count)
  const handleSelectQualityTier = useCallback((tier: GraphicsQualityTier) => {
    setQualityTier(tier);
    worldRef.current?.applyQualityTier(tier);
    const runtime = rendererRef.current;
    if (runtime) {
      const profile = GRAPHICS_QUALITY_PROFILES[tier];
      const nextRatio = runtime.isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio);
      runtime.renderer.setPixelRatio(nextRatio);
      runtime.renderer.shadowMap.enabled = profile.shadowMapSize >= 1024 && !runtime.isSoftwareGl;
    }
  }, []);

  // Modal lock state
  const isUiModalOpen =
    cinematicActive ||
    dauIntroIndex !== null ||
    dauHelpOpen ||
    teacherDialogueStep !== null ||
    librarianDialogueOpen ||
    passportHandoffActive ||
    revealOpen ||
    passportOverlayOpen ||
    activeLandmarkCard !== null;

  useEffect(() => {
    worldRef.current?.setMovementLocked(isUiModalOpen);
  }, [isUiModalOpen]);

  // Sync Robot DẤU mood during intro dialogue
  useEffect(() => {
    if (dauIntroIndex !== null) {
      const line = DAU_INTRO_SCRIPT[dauIntroIndex];
      if (line) worldRef.current?.setRobotMood(line.mood);
    } else if (!passportHandoffActive) {
      worldRef.current?.setRobotMood('IDLE_HOVER');
    }
  }, [dauIntroIndex, passportHandoffActive]);

  // Inspection & QA Bridge (Phase 06.3)
  useEffect(() => {
    const bridge = {
      getSnapshot: (): (CampusWorldSnapshot & { renderTech: string }) | null => {
        const snap = worldRef.current?.getSnapshot();
        if (!snap) return null;
        return {
          ...snap,
          renderTech: 'THREE_REAL_3D_PBR_PHASE_06_4',
        };
      },
      skipCinematic: () => worldRef.current?.skipCinematic(),
      setCameraMode: (mode: CameraViewMode, snap = false) => handleSelectCameraMode(mode, snap),
      setQualityTier: (tier: GraphicsQualityTier) => handleSelectQualityTier(tier),
      orbitCameraBy: (yawRad: number, pitchDeg: number) =>
        worldRef.current?.orbitCameraBy(yawRad, pitchDeg),
      resetCameraOrbit: () => worldRef.current?.resetCameraOrbit(),
      teleportToZone: (targetZone: CampusZoneId) => {
        worldRef.current?.teleportToZone(targetZone);
        setZone(targetZone);
        if (rendererRef.current && worldRef.current) {
          rendererRef.current.renderer.render(rendererRef.current.scene, worldRef.current.camera);
        }
      },
      teleportToFStarHallway: () => {
        worldRef.current?.teleportToFStarHallway();
        if (rendererRef.current && worldRef.current) {
          rendererRef.current.renderer.render(rendererRef.current.scene, worldRef.current.camera);
        }
      },
      walkToLandmark: (targetId: CampusInteractiveTargetId) =>
        worldRef.current?.walkToLandmark(targetId),
      interactTarget: (targetId: CampusInteractiveTargetId) =>
        handleInteractTargetRef.current(targetId),
    };
    (window as unknown as Record<string, unknown>).__FPT_HUE_WORLD__ = bridge;
    return () => {
      delete (window as unknown as Record<string, unknown>).__FPT_HUE_WORLD__;
    };
  }, [handleSelectCameraMode, handleSelectQualityTier]);

  // Keyboard Listeners (WASD, Arrows, E interact, H DẤU helper, V Panoramic toggle, Escape)
  useEffect(() => {
    if (useLegacy25D) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Escape') {
        if (cinematicActive) {
          worldRef.current?.skipCinematic();
          return;
        }
        setDauHelpOpen(false);
        setActiveLandmarkCard(null);
        setTeacherDialogueStep(null);
        setLibrarianDialogueOpen(false);
        worldRef.current?.setTeacherGesture(null);
        worldRef.current?.setLibrarianGesture(null);
        worldRef.current?.setDialogueFocus(null);
        return;
      }

      if (e.code === 'KeyV' && !isUiModalOpen) {
        e.preventDefault();
        handleSelectCameraMode(cameraMode === 'PANORAMIC' ? 'FOLLOW' : 'PANORAMIC');
        return;
      }

      if (e.code === 'KeyH' && !cinematicActive && dauIntroIndex === null) {
        e.preventDefault();
        setDauHelpOpen((prev) => !prev);
        return;
      }

      if (e.code === 'KeyE' && !isUiModalOpen && nearby) {
        e.preventDefault();
        handleInteractTargetRef.current(nearby.id);
        return;
      }

      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'ShiftLeft',
          'ShiftRight',
        ].includes(e.code)
      ) {
        worldRef.current?.setKeyState(e.code, true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      worldRef.current?.setKeyState(e.code, false);
    };

    const onBlur = () => {
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'ShiftLeft',
        'ShiftRight',
      ].forEach((code) => worldRef.current?.setKeyState(code, false));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    cameraMode,
    cinematicActive,
    dauIntroIndex,
    handleSelectCameraMode,
    isUiModalOpen,
    nearby,
    useLegacy25D,
  ]);

  // Pointer Drag-to-Orbit vs Click-to-Walk/Interact + Mouse Wheel Zoom
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    movedPx: number;
  }>({ active: false, startX: 0, startY: 0, lastX: 0, lastY: 0, movedPx: 0 });

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isUiModalOpen) return;
    if ((e.target as HTMLElement).closest('button, [role="dialog"]')) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      movedPx: 0,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || isUiModalOpen) return;
    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.movedPx += Math.hypot(dx, dy);
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    if (drag.movedPx > 6) {
      worldRef.current?.orbitCameraBy(-dx * 0.0055, dy * 0.14);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const wasClick = drag.active && drag.movedPx <= 6;
    drag.active = false;
    if (!wasClick || isUiModalOpen || !canvasContainerRef.current) return;
    if ((e.target as HTMLElement).closest('button, [role="dialog"]')) return;
    const rect = canvasContainerRef.current.getBoundingClientRect();
    worldRef.current?.handleCanvasClick(e.clientX, e.clientY, rect);
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (isUiModalOpen) return;
    worldRef.current?.zoomCameraBy(e.deltaY > 0 ? 0.08 : -0.08);
  };

  // Teacher Dialogue Progression
  const handleAdvanceTeacherDialogue = async () => {
    if (teacherDialogueStep === null) return;
    if (teacherDialogueStep < 2) {
      const nextStep = (teacherDialogueStep + 1) as TeacherStep;
      setTeacherDialogueStep(nextStep);
      worldRef.current?.setTeacherGesture(TEACHER_DIALOGUE_STEPS[nextStep].gesture);
      return;
    }

    setTeacherDialogueStep(null);
    worldRef.current?.setDialogueFocus(null);
    worldRef.current?.setTeacherGesture('POINT');
    window.setTimeout(() => worldRef.current?.setTeacherGesture(null), 2600);

    try {
      const saved = await schoolService.saveProgress({
        schoolIntroStarted: true,
        teacherMet: true,
        dialogueCompleted: true,
        schoolIntroCompleted: true,
        libraryUnlocked: true,
        missionStatus: 'COMPLETED',
        lastVisitedRoute: ROUTES.STUDENT_SCHOOL,
      });
      setSchoolProgress(saved);
    } catch {
      setSchoolProgress((prev) => ({
        ...prev,
        teacherMet: true,
        dialogueCompleted: true,
        schoolIntroCompleted: true,
        libraryUnlocked: true,
        missionStatus: 'COMPLETED',
      }));
    }
    flashToast('Hãy tiến lên bậc thềm ngũ sắc đi qua cửa kính tự động để vào Sảnh trường & Thư viện!');
  };

  // Librarian Dialogue Choices (SQLite Idempotent Passport Issuance + Physical 3D Handoff)
  const handleLibrarianChoice = async (choice: LibraryDialogueChoice) => {
    if (choice.nextNodeId) {
      if (choice.nextNodeId === 'assign_passport_03') {
        void libraryApi
          .saveProgress({
            librarianMet: true,
            dialogueCompleted: true,
            lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
          })
          .then((saved) => setLibraryProgress(saved))
          .catch(() => {});
      }
      setLibrarianNodeId(choice.nextNodeId);
      return;
    }

    switch (choice.action) {
      case 'ISSUE_PASSPORT': {
        if (issuingPassport) return;
        setIssuingPassport(true);
        try {
          const bundle = await passportService.issuePrimaryPassport();
          const saved = await libraryApi
            .saveProgress({
              libraryIntroStarted: true,
              librarianMet: true,
              dialogueCompleted: true,
              rulesReviewed: true,
              lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
            })
            .catch(() => null);
          if (saved) {
            setLibraryProgress(saved);
          } else {
            setLibraryProgress((prev) => ({
              ...prev,
              librarianMet: true,
              dialogueCompleted: true,
              passportReceived: true,
              rulesReviewed: true,
              missionStatus: 'PASSPORT_ISSUED',
            }));
          }

          setLibrarianDialogueOpen(false);
          if (bundle.alreadyIssued && libraryProgress.libraryIntroCompleted) {
            worldRef.current?.setLibrarianGesture(null);
            worldRef.current?.setDialogueFocus(null);
            setPassportOverlayOpen(true);
            flashToast('Em đã sở hữu Hộ chiếu Di sản này rồi!');
          } else if (reducedMotion) {
            worldRef.current?.setLibrarianGesture(null);
            worldRef.current?.setDialogueFocus(null);
            worldRef.current?.setPassportIssuedVisual(true);
            setRevealOpen(true);
          } else {
            // Physical 3D hand-to-hand passport transfer animation!
            setPassportHandoffActive(true);
            worldRef.current?.playPassportHandoff();
          }
        } catch (err) {
          flashToast(
            err instanceof Error ? err.message : 'Chưa thể cấp Hộ chiếu Di sản. Vui lòng thử lại.',
          );
        } finally {
          setIssuingPassport(false);
        }
        break;
      }

      case 'CONTINUE_WORLD_MAP': {
        const saved = await libraryApi
          .saveProgress({
            libraryIntroStarted: true,
            librarianMet: true,
            dialogueCompleted: true,
            rulesReviewed: true,
            libraryIntroCompleted: true,
            worldMapUnlocked: true,
            lastVisitedRoute: ROUTES.STUDENT_WORLD_MAP,
          })
          .catch(() => null);
        if (saved) setLibraryProgress(saved);
        passportState.setWorldMapUnlocked(true);
        setLibrarianDialogueOpen(false);
        worldRef.current?.setLibrarianGesture(null);
        worldRef.current?.setDialogueFocus(null);
        navigate(`${ROUTES.STUDENT_WORLD_MAP}?from=passport`);
        break;
      }

      case 'OPEN_PASSPORT': {
        setLibrarianDialogueOpen(false);
        worldRef.current?.setLibrarianGesture(null);
        worldRef.current?.setDialogueFocus(null);
        setPassportOverlayOpen(true);
        passportState.clearJustReceivedHighlight();
        break;
      }

      case 'REPLAY_GUIDE': {
        setLibrarianNodeId('passport_intro_02');
        break;
      }

      default: {
        setLibrarianDialogueOpen(false);
        worldRef.current?.setLibrarianGesture(null);
        worldRef.current?.setDialogueFocus(null);
      }
    }
  };

  const handleRevealViewPassport = () => {
    setRevealOpen(false);
    setOpenPostPassportAfterOverlay(!libraryProgress.worldMapUnlocked);
    setPassportOverlayOpen(true);
    passportState.clearJustReceivedHighlight();
  };

  const handleRevealContinueJourney = async () => {
    setRevealOpen(false);
    const saved = await libraryApi
      .saveProgress({
        rulesReviewed: true,
        libraryIntroCompleted: true,
        worldMapUnlocked: true,
        lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
      })
      .catch(() => null);
    if (saved) setLibraryProgress(saved);
    passportState.setWorldMapUnlocked(true);
    setLibrarianNodeId('post_passport_04');
    setLibrarianDialogueOpen(true);
    worldRef.current?.setDialogueFocus('librarian');
  };

  const handleClosePassportOverlay = async () => {
    setPassportOverlayOpen(false);
    if (openPostPassportAfterOverlay) {
      setOpenPostPassportAfterOverlay(false);
      const saved = await libraryApi
        .saveProgress({
          rulesReviewed: true,
          libraryIntroCompleted: true,
          worldMapUnlocked: true,
          lastVisitedRoute: ROUTES.STUDENT_LIBRARY,
        })
        .catch(() => null);
      if (saved) setLibraryProgress(saved);
      passportState.setWorldMapUnlocked(true);
      setLibrarianNodeId('post_passport_04');
      setLibrarianDialogueOpen(true);
      worldRef.current?.setDialogueFocus('librarian');
    }
  };

  const dauHint = useMemo(
    () =>
      getDauContextualHint({
        zone,
        teacherMet: schoolProgress.teacherMet,
        schoolIntroCompleted: schoolProgress.schoolIntroCompleted,
        librarianMet: libraryProgress.librarianMet,
        passportReceived: hasPassport,
        worldMapUnlocked: libraryProgress.worldMapUnlocked,
      }),
    [
      hasPassport,
      libraryProgress.librarianMet,
      libraryProgress.worldMapUnlocked,
      schoolProgress.schoolIntroCompleted,
      schoolProgress.teacherMet,
      zone,
    ],
  );

  // If user chose the preserved 2.5D mode, render it with a small floating return-to-3D button
  if (useLegacy25D) {
    return (
      <div className="relative h-full w-full">
        <FptHueWorldScene initialZone={initialZone} />
        <button
          type="button"
          onClick={() => setUseLegacy25D(false)}
          className="fixed top-4 right-4 z-50 inline-flex items-center gap-1.5 rounded-xl border border-[#d6b36b] bg-[#284e40] px-3 py-1.5 text-xs font-bold text-[#f8f1dd] shadow-lg hover:bg-[#346553] cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5 text-[#f0cb75]" aria-hidden="true" />
          <span>Quay lại không gian 3D</span>
        </button>
      </div>
    );
  }

  const activeTeacherLine =
    teacherDialogueStep !== null ? TEACHER_DIALOGUE_STEPS[teacherDialogueStep] : null;
  const activeDauIntroLine = dauIntroIndex !== null ? DAU_INTRO_SCRIPT[dauIntroIndex] : null;
  const zoneInfo = ZONE_LABELS[zone];

  const holdMoveKey = (code: string, pressed: boolean) => {
    worldRef.current?.setKeyState(code, pressed);
  };

  return (
    <div
      className="relative h-screen w-full overflow-hidden bg-[#dcf0fd] select-none"
      data-testid="fpt-hue-3d-world"
    >
      {/* ==================== ISOLATED FULL-BLEED THREE.JS 3D CANVAS ==================== */}
      <div
        ref={canvasContainerRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerLeave={() => {
          dragStateRef.current.active = false;
        }}
        onWheel={handleCanvasWheel}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Không gian 3D FPT School Huế — kéo chuột để xoay góc nhìn, cuộn để thu phóng, bấm mặt sàn để di chuyển"
      />

      {/* ==================== WEBGL FALLBACK NOTICE (IF DEVICE LACKS WEBGL) ==================== */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#f6f1e6] p-6 text-[#241a0d]">
          <div className="max-w-md rounded-2xl border-2 border-[#e5a237] bg-white p-6 shadow-xl">
            <h2
              className="text-lg font-bold text-[#284e40]"
              style={{ fontFamily: "'Lora', Georgia, serif" }}
            >
              Không khởi tạo được đồ họa WebGL 3D
            </h2>
            <p className="mt-2 text-sm text-[#4a3922]">{webglError}</p>
            <button
              type="button"
              onClick={() => setUseLegacy25D(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#284e40] px-4 py-2 text-xs font-bold text-[#f8f1dd] cursor-pointer"
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>Chuyển sang chế độ 2.5D nhẹ</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== COMPACT TOP-LEFT ZONE & OBJECTIVE BADGE (NO BLUR) ==================== */}
      {!cinematicActive && (
        <div
          className="pointer-events-auto fixed top-3.5 left-3.5 z-20 max-w-xs rounded-2xl border border-[#e2d2b0] bg-[#fbf7ee]/95 px-3.5 py-2.5 text-[#241a0d] shadow-md"
          data-testid="world-3d-zone-hud"
        >
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#d97706]" aria-hidden="true" />
            <span className="truncate text-xs font-extrabold tracking-tight text-[#1f3d32]">
              {subZoneLabel || zoneInfo.name}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#665134]">
            {inFStarHallway
              ? 'Đi vòng qua cửa kính chính để vào lại Thư viện GAMMA 1.01'
              : dauHint.nextStepLabel}
          </p>
        </div>
      )}

      {/* ==================== CINEMATIC INTRO OVERLAY (SKIPPABLE) ==================== */}
      {cinematicActive && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex flex-col items-center gap-3 px-4"
          data-testid="school-3d-cinematic-overlay"
        >
          <div className="max-w-xl rounded-2xl border border-[#e3cfa1] bg-[#fbf7ee]/95 px-5 py-3 text-center text-[#241a0d] shadow-lg">
            <p className="text-[11px] font-extrabold tracking-wider text-[#b45309] uppercase">
              FPT School Huế · Không gian 3D
            </p>
            <p
              className="mt-0.5 text-sm font-bold text-[#1f3d32]"
              style={{ fontFamily: "'Lora', Georgia, serif" }}
            >
              Toàn cảnh khuôn viên trường trong ánh nắng sớm cố đô — Hành trình Dấu Chân Di Sản bắt đầu
            </p>
          </div>
          <button
            type="button"
            data-testid="skip-cinematic-btn"
            onClick={() => worldRef.current?.skipCinematic()}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-[#d4b06a] bg-[#284e40] px-4 py-2 text-xs font-bold text-[#f8f1dd] shadow-md hover:bg-[#346553] cursor-pointer"
          >
            <FastForward className="h-3.5 w-3.5 text-[#f0cb75]" aria-hidden="true" />
            <span>Bỏ qua giới thiệu</span>
          </button>
        </div>
      )}

      {/* ==================== PROXIMITY INTERACTION PROMPT (ABOVE BOTTOM DOCK) ==================== */}
      {!isUiModalOpen && nearby && (
        <div
          className="fixed right-4 bottom-20 left-4 z-20 flex justify-center pointer-events-none"
          data-testid="proximity-interact-bar"
        >
          <button
            type="button"
            data-testid="proximity-interact-btn"
            onClick={() => handleInteractTargetRef.current(nearby.id)}
            className="pointer-events-auto inline-flex items-center gap-2.5 rounded-2xl border-2 border-[#e5a237] bg-[#fbf7ee] px-4 py-2 text-xs font-extrabold text-[#1f3d32] shadow-lg transition hover:bg-[#fffaf0] cursor-pointer"
          >
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-lg bg-[#284e40] px-1.5 text-[11px] font-black text-[#f0cb75]">
              E
            </span>
            <span>{nearby.label}</span>
            <span className="text-[#925814]">· {nearby.actionPrompt}</span>
          </button>
        </div>
      )}

      {/* ==================== TOAST FEEDBACK ==================== */}
      {toastText && (
        <div className="pointer-events-none fixed top-16 right-4 left-4 z-30 flex justify-center">
          <div className="max-w-lg rounded-xl border border-[#e2c278] bg-[#284e40] px-4 py-2 text-center text-xs font-semibold text-[#f8f1dd] shadow-lg">
            {toastText}
          </div>
        </div>
      )}

      {/* ==================== UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK (ZERO BLUR, ZERO CLUTTER) ==================== */}
      {!cinematicActive && !hydrating && (
        <div className="fixed right-3 bottom-3 left-3 z-20 flex flex-col items-center pointer-events-none">
          <div className="pointer-events-auto flex flex-col items-center">
            <button
              type="button"
              data-testid="toggle-control-dock-btn"
              onClick={() => setDockCollapsed((prev) => !prev)}
              className="mb-1 inline-flex items-center gap-1 rounded-full border border-[#dfd0ad] bg-[#fbf7ee]/95 px-3 py-1 text-[11px] font-bold text-[#4e3b1f] shadow-sm hover:bg-white cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mở điều khiển 3D</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ẩn thanh điều khiển</span>
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div
                className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#dfd0ad] bg-[#fbf7ee]/95 px-2.5 py-2 text-[#241a0d] shadow-lg"
                data-testid="world-3d-control-dock"
              >
                {/* Camera Mode Switcher: Follow vs Panoramic ("Toàn cảnh") */}
                <div className="flex items-center rounded-xl border border-[#e6d8b9] bg-[#f2ead8] p-0.5">
                  <button
                    type="button"
                    data-testid="camera-mode-follow-btn"
                    onClick={() => handleSelectCameraMode('FOLLOW')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      cameraMode === 'FOLLOW'
                        ? 'bg-[#284e40] text-[#f8f1dd]'
                        : 'text-[#523f23] hover:bg-[#e8dcc2]'
                    }`}
                  >
                    <Camera className="h-3 w-3" aria-hidden="true" />
                    <span>Theo chân</span>
                  </button>
                  <button
                    type="button"
                    data-testid="camera-mode-panoramic-btn"
                    onClick={() => handleSelectCameraMode('PANORAMIC')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      cameraMode === 'PANORAMIC'
                        ? 'bg-[#d97706] text-white'
                        : 'text-[#523f23] hover:bg-[#e8dcc2]'
                    }`}
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    <span>Toàn cảnh</span>
                  </button>
                </div>

                {/* Reset Orbit Angle */}
                <button
                  type="button"
                  title="Đặt lại góc nhìn"
                  onClick={() => worldRef.current?.resetCameraOrbit()}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#e2d2b0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#4e3b1f] hover:bg-[#f5ecd9] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Đặt lại góc</span>
                </button>

                {/* Graphics Quality Selector: HIGH / MEDIUM / LOW */}
                <div
                  className="flex items-center rounded-xl border border-[#e6d8b9] bg-[#f2ead8] p-0.5"
                  aria-label="Chất lượng đồ họa 3D"
                >
                  <Sliders className="mx-1.5 h-3 w-3 text-[#7a5a2b]" aria-hidden="true" />
                  {(['HIGH', 'MEDIUM', 'LOW'] as GraphicsQualityTier[]).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      data-testid={`quality-tier-${tier.toLowerCase()}-btn`}
                      onClick={() => handleSelectQualityTier(tier)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                        qualityTier === tier
                          ? 'bg-[#1f3d32] text-[#f8f1dd]'
                          : 'text-[#523f23] hover:bg-[#e8dcc2]'
                      }`}
                    >
                      {tier === 'HIGH' ? 'Cao' : tier === 'MEDIUM' ? 'TB' : 'Nhẹ'}
                    </button>
                  ))}
                </div>

                {/* Phase 06.4 Library & Exterior F-STAR Hallway Quick-Walk Destinations */}
                {(zone === 'library' || zone === 'corridor') && (
                  <div
                    className="flex items-center rounded-xl border border-[#e6d8b9] bg-[#f2ead8] p-0.5"
                    aria-label="Đi nhanh trong khu Thư viện & Hành lang F-STAR"
                  >
                    <button
                      type="button"
                      data-testid="quick-walk-librarian-btn"
                      onClick={() => worldRef.current?.walkToLandmark('librarian')}
                      className="rounded-lg px-2 py-1 text-[11px] font-bold text-[#1f3d32] hover:bg-[#e8dcc2] cursor-pointer"
                    >
                      Quầy Thủ thư
                    </button>
                    <button
                      type="button"
                      data-testid="quick-walk-bookshelf-btn"
                      onClick={() => worldRef.current?.walkToLandmark('bookshelf_2')}
                      className="rounded-lg px-2 py-1 text-[11px] font-bold text-[#523f23] hover:bg-[#e8dcc2] cursor-pointer"
                    >
                      Kệ sách
                    </button>
                    <button
                      type="button"
                      data-testid="quick-walk-fstar-btn"
                      onClick={() => worldRef.current?.walkToLandmark('fstar_corner')}
                      className="rounded-lg px-2 py-1 text-[11px] font-bold text-[#b45309] hover:bg-[#e8dcc2] cursor-pointer"
                    >
                      F-STAR Corner
                    </button>
                  </div>
                )}

                {/* Robot DẤU Helper */}
                <button
                  type="button"
                  data-testid="open-dau-helper-btn"
                  onClick={() => setDauHelpOpen(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#d6b36b] bg-[#fef6e4] px-2.5 py-1 text-[11px] font-extrabold text-[#7a3e07] hover:bg-[#fdecc7] cursor-pointer"
                >
                  <Sparkles className="h-3 w-3 text-[#d97706]" aria-hidden="true" />
                  <span>DẤU (H)</span>
                </button>

                {/* Heritage Passport (when issued) */}
                {hasPassport && (
                  <button
                    type="button"
                    data-testid="dock-open-passport-btn"
                    onClick={() => {
                      setPassportOverlayOpen(true);
                      passportState.clearJustReceivedHighlight();
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#7a1c1c] px-2.5 py-1 text-[11px] font-bold text-[#f8f1dd] hover:bg-[#912222] cursor-pointer"
                  >
                    <BookOpen className="h-3 w-3 text-[#f0cb75]" aria-hidden="true" />
                    <span>Hộ chiếu</span>
                  </button>
                )}

                {/* Wardrobe */}
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.STUDENT_CHARACTER)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#e2d2b0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#4e3b1f] hover:bg-[#f5ecd9] cursor-pointer"
                >
                  <Shirt className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden md:inline">Tủ đồ</span>
                </button>

                {/* Replay Cinematic (Courtyard) */}
                {zone === 'courtyard' && !reducedMotion && (
                  <button
                    type="button"
                    onClick={() => {
                      setCinematicActive(true);
                      worldRef.current?.replayCinematic();
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#e2d2b0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#4e3b1f] hover:bg-[#f5ecd9] cursor-pointer"
                  >
                    <Film className="h-3 w-3" aria-hidden="true" />
                    <span className="hidden md:inline">Intro</span>
                  </button>
                )}

                {/* Optional preserved 2.5D view toggle */}
                <button
                  type="button"
                  title="Chuyển sang phiên bản 2.5D đã lưu"
                  onClick={() => setUseLegacy25D(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#e2d2b0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#5d4728] hover:bg-[#f5ecd9] cursor-pointer"
                >
                  <Layers className="h-3 w-3" aria-hidden="true" />
                  <span>2.5D</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== COMPACT MOBILE TOUCH D-PAD (SMALL SCREENS ONLY) ==================== */}
      {!isUiModalOpen && (
        <div className="fixed right-3 bottom-20 z-20 grid grid-cols-3 gap-1 sm:hidden">
          <div />
          <button
            type="button"
            aria-label="Đi tới"
            onPointerDown={() => holdMoveKey('KeyW', true)}
            onPointerUp={() => holdMoveKey('KeyW', false)}
            onPointerLeave={() => holdMoveKey('KeyW', false)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd0ad] bg-[#fbf7ee]/95 text-[#284e40] shadow"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Đi trái"
            onPointerDown={() => holdMoveKey('KeyA', true)}
            onPointerUp={() => holdMoveKey('KeyA', false)}
            onPointerLeave={() => holdMoveKey('KeyA', false)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd0ad] bg-[#fbf7ee]/95 text-[#284e40] shadow"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Đi lùi"
            onPointerDown={() => holdMoveKey('KeyS', true)}
            onPointerUp={() => holdMoveKey('KeyS', false)}
            onPointerLeave={() => holdMoveKey('KeyS', false)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd0ad] bg-[#fbf7ee]/95 text-[#284e40] shadow"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Đi phải"
            onPointerDown={() => holdMoveKey('KeyD', true)}
            onPointerUp={() => holdMoveKey('KeyD', false)}
            onPointerLeave={() => holdMoveKey('KeyD', false)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd0ad] bg-[#fbf7ee]/95 text-[#284e40] shadow"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ==================== ROBOT DẤU 4-LINE INTRO DIALOGUE ==================== */}
      {activeDauIntroLine && (
        <div
          role="dialog"
          aria-label="Lời chào của người bạn đồng hành DẤU"
          data-testid="dau-intro-dialogue"
          className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-2xl rounded-2xl border-2 border-[#e5a237] bg-[#fbf7ee] p-4 text-[#241a0d] shadow-2xl sm:p-5"
        >
          <div className="flex items-start gap-3.5">
            <img
              src={dauRobotArt}
              alt="Người bạn đồng hành DẤU"
              className="h-14 w-14 shrink-0 rounded-2xl border border-[#e2c278] object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-[#284e40]">
                  {DAU_COMPANION_IDENTITY.name} · {DAU_COMPANION_IDENTITY.title}
                </p>
                <span className="rounded-lg bg-[#ecdfc2] px-2 py-0.5 text-[11px] font-bold text-[#6c5229]">
                  {(dauIntroIndex ?? 0) + 1}/{DAU_INTRO_SCRIPT.length}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed font-medium text-[#2c2011]">
                {activeDauIntroLine.text}
              </p>
              <div className="mt-3.5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDauIntroIndex(null)}
                  className="rounded-xl border border-[#dfd0b1] bg-white px-3 py-1.5 text-xs font-bold text-[#5d4728] hover:bg-[#f2e7cc] cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  data-testid="dau-intro-next-btn"
                  onClick={() => {
                    if (dauIntroIndex !== null && dauIntroIndex + 1 < DAU_INTRO_SCRIPT.length) {
                      setDauIntroIndex(dauIntroIndex + 1);
                    } else {
                      setDauIntroIndex(null);
                    }
                  }}
                  className="rounded-xl bg-[#284e40] px-4 py-2 text-xs font-bold text-[#f8f1dd] hover:bg-[#346553] cursor-pointer"
                >
                  {dauIntroIndex !== null && dauIntroIndex + 1 < DAU_INTRO_SCRIPT.length
                    ? 'Tiếp tục'
                    : 'Bắt đầu khám phá'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ROBOT DẤU ON-DEMAND HELPER MODAL ==================== */}
      {dauHelpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn từ người bạn đồng hành DẤU"
          data-testid="dau-helper-modal"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d1c16]/45 p-4"
          onClick={() => setDauHelpOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border-2 border-[#e5a237] bg-[#fbf7ee] p-5 text-[#241a0d] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={dauRobotArt}
                  alt="Robot DẤU"
                  className="h-12 w-12 rounded-xl border border-[#e2c278] object-cover"
                />
                <div>
                  <p className="text-[11px] font-extrabold tracking-wider text-[#b45309] uppercase">
                    {DAU_COMPANION_IDENTITY.name} · Trợ lý hành trình
                  </p>
                  <h2
                    className="text-base font-bold text-[#1f3d32]"
                    style={{ fontFamily: "'Lora', Georgia, serif" }}
                  >
                    {dauHint.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                aria-label="Đóng hướng dẫn DẤU"
                onClick={() => setDauHelpOpen(false)}
                className="rounded-lg p-1 text-[#6b5433] hover:bg-[#efe4ca] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#312414]">{dauHint.message}</p>

            <div className="mt-3 rounded-xl border border-[#e8d9b8] bg-[#f4ecda] px-3 py-2 text-[11px] text-[#5c4627]">
              <strong>Mẹo điều khiển 3D:</strong> Dùng <strong>WASD / phím mũi tên</strong> hoặc{' '}
              <strong>bấm lên sàn</strong> để đi, <strong>kéo chuột</strong> để xoay góc nhìn,{' '}
              <strong>cuộn chuột</strong> để thu phóng, phím <strong>V</strong> để chuyển góc{' '}
              <strong>Toàn cảnh</strong>.
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {!schoolProgress.schoolIntroCompleted && zone === 'courtyard' && (
                <button
                  type="button"
                  data-testid="dau-walk-teacher-btn"
                  onClick={() => {
                    setDauHelpOpen(false);
                    worldRef.current?.walkToLandmark('teacher');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#284e40] px-3.5 py-2 text-xs font-bold text-[#f8f1dd] hover:bg-[#346553] cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Đi tới gặp cô giáo</span>
                </button>
              )}

              {hasPassport && (
                <button
                  type="button"
                  onClick={() => {
                    setDauHelpOpen(false);
                    setPassportOverlayOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#7a1c1c] px-3.5 py-2 text-xs font-bold text-[#f8f1dd] hover:bg-[#912222] cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#f0cb75]" aria-hidden="true" />
                  <span>Mở Hộ chiếu di sản</span>
                </button>
              )}

              {libraryProgress.worldMapUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    setDauHelpOpen(false);
                    navigate(ROUTES.STUDENT_WORLD_MAP);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#e5a237] px-3.5 py-2 text-xs font-extrabold text-[#2b1804] hover:brightness-105 cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mở Bản đồ Việt Nam</span>
                </button>
              )}
            </div>

            <p className="mt-4 border-t border-[#e0d0ad] pt-2.5 text-[11px] text-[#77766b]">
              {DAU_COMPANION_IDENTITY.modeNote}
            </p>
          </div>
        </div>
      )}

      {/* ==================== TEACHER DIALOGUE (COURTYARD) ==================== */}
      {activeTeacherLine && (
        <div
          role="dialog"
          aria-label="Hội thoại với cô giáo hướng dẫn"
          data-testid="teacher-dialogue-box"
          className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-2xl rounded-2xl border-2 border-[#e5a237] bg-[#fbf7ee] p-4 text-[#241a0d] shadow-2xl sm:p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-extrabold text-[#284e40]">{activeTeacherLine.speaker}</p>
              <p className="text-[11px] font-semibold text-[#714b32]">Sân trước FPT School Huế</p>
            </div>
            <span className="rounded-lg bg-[#ecdfc2] px-2 py-0.5 text-[11px] font-bold text-[#6c5229]">
              {(teacherDialogueStep ?? 0) + 1}/{TEACHER_DIALOGUE_STEPS.length}
            </span>
          </div>

          <p className="mt-2.5 text-sm leading-relaxed font-medium text-[#2c2011]">
            {activeTeacherLine.text}
          </p>

          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setTeacherDialogueStep(null);
                worldRef.current?.setTeacherGesture(null);
                worldRef.current?.setDialogueFocus(null);
              }}
              className="rounded-xl border border-[#dfd0b1] bg-white px-3 py-1.5 text-xs font-bold text-[#5d4728] hover:bg-[#f2e7cc] cursor-pointer"
            >
              Để sau
            </button>
            <button
              type="button"
              data-testid="teacher-dialogue-next-btn"
              onClick={() => void handleAdvanceTeacherDialogue()}
              className="rounded-xl bg-[#284e40] px-4 py-2 text-xs font-bold text-[#f8f1dd] hover:bg-[#346553] cursor-pointer"
            >
              {activeTeacherLine.primaryLabel}
            </button>
          </div>
        </div>
      )}

      {/* ==================== LIBRARIAN DIALOGUE (LIBRARY) ==================== */}
      {librarianDialogueOpen && (
        <LibraryDialogue
          open={librarianDialogueOpen}
          nodeId={librarianNodeId}
          reducedMotion={reducedMotion}
          busy={issuingPassport}
          onSelectChoice={(choice) => void handleLibrarianChoice(choice)}
          onClose={() => {
            setLibrarianDialogueOpen(false);
            worldRef.current?.setLibrarianGesture(null);
            worldRef.current?.setDialogueFocus(null);
          }}
        />
      )}

      {/* ==================== SECONDARY LANDMARK INSPECTION MODAL ==================== */}
      {activeLandmarkCard && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1c16]/45 p-4"
          onClick={() => setActiveLandmarkCard(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border-2 border-[#e5a237] bg-[#fbf7ee] p-5 text-[#241a0d] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[11px] font-bold tracking-wider text-[#714b32] uppercase">
              {activeLandmarkCard.subtitle}
            </p>
            <h2
              className="mt-1 text-lg font-bold text-[#284e40]"
              style={{ fontFamily: "'Lora', Georgia, serif" }}
            >
              {activeLandmarkCard.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#382916]">
              {activeLandmarkCard.body}
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveLandmarkCard(null)}
                className="rounded-xl border border-[#dfd0b1] bg-white px-3.5 py-2 text-xs font-bold text-[#5d4728] hover:bg-[#f2e7cc] cursor-pointer"
              >
                Đóng
              </button>
              {activeLandmarkCard.canOpenWorldMap && hasPassport && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveLandmarkCard(null);
                    navigate(ROUTES.STUDENT_WORLD_MAP);
                  }}
                  className="rounded-xl bg-[#284e40] px-4 py-2 text-xs font-bold text-[#f8f1dd] hover:bg-[#346553] cursor-pointer"
                >
                  Mở Bản đồ Việt Nam
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== PASSPORT REVEAL & BOOK VIEWER ==================== */}
      {revealOpen && (
        <PassportReveal
          open={revealOpen}
          character={characterConfig}
          explorerDisplayName={characterConfig.displayName || 'Nhà khám phá trẻ'}
          explorerCode={passportState.explorerCode}
          issuedAt={passportState.issuedAt}
          reducedMotion={reducedMotion}
          onViewPassport={handleRevealViewPassport}
          onContinueJourney={() => void handleRevealContinueJourney()}
        />
      )}

      {passportOverlayOpen && (
        <PassportViewer
          mode="overlay"
          character={characterConfig}
          explorerDisplayName={characterConfig.displayName || 'Nhà khám phá trẻ'}
          explorerCode={passportState.explorerCode}
          issuedAt={passportState.issuedAt}
          regions={passportState.regions}
          stampSlots={passportState.stampSlots}
          summary={passportState.summary}
          worldMapUnlocked={passportState.worldMapUnlocked}
          reducedMotion={reducedMotion}
          onClose={() => void handleClosePassportOverlay()}
          onGoToWorldMap={() => {
            setPassportOverlayOpen(false);
            navigate(`${ROUTES.STUDENT_WORLD_MAP}?from=passport`);
          }}
        />
      )}
    </div>
  );
}
