import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  Layers,
  Lock,
  Map,
  ScrollText,
  Sparkles,
  Users,
} from 'lucide-react';
import { APP_CONFIG } from '../../app/config/appConfig';
import { ROUTE_REGISTRY, ROUTES } from '../../constants/routes';
import { PagePlaceholder, type RelatedLink } from '../../components/common/PagePlaceholder';

function getRouteMeta(code: string) {
  const found = ROUTE_REGISTRY.find((r) => r.code === code);
  if (!found) {
    throw new Error(`Missing route metadata for code ${code}`);
  }
  return found;
}

const PUBLIC_RELATED: RelatedLink[] = [
  { code: 'P00', label: 'Trang mở đầu', to: ROUTES.HOME },
  { code: 'P01', label: 'Lựa chọn vai trò', to: ROUTES.WELCOME },
  { code: 'P02', label: 'Đăng nhập', to: ROUTES.LOGIN },
  { code: 'P03', label: 'Đăng ký', to: ROUTES.REGISTER },
  { code: 'P04', label: 'Giới thiệu', to: ROUTES.ABOUT },
  { code: 'P05', label: 'Hướng dẫn', to: ROUTES.GUIDE },
];

function PublicRoutePlaceholder({
  code,
  backTo,
  backLabel,
  extra,
}: {
  code: string;
  backTo: string;
  backLabel?: string;
  extra?: React.ReactNode;
}) {
  const meta = getRouteMeta(code);
  return (
    <PagePlaceholder
      moduleCode={meta.code}
      moduleName={meta.name}
      purpose={meta.purpose}
      phaseTarget={meta.phaseTarget}
      sceneId={meta.sceneId}
      backTo={backTo}
      backLabel={backLabel}
      surface="paper"
      assetRequired={meta.assetRequired}
      relatedLinks={PUBLIC_RELATED.filter((l) => l.code !== code)}
      extra={extra}
    />
  );
}

export function HomePlaceholderPage() {
  return (
    <PublicRoutePlaceholder
      code="P00"
      backTo={ROUTES.ABOUT}
      backLabel="Xem giới thiệu (P04)"
    />
  );
}

export function WelcomePlaceholderPage() {
  return (
    <PublicRoutePlaceholder
      code="P01"
      backTo={ROUTES.HOME}
      backLabel="Về trang mở đầu (P00)"
    />
  );
}

export function LoginPlaceholderPage() {
  const location = useLocation();
  const state = location.state as { from?: string; reason?: string } | null;

  return (
    <PublicRoutePlaceholder
      code="P02"
      backTo={ROUTES.WELCOME}
      backLabel="Về lựa chọn vai trò (P01)"
      extra={
        state?.reason === 'AUTH_REQUIRED' ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-[#e2cea3] bg-[#fcf6e8] p-4 text-sm text-[#7c5c26]"
          >
            <Lock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Yêu cầu phiên truy cập để mở tuyến được bảo vệ</p>
              <p className="mt-1 text-xs leading-relaxed">
                Bạn vừa truy cập <code className="font-mono font-bold">{state.from}</code> khi chưa
                có phiên đăng nhập. Vui lòng chọn vai trò và đăng nhập để tiếp tục hành trình.
              </p>
            </div>
          </div>
        ) : null
      }
    />
  );
}

export function RegisterPlaceholderPage() {
  return (
    <PublicRoutePlaceholder
      code="P03"
      backTo={ROUTES.LOGIN}
      backLabel="Về đăng nhập (P02)"
    />
  );
}

const ABOUT_PILLARS = [
  {
    icon: Compass,
    title: 'Phiêu lưu 2.5D trực quan',
    desc: 'Học sinh hóa thân thành nhà khám phá trẻ, bước qua không gian trường học, thư viện và bản đồ di sản sống động.',
  },
  {
    icon: ScrollText,
    title: 'Hộ chiếu Di sản số',
    desc: 'Ghi nhận từng chặng đường khám phá, sưu tầm dấu ấn văn hóa và lưu giữ thành quả học tập một cách tự hào.',
  },
  {
    icon: Layers,
    title: 'Học liệu chuẩn sư phạm 5K',
    desc: 'Kiến thức lịch sử – văn hóa được biên soạn có hệ thống, gần gũi với học sinh THCS, bắt đầu từ Cố đô Huế.',
  },
  {
    icon: GraduationCap,
    title: 'Cổng Giáo viên khoa học',
    desc: 'Không gian quản lý lớp học, giao nhiệm vụ và theo dõi tiến độ tách biệt rõ ràng với giao diện trò chơi.',
  },
] as const;

