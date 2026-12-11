import { useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import { BrandIdentity } from '../../../components/brand/BrandIdentity';
import { ROUTES } from '../../../constants/routes';
import scenicVietnamBackdrop from '../../../assets/images/vietnam_heritage_hero_v2_1796725436901.jpg';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import { CHARACTER_ASSET_REGISTRY } from '../../../config/CharacterAssetRegistry';
import { resolvePostAuthRedirect } from '../validation/auth.validation';

interface RouteLocationState {
  from?: string;
}

const STATIC_STUDENT_ILLUSTRATION = CHARACTER_ASSET_REGISTRY.staticIllustrations.studentDuo;
const STATIC_TEACHER_ILLUSTRATION = CHARACTER_ASSET_REGISTRY.staticIllustrations.teacherDuo;

/**
 * SC-02A — V4.0 Clean Role Selection Screen with High-Quality Static Character Illustrations.
 * - Replaces block/procedural CharacterRenderer avatars with crisp static semi-chibi illustrations.
 * - Balanced dual role portals (HỌC SINH vs GIÁO VIÊN) on warm daylight Cream/Ivory surfaces.
 * - Preserves all routes, redirects, query parameters, accessibility, and Admin Portal footer link.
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
      data-render-tech="RPG_2D_PORTAL"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-hidden bg-[#0E241E] text-[#FFF8E8]"
    >
      {/* Full-Bleed Atmospheric 2D Heritage RPG Backdrop */}
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <img
          src={scenicVietnamBackdrop}
          alt=""
          className="h-full w-full scale-105 object-cover opacity-55"
          draggable={false}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0C211C]/78 via-[#122D25]/66 to-[#0A1A16]/90" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 24%, rgba(244,199,106,0.18) 0%, rgba(12,33,28,0) 62%)',
          }}
        />
      </div>

      {/* Top Game Navigation Bar */}
      <header className="relative z-10 mx-auto w-full max-w-[1160px] px-4 pt-4 sm:px-8 sm:pt-5">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#D8B467]/40 bg-[#112A23]/88 px-4 py-2.5 shadow-[0_12px_32px_rgba(4,16,13,0.4)] sm:px-5">
          <Link to={ROUTES.HOME} className="transition-opacity hover:opacity-95">
            <BrandIdentity variant="compact" tone="light" />
          </Link>

          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[#D8B467]/45 bg-[#193B32] px-3.5 py-2 text-xs font-extrabold text-[#FFF8E8] transition hover:bg-[#235145]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#F5BF53]" aria-hidden="true" />
            <span>Quay lại màn hình chính</span>
          </Link>
        </div>
      </header>

      {/* Main Role Selection RPG Stage */}
      <section className="relative z-10 mx-auto flex w-full max-w-[1040px] flex-1 flex-col items-center justify-center px-4 py-6 sm:px-8">
        <div className="mb-6 text-center">
          <p className="text-[11px] font-extrabold tracking-[0.22em] text-[#F4C76A] uppercase">
            Cổng hành trình Dấu Chân Di Sản
          </p>
          <h1
            className="mt-2 text-2xl font-black tracking-tight text-[#FFFDF5] drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)] sm:text-4xl"
            style={{ fontFamily: "'Lora', 'Noto Serif', Georgia, serif" }}
          >
            Chọn vai trò bước vào thế giới cố đô
          </h1>
        </div>

        <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {/* PORTAL 01 — HỌC SINH */}
          <button
            type="button"
            data-testid="select-role-student"
            onClick={() => handleChooseRole(ROUTES.AUTH_STUDENT)}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border-2 border-[#D8B467]/65 bg-gradient-to-b from-[#173A31]/95 via-[#133028]/95 to-[#0E241E]/98 p-6 text-left text-[#FFF8E8] shadow-[0_22px_50px_rgba(4,16,13,0.52)] transition duration-200 hover:-translate-y-1.5 hover:border-[#F5CA69] hover:shadow-[0_28px_56px_rgba(245,191,83,0.22)] focus-visible:outline-2 focus-visible:outline-[#F5BF53]"
          >
            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E07A22] to-[#C85A19] px-3 py-1 text-xs font-black tracking-wide text-white shadow-sm">
                <Compass className="h-3.5 w-3.5 text-[#FFE5A0]" aria-hidden="true" />
                <span>HỌC SINH</span>
              </span>
              <span className="text-xs font-bold text-[#9ED8C3]">THCS Lớp 6 · 7 · 8</span>
            </div>

            <div className="relative z-10 my-4 flex h-[230px] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-[#D8B467]/45 bg-[#FFFDF7] shadow-inner sm:h-[255px]">
              <img
                src={STATIC_STUDENT_ILLUSTRATION}
                alt="Minh họa tĩnh hai bạn học sinh THCS FPT School Huế khám phá di sản Việt Nam"
                data-testid="role-student-illustration"
                referrerPolicy="no-referrer"
                className="relative z-10 h-full w-full select-none object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                draggable={false}
              />
            </div>

            <div className="relative z-10 border-t border-[#D8B467]/25 pt-4">
              <h2
                className="text-xl font-black tracking-wide text-[#FFFDF5] sm:text-2xl"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                Nhà Thám Hiểm Học Sinh
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#CFE5DC]">
                Tạo nhân vật, lên xe từ FPT School Huế, khám phá 8 trạm di sản góc nhìn thứ nhất và sưu tầm đủ 8 dấu Hộ chiếu.
              </p>
              <div className="mt-4 inline-flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#E07A22] to-[#C85A19] px-4 py-3 text-sm font-black text-white shadow-md transition group-hover:brightness-110">
                <span>Bắt đầu cuộc phiêu lưu</span>
                <ArrowRight
                  className="h-4 w-4 text-[#FFE5A0] transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </div>
          </button>

          {/* PORTAL 02 — GIÁO VIÊN */}
          <button
            type="button"
            data-testid="select-role-teacher"
            onClick={() => handleChooseRole(ROUTES.AUTH_TEACHER)}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border-2 border-[#D8B467]/65 bg-gradient-to-b from-[#2A1F1B]/95 via-[#211815]/95 to-[#17110E]/98 p-6 text-left text-[#FFF8E8] shadow-[0_22px_50px_rgba(4,16,13,0.52)] transition duration-200 hover:-translate-y-1.5 hover:border-[#F5CA69] hover:shadow-[0_28px_56px_rgba(245,191,83,0.22)] focus-visible:outline-2 focus-visible:outline-[#F5BF53]"
          >
            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#9E3B24] to-[#7C2B18] px-3 py-1 text-xs font-black tracking-wide text-[#FFF8E8] shadow-sm">
                <GraduationCap className="h-3.5 w-3.5 text-[#F5CA69]" aria-hidden="true" />
                <span>GIÁO VIÊN</span>
              </span>
              <span className="text-xs font-bold text-[#F3C88B]">Quản lý lớp · Rubric 5K</span>
            </div>

            <div className="relative z-10 my-4 flex h-[230px] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-[#D8B467]/45 bg-[#FFFDF7] shadow-inner sm:h-[255px]">
              <img
                src={STATIC_TEACHER_ILLUSTRATION}
                alt="Minh họa tĩnh thầy giáo và cô giáo Việt Nam đồng hành cùng học sinh"
                data-testid="role-teacher-illustration"
                referrerPolicy="no-referrer"
                className="relative z-10 h-full w-full select-none object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                draggable={false}
              />
            </div>

            <div className="relative z-10 border-t border-[#D8B467]/25 pt-4">
              <h2
                className="text-xl font-black tracking-wide text-[#FFFDF5] sm:text-2xl"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                Người Dẫn Đường Giáo Viên
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#E7D8C9]">
                Tổ chức lớp học Giáo dục địa phương, chấm Rubric 0–2, cấp mã truy cập và theo dõi tiến độ từng học sinh.
              </p>
              <div className="mt-4 inline-flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#9E3B24] to-[#7C2B18] px-4 py-3 text-sm font-black text-[#FFF8E8] shadow-md transition group-hover:brightness-110">
                <span>Vào không gian giáo viên</span>
                <ArrowRight
                  className="h-4 w-4 text-[#F5CA69] transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Subtle Separate Admin Access Footer */}
      <footer className="relative z-10 border-t border-[#D8B467]/25 bg-[#0C201B]/92 px-4 py-3 text-center sm:px-8">
        <div className="mx-auto flex w-full max-w-[1160px] flex-wrap items-center justify-between gap-2 text-xs text-[#BDD6CC]">
          <span>Chọn đúng vai trò để đăng nhập hoặc đăng ký tài khoản mới.</span>
          <Link
            to={ROUTES.ADMIN_LOGIN}
            className="inline-flex items-center gap-1 font-bold text-[#F5CA69] hover:underline"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#E98B59]" aria-hidden="true" />
            <span>Cổng quản trị hệ thống</span>
          </Link>
        </div>
      </footer>
    </main>
  );
}
