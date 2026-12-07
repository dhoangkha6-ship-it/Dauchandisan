import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { CharacterGender } from '../../../domain/types/enums';
import { ACCESSORY_CATALOG, CharacterRenderer } from '../../character';
import { adminApi, type AdminCharactersResponse } from '../services/adminApi';

function formatDateTime(iso: string | null | undefined): string {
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

function getAccessoryLabel(id: string): string {
  return ACCESSORY_CATALOG.find((item) => item.id === id)?.label ?? id;
}

export function AdminCharactersPage() {
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [data, setData] = useState<AdminCharactersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCharacters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getCharacters({
        search: search.trim(),
        gender: genderFilter,
        status: statusFilter,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu nhân vật học sinh.');
    } finally {
      setLoading(false);
    }
  }, [search, genderFilter, statusFilter]);

  useEffect(() => {
    void loadCharacters();
  }, [loadCharacters]);

  const summary = data?.summary;
  const items = data?.items ?? [];

  return (
    <div className="space-y-5">
      {/* Summary KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold text-[#5a6961]">Tổng tài khoản Học sinh</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e9f2ee] text-heritage-green">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#1f2924] tabular-nums">
            {summary?.totalStudents ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-[#75837b]">
            Nam: {summary?.maleCount ?? 0} · Nữ: {summary?.femaleCount ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold text-[#5a6961]">Đã tạo nhân vật</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-emerald-800 tabular-nums">
            {summary?.createdCount ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-[#75837b]">Sẵn sàng vào FPT School Huế</p>
        </div>

        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold text-[#5a6961]">Chưa tạo nhân vật</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fef4db] text-[#9e5e10]">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#9e5e10] tabular-nums">
            {summary?.pendingCount ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-[#75837b]">Chưa hoàn tất bước SC-03</p>
        </div>

        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold text-[#5a6961]">Tỷ lệ hoàn tất nhân vật</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fdf1dc] text-[#a36312]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#1f2924] tabular-nums">
            {summary?.completionRate ?? 0}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#efe8d8]">
            <div
              className="h-full rounded-full bg-heritage-green transition-all"
              style={{ width: `${summary?.completionRate ?? 0}%` }}
            />
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3dac7] bg-white p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7c8a82]" />
            <input
              type="search"
              placeholder="Tìm tên học sinh, tài khoản, tên nhân vật, mã lớp..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-[#d6ccb6] bg-[#fffdf9] py-2 pr-3 pl-9 text-xs text-[#1f2924] outline-none focus:border-heritage-green"
            />
          </div>

          <select
            aria-label="Lọc trạng thái tạo nhân vật"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3 py-2 text-xs font-medium text-[#2d3b34] outline-none focus:border-heritage-green"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="CREATED">Đã tạo nhân vật</option>
            <option value="PENDING">Chưa tạo nhân vật</option>
          </select>

          <select
            aria-label="Lọc theo giới tính nhân vật"
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="rounded-xl border border-[#d6ccb6] bg-[#fffdf9] px-3 py-2 text-xs font-medium text-[#2d3b34] outline-none focus:border-heritage-green"
          >
            <option value="ALL">Tất cả giới tính</option>
            <option value="MALE">Nam sinh</option>
            <option value="FEMALE">Nữ sinh</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => void loadCharacters()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8ceb8] bg-white px-3 py-2 text-xs font-semibold text-[#2d3b34] hover:bg-[#f6f1e6] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Characters Table */}
      <section className="overflow-hidden rounded-2xl border border-[#e3dac7] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#e9e2d3] bg-[#faf7f0] text-[11px] font-bold uppercase tracking-wider text-[#5b6961]">
              <tr>
                <th className="px-4 py-3">Nhân vật</th>
                <th className="px-4 py-3">Tài khoản học sinh</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Phụ kiện trang bị</th>
                <th className="px-4 py-3">Thời gian khởi tạo / cập nhật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1ece0]">
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[#75837b]">
                    Đang tải danh sách nhân vật học sinh...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[#75837b]">
                    Chưa có học sinh nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.studentId} className="hover:bg-[#fcfaf5]">
                    <td className="px-4 py-3">
                      {item.character ? (
                        <div className="flex items-center gap-3">
                          <div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#e6d7b8] bg-gradient-to-b from-[#d8f0fc] to-[#f6ebd1] p-1">
                            <CharacterRenderer
                              config={{
                                gender:
                                  item.character.gender === 'FEMALE'
                                    ? CharacterGender.FEMALE
                                    : CharacterGender.MALE,
                                skinToneId: item.character.skinToneId,
                                hairColorId: item.character.hairColorId,
                                faceId: item.character.faceId,
                                accessoryIds: item.character.accessoryIds,
                                displayName: item.character.displayName,
                              }}
                              reducedMotion
                              size="sm"
                              className="!h-[74px] !w-[56px]"
                            />
                          </div>
                          <div>
                            <p className="font-bold text-[#1f2924]">{item.character.displayName}</p>
                            <p className="text-[11px] font-medium text-[#6c5b3e]">
                              {item.character.gender === 'FEMALE' ? 'Nữ sinh' : 'Nam sinh'} · Đồng phục học sinh
                            </p>
                          </div>
                        </div>
                      ) : (
                        <span className="text-[#8a948e] italic">Chưa khởi tạo nhân vật</span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-bold text-[#1f2924]">{item.studentName}</p>
                      <p className="font-mono text-[11px] text-[#6d7b73]">{item.loginIdentifier}</p>
                      {item.classCode && (
                        <p className="text-[11px] font-medium text-[#8a7554]">
                          Lớp: {item.classCode}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      {item.characterCreated ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>Đã tạo nhân vật</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span>Chưa tạo nhân vật</span>
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      {item.character && item.character.accessoryIds.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {item.character.accessoryIds.map((accId) => (
                            <span
                              key={accId}
                              className="rounded-lg border border-[#e3d6bc] bg-[#faf4e6] px-2 py-0.5 text-[10px] font-semibold text-[#5b4423]"
                            >
                              {getAccessoryLabel(accId)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[#8a948e]">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3 font-mono text-[11px] text-[#58675f]">
                      <div>Tạo: {formatDateTime(item.character?.createdAt)}</div>
                      <div className="text-[10px] text-[#839189]">
                        Cập nhật: {formatDateTime(item.character?.updatedAt)}
                      </div>
                    </td>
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
