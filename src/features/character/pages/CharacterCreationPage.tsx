import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, LogOut } from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { BrandIdentity } from '../../../components/brand/BrandIdentity';
import { useAuth } from '../../auth';
import { useUIStore } from '../../../stores/uiStore';
import { useCharacterStore } from '../../../stores/characterStore';
import { useSessionStore } from '../../../stores/sessionStore';
import {
  createDefaultCharacterDraft,
  validateCharacterDisplayNameClient,
} from '../config/characterCatalog';
import { characterService } from '../services/character.service';
import type { CharacterAnimationState, CharacterConfigModel } from '../types/character.types';
import { CharacterPreview } from '../components/CharacterPreview';
import {
  CHARACTER_STUDIO_STEPS,
  CustomizationPanel,
  type CharacterStudioStepId,
} from '../components/CustomizationPanel';

/**
 * SC-03 — V4.0 Professional Character Customization Studio ("TẠO NHÂN VẬT").
 * - 3-column game studio architecture:
 *   Left (2 cols): 6-step Progressive Disclosure navigation rail.
 *   Center (6 cols): Unobstructed full-body Character Preview stage + bottom camera/animation deck.
 *   Right (4 cols): Focused inspector for the active step + "Sẵn sàng khám phá" save CTA.
 * - Preserves exact story flow: saving persists to `/api/character/me` and navigates strictly to FPT School Huế.
 */
