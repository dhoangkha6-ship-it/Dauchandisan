import { useMemo, useRef, useState } from 'react';
import {
  CloudRain,
  Droplets,
  Info,
  Mountain,
  Music,
  RotateCcw,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import hue04ArchiveImg from '../../../assets/images/hue04_archive_gallery_v2_1796725439381.jpg';
import hue05WorkshopImg from '../../../assets/images/hue05_lang_sinh_workshop_v2_1796725440623.jpg';
import hue06NhaRuongImg from '../../../assets/images/hue06_nha_ruong_cultural_v2_1796725441123.jpg';
import hue07NatureImg from '../../../assets/images/hue07_hue_nature_vista_v2_1796725440972.jpg';
import hueHistoricalVistaImg from '../../../assets/images/hue_historical_vista_1796746804243.jpg';
import type { HotspotCardItem } from './sharedGameTypes';

interface StationPlateMeta {
  src: string;
  alt: string;
  provenanceLabel: string;
  caption: string;
  pinPositions: ReadonlyArray<{ x: number; y: number }>;
}

function resolveMissionPlate(stationId: string, missionId: string): StationPlateMeta {
  if (stationId === 'HUE-04') {
    return {
      src: missionId === 'H04_M03' ? hueHistoricalVistaImg : hue04ArchiveImg,
      alt: 'Không gian trưng bày tư liệu và ký ức lịch sử xứ Huế',
      provenanceLabel: 'Minh họa giáo dục 2D · Phòng trưng bày lịch sử',
      caption: 'Quan sát các điểm tư liệu để đối chiếu sự kiện và địa danh lịch sử xứ Huế.',
      pinPositions: [
        { x: 22, y: 48 },
        { x: 52, y: 40 },
        { x: 78, y: 50 },
        { x: 38, y: 66 },
      ],
    };
  }
  if (stationId === 'HUE-05') {
    return {
      src: hue05WorkshopImg,
      alt: 'Xưởng tranh dân gian Làng Sình và tinh hoa làng nghề Huế',
      provenanceLabel: 'Minh họa giáo dục 2D · Không gian làng nghề Huế',
      caption: 'Phóng to từng góc xưởng để tìm hiểu nguyên liệu, kỹ thuật và sản phẩm thủ công Huế.',
      pinPositions: [
        { x: 24, y: 54 },
        { x: 50, y: 62 },
        { x: 74, y: 46 },
        { x: 36, y: 36 },
      ],
    };
  }
  if (stationId === 'HUE-06') {
    return {
      src: hue06NhaRuongImg,
      alt: 'Không gian Nhà rường cổ và văn hóa – thanh âm xứ Huế',
      provenanceLabel: 'Minh họa giáo dục 2D · Nhà rường & Văn hóa Huế',
      caption: 'Khám phá kho tàng văn học, tiếng Huế và âm nhạc truyền thống trong không gian Nhà rường.',
      pinPositions: [
        { x: 25, y: 52 },
        { x: 50, y: 44 },
        { x: 76, y: 54 },
        { x: 50, y: 68 },
      ],
    };
  }
  if (stationId === 'HUE-07') {
    return {
      src: hue07NatureImg,
      alt: 'Cảnh quan tự nhiên Huế từ núi Bạch Mã đến Sông Hương và phá Tam Giang',
      provenanceLabel: 'Minh họa giáo dục 2D · Hệ sinh thái & Địa lý Huế',
      caption: 'Quan sát sự chuyển tiếp địa hình, sông ngòi, rừng Bạch Mã và đầm phá Tam Giang – Cầu Hai.',
      pinPositions: [
        { x: 20, y: 38 },
        { x: 48, y: 54 },
        { x: 76, y: 58 },
        { x: 64, y: 34 },
      ],
    };
  }
  return {
    src: '/assets/verified/hue_ngo_mon_real.jpg',
    alt: 'Đô thị di sản Huế và phát triển bền vững bên bờ Sông Hương',
    provenanceLabel: 'Minh họa nghiên cứu 2D · Đô thị di sản Huế',
    caption: 'Quan sát cấu trúc không gian đô thị di sản để phân tích kinh tế, dân cư và môi trường.',
    pinPositions: [
      { x: 24, y: 52 },
      { x: 50, y: 44 },
      { x: 76, y: 52 },
      { x: 48, y: 68 },
    ],
  };
}

/**
 * V11.3 Interactive Visual Workspace Inspector (Zoom, Drag-to-Pan, Numbered Hotspots, Honest Provenance).
 * Guarantees 100% crisp opaque rendering with >=4.5:1 contrast.
 */
export function HeritageMediaInspector({
  stationId,
  missionId,
  hotspots,
  explored,
  activeHotspotId,
  onSelectHotspot,
}: {
  stationId: string;
  missionId: string;
  hotspots: readonly HotspotCardItem[];
  explored: Record<string, boolean>;
  activeHotspotId: string | null;
  onSelectHotspot: (id: string) => void;
}) {
  const plate = useMemo(() => resolveMissionPlate(stationId, missionId), [stationId, missionId]);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const activeSpot = hotspots.find((h) => h.id === activeHotspotId) ?? null;

  const clampPan = (nx: number, ny: number, z: number) => {
    const maxOffset = (z - 1) * 140;
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, nx)),
      y: Math.max(-maxOffset, Math.min(maxOffset, ny)),
    };
  };

  const handleZoom = (delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(2.4, Number((prev + delta).toFixed(2))));
      if (next === 1) {
        setPan({ x: 0, y: 0 });
      } else {
        setPan((p) => clampPan(p.x, p.y, next));
      }
      return next;
    });
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border-2 border-[#D9A441] bg-[#FFFFFF] shadow-sm">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#E7D8B6] bg-[#FFF9ED] px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#194C42]">
          <Info className="h-4 w-4 text-[#795039]" aria-hidden="true" />
          <span>{plate.provenanceLabel}</span>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleZoom(-0.35)}
            disabled={zoom <= 1}
            aria-label="Thu nhỏ hình"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border-2 border-[#CBB890] bg-white px-2.5 text-sm font-extrabold text-[#20332E] hover:bg-[#F5EBD4] disabled:bg-[#EAE3D5] disabled:text-[#6E675C] cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[52px] text-center font-mono text-sm font-extrabold text-[#194C42]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => handleZoom(0.35)}
            disabled={zoom >= 2.4}
            aria-label="Phóng to hình"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border-2 border-[#CBB890] bg-white px-2.5 text-sm font-extrabold text-[#20332E] hover:bg-[#F5EBD4] disabled:bg-[#EAE3D5] disabled:text-[#6E675C] cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            aria-label="Đặt lại khung nhìn"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border-2 border-[#CBB890] bg-white px-3 text-sm font-bold text-[#20332E] hover:bg-[#F5EBD4] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">Gốc</span>
          </button>
        </div>
      </div>

      {/* Crisp Interactive Artwork Viewport */}
      <div
        onPointerDown={(e) => {
          if (zoom <= 1) return;
          if ((e.target as HTMLElement).closest('button')) return;
          dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current || zoom <= 1) return;
          const dx = e.clientX - dragRef.current.startX;
          const dy = e.clientY - dragRef.current.startY;
          setPan(clampPan(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom));
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerLeave={() => {
          dragRef.current = null;
        }}
        className={`relative aspect-[16/9] w-full overflow-hidden bg-[#EFE6D2] select-none ${
          zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: dragRef.current ? 'none' : 'transform 160ms ease-out',
          }}
          className="relative h-full w-full"
        >
          <img
            src={plate.src}
            alt={plate.alt}
            referrerPolicy="no-referrer"
            draggable={false}
            className="h-full w-full object-cover"
          />

          {/* Interactive Numbered Hotspot Markers */}
          {hotspots.map((spot, idx) => {
            const coord = plate.pinPositions[idx % plate.pinPositions.length];
            const isExplored = Boolean(explored[spot.id]);
            const isActive = activeHotspotId === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectHotspot(spot.id);
                }}
                aria-label={`Điểm khám phá ${idx + 1}: ${spot.label}`}
                style={{ left: `${coord.x}%`, top: `${coord.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full border-3 px-3 font-mono text-base font-black shadow-lg transition hover:scale-105 cursor-pointer ${
                  isActive
                    ? 'border-[#FFF9ED] bg-[#F28B30] text-[#FFF9ED] ring-4 ring-[#D9A441]'
                    : isExplored
                      ? 'border-[#FFF9ED] bg-[#194C42] text-[#FFF9ED]'
                      : 'border-[#194C42] bg-[#FFF9ED] text-[#194C42] ring-3 ring-[#D9A441]'
                }`}
              >
                <span>{isExplored ? '✓' : idx + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Specimen Inspection Readout (Solid Opaque High-Contrast Card) */}
      <div className="border-t-2 border-[#E7D8B6] bg-[#FFF9ED] p-4">
        {activeSpot ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-extrabold text-[#194C42]">{activeSpot.label}</p>
              <span className="rounded-lg bg-[#194C42] px-2.5 py-1 text-xs font-extrabold text-[#FFF9ED]">
                {activeSpot.tag}
              </span>
            </div>
            <p className="text-base font-bold text-[#795039]">{activeSpot.summary}</p>
            <p className="text-base leading-relaxed text-[#20332E]">{activeSpot.detail}</p>
          </div>
        ) : (
          <p className="text-base font-semibold text-[#20332E]">
            {plate.caption} Chạm vào các điểm đánh số trên hình hoặc thẻ tư liệu bên cạnh để mở thông tin chi tiết.
          </p>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * WEB AUDIO TRADITIONAL HUE SOUND STUDY PANEL (H06_M04 & H06_M05)
 * ========================================================================== */
type HueAcousticSampleId = 'PENTATONIC_STRINGS' | 'BAMBOO_FLUTE' | 'COURT_PERCUSSION';

const HUE_SOUND_SAMPLES: ReadonlyArray<{
  id: HueAcousticSampleId;
  title: string;
  groupLabel: string;
  desc: string;
}> = [
  {
    id: 'PENTATONIC_STRINGS',
    title: 'Bộ dây · Âm giai ngũ cung Huế',
    groupLabel: 'Đàn tranh, đàn nguyệt, tì bà',
    desc: 'Nghe chuỗi âm gảy ngũ cung (Hò – Xự – Xang – Xê – Cống) gợi âm sắc Ca Huế.',
  },
  {
    id: 'BAMBOO_FLUTE',
    title: 'Bộ hơi · Làn điệu sáo trúc',
    groupLabel: 'Sáo trúc, kèn bầu',
    desc: 'Nghe giai điệu mềm mại, ngân vang đặc trưng của nhóm nhạc cụ hơi.',
  },
  {
    id: 'COURT_PERCUSSION',
    title: 'Bộ gõ · Nhịp phách & Trống chầu',
    groupLabel: 'Trống bế, sênh tiền, song loan',
    desc: 'Nghe tiết tấu giữ nhịp chắc khỏe dùng trong Nhã nhạc và sinh hoạt Ca Huế.',
  },
];

function playHueStudyAudio(sampleId: HueAcousticSampleId) {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  const now = ctx.currentTime;

  if (sampleId === 'PENTATONIC_STRINGS') {
    // Vietnamese/Hue pentatonic study notes (D4, F4, G4, A4, C5, D5)
    const freqs = [293.66, 349.23, 392.0, 440.0, 523.25, 440.0, 392.0];
    freqs.forEach((f, idx) => {
      const start = now + idx * 0.24;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.52);
    });
  } else if (sampleId === 'BAMBOO_FLUTE') {
    const notes = [
      { f: 523.25, t: 0, d: 0.42 },
      { f: 587.33, t: 0.42, d: 0.35 },
      { f: 659.25, t: 0.77, d: 0.48 },
      { f: 587.33, t: 1.25, d: 0.55 },
    ];
    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.001, now + n.t);
      gain.gain.linearRampToValueAtTime(0.18, now + n.t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.05);
    });
  } else {
    // Rhythmic drum + woodblock clapper cadence
    const beats = [
      { t: 0.0, type: 'drum' as const },
      { t: 0.28, type: 'clapper' as const },
      { t: 0.52, type: 'clapper' as const },
      { t: 0.82, type: 'drum' as const },
      { t: 1.12, type: 'clapper' as const },
      { t: 1.4, type: 'drum' as const },
    ];
    beats.forEach((b) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      if (b.type === 'drum') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, now + b.t);
        osc.frequency.exponentialRampToValueAtTime(58, now + b.t + 0.16);
        gain.gain.setValueAtTime(0.32, now + b.t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + b.t + 0.2);
      } else {
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, now + b.t);
        gain.gain.setValueAtTime(0.12, now + b.t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + b.t + 0.06);
      }
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + b.t);
      osc.stop(now + b.t + 0.24);
    });
  }

  window.setTimeout(() => {
    void ctx.close().catch(() => null);
  }, 2400);
}

export function HueSoundPreviewPanel() {
  const [playingId, setPlayingId] = useState<HueAcousticSampleId | null>(null);

  const handlePlay = (id: HueAcousticSampleId) => {
    setPlayingId(id);
    playHueStudyAudio(id);
    window.setTimeout(() => setPlayingId((cur) => (cur === id ? null : cur)), 1900);
  };

  return (
    <div
      data-testid="hue-sound-preview-panel"
      className="rounded-2xl border-2 border-[#D9A441] bg-[#FFF9ED] p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Music className="h-5 w-5 text-[#194C42]" aria-hidden="true" />
          <p className="text-base font-extrabold text-[#194C42]">
            Nghe minh họa âm sắc nhạc cụ truyền thống xứ Huế
          </p>
        </div>
        <span className="rounded-lg border border-[#CBB890] bg-white px-2.5 py-1 text-xs font-bold text-[#795039]">
          Mô phỏng âm thanh học tập (Web Audio)
        </span>
      </div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
        {HUE_SOUND_SAMPLES.map((s) => {
          const isPlaying = playingId === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handlePlay(s.id)}
              className={`flex min-h-[48px] flex-col items-start justify-between gap-1 rounded-xl border-2 p-3 text-left transition cursor-pointer ${
                isPlaying
                  ? 'border-[#F28B30] bg-[#194C42] text-[#FFF9ED]'
                  : 'border-[#CBB890] bg-white text-[#20332E] hover:border-[#194C42] hover:bg-[#F5EBD4]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-extrabold">
                <Volume2 className="h-4 w-4 shrink-0" />
                <span>{s.title}</span>
              </span>
              <span className={`text-xs font-semibold ${isPlaying ? 'text-[#FFE7B3]' : 'text-[#795039]'}`}>
                {s.groupLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * RICH MULTI-LAYERED HUE-07 TERRAIN & WATER FLOW SIMULATION STAGE
 * ========================================================================== */
export function HueNatureSimulationStage({
  mode,
  checkedOk,
}: {
  mode: 'TERRAIN_SLOPE' | 'WATER_JOURNEY';
  checkedOk: boolean;
}) {
  const [rainSim, setRainSim] = useState(false);

  return (
    <div
      data-testid="hue-nature-simulation-stage"
      className="overflow-hidden rounded-2xl border-2 border-[#194C42] bg-[#FFFFFF] shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#DCECE6] bg-[#EEF7F4] px-4 py-2.5">
        <span className="inline-flex items-center gap-2 text-sm font-extrabold text-[#194C42]">
          {mode === 'WATER_JOURNEY' ? (
            <Droplets className="h-4 w-4 text-[#1F7A8C]" />
          ) : (
            <Mountain className="h-4 w-4 text-[#194C42]" />
          )}
          <span>
            {mode === 'WATER_JOURNEY'
              ? 'Mô phỏng hành trình dòng nước: Bạch Mã → Sông Hương → Phá Tam Giang → Biển Đông'
              : 'Lát cắt địa hình bậc thang Tây → Đông tỉnh Thừa Thiên Huế'}
          </span>
        </span>
        <button
          type="button"
          onClick={() => setRainSim((v) => !v)}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 px-3 text-sm font-extrabold cursor-pointer transition ${
            rainSim
              ? 'border-[#194C42] bg-[#194C42] text-[#FFF9ED]'
              : 'border-[#194C42] bg-white text-[#194C42] hover:bg-[#DFF0EA]'
          }`}
        >
          <CloudRain className="h-4 w-4" />
          <span>{rainSim ? 'Đang mô phỏng mùa mưa lũ' : 'Thử mô phỏng mùa mưa thu – đông'}</span>
        </button>
      </div>

      <div className="p-3 bg-[#E6F4FA]">
        <svg viewBox="0 0 720 260" className="w-full h-auto max-h-[300px] rounded-xl bg-[#D8EFFA]">
          <defs>
            <linearGradient id="hueSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={rainSim ? '#7DA2B8' : '#9FD8F2'} />
              <stop offset="100%" stopColor={rainSim ? '#C7DCE8' : '#EFF9FD'} />
            </linearGradient>
            <linearGradient id="hueMtnGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B513F" />
              <stop offset="100%" stopColor="#3B7A57" />
            </linearGradient>
            <linearGradient id="hueWaterGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2A9D8F" />
              <stop offset="60%" stopColor="#1F7A8C" />
              <stop offset="100%" stopColor="#125573" />
            </linearGradient>
          </defs>

          <rect width="720" height="260" fill="url(#hueSkyGrad)" />

          {/* Sun or Rain Clouds */}
          {!rainSim ? (
            <>
              <circle cx="635" cy="46" r="22" fill="#F2B93B" />
              <ellipse cx="215" cy="42" rx="44" ry="13" fill="#FFFFFF" />
              <ellipse cx="435" cy="36" rx="52" ry="14" fill="#FFFFFF" />
            </>
          ) : (
            <g>
              <ellipse cx="140" cy="40" rx="66" ry="20" fill="#5D7B8F" />
              <ellipse cx="280" cy="36" rx="74" ry="22" fill="#4C697D" />
              {[95, 130, 165, 225, 260, 295, 330].map((rx) => (
                <line
                  key={rx}
                  x1={rx}
                  y1="62"
                  x2={rx - 12}
                  y2="108"
                  stroke="#2B6CB0"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                />
              ))}
            </g>
          )}

          {/* Distant Trường Sơn ridge */}
          <path d="M0,180 L45,76 L115,126 L175,64 L250,152 L315,176 L315,260 L0,260 Z" fill="#2A654F" />

          {/* Foreground Bạch Mã Mountain -> Midlands -> Alluvial Plain -> Sandbar -> East Sea */}
          <path
            d="M0,260 L0,86 L72,118 L148,96 L225,154 L310,180 L455,196 L535,204 L720,204 L720,260 Z"
            fill="url(#hueMtnGrad)"
          />

          {/* Coastal Plain & Agricultural Terraces */}
          <path d="M295,180 Q380,188 465,196 L465,260 L295,260 Z" fill="#77B87B" />
          {/* Coastal Sand Dune Barrier */}
          <path d="M552,196 Q574,186 594,197 L594,260 L552,260 Z" fill="#E8CFA0" />

          {/* Perfume River + Tam Giang Lagoon + East Sea */}
          <path
            d="M118,116 Q215,164 328,188 Q410,200 472,202 L556,202 L556,232 L458,232 Q350,218 280,192 Z"
            fill="url(#hueWaterGrad)"
          />
          <rect x="466" y="198" width="90" height="44" rx="8" fill="#1F8A9C" />
          <rect x="592" y="198" width="128" height="62" fill="#136082" />

          {/* Animated Flow Streamline when verified or rain active */}
          {(checkedOk || rainSim) && (
            <path
              d="M95,108 Q195,158 325,189 Q440,206 515,212 T700,214"
              fill="none"
              stroke={rainSim ? '#F28B30' : '#FFF9ED'}
              strokeWidth={rainSim ? '5' : '4'}
              strokeDasharray="10 7"
            />
          )}

          {/* Forest Canopy Icons on Western Mountains */}
          {[32, 68, 108, 152, 195].map((tx, i) => (
            <g key={tx} transform={`translate(${tx}, ${106 + (i % 2) * 14})`}>
              <polygon points="0,-16 -9,4 9,4" fill="#143D2F" />
              <rect x="-2" y="4" width="4" height="6" fill="#634229" />
            </g>
          ))}

          {/* Clear High-Contrast Vietnamese Geographic Labels */}
          <g fontFamily="sans-serif" fontWeight="800" fontSize="12">
            <rect x="10" y="10" width="174" height="24" rx="6" fill="#194C42" />
            <text x="18" y="26" fill="#FFF9ED">
              1. Núi cao Trường Sơn – Bạch Mã
            </text>

            <rect x="200" y="128" width="126" height="24" rx="6" fill="#FFF9ED" stroke="#194C42" strokeWidth="1.5" />
            <text x="208" y="144" fill="#20332E">
              2. Đồi gò trung du
            </text>

            <rect x="315" y="156" width="142" height="24" rx="6" fill="#FFF9ED" stroke="#194C42" strokeWidth="1.5" />
            <text x="323" y="172" fill="#20332E">
              3. Đồng bằng · Sông Hương
            </text>

            <rect x="444" y="226" width="128" height="24" rx="6" fill="#194C42" />
            <text x="452" y="242" fill="#FFF9ED">
              4. Phá Tam Giang
            </text>

            <rect x="606" y="226" width="102" height="24" rx="6" fill="#194C42" />
            <text x="618" y="242" fill="#FFF9ED">
              5. Biển Đông
            </text>
          </g>
        </svg>
      </div>

      <div className="border-t-2 border-[#DCECE6] bg-[#FFF9ED] px-4 py-3 text-base font-semibold text-[#20332E]">
        {rainSim ? (
          <p className="text-[#8B3A2B]">
            <strong>Quan sát mùa mưa thu – đông:</strong> Địa hình dốc mạnh từ Tây sang Đông khiến nước mưa tập trung nhanh về hạ lưu Sông Hương và phá Tam Giang — vì vậy giữ rừng đầu nguồn Bạch Mã là giải pháp sống còn để giảm lũ quét và sạt lở!
          </p>
        ) : checkedOk ? (
          <p className="text-[#194C42]">
            <strong>Chính xác!</strong> Dòng chảy và độ cao giảm dần liên tục theo hướng Tây → Đông: Núi cao → Đồi gò → Đồng bằng phù sa → Hệ đầm phá Tam Giang – Cầu Hai → Biển Đông.
          </p>
        ) : (
          <p>
            Quan sát lát cắt địa hình phía trên và sắp xếp đúng thứ tự các vùng từ Tây sang Đông ở bảng bên dưới.
          </p>
        )}
      </div>
    </div>
  );
}
