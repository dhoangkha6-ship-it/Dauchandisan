import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Compass,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Volume2,
  VolumeX,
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
import { FeatureShowcasePanel } from './FeatureShowcasePanel';

const WELCOME_BOY_CONFIG = {
  gender: CharacterGender.MALE,
  skinToneId: 'skin_natural' as const,
  hairColorId: 'hair_dark_espresso' as const,
  faceId: 'face_cheerful' as const,
  outfitId: 'uniform_default' as const,
  accessoryIds: ['acc_backpack'],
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
 * SC-01 — V4.0 Premium Educational Adventure Welcome Screen.
 * - Fullscreen 16:9 layered scenic Vietnamese river & mountain landscape (ZERO Đại Nội, ZERO FPT School, ZERO map).
 * - Clean top navigation bar with brand, Trang chủ / Giới thiệu / Hướng dẫn / Khám phá tính năng, sound & motion controls.
 * - Prominent Vietnamese serif hero title ("DẤU CHÂN DI SẢN") + tagline ("Mỗi bước chân, một câu chuyện lịch sử.").
 * - Grounded articulated student explorer duo (male & female) with natural blink/wave/smile (zero scaleY distortion).
 * - Right-docked interactive Feature Showcase Panel highlighting 6 core capabilities honestly.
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
  const audioSettings = useUIStore((s) => s.audioSettings);
  const updateAudioSettings = useUIStore((s) => s.updateAudioSettings);

  const [ctaHovered, setCtaHovered] = useState(false);
  const [highlightFeatures, setHighlightFeatures] = useState(false);
  const [hasCanonical3DGlb, setHasCanonical3DGlb] = useState(false);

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
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#163027] text-[#f8f1dd]"
    >
      {/* LAYERS 01–04: Sunlit Vietnamese Scenic River & Mountain Landscape (ZERO Đại Nội / ZERO blurry foreground leaves) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={scenicVietnamBackdrop}
          alt="Cảnh quan thiên nhiên mở ra hành trình khám phá Dấu Chân Di Sản"
          className="h-full w-full object-cover object-center"
        />

        {/* Balanced atmospheric depth & readability scrims (restrained, no heavy glow) */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0e241c]/74 via-[#143026]/38 to-[#0e231b]/58" />
        <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#0d2019]/75 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0d1f18]/88 via-[#122921]/35 to-transparent" />

        {/* Subtle drifting sky clouds */}
        {!reducedMotion && (
          <>
            <div className="welcome-cloud welcome-cloud--one opacity-70" />
            <div className="welcome-cloud welcome-cloud--two opacity-65" />
          </>
        )}
      </div>

      {/* LAYER 08A: Clean Compact Game Navigation Bar */}
      <header className="relative z-30 mx-auto w-full max-w-[1380px] px-4 pt-3.5 sm:px-8 sm:pt-5">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#f2e2be]/18 bg-[#10271f]/86 px-3.5 py-2.5 shadow-[0_8px_24px_rgba(7,18,14,0.32)] backdrop-blur-md sm:px-5">
          <Link to={ROUTES.HOME} className="min-w-0 shrink transition-opacity hover:opacity-95">
            <BrandIdentity variant="compact" tone="light" className="min-w-0 shrink" />
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
            <Link
              to={ROUTES.HOME}
              className="rounded-xl bg-[#fffaf0]/12 px-3 py-1.5 text-xs font-bold text-[#fffaf0]"
            >
              Trang chủ
            </Link>
            <Link
              to={ROUTES.ABOUT}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#ece2cc]/90 transition hover:bg-[#fffaf0]/10 hover:text-[#fffaf0]"
            >
              Giới thiệu
            </Link>
            <Link
              to={ROUTES.GUIDE}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#ece2cc]/90 transition hover:bg-[#fffaf0]/10 hover:text-[#fffaf0]"
            >
              Hướng dẫn
            </Link>
            <button
              type="button"
              onClick={() => {
                setHighlightFeatures(true);
                window.setTimeout(() => setHighlightFeatures(false), 1800);
              }}
              className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold text-[#f3cf7b] transition hover:bg-[#fffaf0]/10 hover:text-[#fff5d6]"
            >
              Khám phá tính năng
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Utility: Sound Toggle */}
            <button
              type="button"
              onClick={() => updateAudioSettings({ masterMuted: !audioSettings.masterMuted })}
              title={audioSettings.masterMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              aria-label={audioSettings.masterMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#f5e7c4]/20 bg-[#17352a]/80 text-[#efe4cc] transition hover:bg-[#224b3d] sm:flex"
            >
              {audioSettings.masterMuted ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#f2cf7b]" aria-hidden="true" />
              )}
            </button>

            {/* Utility: Reduced Motion Toggle */}
            <button
              type="button"
              onClick={() => setReducedMotion(!reducedMotion)}
              title={reducedMotion ? 'Bật chuyển động tự nhiên' : 'Giảm chuyển động'}
              aria-label={reducedMotion ? 'Bật chuyển động tự nhiên' : 'Giảm chuyển động'}
              className={`hidden h-8 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold transition sm:inline-flex ${
                reducedMotion
                  ? 'border-[#f0c05a]/65 bg-[#294d3f] text-[#fff6df]'
                  : 'border-[#f5e7c4]/20 bg-[#17352a]/80 text-[#efe4cc] hover:bg-[#224b3d]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#f2cf7b]" aria-hidden="true" />
              <span className="hidden xl:inline">{reducedMotion ? 'Giảm chuyển động' : 'Chuyển động'}</span>
            </button>

            {/* Auth / Continue Button */}
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={handleStartJourney}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e6be6c]/60 bg-[#235443] px-3 py-1.5 text-xs font-bold text-[#fffaf0] transition hover:bg-[#2c6652] sm:px-3.5"
                >
                  <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#f3ca74]" aria-hidden="true" />
                  <span className="max-w-[92px] truncate sm:max-w-[140px]">
                    {displayName || 'Tiếp tục'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label="Đăng xuất"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#f5e7c4]/20 bg-[#142c24] px-2.5 py-1.5 text-xs font-semibold text-[#ece2cc] transition hover:bg-[#204035]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            ) : (
              <button
                type="button"
                data-testid="welcome-login-btn"
                onClick={handleGoLogin}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e6be6c]/65 bg-[#235443] px-3.5 py-1.5 text-xs font-bold text-[#fffaf0] transition hover:bg-[#2c6652] sm:px-4"
              >
                <LogIn className="h-3.5 w-3.5 text-[#f3ca74]" aria-hidden="true" />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* LAYER 05–08B: Balanced 16:9 Main Stage — Left/Center Hero & Grounded Explorer Duo | Right Feature Showcase */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1380px] flex-1 flex-col justify-between gap-6 px-4 py-5 sm:px-8 lg:flex-row lg:items-center lg:py-4">
        {/* Left/Center Adventure Title, CTAs & Grounded Student Explorer Duo */}
        <section
          aria-label="Giới thiệu Dấu Chân Di Sản"
          className="flex flex-1 flex-col justify-between gap-6 lg:min-h-[540px] lg:pr-6"
        >
          {/* Upper Hero Title Block */}
          <div className="max-w-2xl pt-2 text-center lg:pt-4 lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e8c675]/40 bg-[#112921]/72 px-3.5 py-1 text-[11px] font-bold tracking-[0.14em] text-[#f3d184] uppercase">
              <Compass className="h-3.5 w-3.5 text-[#e8b349]" aria-hidden="true" />
              <span>Hành trình game giáo dục di sản Việt Nam</span>
            </span>

            <h1
              className="mt-3 text-4xl leading-[1.12] font-bold tracking-tight text-[#fffaf0] drop-shadow-[0_3px_14px_rgba(7,18,14,0.6)] sm:text-5xl lg:text-[58px]"
              style={{ fontFamily: "'Lora', 'Noto Serif', Georgia, serif" }}
            >
              DẤU CHÂN DI SẢN
            </h1>

            <p
              className="mt-2.5 text-base font-medium text-[#f3e6ca] drop-shadow-[0_2px_8px_rgba(7,18,14,0.55)] sm:text-xl"
              style={{ fontFamily: "'Lora', Georgia, serif" }}
            >
              “{WELCOME_CONFIG.subtitleBanner}”
            </p>

            {/* Primary & Secondary Game CTAs */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <button
                type="button"
                data-testid="welcome-start-cta"
                data-start="true"
                onClick={handleStartJourney}
                onMouseEnter={() => setCtaHovered(true)}
                onMouseLeave={() => setCtaHovered(false)}
                onFocus={() => setCtaHovered(true)}
                onBlur={() => setCtaHovered(false)}
                className="group inline-flex cursor-pointer items-center gap-2.5 rounded-2xl border border-[#f5d58b] bg-gradient-to-b from-[#d8992e] to-[#b57416] px-7 py-3.5 text-sm font-extrabold tracking-wide text-[#fffcf4] shadow-[0_10px_26px_rgba(12,24,18,0.45)] transition duration-150 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 sm:px-8 sm:py-4 sm:text-base"
              >
                <Compass className="h-4 w-4 text-[#fff3cf] sm:h-5 sm:w-5" aria-hidden="true" />
                <span>{isAuthenticated ? 'Tiếp tục hành trình' : 'Bắt đầu hành trình'}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1 sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
              </button>

              <Link
                to={ROUTES.ABOUT}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#f2e2be]/35 bg-[#122b22]/82 px-5 py-3.5 text-xs font-bold text-[#faf2df] transition hover:border-[#e6c478]/65 hover:bg-[#193b2f] sm:px-6 sm:py-4 sm:text-sm"
              >
                <BookOpen className="h-4 w-4 text-[#f0c56b]" aria-hidden="true" />
                <span>Khám phá Dấu chân di sản</span>
              </Link>
            </div>
          </div>

          {/* Grounded Explorer Duo (Male + Female THCS Students on Natural Foreground Path) */}
          <div className="relative mx-auto mt-2 flex w-full max-w-[460px] items-end justify-center lg:mx-0 lg:justify-start">
            {/* Soft Ground Contact Stage */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-6 bottom-2 left-4 h-7 rounded-[100%] bg-[#0a1a14]/60 blur-md"
            />

            {hasCanonical3DGlb ? (
              <div className="relative z-10 h-[240px] w-[195px] sm:h-[280px] sm:w-[230px]">
                <CharacterViewer
                  activeState={ctaHovered ? 'wave' : 'idle'}
                  enableOrbit={false}
                  transparentBackground
                  className="h-full w-full"
                />
              </div>
            ) : (
              <div className="relative z-10 flex items-end">
                <div className="h-[225px] w-[150px] sm:h-[268px] sm:w-[178px]">
                  <CharacterRenderer
                    config={WELCOME_BOY_CONFIG}
                    rigOverride="boy"
                    animationState={ctaHovered ? 'WAVE' : 'IDLE'}
                    yaw={ctaHovered ? 0.14 : 0.24}
                    reducedMotion={reducedMotion}
                    showShadow
                    size="fill"
                    className="h-full w-full"
                  />
                </div>
                <div className="-ml-6 h-[218px] w-[144px] sm:-ml-7 sm:h-[258px] sm:w-[170px]">
                  <CharacterRenderer
                    config={WELCOME_GIRL_CONFIG}
                    rigOverride="girl"
                    animationState={ctaHovered ? 'WAVE' : 'IDLE'}
                    yaw={ctaHovered ? -0.1 : -0.22}
                    reducedMotion={reducedMotion}
                    showShadow
                    size="fill"
                    className="h-full w-full"
                  />
                </div>
              </div>
            )}

            {/* Subtle Field Journal Note Beside Explorers */}
            <div className="mb-5 ml-2 hidden rounded-2xl border border-[#e8c675]/30 bg-[#122a22]/82 px-3.5 py-2.5 text-left backdrop-blur-sm sm:block">
              <p className="text-[11px] font-extrabold text-[#f2cf7e]">Sẵn sàng khởi hành</p>
              <p className="mt-0.5 max-w-[170px] text-[11px] leading-snug text-[#e2d8c3]">
                Nhật ký hành trình, la bàn và Hộ chiếu Di sản đang chờ em phía trước.
              </p>
            </div>
          </div>
        </section>

        {/* Right Dock: Interactive 6-Feature Showcase Panel */}
        <FeatureShowcasePanel
          highlighted={highlightFeatures}
          onStartJourney={handleStartJourney}
        />
      </div>

      {/* LAYER 08C: Subtle Single-Line Footer Bar */}
      <footer className="relative z-20 border-t border-[#f2e2be]/14 bg-[#0d1f19]/84 px-4 py-2.5 sm:px-8">
        <div className="mx-auto flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-2 text-[11px] text-[#d9cfb9]/85">
          <span>Dấu Chân Di Sản · Trải nghiệm nhập vai khám phá lịch sử, địa lý và văn hóa Việt Nam</span>
          <div className="flex items-center gap-4">
            <Link to={ROUTES.GUIDE} className="hover:text-[#fff8e6] hover:underline">
              Hướng dẫn bắt đầu
            </Link>
            <Link
              to={ROUTES.ADMIN_LOGIN}
              className="inline-flex items-center gap-1 text-[#e8c980]/90 hover:text-[#fff4d4]"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Quản trị hệ thống</span>
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
