import { Link, NavLink, Outlet } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { APP_CONFIG } from '../../app/config/appConfig';
import { ROUTES } from '../../constants/routes';
import { DevModeBar } from '../../components/navigation/DevModeBar';

const PUBLIC_NAV = [
  { label: 'Mở đầu', to: ROUTES.HOME, exact: true },
  { label: 'Chọn vai trò', to: ROUTES.WELCOME },
  { label: 'Giới thiệu', to: ROUTES.ABOUT },
  { label: 'Hướng dẫn', to: ROUTES.GUIDE },
  { label: 'Đăng nhập', to: ROUTES.LOGIN },
  { label: 'Đăng ký', to: ROUTES.REGISTER },
];

export function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8f4ea] text-[#1f2924]">
      <DevModeBar />

      <header className="sticky top-0 z-[50] border-b border-[#dcd2bc] bg-[#fffdf8]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
          <Link to={ROUTES.HOME} className="flex items-center gap-3 group">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-heritage-green text-parchment-light shadow-xs">
              <Compass className="h-5 w-5 text-heritage-gold-light" aria-hidden="true" />
            </span>
            <div>
              <span className="block font-serif text-base sm:text-lg font-bold tracking-wide text-heritage-green group-hover:text-heritage-green-dark">
                {APP_CONFIG.appName}
              </span>
              <span className="block text-[11px] font-medium tracking-wider uppercase text-[#65736c]">
                {APP_CONFIG.appEnglishName}
              </span>
            </div>
          </Link>

          <nav aria-label="Điều hướng công khai" className="flex flex-wrap items-center gap-1">
            {PUBLIC_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                className={({ isActive }) =>
                  [
                    'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-heritage-green text-parchment-light'
                      : 'text-[#44524b] hover:bg-parchment/70 hover:text-heritage-green',
                  ].join(' ')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-[#dcd2bc] bg-parchment-light/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-5 text-xs text-[#44524b]">
          <div>
            <p className="font-serif font-semibold text-heritage-green">
              {APP_CONFIG.appName} — {APP_CONFIG.tagline}
            </p>
            <p className="mt-0.5 text-[#65736c]">
              Đơn vị triển khai ban đầu: {APP_CONFIG.pilotUnit} • Kiến trúc nền tảng: {APP_CONFIG.currentPhase}
            </p>
          </div>
          <p className="font-mono text-[11px] text-[#65736c]">
            PublicLayout • HERITAGE + GAMIFICATION + PEDAGOGY + AI
          </p>
        </div>
      </footer>
    </div>
  );
}