export function CharacterCreationPage() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const userId = useSessionStore((s) => s.userId);
  const accountDisplayName = useSessionStore((s) => s.displayName);
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const existingStoreChar = useCharacterStore();

  const [draft, setDraft] = useState<CharacterConfigModel>(() => {
    if (existingStoreChar.isInitialized && existingStoreChar.gender) {
      return {
        id: existingStoreChar.characterId,
        userId,
        displayName: existingStoreChar.displayName || accountDisplayName || '',
        baseCharacterId:
          existingStoreChar.gender === 'FEMALE' ? 'student_girl_default' : 'student_boy_default',
        gender: existingStoreChar.gender,
        skinToneId:
          (existingStoreChar.appearance.skinToneId as CharacterConfigModel['skinToneId']) ||
          'skin_natural',
        hairStyleId:
          (existingStoreChar.appearance.hairStyleId as CharacterConfigModel['hairStyleId']) ||
          'hair_default',
        hairColorId:
          (existingStoreChar.appearance.hairColorId as CharacterConfigModel['hairColorId']) ||
          'hair_dark_espresso',
        faceId:
          (existingStoreChar.appearance.faceId as CharacterConfigModel['faceId']) ||
          'face_cheerful',
        outfitId:
          (existingStoreChar.outfitId as CharacterConfigModel['outfitId']) || 'uniform_default',
        accessoryIds: [...existingStoreChar.accessories],
        animationProfileId: 'student_idle_v1',
        createdAt: existingStoreChar.createdAt,
        updatedAt: existingStoreChar.updatedAt,
        version: existingStoreChar.version,
      };
    }
    return createDefaultCharacterDraft(userId, accountDisplayName ?? '');
  });

  const [activeStep, setActiveStep] = useState<CharacterStudioStepId>(1);
  const [isEditingExisting, setIsEditingExisting] = useState<boolean>(
    Boolean(existingStoreChar.isInitialized),
  );
  const [hydrating, setHydrating] = useState<boolean>(true);
  const [animationState, setAnimationState] = useState<CharacterAnimationState>('IDLE');
  const [saving, setSaving] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const saved = await characterService.fetchMyCharacter();
        if (!active) return;
        if (saved) {
          setDraft(saved);
          setIsEditingExisting(true);
        }
      } catch {
        // Keep current client draft if server fetch temporarily fails
      } finally {
        if (active) setHydrating(false);
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const nameError = useMemo(
    () => validateCharacterDisplayNameClient(draft.displayName),
    [draft.displayName],
  );

  const handleResetStep = (step: CharacterStudioStepId) => {
    setSubmitError(null);
    const defaults = createDefaultCharacterDraft(userId, accountDisplayName ?? '');
    setDraft((prev) => {
      switch (step) {
        case 1:
          return { ...prev, gender: defaults.gender, baseCharacterId: defaults.baseCharacterId };
        case 2:
          return {
            ...prev,
            skinToneId: defaults.skinToneId,
            hairStyleId: defaults.hairStyleId,
            hairColorId: defaults.hairColorId,
            faceId: defaults.faceId,
          };
        case 3:
          return { ...prev, outfitId: defaults.outfitId };
        case 4:
          return { ...prev, accessoryIds: [...defaults.accessoryIds] };
        case 5:
          return { ...prev, displayName: defaults.displayName };
        case 6:
        default:
          return defaults;
      }
    });
  };

  const handleSave = async () => {
    const validationErr = validateCharacterDisplayNameClient(draft.displayName);
    if (validationErr) {
      setSubmitError(validationErr);
      setActiveStep(5);
      return;
    }

    setSaving(true);
    setSubmitError(null);
    try {
      const response = await characterService.saveMyCharacter({
        ...draft,
        displayName: draft.displayName.trim().replace(/\s+/g, ' '),
      });

      if (!response.ok || !response.character) {
        setSubmitError(response.message || 'Không thể lưu hồ sơ nhân vật. Vui lòng thử lại.');
        return;
      }

      setAnimationState('CELEBRATE');
      // Navigate strictly ONLY after backend persistence succeeds (preserves story flow -> FPT School Huế)
      navigate(response.nextRoute || ROUTES.STUDENT_SCHOOL, { replace: true });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Không thể kết nối máy chủ để lưu nhân vật. Lựa chọn của bạn vẫn được giữ nguyên.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      data-testid="character-creation-page"
      className="flex min-h-dvh flex-col bg-[#f1e7d2] text-[#1c2c26]"
    >
      {/* Clean Studio Top Bar */}
      <header className="border-b border-[#dfd0b1] bg-[#faf4e4] px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1380px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link to={ROUTES.HOME} className="shrink-0 transition hover:opacity-90">
              <BrandIdentity variant="compact" />
            </Link>
            <div className="hidden border-l border-[#d8c7a4] pl-3 md:block">
              <h1
                className="text-sm font-black tracking-wide text-[#17322b] uppercase"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                TẠO NHÂN VẬT
              </h1>
              <p className="text-[11px] text-[#5e5038]">
                Mỗi hành trình đều bắt đầu từ một dấu chân riêng.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={ROUTES.HOME}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6c29a] bg-white px-3 py-1.5 text-xs font-bold text-[#3f311c] transition hover:bg-[#f4ebd8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Trang chủ</span>
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e3c3be] bg-[#fff5f4] px-3 py-1.5 text-xs font-bold text-[#9e2f23] transition hover:bg-[#fce6e4]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Title Strip */}
      <div className="border-b border-[#e2d4b8] bg-[#faf4e4] px-4 py-2 text-center md:hidden">
        <h1
          className="text-base font-black text-[#17322b]"
          style={{ fontFamily: "'Lora', Georgia, serif" }}
        >
          TẠO NHÂN VẬT
        </h1>
        <p className="text-[11px] text-[#5e5038]">Mỗi hành trình đều bắt đầu từ một dấu chân riêng.</p>
      </div>

      {/* Main 3-Column Full-Viewport Game Studio Workspace (V28.3.1) */}
      <main className="flex w-full max-w-none flex-1 items-stretch px-3 py-3 sm:px-5 sm:py-4">
        {hydrating ? (
          <div className="flex flex-1 items-center justify-center rounded-[26px] border border-[#d6c29a] bg-[#fffcf4] p-8 text-sm font-bold text-[#4e4028]">
            Đang chuẩn bị phòng thiết lập nhân vật...
          </div>
        ) : (
          <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
            {/* LEFT COLUMN (2 cols on Desktop, horizontal scrollable step bar on Mobile): 6-Step Rail */}
            <nav
              aria-label="Các bước thiết lập nhân vật"
              className="flex flex-row gap-1.5 overflow-x-auto pb-1 lg:col-span-2 lg:flex-col lg:overflow-visible lg:pb-0"
            >
              {CHARACTER_STUDIO_STEPS.map((step) => {
                const Icon = step.icon;
                const isCurrent = activeStep === step.id;
                const isCompleted = activeStep > step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    data-testid={`studio-step-${step.id}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => setActiveStep(step.id)}
                    className={`flex shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition lg:w-full ${
                      isCurrent
                        ? 'border-[#1d4b3c] bg-[#1d4b3c] text-[#fff8e8] shadow-sm'
                        : isCompleted
                          ? 'border-[#b9d4c7] bg-[#edf6f2] text-[#174637] hover:border-[#1d4b3c]/50'
                          : 'border-[#dfd0b1] bg-[#fffcf4] text-[#4a3c26] hover:border-[#c6a76c]'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                        isCurrent
                          ? 'bg-[#e6a938] text-[#172c24]'
                          : isCompleted
                            ? 'bg-[#1d4b3c] text-white'
                            : 'bg-[#f2e7cf] text-[#66502d]'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block font-mono text-[10px] font-bold ${
                          isCurrent ? 'text-[#f2cf7e]' : 'text-[#7c6a4a]'
                        }`}
                      >
                        Bước {step.shortNum}
                      </span>
                      <span className="block truncate text-xs font-extrabold">{step.label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* CENTER COLUMN (6 cols ~50%+ on Desktop): Unobstructed Full-Body Character Master Stage */}
            <div className="flex flex-col lg:col-span-6">
              <CharacterPreview
                draft={draft}
                animationState={animationState}
                onSelectAnimation={setAnimationState}
                reducedMotion={reducedMotion}
              />
            </div>

            {/* RIGHT COLUMN (4 cols on Desktop): Active Step Options & Confirm CTA */}
            <div className="flex flex-col lg:col-span-4">
              <CustomizationPanel
                activeStep={activeStep}
                onSelectStep={setActiveStep}
                draft={draft}
                nameError={nameError}
                submitError={submitError}
                saving={saving}
                isEditingExisting={isEditingExisting}
                reducedMotion={reducedMotion}
                onChangeDraft={(updater) => {
                  setSubmitError(null);
                  setDraft((prev) => {
                    const next = updater(prev);
                    if (next.gender !== prev.gender && !reducedMotion) {
                      setAnimationState('WAVE');
                      window.setTimeout(() => {
                        setAnimationState((curr) => (curr === 'WAVE' ? 'IDLE' : curr));
                      }, 2000);
                    }
                    return next;
                  });
                }}
                onResetStep={handleResetStep}
                onSubmit={() => void handleSave()}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
