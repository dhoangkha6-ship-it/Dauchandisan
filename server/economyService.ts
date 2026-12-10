import type { DatabaseSync } from 'node:sqlite';

/**
 * V15.0 §11 & §12 — Authoritative Server Economy Configuration.
 * Strictly separates:
 * 1. Điểm Di sản (academic/exploration achievement points)
 * 2. Xu Di sản (virtual currency for transport, outfits, accessories, souvenirs)
 * 3. Con dấu Di sản (station mastery stamps — NEVER purchasable!)
 */
export type EconomyRewardEventType =
  | 'WELCOME_BONUS'
  | 'PASSPORT_FIRST_CLAIM'
  | 'MISSION_FIRST_COMPLETE'
  | 'ADVANCED_CHALLENGE_COMPLETE'
  | 'STATION_COMPLETE'
  | 'ALL_8_STATIONS_COMPLETE'
  | 'SIDE_QUEST_COMPLETE'
  | 'ARENA_MATCH_COMPLETE'
  | 'TOURNAMENT_WIN';

export const DEFAULT_ECONOMY_REWARDS: Readonly<
  Record<EconomyRewardEventType, { points: number; coins: number; label: string }>
> = {
  WELCOME_BONUS: { points: 0, coins: 200, label: 'Quà chào mừng tài khoản mới' },
  PASSPORT_FIRST_CLAIM: { points: 20, coins: 50, label: 'Nhận Hộ chiếu Di sản lần đầu' },
  MISSION_FIRST_COMPLETE: { points: 50, coins: 30, label: 'Hoàn thành nhiệm vụ lần đầu' },
  ADVANCED_CHALLENGE_COMPLETE: { points: 80, coins: 50, label: 'Hoàn thành thử thách nâng cao' },
  STATION_COMPLETE: { points: 150, coins: 100, label: 'Hoàn thành trạm di sản' },
  ALL_8_STATIONS_COMPLETE: { points: 500, coins: 300, label: 'Chinh phục đủ 8 trạm di sản' },
  SIDE_QUEST_COMPLETE: { points: 20, coins: 15, label: 'Hoàn thành nhiệm vụ phụ' },
  ARENA_MATCH_COMPLETE: { points: 10, coins: 5, label: 'Hoàn thành trận Đấu trường Di sản' },
  TOURNAMENT_WIN: { points: 50, coins: 30, label: 'Chiến thắng giải đấu Di sản' },
};

export const TRANSPORT_COIN_COSTS: Readonly<Record<string, number>> = {
  WALK: 0,
  SCHOOL_SHUTTLE: 0,
  FPT_SHUTTLE: 0,
  BICYCLE: 10,
  BUS: 20,
  PUBLIC_BUS: 20,
  CYCLO: 25,
  ELECTRIC_CAR: 35,
  TAXI: 40,
  DRAGON_BOAT: 50,
};

export interface HeritageShopItem {
  itemId: string;
  name: string;
  category: 'OUTFIT' | 'ACCESSORY' | 'SOUVENIR' | 'CONICAL_HAT' | 'AO_DAI_RENTAL' | 'DRINK' | 'TICKET';
  priceCoins: number;
  description: string;
  culturalNote?: string;
  previewColor: string;
  /** Mapped outfit/accessory ID for AvatarRenderer when equipped */
  avatarCosmeticId?: string;
}

/**
 * Strictly cosmetic, rental, beverage & free-ticket catalog (shared project Economy).
 * NEVER sells stamps, mission answers, or academic Heritage Points.
 */
