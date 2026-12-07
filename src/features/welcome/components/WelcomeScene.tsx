import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Box,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { BrandIdentity } from '../../../components/brand/BrandIdentity';
import { CharacterViewer } from '../../../components/character';
import { ROUTES } from '../../../constants/routes';
import { CharacterGender, PassportStatus } from '../../../domain/types/enums';
import scenicVietnamBackdrop from '../../../assets/images/welcome_vietnam_scenic_1796363505914.jpg';
import { useAuth } from '../../auth';
import { CharacterRenderer } from '../../character/components/CharacterRenderer';
import { useCharacterStore } from '../../../stores/characterStore';
import { useJourneyStore } from '../../../stores/journeyStore';
import { usePassportStore } from '../../../stores/passportStore';
import { useUIStore } from '../../../stores/uiStore';
import { characterLoader } from '../../../systems/character';
import { WELCOME_CONFIG } from '../config/welcome.config';
import { resolveExploreDestination } from '../utils/welcomeNavigation';

const WELCOME_BOY_CONFIG = {
  gender: CharacterGender.MALE,
  skinToneId: 'skin_natural' as const,
  hairColorId: 'hair_chestnut' as const,
  faceId: 'face_cheerful' as const,
  outfitId: 'uniform_default' as const,
  accessoryIds: ['acc_backpack', 'acc_camera'],
  displayName: 'Nam sinh',
};

const WELCOME_GIRL_CONFIG = {
  gender: CharacterGender.FEMALE,
  skinToneId: 'skin_bright' as const,
  hairColorId: 'hair_dark_espresso' as const,
  faceId: 'face_curious' as const,
  outfitId: 'uniform_default' as const,
  accessoryIds: ['acc_crossbody_bag'],
  displayName: 'Nữ sinh',
};

/**
 * SC-01 — Cinematic Heritage Adventure Welcome Screen (Visual Upgrade V2.0 §X Map 01).
 * - Generalized sunlit Vietnamese landscape with drifting clouds & subtle foliage sway (ZERO Đại Nội/Ngọ Môn).
 * - Full-body articulated explorer duo with real natural blinking, look-around gaze, and greeting wave on CTA hover
 *   (or live Three.js GLB model when canonical GLB assets are installed) — ZERO whole-body scaleY breathing.
 * - Clean uncluttered sky composition: no promotional badge/card clutter over the scenery.
 */
