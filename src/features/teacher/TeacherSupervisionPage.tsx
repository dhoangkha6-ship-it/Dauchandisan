import { useEffect, useState } from 'react';
import {
  Coins,
  Download,
  Info,
  MessageSquareWarning,
  Printer,
  RefreshCw,
  ShieldAlert,
  Users,
  VolumeX,
} from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';
import { downloadUtf8Csv } from '../../utils/csvExport';

interface TeacherEconomyOverview {
  policyNotice: string;
  totalStudents: number;
  totalHeritagePoints: number;
  totalStampsEarned: number;
  totalSideQuestsCompleted: number;
  students: Array<{
    userId: string;
    displayName: string;
    classCode: string | null;
    heritagePoints: number;
    stampCount: number;
    sideQuestsCompleted: number;
    heritageCoins: number;
    totalCoinsEarned: number;
    totalCoinsSpent: number;
  }>;
}

interface ManagedClass {
  id: string;
  class_code: string;
  class_name: string;
  grade_level: number;
  chat_enabled: number;
  quick_reply_only: number;
  leaderboard_visible: number;
}

interface ModerationMessage {
  id: string;
  channel_type: string;
  class_id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  moderation_status: string;
  moderation_reason: string | null;
  created_at: string;
}

interface OnlineStudent {
  studentId: string;
  classId: string;
  nickname: string;
  currentRoom: string | null;
}

/**
 * Phase 19.09 & 19.10 — Teacher Multiplayer Supervision & Chat Moderation Center.
 * Strictly scoped to classes assigned to the authenticated teacher.
 */
