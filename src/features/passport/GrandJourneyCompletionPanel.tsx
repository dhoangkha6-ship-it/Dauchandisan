import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  Film,
  Printer,
  Sparkles,
  X,
} from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';

interface JourneySummaryPayload {
  explorerDisplayName: string;
  passport: { passportId: string; explorerCode: string; issuedAt: string } | null;
  stampSlots: Array<{ stampId: string; slotNumber: number; slotCode: string; earned: boolean; awardedAt: string | null }>;
  summary: { earnedStampsCount: number; totalSlotsCount: number; completedJourneysCount: number };
  certificateEligible: boolean;
  certificate: { certificateCode: string; displayName: string; stampsCount: number; issuedAt: string } | null;
  achievements: Array<{ id: string; title: string; unlocked: boolean; condition: string }>;
  artifacts: Array<{
    id: string;
    stationId: string;
    missionId: string;
    artifactType: string;
    title: string;
    reviewStatus: string;
    rubricScore: number | null;
    teacherFeedback: string | null;
    createdAt: string;
  }>;
}

const FIVE_K_REFLECTION_PROMPTS = [
  { code: 'K1 Khởi hành', prompt: 'Em đã khám phá được điều gì mới mẻ nhất trên hành trình?' },
  { code: 'K2 Khám phá', prompt: 'Kiến thức hoặc hiện vật nào về Huế khiến em ấn tượng nhất?' },
  { code: 'K3 Kiểm chứng', prompt: 'Nhiệm vụ thực hành nào giúp em hiểu sâu hơn về quê hương?' },
  { code: 'K4 Kết nối', prompt: 'Em có thể vận dụng những điều đã học vào đời sống như thế nào?' },
  { code: 'K5 Khắc dấu', prompt: 'Em muốn làm gì để góp phần giữ gìn và lan tỏa di sản Huế?' },
] as const;

const CINEMATIC_SCENES = [
  {
    title: 'Cảnh 01 · Trở về Thư viện FPT School Huế',
    body: 'Hành trình khám phá 8 trạm di sản xứ Huế đã đưa em đi từ lớp trầm tích cổ xưa đến đô thị di sản tương lai.',
  },
  {
    title: 'Cảnh 02 · Lời chúc từ Robot AI DẤU',
    body: '“Chúc mừng em! Mỗi dấu chân trong hành trình đều lưu giữ một câu chuyện về quê hương.”',
  },
  {
    title: 'Cảnh 03 · Mở Hộ chiếu Di sản',
    body: 'Tám ô con dấu tri thức sáng rực trên trang giấy di sản, ghi nhận nỗ lực học tập chân thực của em.',
  },
  {
    title: 'Cảnh 04 · Dấu ấn 8 trạm di sản Huế',
    body: 'Từ Khảo cổ cổ xưa, Thuận Hóa – Phú Xuân, Đại Nội, Làng Sình, Thanh âm xứ Huế đến Bạch Mã – Tam Giang và Huế tương lai.',
  },
  {
    title: 'Cảnh 05 · Tổng kết Hành trình của em',
    body: 'Em đã sẵn sàng xem lại Hồ sơ sản phẩm học tập số và Chứng nhận Hoàn thành Hành trình Khám phá Di sản!',
  },
] as const;

