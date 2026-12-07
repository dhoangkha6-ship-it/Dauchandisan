import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  GraduationCap,
  Lock,
  LogIn,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { AccountGrowthChart, DailyLoginChart, DistributionCard } from '../components/AdminCharts';
import { adminApi, type AdminDashboardResponse } from '../services/adminApi';

type RangeKey = 'today' | '7d' | '30d' | 'custom';

export function AdminDashboardPage() {
  const [range, setRange] = useState<RangeKey>('7d');
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().slice(0, 10);
  });
  const [customTo, setCustomTo] = useState(() => new Date().toISOString().slice(0, 10));

  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getDashboard({
        range,
        from: range === 'custom' ? customFrom : undefined,
        to: range === 'custom' ? customTo : undefined,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu tổng quan.');
    } finally {
      setLoading(false);
    }
  }, [range, customFrom, customTo]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const kpis = data?.kpis;
  const recentMinutes = data?.meta.recentActivityMinutes ?? 5;

  const kpiCards = [
    {
      label: 'Tổng người dùng',
      value: kpis?.totalUsers ?? 0,
      sub: `+${kpis?.newUsersInRange ?? 0} trong kỳ lọc`,
      icon: Users,
      accent: 'text-heritage-green bg-[#e9f2ee]',
    },
    {
      label: 'Tài khoản Học sinh',
      value: kpis?.totalStudents ?? 0,
      sub: 'Vai trò STUDENT',
      icon: UserCheck,
      accent: 'text-[#a36312] bg-[#fdf1dc]',
    },
    {
      label: 'Tài khoản Giáo viên',
      value: kpis?.totalTeachers ?? 0,
      sub: `${kpis?.pendingTeachers ?? 0} đang chờ xác minh`,
      icon: GraduationCap,
      accent: 'text-[#1c5c70] bg-[#e6f3f8]',
    },
    {
      label: 'Giáo viên chờ duyệt',
      value: kpis?.pendingTeachers ?? 0,
      sub: 'Cần quản trị viên phê duyệt',
      icon: Clock,
      accent: 'text-[#9e5e10] bg-[#fef4db]',
      linkTo: ROUTES.ADMIN_TEACHERS,
    },
    {
      label: `Hoạt động gần đây (≤ ${recentMinutes}p)`,
      value: kpis?.recentlyActiveUsers ?? 0,
      sub: `${kpis?.activeSessionsCount ?? 0} phiên còn hiệu lực`,
      icon: Activity,
      accent: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Đăng nhập hôm nay',
      value: kpis?.totalLoginsToday ?? 0,
      sub: `${kpis?.totalLoginsInRange ?? 0} lượt trong kỳ lọc`,
      icon: LogIn,
      accent: 'text-heritage-green bg-[#ebf3ef]',
    },
    {
      label: 'Đăng nhập thất bại hôm nay',
      value: kpis?.failedLoginsToday ?? 0,
      sub: 'Ghi nhận tự động & giới hạn tần suất',
      icon: ShieldAlert,
      accent: 'text-[#a83226] bg-[#fceae8]',
    },
    {
      label: 'Tài khoản bị khóa',
      value: kpis?.suspendedUsers ?? 0,
      sub: 'Dữ liệu học tập vẫn được bảo toàn',
      icon: Lock,
      accent: 'text-[#6c3b36] bg-[#f6e8e6]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3dac7] bg-white px-4 py-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'today', label: 'Hôm nay' },
              { key: '7d', label: '7 ngày' },
              { key: '30d', label: '30 ngày' },
              { key: 'custom', label: 'Tùy chỉnh' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setRange(item.key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                range === item.key
                  ? 'bg-heritage-green text-white shadow-xs'
                  : 'bg-[#f4efe4] text-[#45544c] hover:bg-[#ebe3d2]'
              }`}
            >
              {item.label}
            </button>
          ))}

          {range === 'custom' && (
            <div className="ml-1 flex flex-wrap items-center gap-1.5 text-xs">
              <input
                type="date"
                aria-label="Từ ngày"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-lg border border-[#d6ccb6] bg-[#fffdf9] px-2.5 py-1 text-xs"
              />
              <span className="text-[#78857d]">→</span>
              <input
                type="date"
                aria-label="Đến ngày"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded-lg border border-[#d6ccb6] bg-[#fffdf9] px-2.5 py-1 text-xs"
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8ceb8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2d3b34] hover:bg-[#f6f1e6] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Pending Teachers Alert */}
      {(kpis?.pendingTeachers ?? 0) > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7cfa0] bg-[#fcf6e8] px-4 py-3 text-xs text-[#6e4c12]">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-[#b47412]" />
            <span>
              Có <strong>{kpis?.pendingTeachers}</strong> tài khoản giáo viên đang chờ xác minh để
              kích hoạt quyền truy cập.
            </span>
          </div>
          <Link
            to={ROUTES.ADMIN_TEACHERS}
            className="inline-flex items-center gap-1 rounded-lg bg-[#9a6310] px-3 py-1.5 font-semibold text-white hover:bg-[#82520b]"
          >
            <span>Xử lý ngay</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* 8 Real KPI Cards */}
      <section aria-label="Chỉ số tổng quan hệ thống" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const inner = (
            <div className="flex h-full flex-col justify-between rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs transition hover:border-[#ccb98c]">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-[#5a6961]">{card.label}</p>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.accent}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3">
                <p className="font-display text-2xl font-bold text-[#1f2924] tabular-nums">
                  {loading && !data ? '—' : card.value}
                </p>
                <p className="mt-1 text-[11px] text-[#75837b]">{card.sub}</p>
              </div>
            </div>
          );

          return card.linkTo ? (
            <Link key={card.label} to={card.linkTo} className="block">
              {inner}
            </Link>
          ) : (
            <div key={card.label}>{inner}</div>
          );
        })}
      </section>

      {/* Dedicated PHASE 04 Character Creation Tracking Strip */}
      <section
        aria-label="Tiến độ tạo nhân vật học sinh"
        className="flex flex-col gap-4 rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-5"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fef0d4] text-[#9b5810]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#1f2924]">
              Theo dõi khởi tạo nhân vật học sinh (PHASE 04)
            </p>
            <p className="mt-0.5 text-xs text-[#64736b]">
              Đã tạo nhân vật: <strong className="text-emerald-800">{kpis?.studentsWithCharacter ?? 0}</strong> · Chưa tạo:{' '}
              <strong className="text-[#9e5e10]">{kpis?.studentsWithoutCharacter ?? 0}</strong> · Tỷ lệ hoàn tất:{' '}
              <strong className="text-[#1f2924]">{kpis?.characterCompletionRate ?? 0}%</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden w-36 sm:block">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#efe8d8]">
              <div
                className="h-full rounded-full bg-heritage-green transition-all"
                style={{ width: `${kpis?.characterCompletionRate ?? 0}%` }}
              />
            </div>
          </div>
          <Link
            to={ROUTES.ADMIN_CHARACTERS}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-heritage-green px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-heritage-green-light"
          >
            <span>Quản lý nhân vật</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* PHASE 05 Real FPT School Huế Onboarding Funnel (zero fabricated numbers) */}
      <section
        aria-label="Tiến độ phân cảnh FPT School Huế"
        data-testid="admin-school-onboarding-funnel"
        className="rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs sm:px-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-[#1f2924]">
              Tiến độ khởi hành tại FPT School Huế (PHASE 05)
            </p>
            <p className="mt-0.5 text-xs text-[#64736b]">
              Số liệu thực tế tổng hợp từ bảng <span className="font-mono">school_progress</span> — không theo dõi thao tác bàn phím hay tọa độ thời gian thực.
            </p>
          </div>
          <span className="rounded-lg bg-[#eef5f1] px-2.5 py-1 font-mono text-[11px] font-semibold text-heritage-green">
            Mission INTRO-SCHOOL-001
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Đã tạo nhân vật', value: kpis?.studentsWithCharacter ?? 0, testId: 'kpi-char-created' },
            { label: 'Bắt đầu trường học', value: kpis?.schoolIntroStartedCount ?? 0, testId: 'kpi-school-started' },
            { label: 'Đã gặp giáo viên', value: kpis?.teacherMetCount ?? 0, testId: 'kpi-teacher-met' },
            { label: 'Hoàn thành nhiệm vụ', value: kpis?.schoolIntroCompletedCount ?? 0, testId: 'kpi-intro-completed' },
            { label: 'Mở khóa Thư viện', value: kpis?.libraryUnlockedCount ?? 0, testId: 'kpi-library-unlocked' },
          ].map((metric) => (
            <div
              key={metric.testId}
              data-testid={metric.testId}
              className="rounded-xl border border-[#ece3cf] bg-[#faf7f0] px-3 py-2.5"
            >
              <p className="text-[11px] font-semibold text-[#5e6c64]">{metric.label}</p>
              <p className="mt-1 font-display text-xl font-bold text-[#1f2924] tabular-nums">
                {loading && !data ? '—' : metric.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* PHASE 06 Real Library & Heritage Passport Funnel (zero fabricated numbers) */}
      <section
        aria-label="Tiến độ Thư viện và Hộ chiếu Di sản"
        data-testid="admin-library-passport-funnel"
        className="rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs sm:px-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-[#1f2924]">
              Tiến độ Thư viện &amp; Hộ chiếu Di sản (PHASE 06)
            </p>
            <p className="mt-0.5 text-xs text-[#64736b]">
              Thống kê thực tế từ bảng <span className="font-mono">library_progress</span> và{' '}
              <span className="font-mono">passports</span> trên SQLite.
            </p>
          </div>
          <span className="rounded-lg bg-[#eef5f1] px-2.5 py-1 font-mono text-[11px] font-semibold text-heritage-green">
            Mission INTRO-LIBRARY-001
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            {
              label: 'Đã vào Thư viện',
              value: loading && !data ? '—' : kpis?.libraryVisitedCount ?? 0,
              testId: 'kpi-library-visited',
            },
            {
              label: 'Đã nhận Hộ chiếu',
              value: loading && !data ? '—' : kpis?.passportIssuedCount ?? 0,
              testId: 'kpi-passport-issued',
            },
            {
              label: 'Hoàn thành Thư viện',
              value: loading && !data ? '—' : kpis?.libraryCompletedCount ?? 0,
              testId: 'kpi-library-completed',
            },
            {
              label: 'Mở khóa Bản đồ VN',
              value: loading && !data ? '—' : kpis?.worldMapUnlockedCount ?? 0,
              testId: 'kpi-world-map-unlocked',
            },
            {
              label: 'Tỷ lệ hoàn thành khởi đầu',
              value: loading && !data ? '—' : `${kpis?.onboardingCompletionRate ?? 0}%`,
              testId: 'kpi-onboarding-completion-rate',
            },
          ].map((metric) => (
            <div
              key={metric.testId}
              data-testid={metric.testId}
              className="rounded-xl border border-[#e4e9e1] bg-[#f7faf6] px-3 py-2.5"
            >
              <p className="text-[11px] font-semibold text-[#55665d]">{metric.label}</p>
              <p className="mt-1 font-display text-xl font-bold text-[#194534] tabular-nums">
                {metric.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Primary Charts */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DailyLoginChart data={data?.charts.dailyLogins ?? []} />
        <AccountGrowthChart data={data?.charts.accountGrowth ?? []} />
      </section>

      {/* Breakdown Distributions */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <DistributionCard
          title="Phân bổ theo vai trò"
          subtitle="Tỷ lệ Học sinh, Giáo viên và Super Admin trong cơ sở dữ liệu"
          items={(data?.charts.roleDistribution ?? []).map((item) => ({
            key: item.role,
            label: item.label,
            count: item.count,
          }))}
          palette={['#d89328', '#1a4d3a', '#4f46e5']}
        />
        <DistributionCard
          title="Trạng thái hoạt động người dùng"
          subtitle={`Phân loại dựa trên heartbeat gần nhất (ngưỡng ${recentMinutes} phút)`}
          items={(data?.charts.activityDistribution ?? []).map((item) => ({
            key: item.status,
            label: item.label,
            count: item.count,
          }))}
          palette={['#15803d', '#64748b', '#9ca3af', '#b91c1c']}
        />
        <DistributionCard
          title="Hoàn tất tạo nhân vật học sinh"
          subtitle="Thống kê thực từ bảng characters (PHASE 04)"
          items={(data?.charts.characterCompletion ?? []).map((item) => ({
            key: item.status,
            label: item.label,
            count: item.count,
          }))}
          palette={['#1a4d3a', '#d97706']}
        />
      </section>
    </div>
  );
}
