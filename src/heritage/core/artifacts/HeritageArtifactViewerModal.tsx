import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Box,
  Image as ImageIcon,
  Info,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { HeritageArtifactSpec } from './artifactCatalog';
import type { ArtifactCameraPreset } from './Artifact3DViewport';

const LazyArtifact3DViewport = lazy(() => import('./Artifact3DViewport'));

interface HeritageArtifactViewerModalProps {
  artifact: HeritageArtifactSpec | null;
  onClose: () => void;
  reducedMotion?: boolean;
}

const CAMERA_VIEWS: ReadonlyArray<{ id: ArtifactCameraPreset; label: string }> = [
  { id: 'FRONT', label: 'Mặt trước' },
  { id: 'BACK', label: 'Mặt sau' },
  { id: 'SIDE', label: 'Mặt bên' },
  { id: 'TOP', label: 'Mặt trên' },
];

/**
 * Master Prompt V5.0 — Dedicated Heritage Artifact Viewer (PART E).
 * - Only loads Three.js lazily when the student inspects a 3D-supported artifact.
 * - Falls back transparently to High-Res Photo Inspection with clickable detail hotspots
 *   when no verified 3D model exists.
 * - Balanced 65% visual viewport / 35% large-type (18–20px) museum metadata panel.
 */