export const HERITAGE_SHOP_CATALOG: readonly HeritageShopItem[] = [
  {
    itemId: 'item_non_la_hue',
    name: 'Nón lá bài thơ xứ Huế',
    category: 'ACCESSORY',
    priceCoins: 35,
    description: 'Phụ kiện nón lá truyền thống tinh tế cho nhân vật khám phá Huế',
    previewColor: '#F6E0A8',
    avatarCosmeticId: 'acc_non_la',
  },
  {
    itemId: 'item_ao_dai_purple',
    name: 'Áo dài tím mộng mơ',
    category: 'OUTFIT',
    priceCoins: 80,
    description: 'Áo dài tím Huế hai tà mềm mại, lịch sự cho các sự kiện di sản',
    previewColor: '#7C3AED',
    avatarCosmeticId: 'outfit_ao_dai_purple',
  },
  {
    itemId: 'item_ao_nhat_binh_mini',
    name: 'Trang phục cảm hứng Nhật Bình',
    category: 'OUTFIT',
    priceCoins: 110,
    description: 'Trang phục lễ hội cung đình Huế thiết kế trang nhã cho học sinh THCS',
    previewColor: '#B91C1C',
    avatarCosmeticId: 'outfit_ao_dai_red',
  },
  {
    itemId: 'item_compass_brass',
    name: 'La bàn đồng nhà thám hiểm',
    category: 'ACCESSORY',
    priceCoins: 45,
    description: 'Phụ kiện la bàn cổ điển đeo ba lô khi khám phá 8 trạm di sản',
    previewColor: '#D97706',
    avatarCosmeticId: 'acc_compass',
  },
  {
    itemId: 'item_sinh_folk_print',
    name: 'Tranh dân gian làng Sình lưu niệm',
    category: 'SOUVENIR',
    priceCoins: 40,
    description: 'Vật phẩm lưu niệm trưng bày trong bộ sưu tập cá nhân',
    previewColor: '#DC2626',
  },
  // === PATCH V15.1 — SCENE 03B: CỬA HÀNG NÓN LÁ HUẾ ===
  {
    itemId: 'hat_non_la_truyen_thong',
    name: 'Nón lá truyền thống',
    category: 'CONICAL_HAT',
    priceCoins: 25,
    description: 'Nón lá chằm tay 16 vành thanh thoát, nhẹ nhàng che nắng xứ Huế.',
    culturalNote: 'Nón lá Huế nổi tiếng thanh mảnh, cân đối, gắn liền với đời sống và tà áo dài Cố đô.',
    previewColor: '#F4DFB0',
    avatarCosmeticId: 'acc_non_la',
  },
  {
    itemId: 'hat_non_bai_tho',
    name: 'Nón bài thơ Huế',
    category: 'CONICAL_HAT',
    priceCoins: 40,
    description: 'Ép thơ và họa tiết cầu Trường Tiền – chùa Thiên Mụ giữa hai lớp lá mỏng.',
    culturalNote: 'Khi soi nón bài thơ lên ánh nắng, những câu thơ về Huế và hình ảnh di sản hiện lên lung linh.',
    previewColor: '#FDE68A',
    avatarCosmeticId: 'acc_non_la',
  },
  {
    itemId: 'hat_non_la_nghe_thuat',
    name: 'Nón lá trang trí nghệ thuật',
    category: 'CONICAL_HAT',
    priceCoins: 50,
    description: 'Nón lá vẽ tay hoa sen cung đình thanh nhã bởi nghệ nhân Huế.',
    culturalNote: 'Sự kết hợp giữa nghề chằm nón truyền thống và mỹ thuật vẽ tay hoa sen đặc trưng xứ Huế.',
    previewColor: '#FCA5A5',
    avatarCosmeticId: 'acc_non_la',
  },
  // === PATCH V15.1 — SCENE 03C: CỬA HÀNG THUÊ ÁO DÀI (7 MẪU) ===
  {
    itemId: 'aodai_nu_truyen_thong',
    name: 'Áo dài truyền thống nữ',
    category: 'AO_DAI_RENTAL',
    priceCoins: 30,
    description: 'Áo dài nữ hai tà mềm mại, cổ đứng trang nhã phối quần dài thanh lịch.',
    culturalNote: 'Áo dài gồm thân áo liền mạch, hai tà trước – sau suông mềm và quần dài tạo dáng uyển chuyển.',
    previewColor: '#F9A8D4',
    avatarCosmeticId: 'outfit_ao_dai_white',
  },
  {
    itemId: 'aodai_nam_truyen_thong',
    name: 'Áo dài truyền thống nam',
    category: 'AO_DAI_RENTAL',
    priceCoins: 30,
    description: 'Áo dài ngũ thân nam trang trọng, tôn nét lịch sự khi tham quan di tích.',
    culturalNote: 'Huế là cái nôi phục hưng áo dài ngũ thân truyền thống cho cả nam và nữ.',
    previewColor: '#1E3A8A',
    avatarCosmeticId: 'outfit_ao_dai_white',
  },
  {
    itemId: 'aodai_tim_hue',
    name: 'Áo dài tím Huế',
    category: 'AO_DAI_RENTAL',
    priceCoins: 50,
    description: 'Sắc tím mộng mơ biểu tượng của xứ Huế, họa tiết hoa sen tinh tế.',
    culturalNote: 'Sắc tím Huế gợi vẻ đẹp dịu dàng, trầm mặc bên dòng sông Hương và Hoàng thành.',
    previewColor: '#7C3AED',
    avatarCosmeticId: 'outfit_ao_dai_white',
  },
  {
    itemId: 'aodai_trang',
    name: 'Áo dài trắng',
    category: 'AO_DAI_RENTAL',
    priceCoins: 30,
    description: 'Áo dài trắng tinh khôi quen thuộc của học sinh xứ Huế.',
    culturalNote: 'Tà áo dài trắng học sinh là hình ảnh đẹp gắn bó với nhiều thế hệ trường học tại Huế.',
    previewColor: '#F8FAFC',
    avatarCosmeticId: 'outfit_ao_dai_white',
  },
  {
    itemId: 'aodai_xanh_ngoc',
    name: 'Áo dài xanh ngọc',
    category: 'AO_DAI_RENTAL',
    priceCoins: 30,
    description: 'Tông xanh ngọc dịu mát lấy cảm hứng từ màu nước sông Hương.',
    culturalNote: 'Màu xanh ngọc hài hòa với kiến trúc mái ngói lưu ly xanh tại Đại Nội.',
    previewColor: '#10B981',
    avatarCosmeticId: 'outfit_ao_dai_white',
  },
  {
    itemId: 'aodai_do',
    name: 'Áo dài đỏ',
    category: 'AO_DAI_RENTAL',
    priceCoins: 50,
    description: 'Áo dài đỏ thắm họa tiết mây ngũ sắc, nổi bật khi chụp ảnh trước Ngọ Môn.',
    culturalNote: 'Trang phục lịch sự, kín đáo thể hiện sự tôn trọng không gian di sản văn hóa.',
    previewColor: '#DC2626',
    avatarCosmeticId: 'outfit_ao_dai_white',
  },
  {
    itemId: 'aodai_vang_nhat',
    name: 'Áo dài vàng nhạt',
    category: 'AO_DAI_RENTAL',
    priceCoins: 50,
    description: 'Sắc vàng nhạt ấm áp hài hòa với ánh nắng Cố đô và họa tiết cung đình.',
    culturalNote: 'Gam màu vàng ấm gợi sắc ngói hoàng lưu ly trên Điện Thái Hòa và Lầu Ngũ Phụng.',
    previewColor: '#F59E0B',
    avatarCosmeticId: 'outfit_ao_dai_white',
  },
  // === PATCH V15.1 — SCENE 03F: MÁY BÁN NƯỚC TỰ ĐỘNG ===
  {
    itemId: 'drink_nuoc_suoi',
    name: 'Nước suối tinh khiết',
    category: 'DRINK',
    priceCoins: 5,
    description: 'Chai nước suối mát lạnh giúp giữ năng lượng khi đi bộ tham quan.',
    culturalNote: 'Hãy bỏ vỏ chai đúng thùng rác phân loại để giữ gìn môi trường di sản xanh sạch!',
    previewColor: '#38BDF8',
  },
  {
    itemId: 'drink_nuoc_khoang',
    name: 'Nước khoáng thiên nhiên',
    category: 'DRINK',
    priceCoins: 10,
    description: 'Nước khoáng bổ sung khoáng chất cho hành trình khám phá Hoàng thành.',
    culturalNote: 'Mang nước cá nhân hoặc phân loại chai nhựa giúp bảo vệ cảnh quan Đại Nội.',
    previewColor: '#0EA5E9',
  },
  {
    itemId: 'drink_nuoc_trai_cay',
    name: 'Nước trái cây thanh mát',
    category: 'DRINK',
    priceCoins: 15,
    description: 'Nước ép trái cây tươi ngon tiếp sức cho nhà thám hiểm nhí.',
    culturalNote: 'Cân đối chi tiêu Xu Di sản hợp lý giữa đồ uống, trang phục và phương tiện nhé!',
    previewColor: '#FB923C',
  },
  // === PATCH V15.1 — SCENE 03E: VÉ HỌC TẬP MIỄN PHÍ ===
  {
    itemId: 'ticket_dai_noi_free',
    name: 'Vé học tập Đại Nội Huế',
    category: 'TICKET',
    priceCoins: 0,
    description: 'Vé tham quan học tập miễn phí trong game dành cho học sinh THCS.',
    culturalNote: 'Vé điện tử trong trò chơi phục vụ trải nghiệm giáo dục (không phải vé tham quan thực tế).',
    previewColor: '#164E3F',
  },
];

