import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Info,
  LogIn,
  Menu,
  X,
} from 'lucide-react';
import { useSessionStore } from '../../../stores/sessionStore';
import { useCharacterStore } from '../../../stores/characterStore';
import { usePassportStore } from '../../../stores/passportStore';
import { useJourneyStore } from '../../../stores/journeyStore';
import { ROUTES } from '../../../constants/routes';
import { WELCOME_CONFIG, WELCOME_NAV_ITEMS } from '../config/welcome.config';
import { computeParallaxShift } from './ParallaxController';
import { resolveExploreDestination } from '../utils/welcomeNavigation';
import { FeatureShowcasePanel } from './FeatureShowcasePanel';
import vietnamHeroImg from '../../../assets/images/vietnam_heritage_hero_v2_1796725436901.jpg';
import '../styles/welcome.css';

const EXACT_CHIBI_DUO_PATH =
  '/assets/aistudio/_Pngtree_cute_chibi_school_boy_and_24333656_2ee538e2.png';

/**
 * SC-01 Welcome Homepage — V2.0 Bright Vietnamese Heritage Adventure Edition.
 * - Bright sunlit 2.5D Vietnamese landscape (Ha Long Bay, Hoan Kiem, Hoi An, terraced hills — ZERO Dai Noi Hue).
 * - Exact user-attached chibi school boy & girl artwork with clean transparent background grounded on the foreground path.
 * - Warm Cream (#FFF8E8) / Light Ivory (#FFFCF5) / Sky Blue (#87CEEB) / Heritage Green (#28584C) / Sunshine Gold (#F5BF53).
 * - Preserves all official routes, ?autostart=1 support, auth-aware navigation, and accessible keyboard/mobile layout.
 */
