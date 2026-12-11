import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Brush,
  CheckCircle2,
  Compass,
  Music2,
  Puzzle,
  RotateCcw,
  Search,
  Sparkles,
  Stamp,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getV21MissionAsset } from '../../../world/v21AssetPipeline';

/**
 * MASTER PROMPT V24.0 §23–§25 — 8 Tactile Canvas 2D Gameplay Archetypes covering ALL 45 Missions:
 * 1. ARCHAEOLOGY_BRUSH_DIG      (H01_M01, H01_M04, H01_M05): Brush away layered soil mask to excavate artifact
 * 2. ARTIFACT_PUZZLE_RESTORE    (H01_M02, H01_M03): Rotate & snap 4 real artifact photo shards into place
 * 3. CITADEL_MAP_3_RINGS        (H03_M01, H02_M01, H02_M02): Pan/zoom archival map & label 3 concentric rings
 * 4. WOODBLOCK_PRINT_STUDIO     (H05_M01..H05_M06): 4-step Làng Sình woodblock ink & dó paper printing studio
 * 5. MUSIC_INSTRUMENT_STAGE     (H03_M05, H06_M01..H06_M06): Pentatonic Ca Huế / Nhã nhạc rhythm & instrument stage
 * 6. GEOGRAPHY_TERRAIN_LAB      (H07_M01..H07_M06): Elevation & mangrove barrier water-flow simulator
 * 7. CITY_PLANNING_GRID         (H08_M01..H08_M06): Future Hue sustainable heritage city tile builder
 * 8. ARTIFACT_MAGNIFIER_LAB     (Remaining missions): Movable 2.2x optical magnifying loupe on real artifacts
 */
export type CanvasMissionArchetype =
  | 'ARCHAEOLOGY_BRUSH_DIG'
  | 'ARTIFACT_PUZZLE_RESTORE'
  | 'CITADEL_MAP_3_RINGS'
  | 'WOODBLOCK_PRINT_STUDIO'
  | 'MUSIC_INSTRUMENT_STAGE'
  | 'GEOGRAPHY_TERRAIN_LAB'
  | 'CITY_PLANNING_GRID'
  | 'ARTIFACT_MAGNIFIER_LAB';

export interface CanvasMissionHotspot {
  id: string;
  label: string;
  detail: string;
  nx: number;
  ny: number;
  ringSlot?: 'OUTER' | 'MIDDLE' | 'INNER';
  freqHz?: number;
}

export function resolveMissionCanvasArchetype(missionId: string): CanvasMissionArchetype {
  if (missionId === 'H01_M01' || missionId === 'H01_M04' || missionId === 'H01_M05') {
    return 'ARCHAEOLOGY_BRUSH_DIG';
  }
  if (missionId === 'H01_M02' || missionId === 'H01_M03') {
    return 'ARTIFACT_PUZZLE_RESTORE';
  }
  if (missionId === 'H03_M01' || missionId === 'H02_M01' || missionId === 'H02_M02') {
    return 'CITADEL_MAP_3_RINGS';
  }
  if (missionId.startsWith('H05_')) {
    return 'WOODBLOCK_PRINT_STUDIO';
  }
  if (missionId === 'H03_M05' || missionId.startsWith('H06_')) {
    return 'MUSIC_INSTRUMENT_STAGE';
  }
  if (missionId.startsWith('H07_')) {
    return 'GEOGRAPHY_TERRAIN_LAB';
  }
  if (missionId.startsWith('H08_')) {
    return 'CITY_PLANNING_GRID';
  }
  return 'ARTIFACT_MAGNIFIER_LAB';
}

