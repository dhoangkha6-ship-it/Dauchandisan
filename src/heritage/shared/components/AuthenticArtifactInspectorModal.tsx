import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Eye,
  Images,
  Info,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  getStationEducationalGallery,
  STATION_VERIFIED_BACKDROPS,
  type CuratedAssetEntry,
} from '../../../world/assets/dauChanAssetCatalog';

interface HotspotPoint {
  id: string;
  xPct: number;
  yPct: number;
  label: string;
  detail: string;
}

export interface AuthenticArtifactInspectorModalProps {
  stationId: string;
  stationTitle: string;
  initialAssetId?: string;
  customItems?: readonly CuratedAssetEntry[];
  onClose: () => void;
}

function buildEducationalHotspots(asset: CuratedAssetEntry): HotspotPoint[] {
  return [
    {
      id: `${asset.assetId}_hs1`,
      xPct: 32,
      yPct: 44,
      label: 'Chi tiết kiến trúc / hiện vật',
      detail: asset.caption,
    },
    {
      id: `${asset.assetId}_hs2`,
      xPct: 68,
      yPct: 58,
      label: 'Bối cảnh không gian & tư liệu',
      detail:
        asset.missionIds && asset.missionIds.length > 0
          ? `Tư liệu đối chiếu phục vụ trực tiếp cho các nhiệm vụ: ${asset.missionIds.join(', ')}.`
          : `Ảnh tư liệu địa danh thực tế thuộc trạm ${asset.stationId ?? 'Huế'}.`,
    },
  ];
}

/**
 * V17.0 FINAL — Authentic 2D Artifact & Historical Resource Zoom + Hotspot Inspector.
 * - Uses verified photographs from `src/dauchandisan/04 hoc lieu 45 nhiem vu/` and `03 boi canh 8 tram/`.
 * - Replaces any fake 3D geometric boxes with crisp zoomable 2D archival media inspection.
 */
