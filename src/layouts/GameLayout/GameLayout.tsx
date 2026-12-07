import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, Compass, LogOut } from 'lucide-react';
import { APP_CONFIG } from '../../app/config/appConfig';
import { ROUTES } from '../../constants/routes';
import { DevModeBar } from '../../components/navigation/DevModeBar';
import { SceneTransition } from '../../components/animation/SceneTransition';
import { GameHUD } from '../../components/game/GameHUD';
import { SceneContainer } from '../../components/game/SceneContainer';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../features/auth';
import { useJourneyStore } from '../../stores/journeyStore';
import { usePassportStore } from '../../stores/passportStore';
import { useUIStore } from '../../stores/uiStore';

/**
 * GameLayout: Dedicated 2D Adventure Scene frame for exploration scenes (S02–S08).
 * Wraps routes inside SceneContainer + GameHUD + SceneTransition.
 */
export function GameLayout() {
  const location = useLocation();
  const { signOut } = useAuth();
  const activeRegionId = useJourneyStore((s) => s.activeRegionId);
  const activeHeritageId = useJourneyStore((s) => s.activeHeritageId);
  const journeyMode = useJourneyStore((s) => s.journeyMode);
  const stampCount = usePassportStore((s) => s.earnedStampIds.length);
  const reducedMotion = useUIStore((s) => s.reducedMotion);

  return (
    <div className="min-h-screen flex flex-col bg-[#22322b] text-[#1f2924]">
      <DevModeBar />

      <header className="border-b border-white/10 bg-[#1a2923] text-parchment-light">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2.5">
          <div className="flex items-center gap-3">
            <Compass className="h-4 w-4 text-heritage-gold-light" aria-hidden="true" />
            <span className="font-serif text-sm font-bold tracking-wide">
              {APP_CONFIG.appName}
            </span>
            <Badge tone="gold">GameLayout (2D Scene Shell)</Badge>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={ROUTES.STUDENT_PASSPORT}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-parchment/85 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Về hồ sơ học sinh</span>
            </Link>
            <button
              type="button"
              data-testid="logout-button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-parchment/25 bg-white/10 px-2.5 py-1 text-xs font-semibold text-parchment-light hover:bg-white/20 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6">
        <SceneTransition sceneKey={location.pathname} reducedMotion={reducedMotion}>
          <SceneContainer
            sceneId={location.pathname}
            title="Không gian trải nghiệm 2D Dấu Chân Di Sản"
            layers={[
              { id: 'bg', depth: 'background', assetUrl: null, alt: 'Background layer slot' },
              { id: 'mid', depth: 'midground', assetUrl: null, alt: 'Midground layer slot' },
              { id: 'fg', depth: 'foreground', assetUrl: null, alt: 'Foreground layer slot' },
            ]}
            hud={
              <GameHUD
                activeRegionLabel={activeRegionId ?? 'Huế (Dự kiến)'}
                activeHeritageLabel={activeHeritageId ?? undefined}
                journeyModeLabel={
                  journeyMode === 'ASSIGNED_JOURNEY'
                    ? 'Chế độ: Hành trình được giao'
                    : 'Chế độ: Khám phá tự do'
                }
                stampCount={stampCount}
              />
            }
          >
            <Outlet />
          </SceneContainer>
        </SceneTransition>
      </main>
    </div>
  );
}
