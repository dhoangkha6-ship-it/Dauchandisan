import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, Compass, LogOut, Maximize2, Minimize2 } from 'lucide-react';
import { APP_CONFIG } from '../../app/config/appConfig';
import { ROUTES } from '../../constants/routes';
import { DevModeBar } from '../../components/navigation/DevModeBar';
import { SceneTransition } from '../../components/animation/SceneTransition';
import { GameHUD } from '../../components/game/GameHUD';
import { SceneContainer } from '../../components/game/SceneContainer';
import { useAuth } from '../../features/auth';
import { useJourneyStore } from '../../stores/journeyStore';
import { usePassportStore } from '../../stores/passportStore';
import { useUIStore } from '../../stores/uiStore';

/**
 * V28.3.1 — Fullscreen GameViewport Shell (100vw x 100dvh, zero centered small container,
 * zero unnecessary whitespace, edge-pinned slim HUD, real Fullscreen API toggle).
 */
export function GameLayout() {
  const location = useLocation();
  const { signOut } = useAuth();
  const activeRegionId = useJourneyStore((s) => s.activeRegionId);
  const activeHeritageId = useJourneyStore((s) => s.activeHeritageId);
  const journeyMode = useJourneyStore((s) => s.journeyMode);
  const stampCount = usePassportStore((s) => s.earnedStampIds.length);
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void document.documentElement.requestFullscreen?.();
    }
  };

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#14231d] text-[#1f2924]">
      <DevModeBar />

      <header className="z-30 shrink-0 border-b border-white/10 bg-[#14231d]/95 text-parchment-light backdrop-blur-sm">
        <div className="flex w-full items-center justify-between gap-3 px-3 py-1.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Compass className="h-4 w-4 text-heritage-gold-light" aria-hidden="true" />
            <span className="font-serif text-sm font-bold tracking-wide">
              {APP_CONFIG.appName}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-parchment/25 bg-white/10 px-2.5 py-1 text-xs font-semibold text-parchment-light transition hover:bg-white/20"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
            </button>
            <Link
              to={ROUTES.STUDENT_PASSPORT}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-parchment/85 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Hộ chiếu</span>
            </Link>
            <button
              type="button"
              data-testid="logout-button"
              onClick={() => void signOut()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-parchment/25 bg-white/10 px-2.5 py-1 text-xs font-semibold text-parchment-light transition-colors hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative flex min-h-0 flex-1 w-full overflow-hidden">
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
                activeRegionLabel={activeRegionId ?? 'Huế'}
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
