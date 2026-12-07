import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Box, LogIn, LogOut, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { BrandIdentity } from '../../../components/brand/BrandIdentity';
import { CharacterViewer } from '../../../components/character';
import { ROUTES } from '../../../constants/routes';
import { PassportStatus } from '../../../domain/types/enums';
import scenicVietnamBackdrop from '../../../assets/images/welcome_vietnam_scenic_1796363505914.jpg';
import { useAuth } from '../../auth';
import { useCharacterStore } from '../../../stores/characterStore';
import { useJourneyStore } from '../../../stores/journeyStore';
import { usePassportStore } from '../../../stores/passportStore';
import { useUIStore } from '../../../stores/uiStore';
import { characterLoader } from '../../../systems/character';
import { WELCOME_CONFIG } from '../config/welcome.config';
import { resolveExploreDestination } from '../utils/welcomeNavigation';

/**
 * SC-01 — Restored Cinematic Stylized Realistic Welcome Screen (Total Visual Recovery 2.0 §09).
 * - Uses generalized sunlit Vietnamese natural scenery (STRICTLY NO Đại Nội / Ngọ Môn on Homepage).
 * - Zero heavy WebGL / Three.js engine loaded on Homepage; crisp 2.5D layered composition.
 * - Exact required branding & copy: DẤU CHÂN DI SẢN, “Mỗi bước chân, một câu chuyện lịch sử.”,
 *   CTA "Bắt đầu hành trình" -> /auth Role Selection, subtle footer link to /admin/login.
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
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#1e3a30] text-[#f8f1dd]"
    >
      {/* LAYER 00: Generalized Vietnamese Scenic Nature Backdrop (Zero Đại Nội / Zero Ngọ Môn) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={scenicVietnamBackdrop}
          alt="Cảnh quan thiên nhiên Việt Nam mở ra hành trình khám phá"
          className="h-full w-full object-cover object-center"
        />

        {/* Subtle atmospheric sunlight glow & calm readability scrims (no backdrop distortion) */}
        <div
          className={`absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-[#163329]/62 via-[#1b3a2f]/26 to-transparent ${
            reducedMotion ? '' : 'animate-[pulse_9s_ease-in-out_infinite]'
          }`}
        />
        <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[#162b23]/78 via-[#1b3329]/24 to-transparent" />

        {/* Subtle drifting morning sunbeam accent */}
        {!reducedMotion && (
          <div className="absolute top-0 left-1/4 h-[52%] w-[48%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(248,241,221,0.16)_0%,transparent_72%)] opacity-80" />
        )}
      </div>

      {/* LAYER 01: Minimal Top Navigation Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1360px] items-center justify-between gap-2 px-4 py-3.5 sm:px-8 sm:py-5">
        <BrandIdentity variant="compact" tone="light" className="min-w-0 shrink" />

        <div className="flex shrink-0 items-center gap-2">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={handleStartJourney}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5a237]/65 bg-[#284e40]/92 px-3 py-2 text-xs font-bold text-[#f8f1dd] shadow-sm transition hover:bg-[#336251] cursor-pointer sm:gap-2 sm:px-3.5"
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#f8f1dd]/25 bg-[#1b2f28]/85 px-2.5 py-2 text-xs font-semibold text-[#f3e8d2] transition hover:bg-[#284239] cursor-pointer sm:px-3"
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
              className="inline-flex items-center gap-2 rounded-xl border border-[#e5a237]/70 bg-[#284e40]/88 px-4 py-2 text-xs font-bold text-[#f8f1dd] shadow-sm transition hover:bg-[#336352] cursor-pointer sm:text-sm"
            >
              <LogIn className="h-4 w-4 text-[#f3ca74]" aria-hidden="true" />
              <span>Đăng nhập</span>
            </button>
          )}
        </div>
      </header>

      {/* LAYER 02: Center-Upper Cinematic Hero Lockup (Sitting in Calm Sky Negative Space) */}
      <section
        aria-label="Giới thiệu Dấu Chân Di Sản"
        className="relative z-20 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-start px-5 pt-4 pb-52 text-center sm:pt-8 sm:pb-60"
      >
        <BrandIdentity
          variant="hero"
          tone="light"
          subtitle={`“${WELCOME_CONFIG.subtitleBanner}”`}
        />

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-testid="welcome-start-cta"
            data-start="true"
            onClick={handleStartJourney}
            className="group inline-flex items-center gap-2.5 rounded-2xl border border-[#f8df9c] bg-gradient-to-b from-[#efb447] via-[#e5a237] to-[#c98420] px-7 py-3.5 text-sm font-extrabold tracking-wide text-[#2d1806] shadow-[0_12px_28px_rgba(18,24,18,0.42)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 cursor-pointer sm:px-9 sm:py-4 sm:text-base"
          >
            <span>{isAuthenticated ? 'Tiếp tục hành trình' : WELCOME_CONFIG.primaryCtaLabel}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-1 sm:h-5 sm:w-5"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      {/* LAYER 03: Live 3D Male Student GLB (when binary GLB exists) OR Clean Illustrated Explorer Duo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-10 flex w-full justify-center sm:justify-start sm:pl-6 lg:pl-14"
      >
        {hasCanonical3DGlb ? (
          <div className="relative h-[260px] w-[260px] sm:h-[340px] sm:w-[320px] lg:h-[400px] lg:w-[360px]">
            <CharacterViewer
              activeState="idle"
              cameraPresetId="front_45"
              transparentBackground
              enableOrbit={false}
              enablePointerLook={!reducedMotion}
            />
          </div>
        ) : (
          <div className="relative flex items-end">
            {/* Natural ground contact shadow */}
            <div className="absolute right-8 bottom-2 left-8 h-7 rounded-[100%] bg-[#13221c]/45 blur-md" />
            <img
              src="/assets/welcome/explorer-duo.png"
              alt="Hai học sinh khám phá Dấu Chân Di Sản"
              className={`relative h-[220px] w-auto object-contain drop-shadow-[0_14px_24px_rgba(16,28,22,0.42)] select-none sm:h-[290px] lg:h-[340px] ${
                reducedMotion ? '' : 'transition-transform duration-700'
              }`}
            />
          </div>
        )}
      </div>

      {/* LAYER 04: Quiet Right-Aligned Footer (Zero Overlap With Bottom-Left Character) */}
      <footer className="relative z-20 mx-auto flex w-full max-w-[1360px] items-center justify-end gap-2 px-4 py-3.5 text-xs sm:px-8 sm:py-4">
        <Link
          to={ROUTES.CHARACTER_TEST}
          data-testid="welcome-character-test-link"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#f8f1dd]/20 bg-[#172c24]/82 px-3 py-1.5 text-[11px] font-semibold text-[#e8dec6] transition hover:border-[#e5a237]/50 hover:bg-[#223e33] hover:text-[#fffaf0]"
        >
          <Box className="h-3.5 w-3.5 text-[#e5a237]" aria-hidden="true" />
          <span>Kiểm thử 3D</span>
        </Link>

        <Link
          to={ROUTES.ADMIN_LOGIN}
          data-testid="welcome-admin-link"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#f8f1dd]/20 bg-[#172c24]/82 px-3 py-1.5 text-[11px] font-semibold text-[#e8dec6] transition hover:border-[#e5a237]/50 hover:bg-[#223e33] hover:text-[#fffaf0]"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#e5a237]" aria-hidden="true" />
          <span>Quản trị hệ thống</span>
        </Link>

        <button
          type="button"
          onClick={() => setReducedMotion(!reducedMotion)}
          aria-pressed={reducedMotion}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#f8f1dd]/20 bg-[#172c24]/82 px-3 py-1.5 text-[11px] font-semibold text-[#e8dec6] transition hover:bg-[#223e33]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#e5a237]" aria-hidden="true" />
          <span>{reducedMotion ? 'Chuyển động: Tĩnh' : 'Chuyển động: Sống động'}</span>
        </button>
      </footer>
    </main>
  );
}
