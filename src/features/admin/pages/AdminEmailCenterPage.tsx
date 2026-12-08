import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Mail, RefreshCw, Save, Send } from 'lucide-react';
import { adminAccessApi, type EmailSettingsResponse } from '../services/adminAccessApi';

export function AdminEmailCenterPage() {
  const [data, setData] = useState<EmailSettingsResponse | null>(null);
  const [senderName, setSenderName] = useState('Dấu chân di sản');
  const [testEmail, setTestEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'warning' | 'error'; text: string } | null>(null);

  const load = async () => {
    try {
      const res = await adminAccessApi.getEmailSettings();
      setData(res);
      setSenderName(res.providerStatus.senderName || 'Dấu chân di sản');
    } catch (err) {
      setNotice({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Không thể tải cấu hình email.',
      });
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSaveSender = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await adminAccessApi.updateEmailSenderName(senderName);
      setNotice({ tone: 'success', text: res.message });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : 'Không thể lưu tên người gửi.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async (e: FormEvent) => {
    e.preventDefault();
    if (!testEmail.trim()) return;
    setSending(true);
    setNotice(null);
    try {
      const res = await adminAccessApi.sendTestEmail(testEmail.trim());
      setNotice({
        tone: res.result.deliveryStatus === 'ACCEPTED' ? 'success' : 'warning',
        text: `[${res.result.deliveryStatus}] ${res.result.honestNote}${res.result.errorMessage ? ` (${res.result.errorMessage})` : ''}`,
      });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : 'Không thể gửi email kiểm tra.' });
    } finally {
      setSending(false);
    }
  };

  const st = data?.providerStatus;

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
            notice.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : notice.tone === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {notice.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Provider Status */}
      <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1a4d3a] flex items-center gap-2">
              <Mail className="h-5 w-5 text-[#b5872f]" />
              Trung tâm Cấu hình & Nhật ký Email Hệ thống
            </h2>
            <p className="text-xs text-[#5b6961] mt-1">
              Mọi khóa API (RESEND_API_KEY / BREVO_API_KEY / SMTP_RELAY_TOKEN) chỉ đọc từ biến môi trường máy chủ và tuyệt đối không hiển thị tại đây.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1 rounded-xl border border-[#dfd5be] px-3 py-1.5 text-xs font-semibold hover:bg-[#f6f1e4] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Làm mới
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-[#e7deca] bg-[#faf7ef] p-4">
            <p className="text-[11px] font-bold uppercase text-[#6a7870]">Nhà cung cấp Email</p>
            <p className="mt-1 text-base font-extrabold text-[#1a4d3a]">{st?.provider ?? '...'}</p>
            <span
              className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                st?.configured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
              }`}
            >
              {st?.configured ? 'Đã cấu hình khóa máy chủ' : 'Chưa cấu hình khóa (Honest Mode)'}
            </span>
          </div>

          <div className="rounded-xl border border-[#e7deca] bg-[#faf7ef] p-4">
            <p className="text-[11px] font-bold uppercase text-[#6a7870]">Địa chỉ gửi (EMAIL_FROM)</p>
            <p className="mt-1 text-sm font-bold text-[#1f2924] break-all">
              {st?.senderAddress ?? 'Chưa thiết lập EMAIL_FROM'}
            </p>
            <p className="mt-1 text-[11px] text-[#5e6e66]">Tên hiển thị: {st?.senderName ?? 'Dấu chân di sản'}</p>
          </div>

          <div className="rounded-xl border border-[#e7deca] bg-[#faf7ef] p-4">
            <p className="text-[11px] font-bold uppercase text-[#6a7870]">Ghi chú xác minh</p>
            <p className="mt-1 text-xs text-[#4f5e56] leading-relaxed">{st?.domainVerifiedNote ?? '...'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#efe7d6]">
          <form onSubmit={handleSaveSender} className="space-y-2">
            <label className="block text-xs font-bold text-[#28483E]">Tên thương hiệu hiển thị trên email</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="flex-1 rounded-xl border border-[#dfd5be] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-heritage-green px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" /> Lưu
              </button>
            </div>
          </form>

          <form onSubmit={handleSendTest} className="space-y-2">
            <label className="block text-xs font-bold text-[#28483E]">Gửi Email kiểm tra thực tế (Test Email)</label>
            <div className="flex gap-2">
              <input
                type="email"
                required
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="admin@truong.edu.vn"
                className="flex-1 rounded-xl border border-[#dfd5be] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#b5872f] hover:bg-[#9c7222] px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" /> {sending ? 'Đang gửi...' : 'Gửi thử'}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Delivery Logs */}
      <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs">
        <h3 className="font-display text-base font-bold text-[#1a4d3a] mb-4">
          Nhật ký gửi Email thực tế ({data?.logs.length ?? 0})
        </h3>
        {!data || data.logs.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#6b7a72]">
            Chưa có lượt gửi email nào được ghi nhận trong cơ sở dữ liệu.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#ece3cf] bg-[#faf6ec] text-[#4c5b53]">
                  <th className="py-2.5 px-3">Thời gian</th>
                  <th className="py-2.5 px-3">Người nhận (đã che)</th>
                  <th className="py-2.5 px-3">Loại / Tiêu đề</th>
                  <th className="py-2.5 px-3">Nhà cung cấp</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                  <th className="py-2.5 px-3">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2ebdc]">
                {data.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#fcfaf5]">
                    <td className="py-2.5 px-3 whitespace-nowrap text-[#5a6961]">
                      {new Date(log.createdAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold">{log.recipientMasked}</td>
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-[#1a4d3a]">{log.emailType}</span>
                      <span className="block text-[11px] text-[#5e6e66]">{log.subject}</span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold">{log.provider}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          log.deliveryStatus === 'ACCEPTED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : log.deliveryStatus === 'NOT_CONFIGURED'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {log.deliveryStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-[#5e6e66] max-w-xs truncate">
                      {log.errorMessage || log.providerMessageId || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
