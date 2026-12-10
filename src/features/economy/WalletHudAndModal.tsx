import { useCallback, useEffect, useState } from 'react';
import { Award, Coins, ShoppingBag, Sparkles, Wallet, X } from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';

interface WalletSnapshot {
  heritagePoints: number;
  heritageCoins: number;
  totalCoinsEarned: number;
  totalCoinsSpent: number;
  ownedItemIds: string[];
  transactions: Array<{
    txId: string;
    txType: string;
    pointsDelta: number;
    coinsDelta: number;
    balanceAfter: number;
    reason: string;
    createdAt: string;
  }>;
}

interface ShopItem {
  itemId: string;
  name: string;
  category: 'OUTFIT' | 'ACCESSORY' | 'SOUVENIR';
  priceCoins: number;
  description: string;
  previewColor: string;
  owned: boolean;
}

/**
 * V15.0 §13 — Real Server-Backed Wallet HUD Pill + Ví Di sản & Cửa hàng Modal.
 * Connects strictly to `/api/economy/wallet`, `/api/economy/shop`, and `/api/economy/purchase`.
 */
export function WalletHudAndModal({ stampCount = 0 }: { stampCount?: number }) {
  const token = useSessionStore((s) => s.accessToken);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'WALLET' | 'SHOP'>('WALLET');
  const [wallet, setWallet] = useState<WalletSnapshot | null>(null);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const loadEconomy = useCallback(async () => {
    if (!token) return;
    try {
      const [wRes, sRes] = await Promise.all([
        fetch('/api/economy/wallet', { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' }),
        fetch('/api/economy/shop', { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' }),
      ]);
      const wData = await wRes.json();
      const sData = await sRes.json();
      if (wData?.ok && wData.wallet) setWallet(wData.wallet);
      if (sData?.ok && Array.isArray(sData.items)) setShopItems(sData.items);
    } catch {
      // Keep UI resilient offline
    }
  }, [token]);

  useEffect(() => {
    void loadEconomy();
  }, [loadEconomy]);

  const handleBuy = async (item: ShopItem) => {
    if (!token || busyItemId || item.owned) return;
    setBusyItemId(item.itemId);
    setNotice(null);
    try {
      const res = await fetch('/api/economy/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
        body: JSON.stringify({
          txId: `shop_${item.itemId}_${Date.now()}`,
          kind: 'SHOP_ITEM',
          itemId: item.itemId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setNotice(data.message ?? 'Không thể thanh toán vật phẩm.');
      } else {
        setNotice(`Đã sở hữu "${item.name}"! Số dư còn ${data.wallet.heritageCoins} xu.`);
        await loadEconomy();
      }
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="heritage-wallet-hud-btn"
        onClick={() => {
          setOpen(true);
          void loadEconomy();
        }}
        className="inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-2xl border border-[#DFCCA3] bg-[#FFFDF7]/95 px-3.5 py-1.5 text-xs font-extrabold text-[#1E3B33] shadow-sm hover:bg-[#FFF6E0]"
      >
        <span className="inline-flex items-center gap-1 text-[#B45309]">
          <Coins className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
          <span>{wallet?.heritageCoins ?? 200} xu</span>
        </span>
        <span className="text-[#CBD5E1]">|</span>
        <span className="inline-flex items-center gap-1 text-[#164E3F]">
          <Sparkles className="h-3.5 w-3.5 text-[#1E7A61]" aria-hidden="true" />
          <span>{wallet?.heritagePoints ?? 0} điểm</span>
        </span>
        <span className="text-[#CBD5E1]">|</span>
        <span className="inline-flex items-center gap-1 text-[#9C2824]">
          <Award className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{stampCount}/8 dấu</span>
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ví Di sản và Cửa hàng vật phẩm"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#142B24]/70 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-2 border-[#F5C451] bg-[#FFFCF5] text-[#1E3B33] shadow-2xl">
            <header className="flex items-center justify-between border-b border-[#E7D8B6] bg-[#164E3F] px-5 py-3.5 text-[#FFFDF5]">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-[#F5C451]" />
                <h2 className="font-display text-lg font-black">Ví Di sản & Cửa hàng</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng ví"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/15 hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="flex gap-2 border-b border-[#EFE3C8] bg-[#FFF8E8] px-5 py-2.5">
              <button
                type="button"
                onClick={() => setTab('WALLET')}
                className={`cursor-pointer rounded-xl px-4 py-1.5 text-sm font-bold ${
                  tab === 'WALLET' ? 'bg-[#164E3F] text-white' : 'bg-white text-[#243A36]'
                }`}
              >
                Số dư & Lịch sử
              </button>
              <button
                type="button"
                onClick={() => setTab('SHOP')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-1.5 text-sm font-bold ${
                  tab === 'SHOP' ? 'bg-[#164E3F] text-white' : 'bg-white text-[#243A36]'
                }`}
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Cửa hàng vật phẩm</span>
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {notice && (
                <div className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] px-4 py-2.5 text-sm font-bold text-[#166534]">
                  {notice}
                </div>
              )}

              {tab === 'WALLET' && wallet && (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-[#F5C451] bg-[#FFF8E1] p-3.5 text-center">
                      <p className="text-xs font-bold text-[#92400E]">Xu Di sản hiện có</p>
                      <p className="mt-1 text-2xl font-black text-[#B45309]">{wallet.heritageCoins}</p>
                    </div>
                    <div className="rounded-2xl border border-[#B7DFCE] bg-[#EEF9F3] p-3.5 text-center">
                      <p className="text-xs font-bold text-[#164E3F]">Điểm Di sản</p>
                      <p className="mt-1 text-2xl font-black text-[#164E3F]">{wallet.heritagePoints}</p>
                    </div>
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 text-center">
                      <p className="text-xs font-bold text-[#475569]">Tổng kiếm / đã dùng</p>
                      <p className="mt-1 text-lg font-black text-[#1E293B]">
                        +{wallet.totalCoinsEarned} / -{wallet.totalCoinsSpent}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-extrabold text-[#1E3B33]">Lịch sử giao dịch gần nhất</h3>
                    {wallet.transactions.map((tx) => (
                      <div
                        key={tx.txId}
                        className="flex items-center justify-between rounded-xl border border-[#EFE3C8] bg-white px-3.5 py-2.5 text-sm"
                      >
                        <div>
                          <p className="font-bold text-[#1E3B33]">{tx.reason}</p>
                          <p className="text-xs text-[#64748B]">{tx.txType}</p>
                        </div>
                        <div className="text-right font-extrabold">
                          {tx.coinsDelta !== 0 && (
                            <span className={tx.coinsDelta > 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                              {tx.coinsDelta > 0 ? `+${tx.coinsDelta}` : tx.coinsDelta} xu
                            </span>
                          )}
                          {tx.pointsDelta > 0 && (
                            <span className="ml-2 text-[#164E3F]">+{tx.pointsDelta} điểm</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {tab === 'SHOP' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {shopItems.map((item) => (
                    <div
                      key={item.itemId}
                      className="flex flex-col justify-between rounded-2xl border border-[#E7D8B6] bg-white p-4 shadow-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-9 w-9 shrink-0 rounded-xl border border-black/10"
                            style={{ backgroundColor: item.previewColor }}
                          />
                          <div>
                            <p className="text-sm font-black text-[#1E3B33]">{item.name}</p>
                            <p className="text-xs font-bold text-[#B45309]">{item.priceCoins} Xu Di sản</p>
                          </div>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#4B625A]">{item.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={item.owned || busyItemId === item.itemId}
                        onClick={() => void handleBuy(item)}
                        className={`mt-3 min-h-[40px] w-full rounded-xl px-3 py-2 text-xs font-extrabold ${
                          item.owned
                            ? 'bg-[#DCFCE7] text-[#166534]'
                            : 'cursor-pointer bg-[#164E3F] text-white hover:bg-[#1E6350]'
                        }`}
                      >
                        {item.owned ? '✓ Đã sở hữu' : `Đổi bằng ${item.priceCoins} xu`}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}