import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Compass, Loader2, Lock } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { CharacterGender, PassportStatus } from '../../domain/types/enums';
import { useCharacterStore } from '../../stores/characterStore';
import { usePassportStore } from '../../stores/passportStore';
import { useSessionStore } from '../../stores/sessionStore';
import { useUIStore } from '../../stores/uiStore';
import { createDefaultCharacterDraft } from '../character/config/characterCatalog';
import { characterService } from '../character/services/character.service';
import type { CharacterConfigModel } from '../character/types/character.types';
import { passportService } from './PassportService';
import { PassportViewer } from './PassportViewer';

/**
 * Standalone Heritage Passport Page (`/student/passport`, S10).
 * Reads exclusively from the same real backend & unified PassportStore as the Library overlay.
 * Never auto-issues a passport outside the Library flow.
 */
export function PassportPage() {
  const navigate = useNavigate();
  const sessionDisplayName = useSessionStore((s) => s.displayName);
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const charState = useCharacterStore();
  const passportState = usePassportStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        await Promise.all([
          passportService.loadMyPassport(),
          charState.isInitialized
            ? Promise.resolve(null)
            : characterService.fetchMyCharacter().catch(() => null),
        ]);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu Hộ chiếu Di sản.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [charState.isInitialized]);

  const characterConfig = useMemo<CharacterConfigModel>(() => {
    const fallback = createDefaultCharacterDraft(
      charState.characterId ?? 'local',
      charState.displayName || sessionDisplayName || 'Nhà khám phá trẻ',
    );
    return {
      ...fallback,
      id: charState.characterId ?? fallback.id,
      gender: charState.gender ?? fallback.gender,
      baseCharacterId:
        (charState.appearance.baseCharacterId as CharacterConfigModel['baseCharacterId']) ||
        fallback.baseCharacterId,
      skinToneId:
        (charState.appearance.skinToneId as CharacterConfigModel['skinToneId']) ||
        fallback.skinToneId,
      hairStyleId:
        (charState.appearance.hairStyleId as CharacterConfigModel['hairStyleId']) ||
        fallback.hairStyleId,
      hairColorId:
        (charState.appearance.hairColorId as CharacterConfigModel['hairColorId']) ||
        fallback.hairColorId,
      faceId:
        (charState.appearance.faceId as CharacterConfigModel['faceId']) || fallback.faceId,
      outfitId:
        (charState.outfitId as CharacterConfigModel['outfitId']) || fallback.outfitId,
      accessoryIds: charState.accessories,
      animationProfileId:
        (charState.appearance.animationProfileId as CharacterConfigModel['animationProfileId']) ||
        fallback.animationProfileId,
      displayName: charState.displayName || sessionDisplayName || 'Nhà khám phá trẻ',
    };
  }, [
    charState.accessories,
    charState.appearance,
    charState.characterId,
    charState.displayName,
    charState.gender,
    charState.outfitId,
    sessionDisplayName,
  ]);

  if (loading) {
    return (
      <div
        data-testid="passport-page-loading"
        className="flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-3xl border border-[#d6b676] bg-[#fbf4e2] p-8 text-center"
      >
        <Loader2 className="h-8 w-8 animate-spin text-[#7a1c1c]" aria-hidden="true" />
        <p className="font-display text-sm font-bold text-[#4e2e18]">
          Đang mở Hộ chiếu Di sản của em...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-display text-base font-bold text-red-900">
          Chưa thể tải Hộ chiếu Di sản
        </p>
        <p className="mt-1.5 text-xs text-red-800">{error}</p>
        <button
          type="button"
          onClick={() => navigate(ROUTES.STUDENT_LIBRARY)}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#7a1c1c] px-4 py-2 text-xs font-bold text-[#fff4d4] cursor-pointer"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Quay lại Thư viện</span>
        </button>
      </div>
    );
  }

  if (passportState.passportStatus !== PassportStatus.ISSUED || !passportState.passportId) {
    return (
      <div
        data-testid="passport-not-issued-state"
        className="mx-auto flex max-w-xl flex-col items-center rounded-3xl border-2 border-[#d4b26f] bg-[#fbf4e2] p-7 text-center shadow-sm"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-dashed border-[#c89e4c] bg-[#f5e7c7] text-[#7a1c1c]">
          <Lock className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-[#4e2e18]">
          Em chưa nhận Hộ chiếu Di sản
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#6b4d2a]">
          Hãy đến Thư viện FPT School Huế và trò chuyện với cô Quản thủ thư viện để nhận cuốn Hộ
          chiếu Di sản đầu tiên của riêng em nhé!
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            data-testid="passport-go-library-btn"
            onClick={() => navigate(ROUTES.STUDENT_LIBRARY)}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#5c1212] bg-[#7a1c1c] px-5 py-2.5 text-xs font-extrabold text-[#fff4d4] shadow-xs transition hover:bg-[#912323] cursor-pointer"
          >
            <BookOpen className="h-4 w-4 text-[#e4bc67]" aria-hidden="true" />
            <span>Đến Thư viện nhận hộ chiếu</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(ROUTES.STUDENT_SCHOOL)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6b676] bg-white px-4 py-2.5 text-xs font-bold text-[#4e2e18] transition hover:bg-[#f6ead0] cursor-pointer"
          >
            <Compass className="h-4 w-4 text-[#186651]" aria-hidden="true" />
            <span>Về sân trường</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="passport-standalone-page" className="py-2">
      <PassportViewer
        mode="page"
        character={characterConfig}
        reducedMotion={reducedMotion}
        initialView="cover"
        onReturnBack={() => navigate(ROUTES.STUDENT_LIBRARY)}
        onGoToWorldMap={() => navigate(ROUTES.STUDENT_WORLD_MAP)}
      />
    </div>
  );
}
