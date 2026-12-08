import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') ?? '').trim();

  const [verifyState, setVerifyState] = useState<'CHECKING' | 'VALID' | 'INVALID'>('CHECKING');
  const [verifyMessage, setVerifyMessage] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setVerifyState('INVALID');
      setVerifyMessage('Thiếu mã xác thực đặt lại mật khẩu trong liên kết.');
      return;
    }
    let active = true;
    fetch(`/api/auth/reset-password/verify?token=${encodeURIComponent(token)}`, {
      headers: { Accept: 'application/json' },
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; valid?: boolean; message?: string }) => {
        if (!active) return;
        if (data.ok && data.valid) {
          setVerifyState('VALID');
        } else {
          setVerifyState('INVALID');
          setVerifyMessage(data.message || 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.');
        }
      })
      .catch(() => {
        if (!active) return;
        setVerifyState('INVALID');
        setVerifyMessage('Không thể kiểm tra liên kết đặt lại mật khẩu.');
      });
    return () => {
      active = false;
    };
  }, [token]);

  const strengthScore =
    (password.length >= 8 ? 1 : 0) +
    (/[A-Za-z]/.test(password) ? 1 : 0) +
    (/\d/.test(password) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(password) || password.length >= 12 ? 1 : 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setErrorMsg('Mật khẩu mới cần tối thiểu 8 ký tự, gồm cả chữ cái và chữ số.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận chưa trùng khớp.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (resp.ok && data.ok) {
        setDoneMessage(
          data.message ||
            'Đặt lại mật khẩu thành công! Tất cả phiên cũ đã được thu hồi. Bạn có thể đăng nhập bằng mật khẩu mới.',
        );
      } else {
        setErrorMsg(data.message || 'Không thể đặt lại mật khẩu.');
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{
        background:
          'radial-gradient(circle at 80% 20%, rgba(214,178,103,0.16), transparent 45%), linear-gradient(155deg, #162B24 0%, #203A31 55%, #1A2F28 100%)',
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-[#D6B267]/35 bg-[#F8F3E6] shadow-2xl overflow-hidden">
        <div className="bg-[#28483E] px-6 py-5 border-b-2 border-[#D6B267]/70 flex items-center justify-between">
          <div>
            <p className="font-display text-base font-extrabold tracking-wide text-[#F5EFE0]">DẤU CHÂN DI SẢN</p>
            <p className="text-[11px] font-medium text-[#D6B267]">Mỗi bước chân, một câu chuyện lịch sử</p>
          </div>
          <Link
            to={ROUTES.AUTH}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5EFE0]/90 hover:text-[#D6B267]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Đăng nhập
          </Link>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <h1 className="font-display text-xl font-bold text-[#1E352D]">Thiết lập mật khẩu mới</h1>

          {verifyState === 'CHECKING' && (
            <div className="py-8 flex flex-col items-center gap-3 text-sm text-[#4E5E57]">
              <Loader2 className="w-6 h-6 animate-spin text-[#28483E]" />
              <span>Đang xác thực liên kết khôi phục mật khẩu...</span>
            </div>
          )}

          {verifyState === 'INVALID' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-950 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Liên kết không còn hiệu lực</p>
                  <p className="mt-1">{verifyMessage}</p>
                </div>
              </div>
              <Link
                to={ROUTES.AUTH_FORGOT_PASSWORD}
                className="w-full inline-flex items-center justify-center rounded-xl bg-[#28483E] hover:bg-[#1E3830] text-[#F5EFE0] font-bold text-sm py-3 px-4 border border-[#D6B267]/50"
              >
                Yêu cầu liên kết đặt lại mới
              </Link>
            </div>
          )}

          {verifyState === 'VALID' && doneMessage && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-950 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Cập nhật mật khẩu thành công</p>
                  <p className="mt-1">{doneMessage}</p>
                </div>
              </div>
              <Link
                to={ROUTES.AUTH}
                className="w-full inline-flex items-center justify-center rounded-xl bg-[#28483E] hover:bg-[#1E3830] text-[#F5EFE0] font-bold text-sm py-3 px-4 border border-[#D6B267]/50"
              >
                Đi tới trang đăng nhập
              </Link>
            </div>
          )}

          {verifyState === 'VALID' && !doneMessage && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-800">
                  {errorMsg}
                </div>
              )}

              <div>
                <label htmlFor="new-pwd" className="block text-xs font-bold uppercase tracking-wider text-[#28483E] mb-1.5">
                  Mật khẩu mới
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#5A6B64] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="new-pwd"
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự (gồm chữ & số)"
                    className="w-full rounded-xl border border-[#28483E]/25 bg-white pl-10 pr-10 py-3 text-sm text-[#1B2B25] focus:outline-none focus:ring-2 focus:ring-[#D6B267]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A6B64] hover:text-[#28483E] cursor-pointer"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        strengthScore >= step
                          ? strengthScore >= 3
                            ? 'bg-emerald-600'
                            : 'bg-amber-500'
                          : 'bg-[#28483E]/15'
                      }`}
                    />
                  ))}
                  <span className="text-[11px] font-semibold text-[#4E5E57] ml-1">
                    {strengthScore <= 1 ? 'Yếu' : strengthScore === 2 ? 'Trung bình' : strengthScore === 3 ? 'Tốt' : 'Mạnh'}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="confirm-pwd" className="block text-xs font-bold uppercase tracking-wider text-[#28483E] mb-1.5">
                  Xác nhận mật khẩu mới
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#5A6B64] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="confirm-pwd"
                    type={showPwd ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full rounded-xl border border-[#28483E]/25 bg-white pl-10 pr-4 py-3 text-sm text-[#1B2B25] focus:outline-none focus:ring-2 focus:ring-[#D6B267]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#28483E] hover:bg-[#1E3830] text-[#F5EFE0] font-bold text-sm py-3.5 px-5 border border-[#D6B267]/50 transition-all disabled:opacity-60 cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-[#D6B267]" />}
                {submitting ? 'Đang lưu mật khẩu mới...' : 'Xác nhận đặt lại mật khẩu'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
