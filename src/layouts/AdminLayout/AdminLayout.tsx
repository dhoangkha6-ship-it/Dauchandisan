import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpenCheck,
  Coins,
  Compass,
  FolderKanban,
  Footprints,
  Home,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquareWarning,
  School,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { NotificationBell } from '../../components/common/NotificationBell';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../features/auth';

const PRIMARY_NAV = [
  { label: 'Tổng quan', to: ROUTES.ADMIN_DASHBOARD, icon: LayoutDashboard },
  { label: 'Quản lý người dùng', to: ROUTES.ADMIN_USERS, icon: Users },
  { label: 'Mã truy cập', to: ROUTES.ADMIN_ACCESS_CODES, icon: KeyRound },
  { label: 'Chính sách truy cập', to: ROUTES.ADMIN_ACCESS_SETTINGS, icon: Lock },
  { label: 'Trung tâm Email', to: ROUTES.ADMIN_EMAIL_SETTINGS, icon: Mail },
  { label: 'Xác minh giáo viên', to: ROUTES.ADMIN_TEACHERS, icon: UserCheck },
  { label: 'Quản lý nhân vật', to: ROUTES.ADMIN_CHARACTERS, icon: Sparkles },
  { label: 'Kinh tế Di sản', to: ROUTES.ADMIN_ECONOMY, icon: Coins },
  { label: 'Hoạt động đăng nhập', to: ROUTES.ADMIN_ACTIVITY, icon: Activity },
  { label: 'Bảo mật & Nhật ký', to: ROUTES.ADMIN_SECURITY, icon: ShieldCheck },
] as const;

const ROADMAP_NAV = [
  { label: 'Lớp học', to: ROUTES.ADMIN_CLASSES, icon: School },
  { label: 'Kho di sản', to: ROUTES.ADMIN_HERITAGES, icon: Compass },
  { label: 'Nhiệm vụ 5K', to: ROUTES.ADMIN_MISSIONS, icon: BookOpenCheck },
  { label: 'Tài nguyên học liệu', to: ROUTES.ADMIN_ASSETS, icon: FolderKanban },
  { label: 'Kiểm duyệt tương tác', to: ROUTES.ADMIN_MODERATION, icon: MessageSquareWarning },
  { label: 'Giải đấu trí tuệ', to: ROUTES.ADMIN_TOURNAMENTS, icon: Trophy },
  { label: 'Báo cáo Educamp', to: ROUTES.ADMIN_REPORTS, icon: BarChart3 },
  { label: 'Cài đặt hệ thống', to: ROUTES.ADMIN_SETTINGS, icon: Settings },
] as const;

const ROUTE_TITLES: Record<string, string> = {
  [ROUTES.ADMIN_DASHBOARD]: 'Tổng quan hệ thống',
  [ROUTES.ADMIN_USERS]: 'Quản lý người dùng',
  [ROUTES.ADMIN_ACCESS_CODES]: 'Quản lý Mã truy cập (Access Codes)',
  [ROUTES.ADMIN_ACCESS_SETTINGS]: 'Chính sách kiểm soát truy cập',
  [ROUTES.ADMIN_EMAIL_SETTINGS]: 'Trung tâm Email & Nhật ký gửi',
  [ROUTES.ADMIN_CHARACTERS]: 'Quản lý nhân vật học sinh',
  [ROUTES.ADMIN_TEACHERS]: 'Xác minh tài khoản giáo viên',
  [ROUTES.ADMIN_ACTIVITY]: 'Hoạt động đăng nhập & phiên làm việc',
  [ROUTES.ADMIN_SECURITY]: 'Bảo mật & Nhật ký kiểm toán',
  [ROUTES.ADMIN_CLASSES]: 'Quản lý lớp học toàn hệ thống',
  [ROUTES.ADMIN_HERITAGES]: 'Quản lý kho di sản Huế',
  [ROUTES.ADMIN_MISSIONS]: 'Quản lý nhiệm vụ 5K & AI Logs',
  [ROUTES.ADMIN_ASSETS]: 'Quản lý tài nguyên học liệu',
  [ROUTES.ADMIN_MODERATION]: 'Trung tâm Kiểm duyệt Tương tác',
  [ROUTES.ADMIN_TOURNAMENTS]: 'Quản lý Giải đấu Đấu trường Trí tuệ',
  [ROUTES.ADMIN_REPORTS]: 'Báo cáo minh chứng AI Educamp 2027',
  [ROUTES.ADMIN_ECONOMY]: 'Quản trị Kinh tế Di sản (V12.0)',
  [ROUTES.ADMIN_SETTINGS]: 'Cài đặt & Feature Flags hệ thống',
};

export function AdminLayout() {
  const { displayName, signOut } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Cổng Quản trị Hệ thống';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
      isActive
        ? 'bg-heritage-green text-white shadow-xs'
        : 'text-[#3c4b43] hover:bg-[#efe9da] hover:text-[#1a4d3a]'
    }`;

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div className="overflow-y-auto px-3 py-4">
        <Link
          to={ROUTES.ADMIN_DASHBOARD}
          onClick={() => setSidebarOpen(false)}
          className="mb-6 flex items-center gap-2.5 rounded-xl border border-[#e3d9c3] bg-[#faf6ec] px-3 py-2.5"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1a4d3a] text-[#f4cf74]">
            <Footprints className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-heritage-green">
              Dấu Chân Di Sản
            </p>
            <p className="text-[10px] font-bold tracking-wider text-heritage-gold-dark uppercase">
              Super Admin Portal
            </p>
          </div>
        </Link>

        <div className="mb-5">
          <p className="mb-2 px-3 text-[10px] font-bold tracking-wider text-[#7d8a83] uppercase">
            Quản trị vận hành
          </p>
          <nav aria-label="Điều hướng quản trị chính" className="space-y-1">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={navLinkClass}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div>
          <p className="mb-2 px-3 text-[10px] font-bold tracking-wider text-[#7d8a83] uppercase">
            Quản trị Học thuật &amp; Hệ thống
          </p>
          <nav aria-label="Điều hướng module theo lộ trình" className="space-y-1">
            {ROADMAP_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={navLinkClass}
                >
                  <Icon className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
                  <span className="flex-1 truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-[#e5dcc9] p-3">
        <Link
          to={ROUTES.HOME}
          className="mb-2 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#4d5d54] hover:bg-[#efe9da]"
        >
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Xem trang chủ</span>
        </Link>
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex w-full items-center gap-2 rounded-xl border border-[#e3c3be] bg-[#fff5f4] px-3 py-2 text-xs font-semibold text-[#9e2f23] hover:bg-[#fce6e4] cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#f7f4ec] text-[#1f2924]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#e3dac7] bg-white lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#14201a]/45 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <button
              type="button"
              aria-label="Đóng thanh điều hướng"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-3 right-3 rounded-lg p-1.5 text-[#5b6961] hover:bg-[#f2ece0] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#e3dac7] bg-white/95 px-4 py-3 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Mở thanh điều hướng quản trị"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-[#dfd6c3] p-2 text-[#3a4a41] hover:bg-[#f6f1e6] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-base font-bold text-[#1a4d3a] sm:text-lg">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-[#1f2924]">
                {displayName ?? 'Quản trị viên Dấu chân di sản'}
              </p>
              <p className="text-[11px] font-medium text-heritage-gold-dark">SUPER_ADMIN</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1a4d3a] text-xs font-bold text-[#f4cf74]">
              SA
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}