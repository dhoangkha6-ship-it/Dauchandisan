import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Award,
  Backpack,
  BookMarked,
  BookOpen,
  ClipboardList,
  Compass,
  LogOut,
  Map,
  Settings,
  UserCircle2,
} from 'lucide-react';
import { APP_CONFIG } from '../../app/config/appConfig';
import { ROUTES } from '../../constants/routes';
import { DevModeBar } from '../../components/navigation/DevModeBar';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../features/auth';

const STUDENT_LINKS = [
  { code: 'S01', label: 'Nhân vật', to: ROUTES.STUDENT_CHARACTER, icon: UserCircle2 },
  { code: 'S04', label: 'Bản đồ VN', to: ROUTES.STUDENT_WORLD_MAP, icon: Map },
  { code: 'S09', label: 'Túi đồ', to: ROUTES.STUDENT_INVENTORY, icon: Backpack },
  { code: 'S10', label: 'Hộ chiếu', to: ROUTES.STUDENT_PASSPORT, icon: BookMarked },
  { code: 'S11', label: 'Nhật ký', to: ROUTES.STUDENT_JOURNAL, icon: BookOpen },
  { code: 'S12', label: 'Được giao', to: ROUTES.STUDENT_ASSIGNMENTS, icon: ClipboardList },
  { code: 'S13', label: 'Thành tích', to: ROUTES.STUDENT_ACHIEVEMENTS, icon: Award },
  { code: 'S14', label: 'Cài đặt', to: ROUTES.STUDENT_SETTINGS, icon: Settings },
];

export function StudentLayout() {
  const { userId, displayName, signOut } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#f5efe0] text-[#1f2924]">
      <DevModeBar />

      <header className="border-b border-[#d4c5a3] bg-heritage-green text-parchment-light">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
          <Link to={ROUTES.STUDENT_SCHOOL} className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-heritage-gold/25 border border-heritage-gold/50">
              <Compass className="h-5 w-5 text-heritage-gold-light" aria-hidden="true" />
            </span>
            <div>
              <span className="block font-serif text-base font-bold tracking-wide">
                {APP_CONFIG.appName}
              </span>
              <span className="block text-[11px] text-parchment/80">
                Không gian Nhà khám phá (Học sinh THCS)
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {displayName || userId ? <Badge tone="neutral">{displayName ?? userId}</Badge> : null}
            <button
              type="button"
              data-testid="logout-button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-parchment/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-parchment-light hover:bg-white/20 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Điều hướng học sinh"
          className="border-t border-white/10 bg-heritage-green-dark/70"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 sm:px-6 py-2">
            {STUDENT_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.code}
                  to={item.to}
                  className={({ isActive }) =>
                    [
                      'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      isActive
                        ? 'bg-parchment text-heritage-green-dark font-semibold'
                        : 'text-parchment-light/85 hover:bg-white/10 hover:text-white',
                    ].join(' ')
                  }
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
