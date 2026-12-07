import { useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Compass, GraduationCap, ShieldCheck } from 'lucide-react';
import { BrandIdentity } from '../../../components/brand/BrandIdentity';
import { ROUTES } from '../../../constants/routes';
import scenicVietnamBackdrop from '../../../assets/images/welcome_vietnam_scenic_1796363505914.jpg';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import { resolvePostAuthRedirect } from '../validation/auth.validation';

interface RouteLocationState {
  from?: string;
}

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
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-hidden bg-[#1e392f] text-[#f8f1dd]"
    >
      {/* Calm Generalized Scenic Nature Backdrop (Zero Đại Nội / Zero WebGL) */}
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <img
          src={scenicVietnamBackdrop}
          alt=""
          className="h-full w-full scale-105 object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#163026]/82 via-[#1e3d32]/76 to-[#142921]/92" />
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 mx-auto flex w-full max-w-[1220px] items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <Link
          to={ROUTES.HOME}
          className="inline-flex items-center gap-2 rounded-xl border border-[#e5a237]/45 bg-[#1b3a2f]/88 px-3.5 py-2 text-xs font-bold text-[#f8f1dd] transition hover:bg-[#284e40]"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#e5a237]" aria-hidden="true" />
          <span>Quay lại trang chủ</span>
        </Link>

        <BrandIdentity variant="compact" tone="light" />
      </header>

      {/* Main Two-Role Character Stage */}
      <section className="relative z-10 mx-auto flex w-full max-w-[1140px] flex-1 flex-col items-center justify-center px-5 py-6 sm:px-8">
        <div className="mb-7 text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-[#e5a237] uppercase">
            Bước 1 · Chọn vai trò tham gia
          </p>
          <h1
            className="mt-2 text-2xl font-bold tracking-tight text-[#fffaf0] sm:text-4xl"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            Bạn bắt đầu hành trình với vai trò nào?
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#e4dac3]">
            Chọn đúng không gian để đăng nhập hoặc tạo tài khoản mới dành riêng cho bạn.
          </p>
        </div>

        <div className="grid w-full max-w-[960px] grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {/* STUDENT ROLE PORTAL — Illustrated Boy & Girl Characters */}
          <button
            type="button"
            data-testid="select-role-student"
            onClick={() => handleChooseRole(ROUTES.AUTH_STUDENT)}
            className="group relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-[#e5a237]/55 bg-gradient-to-b from-[#fdf9ee] via-[#f8f1dd] to-[#ecddb9] p-6 text-left text-[#2b1f10] shadow-[0_22px_48px_rgba(9,18,14,0.38)] transition duration-300 hover:-translate-y-1.5 hover:border-[#e5a237] hover:shadow-[0_28px_56px_rgba(9,18,14,0.48)] cursor-pointer sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-14 -right-14 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(229,162,55,0.22)_0%,transparent_70%)] transition-transform duration-300 group-hover:scale-125"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#e5a237]/16 px-3 py-1.5 text-xs font-extrabold text-[#8a4d0e]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Hành trình khám phá</span>
              </span>
              <span className="text-[11px] font-bold tracking-wider text-[#714b32] uppercase">
                THCS
              </span>
            </div>

            {/* Studio-Grade Illustrated Student Duo */}
            <div className="relative my-3 flex h-[230px] w-full items-end justify-center sm:h-[260px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 h-7 w-52 rounded-[100%] bg-[#714b32]/20 blur-md"
              />
              <img
                src="/assets/characters/boy-base.png"
                alt="Nam sinh Dấu Chân Di Sản"
                className="relative z-10 -mr-5 h-[220px] w-auto object-contain drop-shadow-[0_10px_18px_rgba(62,40,18,0.22)] transition-transform duration-300 group-hover:scale-[1.03] sm:h-[248px]"
              />
              <img
                src="/assets/characters/girl-base.png"
                alt="Nữ sinh Dấu Chân Di Sản"
                className="relative z-20 -ml-5 h-[212px] w-auto object-contain drop-shadow-[0_10px_18px_rgba(62,40,18,0.22)] transition-transform duration-300 group-hover:scale-[1.03] sm:h-[238px]"
              />
            </div>

            <div className="relative z-10 border-t border-[#e0cb9f] pt-4">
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
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#284e40] text-[#f8f1dd] shadow-sm transition group-hover:translate-x-1 group-hover:bg-[#346453]">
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
            className="group relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-[#91aeb4]/60 bg-gradient-to-b from-[#f5faf8] via-[#e8f2ee] to-[#d5e6df] p-6 text-left text-[#152d24] shadow-[0_22px_48px_rgba(9,18,14,0.38)] transition duration-300 hover:-translate-y-1.5 hover:border-[#3d8b70] hover:shadow-[0_28px_56px_rgba(9,18,14,0.48)] cursor-pointer sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-14 -right-14 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(40,78,64,0.18)_0%,transparent_70%)] transition-transform duration-300 group-hover:scale-125"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#284e40]/12 px-3 py-1.5 text-xs font-extrabold text-[#284e40]">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                <span>Không gian Giảng dạy</span>
              </span>
              <span className="text-[11px] font-bold tracking-wider text-[#3d6456] uppercase">
                LMS 5K
              </span>
            </div>

            {/* Studio-Grade Illustrated Teacher Character */}
            <div className="relative my-3 flex h-[230px] w-full items-end justify-center sm:h-[260px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 h-7 w-40 rounded-[100%] bg-[#284e40]/20 blur-md"
              />
              <img
                src="/assets/characters/npc/teacher-base.png"
                alt="Giáo viên hướng dẫn Dấu Chân Di Sản"
                className="relative z-10 h-[226px] w-auto object-contain drop-shadow-[0_10px_18px_rgba(24,52,42,0.22)] transition-transform duration-300 group-hover:scale-[1.03] sm:h-[252px]"
              />
            </div>

            <div className="relative z-10 border-t border-[#b8d4c8] pt-4">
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
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#284e40] text-[#f8f1dd] shadow-sm transition group-hover:translate-x-1 group-hover:bg-[#346453]">
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Quiet Footer with Super Admin Access */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[1220px] flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs text-[#cfc6b0] sm:px-8">
        <span>Học sinh và Giáo viên sử dụng cổng đăng nhập riêng biệt.</span>
        <Link
          to={ROUTES.ADMIN_LOGIN}
          className="inline-flex items-center gap-1.5 font-semibold text-[#e5a237] hover:underline"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Quản trị hệ thống</span>
        </Link>
      </footer>
    </main>
  );
}
