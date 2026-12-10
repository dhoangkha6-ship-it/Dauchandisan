import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Monitor,
  Shirt,
  ShoppingBag,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ROUTE_REGISTRY, ROUTES } from '../../constants/routes';
import { PagePlaceholder, type RelatedLink } from '../../components/common/PagePlaceholder';
import { MissionPanel } from '../../components/game/MissionPanel';
import { DialogueBox } from '../../components/game/DialogueBox';
import { HeritageStationShell } from '../../heritage';
import {
  ACCESSORY_CATALOG,
  OUTFIT_CATALOG,
} from '../../features/character/config/characterCatalog';
import { teacherApi, type StudentHubSnapshot } from '../../features/teacher/teacherApi';
import { useCharacterStore } from '../../stores/characterStore';
import { usePassportStore } from '../../stores/passportStore';
import { useUIStore, type GraphicsQuality } from '../../stores/uiStore';
import { useSessionStore } from '../../stores/sessionStore';
import { useWalletStore } from '../../stores/walletStore';
import { GrandJourneyCompletionPanel } from '../../features/passport/GrandJourneyCompletionPanel';
import { NotificationBell } from '../../components/common/NotificationBell';
import { WalletHudAndModal } from '../../features/economy/WalletHudAndModal';
import { HeritageItemArtwork } from '../../features/economy/HeritageCoinIcon';

function getRouteMeta(code: string) {
  const found = ROUTE_REGISTRY.find((r) => r.code === code);
  if (!found) {
    throw new Error(`Missing route metadata for code ${code}`);
  }
  return found;
}

const STUDENT_FLOW_LINKS: RelatedLink[] = [
  { code: 'S01', label: 'Tạo nhân vật', to: ROUTES.STUDENT_CHARACTER },
  { code: 'S02', label: 'FPT School Huế', to: ROUTES.STUDENT_SCHOOL },
  { code: 'S03', label: 'Thư viện', to: ROUTES.STUDENT_LIBRARY },
  { code: 'S04', label: 'Bản đồ Việt Nam', to: ROUTES.STUDENT_WORLD_MAP },
  { code: 'S05', label: 'Bản đồ Huế', to: ROUTES.STUDENT_MAP_HUE },
  { code: 'S06', label: 'Trạm 01 · Mật mã vùng đất cổ', to: '/student/heritage/HUE-01' },
  { code: 'S06', label: 'Trạm 02 · Theo dòng lịch sử', to: '/student/heritage/HUE-02' },
  { code: 'S06', label: 'Trạm 03 · Giải mã Hoàng thành', to: '/student/heritage/HUE-03' },
  { code: 'S09', label: 'Túi đồ', to: ROUTES.STUDENT_INVENTORY },
  { code: 'S10', label: 'Hộ chiếu', to: ROUTES.STUDENT_PASSPORT },
  { code: 'S11', label: 'Nhật ký', to: ROUTES.STUDENT_JOURNAL },
  { code: 'S12', label: 'Hành trình được giao', to: ROUTES.STUDENT_ASSIGNMENTS },
  { code: 'S13', label: 'Thành tích', to: ROUTES.STUDENT_ACHIEVEMENTS },
  { code: 'S14', label: 'Cài đặt', to: ROUTES.STUDENT_SETTINGS },
];

function StudentRoutePlaceholder({
  code,
  backTo,
  backLabel,
  paramId,
  extra,
}: {
  code: string;
  backTo: string;
  backLabel: string;
  paramId?: string;
  extra?: React.ReactNode;
}) {
  const meta = getRouteMeta(code);
  const titleWithParam = paramId ? `${meta.name} (${paramId})` : meta.name;

  return (
    <PagePlaceholder
      moduleCode={meta.code}
      moduleName={titleWithParam}
      purpose={meta.purpose}
      phaseTarget={meta.phaseTarget}
      sceneId={meta.sceneId}
      backTo={backTo}
      backLabel={backLabel}
      surface={meta.layout === 'game' ? 'parchment' : 'paper'}
      assetRequired={meta.assetRequired}
      relatedLinks={STUDENT_FLOW_LINKS.filter((l) => l.code !== code).slice(0, 7)}
      extra={extra}
    />
  );
}

export function StudentCharacterPage() {
  return (
    <StudentRoutePlaceholder
      code="S01"
      backTo={ROUTES.HOME}
      backLabel="Về trang mở đầu (P00)"
    />
  );
}

