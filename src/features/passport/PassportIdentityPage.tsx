import { CalendarDays, Compass, Hash, ShieldCheck } from 'lucide-react';
import { CharacterRenderer } from '../../components/game/CharacterRenderer';
import type { CharacterConfigModel } from '../character/types/character.types';
import { formatPassportDateVi } from './PassportConfig';

export interface PassportIdentityPageProps {
  character: CharacterConfigModel;
  explorerDisplayName: string;
  explorerCode: string | null;
  issuedAt: string | null;
  reducedMotion?: boolean;
}

/**
 * Page 01 – Hồ sơ nhà khám phá (Module 09).
 * Antique cream parchment (#fbf4e2) with warm rosewood (#4e2e18) & crimson-lacquer trim.
 * Displays live 2.5D articulated character bust portrait, explorer name, explorer code, and journey start date.
 * Strictly displays ZERO PII (no email, password, phone, address, or real photo).
 */
export function PassportIdentityPage({
  character,
  explorerDisplayName,
  explorerCode,
  issuedAt,
  reducedMotion = false,
}: PassportIdentityPageProps) {
  const displayName = character.displayName || explorerDisplayName || 'Nhà khám phá trẻ';

  return (
    <section
      data-testid="passport-page-identity"
      aria-label="Trang 01 – Hồ sơ nhà khám phá"
      className="passport-paper-page relative flex h-full flex-col justify-between rounded-2xl border border-[#d4b679] p-4 sm:p-5"
    >
      {/* Header Strip */}
      <div className="flex items-center justify-between border-b border-[#dcc491] pb-2">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#7a1c1c] uppercase">
            Trang 01 · Hồ sơ định danh
          </p>
          <h3 className="font-display text-base font-bold text-[#4e2e18] sm:text-lg">
            Hồ sơ nhà khám phá
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg border border-[#d6b267] bg-[#f7ebd0] px-2 py-0.5 text-[10px] font-bold text-[#7a1c1c]">
          <ShieldCheck className="h-3 w-3 text-[#7a1c1c]" aria-hidden="true" />
          <span>Đã xác thực</span>
        </span>
      </div>

      {/* Live 3D Character Bust Portrait + Identity Fields */}
      <div className="my-3 flex flex-col items-center gap-3.5 sm:flex-row sm:items-stretch">
        <div
          data-testid="passport-character-avatar"
          className="relative flex h-44 w-36 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#c89e4c] bg-gradient-to-b from-[#fdf5e1] via-[#f5e7c4] to-[#e9d19c] shadow-inner"
        >
          <div className="h-full w-full">
            <CharacterRenderer
              config={character}
              animationState="IDLE"
              framing="bust"
              yaw={0.2}
              enableBlink={!reducedMotion}
              showAura={false}
              reducedMotion={reducedMotion}
              size="fill"
            />
          </div>
          <span className="pointer-events-none absolute right-1.5 bottom-1.5 rounded-md border border-[#e4bc67]/60 bg-[#7a1c1c]/92 px-1.5 py-0.5 text-[9px] font-bold text-[#fdf0cb]">
            {character.gender === 'FEMALE' ? 'Nữ sinh' : 'Nam sinh'}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center space-y-2.5">
          <div className="rounded-xl border border-[#e1cba0] bg-[#fffdf6] px-3 py-2">
            <p className="text-[10px] font-bold tracking-[0.12em] text-[#8a6432] uppercase">
              Tên nhà khám phá
            </p>
            <p
              data-testid="passport-explorer-name"
              className="mt-0.5 truncate font-display text-base font-bold text-[#4e2e18]"
            >
              {displayName}
            </p>
          </div>

          <div className="rounded-xl border border-[#e1cba0] bg-[#fffdf6] px-3 py-2">
            <p className="flex items-center gap-1 text-[10px] font-bold tracking-[0.12em] text-[#8a6432] uppercase">
              <Hash className="h-3 w-3 text-[#7a1c1c]" aria-hidden="true" />
              <span>Mã nhà khám phá</span>
            </p>
            <p
              data-testid="passport-explorer-code"
              className="mt-0.5 font-mono text-sm font-extrabold tracking-wider text-[#7a1c1c]"
            >
              {explorerCode || 'Chưa cấp mã'}
            </p>
          </div>

          <div className="rounded-xl border border-[#e1cba0] bg-[#fffdf6] px-3 py-2">
            <p className="flex items-center gap-1 text-[10px] font-bold tracking-[0.12em] text-[#8a6432] uppercase">
              <CalendarDays className="h-3 w-3 text-[#186651]" aria-hidden="true" />
              <span>Ngày bắt đầu hành trình</span>
            </p>
            <p
              data-testid="passport-issued-date"
              className="mt-0.5 text-xs font-bold text-[#4e2e18]"
            >
              {formatPassportDateVi(issuedAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Footer Seal */}
      <div className="flex items-center justify-between border-t border-[#e1cda2] pt-2 text-[11px] text-[#6d4e2a]">
        <span className="inline-flex items-center gap-1 font-semibold">
          <Compass className="h-3.5 w-3.5 text-[#186651]" aria-hidden="true" />
          <span>Cấp tại Thư viện FPT School Huế</span>
        </span>
        <span className="font-mono text-[10px] font-bold text-[#8a6432]">01</span>
      </div>
    </section>
  );
}
