import { ArrowRight, BookOpen, LogIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import heroVietnamGroundedLandscape from '../../../assets/images/hero_vietnam_grounded_pathway_1796738111671.jpg';
import { ChibiSprite2D } from '../../../components/character2d/ChibiSprite2D';
import { ROUTES } from '../../../constants/routes';
import { CharacterGender, UserRole } from '../../../domain/types/enums';
import { useCharacterStore } from '../../../stores/characterStore';
import { useSessionStore } from '../../../stores/sessionStore';
import '../styles/welcome.css';

/**
 * Static Hand-Painted Vietnamese Heritage Adventure Homepage (V6.0 / V7.0):
 * - 100% STATIC 2D hand-painted artwork (zero parallax, zero motion, zero WebGL, zero Đại Nội Huế).
 * - Bespoke Vietnamese Game Title Wordmark ("DẤU CHÂN / DI SẢN") with crisp Vietnamese diacritics.
 * - Grounded Chibi boy & girl standing firmly on the sunlit cream-stone foreground viewpoint terrace
 *   wearing default FPT School Huế orange polo uniforms (zero logo) with natural contact shadows.
 * - Preserves exact routing to /login, /about, and authenticated portals.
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
      className="welcome-page-root relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[#D8EFF8]"
    >
      {/* 1. Full-bleed static hand-painted 2D Vietnamese landscape with foreground cream stone terrace */}
      <img
        src={heroVietnamGroundedLandscape}
        alt="Phong cảnh di sản Việt Nam với vịnh Hạ Long, Hồ Gươm, phố cổ Hội An, ruộng bậc thang và bậc đá lát kem"
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-center"
      />

      {/* Soft morning luminance veil ONLY on upper-left sky so wordmark pops crisply without hiding landscape */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(108deg, rgba(255,252,243,0.82) 0%, rgba(255,250,236,0.52) 34%, rgba(255,250,236,0.06) 62%, rgba(255,250,236,0) 100%)',
        }}
      />

      {/* 2. Minimal Top Navigation Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 pt-4 sm:px-9 sm:pt-6">
        <div className="inline-flex items-center gap-2.5 rounded-2xl border border-[#DEC99A] bg-[#FFFDF6]/92 px-3.5 py-2 shadow-sm">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-[#357D68] to-[#215747] text-[#FFF8E8]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
              <path d="M12 6 L14.8 12 L12 18 L9.2 12 Z" fill="#F4C76A" />
            </svg>
          </span>
          <span className="font-display text-xs font-extrabold tracking-wide text-[#1E473D] sm:text-sm">
            DẤU CHÂN DI SẢN
          </span>
        </div>

        <nav aria-label="Điều hướng chính" className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('/about')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DFCCA3] bg-[#FFFDF6]/92 px-3.5 py-2 text-xs font-bold text-[#28584C] shadow-xs hover:bg-[#FFF6E1] sm:text-sm"
          >
            <BookOpen className="h-4 w-4 text-[#C68621]" aria-hidden="true" />
            <span>Giới thiệu</span>
          </button>

          <button
            type="button"
            onClick={handleStartJourney}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#357D68]/30 bg-[#357D68] px-4 py-2 text-xs font-extrabold text-[#FFF8E8] shadow-xs hover:bg-[#286352] sm:text-sm"
          >
            <LogIn className="h-4 w-4 text-[#F4C76A]" aria-hidden="true" />
            <span>{authStatus === 'AUTHENTICATED' ? 'Vào hành trình' : 'Đăng nhập'}</span>
          </button>
        </nav>
      </header>

      {/* 3. Main Hero Composition: Left Title Wordmark + CTA | Right Grounded Students on Terrace */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-6 px-5 py-6 lg:grid-cols-12 lg:px-10">
        {/* Left column: Bespoke Vietnamese Game Title Wordmark + Slogan + CTA */}
        <section className="flex flex-col items-start lg:col-span-6 lg:pb-12">
          {/* Accessible semantic H1 paired with bespoke illustrated Vietnamese game logo */}
          <h1 className="sr-only">DẤU CHÂN DI SẢN</h1>

          <div className="welcome-wordmark-wrap w-full max-w-[540px]" aria-hidden="true">
            <svg
              viewBox="0 0 640 245"
              className="h-auto w-full drop-shadow-[0_6px_14px_rgba(32,58,48,0.16)]"
            >
              <defs>
                <linearGradient id="titleGoldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFE699" />
                  <stop offset="48%" stopColor="#F4B942" />
                  <stop offset="100%" stopColor="#C97914" />
                </linearGradient>
                <linearGradient id="titleJadeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2F7863" />
                  <stop offset="100%" stopColor="#174437" />
                </linearGradient>
              </defs>

              {/* Decorative sunlit heritage arch flourish & compass star */}
              <path
                d="M16 32 H164 M206 32 H346"
                stroke="#C98924"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.72"
              />
              <path
                d="M185 18 L189.5 27.5 L199 32 L189.5 36.5 L185 46 L180.5 36.5 L171 32 L180.5 27.5 Z"
                fill="#E89E29"
              />

              {/* Line 1: DẤU CHÂN (Jade-green bold Vietnamese display with cream outline) */}
              <text
                x="14"
                y="124"
                fontFamily="'Lora', 'Playfair Display', Georgia, serif"
                fontWeight="900"
                fontSize="88"
                letterSpacing="1.5"
                fill="#FFFDF5"
                stroke="#FFFDF5"
                strokeWidth="12"
                strokeLinejoin="round"
              >
                DẤU CHÂN
              </text>
              <text
                x="14"
                y="124"
                fontFamily="'Lora', 'Playfair Display', Georgia, serif"
                fontWeight="900"
                fontSize="88"
                letterSpacing="1.5"
                fill="url(#titleJadeGrad)"
              >
                DẤU CHÂN
              </text>

              {/* Line 2: DI SẢN (Warm heritage amber-gold bold display with deep pine stroke) */}
              <text
                x="16"
                y="218"
                fontFamily="'Lora', 'Playfair Display', Georgia, serif"
                fontWeight="900"
                fontSize="94"
                letterSpacing="3"
                fill="#1D4538"
                stroke="#1D4538"
                strokeWidth="13"
                strokeLinejoin="round"
              >
                DI SẢN
              </text>
              <text
                x="16"
                y="218"
                fontFamily="'Lora', 'Playfair Display', Georgia, serif"
                fontWeight="900"
                fontSize="94"
                letterSpacing="3"
                fill="url(#titleGoldGrad)"
              >
                DI SẢN
              </text>

              {/* Tiny iconic footprint accent beside DI SẢN */}
              <g transform="translate(396 156) rotate(-14)">
                <ellipse cx="14" cy="26" rx="10" ry="15" fill="#F58220" stroke="#FFFDF5" strokeWidth="3" />
                <circle cx="8" cy="7" r="3.2" fill="#F58220" stroke="#FFFDF5" strokeWidth="1.8" />
                <circle cx="15" cy="5" r="3" fill="#F58220" stroke="#FFFDF5" strokeWidth="1.8" />
                <circle cx="22" cy="8" r="2.7" fill="#F58220" stroke="#FFFDF5" strokeWidth="1.8" />
              </g>
            </svg>
          </div>

          <p className="mt-3 max-w-lg rounded-2xl bg-[#FFFDF6]/86 px-4 py-2.5 text-base font-bold text-[#20453A] shadow-xs sm:text-xl">
            Mỗi bước chân, một câu chuyện lịch sử.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-testid="welcome-start-cta"
              onClick={handleStartJourney}
              className="welcome-cta-btn inline-flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-[#FCE3A2] bg-gradient-to-b from-[#F4B43F] via-[#E59220] to-[#C97312] px-7 py-3.5 text-base font-black text-[#FFFDF7] shadow-[0_12px_28px_rgba(145,82,10,0.34)] transition hover:brightness-105 sm:px-8 sm:py-4 sm:text-lg"
            >
              <span>Bắt đầu hành trình</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Right column: Grounded Chibi Students standing naturally on the cream-stone viewpoint terrace */}
        <div className="relative flex min-h-[260px] items-end justify-center lg:col-span-6 lg:min-h-[470px]">
          <div
            data-testid="welcome-grounded-characters"
            className="welcome-characters-anchor relative flex items-end justify-center gap-3 sm:gap-5"
          >
            {/* Shared stone contact ambient shadow unifying both students onto the terrace */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 left-1/2 h-6 w-[88%] -translate-x-1/2 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(61,44,24,0.34) 0%, rgba(61,44,24,0.14) 60%, rgba(61,44,24,0) 100%)',
              }}
            />

            <ChibiSprite2D
              gender={CharacterGender.MALE}
              outfitId="uniform_default"
              accessoryIds={['acc_backpack']}
              skinToneId="skin_natural"
              hairColorId="hair_chestnut"
              faceId="face_cheerful"
              pose="idle"
              direction="front"
              sizePx={220}
              reducedMotion
              showGroundShadow
              className="welcome-chibi-boy"
            />
            <ChibiSprite2D
              gender={CharacterGender.FEMALE}
              outfitId="uniform_default"
              accessoryIds={['acc_backpack', 'acc_hair_ribbon']}
              skinToneId="skin_bright"
              hairColorId="hair_chestnut"
              faceId="face_cheerful"
              pose="idle"
              direction="front"
              sizePx={214}
              reducedMotion
              showGroundShadow
              className="welcome-chibi-girl"
            />
          </div>
        </div>
      </main>

      {/* Subtle clean footer caption */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 pb-3 text-[11px] font-semibold text-[#23483C]/85 sm:px-9">
        <span className="rounded-lg bg-[#FFFDF6]/82 px-2.5 py-1">
          Hành trình khám phá Giáo dục Địa phương Huế · FPT School Huế
        </span>
      </footer>
    </div>
  );
}
