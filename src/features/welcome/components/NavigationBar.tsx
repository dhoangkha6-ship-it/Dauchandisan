import { useState } from 'react';
import {
  BookMarked,
  BookOpen,
  ChevronDown,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { UserRole } from '../../../domain/types/enums';
import type { SessionAuthStatus } from '../../../stores/sessionStore';
import { WELCOME_CONFIG, WELCOME_NAV_ITEMS } from '../config/welcome.config';
import type { WelcomeNavItem } from '../types/welcome.types';

export interface NavigationBarProps {
  authStatus: SessionAuthStatus;
  role: UserRole | null;
  displayName: string | null;
  onSelectNavItem: (item: WelcomeNavItem) => void;
  onGoHome: () => void;
  onGoLogin: () => void;
  onGoWorkspace: () => void;
  onSignOut: () => void;
}

const NAV_ICONS = {
  home: Home,
  explore: BookOpen,
  materials: BookMarked,
  leaderboard: Trophy,
} as const;

function getRoleShortLabel(role: UserRole | null): string {
  if (role === UserRole.SUPER_ADMIN) return 'Super Admin';
  if (role === UserRole.TEACHER) return 'Giáo viên';
  if (role === UserRole.STUDENT) return 'Học sinh';
  return 'Thành viên';
}

/**
 * Layer 12 — Real interactive HTML/CSS Navigation Bar & Independent Brand Logo.
 * Replaces static image hotspots with accessible native buttons, active/hover/focus states,
 * authenticated account menu, and responsive mobile drawer.
 */
export function NavigationBar({
  authStatus,
  role,
  displayName,
  onSelectNavItem,
  onGoHome,
  onGoLogin,
  onGoWorkspace,
  onSignOut,
}: NavigationBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const isAuthenticated = authStatus === 'AUTHENTICATED';

  return (
    <header className="relative z-40 w-full px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3">
        {/* Zone 1: Independent Brand Logo Badge (Cloud-framed Footprint + Script) */}
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Trang chủ Dấu chân di sản"
          className="group relative flex shrink-0 items-center gap-2 rounded-[26px] border-2 border-white bg-[#fffdf8]/95 px-3 py-1.5 shadow-[0_6px_18px_rgba(32,68,94,0.2)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer"
        >
          <svg
            viewBox="0 0 40 48"
            className="h-7 w-6 shrink-0 text-[#6d320e] sm:h-8 sm:w-7"
            aria-hidden="true"
          >
            <path
              d="M21 17 C29 17, 34 24, 32 33 C30 41, 25 46, 18 46 C12 46, 9 41, 10 34 C11 28, 12 24, 11 21 C10 17, 15 17, 21 17 Z"
              fill="currentColor"
            />
            <ellipse cx="10" cy="10" rx="3.4" ry="4.8" transform="rotate(-14 10 10)" fill="currentColor" />
            <ellipse cx="17.5" cy="7" rx="3" ry="4.2" transform="rotate(-4 17.5 7)" fill="currentColor" />
            <ellipse cx="24" cy="9" rx="2.7" ry="3.8" transform="rotate(8 24 9)" fill="currentColor" />
            <ellipse cx="29.5" cy="13" rx="2.3" ry="3.3" transform="rotate(18 29.5 13)" fill="currentColor" />
            <ellipse cx="33.5" cy="18.5" rx="1.9" ry="2.7" transform="rotate(28 33.5 18.5)" fill="currentColor" />
          </svg>
          <div className="flex flex-col text-left leading-none">
            <span className="welcome-brand-script whitespace-nowrap text-base text-[#5c280b] sm:text-lg">
              Dấu chân
            </span>
            <span className="welcome-brand-script -mt-0.5 whitespace-nowrap text-base text-[#8f4110] sm:text-lg">
              di sản
            </span>
          </div>
        </button>

        {/* Zone 2: Center Cream Pill Navigation Bar (Desktop & Tablet) */}
        <nav
          aria-label="Điều hướng chính trang chủ"
          className="welcome-nav-shell hidden items-center gap-1 rounded-full p-1.5 md:flex"
        >
          {WELCOME_NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.id];
            const isHome = item.id === 'home';
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isHome ? 'page' : undefined}
                onClick={() => onSelectNavItem(item)}
                className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all duration-150 cursor-pointer lg:px-5 lg:text-sm ${
                  isHome
                    ? 'bg-gradient-to-b from-[#ffd552] to-[#f7a81b] text-[#3f1c07] shadow-[0_3px_8px_rgba(214,124,10,0.34)]'
                    : 'text-[#4e2a13] hover:bg-[#f9efd9] hover:text-[#2f1606] active:scale-[0.98]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Login Button OR Authenticated User Account Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {!isAuthenticated ? (
            <button
              type="button"
              onClick={onGoLogin}
              className="welcome-login-btn flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full px-4 py-2 text-xs font-bold sm:px-5 sm:py-2.5 sm:text-sm cursor-pointer"
            >
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{WELCOME_CONFIG.loginCtaLabel}</span>
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="welcome-login-btn flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full px-3.5 py-2 text-xs font-bold sm:px-4 sm:text-sm cursor-pointer"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ffd35c] text-[11px] font-extrabold text-[#472109]">
                  {(displayName ?? 'U').slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[110px] truncate sm:max-w-[150px]">
                  {displayName ?? 'Tài khoản'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#e7d7b7] bg-[#fffdf8] p-2 shadow-xl"
                >
                  <div className="border-b border-[#efe3cb] px-3 py-2">
                    <p className="truncate text-xs font-bold text-[#3f1f0c]">
                      {displayName ?? 'Tài khoản đã đăng nhập'}
                    </p>
                    <p className="text-[11px] font-medium text-[#8a5b32]">
                      {getRoleShortLabel(role)}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onGoWorkspace();
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#294b3d] hover:bg-[#f4ecdb] cursor-pointer"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Vào không gian của tôi</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onSignOut();
                    }}
                    className="mt-0.5 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#a52f24] hover:bg-[#fdeceb] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Mobile Menu Toggle (< md) */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white bg-[#fffdf8]/95 text-[#4e2a13] shadow-md md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="mt-2 rounded-2xl border border-[#ebdcb9] bg-[#fffdf8]/98 p-2 shadow-xl md:hidden">
          <nav aria-label="Điều hướng di động" className="flex flex-col gap-1">
            {WELCOME_NAV_ITEMS.map((item) => {
              const Icon = NAV_ICONS[item.id];
              const isHome = item.id === 'home';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSelectNavItem(item);
                  }}
                  className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-sm font-bold cursor-pointer ${
                    isHome
                      ? 'bg-[#ffcf4f] text-[#3f1c07]'
                      : 'text-[#4e2a13] hover:bg-[#f8efe0]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
