import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookMarked,
  Compass,
  MapPin,
  SlidersHorizontal,
  UserRoundPen,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChibiSprite2D } from '../../components/character2d/ChibiSprite2D';
import { ROUTES } from '../../constants/routes';
import type { CharacterConfigModel } from '../character/types/character.types';
import { LibraryMission } from './LibraryMission';
import { LIBRARY_SCENE_METADATA, type LibraryProgressModel } from './LibrarySceneConfig';
import { WalletHudAndModal } from '../economy/WalletHudAndModal';

export interface LibraryHUDProps {
  character: CharacterConfigModel;
  progress: LibraryProgressModel;
  passportIssued: boolean;
  worldMapUnlocked: boolean;
  highlightPassportButton: boolean;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  onOpenPassport: () => void;
  onOpenWorldMap: () => void;
  showFirstTimeHint: boolean;
  noticeText: string | null;
}

/**
 * Minimal Library Game HUD inheriting Phase 05 visual discipline (Sections 18, 20, 21 & 26).
 * - Top-left: Saved avatar + character name + 'Thư viện'.
 * - Top-right: Compact Passport icon (once issued), compact Map icon (once unlocked), Audio, Settings.
 * - Strictly NO 'Lối ra' / 'Quay về trường học' button — students walk out through Khu vực A doorway!
 */
