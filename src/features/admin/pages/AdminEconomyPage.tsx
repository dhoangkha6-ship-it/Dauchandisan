import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  Bus,
  Coins,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  ShoppingBag,
  Sliders,
  Sparkles,
  UserCog,
} from 'lucide-react';
import { useSessionStore } from '../../../stores/sessionStore';

interface AdminEconomyKpis {
  walletCount: number;
  totalIssuedCoins: number;
  totalSpentCoins: number;
  circulatingCoins: number;
  totalHeritagePoints: number;
  totalTransactions: number;
  anomalyCount: number;
}

interface RewardRow {
  eventType: string;
  points: number;
  coins: number;
  label: string;
  dailyCap: number | null;
  updatedAt: string;
}

interface FareRow {
  modeKey: string;
  label: string;
  coinCost: number;
  routeScope: 'ROAD_SHORT' | 'ROAD' | 'WATERWAY';
  enabled: boolean;
}

interface ShopItemRow {
  itemId: string;
  name: string;
  category: 'OUTFIT' | 'ACCESSORY' | 'SOUVENIR' | 'VEHICLE';
  priceCoins: number;
  description: string;
  culturalNote?: string;
  enabled: boolean;
}

interface SideQuestRow {
  questId: string;
  title: string;
  locationLabel: string;
  category: string;
  rewardPoints: number;
  rewardCoins: number;
  enabled: boolean;
}

interface StudentWalletRow {
  userId: string;
  displayName: string;
  loginIdentifier: string;
  classCode: string | null;
  heritagePoints: number;
  heritageCoins: number;
  totalCoinsEarned: number;
  totalCoinsSpent: number;
  stampCount: number;
  ownedItemsCount: number;
}

interface AnomalyRow {
  id: string;
  severity: 'WARNING' | 'CRITICAL';
  type: string;
  userId: string;
  displayName: string;
  detail: string;
  detectedAt: string;
}