function getHotspotsForMission(missionId: string, archetype: CanvasMissionArchetype): CanvasMissionHotspot[] {
  if (archetype === 'CITADEL_MAP_3_RINGS') {
    if (missionId === 'H03_M01') {
      return [
        {
          id: 'RING_KINH_THANH',
          label: 'Kinh thành Huế (Vòng ngoài)',
          detail: 'Vòng thành phòng thủ chu vi gần 10 km bao bọc bởi hào nước và 10 cửa đường bộ.',
          nx: 0.21,
          ny: 0.24,
          ringSlot: 'OUTER',
        },
        {
          id: 'RING_HOANG_THANH',
          label: 'Hoàng thành Huế (Vòng giữa)',
          detail: 'Khu vực cử hành nghi lễ triều chính, mở cửa từ Ngọ Môn dẫn vào Điện Thái Hòa.',
          nx: 0.5,
          ny: 0.65,
          ringSlot: 'MIDDLE',
        },
        {
          id: 'RING_TU_CAM_THANH',
          label: 'Tử Cấm Thành (Vòng trong)',
          detail: 'Không gian sinh hoạt và làm việc riêng tư của Hoàng đế và Hoàng gia triều Nguyễn.',
          nx: 0.5,
          ny: 0.44,
          ringSlot: 'INNER',
        },
      ];
    }
    return [
      {
        id: 'ZONE_A',
        label: 'Châu Ô – Châu Lý (1306)',
        detail: 'Vùng đất lịch sử gắn với cuộc hôn nhân Huyền Trân Công chúa, mở đầu tên gọi Thuận Hóa.',
        nx: 0.28,
        ny: 0.34,
        ringSlot: 'OUTER',
      },
      {
        id: 'ZONE_B',
        label: 'Phủ Phú Xuân – Sông Hương',
        detail: 'Trung tâm chính trị, văn hóa bên dòng sông Hương từ thời các chúa Nguyễn đến Tây Sơn.',
        nx: 0.54,
        ny: 0.54,
        ringSlot: 'MIDDLE',
      },
      {
        id: 'ZONE_C',
        label: 'Cố đô Huế thống nhất',
        detail: 'Nơi hội tụ tinh hoa kiến trúc, sử liệu và truyền thống văn hiến miền Trung.',
        nx: 0.72,
        ny: 0.38,
        ringSlot: 'INNER',
      },
    ];
  }

  if (archetype === 'MUSIC_INSTRUMENT_STAGE') {
    return [
      {
        id: 'inst_dan_bau',
        label: 'Đàn bầu',
        detail: 'Nhạc cụ độc huyền ngân vang sâu lắng, tiêu biểu cho âm sắc Ca Huế trên sông Hương.',
        nx: 0.18,
        ny: 0.72,
        freqHz: 261.63,
      },
      {
        id: 'inst_dan_tranh',
        label: 'Đàn tranh 16 dây',
        detail: 'Âm thanh trong trẻo như dòng nước chảy, giữ vai trò giai điệu trong dàn Tiểu nhạc.',
        nx: 0.36,
        ny: 0.66,
        freqHz: 293.66,
      },
      {
        id: 'inst_dan_nguyet',
        label: 'Đàn nguyệt',
        detail: 'Thùng đàn tròn như mặt trăng, điểm nhịp trầm ấm trong Nhã nhạc và Ca Huế.',
        nx: 0.54,
        ny: 0.72,
        freqHz: 329.63,
      },
      {
        id: 'inst_sao_truc',
        label: 'Sáo trúc',
        detail: 'Nhạc cụ hơi thanh thoát, tạo nét bay bổng cho các làn điệu Hò, Lí xứ Huế.',
        nx: 0.72,
        ny: 0.64,
        freqHz: 392.0,
      },
      {
        id: 'inst_trong_ban',
        label: 'Trống bản & Phách',
        detail: 'Giữ trường canh và nhịp phách chuẩn mực trong dàn Đại nhạc cung đình.',
        nx: 0.86,
        ny: 0.74,
        freqHz: 440.0,
      },
    ];
  }

  if (archetype === 'GEOGRAPHY_TERRAIN_LAB') {
    return [
      {
        id: 'geo_mountain',
        label: 'Dãy Trường Sơn (Tây)',
        detail: 'Độ cao > 1.000m, rừng phòng hộ đầu nguồn điều tiết nước cho các sông Huế.',
        nx: 0.16,
        ny: 0.34,
      },
      {
        id: 'geo_hills',
        label: 'Vùng gò đồi trung du',
        detail: 'Chuyển tiếp đất đỏ vàng, phát triển rừng trồng và cây đặc sản địa phương.',
        nx: 0.38,
        ny: 0.5,
      },
      {
        id: 'geo_plain',
        label: 'Đồng bằng sông Hương',
        detail: 'Phù sa màu mỡ, nơi tập trung dân cư, đô thị di sản và ruộng lúa truyền thống.',
        nx: 0.62,
        ny: 0.62,
      },
      {
        id: 'geo_lagoon',
        label: 'Rú Chá – Phá Tam Giang',
        detail: 'Hệ đầm phá nước lợ lớn nhất Đông Nam Á, rừng ngập mặn bảo vệ bờ biển khỏi bão.',
        nx: 0.84,
        ny: 0.7,
      },
    ];
  }

  if (archetype === 'CITY_PLANNING_GRID') {
    return [
      { id: 'slot_1', label: 'Ven sông Hương (Tây)', detail: 'Khu vực cảnh quan di sản ven bờ bắc', nx: 0.22, ny: 0.42 },
      { id: 'slot_2', label: 'Công viên Thương Bạc', detail: 'Không gian sinh hoạt cộng đồng trung tâm', nx: 0.5, ny: 0.38 },
      { id: 'slot_3', label: 'Phố đi bộ xanh', detail: 'Tuyến kết nối xe đạp & giao thông không khói', nx: 0.78, ny: 0.44 },
      { id: 'slot_4', label: 'Không gian học tập số', detail: 'Thư viện mở & triển lãm di sản tương tác', nx: 0.32, ny: 0.72 },
      { id: 'slot_5', label: 'Vườn cây bản địa', detail: 'Tăng độ che phủ xanh & chống ngập đô thị', nx: 0.68, ny: 0.72 },
    ];
  }

  return [
    {
      id: 'clue_1',
      label: 'Chi tiết chất liệu & hình khối',
      detail: 'Quan sát kỹ bề mặt, đường nét chế tác và vật liệu bản địa trên tư liệu thực tế.',
      nx: 0.28,
      ny: 0.38,
    },
    {
      id: 'clue_2',
      label: 'Dấu ấn lịch sử – văn hóa Huế',
      detail: 'Điểm nhận diện niên đại, hoa văn hoặc không gian gắn với lịch sử Thừa Thiên Huế.',
      nx: 0.54,
      ny: 0.52,
    },
    {
      id: 'clue_3',
      label: 'Giá trị bảo tồn hôm nay',
      detail: 'Ý nghĩa giáo dục di sản và trách nhiệm gìn giữ cho thế hệ trẻ.',
      nx: 0.75,
      ny: 0.36,
    },
  ];
}

