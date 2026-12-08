import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Save, ShieldCheck, Users } from 'lucide-react';
import { adminAccessApi, type AccessPolicyConfig } from '../services/adminAccessApi';

const POLICY_OPTIONS: Array<{
  value: AccessPolicyConfig['registrationPolicy'];
  title: string;
  desc: string;
}> = [
  {
    value: 'ACCESS_CODE_REQUIRED',
    title: 'Chỉ mở đăng ký bằng Mã truy cập (Khuyên dùng)',
    desc: 'Học sinh và giáo viên phải nhập Mã truy cập hợp lệ do quản trị viên cấp mới tạo được tài khoản.',
  },
  {
    value: 'ADMIN_ONLY',
    title: 'Chỉ quản trị viên cấp tài khoản',
    desc: 'Đóng hoàn toàn tự đăng ký công khai, chỉ cho phép quản trị viên tạo và cấp quyền thủ công.',
  },
  {
    value: 'CLOSED',
    title: 'Đóng đăng ký mới tạm thời',
    desc: 'Tạm ngưng mọi lượt đăng ký mới (các tài khoản đã có quyền vẫn tiếp tục học bình thường).',
  },
  {
    value: 'OPEN',
    title: 'Mở đăng ký tự do (Open)',
    desc: 'Cho phép học sinh tự đăng ký không bắt buộc mã truy cập (dành cho đợt mở công khai).',
  },
];

