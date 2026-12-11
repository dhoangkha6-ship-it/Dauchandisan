import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Backpack,
  Check,
  CheckCircle2,
  Loader2,
  Palette,
  PenLine,
  Play,
  RotateCcw,
  Shirt,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { CharacterGender } from '../../../domain/types/enums';
import { resolveCompatibleAccessories } from '../utils/characterKinematics';
import {
  ACCESSORY_CATALOG,
  BASE_CHARACTER_CATALOG,
  FACE_EXPRESSION_CATALOG,
  HAIR_COLOR_CATALOG,
  HAIR_STYLE_CATALOG,
  OUTFIT_CATALOG,
  SKIN_TONE_CATALOG,
} from '../config/characterCatalog';
import type { CharacterConfigModel } from '../types/character.types';
import { ChibiSprite2D } from '../../../components/character2d/ChibiSprite2D';

export type CharacterStudioStepId = 1 | 2 | 3 | 4 | 5 | 6;

export const CHARACTER_STUDIO_STEPS: ReadonlyArray<{
  id: CharacterStudioStepId;
  shortNum: string;
  label: string;
  hint: string;
  icon: typeof UserRound;
}> = [
  { id: 1, shortNum: '01', label: 'Nhân vật', hint: 'Chọn nam sinh hoặc nữ sinh', icon: UserRound },
  { id: 2, shortNum: '02', label: 'Ngoại hình', hint: 'Tông da, màu tóc & thần thái', icon: Palette },
  { id: 3, shortNum: '03', label: 'Trang phục', hint: '5 bộ trang phục đã duyệt', icon: Shirt },
  { id: 4, shortNum: '04', label: 'Phụ kiện', hint: 'Balo, kính, mũ & túi đeo', icon: Backpack },
  { id: 5, shortNum: '05', label: 'Biệt danh', hint: 'Tên hiển thị trên hành trình', icon: PenLine },
  { id: 6, shortNum: '06', label: 'Xác nhận', hint: 'Sẵn sàng khám phá FPT School Huế', icon: CheckCircle2 },
];

interface CustomizationPanelProps {
  activeStep: CharacterStudioStepId;
  onSelectStep: (step: CharacterStudioStepId) => void;
  draft: CharacterConfigModel;
  nameError: string | null;
  submitError: string | null;
  saving: boolean;
  isEditingExisting: boolean;
  reducedMotion: boolean;
  onChangeDraft: (updater: (prev: CharacterConfigModel) => CharacterConfigModel) => void;
  onResetStep: (step: CharacterStudioStepId) => void;
  onSubmit: () => void;
}

/**
 * V4.0 Progressive Disclosure Active-Step Inspector (Right Column of Character Studio).
 * - Shows ONLY the options for the currently selected step (zero clutter, zero dead vertical void).
 * - Live miniature CharacterRenderer portraits on Step 01 instead of generic outline icons.
 * - Step-scoped reset button + Prev/Next navigation + primary "Sẵn sàng khám phá" CTA.
 */
