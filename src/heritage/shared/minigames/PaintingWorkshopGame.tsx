import { useRef, useState } from 'react';
import { CheckCircle2, Download, Paintbrush, RotateCcw, Sparkles, Sun, Undo2 } from 'lucide-react';
import type { MissionCompletionResult, SharedMissionSpec } from './sharedGameTypes';

const PALETTE = [
  { id: 'son', name: 'Đỏ son', hex: '#c0392b' },
  { id: 'nghe', name: 'Vàng nghệ', hex: '#e6a817' },
  { id: 'cham', name: 'Xanh chàm', hex: '#1d4e89' },
  { id: 'la', name: 'Xanh lá', hex: '#2d6a4f' },
  { id: 'dat', name: 'Cam đất', hex: '#d96b27' },
  { id: 'tim', name: 'Tím Huế', hex: '#6c3483' },
  { id: 'nau', name: 'Nâu gỗ', hex: '#7f4f24' },
  { id: 'diep', name: 'Trắng điệp', hex: '#f8f3e6' },
] as const;

const REGION_IDS = ['bg', 'sun', 'mountain', 'water', 'lotus_left', 'lotus_center', 'lotus_right', 'leaf_1', 'leaf_2', 'border'] as const;

/**
 * Phase 14 — H05_M03: Em làm nghệ nhân (Virtual Painting Workshop, 4 Steps).
 * Uses neutral stylized lotus/river folk illustration clearly marked as educational simulation
 * (never claiming to be an original sacred Làng Sình woodblock, never instructing sharp blade use).
 */
