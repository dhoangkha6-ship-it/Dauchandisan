import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  BookOpen,
  ClipboardList,
  Compass,
  GraduationCap,
  ScrollText,
  ShieldCheck,
} from 'lucide-react';
import { BrandIdentity } from '../../../components/brand/BrandIdentity';
import { ROUTES } from '../../../constants/routes';
import { CharacterGender } from '../../../domain/types/enums';
import scenicVietnamBackdrop from '../../../assets/images/welcome_vietnam_scenic_1796363505914.jpg';
import { CharacterRenderer } from '../../character/components/CharacterRenderer';
import { useSessionStore } from '../../../stores/sessionStore';
import { useUIStore } from '../../../stores/uiStore';
import { resolvePostAuthRedirect } from '../validation/auth.validation';

interface RouteLocationState {
  from?: string;
}

const PORTAL_BOY = {
  gender: CharacterGender.MALE,
  skinToneId: 'skin_natural' as const,
  hairColorId: 'hair_dark_espresso' as const,
  faceId: 'face_cheerful' as const,
  outfitId: 'uniform_default' as const,
  accessoryIds: ['acc_backpack'],
  displayName: 'Nam sinh',
};

const PORTAL_GIRL = {
  gender: CharacterGender.FEMALE,
  skinToneId: 'skin_bright' as const,
  hairColorId: 'hair_dark_espresso' as const,
  faceId: 'face_curious' as const,
  outfitId: 'uniform_default' as const,
  accessoryIds: ['acc_crossbody_bag'],
  displayName: 'Nữ sinh',
};

const PORTAL_TEACHER = {
  gender: CharacterGender.FEMALE,
  skinToneId: 'skin_natural' as const,
  hairColorId: 'hair_dark_espresso' as const,
  faceId: 'face_cheerful' as const,
  outfitId: 'outfit_ao_dai_white' as const,
  accessoryIds: ['acc_glasses'],
  displayName: 'Giáo viên',
};

/**
 * SC-02A — V4.0 Adventure Path Role Selection Screen.
 * - Brand-left header with clean back-to-home button on the right.
 * - Balanced dual adventure portals (HỌC SINH vs GIÁO VIÊN) with unified lighting, scale, and role-specific props.
 * - Zero inline login form; subtle hover/focus character greeting without distortion.
 */