const JOURNEY_MILESTONES = [
  {
    step: '01',
    title: 'Khởi tạo Nhà khám phá',
    detail: 'Đăng nhập vai trò học sinh và tự thiết kế nhân vật đồng hành mang dấu ấn riêng.',
  },
  {
    step: '02',
    title: 'FPT School Huế & Thư viện',
    detail: 'Gặp gỡ thầy cô hướng dẫn, tìm hiểu tư liệu nền tảng và nhận Hộ chiếu Di sản.',
  },
  {
    step: '03',
    title: 'Bản đồ Việt Nam & Cố đô Huế',
    detail: 'Mở khóa bản đồ hành trình, lựa chọn các trạm di sản giàu chiều sâu lịch sử.',
  },
  {
    step: '04',
    title: 'Trải nghiệm & Đóng dấu Hộ chiếu',
    detail: 'Hoàn thành nhiệm vụ tương tác, tổng hợp bài học và lưu dấu ấn vào Hộ chiếu.',
  },
] as const;

export function AboutPlaceholderPage() {
  return (
    <div className="space-y-8 hf-fade-up">
      {/* Hero Editorial Card */}
      <section className="relative overflow-hidden rounded-[28px] border border-[#d6be8a] bg-gradient-to-br from-[#1d3e32] via-[#264d3f] to-[#173026] px-6 py-10 text-[#fffaf0] shadow-[0_20px_48px_rgba(22,42,34,0.22)] sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(229,162,55,0.26)_0%,transparent_70%)]"
        />
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#f2cf83]/40 bg-[#122921]/60 px-3.5 py-1 text-[11px] font-bold tracking-[0.16em] text-[#f5d589] uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Về dự án {APP_CONFIG.appName}</span>
          </span>
          <h1
            className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#fffaf0] sm:text-4xl"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            {APP_CONFIG.tagline}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#e8dfc9] sm:text-base">
            <strong>{APP_CONFIG.appName}</strong> ({APP_CONFIG.appEnglishName}) là nền tảng giáo dục
            di sản số kết hợp trải nghiệm trò chơi phiêu lưu 2.5D và hệ thống quản lý học tập dành
            cho học sinh THCS cùng giáo viên, khởi đầu hành trình từ đơn vị tiên phong{' '}
            <strong className="text-[#f5d589]">{APP_CONFIG.pilotUnit}</strong>.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={ROUTES.AUTH}
              className="hf-gold-cta inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
            >
              <span>Bắt đầu hành trình</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to={ROUTES.GUIDE}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#f8df9c]/30 bg-white/10 px-5 py-3 text-sm font-semibold text-[#fffaf0] backdrop-blur-sm transition hover:bg-white/18"
            >
              <BookOpen className="h-4 w-4 text-[#f2c46d]" aria-hidden="true" />
              <span>Xem hướng dẫn</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Four Pillars Grid */}
      <section aria-labelledby="about-pillars-heading">
        <div className="mb-5">
          <p className="text-xs font-bold tracking-[0.16em] text-heritage-gold-dark uppercase">
            Giá trị cốt lõi
          </p>
          <h2
            id="about-pillars-heading"
            className="mt-1 font-serif text-2xl font-bold text-heritage-green-dark"
          >
            Bốn trụ cột của hệ sinh thái học tập di sản
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {ABOUT_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="group rounded-2xl border border-[#dfd2b5] bg-[#fffdf8] p-6 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-[#cfa961] hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#e5a237]/35 bg-[#fbf3df] text-heritage-green transition group-hover:bg-heritage-green group-hover:text-[#f8f1dd]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-serif text-lg font-bold text-[#1f2924]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4b5952]">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Journey Timeline */}
      <section className="rounded-[24px] border border-[#dfd2b5] bg-[#fdf9ee] p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-heritage-gold-dark uppercase">
              Lộ trình trải nghiệm
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-heritage-green-dark">
              Hành trình khám phá của học sinh
            </h2>
          </div>
          <Link
            to={ROUTES.HOME}
            className="text-xs font-bold text-heritage-green hover:underline"
          >
            Quay về trang chủ →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {JOURNEY_MILESTONES.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-[#e5d9bc] bg-[#fffdf8] p-5 shadow-xs"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-heritage-green text-xs font-extrabold text-[#f5d589]">
                {item.step}
              </span>
              <h3 className="mt-3 font-serif text-base font-bold text-[#1f2924]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526059]">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

const STUDENT_STEPS = [
  {
    title: 'Chọn vai trò Học sinh & đăng nhập',
    desc: 'Từ trang chủ nhấn “Bắt đầu hành trình”, chọn cổng Học sinh rồi đăng nhập hoặc tạo tài khoản mới.',
  },
  {
    title: 'Tạo nhân vật Nhà khám phá',
    desc: 'Lựa chọn ngoại hình, trang phục và tên gọi để đồng hành xuyên suốt bản đồ di sản.',
  },
  {
    title: 'Khám phá Trường & Thư viện Huế',
    desc: 'Ghé thăm FPT School Huế, vào thư viện tìm hiểu tư liệu và kích hoạt Hộ chiếu Di sản của riêng bạn.',
  },
  {
    title: 'Chinh phục Bản đồ & Trạm Di sản',
    desc: 'Mở Bản đồ Việt Nam → Bản đồ Huế, tham gia các trạm di sản, hoàn thành nhiệm vụ và sưu tầm dấu ấn.',
  },
] as const;

const TEACHER_STEPS = [
  {
    title: 'Truy cập Cổng Giáo viên riêng biệt',
    desc: 'Chọn vai trò Giáo viên tại màn hình chọn vai trò để mở không gian quản lý học tập chuyên biệt.',
  },
  {
    title: 'Tổ chức lớp học & giao hành trình',
    desc: 'Quản lý danh sách lớp, kho di sản 5K và phân công các chặng khám phá phù hợp với chương trình học.',
  },
  {
    title: 'Theo dõi tiến độ & đánh giá',
    desc: 'Xem báo cáo học tập trực quan và đồng hành cùng học sinh trong suốt quá trình trải nghiệm.',
  },
] as const;

export function GuidePlaceholderPage() {
  return (
    <div className="space-y-8 hf-fade-up">
      {/* Header Card */}
      <section className="rounded-[28px] border border-[#d6be8a] bg-gradient-to-br from-[#fdf9ee] via-[#f8f1dd] to-[#efe2c2] px-6 py-8 shadow-sm sm:px-10 sm:py-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#cfa961]/50 bg-[#fffdf8] px-3.5 py-1 text-[11px] font-bold tracking-[0.14em] text-[#8a5314] uppercase">
          <Map className="h-3.5 w-3.5 text-[#c9821d]" aria-hidden="true" />
          <span>Hướng dẫn sử dụng</span>
        </span>
        <h1
          className="mt-3 text-3xl font-bold text-heritage-green-dark sm:text-4xl"
          style={{ fontFamily: "'Lora', Georgia, serif" }}
        >
          Bắt đầu nhanh cùng Dấu Chân Di Sản
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4f4331] sm:text-base">
          Tài liệu hướng dẫn ngắn gọn giúp học sinh THCS và giáo viên dễ dàng làm quen, đăng nhập
          đúng cổng vai trò và tận hưởng trọn vẹn hành trình khám phá di sản.
        </p>
      </section>

      {/* Two-Track Guide Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Student Track */}
        <section className="rounded-[24px] border border-[#e0cea4] bg-[#fffdf8] p-6 shadow-xs sm:p-7">
          <div className="flex items-center gap-3 border-b border-[#efe3c8] pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fbf3df] text-[#8a4d0e] border border-[#e5a237]/40">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-bold text-[#22180c]">Dành cho Học sinh</h2>
              <p className="text-xs text-[#6e5a3e]">4 bước từ đăng nhập đến mở khóa bản đồ Huế</p>
            </div>
          </div>

          <ol className="mt-5 space-y-4">
            {STUDENT_STEPS.map((item, idx) => (
              <li key={item.title} className="flex items-start gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-heritage-green text-xs font-extrabold text-[#f5d589]">
                  {idx + 1}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#1f2924]">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#526059]">{item.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 pt-4 border-t border-[#efe3c8]">
            <Link
              to={ROUTES.AUTH_STUDENT}
              className="inline-flex items-center gap-2 rounded-xl bg-heritage-green px-4 py-2.5 text-xs font-bold text-[#fffaf0] transition hover:bg-heritage-green-dark"
            >
              <span>Vào cổng Học sinh</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Teacher Track */}
        <section className="rounded-[24px] border border-[#cbdcd4] bg-[#f9fcfb] p-6 shadow-xs sm:p-7">
          <div className="flex items-center gap-3 border-b border-[#ddebe4] pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e7efeb] text-heritage-green border border-[#284e40]/20">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-bold text-[#153126]">Dành cho Giáo viên</h2>
              <p className="text-xs text-[#4b695d]">3 bước tổ chức lớp và theo dõi hành trình</p>
            </div>
          </div>

          <ol className="mt-5 space-y-4">
            {TEACHER_STEPS.map((item, idx) => (
              <li key={item.title} className="flex items-start gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-deep-blue text-xs font-extrabold text-white">
                  {idx + 1}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#153126]">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#466156]">{item.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 rounded-xl border border-[#d6e6de] bg-white/80 p-4 text-xs text-[#3b574c]">
            <p className="flex items-center gap-1.5 font-bold text-heritage-green-dark">
              <CheckCircle2 className="h-4 w-4 text-[#2c6e49]" aria-hidden="true" />
              <span>Mẹo tối ưu trải nghiệm</span>
            </p>
            <p className="mt-1 leading-relaxed">
              Nếu sử dụng thiết bị cấu hình thấp, bạn có thể chuyển sang chế độ{' '}
              <strong>Chuyển động: Tĩnh</strong> ngay ở góc dưới bên phải trang chủ.
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-[#ddebe4]">
            <Link
              to={ROUTES.AUTH_TEACHER}
              className="inline-flex items-center gap-2 rounded-xl bg-deep-blue px-4 py-2.5 text-xs font-bold text-white transition hover:bg-deep-blue-dark"
            >
              <span>Vào cổng Giáo viên</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