export function StudentSchoolPage() {
  return (
    <StudentRoutePlaceholder
      code="S02"
      backTo={ROUTES.STUDENT_CHARACTER}
      backLabel="Về tạo nhân vật (S01)"
      extra={
        <DialogueBox
          speakerName="Khung DialogueBox (Kỹ thuật)"
          speakerRole="PHASE 01 Placeholder"
          text="CONTENT PENDING — Kịch bản nhiệm vụ mở đầu tại FPT School Huế sẽ được tích hợp ở PHASE 05."
        />
      }
    />
  );
}

export function StudentLibraryPage() {
  return (
    <StudentRoutePlaceholder
      code="S03"
      backTo={ROUTES.STUDENT_SCHOOL}
      backLabel="Về FPT School Huế (S02)"
    />
  );
}

export function StudentWorldMapPage() {
  return (
    <StudentRoutePlaceholder
      code="S04"
      backTo={ROUTES.STUDENT_LIBRARY}
      backLabel="Về Thư viện (S03)"
    />
  );
}

export function StudentHueMapPage() {
  return (
    <StudentRoutePlaceholder
      code="S05"
      backTo={ROUTES.STUDENT_WORLD_MAP}
      backLabel="Về Bản đồ Việt Nam (S04)"
    />
  );
}

export function StudentHeritagePage() {
  return <HeritageStationShell />;
}

export function StudentMissionPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <StudentRoutePlaceholder
      code="S07"
      paramId={id}
      backTo="/student/heritage/HUE-01"
      backLabel="Về Không gian di sản (S06)"
      extra={<MissionPanel stageCode="K1" title={`Khung MissionPanel — ${id ?? 'DRAFT'}`} />}
    />
  );
}

export function StudentResultPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <StudentRoutePlaceholder
      code="S08"
      paramId={id}
      backTo={ROUTES.STUDENT_MAP_HUE}
      backLabel="Về Bản đồ Huế (S05)"
    />
  );
}

/* ============================================================================
 * PHASE 13 — LIVE STUDENT HUB PAGES (S09, S11, S12, S13, S14)
 * ========================================================================== */

