import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { ROUTES } from '../../../constants/routes';

export function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = identifier.trim();
    if (!clean) {
      setResult({ tone: 'error', text: 'Vui lòng nhập email hoặc tên đăng nhập của bạn.' });
      return;
    }

    setSubmitting(true);
    setResult(null);
    try {
      const resp = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: clean, identifier: clean }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (resp.ok && data.ok) {
        setResult({
          tone: 'success',
          text:
            data.message ||
            'Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi đến hộp thư của bạn. Vui lòng kiểm tra cả thư mục Spam hoặc Quảng cáo.',
        });
      } else {
        setResult({
          tone: 'error',
          text: data.message || 'Không thể xử lý yêu cầu lúc này. Vui lòng thử lại sau.',
        });
      }
    } catch {
      setResult({
        tone: 'error',
        text: 'Không thể kết nối máy chủ xác thực. Vui lòng kiểm tra kết nối mạng.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{
        background:
          'radial-gradient(circle at 20% 20%, rgba(214,178,103,0.16), transparent 45%), linear-gradient(155deg, #162B24 0%, #203A31 55%, #1A2F28 100%)',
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
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5EFE0]/90 hover:text-[#D6B267] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại
          </Link>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#28483E]/10 border border-[#28483E]/20 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5 text-[#28483E]" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#1E352D]">
                Khôi phục mật khẩu
              </h1>
              <p className="text-sm text-[#4E5E57] mt-1 leading-relaxed">
                Nhập địa chỉ email đã đăng ký. Hệ thống sẽ tạo liên kết đặt lại mật khẩu một lần có hiệu lực trong 30 phút.
              </p>
            </div>
          </div>

          {result && (
            <div
              role="status"
              className={`rounded-2xl p-4 text-sm border flex items-start gap-2.5 ${
                result.tone === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {result.tone === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />}
              <span>{result.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-bold uppercase tracking-wider text-[#28483E] mb-1.5">
                Email hoặc tên đăng nhập
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#5A6B64] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="forgot-email"
                  type="text"
                  autoComplete="email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="hocsinh@truong.edu.vn"
                  className="w-full rounded-xl border border-[#28483E]/25 bg-white pl-10 pr-4 py-3 text-sm text-[#1B2B25] focus:outline-none focus:ring-2 focus:ring-[#D6B267]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#28483E] hover:bg-[#1E3830] text-[#F5EFE0] font-bold text-sm py-3.5 px-5 border border-[#D6B267]/50 transition-all disabled:opacity-60 cursor-pointer"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4 text-[#D6B267]" />}
              {submitting ? 'Đang gửi yêu cầu...' : 'Gửi liên kết đặt lại mật khẩu'}
            </button>
          </form>

          <div className="rounded-xl bg-[#EFE6D2]/70 border border-[#D6B267]/35 p-3.5 text-xs text-[#4C5C55] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#28483E] shrink-0 mt-0.5" />
            <div>
              Để bảo vệ quyền riêng tư, hệ thống không hiển thị trực tiếp liệu email có tồn tại hay không. Nếu bạn dùng tên đăng nhập học sinh không gắn email, vui lòng liên hệ giáo viên hoặc Quản trị viên.
            </div>
          </div>

          <div className="pt-2 border-t border-[#28483E]/10 flex items-center justify-between text-xs font-semibold text-[#28483E]">
            <Link to={ROUTES.AUTH_STUDENT} className="hover:underline">Đăng nhập Học sinh</Link>
            <Link to={ROUTES.AUTH_TEACHER} className="hover:underline">Đăng nhập Giáo viên</Link>
            <Link to={ROUTES.ADMIN_LOGIN} className="hover:underline">Cổng Quản trị</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