export function LibraryHUD({
  character,
  progress,
  passportIssued,
  worldMapUnlocked,
  highlightPassportButton,
  reducedMotion,
  onToggleReducedMotion,
  onOpenPassport,
  onOpenWorldMap,
  showFirstTimeHint,
  noticeText,
}: LibraryHUDProps) {
  const [audioNoticeOpen, setAudioNoticeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="pointer-events-none absolute inset-0 z-[90] flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Bar */}
      <div className="flex w-full items-start justify-between gap-2">
        {/* Top-Left: Saved Character Portrait + Name + Current Location ('Thư viện') */}
        <div
          data-testid="library-hud-player"
          className="pointer-events-auto flex min-w-0 max-w-[56%] items-center gap-1.5 rounded-2xl border-2 border-[#c69d54] bg-[#fffaf0] px-2 py-1.5 shadow-[0_6px_18px_rgba(32,19,6,0.24)] sm:max-w-none sm:gap-2.5 sm:px-2.5"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-end justify-center overflow-hidden rounded-xl border border-[#d6b87c] bg-gradient-to-b from-[#d8f1fe] to-[#f8eccf] sm:h-11 sm:w-11">
            <ChibiSprite2D
              gender={character.gender}
              outfitId={character.outfitId}
              accessoryIds={character.accessoryIds}
              skinToneId={character.skinToneId}
              hairColorId={character.hairColorId}
              sizePx={38}
              reducedMotion
              showGroundShadow={false}
            />
          </div>

          <div className="min-w-0 flex-1 pr-0.5 sm:pr-1">
            <p
              data-testid="library-hud-character-name"
              className="truncate font-display text-xs font-extrabold leading-tight text-[#3d230a] sm:max-w-[180px] sm:text-sm"
            >
              {character.displayName || 'Nhà khám phá trẻ'}
            </p>
            <p
              data-testid="library-hud-location"
              className="mt-0.5 flex items-center gap-0.5 text-[10px] font-bold text-heritage-green sm:gap-1 sm:text-[11px]"
            >
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate whitespace-nowrap">
                {LIBRARY_SCENE_METADATA.locationLabel}
              </span>
            </p>
          </div>

          <Link
            to={ROUTES.STUDENT_CHARACTER}
            title="Chỉnh sửa nhân vật"
            aria-label="Chỉnh sửa nhân vật"
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#dec79a] bg-[#faf0d7] text-[#6d4e21] transition hover:bg-[#f2dfba] sm:inline-flex"
          >
            <UserRoundPen className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Top-Right: Compact Passport & Map Icons (post-unlock) + Audio + Settings + Mission */}
        <div className="pointer-events-auto relative flex shrink-0 flex-col items-end gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5">
            <WalletHudAndModal compact />
            {passportIssued && (
              <button
                type="button"
                data-testid="library-hud-passport-btn"
                onClick={onOpenPassport}
                aria-label="Mở Hộ chiếu Di sản"
                title="Hộ chiếu Di sản"
                className={`inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#164030] bg-heritage-green px-2.5 py-1.5 text-xs font-extrabold text-[#fcecc0] shadow-[0_6px_16px_rgba(20,40,30,0.28)] transition hover:bg-heritage-green-light sm:px-3 cursor-pointer ${
                  highlightPassportButton && !reducedMotion ? 'passport-hud-highlight' : ''
                }`}
              >
                <BookMarked className="h-3.5 w-3.5 text-[#f4c762]" aria-hidden="true" />
                <span className="hidden sm:inline">Hộ chiếu</span>
              </button>
            )}

            {worldMapUnlocked && (
              <button
                type="button"
                data-testid="library-hud-worldmap-btn"
                onClick={onOpenWorldMap}
                aria-label="Mở Bản đồ Việt Nam"
                title="Bản đồ Việt Nam"
                className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#a85509] bg-gradient-to-b from-[#ffbe3b] to-[#e67b0e] px-2.5 py-1.5 text-xs font-extrabold text-[#2b1403] shadow-[0_6px_14px_rgba(32,18,6,0.25)] transition hover:brightness-105 sm:px-3 cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Bản đồ</span>
              </button>
            )}

            <div className="flex items-center gap-0.5 rounded-2xl border-2 border-[#c69d54] bg-[#fffaf0] p-1 shadow-[0_6px_18px_rgba(32,19,6,0.22)] sm:gap-1">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setAudioNoticeOpen((prev) => !prev);
                }}
                aria-label="Âm thanh thư viện"
                title="Âm thanh thư viện"
                className="inline-flex h-7 w-7 items-center justify-center rounded-xl text-[#5a3f1a] transition hover:bg-[#f3e3c2] sm:h-8 sm:w-8 cursor-pointer"
              >
                {audioNoticeOpen ? (
                  <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                data-testid="library-hud-settings-btn"
                onClick={() => {
                  setAudioNoticeOpen(false);
                  setSettingsOpen((prev) => !prev);
                }}
                aria-label="Cài đặt hiển thị"
                title="Cài đặt hiển thị"
                className="inline-flex h-7 w-7 items-center justify-center rounded-xl text-[#5a3f1a] transition hover:bg-[#f3e3c2] sm:h-8 sm:w-8 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {audioNoticeOpen && (
            <div className="w-60 rounded-xl border border-[#cfa862] bg-[#fffaf0] p-2.5 text-xs text-[#4b3518] shadow-lg">
              <p className="font-bold text-[#7c3f08]">Âm thanh môi trường thư viện</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#6b522c]">
                AUDIO ASSET REQUIRED — Mặc định im lặng cho đến khi bổ sung tệp âm thanh thư viện &amp;
                tiếng lật trang chính thức có bản quyền.
              </p>
            </div>
          )}

          {settingsOpen && (
            <div className="w-60 rounded-xl border border-[#cfa862] bg-[#fffaf0] p-3 text-xs text-[#4b3518] shadow-lg">
              <p className="font-bold text-[#3f280e]">Tùy chọn phân cảnh</p>
              <label className="mt-2 flex cursor-pointer items-center justify-between gap-2 rounded-lg bg-[#f8edd5] px-2.5 py-2">
                <span className="font-semibold">Giảm chuyển động</span>
                <input
                  type="checkbox"
                  data-testid="library-reduced-motion-toggle"
                  checked={reducedMotion}
                  onChange={onToggleReducedMotion}
                  className="h-4 w-4 accent-heritage-green"
                />
              </label>
            </div>
          )}

          {/* Collapsible Mission Panel */}
          <LibraryMission progress={progress} />
        </div>
      </div>

      {/* Bottom Notice / Subtle Movement Guidance */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {noticeText ? (
          <div
            role="status"
            data-testid="library-scene-notice"
            className="pointer-events-auto rounded-xl border-2 border-[#b97719] bg-[#fff8e2] px-4 py-2 text-center text-xs font-bold text-[#613408] shadow-[0_8px_20px_rgba(32,18,4,0.28)] sm:text-sm"
          >
            {noticeText}
          </div>
        ) : null}

        {showFirstTimeHint ? (
          <div
            data-testid="library-first-hint"
            className="rounded-xl border border-[#d6ba84] bg-[#fffaf0]/95 px-3.5 py-1.5 text-center text-xs font-semibold text-[#513a1c] shadow-sm"
          >
            Chạm sàn gỗ hoặc dùng phím WASD / Mũi tên để tự khám phá và đến quầy Quản thủ thư viện
          </div>
        ) : null}
      </div>
    </div>
  );
}
