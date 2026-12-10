import React from 'react';

/**
 * Custom Heritage Coin Icon — round gold coin with heritage compass & footprint emblem.
 */
export function HeritageCoinIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="14.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.8" />
      <circle cx="16" cy="16" r="11.5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" strokeDasharray="2 1.5" />
      {/* 4-point Heritage Compass Star */}
      <path
        d="M16 7.5L18.1 13.9L24.5 16L18.1 18.1L16 24.5L13.9 18.1L7.5 16L13.9 13.9L16 7.5Z"
        fill="#B45309"
      />
      {/* Footprint / lotus center dot */}
      <circle cx="16" cy="16" r="2.6" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.1" />
    </svg>
  );
}

/**
 * Handcrafted 2D Heritage Souvenir Shop item artwork (SVG illustrations tailored to each item).
 */
export function HeritageItemArtwork({
  iconKey,
  category,
  previewColor = '#D97706',
  size = 'md',
}: {
  iconKey?: string;
  category: string;
  previewColor?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim = size === 'lg' ? 'h-24 w-24' : size === 'sm' ? 'h-12 w-12' : 'h-16 w-16';
  const key = iconKey ?? category.toLowerCase();

  return (
    <div
      className={`${dim} relative flex shrink-0 items-center justify-center rounded-2xl border border-[#E5D3AC] bg-gradient-to-b from-[#FFFDF7] to-[#F7EBD0] shadow-inner`}
    >
      <svg viewBox="0 0 64 64" className="h-[82%] w-[82%]" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        {key === 'ao_dai' || key === 'festival' ? (
          <>
            <path d="M22 14L32 10L42 14L48 26L41 29L39 23V54H25V23L23 29L16 26L22 14Z" fill={previewColor} stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
            <path d="M32 14V54" stroke="#FDE68A" strokeWidth="1.5" strokeDasharray="3 2" />
            <circle cx="32" cy="24" r="3" fill="#FDE68A" />
          </>
        ) : key === 'uniform' || key === 'explorer' || key === 'field_trip' || key === 'museum' || category === 'OUTFIT' ? (
          <>
            <path d="M20 15L28 12H36L44 15L50 25L43 29L40 24V51H24V24L21 29L14 25L20 15Z" fill={previewColor} stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
            <path d="M27 12L32 20L37 12" fill="#FFFDF7" stroke="#1E293B" strokeWidth="1.8" />
            <rect x="27" y="34" width="10" height="8" rx="1.5" fill="#FFFDF7" fillOpacity="0.35" stroke="#1E293B" strokeWidth="1.4" />
          </>
        ) : key === 'non_la' ? (
          <>
            <path d="M8 42L32 14L56 42C44 47 20 47 8 42Z" fill="#F6E0A8" stroke="#92400E" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M16 36C26 39 38 39 48 36" stroke="#B45309" strokeWidth="1.5" />
            <path d="M22 28C28 30 36 30 42 28" stroke="#B45309" strokeWidth="1.4" />
            <path d="M24 44C26 52 38 52 40 44" stroke="#7C3AED" strokeWidth="2" />
          </>
        ) : key === 'explorer_hat' ? (
          <>
            <ellipse cx="32" cy="40" rx="23" ry="7" fill="#D9B36C" stroke="#78350F" strokeWidth="2" />
            <path d="M18 39C18 25 23 18 32 18C41 18 46 25 46 39" fill={previewColor} stroke="#78350F" strokeWidth="2" />
            <path d="M18 35H46" stroke="#164E3F" strokeWidth="3.5" />
          </>
        ) : key === 'backpack' || key === 'storage_bag' ? (
          <>
            <path d="M24 18C24 13 40 13 40 18" stroke="#1E293B" strokeWidth="2.5" />
            <rect x="16" y="18" width="32" height="34" rx="8" fill={previewColor} stroke="#1E293B" strokeWidth="2.2" />
            <rect x="22" y="31" width="20" height="14" rx="4" fill="#FFFDF7" fillOpacity="0.3" stroke="#1E293B" strokeWidth="1.8" />
            <circle cx="32" cy="36" r="2.2" fill="#FDE68A" />
          </>
        ) : key === 'glasses' ? (
          <>
            <circle cx="21" cy="33" r="10" fill="#E0F2FE" fillOpacity="0.7" stroke="#1E293B" strokeWidth="2.5" />
            <circle cx="43" cy="33" r="10" fill="#E0F2FE" fillOpacity="0.7" stroke="#1E293B" strokeWidth="2.5" />
            <path d="M31 33H33" stroke="#1E293B" strokeWidth="2.5" />
            <path d="M8 31L11 32M53 32L56 31" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : key === 'shoes' ? (
          <>
            <path d="M12 42C12 34 18 28 25 28L33 35H49C53 35 55 38 55 42V46H12V42Z" fill={previewColor} stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
            <rect x="12" y="44" width="43" height="5" rx="2" fill="#FFFDF7" stroke="#1E293B" strokeWidth="1.8" />
          </>
        ) : key === 'hair_ribbon' ? (
          <>
            <path d="M32 32L14 20V44L32 32Z" fill={previewColor} stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
            <path d="M32 32L50 20V44L32 32Z" fill={previewColor} stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="32" cy="32" r="5" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" />
          </>
        ) : key === 'magnifier' ? (
          <>
            <circle cx="28" cy="27" r="14" fill="#E0F2FE" stroke={previewColor} strokeWidth="4" />
            <line x1="38" y1="37" x2="53" y2="52" stroke="#78350F" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M21 22C23 19 27 18 30 19" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          </>
        ) : key === 'notebook' ? (
          <>
            <rect x="16" y="12" width="32" height="40" rx="4" fill={previewColor} stroke="#1E293B" strokeWidth="2.2" />
            <rect x="22" y="12" width="3" height="40" fill="#78350F" />
            <rect x="28" y="21" width="14" height="8" rx="1.5" fill="#FFFDF7" />
            <line x1="28" y1="35" x2="42" y2="35" stroke="#FFFDF7" strokeWidth="2" />
          </>
        ) : key === 'postcard' ? (
          <>
            <rect x="10" y="16" width="44" height="32" rx="4" fill="#FFFDF7" stroke="#1E293B" strokeWidth="2.2" />
            <path d="M12 40Q24 30 34 38T52 36V46H12V40Z" fill="#0EA5E9" fillOpacity="0.55" />
            <circle cx="44" cy="24" r="4" fill="#F59E0B" />
            <path d="M16 38L24 27L32 38H16Z" fill="#164E3F" />
          </>
        ) : key === 'souvenir_badge' ? (
          <>
            <polygon points="32,10 38,22 52,24 42,34 44,48 32,42 20,48 22,34 12,24 26,22" fill={previewColor} stroke="#78350F" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="32" cy="30" r="6" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.5" />
          </>
        ) : key === 'monument_model' || key === 'station_souvenir' ? (
          <>
            <rect x="12" y="44" width="40" height="8" rx="2" fill="#94A3B8" stroke="#1E293B" strokeWidth="2" />
            <rect x="18" y="30" width="28" height="14" fill={previewColor} stroke="#1E293B" strokeWidth="2" />
            <path d="M10 30L32 16L54 30H10Z" fill="#D97706" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
            <rect x="28" y="36" width="8" height="8" rx="4" fill="#1E293B" />
          </>
        ) : key === 'dragon_boat_ticket' ? (
          <>
            <path d="M10 39C18 47 46 47 54 39L50 32H14L10 39Z" fill={previewColor} stroke="#1E293B" strokeWidth="2" />
            <rect x="20" y="23" width="24" height="9" rx="2" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.8" />
            <path d="M8 48Q20 44 32 48T56 48" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : key === 'bicycle_personal' ? (
          <>
            <circle cx="19" cy="42" r="9" stroke="#1E293B" strokeWidth="2.4" fill="#FFFDF7" />
            <circle cx="45" cy="42" r="9" stroke="#1E293B" strokeWidth="2.4" fill="#FFFDF7" />
            <path d="M19 42L29 28H40L45 42M29 28L33 42H19M38 23H44" stroke={previewColor} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : (
          <>
            <rect x="10" y="20" width="44" height="24" rx="5" fill={previewColor} stroke="#1E293B" strokeWidth="2.2" />
            <line x1="23" y1="20" x2="23" y2="44" stroke="#FFFDF7" strokeWidth="2" strokeDasharray="3 3" />
            <rect x="28" y="27" width="20" height="4" rx="2" fill="#FFFDF7" />
            <rect x="28" y="34" width="13" height="3" rx="1.5" fill="#FDE68A" />
          </>
        )}
      </svg>
    </div>
  );
}
