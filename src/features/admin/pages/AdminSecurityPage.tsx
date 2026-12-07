import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Lock, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { adminApi, type AdminSecurityResponse } from '../services/adminApi';

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
}

export function AdminSecurityPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminSecurityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [recentMinutes, setRecentMinutes] = useState(5);
  const [heartbeatSeconds, setHeartbeatSeconds] = useState(60);
  const [sessionTtlHours, setSessionTtlHours] = useState(12);

  const loadSecurity = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getSecurity(page);
      setData(res);
      setRecentMinutes(res.settings.recentActivityMinutes);
      setHeartbeatSeconds(res.settings.heartbeatSeconds);
      setSessionTtlHours(res.settings.sessionTtlHours);
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Không thể tải dữ liệu bảo mật.',
      });
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadSecurity();
  }, [loadSecurity]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await adminApi.updateSettings({
        recentActivityMinutes: recentMinutes,
        heartbeatSeconds,
        sessionTtlHours,
      });
      setFeedback({ tone: 'success', text: res.message });
      await loadSecurity();
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Không thể cập nhật cấu hình bảo mật.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Security Posture Summary */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-heritage-green">
            <Lock className="h-4 w-4" />
            <span>Trạng thái Bootstrap Super Admin</span>
          </div>
          <p className="mt-2 text-sm font-bold text-[#1f2924]">
            {data?.securityPosture.bootstrapLocked ? 'Đã khóa vĩnh viễn' : 'Đang mở'}
          </p>
          <p className="mt-1 text-[11px] text-[#6d7b73]">
            Super Admin đang hoạt động: {data?.securityPosture.activeSuperAdmins ?? 0} (bảo vệ chống tự khóa)
          </p>
        </div>

        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-heritage-green">
            <ShieldCheck className="h-4 w-4" />
            <span>Băm mật khẩu &amp; Phiên</span>
          </div>
          <p className="mt-2 text-xs font-semibold text-[#1f2924]">
            {data?.securityPosture.passwordHashing ?? 'crypto.scrypt'}
          </p>
          <p className="mt-1 text-[11px] text-[#6d7b73]">
            Phiên đang hiệu lực: {data?.securityPosture.activeSessionsCount ?? 0} · Không lưu mật khẩu/token trong localStorage
          </p>
        </div>

        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-heritage-green">
            <CheckCircle2 className="h-4 w-4" />
            <span>Giới hạn đăng nhập sai</span>
          </div>
          <p className="mt-2 text-sm font-bold text-[#1f2924]">Đang bật (Server-side)</p>
          <p className="mt-1 text-[11px] text-[#6d7b73]">
            Mọi API /api/admin/* đều kiểm tra phiên &amp; vai trò SUPER_ADMIN tại máy chủ.
          </p>
        </div>
      </section>

      {/* Safe Configurable Thresholds */}
      <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 shadow-xs">
        <h2 className="text-sm font-bold text-[#1f2924]">Cấu hình phiên &amp; hoạt động</h2>
        <p className="mt-0.5 text-xs text-[#64736b]">
          Mọi thay đổi đều được ghi lại tự động trong nhật ký kiểm toán quản trị bên dưới.
        </p>

        <form onSubmit={handleSaveSettings} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2d3b34]">
              Ngưỡng hoạt động gần đây (phút)
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={recentMinutes}
              onChange={(e) => setRecentMinutes(Number(e.target.value))}
              className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2d3b34]">
              Chu kỳ heartbeat (giây)
            </label>
            <input
              type="number"
              min={15}
              max={300}
              value={heartbeatSeconds}
              onChange={(e) => setHeartbeatSeconds(Number(e.target.value))}
              className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2d3b34]">
              Thời hạn phiên đăng nhập (giờ)
            </label>
            <input
              type="number"
              min={1}
              max={72}
              value={sessionTtlHours}
              onChange={(e) => setSessionTtlHours(Number(e.target.value))}
              className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3 py-2 text-xs"
            />
          </div>

          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-heritage-green px-4 py-2 text-xs font-semibold text-white hover:bg-heritage-green-light disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Immutable Admin Audit Logs */}
      <section className="overflow-hidden rounded-2xl border border-[#e3dac7] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#e9e2d3] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-[#1f2924]">
              Nhật ký kiểm toán quản trị (admin_audit_logs)
            </h2>
            <p className="text-xs text-[#64736b]">Chỉ ghi bổ sung (append-only), không chỉnh sửa hoặc xóa.</p>
          </div>
          <button
            type="button"
            onClick={() => void loadSecurity()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6ccb6] px-3 py-1.5 text-xs font-semibold text-[#2d3b34] hover:bg-[#f6f1e6] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#e9e2d3] bg-[#faf7f0] text-[11px] font-bold uppercase tracking-wider text-[#5b6961]">
              <tr>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Hành động</th>
                <th className="px-4 py-3">Người thực hiện</th>
                <th className="px-4 py-3">Nội dung chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1ece0]">
              {(data?.auditLogs ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#75837b]">
                    Chưa có bản ghi kiểm toán.
                  </td>
                </tr>
              ) : (
                (data?.auditLogs ?? []).map((log) => (
                  <tr key={log.id} className="hover:bg-[#fcfaf5]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#58675f]">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-lg bg-[#edf3f0] px-2 py-1 font-mono text-[11px] font-semibold text-heritage-green">
                        {log.actionType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#1f2924]">
                      {log.actorDisplayName}
                    </td>
                    <td className="px-4 py-3 text-[#3c4b43]">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
