import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Coins,
  CupSoda,
  DoorOpen,
  RotateCcw,
  Shirt,
  ShoppingBag,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import cuaNganPlate from '../../../../assets/images/hue_journey_t08_cua_ngan_gate_1796828717836.jpg';
import ngoMonPlate from '../../../../assets/images/dai_noi_ngomon_v12_1796805420091.jpg';
import type { CharacterConfigModel } from '../../../../features/character/types/character.types';
import { useSessionStore } from '../../../../stores/sessionStore';
import { ChibiSprite2D, type SpriteDirection2D } from '../../../../components/character2d/ChibiSprite2D';

export type Hue03TourSceneTab =
  | '03A_STREET'
  | '03B_HATS'
  | '03C_AODAI'
  | '03D_CUA_NGAN'
  | '03E_TICKET'
  | '03F_VENDING'
  | '03G_PHOTO';

export interface Hue03TourClientState {
  ticketClaimed: boolean;
  ticketCode: string | null;
  rentedAoDaiId: string | null;
  originalOutfitId: string | null;
  equippedHatId: string | null;
  drinks: Record<string, number>;
}

interface CatalogItem {
  itemId: string;
  name: string;
  category: string;
  priceCoins: number;
  description: string;
  culturalNote?: string;
  previewColor: string;
  avatarCosmeticId?: string;
}

export interface Hue03HeritageTourHubProps {
  playerConfig: CharacterConfigModel;
  initialTab?: Hue03TourSceneTab;
  tourState: Hue03TourClientState;
  onTourStateChange: (next: Hue03TourClientState) => void;
  onProceedToNgoMon: () => void;
  onClose: () => void;
}

/**
 * V21.0 §15 & §16 Mandatory Imperial City Walking Flow:
 * Drop-off/Bike Park (03A) -> Conical Hat Shop (03B) -> Ao Dai Shop (03C) -> Vending Machine (03F)
 * [ALL BEFORE CỬA NGĂN] -> Walk Straight Through Cửa Ngăn (03D) -> Queue & Ticket Counter (03E)
 * [AFTER CỬA NGĂN] -> Ngọ Môn & Đại Nội (03G).
 */
const SCENE_TABS: Array<{ id: Hue03TourSceneTab; code: string; label: string; zone: 'BEFORE_GATE' | 'GATE' | 'AFTER_GATE' }> = [
  { id: '03A_STREET', code: '03A', label: 'Điểm dừng & Phố dịch vụ', zone: 'BEFORE_GATE' },
  { id: '03B_HATS', code: '03B', label: 'Cửa hàng Nón lá', zone: 'BEFORE_GATE' },
  { id: '03C_AODAI', code: '03C', label: 'Cửa hàng Áo dài', zone: 'BEFORE_GATE' },
  { id: '03F_VENDING', code: '03F', label: 'Máy bán nước (Trước cổng)', zone: 'BEFORE_GATE' },
  { id: '03D_CUA_NGAN', code: '03D', label: 'Đi xuyên Cửa Ngăn', zone: 'GATE' },
  { id: '03E_TICKET', code: '03E', label: 'Xếp hàng & Quầy vé (Sau cổng)', zone: 'AFTER_GATE' },
  { id: '03G_PHOTO', code: '03G', label: 'Ngọ Môn & Ảnh kỷ niệm', zone: 'AFTER_GATE' },
];

/**
 * PATCH V15.1 — ĐẠI NỘI HUẾ: IMMERSIVE HERITAGE TOUR HUB (SCENES 03A–03F + 03G Photo).
 * - Portaled full-viewport overlay reusing the player's exact ChibiSprite2D avatar & shared /api/economy wallet.
 * - Optional cultural exploration: students can skip renting/buying and still complete 100% of Station 03.
 */
