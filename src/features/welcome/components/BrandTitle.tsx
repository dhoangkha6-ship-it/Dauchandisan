import { WELCOME_CONFIG } from '../config/welcome.config';

/**
 * Layer 11 — Independent Brand Title Lockup & Golden Parchment Ribbon Banner.
 * Renders a bespoke 3D-stroked Vietnamese calligraphic SVG emblem matching trang-chu.webp
 * alongside a semantic accessible <h1> for screen readers.
 */
export function BrandTitle() {
  return (
    <div className="welcome-title-reveal pointer-events-none flex flex-col items-center text-center select-none">
      {/* Accessible H1 for assistive technology & SEO */}
      <h1 className="sr-only">{WELCOME_CONFIG.brandName}</h1>

      {/* Calligraphic 3D-Cushion Display Lockup + Tilted Footprint Emblem */}
      <div className="relative w-full max-w-[340px] sm:max-w-[500px] lg:max-w-[600px]">
        <svg
          viewBox="0 0 640 265"
          className="h-auto w-full overflow-visible drop-shadow-[0_10px_20px_rgba(44,24,8,0.28)]"
          role="img"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wcTitleFill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#5e290c" />
              <stop offset="52%" stopColor="#8f4110" />
              <stop offset="100%" stopColor="#c45d0e" />
            </linearGradient>
            <linearGradient id="wcFootprintFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#c95b0c" />
              <stop offset="55%" stopColor="#ee8418" />
              <stop offset="100%" stopColor="#ffbc38" />
            </linearGradient>
            <linearGradient id="wcSwooshFill" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#c44f0d" />
              <stop offset="60%" stopColor="#f08314" />
              <stop offset="100%" stopColor="#ffbe30" />
            </linearGradient>
          </defs>

          {/* Line 1: "Dấu chân" with thick warm cream sticker cushion */}
          <text
            x="312"
            y="112"
            textAnchor="middle"
            className="welcome-brand-script"
            fontSize="106"
            fontWeight="400"
            fill="#fffdf7"
            stroke="#fffdf7"
            strokeWidth="26"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            Dấu chân
          </text>
          <text
            x="312"
            y="112"
            textAnchor="middle"
            className="welcome-brand-script"
            fontSize="106"
            fontWeight="400"
            fill="url(#wcTitleFill)"
          >
            Dấu chân
          </text>

          {/* Line 2: "di sản" */}
          <text
            x="270"
            y="214"
            textAnchor="middle"
            className="welcome-brand-script"
            fontSize="110"
            fontWeight="400"
            fill="#fffdf7"
            stroke="#fffdf7"
            strokeWidth="26"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            di sản
          </text>
          <text
            x="270"
            y="214"
            textAnchor="middle"
            className="welcome-brand-script"
            fontSize="110"
            fontWeight="400"
            fill="url(#wcTitleFill)"
          >
            di sản
          </text>

          {/* Warm brush underline swoosh under "di sản" */}
          <path
            d="M118 232 C210 250, 315 224, 412 228 C328 242, 224 258, 126 244 Z"
            fill="#fffdf7"
            stroke="#fffdf7"
            strokeWidth="12"
            strokeLinejoin="round"
          />
          <path
            d="M124 234 C212 248, 314 226, 408 230 C328 242, 224 254, 132 242 Z"
            fill="url(#wcSwooshFill)"
          />

          {/* Iconic tilted golden-brown footprint emblem + 3 joyful sparkle rays */}
          <g transform="translate(432, 118) rotate(12)">
            {/* White sticker outline */}
            <g fill="#fffdf7" stroke="#fffdf7" strokeWidth="16" strokeLinejoin="round">
              <path d="M36 42 C54 40, 66 56, 62 78 C58 96, 48 112, 34 114 C20 116, 12 104, 14 88 C16 74, 18 64, 16 54 C14 44, 24 43, 36 42 Z" />
              <ellipse cx="14" cy="24" rx="8.5" ry="11.5" transform="rotate(-14 14 24)" />
              <ellipse cx="32" cy="17" rx="7.2" ry="10" transform="rotate(-4 32 17)" />
              <ellipse cx="47" cy="21" rx="6.5" ry="9" transform="rotate(8 47 21)" />
              <ellipse cx="60" cy="30" rx="5.5" ry="7.8" transform="rotate(18 60 30)" />
              <ellipse cx="70" cy="43" rx="4.5" ry="6.5" transform="rotate(28 70 43)" />
            </g>
            {/* Gradient footprint fill */}
            <g fill="url(#wcFootprintFill)">
              <path d="M36 42 C54 40, 66 56, 62 78 C58 96, 48 112, 34 114 C20 116, 12 104, 14 88 C16 74, 18 64, 16 54 C14 44, 24 43, 36 42 Z" />
              <ellipse cx="14" cy="24" rx="8.5" ry="11.5" transform="rotate(-14 14 24)" />
              <ellipse cx="32" cy="17" rx="7.2" ry="10" transform="rotate(-4 32 17)" />
              <ellipse cx="47" cy="21" rx="6.5" ry="9" transform="rotate(8 47 21)" />
              <ellipse cx="60" cy="30" rx="5.5" ry="7.8" transform="rotate(18 60 30)" />
              <ellipse cx="70" cy="43" rx="4.5" ry="6.5" transform="rotate(28 70 43)" />
            </g>
            {/* 3 Joyful golden burst rays */}
            <g stroke="#ffb324" strokeWidth="6" strokeLinecap="round">
              <line x1="84" y1="8" x2="98" y2="-6" />
              <line x1="92" y1="28" x2="112" y2="26" />
              <line x1="86" y1="48" x2="104" y2="56" />
            </g>
          </g>
        </svg>
      </div>

      {/* Independent Golden Parchment Ribbon Banner (exact official copy) */}
      <div className="relative mt-1 sm:mt-2 flex items-center justify-center px-3">
        {/* Left ribbon tail */}
        <svg
          viewBox="0 0 28 52"
          className="hidden sm:block -mr-1.5 h-11 w-6 shrink-0 drop-shadow-sm"
          aria-hidden="true"
        >
          <path d="M28 4 L4 0 L13 26 L2 50 L28 46 Z" fill="#e5b140" />
          <path d="M28 4 L22 10 L22 44 L28 46 Z" fill="#c98e22" />
        </svg>

        <div className="welcome-ribbon-banner relative z-10 rounded-xl px-5 py-2 sm:px-8 sm:py-2.5">
          <p className="text-xs font-bold leading-snug text-[#47240d] sm:text-[15px]">
            <span className="block sm:whitespace-nowrap">Trò chơi khám phá di sản Việt Nam</span>
            <span className="block">dành cho học sinh THCS</span>
          </p>
        </div>

        {/* Right ribbon tail */}
        <svg
          viewBox="0 0 28 52"
          className="hidden sm:block -ml-1.5 h-11 w-6 shrink-0 drop-shadow-sm"
          aria-hidden="true"
        >
          <path d="M0 4 L24 0 L15 26 L26 50 L0 46 Z" fill="#e5b140" />
          <path d="M0 4 L6 10 L6 44 L0 46 Z" fill="#c98e22" />
        </svg>
      </div>
    </div>
  );
}
