import { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Box,
  Camera,
  Compass,
  Eye,
  Footprints,
  Hand,
  Info,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Shirt,
  Smile,
  Sparkles,
} from 'lucide-react';
import { CharacterCustomization } from '../../../components/character';
import { resolveChibiCharacterId } from '../../../config/chibiCharacter3dConfig';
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
import type { CharacterFramingMode } from './StylizedCharacter25D';

interface CharacterPreviewProps {
  draft: CharacterConfigModel;
  animationState: CharacterAnimationState;
  onSelectAnimation: (state: CharacterAnimationState) => void;
  reducedMotion: boolean;
}

type StudioActionId = 'IDLE' | 'WAVE' | 'WALK' | 'TURN' | 'SMILE' | 'BLINK';

const STUDIO_CAMERA_PRESETS: ReadonlyArray<{ id: CharacterFramingMode; label: string }> = [
  { id: 'full', label: 'Toàn thân' },
  { id: 'face', label: 'Cận mặt' },
  { id: 'outfit', label: 'Trang phục' },
];

const STUDIO_ANIMATION_ACTIONS: ReadonlyArray<{
  id: StudioActionId;
  label: string;
  icon: typeof Smile;
}> = [
  { id: 'IDLE', label: 'Đứng tự nhiên', icon: Sparkles },
  { id: 'WAVE', label: 'Vẫy tay', icon: Hand },
  { id: 'WALK', label: 'Đi bộ', icon: Footprints },
  { id: 'TURN', label: 'Quay người', icon: RefreshCw },
  { id: 'SMILE', label: 'Mỉm cười', icon: Smile },
  { id: 'BLINK', label: 'Chớp mắt', icon: Eye },
];

/**
 * V4.0 Character Master Preview Stage.
 * - Dedicated expedition-prep studio room with timber plinth, soft studio lighting, and zero overlapping controls.
 * - Unobstructed head-to-toe framing + dedicated bottom deck for camera framing, 360° turntable & 6 playable animations.
 * - Each triggered animation cleanly returns to IDLE after completing.
 */
