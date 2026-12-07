import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Compass,
  FastForward,
  Film,
  MapPin,
  Shirt,
  Sparkles,
  X,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { CharacterGender, PassportStatus } from '../../../domain/types/enums';
import aerialCampusArt from '../../../assets/images/fpt_hue_aerial_overview_1796363520428.jpg';
import dauRobotArt from '../../../assets/images/dau_companion_robot_1796363517223.jpg';
import {
  ENVIRONMENT_ASSET_REGISTRY,
  getEnvironmentAssetForZone,
  preloadAdjacentEnvironments,
} from '../config/environmentAssetRegistry';
import { useCharacterStore } from '../../../stores/characterStore';
import { usePassportStore } from '../../../stores/passportStore';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import { CharacterRenderer } from '../../character/components/CharacterRenderer';
import { createDefaultCharacterDraft } from '../../character/config/characterCatalog';
import { characterService } from '../../character/services/character.service';
import type { CharacterAnimationState, CharacterConfigModel } from '../../character/types/character.types';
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
import {
  AMBIENT_STUDENT_NPCS,
  CAMPUS_25D_ZONES,
  checkPortalTrigger25D,
  computeDepthScale25D,
  evaluateAmbientNpcState,
  findNearestInteraction25D,
  getZoneDisplayLabel25D,
  INTERACTIVE_POINTS_25D,
  projectZoneVisualY,
  resolveMovement25D,
  unprojectZoneVisualY,
  type Campus25DTargetId,
  type Campus25DZoneId,
  type InteractiveZonePoint,
} from '../engine/fptCampus25D';
import { schoolService } from '../services/school.service';

export interface FptHueWorldSceneProps {
  initialZone: 'courtyard' | 'library';
}

interface LandmarkCardInfo {
  title: string;
  subtitle: string;
  body: string;
  canOpenWorldMap?: boolean;
}

const LANDMARK_CARDS: Record<
  Exclude<Campus25DTargetId, 'teacher' | 'librarian'>,
  LandmarkCardInfo
> = {
  piano_corner: {
    title: 'Sảnh chính & Góc Âm nhạc FPT School Huế',
    subtitle: 'Không gian sinh hoạt mở',
    body: 'Từ sảnh lớn với tiểu cảnh 20/11, bàn cờ vua và đàn piano, bạn có thể rẽ trái vào F-STAR CORNER hoặc đi sang hành lang vách kính bên phải để vào Thư viện.',
  },
  fstar_wall: {
    title: 'F-STAR CORNER · Góc Vinh Danh',
    subtitle: 'FPT Schools · Oxford Quality',
    body: 'Không gian vinh danh những ngôi sao học sinh tiêu biểu của FPT School Huế cùng chứng nhận chất lượng Oxford Quality và các giải thưởng sáng tạo.',
  },
  fstar_photos: {
    title: 'Tường Ảnh Hoạt Động Học Sinh',
    subtitle: 'Trải nghiệm để trưởng thành',
    body: 'Lưu giữ những khoảnh khắc học tập trải nghiệm, ngày hội văn hóa và hoạt động ngoại khóa năng động của học sinh FPT School Huế.',
  },
  library_glass_poster: {
    title: 'Vách kính Thư viện Thân Thiện',
    subtitle: '5 Giá trị · 1 Thông điệp · 3 Khác biệt',
    body: 'Từ hành lang tràn ngập ánh nắng, bạn có thể nhìn xuyên qua vách kính vào không gian phòng đọc hiện đại phía trước. Hãy đi tiếp sang phải tới cửa kính đôi GAMMA 1.01.',
  },
  bookshelf_1: {
    title: 'Kệ sách số 1 · Lịch sử & Địa lí Việt Nam',
    subtitle: 'Thư viện FPT School Huế',
    body: 'Tập hợp tư liệu về lịch sử dựng nước, triều Nguyễn và hành trình địa lí Việt Nam — chuẩn bị kiến thức cho các chặng di sản sắp tới.',
  },
  bookshelf_2: {
    title: 'Kệ sách số 2 · Di sản Văn hóa Huế',
    subtitle: 'Thư viện FPT School Huế',
    body: 'Giới thiệu kiến trúc cố đô, Nhã nhạc cung đình và các giá trị văn hóa đặc sắc của Huế.',
  },
  reading_booth: {
    title: 'Góc đọc sách Nhà gỗ',
    subtitle: 'Khu vực đọc mở FPT School Huế',
    body: 'Ba khoang đọc sách khung mái nhà gỗ ấm áp — nơi học sinh đọc tư liệu và ghi chép hành trình sau mỗi trạm khám phá.',
  },
  discovery_map: {
    title: 'Bản đồ Khám phá Việt Nam',
    subtitle: 'Cổng mở đầu hành trình di sản',
    body: 'Sau khi nhận Hộ chiếu di sản từ cô thủ thư, bạn có thể mở Bản đồ Việt Nam để khởi hành từ điểm đến Huế.',
    canOpenWorldMap: true,
  },
};

type TeacherStep = 0 | 1 | 2;

const TEACHER_DIALOGUE_STEPS: ReadonlyArray<{
  speaker: string;
  text: string;
  gesture: CharacterAnimationState;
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
    text: 'Em hãy đi thẳng lên bậc thềm qua cửa kính chính ngay phía trước, băng qua sảnh lớn rồi rẽ sang hành lang chân tường xanh bên phải để vào cửa kính Thư viện nhé!',
    gesture: 'POINT',
    primaryLabel: 'Em đi vào thư viện ngay!',
  },
];

const CINEMATIC_SHOTS: ReadonlyArray<{
  id: string;
  label: string;
  caption: string;
  durationMs: number;
  art: 'aerial' | 'courtyard';
  scaleClass: string;
}> = [
  {
    id: 'shot-01',
    label: 'Cảnh 01 · Toàn cảnh FPT School Huế',
    caption: 'Không gian học tập hiện đại giữa vùng đất Cố đô Huế.',
    durationMs: 2600,
    art: 'aerial',
    scaleClass: 'scale-[1.03]',
  },
  {
    id: 'shot-02',
    label: 'Cảnh 02 · Tiếp cận mặt tiền trường',
    caption: 'Kiến trúc khối trắng – xám đặc trưng cùng sân trước ngập nắng.',
    durationMs: 2400,
    art: 'courtyard',
    scaleClass: 'scale-[1.08]',
  },
  {
    id: 'shot-03',
    label: 'Cảnh 03 · Sân trường buổi sáng',
    caption: 'Học sinh đang chuẩn bị cho hành trình khám phá di sản.',
    durationMs: 2300,
    art: 'courtyard',
    scaleClass: 'scale-100',
  },
];

