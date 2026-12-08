import { ArrowRight, Compass, LogIn, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import welcomeHeroKeyArt from '../../../assets/images/welcome_hero_keyart_v8.jpg';
import { ROUTES } from '../../../constants/routes';
import { UserRole } from '../../../domain/types/enums';
import { useCharacterStore } from '../../../stores/characterStore';
import { useSessionStore } from '../../../stores/sessionStore';
import '../styles/welcome.css';

/**
 * DẤU CHÂN DI SẢN — Premium Hand-Painted 2D Game Key Art Homepage (V8.0)
 * - 100% STATIC title screen (zero idle animations, zero parallax, zero WebGL, zero Đại Nội Huế).
 * - Unified 2D stylized anime key art featuring two THCS students (age 12–15, 5–6 head ratio)
 *   in FPT School Huế orange polo & navy uniforms grounded firmly on the sunlit right foreground
 *   stone terrace overlooking Vịnh Hạ Long, Hồ Gươm, Hội An, and terraced rice fields.
 * - Refined Vietnamese serif wordmark (Lora), unboxed slogan, amber-gold CTA, compact nav & footer.
 * - Preserves all existing routing (/auth, /about, /guide, /admin/login, and authenticated portals).
 */
export function WelcomeScene() {
  const navigate = useNavigate();
  const authStatus = useSessionStore((s) => s.authStatus);
  const role = useSessionStore((s) => s.role);
  const characterCreated = useCharacterStore((s) => s.isInitialized);

  const handleStartJourney = () => {
    if (authStatus === 'AUTHENTICATED' && role) {
      if (role === UserRole.SUPER_ADMIN) {
        navigate(ROUTES.ADMIN_DASHBOARD);
        return;
      }
      if (role === UserRole.TEACHER) {
        navigate(ROUTES.TEACHER_DASHBOARD);
        return;
      }
      if (!characterCreated) {
        navigate(ROUTES.STUDENT_CHARACTER);
        return;
      }
      navigate(ROUTES.STUDENT_SCHOOL);
      return;
    }
    navigate(ROUTES.AUTH);
  };

  return (
    <div
      data-testid="welcome-scene-root"
      className="welcome-page-root relative flex min-h-[100dvh] w-full flex-col justify-between bg-[#EAF5F8] lg:bg-transparent"
    >
      {/* DESKTOP FULL-BLEED 2D KEY ART BACKDROP (lg+) */}
      <div className="pointer-events-none fixed inset-0 z-0 hidden lg:block">
        <img
          src={welcomeHeroKeyArt}
          alt="Hai học sinh THCS trong đồng phục polo cam cầm bản đồ và Hộ chiếu Di sản đứng trên sân đá tiền cảnh nhìn ra Vịnh Hạ Long, Hồ Gươm, phố cổ Hội An và ruộng bậc thang Việt Nam"
          decoding="sync"
          fetchPriority="high"
          className="h-full w-full select-none object-cover object-[72%_48%]"
        />
        {/* Subtle upper-left sky glow ONLY for crisp typography readability; landscape stays vivid */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 50% 46% at 22% 30%, rgba(255,253,246,0.38) 0%, rgba(255,253,246,0.10) 56%, rgba(255,253,246,0) 100%)',
          }}
        />
      </div>

      {/* 1. TOP NAVIGATION BAR (8–10% height, crisp single row on desktop & mobile) */}
      <header className="relative z-20 w-full border-b border-[#DFCCA3]/55 bg-[#FFFDF7]/88">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-1.5 px-2.5 sm:h-[66px] sm:gap-3 sm:px-8 lg:px-10">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => navigate(ROUTES.HOME)}
            aria-label="Trang chủ Dấu Chân Di Sản"
            className="welcome-nav-link inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-1 py-1 text-left hover:bg-[#F5ECD6]/60 sm:gap-2.5"
          >
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#236955] to-[#144436] text-[#F7CE76] shadow-xs sm:h-8 sm:w-8 sm:rounded-xl"
            >
              <Compass className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.2} />
            </span>
            <span className="welcome-brand-serif whitespace-nowrap text-[11px] font-bold tracking-normal text-[#174437] sm:text-base sm:tracking-wide">
              DẤU CHÂN DI SẢN
            </span>
          </button>

          {/* Navigation Links */}
          <nav aria-label="Điều hướng chính" className="flex shrink-0 items-center gap-0.5 sm:gap-2">
            <button
              type="button"
              onClick={() => navigate(ROUTES.HOME)}
              aria-current="page"
              className="welcome-nav-link hidden cursor-pointer whitespace-nowrap rounded-lg bg-[#EFE5CC]/80 px-3 py-1.5 text-sm font-semibold text-[#174437] md:inline-flex"
            >
              Trang chủ
            </button>

            <button
              type="button"
              onClick={() => navigate(ROUTES.ABOUT)}
              className="welcome-nav-link inline-flex cursor-pointer whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[11px] font-semibold text-[#244E42] hover:bg-[#EFE5CC]/65 hover:text-[#12392E] sm:px-3 sm:text-sm"
            >
              Giới thiệu
            </button>

            <button
              type="button"
              onClick={() => navigate(ROUTES.GUIDE)}
              className="welcome-nav-link inline-flex cursor-pointer whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[11px] font-semibold text-[#244E42] hover:bg-[#EFE5CC]/65 hover:text-[#12392E] sm:px-3 sm:text-sm"
            >
              Hướng dẫn
            </button>

            <button
              type="button"
              onClick={handleStartJourney}
              className="welcome-nav-link ml-0.5 inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#1E5C4A]/20 bg-[#1B5746] px-2.5 py-1.5 text-[11px] font-bold text-[#FFF9EC] shadow-xs hover:bg-[#144436] sm:ml-1 sm:gap-1.5 sm:rounded-xl sm:px-4 sm:py-2 sm:text-sm"
            >
              <LogIn className="hidden h-3.5 w-3.5 text-[#F6CC72] sm:block sm:h-4 sm:w-4" aria-hidden="true" />
              <span>{authStatus === 'AUTHENTICATED' ? 'Vào hành trình' : 'Đăng nhập'}</span>
            </button>
          </nav>
        </div>
      </header>

      {/* 2. MAIN HERO CONTENT — LEFT WORDMARK + SLOGAN + CTA | RIGHT FOREGROUND KEY ART */}
      <main className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:justify-start lg:px-10 lg:pt-[7vh]">
        {/* Hero Title Block (~45–48% width on desktop, positioned in upper-left open sky) */}
        <section className="flex shrink-0 flex-col items-start px-5 pt-6 pb-4 sm:px-8 lg:max-w-[48%] lg:px-0 lg:pt-2 lg:pb-0">
          {/* Refined Vietnamese Heritage Ornament */}
          <div className="mb-2 flex items-center gap-2.5" aria-hidden="true">
            <span className="h-[1.5px] w-10 rounded-full bg-gradient-to-r from-[#C68419]/20 via-[#C68419] to-[#C68419]" />
            <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 text-[#C68419]" fill="currentColor">
              <path d="M9 0.8 L11.4 6.6 L17.2 9 L11.4 11.4 L9 17.2 L6.6 11.4 L0.8 9 L6.6 6.6 Z" />
            </svg>
            <span className="h-[1.5px] w-16 rounded-full bg-gradient-to-r from-[#C68419] via-[#C68419]/60 to-transparent" />
          </div>

          {/* Primary Artistic Vietnamese Serif Wordmark */}
          <h1 className="flex flex-col leading-[1.06] tracking-[-0.01em] select-none">
            <span className="welcome-wordmark-line-jade text-[2.65rem] font-bold sm:text-[3.75rem] lg:text-[4.35rem] xl:text-[4.85rem]">
              DẤU CHÂN
            </span>
            <span className="welcome-wordmark-line-gold mt-0.5 text-[3rem] font-bold tracking-[0.03em] sm:text-[4.15rem] lg:text-[4.85rem] xl:text-[5.35rem]">
              DI SẢN
            </span>
          </h1>

          {/* Slogan directly integrated into the morning sky (NO boxy white rectangle) */}
          <p className="welcome-slogan-text mt-2.5 max-w-[440px] text-[15px] font-semibold leading-relaxed text-[#184034] sm:text-lg lg:text-[1.15rem]">
            Mỗi bước chân, một câu chuyện lịch sử.
          </p>

          {/* Primary Amber-Gold CTA */}
          <div className="mt-4 flex items-center gap-3 sm:mt-5">
            <button
              type="button"
              data-testid="welcome-start-cta"
              onClick={handleStartJourney}
              className="welcome-cta-btn inline-flex cursor-pointer items-center gap-2.5 rounded-2xl border border-[#F9DF9F] bg-gradient-to-b from-[#F2B23D] via-[#DF8D1B] to-[#C06B0E] px-6 py-3 text-[15px] font-bold tracking-wide text-[#FFFDF8] shadow-[0_10px_24px_rgba(142,78,8,0.28)] sm:px-8 sm:py-3.5 sm:text-base"
            >
              <span>Bắt đầu hành trình</span>
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* MOBILE & TABLET KEY ART SHOWCASE (< lg): Fills entire remaining height with BOTH students uncropped */}
        <div
          data-testid="welcome-grounded-characters"
          className="relative w-full flex-1 min-h-[340px] overflow-hidden lg:hidden"
        >
          <img
            src={welcomeHeroKeyArt}
            alt="Hai học sinh THCS trong đồng phục polo cam cầm bản đồ và Hộ chiếu Di sản đứng trên sân đá tiền cảnh nhìn ra Vịnh Hạ Long, Hồ Gươm, phố cổ Hội An và ruộng bậc thang Việt Nam"
            decoding="sync"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full select-none object-cover object-[90%_50%]"
          />
          {/* Seamless soft sky blend at top edge on mobile */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#EAF5F8] to-transparent"
          />
        </div>
      </main>

      {/* 3. COMPACT FOOTER WITH PRESERVED ADMIN PORTAL LINK */}
      <footer className="relative z-20 w-full border-t border-[#DFCCA3]/50 bg-[#FFFDF7]/86">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 text-[11px] font-medium text-[#21473B]/90 sm:px-8 lg:px-10">
          <span>
            Dấu Chân Di Sản · Hệ sinh thái Giáo dục Địa phương THCS — FPT School Huế
          </span>

          <button
            type="button"
            onClick={() => navigate(ROUTES.ADMIN_LOGIN)}
            className="welcome-nav-link inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold text-[#1D4B3D]/85 hover:bg-[#EFE5CC]/80 hover:text-[#12392E]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#B97714]" aria-hidden="true" />
            <span>Quản trị viên</span>
          </button>
        </div>
      </footer>
    </div>
  );
}