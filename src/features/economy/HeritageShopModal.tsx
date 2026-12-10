import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, Info, ShieldCheck, ShoppingBag, Sparkles, Store, X } from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';
import { useCharacterStore } from '../../stores/characterStore';
import { useWalletStore, type ShopCatalogEntry } from '../../stores/walletStore';
import { HeritageCoinIcon, HeritageItemArtwork } from './HeritageCoinIcon';
import { drawUnifiedAvatar2D, resolveUnifiedAvatarProfile } from '../../world/render/AvatarRenderer';
import { CharacterGender } from '../../domain/types/enums';
import type { CharacterConfigModel } from '../character/types/character.types';

type ShopCategoryTab = 'OUTFIT' | 'ACCESSORY' | 'SOUVENIR' | 'VEHICLE';

const CATEGORY_TABS: Array<{ id: ShopCategoryTab; label: string; subtitle: string }> = [
  { id: 'OUTFIT', label: 'Trang phục', subtitle: 'Đồng phục, Áo dài Huế, Khám phá, Lễ hội' },
  { id: 'ACCESSORY', label: 'Phụ kiện', subtitle: 'Nón lá, Mũ thám hiểm, Balô, Kính, Giày' },
  { id: 'SOUVENIR', label: 'Lưu niệm', subtitle: 'Bưu thiếp, Sổ tay, Kính lúp, Mô hình di tích' },
  { id: 'VEHICLE', label: 'Phương tiện', subtitle: 'Vé tham quan & phương tiện di sản' },
];