const CINEMATIC_SEEN_STORAGE_KEY = 'dcds_school_cinematic_seen_v2';

/**
 * Unified 2.5D Multi-Layer Cinematic Stylized Realistic World Scene
 * for `/student/school` (Courtyard -> Lobby/Corridor) and `/student/library` (Library Interior).
 *
 * Rendering technology (disclosed honestly per §6.4 & §28):
 * - High-craft 2.5D multi-layer illustrated environments faithful to real FPT School Huế photos.
 * - Articulated 2.5D SVG skeletal CharacterRenderer with Y-depth scaling, contact shadows,
 *   walkable polygon collision sliding, asynchronous living NPCs, and physical door walk-throughs.
 * - ZERO Three.js sphere/box primitive geometry and ZERO floating "Lối ra" exit buttons.
 */
export function FptHueWorldScene({ initialZone }: FptHueWorldSceneProps) {
  const navigate = useNavigate();
  const stageRef = useRef<HTMLDivElement | null>(null);

  const sessionDisplayName = useSessionStore((s) => s.displayName);
  const charState = useCharacterStore();
  const passportState = usePassportStore();
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const setReducedMotion = useUIStore((s) => s.setReducedMotion);

  const [hydrating, setHydrating] = useState(true);
  const [schoolProgress, setSchoolProgress] = useState<SchoolProgressModel>(DEFAULT_SCHOOL_PROGRESS);
  const [libraryProgress, setLibraryProgress] = useState<LibraryProgressModel>(
    DEFAULT_LIBRARY_PROGRESS,
  );

  // Active 2.5D Zone + Smooth Door Fade Transition
  const [zone, setZone] = useState<Campus25DZoneId>(initialZone);
  const [zoneFading, setZoneFading] = useState(false);

  // Player kinematic position in normalized 0..100 scene space
  const spawn = CAMPUS_25D_ZONES[initialZone].defaultSpawn;
  const playerRef = useRef({
    x: spawn.x,
    y: spawn.y,
    facing: spawn.facing as 'left' | 'right',
    walking: false,
    target: null as { x: number; y: number } | null,
    autoInteractTarget: null as Campus25DTargetId | null,
    portalCooldownSec: 0.4,
  });
  const keysRef = useRef<Set<string>>(new Set());

  const [playerRender, setPlayerRender] = useState({
    x: spawn.x,
    y: spawn.y,
    facing: spawn.facing as 'left' | 'right',
    walking: false,
    target: null as { x: number; y: number } | null,
  });
  const [elapsedSec, setElapsedSec] = useState(0);
  const [nearby, setNearby] = useState<InteractiveZonePoint | null>(null);

  // Scene 05: Multi-Shot 2.5D Cinematic Intro (skippable, plays once per session, honors ?autostart=1)
  const [cinematicActive, setCinematicActive] = useState<boolean>(() => {
    if (initialZone !== 'courtyard' || reducedMotion) return false;
    try {
      if (new URLSearchParams(window.location.search).get('autostart') === '1') return false;
      return window.sessionStorage.getItem(CINEMATIC_SEEN_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [cinematicShotIdx, setCinematicShotIdx] = useState(0);

  // Scene 06: Robot DẤU 4-Line Intro & On-Demand Helper
  const [dauIntroIndex, setDauIntroIndex] = useState<number | null>(null);
  const [dauHelpOpen, setDauHelpOpen] = useState(false);

  // Teacher & Librarian States
  const [teacherDialogueStep, setTeacherDialogueStep] = useState<TeacherStep | null>(null);
  const [teacherGesture, setTeacherGesture] = useState<CharacterAnimationState>('IDLE');
  const [librarianDialogueOpen, setLibrarianDialogueOpen] = useState(false);
  const [librarianNodeId, setLibrarianNodeId] = useState<LibraryDialogueNodeId>('welcome_01');
  const [librarianGesture, setLibrarianGesture] = useState<CharacterAnimationState>('IDLE');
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

  // Preload current & adjacent official FPT School Huế WebP environments (§18)
  useEffect(() => {
    preloadAdjacentEnvironments(zone);
  }, [zone]);

  // Complete Cinematic -> Launch DẤU 4-Line Intro Script (§15)
  const finishCinematic = useCallback(() => {
    setCinematicActive(false);
    setCinematicShotIdx(0);
    try {
      window.sessionStorage.setItem(CINEMATIC_SEEN_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setDauIntroIndex(0);
  }, []);

  // Advance Cinematic Shots Automatically
  useEffect(() => {
    if (!cinematicActive) return;
    const shot = CINEMATIC_SHOTS[cinematicShotIdx];
    if (!shot) {
      finishCinematic();
      return;
    }
    const timer = window.setTimeout(() => {
      if (cinematicShotIdx + 1 < CINEMATIC_SHOTS.length) {
        setCinematicShotIdx((prev) => prev + 1);
      } else {
        finishCinematic();
      }
    }, shot.durationMs);
    return () => window.clearTimeout(timer);
  }, [cinematicActive, cinematicShotIdx, finishCinematic]);

  // Smooth Zone Transition When Walking Physically Through Doors
  const transitionToZone = useCallback(
    (targetZone: Campus25DZoneId, nextSpawn: { x: number; y: number; facing: 'left' | 'right' }) => {
      setZoneFading(true);
      keysRef.current.clear();
      playerRef.current.target = null;
      playerRef.current.autoInteractTarget = null;
      playerRef.current.portalCooldownSec = 1.0;

      window.setTimeout(() => {
        setZone(targetZone);
        playerRef.current.x = nextSpawn.x;
        playerRef.current.y = nextSpawn.y;
        playerRef.current.facing = nextSpawn.facing;
        playerRef.current.walking = false;
        setPlayerRender({
          x: nextSpawn.x,
          y: nextSpawn.y,
          facing: nextSpawn.facing,
          walking: false,
          target: null,
        });

        if (targetZone === 'library') {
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
        } else if (targetZone === 'courtyard') {
          if (window.location.pathname !== ROUTES.STUDENT_SCHOOL) {
            window.history.replaceState(null, '', ROUTES.STUDENT_SCHOOL);
          }
        }
        setZoneFading(false);
      }, reducedMotion ? 60 : 240);
    },
    [reducedMotion],
  );

  // Target Interactions
  const handleOpenTeacher = useCallback(() => {
    setActiveLandmarkCard(null);
    setDauHelpOpen(false);
    const startStep: TeacherStep = schoolProgress.schoolIntroCompleted ? 2 : 0;
    setTeacherDialogueStep(startStep);
    setTeacherGesture(TEACHER_DIALOGUE_STEPS[startStep].gesture);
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
    if (hasPassport && libraryProgress.libraryIntroCompleted) {
      setLibrarianNodeId('returning_greeting');
      setLibrarianDialogueOpen(true);
      setLibrarianGesture('TALK');
      return;
    }
    if (hasPassport && !libraryProgress.libraryIntroCompleted) {
      setLibrarianNodeId('post_passport_04');
      setLibrarianDialogueOpen(true);
      setLibrarianGesture('TALK');
      return;
    }
    setLibrarianNodeId('welcome_01');
    setLibrarianDialogueOpen(true);
    setLibrarianGesture('TALK');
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

  const openTargetInteractionRef = useRef<(targetId: Campus25DTargetId) => void>(() => {});
  useEffect(() => {
    openTargetInteractionRef.current = (targetId: Campus25DTargetId) => {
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
  }, [handleOpenLibrarian, handleOpenTeacher, hasPassport, libraryProgress.worldMapUnlocked, navigate]);

  // Modal lock state
  const isUiModalOpen =
    cinematicActive ||
    zoneFading ||
    dauIntroIndex !== null ||
    dauHelpOpen ||
    teacherDialogueStep !== null ||
    librarianDialogueOpen ||
    passportHandoffActive ||
    revealOpen ||
    passportOverlayOpen ||
    activeLandmarkCard !== null;

  const isUiModalOpenRef = useRef(isUiModalOpen);
  isUiModalOpenRef.current = isUiModalOpen;

  const zoneRef = useRef<Campus25DZoneId>(zone);
  zoneRef.current = zone;

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  // Main 2.5D Simulation Loop (WASD/Arrows + Click-to-Move + Portal Detection + Living NPCs)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastPlayerSync = 0;
    let lastAmbientSync = 0;
    let simTime = 0;
    let prevX = playerRef.current.x;
    let prevY = playerRef.current.y;
    let prevFacing = playerRef.current.facing;
    let prevWalking = false;
    let prevHadTarget = false;
    let prevNearbyId: string | null = null;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      simTime += dt;

      const p = playerRef.current;
      if (p.portalCooldownSec > 0) {
        p.portalCooldownSec = Math.max(0, p.portalCooldownSec - dt);
      }

      const activeZone = zoneRef.current;
      let isWalkingNow = false;

      if (!isUiModalOpenRef.current) {
        const keys = keysRef.current;
        let vx = 0;
        let vy = 0;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) vx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) vx += 1;
        if (keys.has('KeyW') || keys.has('ArrowUp')) vy -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) vy += 1;

        const speedPerSec = 24;
        if (vx !== 0 || vy !== 0) {
          p.target = null;
          p.autoInteractTarget = null;
          const len = Math.hypot(vx, vy);
          const dx = (vx / len) * speedPerSec * dt;
          const dy = (vy / len) * (speedPerSec * 0.72) * dt;
          if (vx !== 0) p.facing = vx > 0 ? 'right' : 'left';
          const moved = resolveMovement25D(activeZone, p.x, p.y, dx, dy);
          p.x = moved.x;
          p.y = moved.y;
          isWalkingNow = moved.moved;
        } else if (p.target) {
          const dx = p.target.x - p.x;
          const dy = p.target.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 1.3) {
            p.target = null;
            if (p.autoInteractTarget) {
              const targetId = p.autoInteractTarget;
              p.autoInteractTarget = null;
              openTargetInteractionRef.current(targetId);
            }
          } else {
            const step = Math.min(dist, speedPerSec * dt);
            const stepX = (dx / dist) * step;
            const stepY = (dy / dist) * step;
            if (Math.abs(dx) > 0.4) p.facing = dx > 0 ? 'right' : 'left';
            const moved = resolveMovement25D(activeZone, p.x, p.y, stepX, stepY);
            p.x = moved.x;
            p.y = moved.y;
            isWalkingNow = moved.moved;
            if (!moved.moved) {
              p.target = null;
              p.autoInteractTarget = null;
            }
          }
        }

        // Physical Door Walk-Through Transition (§16)
        if (p.portalCooldownSec <= 0) {
          const triggered = checkPortalTrigger25D(activeZone, p.x, p.y);
          if (triggered) {
            transitionToZone(triggered.targetZone, triggered.spawnPoint);
          }
        }
      }

      p.walking = isWalkingNow;

      // Sync player & nearby state ONLY when values actually changed (~24Hz max while walking)
      if (now - lastPlayerSync >= 40) {
        const hasTarget = p.target !== null;
        const playerChanged =
          Math.abs(p.x - prevX) > 0.02 ||
          Math.abs(p.y - prevY) > 0.02 ||
          p.facing !== prevFacing ||
          p.walking !== prevWalking ||
          hasTarget !== prevHadTarget;

        if (playerChanged) {
          lastPlayerSync = now;
          prevX = p.x;
          prevY = p.y;
          prevFacing = p.facing;
          prevWalking = p.walking;
          prevHadTarget = hasTarget;
          setPlayerRender({
            x: p.x,
            y: p.y,
            facing: p.facing,
            walking: p.walking,
            target: p.target ? { ...p.target } : null,
          });
        }

        const nextNearby = findNearestInteraction25D(activeZone, p.x, p.y);
        const nextNearbyId = nextNearby?.id ?? null;
        if (nextNearbyId !== prevNearbyId) {
          prevNearbyId = nextNearbyId;
          setNearby(nextNearby);
        }
      }

      // Gently step ambient NPCs at ~8Hz only when stage is active and motion is enabled
      if (
        !isUiModalOpenRef.current &&
        !reducedMotionRef.current &&
        now - lastAmbientSync >= 120 &&
        AMBIENT_STUDENT_NPCS.some((n) => n.zone === activeZone)
      ) {
        lastAmbientSync = now;
        setElapsedSec(simTime);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [transitionToZone]);

  // Safe Read/Navigation Inspection Bridge for Acceptance Verification
  useEffect(() => {
    const walkToLandmark = (id: Campus25DTargetId) => {
      const pt = INTERACTIVE_POINTS_25D.find((item) => item.id === id);
      if (!pt) return;
      if (pt.zone !== zoneRef.current) {
        transitionToZone(pt.zone, {
          x: Math.min(82, pt.x + 8),
          y: Math.min(86, pt.y + 4),
          facing: 'left',
        });
        return;
      }
      playerRef.current.target = { x: Math.min(84, pt.x + 5), y: Math.min(88, pt.y + 3) };
      playerRef.current.autoInteractTarget = id;
    };

    (window as unknown as Record<string, unknown>).__FPT_HUE_WORLD__ = {
      getSnapshot: () => ({
        zone: zoneRef.current,
        environmentAssetId: getEnvironmentAssetForZone(zoneRef.current).id,
        player: { ...playerRef.current },
        renderTech: '2.5D_MULTI_LAYER_CINEMATIC',
        cinematicActive,
      }),
      skipCinematic: () => finishCinematic(),
      walkToLandmark,
      enterZone: (targetZone: Campus25DZoneId) =>
        transitionToZone(targetZone, CAMPUS_25D_ZONES[targetZone].defaultSpawn),
    };
    return () => {
      delete (window as unknown as Record<string, unknown>).__FPT_HUE_WORLD__;
    };
  }, [cinematicActive, finishCinematic, transitionToZone]);

  // Keyboard Listeners (WASD, Arrows, E, H, Escape + focus-loss hygiene)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Escape') {
        if (cinematicActive) {
          finishCinematic();
          return;
        }
        setDauHelpOpen(false);
        setActiveLandmarkCard(null);
        setTeacherDialogueStep(null);
        setLibrarianDialogueOpen(false);
        setTeacherGesture('IDLE');
        setLibrarianGesture('IDLE');
        return;
      }

      if (e.code === 'KeyH' && !cinematicActive && dauIntroIndex === null) {
        e.preventDefault();
        setDauHelpOpen((prev) => !prev);
        return;
      }

      if (e.code === 'KeyE' && !isUiModalOpen && nearby) {
        e.preventDefault();
        openTargetInteractionRef.current(nearby.id);
        return;
      }

      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code,
        )
      ) {
        keysRef.current.add(e.code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [cinematicActive, dauIntroIndex, finishCinematic, isUiModalOpen, nearby]);

  // Click / Tap Floor to Walk
  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isUiModalOpen || !stageRef.current) return;
    if ((e.target as HTMLElement).closest('button, [role="dialog"]')) return;

    const rect = stageRef.current.getBoundingClientRect();
    const normX = ((e.clientX - rect.left) / rect.width) * 100;
    const normY = ((e.clientY - rect.top) / rect.height) * 100;
    const logicalY = unprojectZoneVisualY(zone, normY);

    const bounds = CAMPUS_25D_ZONES[zone].walkBounds;
    const clampedX = Math.max(bounds.minX, Math.min(bounds.maxX, normX));
    const clampedY = Math.max(bounds.minY, Math.min(bounds.maxY, logicalY));

    playerRef.current.target = { x: clampedX, y: clampedY };
    playerRef.current.autoInteractTarget = null;
  };

  // Teacher Dialogue Progression
  const handleAdvanceTeacherDialogue = async () => {
    if (teacherDialogueStep === null) return;
    if (teacherDialogueStep < 2) {
      const nextStep = (teacherDialogueStep + 1) as TeacherStep;
      setTeacherDialogueStep(nextStep);
      setTeacherGesture(TEACHER_DIALOGUE_STEPS[nextStep].gesture);
      return;
    }

    setTeacherDialogueStep(null);
    setTeacherGesture('POINT');
    window.setTimeout(() => setTeacherGesture('IDLE'), 2600);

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
    flashToast('Hãy tiến lên bậc thềm đi qua cửa kính chính để vào Sảnh trường & Thư viện!');
  };

  // Librarian Dialogue Choices (SQLite Idempotent Passport Issuance + Physical Handoff Animation)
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
            setLibrarianGesture('IDLE');
            setPassportOverlayOpen(true);
            flashToast('Em đã sở hữu Hộ chiếu Di sản này rồi!');
          } else if (reducedMotion) {
            setLibrarianGesture('IDLE');
            setRevealOpen(true);
          } else {
            // In-scene physical passport transfer gesture -> reveals Passport Book
            setLibrarianGesture('RECEIVE');
            setPassportHandoffActive(true);
            window.setTimeout(() => {
              setPassportHandoffActive(false);
              setLibrarianGesture('IDLE');
              setRevealOpen(true);
            }, 1350);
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
        setLibrarianGesture('IDLE');
        navigate(`${ROUTES.STUDENT_WORLD_MAP}?from=passport`);
        break;
      }

      case 'OPEN_PASSPORT': {
        setLibrarianDialogueOpen(false);
        setLibrarianGesture('IDLE');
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
        setLibrarianGesture('IDLE');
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

  // Active zone NPCs with Y-depth sorting
  const ambientNpcsInZone = useMemo(
    () =>
      AMBIENT_STUDENT_NPCS.filter((n) => n.zone === zone).map((npc) => ({
        npc,
        state: evaluateAmbientNpcState(npc, reducedMotion ? 0 : elapsedSec),
      })),
    [elapsedSec, reducedMotion, zone],
  );

  // Determine player animation cleanly
  const playerAnimState: CharacterAnimationState = passportHandoffActive
    ? 'RECEIVE'
    : playerRender.walking
      ? 'WALK'
      : teacherDialogueStep !== null || librarianDialogueOpen
        ? 'LISTEN'
        : 'IDLE';

  // Teacher faces toward the student naturally when nearby
  const teacherFacing: 'left' | 'right' = playerRender.x >= 38.5 ? 'right' : 'left';
  const teacherProximityAnim: CharacterAnimationState =
    teacherDialogueStep !== null
      ? teacherGesture
      : nearby?.id === 'teacher'
        ? 'WAVE'
        : teacherGesture;

  const activeDauLine = dauIntroIndex !== null ? DAU_INTRO_SCRIPT[dauIntroIndex] : null;
  const activeTeacherLine =
    teacherDialogueStep !== null ? TEACHER_DIALOGUE_STEPS[teacherDialogueStep] : null;

  const activeShot = CINEMATIC_SHOTS[cinematicShotIdx] ?? CINEMATIC_SHOTS[0];
  const isDeskCloseupCamera =
    zone === 'library' && (librarianDialogueOpen || passportHandoffActive);
  const activeEnvironment = isDeskCloseupCamera
    ? ENVIRONMENT_ASSET_REGISTRY.ENV_06
    : getEnvironmentAssetForZone(zone);

  // Touch D-pad helper for mobile/tablet (§16)
  const bindTouchKey = (code: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation();
      keysRef.current.add(code);
    },
    onPointerUp: () => keysRef.current.delete(code),
    onPointerLeave: () => keysRef.current.delete(code),
    onPointerCancel: () => keysRef.current.delete(code),
  });

  // Collect all Y-sorted actors in the current zone (Player, Teacher/Librarian, Living Student NPCs)
  const sortedActors = useMemo(() => {
    const list: Array<{
      key: string;
      x: number;
      y: number;
      scale: number;
      render: () => React.ReactNode;
    }> = [];

    // Living Student NPCs
    for (const { npc, state } of ambientNpcsInZone) {
      list.push({
        key: npc.id,
        x: state.x,
        y: state.y,
        scale: computeDepthScale25D(zone, state.y),
        render: () => (
          <CharacterRenderer
            config={{
              gender: npc.gender,
              skinToneId: npc.skinToneId,
              hairColorId: npc.hairColorId,
              faceId: 'face_cheerful',
              outfitId: npc.outfitId,
              accessoryIds: [],
              displayName: 'Học sinh',
            }}
            animationState={state.walking ? 'WALK' : 'IDLE'}
            facing={state.facing}
            reducedMotion={reducedMotion}
            size="fill"
            className="h-full w-full"
          />
        ),
      });
    }

    // Teacher Guide (Courtyard ONLY — OUTSIDE in front of school, ZERO permanent overhead text!)
    if (zone === 'courtyard') {
      list.push({
        key: 'npc-teacher',
        x: 38.5,
        y: 72,
        scale: computeDepthScale25D('courtyard', 72) * 1.08,
        render: () => (
          <button
            type="button"
            data-testid="teacher-actor-trigger"
            aria-label="Gặp cô giáo hướng dẫn"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenTeacher();
            }}
            className="relative h-full w-full cursor-pointer bg-transparent p-0 focus:outline-none"
          >
            <CharacterRenderer
              config={{
                gender: CharacterGender.FEMALE,
                skinToneId: 'skin_natural',
                hairColorId: 'hair_dark_espresso',
                faceId: 'face_cheerful',
                accessoryIds: [],
                displayName: 'Cô giáo hướng dẫn',
              }}
              rigOverride="teacher"
              animationState={teacherProximityAnim}
              facing={teacherFacing}
              isTalking={teacherDialogueStep !== null}
              reducedMotion={reducedMotion}
              size="fill"
              className="h-full w-full"
            />
          </button>
        ),
      });
    }

    // Librarian INFORMATION Desk Hotspot (ENV_05 already illustrates the FPT Librarian behind the curved desk — zero double character overlap per Phase 06.2 §12)
    if (zone === 'library') {
      list.push({
        key: 'npc-librarian-desk-hotspot',
        x: 16.5,
        y: 74,
        scale: 1,
        render: () => (
          <button
            type="button"
            data-testid="librarian-actor-trigger"
            aria-label="Gặp cô thủ thư tại quầy INFORMATION"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenLibrarian();
            }}
            className="group relative flex h-full w-full cursor-pointer items-center justify-center rounded-2xl bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e5a237]"
          >
            <span
              className={`pointer-events-none rounded-xl border border-[#e5a237]/80 bg-[#284e40]/92 px-2.5 py-1 text-[11px] font-bold text-[#f8f1dd] shadow-md transition-opacity ${
                nearby?.id === 'librarian'
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100'
              }`}
            >
              Cô thủ thư
            </span>
          </button>
        ),
      });
    }

    // Player Character
    list.push({
      key: 'player-hero',
      x: playerRender.x,
      y: playerRender.y,
      scale: computeDepthScale25D(zone, playerRender.y) * 1.04,
      render: () => (
        <CharacterRenderer
          config={characterConfig}
          animationState={playerAnimState}
          facing={playerRender.facing}
          reducedMotion={reducedMotion}
          size="fill"
          className="h-full w-full"
        />
      ),
    });

    list.sort((a, b) => a.y - b.y);
    return list;
  }, [
    ambientNpcsInZone,
    characterConfig,
    handleOpenLibrarian,
    handleOpenTeacher,
    librarianDialogueOpen,
    librarianGesture,
    nearby?.id,
    playerAnimState,
    playerRender.facing,
    playerRender.x,
    playerRender.y,
    reducedMotion,
    teacherDialogueStep,
    teacherFacing,
    teacherProximityAnim,
    zone,
  ]);

  return (
    <div
      data-testid={initialZone === 'library' ? 'library-scene-root' : 'school-scene-root'}
      data-campus-zone={zone}
      data-environment-asset={activeEnvironment.id}
      data-render-tech="2.5D_MULTI_LAYER_CINEMATIC"
      data-cinematic-active={cinematicActive ? 'true' : 'false'}
      className="relative h-dvh w-screen overflow-hidden bg-[#1a2923] select-none"
    >
      {/* ==================== SCENE 05: MULTI-SHOT 2.5D CINEMATIC INTRO ==================== */}
      {cinematicActive ? (
        <div
          data-testid="fpt-hue-cinematic"
          className="relative h-full w-full overflow-hidden bg-[#162922]"
        >
          <img
            key={activeShot.id}
            src={
              activeShot.art === 'aerial'
                ? aerialCampusArt
                : ENVIRONMENT_ASSET_REGISTRY.ENV_01.publicPath
            }
            alt={activeShot.label}
            className={`h-full w-full object-cover object-center transition-transform duration-[2500ms] ease-out ${
              reducedMotion ? 'scale-100' : activeShot.scaleClass
            }`}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#10241d]/55 via-transparent to-[#102019]/75" />

          {/* Minimal Cinematic Letterbox Title & Skip */}
          <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-8">
            <div className="max-w-md rounded-2xl border border-[#e5a237]/50 bg-[#18352a]/90 px-4 py-3 text-[#f8f1dd] shadow-lg">
              <p className="text-[11px] font-bold tracking-[0.18em] text-[#e5a237] uppercase">
                {activeShot.label}
              </p>
              <h1
                className="mt-0.5 text-xl font-bold"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                FPT School Huế
              </h1>
              <p className="mt-1 text-xs text-[#e3d9c3]">{activeShot.caption}</p>
            </div>

            <div className="flex items-center justify-between gap-3">
              {/* Shot Progress Dots */}
              <div className="flex items-center gap-1.5 rounded-xl bg-[#142b22]/80 px-3 py-2">
                {CINEMATIC_SHOTS.map((shot, idx) => (
                  <span
                    key={shot.id}
                    className={`h-2 rounded-full transition-all ${
                      idx === cinematicShotIdx
                        ? 'w-7 bg-[#e5a237]'
                        : idx < cinematicShotIdx
                          ? 'w-2.5 bg-[#91aeb4]'
                          : 'w-2 bg-white/30'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                data-testid="cinematic-skip-btn"
                onClick={finishCinematic}
                className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-[#e5a237]/75 bg-[#284e40]/95 px-4 py-2.5 text-xs font-bold text-[#f8f1dd] shadow-lg transition hover:bg-[#336453] cursor-pointer"
              >
                <FastForward className="h-4 w-4 text-[#e5a237]" aria-hidden="true" />
                <span>Bỏ qua giới thiệu</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ==================== INTERACTIVE 3D-PERSPECTIVE AUTHENTIC ENVIRONMENT STAGE ==================== */
        <div
          ref={stageRef}
          data-testid="fpt-hue-25d-stage"
          onPointerUp={handleStagePointerUp}
          className={`relative h-full w-full cursor-pointer overflow-hidden transition-opacity duration-200 ${
            zoneFading ? 'opacity-25' : 'opacity-100'
          }`}
          style={{ perspective: '1450px' }}
        >
          {/* LAYER 00: Official Lossless FPT School Huế Artwork with subtle 3D spatial depth parallax */}
          <img
            key={activeEnvironment.id}
            data-testid="campus-environment-image"
            data-asset-id={activeEnvironment.id}
            src={activeEnvironment.officialPngPath || activeEnvironment.publicPath}
            alt={activeEnvironment.title}
            style={{
              objectPosition: activeEnvironment.objectPosition,
              transform: reducedMotion
                ? 'scale(1)'
                : isDeskCloseupCamera
                  ? 'scale(1.045) translate3d(-0.8%, -0.4%, 0)'
                  : `translate3d(${((50 - playerRender.x) * 0.045).toFixed(2)}%, ${((72 - playerRender.y) * 0.032).toFixed(2)}%, 0) rotateY(${((playerRender.x - 50) * 0.032).toFixed(2)}deg) rotateX(${((72 - playerRender.y) * 0.022).toFixed(2)}deg) scale(1.035)`,
            }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out will-change-transform"
            draggable={false}
          />

          {/* Natural soft morning Hue sunlight atmosphere overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(118deg, rgba(255, 240, 200, 0.14) 0%, transparent 42%, rgba(20, 36, 30, 0.14) 100%)',
            }}
          />

          {/* Subtle Diegetic Floor Threshold Glows (NOT floating buttons — purely subtle floor light at real doors) */}
          {!isDeskCloseupCamera &&
            CAMPUS_25D_ZONES[zone].portals.map((portal) => {
              const cx = (portal.bounds.minX + portal.bounds.maxX) / 2;
              const cy = projectZoneVisualY(zone, (portal.bounds.minY + portal.bounds.maxY) / 2);
              return (
                <div
                  key={portal.id}
                  aria-hidden="true"
                  title={portal.hintLabel}
                  style={{ left: `${cx}%`, top: `${cy}%` }}
                  className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
                >
                  <div className="h-6 w-18 rounded-[100%] border border-[#f8f1dd]/55 bg-[#e5a237]/24 shadow-[0_0_20px_rgba(229,162,55,0.42)]" />
                </div>
              );
            })}

          {/* Click-to-Move Ground Ring Indicator */}
          {!isDeskCloseupCamera && playerRender.target && (
            <div
              aria-hidden="true"
              style={{
                left: `${playerRender.target.x}%`,
                top: `${projectZoneVisualY(zone, playerRender.target.y)}%`,
              }}
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="h-5 w-12 rounded-[100%] border-2 border-[#e5a237] bg-[#f8f1dd]/35 shadow-sm" />
            </div>
          )}

          {/* LAYER 01: Y-Depth Sorted Articulated 2.5D Characters (hidden during ENV_06 desk close-up shot) */}
          {!isDeskCloseupCamera &&
            sortedActors.map((actor) => {
              const heightPx = Math.round(210 * actor.scale);
              const widthPx = Math.round(132 * actor.scale);
              const visualY = projectZoneVisualY(zone, actor.y);
              return (
                <div
                  key={actor.key}
                  style={{
                    left: `${actor.x}%`,
                    top: `${visualY}%`,
                    width: `${widthPx}px`,
                    height: `${heightPx}px`,
                    zIndex: Math.round(visualY) + 10,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-[88%]"
                >
                  {actor.render()}
                </div>
              );
            })}

          {/* In-Scene Golden Passport Transfer Visual Effect (Librarian -> Student) */}
          {passportHandoffActive && zone === 'library' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[58%] left-[34%] z-50 -translate-x-1/2 -translate-y-1/2 animate-bounce"
            >
              <div className="flex h-16 w-12 items-center justify-center rounded-md border-2 border-[#e5a237] bg-[#7a1c1c] shadow-[0_0_28px_rgba(229,162,55,0.85)]">
                <BookOpen className="h-6 w-6 text-[#f2cb74]" />
              </div>
            </div>
          )}

          {/* Floating Compact Robot DẤU Companion Presence (only visible during intro or on-demand) */}
          {(dauIntroIndex !== null || dauHelpOpen) && (
            <div
              aria-hidden="true"
              style={{
                left: `${Math.min(88, playerRender.x + 11)}%`,
                top: `${Math.max(30, projectZoneVisualY(zone, playerRender.y) - 18)}%`,
              }}
              className="pointer-events-none absolute z-[105] -translate-x-1/2 -translate-y-1/2"
            >
              <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-[#e5a237] bg-[#183b2f] shadow-[0_10px_24px_rgba(12,26,20,0.45)] sm:h-20 sm:w-20">
                <img
                  src={dauRobotArt}
                  alt="Robot đồng hành DẤU"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          )}

          {/* ==================== MINIMAL PERIMETER HUD (>= 88% Clear Playfield) ==================== */}
          {/* Top-Left Compact Location & Next Step */}
          <div className="pointer-events-none fixed top-3 left-3 z-30 flex flex-col gap-1.5 sm:top-4 sm:left-4">
            <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#dec89c] bg-[#f8f1dd]/95 px-3 py-2 text-[#231b0e] shadow-md">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#284e40] text-[#e5a237]">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 leading-tight">
                <p
                  data-testid="campus-zone-label"
                  className="truncate text-xs font-extrabold text-[#1f3d32]"
                >
                  {getZoneDisplayLabel25D(zone)}
                </p>
                <p className="truncate text-[11px] font-medium text-[#6a5637]">
                  {dauHint.nextStepLabel}
                </p>
              </div>
            </div>
          </div>

          {/* Top-Right Compact Utilities */}
          <div className="fixed top-3 right-3 z-30 flex flex-wrap items-center justify-end gap-1.5 sm:top-4 sm:right-4">
            {hasPassport && (
              <button
                type="button"
                data-testid="hud-open-passport-btn"
                onClick={() => {
                  setPassportOverlayOpen(true);
                  passportState.clearJustReceivedHighlight();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5a237] bg-[#7a1c1c] px-3 py-2 text-xs font-bold text-[#f8f1dd] shadow-md transition hover:bg-[#912222] cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#f0cb75]" aria-hidden="true" />
                <span>Hộ chiếu</span>
              </button>
            )}

            <button
              type="button"
              data-testid="hud-dau-companion-btn"
              onClick={() => setDauHelpOpen(true)}
              title="Hỏi DẤU (phím H)"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5a237]/65 bg-[#284e40] px-2.5 py-1.5 text-xs font-bold text-[#f8f1dd] shadow-md transition hover:bg-[#336453] cursor-pointer"
            >
              <img
                src={dauRobotArt}
                alt=""
                className="h-5 w-5 rounded-full border border-[#e5a237]/70 object-cover"
              />
              <span>DẤU (H)</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(ROUTES.STUDENT_CHARACTER)}
              title="Đổi trang phục & nhân vật"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#dec89c] bg-[#f8f1dd] px-2.5 py-2 text-xs font-bold text-[#3f2e17] shadow-md transition hover:bg-[#ede0be] cursor-pointer"
            >
              <Shirt className="h-3.5 w-3.5 text-[#b67a1c]" aria-hidden="true" />
              <span className="hidden sm:inline">Tủ đồ</span>
            </button>

            {zone === 'courtyard' && !reducedMotion && (
              <button
                type="button"
                data-testid="hud-replay-cinematic-btn"
                onClick={() => {
                  setCinematicShotIdx(0);
                  setCinematicActive(true);
                }}
                title="Xem lại cảnh giới thiệu trường"
                className="inline-flex items-center rounded-xl border border-[#dec89c] bg-[#f8f1dd] px-2.5 py-2 text-xs font-bold text-[#3f2e17] shadow-md transition hover:bg-[#ede0be] cursor-pointer"
              >
                <Film className="h-3.5 w-3.5 text-[#284e40]" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setReducedMotion(!reducedMotion)}
              aria-pressed={reducedMotion}
              title="Giảm chuyển động"
              className="inline-flex items-center rounded-xl border border-[#dec89c] bg-[#f8f1dd] px-2.5 py-2 text-xs font-bold text-[#3f2e17] shadow-md transition hover:bg-[#ede0be] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#b67a1c]" aria-hidden="true" />
            </button>
          </div>

          {/* Bottom-Center Contextual Proximity Interaction Prompt */}
          {nearby && !isUiModalOpen && (
            <div className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2">
              <button
                type="button"
                data-testid={`interact-prompt-${nearby.id}`}
                onClick={() => openTargetInteractionRef.current(nearby.id)}
                className="inline-flex items-center gap-2.5 rounded-2xl border-2 border-[#e5a237] bg-[#284e40] px-4 py-2.5 text-xs font-bold text-[#f8f1dd] shadow-xl transition hover:bg-[#336453] cursor-pointer sm:text-sm"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#e5a237] text-xs font-extrabold text-[#2b1804]">
                  E
                </span>
                <span>{nearby.label}</span>
                <span className="text-[#f3ca74]">· {nearby.actionPrompt}</span>
              </button>
            </div>
          )}

          {/* Subtle Control Hint (Desktop) */}
          {!nearby && !isUiModalOpen && !hydrating && (
            <div className="pointer-events-none fixed bottom-3 left-3 z-20 hidden rounded-xl border border-[#dec89c]/85 bg-[#f8f1dd]/92 px-3 py-1.5 text-[11px] font-semibold text-[#5a4526] shadow-xs sm:block">
              Di chuyển: WASD / Phím mũi tên hoặc chạm lên sàn · Đi qua cửa để chuyển khu vực · H: Hỏi DẤU
            </div>
          )}

          {/* Compact Mobile Touch D-Pad (small screens only) */}
          {!isUiModalOpen && (
            <div
              aria-label="Điều khiển di chuyển cảm ứng"
              className="fixed right-3 bottom-4 z-20 grid grid-cols-3 gap-1 sm:hidden"
            >
              <div />
              <button
                type="button"
                aria-label="Đi lên"
                {...bindTouchKey('ArrowUp')}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dec89c] bg-[#284e40]/88 text-[#f8f1dd] active:bg-[#e5a237] active:text-[#281606]"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Đi trái"
                {...bindTouchKey('ArrowLeft')}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dec89c] bg-[#284e40]/88 text-[#f8f1dd] active:bg-[#e5a237] active:text-[#281606]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Đi xuống"
                {...bindTouchKey('ArrowDown')}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dec89c] bg-[#284e40]/88 text-[#f8f1dd] active:bg-[#e5a237] active:text-[#281606]"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Đi phải"
                {...bindTouchKey('ArrowRight')}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dec89c] bg-[#284e40]/88 text-[#f8f1dd] active:bg-[#e5a237] active:text-[#281606]"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Subtle Toast */}
      {toastText && (
        <div
          role="status"
          className="fixed bottom-16 left-1/2 z-40 -translate-x-1/2 rounded-xl border border-[#e5a237] bg-[#284e40] px-4 py-2 text-xs font-semibold text-[#f8f1dd] shadow-lg"
        >
          {toastText}
        </div>
      )}

      {/* ==================== SCENE 06: ROBOT DẤU 4-LINE INTRO DIALOGUE (§15) ==================== */}
      {activeDauLine && (
        <div
          role="dialog"
          aria-label="Lời chào từ robot đồng hành DẤU"
          data-testid="dau-intro-dialog"
          className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-2xl rounded-2xl border-2 border-[#e5a237] bg-[#f8f1dd] p-4 text-[#241a0d] shadow-2xl sm:p-5"
        >
          <div className="flex items-start gap-3.5">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-[#e5a237] bg-[#183b2f] shadow-sm">
              <img src={dauRobotArt} alt="Robot DẤU" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-[#284e40]">
                    {DAU_COMPANION_IDENTITY.name}
                  </p>
                  <p className="text-[11px] font-semibold text-[#714b32]">
                    {DAU_COMPANION_IDENTITY.title}
                  </p>
                </div>
                <span className="rounded-lg bg-[#ecdfc2] px-2 py-0.5 text-[11px] font-bold text-[#6c5229]">
                  {(dauIntroIndex ?? 0) + 1}/{DAU_INTRO_SCRIPT.length}
                </span>
              </div>

              <p className="mt-2 text-sm leading-relaxed font-medium text-[#2c2011]">
                {activeDauLine.text}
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
                    const next = (dauIntroIndex ?? 0) + 1;
                    if (next < DAU_INTRO_SCRIPT.length) {
                      setDauIntroIndex(next);
                    } else {
                      setDauIntroIndex(null);
                    }
                  }}
                  className="rounded-xl bg-[#284e40] px-4 py-1.5 text-xs font-bold text-[#f8f1dd] shadow-xs hover:bg-[#346553] cursor-pointer"
                >
                  {(dauIntroIndex ?? 0) + 1 < DAU_INTRO_SCRIPT.length ? 'Tiếp tục' : 'Bắt đầu khám phá'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DẤU ON-DEMAND HELPER MODAL (KEY H) ==================== */}
      {dauHelpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="dau-help-modal"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1c16]/55 p-4 sm:items-center"
          onClick={() => setDauHelpOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border-2 border-[#e5a237] bg-[#f8f1dd] p-5 text-[#241a0d] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 overflow-hidden rounded-xl border-2 border-[#e5a237] bg-[#183b2f]">
                  <img src={dauRobotArt} alt="Robot DẤU" className="h-full w-full object-cover" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#284e40]">
                    {DAU_COMPANION_IDENTITY.name} · {dauHint.title}
                  </h2>
                  <p className="text-[11px] font-medium text-[#714b32]">
                    {DAU_COMPANION_IDENTITY.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDauHelpOpen(false)}
                aria-label="Đóng gợi ý"
                className="rounded-lg p-1.5 text-[#6d5736] hover:bg-[#ecdfc2] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#312414]">{dauHint.message}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {!schoolProgress.schoolIntroCompleted && zone === 'courtyard' && (
                <button
                  type="button"
                  data-testid="dau-walk-teacher-btn"
                  onClick={() => {
                    setDauHelpOpen(false);
                    playerRef.current.target = { x: 43, y: 74 };
                    playerRef.current.autoInteractTarget = 'teacher';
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
          className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-2xl rounded-2xl border-2 border-[#e5a237] bg-[#f8f1dd] p-4 text-[#241a0d] shadow-2xl sm:p-5"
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
                setTeacherGesture('IDLE');
              }}
              className="rounded-xl border border-[#dfd0b1] bg-white px-3 py-1.5 text-xs font-bold text-[#5d4728] hover:bg-[#f2e7cc] cursor-pointer"
            >
              Để sau
            </button>
            <button
              type="button"
              data-testid="teacher-dialogue-next-btn"
              onClick={() => void handleAdvanceTeacherDialogue()}
              className="rounded-xl bg-[#284e40] px-4 py-2 text-xs font-bold text-[#f8f1dd] shadow-xs hover:bg-[#346553] cursor-pointer"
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
            setLibrarianGesture('IDLE');
          }}
        />
      )}

      {/* ==================== SECONDARY LANDMARK INSPECTION MODAL ==================== */}
      {activeLandmarkCard && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1c16]/55 p-4"
          onClick={() => setActiveLandmarkCard(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border-2 border-[#e5a237] bg-[#f8f1dd] p-5 text-[#241a0d] shadow-2xl"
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

      {/* ==================== PASSPORT REVEAL & BOOK VIEWER (SCENE 11) ==================== */}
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
