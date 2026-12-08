import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  BookOpenCheck,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MessageSquareWarning,
  Send,
  Settings,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { APP_CONFIG } from '../../app/config/appConfig';
import { ROUTES } from '../../constants/routes';
import { DevModeBar } from '../../components/navigation/DevModeBar';
import { NotificationBell } from '../../components/common/NotificationBell';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../features/auth';

const TEACHER_SIDEBAR_ITEMS = [
  { code: 'T01', label: 'Tổng quan', to: ROUTES.TEACHER_DASHBOARD, icon: LayoutDashboard },
  { code: 'T02', label: 'Quản lý lớp', to: ROUTES.TEACHER_CLASSES, icon: Users },
  { code: 'T04', label: 'Kho di sản', to: ROUTES.TEACHER_HERITAGES, icon: FolderKanban },
  { code: 'T06', label: 'Ngân hàng câu hỏi', to: ROUTES.TEACHER_MISSIONS, icon: ListChecks },
  { code: 'T08', label: 'Giao hành trình', to: ROUTES.TEACHER_ASSIGNMENTS, icon: Send },
  { code: 'T09', label: 'Đánh giá 5K & Rubric', to: ROUTES.TEACHER_ASSESSMENT, icon: CheckSquare },
  { code: 'T13', label: 'Giám sát tương tác', to: ROUTES.TEACHER_SUPERVISION, icon: MessageSquareWarning },
  { code: 'T14', label: 'Đấu trường Trí tuệ', to: ROUTES.TEACHER_ARENA, icon: Trophy },
  { code: 'T10', label: 'Báo cáo & Thống kê', to: ROUTES.TEACHER_REPORTS, icon: BarChart3 },
  { code: 'T11', label: 'Trợ lý AI Sư phạm', to: ROUTES.TEACHER_AI_ASSISTANT, icon: Sparkles },
  { code: 'T12', label: 'Cài đặt', to: ROUTES.TEACHER_SETTINGS, icon: Settings },
];

/**
 * TeacherLayout: Clean, professional, scientific LMS workspace strictly separated
 * from the student RPG/2D game visual shell.
 */
export function TeacherLayout() {
  const { userId, displayName, signOut } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f8] text-[#1f2924]">
      <DevModeBar />

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Professional Sidebar */}
        <aside
          aria-label="Thanh điều hướng không gian giáo viên"
          className="w-full lg:w-68 shrink-0 border-b lg:border-b-0 lg:border-r border-[#d6dde3] bg-white"
        >
          <div className="border-b border-[#e5ebf0] px-5 py-4">
            <Link to={ROUTES.TEACHER_DASHBOARD} className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-deep-blue text-white">
                <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-sm font-bold text-[#1f2924] tracking-tight">
                  {APP_CONFIG.appName}
                </span>
                <span className="block text-[11px] font-medium text-[#526059]">
                  Cổng quản lý Giáo viên
                </span>
              </div>
            </Link>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {TEACHER_SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.code}
                  to={item.to}
                  className={({ isActive }) =>
                    [
                      'inline-flex lg:flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-deep-blue text-white'
                        : 'text-[#3a4a54] hover:bg-[#edf2f6] hover:text-deep-blue-dark',
                    ].join(' ')
                  }
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <span className="font-mono text-[10px] opacity-75 hidden lg:inline">
                    {item.code}
                  </span>
                </NavLink>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="border-b border-[#d6dde3] bg-white px-6 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-deep-blue">
                  Teacher Portal — Hệ thống quản lý học tập di sản
                </p>
                <p className="text-xs text-[#65736c]">
                  Không gian quản lý khoa học, tách biệt hoàn toàn với giao diện nhập vai học sinh.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <NotificationBell />
                <Badge tone="blue">Teacher Workspace</Badge>
                {displayName || userId ? <Badge tone="neutral">{displayName ?? userId}</Badge> : null}
                <button
                  type="button"
                  data-testid="logout-button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#c8d3dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#263947] hover:bg-[#edf2f6] transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}