export function CustomizationPanel({
  activeStep,
  onSelectStep,
  draft,
  nameError,
  submitError,
  saving,
  isEditingExisting,
  reducedMotion,
  onChangeDraft,
  onResetStep,
  onSubmit,
}: CustomizationPanelProps) {
  const { active: activeAccessoryIds, suppressed } = resolveCompatibleAccessories(
    draft.accessoryIds,
    draft.outfitId,
  );
  const suppressedSet = new Set(suppressed.map((item) => item.id));
  const currentStepMeta = CHARACTER_STUDIO_STEPS[activeStep - 1];

  const outfitMeta =
    OUTFIT_CATALOG.find((item) => item.id === draft.outfitId) ?? OUTFIT_CATALOG[0];
  const skinMeta =
    SKIN_TONE_CATALOG.find((item) => item.id === draft.skinToneId) ?? SKIN_TONE_CATALOG[0];
  const hairMeta =
    HAIR_COLOR_CATALOG.find((item) => item.id === draft.hairColorId) ?? HAIR_COLOR_CATALOG[0];
  const hairStyleMeta =
    HAIR_STYLE_CATALOG.find((item) => item.id === draft.hairStyleId) ?? HAIR_STYLE_CATALOG[0];
  const faceMeta =
    FACE_EXPRESSION_CATALOG.find((item) => item.id === draft.faceId) ?? FACE_EXPRESSION_CATALOG[0];

  const selectGender = (gender: CharacterGender) => {
    const baseCharacterId =
      gender === CharacterGender.FEMALE ? 'student_girl_default' : 'student_boy_default';
    const nextDefaultHair =
      gender === CharacterGender.FEMALE ? 'hair_long_straight' : 'hair_short_neat';
    onChangeDraft((prev) => ({
      ...prev,
      gender,
      baseCharacterId,
      hairStyleId: nextDefaultHair,
    }));
  };

  const selectOutfit = (outfitId: CharacterConfigModel['outfitId']) => {
    onChangeDraft((prev) => ({
      ...prev,
      outfitId,
    }));
  };

  const toggleAccessory = (accessoryId: string) => {
    onChangeDraft((prev) => {
      const exists = prev.accessoryIds.includes(accessoryId);
      const nextIds = exists
        ? prev.accessoryIds.filter((id) => id !== accessoryId)
        : [...prev.accessoryIds, accessoryId];
      return {
        ...prev,
        accessoryIds: nextIds,
      };
    });
  };

  return (
    <section
      aria-label="Tùy chỉnh theo từng bước"
      className="flex h-full flex-col justify-between rounded-[26px] border border-[#d6c29a] bg-[#fffcf4] p-4 shadow-[0_14px_34px_rgba(22,36,30,0.1)] sm:p-5"
    >
      {/* Active Step Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[#ebe0c8] pb-3">
        <div>
          <span className="inline-block rounded-lg bg-[#e8f2ee] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#184f40]">
            BƯỚC {currentStepMeta.shortNum} / 06
          </span>
          <h2
            className="mt-1 text-lg font-bold text-[#17322b] sm:text-xl"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            {currentStepMeta.label}
          </h2>
          <p className="mt-0.5 text-xs text-[#63543a]">{currentStepMeta.hint}</p>
        </div>

        <button
          type="button"
          onClick={() => onResetStep(activeStep)}
          disabled={saving}
          title="Đặt lại lựa chọn của bước này"
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#dfd0b1] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#524024] transition hover:bg-[#f6eedb] disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Đặt lại bước</span>
        </button>
      </div>

      {/* Step Content Area */}
      <div className="my-4 flex-1 overflow-y-auto pr-0.5">
        {/* STEP 01 — CHOOSE CHARACTER (MALE / FEMALE WITH LIVE PORTRAIT PREVIEWS) */}
        {activeStep === 1 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {BASE_CHARACTER_CATALOG.map((option) => {
                const gender =
                  option.id === 'student_girl_default'
                    ? CharacterGender.FEMALE
                    : CharacterGender.MALE;
                const isSelected = draft.gender === gender;
                return (
                  <button
                    key={option.id}
                    type="button"
                    data-testid={`gender-option-${gender.toLowerCase()}`}
                    aria-pressed={isSelected}
                    onClick={() => selectGender(gender)}
                    className={`group relative flex cursor-pointer flex-col items-center overflow-hidden rounded-2xl border-2 p-3 text-center transition ${
                      isSelected
                        ? 'border-[#1d4b3c] bg-[#edf6f2] shadow-xs'
                        : 'border-[#e4d5b7] bg-white hover:border-[#c9aa73]'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-2 right-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#1d4b3c] text-white">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                    <div className="mb-2 flex h-[132px] w-[112px] items-end justify-center overflow-hidden rounded-xl bg-gradient-to-b from-[#DFF3FF] to-[#FFF6DE] pb-1">
                      <ChibiSprite2D
                        gender={gender}
                        outfitId={draft.outfitId}
                        accessoryIds={draft.accessoryIds}
                        skinToneId={draft.skinToneId}
                        hairStyleId={draft.hairStyleId}
                        hairColorId={draft.hairColorId}
                        faceId={draft.faceId}
                        sizePx={92}
                        reducedMotion={reducedMotion}
                        showGroundShadow={false}
                      />
                    </div>
                    <span className="text-sm font-extrabold text-[#17322b]">
                      {gender === CharacterGender.MALE ? 'Nam sinh' : 'Nữ sinh'}
                    </span>
                    <span className="mt-0.5 text-[11px] leading-snug text-[#64543a]">
                      {gender === CharacterGender.MALE
                        ? 'Áo polo cam FPT · Quần navy'
                        : 'Áo polo cam FPT · Váy xếp ly'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-[#e5d6b8] bg-[#f8f1e1] p-3 text-xs leading-relaxed text-[#57452a]">
              Mọi thay đổi được hiển thị trực tiếp trên sân khấu chính giữa và giữ nguyên khi em bước vào FPT School Huế, Thư viện và các trạm di sản.
            </div>
          </div>
        )}

        {/* STEP 02 — APPEARANCE (SKIN TONE, HAIR COLOR, EXPRESSION) */}
        {activeStep === 2 && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-extrabold text-[#3d2d16]">Tông da</p>
              <div className="grid grid-cols-3 gap-2">
                {SKIN_TONE_CATALOG.map((skin) => {
                  const selected = draft.skinToneId === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      data-testid={`skin-option-${skin.id}`}
                      aria-pressed={selected}
                      onClick={() =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          skinToneId: skin.id as CharacterConfigModel['skinToneId'],
                        }))
                      }
                      className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-2.5 text-center transition ${
                        selected
                          ? 'border-[#1d4b3c] bg-[#edf6f2]'
                          : 'border-[#e6d7b9] bg-white hover:border-[#c9aa73]'
                      }`}
                    >
                      <span
                        className="h-6 w-6 rounded-full border border-black/15 shadow-inner"
                        style={{ backgroundColor: skin.swatchColor }}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-bold text-[#2b2011]">{skin.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-extrabold text-[#3d2d16]">Màu tóc</p>
              <div className="grid grid-cols-3 gap-2">
                {HAIR_COLOR_CATALOG.map((hair) => {
                  const selected = draft.hairColorId === hair.id;
                  return (
                    <button
                      key={hair.id}
                      type="button"
                      data-testid={`hair-option-${hair.id}`}
                      aria-pressed={selected}
                      onClick={() =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          hairColorId: hair.id as CharacterConfigModel['hairColorId'],
                        }))
                      }
                      className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-2.5 text-center transition ${
                        selected
                          ? 'border-[#1d4b3c] bg-[#edf6f2]'
                          : 'border-[#e6d7b9] bg-white hover:border-[#c9aa73]'
                      }`}
                    >
                      <span
                        className="h-6 w-6 rounded-full border border-black/20 shadow-inner"
                        style={{ backgroundColor: hair.swatchColor }}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-bold text-[#2b2011]">{hair.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-extrabold text-[#3d2d16]">Kiểu tóc (12 kiểu)</p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {HAIR_STYLE_CATALOG.map((style) => {
                  const selected = draft.hairStyleId === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      data-testid={`hair-style-option-${style.id}`}
                      aria-pressed={selected}
                      onClick={() =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          hairStyleId: style.id as CharacterConfigModel['hairStyleId'],
                        }))
                      }
                      className={`flex cursor-pointer items-center gap-1.5 rounded-xl border-2 px-2 py-2 text-left transition ${
                        selected
                          ? 'border-[#1d4b3c] bg-[#edf6f2]'
                          : 'border-[#e6d7b9] bg-white hover:border-[#c9aa73]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: style.swatchColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-[10px] font-bold text-[#2b2011]">{style.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-extrabold text-[#3d2d16]">Thần thái khuôn mặt (8 biểu cảm)</p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {FACE_EXPRESSION_CATALOG.map((face) => {
                  const selected = draft.faceId === face.id;
                  return (
                    <button
                      key={face.id}
                      type="button"
                      data-testid={`face-option-${face.id}`}
                      aria-pressed={selected}
                      onClick={() =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          faceId: face.id as CharacterConfigModel['faceId'],
                        }))
                      }
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 px-2 py-2 text-center transition ${
                        selected
                          ? 'border-[#1d4b3c] bg-[#edf6f2]'
                          : 'border-[#e6d7b9] bg-white hover:border-[#c9aa73]'
                      }`}
                    >
                      <span
                        className="h-2.5 w-7 rounded-full"
                        style={{ backgroundColor: face.swatchColor }}
                        aria-hidden="true"
                      />
                      <span className="text-[10px] font-bold text-[#2b2011]">{face.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 03 — OUTFIT SELECTION (5 APPROVED OUTFITS, ZERO UNWANTED LOGOS) */}
        {activeStep === 3 && (
          <div className="space-y-2">
            {OUTFIT_CATALOG.map((outfit) => {
              const isSelected = draft.outfitId === outfit.id;
              return (
                <button
                  key={outfit.id}
                  type="button"
                  data-testid={`outfit-item-${outfit.id}`}
                  aria-pressed={isSelected}
                  onClick={() => selectOutfit(outfit.id as CharacterConfigModel['outfitId'])}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 px-3 py-2.5 text-left transition ${
                    isSelected
                      ? 'border-[#1d4b3c] bg-[#edf6f2] shadow-xs'
                      : 'border-[#e5d6b8] bg-white hover:border-[#c9aa73]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black/10"
                      style={{
                        backgroundColor: outfit.swatchColor,
                        color:
                          outfit.id === 'outfit_white_shirt' ||
                          outfit.id === 'outfit_ao_dai_white' ||
                          outfit.id === 'outfit_explorer'
                            ? '#33281b'
                            : '#ffffff',
                      }}
                    >
                      <Shirt className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#1c2e27]">{outfit.label}</p>
                      <p className="line-clamp-1 text-[11px] text-[#66553a]">{outfit.description}</p>
                    </div>
                  </div>

                  {isSelected ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1d4b3c] px-2 py-1 text-[10px] font-bold text-[#fff8e8]">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      Đang mặc
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-lg border border-[#dfd0b1] bg-[#faf4e6] px-2 py-1 text-[10px] font-bold text-[#5a4526]">
                      Thử đồ
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* STEP 04 — SOCKET-LOCKED ACCESSORIES */}
        {activeStep === 4 && (
          <div className="grid grid-cols-2 gap-2">
            {ACCESSORY_CATALOG.map((acc) => {
              const active = draft.accessoryIds.includes(acc.id);
              const isSuppressed = suppressedSet.has(acc.id);
              return (
                <button
                  key={acc.id}
                  type="button"
                  data-testid={`accessory-toggle-${acc.id}`}
                  aria-pressed={active}
                  onClick={() => toggleAccessory(acc.id)}
                  className={`flex cursor-pointer items-start gap-2 rounded-xl border-2 p-2.5 text-left transition ${
                    active
                      ? isSuppressed
                        ? 'border-[#d49a3a] bg-[#fff8e6]'
                        : 'border-[#1d4b3c] bg-[#edf6f2]'
                      : 'border-[#e6d7b9] bg-white hover:border-[#c9aa73]'
                  }`}
                >
                  <span
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: acc.swatchColor }}
                  >
                    {active ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Backpack className="h-3.5 w-3.5 opacity-90" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[#1c2e27]">{acc.label}</p>
                    <p className="line-clamp-2 text-[10px] leading-snug text-[#68573c]">
                      {isSuppressed ? 'Tạm ẩn để tránh lệch phom' : acc.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* STEP 05 — NICKNAME (DISPLAY NAME ONLY, ZERO SENSITIVE ACCOUNT INFO) */}
        {activeStep === 5 && (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="character-display-name"
                className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-[#3d2b14]"
              >
                <span>Biệt danh nhà khám phá</span>
                <span className="font-mono text-[11px] font-medium text-[#8a7554]">
                  {draft.displayName.trim().length}/28
                </span>
              </label>
              <input
                id="character-display-name"
                data-testid="character-name-input"
                type="text"
                maxLength={28}
                value={draft.displayName}
                onChange={(e) =>
                  onChangeDraft((prev) => ({ ...prev, displayName: e.target.value }))
                }
                placeholder="Ví dụ: Minh Khang, Thảo Vy..."
                aria-invalid={Boolean(nameError)}
                className={`w-full rounded-xl border-2 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1d2e27] outline-none transition ${
                  nameError
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#dfd0b1] focus:border-[#1d4b3c]'
                }`}
              />
              {nameError && (
                <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{nameError}</span>
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#e5d6b8] bg-[#f8f1e1] p-3 text-xs leading-relaxed text-[#57452a]">
              Biệt danh sẽ xuất hiện trên thẻ tên nhân vật, Hộ chiếu Di sản và Trang Sử ký Điện tử — hệ thống không hiển thị email hay thông tin tài khoản nhạy cảm.
            </div>
          </div>
        )}

        {/* STEP 06 — CONFIRMATION SUMMARY & LAUNCH */}
        {activeStep === 6 && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[#dcd0b6] bg-[#faf4e4] p-4 text-xs space-y-2">
              <div className="flex items-center gap-1.5 font-extrabold text-[#184f40]">
                <Sparkles className="h-4 w-4 text-[#d69122]" aria-hidden="true" />
                <span>Hồ sơ nhân vật đã sẵn sàng</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[#2f423a]">
                <div>
                  <span className="block text-[10px] font-bold text-[#7c6a4a] uppercase">Biệt danh</span>
                  <strong className="text-sm text-[#17322b]">{draft.displayName.trim() || 'Chưa đặt'}</strong>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-[#7c6a4a] uppercase">Nhân vật</span>
                  <strong>{draft.gender === CharacterGender.FEMALE ? 'Nữ sinh' : 'Nam sinh'}</strong>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-[#7c6a4a] uppercase">Ngoại hình</span>
                  <strong>{skinMeta.label} · {hairStyleMeta.label} · {hairMeta.label}</strong>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-[#7c6a4a] uppercase">Thần thái</span>
                  <strong>{faceMeta.label}</strong>
                </div>
                <div className="col-span-2">
                  <span className="block text-[10px] font-bold text-[#7c6a4a] uppercase">Trang phục & Phụ kiện</span>
                  <strong>
                    {outfitMeta.label} ({activeAccessoryIds.length} phụ kiện đồng hành)
                  </strong>
                </div>
              </div>
            </div>

            {nameError && (
              <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                <span>{nameError}</span>
                <button
                  type="button"
                  onClick={() => onSelectStep(5)}
                  className="shrink-0 cursor-pointer underline"
                >
                  Sửa ở Bước 05
                </button>
              </div>
            )}

            <p className="text-xs leading-relaxed text-[#556860]">
              Nhấn <strong>“Sẵn sàng khám phá”</strong> để lưu nhân vật vào hồ sơ và bước vào khuôn viên <strong>FPT School Huế</strong> gặp giáo viên hướng dẫn.
            </p>
          </div>
        )}
      </div>

      {/* Bottom Step Navigation + Primary Confirm Action */}
      <div className="space-y-2.5 border-t border-[#ebe0c8] pt-3">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {activeStep > 1 && (
            <button
              type="button"
              onClick={() => onSelectStep((activeStep - 1) as CharacterStudioStepId)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#d6c29a] bg-white px-3.5 py-2.5 text-xs font-bold text-[#3f311c] transition hover:bg-[#f4ebd8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bước trước</span>
            </button>
          )}

          {activeStep < 6 ? (
            <button
              type="button"
              data-testid="studio-next-step-btn"
              onClick={() => onSelectStep((activeStep + 1) as CharacterStudioStepId)}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1d4b3c] px-4 py-2.5 text-xs font-extrabold text-[#fff8e8] transition hover:bg-[#245c4a]"
            >
              <span>Tiếp theo: {CHARACTER_STUDIO_STEPS[activeStep].label}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#f2cb72]" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="character-save-cta"
              disabled={saving || Boolean(nameError)}
              onClick={onSubmit}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#d89427] to-[#b56f12] px-5 py-3 text-sm font-extrabold tracking-wide text-[#fffcf4] shadow-[0_8px_20px_rgba(148,88,12,0.28)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Đang lưu nhân vật...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Sẵn sàng khám phá</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Fast-save option when editing existing character or when valid on earlier steps */}
        {activeStep < 6 && (isEditingExisting || !nameError) && (
          <button
            type="button"
            data-testid="character-save-cta"
            disabled={saving || Boolean(nameError)}
            onClick={onSubmit}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#d69a34]/70 bg-[#fff7e2] px-4 py-2 text-xs font-extrabold text-[#70440b] transition hover:bg-[#f9e9c2] disabled:opacity-50"
          >
            <span>{saving ? 'Đang lưu...' : 'Lưu & Sẵn sàng khám phá ngay'}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