const CITY_BRUSHES = [
  { id: 'HERITAGE', label: 'Bảo tồn di sản', color: '#D9A441' },
  { id: 'GREEN', label: 'Công viên xanh', color: '#2F855A' },
  { id: 'TRANSIT', label: 'Giao thông sạch', color: '#0284C7' },
  { id: 'SMART', label: 'Học tập số', color: '#7C3AED' },
] as const;

type CityBrushId = (typeof CITY_BRUSHES)[number]['id'];

const WOODBLOCK_STEPS = [
  { step: 1, label: '1. Chọn mộc bản gỗ mít' },
  { step: 2, label: '2. Phủ màu tự nhiên' },
  { step: 3, label: '3. Đặt giấy dó quét điệp' },
  { step: 4, label: '4. Chà xơ mướp & In tranh' },
] as const;

function playPentatonicTone(freqHz: number) {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freqHz, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.65);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.7);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 820);
  } catch {
    // Ignore autoplay restriction silently
  }
}

export interface CanvasMissionEngine2DProps {
  missionId: string;
  title?: string;
  compact?: boolean;
  externalRingSlots?: Record<'OUTER' | 'MIDDLE' | 'INNER', string | null>;
  onRingZoneClick?: (slot: 'OUTER' | 'MIDDLE' | 'INNER') => void;
  onExploreProgress?: (discoveredCount: number, totalCount: number) => void;
}

