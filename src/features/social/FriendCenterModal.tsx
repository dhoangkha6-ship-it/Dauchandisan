import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Flag,
  MessageCircle,
  Search,
  Send,
  ShieldAlert,
  Swords,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';

export interface FriendRecord {
  friendshipId: string;
  peerId: string;
  nickname: string;
  classCode: string | null;
  explorerCode: string | null;
  status: string;
  direction: 'INCOMING' | 'OUTGOING';
  online: boolean;
  currentRoom: string | null;
  updatedAt: string;
}

interface SearchStudentItem {
  playerId: string;
  nickname: string;
  classCode: string | null;
  explorerCode: string | null;
  online: boolean;
  friendshipId: string | null;
  friendshipStatus: string;
  friendshipDirection: 'INCOMING' | 'OUTGOING' | null;
}

interface ChatMessageItem {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
}

const QUICK_REPLIES = [
  'Bạn có muốn khám phá cùng mình không?',
  'Cùng thi Đấu trường Di sản 1v1 nhé!',
  'Bạn có gợi ý cho mật thư này không?',
  'Chúng ta đến trạm tiếp theo nhé!',
  'Cảm ơn bạn đã hỗ trợ!',
];

interface FriendCenterModalProps {
  open: boolean;
  onClose: () => void;
  onChallengeFriend?: (friend: FriendRecord) => void;
}

/**
 * V16.0 Complete Student Friend Center Modal.
 * Supports real search by Explorer ID / name / class, friend requests (accept/decline/cancel),
 * live online status, 1v1 Heritage Arena invitations, moderated educational chat, block & report.
 */