function StudentHubShell({
  code,
  title,
  subtitle,
  children,
}: {
  code: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#f4ebd8] px-4 py-8 text-[#17322b]">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-[#d4a446] bg-[#fffcf4] p-5 shadow-md">
          <div>
            <span className="rounded-lg bg-[#184f40] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#f7dca0]">
              STUDENT HUB · {code}
            </span>
            <h1 className="mt-1 font-display text-2xl font-black">{title}</h1>
            <p className="mt-0.5 text-xs text-[#4b625a]">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <WalletHudAndModal compact />
            <NotificationBell />
            <Link
              to={ROUTES.STUDENT_MAP_HUE}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Về Bản đồ Huế</span>
            </Link>
            <Link
              to={ROUTES.STUDENT_PASSPORT}
              className="rounded-xl border border-[#c69943] bg-white px-4 py-2 text-xs font-extrabold text-[#6c4812]"
            >
              Hộ chiếu Di sản
            </Link>
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}

/** S09 — Student Inventory, Purchased Souvenirs & Equipped Character Loadout */
export function StudentInventoryPage() {
  const token = useSessionStore((s) => s.accessToken);
  const displayName = useCharacterStore((s) => s.displayName);
  const outfitId = useCharacterStore((s) => s.outfitId);
  const accessories = useCharacterStore((s) => s.accessories);
  const {
    shopItems,
    refreshShop,
    equipShopItem,
    setShopModalOpen,
    setSideQuestModalOpen,
  } = useWalletStore();
  const [equipMessage, setEquipMessage] = useState<string | null>(null);
  const [equippingId, setEquippingId] = useState<string | null>(null);

  useEffect(() => {
    void refreshShop(token);
  }, [token, refreshShop]);

  const outfit = OUTFIT_CATALOG.find((o) => o.id === outfitId) ?? OUTFIT_CATALOG[0];
  const ownedShopItems = (shopItems ?? []).filter((item) => item.owned);

  const handleToggleEquip = async (itemId: string, currentlyEquipped: boolean) => {
    setEquippingId(itemId);
    setEquipMessage(null);
    const res = await equipShopItem(token, itemId, !currentlyEquipped);
    setEquippingId(null);
    setEquipMessage(
      res.ok
        ? currentlyEquipped
          ? 'Đã tháo vật phẩm khỏi nhân vật.'
          : 'Đã trang bị vật phẩm lên nhân vật!'
        : res.message ?? 'Không thể cập nhật trang bị.',
    );
  };

  return (
    <StudentHubShell
      code="S09"
      title="Túi đồ & Cửa hàng Di sản"
      subtitle="Quản lý trang phục, phụ kiện, vật phẩm lưu niệm đã sưu tầm bằng Xu Di sản."
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFCCA3] bg-[#FFF8E8] px-4 py-3">
        <div>
          <p className="text-sm font-black text-[#17322b]">Cửa hàng Lưu niệm Di sản & Nhiệm vụ phụ</p>
          <p className="text-xs text-[#4e645d]">
            Dùng Xu Di sản để sưu tầm Áo dài tím Huế, Nón lá, Đèn lồng và mở khóa phương tiện tham quan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="inventory-open-sidequests-btn"
            onClick={() => setSideQuestModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#18594b] bg-white px-3.5 py-2 text-xs font-extrabold text-[#18594b] hover:bg-[#ecfdf5]"
          >
            <BookOpenCheck className="h-3.5 w-3.5" />
            <span>Nhiệm vụ phụ kiếm xu</span>
          </button>
          <button
            type="button"
            data-testid="inventory-open-shop-btn"
            onClick={() => setShopModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#B45309] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#92400E]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Mở Cửa hàng Di sản</span>
          </button>
        </div>
      </div>

      {equipMessage && (
        <div className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] px-4 py-2 text-xs font-bold text-[#166534]">
          {equipMessage}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-[#184f40] font-extrabold text-sm">
            <Shirt className="h-4 w-4" />
            <span>Trang phục đang mặc · {displayName || 'Nhà thám hiểm'}</span>
          </div>
          <p className="mt-2 font-display text-lg font-black text-[#17322b]">{outfit.label}</p>
          <p className="mt-1 text-xs text-[#4e645d]">{outfit.description}</p>
          <Link
            to={ROUTES.STUDENT_CHARACTER}
            className="mt-4 inline-flex rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8]"
          >
            Chỉnh sửa tại Xưởng nhân vật (S01)
          </Link>
        </div>

        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-[#184f40]">
            Phụ kiện đồng hành ({accessories.length})
          </h2>
          <div className="mt-3 space-y-2">
            {ACCESSORY_CATALOG.map((acc) => {
              const equipped = accessories.includes(acc.id);
              return (
                <div
                  key={acc.id}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                    equipped ? 'border-[#34a87e] bg-[#ecfdf5] font-bold text-[#145341]' : 'border-[#e7dcc5] bg-[#fdfaf2] text-[#60726b]'
                  }`}
                >
                  <span>{acc.label}</span>
                  <span>{equipped ? '✓ Đang mang' : 'Có sẵn trong tủ'}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Owned Heritage Economy Items */}
      <section className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#184f40]">
            Vật phẩm Di sản đã sở hữu ({ownedShopItems.length})
          </h2>
          <span className="text-xs font-semibold text-[#526860]">
            Không tự động mặc khi mua — chọn Trang bị bất cứ lúc nào
          </span>
        </div>

        {ownedShopItems.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#DFCCA3] bg-[#FFFDF7] p-6 text-center text-xs text-[#526860]">
            Bạn chưa sưu tầm vật phẩm nào từ Cửa hàng Di sản. Hãy mở Cửa hàng Di sản để xem Áo dài tím Huế, Nón lá và vật phẩm lưu niệm nhé!
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ownedShopItems.map((item) => {
              const cosmeticId = item.avatarCosmeticId ?? null;
              const isEquipped =
                item.equipped ||
                (item.equipSlot === 'OUTFIT' && cosmeticId !== null && outfitId === cosmeticId) ||
                (item.equipSlot === 'ACCESSORY' &&
                  cosmeticId !== null &&
                  accessories.includes(cosmeticId));
              const canEquip = item.equipSlot === 'OUTFIT' || item.equipSlot === 'ACCESSORY';

              return (
                <div
                  key={item.itemId}
                  className="flex flex-col justify-between rounded-2xl border border-[#E7D8B6] bg-[#FFFCF5] p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#EFE3C8] bg-white p-1.5">
                      <HeritageItemArtwork
                        iconKey={item.iconKey ?? item.itemId}
                        category={item.category}
                        previewColor={item.previewColor}
                        size="sm"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#17322b]">{item.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-[#526860]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EFE3C8] pt-2.5">
                    <span className="text-[11px] font-bold text-[#64748B]">
                      {isEquipped ? (
                        <span className="inline-flex items-center gap-1 text-[#15803D]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Đang trang bị
                        </span>
                      ) : (
                        'Trong túi đồ'
                      )}
                    </span>
                    {canEquip && (
                      <button
                        type="button"
                        disabled={equippingId === item.itemId}
                        onClick={() => void handleToggleEquip(item.itemId, isEquipped)}
                        className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1 text-[11px] font-extrabold ${
                          isEquipped
                            ? 'border border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                            : 'bg-[#18594b] text-white hover:bg-[#13463B]'
                        }`}
                      >
                        {equippingId === item.itemId
                          ? 'Đang lưu...'
                          : isEquipped
                            ? 'Tháo ra'
                            : 'Trang bị'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </StudentHubShell>
  );
}

export function StudentPassportPage() {
  return (
    <StudentRoutePlaceholder
      code="S10"
      backTo={ROUTES.STUDENT_MAP_HUE}
      backLabel="Về Bản đồ Huế (S05)"
    />
  );
}

/** S11 — Knowledge Journal & Reflections with Real Teacher Rubric Feedback */
export function StudentJournalPage() {
  const [hub, setHub] = useState<StudentHubSnapshot | null>(null);
  useEffect(() => {
    void teacherApi.fetchStudentHub().then(setHub);
  }, []);

  return (
    <StudentHubShell
      code="S11"
      title="Nhật ký khám phá & Phản tư học tập"
      subtitle="Tổng hợp mọi phát hiện tư liệu và nhận xét Rubric 0–2 từ giáo viên tại các trạm di sản."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#184f40]">
            <BookOpen className="h-4 w-4" />
            <span>Tư liệu đã ghi nhận ({hub?.discoveries.length ?? 0})</span>
          </div>
          {!hub || hub.discoveries.length === 0 ? (
            <p className="mt-3 text-xs text-[#556b63]">
              Chưa có mục ghi nhận nào. Hãy hoàn thành nhiệm vụ tại Trạm 01, 02 hoặc 03 để mở khóa Nhật ký!
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {hub.discoveries.map((d) => (
                <div key={d.discoveryId} className="rounded-xl border border-[#e7dcc5] bg-[#fdfaf2] p-3 text-xs">
                  <span className="font-mono text-[10px] font-bold text-[#9c2824]">{d.stationId}</span>
                  <p className="font-extrabold text-[#17322b]">{d.title}</p>
                  <p className="mt-0.5 text-[#495f58]">{d.summary}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-[#184f40]">
            Phản tư & Đánh giá Rubric từ Giáo viên ({hub?.reflections.length ?? 0})
          </h2>
          {!hub || hub.reflections.length === 0 ? (
            <p className="mt-3 text-xs text-[#556b63]">Chưa có bài phản tư hoặc câu trả lời mở nào được lưu.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {hub.reflections.map((r) => (
                <div key={r.reflectionId} className="rounded-xl border border-[#e7dcc5] bg-[#fdfaf2] p-3 text-xs space-y-1">
                  <span className="font-mono text-[10px] font-bold text-[#18594b]">
                    {r.stationId} {r.questId ? `· ${r.questId}` : ''}
                  </span>
                  <p className="font-semibold text-[#17322b]">{r.impression}</p>
                  {r.teacherReview ? (
                    <div className="rounded-lg bg-[#ecfdf5] p-2 text-[11px] text-[#145341]">
                      <strong>Giáo viên chấm Rubric: {r.teacherReview.rubricScore}/2</strong>
                      {r.teacherReview.feedbackNote ? ` — “${r.teacherReview.feedbackNote}”` : ''}
                    </div>
                  ) : (
                    <p className="text-[11px] italic text-[#7c5817]">Đã gửi bài — đang chờ thầy cô nhận xét</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </StudentHubShell>
  );
}

/** S12 — Assigned Journeys from Teacher + Join Class by Join Code */
export function StudentAssignmentsPage() {
  const token = useSessionStore((s) => s.accessToken);
  const [hub, setHub] = useState<StudentHubSnapshot | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinMsg, setJoinMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const loadHub = () => {
    void teacherApi.fetchStudentHub().then(setHub);
  };

  useEffect(() => {
    loadHub();
  }, []);

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !joinCode.trim()) return;
    setJoining(true);
    setJoinMsg(null);
    try {
      const resp = await fetch('/api/platform/join-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ joinCode: joinCode.trim().toUpperCase() }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (resp.ok && data.ok) {
        setJoinMsg({ tone: 'success', text: data.message || 'Đã tham gia lớp học thành công!' });
        setJoinCode('');
        loadHub();
      } else {
        setJoinMsg({ tone: 'error', text: data.message || 'Không tìm thấy mã lớp hợp lệ.' });
      }
    } catch {
      setJoinMsg({ tone: 'error', text: 'Lỗi kết nối máy chủ.' });
    } finally {
      setJoining(false);
    }
  };

  return (
    <StudentHubShell
      code="S12"
      title="Hành trình được giao"
      subtitle="Tham gia lớp bằng Mã lớp của thầy/cô và hoàn thành các hành trình di sản được giao."
    >
      <form
        onSubmit={(e) => void handleJoinClass(e)}
        className="rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm flex flex-wrap items-center justify-between gap-3"
      >
        <div className="text-xs">
          <p className="font-extrabold text-[#184f40]">
            Lớp hiện tại: <span className="font-mono text-[#9c2824]">{hub?.student.classCode || 'Chưa tham gia lớp'}</span>
          </p>
          <p className="text-[#526860] mt-0.5">Nhập Mã lớp do thầy/cô cung cấp (VD: HUE7-XXXX) để đồng bộ bài giao ngay lập tức.</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Nhập mã lớp..."
            className="rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-2 font-mono text-xs font-bold uppercase w-40"
          />
          <button
            type="submit"
            disabled={joining}
            className="rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8] cursor-pointer disabled:opacity-60"
          >
            {joining ? 'Đang ghép...' : 'Tham gia lớp'}
          </button>
        </div>
        {joinMsg && (
          <p
            className={`w-full text-xs font-bold ${
              joinMsg.tone === 'success' ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {joinMsg.text}
          </p>
        )}
      </form>

      {!hub || hub.assignments.length === 0 ? (
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-6 text-center text-xs text-[#526860]">
          Hiện chưa có hành trình bắt buộc nào gắn với mã lớp {hub?.student.classCode ? `"${hub.student.classCode}"` : 'của em'}. Em có thể tự do khám phá Trạm 01, 02 và 03 từ Bản đồ Huế!
        </div>
      ) : (
        <div className="space-y-3">
          {hub.assignments.map((a) => (
            <div key={a.assignmentId} className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-[#18594b]" />
                  <h2 className="font-display text-base font-black">{a.title}</h2>
                </div>
                <span className="rounded-lg bg-[#eef6f3] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#18594b]">
                  {a.className} · {a.gradeBand}
                </span>
              </div>
              {a.instructions && <p className="mt-2 text-xs text-[#4b625a]">{a.instructions}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {a.stationIds.map((sid) => (
                  <Link
                    key={sid}
                    to={`/student/heritage/${sid}`}
                    className="rounded-xl bg-[#18594b] px-3.5 py-1.5 text-xs font-extrabold text-[#fff8e8]"
                  >
                    Vào trạm {sid} →
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </StudentHubShell>
  );
}

/** S13 — Achievements & Verified Passport Stamps */
export function StudentAchievementsPage() {
  const [hub, setHub] = useState<StudentHubSnapshot | null>(null);
  const passportSummary = usePassportStore((s) => s.summary);

  useEffect(() => {
    void teacherApi.fetchStudentHub().then(setHub);
  }, []);

  return (
    <StudentHubShell
      code="S13"
      title="Thành tích & Con dấu di sản"
      subtitle="Tổng hợp con dấu đã được máy chủ xác thực và các nhiệm vụ đã chinh phục."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4">
          <p className="text-xs font-bold text-[#4e645d]">Con dấu Huế đã khắc</p>
          <p className="mt-1 font-display text-3xl font-black text-[#9c2824]">
            {hub?.stamps.length ?? passportSummary.earnedStampsCount}/8
          </p>
        </div>
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4">
          <p className="text-xs font-bold text-[#4e645d]">Nhiệm vụ đã hoàn thành</p>
          <p className="mt-1 font-display text-3xl font-black text-[#18594b]">
            {hub?.completedQuests.length ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4">
          <p className="text-xs font-bold text-[#4e645d]">Ghi nhận Sổ tay</p>
          <p className="mt-1 font-display text-3xl font-black text-[#17322b]">
            {hub?.discoveries.length ?? 0}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#184f40]">
          <Award className="h-4 w-4 text-[#9c2824]" />
          <span>Con dấu đã đạt</span>
        </div>
        {!hub || hub.stamps.length === 0 ? (
          <p className="mt-2 text-xs text-[#526860]">
            Chưa có con dấu nào. Hãy hoàn thành đủ nhiệm vụ chính khóa và phản tư tại Trạm 01, 02 hoặc 03!
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {hub.stamps.map((s) => (
              <span
                key={s.stampId}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#9c2824] bg-[#fff5f2] px-3 py-1.5 font-mono text-xs font-black text-[#9c2824]"
              >
                <Award className="h-3.5 w-3.5" />
                {s.stampId} ({s.stationId})
              </span>
            ))}
          </div>
        )}
      </div>

      <GrandJourneyCompletionPanel />
    </StudentHubShell>
  );
}

/** S14 — Student Settings (Graphics Quality Low / Balanced / High + Reduced Motion + Audio) */
export function StudentSettingsPage() {
  const graphicsQuality = useUIStore((s) => s.graphicsQuality);
  const setGraphicsQuality = useUIStore((s) => s.setGraphicsQuality);
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const setReducedMotion = useUIStore((s) => s.setReducedMotion);
  const audioSettings = useUIStore((s) => s.audioSettings);
  const updateAudioSettings = useUIStore((s) => s.updateAudioSettings);

  const qualityOptions: Array<{ id: GraphicsQuality; title: string; desc: string }> = [
    { id: 'low', title: 'Tiết kiệm (Low · 30 FPS)', desc: 'Giảm tỷ lệ điểm ảnh Canvas, tối ưu cho máy cấu hình nhẹ và di động.' },
    { id: 'balanced', title: 'Cân bằng (Balanced · Khuyên dùng)', desc: 'Cân bằng độ sắc nét 2.5D và hiệu năng ổn định trên mọi thiết bị.' },
    { id: 'high', title: 'Chất lượng cao (High · 60 FPS)', desc: 'Hiển thị sắc nét tối đa cho màn hình độ phân giải cao.' },
  ];

  return (
    <StudentHubShell
      code="S14"
      title="Cài đặt đồ họa & Trải nghiệm"
      subtitle="Tùy chỉnh chất lượng hình ảnh, giảm chuyển động và âm thanh cho các phân cảnh di sản."
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#184f40]">
            <Monitor className="h-4 w-4" />
            <span>Chất lượng đồ họa Canvas / 2.5D</span>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {qualityOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`settings-quality-${opt.id}`}
                onClick={() => setGraphicsQuality(opt.id)}
                className={`rounded-2xl border-2 p-3 text-left transition cursor-pointer ${
                  graphicsQuality === opt.id
                    ? 'border-[#18594b] bg-[#ecfdf5]'
                    : 'border-[#dfd0b1] bg-[#fdfaf2] hover:border-[#c69943]'
                }`}
              >
                <p className="text-xs font-black text-[#17322b]">{opt.title}</p>
                <p className="mt-1 text-[11px] text-[#4e645d]">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#184f40]">
              <Sliders className="h-4 w-4" />
              <span>Trợ năng & Giảm chuyển động</span>
            </div>
            <label className="mt-3 flex items-center justify-between gap-3 text-xs">
              <span>Giảm hiệu ứng chuyển động (Reduced Motion)</span>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
                className="h-4 w-4 accent-[#18594b]"
              />
            </label>
          </div>

          <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#184f40]">
              {audioSettings.masterMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span>Âm thanh hệ thống</span>
            </div>
            <button
              type="button"
              onClick={() => updateAudioSettings({ masterMuted: !audioSettings.masterMuted })}
              className="mt-3 rounded-xl border border-[#18594b] px-4 py-1.5 text-xs font-extrabold text-[#18594b] cursor-pointer"
            >
              {audioSettings.masterMuted ? 'Đang tắt âm (Nhấn để bật)' : 'Đang bật âm (Nhấn để tắt)'}
            </button>
          </div>
        </div>
      </div>
    </StudentHubShell>
  );
}