export function TeacherSupervisionPage() {
  const token = useSessionStore((s) => s.accessToken);
  const [classes, setClasses] = useState<ManagedClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [messages, setMessages] = useState<ModerationMessage[]>([]);
  const [onlineStudents, setOnlineStudents] = useState<OnlineStudent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [economyOverview, setEconomyOverview] = useState<TeacherEconomyOverview | null>(null);

  const authHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  };

  const loadOverview = async (classId?: string) => {
    setLoading(true);
    try {
      const qs = classId ? `?classId=${encodeURIComponent(classId)}` : '';
      const [res, econRes] = await Promise.all([
        fetch(`/api/social/moderation/teacher/overview${qs}`, {
          headers: authHeaders(),
          credentials: 'include',
        }),
        fetch('/api/economy/teacher/overview', {
          headers: authHeaders(),
          credentials: 'include',
        }),
      ]);
      const data = await res.json();
      if (data.ok) {
        setClasses(data.classes ?? []);
        setMessages(data.messages ?? []);
        setOnlineStudents(data.onlineStudents ?? []);
      } else {
        setNotice(data.message || 'Không thể tải dữ liệu giám sát.');
      }
      const econJson = await econRes.json().catch(() => null);
      if (econRes.ok && econJson?.ok) {
        setEconomyOverview(econJson as TeacherEconomyOverview);
      }
    } catch {
      setNotice('Lỗi kết nối máy chủ giám sát.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview(selectedClassId || undefined);
  }, [selectedClassId]);

  const toggleClassSetting = async (
    cls: ManagedClass,
    field: 'chatEnabled' | 'quickReplyOnly' | 'leaderboardVisible',
    value: boolean,
  ) => {
    const res = await fetch('/api/social/moderation/teacher/class-settings', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ classId: cls.id, [field]: value }),
    });
    if (res.ok) {
      setNotice(`Đã cập nhật cài đặt lớp ${cls.class_code}.`);
      void loadOverview(selectedClassId || undefined);
    }
  };

  const muteStudent = async (studentId: string, nickname: string) => {
    const res = await fetch('/api/social/moderation/teacher/mute', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ studentId, minutes: 30, reason: 'Giáo viên tạm khóa chat 30 phút trong giờ học.' }),
    });
    if (res.ok) {
      setNotice(`Đã tạm khóa trò chuyện 30 phút đối với ${nickname}.`);
    }
  };

  const filteredMessages = messages.filter(
    (m) =>
      !searchQuery.trim() ||
      m.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.sender_name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1f2924]">Giám sát Tương tác & Kiểm duyệt Trò chuyện</h1>
          <p className="text-sm text-[#526059]">
            Theo dõi học sinh trực tuyến trong không gian game (không thu thập GPS), quản lý chat và xử lý cảnh báo thuộc lớp phụ trách.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadUtf8Csv(
                'giam-sat-tuong-tac.csv',
                ['Thời gian', 'Học sinh', 'Kênh', 'Nội dung', 'Trạng thái', 'Lý do'],
                filteredMessages.map((m) => [
                  m.created_at,
                  m.sender_name,
                  m.channel_type,
                  m.content,
                  m.moderation_status,
                  m.moderation_reason ?? '',
                ]),
              )
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#c8d3dc] bg-white px-3 py-2 text-xs font-semibold text-[#1f2924] hover:bg-[#edf2f6]"
          >
            <Download className="h-4 w-4" />
            <span>Xuất CSV (UTF-8)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#c8d3dc] bg-white px-3 py-2 text-xs font-semibold text-[#1f2924] hover:bg-[#edf2f6]"
          >
            <Printer className="h-4 w-4" />
            <span>In báo cáo</span>
          </button>
          <button
            type="button"
            onClick={() => void loadOverview(selectedClassId || undefined)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1E4B3E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#14352B]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-900">
          {notice}
        </div>
      )}

      {/* Class Controls */}
      <section className="rounded-2xl border border-[#d6dde3] bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#1f2924]">
            <Users className="h-4 w-4 text-[#1E4B3E]" />
            <span>Cấu hình tương tác theo lớp phụ trách ({classes.length})</span>
          </h2>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="rounded-lg border border-[#c8d3dc] px-3 py-1.5 text-sm"
          >
            <option value="">Tất cả lớp phụ trách</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.class_name} (Khối {c.grade_level})
              </option>
            ))}
          </select>
        </div>

        {classes.length === 0 ? (
          <p className="text-sm text-[#65736c]">Chưa có lớp học nào được phân công cho tài khoản giáo viên này.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {classes.map((cls) => (
              <div key={cls.id} className="rounded-xl border border-[#e5ebf0] bg-[#f9fbfc] p-4">
                <p className="font-bold text-[#1f2924]">
                  {cls.class_name} · Khối {cls.grade_level}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => void toggleClassSetting(cls, 'chatEnabled', !cls.chat_enabled)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 font-semibold ${
                      cls.chat_enabled ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'
                    }`}
                  >
                    Chat lớp: {cls.chat_enabled ? 'Đang bật' : 'Đang tắt'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleClassSetting(cls, 'quickReplyOnly', !cls.quick_reply_only)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 font-semibold ${
                      cls.quick_reply_only ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    Chỉ câu mẫu: {cls.quick_reply_only ? 'Bật' : 'Tắt'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleClassSetting(cls, 'leaderboardVisible', !cls.leaderboard_visible)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 font-semibold ${
                      cls.leaderboard_visible ? 'bg-blue-100 text-blue-900' : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    BXH lớp: {cls.leaderboard_visible ? 'Hiển thị' : 'Ẩn'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Online Students in Game Zones */}
      <section className="rounded-2xl border border-[#d6dde3] bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-[#1f2924]">
          Học sinh đang trực tuyến trong game ({onlineStudents.length})
        </h2>
        {onlineStudents.length === 0 ? (
          <p className="text-sm text-[#65736c]">Hiện chưa có học sinh nào trực tuyến trong các lớp phụ trách.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {onlineStudents.map((s) => (
              <div
                key={s.studentId}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-950"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>{s.nickname}</span>
                <span className="text-[#526059]">({s.currentRoom || 'Sảnh'})</span>
                <button
                  type="button"
                  onClick={() => void muteStudent(s.studentId, s.nickname)}
                  title="Tạm khóa chat 30 phút"
                  className="ml-1 cursor-pointer rounded bg-white px-1.5 py-0.5 text-red-700 hover:bg-red-50"
                >
                  <VolumeX className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Moderated Chat History */}
      <section className="rounded-2xl border border-[#d6dde3] bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#1f2924]">
            <MessageSquareWarning className="h-4 w-4 text-amber-600" />
            <span>Nhật ký trao đổi học tập ({filteredMessages.length})</span>
          </h2>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo học sinh hoặc nội dung..."
            className="w-64 rounded-lg border border-[#c8d3dc] px-3 py-1.5 text-sm"
          />
        </div>

        {loading ? (
          <p className="text-sm text-[#65736c]">Đang tải lịch sử tương tác...</p>
        ) : filteredMessages.length === 0 ? (
          <p className="text-sm text-[#65736c]">Chưa có tin nhắn nào trong phạm vi lọc hiện tại.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e5ebf0] text-xs uppercase text-[#526059]">
                <tr>
                  <th className="py-2 pr-3">Thời gian</th>
                  <th className="py-2 pr-3">Học sinh</th>
                  <th className="py-2 pr-3">Nội dung</th>
                  <th className="py-2 pr-3">Kiểm duyệt</th>
                  <th className="py-2">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f5]">
                {filteredMessages.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap py-2.5 pr-3 text-xs text-[#65736c]">
                      {new Date(m.created_at).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">{m.sender_name}</td>
                    <td className="py-2.5 pr-3">{m.content}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          m.moderation_status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : m.moderation_status === 'FLAGGED'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {m.moderation_status !== 'APPROVED' && <ShieldAlert className="h-3 w-3" />}
                        {m.moderation_status}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => void muteStudent(m.sender_id, m.sender_name)}
                        className="cursor-pointer rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        Tạm khóa 30p
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Read-Only Teacher Economy & Learning Progress Summary (V12.0 §12) */}
      <section
        data-testid="teacher-economy-readonly-section"
        className="rounded-2xl border border-[#d6dde3] bg-white p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#1f2924]">
            <Coins className="h-4 w-4 text-[#b45309]" />
            <span>Tổng quan tiến độ &amp; Xu Di sản lớp phụ trách (Chỉ xem)</span>
          </h2>
          <span className="rounded-lg bg-[#f1f5f9] px-2.5 py-1 text-[11px] font-bold text-[#475569]">
            Chế độ chỉ đọc · Không chỉnh sửa số dư
          </span>
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
          <p>
            {economyOverview?.policyNotice ??
              'Xu Di sản và vật phẩm trang phục/lưu niệm chỉ phục vụ trải nghiệm động lực học tập — KHÔNG dùng để đánh giá hay chấm điểm học lực của học sinh.'}
          </p>
        </div>

        {!economyOverview || economyOverview.students.length === 0 ? (
          <p className="mt-3 text-sm text-[#65736c]">
            Chưa có học sinh nào tham gia các lớp bạn phụ trách để hiển thị tổng quan Xu Di sản.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e5ebf0] text-xs uppercase text-[#526059]">
                <tr>
                  <th className="py-2 pr-3">Học sinh</th>
                  <th className="py-2 pr-3">Mã lớp</th>
                  <th className="py-2 pr-3 text-right">Điểm Di sản</th>
                  <th className="py-2 pr-3 text-right">Con dấu</th>
                  <th className="py-2 pr-3 text-right">NV phụ</th>
                  <th className="py-2 text-right">Xu Di sản hiện có</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f5]">
                {economyOverview.students.map((st) => (
                  <tr key={st.userId}>
                    <td className="py-2.5 pr-3 font-semibold text-[#1f2924]">{st.displayName}</td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-[#526059]">{st.classCode ?? '—'}</td>
                    <td className="py-2.5 pr-3 text-right font-bold text-[#1d4ed8] tabular-nums">
                      {st.heritagePoints}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-bold text-[#9c2824] tabular-nums">
                      {st.stampCount}/8
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">
                      {st.sideQuestsCompleted}
                    </td>
                    <td className="py-2.5 text-right font-black text-[#b45309] tabular-nums">
                      {st.heritageCoins} xu
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}