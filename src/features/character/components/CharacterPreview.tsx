import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Backpack,
  BookOpen,
  Box,
  Camera,
  Footprints,
  Gift,
  Hand,
  Info,
  RotateCcw,
  RotateCw,
  Shirt,
  Smile,
  Sparkles,
} from 'lucide-react';
import { CharacterCustomization } from '../../../components/character';
import { ROUTES } from '../../../constants/routes';
import { CharacterGender } from '../../../domain/types/enums';
import { characterLoader } from '../../../systems/character';
import { resolveCompatibleAccessories } from '../utils/characterKinematics';
import {
  ACCESSORY_CATALOG,
  FACE_EXPRESSION_CATALOG,
  OUTFIT_CATALOG,
} from '../config/characterCatalog';
import type { CharacterAnimationState, CharacterConfigModel } from '../types/character.types';
import { CharacterRenderer } from './CharacterRenderer';
import { getPhase04PlayableAnimations } from './AnimationController';
import type { CharacterFramingMode } from './StylizedCharacter25D';

interface CharacterPreviewProps {
  draft: CharacterConfigModel;
  animationState: CharacterAnimationState;
  onSelectAnimation: (state: CharacterAnimationState) => void;
  reducedMotion: boolean;
}

const ANIMATION_ICONS: Record<string, typeof Smile> = {
  IDLE: Smile,
  WALK: Footprints,
  WAVE: Hand,
  HOLD_BOOK: BookOpen,
  RECEIVE: Gift,
  CELEBRATE: Sparkles,
};

const STUDIO_CAMERA_PRESETS: ReadonlyArray<{ id: CharacterFramingMode; label: string }> = [
  { id: 'full', label: 'Toàn thân' },
  { id: 'face', label: 'Cận mặt' },
  { id: 'outfit', label: 'Trang phục' },
];

