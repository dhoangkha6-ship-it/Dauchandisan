import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Bone,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  FileUp,
  Images,
  Layers,
  RotateCcw,
  Sparkles,
  UserRound,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  MALE_CHARACTER_3D_CONFIG,
  type Character3DAnimationState,
} from '../../config/characterConfig';
import {
  CHIBI_25_ANIMATION_LIBRARY,
  CHIBI_CHARACTER_3D_REGISTRY,
  CHIBI_FACIAL_EXPRESSION_SPECS,
  CHIBI_INSPECTION_CAMERA_PRESETS,
  CHIBI_OFFICIAL_REFERENCE_VIEWS,
  type CanonicalChibiCharacterId,
  type ChibiInspectionAngleId,
} from '../../config/chibiCharacter3dConfig';
import {
  CHARACTER_26_FILTER_TABS,
  CHARACTER_REGISTRY_26,
  filterCharacterRegistry26,
  getCharacter26ById,
  type Character26FilterTab,
} from '../../config/characterRegistry26';
import { ROUTES } from '../../constants/routes';
import {
  REQUIRED_HUMANOID_BONE_SLOTS,
  type AnimationControllerStatus,
  type CanonicalAssetProbeResult,
  type LoadedCharacterAsset,
} from '../../systems/character';
import { CharacterViewer, type CharacterViewerStatus } from '../../components/character';

type DockTab = 'camera' | 'animations' | 'rig';

const BONE_LABELS_VI: Record<string, string> = {
  root: 'Gốc (Root)',
  hips: 'Hông (Hips)',
  spine: 'Cột sống (Spine)',
  chest: 'Ngực (Chest)',
  neck: 'Cổ (Neck)',
  head: 'Đầu (Head)',
  leftShoulder: 'Vai trái',
  rightShoulder: 'Vai phải',
  leftUpperArm: 'Cánh tay trên trái',
  rightUpperArm: 'Cánh tay trên phải',
  leftForearm: 'Cẳng tay trái',
  rightForearm: 'Cẳng tay phải',
  leftHand: 'Bàn tay trái',
  rightHand: 'Bàn tay phải',
  leftThigh: 'Đùi trái',
  rightThigh: 'Đùi phải',
  leftShin: 'Cẳng chân trái',
  rightShin: 'Cẳng chân phải',
  leftFoot: 'Bàn chân trái',
  rightFoot: 'Bàn chân phải',
};

/**
 * Standalone 3D Character Test Scene (/character-test).
 * Dedicated WebGL studio stage for inspecting the 3D male student GLB model from 360°,
 * verifying all 6 turnaround angles, toggling SkeletonHelper, testing all 14 skeletal
 * animation states, comparing side-by-side against the official reference turnaround sheets,
 * and loading local .glb files for instant verification.
 */
