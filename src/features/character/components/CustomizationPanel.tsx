import { useState } from 'react';
import {
  AlertCircle,
  Backpack,
  Check,
  Loader2,
  Palette,
  Play,
  RotateCcw,
  Shirt,
  UserRound,
} from 'lucide-react';
import { CharacterGender } from '../../../domain/types/enums';
import { resolveCompatibleAccessories } from '../utils/characterKinematics';
import {
  ACCESSORY_CATALOG,
  BASE_CHARACTER_CATALOG,
  FACE_EXPRESSION_CATALOG,
  HAIR_COLOR_CATALOG,
  OUTFIT_CATALOG,
  SKIN_TONE_CATALOG,
} from '../config/characterCatalog';
import type { CharacterConfigModel } from '../types/character.types';

type CustomizerTab = 'character' | 'appearance' | 'outfit' | 'accessories';

interface CustomizationPanelProps {
  draft: CharacterConfigModel;
  nameError: string | null;
  submitError: string | null;
  saving: boolean;
  isEditingExisting: boolean;
  onChangeDraft: (updater: (prev: CharacterConfigModel) => CharacterConfigModel) => void;
  onReset: () => void;
  onSubmit: () => void;
}

const TABS: ReadonlyArray<{ id: CustomizerTab; label: string; icon: typeof UserRound }> = [
  { id: 'character', label: 'Nhân vật', icon: UserRound },
  { id: 'appearance', label: 'Ngoại hình', icon: Palette },
  { id: 'outfit', label: 'Trang phục', icon: Shirt },
  { id: 'accessories', label: 'Phụ kiện', icon: Backpack },
];