export function Hue03HeritageTourHub({
  playerConfig,
  initialTab = '03A_STREET',
  tourState,
  onTourStateChange,
  onProceedToNgoMon,
  onClose,
}: Hue03HeritageTourHubProps) {
  const token = useSessionStore((s) => s.accessToken);
  const [tab, setTab] = useState<Hue03TourSceneTab>(initialTab);
  const [coins, setCoins] = useState<number>(200);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [previewHatId, setPreviewHatId] = useState<string | null>(tourState.equippedHatId);
  const [previewAoDaiId, setPreviewAoDaiId] = useState<string | null>(tourState.rentedAoDaiId);
  const [previewDir, setPreviewDir] = useState<SpriteDirection2D>('FRONT');
  const [gateDepthProgress, setGateDepthProgress] = useState(0);
  const [gateWalking, setGateWalking] = useState(false);
  const [vendingDropColor, setVendingDropColor] = useState<string | null>(null);
  const [drinkingNotice, setDrinkingNotice] = useState<string | null>(null);
  const [photoFlash, setPhotoFlash] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const syncTourAndWallet = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/economy/hue03/tour-state', {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      const data = await res.json();
      if (data?.ok) {
        if (data.wallet) {
          setCoins(data.wallet.heritageCoins);
          setOwnedIds(data.wallet.ownedItemIds ?? []);
        }
        if (data.tourState) {
          onTourStateChange(data.tourState);
        }
        if (Array.isArray(data.catalog)) {
          setCatalog(data.catalog);
        }
      }
    } catch {
      // Keep UI responsive offline
    }
  }, [onTourStateChange, token]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    void syncTourAndWallet();
  }, [syncTourAndWallet]);

  // Axial depth walk animation through Cửa Ngăn (Scene 03D: straight into archway, shrinking into depth)
  useEffect(() => {
    if (!gateWalking) return;
    let raf = 0;
    const start = performance.now();
    const durationMs = 2400;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      setGateDepthProgress(p);
      if (p < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        setGateWalking(false);
        setNotice({
          ok: true,
          text: 'Em đã đi thẳng qua vòm Cửa Ngăn vào không gian bên trong Kinh thành Huế! Mời em tới Quầy vé (03E).',
        });
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [gateWalking]);

  const hats = catalog.filter((c) => c.category === 'CONICAL_HAT');
  const aodais = catalog.filter((c) => c.category === 'AO_DAI_RENTAL');
  const drinks = catalog.filter((c) => c.category === 'DRINK');

  const activeAoDaiItemId = previewAoDaiId || tourState.rentedAoDaiId;
  const activePreviewOutfitId = activeAoDaiItemId || playerConfig.outfitId;
  const activeHatItemId = previewHatId || tourState.equippedHatId;
  const activePreviewAccessories = Array.from(
    new Set([
      ...playerConfig.accessoryIds.filter((id) => !id.startsWith('hat_non_') && id !== 'acc_non_la'),
      ...(activeHatItemId ? ['acc_non_la', activeHatItemId] : []),
    ]),
  );

  const handleDownloadSouvenirPhoto = () => {
    setPhotoFlash(true);
    window.setTimeout(() => setPhotoFlash(false), 260);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 675;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const bg = new Image();
      bg.crossOrigin = 'anonymous';
      bg.onload = () => {
        ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
        // Imperial warm postcard frame
        ctx.strokeStyle = '#F8CC65';
        ctx.lineWidth = 18;
        ctx.strokeRect(9, 9, canvas.width - 18, canvas.height - 18);

        // Bottom caption ribbon
        ctx.fillStyle = 'rgba(20, 55, 45, 0.86)';
        ctx.fillRect(36, canvas.height - 116, canvas.width - 72, 82);
        ctx.strokeStyle = '#F8CC65';
        ctx.lineWidth = 2;
        ctx.strokeRect(36, canvas.height - 116, canvas.width - 72, 82);

        ctx.fillStyle = '#F8CC65';
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText('KỶ NIỆM ĐẠI NỘI HUẾ · NGỌ MÔN (TRẠM 03)', 60, canvas.height - 76);

        const outfitLabel =
          aodais.find((a) => a.itemId === activeAoDaiItemId)?.name ?? 'Đồng phục học sinh FPT';
        const hatLabel = hats.find((h) => h.itemId === activeHatItemId)?.name;
        ctx.fillStyle = '#FFF9EC';
        ctx.font = '600 18px sans-serif';
        ctx.fillText(
          `Nhà thám hiểm: ${playerConfig.displayName} · Trang phục: ${outfitLabel}${hatLabel ? ` · ${hatLabel}` : ''}`,
          60,
          canvas.height - 46,
        );

        const link = document.createElement('a');
        link.download = `ky-niem-dai-noi-hue-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        setNotice({ ok: true, text: '📸 Đã chụp & tải ảnh lưu niệm Ngọ Môn (0 xu) về thiết bị!' });
      };
      bg.onerror = () => {
        setNotice({ ok: true, text: '📸 Đã chụp ảnh lưu niệm trước Ngọ Môn – Đại Nội Huế (0 xu)!' });
      };
      bg.src = ngoMonPlate;
    } catch {
      setNotice({ ok: true, text: '📸 Đã chụp ảnh lưu niệm trước Ngọ Môn – Đại Nội Huế (0 xu)!' });
    }
  };

  const handleBuyHat = async (item: CatalogItem) => {
    if (!token || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/economy/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
        body: JSON.stringify({ txId: `hat_${item.itemId}_${Date.now()}`, kind: 'SHOP_ITEM', itemId: item.itemId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, text: data.message ?? 'Không thể mua nón lá.' });
      } else {
        await fetch('/api/economy/hue03/equip-hat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          credentials: 'include',
          body: JSON.stringify({ hatItemId: item.itemId }),
        });
        setPreviewHatId(item.itemId);
        setNotice({ ok: true, text: `Đã mua và đội "${item.name}"! Số dư còn ${data.wallet.heritageCoins} xu.` });
        await syncTourAndWallet();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEquipOwnedHat = async (hatItemId: string | null) => {
    if (!token || busy) return;
    setBusy(true);
    try {
      await fetch('/api/economy/hue03/equip-hat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
        body: JSON.stringify({ hatItemId }),
      });
      setPreviewHatId(hatItemId);
      setNotice({ ok: true, text: hatItemId ? 'Đã trang bị nón lá lên nhân vật!' : 'Đã cất nón lá.' });
      await syncTourAndWallet();
    } finally {
      setBusy(false);
    }
  };

  const handleRentAoDai = async (item: CatalogItem) => {
    if (!token || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/economy/hue03/rent-aodai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
        body: JSON.stringify({
          txId: `rent_${item.itemId}_${Date.now()}`,
          itemId: item.itemId,
          originalOutfitId: playerConfig.outfitId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, text: data.message ?? 'Không thể thuê áo dài.' });
      } else {
        setPreviewAoDaiId(item.itemId);
        setNotice({
          ok: true,
          text: `Đã thuê "${item.name}"! Trang phục được giữ nguyên suốt chuyến tham quan Đại Nội.`,
        });
        await syncTourAndWallet();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReturnAoDai = async () => {
    if (!token || busy) return;
    setBusy(true);
    try {
      await fetch('/api/economy/hue03/return-aodai', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      setPreviewAoDaiId(null);
      setNotice({ ok: true, text: 'Đã trả áo dài thuê và khôi phục nguyên vẹn đồng phục FPT School Huế!' });
      await syncTourAndWallet();
    } finally {
      setBusy(false);
    }
  };

  const handleClaimFreeTicket = async () => {
    if (!token || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/economy/hue03/claim-ticket', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      const data = await res.json();
      if (data?.ok) {
        setNotice({
          ok: true,
          text: data.alreadyClaimed
            ? `Em đã có vé học tập (${data.tourState.ticketCode}) trong Hộ chiếu, không cần nhận lại!`
            : `Đã nhận Vé học tập Đại Nội Huế miễn phí (${data.tourState.ticketCode})!`,
        });
        await syncTourAndWallet();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleBuyDrink = async (item: CatalogItem) => {
    if (!token || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/economy/hue03/buy-drink', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
        body: JSON.stringify({ txId: `drink_${item.itemId}_${Date.now()}`, itemId: item.itemId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, text: data.message ?? 'Không đủ xu để mua đồ uống.' });
      } else {
        setVendingDropColor(item.previewColor);
        window.setTimeout(() => setVendingDropColor(null), 1100);
        setNotice({ ok: true, text: `Chai "${item.name}" đã rơi xuống ngăn nhận và lưu vào túi đồ!` });
        await syncTourAndWallet();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUseDrink = async (itemId: string, name: string) => {
    if (!token || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/economy/hue03/use-drink', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
        body: JSON.stringify({ itemId }),
      });
      const data = await res.json();
      if (data?.ok) {
        setDrinkingNotice(`Đã uống ${name} mát lạnh và bỏ vỏ chai đúng nơi quy định!`);
        window.setTimeout(() => setDrinkingNotice(null), 2600);
        await syncTourAndWallet();
      }
    } finally {
      setBusy(false);
    }
  };

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hành trình tham quan Đại Nội Huế — Khu dịch vụ và Quầy vé"
      data-testid="hue03-heritage-tour-hub"
      className="fixed inset-0 z-[105] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#FFF9EC] text-[#243A36]"
    >
      {/* Top Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#DFCCA3] bg-[#1E4B3E] px-4 py-2.5 text-[#FFF9EC] sm:px-6">
        <div>
          <p className="text-xs font-bold text-[#F8CC65]">TRẠM 03 · ĐẠI NỘI HUẾ · TRẢI NGHIỆM THAM QUAN 2D</p>
          <h2 className="font-display text-lg font-black sm:text-xl">Phố dịch vụ · Cửa Ngăn · Quầy vé Đại Nội</h2>
        </div>
        <div className="flex items-center gap-2">
          <span
            data-testid="hue03-tour-coins"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#F8CC65]/60 bg-[#14372D] px-3.5 text-sm font-black text-[#F8CC65]"
          >
            <Coins className="h-4 w-4" />
            <span>{coins} Xu Di sản</span>
          </span>
          <button
            type="button"
            onClick={onProceedToNgoMon}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#F8CC65] px-3.5 text-sm font-black text-[#1E3B33] hover:bg-[#F5BF45]"
          >
            <span>Vào Ngọ Môn làm nhiệm vụ</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng khu tham quan"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-white/15 hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Scene Sequence Strip (03A -> 03G) */}
      <nav className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-[#E7D8B6] bg-[#FFF4DC] px-4 py-2 sm:px-6">
        {SCENE_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            data-testid={`hue03-tour-tab-${t.code}`}
            onClick={() => setTab(t.id)}
            className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition sm:text-sm ${
              tab === t.id
                ? 'bg-[#1E4B3E] text-[#FFFDF5] shadow-sm'
                : 'border border-[#DFCCA3] bg-white text-[#243A36] hover:bg-[#FAF0D7]'
            }`}
          >
            <span className="rounded bg-[#F8CC65]/30 px-1.5 py-0.5 text-[10px] font-black">{t.code}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {/* Workspace Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-6xl space-y-4">
          {notice && (
            <div
              className={`rounded-2xl border px-4 py-3 text-sm font-bold ${
                notice.ok
                  ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534]'
                  : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* SCENE 03A — Phố dịch vụ mô phỏng trước Cửa Ngăn */}
          {tab === '03A_STREET' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#DFCCA3] bg-[#FFF8E8] p-4">
                <p className="text-xs font-black tracking-wide text-[#9C2824] uppercase">
                  Khu dịch vụ văn hóa mô phỏng phục vụ học tập (không phải tọa độ GIS thương mại)
                </p>
                <p className="mt-1 text-base font-medium text-[#355349]">
                  Chào mừng em tới không gian trước <strong>Cửa Ngăn</strong>! Em có thể ghé thử nón bài thơ, thuê áo dài truyền thống, mua nước mát hoặc đi thẳng qua Cửa Ngăn tới Quầy vé miễn phí để khám phá Đại Nội Huế.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { tab: '03B_HATS' as const, icon: ShoppingBag, title: '03B · Cửa hàng Nón lá Huế', desc: 'Thử trực tiếp nón lá truyền thống, nón bài thơ & nón vẽ hoa sen.' },
                  { tab: '03C_AODAI' as const, icon: Shirt, title: '03C · Cửa hàng Thuê Áo dài', desc: 'Phòng thử 7 mẫu áo dài nam/nữ xoay 3 góc nhìn, giữ nguyên khuôn mặt.' },
                  { tab: '03F_VENDING' as const, icon: CupSoda, title: '03F · Máy bán nước tự động (Trước Cửa Ngăn)', desc: 'Chọn nước suối, nước khoáng hoặc nước trái cây bằng Xu Di sản trước khi qua cổng.' },
                  { tab: '03D_CUA_NGAN' as const, icon: DoorOpen, title: '03D · Đi thẳng qua Cửa Ngăn', desc: 'Tiến vào vòm gạch cổ theo chiều sâu để bước vào bên trong Kinh thành.' },
                  { tab: '03E_TICKET' as const, icon: Ticket, title: '03E · Xếp hàng & Quầy vé (Sau Cửa Ngăn)', desc: 'Xếp hàng văn minh, nhận Vé học tập miễn phí (0 xu) và tìm hiểu quy tắc di tích.' },
                  { tab: '03G_PHOTO' as const, icon: Camera, title: '03G · Chụp ảnh lưu niệm (0 xu)', desc: 'Lưu lại khoảnh khắc cùng trang phục đang mặc trước Ngọ Môn.' },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.tab}
                      type="button"
                      onClick={() => setTab(card.tab)}
                      className="flex cursor-pointer flex-col justify-between rounded-2xl border-2 border-[#E7D8B6] bg-white p-5 text-left shadow-sm transition hover:border-[#1E4B3E] hover:shadow-md"
                    >
                      <div>
                        <Icon className="h-7 w-7 text-[#1E4B3E]" />
                        <h3 className="mt-2 font-display text-lg font-black text-[#1E3B33]">{card.title}</h3>
                        <p className="mt-1 text-sm text-[#4B625A]">{card.desc}</p>
                      </div>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-black text-[#9C2824]">
                        Khám phá ngay <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SCENE 03B — Cửa hàng Nón lá Huế */}
          {tab === '03B_HATS' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-[#E7D8B6] bg-[#FFF8E8] p-6 lg:col-span-4">
                <p className="text-xs font-black text-[#1E4B3E] uppercase">Thử trực tiếp trên nhân vật của em</p>
                <div className="my-4">
                  <ChibiSprite2D
                    gender={playerConfig.gender}
                    direction={previewDir}
                    outfitId={activePreviewOutfitId}
                    accessoryIds={activePreviewAccessories}
                    skinToneId={playerConfig.skinToneId}
                    hairColorId={playerConfig.hairColorId}
                    faceId={playerConfig.faceId}
                    sizePx={190}
                    showShadow
                  />
                </div>
                <div className="flex gap-2">
                  {(['FRONT', 'RIGHT', 'BACK'] as SpriteDirection2D[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setPreviewDir(d)}
                      className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                        previewDir === d ? 'bg-[#1E4B3E] text-white' : 'bg-white text-[#243A36]'
                      }`}
                    >
                      {d === 'FRONT' ? 'Mặt trước' : d === 'RIGHT' ? 'Góc nghiêng' : 'Mặt sau'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 lg:col-span-8">
                {hats.map((item) => {
                  const owned = ownedIds.includes(item.itemId);
                  const equipped = tourState.equippedHatId === item.itemId;
                  return (
                    <div
                      key={item.itemId}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#E7D8B6] bg-white p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-5 w-5 rounded-full border border-black/15"
                            style={{ backgroundColor: item.previewColor }}
                          />
                          <h3 className="font-display text-lg font-black">{item.name}</h3>
                          <span className="rounded-lg bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-black text-[#92400E]">
                            {item.priceCoins} xu
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#355349]">{item.description}</p>
                        {item.culturalNote && (
                          <p className="mt-1 text-xs font-semibold text-[#1E4B3E]">
                            💡 Văn hóa Huế: {item.culturalNote}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewHatId(item.itemId)}
                          className="min-h-[40px] cursor-pointer rounded-xl border border-[#DFCCA3] bg-[#FFF8E8] px-3.5 text-xs font-extrabold"
                        >
                          Thử nón
                        </button>
                        {owned ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleEquipOwnedHat(equipped ? null : item.itemId)}
                            className="min-h-[40px] cursor-pointer rounded-xl bg-[#1E4B3E] px-4 text-xs font-extrabold text-white"
                          >
                            {equipped ? 'Đang đội (Cất)' : 'Trang bị'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleBuyHat(item)}
                            className="min-h-[40px] cursor-pointer rounded-xl bg-[#B45309] px-4 text-xs font-extrabold text-white hover:bg-[#92400E]"
                          >
                            Mua ({item.priceCoins} xu)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SCENE 03C — Cửa hàng Thuê Áo dài (7 mẫu + phòng thử 3 góc nhìn) */}
          {tab === '03C_AODAI' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-[#E7D8B6] bg-[#FFF8E8] p-6 lg:col-span-4">
                <p className="text-xs font-black text-[#1E4B3E] uppercase">
                  Phòng thử Áo dài — Giữ nguyên khuôn mặt & kiểu tóc
                </p>
                <div className="my-4">
                  <ChibiSprite2D
                    gender={playerConfig.gender}
                    direction={previewDir}
                    outfitId={activePreviewOutfitId}
                    accessoryIds={activePreviewAccessories}
                    skinToneId={playerConfig.skinToneId}
                    hairColorId={playerConfig.hairColorId}
                    faceId={playerConfig.faceId}
                    sizePx={195}
                    showShadow
                  />
                </div>
                <div className="flex gap-2">
                  {(['FRONT', 'RIGHT', 'BACK'] as SpriteDirection2D[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setPreviewDir(d)}
                      className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                        previewDir === d ? 'bg-[#1E4B3E] text-white' : 'bg-white text-[#243A36]'
                      }`}
                    >
                      {d === 'FRONT' ? 'Mặt trước' : d === 'RIGHT' ? 'Góc nghiêng' : 'Mặt sau'}
                    </button>
                  ))}
                </div>
                {tourState.rentedAoDaiId && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleReturnAoDai()}
                    className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#9C2824] bg-white px-4 text-xs font-extrabold text-[#9C2824] hover:bg-[#FEF2F2]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Trả áo dài & về đồng phục FPT</span>
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:col-span-8">
                {aodais.map((item) => {
                  const rented = tourState.rentedAoDaiId === item.itemId;
                  return (
                    <div
                      key={item.itemId}
                      className="flex flex-col justify-between rounded-2xl border-2 border-[#E7D8B6] bg-white p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-display text-base font-black">
                            <i
                              className="h-4 w-4 rounded-full border border-black/15"
                              style={{ backgroundColor: item.previewColor }}
                            />
                            {item.name}
                          </span>
                          <span className="rounded-lg bg-[#FEF3C7] px-2 py-0.5 text-xs font-black text-[#92400E]">
                            {item.priceCoins} xu
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#355349]">{item.description}</p>
                        {item.culturalNote && (
                          <p className="mt-1 text-[11px] font-semibold text-[#1E4B3E]">💡 {item.culturalNote}</p>
                        )}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewAoDaiId(item.itemId)}
                          className="min-h-[38px] flex-1 cursor-pointer rounded-xl border border-[#DFCCA3] bg-[#FFF8E8] text-xs font-extrabold"
                        >
                          Thử đồ
                        </button>
                        <button
                          type="button"
                          disabled={busy || rented}
                          onClick={() => void handleRentAoDai(item)}
                          className={`min-h-[38px] flex-1 rounded-xl text-xs font-extrabold ${
                            rented
                              ? 'bg-[#DCFCE7] text-[#166534]'
                              : 'cursor-pointer bg-[#1E4B3E] text-white hover:bg-[#163B30]'
                          }`}
                        >
                          {rented ? '✓ Đang mặc' : `Thuê (${item.priceCoins} xu)`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SCENE 03D — Đi thẳng vào vòm Cửa Ngăn theo chiều sâu */}
          {tab === '03D_CUA_NGAN' && (
            <div className="space-y-4">
              <div className="relative aspect-[16/9] max-h-[56vh] w-full overflow-hidden rounded-3xl border-2 border-[#DFCCA3] shadow-xl">
                <img
                  src={cuaNganPlate}
                  alt="Cổng vòm gạch cổ Cửa Ngăn dẫn vào Kinh thành Huế"
                  className="h-full w-full object-cover"
                />
                {/* Archway depth tunnel dimming as student walks straight inside */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity"
                  style={{
                    backgroundColor: '#140E0A',
                    opacity: gateDepthProgress > 0.4 && gateDepthProgress < 0.9 ? 0.36 : 0,
                  }}
                />
                {/* Student walking STRAIGHT INTO depth (BACK facing, shrinking naturally with perspective) */}
                <div
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-full transition-all duration-75"
                  style={{
                    top: `${88 - gateDepthProgress * 34}%`,
                    transform: `translate(-50%, -100%) scale(${(1.05 - gateDepthProgress * 0.52).toFixed(2)})`,
                  }}
                >
                  <ChibiSprite2D
                    gender={playerConfig.gender}
                    direction="BACK"
                    animState={gateWalking ? 'WALK' : 'IDLE'}
                    outfitId={activePreviewOutfitId}
                    accessoryIds={activePreviewAccessories}
                    skinToneId={playerConfig.skinToneId}
                    hairColorId={playerConfig.hairColorId}
                    faceId={playerConfig.faceId}
                    sizePx={148}
                    showShadow
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFCCA3] bg-white p-4">
                <p className="text-sm font-semibold text-[#355349]">
                  <strong>Cửa Ngăn (Cửa Thể Nhơn):</strong> Nhân vật đi thẳng trục qua cầu đá và vòm gạch cổ vào không gian bên trong Kinh thành Huế.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={gateWalking}
                    onClick={() => {
                      setGateDepthProgress(0);
                      setGateWalking(true);
                    }}
                    className="min-h-[44px] cursor-pointer rounded-xl bg-[#1E4B3E] px-5 text-sm font-black text-white hover:bg-[#163B30]"
                  >
                    {gateWalking ? 'Đang đi qua vòm cổng...' : 'Đi thẳng qua Cửa Ngăn'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('03E_TICKET')}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-[#1E4B3E] bg-[#EEF8F3] px-4 text-sm font-extrabold text-[#1E4B3E]"
                  >
                    Tới Quầy vé →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SCENE 03E — Khu vực xếp hàng mô phỏng & Quầy vé (SAU KHI ĐI QUA CỬA NGĂN — V21.0 §15–16) */}
          {tab === '03E_TICKET' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border-2 border-[#E7D8B6] bg-white p-6 space-y-4">
                <div className="inline-flex items-center gap-2 rounded-xl bg-[#EEF8F3] px-3 py-1.5 text-xs font-black text-[#1E4B3E]">
                  <Ticket className="h-4 w-4" />
                  <span>SAU CỬA NGĂN · KHU XẾP HÀNG & QUẦY VÉ ĐẠI NỘI</span>
                </div>
                <div className="rounded-2xl border border-[#DFCCA3] bg-[#FFFDF7] p-3 text-xs font-semibold text-[#355349]">
                  🚶 Hàng xếp vé trật tự (mô phỏng): Khách 1 → Khách 2 → <strong>{playerConfig.displayName}</strong> (Đến lượt ngay tại quầy, không chen lấn).
                </div>
                <p className="text-lg font-bold text-[#1E3B33]">
                  “Chào em! Hãy nhận vé tham quan để bắt đầu hành trình khám phá Đại Nội Huế.”
                </p>
                <p className="text-sm text-[#4B625A]">
                  Học sinh THCS luôn được cấp <strong>Vé học tập miễn phí (0 xu)</strong> và chỉ cần nhận 1 lần duy nhất cho toàn bộ lượt tham quan Đại Nội. Vé điện tử dùng trong trò chơi học tập, không phải vé tham quan ngoài đời thực.
                </p>
                <button
                  type="button"
                  data-testid="hue03-claim-free-ticket-btn"
                  disabled={busy}
                  onClick={() => void handleClaimFreeTicket()}
                  className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-2xl bg-[#1E4B3E] px-6 text-sm font-black text-white hover:bg-[#163B30]"
                >
                  <CheckCircle2 className="h-5 w-5 text-[#F8CC65]" />
                  <span>
                    {tourState.ticketClaimed
                      ? 'Đã nhận Vé học tập (0 xu)'
                      : 'Nhận Vé học tập miễn phí (0 xu)'}
                  </span>
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-3xl border-2 border-dashed border-[#D5A64A] bg-[#FFF8E1] p-6">
                <div>
                  <p className="text-xs font-black tracking-widest text-[#9C2824] uppercase">
                    VÉ THAM QUAN HỌC TẬP · TRONG GAME
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-black text-[#1E3B33]">
                    ĐẠI NỘI HUẾ — NGỌ MÔN
                  </h3>
                  <div className="mt-4 space-y-1.5 text-sm font-semibold text-[#355349]">
                    <p>Học sinh: <strong>{playerConfig.displayName}</strong></p>
                    <p>Mã vé: <strong>{tourState.ticketCode ?? 'Chưa phát hành'}</strong></p>
                    <p>
                      Trạng thái:{' '}
                      <strong className={tourState.ticketClaimed ? 'text-[#15803D]' : 'text-[#B45309]'}>
                        {tourState.ticketClaimed ? 'Hợp lệ · Đã lưu Hộ chiếu' : 'Chưa nhận vé'}
                      </strong>
                    </p>
                  </div>
                </div>
                <p className="mt-4 rounded-xl bg-white/80 p-3 text-xs font-semibold text-[#1E4B3E]">
                  🌿 Quy tắc ứng xử di tích: Giữ trật tự, mặc trang phục lịch sự, không chạm vẽ lên hiện vật cổ và bỏ rác đúng nơi quy định.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 03F — Máy bán nước tự động 2D */}
          {tab === '03F_VENDING' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-3xl border-4 border-[#1E4B3E] bg-[#E2F2EC] p-5 shadow-lg lg:col-span-7">
                <div className="flex items-center justify-between border-b-2 border-[#1E4B3E]/20 pb-3">
                  <h3 className="font-display text-lg font-black text-[#1E4B3E]">MÁY BÁN NƯỚC TỰ ĐỘNG</h3>
                  <span className="rounded-lg bg-[#1E4B3E] px-2.5 py-1 font-mono text-xs font-bold text-[#F8CC65]">
                    SỐ DƯ: {coins} XU
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {drinks.map((d) => (
                    <div
                      key={d.itemId}
                      className="flex flex-col justify-between rounded-2xl border-2 border-[#B7DFCE] bg-white p-3.5 text-center"
                    >
                      <div>
                        <div
                          className="mx-auto flex h-14 w-10 items-center justify-center rounded-xl border-2 border-black/10 text-white shadow-inner"
                          style={{ backgroundColor: d.previewColor }}
                        >
                          <CupSoda className="h-6 w-6" />
                        </div>
                        <p className="mt-2 text-sm font-black">{d.name}</p>
                        <p className="text-xs font-extrabold text-[#B45309]">{d.priceCoins} xu</p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleBuyDrink(d)}
                        className="mt-3 min-h-[38px] w-full cursor-pointer rounded-xl bg-[#1E4B3E] text-xs font-extrabold text-white hover:bg-[#163B30]"
                      >
                        Chọn mua
                      </button>
                    </div>
                  ))}
                </div>
                {/* Dispenser pickup tray with bottle drop animation */}
                <div className="mt-4 flex h-14 items-center justify-center rounded-2xl border-2 border-[#1E4B3E]/40 bg-[#14372D] text-xs font-bold text-[#D9EFE6]">
                  {vendingDropColor ? (
                    <span
                      className="inline-flex animate-bounce items-center gap-1.5 rounded-xl px-3 py-1 text-white"
                      style={{ backgroundColor: vendingDropColor }}
                    >
                      <CupSoda className="h-4 w-4" /> Chai nước đã rơi xuống ngăn nhận!
                    </span>
                  ) : (
                    <span>Ngăn nhận chai nước tự động</span>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border-2 border-[#E7D8B6] bg-white p-5 space-y-3 lg:col-span-5">
                <h3 className="font-display text-lg font-black">Đồ uống trong túi đồ</h3>
                {drinkingNotice && (
                  <div className="rounded-xl bg-[#EEF9F3] p-3 text-xs font-bold text-[#166534]">
                    ✨ {drinkingNotice}
                  </div>
                )}
                {Object.keys(tourState.drinks).length === 0 ? (
                  <p className="text-sm text-[#58726B]">
                    Túi đồ chưa có nước uống. Việc mua nước hoàn toàn tự nguyện, không ảnh hưởng tới nhiệm vụ học tập.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {Object.entries(tourState.drinks).map(([itemId, qty]) => {
                      const info = drinks.find((x) => x.itemId === itemId);
                      return (
                        <div
                          key={itemId}
                          className="flex items-center justify-between rounded-xl border border-[#EFE3C8] bg-[#FFFDF7] px-3 py-2"
                        >
                          <span className="text-sm font-bold">
                            {info?.name ?? itemId} × {qty}
                          </span>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUseDrink(itemId, info?.name ?? 'nước mát')}
                            className="min-h-[36px] cursor-pointer rounded-xl bg-[#0EA5E9] px-3 text-xs font-extrabold text-white"
                          >
                            Uống ngay
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SCENE 03G — Chụp ảnh lưu niệm kỹ thuật số (0 xu) */}
          {tab === '03G_PHOTO' && (
            <div className="space-y-4">
              <div className="relative aspect-[16/9] max-h-[56vh] w-full overflow-hidden rounded-3xl border-4 border-[#F8CC65] shadow-xl">
                <img
                  src={ngoMonPlate}
                  alt="Chụp ảnh lưu niệm trước Ngọ Môn – Đại Nội Huế"
                  className="h-full w-full object-cover"
                />
                {photoFlash && <div className="absolute inset-0 bg-white/80 transition-opacity" />}
                <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2">
                  <ChibiSprite2D
                    gender={playerConfig.gender}
                    direction="FRONT"
                    animState="IDLE"
                    outfitId={activePreviewOutfitId}
                    accessoryIds={activePreviewAccessories}
                    skinToneId={playerConfig.skinToneId}
                    hairColorId={playerConfig.hairColorId}
                    faceId={playerConfig.faceId}
                    sizePx={176}
                    showShadow
                    label={playerConfig.displayName}
                  />
                </div>
                <div className="absolute bottom-3 left-4 rounded-xl bg-[#14372D]/85 px-3 py-1.5 text-xs font-bold text-[#F8CC65]">
                  Kỷ niệm Đại Nội Huế · {playerConfig.displayName}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFCCA3] bg-white p-4">
                <p className="text-sm font-semibold text-[#355349]">
                  Chụp ảnh lưu niệm kỹ thuật số hoàn toàn miễn phí (<strong>0 xu</strong>) cùng trang phục và nón lá em đang mặc!
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="hue03-capture-photo-btn"
                    onClick={() => {
                      setPhotoFlash(true);
                      window.setTimeout(() => setPhotoFlash(false), 260);
                      setNotice({ ok: true, text: '📸 Đã chụp ảnh lưu niệm trước Ngọ Môn – Đại Nội Huế (0 xu)!' });
                    }}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#1E4B3E] bg-[#EEF8F3] px-4 text-sm font-black text-[#1E4B3E]"
                  >
                    <Sparkles className="h-4 w-4 text-[#B77014]" />
                    <span>Chụp ảnh kỷ niệm (0 xu)</span>
                  </button>
                  <button
                    type="button"
                    data-testid="hue03-download-photo-btn"
                    onClick={handleDownloadSouvenirPhoto}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#1E4B3E] px-5 text-sm font-black text-white hover:bg-[#163B30]"
                  >
                    <span>Tải ảnh lưu niệm (PNG)</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}