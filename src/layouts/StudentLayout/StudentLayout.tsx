import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  Backpack,
  BookMarked,
  BookOpen,
  ClipboardList,
  LogOut,
  Map,
  Settings,
  Swords,
  UserCircle2,
  Users,
} from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { BrandIdentity } from '../../components/brand/BrandIdentity';
import { DevModeBar } from '../../components/navigation/DevModeBar';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../features/auth';
import { FriendCenterModal } from '../../features/social/FriendCenterModal';

const STUDENT_LINKS = [
  { code: 'S01', label: 'Nhân vật', to: ROUTES.STUDENT_CHARACTER, icon: UserCircle2 },
  { code: 'S04', label: 'Bản đồ VN', to: ROUTES.STUDENT_WORLD_MAP, icon: Map },
  { code: 'S08', label: 'Đấu trường', to: ROUTES.STUDENT_ARENA, icon: Swords },
  { code: 'S09', label: 'Túi đồ', to: ROUTES.STUDENT_INVENTORY, icon: Backpack },
  { code: 'S10', label: 'Hộ chiếu', to: ROUTES.STUDENT_PASSPORT, icon: BookMarked },
  { code: 'S11', label: 'Nhật ký', to: ROUTES.STUDENT_JOURNAL, icon: BookOpen },
  { code: 'S12', label: 'Được giao', to: ROUTES.STUDENT_ASSIGNMENTS, icon: ClipboardList },
  { code: 'S13', label: 'Thành tích', to: ROUTES.STUDENT_ACHIEVEMENTS, icon: Award },
  { code: 'S14', label: 'Cài đặt', to: ROUTES.STUDENT_SETTINGS, icon: Settings },
];

export function StudentLayout() {
  const { userId, displayName, signOut } = useAuth();
  const navigate = useNavigate();
  const [friendCenterOpen, setFriendCenterOpen] = useState(false);

  return (
    <div className="hf-surface-paper min-h-screen flex flex-col text-[#1f2924]">
      <DevModeBar />

      <header className="sticky top-0 z-[50] border-b border-[#d4c5a3] bg-gradient-to-r from-[#1c392f] via-[#264e40] to-[#1d3b30] text-[#FFF8E8] shadow-[0_6px_22px_rgba(18,36,29,0.18)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-3">
          <Link to={ROUTES.STUDENT_SCHOOL} className="transition-opacity hover:opacity-95">
            <BrandIdentity
              variant="header"
              tone="light"
              subtitle="Không gian Nhà khám phá (Học sinh THCS)"
            />
          </Link>

          <div className="flex items-center gap-2.5">
            {displayName || userId ? (
              <Badge tone="neutral">{displayName ?? userId}</Badge>
            ) : null}
            <button
              type="button"
              data-testid="student-layout-friends-btn"
              onClick={() => setFriendCenterOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#f5d589]/55 bg-[#295748] px-3.5 py-1.5 text-xs font-bold text-[#FFF8E8] transition hover:bg-[#326957]"
            >
              <Users className="h-3.5 w-3.5 text-[#f2c46d]" aria-hidden="true" />
              <span>Bạn bè</span>
            </button>
            <button
              type="button"
              data-testid="logout-button"
              onClick={() => void signOut()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#f5d589]/45 bg-white/12 px-3.5 py-1.5 text-xs font-bold text-[#FFF8E8] transition hover:bg-white/22"
            >
              <LogOut className="h-3.5 w-3.5 text-[#f2c46d]" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Điều hướng học sinh"
          className="border-t border-[#f5d589]/20 bg-[#152d24]/85"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 sm:px-6 py-2 lg:flex-wrap lg:overflow-visible">
            {STUDENT_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.code}
                  to={item.to}
                  className={({ isActive }) =>
                    [
                      'inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-bold transition-all duration-150',
                      isActive
                        ? 'bg-gradient-to-b from-[#fdf8ea] to-[#f2e5c6] text-[#17322B] shadow-xs ring-1 ring-[#e5a237]/55'
                        : 'text-[#F5EAD2] hover:bg-white/12 hover:text-white',
                    ].join(' ')
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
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

      <FriendCenterModal
        open={friendCenterOpen}
        onClose={() => setFriendCenterOpen(false)}
        onChallengeFriend={(friend) => {
          setFriendCenterOpen(false);
          navigate(`${ROUTES.STUDENT_ARENA}?challengeUserId=${encodeURIComponent(friend.peerId)}`);
        }}
      />
    </div>
  );
}