export function CharacterPreview({
  draft,
  animationState,
  onSelectAnimation,
  reducedMotion,
}: CharacterPreviewProps) {
  const [yaw, setYaw] = useState<number>(0.22);
  const [cameraFraming, setCameraFraming] = useState<CharacterFramingMode>('full');
  const [hasCanonicalGlb, setHasCanonicalGlb] = useState(false);
  const [viewMode, setViewMode] = useState<'studio25d' | 'glb3d'>('studio25d');
  const previewAnimations = getPhase04PlayableAnimations();

  useEffect(() => {
    let active = true;
    void characterLoader.probeCanonicalMaleAssets().then((result) => {
      if (!active) return;
      setHasCanonicalGlb(result.anyModelAvailable);
      if (result.anyModelAvailable && draft.gender === CharacterGender.MALE) {
        setViewMode('glb3d');
      }
    });
    return () => {
      active = false;
    };
  }, [draft.gender]);

  const isMale = draft.gender === CharacterGender.MALE;
  const showing3DGlb = isMale && viewMode === 'glb3d';

  const faceMeta =
    FACE_EXPRESSION_CATALOG.find((item) => item.id === draft.faceId) ?? FACE_EXPRESSION_CATALOG[0];
  const outfitMeta =
    OUTFIT_CATALOG.find((item) => item.id === draft.outfitId) ?? OUTFIT_CATALOG[0];

  const { active: activeAccessoryIds, suppressed } = resolveCompatibleAccessories(
    draft.accessoryIds,
    draft.outfitId,
  );
  const equippedAccessories = ACCESSORY_CATALOG.filter((acc) =>
    activeAccessoryIds.includes(acc.id),
  );

  return (
    <section
      aria-label="Phòng thử trang phục nhân vật"
      className="relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#dec89c] bg-gradient-to-b from-[#eaf3ef] via-[#f7f1df] to-[#eadbb8] p-4 shadow-[0_18px_40px_rgba(32,24,12,0.12)] sm:p-5"
    >
      {/* Subtle Studio Architectural Backdrop & Daylight Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_50%_18%,rgba(255,253,245,0.85)_0%,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 bottom-16 h-24 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(198,166,112,0.22)_0%,transparent_72%)]"
      />

      {/* Top Info Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-xl border border-[#dfd0b1] bg-[#fffcf4] px-3 py-1.5 shadow-xs">
          <span className="h-2.5 w-2.5 rounded-full bg-[#186651]" aria-hidden="true" />
          <span className="text-xs font-bold text-[#253b31]">
            {draft.gender === CharacterGender.FEMALE ? 'Nữ sinh' : 'Nam sinh'}
          </span>
          <span className="text-[#c8b388]">·</span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5d4727]">
            <Shirt className="h-3.5 w-3.5 text-[#c86a12]" aria-hidden="true" />
            {outfitMeta.label}
          </span>
          <span className="hidden text-[#c8b388] sm:inline">·</span>
          <span className="hidden text-xs font-medium text-[#6f5a39] sm:inline">
            {faceMeta.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isMale && (
            <button
              type="button"
              data-testid="toggle-character-3d-glb-btn"
              onClick={() => setViewMode((m) => (m === 'glb3d' ? 'studio25d' : 'glb3d'))}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold shadow-xs transition-colors ${
                showing3DGlb
                  ? 'border-[#186651] bg-[#186651] text-white'
                  : 'border-[#dfd0b1] bg-[#fffcf4] text-[#284E40] hover:bg-[#f2e6cc]'
              }`}
            >
              <Box className="h-3.5 w-3.5 text-[#e5a237]" aria-hidden="true" />
              <span>{showing3DGlb ? 'Chế độ Studio' : hasCanonicalGlb ? 'Xem 3D GLB' : 'Trình xem 3D'}</span>
            </button>
          )}

          <Link
            to={ROUTES.CHARACTER_TEST}
            data-testid="character-open-3d-lab-link"
            className="inline-flex items-center gap-1 rounded-xl border border-[#dfd0b1] bg-[#fffcf4] px-2.5 py-1.5 text-xs font-semibold text-[#4e381c] shadow-xs transition-colors hover:bg-[#f2e6cc]"
          >
            <span>Kiểm thử 3D</span>
          </Link>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd0b1] bg-[#fffcf4] px-3 py-1.5 text-xs font-semibold text-[#4e381c] shadow-xs">
            <Backpack className="h-3.5 w-3.5 text-[#c86a12]" aria-hidden="true" />
            <span>{equippedAccessories.length}/8 phụ kiện</span>
          </div>
        </div>
      </div>

      {/* Central Interactive Character Studio Stage */}
      <div className="relative z-10 my-2 flex flex-1 flex-col items-center justify-center">
        {showing3DGlb ? (
          <div className="h-[380px] w-full sm:h-[440px]">
            <CharacterCustomization draft={draft} animationState={animationState} />
          </div>
        ) : (
          <div className="relative flex h-[360px] w-full max-w-[460px] items-center justify-center sm:h-[420px]">
            <CharacterRenderer
              config={draft}
              animationState={animationState}
              reducedMotion={reducedMotion}
              interactiveRotate
              showPedestal={cameraFraming === 'full'}
              framing={cameraFraming}
              yaw={yaw}
              onYawChange={setYaw}
              size="fill"
              className="h-full w-full"
            />

            {/* Left Camera Framing Presets: Toàn thân / Cận mặt / Trang phục */}
            <div
              role="group"
              aria-label="Góc quan sát nhân vật"
              className="absolute bottom-2 left-1 flex items-center gap-1 rounded-xl border border-[#dfd0b1] bg-[#fffcf5]/95 p-1 shadow-xs"
            >
              <Camera className="mx-1 h-3.5 w-3.5 text-[#8a6530]" aria-hidden="true" />
              {STUDIO_CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`camera-preset-${preset.id}`}
                  aria-pressed={cameraFraming === preset.id}
                  onClick={() => setCameraFraming(preset.id)}
                  className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                    cameraFraming === preset.id
                      ? 'bg-[#284e40] text-[#fffaf0]'
                      : 'text-[#4b381e] hover:bg-[#f2e6cc]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Right 360° Turntable Quick Controls */}
            <div className="absolute right-1 bottom-2 flex items-center gap-1 rounded-xl border border-[#dfd0b1] bg-[#fffcf5]/95 p-1 shadow-xs">
              <button
                type="button"
                data-testid="rotate-left-btn"
                onClick={() => setYaw((v) => v - Math.PI / 3)}
                title="Xoay trái"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#4b381e] transition hover:bg-[#f2e6cc]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="rotate-front-btn"
                onClick={() => setYaw(0.18)}
                className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold text-[#3f2e17] transition hover:bg-[#f2e6cc]"
              >
                360°
              </button>
              <button
                type="button"
                data-testid="rotate-right-btn"
                onClick={() => setYaw((v) => v + Math.PI / 3)}
                title="Xoay phải"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#4b381e] transition hover:bg-[#f2e6cc]"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Nameplate */}
        <div className="relative z-20 mt-1 flex flex-col items-center">
          <div
            data-testid="character-preview-nameplate"
            className="rounded-xl border border-[#c8a35a] bg-[#fffaf0] px-5 py-1.5 text-center shadow-xs"
          >
            <p
              className="text-base font-bold tracking-tight text-[#2b1f10] sm:text-lg"
              style={{ fontFamily: "'Lora', Georgia, serif" }}
            >
              {draft.displayName.trim() || 'Nhà khám phá trẻ'}
            </p>
          </div>
          <p className="mt-1 text-[11px] font-medium text-[#645032]">
            {showing3DGlb
              ? 'Trình xem Three.js PBR 3D (GLB) · Kéo xoay 360° hoặc nạp tệp .glb trực tiếp'
              : 'Kéo ngang để xoay góc trước · nghiêng · sau · Chọn Toàn thân / Cận mặt / Trang phục'}
          </p>
        </div>

        {/* Compatibility Notice if an accessory auto-yielded to avoid clipping */}
        {suppressed.length > 0 && (
          <div
            role="status"
            className="mt-2 flex items-center gap-1.5 rounded-xl border border-[#e3c88b] bg-[#fff7e2] px-3 py-1.5 text-[11px] font-medium text-[#6c4c17]"
          >
            <Info className="h-3.5 w-3.5 shrink-0 text-[#b47418]" aria-hidden="true" />
            <span>{suppressed[0].reason}</span>
          </div>
        )}
      </div>

      {/* Bottom Interactive Animation Controls */}
      <div className="relative z-10 flex flex-col gap-2">
        <div
          role="group"
          aria-label="Xem thử chuyển động nhân vật"
          className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#dfd0b1] bg-[#fffcf5] p-1.5 shadow-xs"
        >
          {previewAnimations.map((anim) => {
            const Icon = ANIMATION_ICONS[anim.state] ?? Smile;
            const isActive = animationState === anim.state;
            return (
              <button
                key={anim.state}
                type="button"
                data-testid={`anim-btn-${anim.state.toLowerCase()}`}
                aria-pressed={isActive}
                onClick={() => onSelectAnimation(anim.state)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  isActive
                    ? 'bg-[#186651] text-white shadow-xs'
                    : 'text-[#4d371a] hover:bg-[#f2e4c7]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{anim.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
