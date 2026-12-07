import { useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BrandIdentity } from '../../../components/brand/BrandIdentity';
import { ROUTES } from '../../../constants/routes';
import scenicVietnamBackdrop from '../../../assets/images/welcome_vietnam_scenic_1796363505914.jpg';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import { resolvePostAuthRedirect } from '../validation/auth.validation';

interface RouteLocationState {
  from?: string;
}

const STUDENT_PERKS = ['Tạo nhân vật', 'FPT School Huế', 'Hộ chiếu Di sản'] as const;
const TEACHER_PERKS = ['Quản lý lớp học', 'Kho di sản 5K', 'Theo dõi tiến độ'] as const;

/**
 * SC-02A — Dedicated Role Selection Stage (Total Visual Recovery 2.0 §10.1).
 * - ZERO email/password inputs at this step.
 * - Pure HTML/CSS + studio illustrated characters (completely isolated from WebGL / 3D renderers).
 * - Generalized Vietnamese scenic atmosphere (NO Đại Nội / Ngọ Môn).
 */
export function RoleSelectionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const authStatus = useSessionStore((s) => s.authStatus);
  const currentRole = useSessionStore((s) => s.role);
  const currentAccountStatus = useSessionStore((s) => s.accountStatus);

  const locationState = (location.state as RouteLocationState | null) ?? null;

  useEffect(() => {
    if (authStatus === 'AUTHENTICATED' && currentRole && currentAccountStatus === 'ACTIVE') {
      const dest = resolvePostAuthRedirect({
        verifiedRole: currentRole,
        requestedReturnPath: locationState?.from ?? null,
      });
      navigate(dest, { replace: true });
    }
  }, [authStatus, currentRole, currentAccountStatus, locationState?.from, navigate]);

  useEffect(() => {
    const queryRole = searchParams.get('role');
    const queryTab = searchParams.get('tab');
    const suffix = queryTab === 'register' ? '?tab=register' : '';
    if (queryRole === 'student') {
      navigate(`${ROUTES.AUTH_STUDENT}${suffix}`, { replace: true, state: location.state });
    } else if (queryRole === 'teacher') {
      navigate(`${ROUTES.AUTH_TEACHER}${suffix}`, { replace: true, state: location.state });
    }
  }, [location.state, navigate, searchParams]);

  const handleChooseRole = (targetRoute: string) => {
    const tabParam = searchParams.get('tab') === 'register' ? '?tab=register' : '';
    navigate(`${targetRoute}${tabParam}`, { state: location.state });
  };

  return (
    <main
      data-testid="role-selection-page"
      data-scene-id="SC-02A"
      data-render-tech="PURE_HTML_ILLUSTRATED"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-hidden bg-[#183128] text-[#f8f1dd]"
    >
      {/* Calm Generalized Scenic Nature Backdrop (Zero Đại Nội / Zero WebGL) */}
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <img
          src={scenicVietnamBackdrop}
          alt=""
          className="h-full w-full scale-105 object-cover opacity-38"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#10271f]/86 via-[#19382d]/78 to-[#0e201a]/94" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(229,162,55,0.14)_0%,transparent_58%)]" />
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 mx-auto w-full max-w-[1220px] px-4 pt-4 sm:px-8 sm:pt-5">
        <div className="hf-glass-dark flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 sm:px-5 sm:py-3">
          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center gap-2 rounded-xl border border-[#f2cf83]/40 bg-[#1a392e]/85 px-3.5 py-2 text-xs font-bold text-[#fffaf0] transition hover:border-[#f2cf83]/75 hover:bg-[#264e40]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#f2c46d]" aria-hidden="true" />
            <span>Quay lại trang chủ</span>
          </Link>

          <BrandIdentity variant="compact" tone="light" />
        </div>
      </header>

      {/* Main Two-Role Character Stage */}
      <section className="relative z-10 mx-auto flex w-full max-w-[1140px] flex-1 flex-col items-center justify-center px-5 py-7 sm:px-8">
        <div className="hf-fade-up mb-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#f2c46d]/35 bg-[#122921]/60 px-4 py-1 text-[11px] font-bold tracking-[0.18em] text-[#f4cf7a] uppercase backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#e5a237]" aria-hidden="true" />
            <span>Bước 1 · Chọn vai trò tham gia</span>
          </span>
          <h1
            className="mt-3 text-2xl font-bold tracking-tight text-[#fffaf0] drop-shadow-[0_2px_12px_rgba(8,18,14,0.45)] sm:text-4xl"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            Bạn bắt đầu hành trình với vai trò nào?
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-[#e6dcc6]">
            Chọn đúng không gian để đăng nhập hoặc tạo tài khoản mới dành riêng cho bạn.
          </p>
        </div>

        <div className="hf-fade-up-delay-1 grid w-full max-w-[980px] grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {/* STUDENT ROLE PORTAL — Illustrated Boy & Girl Characters */}
          <button
            type="button"
            data-testid="select-role-student"
            onClick={() => handleChooseRole(ROUTES.AUTH_STUDENT)}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border border-[#e5a237]/65 bg-gradient-to-b from-[#fffcf5] via-[#f8f0dc] to-[#ebdab3] p-6 text-left text-[#2b1f10] shadow-[0_24px_54px_rgba(8,18,14,0.42)] ring-1 ring-inset ring-white/75 transition duration-300 hover:-translate-y-2 hover:border-[#f0b952] hover:shadow-[0_32px_64px_rgba(8,18,14,0.54)] sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(229,162,55,0.28)_0%,transparent_70%)] transition-transform duration-500 group-hover:scale-125"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-20 h-44 rounded-full bg-[radial-gradient(circle,rgba(255,250,234,0.92)_0%,transparent_72%)]"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-xl border border-[#e5a237]/30 bg-[#e5a237]/16 px-3 py-1.5 text-xs font-extrabold text-[#82460b]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Hành trình khám phá</span>
              </span>
              <span className="rounded-full bg-[#714b32]/10 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[#6e472d] uppercase">
                THCS
              </span>
            </div>

            {/* Studio-Grade Illustrated Student Duo */}
            <div className="relative my-3 flex h-[230px] w-full items-end justify-center sm:h-[260px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 h-7 w-56 rounded-[100%] bg-[#714b32]/24 blur-md transition-transform duration-300 group-hover:scale-105"
              />
              <img
                src="/assets/characters/boy-base.png"
                alt="Nam sinh Dấu Chân Di Sản"
                className="relative z-10 -mr-5 h-[220px] w-auto object-contain drop-shadow-[0_12px_20px_rgba(62,40,18,0.24)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-[1.04] sm:h-[248px]"
              />
              <img
                src="/assets/characters/girl-base.png"
                alt="Nữ sinh Dấu Chân Di Sản"
                className="relative z-20 -ml-5 h-[212px] w-auto object-contain drop-shadow-[0_12px_20px_rgba(62,40,18,0.24)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-[1.04] sm:h-[238px]"
              />
            </div>

            <div className="relative z-10 border-t border-[#dec898] pt-4">
              <div className="mb-3 flex flex-wrap gap-1.5">
                {STUDENT_PERKS.map((perk) => (
                  <span
                    key={perk}
                    className="rounded-lg border border-[#dfc999] bg-[#fffaf0]/85 px-2.5 py-0.5 text-[11px] font-semibold text-[#6b4926]"
                  >
                    {perk}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2
                    className="text-2xl font-bold text-[#22180c]"
                    style={{ fontFamily: "'Lora', Georgia, serif" }}
                  >
                    Học sinh
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#5c472b]">
                    Tạo nhân vật, khám phá FPT School Huế và nhận Hộ chiếu Di sản.
                  </p>
                </div>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#336453] to-[#214538] text-[#fffaf0] shadow-[0_6px_16px_rgba(24,52,42,0.28)] transition duration-200 group-hover:translate-x-1 group-hover:brightness-110">
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>

          {/* TEACHER ROLE PORTAL — Illustrated Teacher Character */}
          <button
            type="button"
            data-testid="select-role-teacher"
            onClick={() => handleChooseRole(ROUTES.AUTH_TEACHER)}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border border-[#8fb3b9]/65 bg-gradient-to-b from-[#f8fcfb] via-[#eaf4f0] to-[#d4e6de] p-6 text-left text-[#152d24] shadow-[0_24px_54px_rgba(8,18,14,0.42)] ring-1 ring-inset ring-white/80 transition duration-300 hover:-translate-y-2 hover:border-[#4b9a7f] hover:shadow-[0_32px_64px_rgba(8,18,14,0.54)] sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(40,78,64,0.22)_0%,transparent_70%)] transition-transform duration-500 group-hover:scale-125"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-20 h-44 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.88)_0%,transparent_72%)]"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-xl border border-[#284e40]/18 bg-[#284e40]/12 px-3 py-1.5 text-xs font-extrabold text-[#1e4638]">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                <span>Không gian Giảng dạy</span>
              </span>
              <span className="rounded-full bg-[#284e40]/10 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[#2f584a] uppercase">
                LMS 5K
              </span>
            </div>

            {/* Studio-Grade Illustrated Teacher Character */}
            <div className="relative my-3 flex h-[230px] w-full items-end justify-center sm:h-[260px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 h-7 w-44 rounded-[100%] bg-[#284e40]/22 blur-md transition-transform duration-300 group-hover:scale-105"
              />
              <img
                src="/assets/characters/npc/teacher-base.png"
                alt="Giáo viên hướng dẫn Dấu Chân Di Sản"
                className="relative z-10 h-[226px] w-auto object-contain drop-shadow-[0_12px_20px_rgba(24,52,42,0.24)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-[1.04] sm:h-[252px]"
              />
            </div>

            <div className="relative z-10 border-t border-[#b4d1c4] pt-4">
              <div className="mb-3 flex flex-wrap gap-1.5">
                {TEACHER_PERKS.map((perk) => (
                  <span
                    key={perk}
                    className="rounded-lg border border-[#b9d4c8] bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#2a5042]"
                  >
                    {perk}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2
                    className="text-2xl font-bold text-[#153126]"
                    style={{ fontFamily: "'Lora', Georgia, serif" }}
                  >
                    Giáo viên
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#355a4c]">
                    Tổ chức lớp học, hướng dẫn và theo dõi tiến trình khám phá di sản.
                  </p>
                </div>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#336453] to-[#214538] text-[#fffaf0] shadow-[0_6px_16px_rgba(24,52,42,0.28)] transition duration-200 group-hover:translate-x-1 group-hover:brightness-110">
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Quiet Footer with Super Admin Access */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[1220px] flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs text-[#d6ccb5] sm:px-8">
        <span>Học sinh và Giáo viên sử dụng cổng đăng nhập riêng biệt.</span>
        <Link
          to={ROUTES.ADMIN_LOGIN}
          className="hf-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold text-[#f3ca74] transition hover:border-[#f3ca74]/55 hover:text-[#fff2cf]"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Quản trị hệ thống</span>
        </Link>
      </footer>
    </main>
  );
}
