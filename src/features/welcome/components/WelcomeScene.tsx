import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Box,
  Compass,
  GraduationCap,
  LogIn,
  LogOut,
  MapPin,
  ScrollText,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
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

const HERO_HIGHLIGHTS = [
  { icon: Compass, label: 'Phiêu lưu 2.5D trực quan' },
  { icon: ScrollText, label: 'Hộ chiếu Di sản số' },
  { icon: GraduationCap, label: 'Lớp học & Học liệu 5K' },
] as const;

const AMBIENT_MOTES = [
  { top: '18%', left: '16%', size: 8, delay: '0s', duration: '9s' },
  { top: '26%', left: '78%', size: 6, delay: '1.8s', duration: '11s' },
  { top: '42%', left: '28%', size: 5, delay: '3.2s', duration: '10s' },
  { top: '34%', left: '66%', size: 7, delay: '0.9s', duration: '12s' },
  { top: '54%', left: '84%', size: 6, delay: '2.4s', duration: '9.5s' },
] as const;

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
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#19332a] text-[#f8f1dd]"
    >
      {/* LAYER 00: Generalized Vietnamese Scenic Nature Backdrop (Zero Đại Nội / Zero Ngọ Môn) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={scenicVietnamBackdrop}
          alt="Cảnh quan thiên nhiên Việt Nam mở ra hành trình khám phá"
          className="h-full w-full scale-[1.01] object-cover object-center"
        />

        {/* Cinematic atmospheric depth & readability scrims */}
        <div
          className={`absolute inset-x-0 top-0 h-[54%] bg-gradient-to-b from-[#0f261e]/74 via-[#18372c]/34 to-transparent ${
            reducedMotion ? '' : 'animate-[pulse_10s_ease-in-out_infinite]'
          }`}
        />
        <div className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-[#0f221b]/84 via-[#172e25]/30 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_26%,rgba(252,235,186,0.16)_0%,transparent_54%),radial-gradient(circle_at_50%_50%,transparent_58%,rgba(11,24,19,0.36)_100%)]" />

        {/* Subtle warm morning sunbeam & ambient golden dust motes */}
        {!reducedMotion && (
          <>
            <div className="welcome-sunbeams opacity-70" />
            {AMBIENT_MOTES.map((mote, index) => (
              <span
                key={index}
                className="welcome-mote"
                style={{
                  top: mote.top,
                  left: mote.left,
                  width: `${mote.size}px`,
                  height: `${mote.size}px`,
                  animationDelay: mote.delay,
                  animationDuration: mote.duration,
                }}
              />
            ))}
          </>
        )}
      </div>

      {/* LAYER 01: Frosted Glass Top Navigation Bar */}
      <header className="relative z-20 mx-auto w-full max-w-[1360px] px-4 pt-3.5 sm:px-8 sm:pt-5">
        <div className="hf-glass-dark flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 sm:px-5 sm:py-3">
          <Link to={ROUTES.HOME} className="min-w-0 shrink transition-opacity hover:opacity-95">
            <BrandIdentity variant="compact" tone="light" className="min-w-0 shrink" />
          </Link>

          <nav
            aria-label="Điều hướng nhanh"
            className="hidden items-center gap-1 md:flex"
          >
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

      {/* LAYER 02: Center-Upper Cinematic Hero Lockup (Sitting in Calm Sky Negative Space) */}
      <section
        aria-label="Giới thiệu Dấu Chân Di Sản"
        className="relative z-20 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-start px-5 pt-6 pb-52 text-center sm:pt-10 sm:pb-60"
      >
        {/* Subtle Heritage Edition Badge */}
        <div className="hf-fade-up mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#f6d98c]/35 bg-[#122921]/55 px-4 py-1 text-[11px] font-semibold tracking-[0.14em] text-[#f7dca0] uppercase shadow-sm backdrop-blur-md">
          <MapPin className="h-3.5 w-3.5 text-[#f2be54]" aria-hidden="true" />
          <span>Hành trình Giáo dục Di sản Số • Việt Nam</span>
        </div>

        <div className="hf-fade-up">
          <BrandIdentity
            variant="hero"
            tone="light"
            subtitle={`“${WELCOME_CONFIG.subtitleBanner}”`}
          />
        </div>

        {/* Dual Tactile Hero CTAs */}
        <div className="hf-fade-up-delay-1 mt-7 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            data-testid="welcome-start-cta"
            data-start="true"
            onClick={handleStartJourney}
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

        {/* Refined Heritage Highlights Strip */}
        <div className="hf-fade-up-delay-2 mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          {HERO_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#f8f1dd]/18 bg-[#12271f]/46 px-3.5 py-1.5 text-[11px] font-semibold text-[#f3e9d3] backdrop-blur-md sm:text-xs"
              >
                <Icon className="h-3.5 w-3.5 text-[#f2c46d]" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
            );
          })}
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
            <div className="absolute right-8 bottom-2 left-8 h-8 rounded-[100%] bg-[#0e1c17]/55 blur-md" />
            <img
              src="/assets/welcome/explorer-duo.png"
              alt="Hai học sinh khám phá Dấu Chân Di Sản"
              className={`relative h-[220px] w-auto object-contain drop-shadow-[0_16px_28px_rgba(12,24,18,0.48)] select-none sm:h-[295px] lg:h-[350px] ${
                reducedMotion ? '' : 'welcome-character-idle'
              }`}
            />
          </div>
        )}
      </div>

      {/* LAYER 04: Quiet Right-Aligned Frosted Footer (Zero Overlap With Bottom-Left Character) */}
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
