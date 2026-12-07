import { Link } from 'react-router-dom';
import { Backpack, BookMarked, Compass, Map } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { Badge } from '../ui/Badge';

export interface GameHUDProps {
  activeRegionLabel?: string;
  activeHeritageLabel?: string;
  journeyModeLabel?: string;
  stampCount?: number;
}

export function GameHUD({
  activeRegionLabel = 'Chưa chọn vùng',
  activeHeritageLabel,
  journeyModeLabel = 'Chưa kích hoạt chế độ',
  stampCount = 0,
}: GameHUDProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c2b394] bg-heritage-green px-4 py-3 text-parchment-light">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 font-serif text-sm font-bold tracking-wide">
          <Compass className="h-4 w-4 text-heritage-gold-light" aria-hidden="true" />
          <span>GAME HUD</span>
        </span>
        <Badge tone="gold">{activeRegionLabel}</Badge>
        {activeHeritageLabel ? <Badge tone="neutral">{activeHeritageLabel}</Badge> : null}
        <span className="text-xs text-parchment/80 hidden sm:inline">{journeyModeLabel}</span>
      </div>

      <nav aria-label="Thanh công cụ hành trình" className="flex flex-wrap items-center gap-1.5">
        <Link
          to={ROUTES.STUDENT_WORLD_MAP}
          className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-medium text-parchment-light hover:bg-white/20 transition-colors"
        >
          <Map className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Bản đồ</span>
        </Link>
        <Link
          to={ROUTES.STUDENT_PASSPORT}
          className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-medium text-parchment-light hover:bg-white/20 transition-colors"
        >
          <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Hộ chiếu ({stampCount})</span>
        </Link>
        <Link
          to={ROUTES.STUDENT_INVENTORY}
          className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-medium text-parchment-light hover:bg-white/20 transition-colors"
        >
          <Backpack className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Túi đồ</span>
        </Link>
      </nav>
    </div>
  );
}
