import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  CheckCircle2,
  Download,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type { MissionCompletionResult, SharedMissionSpec } from './sharedGameTypes';

export interface CityProjectSpec {
  id: string;
  name: string;
  cost: number;
  heritage: number;
  environment: number;
  economy: number;
  community: number;
  zonePos: { x: number; y: number };
  color: string;
  shortTag: string;
}

export const HUE_CITY_PROJECTS: readonly CityProjectSpec[] = [
  { id: 'PRJ_HERITAGE', name: 'Tu bổ di sản', cost: 25, heritage: 35, environment: 5, economy: 10, community: 10, zonePos: { x: 24, y: 34 }, color: '#9c2824', shortTag: 'Khu Di sản' },
  { id: 'PRJ_GREEN', name: 'Không gian xanh', cost: 20, heritage: 5, environment: 35, economy: 5, community: 15, zonePos: { x: 70, y: 30 }, color: '#2d6a4f', shortTag: 'Công viên xanh' },
  { id: 'PRJ_CRAFT', name: 'Hỗ trợ làng nghề', cost: 20, heritage: 20, environment: 5, economy: 25, community: 20, zonePos: { x: 22, y: 70 }, color: '#b45309', shortTag: 'Làng nghề' },
  { id: 'PRJ_TRAINING', name: 'Đào tạo việc làm', cost: 25, heritage: 5, environment: 5, economy: 30, community: 30, zonePos: { x: 52, y: 66 }, color: '#1d4e89', shortTag: 'TT Kỹ năng' },
  { id: 'PRJ_COMMUNITY', name: 'Hỗ trợ cộng đồng', cost: 20, heritage: 5, environment: 0, economy: 5, community: 35, zonePos: { x: 78, y: 66 }, color: '#7c3aed', shortTag: 'Nhà cộng đồng' },
  { id: 'PRJ_INFRA', name: 'Phát triển hạ tầng', cost: 30, heritage: 0, environment: 10, economy: 35, community: 20, zonePos: { x: 48, y: 32 }, color: '#0f766e', shortTag: 'Hạ tầng xanh' },
];

export const URBANIZATION_MILESTONES = [
  { id: 'U1', order: 1, label: 'Cuối thế kỉ XV – đầu thế kỉ XVI', desc: 'Đô thị cổ Hóa Châu (thời kỳ đô thị hóa lần 1)' },
  { id: 'U2', order: 2, label: 'Năm 1636', desc: 'Chúa Nguyễn dời phủ về Kim Long (mốc phát triển đô thị phủ chúa)' },
  { id: 'U3', order: 3, label: 'Năm 1804', desc: 'Mốc phân kỳ đô thị hóa Kinh đô Huế theo Hình 3.1 GDĐP Lớp 8 (lưu ý: khác mốc 1802 lập triều Nguyễn)' },
  { id: 'U4', order: 4, label: 'Năm 1898', desc: 'Hình thành thị xã Huế (thời kỳ đô thị hóa lần 4)' },
  { id: 'U5', order: 5, label: 'Sau năm 1975', desc: 'Thời kỳ đô thị hóa thứ năm, hướng tới đô thị di sản hiện đại' },
] as const;

export function computeCityMetrics(selectedIds: string[]) {
  const unique = Array.from(new Set(selectedIds));
  let spent = 0;
  let heritage = 20;
  let environment = 20;
  let economy = 20;
  let community = 20;

  for (const id of unique) {
    const p = HUE_CITY_PROJECTS.find((x) => x.id === id);
    if (!p) continue;
    spent += p.cost;
    heritage = Math.min(100, heritage + p.heritage);
    environment = Math.min(100, environment + p.environment);
    economy = Math.min(100, economy + p.economy);
    community = Math.min(100, community + p.community);
  }

  return {
    budgetTotal: 100,
    spent,
    remaining: 100 - spent,
    heritage,
    environment,
    economy,
    community,
    validBudget: spent <= 100,
  };
}

/**
 * Phase 17 — H08_M06: Em xây dựng Huế tương lai (3-Stage Sustainable City Builder).
 * Stage 1: 5 Urbanization Milestones (Hình 3.1, GDĐP L8 tr.62).
 * Stage 2: 100-budget isometric city builder (4 indices 20..100, 6 one-time projects, undo, preview, PNG).
 * Stage 3: 3-prompt reflection submitted to Teacher Workspace (`pending_review`).
 */
