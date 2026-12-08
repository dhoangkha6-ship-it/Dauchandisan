import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  KeyRound,
  Loader2,
  Lock,
  Sparkles,
  User,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { useSessionStore } from '../../../stores/sessionStore';

export function ActivateAccessPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentToken = useSessionStore((s) => s.accessToken);
  const currentUser = useSessionStore((s) => s.loginIdentifier);

  const [accessCode, setAccessCode] = useState((searchParams.get('code') ?? '').trim().toUpperCase());
  const [identifier, setIdentifier] = useState(searchParams.get('identifier') ?? currentUser ?? '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'TEACHER'>(
    searchParams.get('role') === 'teacher' ? 'TEACHER' : 'STUDENT',
  );
  const [checking, setChecking] = useState(false);
  const [checkInfo, setCheckInfo] = useState<{
    valid: boolean;
    message: string;
    details?: { label: string; codeType: string; className?: string | null; remainingUses: number };
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const handleCheckCode = async () => {
    const clean = accessCode.trim().toUpperCase();
    if (!clean) {
      setCheckInfo({ valid: false, message: 'Vui lòng nhập mã truy cập trước khi kiểm tra.' });
      return;
    }
    setChecking(true);
    setCheckInfo(null);
    try {
      const resp = await fetch('/api/auth/validate-access-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ accessCode: clean, role, email: identifier.trim() || undefined }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        valid?: boolean;
        message?: string;
        details?: { label: string; codeType: string; className?: string | null; remainingUses: number };
      };
      setCheckInfo({
        valid: Boolean(data.valid),
        message: data.message || (data.valid ? 'Mã hợp lệ.' : 'Mã truy cập chưa hợp lệ.'),
        details: data.details,
      });
    } catch {
      setCheckInfo({ valid: false, message: 'Không thể kết nối máy chủ kiểm tra mã.' });
    } finally {
      setChecking(false);
    }
  };

  const handleActivate = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!accessCode.trim()) {
      setFeedback({ tone: 'error', text: 'Vui lòng nhập Mã truy cập.' });
      return;
    }
    if (!currentToken && (!identifier.trim() || !password)) {
      setFeedback({ tone: 'error', text: 'Vui lòng nhập tên đăng nhập/email và mật khẩu tài khoản cần kích hoạt.' });
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      if (currentToken) {
        headers.Authorization = `Bearer ${currentToken}`;
      }
      const resp = await fetch('/api/auth/activate-access', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          accessCode: accessCode.trim().toUpperCase(),
          identifier: identifier.trim() || undefined,
          password: password || undefined,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        user?: { id: string; displayName: string; loginIdentifier: string; role: string; accountStatus: string };
        session?: { authenticationStatus: string; verifiedRole: string; accountStatus: string; expiresAt: string };
        accessToken?: string;
      };
      if (resp.ok && data.ok && data.user && data.session && data.accessToken) {
        useSessionStore.getState().setSession({
          authStatus: 'AUTHENTICATED',
          userId: data.user.id,
          displayName: data.user.displayName,
          loginIdentifier: data.user.loginIdentifier,
          role: data.session.verifiedRole as never,
          accountStatus: data.session.accountStatus as never,
          expiresAt: data.session.expiresAt,
          accessToken: data.accessToken,
          isDevelopmentSession: false,
        });
        setFeedback({ tone: 'success', text: data.message || 'Kích hoạt thành công!' });
        const dest = data.user.role === 'TEACHER' ? ROUTES.TEACHER_DASHBOARD : ROUTES.STUDENT_CHARACTER;
        setTimeout(() => navigate(dest, { replace: true }), 900);
      } else {
        setFeedback({ tone: 'error', text: data.message || 'Không thể kích hoạt mã truy cập.' });
      }
    } catch {
      setFeedback({ tone: 'error', text: 'Lỗi kết nối máy chủ kích hoạt.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{
        background:
          'radial-gradient(circle at 50% 15%, rgba(214,178,103,0.22), transparent 52%), linear-gradient(160deg, #132620 0%, #1F3B31 55%, #162B24 100%)',
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-[#D6B267]/45 bg-[#F8F3E6] shadow-2xl overflow-hidden">
        <div className="bg-[#28483E] px-6 py-5 border-b-2 border-[#D6B267] flex items-center justify-between">
          <div>
            <p className="font-display text-base font-extrabold tracking-wide text-[#F5EFE0]">DẤU CHÂN DI SẢN</p>
            <p className="text-[11px] font-medium text-[#D6B267]">Chìa khóa Di sản · AI Educamp 2027</p>
          </div>
          <Link
            to={ROUTES.AUTH}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5EFE0]/90 hover:text-[#D6B267]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại
          </Link>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D6B267] to-[#B78B36] flex items-center justify-center shadow-md shrink-0">
              <KeyRound className="w-6 h-6 text-[#182B24]" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-[#9C7227]">
                <Sparkles className="w-3.5 h-3.5" /> Chìa khóa Di sản
              </span>
              <h1 className="font-display text-2xl font-bold text-[#1E352D]">
                Mở khóa hành trình di sản
              </h1>
              <p className="text-sm text-[#4E5E57] mt-1">
                Nhập Mã truy cập do Quản trị viên hoặc Giáo viên cấp để kích hoạt quyền học tập và tự động ghép lớp (nếu có).
              </p>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-2xl p-3.5 text-sm border flex items-start gap-2.5 ${
                feedback.tone === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {feedback.tone === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleActivate} className="space-y-4">
            <div>
              <label htmlFor="activate-code" className="block text-xs font-bold uppercase tracking-wider text-[#28483E] mb-1.5">
                Mã truy cập (Access Code)
              </label>
              <div className="flex gap-2">
                <input
                  id="activate-code"
                  type="text"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                  placeholder="VD: DCDS-7A1-AB92K7"
                  className="flex-1 rounded-xl border border-[#28483E]/30 bg-white px-4 py-3 font-mono text-sm font-bold tracking-wider text-[#1B2B25] focus:outline-none focus:ring-2 focus:ring-[#D6B267]"
                />
                <button
                  type="button"
                  onClick={handleCheckCode}
                  disabled={checking}
                  className="rounded-xl border border-[#28483E]/30 bg-[#EFE6D2] hover:bg-[#E5D7B8] text-[#28483E] font-bold text-xs px-4 py-2 transition-colors cursor-pointer shrink-0"
                >
                  {checking ? 'Đang kiểm...' : 'Kiểm tra mã'}
                </button>
              </div>
              {checkInfo && (
                <div
                  className={`mt-2 rounded-xl px-3.5 py-2.5 text-xs border ${
                    checkInfo.valid
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <p className="font-semibold">{checkInfo.message}</p>
                  {checkInfo.valid && checkInfo.details && (
                    <p className="mt-1 opacity-85">
                      Nhãn: <strong>{checkInfo.details.label}</strong> • Loại: <strong>{checkInfo.details.codeType}</strong>
                      {checkInfo.details.className ? ` • Lớp: ${checkInfo.details.className}` : ''} • Còn lại:{' '}
                      <strong>{checkInfo.details.remainingUses}</strong> lượt
                    </p>
                  )}
                </div>
              )}
            </div>

            {!currentToken && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#28483E] mb-1">
                    Tài khoản / Email
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#5A6B64] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Email / Tên đăng nhập"
                      className="w-full rounded-xl border border-[#28483E]/25 bg-white pl-9 pr-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#28483E] mb-1">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#5A6B64] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="w-full rounded-xl border border-[#28483E]/25 bg-white pl-9 pr-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2 flex items-center gap-3 text-xs text-[#4E5E57]">
                  <span className="font-semibold">Vai trò kiểm tra mã:</span>
                  <button
                    type="button"
                    onClick={() => setRole('STUDENT')}
                    className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                      role === 'STUDENT' ? 'bg-[#28483E] text-[#F5EFE0]' : 'bg-[#EFE6D2] text-[#28483E]'
                    }`}
                  >
                    Học sinh
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('TEACHER')}
                    className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                      role === 'TEACHER' ? 'bg-[#28483E] text-[#F5EFE0]' : 'bg-[#EFE6D2] text-[#28483E]'
                    }`}
                  >
                    Giáo viên
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#28483E] hover:bg-[#1E3830] text-[#F5EFE0] font-bold text-sm py-3.5 px-5 border border-[#D6B267]/60 transition-all disabled:opacity-60 cursor-pointer"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4 text-[#D6B267]" />}
              {submitting ? 'Đang mở khóa quyền truy cập...' : 'Kích hoạt quyền truy cập ngay'}
            </button>
          </form>

          <div className="pt-2 border-t border-[#28483E]/15">
            <button
              type="button"
              onClick={() => setShowHelp((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#28483E] hover:text-[#9C7227] cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              Tôi chưa có mã truy cập — Cần làm gì?
            </button>
            {showHelp && (
              <div className="mt-2.5 rounded-xl bg-[#EFE6D2]/80 border border-[#D6B267]/40 p-3.5 text-xs text-[#3C4D46] space-y-1.5 leading-relaxed">
                <p><strong>1. Học sinh:</strong> Hãy hỏi thầy/cô giáo bộ môn Lịch sử – Địa lý hoặc Giáo dục địa phương để nhận <em>Mã lớp học</em> (ví dụ: <code>DCDS-7A1-XXXXXX</code>).</p>
                <p><strong>2. Giáo viên / Ban tổ chức AI Educamp 2027:</strong> Liên hệ Quản trị viên DẤU CHÂN DI SẢN để được cấp <em>Mã giáo viên</em> hoặc <em>Mã trải nghiệm (DEMO)</em>.</p>
                <p><strong>3. Chưa có tài khoản?</strong> Bạn có thể nhập mã trực tiếp ngay tại màn hình <Link to={`${ROUTES.AUTH_STUDENT}?tab=register`} className="underline font-bold text-[#28483E]">Đăng ký tài khoản mới</Link>.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
