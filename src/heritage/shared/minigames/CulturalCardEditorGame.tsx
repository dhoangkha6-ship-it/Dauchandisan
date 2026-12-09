import { useState } from 'react';
import { CheckCircle2, Download, Feather, Sparkles } from 'lucide-react';
import type { CurriculumGradeLevel } from '../../curriculum/curriculumTypes';
import type { MissionCompletionResult, SharedMissionSpec } from './sharedGameTypes';

const GRADE_TOPIC_SUGGESTIONS: Record<CurriculumGradeLevel, { topic: string; source: string; facts: [string, string, string] }> = {
  GRADE_6: {
    topic: 'Tiếng Huế & Âm nhạc truyền thống xứ Huế',
    source: 'GDĐP Lớp 6, tr. 39–42 và 55–61',
    facts: [
      'Phương ngữ Huế giàu sắc thái địa phương như mô (đâu), ni (này), tê (kia), răng (sao).',
      'Âm nhạc dân gian có Hò Huế và Lí Huế; âm nhạc chuyên nghiệp có Nhã nhạc cung đình và Ca Huế.',
      'Ngày 07/11/2003, Nhã nhạc cung đình Huế được UNESCO ghi danh Di sản văn hóa phi vật thể.',
    ],
  },
  GRADE_7: {
    topic: 'Văn học trung đại Thừa Thiên Huế',
    source: 'GDĐP Lớp 7, tr. 21–35',
    facts: [
      'Thơ ca trung đại tiêu biểu có Đào Duy Từ (Tư Dung vãn), Nguyễn Cư Trinh (Sãi Vãi), Ngô Thế Lân (Phong trúc tập).',
      'Văn xuôi trung đại Thừa Thiên Huế phát triển với hai thể loại chính là Kí và Truyện.',
      'Các tác phẩm phản ánh vẻ đẹp cảnh sắc, lịch sử và tâm hồn con người xứ Thuận Hóa – Phú Xuân.',
    ],
  },
  GRADE_8: {
    topic: 'Văn học (1900–1945) & Âm nhạc hiện đại Huế',
    source: 'GDĐP Lớp 8, tr. 25–50',
    facts: [
      'Thơ ca Huế 1900–1945 chia thành hai giai đoạn 1900–1932 và 1932–1945 với Ưng Bình Thúc Giạ Thị, Thảo Am, Tố Hữu...',
      'Văn xuôi nổi bật có Trần Thanh Mại (Túy Lý Vương), Đạm Phương nữ sử (Kim Tú Cầu), Thanh Tịnh (Quê mẹ).',
      'Tân nhạc Huế ghi dấu ấn sâu đậm với các nhạc sĩ Nguyễn Văn Thương (Trên sông Hương) và Trịnh Công Sơn.',
    ],
  },
};

const MOTIFS = [
  { id: 'LOTUS', label: 'Hoa sen & Sông Hương', accent: '#18594b' },
  { id: 'MUSIC', label: 'Đàn nguyệt & Thanh âm', accent: '#6c3483' },
  { id: 'BOOK', label: 'Thư phòng & Bản thảo', accent: '#9c2824' },
] as const;

/**
 * Phase 15 — H06_M06: Sứ giả văn hóa (Cultural Card Editor).
 * Rubric: 4 criteria x (0–2) = 8 pts, saved as `pending_review` for Teacher Workspace.
 */
