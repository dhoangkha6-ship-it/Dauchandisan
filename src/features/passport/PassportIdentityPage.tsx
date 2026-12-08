import { Calendar, GraduationCap, Hash, Sparkles } from 'lucide-react';
import { ChibiSprite2D } from '../../components/character2d/ChibiSprite2D';
import { OUTFIT_CATALOG } from '../character/config/characterCatalog';
import type { CharacterConfigModel } from '../character/types/character.types';

interface PassportIdentityPageProps {
  character: CharacterConfigModel;
  explorerDisplayName: string;
  explorerCode: string | null;
  issuedAt: string | null;
  reducedMotion?: boolean;
}

function formatIssuedDate(iso: string | null): string {
  if (!iso) return 'Đang cập nhật';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Đang cập nhật';
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Page 01 — Explorer Identity Spread (V7.0 Part A).
 * Live unified ChibiSprite2D portrait synced automatically to student's current outfit, gender & accessories.
 */
export function PassportIdentityPage({
  character,
  explorerDisplayName,
  explorerCode,
  issuedAt,
  reducedMotion = false,
}: PassportIdentityPageProps) {
  const displayName = character.displayName?.trim() || explorerDisplayName || 'Nhà khám phá Huế';
  const outfitLabel =
    OUTFIT_CATALOG.find((o) => o.id === character.outfitId)?.label ?? 'Đồng phục FPT School Huế';

  return (
    <article
      data-testid="passport-identity-page"
      className="passport-journal-page flex h-full min-h-[430px] flex-col justify-between rounded-2xl border border-[#CBE2D8] p-4 text-[#254037] sm:p-5"
    >
      {/* Page Header */}
      <header className="flex items-center justify-between border-b border-dashed border-[#B7D6C9] pb-2.5">
        <div>
          <p className="text-[10px] font-extrabold tracking-[0.2em] text-[#357D68] uppercase">
            Trang 01 · Hồ sơ cá nhân
          </p>
          <h3
            className="text-base font-black text-[#1F4237]"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            Chứng nhận Nhà khám phá
          </h3>
        </div>
        <span className="rounded-xl bg-[#D9EFE5] px-2.5 py-1 font-mono text-[10px] font-extrabold text-[#235D4C]">
          VNM · HUẾ
        </span>
      </header>

      {/* Main Profile Layout: Live Unified Chibi Portrait + Printed Journal Details */}
      <div className="my-3.5 grid grid-cols-1 items-center gap-3.5 sm:grid-cols-12">
        {/* Live Chibi Portrait Card */}
        <div className="flex flex-col items-center sm:col-span-5">
          <div className="relative flex h-[176px] w-[144px] flex-col items-center justify-end overflow-hidden rounded-2xl border-2 border-[#357D68]/35 bg-gradient-to-b from-[#DFF3FF] via-[#FFF9EC] to-[#D9EFE5] pb-1 shadow-xs">
            <ChibiSprite2D
              gender={character.gender}
              outfitId={character.outfitId}
              accessoryIds={character.accessoryIds}
              skinToneId={character.skinToneId}
              hairColorId={character.hairColorId}
              faceId={character.faceId}
              pose="smile"
              direction="front"
              sizePx={148}
              reducedMotion={reducedMotion}
              showGroundShadow={false}
            />
          </div>
          <span className="mt-1.5 rounded-full bg-[#FFF0D2] px-2.5 py-0.5 text-[10px] font-bold text-[#8A5A12]">
            Ảnh chân dung trực tiếp
          </span>
        </div>

        {/* Printed Travel Journal Fields */}
        <div className="space-y-2.5 sm:col-span-7">
          <div className="rounded-xl border border-[#D8E9E1] bg-white/90 px-3 py-2">
            <span className="block text-[10px] font-bold tracking-wider text-[#5A7B70] uppercase">
              Họ tên / Biệt danh
            </span>
            <p className="truncate text-sm font-black text-[#1F4237]">{displayName}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#D8E9E1] bg-white/90 px-2.5 py-2">
              <span className="flex items-center gap-1 text-[10px] font-bold text-[#5A7B70]">
                <Hash className="h-3 w-3 text-[#357D68]" aria-hidden="true" />
                Mã Hộ chiếu
              </span>
              <p className="mt-0.5 truncate font-mono text-xs font-extrabold text-[#245B4B]">
                {explorerCode || 'DCDS-HUE'}
              </p>
            </div>

            <div className="rounded-xl border border-[#D8E9E1] bg-white/90 px-2.5 py-2">
              <span className="flex items-center gap-1 text-[10px] font-bold text-[#5A7B70]">
                <Calendar className="h-3 w-3 text-[#E9996F]" aria-hidden="true" />
                Ngày cấp
              </span>
              <p className="mt-0.5 text-xs font-extrabold text-[#1F4237]">
                {formatIssuedDate(issuedAt)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#D8E9E1] bg-white/90 px-3 py-2">
            <span className="flex items-center gap-1 text-[10px] font-bold text-[#5A7B70]">
              <GraduationCap className="h-3.5 w-3.5 text-[#357D68]" aria-hidden="true" />
              Đơn vị đồng hành
            </span>
            <p className="mt-0.5 text-xs font-extrabold text-[#1F4237]">FPT School Huế</p>
          </div>

          <div className="rounded-xl border border-[#F4C76A]/60 bg-[#FFF7E2] px-3 py-2">
            <span className="flex items-center gap-1 text-[10px] font-bold text-[#946217]">
              <Sparkles className="h-3 w-3 text-[#E9996F]" aria-hidden="true" />
              Trang phục hiện tại
            </span>
            <p className="mt-0.5 truncate text-xs font-extrabold text-[#573A0E]">{outfitLabel}</p>
          </div>
        </div>
      </div>

      {/* Bottom Motto */}
      <footer className="rounded-xl border border-[#D9EFE5] bg-[#EAF6F0] px-3.5 py-2 text-center text-[11px] font-semibold italic text-[#2B5C4D]">
        “Mỗi bước chân, một câu chuyện lịch sử — giữ gìn ký ức đẹp của mảnh đất Cố đô.”
      </footer>
    </article>
  );
}
