import { useEffect, useState } from 'react';
import {
  Ban,
  Flag,
  MessageCircle,
  Send,
  ShieldAlert,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ChibiSprite2D } from '../../components/character2d/ChibiSprite2D';
import { CharacterGender } from '../../domain/types/enums';
import { useSessionStore } from '../../stores/sessionStore';
import { FriendCenterModal } from './FriendCenterModal';

export interface OnlinePeer {
  playerId: string;
  nickname: string;
  avatarProfile: {
    gender: 'MALE' | 'FEMALE';
    outfitId: string;
    accessoryIds: string[];
  };
  x: number;
  y: number;
  direction: 'FRONT' | 'BACK' | 'LEFT' | 'RIGHT';
  animState: 'IDLE' | 'WALK';
}

interface ActiveBubble {
  senderId: string;
  text: string;
  expiresAt: number;
}

interface FriendItem {
  friendshipId: string;
  peerId: string;
  nickname: string;
  classCode: string | null;
  status: string;
  direction: 'INCOMING' | 'OUTGOING';
  online: boolean;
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
  'Mình tìm thấy một hiện vật rồi!',
  'Bạn có gợi ý cho mật thư này không?',
  'Chúng ta đến trạm tiếp theo nhé!',
  'Mình chưa hiểu nhiệm vụ này.',
  'Cảm ơn bạn đã hỗ trợ!',
];

/**
 * Master Prompt V9.0 §12–§16 — Real Multiplayer Presence, Friend Menu, Moderated Chat & Temporary Overhead Bubbles.
 * - Zero fake NPC players: renders ONLY real authenticated users synced via SSE `/api/social/presence/stream`.
 * - Zero persistent nameplates over heads: only temporary friend chat bubbles (4–6s auto-expire).
 */
