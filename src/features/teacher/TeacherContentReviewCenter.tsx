import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookCheck,
  CheckCircle2,
  Edit3,
  Flag,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';

interface ReviewKnowledgeItem {
  knowledgeId: string;
  sourceId: string;
  gradeLevel: 'GRADE_6' | 'GRADE_7' | 'GRADE_8';
  topic: string;
  lessonTitle: string;
  sectionTitle: string;
  printedPage: string;
  pdfPage: string;
  category: string;
  contentSummary: string;
  keyFacts: string[];
  relatedStationIds: string[];
  relatedMissionIds: string[];
  sourceEvidence: Array<{ type: string; printedPage: string; pdfPage: string; excerpt: string }>;
  reviewStatus: string;
  displayStatus: string;
  sourceVerified: boolean;
  teacherApproved: boolean;
  questionsApproved: boolean;
  npcDialogueApproved: boolean;
  materialsApproved: boolean;
  rubricApproved: boolean;
  reviewNotes: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  version: string;
}

interface ReviewIssueItem {
  id: string;
  knowledgeId: string;
  sourceId: string;
  printedPage: string;
  issueType: string;
  description: string;
  status: string;
  reportedByName: string;
  createdAt: string;
}

const DISPLAY_STATUS_STYLES: Record<string, string> = {
  'Đã xuất bản': 'bg-emerald-100 text-emerald-900 border-emerald-300',
  'Đã kiểm chứng': 'bg-teal-100 text-teal-900 border-teal-300',
  'Chờ kiểm duyệt': 'bg-amber-100 text-amber-900 border-amber-300',
  'Có mâu thuẫn': 'bg-rose-100 text-rose-900 border-rose-300',
  'Thiếu nguồn': 'bg-orange-100 text-orange-900 border-orange-300',
  'Thiếu tài nguyên': 'bg-purple-100 text-purple-900 border-purple-300',
};

const GRADE_LABEL: Record<string, string> = {
  GRADE_6: 'Lớp 6',
  GRADE_7: 'Lớp 7',
  GRADE_8: 'Lớp 8',
};

