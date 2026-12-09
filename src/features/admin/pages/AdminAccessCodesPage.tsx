import { useEffect, useState, type FormEvent } from 'react';
import {
  Ban,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  KeyRound,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  Unlock,
  Users,
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { adminAccessApi, type AccessCodeItem, type AdminExtendedOverview } from '../services/adminAccessApi';

const CODE_TYPE_LABELS: Record<AccessCodeItem['codeType'], string> = {
  CLASSROOM: 'Mã lớp học (Classroom)',
  PERSONAL: 'Mã cá nhân 1 lần (Personal)',
  TEACHER: 'Mã giáo viên (Teacher)',
  DEMO: 'Mã trải nghiệm (Demo)',
  SESSION: 'Mã phiên đăng nhập (Session)',
};

const STATUS_BADGE: Record<AccessCodeItem['status'], string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  EXHAUSTED: 'bg-amber-50 text-amber-800 border-amber-200',
  EXPIRED: 'bg-slate-100 text-slate-700 border-slate-300',
  LOCKED: 'bg-orange-50 text-orange-800 border-orange-200',
  REVOKED: 'bg-rose-50 text-rose-800 border-rose-200',
  DRAFT: 'bg-slate-50 text-slate-600 border-slate-200',
};

export function AdminAccessCodesPage() {
  const [items, setItems] = useState<AccessCodeItem[]>([]);
  const [classes, setClasses] = useState<AdminExtendedOverview['classes']>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');

  // Create form state
  const [label, setLabel] = useState('');
  const [codeType, setCodeType] = useState<AccessCodeItem['codeType']>('CLASSROOM');
  const [targetRole, setTargetRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [prefix, setPrefix] = useState('HUE');
  const [classId, setClassId] = useState('');
  const [maxUses, setMaxUses] = useState(40);
  const [accessDurationDays, setAccessDurationDays] = useState<string>('30');
  const [expiresAt, setExpiresAt] = useState('');
  const [allowedEmailsText, setAllowedEmailsText] = useState('');
  const [bulkCount, setBulkCount] = useState(1);
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);
  const [generatingAllClasses, setGeneratingAllClasses] = useState(false);

  // Copy-once newly created codes modal
  const [createdReveal, setCreatedReveal] = useState<
    Array<{
      id: string;
      rawCode: string;
      maskedCode: string;
      label: string;
      codeType: string;
      className?: string | null;
      gradeLevel?: number | null;
      inviteLinkPath: string;
    }>
  >([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Redemptions modal
  const [redemptionsModal, setRedemptionsModal] = useState<{
    code: AccessCodeItem;
    rows: Array<{
      id: string;
      displayName: string;
      loginIdentifier: string;
      role: string;
      classCode: string | null;
      accessStatus: string;
      redeemedAt: string;
    }>;
  } | null>(null);

  // Revoke users modal (with dryRun preview)
  const [revokeModal, setRevokeModal] = useState<{
    code: AccessCodeItem;
    affectedCount: number;
    reason: string;
    submitting: boolean;
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [codesRes, extRes] = await Promise.all([
        adminAccessApi.listAccessCodes(),
        adminAccessApi.getExtendedOverview(),
      ]);
      setItems(codesRes.items);
      setClasses(extRes.classes);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải danh sách mã truy cập.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (label.trim().length < 2) {
      setError('Vui lòng nhập nhãn mô tả cho mã truy cập (tối thiểu 2 ký tự).');
      return;
    }
    setCreating(true);
    try {
      const allowedEmails = allowedEmailsText
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await adminAccessApi.createAccessCode({
        label: label.trim(),
        codeType,
        targetRole: codeType === 'TEACHER' ? 'TEACHER' : targetRole,
        prefix: prefix.trim() || 'HUE',
        classId: classId || null,
        maxUses: codeType === 'PERSONAL' ? 1 : Math.max(1, Number(maxUses) || 1),
        accessDurationDays: accessDurationDays.trim() ? Math.max(1, Number(accessDurationDays)) : null,
        registrationExpiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        allowedEmails,
        notes: notes.trim(),
        count: Math.min(20, Math.max(1, Number(bulkCount) || 1)),
      });
      setCreatedReveal(res.created);
      setLabel('');
      setNotes('');
      setAllowedEmailsText('');
      setNotice(res.message);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo mã truy cập.');
    } finally {
      setCreating(false);
    }
  };

  const handleGenerateAllClasses = async () => {
    setError(null);
    setNotice(null);
    setGeneratingAllClasses(true);
    try {
      const res = await adminAccessApi.generateAllClassCodes({
        maxUses: Math.max(1, Number(maxUses) || 45),
        accessDurationDays: accessDurationDays.trim() ? Math.max(1, Number(accessDurationDays)) : 180,
        registrationExpiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      setCreatedReveal(res.created);
      setNotice(res.message);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể khởi tạo mã cho 13 lớp.');
    } finally {
      setGeneratingAllClasses(false);
    }
  };

  const handleToggleLock = async (item: AccessCodeItem, nextStatus: 'ACTIVE' | 'LOCKED' | 'REVOKED') => {
    setError(null);
    setNotice(null);
    try {
      const res = await adminAccessApi.updateAccessCode(item.id, { status: nextStatus });
      setNotice(res.message);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái mã.');
    }
  };

  const openRedemptions = async (item: AccessCodeItem) => {
    try {
      const res = await adminAccessApi.getRedemptions(item.id);
      setRedemptionsModal({ code: item, rows: res.items });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải lịch sử sử dụng mã.');
    }
  };

  const openRevokeUsers = async (item: AccessCodeItem) => {
    try {
      const preview = await adminAccessApi.revokeUsersByCode(item.id, { dryRun: true });
      setRevokeModal({
        code: item,
        affectedCount: preview.affectedCount,
        reason: 'Kết thúc đợt trải nghiệm / lớp học.',
        submitting: false,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể kiểm tra số tài khoản bị ảnh hưởng.');
    }
  };

  const confirmRevokeUsers = async () => {
    if (!revokeModal) return;
    setRevokeModal({ ...revokeModal, submitting: true });
    try {
      const res = await adminAccessApi.revokeUsersByCode(revokeModal.code.id, {
        dryRun: false,
        reason: revokeModal.reason,
      });
      setNotice(res.message);
      setRevokeModal(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thu hồi quyền truy cập.');
      setRevokeModal(null);
    }
  };

  const copyText = (id: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const exportCsv = () => {
    const header = ['ID', 'MaChe', 'Nhan', 'Loai', 'VaiTro', 'Lop', 'DaDung', 'ToiDa', 'TrangThai', 'NgayTao'];
    const rows = items.map((i) => [
      i.id,
      i.maskedCode,
      `"${i.label.replace(/"/g, '""')}"`,
      i.codeType,
      i.targetRole,
      `"${(i.className ?? '').replace(/"/g, '""')}"`,
      i.usedCount,
      i.maxUses,
      i.status,
      i.createdAt,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dcds-access-codes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCreatedRevealCsv = () => {
    const header = ['Lop', 'Khoi', 'Nhan', 'MaTruyCap', 'LinkMoi'];
    const rows = createdReveal.map((c) => [
      `"${(c.className ?? '').replace(/"/g, '""')}"`,
      c.gradeLevel ?? '',
      `"${c.label.replace(/"/g, '""')}"`,
      c.rawCode,
      `"${window.location.origin}${c.inviteLinkPath}"`,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dcds-ma-truy-cap-moi-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedClassObj = classes.find((c) => c.classId === classId) ?? null;
  const grade6Classes = classes.filter((c) => c.gradeLevel === 6);
  const grade7Classes = classes.filter((c) => c.gradeLevel === 7);
  const grade8Classes = classes.filter((c) => c.gradeLevel === 8);
  const otherClasses = classes.filter((c) => !c.gradeLevel || ![6, 7, 8].includes(c.gradeLevel));

  const filtered = items.filter((it) => {
    if (filterStatus !== 'ALL' && it.status !== filterStatus) return false;
    if (filterType !== 'ALL' && it.codeType !== filterType) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1a4d3a] flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#b5872f]" />
              Tạo Mã truy cập mới (Access Code)
            </h2>
            <p className="text-xs text-[#4b5b53] mt-1">
              Hệ thống đã sẵn sàng {classes.length} lớp học (Khối 6–8). Mã gốc chỉ hiển thị duy nhất 1 lần ngay sau khi tạo và được lưu dưới dạng băm SHA-256 trên máy chủ.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="btn-generate-all-13-classes"
              disabled={generatingAllClasses}
              onClick={() => void handleGenerateAllClasses()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#b5872f] bg-[#fff4d6] px-3.5 py-2 text-xs font-extrabold text-[#5a3b08] hover:bg-[#fae6b3] transition cursor-pointer disabled:opacity-60"
            >
              <Layers className="h-3.5 w-3.5" />
              {generatingAllClasses ? 'Đang tạo cho 13 lớp...' : 'Tạo mã cho 13 lớp'}
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfc2a6] bg-[#faf6ec] px-3.5 py-2 text-xs font-bold text-[#1a4d3a] hover:bg-[#efe7d6] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất danh sách quản lý
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-[#28483E] mb-1">Nhãn nhận diện mã *</label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="VD: Lớp 7A1 – FPT School Huế (AI Educamp 2027)"
              className="w-full rounded-xl border border-[#dfd5be] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#28483E] mb-1">Loại mã truy cập</label>
            <select
              value={codeType}
              onChange={(e) => {
                const next = e.target.value as AccessCodeItem['codeType'];
                setCodeType(next);
                if (next === 'TEACHER') setTargetRole('TEACHER');
                else if (next === 'CLASSROOM') setTargetRole('STUDENT');
                if (next === 'PERSONAL') setMaxUses(1);
              }}
              className="w-full rounded-xl border border-[#dfd5be] bg-white px-3 py-2.5 text-sm"
            >
              {Object.entries(CODE_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#28483E] mb-1">Đối tượng áp dụng</label>
            <select
              value={codeType === 'TEACHER' ? 'TEACHER' : targetRole}
              disabled={codeType === 'TEACHER'}
              onChange={(e) => setTargetRole(e.target.value as 'STUDENT' | 'TEACHER')}
              className="w-full rounded-xl border border-[#dfd5be] bg-white px-3 py-2.5 text-sm disabled:opacity-60"
            >
              <option value="STUDENT">Học sinh</option>
              <option value="TEACHER">Giáo viên</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#28483E] mb-1">
              Gắn lớp học tự động ({classes.length} lớp)
            </label>
            <select
              data-testid="admin-access-class-select"
              value={classId}
              onChange={(e) => {
                const nextId = e.target.value;
                setClassId(nextId);
                const matched = classes.find((c) => c.classId === nextId);
                if (matched) {
                  setPrefix((matched.classCode || matched.joinCode).toUpperCase().slice(0, 6));
                  if (!label.trim()) {
                    setLabel(
                      `Lớp ${matched.className}${matched.gradeLevel ? ` (Khối ${matched.gradeLevel})` : ''} – FPT School Huế`,
                    );
                  }
                }
              }}
              className="w-full rounded-xl border border-[#dfd5be] bg-white px-3 py-2.5 text-sm text-[#1e2d26]"
            >
              <option value="">-- Không gắn lớp cụ thể --</option>
              {grade6Classes.length > 0 && (
                <optgroup label="Khối 6 (6 lớp)">
                  {grade6Classes.map((c) => (
                    <option key={c.classId} value={c.classId}>
                      Lớp {c.className} — Khối 6 ({c.studentCount} HS)
                    </option>
                  ))}
                </optgroup>
              )}
              {grade7Classes.length > 0 && (
                <optgroup label="Khối 7 (5 lớp)">
                  {grade7Classes.map((c) => (
                    <option key={c.classId} value={c.classId}>
                      Lớp {c.className} — Khối 7 ({c.studentCount} HS)
                    </option>
                  ))}
                </optgroup>
              )}
              {grade8Classes.length > 0 && (
                <optgroup label="Khối 8 (2 lớp)">
                  {grade8Classes.map((c) => (
                    <option key={c.classId} value={c.classId}>
                      Lớp {c.className} — Khối 8 ({c.studentCount} HS)
                    </option>
                  ))}
                </optgroup>
              )}
              {otherClasses.length > 0 && (
                <optgroup label="Lớp giáo viên khác">
                  {otherClasses.map((c) => (
                    <option key={c.classId} value={c.classId}>
                      {c.className} ({c.joinCode})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            {selectedClassObj?.gradeLevel ? (
              <p className="mt-1 text-[11px] font-semibold text-[#1f5c43]">
                Tự động phân quyền học tập theo Khối {selectedClassObj.gradeLevel} (mã dạng HUE-{selectedClassObj.className}-XXXXXX)
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-[#28483E] mb-1">Tiền tố</label>
              <input
                type="text"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="7A1"
                className="w-full rounded-xl border border-[#dfd5be] px-3 py-2.5 font-mono text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#28483E] mb-1">Số lượt tối đa</label>
              <input
                type="number"
                min={1}
                max={500}
                disabled={codeType === 'PERSONAL'}
                value={codeType === 'PERSONAL' ? 1 : maxUses}
                onChange={(e) => setMaxUses(Number(e.target.value))}
                className="w-full rounded-xl border border-[#dfd5be] px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#28483E] mb-1">Hạn mở đăng ký (tùy chọn)</label>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full rounded-xl border border-[#dfd5be] px-3 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-[#28483E] mb-1">Thời hạn dùng (ngày)</label>
              <input
                type="number"
                min={1}
                placeholder="Không giới hạn"
                value={accessDurationDays}
                onChange={(e) => setAccessDurationDays(e.target.value)}
                className="w-full rounded-xl border border-[#dfd5be] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#28483E] mb-1">Số mã tạo hàng loạt</label>
              <input
                type="number"
                min={1}
                max={20}
                value={bulkCount}
                onChange={(e) => setBulkCount(Number(e.target.value))}
                className="w-full rounded-xl border border-[#dfd5be] px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#28483E] mb-1">Giới hạn email (mỗi email 1 dòng)</label>
            <input
              type="text"
              value={allowedEmailsText}
              onChange={(e) => setAllowedEmailsText(e.target.value)}
              placeholder="Để trống nếu mở cho tất cả"
              className="w-full rounded-xl border border-[#dfd5be] px-3 py-2.5 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-[#28483E] mb-1">Ghi chú quản trị</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="VD: Cấp cho đợt thử nghiệm AI Educamp 2027"
              className="w-full rounded-xl border border-[#dfd5be] px-3 py-2.5 text-sm"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              data-testid="btn-submit-create-access-code"
              disabled={creating}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#123526] bg-[#1f4f3c] hover:bg-[#2a6850] text-[#fff8e6] font-extrabold text-xs py-3 px-4 shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {creating
                ? 'Đang khởi tạo...'
                : bulkCount > 1
                  ? `Tạo mã hàng loạt (${bulkCount} mã)`
                  : 'Tạo mã truy cập'}
            </button>
          </div>
        </form>
      </section>

      {/* Management table */}
      <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="font-display text-base font-bold text-[#1a4d3a]">
            Danh sách Mã truy cập ({filtered.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="rounded-xl border border-[#dfd5be] bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="ALL">Mọi loại mã</option>
              {Object.entries(CODE_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-xl border border-[#dfd5be] bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="EXHAUSTED">Đã hết lượt</option>
              <option value="LOCKED">Tạm khóa đăng ký</option>
              <option value="EXPIRED">Hết hạn</option>
              <option value="REVOKED">Đã thu hồi</option>
            </select>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1 rounded-xl border border-[#dfd5be] px-3 py-1.5 text-xs font-semibold hover:bg-[#f6f1e4] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Làm mới
            </button>
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-[#6b7a72]">Đang tải danh sách mã...</p>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#6b7a72]">
            Chưa có mã truy cập nào phù hợp bộ lọc. Hãy tạo mã mới ở bảng phía trên.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#ece3cf] bg-[#faf6ec] text-[#4c5b53]">
                  <th className="py-2.5 px-3">Mã (đã che)</th>
                  <th className="py-2.5 px-3">Nhãn & Lớp</th>
                  <th className="py-2.5 px-3">Loại / Vai trò</th>
                  <th className="py-2.5 px-3">Lượt dùng</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                  <th className="py-2.5 px-3 text-right">Hành động kiểm soát</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2ebdc]">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#fcfaf5]">
                    <td className="py-3 px-3 font-mono font-bold text-[#1a4d3a]">{item.maskedCode}</td>
                    <td className="py-3 px-3">
                      <p className="font-bold text-[#1f2924]">{item.label}</p>
                      {item.className && (
                        <p className="text-[11px] text-[#5e6e66]">Lớp liên kết: {item.className}</p>
                      )}
                      {item.registrationExpiresAt && (
                        <p className="text-[11px] text-[#7c6a43]">
                          Hạn đăng ký: {new Date(item.registrationExpiresAt).toLocaleString('vi-VN')}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold">{item.codeType}</span>
                      <span className="block text-[11px] text-[#64736b]">{item.targetRole}</span>
                    </td>
                    <td className="py-3 px-3 font-bold">
                      {item.usedCount} / {item.maxUses}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGE[item.status]}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openRedemptions(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#dfd5be] px-2 py-1 font-semibold hover:bg-[#f4eee0] cursor-pointer"
                          title="Xem danh sách người đã dùng mã"
                        >
                          <Eye className="h-3.5 w-3.5" /> Lượt dùng
                        </button>
                        {item.status === 'ACTIVE' ? (
                          <button
                            type="button"
                            onClick={() => void handleToggleLock(item, 'LOCKED')}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                            title="Chỉ khóa đăng ký mới — người đã kích hoạt vẫn học bình thường"
                          >
                            <Lock className="h-3.5 w-3.5" /> Đóng đăng ký
                          </button>
                        ) : item.status === 'LOCKED' ? (
                          <button
                            type="button"
                            onClick={() => void handleToggleLock(item, 'ACTIVE')}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                          >
                            <Unlock className="h-3.5 w-3.5" /> Mở lại mã
                          </button>
                        ) : null}
                        {item.status !== 'REVOKED' && (
                          <button
                            type="button"
                            onClick={() => void handleToggleLock(item, 'REVOKED')}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2 py-1 font-semibold text-rose-800 hover:bg-rose-50 cursor-pointer"
                            title="Thu hồi mã truy cập vĩnh viễn (không thể sử dụng để đăng ký mới)"
                          >
                            <Ban className="h-3.5 w-3.5" /> Thu hồi mã
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void openRevokeUsers(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
                          title="Thu hồi quyền truy cập của tài khoản đã dùng mã (bảo toàn dữ liệu học tập)"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" /> Thu hồi user
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Copy-Once Newly Created Codes Modal */}
      <Modal
        open={createdReveal.length > 0}
        onClose={() => setCreatedReveal([])}
        title={`Lưu lại ${createdReveal.length} Mã truy cập ngay (chỉ hiển thị 1 lần)`}
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
            Vì lý do bảo mật, hệ thống chỉ lưu mã băm SHA-256 và không thể xem lại chuỗi mã gốc sau khi bạn đóng hộp thoại này.
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                copyText(
                  'all-codes',
                  createdReveal.map((c) => `${c.className ? `[${c.className}] ` : ''}${c.rawCode} (${c.label})`).join('\n'),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1f4f3c] bg-[#1f4f3c] px-3 py-1.5 text-xs font-bold text-[#fff8e6] hover:bg-[#2a6850] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedId === 'all-codes' ? 'Đã sao chép toàn bộ!' : 'Sao chép tất cả mã'}
            </button>
            <button
              type="button"
              onClick={exportCreatedRevealCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#c9a96f] bg-[#fff4d6] px-3 py-1.5 text-xs font-bold text-[#4a3209] hover:bg-[#fae6b3] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất CSV mã gốc (1 lần)
            </button>
          </div>
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {createdReveal.map((c) => {
              const fullInvite = `${window.location.origin}${c.inviteLinkPath}`;
              return (
                <div key={c.id} className="rounded-xl border border-[#dfd5be] bg-[#faf7ef] p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-extrabold text-[#1a4d3a]">{c.rawCode}</span>
                      <span className="ml-2 text-[11px] font-semibold text-[#5b6961]">{c.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(c.id, c.rawCode)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1f4f3c] px-2.5 py-1 text-[11px] font-bold text-[#fff8e6] hover:bg-[#2a6850] cursor-pointer"
                    >
                      <Copy className="h-3 w-3" /> {copiedId === c.id ? 'Đã sao chép!' : 'Sao chép mã'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#4f5e56]">
                    <span className="truncate">{fullInvite}</span>
                    <button
                      type="button"
                      onClick={() => copyText(`link-${c.id}`, fullInvite)}
                      className="shrink-0 font-bold text-[#1a4d3a] hover:underline cursor-pointer"
                    >
                      {copiedId === `link-${c.id}` ? 'Đã chép link!' : 'Chép link mời'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      {/* Redemptions Modal */}
      <Modal
        open={Boolean(redemptionsModal)}
        onClose={() => setRedemptionsModal(null)}
        title={`Lịch sử kích hoạt — ${redemptionsModal?.code.label ?? ''}`}
      >
        {redemptionsModal && (
          <div className="space-y-3 text-xs">
            {redemptionsModal.rows.length === 0 ? (
              <p className="py-6 text-center text-[#64736b]">Chưa có tài khoản nào sử dụng mã này.</p>
            ) : (
              <div className="divide-y divide-[#efe7d6] max-h-80 overflow-y-auto">
                {redemptionsModal.rows.map((r) => (
                  <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#1f2924]">{r.displayName}</p>
                      <p className="text-[#5e6e66]">{r.loginIdentifier} • {r.role}</p>
                    </div>
                    <div className="text-right">
                      <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 font-bold">
                        {r.accessStatus}
                      </span>
                      <p className="text-[10px] text-[#7b8981] mt-0.5">
                        {new Date(r.redeemedAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Revoke Users Confirmation Modal with dryRun count */}
      <Modal
        open={Boolean(revokeModal)}
        onClose={() => setRevokeModal(null)}
        title="Xác nhận thu hồi quyền truy cập theo mã"
      >
        {revokeModal && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-900 space-y-1.5">
              <p className="font-bold flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                Số tài khoản sẽ bị thu hồi quyền truy cập: <strong>{revokeModal.affectedCount}</strong>
              </p>
              <p>
                Tất cả phiên đăng nhập hiện hành của các tài khoản dùng mã <strong>{revokeModal.code.maskedCode}</strong> sẽ bị thu hồi ngay lập tức.
                <strong> Toàn bộ dữ liệu học tập, nhân vật, Hộ chiếu và dấu mộc vẫn được bảo toàn nguyên vẹn.</strong>
              </p>
            </div>
            <div>
              <label className="block font-bold text-[#28483E] mb-1">Lý do thu hồi (hiển thị cho người dùng)</label>
              <input
                type="text"
                value={revokeModal.reason}
                onChange={(e) => setRevokeModal({ ...revokeModal, reason: e.target.value })}
                className="w-full rounded-xl border border-[#dfd5be] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeModal(null)}
                className="rounded-xl border border-[#dfd5be] px-4 py-2 font-semibold cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={revokeModal.submitting}
                onClick={() => void confirmRevokeUsers()}
                className="rounded-xl bg-rose-700 hover:bg-rose-800 px-4 py-2 font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {revokeModal.submitting ? 'Đang thu hồi...' : 'Xác nhận thu hồi quyền'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