export function PaintingWorkshopGame({
  mission,
  onComplete,
}: {
  mission: SharedMissionSpec;
  onComplete: (result: MissionCompletionResult) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [carvedNodes, setCarvedNodes] = useState<Record<number, boolean>>({});
  const [inkApplied, setInkApplied] = useState(false);
  const [paperPlaced, setPaperPlaced] = useState(false);
  const [printDry, setPrintDry] = useState(false);

  const [selectedColor, setSelectedColor] = useState<string>(PALETTE[0].hex);
  const [fills, setFills] = useState<Record<string, string>>({
    bg: '#faf3e0',
    border: '#e8d7b4',
  });
  const [history, setHistory] = useState<Array<Record<string, string>>>([]);
  const [artworkTitle, setArtworkTitle] = useState('Sen Huế ngày hội');
  const [driedOnRack, setDriedOnRack] = useState(false);
  const [pngDataUrl, setPngDataUrl] = useState<string | null>(null);

  const carvedCount = Object.keys(carvedNodes).length;
  const coloredCount = Object.keys(fills).filter((k) => k !== 'bg' && k !== 'border').length;

  const paintRegion = (regionId: string) => {
    setHistory((h) => [...h.slice(-15), { ...fills }]);
    setFills((prev) => ({ ...prev, [regionId]: selectedColor }));
  };

  const undoPaint = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFills(prev);
  };

  const exportPng = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#faf3e0';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const png = canvas.toDataURL('image/png');
        setPngDataUrl(png);
        const a = document.createElement('a');
        a.href = png;
        a.download = `${artworkTitle.trim().replace(/\s+/g, '_') || 'tranh_mo_phong_hue'}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div data-testid="painting-workshop-game" className="space-y-4 text-base text-[#20332E]">
      {/* Stepper */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { n: 1 as const, label: '1. Ván in' },
          { n: 2 as const, label: '2. In nét đen' },
          { n: 3 as const, label: '3. Tô màu tay' },
          { n: 4 as const, label: '4. Phơi & Lưu' },
        ].map((s) => (
          <div
            key={s.n}
            className={`rounded-xl border-2 px-3 py-2.5 text-center text-sm font-extrabold ${
              step === s.n
                ? 'border-[#194C42] bg-[#194C42] text-[#FFF9ED]'
                : step > s.n
                  ? 'border-[#194C42] bg-[#E5F6EE] text-[#194C42]'
                  : 'border-[#CBB890] bg-[#FFF9ED] text-[#20332E]'
            }`}
          >
            {step > s.n ? '✓ ' : ''}
            {s.label}
          </div>
        ))}
      </div>

      <p className="rounded-xl border-2 border-[#D9A441] bg-[#FFF9ED] px-4 py-2.5 text-sm font-semibold text-[#20332E]">
        <strong className="text-[#795039]">Lưu ý sư phạm:</strong> Mẫu hoa sen – sông Hương dưới đây là <em>mẫu thực hành mô phỏng quy trình 4 bước</em> (GDĐP Lớp 7, tr. 38–40), không phải mộc bản tín ngưỡng gốc và không chấm thẩm mỹ theo một đáp án duy nhất.
      </p>

      {/* STEP 1: Chuẩn bị ván in */}
      {step === 1 && (
        <div className="rounded-2xl border border-[#c9b38a] bg-[#f4e7ce] p-4 space-y-3">
          <p className="font-extrabold text-[#5c3712]">
            Bước 1: Chuẩn bị ván in mô phỏng — Chạm lần lượt 4 điểm định hình đường nét trên bản gỗ ({carvedCount}/4)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 1, title: 'Khung viền mộc bản' },
              { id: 2, title: 'Đường nét hoa sen' },
              { id: 3, title: 'Lá sen & mặt nước' },
              { id: 4, title: 'Vầng mặt trời & núi' },
            ].map((node) => {
              const done = Boolean(carvedNodes[node.id]);
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setCarvedNodes((p) => ({ ...p, [node.id]: true }))}
                  className={`rounded-xl border-2 p-3 text-center font-bold cursor-pointer transition ${
                    done
                      ? 'border-[#7f4f24] bg-[#7f4f24] text-[#fff8e8]'
                      : 'border-dashed border-[#9c6b3b] bg-[#fbf2df] hover:bg-[#f2e2c2]'
                  }`}
                >
                  {done ? '✓ ' : '✦ '}
                  {node.title}
                </button>
              );
            })}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={carvedCount < 4}
              onClick={() => setStep(2)}
              className="min-h-[46px] rounded-xl bg-[#194C42] px-5 py-2.5 text-base font-extrabold text-[#FFF9ED] disabled:bg-[#C6BEB0] disabled:text-[#4E473D] cursor-pointer"
            >
              Sang Bước 2: In bản nét đen →
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: In bản nét đen */}
      {step === 2 && (
        <div className="rounded-2xl border-2 border-[#CBB890] bg-white p-4 space-y-3">
          <p className="text-lg font-extrabold text-[#194C42]">
            Bước 2: Bôi mực đen lên ván → Đặt giấy dó → Ấn in & chờ khô bản nét
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setInkApplied(true)}
              className={`min-h-[44px] rounded-xl border-2 px-4 py-2 text-base font-bold cursor-pointer ${
                inkApplied ? 'border-[#194C42] bg-[#E5F6EE] text-[#194C42]' : 'border-[#CBB890] bg-[#FFF9ED] text-[#20332E]'
              }`}
            >
              {inkApplied ? '✓ Đã bôi mực đen' : '1. Quét mực đen lên ván'}
            </button>
            <button
              type="button"
              disabled={!inkApplied}
              onClick={() => setPaperPlaced(true)}
              className={`min-h-[44px] rounded-xl border-2 px-4 py-2 text-base font-bold disabled:bg-[#EAE3D5] disabled:text-[#6E675C] cursor-pointer ${
                paperPlaced ? 'border-[#194C42] bg-[#E5F6EE] text-[#194C42]' : 'border-[#CBB890] bg-[#FFF9ED] text-[#20332E]'
              }`}
            >
              {paperPlaced ? '✓ Đã đặt giấy dó & ấn in' : '2. Đặt giấy dó & ấn in'}
            </button>
            <button
              type="button"
              disabled={!paperPlaced}
              onClick={() => setPrintDry(true)}
              className={`min-h-[44px] rounded-xl border-2 px-4 py-2 text-base font-bold disabled:bg-[#EAE3D5] disabled:text-[#6E675C] cursor-pointer ${
                printDry ? 'border-[#194C42] bg-[#E5F6EE] text-[#194C42]' : 'border-[#CBB890] bg-[#FFF9ED] text-[#20332E]'
              }`}
            >
              {printDry ? '✓ Bản nét đen đã khô' : '3. Chờ bản in khô ráo'}
            </button>
          </div>

          {paperPlaced && (
            <div className="rounded-xl border-2 border-[#D9A441] bg-[#FFF9ED] p-3.5 text-center">
              <p className="text-base font-bold text-[#20332E]">
                {printDry
                  ? 'Bản nét đen trên giấy dó đã khô hoàn toàn — sẵn sàng tô màu thủ công!'
                  : 'Bản nét đen đã hiện rõ trên giấy dó. Hãy bấm "Chờ bản in khô ráo" để tiếp tục.'}
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!printDry}
              onClick={() => setStep(3)}
              className="min-h-[46px] rounded-xl bg-[#194C42] px-5 py-2.5 text-base font-extrabold text-[#FFF9ED] disabled:bg-[#C6BEB0] disabled:text-[#4E473D] cursor-pointer"
            >
              Sang Bước 3: Tô màu thủ công →
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 & 4: SVG Canvas Coloring + Drying Rack & Export */}
      {(step === 3 || step === 4) && (
        <div className="grid gap-4 md:grid-cols-[1fr_230px]">
          <div className="rounded-2xl border-2 border-[#b58732] bg-[#faf3e0] p-3 shadow-inner">
            <svg
              ref={svgRef}
              viewBox="0 0 420 300"
              className="mx-auto w-full max-w-[420px] rounded-xl border border-[#7f4f24] bg-[#faf3e0]"
            >
              {/* Border & Background */}
              <rect
                x="4"
                y="4"
                width="412"
                height="292"
                rx="8"
                fill={fills.border ?? '#e8d7b4'}
                stroke="#231f20"
                strokeWidth="3"
                onClick={() => step === 3 && paintRegion('border')}
                className={step === 3 ? 'cursor-pointer' : ''}
              />
              <rect
                x="18"
                y="18"
                width="384"
                height="264"
                rx="4"
                fill={fills.bg ?? '#faf3e0'}
                stroke="#231f20"
                strokeWidth="2.5"
                onClick={() => step === 3 && paintRegion('bg')}
                className={step === 3 ? 'cursor-pointer' : ''}
              />
              {/* Sun */}
              <circle
                cx="330"
                cy="72"
                r="28"
                fill={fills.sun ?? '#ffffff'}
                stroke="#231f20"
                strokeWidth="2.5"
                onClick={() => step === 3 && paintRegion('sun')}
                className={step === 3 ? 'cursor-pointer' : ''}
              />
              {/* Distant Mountain */}
              <path
                d="M20,175 Q110,95 200,155 Q290,105 400,175 L400,195 L20,195 Z"
                fill={fills.mountain ?? '#ffffff'}
                stroke="#231f20"
                strokeWidth="2.5"
                onClick={() => step === 3 && paintRegion('mountain')}
                className={step === 3 ? 'cursor-pointer' : ''}
              />
              {/* River Water */}
              <rect
                x="20"
                y="195"
                width="380"
                height="85"
                fill={fills.water ?? '#ffffff'}
                stroke="#231f20"
                strokeWidth="2.5"
                onClick={() => step === 3 && paintRegion('water')}
                className={step === 3 ? 'cursor-pointer' : ''}
              />
              {/* Lotus Leaves */}
              <ellipse
                cx="145"
                cy="230"
                rx="52"
                ry="22"
                fill={fills.leaf_1 ?? '#ffffff'}
                stroke="#231f20"
                strokeWidth="2.5"
                onClick={() => step === 3 && paintRegion('leaf_1')}
                className={step === 3 ? 'cursor-pointer' : ''}
              />
              <ellipse
                cx="275"
                cy="232"
                rx="50"
                ry="20"
                fill={fills.leaf_2 ?? '#ffffff'}
                stroke="#231f20"
                strokeWidth="2.5"
                onClick={() => step === 3 && paintRegion('leaf_2')}
                className={step === 3 ? 'cursor-pointer' : ''}
              />
              {/* Lotus Petals */}
              <path
                d="M210,218 C170,205 152,155 182,135 C195,155 202,185 210,218 Z"
                fill={fills.lotus_left ?? '#ffffff'}
                stroke="#231f20"
                strokeWidth="2.5"
                onClick={() => step === 3 && paintRegion('lotus_left')}
                className={step === 3 ? 'cursor-pointer' : ''}
              />
              <path
                d="M210,218 C250,205 268,155 238,135 C225,155 218,185 210,218 Z"
                fill={fills.lotus_right ?? '#ffffff'}
                stroke="#231f20"
                strokeWidth="2.5"
                onClick={() => step === 3 && paintRegion('lotus_right')}
                className={step === 3 ? 'cursor-pointer' : ''}
              />
              <path
                d="M210,222 C182,185 190,130 210,108 C230,130 238,185 210,222 Z"
                fill={fills.lotus_center ?? '#ffffff'}
                stroke="#231f20"
                strokeWidth="2.5"
                onClick={() => step === 3 && paintRegion('lotus_center')}
                className={step === 3 ? 'cursor-pointer' : ''}
              />
              {/* Caption */}
              <text x="210" y="274" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#231f20">
                {artworkTitle || 'Tác phẩm thực hành mô phỏng'} · DẤU CHÂN DI SẢN
              </text>
            </svg>
          </div>

          {/* Right Controls */}
          <div className="space-y-3">
            {step === 3 ? (
              <>
                <p className="font-extrabold text-[#18594b] flex items-center gap-1">
                  <Paintbrush className="h-3.5 w-3.5" />
                  <span>Chọn màu tự nhiên ({coloredCount}/{REGION_IDS.length - 2} vùng)</span>
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PALETTE.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedColor(c.hex)}
                      className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                        selectedColor === c.hex
                          ? 'border-[#18594b] bg-[#eef7f4] ring-2 ring-[#d4a446]'
                          : 'border-[#dfd0b1] bg-white'
                      }`}
                    >
                      <span className="h-4 w-4 shrink-0 rounded-full border border-black/20" style={{ backgroundColor: c.hex }} />
                      <span className="truncate">{c.name}</span>
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={history.length === 0}
                    onClick={undoPaint}
                    className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1 rounded-xl border-2 border-[#CBB890] bg-white py-2 font-bold text-[#20332E] disabled:bg-[#EAE3D5] disabled:text-[#6E675C] cursor-pointer"
                  >
                    <Undo2 className="h-3.5 w-3.5" /> Hoàn tác
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFills({ bg: '#faf3e0', border: '#e8d7b4' });
                      setHistory([]);
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#cdb891] bg-white px-2.5 py-1.5 font-bold cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Làm lại
                  </button>
                </div>
                <button
                  type="button"
                  disabled={coloredCount < 3}
                  onClick={() => setStep(4)}
                  className="min-h-[46px] w-full rounded-xl bg-[#194C42] py-2.5 font-extrabold text-[#FFF9ED] disabled:bg-[#C6BEB0] disabled:text-[#4E473D] cursor-pointer"
                >
                  Sang Bước 4: Phơi tranh →
                </button>
              </>
            ) : (
              <>
                <p className="font-extrabold text-[#18594b] flex items-center gap-1">
                  <Sun className="h-3.5 w-3.5 text-amber-600" />
                  <span>Bước 4: Giàn phơi & Đặt tên</span>
                </p>
                <input
                  type="text"
                  value={artworkTitle}
                  onChange={(e) => setArtworkTitle(e.target.value)}
                  placeholder="Đặt tên tác phẩm của em..."
                  className="w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-2 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={() => setDriedOnRack(true)}
                  className={`w-full rounded-xl border px-3 py-2 font-extrabold cursor-pointer ${
                    driedOnRack
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                      : 'border-[#d4a446] bg-[#fff8e4] text-[#7c4d0b]'
                  }`}
                >
                  {driedOnRack ? '✓ Tranh đã phơi khô hoàn thiện' : 'Đưa tranh lên giàn phơi'}
                </button>
                <button
                  type="button"
                  onClick={exportPng}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#18594b] bg-white py-2 font-extrabold text-[#18594b] hover:bg-[#eef7f4] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Tải ảnh PNG</span>
                </button>
                <button
                  type="button"
                  disabled={!driedOnRack || artworkTitle.trim().length < 2}
                  data-testid={`complete-mission-${mission.missionId}`}
                  onClick={() =>
                    onComplete({
                      missionId: mission.missionId,
                      score: 100,
                      maxScore: 100,
                      correctActions: 4,
                      incorrectActions: 0,
                      reviewStatus: 'AUTO_PASSED',
                      summaryText: `Hoàn thiện 4 bước xưởng tranh mô phỏng: "${artworkTitle.trim()}".`,
                      artifactType: 'LANG_SINH_PAINTING',
                      artifactPayload: {
                        title: artworkTitle.trim(),
                        coloredRegionsCount: coloredCount,
                        fills,
                        exportedPng: Boolean(pngDataUrl),
                        simulationNote: 'Sản phẩm thực hành mô phỏng quy trình 4 bước tranh dân gian Làng Sình',
                      },
                    })
                  }
                  className="min-h-[48px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#194C42] py-3 font-extrabold text-[#FFF9ED] disabled:bg-[#C6BEB0] disabled:text-[#4E473D] cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Lưu tác phẩm & Hoàn thành</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="w-full text-center text-[11px] font-bold text-[#4a625a] underline cursor-pointer"
                >
                  ← Quay lại chỉnh màu
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}