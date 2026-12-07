import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Unlock,
  XCircle,
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { CharacterGender } from '../../../domain/types/enums';
import { CharacterRenderer } from '../../character';
import { ConfirmActionModal } from '../components/ConfirmActionModal';
import {
  adminApi,
  type ActivityClassification,
  type AdminUserDetailResponse,
  type AdminUserItem,
} from '../services/adminApi';

const ROLE_LABELS: Record<AdminUserItem['role'], string> = {
  STUDENT: 'Học sinh',
  TEACHER: 'Giáo viên',
  SUPER_ADMIN: 'Super Admin',
};

const STATUS_BADGE: Record<AdminUserItem['accountStatus'], { label: string; cls: string }> = {
  ACTIVE: { label: 'Hoạt động', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  PENDING_VERIFICATION: { label: 'Chờ xác minh', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  SUSPENDED: { label: 'Bị tạm khóa', cls: 'bg-red-50 text-red-800 border-red-200' },
  REJECTED: { label: 'Từ chối', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
};

function formatActivityLabel(state: ActivityClassification, minutes: number): { label: string; cls: string } {
  switch (state) {
    case 'RECENTLY_ACTIVE':
      return { label: `Hoạt động gần đây (≤ ${minutes}p)`, cls: 'text-emerald-700 bg-emerald-50' };
    case 'INACTIVE':
      return { label: 'Không hoạt động gần đây', cls: 'text-slate-600 bg-slate-100' };
    case 'NEVER_LOGGED_IN':
      return { label: 'Chưa từng đăng nhập', cls: 'text-amber-700 bg-amber-50' };
    case 'SUSPENDED':
      return { label: 'Tài khoản bị khóa', cls: 'text-red-700 bg-red-50' };
  }
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

type PendingConfirmAction =
  | { type: 'approve'; user: AdminUserItem }
  | { type: 'reject'; user: AdminUserItem }
  | { type: 'suspend'; user: AdminUserItem }
  | { type: 'reactivate'; user: AdminUserItem }
  | { type: 'revoke'; user: AdminUserItem }
  | { type: 'reset'; user: AdminUserItem };

export function AdminUsersPage() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [recentMinutes, setRecentMinutes] = useState(5);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [detailData, setDetailData] = useState<AdminUserDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [confirmAction, setConfirmAction] = useState<PendingConfirmAction | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getUsers({
        search: search.trim(),
        role: roleFilter,
        status: statusFilter,
        page,
        limit: 15,
      });
      setUsers(res.items);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
      setRecentMinutes(res.recentActivityMinutes);
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Không thể tải danh sách người dùng.',
      });
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, page]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const openDetail = async (userId: string) => {
    setDetailLoading(true);
    try {
      const res = await adminApi.getUserDetail(userId);
      setDetailData(res);
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Không thể tải chi tiết tài khoản.',
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const executeConfirmedAction = async (reason?: string) => {
    if (!confirmAction) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      let res: { message: string };
      switch (confirmAction.type) {
        case 'approve':
          res = await adminApi.approveTeacher(confirmAction.user.id, reason);
          break;
        case 'reject':
          res = await adminApi.rejectTeacher(confirmAction.user.id, reason);
          break;
        case 'suspend':
          res = await adminApi.updateUserStatus(confirmAction.user.id, 'SUSPENDED', reason);
          break;
        case 'reactivate':
          res = await adminApi.updateUserStatus(confirmAction.user.id, 'ACTIVE', reason);
          break;
        case 'revoke':
          res = await adminApi.revokeSessions(confirmAction.user.id);
          break;
        case 'reset':
          res = await adminApi.requestPasswordReset(confirmAction.user.id);
          break;
      }
      setFeedback({ tone: 'success', text: res.message });
      setConfirmAction(null);
      await loadUsers();
      if (detailData && detailData.user.id === confirmAction.user.id) {
        await openDetail(confirmAction.user.id);
      }
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Thao tác không thành công.',
      });
      setConfirmAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  const getConfirmModalProps = () => {
    if (!confirmAction) return null;
    const { user } = confirmAction;
    switch (confirmAction.type) {
      case 'approve':
        return {
          title: 'Xác nhận phê duyệt giáo viên',
          description: `Phê duyệt tài khoản ${user.displayName} (${user.loginIdentifier}) và kích hoạt quyền truy cập Không gian Giáo viên?`,
          confirmLabel: 'Phê duyệt giáo viên',
          tone: 'primary' as const,
          showReasonInput: true,
        };
      case 'reject':
        return {
          title: 'Từ chối xác minh giáo viên',
          description: `Từ chối yêu cầu xác minh của ${user.displayName} (${user.loginIdentifier})?`,
          confirmLabel: 'Xác nhận từ chối',
          tone: 'danger' as const,
          showReasonInput: true,
        };
      case 'suspend':
        return {
          title: 'Tạm khóa tài khoản',
          description: `Tạm khóa tài khoản ${user.displayName} (${user.loginIdentifier}) và thu hồi toàn bộ phiên đăng nhập hiện tại? Dữ liệu học tập vẫn được bảo toàn.`,
          confirmLabel: 'Tạm khóa tài khoản',
          tone: 'danger' as const,
          showReasonInput: true,
        };
      case 'reactivate':
        return {
          title: 'Mở khóa tài khoản',
          description: `Khôi phục trạng thái hoạt động cho tài khoản ${user.displayName} (${user.loginIdentifier})?`,
          confirmLabel: 'Mở khóa tài khoản',
          tone: 'primary' as const,
          showReasonInput: true,
        };
      case 'revoke':
        return {
          title: 'Thu hồi toàn bộ phiên đăng nhập',
          description: `Đăng xuất bắt buộc tất cả thiết bị đang đăng nhập bằng tài khoản ${user.displayName}?`,
          confirmLabel: 'Thu hồi phiên',
          tone: 'danger' as const,
          showReasonInput: false,
        };
      case 'reset':
        return {
          title: 'Ghi nhận yêu cầu đặt lại mật khẩu',
          description: `Tạo yêu cầu đặt lại mật khẩu an toàn cho ${user.displayName}. Hệ thống không bao giờ hiển thị hoặc gửi mật khẩu gốc.`,
          confirmLabel: 'Xác nhận tạo yêu cầu',
          tone: 'primary' as const,
          showReasonInput: false,
        };
    }
  };

  const confirmProps = getConfirmModalProps();

  return (
    <div className="space-y-5">
      {/* Search & Filters */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7c8a82]" />
            <input
              type="search"
              placeholder="Tìm theo tên, email, tài khoản, đơn vị..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] py-2 pr-3 pl-9 text-xs text-[#1f2924] outline-none focus:border-heritage-green"
            />
          </div>

          <select
            aria-label="Lọc theo vai trò"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3 py-2 text-xs font-medium text-[#2d3b34] outline-none focus:border-heritage-green"
          >
            <option value="ALL">Tất cả vai trò</option>
            <option value="STUDENT">Học sinh</option>
            <option value="TEACHER">Giáo viên</option>
            <option value="SUPER_ADMIN">Super Admin</option>
          </select>

          <select
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3 py-2 text-xs font-medium text-[#2d3b34] outline-none focus:border-heritage-green"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="PENDING_VERIFICATION">Chờ xác minh</option>
            <option value="SUSPENDED">Bị tạm khóa</option>
            <option value="REJECTED">Đã từ chối</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#64736b]">Tổng: {total} tài khoản</span>
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8ceb8] bg-white px-3 py-2 text-xs font-semibold text-[#2d3b34] hover:bg-[#f6f1e6] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Tải lại</span>
          </button>
        </div>
      </section>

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

      {/* Users Table */}
      <section className="overflow-hidden rounded-2xl border border-[#e3dac7] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#e9e2d3] bg-[#faf7f0] text-[11px] font-bold uppercase tracking-wider text-[#5b6961]">
              <tr>
                <th className="px-4 py-3">Tài khoản</th>
                <th className="px-4 py-3">Vai trò</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Nhân vật</th>
                <th className="px-4 py-3">Hoạt động</th>
                <th className="px-4 py-3">Đăng nhập gần nhất</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1ece0]">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#75837b]">
                    Đang tải danh sách người dùng...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#75837b]">
                    Chưa có tài khoản phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const statusMeta = STATUS_BADGE[u.accountStatus];
                  const actMeta = formatActivityLabel(u.activityState, recentMinutes);
                  return (
                    <tr key={u.id} className="hover:bg-[#fcfaf5]">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#1f2924]">{u.displayName}</p>
                        <p className="font-mono text-[11px] text-[#6d7b73]">{u.loginIdentifier}</p>
                        {u.organization && (
                          <p className="text-[11px] text-[#8a7554]">{u.organization}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#f3eee2] px-2 py-1 font-semibold text-[#34443c]">
                          {u.role === 'SUPER_ADMIN' && (
                            <ShieldCheck className="h-3 w-3 text-heritage-green" />
                          )}
                          {ROLE_LABELS[u.role]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.cls}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {u.role === 'STUDENT' ? (
                          u.characterCreated ? (
                            <div>
                              <span className="inline-flex rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                Đã tạo
                              </span>
                              {u.characterDisplayName && (
                                <p className="mt-0.5 text-[11px] font-medium text-[#534128]">
                                  {u.characterDisplayName}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              Chưa tạo
                            </span>
                          )
                        ) : (
                          <span className="text-[#94a09a]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-lg px-2 py-1 text-[11px] font-medium ${actMeta.cls}`}
                        >
                          {actMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#58675f]">
                        <div>{formatDateTime(u.lastLoginAt)}</div>
                        <div className="text-[10px] text-[#839189]">
                          Phiên hiệu lực: {u.activeSessions}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openDetail(u.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#d6ccb6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2d3b34] hover:bg-[#f5f0e4] cursor-pointer"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Chi tiết</span>
                          </button>

                          {u.role === 'TEACHER' && u.accountStatus === 'PENDING_VERIFICATION' && (
                            <>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: 'approve', user: u })}
                                className="inline-flex items-center gap-1 rounded-lg bg-heritage-green px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-heritage-green-light cursor-pointer"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Duyệt</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: 'reject', user: u })}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                              >
                                <XCircle className="h-3 w-3" />
                                <span>Từ chối</span>
                              </button>
                            </>
                          )}

                          {u.accountStatus === 'ACTIVE' && u.role !== 'SUPER_ADMIN' && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'suspend', user: u })}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                            >
                              <Lock className="h-3 w-3" />
                              <span>Khóa</span>
                            </button>
                          )}

                          {u.accountStatus === 'SUSPENDED' && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'reactivate', user: u })}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                            >
                              <Unlock className="h-3 w-3" />
                              <span>Mở khóa</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#efe7d6] px-4 py-3 text-xs text-[#5d6b63]">
            <span>
              Trang {page} / {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#d6ccb6] px-3 py-1 font-semibold disabled:opacity-45 cursor-pointer"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-[#d6ccb6] px-3 py-1 font-semibold disabled:opacity-45 cursor-pointer"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </section>

      {/* User Detail Modal */}
      <Modal
        open={Boolean(detailData) || detailLoading}
        onClose={() => setDetailData(null)}
        title={detailData ? `Hồ sơ tài khoản: ${detailData.user.displayName}` : 'Đang tải hồ sơ...'}
        maxWidthClass="max-w-2xl"
      >
        {detailLoading || !detailData ? (
          <p className="py-6 text-center text-xs text-[#64736b]">Đang tải chi tiết tài khoản...</p>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#e6decb] bg-[#faf7f0] p-3.5 sm:grid-cols-2">
              <div>
                <span className="text-[#728078]">Tài khoản đăng nhập:</span>
                <p className="font-mono font-semibold text-[#1f2924]">
                  {detailData.user.loginIdentifier}
                </p>
              </div>
              <div>
                <span className="text-[#728078]">Vai trò &amp; Trạng thái:</span>
                <p className="font-semibold text-[#1f2924]">
                  {ROLE_LABELS[detailData.user.role]} · {STATUS_BADGE[detailData.user.accountStatus].label}
                </p>
              </div>
              <div>
                <span className="text-[#728078]">Đơn vị / Mã lớp:</span>
                <p className="font-medium text-[#1f2924]">
                  {detailData.user.organization ?? detailData.user.classCode ?? '—'}
                </p>
              </div>
              <div>
                <span className="text-[#728078]">Ngày tạo / Đăng nhập cuối:</span>
                <p className="font-mono text-[11px] text-[#1f2924]">
                  {formatDateTime(detailData.user.createdAt)} · {formatDateTime(detailData.user.lastLoginAt)}
                </p>
              </div>
            </div>

            {detailData.user.role === 'STUDENT' && (
              <div className="rounded-xl border border-[#e6decb] bg-[#fffdf8] p-3.5">
                <h4 className="mb-2 font-bold text-[#1f2924]">Nhân vật học sinh &amp; Onboarding</h4>
                {detailData.character ? (
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#e6d7b8] bg-gradient-to-b from-[#d8f0fc] to-[#f6ebd1] p-1">
                      <CharacterRenderer
                        config={{
                          gender:
                            detailData.character.gender === 'FEMALE'
                              ? CharacterGender.FEMALE
                              : CharacterGender.MALE,
                          skinToneId: detailData.character.skinToneId,
                          hairColorId: detailData.character.hairColorId,
                          faceId: detailData.character.faceId,
                          accessoryIds: detailData.character.accessoryIds,
                          displayName: detailData.character.displayName,
                        }}
                        reducedMotion
                        size="sm"
                        className="!h-[88px] !w-[68px]"
                      />
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold text-[#1f2924]">
                        {detailData.character.displayName} (
                        {detailData.character.gender === 'FEMALE' ? 'Nữ sinh' : 'Nam sinh'})
                      </p>
                      <p className="text-[#5c6a62]">
                        Trang phục: Đồng phục học sinh · Phụ kiện: {detailData.character.accessoryIds.length} món
                      </p>
                      <p className="font-mono text-[11px] text-[#75837b]">
                        Tạo: {formatDateTime(detailData.character.createdAt)} · Cập nhật:{' '}
                        {formatDateTime(detailData.character.updatedAt)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-amber-800">
                    Học sinh chưa hoàn tất khởi tạo nhân vật (SC-03).
                  </p>
                )}

                {detailData.user.onboarding && (
                  <div
                    data-testid="admin-user-onboarding-progress"
                    className="mt-3 grid grid-cols-2 gap-2 border-t border-[#eee4cf] pt-3 sm:grid-cols-4"
                  >
                    {[
                      { label: 'Vào FPT School Huế', ok: detailData.user.onboarding.schoolIntroStarted },
                      { label: 'Gặp Cô giáo', ok: detailData.user.onboarding.teacherMet },
                      { label: 'Mở khóa Thư viện', ok: detailData.user.onboarding.libraryUnlocked },
                      { label: 'Đã vào Thư viện', ok: detailData.user.onboarding.libraryIntroStarted },
                      { label: 'Nhận Hộ chiếu', ok: detailData.user.onboarding.passportReceived },
                      { label: 'Xong NV Thư viện', ok: detailData.user.onboarding.libraryIntroCompleted },
                      { label: 'Mở Bản đồ VN', ok: detailData.user.onboarding.worldMapUnlocked },
                    ].map((step) => (
                      <div
                        key={step.label}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                          step.ok
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-[#e5decb] bg-[#faf7f0] text-[#7a8780]'
                        }`}
                      >
                        {step.ok ? '✓ ' : '○ '}
                        {step.label}
                      </div>
                    ))}
                  </div>
                )}

                <div
                  data-testid="admin-user-passport-detail"
                  className="mt-3 rounded-xl border border-[#dfeadf] bg-[#f6faf7] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h5 className="font-bold text-[#184736]">
                      Hộ chiếu Di sản &amp; Trạng thái Thư viện (PHASE 06)
                    </h5>
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#184736] border border-[#cde0d4]">
                      {detailData.libraryProgress?.missionStatus ?? 'NOT_STARTED'}
                    </span>
                  </div>
                  {detailData.passport ? (
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div>
                        <span className="text-[11px] text-[#607067]">Mã hộ chiếu:</span>
                        <p className="font-mono font-bold text-[#184736]">
                          {detailData.passport.explorerCode}
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#607067]">Ngày cấp:</span>
                        <p className="font-mono text-[11px] font-semibold text-[#1f2924]">
                          {formatDateTime(detailData.passport.issuedAt)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#607067]">Con dấu &amp; Bản đồ VN:</span>
                        <p className="font-semibold text-[#1f2924]">
                          {detailData.passport.earnedStampsCount} con dấu ·{' '}
                          {detailData.libraryProgress?.worldMapUnlocked
                            ? 'Đã mở Bản đồ VN'
                            : 'Chưa mở Bản đồ VN'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-[#607067]">
                      Học sinh chưa nhận Hộ chiếu Di sản tại Thư viện.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction({ type: 'reset', user: detailData.user })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6ccb6] bg-white px-3 py-2 font-semibold text-[#2d3b34] hover:bg-[#f5f0e4] cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Yêu cầu đặt lại mật khẩu</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction({ type: 'revoke', user: detailData.user })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Thu hồi phiên ({detailData.user.activeSessions})</span>
              </button>
            </div>

            <div>
              <h4 className="mb-2 font-bold text-[#1f2924]">Lịch sử sự kiện gần nhất</h4>
              {detailData.recentEvents.length === 0 ? (
                <p className="text-[#75837b]">Chưa có sự kiện nào.</p>
              ) : (
                <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                  {detailData.recentEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#eee7d8] bg-white px-3 py-2"
                    >
                      <div>
                        <span className="font-mono font-semibold text-[#1a4d3a]">{ev.event_type}</span>
                        {ev.error_code && (
                          <span className="ml-2 text-red-700">({ev.error_code})</span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-[#75837b]">
                        {formatDateTime(ev.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {confirmProps && (
        <ConfirmActionModal
          open={Boolean(confirmAction)}
          title={confirmProps.title}
          description={confirmProps.description}
          confirmLabel={confirmProps.confirmLabel}
          tone={confirmProps.tone}
          showReasonInput={confirmProps.showReasonInput}
          loading={actionLoading}
          onCancel={() => setConfirmAction(null)}
          onConfirm={(reason) => void executeConfirmedAction(reason)}
        />
      )}
    </div>
  );
}
