import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Home,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  UserRoundPen,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { PassportStatus } from '../../../domain/types/enums';
import { usePassportStore } from '../../../stores/passportStore';
import { CharacterRenderer } from '../../../components/game/CharacterRenderer';
import type { CharacterConfigModel } from '../../character/types/character.types';
import {
  INTRO_SCHOOL_MISSION,
  SCHOOL_SCENE_METADATA,
  type SchoolProgressModel,
} from '../config/schoolSceneConfig';

export interface SchoolHUDProps {
  character: CharacterConfigModel;
  progress: SchoolProgressModel;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  showFirstTimeHint: boolean;
  noticeText: string | null;
}

/**
 * Compact Game HUD for FPT School Huế (Section 27 & game_title_and_hud.md).
 * Keeps >85% of viewport completely unobstructed, uses solid warm parchment fills
 * (zero backdrop-filter over live scene), and updates mission steps strictly from real state.
 */
export function SchoolHUD({
  character,
  progress,
  reducedMotion,
  onToggleReducedMotion,
  showFirstTimeHint,
  noticeText,
}: SchoolHUDProps) {
  const [missionExpanded, setMissionExpanded] = useState(true);
  const [audioNoticeOpen, setAudioNoticeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const passportIssued = usePassportStore((s) => s.passportStatus === PassportStatus.ISSUED);

  const steps = [
    { id: 'meet', label: 'Gặp giáo viên', done: progress.teacherMet || progress.dialogueCompleted },
    { id: 'accept', label: 'Nhận nhiệm vụ', done: progress.dialogueCompleted },
    { id: 'library', label: 'Đến thư viện', done: progress.schoolIntroCompleted },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 z-[90] flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Row: Left Character Identity + Right Compact Utility Controls */}
      <div className="flex w-full items-start justify-between gap-1.5 sm:gap-2">
        {/* Top-Left: Mini Character Avatar + Name + Current Location */}
        <div
          data-testid="school-hud-player"
          className="pointer-events-auto flex min-w-0 max-w-[54%] items-center gap-1.5 rounded-2xl border-2 border-[#c69d54] bg-[#fffaf0] px-2 py-1.5 shadow-[0_6px_18px_rgba(32,19,6,0.24)] sm:max-w-none sm:gap-2.5 sm:px-2.5"
        >
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-[#d6b87c] bg-gradient-to-b from-[#d8f1fe] to-[#f8eccf] sm:h-11 sm:w-11">
            <div className="h-[74px] w-[54px] -translate-x-[9px] -translate-y-[3px] sm:h-[86px] sm:w-[64px] sm:-translate-x-[10px] sm:-translate-y-[4px]">
              <CharacterRenderer
                config={character}
                animationState="IDLE"
                enableBlink={false}
                showAura={false}
                reducedMotion
                size="fill"
              />
            </div>
          </div>

          <div className="min-w-0 flex-1 pr-0.5 sm:pr-1">
            <p
              data-testid="school-hud-character-name"
              className="truncate font-display text-xs font-extrabold leading-tight text-[#3d230a] sm:max-w-[180px] sm:text-sm"
            >
              {character.displayName || 'Nhà khám phá trẻ'}
            </p>
            <p className="mt-0.5 flex items-center gap-0.5 text-[10px] font-bold text-heritage-green sm:gap-1 sm:text-[11px]">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate whitespace-nowrap">{SCHOOL_SCENE_METADATA.locationLabel}</span>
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

        {/* Top-Right: Compact Audio / Settings / Home Icon Controls (+ Passport shortcut once issued) */}
        <div className="pointer-events-auto relative flex shrink-0 flex-col items-end gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5">
            {passportIssued && (
              <Link
                to={ROUTES.STUDENT_PASSPORT}
                data-testid="school-hud-passport-link"
                className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#164030] bg-heritage-green px-2.5 py-1.5 text-xs font-extrabold text-[#fcecc0] shadow-[0_6px_16px_rgba(20,40,30,0.24)] transition hover:bg-heritage-green-light"
              >
                <BookMarked className="h-3.5 w-3.5 text-[#f4c762]" aria-hidden="true" />
                <span>Hộ chiếu</span>
              </Link>
            )}
            <div className="flex items-center gap-0.5 rounded-2xl border-2 border-[#c69d54] bg-[#fffaf0] p-1 shadow-[0_6px_18px_rgba(32,19,6,0.22)] sm:gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setAudioNoticeOpen((prev) => !prev);
              }}
              aria-label="Âm thanh phân cảnh"
              title="Âm thanh phân cảnh"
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

            <Link
              to={ROUTES.HOME}
              aria-label="Quay về trang chủ"
              title="Quay về trang chủ"
              className="inline-flex h-7 w-7 items-center justify-center rounded-xl text-[#5a3f1a] transition hover:bg-[#f3e3c2] sm:h-8 sm:w-8"
            >
              <Home className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </Link>
            </div>
          </div>

          {audioNoticeOpen && (
            <div className="w-56 rounded-xl border border-[#cfa862] bg-[#fffaf0] p-2.5 text-xs text-[#4b3518] shadow-lg sm:w-60">
              <p className="font-bold text-[#7c3f08]">Âm thanh môi trường</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#6b522c]">
                AUDIO ASSET PENDING — Âm thanh nền trường học sẽ được kích hoạt khi bổ sung tài nguyên âm thanh chính thức.
              </p>
            </div>
          )}

          {settingsOpen && (
            <div className="w-56 rounded-xl border border-[#cfa862] bg-[#fffaf0] p-3 text-xs text-[#4b3518] shadow-lg sm:w-64">
              <p className="font-bold text-[#3f280e]">Tùy chọn phân cảnh</p>
              <label className="mt-2 flex cursor-pointer items-center justify-between gap-2 rounded-lg bg-[#f8edd5] px-2.5 py-2">
                <span className="font-semibold">Giảm chuyển động</span>
                <input
                  type="checkbox"
                  checked={reducedMotion}
                  onChange={onToggleReducedMotion}
                  className="h-4 w-4 accent-heritage-green"
                />
              </label>
            </div>
          )}

          {/* Right-Side Compact Mission Panel */}
          <aside
            aria-label="Bảng nhiệm vụ hiện tại"
            data-testid="school-mission-panel"
            data-mission-status={progress.missionStatus}
            className="w-[162px] rounded-2xl border-2 border-[#c69d54] bg-[#fffaf0] shadow-[0_8px_22px_rgba(32,19,6,0.24)] sm:w-[238px]"
          >
            <button
              type="button"
              onClick={() => setMissionExpanded((prev) => !prev)}
              className="flex w-full items-center justify-between gap-1.5 px-2.5 py-1.5 text-left sm:gap-2 sm:px-3 sm:py-2 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider text-heritage-green uppercase sm:gap-1.5 sm:text-[11px]">
                <Sparkles className="h-3.5 w-3.5 text-[#d97706]" aria-hidden="true" />
                <span>NHIỆM VỤ</span>
              </span>
              {missionExpanded ? (
                <ChevronUp className="h-3.5 w-3.5 text-[#7a5d32]" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[#7a5d32]" aria-hidden="true" />
              )}
            </button>

            {missionExpanded && (
              <div className="border-t border-[#ebd9b5] px-3 pt-2 pb-2.5">
                <p className="font-display text-xs font-extrabold text-[#3c240c]">
                  {INTRO_SCHOOL_MISSION.shortTitle}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {steps.map((step) => (
                    <li
                      key={step.id}
                      data-testid={`mission-step-${step.id}`}
                      data-done={step.done ? 'true' : 'false'}
                      className={`flex items-center gap-1.5 text-xs font-semibold ${
                        step.done ? 'text-heritage-green line-through opacity-80' : 'text-[#4c371b]'
                      }`}
                    >
                      {step.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-heritage-green" aria-hidden="true" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 shrink-0 text-[#c99b4f]" aria-hidden="true" />
                      )}
                      <span>{step.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Bottom Area: Contextual Guidance Notice or First-Time Movement Hint */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {noticeText ? (
          <div
            role="status"
            data-testid="school-scene-notice"
            className="pointer-events-auto rounded-xl border-2 border-[#b97719] bg-[#fff8e2] px-4 py-2 text-center text-xs font-bold text-[#613408] shadow-[0_8px_20px_rgba(32,18,4,0.28)] sm:text-sm"
          >
            {noticeText}
          </div>
        ) : null}

        {showFirstTimeHint ? (
          <div
            data-testid="school-first-hint"
            className="rounded-xl border border-[#d6ba84] bg-[#fffaf0]/95 px-3.5 py-1.5 text-center text-xs font-semibold text-[#513a1c] shadow-sm"
          >
            Bấm vào vị trí trên sân hoặc dùng phím mũi tên / WASD để di chuyển
          </div>
        ) : null}
      </div>
    </div>
  );
}