interface TransactionRow {
  txId: string;
  userId: string;
  displayName: string;
  loginIdentifier: string;
  txType: string;
  pointsDelta: number;
  coinsDelta: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

interface AdminEconomyOverview {
  kpis: AdminEconomyKpis;
  rewardConfig: RewardRow[];
  transportFares: FareRow[];
  shopCatalog: ShopItemRow[];
  sideQuests: SideQuestRow[];
  anomalies: AnomalyRow[];
  studentWallets: StudentWalletRow[];
  recentTransactions: TransactionRow[];
}

type EconomyTab = 'REWARDS' | 'FARES' | 'SHOP' | 'SIDE_QUESTS' | 'ADJUST' | 'AUDIT';

export function AdminEconomyPage() {
  const token = useSessionStore((s) => s.accessToken);
  const [tab, setTab] = useState<EconomyTab>('REWARDS');
  const [data, setData] = useState<AdminEconomyOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  // Editable drafts
  const [rewardDrafts, setRewardDrafts] = useState<Record<string, { points: number; coins: number; dailyCap: string }>>({});
  const [fareDrafts, setFareDrafts] = useState<Record<string, { coinCost: number; enabled: boolean }>>({});
  const [shopDrafts, setShopDrafts] = useState<Record<string, { name: string; priceCoins: number; enabled: boolean }>>({});

  // New shop item form
  const [newItemId, setNewItemId] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<'OUTFIT' | 'ACCESSORY' | 'SOUVENIR' | 'VEHICLE'>('SOUVENIR');
  const [newItemPrice, setNewItemPrice] = useState('45');
  const [newItemDesc, setNewItemDesc] = useState('');

  // Balance adjustment form
  const [adjustUserId, setAdjustUserId] = useState('');
  const [adjustDelta, setAdjustDelta] = useState('50');
  const [adjustReason, setAdjustReason] = useState('');

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }, [token]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/economy/admin/overview', {
        headers: authHeaders(),
        credentials: 'include',
      });
      const json = (await res.json().catch(() => null)) as (AdminEconomyOverview & { ok?: boolean; message?: string }) | null;
      if (!res.ok || !json?.ok) {
        setFeedback({ tone: 'error', text: json?.message || 'Không thể tải dữ liệu Kinh tế Di sản.' });
        return;
      }
      setData(json);

      const nextRewards: Record<string, { points: number; coins: number; dailyCap: string }> = {};
      for (const r of json.rewardConfig) {
        nextRewards[r.eventType] = {
          points: r.points,
          coins: r.coins,
          dailyCap: r.dailyCap === null ? '' : String(r.dailyCap),
        };
      }
      setRewardDrafts(nextRewards);

      const nextFares: Record<string, { coinCost: number; enabled: boolean }> = {};
      for (const f of json.transportFares) {
        nextFares[f.modeKey] = { coinCost: f.coinCost, enabled: f.enabled };
      }
      setFareDrafts(nextFares);

      const nextShop: Record<string, { name: string; priceCoins: number; enabled: boolean }> = {};
      for (const s of json.shopCatalog) {
        nextShop[s.itemId] = { name: s.name, priceCoins: s.priceCoins, enabled: s.enabled };
      }
      setShopDrafts(nextShop);

      if (!adjustUserId && json.studentWallets.length > 0) {
        setAdjustUserId(json.studentWallets[0].userId);
      }
    } catch {
      setFeedback({ tone: 'error', text: 'Lỗi kết nối máy chủ quản trị kinh tế.' });
    } finally {
      setLoading(false);
    }
  }, [adjustUserId, authHeaders]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleSaveReward = async (eventType: string) => {
    const draft = rewardDrafts[eventType];
    if (!draft) return;
    setSavingKey(`reward_${eventType}`);
    setFeedback(null);
    try {
      const res = await fetch('/api/economy/admin/rewards', {
        method: 'PUT',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          eventType,
          points: Number(draft.points),
          coins: Number(draft.coins),
          dailyCap: draft.dailyCap.trim() === '' ? null : Number(draft.dailyCap),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setFeedback({ tone: 'error', text: json.message || 'Không thể lưu mức thưởng.' });
        return;
      }
      setFeedback({ tone: 'success', text: `Đã cập nhật cấu hình thưởng ${eventType}.` });
      void loadOverview();
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveFare = async (modeKey: string) => {
    const draft = fareDrafts[modeKey];
    if (!draft) return;
    setSavingKey(`fare_${modeKey}`);
    setFeedback(null);
    try {
      const res = await fetch('/api/economy/admin/fares', {
        method: 'PUT',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          modeKey,
          coinCost: Number(draft.coinCost),
          enabled: draft.enabled,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setFeedback({ tone: 'error', text: json.message || 'Không thể cập nhật giá vé.' });
        return;
      }
      setFeedback({ tone: 'success', text: `Đã cập nhật giá vé phương tiện ${modeKey}.` });
      void loadOverview();
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveShopItem = async (itemId: string) => {
    const draft = shopDrafts[itemId];
    if (!draft) return;
    setSavingKey(`shop_${itemId}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/economy/admin/shop/${encodeURIComponent(itemId)}`, {
        method: 'PUT',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          name: draft.name,
          priceCoins: Number(draft.priceCoins),
          enabled: draft.enabled,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setFeedback({ tone: 'error', text: json.message || 'Không thể cập nhật vật phẩm.' });
        return;
      }
      setFeedback({ tone: 'success', text: `Đã lưu thay đổi cho vật phẩm ${draft.name}.` });
      void loadOverview();
    } finally {
      setSavingKey(null);
    }
  };

  const handleCreateShopItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKey('create_shop');
    setFeedback(null);
    try {
      const res = await fetch('/api/economy/admin/shop', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          itemId: newItemId,
          name: newItemName,
          category: newItemCategory,
          priceCoins: Number(newItemPrice),
          description: newItemDesc,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setFeedback({ tone: 'error', text: json.message || 'Không thể thêm vật phẩm mới.' });
        return;
      }
      setFeedback({ tone: 'success', text: `Đã thêm vật phẩm "${newItemName}" vào Cửa hàng Di sản.` });
      setNewItemId('');
      setNewItemName('');
      setNewItemPrice('45');
      setNewItemDesc('');
      void loadOverview();
    } finally {
      setSavingKey(null);
    }
  };

  const handleToggleSideQuest = async (questId: string, nextEnabled: boolean) => {
    setSavingKey(`sq_${questId}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/economy/admin/side-quests/${encodeURIComponent(questId)}`, {
        method: 'PUT',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setFeedback({ tone: 'error', text: json.message || 'Không thể cập nhật nhiệm vụ phụ.' });
        return;
      }
      setFeedback({
        tone: 'success',
        text: `${nextEnabled ? 'Đã bật' : 'Đã tạm tắt'} nhiệm vụ phụ ${questId}.`,
      });
      void loadOverview();
    } finally {
      setSavingKey(null);
    }
  };

  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustUserId) return;
    setSavingKey('adjust_balance');
    setFeedback(null);
    try {
      const res = await fetch('/api/economy/admin/adjust-balance', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          targetUserId: adjustUserId,
          coinsDelta: Number(adjustDelta),
          reason: adjustReason,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setFeedback({ tone: 'error', text: json.message || 'Không thể điều chỉnh số dư.' });
        return;
      }
      setFeedback({
        tone: 'success',
        text: 'Đã điều chỉnh Xu Di sản và ghi nhật ký kiểm toán bất biến.',
      });
      setAdjustReason('');
      void loadOverview();
    } finally {
      setSavingKey(null);
    }
  };

  const kpis = data?.kpis;

  return (
    <div data-testid="admin-economy-page" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-[#1a4d3a]">
            Quản trị Kinh tế Di sản (V12.0)
          </h2>
          <p className="mt-0.5 text-sm text-[#526059]">
            Cấu hình mức thưởng, giá vé phương tiện, danh mục cửa hàng, nhiệm vụ phụ và giám sát giao dịch Xu Di sản toàn hệ thống.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-[#d6ccb4] bg-white px-3.5 py-2 text-xs font-bold text-[#1a4d3a] hover:bg-[#f6f1e6]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${
            feedback.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4">
          <p className="text-xs font-semibold text-[#5b6961]">Tổng Xu đã phát hành</p>
          <p className="mt-1 font-display text-2xl font-black text-[#b45309] tabular-nums">
            {(kpis?.totalIssuedCoins ?? 0).toLocaleString('vi-VN')}
          </p>
          <p className="mt-1 text-[11px] text-[#76857d] tabular-nums">
            {kpis?.walletCount ?? 0} ví học sinh
          </p>
        </div>
        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4">
          <p className="text-xs font-semibold text-[#5b6961]">Tổng Xu đã chi tiêu</p>
          <p className="mt-1 font-display text-2xl font-black text-[#9c2824] tabular-nums">
            {(kpis?.totalSpentCoins ?? 0).toLocaleString('vi-VN')}
          </p>
          <p className="mt-1 text-[11px] text-[#76857d] tabular-nums">
            {kpis?.totalTransactions ?? 0} giao dịch
          </p>
        </div>
        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4">
          <p className="text-xs font-semibold text-[#5b6961]">Xu đang lưu hành</p>
          <p className="mt-1 font-display text-2xl font-black text-[#1a4d3a] tabular-nums">
            {(kpis?.circulatingCoins ?? 0).toLocaleString('vi-VN')}
          </p>
          <p className="mt-1 text-[11px] text-[#76857d]">Tiền tệ ảo giáo dục</p>
        </div>
        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4">
          <p className="text-xs font-semibold text-[#5b6961]">Tổng Điểm Di sản</p>
          <p className="mt-1 font-display text-2xl font-black text-[#1d4ed8] tabular-nums">
            {(kpis?.totalHeritagePoints ?? 0).toLocaleString('vi-VN')}
          </p>
          <p className="mt-1 text-[11px] text-[#76857d]">Thành tích học tập (không bị trừ)</p>
        </div>
        <div className="rounded-2xl border border-[#e3dac7] bg-white p-4">
          <p className="text-xs font-semibold text-[#5b6961]">Cảnh báo bất thường</p>
          <p
            className={`mt-1 font-display text-2xl font-black tabular-nums ${
              (kpis?.anomalyCount ?? 0) > 0 ? 'text-[#b91c1c]' : 'text-[#15803d]'
            }`}
          >
            {kpis?.anomalyCount ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-[#76857d]">Kiểm soát chống gian lận</p>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#e3dac7] pb-3">
        {(
          [
            ['REWARDS', 'Cấu hình mức thưởng', Sliders],
            ['FARES', 'Giá vé phương tiện', Bus],
            ['SHOP', 'Cửa hàng Di sản', ShoppingBag],
            ['SIDE_QUESTS', 'Nhiệm vụ phụ', BookOpenCheck],
            ['ADJUST', 'Điều chỉnh số dư', UserCog],
            ['AUDIT', 'Giao dịch & Bất thường', ShieldAlert],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            data-testid={`admin-econ-tab-${id.toLowerCase()}`}
            onClick={() => setTab(id)}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              tab === id
                ? 'bg-[#1a4d3a] text-white'
                : 'border border-[#e3dac7] bg-white text-[#3c4b43] hover:bg-[#f6f1e6]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: REWARD CONFIG */}
      {tab === 'REWARDS' && (
        <section className="rounded-2xl border border-[#e3dac7] bg-white p-5">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1a4d3a]">
            <Sparkles className="h-4 w-4 text-[#d97706]" />
            <span>Bảng cấu hình thưởng Điểm Di sản &amp; Xu Di sản</span>
          </h3>
          <p className="mt-1 text-xs text-[#5b6961]">
            Mọi giá trị thưởng được nạp trực tiếp từ cơ sở dữ liệu. Thay đổi có hiệu lực ngay cho các lượt hoàn thành mới.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e8e0cf] text-xs uppercase text-[#66756d]">
                <tr>
                  <th className="py-2 pr-3">Sự kiện</th>
                  <th className="py-2 pr-3">Điểm Di sản</th>
                  <th className="py-2 pr-3">Xu Di sản</th>
                  <th className="py-2 pr-3">Giới hạn/ngày</th>
                  <th className="py-2 text-right">Lưu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2ece0]">
                {(data?.rewardConfig ?? []).map((r) => {
                  const d = rewardDrafts[r.eventType] ?? {
                    points: r.points,
                    coins: r.coins,
                    dailyCap: r.dailyCap === null ? '' : String(r.dailyCap),
                  };
                  return (
                    <tr key={r.eventType}>
                      <td className="py-2.5 pr-3">
                        <p className="font-bold text-[#1f2924]">{r.label}</p>
                        <p className="font-mono text-[11px] text-[#74837b]">{r.eventType}</p>
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={0}
                          max={5000}
                          value={d.points}
                          onChange={(e) =>
                            setRewardDrafts((prev) => ({
                              ...prev,
                              [r.eventType]: { ...d, points: Number(e.target.value) },
                            }))
                          }
                          className="w-24 rounded-lg border border-[#d6ccb4] px-2.5 py-1.5 text-sm font-bold tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={0}
                          max={5000}
                          value={d.coins}
                          onChange={(e) =>
                            setRewardDrafts((prev) => ({
                              ...prev,
                              [r.eventType]: { ...d, coins: Number(e.target.value) },
                            }))
                          }
                          className="w-24 rounded-lg border border-[#d6ccb4] px-2.5 py-1.5 text-sm font-bold tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={0}
                          max={50}
                          placeholder="Không giới hạn"
                          value={d.dailyCap}
                          onChange={(e) =>
                            setRewardDrafts((prev) => ({
                              ...prev,
                              [r.eventType]: { ...d, dailyCap: e.target.value },
                            }))
                          }
                          className="w-32 rounded-lg border border-[#d6ccb4] px-2.5 py-1.5 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          disabled={savingKey === `reward_${r.eventType}`}
                          onClick={() => void handleSaveReward(r.eventType)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1a4d3a] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#133b2c] disabled:opacity-50"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>Lưu</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: TRANSPORT FARES */}
      {tab === 'FARES' && (
        <section className="rounded-2xl border border-[#e3dac7] bg-white p-5">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1a4d3a]">
            <Bus className="h-4 w-4 text-[#d97706]" />
            <span>Cấu hình giá vé phương tiện (Xu Di sản)</span>
          </h3>
          <p className="mt-1 text-xs text-[#5b6961]">
            Đi bộ và Xe đưa đón FPT School luôn miễn phí (0 xu) để đảm bảo mọi học sinh không bao giờ bị gián đoạn học tập.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e8e0cf] text-xs uppercase text-[#66756d]">
                <tr>
                  <th className="py-2 pr-3">Phương tiện</th>
                  <th className="py-2 pr-3">Tuyến áp dụng</th>
                  <th className="py-2 pr-3">Giá vé (xu)</th>
                  <th className="py-2 pr-3">Trạng thái</th>
                  <th className="py-2 text-right">Lưu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2ece0]">
                {(data?.transportFares ?? []).map((f) => {
                  const lockedFree = f.modeKey === 'WALK' || f.modeKey === 'SCHOOL_SHUTTLE';
                  const d = fareDrafts[f.modeKey] ?? { coinCost: f.coinCost, enabled: f.enabled };
                  return (
                    <tr key={f.modeKey}>
                      <td className="py-2.5 pr-3">
                        <p className="font-bold text-[#1f2924]">{f.label}</p>
                        <p className="font-mono text-[11px] text-[#74837b]">{f.modeKey}</p>
                      </td>
                      <td className="py-2.5 pr-3 text-xs font-semibold text-[#475569]">
                        {f.routeScope === 'WATERWAY'
                          ? 'Đường thủy (Sông Hương)'
                          : f.routeScope === 'ROAD_SHORT'
                            ? 'Đường bộ ngắn'
                            : 'Đường bộ'}
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={0}
                          max={1000}
                          disabled={lockedFree}
                          value={lockedFree ? 0 : d.coinCost}
                          onChange={(e) =>
                            setFareDrafts((prev) => ({
                              ...prev,
                              [f.modeKey]: { ...d, coinCost: Number(e.target.value) },
                            }))
                          }
                          className="w-24 rounded-lg border border-[#d6ccb4] px-2.5 py-1.5 text-sm font-bold tabular-nums disabled:bg-[#f8fafc] disabled:text-[#64748b]"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold">
                          <input
                            type="checkbox"
                            disabled={lockedFree}
                            checked={lockedFree ? true : d.enabled}
                            onChange={(e) =>
                              setFareDrafts((prev) => ({
                                ...prev,
                                [f.modeKey]: { ...d, enabled: e.target.checked },
                              }))
                            }
                            className="h-4 w-4 accent-[#1a4d3a]"
                          />
                          <span>{lockedFree ? 'Luôn mở (Miễn phí)' : d.enabled ? 'Đang bật' : 'Tạm ẩn'}</span>
                        </label>
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          disabled={lockedFree || savingKey === `fare_${f.modeKey}`}
                          onClick={() => void handleSaveFare(f.modeKey)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1a4d3a] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#133b2c] disabled:opacity-40"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>Lưu</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: SHOP CATALOG */}
      {tab === 'SHOP' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#e3dac7] bg-white p-5">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#1a4d3a]">
              <ShoppingBag className="h-4 w-4 text-[#d97706]" />
              <span>Danh mục vật phẩm Cửa hàng Di sản ({data?.shopCatalog.length ?? 0})</span>
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#e8e0cf] text-xs uppercase text-[#66756d]">
                  <tr>
                    <th className="py-2 pr-3">Tên vật phẩm</th>
                    <th className="py-2 pr-3">Nhóm</th>
                    <th className="py-2 pr-3">Giá (xu)</th>
                    <th className="py-2 pr-3">Hiển thị</th>
                    <th className="py-2 text-right">Lưu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2ece0]">
                  {(data?.shopCatalog ?? []).map((item) => {
                    const d = shopDrafts[item.itemId] ?? {
                      name: item.name,
                      priceCoins: item.priceCoins,
                      enabled: item.enabled,
                    };
                    return (
                      <tr key={item.itemId}>
                        <td className="py-2.5 pr-3">
                          <input
                            type="text"
                            value={d.name}
                            onChange={(e) =>
                              setShopDrafts((prev) => ({
                                ...prev,
                                [item.itemId]: { ...d, name: e.target.value },
                              }))
                            }
                            className="w-full min-w-[200px] rounded-lg border border-[#d6ccb4] px-2.5 py-1 text-xs font-bold"
                          />
                          <p className="mt-0.5 font-mono text-[10px] text-[#74837b]">{item.itemId}</p>
                        </td>
                        <td className="py-2.5 pr-3 text-xs font-bold text-[#475569]">{item.category}</td>
                        <td className="py-2.5 pr-3">
                          <input
                            type="number"
                            min={0}
                            max={10000}
                            value={d.priceCoins}
                            onChange={(e) =>
                              setShopDrafts((prev) => ({
                                ...prev,
                                [item.itemId]: { ...d, priceCoins: Number(e.target.value) },
                              }))
                            }
                            className="w-24 rounded-lg border border-[#d6ccb4] px-2.5 py-1 text-xs font-bold tabular-nums"
                          />
                        </td>
                        <td className="py-2.5 pr-3">
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                            <input
                              type="checkbox"
                              checked={d.enabled}
                              onChange={(e) =>
                                setShopDrafts((prev) => ({
                                  ...prev,
                                  [item.itemId]: { ...d, enabled: e.target.checked },
                                }))
                              }
                              className="h-4 w-4 accent-[#1a4d3a]"
                            />
                            <span>{d.enabled ? 'Đang bán' : 'Đang ẩn'}</span>
                          </label>
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            disabled={savingKey === `shop_${item.itemId}`}
                            onClick={() => void handleSaveShopItem(item.itemId)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1a4d3a] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#133b2c]"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>Lưu</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Add new shop item */}
          <form
            onSubmit={(e) => void handleCreateShopItem(e)}
            className="rounded-2xl border border-[#e3dac7] bg-white p-5"
          >
            <h4 className="flex items-center gap-2 text-sm font-bold text-[#1a4d3a]">
              <Plus className="h-4 w-4" />
              <span>Thêm vật phẩm lưu niệm mới</span>
            </h4>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                required
                placeholder="Mã vật phẩm (vd: shop_fan_hue)"
                value={newItemId}
                onChange={(e) => setNewItemId(e.target.value)}
                className="rounded-xl border border-[#d6ccb4] px-3 py-2 text-xs font-mono"
              />
              <input
                type="text"
                required
                placeholder="Tên vật phẩm hiển thị"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                className="rounded-xl border border-[#d6ccb4] px-3 py-2 text-xs"
              />
              <select
                value={newItemCategory}
                onChange={(e) =>
                  setNewItemCategory(e.target.value as 'OUTFIT' | 'ACCESSORY' | 'SOUVENIR' | 'VEHICLE')
                }
                className="rounded-xl border border-[#d6ccb4] px-3 py-2 text-xs font-semibold"
              >
                <option value="SOUVENIR">Vật phẩm lưu niệm</option>
                <option value="OUTFIT">Trang phục</option>
                <option value="ACCESSORY">Phụ kiện</option>
                <option value="VEHICLE">Phương tiện</option>
              </select>
              <input
                type="number"
                required
                min={0}
                max={10000}
                placeholder="Giá (xu)"
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
                className="rounded-xl border border-[#d6ccb4] px-3 py-2 text-xs font-bold tabular-nums"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <input
                type="text"
                placeholder="Mô tả ý nghĩa văn hóa / di sản của vật phẩm..."
                value={newItemDesc}
                onChange={(e) => setNewItemDesc(e.target.value)}
                className="flex-1 rounded-xl border border-[#d6ccb4] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={savingKey === 'create_shop'}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#b45309] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#92400e]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm vào cửa hàng</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: SIDE QUESTS */}
      {tab === 'SIDE_QUESTS' && (
        <section className="rounded-2xl border border-[#e3dac7] bg-white p-5">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1a4d3a]">
            <BookOpenCheck className="h-4 w-4 text-[#d97706]" />
            <span>Bật / tắt Nhiệm vụ phụ giáo dục ({data?.sideQuests.length ?? 0})</span>
          </h3>
          <div className="mt-4 divide-y divide-[#f2ece0]">
            {(data?.sideQuests ?? []).map((q) => (
              <div key={q.questId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-bold text-[#1f2924]">{q.title}</p>
                  <p className="text-xs text-[#5b6961]">
                    {q.category} · {q.locationLabel} · Thưởng mặc định +{q.rewardPoints} điểm, +{q.rewardCoins} xu
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingKey === `sq_${q.questId}`}
                  onClick={() => void handleToggleSideQuest(q.questId, !q.enabled)}
                  className={`cursor-pointer whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
                    q.enabled
                      ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {q.enabled ? 'Đang bật (Nhấn để tắt)' : 'Đang tắt (Nhấn để bật)'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 5: MANUAL BALANCE ADJUSTMENT */}
      {tab === 'ADJUST' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <form
            onSubmit={(e) => void handleAdjustBalance(e)}
            className="rounded-2xl border border-[#e3dac7] bg-white p-5 space-y-4"
          >
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-[#1a4d3a]">
                <Coins className="h-4 w-4 text-[#b45309]" />
                <span>Điều chỉnh Xu Di sản thủ công (có kiểm toán)</span>
              </h3>
              <p className="mt-1 text-xs text-[#5b6961]">
                Dùng khi cần xử lý sự cố kỹ thuật hoặc hoàn bù xu cho học sinh. Mọi thao tác đều ghi vào bảng giao dịch và nhật ký kiểm toán quản trị.
              </p>
            </div>

            <label className="block text-xs font-bold text-[#3c4b43]">
              Chọn học sinh
              <select
                value={adjustUserId}
                onChange={(e) => setAdjustUserId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#d6ccb4] bg-white px-3 py-2 text-sm"
              >
                {(data?.studentWallets ?? []).map((w) => (
                  <option key={w.userId} value={w.userId}>
                    {w.displayName} ({w.loginIdentifier}) — Hiện có {w.heritageCoins} xu
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-bold text-[#3c4b43]">
              Mức thay đổi Xu (số dương để cộng, số âm để trừ)
              <input
                type="number"
                required
                min={-5000}
                max={5000}
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#d6ccb4] px-3 py-2 text-sm font-bold tabular-nums"
              />
            </label>

            <label className="block text-xs font-bold text-[#3c4b43]">
              Lý do điều chỉnh (bắt buộc tối thiểu 5 ký tự)
              <textarea
                required
                minLength={5}
                rows={3}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="VD: Hoàn bù 25 xu do học sinh gặp sự cố mạng khi khởi hành Xích lô..."
                className="mt-1 w-full rounded-xl border border-[#d6ccb4] px-3 py-2 text-sm"
              />
            </label>

            <button
              type="submit"
              disabled={savingKey === 'adjust_balance' || !adjustUserId}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1a4d3a] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#133b2c] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>Xác nhận điều chỉnh &amp; Ghi log</span>
            </button>
          </form>

          <section className="rounded-2xl border border-[#e3dac7] bg-white p-5">
            <h3 className="text-base font-bold text-[#1a4d3a]">
              Danh sách ví học sinh ({data?.studentWallets.length ?? 0})
            </h3>
            <div className="mt-3 max-h-[380px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e8e0cf] uppercase text-[#66756d]">
                  <tr>
                    <th className="py-2 pr-2">Học sinh</th>
                    <th className="py-2 pr-2 text-right">Điểm</th>
                    <th className="py-2 pr-2 text-right">Xu</th>
                    <th className="py-2 text-right">Dấu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2ece0]">
                  {(data?.studentWallets ?? []).map((w) => (
                    <tr key={w.userId}>
                      <td className="py-2 pr-2">
                        <p className="font-bold text-[#1f2924]">{w.displayName}</p>
                        <p className="text-[10px] text-[#74837b]">{w.classCode || 'Tự do'}</p>
                      </td>
                      <td className="py-2 pr-2 text-right font-bold text-[#1d4ed8] tabular-nums">
                        {w.heritagePoints}
                      </td>
                      <td className="py-2 pr-2 text-right font-black text-[#b45309] tabular-nums">
                        {w.heritageCoins}
                      </td>
                      <td className="py-2 text-right font-bold text-[#9c2824] tabular-nums">
                        {w.stampCount}/8
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 6: AUDIT & ANOMALIES */}
      {tab === 'AUDIT' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#e3dac7] bg-white p-5">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#1a4d3a]">
              <AlertTriangle className="h-4 w-4 text-[#b45309]" />
              <span>Cảnh báo giao dịch bất thường ({data?.anomalies.length ?? 0})</span>
            </h3>
            {(data?.anomalies ?? []).length === 0 ? (
              <p className="mt-2 text-xs font-semibold text-emerald-700">
                Không phát hiện dấu hiệu farm xu hoặc giao dịch bất thường nào trong hệ thống.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {data?.anomalies.map((a) => (
                  <div
                    key={a.id}
                    className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                      a.severity === 'CRITICAL'
                        ? 'border-rose-200 bg-rose-50 text-rose-900'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <p className="font-extrabold">
                      [{a.severity}] {a.displayName} · {a.type}
                    </p>
                    <p className="mt-0.5">{a.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#e3dac7] bg-white p-5">
            <h3 className="text-base font-bold text-[#1a4d3a]">
              Nhật ký giao dịch Xu Di sản gần đây ({data?.recentTransactions.length ?? 0})
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e8e0cf] uppercase text-[#66756d]">
                  <tr>
                    <th className="py-2 pr-3">Thời gian</th>
                    <th className="py-2 pr-3">Học sinh</th>
                    <th className="py-2 pr-3">Loại</th>
                    <th className="py-2 pr-3">Nội dung</th>
                    <th className="py-2 pr-3 text-right">Biến động</th>
                    <th className="py-2 text-right">Số dư sau</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2ece0]">
                  {(data?.recentTransactions ?? []).map((tx) => (
                    <tr key={tx.txId}>
                      <td className="whitespace-nowrap py-2 pr-3 text-[#66756d] tabular-nums">
                        {new Date(tx.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="py-2 pr-3 font-bold text-[#1f2924]">{tx.displayName}</td>
                      <td className="py-2 pr-3 font-mono text-[10px] text-[#475569]">{tx.txType}</td>
                      <td className="py-2 pr-3">{tx.reason}</td>
                      <td className="whitespace-nowrap py-2 pr-3 text-right font-extrabold tabular-nums">
                        {tx.coinsDelta !== 0 && (
                          <span className={tx.coinsDelta > 0 ? 'text-emerald-700' : 'text-rose-700'}>
                            {tx.coinsDelta > 0 ? `+${tx.coinsDelta}` : tx.coinsDelta} xu
                          </span>
                        )}
                        {tx.pointsDelta > 0 && (
                          <span className="ml-1.5 text-blue-700">+{tx.pointsDelta} điểm</span>
                        )}
                      </td>
                      <td className="py-2 text-right font-bold tabular-nums">{tx.balanceAfter} xu</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
