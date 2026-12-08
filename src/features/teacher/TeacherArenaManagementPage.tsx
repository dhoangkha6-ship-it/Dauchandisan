import { useEffect, useState } from 'react';
import { PlusCircle, StopCircle, Trophy } from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';

interface SchoolClass {
  id: string;
  classCode: string;
  className: string;
  gradeLevel: number;
}

interface TournamentRow {
  id: string;
  title: string;
  category: string;
  status: string;
  allowed_grades_json: string;
  created_at: string;
}

/**
 * Phase 19.11 — Teacher Heritage Arena Tournament Manager.
 * Uses real classes from `/api/grade-access/classes` (never hardcoded class names).
 */
export function TeacherArenaManagementPage() {
  const token = useSessionStore((s) => s.accessToken);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [tournaments, setTournaments] = useState<TournamentRow[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('MIXED');
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const authHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  };

  const loadAll = async () => {
    const [clsRes, trnRes] = await Promise.all([
      fetch('/api/grade-access/classes', { headers: authHeaders(), credentials: 'include' }).then((r) => r.json()),
      fetch('/api/arena/tournaments', { headers: authHeaders(), credentials: 'include' }).then((r) => r.json()),
    ]);
    if (clsRes.ok) setClasses(clsRes.classes ?? []);
    if (trnRes.ok) setTournaments(trnRes.tournaments ?? []);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const createTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const grades = Array.from(
      new Set(classes.filter((c) => selectedClassIds.includes(c.id)).map((c) => c.gradeLevel)),
    );
    const res = await fetch('/api/arena/tournaments', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        title: title.trim(),
        category,
        allowedClassIds: selectedClassIds,
        allowedGrades: grades.length > 0 ? grades : [6, 7, 8],
      }),
    });
    const d = await res.json();
    if (d.ok) {
      setTitle('');
      setSelectedClassIds([]);
      setNotice('Đã tạo giải đấu Đấu trường Trí tuệ thành công.');
      void loadAll();
    } else {
      setNotice(d.message || 'Không thể tạo giải đấu.');
    }
  };

  const endTournament = async (id: string) => {
    const res = await fetch(`/api/arena/tournaments/${id}/end`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
    });
    if (res.ok) {
      setNotice('Đã kết thúc giải đấu.');
      void loadAll();
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1f2924]">Tổ chức Giải đấu — Đấu trường Trí tuệ</h1>
        <p className="text-sm text-[#526059]">
          Tạo giải đấu giao lưu cùng khối hoặc liên khối (Mật thư, Morse, Logic, Bản đồ, Kỹ năng). Điểm thi đấu tách biệt với điểm chính khóa.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
          {notice}
        </div>
      )}

      <form onSubmit={(e) => void createTournament(e)} className="space-y-4 rounded-2xl border border-[#d6dde3] bg-white p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#1f2924]">
          <PlusCircle className="h-4 w-4 text-[#1E4B3E]" />
          <span>Tạo giải đấu mới</span>
        </h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên giải đấu (vd: Giao lưu Giải mã Di sản Học kỳ II)"
            className="rounded-xl border border-[#c8d3dc] px-3.5 py-2.5 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[#c8d3dc] px-3.5 py-2.5 text-sm"
          >
            <option value="MIXED">Tổng hợp (Công bằng liên khối)</option>
            <option value="CIPHER">Giải mã mật thư</option>
            <option value="MORSE">Giải mã Morse</option>
            <option value="MAP">Giải mã bản đồ</option>
            <option value="MEMORY">Trí nhớ di sản</option>
            <option value="LOGIC">Tư duy logic</option>
            <option value="SKILLS">Thử thách kỹ năng</option>
          </select>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-[#526059]">Chọn lớp tham gia (từ danh sách lớp thực tế):</p>
          <div className="flex flex-wrap gap-2">
            {classes.map((c) => {
              const checked = selectedClassIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    setSelectedClassIds((prev) =>
                      checked ? prev.filter((id) => id !== c.id) : [...prev, c.id],
                    )
                  }
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    checked ? 'border-[#1E4B3E] bg-[#EAF6F0] text-[#1E4B3E]' : 'border-[#d6dde3] bg-white'
                  }`}
                >
                  {c.className} (K{c.gradeLevel})
                </button>
              );
            })}
            {classes.length === 0 && (
              <span className="text-xs text-[#65736c]">Chưa có lớp nào trong hệ thống.</span>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="cursor-pointer rounded-xl bg-[#1E4B3E] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#14352B]"
        >
          Mở giải đấu
        </button>
      </form>

      <section className="rounded-2xl border border-[#d6dde3] bg-white p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#1f2924]">
          <Trophy className="h-4 w-4 text-amber-600" />
          <span>Danh sách giải đấu ({tournaments.length})</span>
        </h2>
        {tournaments.length === 0 ? (
          <p className="text-sm text-[#65736c]">Chưa có giải đấu nào được tổ chức.</p>
        ) : (
          <div className="space-y-2.5">
            {tournaments.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5ebf0] bg-[#f9fbfc] px-4 py-3"
              >
                <div>
                  <p className="font-bold text-[#1f2924]">{t.title}</p>
                  <p className="text-xs text-[#526059]">
                    Chủ đề: {t.category} · Trạng thái: <strong>{t.status}</strong>
                  </p>
                </div>
                {t.status === 'ACTIVE' && (
                  <button
                    type="button"
                    onClick={() => void endTournament(t.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <StopCircle className="h-3.5 w-3.5" />
                    <span>Kết thúc giải</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}