export function CharacterTestScenePage() {
  const [viewerStatus, setViewerStatus] = useState<CharacterViewerStatus>('loading');
  const [activeChibiId, setActiveChibiId] = useState<CanonicalChibiCharacterId>('student_male_chibi');
  const [activeState, setActiveState] = useState<Character3DAnimationState>('idle');
  const [cameraPresetId, setCameraPresetId] = useState<ChibiInspectionAngleId>('front_0');
  const [presetNonce, setPresetNonce] = useState(0);
  const [showSkeleton, setShowSkeleton] = useState(false);

  const activeChibiSpec = CHIBI_CHARACTER_3D_REGISTRY[activeChibiId];

  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<DockTab>('camera');
  const [showReferenceModal, setShowReferenceModal] = useState(false);
  const [showRosterModal, setShowRosterModal] = useState(false);
  const [rosterTab, setRosterTab] = useState<Character26FilterTab>('all');
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>('PLAYER_01');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const selectedCharacter = getCharacter26ById(selectedCharacterId);
  const filteredRoster = filterCharacterRegistry26(rosterTab);

  const [localModelFile, setLocalModelFile] = useState<File | null>(null);
  const [localAnimationFiles, setLocalAnimationFiles] = useState<
    Array<{ file: File; tag?: Character3DAnimationState }>
  >([]);
  const [loadedAsset, setLoadedAsset] = useState<LoadedCharacterAsset | null>(null);
  const [animStatus, setAnimStatus] = useState<AnimationControllerStatus | null>(null);
  const [probe, setProbe] = useState<CanonicalAssetProbeResult | null>(null);

  const mainFileInputRef = useRef<HTMLInputElement | null>(null);
  const extraAnimInputRef = useRef<HTMLInputElement | null>(null);

  // Keyboard shortcut: H collapses/expands the bottom dock; R resets camera to front 0°
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        setCameraPresetId('front_0');
        setPresetNonce((n) => n + 1);
      } else if (e.key === 'Escape') {
        if (showRosterModal) setShowRosterModal(false);
        else if (showReferenceModal) setShowReferenceModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showReferenceModal, showRosterModal]);

  const handleSelectCameraPreset = useCallback((id: ChibiInspectionAngleId) => {
    setCameraPresetId(id);
    setPresetNonce((n) => n + 1);
  }, []);

  const handleMainFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLocalModelFile(file);
    }
    e.target.value = '';
  };

  const handleExtraAnimFilesChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) {
      setLocalAnimationFiles((prev) => [
        ...prev,
        ...files.map((file) => {
          const lower = file.name.toLowerCase();
          const tag: Character3DAnimationState | undefined = lower.includes('walk')
            ? 'walk'
            : lower.includes('run')
              ? 'run'
              : lower.includes('idle')
                ? 'idle'
                : lower.includes('wave')
                  ? 'wave'
                  : lower.includes('jump')
                    ? 'jump'
                    : undefined;
          return { file, tag };
        }),
      ]);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => /\.(glb|gltf)$/i.test(f.name));
    if (files.length === 0) return;

    if (!loadedAsset) {
      setLocalModelFile(files[0]);
      if (files.length > 1) {
        setLocalAnimationFiles((prev) => [...prev, ...files.slice(1).map((file) => ({ file }))]);
      }
    } else {
      const hasWalkOrRun = files.every((f) => /walk|run|idle|wave|jump|anim/i.test(f.name));
      if (hasWalkOrRun) {
        setLocalAnimationFiles((prev) => [...prev, ...files.map((file) => ({ file }))]);
      } else {
        setLocalModelFile(files[0]);
      }
    }
  };

  const rigReport = loadedAsset?.rig.report ?? null;
  const availableAnimSet = new Set(animStatus?.availableStates ?? []);

  return (
    <main
      data-testid="character-test-scene"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative h-dvh w-screen overflow-hidden bg-[#efe6d5] text-[#22332c]"
    >
      {/* Hidden File Inputs */}
      <input
        ref={mainFileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={handleMainFileChange}
      />
      <input
        ref={extraAnimInputRef}
        type="file"
        accept=".glb,.gltf"
        multiple
        className="hidden"
        onChange={handleExtraAnimFilesChange}
      />

      {/* Full-Viewport 3D WebGL Studio Stage */}
      <div className="absolute inset-0">
        <CharacterViewer
          characterId={activeChibiId}
          activeState={activeState}
          cameraPresetId={cameraPresetId}
          cameraPresetNonce={presetNonce}
          showSkeleton={showSkeleton}
          enableOrbit
          enablePointerLook={activeState === 'idle' || activeState === 'look_around'}
          localModelFile={localModelFile}
          localAnimationFiles={localAnimationFiles}
          onStatusChange={setViewerStatus}
          onAssetLoaded={(asset, initialAnim) => {
            setLoadedAsset(asset);
            setAnimStatus(initialAnim);
          }}
          onAnimationStatusChange={setAnimStatus}
          onProbeResult={setProbe}
          onRequestLocalFile={setLocalModelFile}
        />
      </div>

      {/* Drag-and-Drop Visual Cue */}
      {isDraggingFile && (
        <div className="pointer-events-none absolute inset-4 z-40 flex items-center justify-center rounded-3xl border-2 border-dashed border-[#284E40] bg-[#f8f1dd]/92">
          <div className="rounded-2xl border border-[#d6c29f] bg-[#fffdf7] px-6 py-4 text-center shadow-xl">
            <FileUp className="mx-auto h-8 w-8 text-[#284E40]" aria-hidden="true" />
            <p className="mt-2 font-display text-base font-bold text-[#284E40]">
              Thả tệp .GLB để kiểm thử trực tiếp trong Three.js
            </p>
            <p className="mt-0.5 text-xs text-[#5d4f37]">
              Hỗ trợ mô hình có xương (Rigged GLB) và các tệp animation bổ sung (walk, run, idle)
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Navigation & Honest Status Header (Zero backdrop-filter over WebGL) */}
      <header className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-wrap items-start justify-between gap-2 sm:top-4 sm:right-4 sm:left-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-[#d6c29f] bg-[#fffdf7] px-3 py-2 shadow-md">
          <Link
            to={ROUTES.HOME}
            data-testid="test-scene-back-home"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#f3ead6] px-2.5 py-1.5 text-xs font-bold text-[#284E40] transition-colors hover:bg-[#e7d8b8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trang chủ</span>
          </Link>

          <div className="hidden h-5 w-px bg-[#dfd0b1] sm:block" />

          <div className="min-w-0">
            <h1 className="font-display text-sm font-bold text-[#284E40] sm:text-base">
              Character Lab 3D · {activeChibiSpec.displayName}
            </h1>
            <p className="text-[11px] text-[#66563b]">
              ID: <code className="font-mono font-bold">{activeChibiSpec.id}</code> · Cao{' '}
              {activeChibiSpec.targetHeightMeters.toFixed(2)}m · {activeChibiSpec.primaryGlbUrl}
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[#dfd0b1] bg-[#f8f1dd] p-0.5">
            {(['student_male_chibi', 'student_female_chibi'] as const).map((cid) => (
              <button
                key={cid}
                type="button"
                data-testid={`switch-${cid}`}
                onClick={() => {
                  setLocalModelFile(null);
                  setActiveChibiId(cid);
                  setSelectedCharacterId(cid === 'student_male_chibi' ? 'PLAYER_01' : 'PLAYER_02');
                }}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  activeChibiId === cid
                    ? 'bg-[#284E40] text-[#F8F1DD]'
                    : 'text-[#4c3c22] hover:bg-[#eadbc0]'
                }`}
              >
                {cid === 'student_male_chibi' ? 'Nam Chibi' : 'Nữ Chibi'}
              </button>
            ))}
          </div>

          <span
            data-testid="test-scene-status-badge"
            className={`rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
              viewerStatus === 'ready'
                ? 'bg-[#dff2ea] text-[#175943]'
                : viewerStatus === 'missing_glb'
                  ? 'bg-[#fae7c4] text-[#8d4c08]'
                  : viewerStatus === 'error'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-[#ede4cf] text-[#5e513a]'
            }`}
          >
            {viewerStatus === 'ready'
              ? rigReport?.hasSkinnedMesh
                ? 'GLB 3D · RIGGED'
                : 'GLB 3D · STATIC'
              : viewerStatus === 'missing_glb'
                ? 'ASSET REQUIRED'
                : viewerStatus === 'error'
                  ? 'LOAD ERROR'
                  : 'CHECKING'}
          </span>
        </div>

        {/* Minimal Top-Right Quick Actions */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            data-testid="open-roster-26-btn"
            onClick={() => setShowRosterModal(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#284E40] bg-[#284E40] px-3 py-2 text-xs font-bold text-[#F8F1DD] shadow-md transition-colors hover:bg-[#326150]"
          >
            <Users className="h-4 w-4 text-[#E5A237]" aria-hidden="true" />
            <span>26 Nhân vật</span>
          </button>

          <button
            type="button"
            data-testid="open-reference-modal-btn"
            onClick={() => setShowReferenceModal(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d6c29f] bg-[#fffdf7] px-3 py-2 text-xs font-bold text-[#284E40] shadow-md transition-colors hover:bg-[#f4e9d3]"
          >
            <Images className="h-4 w-4 text-[#c87f17]" aria-hidden="true" />
            <span className="hidden md:inline">Ảnh mẫu 6 góc &amp; Rig</span>
            <span className="md:hidden">Ảnh mẫu</span>
          </button>

          <Link
            to={ROUTES.STUDENT_CHARACTER}
            className="hidden items-center gap-1.5 rounded-xl border border-[#d6c29f] bg-[#fffdf7] px-3 py-2 text-xs font-bold text-[#284E40] shadow-md transition-colors hover:bg-[#f4e9d3] sm:inline-flex"
          >
            <UserRound className="h-3.5 w-3.5 text-[#c87f17]" aria-hidden="true" />
            <span>Tạo nhân vật</span>
          </Link>
        </div>
      </header>

      {/* Collapsible Bottom Control Dock (Unobstructed 3D Center, Zero Side-Panel Clutter) */}
      <section
        aria-label="Bảng điều khiển kiểm thử 3D"
        data-testid="character-test-dock"
        className="pointer-events-none absolute right-3 bottom-3 left-3 z-20 flex flex-col items-center sm:right-4 sm:bottom-4 sm:left-4"
      >
        <div className="pointer-events-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-[#d6c29f] bg-[#fffdf7] shadow-xl">
          {/* Dock Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5d5b6] bg-[#f8f1dd] px-3 py-2">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'camera', label: 'Góc nhìn 360°', icon: Camera },
                  { id: 'animations', label: '14 Chuyển động', icon: Activity },
                  { id: 'rig', label: 'Khung xương & Thông số', icon: Bone },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = dockTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`dock-tab-${tab.id}`}
                    onClick={() => {
                      setDockTab(tab.id);
                      if (!dockOpen) setDockOpen(true);
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#284E40] text-[#F8F1DD]'
                        : 'text-[#4c3c22] hover:bg-[#ece0c4]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="dock-upload-glb-btn"
                onClick={() => mainFileInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d6c29f] bg-[#fffdf7] px-2.5 py-1.5 text-[11px] font-bold text-[#284E40] transition-colors hover:bg-[#f2e7cf]"
              >
                <FileUp className="h-3.5 w-3.5 text-[#c87f17]" aria-hidden="true" />
                <span>Nạp .GLB</span>
              </button>

              <button
                type="button"
                data-testid="toggle-dock-btn"
                onClick={() => setDockOpen((prev) => !prev)}
                title="Phím tắt: H"
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#d6c29f] bg-[#fffdf7] px-2.5 py-1.5 text-[11px] font-bold text-[#4c3c22] transition-colors hover:bg-[#f2e7cf]"
              >
                {dockOpen ? (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Thu gọn (H)</span>
                  </>
                ) : (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Mở bảng (H)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Dock Body */}
          {dockOpen && (
            <div className="px-3.5 py-3">
              {/* TAB 1: All 7 Official Inspection Angles + Skeleton Toggle */}
              {dockTab === 'camera' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {CHIBI_INSPECTION_CAMERA_PRESETS.map((preset) => {
                      const active = cameraPresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`cam-preset-${preset.id}`}
                          onClick={() => handleSelectCameraPreset(preset.id)}
                          className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                            active
                              ? 'border-[#284E40] bg-[#284E40] text-[#F8F1DD]'
                              : 'border-[#dfd0b1] bg-[#faf4e6] text-[#3d301c] hover:bg-[#efe3c8]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="toggle-skeleton-btn"
                      onClick={() => setShowSkeleton((s) => !s)}
                      aria-pressed={showSkeleton}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                        showSkeleton
                          ? 'border-[#b97714] bg-[#f8e4bc] text-[#754506]'
                          : 'border-[#dfd0b1] bg-[#fffdf7] text-[#3d301c] hover:bg-[#efe3c8]'
                      }`}
                    >
                      <Bone className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Khung xương</span>
                    </button>

                    <button
                      type="button"
                      data-testid="reset-camera-btn"
                      onClick={() => handleSelectCameraPreset('front_0')}
                      title="Đặt lại camera (R)"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#dfd0b1] bg-[#fffdf7] px-2.5 py-1.5 text-xs font-bold text-[#3d301c] transition-colors hover:bg-[#efe3c8]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Đặt lại</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: All 14 Canonical Animation States */}
              {dockTab === 'animations' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <p className="text-[#564831]">
                      Trạng thái đang chọn:{' '}
                      <strong className="text-[#284E40]">
                        {
                          MALE_CHARACTER_3D_CONFIG.animations.find((a) => a.state === activeState)
                            ?.labelVi
                        }
                      </strong>{' '}
                      · Clip thực tế trong GLB:{' '}
                      <strong className="font-mono text-[#284E40]">
                        {animStatus?.availableStates.length ?? 0}/14
                      </strong>
                    </p>
                    <button
                      type="button"
                      data-testid="upload-extra-anim-btn"
                      onClick={() => extraAnimInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d6c29f] bg-[#f8f1dd] px-2.5 py-1 text-[11px] font-bold text-[#284E40] hover:bg-[#eee1c2]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#c87f17]" aria-hidden="true" />
                      <span>Nạp thêm clip .GLB (walk/run)</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {MALE_CHARACTER_3D_CONFIG.animations.map((slot) => {
                      const isSelected = activeState === slot.state;
                      const hasRealClip = availableAnimSet.has(slot.state);
                      return (
                        <button
                          key={slot.state}
                          type="button"
                          data-testid={`anim-3d-${slot.state}`}
                          onClick={() => setActiveState(slot.state)}
                          title={slot.descriptionVi}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            isSelected
                              ? 'border-[#284E40] bg-[#284E40] text-[#F8F1DD]'
                              : hasRealClip
                                ? 'border-[#a7cdb9] bg-[#ecf7f1] text-[#1d4d3a] hover:bg-[#dceddf]'
                                : 'border-[#e3d4b8] bg-[#faf5e8] text-[#6d5d43] hover:bg-[#f0e5cd]'
                          }`}
                        >
                          <span>{slot.labelVi}</span>
                          <span
                            className={`rounded px-1 py-0.5 font-mono text-[9px] uppercase ${
                              isSelected
                                ? 'bg-white/20 text-[#F8F1DD]'
                                : hasRealClip
                                  ? 'bg-[#ccead9] text-[#175943]'
                                  : 'bg-[#ede0c5] text-[#7c6540]'
                            }`}
                          >
                            {hasRealClip ? 'Clip' : 'Chờ GLB'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: Live Rig & Geometry Telemetry Summary */}
              {dockTab === 'rig' && (
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-xl border border-[#e3d4b8] bg-[#faf5e8] p-2.5">
                    <p className="text-[10px] font-bold tracking-wider text-[#7c6742] uppercase">
                      Khớp Humanoid
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#284E40]">
                      {rigReport
                        ? `${REQUIRED_HUMANOID_BONE_SLOTS.length - rigReport.missingBones.length}/${REQUIRED_HUMANOID_BONE_SLOTS.length} (${rigReport.humanoidCoveragePercent}%)`
                        : `0/${REQUIRED_HUMANOID_BONE_SLOTS.length} (Chờ GLB)`}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#6a5b42]">
                      Ngón tay: {rigReport?.fingerBoneCount ?? 0} · Ngón chân:{' '}
                      {rigReport?.toeBoneCount ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e3d4b8] bg-[#faf5e8] p-2.5">
                    <p className="text-[10px] font-bold tracking-wider text-[#7c6742] uppercase">
                      Lưới &amp; UV PBR
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#284E40]">
                      {rigReport
                        ? `${rigReport.totalTriangles.toLocaleString('vi-VN')} tris`
                        : 'Chưa nạp mesh'}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#6a5b42]">
                      Meshes: {rigReport?.totalMeshes ?? 0} · UV:{' '}
                      {rigReport ? (rigReport.hasUvCoordinates ? 'Hợp lệ' : 'Thiếu UV') : '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e3d4b8] bg-[#faf5e8] p-2.5">
                    <p className="text-[10px] font-bold tracking-wider text-[#7c6742] uppercase">
                      Chiều cao &amp; Chớp mắt
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#284E40]">
                      {rigReport
                        ? `${rigReport.boundingBoxSize.y.toFixed(2)} m`
                        : `${MALE_CHARACTER_3D_CONFIG.targetHeightMeters.toFixed(2)} m (chuẩn)`}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#6a5b42]">
                      Blink Morph:{' '}
                      {rigReport
                        ? rigReport.hasBlinkMorphTarget
                          ? 'Có BlendShape'
                          : 'Chưa có'
                        : '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e3d4b8] bg-[#faf5e8] p-2.5">
                    <p className="text-[10px] font-bold tracking-wider text-[#7c6742] uppercase">
                      Nguồn tệp GLB
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs font-bold text-[#284E40]">
                      {loadedAsset?.sourceLabel ?? 'Chưa có tệp GLB'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowReferenceModal(true)}
                      className="mt-1 inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-[#9b5b10] underline"
                    >
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      <span>Xem chi tiết 20 khớp</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Reference Sheets (6 Angles) & Rig Audit Modal */}
      {showReferenceModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Đối chiếu ảnh mẫu 6 góc và báo cáo khung xương"
          data-testid="reference-comparison-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18241f]/70 p-4"
        >
          <div className="flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#d6c29f] bg-[#fffdf7] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e5d5b6] bg-[#f8f1dd] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <Layers className="h-5 w-5 text-[#284E40]" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-base font-bold text-[#284E40]">
                    Bộ ảnh tham chiếu 6 góc &amp; Kiểm tra Rig Humanoid
                  </h2>
                  <p className="text-xs text-[#66563b]">
                    Đối chiếu trực tiếp tạo hình, tỷ lệ cơ thể, áo polo viền cam, quần navy, giày
                    trắng và ba lô cam-navy
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="close-reference-modal-btn"
                onClick={() => setShowReferenceModal(false)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#d6c29f] bg-[#fffdf7] text-[#3f3524] hover:bg-[#efe4cc]"
                aria-label="Đóng cửa sổ đối chiếu"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Official 6-Angle Uploaded Chibi Reference Sheets */}
              <div>
                <h3 className="mb-2.5 font-display text-sm font-bold text-[#284E40]">
                  6 góc ảnh tham chiếu chính thức — Học sinh Nam &amp; Nữ 3D Chibi (Visual Lock)
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {CHIBI_OFFICIAL_REFERENCE_VIEWS.map((refView) => (
                    <figure
                      key={refView.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-[#dfd0b1] bg-[#6e8094]"
                    >
                      <div className="flex h-48 items-center justify-center p-2">
                        <img
                          src={refView.imageUrl}
                          alt={refView.labelVi}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <figcaption className="border-t border-[#dfd0b1] bg-[#faf4e6] px-3 py-2 text-[11px] text-[#3f321e]">
                        <p className="font-bold text-[#284E40]">{refView.labelVi}</p>
                        <p className="mt-0.5 text-[#5d4f37]">{refView.angleNoteVi}</p>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>

              {/* Dual Character Visual Lock Specification */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {(['student_male_chibi', 'student_female_chibi'] as const).map((cid) => {
                  const spec = CHIBI_CHARACTER_3D_REGISTRY[cid];
                  return (
                    <div key={cid} className="rounded-2xl border border-[#e3d4b8] bg-[#faf5e8] p-4 text-xs">
                      <h3 className="font-display text-sm font-bold text-[#284E40]">
                        {spec.displayName} ({spec.primaryGlbUrl})
                      </h3>
                      <dl className="mt-2 space-y-1.5">
                        <div>
                          <dt className="font-bold text-[#7c6540]">Khuôn mặt &amp; Tỷ lệ</dt>
                          <dd className="text-[#2f3d36]">{spec.headToBodyRatio} · {spec.visualLock.face}</dd>
                        </div>
                        <div>
                          <dt className="font-bold text-[#7c6540]">Mái tóc 3D</dt>
                          <dd className="text-[#2f3d36]">{spec.visualLock.hair}</dd>
                        </div>
                        <div>
                          <dt className="font-bold text-[#7c6540]">Trang phục &amp; Giày</dt>
                          <dd className="text-[#2f3d36]">
                            {spec.visualLock.shirt} {spec.visualLock.tie} {spec.visualLock.lowerGarment} {spec.visualLock.shoes}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-bold text-[#7c6540]">Ba lô &amp; Xương phụ</dt>
                          <dd className="text-[#2f3d36]">
                            {spec.visualLock.backpack} (Bones: {spec.visualLock.secondaryBonesRequired.join(', ')})
                          </dd>
                        </div>
                      </dl>
                    </div>
                  );
                })}
              </div>

              {/* 10 Facial Expressions & 25 Animation Library Audit */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#e3d4b8] bg-white p-4 text-xs">
                  <h3 className="font-display text-sm font-bold text-[#284E40]">
                    10 Biểu cảm khuôn mặt (Morph Targets · {rigReport ? `${rigReport.availableExpressions.length}/10` : 'Chờ GLB'})
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {CHIBI_FACIAL_EXPRESSION_SPECS.map((expr) => {
                      const ok = rigReport?.availableExpressions.includes(expr.id) ?? false;
                      return (
                        <span
                          key={expr.id}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                            ok
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : 'border-[#e5d5b6] bg-[#faf6ec] text-[#6e5c3e]'
                          }`}
                        >
                          {ok ? '✓ ' : '○ '}
                          {expr.labelVi}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e3d4b8] bg-white p-4 text-xs">
                  <h3 className="font-display text-sm font-bold text-[#284E40]">
                    Thư viện 25 Chuyển động chuẩn (Ưu tiên P0: Idle, Walk, Turn, Wave, Talk, Blink)
                  </h3>
                  <div className="mt-2.5 max-h-40 overflow-y-auto space-y-1 pr-1">
                    {CHIBI_25_ANIMATION_LIBRARY.map((anim) => {
                      const hasClip = anim.mappedViewerState
                        ? availableAnimSet.has(anim.mappedViewerState)
                        : false;
                      return (
                        <div key={anim.id} className="flex items-center justify-between text-[11px]">
                          <span className="text-[#2f3d36]">{anim.labelVi}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              hasClip
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-[#f5e7cb] text-[#8a5310]'
                            }`}
                          >
                            {hasClip ? 'READY' : 'MISSING CLIP'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Live 20-Joint Humanoid Rig Audit */}
              <div className="rounded-2xl border border-[#e3d4b8] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#284E40]">
                    Kiểm tra 20 khớp khung xương Humanoid ({rigReport ? `${rigReport.humanoidCoveragePercent}%` : 'Chờ tệp GLB'})
                  </h3>
                  <span className="font-mono text-[11px] text-[#66563b]">
                    Trạng thái thư mục models/: rigged={probe?.riggedGlb ?? 'MISSING'} · static=
                    {probe?.staticGlb ?? 'MISSING'} · walk={probe?.walkGlb ?? 'MISSING'} · run=
                    {probe?.runGlb ?? 'MISSING'}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-4">
                  {REQUIRED_HUMANOID_BONE_SLOTS.map((slot) => {
                    const mappedName = rigReport?.mappedBones[slot];
                    return (
                      <div
                        key={slot}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 ${
                          mappedName
                            ? 'border-[#b6dac6] bg-[#eef8f2] text-[#175943]'
                            : 'border-[#eadcc2] bg-[#fbf7ee] text-[#6f5d42]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{BONE_LABELS_VI[slot] ?? slot}</p>
                          <p className="truncate font-mono text-[10px] opacity-80">
                            {mappedName ?? 'Chưa phát hiện'}
                          </p>
                        </div>
                        {mappedName ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1c7c57]" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-[#b4894d]" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 26-Character Lab Roster Modal */}
      {showRosterModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Danh mục 26 Nhân vật 3D — Character Lab"
          data-testid="character-roster-26-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18241f]/70 p-4"
          onClick={() => setShowRosterModal(false)}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#d6c29f] bg-[#fffdf7] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e5d5b6] bg-[#f8f1dd] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-[#284E40]" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-base font-bold text-[#284E40]">
                    Danh mục 26 Nhân vật 3D · Character Lab
                  </h2>
                  <p className="text-xs text-[#66563b]">
                    Chuẩn tỷ lệ học sinh (1.50–1.58m) &amp; người lớn (1.62–1.74m) · Thả tệp .GLB để
                    kiểm thử từng nhân vật
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="close-roster-26-btn"
                onClick={() => setShowRosterModal(false)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#d6c29f] bg-[#fffdf7] text-[#3f3524] hover:bg-[#efe4cc]"
                aria-label="Đóng danh mục 26 nhân vật"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Group Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#ece0c5] bg-[#fcf8ee] px-5 py-2.5">
              {CHARACTER_26_FILTER_TABS.map((tab) => {
                const active = rosterTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`roster-tab-${tab.id}`}
                    onClick={() => setRosterTab(tab.id)}
                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[#284E40] bg-[#284E40] text-[#F8F1DD]'
                        : 'border-[#dfd0b1] bg-white text-[#4b3b22] hover:bg-[#f2e6cb]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* 26-Character Cards Grid */}
            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredRoster.map((char) => {
                  const isSelected = char.id === selectedCharacterId;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      data-testid={`roster-char-${char.id}`}
                      onClick={() => {
                        setSelectedCharacterId(char.id);
                        setShowRosterModal(false);
                      }}
                      className={`flex cursor-pointer flex-col rounded-2xl border p-3.5 text-left transition-all ${
                        isSelected
                          ? 'border-[#284E40] bg-[#eef6f2] ring-2 ring-[#284E40]/30'
                          : 'border-[#e3d4b8] bg-[#faf5e8] hover:border-[#c9a86b] hover:bg-[#f4ebd5]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[11px] font-bold text-[#9b5b10]">
                            {char.id}
                          </span>
                          <h3 className="font-display text-sm font-bold text-[#284E40]">
                            {char.nameVi}
                          </h3>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[#fae7c4] px-2 py-0.5 font-mono text-[9px] font-bold text-[#8d4c08]">
                          {char.assetStatus === 'READY' ? 'READY' : 'ASSET REQUIRED'}
                        </span>
                      </div>

                      <p className="mt-1 text-[11px] font-semibold text-[#5a4a31]">{char.roleVi}</p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[#4f4330]">
                        {char.outfitSummary}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[#e5d7bb] pt-2 font-mono text-[10px] text-[#6d5b3e]">
                        <span>
                          {char.ageGroup === 'student' ? 'Học sinh' : 'Người lớn'} ·{' '}
                          {char.targetHeightMeters.toFixed(2)}m
                        </span>
                        <span>{char.requiredAnimations.length} anims</span>
                      </div>
                      <p className="mt-1 truncate font-mono text-[10px] text-[#837050]">
                        {char.expectedGlbPath}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}