export function WelcomeScene() {
  const navigate = useNavigate();
  const authStatus = useSessionStore((s) => s.authStatus);
  const role = useSessionStore((s) => s.role);
  const characterInitialized = useCharacterStore((s) => s.isInitialized);
  const passportStatus = usePassportStore((s) => s.passportStatus);
  const lastVisitedRoute = useJourneyStore((s) => s.lastVisitedRoute);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);

  const destination = resolveExploreDestination({
    authStatus,
    role,
    characterInitialized,
    passportStatus,
    lastVisitedRoute,
  });

  const handleStartJourney = useCallback(() => {
    navigate(destination);
  }, [destination, navigate]);

  const handleLoginClick = useCallback(() => {
    if (authStatus === 'AUTHENTICATED') {
      navigate(destination);
    } else {
      navigate(ROUTES.AUTH);
    }
  }, [authStatus, destination, navigate]);

  const handleNavClick = useCallback(
    (navId: string) => {
      setMobileMenuOpen(false);
      if (navId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (navId === 'materials') {
        const el = document.getElementById('welcome-features');
        el?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      if (navId === 'explore' || navId === 'leaderboard') {
        navigate(destination);
      }
    },
    [destination, navigate],
  );

  // Respect ?autostart=1 for automated test journeys
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      navigate(destination, { replace: true });
    }
  }, [destination, navigate]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const shift = computeParallaxShift(
      e.clientX - rect.left,
      e.clientY - rect.top,
      rect.width,
      rect.height,
      14,
    );
    setParallax(shift);
  };

  const handlePointerLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  return (
    <div data-testid="welcome-scene-root" className="welcome-viewport flex flex-col">
      {/* ===================================================================
          HERO VIEWPORT: Bright Multi-Layer 2.5D Vietnamese Heritage Adventure
          =================================================================== */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="welcome-stage"
      >
        {/* Layer 01: Bright Sunlit Vietnamese Landmarks Landscape (Zero Đại Nội) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <img
            src={vietnamHeroImg}
            alt="Phong cảnh di sản Việt Nam tươi sáng gồm Vịnh Hạ Long, Tháp Rùa Hồ Gươm, phố cổ Hội An và ruộng bậc thang"
            className="welcome-landscape-img scale-[1.04]"
            style={{
              transform: `translate3d(${parallax.x * 0.45}px, ${parallax.y * 0.35}px, 0) scale(1.04)`,
            }}
          />

          {/* Soft upper-left morning sky luminance wash ONLY to guarantee crisp text contrast without darkening */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 64% 56% at 24% 34%, rgba(255, 252, 245, 0.72) 0%, rgba(223, 243, 255, 0.38) 54%, rgba(223, 243, 255, 0) 100%)',
            }}
          />

          {/* Warm morning sunbeam glow (top-right) */}
          <div
            className="welcome-sun-glow absolute -top-20 right-[-6%] h-[420px] w-[420px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 248, 214, 0.78) 0%, rgba(245, 191, 83, 0.25) 45%, rgba(245, 191, 83, 0) 72%)',
            }}
          />

          {/* Drifting soft clouds */}
          <div
            className="welcome-cloud-drift-slow absolute top-[11%] left-[12%] h-14 w-48 rounded-full opacity-65 blur-xl"
            style={{ background: 'rgba(255, 252, 245, 0.85)' }}
          />
          <div
            className="welcome-cloud-drift-fast absolute top-[15%] right-[18%] h-16 w-56 rounded-full opacity-55 blur-xl"
            style={{ background: 'rgba(255, 252, 245, 0.8)' }}
          />

          {/* Subtle water shimmer highlight over bay */}
          <div
            className="welcome-water-shimmer absolute top-[54%] right-[16%] h-6 w-44 rounded-full blur-md"
            style={{ background: 'rgba(255, 252, 245, 0.55)' }}
          />

          {/* Gentle warm cream blend at bottom edge transitioning smoothly into feature section */}
          <div
            className="absolute inset-x-0 bottom-0 h-20"
            style={{
              background: 'linear-gradient(180deg, rgba(255, 248, 232, 0) 0%, #FFF8E8 100%)',
            }}
          />
        </div>

        {/* ===================================================================
            TOP NAVIGATION BAR (Bright Ivory Glass, Heritage Green Typography)
            =================================================================== */}
        <header className="relative z-30 mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#EBD9B5] bg-[#FFFCF5]/92 px-4 py-2.5 shadow-[0_8px_24px_rgba(36,58,54,0.09)]">
            {/* Brand Mark */}
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#28584C] to-[#559B72] text-[#FFF8E8] shadow-xs">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="leading-tight">
                <span className="block whitespace-nowrap font-display text-sm font-bold tracking-wide text-[#243A36] sm:text-base">
                  {WELCOME_CONFIG.brandName}
                </span>
                <span className="hidden text-[11px] font-medium text-[#559B72] sm:block">
                  Hành trình Giáo dục Di sản
                </span>
              </span>
            </button>

            {/* Desktop Navigation */}
            <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
              {WELCOME_NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-[#243A36] transition hover:bg-[#FFF8E8] hover:text-[#28584C] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Right Auth / Start Action */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                data-testid="welcome-login-btn"
                onClick={handleLoginClick}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#28584C]/25 bg-[#FFF8E8] px-3 py-2 text-xs font-bold text-[#28584C] transition hover:border-[#28584C] hover:bg-[#E5F3EC] sm:px-3.5 sm:text-sm cursor-pointer"
              >
                <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {authStatus === 'AUTHENTICATED' ? 'Tiếp tục' : WELCOME_CONFIG.loginCtaLabel}
                </span>
              </button>

              <button
                type="button"
                aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] md:hidden cursor-pointer"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Menu className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Nav Dropdown */}
          {mobileMenuOpen && (
            <nav
              aria-label="Điều hướng di động"
              className="mt-2 flex flex-col gap-1 rounded-2xl border border-[#EBD9B5] bg-[#FFFCF5] p-2.5 shadow-lg md:hidden"
            >
              {WELCOME_NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className="rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-[#243A36] hover:bg-[#FFF8E8] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          )}
        </header>

        {/* ===================================================================
            HERO MAIN COMPOSITION: Left Title + CTA | Right Exact Chibi Duo
            =================================================================== */}
        <main className="relative z-20 mx-auto grid w-full max-w-6xl flex-1 items-end gap-6 px-4 pt-6 pb-6 sm:px-6 md:grid-cols-[1.06fr_0.94fr] md:items-end md:pt-8 md:pb-8 lg:px-8">
          {/* Left Focal Block: Prominent Title, Tagline, Single Sunshine Gold CTA */}
          <div className="flex flex-col items-start text-left md:self-center md:pb-16">
            <h1 className="welcome-hero-title font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[58px]">
              DẤU CHÂN
              <br />
              DI SẢN
            </h1>

            <p className="welcome-hero-subtitle mt-3.5 max-w-lg text-base font-semibold leading-relaxed sm:text-lg lg:text-xl">
              {WELCOME_CONFIG.subtitleBanner}
            </p>

            <p className="mt-2.5 max-w-md rounded-2xl border border-[#FFFCF5]/90 bg-[#FFFCF5]/88 px-4 py-2.5 text-sm leading-relaxed text-[#243A36] shadow-[0_6px_20px_rgba(36,58,54,0.08)]">
              Phiêu lưu qua bản đồ di sản Việt Nam và Cố đô Huế, hoàn thành thử thách tương tác sinh động và sưu tầm con dấu Hộ chiếu Di sản.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="welcome-start-btn"
                data-start="true"
                onClick={handleStartJourney}
                className="welcome-cta-primary inline-flex items-center gap-2.5 rounded-2xl px-6 py-3.5 text-base font-extrabold cursor-pointer"
              >
                <span>{WELCOME_CONFIG.primaryCtaLabel}</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-testid="welcome-intro-btn"
                onClick={() => setInfoModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#EBD9B5] bg-[#FFFCF5]/94 px-5 py-3.5 text-sm font-bold text-[#28584C] shadow-[0_6px_18px_rgba(36,58,54,0.08)] transition hover:border-[#28584C] hover:bg-[#FFFCF5] cursor-pointer"
              >
                <Info className="h-4 w-4 text-[#E98B59]" aria-hidden="true" />
                <span>{WELCOME_CONFIG.secondaryCtaLabel}</span>
              </button>
            </div>
          </div>

          {/* Right Foreground Block: Exact User-Attached Chibi Boy & Girl Duo Grounded on Path */}
          <div
            className="relative flex items-end justify-center md:justify-end md:translate-y-4 lg:translate-y-6"
            style={{
              transform: `translate3d(${parallax.x * -0.5}px, ${parallax.y * -0.2}px, 0)`,
              transition: 'transform 0.25s ease-out',
            }}
          >
            <div className="relative w-full max-w-[350px] sm:max-w-[420px] md:max-w-[490px] lg:max-w-[540px]">
              {/* Soft ground contact shadow anchoring feet to the cobblestone foreground */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[4%] left-1/2 h-8 w-[76%] -translate-x-1/2 rounded-full blur-md"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(36, 58, 54, 0.34) 0%, rgba(36, 58, 54, 0) 74%)',
                }}
              />

              {/* Exact transparent PNG of the boy & girl chibi explorers — zero box, zero distortion */}
              <img
                src={EXACT_CHIBI_DUO_PATH}
                alt="Hai bạn nhỏ học sinh chibi vẫy tay chào mừng hành trình khám phá Dấu Chân Di Sản"
                data-testid="welcome-chibi-characters"
                className="welcome-chibi-duo relative z-10 mx-auto h-auto w-full select-none object-contain"
                draggable={false}
              />
            </div>
          </div>
        </main>
      </div>

      {/* ===================================================================
          COMPACT FEATURE SHOWCASE & FOOTER (Warm Cream & Light Ivory)
          =================================================================== */}
      <FeatureShowcasePanel onStartJourney={handleStartJourney} />

      <footer className="mt-auto border-t border-[#EBD9B5] bg-[#FFFCF5] py-6 text-center text-xs text-[#48635C]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold text-[#243A36]">
            <BookOpen className="h-4 w-4 text-[#28584C]" aria-hidden="true" />
            <span>Dấu Chân Di Sản · Nền tảng Giáo dục Địa phương Tương tác</span>
          </div>
          <p className="text-[#667F78]">
            Dành cho học sinh THCS & Giáo viên đồng hành khám phá di sản Việt Nam
          </p>
        </div>
      </footer>

      {/* ===================================================================
          INTRO MODAL ("Xem giới thiệu")
          =================================================================== */}
      {infoModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-intro-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#243A36]/45 p-4"
        >
          <div className="w-full max-w-lg rounded-3xl border border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#559B72]">
                  Giới thiệu hành trình
                </p>
                <h2
                  id="welcome-intro-modal-title"
                  className="mt-1 font-display text-2xl font-bold text-[#243A36]"
                >
                  Dấu Chân Di Sản
                </h2>
              </div>
              <button
                type="button"
                aria-label="Đóng cửa sổ giới thiệu"
                onClick={() => setInfoModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] hover:bg-[#EBD9B5]/40 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#48635C]">
              <strong>Dấu Chân Di Sản</strong> là ứng dụng học tập trải nghiệm giúp học sinh lớp 6, 7 và 8 khám phá lịch sử, văn hóa, nghệ thuật, thiên nhiên và đô thị di sản Huế thông qua bản đồ tương tác, nhân vật đồng hành và các thử thách sinh động.
            </p>

            <div className="mt-4 space-y-2 rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] p-4 text-xs text-[#243A36]">
              <p className="font-bold text-[#28584C]">Lộ trình dành cho học sinh:</p>
              <p>1. Đăng nhập hoặc đăng ký tài khoản học sinh theo lớp học.</p>
              <p>2. Tạo nhân vật nhà thám hiểm và nhận Hộ chiếu Di sản tại thư viện FPT School Huế.</p>
              <p>3. Mở bản đồ Việt Nam → Cố đô Huế để khám phá 8 trạm di sản và thu thập con dấu.</p>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setInfoModalOpen(false)}
                className="rounded-xl border border-[#EBD9B5] bg-white px-4 py-2 text-xs font-bold text-[#48635C] hover:bg-[#FFF8E8] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  setInfoModalOpen(false);
                  handleStartJourney();
                }}
                className="welcome-cta-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer"
              >
                <span>Bắt đầu hành trình</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