export function SustainableCityBuilderGame({
  mission,
  onComplete,
}: {
  mission: SharedMissionSpec;
  onComplete: (result: MissionCompletionResult) => void;
}) {
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [milestones, setMilestones] = useState(() => [...URBANIZATION_MILESTONES].reverse());
  const [timelineOk, setTimelineOk] = useState(false);
  const [timelineMsg, setTimelineMsg] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const [builderNotice, setBuilderNotice] = useState<string | null>(null);

  const [reasonWhy, setReasonWhy] = useState('');
  const [balanceExplain, setBalanceExplain] = useState('');
  const [extraBudgetIdea, setExtraBudgetIdea] = useState('');

  const metrics = useMemo(() => computeCityMetrics(selectedIds), [selectedIds]);
  const hoveredProject = HUE_CITY_PROJECTS.find((p) => p.id === hoveredProjectId) ?? null;

  const moveMilestone = (idx: number, delta: -1 | 1) => {
    const next = idx + delta;
    if (next < 0 || next >= milestones.length) return;
    const copy = [...milestones];
    const [m] = copy.splice(idx, 1);
    copy.splice(next, 0, m);
    setMilestones(copy);
    setTimelineOk(false);
  };

  const checkTimeline = () => {
    const ok = milestones.every((m, idx) => m.order === idx + 1);
    setTimelineOk(ok);
    setTimelineMsg(
      ok
        ? '✓ Đúng 5 mốc đô thị hóa theo Hình 3.1 (GDĐP Lớp 8, tr. 62)! Sẵn sàng mở không gian Huế tương lai.'
        : 'Chưa đúng trình tự thời gian — em hãy đối chiếu từ Hóa Châu (cuối XV–đầu XVI) → 1636 → 1804 → 1898 → Sau 1975.',
    );
  };

  const toggleProject = (project: CityProjectSpec) => {
    setBuilderNotice(null);
    if (selectedIds.includes(project.id)) {
      setSelectedIds((prev) => prev.filter((id) => id !== project.id));
      return;
    }
    if (metrics.spent + project.cost > 100) {
      setBuilderNotice(`Không đủ ngân sách! Cần ${project.cost} điểm nhưng chỉ còn ${metrics.remaining} điểm.`);
      return;
    }
    setSelectedIds((prev) => [...prev, project.id]);
  };

  const downloadSnapshot = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 440;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#e8f4ef';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#38a3a5';
    ctx.fillRect(0, 195, canvas.width, 48);
    ctx.fillStyle = '#17322b';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('BẢN QUY HOẠCH MÔ PHỎNG: HUẾ TƯƠNG LAI', 28, 38);
    ctx.font = '13px sans-serif';
    ctx.fillText(
      `Ngân sách đã dùng: ${metrics.spent}/100 | Di sản: ${metrics.heritage} | Môi trường: ${metrics.environment} | Kinh tế: ${metrics.economy} | Cộng đồng: ${metrics.community}`,
      28,
      62,
    );
    selectedIds.forEach((id) => {
      const p = HUE_CITY_PROJECTS.find((x) => x.id === id);
      if (!p) return;
      const cx = (p.zonePos.x / 100) * 700 + 30;
      const cy = (p.zonePos.y / 100) * 320 + 80;
      ctx.fillStyle = p.color;
      ctx.fillRect(cx - 56, cy - 22, 112, 44);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(p.shortTag, cx - 44, cy + 4);
    });
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'quy_hoach_hue_tuong_lai.png';
    a.click();
  };

  const canSubmit =
    selectedIds.length >= 3 &&
    metrics.validBudget &&
    reasonWhy.trim().length >= 10 &&
    balanceExplain.trim().length >= 10;

  return (
    <div data-testid="sustainable-city-builder" className="space-y-4 text-base text-[#20332E]">
      {/* 3-Stage Stepper */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {[
          { n: 1 as const, label: 'Chặng 1: 5 mốc đô thị hóa' },
          { n: 2 as const, label: 'Chặng 2: Quy hoạch Huế (100đ)' },
          { n: 3 as const, label: 'Chặng 3: Phản biện & Nộp bài' },
        ].map((s) => (
          <div
            key={s.n}
            className={`rounded-xl border-2 px-3 py-2.5 text-center text-sm font-extrabold ${
              stage === s.n
                ? 'border-[#194C42] bg-[#194C42] text-[#FFF9ED]'
                : stage > s.n
                  ? 'border-[#194C42] bg-[#E5F6EE] text-[#194C42]'
                  : 'border-[#CBB890] bg-[#FFF9ED] text-[#20332E]'
            }`}
          >
            {stage > s.n ? '✓ ' : ''}
            {s.label}
          </div>
        ))}
      </div>

      {/* STAGE 1 */}
      {stage === 1 && (
        <div className="space-y-3">
          <p className="rounded-xl border-2 border-[#D9A441] bg-[#FFF9ED] px-4 py-3 text-base text-[#20332E]">
            Sắp xếp 5 mốc phân kỳ đô thị hóa Huế theo <strong className="text-[#194C42]">Hình 3.1, trang 62 (GDĐP Lớp 8)</strong>. Lưu ý: mốc <strong className="text-[#795039]">1804</strong> là phân kỳ đô thị hóa theo tài liệu, không nhầm với năm 1802 lập triều Nguyễn.
          </p>
          <div className="space-y-2">
            {milestones.map((m, idx) => (
              <div key={m.id} className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#CBB890] bg-white p-3.5">
                <div>
                  <p className="text-base font-extrabold text-[#194C42]">{idx + 1}. {m.label}</p>
                  <p className="text-sm leading-relaxed text-[#20332E]">{m.desc}</p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    aria-label="Di chuyển mốc lên"
                    disabled={idx === 0}
                    onClick={() => moveMilestone(idx, -1)}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-[#CBB890] bg-[#FFF9ED] text-[#20332E] disabled:bg-[#EAE3D5] disabled:text-[#787062] cursor-pointer"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Di chuyển mốc xuống"
                    disabled={idx === milestones.length - 1}
                    onClick={() => moveMilestone(idx, 1)}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-[#CBB890] bg-[#FFF9ED] text-[#20332E] disabled:bg-[#EAE3D5] disabled:text-[#787062] cursor-pointer"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={checkTimeline}
              className="min-h-[46px] rounded-xl border-2 border-[#194C42] bg-[#E5F6EE] px-4 py-2 text-base font-extrabold text-[#194C42] hover:bg-[#D4EFE2] cursor-pointer"
            >
              Kiểm tra 5 mốc đô thị hóa
            </button>
            <button
              type="button"
              disabled={!timelineOk}
              onClick={() => setStage(2)}
              className="min-h-[46px] rounded-xl bg-[#194C42] px-5 py-2 text-base font-extrabold text-[#FFF9ED] disabled:bg-[#C6BEB0] disabled:text-[#4E473D] cursor-pointer"
            >
              Mở không gian Huế tương lai →
            </button>
          </div>
          {timelineMsg && <p className="font-bold text-[#6e460d]">{timelineMsg}</p>}
        </div>
      )}

      {/* STAGE 2: 16:9 Isometric City Builder */}
      {stage === 2 && (
        <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
          {/* 70–80% Live Illustrated Daylight Hue City View */}
          <div className="space-y-2">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border-2 border-[#EBD9B5] bg-[#DFF3FF] shadow-inner">
              {/* Illustrated Sunlit Hue Riverbank & Heritage Landscape */}
              <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full">
                <defs>
                  <linearGradient id="hueCitySky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#87CEEB" />
                    <stop offset="50%" stopColor="#DFF3FF" />
                    <stop offset="100%" stopColor="#FFF8E8" />
                  </linearGradient>
                  <linearGradient id="hueCityRiver" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#2A9D8F" />
                    <stop offset="50%" stopColor="#3BA3C8" />
                    <stop offset="100%" stopColor="#2A9D8F" />
                  </linearGradient>
                </defs>
                <rect width="800" height="450" fill="url(#hueCitySky)" />
                <circle cx="715" cy="58" r="28" fill="#F5BF53" opacity="0.95" />
                <ellipse cx="145" cy="54" rx="46" ry="14" fill="#FFFFFF" opacity="0.88" />
                <ellipse cx="430" cy="48" rx="52" ry="15" fill="#FFFFFF" opacity="0.82" />
                {/* Distant Green Hills & North Bank */}
                <path d="M0,130 Q180,82 370,122 Q580,78 800,118 L800,210 L0,210 Z" fill="#9DD0A4" />
                <path d="M0,148 Q240,126 490,146 T800,142 L800,214 L0,214 Z" fill="#C7E6BE" />
                {/* Perfume River & Truong Tien Bridge */}
                <path d="M0,206 Q240,192 460,212 T800,204 L800,268 Q540,278 320,258 T0,270 Z" fill="url(#hueCityRiver)" />
                <path d="M235,232 Q290,202 345,232 Q400,202 455,232 Q510,202 565,232" fill="none" stroke="#FFFCF5" strokeWidth="3.5" opacity="0.92" />
                <line x1="215" y1="234" x2="585" y2="234" stroke="#FFF8E8" strokeWidth="4.5" />
                {/* South Bank Parkland & Paths */}
                <path d="M0,268 Q320,254 580,274 T800,264 L800,450 L0,450 Z" fill="#B5E0B1" />
                <path d="M60,340 Q270,300 470,335 T750,315" fill="none" stroke="#FFF4D8" strokeWidth="22" strokeLinecap="round" opacity="0.88" />
                {/* Live Trees reacting to Environment Score */}
                {metrics.environment >= 35 && (
                  <g fill="#559B72">
                    <circle cx="88" cy="176" r="18" />
                    <circle cx="660" cy="170" r="22" />
                    <circle cx="720" cy="340" r="24" />
                    <circle cx="110" cy="365" r="20" />
                  </g>
                )}
              </svg>

              <span className="absolute left-3 top-[47%] rounded-lg border border-white/80 bg-[#FFFCF5]/92 px-2 py-0.5 text-[10px] font-extrabold text-[#1F6A7D] shadow-xs">
                Sông Hương · Cầu Trường Tiền
              </span>

              {/* 6 Interactive Architectural City Zones */}
              {HUE_CITY_PROJECTS.map((p) => {
                const active = selectedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onMouseEnter={() => setHoveredProjectId(p.id)}
                    onMouseLeave={() => setHoveredProjectId(null)}
                    onClick={() => toggleProject(p)}
                    style={
                      active
                        ? { left: `${p.zonePos.x}%`, top: `${p.zonePos.y}%`, backgroundColor: p.color }
                        : { left: `${p.zonePos.x}%`, top: `${p.zonePos.y}%` }
                    }
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 px-3 py-2 text-center transition cursor-pointer ${
                      active
                        ? 'border-[#FFF8E8] text-white shadow-lg scale-105'
                        : 'border-dashed border-[#A68B5B] bg-[#FFFCF5]/92 text-[#243A36] hover:border-[#28584C] hover:bg-white shadow-sm'
                    }`}
                  >
                    <Building2 className="mx-auto h-4 w-4" />
                    <p className="mt-0.5 text-[10px] font-black whitespace-nowrap">{p.shortTag}</p>
                    <p className="text-[9px] font-bold opacity-95">{active ? '✓ Đã xây' : `${p.cost}đ`}</p>
                  </button>
                );
              })}

              <span className="absolute bottom-2 right-2 rounded-lg border border-[#EBD9B5] bg-[#FFFCF5]/92 px-2 py-0.5 text-[9px] font-extrabold text-[#243A36]">
                Mô hình quy hoạch sư phạm — không phải quy hoạch hành chính chính thức
              </span>
            </div>

            {builderNotice && (
              <p className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 font-bold text-rose-800">
                {builderNotice}
              </p>
            )}

            {/* Project Picker Pills */}
            <div className="grid gap-1.5 sm:grid-cols-3">
              {HUE_CITY_PROJECTS.map((p) => {
                const active = selectedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onMouseEnter={() => setHoveredProjectId(p.id)}
                    onClick={() => toggleProject(p)}
                    className={`rounded-xl border p-2 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#18594b] bg-[#eef7f4] ring-1 ring-[#18594b]'
                        : 'border-[#d6c6a4] bg-white hover:bg-[#faf5e8]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-extrabold">
                      <span>{active ? '✓ ' : '+ '}{p.name}</span>
                      <span className="font-mono text-[#9c2824]">{p.cost}đ</span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-[#556d65]">
                      DS+{p.heritage} · MT+{p.environment} · KT+{p.economy} · CĐ+{p.community}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Sidebar: Budget + 4 Indices + Actions */}
          <div className="space-y-3 rounded-2xl border border-[#dfd0b1] bg-[#fffdf7] p-3.5">
            <div className="flex items-center justify-between border-b border-[#ece2cc] pb-2">
              <span className="font-extrabold text-[#184f40]">Ngân sách mô phỏng</span>
              <span className="font-mono text-base font-black text-[#9c2824]">
                {metrics.remaining}/100đ
              </span>
            </div>

            {[
              { label: 'Bảo tồn di sản', val: metrics.heritage, preview: hoveredProject?.heritage ?? 0, color: '#9c2824' },
              { label: 'Bảo vệ môi trường', val: metrics.environment, preview: hoveredProject?.environment ?? 0, color: '#2d6a4f' },
              { label: 'Phát triển kinh tế', val: metrics.economy, preview: hoveredProject?.economy ?? 0, color: '#1d4e89' },
              { label: 'Phúc lợi cộng đồng', val: metrics.community, preview: hoveredProject?.community ?? 0, color: '#7c3aed' },
            ].map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold">
                  <span>{bar.label}</span>
                  <span>
                    {bar.val}/100
                    {hoveredProject && !selectedIds.includes(hoveredProject.id) && bar.preview > 0 && (
                      <span className="ml-1 text-emerald-700">(+{bar.preview})</span>
                    )}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ebe3d1]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${bar.val}%`, backgroundColor: bar.color }}
                  />
                </div>
              </div>
            ))}

            <div className="flex gap-1.5 pt-1">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => setSelectedIds((p) => p.slice(0, -1))}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1 rounded-xl border-2 border-[#CBB890] bg-white py-2 font-bold text-[#20332E] disabled:bg-[#EAE3D5] disabled:text-[#6E675C] cursor-pointer"
              >
                <Undo2 className="h-3.5 w-3.5" /> Hoàn tác
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="inline-flex items-center gap-1 rounded-xl border border-[#cdb891] bg-white px-2.5 py-1.5 font-bold cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
              </button>
            </div>

            <button
              type="button"
              onClick={downloadSnapshot}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#18594b] bg-white py-1.5 font-extrabold text-[#18594b] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Chụp ảnh bản quy hoạch
            </button>

            <button
              type="button"
              disabled={selectedIds.length < 3}
              onClick={() => setStage(3)}
              className="min-h-[46px] w-full rounded-xl bg-[#194C42] py-2.5 font-extrabold text-[#FFF9ED] disabled:bg-[#C6BEB0] disabled:text-[#4E473D] cursor-pointer"
            >
              Sang Chặng 3: Phản biện ({selectedIds.length}/3+ dự án) →
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: Reflection & Submission */}
      {stage === 3 && (
        <div className="space-y-3 rounded-2xl border border-[#dfd0b1] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#eef7f4] px-3 py-2 text-[11px] font-bold text-[#18594b]">
            <span>Đã chọn {selectedIds.length} dự án ({metrics.spent}/100đ)</span>
            <span>Di sản {metrics.heritage} · Môi trường {metrics.environment} · Kinh tế {metrics.economy} · Cộng đồng {metrics.community}</span>
          </div>

          <div>
            <label className="font-extrabold text-[#184f40]">1. Vì sao em lựa chọn những dự án này?</label>
            <textarea
              rows={2}
              value={reasonWhy}
              onChange={(e) => setReasonWhy(e.target.value)}
              placeholder="Nêu lí do ưu tiên của em..."
              className="mt-1 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2.5"
            />
          </div>

          <div>
            <label className="font-extrabold text-[#184f40]">2. Em đã cân bằng bảo tồn di sản và phát triển thành phố như thế nào?</label>
            <textarea
              rows={2}
              value={balanceExplain}
              onChange={(e) => setBalanceExplain(e.target.value)}
              placeholder="Giải thích cách em cân đối giữa di sản, môi trường, kinh tế và cộng đồng..."
              className="mt-1 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2.5"
            />
          </div>

          <div>
            <label className="font-extrabold text-[#184f40]">3. Nếu được bổ sung ngân sách, em muốn ưu tiên điều gì? (tùy chọn)</label>
            <input
              type="text"
              value={extraBudgetIdea}
              onChange={(e) => setExtraBudgetIdea(e.target.value)}
              placeholder="Ví dụ: Bổ sung hạ tầng giao thông xanh kết nối làng nghề..."
              className="mt-1 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-2"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setStage(2)}
              className="rounded-xl border border-[#cdb891] bg-white px-3.5 py-2 font-bold cursor-pointer"
            >
              ← Chỉnh sửa quy hoạch
            </button>
            <button
              type="button"
              disabled={!canSubmit}
              data-testid={`complete-mission-${mission.missionId}`}
              onClick={() =>
                onComplete({
                  missionId: mission.missionId,
                  score: 100,
                  maxScore: 100,
                  correctActions: 5 + selectedIds.length,
                  incorrectActions: 0,
                  reviewStatus: 'PENDING_REVIEW',
                  summaryText: `Bản quy hoạch Huế tương lai (${metrics.spent}/100đ): ${reasonWhy.trim()}`,
                  artifactType: 'FUTURE_HUE_CITY',
                  artifactPayload: {
                    selectedProjectIds: selectedIds,
                    metrics,
                    reasonWhy: reasonWhy.trim(),
                    balanceExplain: balanceExplain.trim(),
                    extraBudgetIdea: extraBudgetIdea.trim(),
                  },
                })
              }
              className="min-h-[48px] inline-flex items-center gap-1.5 rounded-xl bg-[#194C42] px-5 py-3 font-extrabold text-[#FFF9ED] disabled:bg-[#C6BEB0] disabled:text-[#4E473D] cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Gửi bản quy hoạch cho thầy cô</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}