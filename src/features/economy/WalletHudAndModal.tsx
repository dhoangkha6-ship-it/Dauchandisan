import { useEffect, useMemo, useState } from 'react';
import { Award, BookOpenCheck, ShoppingBag, Sparkles, Wallet, X } from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';
import { useWalletStore } from '../../stores/walletStore';
import { HeritageCoinIcon } from './HeritageCoinIcon';
import { HeritageShopModal } from './HeritageShopModal';
import { SideQuestModal } from './SideQuestModal';

/**
 * Heritage Economy V12.0 — Authoritative Server-Backed Coin HUD + Wallet History Modal.
 * Displays 3 strictly separate resources:
 * - Xu Di sản (Heritage Coins — round gold coin with compass/footprint emblem)
 * - Điểm Di sản (Heritage Points — academic score, never deducted)
 * - Dấu Di sản (Heritage Stamps — X/8)
 */
export function WalletHudAndModal({
  stampCount,
  compact = false,
  enableGlobalModals = true,
}: {
  stampCount?: number;
  compact?: boolean;
  enableGlobalModals?: boolean;
}) {
  const token = useSessionStore((s) => s.accessToken);
  const {
    wallet,
    refreshWallet,
    walletModalOpen,
    setWalletModalOpen,
    shopModalOpen,
    setShopModalOpen,
    sideQuestModalOpen,
    setSideQuestModalOpen,
  } = useWalletStore();

  const [txFilter, setTxFilter] = useState<'ALL' | 'EARNED' | 'SPENT'>('ALL');

  useEffect(() => {
    void refreshWallet(token);
  }, [token, refreshWallet]);

  const effectiveStampCount = stampCount ?? wallet?.stampCount ?? 0;

  const filteredTx = useMemo(() => {
    const list = wallet?.transactions ?? [];
    if (txFilter === 'EARNED') return list.filter((tx) => tx.coinsDelta > 0 || tx.pointsDelta > 0);
    if (txFilter === 'SPENT') return list.filter((tx) => tx.coinsDelta < 0);
    return list;
  }, [wallet?.transactions, txFilter]);

  return (
    <>
      <button
        type="button"
        data-testid="heritage-wallet-hud-btn"
        onClick={() => {
          setWalletModalOpen(true);
          void refreshWallet(token);
        }}
        title="Nhấn để xem Ví Xu Di sản, lịch sử thu chi và mở Cửa hàng Di sản"
        className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-2xl border border-[#DFCCA3] bg-[#FFFDF7]/95 px-3 py-1.5 text-xs font-extrabold text-[#1E3B33] shadow-sm transition hover:border-[#D9A74A] hover:bg-[#FFF6E0]"
      >
        <span className="inline-flex items-center gap-1.5 text-[#92400E] tabular-nums">
          <HeritageCoinIcon className="h-5 w-5 shrink-0" />
          <span>{wallet?.heritageCoins ?? 200} xu</span>
        </span>
        {!compact && (
          <>
            <span className="text-[#CBD5E1]" aria-hidden="true">|</span>
            <span className="inline-flex items-center gap-1 text-[#164E3F] tabular-nums">
              <Sparkles className="h-3.5 w-3.5 text-[#1E7A61]" aria-hidden="true" />
              <span>{wallet?.heritagePoints ?? 0} điểm</span>
            </span>
            <span className="hidden text-[#CBD5E1] sm:inline" aria-hidden="true">|</span>
            <span className="hidden items-center gap-1 text-[#9C2824] tabular-nums sm:inline-flex">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{effectiveStampCount}/8 dấu</span>
            </span>
          </>
        )}
      </button>

      {enableGlobalModals && walletModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ví Xu Di sản và lịch sử giao dịch"
          data-testid="heritage-wallet-modal"
          className="fixed inset-0 z-[115] flex items-center justify-center bg-[#142B24]/70 p-4"
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-2 border-[#D9A74A] bg-[#FFFCF5] text-[#1E3B33] shadow-2xl">
            <header className="flex items-center justify-between border-b border-[#E7D8B6] bg-[#164E3F] px-5 py-3.5 text-[#FFFDF5]">
              <div className="flex items-center gap-2.5">
                <HeritageCoinIcon className="h-6 w-6" />
                <div>
                  <h2 className="font-display text-lg font-black">Ví Xu Di sản</h2>
                  <p className="text-[11px] text-[#C7EFE0]">
                    Tài nguyên ảo giáo dục — Độc lập với Điểm học tập và 8 Con dấu Di sản
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWalletModalOpen(false)}
                aria-label="Đóng Ví Xu Di sản"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/15 hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE3C8] bg-[#FFF8E8] px-5 py-2.5">
              <div className="flex gap-1.5">
                {(['ALL', 'EARNED', 'SPENT'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTxFilter(f)}
                    className={`cursor-pointer whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                      txFilter === f
                        ? 'bg-[#164E3F] text-white'
                        : 'border border-[#E5D3AC] bg-white text-[#243A36] hover:bg-[#FFF5DC]'
                    }`}
                  >
                    {f === 'ALL' ? 'Tất cả' : f === 'EARNED' ? 'Kiếm xu & điểm' : 'Chi tiêu'}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  data-testid="wallet-open-sidequests-btn"
                  onClick={() => {
                    setWalletModalOpen(false);
                    setSideQuestModalOpen(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#2A7B63] bg-[#EEF9F3] px-3 py-1.5 text-xs font-extrabold text-[#164E3F] hover:bg-[#DCFCE7]"
                >
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  <span>Nhiệm vụ phụ</span>
                </button>
                <button
                  type="button"
                  data-testid="wallet-open-shop-btn"
                  onClick={() => {
                    setWalletModalOpen(false);
                    setShopModalOpen(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#B45309] px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-[#92400E]"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Cửa hàng Di sản</span>
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* 3 Independent Resources Summary */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#F5C451] bg-[#FFF8E1] p-3 text-center">
                  <p className="text-[11px] font-bold text-[#92400E]">Xu Di sản hiện có</p>
                  <p className="mt-1 text-2xl font-black text-[#B45309] tabular-nums">
                    {wallet?.heritageCoins ?? 0}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#B7DFCE] bg-[#EEF9F3] p-3 text-center">
                  <p className="text-[11px] font-bold text-[#164E3F]">Điểm Di sản</p>
                  <p className="mt-1 text-2xl font-black text-[#164E3F] tabular-nums">
                    {wallet?.heritagePoints ?? 0}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#F2C9C9] bg-[#FFF5F5] p-3 text-center">
                  <p className="text-[11px] font-bold text-[#9C2824]">Dấu Di sản</p>
                  <p className="mt-1 text-2xl font-black text-[#9C2824] tabular-nums">
                    {effectiveStampCount}/8
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3 text-center">
                  <p className="text-[11px] font-bold text-[#475569]">Tổng thu / chi</p>
                  <p className="mt-1 text-sm font-black text-[#1E293B] tabular-nums">
                    <span className="text-[#15803D]">+{wallet?.totalCoinsEarned ?? 0}</span>
                    {' / '}
                    <span className="text-[#B91C1C]">-{wallet?.totalCoinsSpent ?? 0}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1E3B33]">
                  <Wallet className="h-4 w-4 text-[#164E3F]" aria-hidden="true" />
                  <span>Lịch sử kiếm xu và chi tiêu</span>
                </h3>
                {filteredTx.length === 0 ? (
                  <p className="rounded-xl border border-[#EFE3C8] bg-white px-4 py-6 text-center text-xs text-[#64748B]">
                    Chưa có giao dịch nào trong mục này.
                  </p>
                ) : (
                  filteredTx.map((tx) => (
                    <div
                      key={tx.txId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#EFE3C8] bg-white px-3.5 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#1E3B33]">{tx.reason}</p>
                        <p className="text-[11px] text-[#64748B] tabular-nums">
                          {new Date(tx.createdAt).toLocaleString('vi-VN')}
                        </p>
                      </div>
                      <div className="shrink-0 text-right font-extrabold tabular-nums">
                        {tx.coinsDelta !== 0 && (
                          <span className={tx.coinsDelta > 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                            {tx.coinsDelta > 0 ? `+${tx.coinsDelta}` : tx.coinsDelta} xu
                          </span>
                        )}
                        {tx.pointsDelta > 0 && (
                          <span className="ml-2 text-[#164E3F]">+{tx.pointsDelta} điểm</span>
                        )}
                        <p className="text-[10px] font-semibold text-[#64748B]">
                          Số dư: {tx.balanceAfter} xu
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {enableGlobalModals && (
        <>
          <HeritageShopModal open={shopModalOpen} onClose={() => setShopModalOpen(false)} />
          <SideQuestModal open={sideQuestModalOpen} onClose={() => setSideQuestModalOpen(false)} />
        </>
      )}
    </>
  );
}