export function AuthenticArtifactInspectorModal({
  stationId,
  stationTitle,
  initialAssetId,
  customItems,
  onClose,
}: AuthenticArtifactInspectorModalProps) {
  const gallery = useMemo<CuratedAssetEntry[]>(() => {
    if (customItems && customItems.length > 0) {
      return [...customItems];
    }
    const edu = [...getStationEducationalGallery(stationId)];
    const backdrop = STATION_VERIFIED_BACKDROPS[stationId];
    if (backdrop && !edu.some((item) => item.originalPath === backdrop.originalPath)) {
      edu.unshift(backdrop);
    }
    return edu;
  }, [stationId, customItems]);

  const [selectedId, setSelectedId] = useState<string>(
    initialAssetId && gallery.some((g) => g.assetId === initialAssetId)
      ? initialAssetId
      : (gallery[0]?.assetId ?? ''),
  );
  const [zoom, setZoom] = useState<number>(1);
  const [showHotspots, setShowHotspots] = useState<boolean>(true);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);

  const activeAsset = gallery.find((g) => g.assetId === selectedId) ?? gallery[0] ?? null;
  const hotspots = useMemo(
    () => (activeAsset ? buildEducationalHotspots(activeAsset) : []),
    [activeAsset],
  );
  const activeHotspot = hotspots.find((h) => h.id === activeHotspotId) ?? hotspots[0] ?? null;

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tư liệu học tập thật — ${stationTitle}`}
      data-testid={`authentic-artifact-inspector-${stationId}`}
      className="fixed inset-0 z-[110] flex h-[100dvh] w-screen items-center justify-center bg-[#142722]/75 p-3 sm:p-5"
    >
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border-2 border-[#D8B467] bg-[#FFFCF5] text-[#1E3B33] shadow-2xl">
        {/* Header */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E7D8B6] bg-[#1E4B3E] px-5 py-3.5 text-[#FFF9EC]">
          <div className="flex items-center gap-2.5">
            <Images className="h-5 w-5 text-[#F8CC65]" />
            <div>
              <p className="text-[11px] font-bold tracking-wide text-[#F8CC65] uppercase">
                TƯ LIỆU ĐỐI CHIẾU &amp; HỌC LIỆU THẬT · {stationId}
              </p>
              <h2 className="font-display text-lg font-black leading-tight sm:text-xl">
                {stationTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            data-testid="authentic-inspector-close-btn"
            onClick={onClose}
            aria-label="Đóng trình xem tư liệu"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Main Content */}
        <div className="grid flex-1 gap-4 overflow-y-auto p-4 sm:p-5 lg:grid-cols-12">
          {/* Interactive Zoomable 2D Viewer */}
          <div className="flex flex-col gap-3 lg:col-span-8">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border-2 border-[#DFCCA3] bg-[#13221D] shadow-inner">
              {activeAsset ? (
                <div className="relative flex h-full w-full items-center justify-center overflow-auto">
                  <div
                    className="relative h-full w-full transition-transform duration-200 ease-out"
                    style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                  >
                    <img
                      src={activeAsset.publicUrl}
                      alt={activeAsset.title}
                      data-testid="authentic-inspector-main-image"
                      className="h-full w-full object-contain"
                    />
                    {showHotspots &&
                      hotspots.map((hs, idx) => {
                        const isSelected = activeHotspot?.id === hs.id;
                        return (
                          <button
                            key={hs.id}
                            type="button"
                            data-testid={`artifact-hotspot-${idx + 1}`}
                            onClick={() => setActiveHotspotId(hs.id)}
                            style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 font-mono text-xs font-black shadow-lg transition ${
                              isSelected
                                ? 'scale-110 border-white bg-[#B45309] text-white'
                                : 'border-[#F8CC65] bg-[#1E4B3E]/90 text-[#F8CC65] hover:scale-105'
                            }`}
                            title={hs.label}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                  </div>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-sm font-semibold text-[#FFF8E8]">
                  Chưa có ảnh tư liệu cho trạm này.
                </div>
              )}

              {/* Zoom & Hotspot Controls Bar */}
              <div className="absolute right-3 bottom-3 z-10 flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#142722]/88 px-2.5 py-1.5 text-white backdrop-blur-xs">
                <button
                  type="button"
                  data-testid="artifact-zoom-out"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                  disabled={zoom <= 1}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-white/15 disabled:opacity-40"
                  aria-label="Thu nhỏ ảnh"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[44px] text-center font-mono text-xs font-bold text-[#F8CC65]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  data-testid="artifact-zoom-in"
                  onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))))}
                  disabled={zoom >= 2.5}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-white/15 disabled:opacity-40"
                  aria-label="Phóng to ảnh"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-white/15"
                  aria-label="Đặt lại tỷ lệ 100%"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <span className="mx-1 h-4 w-px bg-white/20" />
                <button
                  type="button"
                  onClick={() => setShowHotspots((v) => !v)}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-bold ${
                    showHotspots ? 'bg-[#F8CC65] text-[#1E3B33]' : 'hover:bg-white/15'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Điểm soi</span>
                </button>
              </div>
            </div>

            {/* Thumbnail Strip */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {gallery.map((item) => {
                const selected = activeAsset?.assetId === item.assetId;
                return (
                  <button
                    key={item.assetId}
                    type="button"
                    data-testid={`artifact-thumb-${item.assetId}`}
                    onClick={() => {
                      setSelectedId(item.assetId);
                      setZoom(1);
                      setActiveHotspotId(null);
                    }}
                    className={`group relative h-18 w-28 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                      selected
                        ? 'border-[#1E4B3E] ring-2 ring-[#F8CC65]'
                        : 'border-[#E5D5B2] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={item.publicUrl}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 truncate bg-[#142722]/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Info & Hotspot Panel */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E7D8B6] bg-[#FFF8E8] p-4 lg:col-span-4">
            {activeAsset && (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-extrabold text-[#166534]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Ảnh tư liệu thực tế</span>
                  </span>
                  <span className="rounded-lg bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                    {activeAsset.functionalType === 'EDUCATIONAL_RESOURCE'
                      ? 'Học liệu nhiệm vụ'
                      : activeAsset.functionalType === 'MAP_REFERENCE'
                        ? 'Bản đồ tư liệu'
                        : 'Bối cảnh địa danh'}
                  </span>
                </div>

                <h3 className="font-display text-lg font-black text-[#1E3B33]">
                  {activeAsset.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#355349]">{activeAsset.caption}</p>

                {activeHotspot && (
                  <div className="rounded-xl border border-[#DFCCA3] bg-white p-3">
                    <p className="inline-flex items-center gap-1.5 text-xs font-black text-[#9C2824] uppercase">
                      <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                      <span>{activeHotspot.label}</span>
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#243A36]">
                      {activeHotspot.detail}
                    </p>
                  </div>
                )}

                {activeAsset.missionIds && activeAsset.missionIds.length > 0 && (
                  <div className="rounded-xl border border-[#C8E4D6] bg-[#EEF8F3] p-3">
                    <p className="text-[11px] font-extrabold text-[#1E4B3E] uppercase">
                      Liên kết nhiệm vụ GDĐP
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {activeAsset.missionIds.map((mid) => (
                        <span
                          key={mid}
                          className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-bold text-[#1E4B3E] shadow-2xs"
                        >
                          {mid}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {stationId === 'HUE-08' && (
                  <div className="mt-auto rounded-xl border border-[#F5D08B] bg-[#FFFDF2] p-3 text-xs text-[#7C4D0B]">
                    <p className="inline-flex items-center gap-1 font-extrabold">
                      <Info className="h-3.5 w-3.5" />
                      <span>Ghi chú tài nguyên Trạm 08</span>
                    </p>
                    <p className="mt-1 leading-relaxed">
                      Hiện đang sử dụng bộ ảnh thực tế Công viên &amp; Đình Thương Bạc (03 bối cảnh 8 trạm). Bộ học liệu riêng thư mục <code>tram 8</code> đang chờ bổ sung (NEED_ASSET).
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}