export function SocialAndPresenceOverlay({
  roomId,
  playerPos,
}: {
  roomId: string;
  playerPos?: { x: number; y: number };
}) {
  const token = useSessionStore((s) => s.accessToken);
  const myUserId = useSessionStore((s) => s.userId);
  const [peers, setPeers] = useState<OnlinePeer[]>([]);
  const [bubbles, setBubbles] = useState<Record<string, ActiveBubble>>({});
  const [selectedPeer, setSelectedPeer] = useState<OnlinePeer | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [friendCenterOpen, setFriendCenterOpen] = useState(false);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [activeFriendId, setActiveFriendId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const authHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  };

  // Join room & open real SSE presence stream
  useEffect(() => {
    if (!myUserId) return;
    let active = true;

    void fetch('/api/social/presence/join', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ roomId, x: playerPos?.x ?? 50, y: playerPos?.y ?? 74 }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (active && d.ok && Array.isArray(d.players)) {
          setPeers(d.players.filter((p: OnlinePeer) => p.playerId !== myUserId));
        }
      })
      .catch(() => null);

    const es = new EventSource(`/api/social/presence/stream?roomId=${encodeURIComponent(roomId)}`, {
      withCredentials: true,
    });

    es.addEventListener('ROOM_SNAPSHOT', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data);
        if (Array.isArray(data.players)) {
          setPeers(data.players.filter((p: OnlinePeer) => p.playerId !== myUserId));
        }
      } catch {
        // ignore
      }
    });

    es.addEventListener('PLAYER_JOIN', (ev) => {
      try {
        const p = JSON.parse((ev as MessageEvent).data) as OnlinePeer;
        if (p.playerId === myUserId) return;
        setPeers((prev) => [...prev.filter((item) => item.playerId !== p.playerId), p]);
      } catch {
        // ignore
      }
    });

    es.addEventListener('PLAYER_MOVE', (ev) => {
      try {
        const p = JSON.parse((ev as MessageEvent).data) as OnlinePeer;
        if (p.playerId === myUserId) return;
        setPeers((prev) =>
          prev.some((item) => item.playerId === p.playerId)
            ? prev.map((item) => (item.playerId === p.playerId ? p : item))
            : [...prev, p],
        );
      } catch {
        // ignore
      }
    });

    es.addEventListener('PLAYER_LEAVE', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as { playerId: string };
        setPeers((prev) => prev.filter((item) => item.playerId !== data.playerId));
      } catch {
        // ignore
      }
    });

    es.addEventListener('CHAT_BUBBLE', (ev) => {
      try {
        const b = JSON.parse((ev as MessageEvent).data) as {
          senderId: string;
          text: string;
          durationMs: number;
        };
        const expiresAt = Date.now() + (b.durationMs || 5000);
        setBubbles((prev) => ({
          ...prev,
          [b.senderId]: { senderId: b.senderId, text: b.text, expiresAt },
        }));
      } catch {
        // ignore
      }
    });

    es.addEventListener('CHAT_MESSAGE', (ev) => {
      try {
        const msg = JSON.parse((ev as MessageEvent).data) as ChatMessageItem;
        setMessages((prev) => [...prev.slice(-49), msg]);
      } catch {
        // ignore
      }
    });

    return () => {
      active = false;
      es.close();
      void fetch('/api/social/presence/leave', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
      }).catch(() => null);
    };
  }, [roomId, myUserId]);

  // Auto-expire overhead chat bubbles cleanly (4–6s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      setBubbles((prev) => {
        const next: Record<string, ActiveBubble> = {};
        let changed = false;
        for (const [k, v] of Object.entries(prev)) {
          if (v.expiresAt > now) next[k] = v;
          else changed = true;
        }
        return changed ? next : prev;
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  const loadFriends = async () => {
    const res = await fetch('/api/social/friends', { headers: authHeaders(), credentials: 'include' });
    const data = await res.json();
    if (data.ok && Array.isArray(data.friends)) {
      setFriends(data.friends);
      const firstAccepted = data.friends.find((f: FriendItem) => f.status === 'ACCEPTED');
      if (firstAccepted && !activeFriendId) setActiveFriendId(firstAccepted.peerId);
    }
  };

  useEffect(() => {
    if (chatOpen) void loadFriends();
  }, [chatOpen]);

  useEffect(() => {
    if (!chatOpen || !activeFriendId) return;
    void fetch(`/api/social/chat/messages?channelType=FRIEND&targetId=${encodeURIComponent(activeFriendId)}`, {
      headers: authHeaders(),
      credentials: 'include',
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.messages)) setMessages(d.messages);
      })
      .catch(() => null);
  }, [chatOpen, activeFriendId]);

  const sendMessage = async (text: string) => {
    if (!activeFriendId || !text.trim()) return;
    setFeedback(null);
    const res = await fetch('/api/social/chat/send', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ channelType: 'FRIEND', targetId: activeFriendId, content: text.trim(), roomId }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setFeedback(data.message || 'Không thể gửi tin nhắn.');
      return;
    }
    setMessages((prev) => [...prev, data.message]);
    setDraft('');
  };

  return (
    <>
      {/* Real Online Peers in the Same Room (Zero Persistent Nameplates; Temporary Friend Bubbles Only) */}
      {peers.map((peer) => {
        const bubble = bubbles[peer.playerId];
        return (
          <button
            key={peer.playerId}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedPeer(peer);
            }}
            aria-label="Tương tác với bạn học đang cùng khám phá"
            style={{
              left: `${peer.x}%`,
              top: `${peer.y}%`,
              transition: 'left 220ms linear, top 220ms linear',
            }}
            className="absolute z-18 -translate-x-1/2 -translate-y-1/2 flex cursor-pointer flex-col items-center"
          >
            {bubble && (
              <div className="mb-1 max-w-[180px] rounded-2xl border border-[#DFCCA3] bg-[#FFFDF8]/96 px-3 py-1.5 text-xs font-semibold text-[#1E3B33] shadow-md">
                {bubble.text}
              </div>
            )}
            <ChibiSprite2D
              gender={peer.avatarProfile.gender === 'FEMALE' ? CharacterGender.FEMALE : CharacterGender.MALE}
              direction={peer.direction}
              animState={peer.animState}
              outfitId={peer.avatarProfile.outfitId}
              accessoryIds={peer.avatarProfile.accessoryIds}
              sizePx={80}
              showShadow
              label=""
            />
          </button>
        );
      })}

      {/* Peer Interaction Menu (Profile / Friend / Companion / Report / Block) */}
      {selectedPeer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed bottom-20 left-4 z-40 w-72 rounded-2xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-4 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[#EFE3C8] pb-2">
            <span className="font-bold text-[#1E4B3E]">{selectedPeer.nickname}</span>
            <button type="button" onClick={() => setSelectedPeer(null)} className="cursor-pointer p-1">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <button
              type="button"
              onClick={async () => {
                const res = await fetch('/api/social/friends/request', {
                  method: 'POST',
                  headers: authHeaders(),
                  credentials: 'include',
                  body: JSON.stringify({ targetUserId: selectedPeer.playerId }),
                });
                const d = await res.json();
                setFeedback(d.ok ? 'Đã gửi lời mời kết bạn!' : d.message);
                setSelectedPeer(null);
              }}
              className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#28584C] px-3 py-2 font-bold text-[#FFF9EC] hover:bg-[#1E473D]"
            >
              <UserPlus className="h-4 w-4" />
              <span>Gửi lời mời kết bạn</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/social/friends/block', {
                  method: 'POST',
                  headers: authHeaders(),
                  credentials: 'include',
                  body: JSON.stringify({ targetUserId: selectedPeer.playerId }),
                });
                setFeedback('Đã chặn tương tác với tài khoản này.');
                setSelectedPeer(null);
              }}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 font-bold text-red-700 hover:bg-red-100"
            >
              <Ban className="h-4 w-4" />
              <span>Chặn tương tác</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/social/chat/report', {
                  method: 'POST',
                  headers: authHeaders(),
                  credentials: 'include',
                  body: JSON.stringify({
                    reportedUserId: selectedPeer.playerId,
                    reason: 'Học sinh báo cáo hành vi không phù hợp trong phòng khám phá.',
                  }),
                });
                setFeedback('Đã gửi báo cáo tới giáo viên phụ trách.');
                setSelectedPeer(null);
              }}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 font-bold text-amber-800 hover:bg-amber-100"
            >
              <Flag className="h-4 w-4" />
              <span>Báo cáo</span>
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Student Chat & Friends Corner Button */}
      <button
        type="button"
        data-testid="student-social-chat-toggle"
        onClick={() => setChatOpen((v) => !v)}
        className="fixed bottom-4 right-4 z-40 inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#F8CC65] bg-[#1E4B3E] px-4 py-2.5 text-sm font-bold text-[#FFF9EC] shadow-xl hover:bg-[#163A30]"
      >
        <MessageCircle className="h-4 w-4 text-[#F8CC65]" />
        <span>Bạn bè & Trò chuyện ({peers.length})</span>
      </button>

      {chatOpen && (
        <aside
          data-testid="student-social-chat-panel"
          className="fixed bottom-16 right-4 z-40 flex h-[430px] w-[min(360px,calc(100vw-24px))] flex-col overflow-hidden rounded-3xl border-2 border-[#DFCCA3] bg-[#FFFCF5] shadow-2xl"
        >
          <header className="flex items-center justify-between bg-[#1E4B3E] px-4 py-3 text-[#FFF9EC]">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#F8CC65]" />
              <span className="text-sm font-bold">Trò chuyện học tập</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFriendCenterOpen(true)}
                className="cursor-pointer rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25"
              >
                Tìm bạn
              </button>
              <button type="button" onClick={() => setChatOpen(false)} className="cursor-pointer p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="flex items-center gap-1.5 border-b border-[#EFE3C8] bg-[#FFF8E8] px-3 py-1.5 text-[11px] font-medium text-[#4D665E]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#B77014]" />
            <span>Trò chuyện học tập có giám sát của giáo viên. Không chia sẻ SĐT/email/link.</span>
          </div>

          <div className="flex gap-1.5 overflow-x-auto border-b border-[#EFE3C8] px-3 py-2">
            {friends
              .filter((f) => f.status === 'ACCEPTED')
              .map((f) => (
                <button
                  key={f.peerId}
                  type="button"
                  onClick={() => setActiveFriendId(f.peerId)}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold ${
                    activeFriendId === f.peerId
                      ? 'bg-[#28584C] text-[#FFF9EC]'
                      : 'bg-[#F3E9D2] text-[#243A36]'
                  }`}
                >
                  {f.nickname}
                </button>
              ))}
            {friends.filter((f) => f.status === 'ACCEPTED').length === 0 && (
              <span className="text-xs text-[#6B827A]">Chưa có bạn bè. Nhấp vào bạn học cùng phòng để kết bạn!</span>
            )}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto px-3 py-2 text-sm">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl px-3 py-2 ${
                  m.senderId === myUserId
                    ? 'ml-8 bg-[#28584C] text-[#FFF9EC]'
                    : 'mr-8 border border-[#EBD9B5] bg-white text-[#243A36]'
                }`}
              >
                <p className="text-[11px] font-bold opacity-80">{m.senderName}</p>
                <p>{m.content}</p>
              </div>
            ))}
            {feedback && (
              <p className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                {feedback}
              </p>
            )}
          </div>

          {/* Quick Educational Replies */}
          <div className="flex gap-1 overflow-x-auto border-t border-[#EFE3C8] bg-[#FFF8E8] px-2.5 py-1.5">
            {QUICK_REPLIES.map((qr) => (
              <button
                key={qr}
                type="button"
                onClick={() => void sendMessage(qr)}
                className="cursor-pointer whitespace-nowrap rounded-full border border-[#DFCCA3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#28584C] hover:bg-[#EAF6F0]"
              >
                {qr}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(draft);
            }}
            className="flex items-center gap-1.5 border-t border-[#EBD9B5] bg-white p-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Nhập tin nhắn học tập..."
              className="flex-1 rounded-xl border border-[#DFCCA3] px-3 py-1.5 text-sm outline-none focus:border-[#28584C]"
            />
            <button
              type="submit"
              disabled={!activeFriendId || !draft.trim()}
              className="cursor-pointer rounded-xl bg-[#28584C] p-2 text-[#FFF9EC] disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      )}

      <FriendCenterModal
        open={friendCenterOpen}
        onClose={() => {
          setFriendCenterOpen(false);
          void loadFriends();
        }}
      />
    </>
  );
}