export function CustomizationPanel({
  draft,
  nameError,
  submitError,
  saving,
  isEditingExisting,
  onChangeDraft,
  onReset,
  onSubmit,
}: CustomizationPanelProps) {
  const [activeTab, setActiveTab] = useState<CustomizerTab>('character');

  const { suppressed } = resolveCompatibleAccessories(draft.accessoryIds, draft.outfitId);
  const suppressedSet = new Set(suppressed.map((item) => item.id));

  const selectGender = (gender: CharacterGender) => {
    const baseCharacterId =
      gender === CharacterGender.FEMALE ? 'student_girl_default' : 'student_boy_default';
    onChangeDraft((prev) => ({
      ...prev,
      gender,
      baseCharacterId,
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
      aria-label="Bảng tùy chỉnh nhân vật"
      className="flex h-full flex-col justify-between rounded-[26px] border border-[#dec89c] bg-[#fffaf0] p-4 shadow-[0_18px_40px_rgba(45,32,12,0.1)] sm:p-5"
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Header & Nickname Input */}
        <div className="mb-3.5 border-b border-[#ece0c5] pb-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2
                className="text-lg font-bold text-[#1e3d2f] sm:text-xl"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                Tạo nhân vật của bạn
              </h2>
              <p className="mt-0.5 text-xs text-[#69593e]">
                Lựa chọn ngoại hình, 5 bộ trang phục học đường – truyền thống và phụ kiện đồng bộ xuyên suốt hành trình.
              </p>
            </div>
            <button
              type="button"
              onClick={onReset}
              disabled={saving}
              title="Đặt lại lựa chọn mặc định"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#dfd0b1] bg-white px-2.5 py-1.5 text-xs font-bold text-[#5a4526] transition hover:bg-[#f6eedb] disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đặt lại</span>
            </button>
          </div>

          <div className="mt-3">
            <label
              htmlFor="character-display-name"
              className="mb-1 flex items-center justify-between text-xs font-bold text-[#3d2b14]"
            >
              <span>Tên nhân vật hiển thị</span>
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
              className={`w-full rounded-xl border-2 bg-white px-3.5 py-2 text-sm font-semibold text-[#241a0d] outline-none transition ${
                nameError
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-[#dfd0b1] focus:border-[#186651]'
              }`}
            />
            {nameError && (
              <p role="alert" className="mt-1 flex items-center gap-1 text-xs font-medium text-red-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{nameError}</span>
              </p>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="Danh mục tùy chỉnh nhân vật"
          className="mb-3.5 grid grid-cols-4 gap-1.5 rounded-xl border border-[#e7d8b9] bg-[#f4ead4] p-1"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-testid={`customizer-tab-${tab.id}`}
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#186651] text-white shadow-xs'
                    : 'text-[#544023] hover:bg-[#ebe0c5]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Panel */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          {activeTab === 'character' && (
            <div className="space-y-3">
              <p className="text-xs font-bold text-[#4a371b]">Chọn nhân vật đại diện (Nam / Nữ)</p>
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
                      className={`group relative flex flex-col items-center rounded-2xl border-2 p-4 text-center transition cursor-pointer ${
                        isSelected
                          ? 'border-[#186651] bg-[#eef6f2] shadow-xs'
                          : 'border-[#e4d5b7] bg-white hover:border-[#c9aa73]'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#186651] text-white">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                      <div
                        className={`mb-2.5 flex h-14 w-14 items-center justify-center rounded-2xl border ${
                          gender === CharacterGender.MALE
                            ? 'border-[#b9d9cd] bg-[#e4f3ec] text-[#175745]'
                            : 'border-[#e8cbb4] bg-[#fdf1e6] text-[#9b4c1d]'
                        }`}
                      >
                        <UserRound className="h-7 w-7" aria-hidden="true" />
                      </div>
                      <span className="text-sm font-extrabold text-[#1f3b2e]">
                        {gender === CharacterGender.MALE ? 'Nam sinh' : 'Nữ sinh'}
                      </span>
                      <span className="mt-1 text-[11px] font-medium text-[#6e5c3e]">
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="rounded-xl border border-[#e7d9bc] bg-[#f8f1e1] px-3 py-2.5 text-[11px] leading-relaxed text-[#5c4829]">
                Nhân vật sử dụng hệ thống khớp xương 2.5D đồng nhất trên mọi phân cảnh trường học,
                thư viện và hộ chiếu di sản. Bạn có thể chuyển sang thẻ <strong>Trang phục</strong>{' '}
                để thử cả 5 bộ đồ ngay lập tức.
              </p>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-4">
              {/* Skin Tone */}
              <div>
                <p className="mb-2 text-xs font-bold text-[#4a371b]">Tông da</p>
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
                        className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-2.5 text-center transition cursor-pointer ${
                          selected
                            ? 'border-[#186651] bg-[#eef6f2]'
                            : 'border-[#e6d7b9] bg-white hover:border-[#c9aa73]'
                        }`}
                      >
                        <span
                          className="h-6 w-6 rounded-full border-2 border-[#7e5a31]/30 shadow-inner"
                          style={{ backgroundColor: skin.swatchColor }}
                          aria-hidden="true"
                        />
                        <span className="text-[11px] font-bold text-[#2b2011]">{skin.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hair Color */}
              <div>
                <p className="mb-2 text-xs font-bold text-[#4a371b]">Màu tóc</p>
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
                        className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-2.5 text-center transition cursor-pointer ${
                          selected
                            ? 'border-[#186651] bg-[#eef6f2]'
                            : 'border-[#e6d7b9] bg-white hover:border-[#c9aa73]'
                        }`}
                      >
                        <span
                          className="h-6 w-6 rounded-full border-2 border-[#2a190d]/25 shadow-inner"
                          style={{ backgroundColor: hair.swatchColor }}
                          aria-hidden="true"
                        />
                        <span className="text-[11px] font-bold text-[#2b2011]">{hair.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Expression */}
              <div>
                <p className="mb-2 text-xs font-bold text-[#4a371b]">Thần thái nhân vật</p>
                <div className="grid grid-cols-3 gap-2">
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
                        className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-2.5 text-center transition cursor-pointer ${
                          selected
                            ? 'border-[#186651] bg-[#eef6f2]'
                            : 'border-[#e6d7b9] bg-white hover:border-[#c9aa73]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-8 rounded-full"
                          style={{ backgroundColor: face.swatchColor }}
                          aria-hidden="true"
                        />
                        <span className="text-[11px] font-bold text-[#2b2011]">{face.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'outfit' && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#4a371b]">
                Chọn trang phục tích hợp khớp xương (5 bộ sẵn sàng)
              </p>
              {OUTFIT_CATALOG.map((outfit) => {
                const isSelected = draft.outfitId === outfit.id;
                return (
                  <button
                    key={outfit.id}
                    type="button"
                    data-testid={`outfit-item-${outfit.id}`}
                    aria-pressed={isSelected}
                    onClick={() => selectOutfit(outfit.id as CharacterConfigModel['outfitId'])}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-2.5 text-left transition cursor-pointer ${
                      isSelected
                        ? 'border-[#186651] bg-[#eef6f2] shadow-xs'
                        : 'border-[#e5d6b8] bg-white hover:border-[#c9aa73]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/10 shadow-xs"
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
                        <p className="truncate text-xs font-extrabold text-[#231b0e]">
                          {outfit.label}
                        </p>
                        <p className="text-[11px] text-[#6d5b3e]">{outfit.description}</p>
                      </div>
                    </div>

                    {isSelected ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#186651] px-2.5 py-1 text-[11px] font-bold text-white">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>Đang mặc</span>
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-lg border border-[#dfd0b1] bg-[#faf4e6] px-2.5 py-1 text-[11px] font-bold text-[#5a4526]">
                        Thử đồ
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'accessories' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#4a371b]">Phụ kiện gắn khớp xương (8 món)</p>
                <span className="text-[11px] font-semibold text-[#7d6643]">
                  Tự kiểm tra xung đột
                </span>
              </div>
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
                      className={`flex items-start gap-2 rounded-xl border-2 p-2.5 text-left transition cursor-pointer ${
                        active
                          ? isSuppressed
                            ? 'border-[#d49a3a] bg-[#fff8e6]'
                            : 'border-[#186651] bg-[#eef6f2] shadow-xs'
                          : 'border-[#e6d7b9] bg-white hover:border-[#c9aa73]'
                      }`}
                    >
                      <span
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: acc.swatchColor }}
                      >
                        {active ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Backpack className="h-3.5 w-3.5 opacity-90" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[#231b0e]">
                          {acc.label}
                        </p>
                        <p className="line-clamp-2 text-[10px] leading-snug text-[#6e5c3e]">
                          {isSuppressed ? 'Tạm ẩn để tránh xuyên phụ kiện khác' : acc.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Submit Error + Primary Game CTA */}
      <div className="mt-4 border-t border-[#ece0c5] pt-3.5">
        {submitError && (
          <div
            role="alert"
            className="mb-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <button
          type="button"
          data-testid="character-save-cta"
          disabled={saving || Boolean(nameError)}
          onClick={onSubmit}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d9841e] via-[#eb9d2a] to-[#d9841e] px-5 py-3 text-sm font-extrabold tracking-wide text-[#3b1c04] shadow-[0_8px_18px_rgba(181,103,18,0.28)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Đang lưu hồ sơ nhân vật...</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>{isEditingExisting ? 'Lưu thay đổi & tiếp tục' : 'Bắt đầu khám phá'}</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
