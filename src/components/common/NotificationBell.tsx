import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Inbox } from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';

interface NotificationItem {
  id: string;
  category: string;
  title: string;
  message: string;
  linkRoute: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const token = useSessionStore((s) => s.accessToken);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadNotifications = async () => {
    if (!token) return;
    try {
      const resp = await fetch('/api/platform/notifications', {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        ok?: boolean;
        unreadCount?: number;
        items?: NotificationItem[];
      };
      if (data.ok && Array.isArray(data.items)) {
        setItems(data.items);
        setUnreadCount(Number(data.unreadCount ?? 0));
      }
    } catch {
      // ignore transient network errors
    }
  };

  useEffect(() => {
    void loadNotifications();
    const timer = window.setInterval(() => void loadNotifications(), 30000);
    return () => window.clearInterval(timer);
  }, [token]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const markRead = async (id: string) => {
    if (!token) return;
    await fetch(`/api/platform/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, isRead: true } : it)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    if (!token) return;
    await fetch('/api/platform/notifications/read-all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
    setItems((prev) => prev.map((it) => ({ ...it, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) void loadNotifications();
        }}
        aria-label="Thông báo hệ thống"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#dfd5be] bg-white text-[#28483E] hover:bg-[#f6f1e4] cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 z-50 w-80 sm:w-96 rounded-2xl border border-[#dfd5be] bg-white shadow-xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#efe7d6] bg-[#faf6ec] px-4 py-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#28483E]">
              Thông báo ({unreadCount} chưa đọc)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1a4d3a] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#f1eadb]">
            {items.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-[#6a7870]">
                <Inbox className="h-6 w-6 mx-auto mb-2 opacity-50" />
                Chưa có thông báo mới nào.
              </div>
            ) : (
              items.slice(0, 15).map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!item.isRead) void markRead(item.id);
                    setOpen(false);
                  }}
                  className={`px-4 py-3 text-xs transition hover:bg-[#faf7ef] ${
                    item.isRead ? 'bg-white' : 'bg-[#fdf7e7]/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-[#1f2924]">{item.title}</p>
                    {!item.isRead && <span className="mt-1 h-2 w-2 rounded-full bg-emerald-600 shrink-0" />}
                  </div>
                  <p className="mt-1 text-[#4f5e56] leading-relaxed">{item.message}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#7b8981]">
                    <span>{new Date(item.createdAt).toLocaleString('vi-VN')}</span>
                    {item.linkRoute && (
                      <Link to={item.linkRoute} className="font-bold text-[#1a4d3a] hover:underline">
                        Mở chi tiết →
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
