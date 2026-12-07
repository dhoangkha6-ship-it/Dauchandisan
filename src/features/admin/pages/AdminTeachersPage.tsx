import { useCallback, useEffect, useState } from 'react';
import { Building2, CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { ConfirmActionModal } from '../components/ConfirmActionModal';
import { adminApi, type AdminTeacherVerificationItem } from '../services/adminApi';

export function AdminTeachersPage() {
  const [items, setItems] = useState<AdminTeacherVerificationItem[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    type: 'approve' | 'reject';
    item: AdminTeacherVerificationItem;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getTeachers();
      setItems(res.items);
      setPendingCount(res.pendingCount);
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Không thể tải hàng đợi xác minh giáo viên.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeachers();
  }, [loadTeachers]);

  const handleConfirm = async (note?: string) => {
    if (!pendingAction) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const res =
        pendingAction.type === 'approve'
          ? await adminApi.approveTeacher(pendingAction.item.userId, note)
          : await adminApi.rejectTeacher(pendingAction.item.userId, note);
      setFeedback({ tone: 'success', text: res.message });
      setPendingAction(null);
      await loadTeachers();
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Không thể xử lý yêu cầu.',
      });
      setPendingAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3dac7] bg-white px-5 py-4 shadow-xs">
        <div>
          <h2 className="text-sm font-bold text-[#1f2924]">
            Hàng đợi xác minh tài khoản Giáo viên ({pendingCount} đang chờ)
          </h2>
          <p className="text-xs text-[#64736b]">
            Giáo viên đăng ký mới luôn ở trạng thái PENDING_VERIFICATION cho tới khi Super Admin phê duyệt.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadTeachers()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6ccb6] px-3 py-2 text-xs font-semibold text-[#2d3b34] hover:bg-[#f6f1e6] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="rounded-2xl border border-[#e3dac7] bg-white p-10 text-center text-xs text-[#75837b]">
          Đang tải danh sách xác minh...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#dfd6c3] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#3c4b43]">Chưa có hồ sơ đăng ký giáo viên nào</p>
          <p className="mt-1 text-xs text-[#75837b]">
            Khi giáo viên đăng ký tại trang /auth, yêu cầu xác minh sẽ hiển thị trực tiếp tại đây.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => {
            const isPending = item.verificationStatus === 'PENDING';
            return (
              <article
                key={item.verificationId}
                className="flex flex-col justify-between rounded-2xl border border-[#e3dac7] bg-white p-5 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#1f2924]">{item.displayName}</h3>
                      <p className="font-mono text-xs text-[#5d6b63]">{item.workEmail}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        isPending
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : item.verificationStatus === 'APPROVED'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                    >
                      {isPending && <Clock className="h-3 w-3" />}
                      {item.verificationStatus === 'PENDING'
                        ? 'Chờ duyệt'
                        : item.verificationStatus === 'APPROVED'
                          ? 'Đã duyệt'
                          : 'Từ chối'}
                    </span>
                  </div>

                  <p className="inline-flex items-center gap-1.5 text-xs text-[#4b5952]">
                    <Building2 className="h-3.5 w-3.5 text-heritage-gold-dark" />
                    <span>{item.organization}</span>
                  </p>

                  {item.inviteCode && (
                    <p className="text-[11px] text-[#6d7b73]">
                      Mã mời cung cấp: <strong className="font-mono">{item.inviteCode}</strong>
                    </p>
                  )}

                  {item.reviewNote && (
                    <p className="rounded-lg bg-[#faf7f0] px-3 py-2 text-[11px] text-[#5c5342]">
                      Ghi chú kiểm duyệt: {item.reviewNote}
                    </p>
                  )}
                </div>

                {isPending && (
                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#f1ece0] pt-3.5">
                    <button
                      type="button"
                      onClick={() => setPendingAction({ type: 'reject', item })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Từ chối</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingAction({ type: 'approve', item })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-heritage-green px-3.5 py-2 text-xs font-semibold text-white hover:bg-heritage-green-light cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Phê duyệt &amp; Kích hoạt</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {pendingAction && (
        <ConfirmActionModal
          open={Boolean(pendingAction)}
          title={
            pendingAction.type === 'approve'
              ? 'Phê duyệt tài khoản giáo viên'
              : 'Từ chối xác minh giáo viên'
          }
          description={
            pendingAction.type === 'approve'
              ? `Kích hoạt tài khoản ${pendingAction.item.displayName} (${pendingAction.item.organization}) với vai trò Giáo viên?`
              : `Từ chối yêu cầu đăng ký giáo viên của ${pendingAction.item.displayName}?`
          }
          confirmLabel={pendingAction.type === 'approve' ? 'Phê duyệt' : 'Từ chối'}
          tone={pendingAction.type === 'approve' ? 'primary' : 'danger'}
          showReasonInput
          loading={actionLoading}
          onCancel={() => setPendingAction(null)}
          onConfirm={(note) => void handleConfirm(note)}
        />
      )}
    </div>
  );
}