export function TeacherContentReviewCenter() {
  const token = useSessionStore((s) => s.accessToken);
  const [items, setItems] = useState<ReviewKnowledgeItem[]>([]);
  const [issues, setIssues] = useState<ReviewIssueItem[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    teacherApproved: 0,
    published: 0,
    needsVerification: 0,
    pendingReview: 0,
  });
  const [gradeFilter, setGradeFilter] = useState('');
  const [stationFilter, setStationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editSummary, setEditSummary] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [issueType, setIssueType] = useState('ERROR_REPORT');
  const [issueDesc, setIssueDesc] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const authHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { Accept: 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (gradeFilter) qs.set('gradeLevel', gradeFilter);
      if (stationFilter) qs.set('stationId', stationFilter);
      if (statusFilter) qs.set('displayStatus', statusFilter);
      const resp = await fetch(`/api/curriculum/review/items?${qs.toString()}`, {
        headers: authHeaders(),
        credentials: 'include',
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        items?: ReviewKnowledgeItem[];
        issues?: ReviewIssueItem[];
        summary?: typeof summary;
      };
      if (data.ok && Array.isArray(data.items)) {
        setItems(data.items);
        if (data.issues) setIssues(data.issues);
        if (data.summary) setSummary(data.summary);
        if (!selectedId && data.items.length > 0) {
          setSelectedId(data.items[0].knowledgeId);
          setEditSummary(data.items[0].contentSummary);
          setEditNotes(data.items[0].reviewNotes);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [gradeFilter, stationFilter, statusFilter, token]);

  const selected = items.find((i) => i.knowledgeId === selectedId) ?? items[0] ?? null;

  const selectItem = (item: ReviewKnowledgeItem) => {
    setSelectedId(item.knowledgeId);
    setEditSummary(item.contentSummary);
    setEditNotes(item.reviewNotes);
    setFeedback(null);
  };

  const updateItem = async (patch: Record<string, unknown>, successMsg: string) => {
    if (!selected) return;
    setFeedback(null);
    const resp = await fetch(`/api/curriculum/review/items/${encodeURIComponent(selected.knowledgeId)}`, {
      method: 'PUT',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(patch),
    });
    const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; message?: string };
    if (resp.ok && data.ok) {
      setFeedback(`✓ ${successMsg}`);
      await loadData();
    } else {
      setFeedback(data.message || 'Không thể lưu cập nhật kiểm duyệt.');
    }
  };

  const submitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || issueDesc.trim().length < 6) return;
    setFeedback(null);
    const resp = await fetch(
      `/api/curriculum/review/items/${encodeURIComponent(selected.knowledgeId)}/issues`,
      {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ issueType, description: issueDesc.trim() }),
      },
    );
    const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; message?: string };
    if (resp.ok && data.ok) {
      setIssueDesc('');
      setFeedback('✓ Đã ghi nhận báo lỗi / đề xuất cập nhật học liệu vào SQLite.');
      await loadData();
    } else {
      setFeedback(data.message || 'Không thể gửi báo lỗi.');
    }
  };

  return (
    <div data-testid="teacher-content-review-center" className="space-y-4">
      {/* KPI Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Tổng mục tri thức GDĐP', value: summary.total, tone: 'text-[#18594b]' },
          { label: 'Chờ GV kiểm duyệt', value: summary.pendingReview, tone: 'text-amber-700' },
          { label: 'Cần đối chiếu / Có lưu ý', value: summary.needsVerification, tone: 'text-rose-700' },
          { label: 'GV đã phê duyệt', value: summary.teacherApproved, tone: 'text-teal-700' },
          { label: 'Đã xuất bản chính thức', value: summary.published, tone: 'text-emerald-700' },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-[#dfd0b1] bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-bold text-[#526961]">{card.label}</p>
            <p className={`mt-1 font-display text-2xl font-black ${card.tone}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#dfd0b1] bg-[#fffdf7] p-3">
        <select
          aria-label="Lọc theo khối lớp"
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="rounded-xl border border-[#cdb891] bg-white px-3 py-1.5 text-xs font-bold"
        >
          <option value="">Tất cả khối (6–7–8)</option>
          <option value="GRADE_6">Lớp 6 (GDDP_HUE_06)</option>
          <option value="GRADE_7">Lớp 7 (GDDP_HUE_07)</option>
          <option value="GRADE_8">Lớp 8 (GDDP_HUE_08)</option>
        </select>

        <select
          aria-label="Lọc theo trạm di sản"
          value={stationFilter}
          onChange={(e) => setStationFilter(e.target.value)}
          className="rounded-xl border border-[#cdb891] bg-white px-3 py-1.5 text-xs font-bold"
        >
          <option value="">Tất cả 8 trạm di sản</option>
          {['HUE-01', 'HUE-02', 'HUE-03', 'HUE-04', 'HUE-05', 'HUE-06', 'HUE-07', 'HUE-08'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          aria-label="Lọc theo trạng thái kiểm duyệt"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#cdb891] bg-white px-3 py-1.5 text-xs font-bold"
        >
          <option value="">Mọi trạng thái</option>
          <option value="Chờ kiểm duyệt">Chờ kiểm duyệt</option>
          <option value="Có mâu thuẫn">Có mâu thuẫn</option>
          <option value="Đã kiểm chứng">Đã kiểm chứng</option>
          <option value="Đã xuất bản">Đã xuất bản</option>
          <option value="Thiếu nguồn">Thiếu nguồn</option>
          <option value="Thiếu tài nguyên">Thiếu tài nguyên</option>
        </select>

        <span className="ml-auto text-[11px] font-semibold text-[#5b7169]">
          Hiển thị {items.length} mục · Quy tắc: không tự động đánh dấu GV duyệt
        </span>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#34a87e] bg-[#ecfdf5] px-3.5 py-2 text-xs font-bold text-[#145341]">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-6 text-xs text-[#4b625a]">
          Đang tải kho tri thức GDĐP 6–7–8 từ SQLite...
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
          {/* Left Master List */}
          <div className="max-h-[620px] space-y-2 overflow-y-auto rounded-2xl border border-[#dfd0b1] bg-white p-2.5">
            {items.map((item) => {
              const active = selected?.knowledgeId === item.knowledgeId;
              const badgeCls =
                DISPLAY_STATUS_STYLES[item.displayStatus] ?? 'bg-slate-100 text-slate-800 border-slate-300';
              return (
                <button
                  key={item.knowledgeId}
                  type="button"
                  onClick={() => selectItem(item)}
                  className={`w-full rounded-xl border p-2.5 text-left text-xs transition cursor-pointer ${
                    active
                      ? 'border-[#18594b] bg-[#eef7f4] shadow-xs'
                      : 'border-[#ece2cc] bg-[#fffdf8] hover:border-[#cdb891]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-black text-[#18594b]">
                      {item.knowledgeId} · {GRADE_LABEL[item.gradeLevel]}
                    </span>
                    <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${badgeCls}`}>
                      {item.displayStatus}
                    </span>
                  </div>
                  <p className="mt-1 font-bold text-[#17322b] line-clamp-2">{item.lessonTitle}</p>
                  <p className="mt-0.5 text-[10px] text-[#5c726a]">
                    Trang in: {item.printedPage} (PDF {item.pdfPage}) · Trạm: {item.relatedStationIds.join(', ')}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Inspection & Approval Workspace */}
          {selected && (
            <div className="space-y-4 rounded-2xl border border-[#dfd0b1] bg-white p-4 sm:p-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#efe5cf] pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-[#18594b] px-2 py-0.5 font-mono text-[11px] font-bold text-[#fff8e8]">
                      {selected.knowledgeId}
                    </span>
                    <span className="rounded-lg bg-[#f4ecd8] px-2 py-0.5 font-mono text-[11px] font-bold text-[#6c4812]">
                      {selected.sourceId} · Trang in {selected.printedPage} · PDF {selected.pdfPage}
                    </span>
                    <span className="rounded-lg border border-[#d6cfc0] px-2 py-0.5 font-mono text-[10px]">
                      v{selected.version}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-black text-[#17322b]">
                    {selected.lessonTitle}
                  </h3>
                  <p className="text-[11px] text-[#4b625a]">
                    Chủ đề: <strong>{selected.topic}</strong> · Mục: {selected.sectionTitle}
                  </p>
                </div>
                {selected.reviewedBy && (
                  <div className="rounded-xl bg-[#eef7f4] px-2.5 py-1.5 text-[10px] text-[#18594b]">
                    Duyệt gần nhất: <strong>{selected.reviewedBy}</strong>
                  </div>
                )}
              </div>

              {/* Source Evidence Verification Box */}
              <div className="rounded-xl border border-[#e3d2a8] bg-[#fffaf0] p-3 space-y-1.5">
                <p className="font-extrabold text-[#6c4812] flex items-center gap-1.5">
                  <BookCheck className="h-3.5 w-3.5" />
                  <span>Đối chiếu trích đoạn trang gốc PDF</span>
                </p>
                {selected.sourceEvidence.map((ev, idx) => (
                  <p key={idx} className="text-[11px] leading-relaxed text-[#3b4e47]">
                    <span className="font-mono font-bold text-[#8a5710]">
                      [{ev.type} · Tr.in {ev.printedPage} / PDF {ev.pdfPage}]
                    </span>{' '}
                    {ev.excerpt}
                  </p>
                ))}
                {selected.reviewNotes && (
                  <p className="mt-1 flex items-start gap-1.5 rounded-lg bg-amber-100/70 px-2.5 py-1.5 text-[11px] font-semibold text-amber-950">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{selected.reviewNotes}</span>
                  </p>
                )}
              </div>

              {/* Editable Paraphrase Summary */}
              <div className="space-y-1.5">
                <label className="font-extrabold text-[#184f40] flex items-center gap-1">
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Nội dung diễn giải sư phạm (có thể chỉnh sửa trước khi duyệt)</span>
                </label>
                <textarea
                  rows={3}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  className="w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2.5 text-xs leading-relaxed"
                />
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Ghi chú kiểm duyệt của giáo viên..."
                  className="w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-1.5 text-xs"
                />
              </div>

              {/* Granular Component Approvals */}
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { key: 'questionsApproved', label: 'Duyệt câu hỏi & đáp án', val: selected.questionsApproved },
                  { key: 'npcDialogueApproved', label: 'Duyệt hội thoại NPC', val: selected.npcDialogueApproved },
                  { key: 'materialsApproved', label: 'Duyệt tư liệu & trích dẫn', val: selected.materialsApproved },
                  { key: 'rubricApproved', label: 'Duyệt Rubric chấm mở', val: selected.rubricApproved },
                ].map((chk) => (
                  <label
                    key={chk.key}
                    className="flex items-center justify-between rounded-xl border border-[#e3d7be] bg-[#faf6ec] px-3 py-2 cursor-pointer"
                  >
                    <span className="font-bold text-[#1f3b33]">{chk.label}</span>
                    <input
                      type="checkbox"
                      checked={chk.val}
                      onChange={(e) =>
                        void updateItem({ [chk.key]: e.target.checked }, `Đã cập nhật: ${chk.label}`)
                      }
                      className="h-4 w-4 accent-[#18594b]"
                    />
                  </label>
                ))}
              </div>

              {/* Primary Teacher Actions */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    void updateItem(
                      { contentSummary: editSummary, reviewNotes: editNotes },
                      'Đã lưu bản chỉnh sửa diễn giải vào SQLite.',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#cdb891] bg-white px-3.5 py-2 font-extrabold text-[#1f3b33] hover:bg-[#f4ecd8] cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Lưu diễn giải</span>
                </button>
                <button
                  type="button"
                  data-testid="review-approve-btn"
                  onClick={() =>
                    void updateItem(
                      {
                        contentSummary: editSummary,
                        reviewNotes: editNotes,
                        reviewStatus: 'approved',
                        displayStatus: 'Đã kiểm chứng',
                        teacherApproved: true,
                      },
                      'Giáo viên đã phê duyệt mục kiến thức (Đã kiểm chứng).',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#18594b] px-3.5 py-2 font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Phê duyệt (GV)</span>
                </button>
                <button
                  type="button"
                  data-testid="review-publish-btn"
                  onClick={() =>
                    void updateItem(
                      {
                        contentSummary: editSummary,
                        reviewNotes: editNotes,
                        reviewStatus: 'published',
                        displayStatus: 'Đã xuất bản',
                        teacherApproved: true,
                        questionsApproved: true,
                        npcDialogueApproved: true,
                        materialsApproved: true,
                        rubricApproved: true,
                      },
                      'Đã xuất bản phiên bản học liệu chính thức cho học sinh & Robot DẤU!',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#9c2824] px-3.5 py-2 font-extrabold text-[#fff8e8] hover:bg-[#b5322d] cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Xuất bản phiên bản</span>
                </button>
              </div>

              {/* Report Error / Propose Update Form */}
              <form
                onSubmit={(e) => void submitIssue(e)}
                className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 space-y-2"
              >
                <p className="font-extrabold text-rose-900 flex items-center gap-1.5">
                  <Flag className="h-3.5 w-3.5" />
                  <span>Báo lỗi kiến thức / Đề xuất cập nhật (lưu hàng đợi kiểm duyệt)</span>
                </p>
                <div className="grid gap-2 sm:grid-cols-[190px_1fr_auto]">
                  <select
                    value={issueType}
                    onChange={(e) => setIssueType(e.target.value)}
                    className="rounded-xl border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                  >
                    <option value="ERROR_REPORT">Báo lỗi kiến thức</option>
                    <option value="CONFLICT">Có mâu thuẫn nguồn</option>
                    <option value="UPDATE_PROPOSAL">Đề xuất cập nhật (vd: 2025)</option>
                    <option value="MISSING_SOURCE">Thiếu nguồn dẫn</option>
                    <option value="MISSING_ASSET">Thiếu tài nguyên minh họa</option>
                  </select>
                  <input
                    type="text"
                    value={issueDesc}
                    onChange={(e) => setIssueDesc(e.target.value)}
                    placeholder="Nhập mô tả sai lệch trang sách hoặc đề xuất cập nhật..."
                    className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-700 px-3 py-1.5 font-extrabold text-white hover:bg-rose-800 cursor-pointer"
                  >
                    <Send className="h-3 w-3" />
                    <span>Gửi báo cáo</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {issues.length > 0 && (
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4 space-y-2 text-xs">
          <h4 className="font-display text-sm font-black text-[#184f40]">
            Nhật ký báo lỗi & đề xuất cập nhật học liệu ({issues.length})
          </h4>
          {issues.slice(0, 6).map((iss) => (
            <div key={iss.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7d4] pt-2">
              <p className="text-[#233d35]">
                <span className="font-mono font-bold text-rose-800">[{iss.knowledgeId} · {iss.issueType}]</span>{' '}
                {iss.description}
              </p>
              <span className="text-[10px] text-[#5e736b]">
                {iss.reportedByName} · {iss.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}