import { BookOpen } from 'lucide-react';
import { BrandEmblem } from '../../components/brand/BrandIdentity';
import { PASSPORT_IDENTITY } from './PassportConfig';

export interface PassportCoverProps {
  explorerDisplayName?: string;
  explorerCode?: string | null;
  onOpenBook?: () => void;
  compact?: boolean;
  className?: string;
}

/**
 * Vietnamese Heritage Edition — Digital Collectible Passport Cover (Module 09).
 * Deep crimson lacquer (#7a1c1c) with antique bronze-gold (#e4bc67) Vietnamese lattice border,
 * embossed Dấu chân di sản lotus-footprint emblem, and tactile gold foil explorer nameplate.
 * Strictly avoids any national emblem (Quốc huy) or external organization logos.
 */
export function PassportCover({
  explorerDisplayName,
  explorerCode,
  onOpenBook,
  compact = false,
  className = '',
}: PassportCoverProps) {
  return (
    <div
      data-testid="passport-cover"
      className={`passport-cover-surface relative mx-auto flex flex-col justify-between overflow-hidden rounded-r-2xl rounded-l-md border-2 border-[#e4bc67]/85 text-[#fbf0d2] select-none ${
        compact ? 'w-[252px] min-h-[350px] p-5' : 'w-full max-w-[366px] min-h-[456px] p-6 sm:p-7'
      } ${className}`}
    >
      {/* Left Rosewood Book Spine Crease & Binding */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-4 border-r border-[#e4bc67]/35 bg-gradient-to-r from-[#240606]/85 via-[#4e1212]/45 to-transparent"
      />

      {/* Antique Bronze-Gold Vietnamese Lattice Frame & Lotus Filigree */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 430"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-2.5 h-[calc(100%-20px)] w-[calc(100%-20px)]"
      >
        {/* Outer double lacquer-gold border */}
        <rect
          x="4"
          y="4"
          width="312"
          height="422"
          rx="10"
          fill="none"
          stroke="rgba(228,188,103,0.68)"
          strokeWidth="1.6"
        />
        <rect
          x="10"
          y="10"
          width="300"
          height="410"
          rx="7"
          fill="none"
          stroke="rgba(228,188,103,0.34)"
          strokeWidth="1"
        />
        {/* Traditional corner fretwork motifs */}
        <path d="M16 38 L16 16 L38 16 M22 32 L22 22 L32 22" fill="none" stroke="#e4bc67" strokeWidth="1.8" />
        <path d="M282 16 L304 16 L304 38 M288 22 L298 22 L298 32" fill="none" stroke="#e4bc67" strokeWidth="1.8" />
        <path d="M16 392 L16 414 L38 414 M22 398 L22 408 L32 408" fill="none" stroke="#e4bc67" strokeWidth="1.8" />
        <path d="M282 414 L304 414 L304 392 M288 408 L298 408 L298 398" fill="none" stroke="#e4bc67" strokeWidth="1.8" />
        {/* Top & bottom subtle horizon divider */}
        <line x1="68" y1="62" x2="252" y2="62" stroke="rgba(228,188,103,0.32)" strokeWidth="0.9" />
        <circle cx="160" cy="62" r="2.2" fill="#e4bc67" />
      </svg>

      {/* Top Brand Lockup */}
      <div className="relative z-10 flex flex-col items-center pt-1.5 text-center">
        <p className="font-display text-xs font-bold tracking-[0.22em] text-[#f5d98f] uppercase">
          {PASSPORT_IDENTITY.brandName}
        </p>
        <p className="mt-1.5 text-[8.5px] font-semibold tracking-[0.16em] text-[#e4bc67]/85 uppercase">
          {PASSPORT_IDENTITY.editionLabel}
        </p>
      </div>

      {/* Center Embossed Lotus-Footprint Crest + Foil Title */}
      <div className="relative z-10 my-4 flex flex-col items-center text-center">
        <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#e4bc67]/85 bg-gradient-to-b from-[#8b2121] to-[#4d0d0d] shadow-[0_0_28px_rgba(228,188,103,0.28)] sm:h-28 sm:w-28">
          <div className="flex h-[84%] w-[84%] items-center justify-center rounded-full border border-[#e4bc67]/55">
            <BrandEmblem className="h-14 w-14 sm:h-16 sm:w-16" tone="light" />
          </div>
        </div>

        <h2
          className={`passport-foil-text mt-4 font-display font-bold tracking-[0.12em] ${
            compact ? 'text-xl' : 'text-2xl sm:text-[26px]'
          }`}
        >
          {PASSPORT_IDENTITY.titleVi}
        </h2>
        <p className="mt-1 font-mono text-[10.5px] font-bold tracking-[0.24em] text-[#e4bc67] uppercase">
          {PASSPORT_IDENTITY.titleEn}
        </p>
      </div>

      {/* Bottom Foil Nameplate + Open CTA */}
      <div className="relative z-10 flex flex-col items-center gap-2.5 pb-1 text-center">
        {explorerDisplayName ? (
          <div className="w-full rounded-xl border border-[#e4bc67]/45 bg-[#360808]/75 px-3 py-2">
            <p className="text-[9px] font-semibold tracking-[0.16em] text-[#e4bc67]/80 uppercase">
              Chủ sở hữu hộ chiếu
            </p>
            <p className="mt-0.5 truncate font-display text-sm font-bold text-[#fff1cb]">
              {explorerDisplayName}
            </p>
            {explorerCode ? (
              <p className="mt-0.5 font-mono text-[10px] font-bold tracking-[0.2em] text-[#e4bc67]">
                {explorerCode}
              </p>
            ) : null}
          </div>
        ) : null}

        {onOpenBook ? (
          <button
            type="button"
            data-testid="passport-open-cover-btn"
            onClick={onOpenBook}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#a87923] bg-gradient-to-b from-[#f6d37b] to-[#d69a2c] px-4 py-2 text-xs font-extrabold text-[#301305] shadow-[0_3px_0_#6c4308] transition hover:brightness-105 active:translate-y-0.5 cursor-pointer"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Mở hộ chiếu</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