export interface UserWalletSnapshot {
  userId: string;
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

export function ensureEconomySchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_wallets (
      user_id TEXT PRIMARY KEY,
      heritage_points INTEGER NOT NULL DEFAULT 0,
      heritage_coins INTEGER NOT NULL DEFAULT 200,
      total_coins_earned INTEGER NOT NULL DEFAULT 200,
      total_coins_spent INTEGER NOT NULL DEFAULT 0,
      welcome_bonus_claimed INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wallet_transactions (
      tx_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      tx_type TEXT NOT NULL,
      points_delta INTEGER NOT NULL DEFAULT 0,
      coins_delta INTEGER NOT NULL DEFAULT 0,
      balance_after INTEGER NOT NULL,
      reason TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_wallet_tx_user ON wallet_transactions(user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS user_inventory (
      user_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      purchased_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS hue03_tour_state (
      user_id TEXT PRIMARY KEY,
      ticket_claimed INTEGER NOT NULL DEFAULT 0,
      ticket_code TEXT,
      rented_aodai_id TEXT,
      original_outfit_id TEXT,
      equipped_hat_id TEXT,
      drinks_json TEXT NOT NULL DEFAULT '{}',
      photos_taken INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

export interface Hue03TourStateSnapshot {
  userId: string;
  ticketClaimed: boolean;
  ticketCode: string | null;
  rentedAoDaiId: string | null;
  originalOutfitId: string | null;
  equippedHatId: string | null;
  drinks: Record<string, number>;
  photosTaken: number;
}

export function getHue03TourState(db: DatabaseSync, userId: string): Hue03TourStateSnapshot {
  ensureUserWallet(db, userId);
  const row = db
    .prepare(
      `SELECT user_id, ticket_claimed, ticket_code, rented_aodai_id, original_outfit_id, equipped_hat_id, drinks_json, photos_taken
       FROM hue03_tour_state WHERE user_id = ?`,
    )
    .get(userId) as
    | {
        user_id: string;
        ticket_claimed: number;
        ticket_code: string | null;
        rented_aodai_id: string | null;
        original_outfit_id: string | null;
        equipped_hat_id: string | null;
        drinks_json: string;
        photos_taken: number;
      }
    | undefined;

  if (!row) {
    return {
      userId,
      ticketClaimed: false,
      ticketCode: null,
      rentedAoDaiId: null,
      originalOutfitId: null,
      equippedHatId: null,
      drinks: {},
      photosTaken: 0,
    };
  }

  let drinks: Record<string, number> = {};
  try {
    drinks = JSON.parse(row.drinks_json || '{}');
  } catch {
    drinks = {};
  }
  return {
    userId: row.user_id,
    ticketClaimed: Boolean(row.ticket_claimed),
    ticketCode: row.ticket_code,
    rentedAoDaiId: row.rented_aodai_id,
    originalOutfitId: row.original_outfit_id,
    equippedHatId: row.equipped_hat_id,
    drinks,
    photosTaken: Number(row.photos_taken ?? 0),
  };
}

export function claimHue03FreeTicket(
  db: DatabaseSync,
  userId: string,
): { ok: true; alreadyClaimed: boolean; tourState: Hue03TourStateSnapshot; wallet: UserWalletSnapshot } {
  const existing = getHue03TourState(db, userId);
  if (existing.ticketClaimed) {
    return { ok: true, alreadyClaimed: true, tourState: existing, wallet: getUserWalletSnapshot(db, userId) };
  }
  const ticketCode = `VE-HUE03-${userId.slice(-4).toUpperCase()}-${Date.now().toString().slice(-4)}`;
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO hue03_tour_state (user_id, ticket_claimed, ticket_code, updated_at)
     VALUES (?, 1, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET ticket_claimed = 1, ticket_code = COALESCE(ticket_code, excluded.ticket_code), updated_at = excluded.updated_at`,
  ).run(userId, ticketCode, nowIso);

  db.prepare(
    `INSERT OR IGNORE INTO wallet_transactions
      (tx_id, user_id, tx_type, points_delta, coins_delta, balance_after, reason, metadata_json, created_at)
     VALUES (?, ?, 'TICKET_CLAIM', 0, 0, (SELECT heritage_coins FROM user_wallets WHERE user_id = ?), 'Nhận vé học tập Đại Nội Huế (Miễn phí)', ?, ?)`,
  ).run(`ticket_hue03_${userId}`, userId, userId, JSON.stringify({ ticketCode }), nowIso);

  return {
    ok: true,
    alreadyClaimed: false,
    tourState: getHue03TourState(db, userId),
    wallet: getUserWalletSnapshot(db, userId),
  };
}

export function rentHue03AoDai(
  db: DatabaseSync,
  params: { userId: string; txId: string; itemId: string; originalOutfitId: string },
): { ok: boolean; status: number; code?: string; message?: string; tourState?: Hue03TourStateSnapshot; wallet?: UserWalletSnapshot } {
  ensureUserWallet(db, params.userId);
  const item = HERITAGE_SHOP_CATALOG.find(
    (i) => i.itemId === params.itemId && i.category === 'AO_DAI_RENTAL',
  );
  if (!item) {
    return { ok: false, status: 404, code: 'AODAI_NOT_FOUND', message: 'Không tìm thấy mẫu áo dài hợp lệ.' };
  }

  const dup = db.prepare('SELECT tx_id FROM wallet_transactions WHERE tx_id = ?').get(params.txId);
  if (dup) {
    return {
      ok: true,
      status: 200,
      tourState: getHue03TourState(db, params.userId),
      wallet: getUserWalletSnapshot(db, params.userId),
    };
  }

  const current = db
    .prepare('SELECT heritage_coins FROM user_wallets WHERE user_id = ?')
    .get(params.userId) as { heritage_coins: number };
  if (current.heritage_coins < item.priceCoins) {
    return {
      ok: false,
      status: 400,
      code: 'INSUFFICIENT_COINS',
      message: `Số dư Xu Di sản không đủ để thuê ${item.name} (cần ${item.priceCoins} xu, hiện có ${current.heritage_coins} xu).`,
    };
  }

  const prevTour = getHue03TourState(db, params.userId);
  const preservedOriginal = prevTour.originalOutfitId ?? params.originalOutfitId ?? 'uniform_default';
  const nowIso = new Date().toISOString();

  db.prepare(
    `UPDATE user_wallets
     SET heritage_coins = heritage_coins - ?, total_coins_spent = total_coins_spent + ?, updated_at = ?
     WHERE user_id = ?`,
  ).run(item.priceCoins, item.priceCoins, nowIso, params.userId);

  db.prepare(
    `INSERT INTO hue03_tour_state (user_id, rented_aodai_id, original_outfit_id, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET rented_aodai_id = excluded.rented_aodai_id, original_outfit_id = COALESCE(hue03_tour_state.original_outfit_id, excluded.original_outfit_id), updated_at = excluded.updated_at`,
  ).run(params.userId, item.itemId, preservedOriginal, nowIso);

  db.prepare(
    `INSERT INTO wallet_transactions
      (tx_id, user_id, tx_type, points_delta, coins_delta, balance_after, reason, metadata_json, created_at)
     VALUES (?, ?, 'AO_DAI_RENTAL', 0, ?, ?, ?, ?, ?)`,
  ).run(
    params.txId,
    params.userId,
    -item.priceCoins,
    current.heritage_coins - item.priceCoins,
    `Thuê ${item.name} tham quan Đại Nội`,
    JSON.stringify({ itemId: item.itemId, originalOutfitId: preservedOriginal }),
    nowIso,
  );

  return {
    ok: true,
    status: 200,
    tourState: getHue03TourState(db, params.userId),
    wallet: getUserWalletSnapshot(db, params.userId),
  };
}

export function returnHue03AoDai(
  db: DatabaseSync,
  userId: string,
): { ok: true; restoredOutfitId: string; tourState: Hue03TourStateSnapshot } {
  const prev = getHue03TourState(db, userId);
  const restored = prev.originalOutfitId ?? 'uniform_default';
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO hue03_tour_state (user_id, rented_aodai_id, original_outfit_id, updated_at)
     VALUES (?, NULL, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET rented_aodai_id = NULL, updated_at = excluded.updated_at`,
  ).run(userId, restored, nowIso);
  return { ok: true, restoredOutfitId: restored, tourState: getHue03TourState(db, userId) };
}

export function equipHue03Hat(
  db: DatabaseSync,
  userId: string,
  hatItemId: string | null,
): { ok: boolean; status: number; message?: string; tourState?: Hue03TourStateSnapshot } {
  ensureUserWallet(db, userId);
  if (hatItemId !== null) {
    const owned = db
      .prepare('SELECT item_id FROM user_inventory WHERE user_id = ? AND item_id = ?')
      .get(userId, hatItemId);
    if (!owned) {
      return { ok: false, status: 403, message: 'Bạn chưa sở hữu mẫu nón lá này.' };
    }
  }
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO hue03_tour_state (user_id, equipped_hat_id, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET equipped_hat_id = excluded.equipped_hat_id, updated_at = excluded.updated_at`,
  ).run(userId, hatItemId, nowIso);
  return { ok: true, status: 200, tourState: getHue03TourState(db, userId) };
}

export function buyHue03VendingDrink(
  db: DatabaseSync,
  params: { userId: string; txId: string; itemId: string },
): { ok: boolean; status: number; code?: string; message?: string; tourState?: Hue03TourStateSnapshot; wallet?: UserWalletSnapshot } {
  ensureUserWallet(db, params.userId);
  const item = HERITAGE_SHOP_CATALOG.find(
    (i) => i.itemId === params.itemId && i.category === 'DRINK',
  );
  if (!item) {
    return { ok: false, status: 404, code: 'DRINK_NOT_FOUND', message: 'Không tìm thấy đồ uống trong máy bán nước.' };
  }

  const dup = db.prepare('SELECT tx_id FROM wallet_transactions WHERE tx_id = ?').get(params.txId);
  if (dup) {
    return {
      ok: true,
      status: 200,
      tourState: getHue03TourState(db, params.userId),
      wallet: getUserWalletSnapshot(db, params.userId),
    };
  }

  const current = db
    .prepare('SELECT heritage_coins FROM user_wallets WHERE user_id = ?')
    .get(params.userId) as { heritage_coins: number };
  if (current.heritage_coins < item.priceCoins) {
    return {
      ok: false,
      status: 400,
      code: 'INSUFFICIENT_COINS',
      message: `Không đủ Xu Di sản (cần ${item.priceCoins} xu, hiện có ${current.heritage_coins} xu).`,
    };
  }

  const prev = getHue03TourState(db, params.userId);
  const nextDrinks = { ...prev.drinks, [item.itemId]: (prev.drinks[item.itemId] ?? 0) + 1 };
  const nowIso = new Date().toISOString();

  db.prepare(
    `UPDATE user_wallets
     SET heritage_coins = heritage_coins - ?, total_coins_spent = total_coins_spent + ?, updated_at = ?
     WHERE user_id = ?`,
  ).run(item.priceCoins, item.priceCoins, nowIso, params.userId);

  db.prepare(
    `INSERT INTO hue03_tour_state (user_id, drinks_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET drinks_json = excluded.drinks_json, updated_at = excluded.updated_at`,
  ).run(params.userId, JSON.stringify(nextDrinks), nowIso);

  db.prepare(
    `INSERT INTO wallet_transactions
      (tx_id, user_id, tx_type, points_delta, coins_delta, balance_after, reason, metadata_json, created_at)
     VALUES (?, ?, 'VENDING_DRINK', 0, ?, ?, ?, ?, ?)`,
  ).run(
    params.txId,
    params.userId,
    -item.priceCoins,
    current.heritage_coins - item.priceCoins,
    `Mua ${item.name} tại máy bán nước tự động`,
    JSON.stringify({ itemId: item.itemId }),
    nowIso,
  );

  return {
    ok: true,
    status: 200,
    tourState: getHue03TourState(db, params.userId),
    wallet: getUserWalletSnapshot(db, params.userId),
  };
}

export function consumeHue03Drink(
  db: DatabaseSync,
  userId: string,
  itemId: string,
): { ok: boolean; status: number; message?: string; tourState?: Hue03TourStateSnapshot } {
  const prev = getHue03TourState(db, userId);
  const qty = prev.drinks[itemId] ?? 0;
  if (qty <= 0) {
    return { ok: false, status: 400, message: 'Bạn không có chai nước này trong túi đồ.' };
  }
  const nextDrinks = { ...prev.drinks, [itemId]: qty - 1 };
  if (nextDrinks[itemId] <= 0) delete nextDrinks[itemId];
  db.prepare(`UPDATE hue03_tour_state SET drinks_json = ?, updated_at = ? WHERE user_id = ?`).run(
    JSON.stringify(nextDrinks),
    new Date().toISOString(),
    userId,
  );
  return { ok: true, status: 200, tourState: getHue03TourState(db, userId) };
}

export function ensureUserWallet(db: DatabaseSync, userId: string): void {
  ensureEconomySchema(db);
  const existing = db.prepare('SELECT user_id FROM user_wallets WHERE user_id = ?').get(userId);
  if (existing) return;

  const welcome = DEFAULT_ECONOMY_REWARDS.WELCOME_BONUS;
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO user_wallets
      (user_id, heritage_points, heritage_coins, total_coins_earned, total_coins_spent, welcome_bonus_claimed, updated_at)
     VALUES (?, ?, ?, ?, 0, 1, ?)`,
  ).run(userId, welcome.points, welcome.coins, welcome.coins, nowIso);

  db.prepare(
    `INSERT OR IGNORE INTO wallet_transactions
      (tx_id, user_id, tx_type, points_delta, coins_delta, balance_after, reason, metadata_json, created_at)
     VALUES (?, ?, 'WELCOME_BONUS', ?, ?, ?, ?, '{}', ?)`,
  ).run(`welcome_${userId}`, userId, welcome.points, welcome.coins, welcome.coins, welcome.label, nowIso);
}

export function getUserWalletSnapshot(db: DatabaseSync, userId: string): UserWalletSnapshot {
  ensureUserWallet(db, userId);
  const row = db
    .prepare(
      `SELECT user_id, heritage_points, heritage_coins, total_coins_earned, total_coins_spent
       FROM user_wallets WHERE user_id = ?`,
    )
    .get(userId) as {
    user_id: string;
    heritage_points: number;
    heritage_coins: number;
    total_coins_earned: number;
    total_coins_spent: number;
  };

  const invRows = db
    .prepare('SELECT item_id FROM user_inventory WHERE user_id = ? ORDER BY purchased_at DESC')
    .all(userId) as Array<{ item_id: string }>;

  const txRows = db
    .prepare(
      `SELECT tx_id, tx_type, points_delta, coins_delta, balance_after, reason, created_at
       FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 40`,
    )
    .all(userId) as Array<{
    tx_id: string;
    tx_type: string;
    points_delta: number;
    coins_delta: number;
    balance_after: number;
    reason: string;
    created_at: string;
  }>;

  return {
    userId: row.user_id,
    heritagePoints: row.heritage_points,
    heritageCoins: row.heritage_coins,
    totalCoinsEarned: row.total_coins_earned,
    totalCoinsSpent: row.total_coins_spent,
    ownedItemIds: invRows.map((r) => r.item_id),
    transactions: txRows.map((t) => ({
      txId: t.tx_id,
      txType: t.tx_type,
      pointsDelta: t.points_delta,
      coinsDelta: t.coins_delta,
      balanceAfter: t.balance_after,
      reason: t.reason,
      createdAt: t.created_at,
    })),
  };
}

/**
 * Idempotently grants a server-verified reward for a unique txId (never double-rewards!).
 */
export function grantEconomyReward(
  db: DatabaseSync,
  params: {
    userId: string;
    txId: string;
    eventType: EconomyRewardEventType;
    customReason?: string;
    metadata?: Record<string, unknown>;
  },
): { ok: true; applied: boolean; wallet: UserWalletSnapshot } {
  ensureUserWallet(db, params.userId);
  if (params.eventType === 'WELCOME_BONUS') {
    return { ok: true, applied: false, wallet: getUserWalletSnapshot(db, params.userId) };
  }

  const dup = db
    .prepare('SELECT tx_id FROM wallet_transactions WHERE tx_id = ?')
    .get(params.txId);
  if (dup) {
    return { ok: true, applied: false, wallet: getUserWalletSnapshot(db, params.userId) };
  }

  const reward = DEFAULT_ECONOMY_REWARDS[params.eventType];
  const nowIso = new Date().toISOString();

  db.prepare(
    `UPDATE user_wallets
     SET heritage_points = heritage_points + ?,
         heritage_coins = heritage_coins + ?,
         total_coins_earned = total_coins_earned + ?,
         updated_at = ?
     WHERE user_id = ?`,
  ).run(reward.points, reward.coins, reward.coins, nowIso, params.userId);

  const after = db
    .prepare('SELECT heritage_coins FROM user_wallets WHERE user_id = ?')
    .get(params.userId) as { heritage_coins: number };

  db.prepare(
    `INSERT INTO wallet_transactions
      (tx_id, user_id, tx_type, points_delta, coins_delta, balance_after, reason, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    params.txId,
    params.userId,
    params.eventType,
    reward.points,
    reward.coins,
    after.heritage_coins,
    params.customReason ?? reward.label,
    JSON.stringify(params.metadata ?? {}),
    nowIso,
  );

  return { ok: true, applied: true, wallet: getUserWalletSnapshot(db, params.userId) };
}

/**
 * Idempotently charges Xu Di sản for a shop item or transport ticket.
 * Guarantees single deduction per txId and blocks insufficient balance.
 */
export function spendHeritageCoins(
  db: DatabaseSync,
  params: {
    userId: string;
    txId: string;
    kind: 'SHOP_ITEM' | 'TRANSPORT_TICKET';
    itemId?: string;
    transportMode?: string;
  },
): { ok: boolean; status: number; code?: string; message?: string; applied?: boolean; wallet?: UserWalletSnapshot } {
  ensureUserWallet(db, params.userId);

  const dup = db
    .prepare('SELECT tx_id FROM wallet_transactions WHERE tx_id = ?')
    .get(params.txId);
  if (dup) {
    return { ok: true, status: 200, applied: false, wallet: getUserWalletSnapshot(db, params.userId) };
  }

  let cost = 0;
  let reason = '';

  if (params.kind === 'SHOP_ITEM') {
    const item = HERITAGE_SHOP_CATALOG.find((i) => i.itemId === params.itemId);
    if (!item) {
      return { ok: false, status: 404, code: 'ITEM_NOT_FOUND', message: 'Không tìm thấy vật phẩm trong cửa hàng.' };
    }
    const owned = db
      .prepare('SELECT item_id FROM user_inventory WHERE user_id = ? AND item_id = ?')
      .get(params.userId, item.itemId);
    if (owned) {
      return { ok: false, status: 409, code: 'ALREADY_OWNED', message: 'Bạn đã sở hữu vật phẩm này.' };
    }
    cost = item.priceCoins;
    reason = `Mua vật phẩm: ${item.name}`;
  } else {
    const modeKey = String(params.transportMode ?? '').toUpperCase();
    if (!(modeKey in TRANSPORT_COIN_COSTS)) {
      return { ok: false, status: 400, code: 'INVALID_TRANSPORT', message: 'Phương tiện không hợp lệ.' };
    }
    cost = TRANSPORT_COIN_COSTS[modeKey];
    reason = `Vé di chuyển: ${modeKey}`;
  }

  const current = db
    .prepare('SELECT heritage_coins FROM user_wallets WHERE user_id = ?')
    .get(params.userId) as { heritage_coins: number };

  if (current.heritage_coins < cost) {
    return {
      ok: false,
      status: 400,
      code: 'INSUFFICIENT_COINS',
      message: `Số dư Xu Di sản không đủ (cần ${cost} xu, hiện có ${current.heritage_coins} xu).`,
    };
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE user_wallets
     SET heritage_coins = heritage_coins - ?,
         total_coins_spent = total_coins_spent + ?,
         updated_at = ?
     WHERE user_id = ?`,
  ).run(cost, cost, nowIso, params.userId);

  if (params.kind === 'SHOP_ITEM' && params.itemId) {
    db.prepare('INSERT INTO user_inventory (user_id, item_id, purchased_at) VALUES (?, ?, ?)').run(
      params.userId,
      params.itemId,
      nowIso,
    );
  }

  const newBalance = current.heritage_coins - cost;
  db.prepare(
    `INSERT INTO wallet_transactions
      (tx_id, user_id, tx_type, points_delta, coins_delta, balance_after, reason, metadata_json, created_at)
     VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?)`,
  ).run(
    params.txId,
    params.userId,
    params.kind,
    -cost,
    newBalance,
    reason,
    JSON.stringify({ itemId: params.itemId, transportMode: params.transportMode }),
    nowIso,
  );

  return { ok: true, status: 200, applied: true, wallet: getUserWalletSnapshot(db, params.userId) };
}

/**
 * Refunds a failed transport transaction strictly once.
 */
export function refundFailedTransportOnce(
  db: DatabaseSync,
  userId: string,
  originalTxId: string,
): { ok: boolean; refunded: boolean; wallet: UserWalletSnapshot } {
  ensureUserWallet(db, userId);
  const refundTxId = `refund_${originalTxId}`;
  const alreadyRefunded = db
    .prepare('SELECT tx_id FROM wallet_transactions WHERE tx_id = ?')
    .get(refundTxId);
  if (alreadyRefunded) {
    return { ok: true, refunded: false, wallet: getUserWalletSnapshot(db, userId) };
  }

  const orig = db
    .prepare(
      `SELECT coins_delta, reason FROM wallet_transactions
       WHERE tx_id = ? AND user_id = ? AND tx_type = 'TRANSPORT_TICKET'`,
    )
    .get(originalTxId, userId) as { coins_delta: number; reason: string } | undefined;

  if (!orig || orig.coins_delta >= 0) {
    return { ok: false, refunded: false, wallet: getUserWalletSnapshot(db, userId) };
  }

  const refundAmount = Math.abs(orig.coins_delta);
  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE user_wallets
     SET heritage_coins = heritage_coins + ?,
         total_coins_spent = MAX(0, total_coins_spent - ?),
         updated_at = ?
     WHERE user_id = ?`,
  ).run(refundAmount, refundAmount, nowIso, userId);

  const after = db
    .prepare('SELECT heritage_coins FROM user_wallets WHERE user_id = ?')
    .get(userId) as { heritage_coins: number };

  db.prepare(
    `INSERT INTO wallet_transactions
      (tx_id, user_id, tx_type, points_delta, coins_delta, balance_after, reason, metadata_json, created_at)
     VALUES (?, ?, 'TRANSPORT_REFUND', 0, ?, ?, ?, ?, ?)`,
  ).run(
    refundTxId,
    userId,
    refundAmount,
    after.heritage_coins,
    `Hoàn xu sự cố chuyến đi (${orig.reason})`,
    JSON.stringify({ originalTxId }),
    nowIso,
  );

  return { ok: true, refunded: true, wallet: getUserWalletSnapshot(db, userId) };
}