function AvatarTryOnCanvas({
  previewOutfitId,
  previewAccessoryIds,
}: {
  previewOutfitId: string;
  previewAccessoryIds: string[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const charState = useCharacterStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gender = charState.gender ?? CharacterGender.MALE;
    const config: CharacterConfigModel = {
      id: charState.characterId,
      userId: null,
      displayName: charState.displayName || 'Nhà khám phá',
      baseCharacterId: gender === CharacterGender.FEMALE ? 'student_girl_default' : 'student_boy_default',
      gender,
      skinToneId: (charState.appearance.skinToneId || 'skin_natural') as CharacterConfigModel['skinToneId'],
      hairStyleId: 'hair_default',
      hairColorId: (charState.appearance.hairColorId || 'hair_chestnut') as CharacterConfigModel['hairColorId'],
      faceId: (charState.appearance.faceId || 'face_cheerful') as CharacterConfigModel['faceId'],
      outfitId: (previewOutfitId || 'uniform_default') as CharacterConfigModel['outfitId'],
      accessoryIds: previewAccessoryIds,
      animationProfileId: 'student_idle_v1',
      createdAt: null,
      updatedAt: null,
      version: charState.version,
    };

    const profile = resolveUnifiedAvatarProfile(config);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Warm heritage wooden floor spotlight backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bgGrad.addColorStop(0, '#FFF8E7');
    bgGrad.addColorStop(1, '#F3E3C3');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(180, 120, 48, 0.16)';
    ctx.beginPath();
    ctx.ellipse(canvas.width / 2, canvas.height - 24, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    drawUnifiedAvatar2D(ctx, profile, {
      x: canvas.width / 2,
      y: canvas.height - 26,
      facing: 'S',
      animState: 'IDLE',
      walkPhase: 0,
      scaleOverride: 1.55,
      highlightRing: false,
    });
  }, [charState, previewOutfitId, previewAccessoryIds]);

  return (
    <canvas
      ref={canvasRef}
      width={176}
      height={168}
      className="h-[152px] w-[160px] rounded-2xl border border-[#DFC79A] bg-[#FFF8E7]"
      aria-label="Xem trước trang phục trên nhân vật"
    />
  );
}

export function HeritageShopModal({
  open,
  onClose,
  initialCategory = 'OUTFIT',
}: {
  open: boolean;
  onClose: () => void;
  initialCategory?: ShopCategoryTab;
}) {
  const token = useSessionStore((s) => s.accessToken);
  const { wallet, shopItems, refreshWallet, refreshShop, purchaseShopItem, equipShopItem } = useWalletStore();
  const charOutfitId = useCharacterStore((s) => s.outfitId) ?? 'uniform_default';
  const charAccessories = useCharacterStore((s) => s.accessories);

  const [category, setCategory] = useState<ShopCategoryTab>(initialCategory);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmingPurchase, setConfirmingPurchase] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setFeedback(null);
    setConfirmingPurchase(false);
    void Promise.all([refreshWallet(token), refreshShop(token)]);
  }, [open, token, refreshWallet, refreshShop]);

  const filteredItems = useMemo(
    () => shopItems.filter((item) => item.category === category),
    [shopItems, category],
  );

  const selectedItem: ShopCatalogEntry | null = useMemo(() => {
    if (selectedId) {
      const found = shopItems.find((i) => i.itemId === selectedId);
      if (found) return found;
    }
    return filteredItems[0] ?? null;
  }, [shopItems, filteredItems, selectedId]);

  useEffect(() => {
    setConfirmingPurchase(false);
  }, [selectedItem?.itemId, category]);

  if (!open) return null;

  const currentCoins = wallet?.heritageCoins ?? 0;
  const remainingAfterBuy = selectedItem ? currentCoins - selectedItem.priceCoins : currentCoins;
  const canAfford = selectedItem ? currentCoins >= selectedItem.priceCoins : false;

  // Compute live try-on preview outfit & accessories
  const previewOutfitId =
    selectedItem?.equipSlot === 'OUTFIT' && selectedItem.avatarCosmeticId
      ? selectedItem.avatarCosmeticId
      : charOutfitId;

  const previewAccessoryIds =
    selectedItem?.equipSlot === 'ACCESSORY' && selectedItem.avatarCosmeticId
      ? Array.from(new Set([...charAccessories, selectedItem.avatarCosmeticId]))
      : charAccessories;

  const handleConfirmPurchase = async () => {
    if (!selectedItem || busy || selectedItem.owned) return;
    setBusy(true);
    setFeedback(null);
    const res = await purchaseShopItem(token, selectedItem.itemId);
    setBusy(false);
    setConfirmingPurchase(false);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.message ?? 'Không thể mua vật phẩm.' });
    } else {
      setFeedback({
        kind: 'success',
        text: `Đã sở hữu "${selectedItem.name}"! Vật phẩm đã vào Túi đồ (nhấn Trang bị nếu em muốn mặc ngay).`,
      });
    }
  };

  const handleEquipToggle = async (equip: boolean) => {
    if (!selectedItem || busy) return;
    setBusy(true);
    setFeedback(null);
    const res = await equipShopItem(token, selectedItem.itemId, equip);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.message ?? 'Không thể cập nhật trang bị.' });
    } else {
      setFeedback({
        kind: 'success',
        text: equip
          ? `Đã trang bị "${selectedItem.name}" cho nhân vật và lưu đồng bộ toàn hệ thống.`
          : `Đã tháo "${selectedItem.name}" khỏi nhân vật.`,
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cửa hàng Lưu niệm Di sản Huế"
      data-testid="heritage-shop-modal"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#14251E]/75 p-3 sm:p-5"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-2 border-[#D9A74A] bg-[#FDF8EC] text-[#1E332B] shadow-2xl">
        {/* Bright Illustrated 2D Heritage Shop Roof Header */}
        <header className="relative flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#D9A74A] bg-gradient-to-r from-[#7C2D12] via-[#9A3412] to-[#7C2D12] px-5 py-3.5 text-[#FFFDF7]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#FCD34D]/60 bg-[#B45309] shadow-inner">
              <Store className="h-6 w-6 text-[#FEF3C7]" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-black tracking-tight sm:text-xl">
                Cửa hàng Di sản FPT School Huế
              </h2>
              <p className="text-xs text-[#FDE68A]">
                Cô Bảo Trân · Quầy lưu niệm trang phục, phụ kiện & kỷ vật Cố đô
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              data-testid="shop-coin-balance"
              className="inline-flex items-center gap-2 rounded-2xl border border-[#FCD34D] bg-[#FFFDF5] px-3.5 py-1.5 text-sm font-black text-[#92400E] tabular-nums shadow-sm"
            >
              <HeritageCoinIcon className="h-5 w-5" />
              <span>{currentCoins} Xu Di sản</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng Cửa hàng Di sản"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Category Shelf Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5D3AC] bg-[#F7EBD0] px-5 py-2.5">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Danh mục Cửa hàng Di sản">
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`shop-tab-${tab.id}`}
                  onClick={() => {
                    setCategory(tab.id);
                    const first = shopItems.find((i) => i.category === tab.id);
                    setSelectedId(first?.itemId ?? null);
                  }}
                  className={`cursor-pointer whitespace-nowrap rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                    active
                      ? 'bg-[#164E3F] text-white shadow-sm'
                      : 'border border-[#DFC79A] bg-[#FFFDF7] text-[#284239] hover:bg-[#FFF5DC]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <p className="hidden text-xs font-semibold text-[#6E4B23] md:block">
            <ShieldCheck className="mr-1 inline h-4 w-4 text-[#164E3F]" aria-hidden="true" />
            Vật phẩm trải nghiệm rõ ràng — Không bán đáp án, Điểm Di sản hay Con dấu
          </p>
        </div>

        {/* Main 2D Shelf + Detail Try-On Split */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Left: Wooden Display Shelves Grid */}
          <div className="border-b border-[#E5D3AC] bg-[#FBF3E1] p-4 sm:p-5 lg:col-span-7 lg:border-r lg:border-b-0">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#7C4D1B]">
                Kệ trưng bày · {CATEGORY_TABS.find((t) => t.id === category)?.label} ({filteredItems.length})
              </p>
              <span className="text-xs text-[#6B5B45]">Nhấn vào món đồ để xem chi tiết & mặc thử</span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {filteredItems.map((item) => {
                const isSelected = selectedItem?.itemId === item.itemId;
                return (
                  <button
                    key={item.itemId}
                    type="button"
                    data-testid={`shop-item-${item.itemId}`}
                    onClick={() => setSelectedId(item.itemId)}
                    className={`group flex cursor-pointer flex-col items-center rounded-2xl border-2 p-3 text-center transition ${
                      isSelected
                        ? 'border-[#164E3F] bg-[#FFFDF7] shadow-md'
                        : 'border-[#E6D5B2] bg-[#FFFBF0] hover:border-[#C9973E] hover:bg-[#FFFDF7]'
                    }`}
                  >
                    <HeritageItemArtwork
                      iconKey={item.iconKey}
                      category={item.category}
                      previewColor={item.previewColor}
                      size="md"
                    />
                    <p className="mt-2.5 line-clamp-2 min-h-[2.2rem] text-xs font-extrabold text-[#1E332B]">
                      {item.name}
                    </p>
                    <div className="mt-1.5 flex items-center justify-center gap-1 text-xs font-black tabular-nums">
                      {item.equipped ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#DCFCE7] px-2 py-0.5 text-[#166534]">
                          <Check className="h-3.5 w-3.5" /> Đang mặc
                        </span>
                      ) : item.owned ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#E0F2FE] px-2 py-0.5 text-[#0369A1]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Đã có
                        </span>
                      ) : item.priceCoins === 0 ? (
                        <span className="text-[#15803D]">Miễn phí</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#B45309]">
                          <HeritageCoinIcon className="h-3.5 w-3.5" />
                          {item.priceCoins} xu
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Detail View + Live Avatar Preview + Purchase Confirmation */}
          <div className="flex flex-col justify-between bg-[#FFFDF7] p-5 lg:col-span-5">
            {selectedItem ? (
              <div className="space-y-4">
                {feedback && (
                  <div
                    role="status"
                    className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                      feedback.kind === 'success'
                        ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534]'
                        : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                <div className="flex items-start gap-4">
                  {selectedItem.equipSlot ? (
                    <AvatarTryOnCanvas
                      previewOutfitId={previewOutfitId}
                      previewAccessoryIds={previewAccessoryIds}
                    />
                  ) : (
                    <HeritageItemArtwork
                      iconKey={selectedItem.iconKey}
                      category={selectedItem.category}
                      previewColor={selectedItem.previewColor}
                      size="lg"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A5B13]">
                      {selectedItem.equipSlot === 'OUTFIT'
                        ? 'Xem thử trang phục'
                        : selectedItem.equipSlot === 'ACCESSORY'
                          ? 'Xem thử phụ kiện'
                          : 'Vật phẩm trưng bày'}
                    </p>
                    <h3 className="mt-0.5 font-display text-lg font-black text-[#1E332B]">
                      {selectedItem.name}
                    </h3>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-[#F5C451] bg-[#FFF8E1] px-3 py-1 text-sm font-black text-[#92400E] tabular-nums">
                      <HeritageCoinIcon className="h-4 w-4" />
                      <span>{selectedItem.priceCoins === 0 ? 'Miễn phí' : `${selectedItem.priceCoins} Xu Di sản`}</span>
                    </div>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#334E44]">{selectedItem.description}</p>

                {selectedItem.culturalNote && (
                  <div className="rounded-xl border border-[#E6D5B2] bg-[#FAF3E3] p-3 text-xs leading-relaxed text-[#5C4321]">
                    <Info className="mr-1.5 inline h-4 w-4 text-[#9A5B13]" aria-hidden="true" />
                    {selectedItem.culturalNote}
                  </div>
                )}

                {/* Balance Calculation */}
                {!selectedItem.owned && (
                  <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 text-xs">
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-[#475569]">Xu Di sản hiện có</span>
                      <span className="font-black text-[#1E293B] tabular-nums">{currentCoins} xu</span>
                    </div>
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-[#475569]">Giá vật phẩm</span>
                      <span className="font-black text-[#B45309] tabular-nums">-{selectedItem.priceCoins} xu</span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between border-t border-[#E2E8F0] pt-1.5">
                      <span className="font-bold text-[#1E293B]">Dự kiến còn lại</span>
                      <span
                        className={`font-black tabular-nums ${
                          remainingAfterBuy >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                        }`}
                      >
                        {remainingAfterBuy >= 0 ? `${remainingAfterBuy} xu` : `Thiếu ${Math.abs(remainingAfterBuy)} xu`}
                      </span>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="space-y-2 pt-1">
                  {selectedItem.owned ? (
                    selectedItem.equipSlot ? (
                      <button
                        type="button"
                        disabled={busy}
                        data-testid="shop-equip-btn"
                        onClick={() => void handleEquipToggle(!selectedItem.equipped)}
                        className={`min-h-[44px] w-full cursor-pointer rounded-xl px-4 py-2.5 text-sm font-extrabold transition ${
                          selectedItem.equipped
                            ? 'border border-[#CBD5E1] bg-[#F1F5F9] text-[#334155] hover:bg-[#E2E8F0]'
                            : 'bg-[#164E3F] text-white hover:bg-[#1E6350]'
                        }`}
                      >
                        {busy
                          ? 'Đang đồng bộ...'
                          : selectedItem.equipped
                            ? 'Tháo trang bị'
                            : 'Trang bị cho nhân vật'}
                      </button>
                    ) : (
                      <div className="flex items-center justify-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm font-extrabold text-[#166534]">
                        <CheckCircle2 className="h-4 w-4" /> Đã lưu trong Bộ sưu tập Túi đồ
                      </div>
                    )
                  ) : !confirmingPurchase ? (
                    <button
                      type="button"
                      disabled={!canAfford || busy}
                      data-testid="shop-buy-btn"
                      onClick={() => setConfirmingPurchase(true)}
                      className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold transition ${
                        canAfford
                          ? 'cursor-pointer bg-[#B45309] text-white hover:bg-[#92400E]'
                          : 'cursor-not-allowed bg-[#E2E8F0] text-[#64748B]'
                      }`}
                    >
                      <ShoppingBag className="h-4 w-4" />
                      {canAfford
                        ? `Mua vật phẩm (${selectedItem.priceCoins} xu)`
                        : 'Chưa đủ Xu — Làm nhiệm vụ để tích lũy'}
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-2xl border-2 border-[#F59E0B] bg-[#FFFBEB] p-3">
                      <p className="text-xs font-extrabold text-[#92400E]">
                        Xác nhận dùng {selectedItem.priceCoins} Xu Di sản để sở hữu "{selectedItem.name}"?
                        Điểm Di sản không bị trừ.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmingPurchase(false)}
                          className="min-h-[40px] cursor-pointer rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-extrabold text-[#334155] hover:bg-[#F8FAFC]"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          data-testid="shop-confirm-buy-btn"
                          onClick={() => void handleConfirmPurchase()}
                          className="min-h-[40px] cursor-pointer rounded-xl bg-[#164E3F] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#1E6350]"
                        >
                          {busy ? 'Đang xử lý...' : 'Xác nhận mua'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-[#64748B]">Chọn một vật phẩm trên kệ để xem chi tiết.</p>
            )}

            <div className="mt-4 border-t border-[#EFE3C8] pt-3 text-[11px] text-[#64748B]">
              <Sparkles className="mr-1 inline h-3.5 w-3.5 text-[#164E3F]" aria-hidden="true" />
              Điểm Di sản hiện tại: <strong className="text-[#164E3F] tabular-nums">{wallet?.heritagePoints ?? 0} điểm</strong> (không đổi khi mua sắm).
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