export function HeritageArtifactViewerModal({
  artifact,
  onClose,
  reducedMotion = false,
}: HeritageArtifactViewerModalProps) {
  const [viewMode, setViewMode] = useState<'3D' | 'PHOTO'>(
    artifact?.supports3DModel ? '3D' : 'PHOTO',
  );
  const [cameraPreset, setCameraPreset] = useState<ArtifactCameraPreset>('FRONT');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(
    artifact?.hotspots[0]?.id ?? null,
  );

  useEffect(() => {
    if (!artifact) return;
    setViewMode(artifact.supports3DModel ? '3D' : 'PHOTO');
    setCameraPreset('FRONT');
    setZoomLevel(1);
    setActiveHotspotId(artifact.hotspots[0]?.id ?? null);
  }, [artifact]);

  if (!artifact) return null;

  const effectiveMode = artifact.supports3DModel ? viewMode : 'PHOTO';
  const activeHotspot =
    artifact.hotspots.find((h) => h.id === activeHotspotId) ?? artifact.hotspots[0] ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Quan sát hiện vật: ${artifact.name}`}
      data-testid="heritage-artifact-viewer"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#243A36]/55 p-3 sm:p-6"
    >
      <div className="animate-feedback-pop flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] border-2 border-[#EBD9B5] bg-[#FFFCF5] shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBD9B5] bg-[#FFF8E8] px-5 py-4">
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#28584C]">
              Phòng quan sát Hiện vật Di sản · {artifact.stationId}
            </p>
            <h2 className="v5-activity-title truncate font-bold text-[#243A36]">{artifact.name}</h2>
          </div>

          <div className="flex items-center gap-2">
            {artifact.supports3DModel && (
              <div className="flex items-center gap-1 rounded-xl border border-[#EBD9B5] bg-white p-1">
                <button
                  type="button"
                  data-testid="artifact-mode-3d"
                  onClick={() => setViewMode('3D')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold cursor-pointer ${
                    effectiveMode === '3D'
                      ? 'bg-[#28584C] text-[#FFF8E8]'
                      : 'text-[#243A36] hover:bg-[#FFF8E8]'
                  }`}
                >
                  <Box className="h-4 w-4" />
                  <span>Xem 3D</span>
                </button>
                <button
                  type="button"
                  data-testid="artifact-mode-photo"
                  onClick={() => setViewMode('PHOTO')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold cursor-pointer ${
                    effectiveMode === 'PHOTO'
                      ? 'bg-[#28584C] text-[#FFF8E8]'
                      : 'text-[#243A36] hover:bg-[#FFF8E8]'
                  }`}
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>Xem ảnh tư liệu</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng trình xem hiện vật"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#EBD9B5] bg-white text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Balanced 65% Visual Viewport / 35% Information Panel */}
        <div className="grid flex-1 overflow-y-auto lg:grid-cols-[1.85fr_1fr]">
          {/* Left 65%: Interactive Inspection Stage */}
          <div className="relative flex min-h-[360px] flex-col justify-between border-b border-[#EBD9B5] bg-[#FBF4E4] lg:min-h-[520px] lg:border-r lg:border-b-0">
            {/* Honest Provenance Notice */}
            <div className="z-10 flex items-center gap-2 border-b border-[#EBD9B5]/80 bg-[#FFF8E8] px-4 py-2.5 text-sm font-semibold text-[#3E5953]">
              <Info className="h-4 w-4 shrink-0 text-[#28584C]" />
              <span>
                {effectiveMode === '3D'
                  ? artifact.provenanceLabel
                  : 'Chế độ xem ảnh tư liệu độ phân giải cao (không phải mô hình 3D)'}
              </span>
            </div>

            {/* Viewport Canvas or Zoomable High-Res Photo */}
            <div className="relative flex-1 overflow-hidden">
              {effectiveMode === '3D' && artifact.model3DProfile ? (
                <Suspense
                  fallback={
                    <div className="flex h-full w-full items-center justify-center bg-[#FBF4E4] p-6 text-lg font-bold text-[#28584C]">
                      Đang mở trình quan sát 3D hiện vật...
                    </div>
                  }
                >
                  <LazyArtifact3DViewport
                    profile={artifact.model3DProfile}
                    cameraPreset={cameraPreset}
                    zoomLevel={zoomLevel}
                    resetSignal={resetSignal}
                    reducedMotion={reducedMotion}
                  />
                </Suspense>
              ) : (
                <div
                  data-testid="artifact-photo-viewport"
                  className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#F5ECD8] p-4"
                >
                  <div
                    className="relative max-h-[420px] w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#EBD9B5] bg-white shadow-md transition-transform duration-200"
                    style={{ transform: `scale(${zoomLevel})` }}
                  >
                    <img
                      src={artifact.photoUrl}
                      alt={artifact.name}
                      className="h-[360px] w-full object-contain sm:h-[410px]"
                      draggable={false}
                    />
                    {artifact.hotspots.map((hs, idx) => (
                      <button
                        key={hs.id}
                        type="button"
                        onClick={() => setActiveHotspotId(hs.id)}
                        style={{ left: `${hs.photoX}%`, top: `${hs.photoY}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border-2 font-extrabold shadow-md transition cursor-pointer ${
                          activeHotspot?.id === hs.id
                            ? 'border-[#FFF8E8] bg-[#28584C] text-[#FFF8E8] scale-110'
                            : 'border-[#243A36] bg-[#F8CC65] text-[#243A36] hover:scale-105'
                        }`}
                        aria-label={`Điểm chi tiết ${hs.label}`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EBD9B5] bg-[#FFFCF5] px-4 py-3">
              {effectiveMode === '3D' ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {CAMERA_VIEWS.map((view) => (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => setCameraPreset(view.id)}
                      className={`rounded-xl px-3 py-2 text-sm font-bold cursor-pointer ${
                        cameraPreset === view.id
                          ? 'bg-[#28584C] text-[#FFF8E8]'
                          : 'border border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] hover:bg-[#F5ECD8]'
                      }`}
                    >
                      {view.label}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-sm font-semibold text-[#58726B]">
                  Chạm các chấm số trên ảnh để đọc chi tiết hoa văn
                </span>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Phóng to hiện vật"
                  onClick={() => setZoomLevel((z) => Math.min(2.4, Number((z + 0.3).toFixed(2))))}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
                >
                  <ZoomIn className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Thu nhỏ hiện vật"
                  onClick={() => setZoomLevel((z) => Math.max(0.8, Number((z - 0.3).toFixed(2))))}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
                >
                  <ZoomOut className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCameraPreset('FRONT');
                    setZoomLevel(1);
                    setResetSignal((n) => n + 1);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#EBD9B5] bg-[#FFF8E8] px-3 text-sm font-bold text-[#243A36] hover:bg-[#F5ECD8] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Đặt lại góc nhìn</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right 35%: Readable Educational Metadata & Hotspots */}
          <div className="flex flex-col gap-4 overflow-y-auto p-5 sm:p-6">
            <div className="space-y-1.5 text-base text-[#3E5953]">
              <p>
                <strong className="text-[#243A36]">Niên đại:</strong> {artifact.era}
              </p>
              <p>
                <strong className="text-[#243A36]">Chất liệu:</strong> {artifact.material}
              </p>
            </div>

            <p className="v5-learning-body text-[#243A36]">{artifact.summary}</p>

            {/* Detail Hotspots Selector */}
            {artifact.hotspots.length > 0 && (
              <div className="rounded-2xl border border-[#EBD9B5] bg-[#FFF8E8] p-4">
                <p className="text-sm font-extrabold uppercase tracking-wide text-[#28584C]">
                  Chi tiết cần quan sát
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {artifact.hotspots.map((hs, idx) => (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => setActiveHotspotId(hs.id)}
                      className={`rounded-xl px-3 py-1.5 text-sm font-bold cursor-pointer ${
                        activeHotspot?.id === hs.id
                          ? 'bg-[#28584C] text-[#FFF8E8]'
                          : 'border border-[#EBD9B5] bg-white text-[#243A36] hover:bg-[#F5ECD8]'
                      }`}
                    >
                      {idx + 1}. {hs.label}
                    </button>
                  ))}
                </div>
                {activeHotspot && (
                  <p className="mt-3 text-base leading-relaxed text-[#243A36]">
                    {activeHotspot.description}
                  </p>
                )}
              </div>
            )}

            <div>
              <p className="text-sm font-extrabold uppercase tracking-wide text-[#28584C]">
                Đặc điểm nhận diện
              </p>
              <ul className="mt-2 space-y-2 text-base leading-relaxed text-[#3E5953]">
                {artifact.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#28584C]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-auto border-t border-[#EBD9B5] pt-3 text-sm font-medium text-[#58726B]">
              Nguồn học liệu: {artifact.sourceReference}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
