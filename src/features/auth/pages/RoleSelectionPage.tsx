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
import { resolvePostAuthRedirect } from '../validation/auth.validation';

interface RouteLocationState {
  from?: string;
}

const STATIC_STUDENT_ILLUSTRATION =
  '/assets/aistudio/_Pngtree_cute_chibi_school_boy_and_24333656_2ee538e2.png';
const STATIC_TEACHER_ILLUSTRATION = '/assets/library/librarian-npc.png';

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
      data-render-tech="STATIC_CHARACTER_ILLUSTRATIONS"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-hidden bg-[#FFF8E8] text-[#243A36]"
    >
      {/* Unified Bright Daylight Scenic Heritage Backdrop */}
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <img
          src={scenicVietnamBackdrop}
          alt=""
          className="h-full w-full object-cover opacity-50"
          draggable={false}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#DFF3FF]/82 via-[#FFF8E8]/84 to-[#FFF8E8]/96" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-10 mx-auto w-full max-w-[1160px] px-4 pt-4 sm:px-8 sm:pt-5">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#EBD9B5] bg-[#FFFCF5]/95 px-4 py-2.5 shadow-[0_8px_22px_rgba(36,58,54,0.08)] sm:px-5">
          <Link to={ROUTES.HOME} className="transition-opacity hover:opacity-95">
            <BrandIdentity variant="compact" tone="dark" />
          </Link>

          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center gap-2 rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] px-3.5 py-2 text-xs font-bold text-[#28584C] transition-colors hover:border-[#28584C] hover:bg-[#E5F3EC]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#E98B59]" aria-hidden="true" />
            <span>Quay lại trang chủ</span>
          </Link>
        </div>
      </header>

      {/* Main Role Selection Stage */}
      <section className="relative z-10 mx-auto flex w-full max-w-[1040px] flex-1 flex-col items-center justify-center px-4 py-6 sm:px-8">
        <div className="mb-6 text-center">
          <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#28584C] uppercase">
            Lựa chọn vai trò hành trình
          </p>
          <h1
            className="mt-2 text-2xl font-bold tracking-tight text-[#243A36] sm:text-4xl"
            style={{ fontFamily: "'Lora', 'Noto Serif', Georgia, serif" }}
          >
            Bạn muốn bắt đầu hành trình với vai trò nào?
          </h1>
        </div>

        <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {/* CARD 01 — HỌC SINH */}
          <button
            type="button"
            data-testid="select-role-student"
            onClick={() => handleChooseRole(ROUTES.AUTH_STUDENT)}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[26px] border border-[#EBD9B5] bg-gradient-to-b from-[#FFFCF5] via-[#FFF8E8] to-[#F6EBD4] p-6 text-left text-[#243A36] shadow-[0_16px_38px_rgba(36,58,54,0.12)] transition duration-200 hover:-translate-y-1 hover:border-[#F5BF53] hover:shadow-[0_22px_44px_rgba(36,58,54,0.16)] focus-visible:outline-2 focus-visible:outline-[#F5BF53]"
          >
            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#28584C] px-3 py-1 text-xs font-extrabold tracking-wide text-[#FFF8E8]">
                <Compass className="h-3.5 w-3.5 text-[#F5BF53]" aria-hidden="true" />
                <span>HỌC SINH</span>
              </span>
              <span className="text-xs font-semibold text-[#559B72]">THCS Lớp 6 · 7 · 8</span>
            </div>

            {/* Static Semi-Chibi Student Illustration */}
            <div className="relative z-10 my-4 flex h-[230px] w-full items-end justify-center sm:h-[255px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 h-6 w-56 rounded-full bg-[#243A36]/20 blur-md"
              />
              <img
                src={STATIC_STUDENT_ILLUSTRATION}
                alt="Minh họa tĩnh hai bạn học sinh khám phá di sản Việt Nam"
                data-testid="role-student-illustration"
                className="relative z-10 h-full w-auto max-w-full select-none object-contain drop-shadow-[0_10px_14px_rgba(36,58,54,0.18)]"
                draggable={false}
              />
            </div>

            {/* Description & CTA */}
            <div className="relative z-10 border-t border-[#EBD9B5] pt-4">
              <h2
                className="text-xl font-bold tracking-wide text-[#243A36] sm:text-2xl"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                HỌC SINH
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#48635C]">
                Khám phá di sản Việt Nam và Cố đô Huế, hoàn thành nhiệm vụ và sưu tầm dấu Hộ chiếu Di sản.
              </p>
              <div className="mt-4 inline-flex w-full items-center justify-between rounded-2xl bg-[#28584C] px-4 py-3 text-sm font-extrabold text-[#FFF8E8] transition-colors group-hover:bg-[#1E473D]">
                <span>Bắt đầu khám phá</span>
                <ArrowRight
                  className="h-4 w-4 text-[#F5BF53] transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </div>
          </button>

          {/* CARD 02 — GIÁO VIÊN */}
          <button
            type="button"
            data-testid="select-role-teacher"
            onClick={() => handleChooseRole(ROUTES.AUTH_TEACHER)}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[26px] border border-[#EBD9B5] bg-gradient-to-b from-[#FFFCF5] via-[#F4F8F4] to-[#E5EFE9] p-6 text-left text-[#243A36] shadow-[0_16px_38px_rgba(36,58,54,0.12)] transition duration-200 hover:-translate-y-1 hover:border-[#F5BF53] hover:shadow-[0_22px_44px_rgba(36,58,54,0.16)] focus-visible:outline-2 focus-visible:outline-[#F5BF53]"
          >
            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#8F3A22] px-3 py-1 text-xs font-extrabold tracking-wide text-[#FFF8E8]">
                <GraduationCap className="h-3.5 w-3.5 text-[#F5BF53]" aria-hidden="true" />
                <span>GIÁO VIÊN</span>
              </span>
              <span className="text-xs font-semibold text-[#8F3A22]">Quản lý lớp · LMS 5K</span>
            </div>

            {/* Static Semi-Chibi Teacher Illustration */}
            <div className="relative z-10 my-4 flex h-[230px] w-full items-end justify-center sm:h-[255px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 h-6 w-40 rounded-full bg-[#243A36]/20 blur-md"
              />
              <img
                src={STATIC_TEACHER_ILLUSTRATION}
                alt="Minh họa tĩnh cô giáo Việt Nam cầm sách đồng hành cùng học sinh"
                data-testid="role-teacher-illustration"
                className="relative z-10 h-full w-auto max-w-full select-none object-contain drop-shadow-[0_10px_14px_rgba(36,58,54,0.18)]"
                draggable={false}
              />
            </div>

            {/* Description & CTA */}
            <div className="relative z-10 border-t border-[#D6E3DC] pt-4">
              <h2
                className="text-xl font-bold tracking-wide text-[#243A36] sm:text-2xl"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                GIÁO VIÊN
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#48635C]">
                Tổ chức hoạt động giáo dục địa phương, chấm Rubric 0–2 và theo dõi hành trình của từng lớp học.
              </p>
              <div className="mt-4 inline-flex w-full items-center justify-between rounded-2xl bg-[#8F3A22] px-4 py-3 text-sm font-extrabold text-[#FFF8E8] transition-colors group-hover:bg-[#752E1A]">
                <span>Không gian giáo viên</span>
                <ArrowRight
                  className="h-4 w-4 text-[#F5BF53] transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Subtle Separate Admin Access Footer */}
      <footer className="relative z-10 border-t border-[#EBD9B5] bg-[#FFFCF5]/95 px-4 py-3 text-center sm:px-8">
        <div className="mx-auto flex w-full max-w-[1160px] flex-wrap items-center justify-between gap-2 text-xs text-[#48635C]">
          <span>Chọn đúng vai trò để đăng nhập hoặc đăng ký tài khoản mới.</span>
          <Link
            to={ROUTES.ADMIN_LOGIN}
            className="inline-flex items-center gap-1 font-semibold text-[#28584C] hover:underline"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#E98B59]" aria-hidden="true" />
            <span>Cổng quản trị hệ thống</span>
          </Link>
        </div>
      </footer>
    </main>
  );
}