export function WelcomeScene() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { authStatus, role, displayName, signOut } = useAuth();
  const characterInitialized = useCharacterStore((s) => s.isInitialized);
  const passportStatus = usePassportStore((s) => s.passportStatus);
  const lastVisitedRoute = useJourneyStore((s) => s.lastVisitedRoute);
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const setReducedMotion = useUIStore((s) => s.setReducedMotion);

  const [ctaHovered, setCtaHovered] = useState(false);

  const resolveUserNextDestination = useCallback(() => {
    return resolveExploreDestination({
      authStatus,
      role,
      characterInitialized,
      passportStatus: passportStatus ?? PassportStatus.NOT_ISSUED,
      lastVisitedRoute,
    });
  }, [authStatus, role, characterInitialized, passportStatus, lastVisitedRoute]);

  const handleStartJourney = useCallback(() => {
    navigate(resolveUserNextDestination());
  }, [navigate, resolveUserNextDestination]);

  const handleGoLogin = useCallback(() => {
    navigate(ROUTES.AUTH);
  }, [navigate]);

  const [hasCanonical3DGlb, setHasCanonical3DGlb] = useState(false);

  useEffect(() => {
    let active = true;
    void characterLoader.probeCanonicalMaleAssets().then((result) => {
      if (active) setHasCanonical3DGlb(result.anyModelAvailable);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (searchParams.get('autostart') === '1') {
      navigate(resolveUserNextDestination(), { replace: true });
    }
  }, [searchParams, navigate, resolveUserNextDestination]);

  const isAuthenticated = authStatus === 'AUTHENTICATED';

  return (
    <main
      data-testid="welcome-scene"
      data-scene-id="SC-01"
      data-render-tech="2.5D_LAYERED_ILLUSTRATION"
      data-scene-mode={WELCOME_CONFIG.mode}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#19332a] text-[#f8f1dd]"
    >
      {/* LAYER 00: Sunlit Vietnamese Scenic Nature World + Drifting Clouds & Gentle Foreground Foliage */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={scenicVietnamBackdrop}
          alt="Cảnh quan thiên nhiên Việt Nam mở ra hành trình khám phá"
          className="h-full w-full object-cover object-center"
        />

        {/* Calm readability scrims preserving natural daylight colors */}
        <div className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-[#0f261e]/68 via-[#18372c]/26 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[#0f221b]/82 via-[#172e25]/24 to-transparent" />

        {/* Subtle drifting sky clouds & soft morning light */}
        {!reducedMotion && (
          <>
            <div className="welcome-cloud welcome-cloud--one" />
            <div className="welcome-cloud welcome-cloud--two" />
            <div className="welcome-cloud welcome-cloud--three" />
            <div className="welcome-sunbeams opacity-65" />
          </>
        )}

        {/* Gently swaying foreground leaves (top-left) for environmental depth */}
        <img
          src="/assets/welcome/leaves-top-left.png"
          alt=""
          className={`absolute -top-2 -left-2 w-[clamp(110px,15vw,220px)] opacity-85 select-none ${
            reducedMotion ? '' : 'welcome-leaves-sway'
          }`}
        />
      </div>

      {/* LAYER 01: Refined Minimal Top Navigation Bar */}
      <header className="relative z-20 mx-auto w-full max-w-[1360px] px-4 pt-3.5 sm:px-8 sm:pt-5">
        <div className="hf-glass-dark flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 sm:px-5 sm:py-3">
          <Link to={ROUTES.HOME} className="min-w-0 shrink transition-opacity hover:opacity-95">
            <BrandIdentity variant="compact" tone="light" className="min-w-0 shrink" />
          </Link>

          <nav aria-label="Điều hướng nhanh" className="hidden items-center gap-1 md:flex">
            <Link
              to={ROUTES.ABOUT}
              className="rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[#f3e8d0]/90 transition hover:bg-[#fffaf0]/12 hover:text-[#fffaf0]"
            >
              Giới thiệu
            </Link>
            <Link
              to={ROUTES.GUIDE}
              className="rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[#f3e8d0]/90 transition hover:bg-[#fffaf0]/12 hover:text-[#fffaf0]"
            >
              Hướng dẫn
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={handleStartJourney}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#f2cf83]/60 bg-gradient-to-b from-[#2e5d4c] to-[#214538] px-3 py-2 text-xs font-bold text-[#fffaf0] shadow-sm transition hover:brightness-110 sm:gap-2 sm:px-4"
                >
                  <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#f3ca74]" aria-hidden="true" />
                  <span className="max-w-[100px] truncate sm:max-w-[160px]">
                    {displayName || 'Tiếp tục'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label="Đăng xuất"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#f8f1dd]/22 bg-[#162a23]/80 px-2.5 py-2 text-xs font-semibold text-[#f3e8d2] transition hover:bg-[#244036] sm:px-3"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Đăng xuất</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                data-testid="welcome-login-btn"
                onClick={handleGoLogin}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#f2cf83]/65 bg-gradient-to-b from-[#2f604e] to-[#214638] px-4 py-2 text-xs font-bold text-[#fffaf0] shadow-[0_4px_14px_rgba(9,20,16,0.28)] transition hover:-translate-y-0.5 hover:brightness-110 sm:text-sm"
              >
                <LogIn className="h-4 w-4 text-[#f5cf7a]" aria-hidden="true" />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* LAYER 02: Clean Uncluttered Center-Upper Hero Title & Primary Action */}
      <section
        aria-label="Giới thiệu Dấu Chân Di Sản"
        className="relative z-20 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-start px-5 pt-7 pb-56 text-center sm:pt-11 sm:pb-64"
      >
        <div className="hf-fade-up">
          <BrandIdentity
            variant="hero"
            tone="light"
            subtitle={`“${WELCOME_CONFIG.subtitleBanner}”`}
          />
        </div>

        <div className="hf-fade-up-delay-1 mt-7 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            data-testid="welcome-start-cta"
            data-start="true"
            onClick={handleStartJourney}
            onMouseEnter={() => setCtaHovered(true)}
            onMouseLeave={() => setCtaHovered(false)}
            onFocus={() => setCtaHovered(true)}
            onBlur={() => setCtaHovered(false)}
            className="hf-gold-cta group inline-flex cursor-pointer items-center gap-2.5 rounded-2xl px-7 py-3.5 text-sm font-extrabold tracking-wide sm:px-9 sm:py-4 sm:text-base"
          >
            <span>{isAuthenticated ? 'Tiếp tục hành trình' : WELCOME_CONFIG.primaryCtaLabel}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 sm:h-5 sm:w-5"
              aria-hidden="true"
            />
          </button>

          <Link
            to={ROUTES.ABOUT}
            className="hf-glass-pill inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 text-xs font-bold tracking-wide text-[#fff8e7] transition duration-200 hover:-translate-y-0.5 hover:border-[#f6d98c]/55 hover:bg-[#1c3c30]/75 sm:px-6 sm:py-4 sm:text-sm"
          >
            <BookOpen className="h-4 w-4 text-[#f2c46d]" aria-hidden="true" />
            <span>{WELCOME_CONFIG.secondaryCtaLabel}</span>
          </Link>
        </div>
      </section>

      {/* LAYER 03: Live 3D Male Student GLB (when installed) OR Articulated Full-Body THCS Explorer Duo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-10 flex w-full justify-center sm:justify-start sm:pl-6 lg:pl-14"
      >
        {hasCanonical3DGlb ? (
          <div className="relative h-[270px] w-[270px] sm:h-[350px] sm:w-[330px] lg:h-[410px] lg:w-[370px]">
            <CharacterViewer
              activeState={ctaHovered ? 'wave' : 'idle'}
              cameraPresetId="front_45"
              transparentBackground
              enableOrbit={false}
              enablePointerLook={!reducedMotion}
            />
          </div>
        ) : (
          <div className="relative flex items-end pb-1">
            {/* Natural grounded contact shadow */}
            <div className="absolute right-6 bottom-2 left-6 h-8 rounded-[100%] bg-[#0c1a15]/55 blur-md" />
            <div className="relative -mr-10 h-[230px] w-[150px] drop-shadow-[0_14px_24px_rgba(12,24,18,0.45)] sm:-mr-12 sm:h-[300px] sm:w-[195px] lg:h-[350px] lg:w-[228px]">
              <CharacterRenderer
                config={WELCOME_BOY_CONFIG}
                rigOverride="boy"
                animationState={ctaHovered ? 'WAVE' : 'IDLE'}
                reducedMotion={reducedMotion}
                showShadow={false}
                size="fill"
                className="h-full w-full"
              />
            </div>
            <div className="relative z-10 h-[222px] w-[144px] drop-shadow-[0_14px_24px_rgba(12,24,18,0.45)] sm:h-[288px] sm:w-[186px] lg:h-[336px] lg:w-[218px]">
              <CharacterRenderer
                config={WELCOME_GIRL_CONFIG}
                rigOverride="girl"
                animationState={ctaHovered ? 'WAVE' : 'IDLE'}
                reducedMotion={reducedMotion}
                showShadow={false}
                size="fill"
                className="h-full w-full"
              />
            </div>
          </div>
        )}
      </div>

      {/* LAYER 04: Quiet Right-Aligned Footer (Zero Overlap With Bottom-Left Characters) */}
      <footer className="relative z-20 mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-end gap-2 px-4 py-3.5 text-xs sm:px-8 sm:py-4">
        <Link
          to={ROUTES.CHARACTER_TEST}
          data-testid="welcome-character-test-link"
          className="hf-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-[#efe6d2] transition hover:border-[#e5a237]/55 hover:bg-[#1e3c31]/80 hover:text-[#fffaf0]"
        >
          <Box className="h-3.5 w-3.5 text-[#f2c46d]" aria-hidden="true" />
          <span>Kiểm thử 3D</span>
        </Link>

        <Link
          to={ROUTES.ADMIN_LOGIN}
          data-testid="welcome-admin-link"
          className="hf-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-[#efe6d2] transition hover:border-[#e5a237]/55 hover:bg-[#1e3c31]/80 hover:text-[#fffaf0]"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#f2c46d]" aria-hidden="true" />
          <span>Quản trị hệ thống</span>
        </Link>

        <button
          type="button"
          onClick={() => setReducedMotion(!reducedMotion)}
          aria-pressed={reducedMotion}
          className="hf-glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-[#efe6d2] transition hover:border-[#e5a237]/55 hover:bg-[#1e3c31]/80 hover:text-[#fffaf0]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#f2c46d]" aria-hidden="true" />
          <span>{reducedMotion ? 'Chuyển động: Tĩnh' : 'Chuyển động: Sống động'}</span>
        </button>
      </footer>
    </main>
  );
}
