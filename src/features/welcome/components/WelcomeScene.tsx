import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  GraduationCap,
  Maximize2,
  Minimize2,
  Play,
  Settings,
  ShieldCheck,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import welcomeHeroKeyArt from '../../../assets/images/welcome_hero_keyart_v8.jpg';
import { ROUTES } from '../../../constants/routes';
import { UserRole } from '../../../domain/types/enums';
import { useCharacterStore } from '../../../stores/characterStore';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import '../styles/welcome.css';

/**
 * MASTER PROMPT V24.0 §06 — DẤU CHÂN DI SẢN Game Title Screen.
 * - Full-viewport 16:9 2D Adventure RPG title screen with live 60 FPS Canvas 2D atmospheric
 *   layer (river ripples, gently drifting leaves, golden sunlight motes).
 * - Exact title ("DẤU CHÂN DI SẢN") & subtitle ("Hành trình khám phá Việt Nam qua từng dấu chân.").
 * - Complete 6-action game title menu: Bắt đầu hành trình, Tiếp tục khám phá, Tạo nhân vật,
 *   Hướng dẫn, Cài đặt, Không gian giáo viên.
 */
export function WelcomeScene() {
  const navigate = useNavigate();
  const authStatus = useSessionStore((s) => s.authStatus);
  const role = useSessionStore((s) => s.role);
  const characterCreated = useCharacterStore((s) => s.isInitialized);
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const setReducedMotion = useUIStore((s) => s.setReducedMotion);
  const soundEnabled = useUIStore((s) => !s.audioSettings.masterMuted);
  const updateAudioSettings = useUIStore((s) => s.updateAudioSettings);
  const setSoundEnabled = (enabled: boolean) => updateAudioSettings({ masterMuted: !enabled });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const ambientCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasSavedProgress = authStatus === 'AUTHENTICATED' && Boolean(role);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void document.documentElement.requestFullscreen?.();
    }
  };

  // V24.0 §06: Subtle 60 FPS Canvas 2D atmospheric water shimmer, floating leaves & warm sunlit motes
  useEffect(() => {
    const canvas = ambientCanvasRef.current;
    if (!canvas || reducedMotion) return;
    let rafId = 0;

    const leaves = Array.from({ length: 12 }, (_, idx) => ({
      x: ((idx * 137) % 100) / 100,
      y: ((idx * 71) % 75) / 100,
      speedX: 0.014 + (idx % 4) * 0.004,
      speedY: 0.008 + (idx % 3) * 0.003,
      phase: idx * 0.9,
      size: 5 + (idx % 4) * 1.8,
    }));

    const motes = Array.from({ length: 22 }, (_, idx) => ({
      x: ((idx * 97) % 100) / 100,
      y: ((idx * 53) % 85) / 100,
      r: 1.5 + (idx % 3) * 1.1,
      phase: idx * 0.65,
    }));

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(320, window.innerWidth);
      const h = Math.max(320, window.innerHeight);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = canvas.width / dpr;
        const h = canvas.height / dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // Gentle Perfume River water shimmer along lower-right horizon band
        ctx.strokeStyle = 'rgba(255, 251, 232, 0.34)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 8; i += 1) {
          const rx = w * (0.48 + ((i * 0.09 + now * 0.000018) % 0.46));
          const ry = h * (0.64 + (i % 4) * 0.036);
          const span = 24 + Math.sin(now * 0.002 + i) * 10;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + span, ry);
          ctx.stroke();
        }

        // Warm golden sunlit motes
        for (const m of motes) {
          const alpha = 0.22 + Math.sin(now * 0.0016 + m.phase) * 0.18;
          const mx = (m.x * w + Math.sin(now * 0.0007 + m.phase) * 18 + w) % w;
          const my = (m.y * h - ((now * 0.007) % (h * 0.15)) + h) % h;
          ctx.fillStyle = `rgba(255, 236, 170, ${Math.max(0.05, alpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, my, m.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Soft drifting green Hue leaves across upper sky & foreground
        for (const leaf of leaves) {
          leaf.x = (leaf.x + leaf.speedX * dt) % 1.06;
          leaf.y = (leaf.y + leaf.speedY * dt) % 0.92;
          const lx = (leaf.x - 0.03) * w;
          const ly = leaf.y * h + Math.sin(now * 0.0022 + leaf.phase) * 10;
          const rot = Math.sin(now * 0.0018 + leaf.phase) * 0.65;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(rot);
          ctx.fillStyle = 'rgba(64, 145, 108, 0.52)';
          ctx.beginPath();
          ctx.ellipse(0, 0, leaf.size, leaf.size * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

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

  const handleContinueJourney = () => {
    if (authStatus === 'AUTHENTICATED' && role) {
      handleStartJourney();
      return;
    }
    navigate(ROUTES.AUTH_STUDENT);
  };

  const handleCharacterCreator = () => {
    if (authStatus === 'AUTHENTICATED' && role === UserRole.STUDENT) {
      navigate(ROUTES.STUDENT_CHARACTER);
      return;
    }
    navigate(ROUTES.AUTH_STUDENT);
  };

  useEffect(() => {
    document.body.dataset.state = 'title';
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen) {
        if (e.key === 'Escape') setSettingsOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleStartJourney();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      data-testid="welcome-scene-root"
      className="welcome-page-root relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[#EAF5F8] lg:bg-transparent"
    >
      {/* FULL-VIEWPORT 2D KEY ART BACKDROP + LIVE CANVAS ATMOSPHERE (lg+) */}
      <div className="pointer-events-none fixed inset-0 z-0 hidden lg:block">
        <img
          src={welcomeHeroKeyArt}
          alt="Hai học sinh THCS trong đồng phục FPT School Huế cầm bản đồ và Hộ chiếu Di sản nhìn ra danh thắng Việt Nam"
          decoding="sync"
          fetchPriority="high"
          className="h-full w-full select-none object-cover object-[72%_48%]"
        />
        <canvas
          ref={ambientCanvasRef}
          aria-hidden="true"
          data-testid="welcome-atmosphere-canvas"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
        {/* Measured upper-left sky scrim for crisp title typography without washing out landscape */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 52% 62% at 22% 40%, rgba(255,253,246,0.52) 0%, rgba(255,253,246,0.16) 56%, rgba(255,253,246,0) 100%)',
          }}
        />
      </div>

      {/* MINIMAL TOP TITLE-SCREEN CREST */}
      <header className="relative z-20 flex w-full items-center justify-between px-5 pt-4 sm:px-8 lg:px-12 lg:pt-6">
        <div className="inline-flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1C5D4B] to-[#113A2E] text-[#F7CE76] shadow-sm"
          >
            <Compass className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="welcome-brand-serif whitespace-nowrap text-sm font-bold tracking-wide text-[#153D31]">
            DẤU CHÂN DI SẢN
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DFCCA3] bg-[#FFFDF7]/85 px-2.5 py-1.5 text-xs font-bold text-[#1A463A] shadow-xs transition hover:bg-[#FFF6E2]"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(ROUTES.ABOUT)}
            className="welcome-nav-link cursor-pointer whitespace-nowrap text-xs font-semibold text-[#1E4A3E] underline-offset-4 hover:underline sm:text-sm"
          >
            Giới thiệu dự án
          </button>
        </div>
      </header>

      {/* MAIN GAME TITLE STAGE — LEFT TITLE LOCKUP & GAME MENU | RIGHT KEY ART */}
      <main className="relative z-10 flex w-full flex-1 flex-col lg:justify-center lg:px-12">
        <section className="flex shrink-0 flex-col items-start px-5 pt-5 pb-4 sm:px-8 lg:max-w-[46%] lg:px-0 lg:py-4">
          {/* Heritage Title Divider */}
          <div className="mb-2 flex items-center gap-2.5" aria-hidden="true">
            <span className="h-[1.5px] w-10 rounded-full bg-gradient-to-r from-[#C68419]/20 via-[#C68419] to-[#C68419]" />
            <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 text-[#C68419]" fill="currentColor">
              <path d="M9 0.8 L11.4 6.6 L17.2 9 L11.4 11.4 L9 17.2 L6.6 11.4 L0.8 9 L6.6 6.6 Z" />
            </svg>
            <span className="h-[1.5px] w-16 rounded-full bg-gradient-to-r from-[#C68419] via-[#C68419]/60 to-transparent" />
          </div>

          {/* Primary Vietnamese Serif Game Title */}
          <h1 className="flex flex-col leading-[1.04] tracking-[-0.01em] select-none">
            <span className="welcome-wordmark-line-jade text-[2.55rem] font-bold sm:text-[3.6rem] lg:text-[4.25rem] xl:text-[4.8rem]">
              DẤU CHÂN
            </span>
            <span className="welcome-wordmark-line-gold mt-0.5 text-[2.9rem] font-bold tracking-[0.03em] sm:text-[4rem] lg:text-[4.75rem] xl:text-[5.25rem]">
              DI SẢN
            </span>
          </h1>

          {/* Subtitle */}
          <p className="welcome-slogan-text mt-2.5 max-w-[460px] text-[15px] font-semibold leading-relaxed text-[#163D32] sm:text-lg lg:text-[1.15rem]">
            Hành trình khám phá Việt Nam qua từng dấu chân.
          </p>

          {/* V24.0 §06 Complete 6-Action Game Title Menu */}
          <div className="mt-5 flex w-full max-w-[420px] flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-start="true"
                data-testid="welcome-start-cta"
                onClick={handleStartJourney}
                className="welcome-cta-btn inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-[#F9DF9F] bg-gradient-to-b from-[#F2B23D] via-[#DF8D1B] to-[#C06B0E] px-5 py-3 text-[15px] font-bold tracking-wide text-[#FFFDF8] shadow-[0_10px_24px_rgba(142,78,8,0.28)]"
              >
                <span>Bắt đầu hành trình</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-testid="welcome-continue-btn"
                disabled={!hasSavedProgress}
                onClick={handleContinueJourney}
                title={hasSavedProgress ? 'Tiếp tục hành trình đã lưu' : 'Đăng nhập để mở khóa Tiếp tục hành trình'}
                className={`inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl border px-4 py-3 text-sm font-bold shadow-sm transition ${
                  hasSavedProgress
                    ? 'cursor-pointer border-[#1B5746]/30 bg-[#184F40] text-[#FFF9EC] hover:bg-[#123D31]'
                    : 'cursor-not-allowed border-[#cbd5d1] bg-[#e6ece9]/85 text-[#70857e] opacity-75'
                }`}
              >
                <Play className={`h-4 w-4 shrink-0 ${hasSavedProgress ? 'text-[#F6CC72]' : 'text-[#8ea19a]'}`} aria-hidden="true" />
                <span>Tiếp tục hành trình</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                data-testid="welcome-character-btn"
                onClick={handleCharacterCreator}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DFCCA3] bg-[#FFFDF7]/92 px-2.5 py-2 text-xs font-bold text-[#1A463A] shadow-xs transition hover:border-[#C68419] hover:bg-[#FFF6E2]"
              >
                <UserRound className="h-3.5 w-3.5 shrink-0 text-[#1D5A49]" aria-hidden="true" />
                <span>Tạo nhân vật</span>
              </button>

              <button
                type="button"
                data-testid="welcome-guide-btn"
                onClick={() => navigate(ROUTES.GUIDE)}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DFCCA3] bg-[#FFFDF7]/92 px-2.5 py-2 text-xs font-bold text-[#1A463A] shadow-xs transition hover:border-[#C68419] hover:bg-[#FFF6E2]"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#B97714]" aria-hidden="true" />
                <span>Hướng dẫn</span>
              </button>

              <button
                type="button"
                data-testid="welcome-settings-btn"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DFCCA3] bg-[#FFFDF7]/92 px-2.5 py-2 text-xs font-bold text-[#1A463A] shadow-xs transition hover:border-[#C68419] hover:bg-[#FFF6E2]"
              >
                <Settings className="h-3.5 w-3.5 shrink-0 text-[#1D5A49]" aria-hidden="true" />
                <span>Cài đặt</span>
              </button>

              <button
                type="button"
                data-testid="welcome-teacher-btn"
                onClick={() => navigate(ROUTES.AUTH_TEACHER)}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DFCCA3] bg-[#FFFDF7]/92 px-2.5 py-2 text-xs font-bold text-[#1A463A] shadow-xs transition hover:border-[#C68419] hover:bg-[#FFF6E2]"
              >
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#7C3AED]" aria-hidden="true" />
                <span>Giáo viên</span>
              </button>
            </div>
          </div>

          <p className="mt-3 text-xs font-semibold text-[#174033]">
            Enter Bắt đầu · WASD Di chuyển · E Tương tác · Esc Tạm dừng
          </p>
        </section>

        {/* MOBILE & TABLET KEY ART SHOWCASE (< lg) */}
        <div
          data-testid="welcome-grounded-characters"
          className="relative min-h-[300px] w-full flex-1 overflow-hidden lg:hidden"
        >
          <img
            src={welcomeHeroKeyArt}
            alt="Hai học sinh THCS trong đồng phục FPT School Huế nhìn ra danh thắng Việt Nam"
            decoding="sync"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full select-none object-cover object-[88%_50%]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#EAF5F8] to-transparent"
          />
        </div>
      </main>

      {/* QUIET FOOTER WITH DISCREET ADMIN PORTAL LINK */}
      <footer className="relative z-20 w-full border-t border-[#DFCCA3]/50 bg-[#FFFDF7]/85">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-5 py-2 text-[11px] font-medium text-[#21473B]/90 sm:px-8 lg:px-12">
          <span>Dấu Chân Di Sản · Trò chơi nhập vai giáo dục địa phương THCS — FPT School Huế</span>
          <button
            type="button"
            data-testid="welcome-admin-link"
            onClick={() => navigate(ROUTES.ADMIN_LOGIN)}
            className="welcome-nav-link inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold text-[#1D4B3D]/80 hover:bg-[#EFE5CC]/80 hover:text-[#12392E]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#B97714]" aria-hidden="true" />
            <span>Quản trị viên</span>
          </button>
        </div>
      </footer>

      {/* GAME SETTINGS MODAL (Audio & Reduced Motion) */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cài đặt trò chơi"
          data-testid="welcome-settings-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2620]/65 p-4"
        >
          <div className="w-full max-w-md rounded-3xl border-2 border-[#D9A74A] bg-[#FFFCF5] p-6 text-[#173B30] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFE3C8] pb-3">
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-[#1B5746]" />
                <h2 className="font-display text-lg font-black">Cài đặt trò chơi</h2>
              </div>
              <button
                type="button"
                aria-label="Đóng cài đặt"
                onClick={() => setSettingsOpen(false)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-[#F3E9D2] text-[#173B30] hover:bg-[#E7D8B6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-2xl border border-[#E7D8B6] bg-white px-4 py-3">
                <div>
                  <p className="text-sm font-bold">Âm thanh hiệu ứng</p>
                  <p className="text-xs text-[#4C665E]">Bước chân, chuông trạm, nhạc cụ & đóng dấu</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold ${
                    soundEnabled ? 'bg-[#184F40] text-white' : 'bg-[#EFE5CC] text-[#4C665E]'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  <span>{soundEnabled ? 'Đang bật' : 'Đang tắt'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-[#E7D8B6] bg-white px-4 py-3">
                <div>
                  <p className="text-sm font-bold">Giảm chuyển động (Camera êm)</p>
                  <p className="text-xs text-[#4C665E]">Tắt nhịp bước chân nhẹ trong góc nhìn thứ nhất</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReducedMotion(!reducedMotion)}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center rounded-xl px-3.5 text-xs font-extrabold ${
                    reducedMotion ? 'bg-[#184F40] text-white' : 'bg-[#EFE5CC] text-[#4C665E]'
                  }`}
                >
                  {reducedMotion ? 'Đã bật' : 'Mặc định'}
                </button>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="min-h-[42px] cursor-pointer rounded-xl bg-[#184F40] px-5 text-xs font-extrabold text-white hover:bg-[#123C30]"
              >
                Lưu & Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}