export function CanvasMissionEngine2D({
  missionId,
  title,
  compact = false,
  externalRingSlots,
  onRingZoneClick,
  onExploreProgress,
}: CanvasMissionEngine2DProps) {
  const asset = useMemo(() => getV21MissionAsset(missionId), [missionId]);
  const archetype = useMemo(() => resolveMissionCanvasArchetype(missionId), [missionId]);
  const hotspots = useMemo(() => getHotspotsForMission(missionId, archetype), [missionId, archetype]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [pointer, setPointer] = useState<{ x: number; y: number; active: boolean; down: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
    down: false,
  });
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);
  const [activeNote, setActiveNote] = useState<CanvasMissionHotspot | null>(null);
  const [ripple, setRipple] = useState<{ nx: number; ny: number; ts: number } | null>(null);

  // Archetype-specific interactive gameplay states
  const [activeBrush, setActiveBrush] = useState<CityBrushId>('HERITAGE');
  const [placedTiles, setPlacedTiles] = useState<Record<string, CityBrushId>>({});
  const [clearedCells, setClearedCells] = useState<Set<string>>(() => new Set());
  const [puzzleRotations, setPuzzleRotations] = useState<number[]>([90, 180, 270, 90]);
  const [woodblockStep, setWoodblockStep] = useState<number>(1);
  const [mangroveShield, setMangroveShield] = useState<number>(65);
  const [rhythmBeat, setRhythmBeat] = useState<number>(0);

  // Reset per mission
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setDiscoveredIds([]);
    setActiveNote(null);
    setPlacedTiles({});
    setClearedCells(new Set());
    setPuzzleRotations([90, 180, 270, 90]);
    setWoodblockStep(1);
    setMangroveShield(65);
    setImgLoaded(false);

    if (!asset?.sourceAssetPath) return;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      imgRef.current = image;
      setImgLoaded(true);
    };
    image.onerror = () => {
      imgRef.current = null;
      setImgLoaded(false);
    };
    image.src = asset.sourceAssetPath;
  }, [missionId, asset?.sourceAssetPath]);

  // Subtle rhythm pulse ticker for Ca Huế Music Stage & Geography River Flow
  useEffect(() => {
    if (archetype !== 'MUSIC_INSTRUMENT_STAGE' && archetype !== 'GEOGRAPHY_TERRAIN_LAB') return;
    const timer = window.setInterval(() => {
      setRhythmBeat((b) => (b + 1) % 1000);
    }, 120);
    return () => window.clearInterval(timer);
  }, [archetype]);

  const digGridCols = 10;
  const digGridRows = 6;
  const totalDigCells = digGridCols * digGridRows;
  const digPct = Math.min(100, Math.round((clearedCells.size / (totalDigCells * 0.6)) * 100));
  const puzzleSolvedCount = puzzleRotations.filter((r) => r % 360 === 0).length;

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(220, Math.round(rect.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#132A23';
    ctx.fillRect(0, 0, w, h);

    const img = imgRef.current;
    let drawX = 0;
    let drawY = 0;
    let drawW = w;
    let drawH = h;

    if (img && imgLoaded && img.naturalWidth > 0) {
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = w / h;
      if (archetype === 'CITADEL_MAP_3_RINGS' || archetype === 'ARTIFACT_PUZZLE_RESTORE') {
        if (imgAspect > boxAspect) {
          drawW = w;
          drawH = w / imgAspect;
          drawX = 0;
          drawY = (h - drawH) / 2;
        } else {
          drawH = h;
          drawW = h * imgAspect;
          drawX = (w - drawW) / 2;
          drawY = 0;
        }
      } else {
        if (imgAspect > boxAspect) {
          drawH = h;
          drawW = h * imgAspect;
          drawX = (w - drawW) / 2;
          drawY = 0;
        } else {
          drawW = w;
          drawH = w / imgAspect;
          drawX = 0;
          drawY = (h - drawH) / 2;
        }
      }

      if (archetype === 'ARTIFACT_PUZZLE_RESTORE') {
        // Render real artifact photograph sliced into 2x2 rotatable Canvas shards
        const pad = 16;
        const boardW = Math.min(w - pad * 2, drawW);
        const boardH = Math.min(h - pad * 2, drawH);
        const bx = (w - boardW) / 2;
        const by = (h - boardH) / 2;
        const sw = img.naturalWidth / 2;
        const sh = img.naturalHeight / 2;
        const cw = boardW / 2;
        const ch = boardH / 2;

        for (let idx = 0; idx < 4; idx += 1) {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const rot = puzzleRotations[idx] ?? 0;
          const aligned = rot % 360 === 0;
          const cx = bx + col * cw + cw * 0.5;
          const cy = by + row * ch + ch * 0.5;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((rot * Math.PI) / 180);
          ctx.drawImage(img, col * sw, row * sh, sw, sh, -cw * 0.48, -ch * 0.48, cw * 0.96, ch * 0.96);
          ctx.strokeStyle = aligned ? '#4ADE80' : '#F8CC65';
          ctx.lineWidth = aligned ? 3 : 2.5;
          ctx.strokeRect(-cw * 0.48, -ch * 0.48, cw * 0.96, ch * 0.96);
          ctx.restore();

          ctx.fillStyle = aligned ? 'rgba(22, 163, 74, 0.92)' : 'rgba(20, 55, 45, 0.9)';
          ctx.beginPath();
          ctx.arc(cx, cy, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFDF5';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(aligned ? '✓' : '↻', cx, cy);
        }
        return;
      }

      if (archetype === 'WOODBLOCK_PRINT_STUDIO') {
        // Real Làng Sình printmaking bench: progressive reveal across 4 physical craft steps
        ctx.fillStyle = '#3B2618';
        ctx.fillRect(0, 0, w, h);
        const pw = Math.min(w * 0.68, h * 1.15);
        const ph = h * 0.78;
        const px = (w - pw) / 2;
        const py = (h - ph) / 2;

        // Carved woodblock or dó paper sheet
        ctx.fillStyle = woodblockStep < 3 ? '#6D4525' : '#F6ECD4';
        ctx.strokeStyle = '#D9A74A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 10);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(px + 6, py + 6, pw - 12, ph - 12, 6);
        ctx.clip();
        if (woodblockStep === 1) {
          ctx.globalAlpha = 0.28;
          ctx.filter = 'sepia(1) contrast(1.4)';
        } else if (woodblockStep === 2) {
          ctx.globalAlpha = 0.6;
          ctx.filter = 'saturate(1.25)';
        } else if (woodblockStep === 3) {
          ctx.globalAlpha = 0.45;
          ctx.filter = 'none';
        } else {
          ctx.globalAlpha = 1;
          ctx.filter = 'none';
        }
        ctx.drawImage(img, px + 6, py + 6, pw - 12, ph - 12);
        ctx.restore();

        // Step stamp indicator on canvas
        ctx.fillStyle = 'rgba(16, 46, 37, 0.92)';
        ctx.beginPath();
        ctx.roundRect(14, 12, 235, 28, 8);
        ctx.fill();
        ctx.fillStyle = '#F8CC65';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          WOODBLOCK_STEPS[Math.min(3, woodblockStep - 1)].label,
          24,
          26,
        );
        return;
      }

      ctx.save();
      ctx.translate(w / 2 + pan.x, h / 2 + pan.y);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2, -h / 2);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();
    } else {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#1B4237');
      grad.addColorStop(1, '#102620');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // ARCHAEOLOGY_BRUSH_DIG: Layered sand & soil grid brushed away directly by student pointer!
    if (archetype === 'ARCHAEOLOGY_BRUSH_DIG') {
      const cellW = w / digGridCols;
      const cellH = h / digGridRows;
      for (let r = 0; r < digGridRows; r += 1) {
        for (let c = 0; c < digGridCols; c += 1) {
          const key = `${c}_${r}`;
          if (clearedCells.has(key)) continue;
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(162, 122, 76, 0.94)' : 'rgba(148, 108, 66, 0.94)';
          ctx.fillRect(c * cellW, r * cellH, cellW + 1, cellH + 1);
          // Sand grain speckles
          ctx.fillStyle = 'rgba(232, 204, 162, 0.28)';
          ctx.fillRect(c * cellW + cellW * 0.25, r * cellH + cellH * 0.3, 4, 4);
        }
      }

      // Draw archaeological wooden brush cursor
      if (pointer.active) {
        const bx = pointer.x * w;
        const by = pointer.y * h;
        ctx.save();
        ctx.strokeStyle = '#F8CC65';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bx, by, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#D97706';
        ctx.fillRect(bx + 14, by - 6, 28, 10);
        ctx.restore();
      }
      return;
    }

    const vignette = ctx.createLinearGradient(0, 0, 0, h);
    vignette.addColorStop(0, 'rgba(12, 30, 24, 0.22)');
    vignette.addColorStop(0.5, 'rgba(12, 30, 24, 0.05)');
    vignette.addColorStop(1, 'rgba(12, 30, 24, 0.52)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    if (archetype === 'CITADEL_MAP_3_RINGS') {
      const cx = w * 0.5 + pan.x;
      const cy = h * 0.52 + pan.y;
      const rings: Array<{ slot: 'OUTER' | 'MIDDLE' | 'INNER'; rx: number; ry: number; color: string }> = [
        { slot: 'OUTER', rx: w * 0.36 * zoom, ry: h * 0.38 * zoom, color: '#38BDF8' },
        { slot: 'MIDDLE', rx: w * 0.23 * zoom, ry: h * 0.25 * zoom, color: '#F8CC65' },
        { slot: 'INNER', rx: w * 0.12 * zoom, ry: h * 0.14 * zoom, color: '#F87171' },
      ];
      for (const r of rings) {
        const filled =
          Boolean(externalRingSlots?.[r.slot]) ||
          discoveredIds.some((id) => hotspots.find((x) => x.id === id)?.ringSlot === r.slot);
        ctx.save();
        ctx.strokeStyle = filled ? '#4ADE80' : r.color;
        ctx.lineWidth = filled ? 3.5 : 2.5;
        ctx.setLineDash(filled ? [] : [8, 5]);
        ctx.strokeRect(cx - r.rx, cy - r.ry, r.rx * 2, r.ry * 2);
        ctx.fillStyle = filled ? 'rgba(74, 222, 128, 0.14)' : 'rgba(20, 48, 39, 0.1)';
        ctx.fillRect(cx - r.rx, cy - r.ry, r.rx * 2, r.ry * 2);
        ctx.restore();
      }
    }

    if (archetype === 'GEOGRAPHY_TERRAIN_LAB') {
      // Interactive terrain elevation curve + animated river water & mangrove flood barrier
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, h * 0.28);
      ctx.bezierCurveTo(w * 0.22, h * 0.24, w * 0.36, h * 0.52, w * 0.55, h * 0.62);
      ctx.bezierCurveTo(w * 0.72, h * 0.68, w * 0.85, h * 0.72, w, h * 0.76);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      const terrGrad = ctx.createLinearGradient(0, h * 0.25, w, h);
      terrGrad.addColorStop(0, 'rgba(34, 84, 61, 0.48)');
      terrGrad.addColorStop(0.55, 'rgba(217, 164, 65, 0.32)');
      terrGrad.addColorStop(1, 'rgba(14, 116, 144, 0.55)');
      ctx.fillStyle = terrGrad;
      ctx.fill();
      ctx.strokeStyle = '#F8CC65';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Animated water droplets flowing down Trường Sơn -> Tam Giang Lagoon
      ctx.fillStyle = '#38BDF8';
      for (let i = 0; i < 6; i += 1) {
        const flowT = ((rhythmBeat * 0.03 + i / 6) % 1);
        const fx = w * (0.14 + flowT * 0.74);
        const fy = h * (0.32 + flowT * 0.4) - (flowT > 0.7 ? (mangroveShield / 100) * 14 : 0);
        ctx.beginPath();
        ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (archetype === 'MUSIC_INSTRUMENT_STAGE') {
      // Animated pentatonic rhythm guide bar sweeping across the 5 Ca Huế instruments
      const beatX = w * (0.12 + ((rhythmBeat * 0.04) % 0.78));
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 204, 101, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(beatX, h * 0.42);
      ctx.lineTo(beatX, h * 0.86);
      ctx.stroke();
      ctx.restore();
    }

    // Hotspots / instruments / city slots
    hotspots.forEach((hs, idx) => {
      const px = w / 2 + (hs.nx * w - w / 2) * zoom + pan.x;
      const py = h / 2 + (hs.ny * h - h / 2) * zoom + pan.y;
      const isDiscovered =
        discoveredIds.includes(hs.id) ||
        Boolean(hs.ringSlot && externalRingSlots?.[hs.ringSlot]) ||
        Boolean(placedTiles[hs.id]);
      const tileBrush = placedTiles[hs.id]
        ? CITY_BRUSHES.find((b) => b.id === placedTiles[hs.id])
        : null;

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, isDiscovered ? 21 : 18, 0, Math.PI * 2);
      ctx.fillStyle = tileBrush
        ? `${tileBrush.color}dd`
        : isDiscovered
          ? 'rgba(34, 197, 94, 0.9)'
          : 'rgba(20, 55, 45, 0.92)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = isDiscovered ? '#FFFDF5' : '#F8CC65';
      ctx.stroke();

      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isDiscovered ? '✓' : String(idx + 1), px, py);

      const text = tileBrush ? `${hs.label}: ${tileBrush.label}` : hs.label;
      ctx.font = 'bold 11px sans-serif';
      const tw = ctx.measureText(text).width + 16;
      const ly = Math.min(h - 22, py + 27);
      ctx.fillStyle = 'rgba(15, 38, 31, 0.9)';
      ctx.beginPath();
      ctx.roundRect(px - tw / 2, ly - 11, tw, 22, 6);
      ctx.fill();
      ctx.strokeStyle = isDiscovered ? '#86EFAC' : 'rgba(248, 204, 101, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFF9EC';
      ctx.fillText(text, px, ly);
      ctx.restore();
    });

    if (ripple && Date.now() - ripple.ts < 650) {
      const progress = (Date.now() - ripple.ts) / 650;
      ctx.save();
      ctx.beginPath();
      ctx.arc(ripple.nx * w, ripple.ny * h, 18 + progress * 48, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(248, 204, 101, ${(1 - progress).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Live 2.2x Optical Magnifying Lens
    if (archetype === 'ARTIFACT_MAGNIFIER_LAB' && pointer.active && img && imgLoaded) {
      const mx = pointer.x * w;
      const my = pointer.y * h;
      const radius = Math.min(68, Math.round(Math.min(w, h) * 0.22));
      ctx.save();
      ctx.beginPath();
      ctx.arc(mx, my, radius, 0, Math.PI * 2);
      ctx.clip();
      const lensZoom = 2.2 * zoom;
      ctx.translate(mx, my);
      ctx.scale(lensZoom, lensZoom);
      ctx.translate(-(mx - pan.x), -(my - pan.y));
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(mx, my, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#F8CC65';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
  }, [
    archetype,
    clearedCells,
    discoveredIds,
    externalRingSlots,
    hotspots,
    imgLoaded,
    mangroveShield,
    pan.x,
    pan.y,
    placedTiles,
    pointer,
    puzzleRotations,
    rhythmBeat,
    ripple,
    woodblockStep,
    zoom,
  ]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const brushAt = (nx: number, ny: number) => {
    const c = Math.max(0, Math.min(digGridCols - 1, Math.floor(nx * digGridCols)));
    const r = Math.max(0, Math.min(digGridRows - 1, Math.floor(ny * digGridRows)));
    setClearedCells((prev) => {
      const next = new Set(prev);
      let added = false;
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          const nc = c + dc;
          const nr = r + dr;
          if (nc >= 0 && nc < digGridCols && nr >= 0 && nr < digGridRows) {
            const k = `${nc}_${nr}`;
            if (!next.has(k)) {
              next.add(k);
              added = true;
            }
          }
        }
      }
      if (!added) return prev;
      const pct = Math.min(100, Math.round((next.size / (totalDigCells * 0.6)) * 100));
      if (pct >= 75) {
        onExploreProgress?.(3, 3);
      }
      return next;
    });
  };

  const handleHotspotInteract = (hs: CanvasMissionHotspot) => {
    setActiveNote(hs);
    setRipple({ nx: hs.nx, ny: hs.ny, ts: Date.now() });
    playPentatonicTone(archetype === 'MUSIC_INSTRUMENT_STAGE' && hs.freqHz ? hs.freqHz : 523.25);

    if (archetype === 'CITY_PLANNING_GRID') {
      setPlacedTiles((prev) => ({ ...prev, [hs.id]: activeBrush }));
    }
    if (hs.ringSlot && onRingZoneClick) {
      onRingZoneClick(hs.ringSlot);
    }

    setDiscoveredIds((prev) => {
      if (prev.includes(hs.id)) return prev;
      const next = [...prev, hs.id];
      onExploreProgress?.(next.length, hotspots.length);
      return next;
    });
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const nx = cx / rect.width;
    const ny = cy / rect.height;

    if (archetype === 'ARCHAEOLOGY_BRUSH_DIG') {
      brushAt(nx, ny);
      playPentatonicTone(392);
      return;
    }

    if (archetype === 'ARTIFACT_PUZZLE_RESTORE') {
      const col = nx < 0.5 ? 0 : 1;
      const row = ny < 0.5 ? 0 : 1;
      const idx = row * 2 + col;
      setPuzzleRotations((prev) => {
        const next = prev.map((rot, i) => (i === idx ? (rot + 90) % 360 : rot));
        const solved = next.filter((r) => r === 0).length;
        playPentatonicTone(solved === 4 ? 659.25 : 440);
        onExploreProgress?.(solved, 4);
        return next;
      });
      return;
    }

    if (archetype === 'WOODBLOCK_PRINT_STUDIO') {
      setWoodblockStep((s) => {
        const next = Math.min(4, s + 1);
        playPentatonicTone(261.63 + next * 65);
        onExploreProgress?.(next, 4);
        return next;
      });
      return;
    }

    let best: CanvasMissionHotspot | null = null;
    let bestDist = 54;
    for (const hs of hotspots) {
      const px = rect.width / 2 + (hs.nx * rect.width - rect.width / 2) * zoom + pan.x;
      const py = rect.height / 2 + (hs.ny * rect.height - rect.height / 2) * zoom + pan.y;
      const d = Math.hypot(cx - px, cy - py);
      if (d < bestDist) {
        bestDist = d;
        best = hs;
      }
    }
    if (best) handleHotspotInteract(best);
  };

  const progressText =
    archetype === 'ARCHAEOLOGY_BRUSH_DIG'
      ? `Khai quật: ${digPct}%`
      : archetype === 'ARTIFACT_PUZZLE_RESTORE'
        ? `Khớp mảnh: ${puzzleSolvedCount}/4`
        : archetype === 'WOODBLOCK_PRINT_STUDIO'
          ? `Công đoạn in: ${woodblockStep}/4`
          : `Đã khám phá: ${discoveredIds.length}/${hotspots.length}`;

  const archetypeBadge =
    archetype === 'ARCHAEOLOGY_BRUSH_DIG'
      ? { icon: Brush, label: 'Khai quật chổi khảo cổ 2D' }
      : archetype === 'ARTIFACT_PUZZLE_RESTORE'
        ? { icon: Puzzle, label: 'Phục dựng mảnh hiện vật 2D' }
        : archetype === 'WOODBLOCK_PRINT_STUDIO'
          ? { icon: Stamp, label: 'Xưởng in Mộc bản Làng Sình 2D' }
          : archetype === 'CITADEL_MAP_3_RINGS'
            ? { icon: Compass, label: 'Bản đồ tương tác 3 vòng thành' }
            : archetype === 'MUSIC_INSTRUMENT_STAGE'
              ? { icon: Music2, label: 'Sân khấu nhạc cụ & nhịp Ca Huế' }
              : archetype === 'GEOGRAPHY_TERRAIN_LAB'
                ? { icon: Compass, label: 'Mô phỏng địa hình & dòng chảy Huế' }
                : archetype === 'CITY_PLANNING_GRID'
                  ? { icon: Sparkles, label: 'Quy hoạch Đô thị Huế Tương lai' }
                  : { icon: Search, label: 'Kính lúp quang học 2.2×' };

  const BadgeIcon = archetypeBadge.icon;

  return (
    <div
      data-testid={`canvas-mission-engine-${missionId}`}
      data-canvas-archetype={archetype}
      className="overflow-hidden rounded-2xl border-2 border-[#D4A446]/65 bg-[#102620] text-[#FFF9EC] shadow-xl"
    >
      {/* Compact Game Stage Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#16382E] px-3 py-2">
        <div className="flex items-center gap-2 text-xs font-extrabold">
          <BadgeIcon className="h-4 w-4 text-[#F8CC65]" aria-hidden="true" />
          <span className="text-[#F8CC65]">{archetypeBadge.label}</span>
          {title && <span className="hidden text-[#DCEEE7] sm:inline">· {title}</span>}
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <span className="font-bold text-[#86EFAC] tabular-nums">{progressText}</span>
          {(archetype === 'CITADEL_MAP_3_RINGS' || archetype === 'ARTIFACT_MAGNIFIER_LAB') && (
            <>
              <button
                type="button"
                aria-label="Phóng to Canvas"
                onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))))}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#1F4D3F] text-[#FFF9EC] hover:bg-[#286352]"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Thu nhỏ Canvas"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#1F4D3F] text-[#FFF9EC] hover:bg-[#286352]"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            aria-label="Đặt lại màn chơi Canvas"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
              setClearedCells(new Set());
              setPuzzleRotations([90, 180, 270, 90]);
              setWoodblockStep(1);
            }}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#1F4D3F] text-[#FFF9EC] hover:bg-[#286352]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main HiDPI Interactive Canvas Viewport */}
      <div className={`relative w-full ${compact ? 'h-[225px] sm:h-[265px]' : 'h-[260px] sm:h-[315px]'}`}>
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          onMouseDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width;
            const ny = (e.clientY - rect.top) / rect.height;
            setPointer({ x: nx, y: ny, active: true, down: true });
            if (archetype === 'ARCHAEOLOGY_BRUSH_DIG') brushAt(nx, ny);
          }}
          onMouseUp={() => setPointer((p) => ({ ...p, down: false }))}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width;
            const ny = (e.clientY - rect.top) / rect.height;
            setPointer((p) => {
              if (archetype === 'ARCHAEOLOGY_BRUSH_DIG' && p.down) {
                brushAt(nx, ny);
              }
              return { ...p, x: nx, y: ny, active: true };
            });
          }}
          onMouseLeave={() => setPointer((p) => ({ ...p, active: false, down: false }))}
          className="h-full w-full cursor-crosshair"
        />
      </div>

      {/* Context-Specific Interactive Action Bar */}
      <div className="border-t border-white/15 bg-[#122D25] px-3 py-2">
        {archetype === 'WOODBLOCK_PRINT_STUDIO' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {WOODBLOCK_STEPS.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => {
                  setWoodblockStep(s.step);
                  playPentatonicTone(261.63 + s.step * 65);
                  onExploreProgress?.(s.step, 4);
                }}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                  woodblockStep === s.step
                    ? 'bg-[#F8CC65] text-[#17332A]'
                    : woodblockStep > s.step
                      ? 'bg-[#166534] text-[#D1FAE5]'
                      : 'bg-[#1C4639] text-[#DCEEE7] hover:bg-[#255C4C]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {archetype === 'GEOGRAPHY_TERRAIN_LAB' && (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2 font-bold text-[#F8CC65]">
              <span>Độ che phủ rừng ngập mặn Rú Chá:</span>
              <input
                type="range"
                min={10}
                max={100}
                value={mangroveShield}
                onChange={(e) => setMangroveShield(Number(e.target.value))}
                className="accent-[#34D399]"
              />
              <span className="tabular-nums text-[#86EFAC]">{mangroveShield}%</span>
            </label>
          </div>
        )}

        {archetype === 'CITY_PLANNING_GRID' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {CITY_BRUSHES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setActiveBrush(b.id)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                  activeBrush === b.id
                    ? 'bg-[#F8CC65] text-[#17332A]'
                    : 'bg-[#1C4639] text-[#DCEEE7] hover:bg-[#255C4C]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        )}

        {archetype === 'ARCHAEOLOGY_BRUSH_DIG' && (
          <p className="text-xs font-semibold text-[#DCEEE7]">
            Giữ chuột và rê chổi trực tiếp trên hố đất để quét sạch lớp cát, làm lộ rõ hiện vật cổ ({digPct}%).
          </p>
        )}

        {archetype === 'ARTIFACT_PUZZLE_RESTORE' && (
          <p className="text-xs font-semibold text-[#DCEEE7]">
            Nhấn vào từng mảnh hiện vật trên bàn phục dựng để xoay đúng chiều gốc ({puzzleSolvedCount}/4 mảnh khớp).
          </p>
        )}

        {activeNote && (
          <div className="mt-1.5 flex items-start gap-2 rounded-lg bg-[#1A4236] px-2.5 py-1.5 text-xs">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#86EFAC]" />
            <div>
              <span className="font-black text-[#F8CC65]">{activeNote.label}: </span>
              <span className="text-[#ECFDF5]">{activeNote.detail}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
