import { useEffect, useState } from 'react';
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
  hairColorId: 'hair_chestnut' as const,
  faceId: 'face_cheerful' as const,
  outfitId: 'uniform_default' as const,
  accessoryIds: ['acc_backpack', 'acc_camera'],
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
 * SC-02A — Dedicated Dual Environmental Role Selection Portals (Visual Upgrade V2.0 §X Map 02).
 * - ZERO email/password inputs at this step.
 * - Two spatial role portals (Student Courtyard vs. Teacher Heritage Study) with full-body articulated characters
 *   that look toward the user and wave warmly on hover/focus with subtle lighting transitions.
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
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-hidden bg-[#183128] text-[#f8f1dd]"
    >
      {/* Generalized Scenic Nature Backdrop (Zero Đại Nội / Zero WebGL) */}
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <img
          src={scenicVietnamBackdrop}
          alt=""
          className="h-full w-full scale-105 object-cover opacity-36"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#10271f]/86 via-[#19382d]/78 to-[#0e201a]/94" />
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

      {/* Main Dual Role Portal Stage */}
      <section className="relative z-10 mx-auto flex w-full max-w-[1140px] flex-1 flex-col items-center justify-center px-5 py-6 sm:px-8">
        <div className="hf-fade-up mb-7 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#f2c46d]/35 bg-[#122921]/60 px-4 py-1 text-[11px] font-bold tracking-[0.18em] text-[#f4cf7a] uppercase backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#e5a237]" aria-hidden="true" />
            <span>Bước 1 · Chọn không gian tham gia</span>
          </span>
          <h1
            className="mt-3 text-2xl font-bold tracking-tight text-[#fffaf0] drop-shadow-[0_2px_12px_rgba(8,18,14,0.45)] sm:text-4xl"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            Bạn bắt đầu hành trình với vai trò nào?
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#e6dcc6]">
            Chọn đúng không gian để đăng nhập hoặc tạo tài khoản mới dành riêng cho bạn.
          </p>
        </div>

        <div className="hf-fade-up-delay-1 grid w-full max-w-[980px] grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {/* PORTAL 01: STUDENT SUNLIT COURTYARD SPACE */}
          <button
            type="button"
            data-testid="select-role-student"
            onClick={() => handleChooseRole(ROUTES.AUTH_STUDENT)}
            onMouseEnter={() => setHoveredPortal('student')}
            onMouseLeave={() => setHoveredPortal((curr) => (curr === 'student' ? null : curr))}
            onFocus={() => setHoveredPortal('student')}
            onBlur={() => setHoveredPortal((curr) => (curr === 'student' ? null : curr))}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border border-[#e5a237]/65 bg-gradient-to-b from-[#edf6f8] via-[#f8f1df] to-[#e5d2a7] p-6 text-left text-[#2b1f10] shadow-[0_24px_54px_rgba(8,18,14,0.42)] ring-1 ring-inset ring-white/75 transition duration-300 hover:-translate-y-1.5 hover:border-[#f0b952] hover:shadow-[0_30px_60px_rgba(8,18,14,0.52)] sm:p-7"
          >
            {/* Environmental Horizon & Courtyard Daylight Arch */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-[66%] bg-gradient-to-b from-[#d8eef7]/75 via-[#f9f3e2]/45 to-transparent transition-opacity duration-300 ${
                hoveredPortal === 'student' ? 'opacity-100' : 'opacity-70'
              }`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 bottom-[112px] h-14 rounded-[100%] bg-[radial-gradient(ellipse_at_center,rgba(155,120,66,0.28)_0%,transparent_72%)]"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-xl border border-[#e5a237]/30 bg-[#fffaf0]/90 px-3 py-1.5 text-xs font-extrabold text-[#82460b] shadow-2xs">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Không gian Học sinh</span>
              </span>
              <span className="rounded-full bg-[#714b32]/12 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[#6e472d] uppercase">
                THCS
              </span>
            </div>

            {/* Live Full-Body Articulated Student Duo (waves warmly on hover/focus) */}
            <div className="relative z-10 my-2 flex h-[250px] w-full items-end justify-center sm:h-[280px]">
              <div className="relative -mr-10 h-[242px] w-[158px] transition-transform duration-300 group-hover:-translate-y-1 sm:-mr-12 sm:h-[268px] sm:w-[176px]">
                <CharacterRenderer
                  config={PORTAL_BOY}
                  rigOverride="boy"
                  animationState={hoveredPortal === 'student' ? 'WAVE' : 'IDLE'}
                  yaw={hoveredPortal === 'student' ? 0.08 : 0.25}
                  reducedMotion={reducedMotion}
                  showShadow
                  size="fill"
                  className="h-full w-full"
                />
              </div>
              <div className="relative z-10 -ml-2 h-[234px] w-[152px] transition-transform duration-300 group-hover:-translate-y-1 sm:h-[260px] sm:w-[170px]">
                <CharacterRenderer
                  config={PORTAL_GIRL}
                  rigOverride="girl"
                  animationState={hoveredPortal === 'student' ? 'WAVE' : 'IDLE'}
                  yaw={hoveredPortal === 'student' ? -0.06 : -0.22}
                  reducedMotion={reducedMotion}
                  showShadow
                  size="fill"
                  className="h-full w-full"
                />
              </div>
            </div>

            <div className="relative z-10 border-t border-[#dec898] pt-4">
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

          {/* PORTAL 02: TEACHER HERITAGE STUDY SPACE */}
          <button
            type="button"
            data-testid="select-role-teacher"
            onClick={() => handleChooseRole(ROUTES.AUTH_TEACHER)}
            onMouseEnter={() => setHoveredPortal('teacher')}
            onMouseLeave={() => setHoveredPortal((curr) => (curr === 'teacher' ? null : curr))}
            onFocus={() => setHoveredPortal('teacher')}
            onBlur={() => setHoveredPortal((curr) => (curr === 'teacher' ? null : curr))}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border border-[#8fb3b9]/65 bg-gradient-to-b from-[#eef7f4] via-[#e4f0eb] to-[#cde0d8] p-6 text-left text-[#152d24] shadow-[0_24px_54px_rgba(8,18,14,0.42)] ring-1 ring-inset ring-white/80 transition duration-300 hover:-translate-y-1.5 hover:border-[#4b9a7f] hover:shadow-[0_30px_60px_rgba(8,18,14,0.52)] sm:p-7"
          >
            {/* Environmental Study Daylight Halo */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-[66%] bg-gradient-to-b from-[#ffffff]/80 via-[#e8f5ef]/45 to-transparent transition-opacity duration-300 ${
                hoveredPortal === 'teacher' ? 'opacity-100' : 'opacity-70'
              }`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 bottom-[112px] h-14 rounded-[100%] bg-[radial-gradient(ellipse_at_center,rgba(36,78,64,0.24)_0%,transparent_72%)]"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-xl border border-[#284e40]/18 bg-white/90 px-3 py-1.5 text-xs font-extrabold text-[#1e4638] shadow-2xs">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                <span>Không gian Giáo viên</span>
              </span>
              <span className="rounded-full bg-[#284e40]/12 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[#2f584a] uppercase">
                LMS 5K
              </span>
            </div>

            {/* Live Full-Body Articulated Teacher in Traditional Áo Dài (waves warmly on hover/focus) */}
            <div className="relative z-10 my-2 flex h-[250px] w-full items-end justify-center sm:h-[280px]">
              <div className="relative h-[246px] w-[166px] transition-transform duration-300 group-hover:-translate-y-1 sm:h-[274px] sm:w-[184px]">
                <CharacterRenderer
                  config={PORTAL_TEACHER}
                  rigOverride="teacher"
                  animationState={hoveredPortal === 'teacher' ? 'WAVE' : 'IDLE'}
                  yaw={hoveredPortal === 'teacher' ? 0.04 : -0.18}
                  reducedMotion={reducedMotion}
                  showShadow
                  size="fill"
                  className="h-full w-full"
                />
              </div>
            </div>

            <div className="relative z-10 border-t border-[#b4d1c4] pt-4">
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