export function RoleSelectionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const authStatus = useSessionStore((s) => s.authStatus);
  const currentRole = useSessionStore((s) => s.role);
  const currentAccountStatus = useSessionStore((s) => s.accountStatus);
  const [hoveredPortal, setHoveredPortal] = useState<'student' | 'teacher' | null>(null);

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
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-hidden bg-[#152d25] text-[#f8f1dd]"
    >
      {/* Unified Scenic Heritage Backdrop */}
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <img
          src={scenicVietnamBackdrop}
          alt=""
          className="h-full w-full scale-105 object-cover opacity-32"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0e231c]/88 via-[#163329]/82 to-[#0d1f19]/95" />
      </div>

      {/* Top Navigation Bar: Brand LEFT, Back-to-Home RIGHT */}
      <header className="relative z-10 mx-auto w-full max-w-[1220px] px-4 pt-4 sm:px-8 sm:pt-5">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#f2e2be]/18 bg-[#10261e]/86 px-4 py-2.5 shadow-[0_8px_22px_rgba(6,16,12,0.3)] backdrop-blur-md sm:px-5">
          <Link to={ROUTES.HOME} className="transition-opacity hover:opacity-95">
            <BrandIdentity variant="compact" tone="light" />
          </Link>

          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center gap-2 rounded-xl border border-[#e6c478]/40 bg-[#19382d]/85 px-3.5 py-2 text-xs font-bold text-[#fffaf0] transition hover:border-[#f0c975]/75 hover:bg-[#234d3e]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#f0c56b]" aria-hidden="true" />
            <span>Quay lại trang chủ</span>
          </Link>
        </div>
      </header>

      {/* Main Adventure Path Selection Stage */}
      <section className="relative z-10 mx-auto flex w-full max-w-[1120px] flex-1 flex-col items-center justify-center px-4 py-6 sm:px-8">
        <div className="mb-6 text-center">
          <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#f0c975] uppercase">
            Lựa chọn con đường trải nghiệm
          </p>
          <h1
            className="mt-2 text-2xl font-bold tracking-tight text-[#fffaf0] sm:text-4xl"
            style={{ fontFamily: "'Lora', 'Noto Serif', Georgia, serif" }}
          >
            Bạn muốn bắt đầu hành trình với vai trò nào?
          </h1>
        </div>

        <div className="grid w-full max-w-[1020px] grid-cols-1 gap-6 md:grid-cols-2 lg:gap-7">
          {/* PATH 01 — HỌC SINH */}
          <button
            type="button"
            data-testid="select-role-student"
            onClick={() => handleChooseRole(ROUTES.AUTH_STUDENT)}
            onMouseEnter={() => setHoveredPortal('student')}
            onMouseLeave={() => setHoveredPortal((curr) => (curr === 'student' ? null : curr))}
            onFocus={() => setHoveredPortal('student')}
            onBlur={() => setHoveredPortal((curr) => (curr === 'student' ? null : curr))}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[26px] border border-[#dfc286]/65 bg-gradient-to-b from-[#f6f1e4] via-[#f2e8d2] to-[#e4d3b0] p-6 text-left text-[#1f2c26] shadow-[0_20px_46px_rgba(7,18,14,0.42)] transition duration-200 hover:-translate-y-1 hover:border-[#f0c05a] focus-visible:outline-2 focus-visible:outline-[#f0c05a]"
          >
            {/* Subtle Directional Daylight Accent on Hover */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_50%_15%,rgba(255,250,235,0.92)_0%,transparent_72%)] transition-opacity duration-200 ${
                hoveredPortal === 'student' ? 'opacity-100' : 'opacity-65'
              }`}
            />

            {/* Top Role Tag & Expedition Props */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d4b3c] px-3 py-1 text-xs font-extrabold tracking-wide text-[#fff8e8]">
                <Compass className="h-3.5 w-3.5 text-[#f2cb72]" aria-hidden="true" />
                <span>HỌC SINH</span>
              </span>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#634c29]">
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#d6c29a] bg-[#fffcf4]/85 px-2 py-0.5">
                  <Backpack className="h-3 w-3 text-[#c86a12]" aria-hidden="true" />
                  Balo
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#d6c29a] bg-[#fffcf4]/85 px-2 py-0.5">
                  <BookOpen className="h-3 w-3 text-[#1d4b3c]" aria-hidden="true" />
                  Sổ tay
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#d6c29a] bg-[#fffcf4]/85 px-2 py-0.5">
                  <Compass className="h-3 w-3 text-[#9c2824]" aria-hidden="true" />
                  La bàn
                </span>
              </div>
            </div>

            {/* Grounded Character Stage */}
            <div className="relative z-10 my-3 flex h-[230px] w-full items-end justify-center sm:h-[250px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 h-6 w-56 rounded-[100%] bg-[#705832]/26 blur-md"
              />
              <div className="relative -mr-9 h-[222px] w-[146px] sm:-mr-10 sm:h-[244px] sm:w-[162px]">
                <CharacterRenderer
                  config={PORTAL_BOY}
                  rigOverride="boy"
                  animationState={hoveredPortal === 'student' ? 'WAVE' : 'IDLE'}
                  yaw={hoveredPortal === 'student' ? 0.1 : 0.22}
                  reducedMotion={reducedMotion}
                  showShadow
                  size="fill"
                  className="h-full w-full"
                />
              </div>
              <div className="relative z-10 -ml-2 h-[214px] w-[142px] sm:h-[236px] sm:w-[156px]">
                <CharacterRenderer
                  config={PORTAL_GIRL}
                  rigOverride="girl"
                  animationState={hoveredPortal === 'student' ? 'WAVE' : 'IDLE'}
                  yaw={hoveredPortal === 'student' ? -0.08 : -0.2}
                  reducedMotion={reducedMotion}
                  showShadow
                  size="fill"
                  className="h-full w-full"
                />
              </div>
            </div>

            {/* Description & CTA */}
            <div className="relative z-10 border-t border-[#d8c49a] pt-4">
              <h2
                className="text-xl font-bold tracking-wide text-[#17322b] sm:text-2xl"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                HỌC SINH
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4f422d]">
                Khám phá di sản, hoàn thành nhiệm vụ và tích lũy những dấu chân của riêng mình.
              </p>
              <div className="mt-4 inline-flex w-full items-center justify-between rounded-2xl bg-[#1d4b3c] px-4 py-3 text-sm font-extrabold text-[#fff8e8] transition group-hover:bg-[#245c4a]">
                <span>Bắt đầu khám phá</span>
                <ArrowRight
                  className="h-4 w-4 text-[#f2cb72] transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </div>
          </button>

          {/* PATH 02 — GIÁO VIÊN */}
          <button
            type="button"
            data-testid="select-role-teacher"
            onClick={() => handleChooseRole(ROUTES.AUTH_TEACHER)}
            onMouseEnter={() => setHoveredPortal('teacher')}
            onMouseLeave={() => setHoveredPortal((curr) => (curr === 'teacher' ? null : curr))}
            onFocus={() => setHoveredPortal('teacher')}
            onBlur={() => setHoveredPortal((curr) => (curr === 'teacher' ? null : curr))}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[26px] border border-[#dfc286]/65 bg-gradient-to-b from-[#f6f1e4] via-[#edf1e8] to-[#dbe4db] p-6 text-left text-[#1f2c26] shadow-[0_20px_46px_rgba(7,18,14,0.42)] transition duration-200 hover:-translate-y-1 hover:border-[#f0c05a] focus-visible:outline-2 focus-visible:outline-[#f0c05a]"
          >
            {/* Matching Directional Daylight Accent on Hover */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_50%_15%,rgba(255,252,242,0.92)_0%,transparent_72%)] transition-opacity duration-200 ${
                hoveredPortal === 'teacher' ? 'opacity-100' : 'opacity-65'
              }`}
            />

            {/* Top Role Tag & Teaching Props */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#7b3a1d] px-3 py-1 text-xs font-extrabold tracking-wide text-[#fff8e8]">
                <GraduationCap className="h-3.5 w-3.5 text-[#f2cb72]" aria-hidden="true" />
                <span>GIÁO VIÊN</span>
              </span>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#324d43]">
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#c3d3ca] bg-[#fffcf4]/85 px-2 py-0.5">
                  <BookOpen className="h-3 w-3 text-[#1d4b3c]" aria-hidden="true" />
                  Sách
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#c3d3ca] bg-[#fffcf4]/85 px-2 py-0.5">
                  <ScrollText className="h-3 w-3 text-[#9c2824]" aria-hidden="true" />
                  Học liệu
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#c3d3ca] bg-[#fffcf4]/85 px-2 py-0.5">
                  <ClipboardList className="h-3 w-3 text-[#7b3a1d]" aria-hidden="true" />
                  Sổ theo dõi
                </span>
              </div>
            </div>

            {/* Grounded Teacher Stage with Heritage Study Prop Vignette for Balanced Composition */}
            <div className="relative z-10 my-3 flex h-[230px] w-full items-end justify-center gap-3 sm:h-[250px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 h-6 w-56 rounded-[100%] bg-[#2d4d42]/24 blur-md"
              />
              <div className="relative z-10 h-[230px] w-[166px] sm:h-[250px] sm:w-[180px]">
                <CharacterRenderer
                  config={PORTAL_TEACHER}
                  rigOverride="teacher"
                  animationState={hoveredPortal === 'teacher' ? 'WAVE' : 'IDLE'}
                  yaw={hoveredPortal === 'teacher' ? -0.06 : -0.18}
                  reducedMotion={reducedMotion}
                  showShadow
                  size="fill"
                  className="h-full w-full"
                />
              </div>
              <div className="mb-4 hidden w-[138px] rounded-2xl border border-[#c4d4cb] bg-[#fffcf5]/90 p-3 text-left shadow-xs sm:block">
                <p className="text-[10px] font-extrabold tracking-wider text-[#1d4b3c] uppercase">
                  Hồ sơ giảng dạy
                </p>
                <p className="mt-1 text-[11px] leading-snug text-[#465b53]">
                  Giao hành trình di sản, chấm Rubric 0–2 và theo dõi tiến độ từng lớp học.
                </p>
              </div>
            </div>

            {/* Description & CTA */}
            <div className="relative z-10 border-t border-[#c4d3c9] pt-4">
              <h2
                className="text-xl font-bold tracking-wide text-[#17322b] sm:text-2xl"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                GIÁO VIÊN
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#3a5047]">
                Tổ chức hoạt động, đồng hành và theo dõi hành trình khám phá của học sinh.
              </p>
              <div className="mt-4 inline-flex w-full items-center justify-between rounded-2xl bg-[#7b3a1d] px-4 py-3 text-sm font-extrabold text-[#fff8e8] transition group-hover:bg-[#914624]">
                <span>Không gian giáo viên</span>
                <ArrowRight
                  className="h-4 w-4 text-[#f2cb72] transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Subtle Separate Admin Access Footer (Never mixed into Student/Teacher choices) */}
      <footer className="relative z-10 border-t border-[#f2e2be]/12 bg-[#0d1f19]/75 px-4 py-2.5 text-center sm:px-8">
        <div className="mx-auto flex w-full max-w-[1220px] flex-wrap items-center justify-between gap-2 text-[11px] text-[#d4cab4]/80">
          <span>Chọn đúng vai trò để tiếp tục hành trình đăng nhập hoặc tạo tài khoản mới.</span>
          <Link
            to={ROUTES.ADMIN_LOGIN}
            className="inline-flex items-center gap-1 font-semibold text-[#e8c675] hover:underline"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cổng quản trị hệ thống</span>
          </Link>
        </div>
      </footer>
    </main>
  );
}
