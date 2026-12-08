import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, FastForward, Sparkles } from 'lucide-react';
import { ChibiSprite2D } from '../../components/character2d/ChibiSprite2D';
import type { CharacterConfigModel } from '../character/types/character.types';
import { formatPassportDateVi, PASSPORT_REVEAL_COPY } from './PassportConfig';
import { PassportCover } from './PassportCover';

export interface PassportRevealProps {
  open: boolean;
  character: CharacterConfigModel;
  explorerDisplayName: string;
  explorerCode: string | null;
  issuedAt: string | null;
  reducedMotion?: boolean;
  onViewPassport: () => void;
  onContinueJourney: () => void;
}

type RevealStage = 'LIFT' | 'OPEN' | 'READY';

/**
 * Collectible Passport Issuance Reveal Ceremony (Module 09).
 * Invoked ONLY AFTER backend confirms passport issuance.
 * Uses solid translucent scrim (zero backdrop-filter over WebGL) and crimson/gold lacquer craft.
 */
export function PassportReveal({
  open,
  character,
  explorerDisplayName,
  explorerCode,
  issuedAt,
  reducedMotion = false,
  onViewPassport,
  onContinueJourney,
}: PassportRevealProps) {
  const [stage, setStage] = useState<RevealStage>(reducedMotion ? 'READY' : 'LIFT');

  useEffect(() => {
    if (!open) return;
    if (reducedMotion) {
      setStage('READY');
      return;
    }

    setStage('LIFT');
    const t1 = window.setTimeout(() => setStage('OPEN'), 750);
    const t2 = window.setTimeout(() => setStage('READY'), 1450);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, reducedMotion]);

  if (!open) return null;

  const displayName = character.displayName || explorerDisplayName || 'Nhà khám phá trẻ';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={PASSPORT_REVEAL_COPY.heading}
      data-testid="passport-reveal-overlay"
      data-stage={stage}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#1c0f0b]/86 p-4"
    >
      <div className="relative flex w-full max-w-2xl flex-col items-center">
        {/* Skip Button during brief reveal sequence */}
        {stage !== 'READY' && (
          <button
            type="button"
            data-testid="passport-reveal-skip-btn"
            onClick={() => setStage('READY')}
            className="mb-3 inline-flex items-center gap-1.5 self-end rounded-xl border border-[#e4bc67]/55 bg-[#4e1212] px-3 py-1.5 text-xs font-bold text-[#fbecc4] transition hover:bg-[#661818] cursor-pointer"
          >
            <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{PASSPORT_REVEAL_COPY.skipAnimationLabel}</span>
          </button>
        )}

        {/* Warm Gold Foil Aura Behind Book */}
        <div
          aria-hidden="true"
          className="passport-aura-pulse pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(228,188,103,0.36) 0%, rgba(122,28,28,0.18) 48%, transparent 72%)',
          }}
        />

        {/* Stage 1: Cover Lift */}
        {stage === 'LIFT' && (
          <div className="passport-reveal-lift relative z-10 flex flex-col items-center">
            <PassportCover
              compact
              explorerDisplayName={displayName}
              explorerCode={explorerCode}
            />
            <p className="mt-4 rounded-xl border border-[#e4bc67]/55 bg-[#531111] px-4 py-1.5 text-xs font-bold text-[#fbecc4]">
              Đang trao Hộ chiếu Di sản...
            </p>
          </div>
        )}

        {/* Stage 2 & 3: Opened Personalized Passport Spread + Confirmation */}
        {stage !== 'LIFT' && (
          <div className="passport-book-open relative z-10 w-full rounded-3xl border-2 border-[#d4a954] bg-[#fbf4e2] p-4 shadow-[0_24px_60px_rgba(18,7,5,0.62)] sm:p-6">
            {/* Header Banner */}
            <div className="flex flex-col items-center text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6b064] bg-[#f7e9c7] px-3 py-1 text-[11px] font-bold tracking-wide text-[#7a1c1c] uppercase">
                <Sparkles className="h-3.5 w-3.5 text-[#b57a1c]" aria-hidden="true" />
                <span>Phiên bản Di sản Việt Nam</span>
              </span>
              <h2
                data-testid="passport-reveal-heading"
                className="mt-2.5 font-display text-xl font-bold tracking-tight text-[#4e2e18] sm:text-2xl"
              >
                {PASSPORT_REVEAL_COPY.heading}
              </h2>
              <p className="mt-1 text-sm font-medium text-[#6c4c2a]">
                {PASSPORT_REVEAL_COPY.subheading}
              </p>
            </div>

            {/* Open Book Personalization Card */}
            <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border-2 border-[#d3b474] bg-[#f4e5c4] p-3.5 sm:grid-cols-2 sm:p-4">
              {/* Left: Mini Crimson Cover Emblem */}
              <div className="passport-cover-surface flex flex-col items-center justify-center rounded-xl border border-[#e4bc67]/75 p-4 text-center text-[#fbecc4]">
                <p className="passport-foil-text font-display text-lg font-bold tracking-[0.12em]">
                  HỘ CHIẾU DI SẢN
                </p>
                <p className="mt-0.5 font-mono text-[10px] font-bold tracking-[0.22em] text-[#e4bc67]">
                  HERITAGE PASSPORT
                </p>
                <div className="mt-3 rounded-lg border border-[#e4bc67]/50 bg-[#360808]/80 px-3 py-1.5 font-mono text-xs font-extrabold tracking-widest text-[#fae19c]">
                  {explorerCode || 'DCDS-HUE'}
                </div>
                <p className="mt-2 text-[11px] font-medium text-[#e9cfa0]">
                  8 ô con dấu Huế sẵn sàng ghi dấu chân
                </p>
              </div>

              {/* Right: Live 3D Personalized Character Bust */}
              <div className="passport-paper-page flex items-center gap-3 rounded-xl border border-[#d6ba84] p-3">
                <div className="flex h-32 w-26 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-[#c89e4c] bg-gradient-to-b from-[#fdf5e1] to-[#ebd29d]">
                  <div className="flex h-full w-full items-end justify-center pb-1">
                    <ChibiSprite2D
                      gender={character.gender}
                      outfitId={character.outfitId}
                      accessoryIds={character.accessoryIds}
                      skinToneId={character.skinToneId}
                      hairColorId={character.hairColorId}
                      sizePx={84}
                      reducedMotion={reducedMotion}
                      showGroundShadow={false}
                    />
                  </div>
                </div>
                <div className="min-w-0 flex-1 space-y-1.5 text-left">
                  <p className="text-[10px] font-bold tracking-[0.14em] text-[#8a6432] uppercase">
                    Nhà khám phá
                  </p>
                  <p className="truncate font-display text-base font-bold text-[#4e2e18]">
                    {displayName}
                  </p>
                  <p className="font-mono text-xs font-extrabold text-[#7a1c1c]">
                    {explorerCode}
                  </p>
                  <p className="text-[11px] font-semibold text-[#6d4e2a]">
                    Ngày cấp: {formatPassportDateVi(issuedAt)}
                  </p>
                </div>
              </div>
            </div>

            {/* Confirmation CTAs */}
            <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
              <button
                type="button"
                data-testid="passport-reveal-view-btn"
                onClick={onViewPassport}
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#5c1212] bg-[#7a1c1c] px-5 py-2.5 text-sm font-extrabold text-[#fff4d4] shadow-[0_3px_0_#3f0b0b] transition hover:bg-[#912323] active:translate-y-0.5 cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-[#e4bc67]" aria-hidden="true" />
                <span>{PASSPORT_REVEAL_COPY.viewCta}</span>
              </button>
              <button
                type="button"
                data-testid="passport-reveal-continue-btn"
                onClick={onContinueJourney}
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#a87923] bg-gradient-to-b from-[#f6d37b] to-[#d69a2c] px-5 py-2.5 text-sm font-extrabold text-[#301305] shadow-[0_3px_0_#6c4308] transition hover:brightness-105 active:translate-y-0.5 cursor-pointer"
              >
                <span>{PASSPORT_REVEAL_COPY.continueCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
