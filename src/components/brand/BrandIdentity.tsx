import { useId } from 'react';

export interface BrandIdentityProps {
  variant?: 'hero' | 'header' | 'crest' | 'compact';
  tone?: 'light' | 'dark' | 'gold';
  subtitle?: string;
  className?: string;
}

/**
 * Unified Vietnamese Heritage Brand Identity (Module 11 Section 14.1).
 * Uses refined classical serif/sans Vietnamese typography (Lora + Be Vietnam Pro)
 * with a clean geometric lotus-footprint emblem — zero sloppy handwriting or heavy 3D bevels.
 */
export function BrandIdentity({
  variant = 'header',
  tone = 'dark',
  subtitle,
  className = '',
}: BrandIdentityProps) {
  const uid = useId().replace(/:/g, '');

  const isLight = tone === 'light';
  const isGold = tone === 'gold';

  const emblemBg = isGold
    ? 'bg-gradient-to-br from-[#5d1515] to-[#3b0c0c] border border-[#e3bb66]/75'
    : isLight
      ? 'bg-gradient-to-br from-[#1f4c3c]/95 to-[#122e24]/95 border border-[#f2cf83]/70'
      : 'bg-gradient-to-br from-[#235947] to-[#13382c] border border-[#d6b267]/60';

  const titleClass = isGold
    ? 'text-[#f3d48c]'
    : isLight
      ? 'text-[#fffaf0]'
      : 'text-[#183b2e]';

  const subtitleClass = isGold
    ? 'text-[#ebd6a7]/90'
    : isLight
      ? 'text-[#f6e6c4]/92'
      : 'text-[#6c5737]';

  if (variant === 'hero') {
    return (
      <div className={`flex flex-col items-center text-center select-none ${className}`}>
        <div className="mb-3.5 flex items-center gap-3.5">
          <span
            className="h-[1.5px] w-12 bg-gradient-to-r from-transparent via-[#e8c373]/75 to-[#f5d88f] sm:w-16"
            aria-hidden="true"
          />
          <span className="h-1.5 w-1.5 rotate-45 bg-[#f2cf83]/90" aria-hidden="true" />
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1.5 rounded-[20px] bg-[#e5a237]/22 blur-md"
            />
            <div
              className={`relative flex h-12 w-12 items-center justify-center rounded-2xl shadow-[0_10px_28px_rgba(10,24,18,0.42)] ring-1 ring-[#fff6dc]/20 sm:h-13 sm:w-13 ${emblemBg}`}
            >
              <BrandEmblemSvg uid={uid} className="h-7 w-7" />
            </div>
          </div>
          <span className="h-1.5 w-1.5 rotate-45 bg-[#f2cf83]/90" aria-hidden="true" />
          <span
            className="h-[1.5px] w-12 bg-gradient-to-l from-transparent via-[#e8c373]/75 to-[#f5d88f] sm:w-16"
            aria-hidden="true"
          />
        </div>

        <h1
          data-testid="brand-hero-title"
          className="font-serif text-[2.3rem] font-bold leading-[1.12] tracking-[0.07em] text-[#fffaf0] drop-shadow-[0_4px_18px_rgba(12,20,16,0.58)] sm:text-[3.25rem] md:text-[3.8rem]"
          style={{
            fontFamily: "'Lora', Georgia, serif",
            textShadow: '0 2px 12px rgba(12, 24, 19, 0.55), 0 0 36px rgba(242, 196, 109, 0.22)',
          }}
        >
          DẤU CHÂN DI SẢN
        </h1>

        {subtitle && (
          <p
            className="mt-3 max-w-xl rounded-full border border-[#f8df9c]/22 bg-[#12271f]/38 px-5 py-1.5 text-sm font-medium italic tracking-[0.02em] text-[#fdf4df] shadow-[0_6px_20px_rgba(10,20,16,0.22)] backdrop-blur-sm sm:px-6 sm:py-2 sm:text-base md:text-lg"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            {subtitle}
          </p>
        )}
      </div>
    );
  }

  if (variant === 'crest') {
    return (
      <div className={`flex flex-col items-center text-center select-none ${className}`}>
        <div
          className={`mb-2.5 flex h-12 w-12 items-center justify-center rounded-full shadow-[0_8px_22px_rgba(0,0,0,0.3)] ring-1 ring-[#fff6dc]/20 ${emblemBg}`}
        >
          <BrandEmblemSvg uid={uid} className="h-7 w-7" />
        </div>
        <p
          className={`text-sm font-bold tracking-[0.18em] uppercase ${titleClass}`}
          style={{ fontFamily: "'Lora', Georgia, serif" }}
        >
          DẤU CHÂN DI SẢN
        </p>
        {subtitle && (
          <p className={`mt-1 text-[11px] font-medium tracking-[0.08em] ${subtitleClass}`}>
            {subtitle}
          </p>
        )}
      </div>
    );
  }

  const isCompact = variant === 'compact';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`flex shrink-0 items-center justify-center rounded-xl shadow-sm ring-1 ring-[#fff6dc]/15 ${
          isCompact ? 'h-8 w-8' : 'h-9 w-9'
        } ${emblemBg}`}
      >
        <BrandEmblemSvg uid={uid} className={isCompact ? 'h-4.5 w-4.5' : 'h-5 w-5'} />
      </span>
      <div className="min-w-0 leading-tight">
        <p
          className={`truncate font-bold tracking-[0.05em] ${
            isCompact ? 'text-sm' : 'text-[15px]'
          } ${titleClass}`}
          style={{ fontFamily: "'Lora', Georgia, serif" }}
        >
          DẤU CHÂN DI SẢN
        </p>
        {subtitle && (
          <p className={`truncate text-[11px] font-medium ${subtitleClass}`}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

export function BrandEmblem({
  className = 'h-10 w-10',
  tone = 'gold',
}: {
  className?: string;
  tone?: 'light' | 'dark' | 'gold';
}) {
  const uid = useId().replace(/:/g, '');
  void tone;
  return <BrandEmblemSvg uid={uid} className={className} />;
}

function BrandEmblemSvg({ uid, className }: { uid: string; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-gold`} x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbe6a4" />
          <stop offset="55%" stopColor="#e4bc67" />
          <stop offset="100%" stopColor="#b8842d" />
        </linearGradient>
      </defs>
      {/* Subtle Imperial Diamond / Lotus Arch Frame */}
      <circle cx="20" cy="20" r="17" stroke={`url(#${uid}-gold)`} strokeWidth="1.5" strokeOpacity="0.82" />
      {/* Stylized Footprint + Heritage Roof Arch */}
      <path
        d="M11 19.5C13.8 14.8 16.8 12.2 20 10.5C23.2 12.2 26.2 14.8 29 19.5"
        stroke={`url(#${uid}-gold)`}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.6 25.5C15.6 22.7 17.5 20.5 20 20.5C22.5 20.5 24.4 22.7 24.4 25.5C24.4 28.4 22.7 30.8 20 30.8C17.3 30.8 15.6 28.4 15.6 25.5Z"
        fill={`url(#${uid}-gold)`}
      />
      <circle cx="15.3" cy="18.2" r="1.45" fill={`url(#${uid}-gold)`} />
      <circle cx="18.4" cy="16.7" r="1.55" fill={`url(#${uid}-gold)`} />
      <circle cx="21.8" cy="16.7" r="1.55" fill={`url(#${uid}-gold)`} />
      <circle cx="24.9" cy="18.2" r="1.45" fill={`url(#${uid}-gold)`} />
    </svg>
  );
}
