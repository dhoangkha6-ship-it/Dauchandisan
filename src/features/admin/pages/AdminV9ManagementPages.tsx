import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FolderKanban, ShieldAlert, Trophy } from 'lucide-react';
import {
  EDUCATIONAL_ASSET_REGISTRY,
  MISSING_3D_SCAN_MANIFEST,
} from '../../../heritage/core/artifacts/artifactCatalog';
import { useSessionStore } from '../../../stores/sessionStore';

/**
 * Phase 19.10 & 19.13 — Admin Moderation Center (`/admin/moderation`).
 */
export function AdminModerationCenterPage() {
  const token = useSessionStore((s) => s.accessToken);
  const [keywords, setKeywords] = useState<Array<{ id: string; keyword: string; severity: string }>>([]);
  const [flagged, setFlagged] = useState<
    Array<{ id: string; sender_name: string; content: string; moderation_status: string; moderation_reason: string | null }>
  >([]);
  const [newKeyword, setNewKeyword] = useState('');
  const [severity, setSeverity] = useState<'BLOCK' | 'WARN'>('BLOCK');
  const [notice, setNotice] = useState<string | null>(null);

  const authHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  };

  const load = async () => {
    const res = await fetch('/api/social/moderation/admin/overview', {
      headers: authHeaders(),
      credentials: 'include',
    });
    const d = await res.json();
    if (d.ok) {
      setKeywords(d.keywords ?? []);
      setFlagged(d.flaggedMessages ?? []);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const addKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyword.trim()) return;
    const res = await fetch('/api/social/moderation/admin/keywords', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ keyword: newKeyword.trim(), severity }),
    });
    if (res.ok) {
      setNewKeyword('');
      setNotice('Đã cập nhật quy tắc từ khóa kiểm duyệt.');
      void load();
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
          {notice}
        </div>
      )}

      <form onSubmit={(e) => void addKeyword(e)} className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#e3d9c3] bg-white p-4">
        <input
          type="text"
          value={newKeyword}
          onChange={(e) => setNewKeyword(e.target.value)}
          placeholder="Thêm từ khóa kiểm duyệt..."
          className="flex-1 rounded-xl border border-[#d4c8ae] px-3 py-2 text-sm"
        />
        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value as 'BLOCK' | 'WARN')}
          className="rounded-xl border border-[#d4c8ae] px-3 py-2 text-sm"
        >
          <option value="BLOCK">Chặn (BLOCK)</option>
          <option value="WARN">Cảnh báo (WARN)</option>
        </select>
        <button type="submit" className="cursor-pointer rounded-xl bg-[#1a4d3a] px-4 py-2 text-sm font-bold text-white">
          Lưu từ khóa
        </button>
      </form>

      <section className="rounded-2xl border border-[#e3d9c3] bg-white p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#1a4d3a]">
          <ShieldAlert className="h-4 w-4 text-amber-600" />
          <span>Danh sách từ khóa đang áp dụng ({keywords.length})</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          {keywords.map((k) => (
            <span
              key={k.id}
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                k.severity === 'BLOCK' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'
              }`}
            >
              {k.keyword} ({k.severity})
            </span>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#e3d9c3] bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-[#1a4d3a]">
          Tin nhắn bị cảnh báo / chặn gần đây ({flagged.length})
        </h2>
        {flagged.length === 0 ? (
          <p className="text-sm text-[#5c6d64]">Chưa có tin nhắn vi phạm nào được ghi nhận.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {flagged.map((m) => (
              <div key={m.id} className="rounded-xl border border-[#eee5d3] bg-[#faf7ef] px-3.5 py-2.5">
                <p className="font-bold">{m.sender_name}</p>
                <p>{m.content}</p>
                <p className="text-xs text-red-700">
                  {m.moderation_status}: {m.moderation_reason}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/**
 * Phase 19.08 — Admin Educational Asset Library & Provenance Audit (`/admin/assets`).
 */
export function AdminAssetLibraryPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#e3d9c3] bg-white p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#1a4d3a]">
          <FolderKanban className="h-4 w-4 text-[#1a4d3a]" />
          <span>Thư viện Tài nguyên Học liệu ({EDUCATIONAL_ASSET_REGISTRY.length})</span>
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#e5dfd0] text-xs uppercase text-[#5c6d64]">
              <tr>
                <th className="py-2 pr-3">Mã Asset</th>
                <th className="py-2 pr-3">Tên hiện vật</th>
                <th className="py-2 pr-3">Trạm</th>
                <th className="py-2 pr-3">Chế độ hiển thị</th>
                <th className="py-2">Nguồn tư liệu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0eadc]">
              {EDUCATIONAL_ASSET_REGISTRY.map((a) => (
                <tr key={a.assetId}>
                  <td className="py-2.5 pr-3 font-mono text-xs">{a.assetId}</td>
                  <td className="py-2.5 pr-3 font-semibold">{a.name}</td>
                  <td className="py-2.5 pr-3">{a.stationId}</td>
                  <td className="py-2.5 pr-3 text-xs">{a.model3D.mode}</td>
                  <td className="py-2.5 text-xs text-[#5c6d64]">{a.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
        <h2 className="mb-2 flex items-center gap-2 text-base font-bold text-amber-900">
          <AlertTriangle className="h-4 w-4" />
          <span>Danh mục bản quét 3D bảo tàng thật (.glb) đang chờ bổ sung ({MISSING_3D_SCAN_MANIFEST.length})</span>
        </h2>
        <ul className="space-y-1.5 text-sm text-amber-950">
          {MISSING_3D_SCAN_MANIFEST.map((m) => (
            <li key={m.artifactId} className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                <strong>{m.name}</strong> ({m.stationId}) — Phương án hiện tại: <code>{m.fallbackMode}</code>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/**
 * Phase 19.13 — Admin Tournaments Overview (`/admin/tournaments`).
 */
export function AdminTournamentsPage() {
  const token = useSessionStore((s) => s.accessToken);
  const [tournaments, setTournaments] = useState<Array<{ id: string; title: string; category: string; status: string }>>([]);

  useEffect(() => {
    const h: Record<string, string> = {};
    if (token) h.Authorization = `Bearer ${token}`;
    void fetch('/api/arena/tournaments', { headers: h, credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setTournaments(d.tournaments ?? []);
      })
      .catch(() => null);
  }, [token]);

  return (
    <section className="rounded-2xl border border-[#e3d9c3] bg-white p-5">
      <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#1a4d3a]">
        <Trophy className="h-4 w-4 text-amber-600" />
        <span>Giải đấu toàn hệ thống ({tournaments.length})</span>
      </h2>
      {tournaments.length === 0 ? (
        <p className="text-sm text-[#5c6d64]">Chưa có giải đấu nào được tạo.</p>
      ) : (
        <div className="space-y-2">
          {tournaments.map((t) => (
            <div key={t.id} className="flex items-center justify-between rounded-xl border border-[#eee5d3] px-4 py-3 text-sm">
              <span className="font-bold">{t.title}</span>
              <span className="rounded-full bg-[#eef5f0] px-3 py-0.5 text-xs font-bold text-[#1a4d3a]">
                {t.category} · {t.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}