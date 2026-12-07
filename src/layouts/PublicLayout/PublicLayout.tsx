import { Link, NavLink, Outlet } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { APP_CONFIG } from '../../app/config/appConfig';
import { ROUTES } from '../../constants/routes';
import { BrandIdentity } from '../../components/brand/BrandIdentity';
import { DevModeBar } from '../../components/navigation/DevModeBar';

const PUBLIC_NAV = [
  { label: 'Trang chủ', to: ROUTES.HOME, exact: true },
  { label: 'Giới thiệu', to: ROUTES.ABOUT },
  { label: 'Hướng dẫn', to: ROUTES.GUIDE },
  { label: 'Chọn vai trò', to: ROUTES.WELCOME },
];

export function PublicLayout() {
  return (
    <div className="hf-surface-paper min-h-screen flex flex-col text-[#1f2924]">
      <DevModeBar />

      <header className="sticky top-0 z-[50] border-b border-[#dfd3b8]/85 bg-[#fffdf8]/90 backdrop-blur-md shadow-[0_2px_14px_rgba(31,41,36,0.05)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-3">
          <Link to={ROUTES.HOME} className="group transition-opacity hover:opacity-95">
            <BrandIdentity
              variant="header"
              tone="dark"
              subtitle={APP_CONFIG.appEnglishName}
            />
          </Link>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <nav aria-label="Điều hướng công khai" className="flex flex-wrap items-center gap-1">
              {PUBLIC_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.exact}
                  className={({ isActive }) =>
                    [
                      'rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-all duration-150',
                      isActive
                        ? 'bg-heritage-green text-parchment-light shadow-xs'
                        : 'text-[#44524b] hover:bg-parchment/80 hover:text-heritage-green',
                    ].join(' ')
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <Link
              to={ROUTES.AUTH}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5a237]/60 bg-gradient-to-b from-[#336453] to-[#214538] px-4 py-2 text-xs font-bold text-[#fffaf0] shadow-xs transition hover:-translate-y-0.5 hover:brightness-110 sm:text-sm"
            >
              <span>Bắt đầu</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#f2c46d]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-[#dfd3b8] bg-[#fdf9ee]/90">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-6 text-xs text-[#44524b]">
          <div>
            <p className="font-serif text-sm font-bold text-heritage-green">
              {APP_CONFIG.appName} — {APP_CONFIG.tagline}
            </p>
            <p className="mt-1 text-[#65736c]">
              Đơn vị triển khai ban đầu: {APP_CONFIG.pilotUnit} • Nền tảng giáo dục di sản số
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-semibold text-[#4e5e56]">
            <Link to={ROUTES.ABOUT} className="hover:text-heritage-green transition-colors">
              Giới thiệu
            </Link>
            <Link to={ROUTES.GUIDE} className="hover:text-heritage-green transition-colors">
              Hướng dẫn
            </Link>
            <Link to={ROUTES.AUTH} className="hover:text-heritage-green transition-colors">
              Đăng nhập
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