export function AdminAccessSettingsPage() {
  const [config, setConfig] = useState<AccessPolicyConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const res = await adminAccessApi.getAccessSettings();
      setConfig({
        registrationPolicy: res.registrationPolicy,
        loginMode: res.loginMode,
        teacherCodeRequired: res.teacherCodeRequired,
        teacherApprovalRequired: res.teacherApprovalRequired,
        legacyUnmigratedCount: res.legacyUnmigratedCount,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải chính sách truy cập.');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await adminAccessApi.updateAccessSettings({
        registrationPolicy: config.registrationPolicy,
        loginMode: config.loginMode,
        teacherCodeRequired: config.teacherCodeRequired,
        teacherApprovalRequired: config.teacherApprovalRequired,
      });
      setNotice(res.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu chính sách truy cập.');
    } finally {
      setSaving(false);
    }
  };

  const handleLegacyMigration = async (action: 'MIGRATE_LEGACY_GRANT' | 'MIGRATE_LEGACY_REQUIRE_CODE') => {
    setMigrating(true);
    setNotice(null);
    setError(null);
    try {
      const res = await adminAccessApi.manageAccessGrants({ action, dryRun: false });
      setNotice(res.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thực hiện chuyển đổi tài khoản cũ.');
    } finally {
      setMigrating(false);
    }
  };

  if (!config) {
    return (
      <div className="rounded-2xl border border-[#e3dac7] bg-white p-8 text-center text-sm text-[#64736b]">
        {error ? error : 'Đang tải cấu hình kiểm soát truy cập...'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1a4d3a] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#b5872f]" />
            Chế độ kiểm soát đăng ký & đăng nhập
          </h2>
          <p className="text-xs text-[#5b6961] mt-1">
            Mọi thay đổi được thực thi trực tiếp phía máy chủ (server-authoritative) và ghi nhật ký kiểm toán.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {POLICY_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
                config.registrationPolicy === opt.value
                  ? 'border-[#1a4d3a] bg-[#f4faf6] ring-1 ring-[#1a4d3a]/20'
                  : 'border-[#e3dac7] hover:bg-[#faf7ef]'
              }`}
            >
              <input
                type="radio"
                name="regPolicy"
                checked={config.registrationPolicy === opt.value}
                onChange={() => setConfig({ ...config, registrationPolicy: opt.value })}
                className="mt-1"
              />
              <div>
                <p className="text-xs font-bold text-[#1a4d3a]">{opt.title}</p>
                <p className="text-[11px] text-[#55645c] mt-1 leading-relaxed">{opt.desc}</p>
              </div>
            </label>
          ))}
        </div>

        <div className="border-t border-[#efe7d6] pt-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#28483E]">
            Chế độ Mã truy cập khi đăng nhập
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label
              className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer ${
                config.loginMode === 'ONE_TIME_ACTIVATION'
                  ? 'border-[#1a4d3a] bg-[#f4faf6]'
                  : 'border-[#e3dac7]'
              }`}
            >
              <input
                type="radio"
                name="loginMode"
                checked={config.loginMode === 'ONE_TIME_ACTIVATION'}
                onChange={() => setConfig({ ...config, loginMode: 'ONE_TIME_ACTIVATION' })}
                className="mt-1"
              />
              <div>
                <p className="text-xs font-bold text-[#1a4d3a]">Chế độ 1 — Kích hoạt 1 lần (Mặc định)</p>
                <p className="text-[11px] text-[#55645c] mt-1">
                  Nhập mã khi đăng ký hoặc kích hoạt lần đầu. Các lần sau đăng nhập bình thường cho đến khi hết hạn hoặc bị thu hồi.
                </p>
              </div>
            </label>
            <label
              className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer ${
                config.loginMode === 'SESSION_CODE_PER_LOGIN'
                  ? 'border-[#1a4d3a] bg-[#f4faf6]'
                  : 'border-[#e3dac7]'
              }`}
            >
              <input
                type="radio"
                name="loginMode"
                checked={config.loginMode === 'SESSION_CODE_PER_LOGIN'}
                onChange={() => setConfig({ ...config, loginMode: 'SESSION_CODE_PER_LOGIN' })}
                className="mt-1"
              />
              <div>
                <p className="text-xs font-bold text-[#1a4d3a]">Chế độ 2 — Mã phiên mỗi lần đăng nhập</p>
                <p className="text-[11px] text-[#55645c] mt-1">
                  Dùng cho tiết học tập trung hoặc buổi chấm thi AI Educamp: yêu cầu nhập thêm Mã phiên (SESSION) ở màn hình đăng nhập.
                </p>
              </div>
            </label>
          </div>
        </div>

        <div className="border-t border-[#efe7d6] pt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="flex items-center justify-between rounded-xl border border-[#e3dac7] p-3.5 cursor-pointer">
            <div>
              <p className="text-xs font-bold text-[#1f2924]">Bắt buộc Mã giáo viên khi đăng ký</p>
              <p className="text-[11px] text-[#5c6b63]">Ngay cả khi chế độ đăng ký học sinh là Mở.</p>
            </div>
            <input
              type="checkbox"
              checked={config.teacherCodeRequired}
              onChange={(e) => setConfig({ ...config, teacherCodeRequired: e.target.checked })}
              className="h-4 w-4"
            />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-[#e3dac7] p-3.5 cursor-pointer">
            <div>
              <p className="text-xs font-bold text-[#1f2924]">Yêu cầu Admin phê duyệt giáo viên</p>
              <p className="text-[11px] text-[#5c6b63]">Giáo viên mới vào trạng thái Chờ duyệt trước khi mở LMS.</p>
            </div>
            <input
              type="checkbox"
              checked={config.teacherApprovalRequired}
              onChange={(e) => setConfig({ ...config, teacherApprovalRequired: e.target.checked })}
              className="h-4 w-4"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-2 rounded-xl bg-heritage-green hover:bg-heritage-green-light px-5 py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Đang lưu chính sách...' : 'Lưu chính sách truy cập'}
          </button>
        </div>
      </section>

      {/* Legacy Account Migration Panel */}
      <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#1a4d3a] flex items-center gap-2">
              <Users className="h-5 w-5 text-[#b5872f]" />
              Chuyển đổi an toàn tài khoản cũ (Legacy Migration)
            </h3>
            <p className="text-xs text-[#5b6961] mt-1">
              Hiện có <strong className="text-[#1a4d3a]">{config.legacyUnmigratedCount}</strong> tài khoản (Học sinh/Giáo viên) được tạo trước khi bật hệ thống Mã truy cập và chưa có bản ghi quyền truy cập tường minh.
            </p>
          </div>
          <KeyRound className="h-6 w-6 text-[#d6b267] shrink-0" />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={migrating || config.legacyUnmigratedCount === 0}
            onClick={() => void handleLegacyMigration('MIGRATE_LEGACY_GRANT')}
            className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
          >
            Cấp quyền trực tiếp cho {config.legacyUnmigratedCount} tài khoản cũ
          </button>
          <button
            type="button"
            disabled={migrating || config.legacyUnmigratedCount === 0}
            onClick={() => void handleLegacyMigration('MIGRATE_LEGACY_REQUIRE_CODE')}
            className="rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 px-4 py-2.5 text-xs font-bold text-amber-900 cursor-pointer disabled:opacity-50"
          >
            Yêu cầu nhập mã kích hoạt lần đăng nhập tới
          </button>
        </div>
      </section>
    </div>
  );
}
