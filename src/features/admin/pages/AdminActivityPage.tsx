import { useCallback, useEffect, useState } from 'react';
import { Activity, RefreshCw, Search } from 'lucide-react';
import { adminApi, type AdminActivityResponse } from '../services/adminApi';

const EVENT_TYPE_LABELS: Record<string, { label: string; cls: string }> = {
  LOGIN_SUCCESS: { label: 'Đăng nhập thành công', cls: 'bg-emerald-50 text-emerald-800' },
  LOGIN_FAILED: { label: 'Đăng nhập thất bại', cls: 'bg-red-50 text-red-800' },
  LOGOUT: { label: 'Đăng xuất', cls: 'bg-slate-100 text-slate-700' },
  SESSION_EXPIRED: { label: 'Phiên hết hạn', cls: 'bg-amber-50 text-amber-800' },
  ACCOUNT_CREATED: { label: 'Tạo tài khoản', cls: 'bg-sky-50 text-sky-800' },
  ACCOUNT_APPROVED: { label: 'Duyệt giáo viên', cls: 'bg-emerald-50 text-emerald-800' },
  ACCOUNT_SUSPENDED: { label: 'Khóa tài khoản', cls: 'bg-red-50 text-red-800' },
  ACCOUNT_REACTIVATED: { label: 'Mở khóa tài khoản', cls: 'bg-emerald-50 text-emerald-800' },
  ACCOUNT_REJECTED: { label: 'Từ chối giáo viên', cls: 'bg-orange-50 text-orange-800' },
  PASSWORD_RESET_REQUESTED: { label: 'Yêu cầu đặt lại MK', cls: 'bg-indigo-50 text-indigo-800' },
};

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
}

export function AdminActivityPage() {
  const [eventType, setEventType] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<AdminActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getActivity({
        eventType,
        role: roleFilter,
        search: search.trim(),
        page,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải nhật ký hoạt động.');
    } finally {
      setLoading(false);
    }
  }, [eventType, roleFilter, search, page]);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  const recentMinutes = data?.recentActivityMinutes ?? 5;

  return (
    <div className="space-y-6">
      {/* Recent Activity Summary */}
      <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-heritage-green" />
            <h2 className="text-sm font-bold text-[#1f2924]">
              Trạng thái hoạt động người dùng (Heartbeat ngưỡng ≤ {recentMinutes} phút)
            </h2>
          </div>
          <span className="text-[11px] text-[#6d7b73]">
            Phân loại trung thực theo tín hiệu heartbeat máy chủ
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.recentUsers ?? []).slice(0, 9).map((u) => (
            <div
              key={u.userId}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#eee7d8] bg-[#faf8f2] px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-[#1f2924]">{u.displayName}</p>
                <p className="truncate font-mono text-[11px] text-[#6d7b73]">{u.loginIdentifier}</p>
              </div>
              <span
                className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-semibold ${
                  u.activityState === 'RECENTLY_ACTIVE'
                    ? 'bg-emerald-100 text-emerald-800'
                    : u.activityState === 'SUSPENDED'
                      ? 'bg-red-100 text-red-800'
                      : u.activityState === 'NEVER_LOGGED_IN'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-200 text-slate-700'
                }`}
              >
                {u.activityState === 'RECENTLY_ACTIVE'
                  ? 'Hoạt động gần đây'
                  : u.activityState === 'SUSPENDED'
                    ? 'Bị khóa'
                    : u.activityState === 'NEVER_LOGGED_IN'
                      ? 'Chưa đăng nhập'
                      : 'Không hoạt động gần đây'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Event Filters */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7c8a82]" />
            <input
              type="search"
              placeholder="Tìm theo tài khoản, mã lỗi..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] py-2 pr-3 pl-9 text-xs outline-none focus:border-heritage-green"
            />
          </div>

          <select
            aria-label="Lọc loại sự kiện"
            value={eventType}
            onChange={(e) => {
              setEventType(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3 py-2 text-xs font-medium outline-none focus:border-heritage-green"
          >
            <option value="ALL">Tất cả sự kiện</option>
            {Object.entries(EVENT_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc vai trò"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3 py-2 text-xs font-medium outline-none focus:border-heritage-green"
          >
            <option value="ALL">Tất cả vai trò</option>
            <option value="STUDENT">Học sinh</option>
            <option value="TEACHER">Giáo viên</option>
            <option value="SUPER_ADMIN">Super Admin</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => void loadActivity()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6ccb6] px-3 py-2 text-xs font-semibold text-[#2d3b34] hover:bg-[#f6f1e6] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Login Events Table */}
      <section className="overflow-hidden rounded-2xl border border-[#e3dac7] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#e9e2d3] bg-[#faf7f0] text-[11px] font-bold uppercase tracking-wider text-[#5b6961]">
              <tr>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Sự kiện</th>
                <th className="px-4 py-3">Tài khoản</th>
                <th className="px-4 py-3">Vai trò</th>
                <th className="px-4 py-3">IP / Mã lỗi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1ece0]">
              {(data?.events ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[#75837b]">
                    {loading ? 'Đang tải nhật ký sự kiện...' : 'Chưa có sự kiện phù hợp.'}
                  </td>
                </tr>
              ) : (
                (data?.events ?? []).map((ev) => {
                  const meta = EVENT_TYPE_LABELS[ev.eventType] ?? {
                    label: ev.eventType,
                    cls: 'bg-slate-100 text-slate-700',
                  };
                  return (
                    <tr key={ev.id} className="hover:bg-[#fcfaf5]">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#58675f]">
                        {formatDateTime(ev.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-lg px-2 py-1 text-[11px] font-semibold ${meta.cls}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1f2924]">{ev.displayName ?? ev.identifier}</p>
                        <p className="font-mono text-[11px] text-[#75837b]">{ev.identifier}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#45544c]">
                        {ev.role ?? '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#58675f]">
                        <div>{ev.ipAddress ?? '—'}</div>
                        {ev.errorCode && (
                          <span className="text-[10px] font-semibold text-red-700">
                            {ev.errorCode}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {(data?.pagination.totalPages ?? 1) > 1 && (
          <div className="flex items-center justify-between border-t border-[#efe7d6] px-4 py-3 text-xs text-[#5d6b63]">
            <span>
              Trang {data?.pagination.page} / {data?.pagination.totalPages} ({data?.pagination.total}{' '}
              sự kiện)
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
                disabled={page >= (data?.pagination.totalPages ?? 1)}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-[#d6ccb6] px-3 py-1 font-semibold disabled:opacity-45 cursor-pointer"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