export function FriendCenterModal({
  open,
  onClose,
  onChallengeFriend,
}: FriendCenterModalProps) {
  const token = useSessionStore((s) => s.accessToken);
  const myUserId = useSessionStore((s) => s.userId);

  const [tab, setTab] = useState<'FRIENDS' | 'REQUESTS' | 'SEARCH'>('FRIENDS');
  const [friends, setFriends] = useState<FriendRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchStudentItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Inline moderated friend chat state
  const [chatPeer, setChatPeer] = useState<FriendRecord | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draft, setDraft] = useState('');

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }, [token]);

  const loadFriends = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/social/friends', {
        headers: authHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.friends)) {
        setFriends(data.friends);
      }
    } catch {
      // ignore
    }
  }, [authHeaders, token]);

  const runSearch = useCallback(
    async (query: string) => {
      if (!token) return;
      setSearching(true);
      try {
        const res = await fetch(`/api/social/friends/search?q=${encodeURIComponent(query.trim())}`, {
          headers: authHeaders(),
          credentials: 'include',
        });
        const data = await res.json();
        if (data.ok && Array.isArray(data.students)) {
          setSearchResults(data.students);
        }
      } catch {
        // ignore
      } finally {
        setSearching(false);
      }
    },
    [authHeaders, token],
  );

  useEffect(() => {
    if (!open) return;
    setNotice(null);
    void loadFriends();
    if (tab === 'SEARCH') {
      void runSearch(searchQuery);
    }
  }, [open, tab, loadFriends, runSearch, searchQuery]);

  useEffect(() => {
    if (!open || !chatPeer) return;
    void fetch(`/api/social/chat/messages?channelType=FRIEND&targetId=${encodeURIComponent(chatPeer.peerId)}`, {
      headers: authHeaders(),
      credentials: 'include',
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.messages)) setMessages(d.messages);
      })
      .catch(() => null);
  }, [open, chatPeer, authHeaders]);

  if (!open) return null;

  const acceptedFriends = friends.filter((f) => f.status === 'ACCEPTED');
  const incomingRequests = friends.filter((f) => f.status === 'PENDING' && f.direction === 'INCOMING');
  const outgoingRequests = friends.filter((f) => f.status === 'PENDING' && f.direction === 'OUTGOING');
  const pendingCount = incomingRequests.length + outgoingRequests.length;

  const sendFriendRequest = async (targetUserId: string) => {
    setBusyId(targetUserId);
    setNotice(null);
    try {
      const res = await fetch('/api/social/friends/request', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ targetUserId }),
      });
      const data = await res.json();
      setNotice({
        ok: Boolean(res.ok && data.ok),
        text: res.ok && data.ok ? 'Đã gửi lời mời kết bạn thành công!' : data.message || 'Không thể gửi lời mời.',
      });
      await loadFriends();
      await runSearch(searchQuery);
    } finally {
      setBusyId(null);
    }
  };

  const respondRequest = async (friendshipId: string, action: 'ACCEPTED' | 'DECLINED') => {
    setBusyId(friendshipId);
    setNotice(null);
    try {
      const res = await fetch('/api/social/friends/respond', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ friendshipId, action }),
      });
      const data = await res.json();
      setNotice({
        ok: Boolean(res.ok && data.ok),
        text:
          res.ok && data.ok
            ? action === 'ACCEPTED'
              ? 'Đã chấp nhận kết bạn!'
              : 'Đã từ chối lời mời kết bạn.'
            : data.message || 'Không thể phản hồi lời mời.',
      });
      await loadFriends();
    } finally {
      setBusyId(null);
    }
  };

  const cancelOutgoing = async (friendshipId: string) => {
    setBusyId(friendshipId);
    setNotice(null);
    try {
      const res = await fetch('/api/social/friends/cancel', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ friendshipId }),
      });
      const data = await res.json();
      setNotice({
        ok: Boolean(res.ok && data.ok),
        text: res.ok && data.ok ? 'Đã hủy lời mời kết bạn.' : data.message || 'Không thể hủy lời mời.',
      });
      await loadFriends();
      await runSearch(searchQuery);
    } finally {
      setBusyId(null);
    }
  };

  const removeFriend = async (peerId: string) => {
    setBusyId(peerId);
    try {
      await fetch('/api/social/friends/remove', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ peerId }),
      });
      if (chatPeer?.peerId === peerId) setChatPeer(null);
      setNotice({ ok: true, text: 'Đã hủy kết bạn.' });
      await loadFriends();
    } finally {
      setBusyId(null);
    }
  };

  const blockUser = async (targetUserId: string) => {
    setBusyId(targetUserId);
    try {
      await fetch('/api/social/friends/block', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ targetUserId }),
      });
      if (chatPeer?.peerId === targetUserId) setChatPeer(null);
      setNotice({ ok: true, text: 'Đã chặn tương tác với tài khoản này.' });
      await loadFriends();
    } finally {
      setBusyId(null);
    }
  };

  const reportUser = async (reportedUserId: string) => {
    setBusyId(reportedUserId);
    try {
      await fetch('/api/social/chat/report', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          reportedUserId,
          reason: 'Học sinh gửi báo cáo an toàn từ Trung tâm Bạn bè.',
        }),
      });
      setNotice({ ok: true, text: 'Đã gửi báo cáo an toàn tới giáo viên phụ trách.' });
    } finally {
      setBusyId(null);
    }
  };

  const sendChatMessage = async (text: string) => {
    if (!chatPeer || !text.trim()) return;
    setNotice(null);
    const res = await fetch('/api/social/chat/send', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        channelType: 'FRIEND',
        targetId: chatPeer.peerId,
        content: text.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setNotice({ ok: false, text: data.message || 'Không thể gửi tin nhắn.' });
      return;
    }
    setMessages((prev) => [...prev, data.message]);
    setDraft('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trung tâm Bạn bè"
      data-testid="friend-center-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182B25]/55 p-3 sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] text-[#243A36] shadow-2xl">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[#EBD9B5] bg-[#1E4B3E] px-5 py-4 text-[#FFF9EC]">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-[#F8CC65]" />
            <div>
              <h2 className="font-display text-lg font-bold sm:text-xl">Trung tâm Bạn bè</h2>
              <p className="text-xs text-[#D5E9E0]">
                Kết nối học tập an toàn, mời thi đấu 1v1 và trò chuyện có kiểm duyệt
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="friend-center-close-btn"
            onClick={onClose}
            aria-label="Đóng Trung tâm Bạn bè"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Sub-navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE3C8] bg-[#FFF8E8] px-5 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="friend-tab-friends"
              onClick={() => setTab('FRIENDS')}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-sm font-bold ${
                tab === 'FRIENDS'
                  ? 'bg-[#1E4B3E] text-[#FFF9EC]'
                  : 'border border-[#DFCCA3] bg-white text-[#28584C] hover:bg-[#F5EBD4]'
              }`}
            >
              Bạn bè ({acceptedFriends.length})
            </button>
            <button
              type="button"
              data-testid="friend-tab-requests"
              onClick={() => setTab('REQUESTS')}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-sm font-bold ${
                tab === 'REQUESTS'
                  ? 'bg-[#1E4B3E] text-[#FFF9EC]'
                  : 'border border-[#DFCCA3] bg-white text-[#28584C] hover:bg-[#F5EBD4]'
              }`}
            >
              Lời mời ({pendingCount})
            </button>
            <button
              type="button"
              data-testid="friend-tab-search"
              onClick={() => setTab('SEARCH')}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-sm font-bold ${
                tab === 'SEARCH'
                  ? 'bg-[#1E4B3E] text-[#FFF9EC]'
                  : 'border border-[#DFCCA3] bg-white text-[#28584C] hover:bg-[#F5EBD4]'
              }`}
            >
              Tìm bạn theo Mã / Tên
            </button>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#536D65]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#B77014]" />
            Môi trường học đường được giáo viên giám sát
          </span>
        </div>

        {notice && (
          <div
            className={`mx-5 mt-3 rounded-xl border px-3.5 py-2 text-xs font-bold ${
              notice.ok
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'FRIENDS' && (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="space-y-2.5 lg:col-span-7">
                {acceptedFriends.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DFCCA3] bg-white p-6 text-center">
                    <p className="font-bold text-[#1E4B3E]">Chưa có bạn bè nào trong danh sách</p>
                    <p className="mt-1 text-xs text-[#58726B]">
                      Chuyển sang mục &ldquo;Tìm bạn theo Mã / Tên&rdquo; để kết bạn cùng lớp và thách đấu 1v1!
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab('SEARCH')}
                      className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1E4B3E] px-4 py-2 text-xs font-bold text-[#FFF9EC]"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>Tìm bạn ngay</span>
                    </button>
                  </div>
                ) : (
                  acceptedFriends.map((f) => (
                    <div
                      key={f.friendshipId}
                      data-testid={`friend-row-${f.peerId}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EBD9B5] bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`h-3 w-3 rounded-full ${
                            f.online ? 'bg-emerald-500 ring-4 ring-emerald-100' : 'bg-slate-300'
                          }`}
                          title={f.online ? 'Đang trực tuyến' : 'Ngoại tuyến'}
                        />
                        <div>
                          <p className="font-bold text-[#1E3B33]">{f.nickname}</p>
                          <p className="text-xs text-[#58726B]">
                            {f.classCode || 'FPT School Huế'}
                            {f.explorerCode ? ` · Mã: ${f.explorerCode}` : ''}
                            {' · '}
                            {f.online ? 'Đang trực tuyến' : 'Ngoại tuyến'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {onChallengeFriend && (
                          <button
                            type="button"
                            data-testid={`challenge-friend-${f.peerId}`}
                            onClick={() => onChallengeFriend(f)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#C27812] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#A6630C]"
                          >
                            <Swords className="h-3.5 w-3.5" />
                            <span>Thách đấu 1v1</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setChatPeer(f)}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                            chatPeer?.peerId === f.peerId
                              ? 'bg-[#1E4B3E] text-white'
                              : 'border border-[#DFCCA3] bg-[#FFF8E8] text-[#1E4B3E]'
                          }`}
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Nhắn tin</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === f.peerId}
                          onClick={() => void removeFriend(f.peerId)}
                          title="Hủy kết bạn"
                          className="cursor-pointer rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === f.peerId}
                          onClick={() => void blockUser(f.peerId)}
                          title="Chặn tương tác"
                          className="cursor-pointer rounded-xl border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === f.peerId}
                          onClick={() => void reportUser(f.peerId)}
                          title="Báo cáo giáo viên"
                          className="cursor-pointer rounded-xl border border-amber-200 p-1.5 text-amber-800 hover:bg-amber-50"
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Inline Moderated Friend Chat Panel */}
              <div className="flex h-[360px] flex-col overflow-hidden rounded-2xl border border-[#EBD9B5] bg-white lg:col-span-5">
                <div className="border-b border-[#EFE3C8] bg-[#FFF8E8] px-3.5 py-2.5 text-xs font-bold text-[#1E4B3E]">
                  {chatPeer ? `Trò chuyện cùng ${chatPeer.nickname}` : 'Chọn một người bạn để nhắn tin'}
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto p-3 text-xs">
                  {!chatPeer ? (
                    <p className="text-[#6B827A]">
                      Nhấn nút &ldquo;Nhắn tin&rdquo; ở danh sách bạn bè để trao đổi học tập và hẹn giờ thi đấu.
                    </p>
                  ) : messages.length === 0 ? (
                    <p className="text-[#6B827A]">Chưa có tin nhắn. Hãy chọn câu chào nhanh bên dưới!</p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-2xl px-3 py-2 ${
                          m.senderId === myUserId
                            ? 'ml-6 bg-[#1E4B3E] text-[#FFF9EC]'
                            : 'mr-6 border border-[#EBD9B5] bg-[#FFFDF8] text-[#243A36]'
                        }`}
                      >
                        <p className="text-[10px] font-bold opacity-75">{m.senderName}</p>
                        <p>{m.content}</p>
                      </div>
                    ))
                  )}
                </div>
                {chatPeer && (
                  <>
                    <div className="flex gap-1 overflow-x-auto border-t border-[#EFE3C8] bg-[#FFF8E8] px-2 py-1.5">
                      {QUICK_REPLIES.map((qr) => (
                        <button
                          key={qr}
                          type="button"
                          onClick={() => void sendChatMessage(qr)}
                          className="cursor-pointer whitespace-nowrap rounded-full border border-[#DFCCA3] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1E4B3E] hover:bg-[#EAF6F0]"
                        >
                          {qr}
                        </button>
                      ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void sendChatMessage(draft);
                      }}
                      className="flex items-center gap-1.5 border-t border-[#EBD9B5] p-2"
                    >
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Nhập lời nhắn học tập..."
                        className="flex-1 rounded-xl border border-[#DFCCA3] px-3 py-1.5 text-xs outline-none focus:border-[#1E4B3E]"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim()}
                        className="cursor-pointer rounded-xl bg-[#1E4B3E] p-2 text-white disabled:opacity-40"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          )}

          {tab === 'REQUESTS' && (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2.5">
                <h3 className="text-sm font-black text-[#1E4B3E]">
                  Lời mời đến ({incomingRequests.length})
                </h3>
                {incomingRequests.length === 0 ? (
                  <p className="rounded-2xl border border-[#EBD9B5] bg-white p-4 text-xs text-[#58726B]">
                    Không có lời mời kết bạn nào đang chờ.
                  </p>
                ) : (
                  incomingRequests.map((req) => (
                    <div
                      key={req.friendshipId}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-[#EBD9B5] bg-white p-3.5"
                    >
                      <div>
                        <p className="font-bold text-[#1E3B33]">{req.nickname}</p>
                        <p className="text-xs text-[#58726B]">
                          {req.classCode || 'FPT School Huế'}
                          {req.explorerCode ? ` · ${req.explorerCode}` : ''}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === req.friendshipId}
                          onClick={() => void respondRequest(req.friendshipId, 'ACCEPTED')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Chấp nhận</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === req.friendshipId}
                          onClick={() => void respondRequest(req.friendshipId, 'DECLINED')}
                          className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                        >
                          Từ chối
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-black text-[#1E4B3E]">
                  Lời mời đã gửi ({outgoingRequests.length})
                </h3>
                {outgoingRequests.length === 0 ? (
                  <p className="rounded-2xl border border-[#EBD9B5] bg-white p-4 text-xs text-[#58726B]">
                    Chưa có lời mời kết bạn nào đang chờ đối phương xác nhận.
                  </p>
                ) : (
                  outgoingRequests.map((req) => (
                    <div
                      key={req.friendshipId}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-[#EBD9B5] bg-white p-3.5"
                    >
                      <div>
                        <p className="font-bold text-[#1E3B33]">{req.nickname}</p>
                        <p className="text-xs text-[#58726B]">Đang chờ xác nhận</p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === req.friendshipId}
                        onClick={() => void cancelOutgoing(req.friendshipId)}
                        className="cursor-pointer rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900"
                      >
                        Hủy lời mời
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'SEARCH' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runSearch(searchQuery);
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B827A]" />
                  <input
                    type="text"
                    data-testid="friend-search-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Nhập Mã nhà thám hiểm (Explorer ID), tên hiển thị hoặc lớp (vd: 6A1)..."
                    className="w-full rounded-2xl border-2 border-[#DFCCA3] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#1E4B3E]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="cursor-pointer rounded-2xl bg-[#1E4B3E] px-5 py-2.5 text-sm font-bold text-[#FFF9EC]"
                >
                  {searching ? 'Đang tìm...' : 'Tìm kiếm'}
                </button>
              </form>

              <div className="space-y-2">
                {searchResults.length === 0 ? (
                  <p className="rounded-2xl border border-[#EBD9B5] bg-white p-5 text-center text-xs text-[#58726B]">
                    Không tìm thấy học sinh phù hợp. Hãy thử từ khóa khác.
                  </p>
                ) : (
                  searchResults.map((s) => (
                    <div
                      key={s.playerId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EBD9B5] bg-white px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            s.online ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        />
                        <div>
                          <p className="font-bold text-[#1E3B33]">{s.nickname}</p>
                          <p className="text-xs text-[#58726B]">
                            {s.classCode || 'FPT School Huế'}
                            {s.explorerCode ? ` · Mã: ${s.explorerCode}` : ''}
                          </p>
                        </div>
                      </div>

                      {s.friendshipStatus === 'ACCEPTED' ? (
                        <span className="rounded-xl bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                          Đã là bạn bè
                        </span>
                      ) : s.friendshipStatus === 'PENDING' ? (
                        <span className="rounded-xl bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                          {s.friendshipDirection === 'OUTGOING' ? 'Đã gửi lời mời' : 'Đang chờ bạn xác nhận'}
                        </span>
                      ) : s.friendshipStatus === 'BLOCKED' ? (
                        <span className="rounded-xl bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
                          Đã chặn
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === s.playerId}
                          onClick={() => void sendFriendRequest(s.playerId)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1E4B3E] px-3.5 py-1.5 text-xs font-bold text-[#FFF9EC] hover:bg-[#15392F]"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>Kết bạn</span>
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
