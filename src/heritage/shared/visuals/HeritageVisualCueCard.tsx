import { getMissionVisualCue, type VisualMotifKey } from './heritageVisualRegistry';

export function HeritageMotifIcon({
  motif,
  className = 'h-10 w-10',
}: {
  motif: VisualMotifKey;
  className?: string;
}) {
  switch (motif) {
    case 'WOODBLOCK_PRINT':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="8" width="52" height="48" rx="10" fill="#FFF3D6" stroke="#C88D32" strokeWidth="2.5" />
          <rect x="13" y="15" width="38" height="34" rx="5" fill="#FDF8EC" stroke="#A8422D" strokeWidth="2" />
          <circle cx="32" cy="27" r="7" fill="#E98B59" />
          <path d="M21 44 C23 36, 41 36, 43 44" fill="#28584C" />
          <path d="M17 20 L23 20 M41 20 L47 20" stroke="#F5BF53" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'CRAFT_LOTUS':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#FFF4E4" />
          <path d="M32 14 C38 24, 38 36, 32 44 C26 36, 26 24, 32 14 Z" fill="#E98B59" />
          <path d="M32 44 C22 40, 14 31, 16 22 C24 25, 29 33, 32 44 Z" fill="#F2A97E" />
          <path d="M32 44 C42 40, 50 31, 48 22 C40 25, 35 33, 32 44 Z" fill="#F2A97E" />
          <ellipse cx="32" cy="48" rx="18" ry="5" fill="#559B72" />
        </svg>
      );
    case 'POTTERY_VESSEL':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#FDF3E1" />
          <path d="M24 14 H40 L37 22 C45 26, 47 40, 41 50 H23 C17 40, 19 26, 27 22 Z" fill="#C46B3B" stroke="#7D3B1D" strokeWidth="2" />
          <path d="M21 33 Q32 38 43 33" fill="none" stroke="#F5BF53" strokeWidth="2.5" />
          <path d="M22 40 Q32 45 42 40" fill="none" stroke="#FFF8E8" strokeWidth="2" />
        </svg>
      );
    case 'ZITHER_DAN_TRANH':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#F5EEFC" />
          <path d="M10 38 L52 20 L55 31 L14 48 Z" fill="#A65E2E" stroke="#683718" strokeWidth="2" />
          <line x1="14" y1="39" x2="50" y2="24" stroke="#F5BF53" strokeWidth="1.6" />
          <line x1="16" y1="42" x2="52" y2="27" stroke="#FFF8E8" strokeWidth="1.5" />
          <circle cx="28" cy="35" r="2.2" fill="#F5BF53" />
          <circle cx="38" cy="31" r="2.2" fill="#F5BF53" />
        </svg>
      );
    case 'LUTE_MOON':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#F5EEFC" />
          <rect x="30" y="10" width="4" height="22" rx="2" fill="#7D4927" />
          <circle cx="32" cy="40" r="14" fill="#D99B43" stroke="#7D4927" strokeWidth="2.2" />
          <circle cx="32" cy="40" r="4.5" fill="#5B3E8C" />
          <line x1="31" y1="12" x2="31" y2="50" stroke="#FFF8E8" strokeWidth="1.2" />
          <line x1="33" y1="12" x2="33" y2="50" stroke="#FFF8E8" strokeWidth="1.2" />
        </svg>
      );
    case 'FLUTE_BAMBOO':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#EEF8F1" />
          <path d="M12 44 L50 18 L54 24 L16 50 Z" fill="#C9A24B" stroke="#7C5C1D" strokeWidth="2" />
          <circle cx="26" cy="38" r="2" fill="#243A36" />
          <circle cx="33" cy="33" r="2" fill="#243A36" />
          <circle cx="40" cy="28" r="2" fill="#243A36" />
          <path d="M46 14 Q52 10 54 15" fill="none" stroke="#559B72" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'DRUM_CA_HUE':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#FFF3E6" />
          <ellipse cx="32" cy="34" rx="18" ry="13" fill="#B63A2B" stroke="#732018" strokeWidth="2" />
          <ellipse cx="32" cy="27" rx="16" ry="7" fill="#FFF5DA" stroke="#C8933A" strokeWidth="2" />
          <line x1="16" y1="16" x2="29" y2="26" stroke="#7C4F2B" strokeWidth="3" strokeLinecap="round" />
          <line x1="48" y1="16" x2="35" y2="26" stroke="#7C4F2B" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'NHA_RUONG_ROOF':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#FFF8E8" />
          <path d="M10 30 Q32 12 54 30 L50 34 H14 Z" fill="#A8422D" />
          <rect x="16" y="34" width="32" height="18" rx="2" fill="#8C5932" />
          <rect x="26" y="38" width="12" height="14" fill="#F5BF53" />
          <line x1="14" y1="52" x2="50" y2="52" stroke="#559B72" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'MOUNTAIN_PEAK':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#DFF3FF" />
          <circle cx="48" cy="17" r="6" fill="#F5BF53" />
          <path d="M8 50 L25 20 L38 40 L46 28 L56 50 Z" fill="#559B72" />
          <path d="M8 50 L25 20 L34 38 L22 50 Z" fill="#28584C" />
          <path d="M8 52 Q32 47 56 52" fill="none" stroke="#3BA3C8" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'PERFUME_RIVER':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#DFF3FF" />
          <path d="M8 22 Q24 14 40 22 T56 20 L56 52 L8 52 Z" fill="#73B786" />
          <path d="M10 34 Q28 24 44 35 T56 36 L56 49 Q38 45 24 48 T10 46 Z" fill="#3BA3C8" />
          <path d="M18 39 Q28 36 38 40" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'LAGOON_WAVE':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#E0F4FC" />
          <circle cx="46" cy="18" r="6" fill="#F5BF53" />
          <path d="M8 34 Q18 28 28 34 T48 34 T56 32 L56 54 L8 54 Z" fill="#2A9D8F" />
          <path d="M14 44 Q24 39 34 44 T52 44" fill="none" stroke="#FFF8E8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'WILDLIFE_FOREST':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#EAF8EE" />
          <circle cx="24" cy="28" r="11" fill="#559B72" />
          <circle cx="40" cy="26" r="13" fill="#28584C" />
          <rect x="22" y="38" width="4" height="14" fill="#7C4F2B" />
          <rect x="38" y="38" width="4" height="14" fill="#7C4F2B" />
          <circle cx="34" cy="22" r="3" fill="#F5BF53" />
        </svg>
      );
    case 'MINERAL_CRYSTAL':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#FFF6E5" />
          <polygon points="32,12 46,26 40,50 24,50 18,26" fill="#3BA3C8" stroke="#1F637C" strokeWidth="2" />
          <polygon points="32,12 39,28 32,50 25,28" fill="#87CEEB" opacity="0.7" />
        </svg>
      );
    case 'CLIMATE_SUN_RAIN':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#DFF3FF" />
          <circle cx="23" cy="22" r="8" fill="#F5BF53" />
          <path d="M22 38 H46 A7 7 0 0 0 46 24 A10 10 0 0 0 27 22 A7 7 0 0 0 22 38 Z" fill="#FFFFFF" stroke="#87CEEB" strokeWidth="2" />
          <line x1="28" y1="43" x2="25" y2="50" stroke="#3BA3C8" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="36" y1="43" x2="33" y2="50" stroke="#3BA3C8" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="44" y1="43" x2="41" y2="50" stroke="#3BA3C8" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'HERITAGE_CITYSCAPE':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#E3F4FA" />
          <rect x="12" y="26" width="14" height="24" rx="2" fill="#28584C" />
          <rect x="30" y="18" width="14" height="32" rx="2" fill="#559B72" />
          <path d="M44 36 L52 30 L56 36 V50 H44 Z" fill="#E98B59" />
          <path d="M8 52 Q32 47 56 52" fill="none" stroke="#3BA3C8" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'POPULATION_PEOPLE':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#FFF4E4" />
          <circle cx="24" cy="24" r="6" fill="#28584C" />
          <path d="M14 46 C14 37, 34 37, 34 46" fill="#559B72" />
          <circle cx="41" cy="26" r="5.5" fill="#E98B59" />
          <path d="M32 46 C32 39, 50 39, 50 46" fill="#F5BF53" />
        </svg>
      );
    case 'GREEN_PARK':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#E8F8EE" />
          <circle cx="32" cy="26" r="14" fill="#559B72" />
          <rect x="30" y="36" width="4" height="14" fill="#7C4F2B" />
          <ellipse cx="32" cy="51" rx="18" ry="4" fill="#8CD09D" />
        </svg>
      );
    case 'IMPERIAL_GATE':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#FFF4DC" />
          <path d="M12 26 Q32 14 52 26 L48 31 H16 Z" fill="#F5BF53" stroke="#A8422D" strokeWidth="1.8" />
          <rect x="14" y="31" width="36" height="20" rx="2" fill="#A8422D" />
          <path d="M26 51 V40 A6 6 0 0 1 38 40 V51 Z" fill="#FFF8E8" />
        </svg>
      );
    case 'SCROLL_ARCHIVE':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#FFF6E2" />
          <rect x="16" y="14" width="32" height="36" rx="4" fill="#FFFCF5" stroke="#C8933A" strokeWidth="2.2" />
          <line x1="22" y1="24" x2="42" y2="24" stroke="#28584C" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="22" y1="32" x2="38" y2="32" stroke="#559B72" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="22" y1="40" x2="35" y2="40" stroke="#E98B59" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function MissionVisualHeaderBanner({
  missionId,
  stationId,
  progressCurrent,
  progressTotal,
}: {
  missionId: string;
  stationId: string;
  progressCurrent: number;
  progressTotal: number;
}) {
  const cue = getMissionVisualCue(missionId, stationId);
  const pct = progressTotal > 0 ? Math.min(100, Math.round((progressCurrent / progressTotal) * 100)) : 0;

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl border border-[#EBD9B5] bg-gradient-to-r from-[#FFF8E8] via-[#FFFCF5] to-[#EFF9FC] p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
      data-testid={`mission-visual-cue-${missionId}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="shrink-0 rounded-2xl border border-[#EBD9B5] bg-white p-1.5 shadow-xs">
          <HeritageMotifIcon motif={cue.motif} className="h-12 w-12" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="rounded-lg px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-white"
              style={{ backgroundColor: cue.primaryColor }}
            >
              {cue.specimenTag}
            </span>
            {cue.highlights.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-[#EBD9B5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#243A36]"
              >
                {tag}
              </span>
            ))}
          </div>
          <p className="mt-1 text-xs font-semibold leading-snug text-[#39554E]">{cue.caption}</p>
        </div>
      </div>

      {progressTotal > 0 && (
        <div className="shrink-0 sm:w-44">
          <div className="flex items-center justify-between text-[10px] font-extrabold text-[#28584C]">
            <span>Tiến độ khám phá</span>
            <span className="font-mono">
              {progressCurrent}/{progressTotal} ({pct}%)
            </span>
          </div>
          <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#EBD9B5]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#559B72] to-[#F5BF53] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
