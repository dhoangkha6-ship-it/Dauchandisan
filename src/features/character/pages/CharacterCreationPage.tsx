import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut } from 'lucide-react';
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
import { CustomizationPanel } from '../components/CustomizationPanel';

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
        hairStyleId: 'hair_default',
        hairColorId:
          (existingStoreChar.appearance.hairColorId as CharacterConfigModel['hairColorId']) ||
          'hair_chestnut',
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

  const handleReset = () => {
    setSubmitError(null);
    setAnimationState('IDLE');
    setDraft(createDefaultCharacterDraft(userId, accountDisplayName ?? ''));
  };

  const handleSave = async () => {
    const validationErr = validateCharacterDisplayNameClient(draft.displayName);
    if (validationErr) {
      setSubmitError(validationErr);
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
      // Navigate strictly ONLY after backend persistence succeeds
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
      className="flex min-h-dvh flex-col bg-gradient-to-br from-[#f6eedb] via-[#fbf6ea] to-[#efe2c4] text-[#231b0e]"
    >
      {/* Compact Game Studio Header */}
      <header className="border-b border-[#e2d2b1] bg-[#fffaf0] px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={ROUTES.HOME}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd0b1] bg-white px-3 py-1.5 text-xs font-bold text-[#3f2c14] transition hover:bg-[#f6eedb]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Trang chủ</span>
            </Link>

            <BrandIdentity variant="compact" subtitle="Khởi tạo nhân vật & Phòng thử trang phục" />
          </div>

          <div className="flex items-center gap-2.5">
            {accountDisplayName && (
              <span className="hidden rounded-xl border border-[#e3d4b5] bg-[#faf3e2] px-3 py-1 text-xs font-bold text-[#473316] md:inline-block">
                Học sinh: {accountDisplayName}
              </span>
            )}
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e3c3be] bg-[#fff5f4] px-3 py-1.5 text-xs font-bold text-[#9e2f23] transition hover:bg-[#fce6e4] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main 16:9 Studio Canvas — Two Balanced Columns */}
      <main className="mx-auto flex w-full max-w-[1360px] flex-1 items-stretch px-4 py-4 sm:px-6 sm:py-5">
        {hydrating ? (
          <div className="flex flex-1 items-center justify-center rounded-[28px] border-2 border-[#dfc999] bg-[#fffaf0]/80 p-8 text-sm font-bold text-[#5a4526]">
            Đang tải phòng khởi tạo nhân vật...
          </div>
        ) : (
          <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
            {/* Left Stage: Character Preview (7 cols on desktop) */}
            <div className="flex flex-col lg:col-span-7">
              <CharacterPreview
                draft={draft}
                animationState={animationState}
                onSelectAnimation={setAnimationState}
                reducedMotion={reducedMotion}
              />
            </div>

            {/* Right Panel: Customization Controls (5 cols on desktop) */}
            <div className="flex flex-col lg:col-span-5">
              <CustomizationPanel
                draft={draft}
                nameError={nameError}
                submitError={submitError}
                saving={saving}
                isEditingExisting={isEditingExisting}
                onChangeDraft={(updater) => {
                  setSubmitError(null);
                  setDraft((prev) => {
                    const next = updater(prev);
                    if (next.gender !== prev.gender && !reducedMotion) {
                      setAnimationState('WAVE');
                      window.setTimeout(() => {
                        setAnimationState((curr) => (curr === 'WAVE' ? 'IDLE' : curr));
                      }, 2100);
                    }
                    return next;
                  });
                }}
                onReset={handleReset}
                onSubmit={() => void handleSave()}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