export function CulturalCardEditorGame({
  mission,
  studentGrade,
  onComplete,
}: {
  mission: SharedMissionSpec;
  studentGrade: CurriculumGradeLevel;
  onComplete: (result: MissionCompletionResult) => void;
}) {
  const preset = GRADE_TOPIC_SUGGESTIONS[studentGrade] ?? GRADE_TOPIC_SUGGESTIONS.GRADE_6;
  const [title, setTitle] = useState(preset.topic);
  const [fact1, setFact1] = useState(preset.facts[0]);
  const [fact2, setFact2] = useState(preset.facts[1]);
  const [fact3, setFact3] = useState(preset.facts[2]);
  const [reflection, setReflection] = useState('');
  const [sourceText, setSourceText] = useState(preset.source);
  const [motif, setMotif] = useState<(typeof MOTIFS)[number]['id']>('MUSIC');
  const [draftSaved, setDraftSaved] = useState(false);

  const selectedMotif = MOTIFS.find((m) => m.id === motif) ?? MOTIFS[0];
  const isValid =
    title.trim().length >= 4 &&
    fact1.trim().length >= 8 &&
    fact2.trim().length >= 8 &&
    fact3.trim().length >= 8 &&
    reflection.trim().length >= 15;

  const downloadCardPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 460;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#d4a446';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);
    ctx.fillStyle = selectedMotif.accent;
    ctx.fillRect(24, 24, canvas.width - 48, 72);
    ctx.fillStyle = '#fff8e8';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`THẺ SỨ GIẢ VĂN HÓA HUẾ · ${title.trim().slice(0, 46)}`, 42, 68);

    ctx.fillStyle = '#17322b';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Ba dữ kiện chính xác:', 42, 132);
    ctx.font = '14px sans-serif';
    [fact1, fact2, fact3].forEach((f, idx) => {
      ctx.fillText(`• ${f.trim().slice(0, 88)}`, 48, 162 + idx * 34);
    });
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Cảm nhận của em:', 42, 286);
    ctx.font = 'italic 14px sans-serif';
    ctx.fillText(reflection.trim().slice(0, 92), 48, 314);
    ctx.fillStyle = '#6c4812';
    ctx.font = '12px sans-serif';
    ctx.fillText(`Nguồn học liệu: ${sourceText.trim()} | DẤU CHÂN DI SẢN – AI Educamp 2027`, 42, 412);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'the_su_gia_van_hoa_hue.png';
    a.click();
  };

  return (
    <div data-testid="cultural-card-editor" className="grid gap-5 lg:grid-cols-[1.25fr_1fr] text-base text-[#20332E]">
      {/* Editor Form */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap gap-2">
          {MOTIFS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMotif(m.id)}
              className={`min-h-[44px] rounded-xl border-2 px-3.5 py-2 text-sm font-extrabold cursor-pointer transition ${
                motif === m.id
                  ? 'border-[#194C42] bg-[#194C42] text-[#FFF9ED]'
                  : 'border-[#CBB890] bg-white text-[#20332E] hover:bg-[#FFF9ED]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div>
          <label className="text-base font-extrabold text-[#194C42]">Tiêu đề thẻ giới thiệu văn hóa Huế</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1.5 min-h-[46px] w-full rounded-xl border-2 border-[#CBB890] bg-white px-3.5 py-2 text-base font-bold text-[#20332E]"
          />
        </div>

        <div className="space-y-2">
          <label className="text-base font-extrabold text-[#194C42]">Ba dữ kiện chính xác theo sách GDĐP</label>
          {[
            { val: fact1, set: setFact1, ph: 'Dữ kiện 1...' },
            { val: fact2, set: setFact2, ph: 'Dữ kiện 2...' },
            { val: fact3, set: setFact3, ph: 'Dữ kiện 3...' },
          ].map((row, idx) => (
            <input
              key={idx}
              type="text"
              value={row.val}
              onChange={(e) => row.set(e.target.value)}
              placeholder={row.ph}
              className="min-h-[44px] w-full rounded-xl border-2 border-[#CBB890] bg-white px-3.5 py-2 text-base text-[#20332E]"
            />
          ))}
        </div>

        <div>
          <label className="text-base font-extrabold text-[#194C42]">Cảm nhận cá nhân (1–2 câu)</label>
          <textarea
            rows={3}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="Ví dụ: Em rất tự hào về âm nhạc và văn học Huế và muốn giới thiệu nét đẹp này tới bạn bè..."
            className="mt-1.5 w-full rounded-xl border-2 border-[#CBB890] bg-white p-3 text-base text-[#20332E]"
          />
        </div>

        <div>
          <label className="text-base font-extrabold text-[#194C42]">Thông tin nguồn học liệu</label>
          <input
            type="text"
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border-2 border-[#CBB890] bg-[#FFF9ED] px-3.5 py-2 text-sm font-semibold text-[#20332E]"
          />
        </div>
      </div>

      {/* Live Preview + Actions */}
      <div className="space-y-3.5">
        <div className="overflow-hidden rounded-2xl border-2 border-[#D9A441] bg-[#FFF9ED] shadow-md">
          <div className="px-4 py-3.5 text-[#FFF9ED]" style={{ backgroundColor: selectedMotif.accent }}>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FFE4A3]">
              Thẻ Sứ giả Văn hóa Huế
            </p>
            <h4 className="mt-0.5 font-display text-lg font-black">{title || 'Tiêu đề thẻ'}</h4>
          </div>
          <div className="space-y-3 p-4 text-base">
            <ul className="list-disc pl-5 space-y-1.5 text-[#20332E]">
              <li>{fact1}</li>
              <li>{fact2}</li>
              <li>{fact3}</li>
            </ul>
            <p className="rounded-xl border border-[#DFD0B1] bg-white p-3 italic text-[#795039]">
              "{reflection || 'Hãy viết 1–2 câu cảm nhận của em...'}"
            </p>
            <p className="text-sm font-bold text-[#194C42]">Nguồn: {sourceText}</p>
          </div>
        </div>

        <div className="rounded-xl border-2 border-[#D9A441] bg-[#FFF9ED] p-3 text-sm text-[#20332E]">
          <strong className="text-[#795039]">Rubric GV chấm (tối đa 8 điểm):</strong> Kiến thức chính xác (0–2) · Ví dụ cụ thể (0–2) · Diễn đạt rõ ràng (0–2) · Trân trọng văn hóa (0–2).
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDraftSaved(true)}
            className="min-h-[46px] flex-1 rounded-xl border-2 border-[#CBB890] bg-white px-4 py-2 text-base font-bold text-[#20332E] hover:bg-[#FFF9ED] cursor-pointer"
          >
            {draftSaved ? '✓ Đã lưu nháp' : 'Lưu bản nháp'}
          </button>
          <button
            type="button"
            onClick={downloadCardPng}
            className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border-2 border-[#194C42] bg-white px-4 py-2 text-base font-extrabold text-[#194C42] hover:bg-[#E5F6EE] cursor-pointer"
          >
            <Download className="h-4 w-4" /> Tải PNG
          </button>
        </div>

        <button
          type="button"
          disabled={!isValid}
          data-testid={`complete-mission-${mission.missionId}`}
          onClick={() =>
            onComplete({
              missionId: mission.missionId,
              score: 100,
              maxScore: 100,
              correctActions: 4,
              incorrectActions: 0,
              reviewStatus: 'PENDING_REVIEW',
              summaryText: `Thẻ Sứ giả Văn hóa "${title.trim()}": ${reflection.trim()}`,
              artifactType: 'CULTURAL_CARD',
              artifactPayload: {
                title: title.trim(),
                facts: [fact1.trim(), fact2.trim(), fact3.trim()],
                reflection: reflection.trim(),
                sourceRef: sourceText.trim(),
                motif,
                rubricMaxScore: 8,
              },
            })
          }
          className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#194C42] py-3 text-base font-extrabold text-[#FFF9ED] disabled:bg-[#C6BEB0] disabled:text-[#4E473D] hover:bg-[#133C34] cursor-pointer"
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>Gửi thẻ cho thầy cô nhận xét</span>
        </button>
      </div>
    </div>
  );
}