export function GrandJourneyCompletionPanel() {
  const token = useSessionStore((s) => s.accessToken);
  const [data, setData] = useState<JourneySummaryPayload | null>(null);
  const [cinematicOpen, setCinematicOpen] = useState(false);
  const [cinematicIdx, setCinematicIdx] = useState(0);
  const [certNotice, setCertNotice] = useState<string | null>(null);
  const [reflectionAnswers, setReflectionAnswers] = useState<Record<string, string>>({});
  const [reflectionSaved, setReflectionSaved] = useState(false);

  const authHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { Accept: 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  };

  const loadSummary = async () => {
    const resp = await fetch('/api/passport/journey-summary', {
      headers: authHeaders(),
      credentials: 'include',
    });
    const json = (await resp.json().catch(() => ({}))) as { ok?: boolean } & Partial<JourneySummaryPayload>;
    if (resp.ok && json.ok) {
      setData(json as JourneySummaryPayload);
    }
  };

  useEffect(() => {
    void loadSummary();
  }, [token]);

  const claimCertificate = async () => {
    setCertNotice(null);
    const resp = await fetch('/api/passport/certificate', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
    });
    const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; message?: string };
    if (resp.ok && json.ok) {
      setCertNotice('✓ Đã xác thực và cấp Chứng nhận Hoàn thành Hành trình Khám phá Di sản!');
      await loadSummary();
    } else {
      setCertNotice(json.message || 'Chưa đủ 8/8 con dấu hợp lệ để cấp chứng nhận.');
    }
  };

  const downloadCertificatePng = () => {
    if (!data?.certificate) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1120;
    canvas.height = 790;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#faf5e6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#18594b';
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
    ctx.strokeStyle = '#d4a446';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

    ctx.fillStyle = '#18594b';
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('DẤU CHÂN DI SẢN · AI EDUCAMP 2027', canvas.width / 2, 120);

    ctx.fillStyle = '#9c2824';
    ctx.font = 'bold 34px serif';
    ctx.fillText('CHỨNG NHẬN HOÀN THÀNH HÀNH TRÌNH KHÁM PHÁ DI SẢN', canvas.width / 2, 185);

    ctx.fillStyle = '#17322b';
    ctx.font = 'bold 42px serif';
    ctx.fillText(data.certificate.displayName, canvas.width / 2, 290);

    ctx.font = '20px sans-serif';
    ctx.fillText(
      'Ghi nhận hành trình tìm hiểu lịch sử, văn hóa, thiên nhiên và những giá trị đặc sắc của vùng đất Huế.',
      canvas.width / 2,
      365,
    );

    ctx.fillStyle = '#6c4812';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(
      `Mã chứng nhận: ${data.certificate.certificateCode}  ·  Con dấu hợp lệ: ${data.certificate.stampsCount}/8  ·  Ngày cấp: ${data.certificate.issuedAt.slice(0, 10)}`,
      canvas.width / 2,
      450,
    );

    ctx.fillStyle = '#4e645d';
    ctx.font = '14px sans-serif';
    ctx.fillText(
      'Ghi nhận hoàn thành trong nền tảng học tập DẤU CHÂN DI SẢN (không phải văn bằng nhà nước).',
      canvas.width / 2,
      690,
    );

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `chung_nhan_${data.certificate.certificateCode}.png`;
    a.click();
  };

  const save5KReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    const filled = Object.values(reflectionAnswers).filter((v) => v.trim().length > 0);
    if (filled.length === 0) return;
    const resp = await fetch('/api/passport/artifacts', {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        stationId: 'HUE-08',
        missionId: 'REFLECTION_5K_FINAL',
        gradeLevel: 'ALL',
        artifactType: 'OPEN_REFLECTION',
        title: 'Phản tư tổng kết Hành trình theo Mô hình 5K',
        payload: reflectionAnswers,
        reviewStatus: 'PENDING_REVIEW',
      }),
    });
    if (resp.ok) {
      setReflectionSaved(true);
      await loadSummary();
    }
  };

  if (!data) {
    return (
      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 text-xs text-[#4b625a]">
        Đang đồng bộ Hành trình của em, Hồ sơ sản phẩm học tập số và Chứng nhận...
      </div>
    );
  }

  return (
    <div data-testid="grand-journey-completion-panel" className="space-y-6 text-xs text-[#17322b]">
      {/* Header CTA Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-[#d4a446] bg-gradient-to-r from-[#173f33] to-[#1e5a49] p-5 text-[#fff8e8] shadow-md">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#f4d482]">
            PHASE 18 · HÀNH TRÌNH CỦA EM & HỒ SƠ HỌC TẬP SỐ
          </p>
          <h2 className="mt-1 font-display text-xl font-black">
            {data.explorerDisplayName} · {data.summary.earnedStampsCount}/8 Con dấu Di sản Huế
          </h2>
          <p className="mt-1 text-xs text-[#d5e4dc]">
            Mã hộ chiếu: <strong>{data.passport?.explorerCode ?? 'Chưa cấp'}</strong> · Sản phẩm thực tế đã lưu:{' '}
            <strong>{data.artifacts.length}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="open-final-cinematic-btn"
            onClick={() => {
              setCinematicIdx(0);
              setCinematicOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4a446] px-3.5 py-2 text-xs font-black text-[#17322b] hover:bg-[#e3b85e] cursor-pointer"
          >
            <Film className="h-4 w-4" />
            <span>Xem Dấu ấn Hành trình</span>
          </button>
          <button
            type="button"
            data-testid="claim-certificate-btn"
            onClick={() => void claimCertificate()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#f4d482]/60 bg-white/10 px-3.5 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-white/20 cursor-pointer"
          >
            <Award className="h-4 w-4 text-[#f4d482]" />
            <span>{data.certificate ? 'Đã cấp Chứng nhận' : 'Xét cấp Chứng nhận (8/8 dấu)'}</span>
          </button>
        </div>
      </div>

      {certNotice && (
        <p className="rounded-xl border border-[#d4a446] bg-[#fff8e4] px-4 py-2 font-bold text-[#6c4812]">
          {certNotice}
        </p>
      )}

      {/* Heritage Completion Certificate Card */}
      {data.certificate && (
        <section
          data-testid="heritage-certificate-card"
          className="rounded-3xl border-4 border-[#18594b] bg-[#faf5e6] p-6 text-center shadow-lg space-y-2.5"
        >
          <p className="font-mono text-[11px] font-black uppercase tracking-widest text-[#18594b]">
            DẤU CHÂN DI SẢN · AI EDUCAMP 2027
          </p>
          <h3 className="font-display text-2xl font-black text-[#9c2824]">
            CHỨNG NHẬN HOÀN THÀNH HÀNH TRÌNH KHÁM PHÁ DI SẢN
          </h3>
          <p className="font-display text-xl font-black text-[#17322b]">
            {data.certificate.displayName}
          </p>
          <p className="mx-auto max-w-xl text-xs text-[#344e46]">
            “Ghi nhận hành trình tìm hiểu lịch sử, văn hóa, thiên nhiên và những giá trị đặc sắc của vùng đất Huế.”
          </p>
          <p className="font-mono text-[11px] font-bold text-[#6c4812]">
            Mã chứng nhận: {data.certificate.certificateCode} · {data.certificate.stampsCount}/8 con dấu hợp lệ · Ngày cấp:{' '}
            {data.certificate.issuedAt.slice(0, 10)}
          </p>
          <p className="text-[10px] italic text-[#5e736b]">
            Ghi nhận hoàn thành trong nền tảng học tập DẤU CHÂN DI SẢN (không phải văn bằng nhà nước).
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={downloadCertificatePng}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#18594b] px-4 py-2 font-extrabold text-[#fff8e8] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Tải ảnh PNG
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#18594b] bg-white px-4 py-2 font-extrabold text-[#18594b] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> In / Xuất PDF
            </button>
          </div>
        </section>
      )}

      {/* Achievement Titles Grid */}
      <section className="rounded-2xl border border-[#dfd0b1] bg-white p-5 space-y-3">
        <h3 className="font-display text-sm font-black text-[#184f40] flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-[#c89632]" />
          <span>Hệ thống Danh hiệu Hành trình Di sản ({data.achievements.filter((a) => a.unlocked).length}/{data.achievements.length})</span>
        </h3>
        <div className="grid gap-2 sm:grid-cols-3">
          {data.achievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-xl border p-3 ${
                ach.unlocked
                  ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
                  : 'border-[#e7dcc3] bg-[#faf7f0] text-[#5c726a]'
              }`}
            >
              <p className="font-extrabold flex items-center gap-1">
                {ach.unlocked ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : '○'}
                <span>{ach.title}</span>
              </p>
              <p className="mt-0.5 text-[10px]">{ach.condition}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Digital Learning Portfolio (Real Saved Student Artifacts) */}
      <section className="rounded-2xl border border-[#dfd0b1] bg-white p-5 space-y-3">
        <h3 className="font-display text-sm font-black text-[#184f40] flex items-center gap-1.5">
          <BookOpen className="h-4 w-4 text-[#18594b]" />
          <span>Hồ sơ Sản phẩm Học tập Số ({data.artifacts.length} sản phẩm thực tế)</span>
        </h3>
        {data.artifacts.length === 0 ? (
          <p className="text-[#566d65]">
            Chưa có sản phẩm nào được lưu. Khi em hoàn thành Xưởng tranh Làng Sình (H05_M03), Thẻ Sứ giả Văn hóa (H06_M06), Phòng thí nghiệm Khí hậu/Dân số hoặc Quy hoạch Huế tương lai (H08_M06), sản phẩm thật sẽ tự động xuất hiện tại đây!
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {data.artifacts.map((art) => (
              <div key={art.id} className="rounded-xl border border-[#e3d5b5] bg-[#fffdf8] p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#eef7f4] px-2 py-0.5 font-mono text-[10px] font-bold text-[#18594b]">
                    {art.stationId} · {art.missionId}
                  </span>
                  <span className="text-[10px] font-bold text-[#7c5310]">{art.reviewStatus}</span>
                </div>
                <p className="font-bold text-[#17322b]">{art.title}</p>
                {art.teacherFeedback && (
                  <p className="rounded bg-emerald-50 px-2 py-1 text-[11px] text-emerald-900">
                    Nhận xét GV: {art.teacherFeedback}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5K Heritage Reflection */}
      <form onSubmit={(e) => void save5KReflection(e)} className="rounded-2xl border border-[#dfd0b1] bg-white p-5 space-y-3">
        <h3 className="font-display text-sm font-black text-[#184f40]">
          Phản tư Hành trình theo Mô hình 5K (K1 Khởi hành → K5 Khắc dấu)
        </h3>
        <div className="grid gap-2.5 md:grid-cols-2">
          {FIVE_K_REFLECTION_PROMPTS.map((item) => (
            <div key={item.code} className="space-y-1">
              <label className="font-bold text-[#18594b]">
                {item.code}: <span className="font-normal text-[#385249]">{item.prompt}</span>
              </label>
              <input
                type="text"
                value={reflectionAnswers[item.code] ?? ''}
                onChange={(e) => setReflectionAnswers((p) => ({ ...p, [item.code]: e.target.value }))}
                placeholder="Ghi cảm nhận ngắn của em..."
                className="w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between">
          {reflectionSaved ? (
            <span className="font-bold text-emerald-700">✓ Đã lưu Phản tư 5K vào Hồ sơ học tập số!</span>
          ) : (
            <span className="text-[11px] text-[#5e736b]">Lưu trực tiếp vào tài khoản học sinh, không chia sẻ công khai.</span>
          )}
          <button
            type="submit"
            className="rounded-xl bg-[#18594b] px-4 py-2 font-extrabold text-[#fff8e8] cursor-pointer"
          >
            Lưu Phản tư 5K
          </button>
        </div>
      </form>

      {/* Final Cinematic Modal (Skippable 5-Scene Ceremony) */}
      {cinematicOpen && (
        <div
          data-testid="final-cinematic-modal"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-xl rounded-3xl border-2 border-[#d4a446] bg-gradient-to-b from-[#173f33] to-[#102b23] p-6 text-center text-[#fff8e8] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold text-[#f4d482]">
                DẤU ẤN HÀNH TRÌNH · {cinematicIdx + 1}/{CINEMATIC_SCENES.length}
              </span>
              <button
                type="button"
                data-testid="skip-cinematic-btn"
                onClick={() => setCinematicOpen(false)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" /> Bỏ qua
              </button>
            </div>

            <div className="rounded-2xl border border-[#d4a446]/40 bg-white/5 p-6 space-y-2">
              <h3 className="font-display text-lg font-black text-[#f4d482]">
                {CINEMATIC_SCENES[cinematicIdx].title}
              </h3>
              <p className="text-sm leading-relaxed text-[#f3ece0]">
                {CINEMATIC_SCENES[cinematicIdx].body}
              </p>
            </div>

            <div className="flex justify-center gap-2">
              {cinematicIdx < CINEMATIC_SCENES.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCinematicIdx((i) => i + 1)}
                  className="rounded-xl bg-[#d4a446] px-5 py-2 text-xs font-black text-[#17322b] cursor-pointer"
                >
                  Tiếp theo →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCinematicOpen(false)}
                  className="rounded-xl bg-[#d4a446] px-5 py-2 text-xs font-black text-[#17322b] cursor-pointer"
                >
                  Xem Hành trình & Chứng nhận
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}