export function CharacterPreview({
  draft,
  animationState,
  onSelectAnimation,
  reducedMotion,
}: CharacterPreviewProps) {
  const [yaw, setYaw] = useState<number>(0.16);
  const [cameraFraming, setCameraFraming] = useState<CharacterFramingMode>('full');
  const [hasCanonicalGlb, setHasCanonicalGlb] = useState(false);
  const [viewMode, setViewMode] = useState<'studio25d' | 'glb3d'>('studio25d');
  const [activeAction, setActiveAction] = useState<StudioActionId>('IDLE');
  const [smileOverride, setSmileOverride] = useState(false);
  const [forceBlink, setForceBlink] = useState(false);

  const actionTimerRef = useRef<number | null>(null);
  const turnRafRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const chibiId = resolveChibiCharacterId(draft.gender);
    void characterLoader.probeChibiCharacterAssets(chibiId).then((result) => {
      if (!active) return;
      setHasCanonicalGlb(result.anyModelAvailable);
      if (result.anyModelAvailable) {
        setViewMode('glb3d');
      }
    });
    return () => {
      active = false;
    };
  }, [draft.gender]);

  useEffect(() => {
    return () => {
      if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
      if (turnRafRef.current) window.cancelAnimationFrame(turnRafRef.current);
    };
  }, []);

  const clearPendingMotion = () => {
    if (actionTimerRef.current) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
    if (turnRafRef.current) {
      window.cancelAnimationFrame(turnRafRef.current);
      turnRafRef.current = null;
    }
    setSmileOverride(false);
    setForceBlink(false);
  };

  const handleResetCamera = () => {
    clearPendingMotion();
    setCameraFraming('full');
    setYaw(0.16);
    setActiveAction('IDLE');
    onSelectAnimation('IDLE');
  };

  const handleTriggerAction = (action: StudioActionId) => {
    clearPendingMotion();
    setActiveAction(action);

    if (action === 'IDLE') {
      onSelectAnimation('IDLE');
      return;
    }

    if (action === 'WAVE') {
      onSelectAnimation('WAVE');
      actionTimerRef.current = window.setTimeout(() => {
        setActiveAction('IDLE');
        onSelectAnimation('IDLE');
      }, 2200);
      return;
    }

    if (action === 'WALK') {
      onSelectAnimation('WALK');
      actionTimerRef.current = window.setTimeout(() => {
        setActiveAction('IDLE');
        onSelectAnimation('IDLE');
      }, 2600);
      return;
    }

    if (action === 'SMILE') {
      setSmileOverride(true);
      onSelectAnimation('CELEBRATE');
      actionTimerRef.current = window.setTimeout(() => {
        setSmileOverride(false);
        setActiveAction('IDLE');
        onSelectAnimation('IDLE');
      }, 1700);
      return;
    }

    if (action === 'BLINK') {
      setForceBlink(true);
      actionTimerRef.current = window.setTimeout(() => {
        setForceBlink(false);
        actionTimerRef.current = window.setTimeout(() => {
          setForceBlink(true);
          actionTimerRef.current = window.setTimeout(() => {
            setForceBlink(false);
            setActiveAction('IDLE');
          }, 150);
        }, 220);
      }, 160);
      return;
    }

    if (action === 'TURN') {
      onSelectAnimation('TURN');
      if (reducedMotion) {
        setYaw((v) => v + Math.PI / 2);
        actionTimerRef.current = window.setTimeout(() => {
          setActiveAction('IDLE');
          onSelectAnimation('IDLE');
        }, 500);
        return;
      }
      const startYaw = yaw;
      const startTs = performance.now();
      const durationMs = 1500;
      const step = (now: number) => {
        const p = Math.min(1, (now - startTs) / durationMs);
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        setYaw(startYaw + eased * Math.PI * 2);
        if (p < 1) {
          turnRafRef.current = window.requestAnimationFrame(step);
        } else {
          setYaw(0.16);
          setActiveAction('IDLE');
          onSelectAnimation('IDLE');
        }
      };
      turnRafRef.current = window.requestAnimationFrame(step);
    }
  };

  const showing3DGlb = viewMode === 'glb3d';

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

  const previewConfig: CharacterConfigModel = smileOverride
    ? { ...draft, faceId: 'face_cheerful' }
    : draft;

  return (
    <section
      aria-label="Sân khấu xem trước nhân vật"
      className="relative flex h-full flex-col justify-between overflow-hidden rounded-[26px] border border-[#d6c29a] bg-[#f4ebd8] shadow-[0_14px_34px_rgba(22,36,30,0.12)]"
    >
      {/* Top Compact Status Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#e2d3b5] bg-[#faf3e3] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d4b3c] px-2.5 py-1 font-bold text-[#fff8e8]">
            <span>{draft.gender === CharacterGender.FEMALE ? 'Nữ sinh' : 'Nam sinh'}</span>
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#47341a]">
            <Shirt className="h-3.5 w-3.5 text-[#c86a12]" aria-hidden="true" />
            <span>{outfitMeta.label}</span>
          </span>
          <span className="text-[#c8b388]">·</span>
          <span className="hidden font-medium text-[#645235] sm:inline">{faceMeta.label}</span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-[#dfd0b1] bg-white px-2 py-0.5 text-[11px] font-bold text-[#4f3b1f]">
            <Backpack className="h-3 w-3 text-[#c86a12]" aria-hidden="true" />
            <span>{equippedAccessories.length} phụ kiện</span>
          </span>
        </div>

        <button
          type="button"
          data-testid="toggle-character-3d-glb-btn"
          onClick={() => setViewMode((m) => (m === 'glb3d' ? 'studio25d' : 'glb3d'))}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
            showing3DGlb
              ? 'border-[#1d4b3c] bg-[#1d4b3c] text-[#fff8e8]'
              : 'border-[#d6c29a] bg-white text-[#244438] hover:bg-[#f2e7cf]'
          }`}
        >
          <Box className="h-3.5 w-3.5 text-[#d98a26]" aria-hidden="true" />
          <span>
            {showing3DGlb
              ? 'Về Studio 2.5D'
              : hasCanonicalGlb
                ? 'Xem 3D GLB'
                : '3D GLB (Chờ file)'}
          </span>
        </button>
      </div>

      {/* Central Expedition-Prep Studio Stage (Unobstructed Head-to-Toe Framing) */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#e4efe9] via-[#f4ecdb] to-[#e4d3b0] px-4 py-4">
        {/* Warm Architectural Studio Wall & Archway Silhouette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-2/3 bg-[radial-gradient(ellipse_at_50%_20%,rgba(255,253,246,0.9)_0%,transparent_72%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-6 bottom-12 rounded-t-[180px] border border-[#cfbc94]/45 bg-[#fffcf4]/30"
        />

        {/* Subtle Expedition Props (Left: Books & Compass, Right: Wardrobe Rack Silhouette) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 left-5 hidden flex-col items-center gap-1.5 rounded-2xl border border-[#d6c39c]/60 bg-[#faf3e2]/75 px-3 py-2.5 text-[#6d532d] sm:flex"
        >
          <Compass className="h-5 w-5 text-[#1d4b3c]/75" />
          <BookOpen className="h-4 w-4 text-[#a8551f]/75" />
          <span className="text-[9px] font-bold tracking-wider uppercase">Hành trang</span>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-5 bottom-10 hidden flex-col items-center gap-1.5 rounded-2xl border border-[#d6c39c]/60 bg-[#faf3e2]/75 px-3 py-2.5 text-[#6d532d] sm:flex"
        >
          <Shirt className="h-5 w-5 text-[#1d4b3c]/75" />
          <Backpack className="h-4 w-4 text-[#a8551f]/75" />
          <span className="text-[9px] font-bold tracking-wider uppercase">Tủ đồ</span>
        </div>

        {/* Character Stage — 100% Unobstructed */}
        {showing3DGlb ? (
          <div className="relative z-10 h-[370px] w-full sm:h-[430px]">
            <CharacterCustomization draft={draft} animationState={animationState} />
          </div>
        ) : (
          <div className="relative z-10 flex h-[350px] w-full max-w-[400px] items-center justify-center sm:h-[420px]">
            <CharacterRenderer
              config={previewConfig}
              animationState={animationState}
              reducedMotion={reducedMotion}
              interactiveRotate
              showPedestal={cameraFraming === 'full'}
              showShadow
              forceBlink={forceBlink}
              framing={cameraFraming}
              yaw={yaw}
              onYawChange={setYaw}
              size="fill"
              className="h-full w-full"
            />
          </div>
        )}

        {/* Crisp Nameplate Sitting Cleanly Below Pedestal */}
        <div
          data-testid="character-preview-nameplate"
          className="relative z-10 mt-1 rounded-xl border border-[#c9a864] bg-[#fffcf4]/95 px-5 py-1.5 text-center shadow-xs"
        >
          <p
            className="text-base font-bold tracking-tight text-[#1e342b] sm:text-lg"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            {draft.displayName.trim() || 'Nhà khám phá trẻ'}
          </p>
        </div>

        {suppressed.length > 0 && (
          <div
            data-testid="accessory-compatibility-note"
            className="relative z-10 mt-2 inline-flex max-w-md items-center gap-1.5 rounded-lg border border-[#d9ba7b] bg-[#fff7e2] px-2.5 py-1 text-[11px] font-semibold text-[#6f4b18]"
          >
            <Info className="h-3.5 w-3.5 shrink-0 text-[#b06d12]" aria-hidden="true" />
            <span>
              Tạm ẩn{' '}
              {suppressed
                .map((item) => ACCESSORY_CATALOG.find((a) => a.id === item.id)?.label ?? item.id)
                .join(', ')}{' '}
              để giữ phom {outfitMeta.label}.
            </span>
          </div>
        )}
      </div>

      {/* Dedicated Bottom Control Deck (Camera + 360° Turntable + 6 Animation Previews — ZERO overlap!) */}
      <div className="relative z-10 space-y-2.5 border-t border-[#e2d3b5] bg-[#faf3e3] px-4 py-3">
        {/* Row 1: Framing Presets + 360° Rotate + Reset Camera */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Góc quan sát nhân vật"
            className="inline-flex items-center gap-1 rounded-xl border border-[#dfd0b1] bg-white p-1"
          >
            <Camera className="mx-1.5 h-3.5 w-3.5 text-[#7a5a2c]" aria-hidden="true" />
            {STUDIO_CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`camera-preset-${preset.id}`}
                aria-pressed={cameraFraming === preset.id}
                onClick={() => setCameraFraming(preset.id)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  cameraFraming === preset.id
                    ? 'bg-[#1d4b3c] text-[#fff8e8]'
                    : 'text-[#4c3a20] hover:bg-[#f2e7cf]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-[#dfd0b1] bg-white p-1">
            <button
              type="button"
              data-testid="rotate-left-btn"
              onClick={() => setYaw((v) => v - Math.PI / 3)}
              title="Xoay trái"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#4b381e] transition hover:bg-[#f2e7cf]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="rotate-front-btn"
              onClick={handleResetCamera}
              className="cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold text-[#2b4238] transition hover:bg-[#f2e7cf]"
            >
              Đặt lại góc nhìn
            </button>
            <button
              type="button"
              data-testid="rotate-right-btn"
              onClick={() => setYaw((v) => v + Math.PI / 3)}
              title="Xoay phải"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#4b381e] transition hover:bg-[#f2e7cf]"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Row 2: 6 Natural Animation Preview Buttons (2x3 / 3x2 — zero label truncation) */}
        <div
          role="group"
          aria-label="Thử chuyển động nhân vật"
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-3"
        >
          {STUDIO_ANIMATION_ACTIONS.map((act) => {
            const Icon = act.icon;
            const isActive = activeAction === act.id;
            return (
              <button
                key={act.id}
                type="button"
                data-testid={`studio-anim-${act.id.toLowerCase()}`}
                aria-pressed={isActive}
                onClick={() => handleTriggerAction(act.id)}
                className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
                  isActive
                    ? 'border-[#1d4b3c] bg-[#1d4b3c] text-[#fff8e8] shadow-xs'
                    : 'border-[#dfd0b1] bg-white text-[#3f311c] hover:border-[#bfa065] hover:bg-[#f6edda]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{act.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
