import type { DatabaseSync } from 'node:sqlite';
import { recordAdminAuditLog } from './db.ts';
import { ALLOWED_ACCESSORY_IDS, ALLOWED_OUTFIT_IDS } from './characterSchema.ts';
import { getStudentCharacterByUserId, type SerializedCharacter } from './characterRoutes.ts';

/**
 * Heritage Economy System V12.0 + V15.0/V15.1 Compatibility Layer.
 * Strictly separates:
 * 1. Điểm Di sản (Heritage Points — academic achievement, NEVER deducted on spending/travel)
 * 2. Xu Di sản (Heritage Coins — virtual currency for transport, outfits, accessories, souvenirs)
 * 3. Con dấu Di sản (Heritage Stamps — 8 station mastery stamps, NEVER purchasable)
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

export interface RewardConfigItem {
  eventType: EconomyRewardEventType;
  points: number;
  coins: number;
  label: string;
  dailyCap: number | null;
  updatedAt?: string;
}

export const DEFAULT_ECONOMY_REWARDS: Readonly<
  Record<EconomyRewardEventType, { points: number; coins: number; label: string; dailyCap?: number | null }>
> = {
  WELCOME_BONUS: { points: 0, coins: 200, label: 'Quà chào mừng tài khoản mới', dailyCap: null },
  PASSPORT_FIRST_CLAIM: { points: 20, coins: 50, label: 'Nhận Hộ chiếu Di sản lần đầu', dailyCap: null },
  MISSION_FIRST_COMPLETE: { points: 50, coins: 30, label: 'Hoàn thành nhiệm vụ học tập', dailyCap: null },
  ADVANCED_CHALLENGE_COMPLETE: { points: 80, coins: 50, label: 'Hoàn thành thử thách nâng cao', dailyCap: null },
  STATION_COMPLETE: { points: 150, coins: 100, label: 'Hoàn thành một trạm di sản', dailyCap: null },
  ALL_8_STATIONS_COMPLETE: { points: 500, coins: 300, label: 'Sưu tầm đủ 8 dấu di sản', dailyCap: null },
  SIDE_QUEST_COMPLETE: { points: 20, coins: 15, label: 'Hoàn thành nhiệm vụ phụ giáo dục', dailyCap: null },
  ARENA_MATCH_COMPLETE: { points: 10, coins: 5, label: 'Hoàn thành trận thi đấu hợp lệ', dailyCap: 5 },
  TOURNAMENT_WIN: { points: 50, coins: 30, label: 'Chiến thắng giải đấu Di sản', dailyCap: 2 },
};

export interface TransportFareConfig {
  modeKey: string;
  label: string;
  coinCost: number;
  routeScope: 'ROAD_SHORT' | 'ROAD' | 'WATERWAY';
  enabled: boolean;
  updatedAt?: string;
}

export const DEFAULT_TRANSPORT_FARES: readonly TransportFareConfig[] = [
  { modeKey: 'WALK', label: 'Đi bộ', coinCost: 0, routeScope: 'ROAD_SHORT', enabled: true },
  { modeKey: 'SCHOOL_SHUTTLE', label: 'Xe buýt học sinh FPT (Miễn phí)', coinCost: 0, routeScope: 'ROAD', enabled: true },
  { modeKey: 'FPT_SHUTTLE', label: 'Xe trường FPT', coinCost: 0, routeScope: 'ROAD', enabled: true },
  { modeKey: 'BICYCLE', label: 'Xe đạp', coinCost: 10, routeScope: 'ROAD', enabled: true },
  { modeKey: 'BUS', label: 'Xe buýt', coinCost: 20, routeScope: 'ROAD', enabled: true },
  { modeKey: 'PUBLIC_BUS', label: 'Xe buýt công cộng', coinCost: 20, routeScope: 'ROAD', enabled: true },
  { modeKey: 'CYCLO', label: 'Xích lô', coinCost: 25, routeScope: 'ROAD', enabled: true },
  { modeKey: 'ELECTRIC_CAR', label: 'Xe điện', coinCost: 35, routeScope: 'ROAD', enabled: true },
  { modeKey: 'TAXI', label: 'Taxi xanh', coinCost: 40, routeScope: 'ROAD', enabled: true },
  { modeKey: 'DRAGON_BOAT', label: 'Thuyền rồng sông Hương', coinCost: 50, routeScope: 'WATERWAY', enabled: true },
];

export const TRANSPORT_COIN_COSTS: Readonly<Record<string, number>> = Object.fromEntries(
  DEFAULT_TRANSPORT_FARES.map((f) => [f.modeKey, f.coinCost]),
);

/** Stations verified to sit on/adjacent to the Perfume River waterway corridor */
export const WATERWAY_ELIGIBLE_STATIONS = new Set<string>([
  'HUE-02', // Kim Long - Chùa Thiên Mụ (bến thuyền sông Hương)
  'HUE-06', // Bờ Nam Sông Hương / Bến Tòa Khâm
  'HUE-08', // Không gian sông Hương - Huế xanh
  'RIVER_CRUISE',
]);

export function isTransportModeValidForStation(
  modeKeyRaw: string,
  stationId?: string | null,
): { valid: boolean; reason?: string } {
  const modeKey = modeKeyRaw.trim().toUpperCase();
  const normalizedStation = stationId ? stationId.trim().toUpperCase() : '';
  if (!normalizedStation) return { valid: true };

  if (modeKey === 'DRAGON_BOAT' && !WATERWAY_ELIGIBLE_STATIONS.has(normalizedStation)) {
    return {
      valid: false,
      reason: 'Thuyền rồng chỉ phục vụ các tuyến đường thủy dọc sông Hương (ví dụ: Trạm HUE-02, HUE-06, HUE-08).',
    };
  }
  return { valid: true };
}

export type ShopItemCategory =
  | 'OUTFIT'
  | 'ACCESSORY'
  | 'SOUVENIR'
  | 'VEHICLE'
  | 'CONICAL_HAT'
  | 'AO_DAI_RENTAL'
  | 'DRINK'
  | 'TICKET';

export interface HeritageShopItem {
  itemId: string;
  name: string;
  category: ShopItemCategory;
  subType?: string;
  priceCoins: number;
  description: string;
  culturalNote?: string;
  previewColor: string;
  iconKey?: string;
  /** Mapped outfit/accessory ID for AvatarRenderer when equipped */
  avatarCosmeticId?: string;
  equipSlot?: 'OUTFIT' | 'ACCESSORY' | null;
  permanent?: boolean;
  stationId?: string | null;
  enabled?: boolean;
  sortOrder?: number;
  showInMainShop?: boolean;
}

/**
 * Canonical Heritage Shop Catalog (V12.0 + Legacy V15.0/V15.1 preservation).
 * NEVER sells stamps, mission answers, skip tokens, gacha boxes, or academic Heritage Points.
 */
export const HERITAGE_SHOP_CATALOG: readonly HeritageShopItem[] = [
  // =========================================================================
  // V12.0 CANONICAL HERITAGE SHOP — A. TRANG PHỤC (OUTFIT)
  // =========================================================================
  {
    itemId: 'shop_uniform_default',
    name: 'Đồng phục học sinh FPT',
    category: 'OUTFIT',
    subType: 'UNIFORM',
    priceCoins: 0,
    description: 'Bộ đồng phục mặc định gọn gàng, miễn phí cho mọi học sinh FPT School Huế.',
    culturalNote: 'Mỗi học sinh đều bắt đầu hành trình di sản cùng bộ đồng phục lịch sự, thân thiện.',
    previewColor: '#EA580C',
    iconKey: 'uniform',
    avatarCosmeticId: 'uniform_default',
    equipSlot: 'OUTFIT',
    permanent: true,
    sortOrder: 10,
    showInMainShop: true,
  },
  {
    itemId: 'shop_ao_dai_hue',
    name: 'Áo dài Huế',
    category: 'OUTFIT',
    subType: 'AO_DAI',
    priceCoins: 250,
    description: 'Áo dài truyền thống xứ Huế trang nhã với họa tiết hoa sen cung đình tinh tế.',
    culturalNote: 'Huế là cái nôi của tà áo dài ngũ thân và văn hóa mặc đẹp trong các không gian di sản.',
    previewColor: '#7C3AED',
    iconKey: 'ao_dai',
    avatarCosmeticId: 'outfit_ao_dai_hue',
    equipSlot: 'OUTFIT',
    permanent: true,
    sortOrder: 11,
    showInMainShop: true,
  },
  {
    itemId: 'shop_trang_phuc_kham_pha',
    name: 'Trang phục khám phá',
    category: 'OUTFIT',
    subType: 'EXPLORER',
    priceCoins: 200,
    description: 'Bộ áo gile kaki nhiều túi tiện lợi dành cho nhà khảo cổ và thám hiểm nhí.',
    culturalNote: 'Thiết kế năng động, phù hợp khi đi thực địa các di tích lịch sử và di sản thiên nhiên.',
    previewColor: '#0F766E',
    iconKey: 'explorer',
    avatarCosmeticId: 'outfit_explorer',
    equipSlot: 'OUTFIT',
    permanent: true,
    sortOrder: 12,
    showInMainShop: true,
  },
  {
    itemId: 'shop_trang_phuc_da_ngoai',
    name: 'Trang phục dã ngoại',
    category: 'OUTFIT',
    subType: 'FIELD_TRIP',
    priceCoins: 180,
    description: 'Áo khoác gió nhẹ màu xanh ngọc thoáng mát cho các chuyến tham quan ven sông Hương.',
    culturalNote: 'Trang phục thoải mái giúp học sinh vận động linh hoạt khi khám phá đầm phá và công viên xanh.',
    previewColor: '#0284C7',
    iconKey: 'field_trip',
    avatarCosmeticId: 'outfit_field_trip',
    equipSlot: 'OUTFIT',
    permanent: true,
    sortOrder: 13,
    showInMainShop: true,
  },
  {
    itemId: 'shop_trang_phuc_le_hoi',
    name: 'Trang phục lễ hội',
    category: 'OUTFIT',
    subType: 'FESTIVAL',
    priceCoins: 220,
    description: 'Trang phục sắc đỏ cung đình lấy cảm hứng từ Festival Huế và lễ hội truyền thống.',
    culturalNote: 'Sắc đỏ son và họa tiết mây ngũ sắc gắn liền với không khí trang trọng của lễ hội Cố đô.',
    previewColor: '#B91C1C',
    iconKey: 'festival',
    avatarCosmeticId: 'outfit_festival',
    equipSlot: 'OUTFIT',
    permanent: true,
    sortOrder: 14,
    showInMainShop: true,
  },
  {
    itemId: 'shop_trang_phuc_bao_tang',
    name: 'Trang phục bảo tàng',
    category: 'OUTFIT',
    subType: 'MUSEUM',
    priceCoins: 190,
    description: 'Áo sơ mi phối gile lịch sự dành cho hướng dẫn viên nhí tại bảo tàng và thư viện.',
    culturalNote: 'Phong thái chỉn chu, tôn trọng hiện vật và không gian trưng bày lịch sử.',
    previewColor: '#4338CA',
    iconKey: 'museum',
    avatarCosmeticId: 'outfit_museum',
    equipSlot: 'OUTFIT',
    permanent: true,
    sortOrder: 15,
    showInMainShop: true,
  },

  // =========================================================================
  // V12.0 CANONICAL HERITAGE SHOP — B. PHỤ KIỆN (ACCESSORY)
  // =========================================================================
  {
    itemId: 'shop_non_la',
    name: 'Nón lá',
    category: 'ACCESSORY',
    subType: 'HAT',
    priceCoins: 80,
    description: 'Nón lá bài thơ xứ Huế chằm tay thanh thoát, che nắng nhẹ nhàng suốt hành trình.',
    culturalNote: 'Làng Tây Hồ và Phú Cam là những làng nghề chằm nón lá nổi tiếng của Huế.',
    previewColor: '#F6E0A8',
    iconKey: 'non_la',
    avatarCosmeticId: 'acc_non_la',
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 20,
    showInMainShop: true,
  },
  {
    itemId: 'shop_mu_tham_hiem',
    name: 'Mũ thám hiểm',
    category: 'ACCESSORY',
    subType: 'HAT',
    priceCoins: 80,
    description: 'Mũ tai bèo thám hiểm gọn nhẹ giúp học sinh sẵn sàng cho mọi chuyến đi thực địa.',
    culturalNote: 'Biểu tượng quen thuộc của các nhà nghiên cứu thực địa và khảo cổ học.',
    previewColor: '#A16207',
    iconKey: 'explorer_hat',
    avatarCosmeticId: 'acc_pith_hat',
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 21,
    showInMainShop: true,
  },
  {
    itemId: 'shop_balo',
    name: 'Balô',
    category: 'ACCESSORY',
    subType: 'BAG',
    priceCoins: 100,
    description: 'Balô di sản chống nước gọn gàng đựng sổ tay, bản đồ Huế và dụng cụ học tập.',
    culturalNote: 'Người bạn đồng hành giúp giữ gìn đồ dùng cá nhân ngăn nắp tại mỗi điểm đến.',
    previewColor: '#047857',
    iconKey: 'backpack',
    avatarCosmeticId: 'acc_backpack',
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 22,
    showInMainShop: true,
  },
  {
    itemId: 'shop_kinh',
    name: 'Kính',
    category: 'ACCESSORY',
    subType: 'GLASSES',
    priceCoins: 60,
    description: 'Kính tròn tri thức tinh tế giúp nhân vật thêm phần năng động và ham học hỏi.',
    culturalNote: 'Phụ kiện nhẹ nhàng gắn với hình ảnh học sinh yêu thích đọc sách và nghiên cứu.',
    previewColor: '#334155',
    iconKey: 'glasses',
    avatarCosmeticId: 'acc_glasses',
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 23,
    showInMainShop: true,
  },
  {
    itemId: 'shop_giay',
    name: 'Giày',
    category: 'ACCESSORY',
    subType: 'SHOES',
    priceCoins: 80,
    description: 'Đôi giày thể thao êm chân màu vàng đất giúp bước đi vững vàng qua 8 trạm di sản.',
    culturalNote: 'Giày đế mềm hỗ trợ di chuyển an toàn trên sân lát đá tại các công trình cổ.',
    previewColor: '#B45309',
    iconKey: 'shoes',
    avatarCosmeticId: 'acc_shoes_heritage',
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 24,
    showInMainShop: true,
  },
  {
    itemId: 'shop_phu_kien_toc',
    name: 'Phụ kiện tóc',
    category: 'ACCESSORY',
    subType: 'HAIR',
    priceCoins: 60,
    description: 'Nơ lụa tím Huế dịu dàng điểm xuyết nét duyên dáng cho mái tóc nhân vật.',
    culturalNote: 'Lấy cảm hứng từ sắc tím mộng mơ và chất liệu lụa truyền thống đất Cố đô.',
    previewColor: '#9333EA',
    iconKey: 'hair_ribbon',
    avatarCosmeticId: 'acc_hair_ribbon',
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 25,
    showInMainShop: true,
  },
  {
    itemId: 'shop_tui_dung_do',
    name: 'Túi đựng đồ',
    category: 'ACCESSORY',
    subType: 'BAG',
    priceCoins: 90,
    description: 'Túi vải canvas in họa tiết di sản thân thiện môi trường, đựng vật phẩm lưu niệm.',
    culturalNote: 'Sử dụng túi vải tái sử dụng là hành động nhỏ góp phần xây dựng Huế xanh.',
    previewColor: '#D97706',
    iconKey: 'storage_bag',
    avatarCosmeticId: 'acc_storage_bag',
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 26,
    showInMainShop: true,
  },

  // =========================================================================
  // V12.0 CANONICAL HERITAGE SHOP — C. VẬT PHẨM LƯU NIỆM (SOUVENIR)
  // =========================================================================
  {
    itemId: 'shop_buu_thiep',
    name: 'Bưu thiếp',
    category: 'SOUVENIR',
    subType: 'POSTCARD',
    priceCoins: 30,
    description: 'Bộ bưu thiếp minh họa Cầu Trường Tiền, Ngọ Môn và dòng sông Hương thơ mộng.',
    culturalNote: 'Món quà lưu niệm nhỏ xinh lưu giữ hình ảnh tiêu biểu của di sản văn hóa Huế.',
    previewColor: '#0EA5E9',
    iconKey: 'postcard',
    equipSlot: null,
    permanent: true,
    stationId: 'HUE-06',
    sortOrder: 30,
    showInMainShop: true,
  },
  {
    itemId: 'shop_so_tay',
    name: 'Sổ tay',
    category: 'SOUVENIR',
    subType: 'NOTEBOOK',
    priceCoins: 50,
    description: 'Sổ tay khám phá bìa giấy trúc chỉ lưu lại ghi chép và cảm nhận sau mỗi chuyến đi.',
    culturalNote: 'Nghệ thuật giấy trúc chỉ Huế sáng tạo từ tre nứa địa phương, mang đậm bản sắc.',
    previewColor: '#CA8A04',
    iconKey: 'notebook',
    equipSlot: null,
    permanent: true,
    stationId: 'HUE-05',
    sortOrder: 31,
    showInMainShop: true,
  },
  {
    itemId: 'shop_kinh_lup',
    name: 'Kính lúp',
    category: 'SOUVENIR',
    subType: 'MAGNIFIER',
    priceCoins: 60,
    description: 'Kính lúp khảo cổ bằng đồng trưng bày cùng bộ sưu tập hiện vật di sản.',
    culturalNote: 'Công cụ biểu tượng cho tinh thần quan sát tỉ mỉ của nhà khảo cổ học trẻ.',
    previewColor: '#B45309',
    iconKey: 'magnifier',
    equipSlot: null,
    permanent: true,
    stationId: 'HUE-01',
    sortOrder: 32,
    showInMainShop: true,
  },
  {
    itemId: 'shop_huy_hieu',
    name: 'Huy hiệu lưu niệm',
    category: 'SOUVENIR',
    subType: 'BADGE',
    priceCoins: 150,
    description: 'Huy hiệu tráng men hình hoa sen và la bàn Dấu chân Di sản phiên bản lưu niệm.',
    culturalNote: 'Vật phẩm lưu niệm sưu tầm trong tủ đồ — độc lập với 8 Con dấu Di sản học tập.',
    previewColor: '#D97706',
    iconKey: 'souvenir_badge',
    equipSlot: null,
    permanent: true,
    stationId: 'HUE-08',
    sortOrder: 33,
    showInMainShop: true,
  },
  {
    itemId: 'shop_mo_hinh_di_tich',
    name: 'Mô hình di tích',
    category: 'SOUVENIR',
    subType: 'MODEL',
    priceCoins: 180,
    description: 'Mô hình thu nhỏ Lầu Ngũ Phụng – Ngọ Môn Huế tinh xảo để trưng bày góc học tập.',
    culturalNote: 'Ngọ Môn là cổng chính phía Nam của Hoàng thành Huế, xây dựng năm 1833 dưới thời vua Minh Mạng.',
    previewColor: '#991B1B',
    iconKey: 'monument_model',
    equipSlot: null,
    permanent: true,
    stationId: 'HUE-03',
    sortOrder: 34,
    showInMainShop: true,
  },
  {
    itemId: 'shop_luu_niem_thien_mu',
    name: 'Chuông gió Chùa Thiên Mụ',
    category: 'SOUVENIR',
    subType: 'STATION_ITEM',
    priceCoins: 120,
    description: 'Vật phẩm lưu niệm gắn với Trạm HUE-02 mô phỏng tháp Phước Duyên bên sông Hương.',
    culturalNote: 'Tháp Phước Duyên 7 tầng xây năm 1844 là biểu tượng kiến trúc tiêu biểu của xứ Huế.',
    previewColor: '#0F766E',
    iconKey: 'station_souvenir',
    equipSlot: null,
    permanent: true,
    stationId: 'HUE-02',
    sortOrder: 35,
    showInMainShop: true,
  },

  // =========================================================================
  // V12.0 CANONICAL HERITAGE SHOP — D. PHƯƠNG TIỆN (VEHICLE)
  // =========================================================================
  {
    itemId: 'shop_ve_xe_buyt',
    name: 'Thẻ vé Xe buýt Huế',
    category: 'VEHICLE',
    subType: 'TICKET_PASS',
    priceCoins: 20,
    description: 'Thẻ lưu niệm vé xe buýt tuyến nội đô Huế (giá chuẩn 20 xu/lượt khi chọn trên bản đồ).',
    culturalNote: 'Phương tiện công cộng giúp giảm khí thải và giữ không gian di sản trong lành.',
    previewColor: '#2563EB',
    iconKey: 'bus_ticket',
    equipSlot: null,
    permanent: true,
    sortOrder: 40,
    showInMainShop: true,
  },
  {
    itemId: 'shop_ve_xich_lo',
    name: 'Vé tham quan Xích lô Huế',
    category: 'VEHICLE',
    subType: 'TOUR_TICKET',
    priceCoins: 25,
    description: 'Vé lưu niệm trải nghiệm Xích lô thong dong ngắm phố cổ và thành nội Huế.',
    culturalNote: 'Xích lô là nét văn hóa du lịch chậm rãi, thân thiện đặc trưng của thành phố Huế.',
    previewColor: '#D97706',
    iconKey: 'cyclo_ticket',
    equipSlot: null,
    permanent: true,
    sortOrder: 41,
    showInMainShop: true,
  },
  {
    itemId: 'shop_ve_thuyen_rong',
    name: 'Vé tham quan Thuyền rồng',
    category: 'VEHICLE',
    subType: 'WATERWAY_TICKET',
    priceCoins: 50,
    description: 'Vé lưu niệm tuyến đường thủy Thuyền rồng sông Hương ghé Chùa Thiên Mụ và Bờ Nam.',
    culturalNote: 'Thuyền rồng chỉ di chuyển trên tuyến đường thủy sông Hương đã được xác minh.',
    previewColor: '#C2410C',
    iconKey: 'dragon_boat_ticket',
    equipSlot: null,
    permanent: true,
    sortOrder: 42,
    showInMainShop: true,
  },
  {
    itemId: 'shop_xe_dap_ca_nhan',
    name: 'Xe đạp cá nhân di sản',
    category: 'VEHICLE',
    subType: 'PERSONAL_VEHICLE',
    priceCoins: 160,
    description: 'Sở hữu xe đạp cá nhân xanh mát trong bộ sưu tập phương tiện của học sinh.',
    culturalNote: 'Đạp xe quanh các tuyến đường rợp bóng cây xanh Huế vừa rèn luyện sức khỏe vừa bảo vệ môi trường.',
    previewColor: '#059669',
    iconKey: 'bicycle_personal',
    equipSlot: null,
    permanent: true,
    sortOrder: 43,
    showInMainShop: true,
  },

  // =========================================================================
  // LEGACY V15.0 & V15.1 ITEMS (Preserved for 100% test & HUE-03 compatibility)
  // =========================================================================
  {
    itemId: 'item_non_la_hue',
    name: 'Nón lá bài thơ xứ Huế',
    category: 'ACCESSORY',
    priceCoins: 35,
    description: 'Phụ kiện nón lá truyền thống tinh tế cho nhân vật khám phá Huế',
    previewColor: '#F6E0A8',
    avatarCosmeticId: 'acc_non_la',
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 90,
    showInMainShop: false,
  },
  {
    itemId: 'item_ao_dai_purple',
    name: 'Áo dài tím mộng mơ',
    category: 'OUTFIT',
    priceCoins: 80,
    description: 'Áo dài tím Huế hai tà mềm mại, lịch sự cho các sự kiện di sản',
    previewColor: '#7C3AED',
    avatarCosmeticId: 'outfit_ao_dai_purple',
    equipSlot: 'OUTFIT',
    permanent: true,
    sortOrder: 91,
    showInMainShop: false,
  },
  {
    itemId: 'item_ao_nhat_binh_mini',
    name: 'Trang phục cảm hứng Nhật Bình',
    category: 'OUTFIT',
    priceCoins: 110,
    description: 'Trang phục lễ hội cung đình Huế thiết kế trang nhã cho học sinh THCS',
    previewColor: '#B91C1C',
    avatarCosmeticId: 'outfit_ao_dai_red',
    equipSlot: 'OUTFIT',
    permanent: true,
    sortOrder: 92,
    showInMainShop: false,
  },
  {
    itemId: 'item_compass_brass',
    name: 'La bàn đồng nhà thám hiểm',
    category: 'ACCESSORY',
    priceCoins: 45,
    description: 'Phụ kiện la bàn cổ điển đeo ba lô khi khám phá 8 trạm di sản',
    previewColor: '#D97706',
    avatarCosmeticId: 'acc_compass',
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 93,
    showInMainShop: false,
  },
  {
    itemId: 'item_sinh_folk_print',
    name: 'Tranh dân gian làng Sình lưu niệm',
    category: 'SOUVENIR',
    priceCoins: 40,
    description: 'Vật phẩm lưu niệm trưng bày trong bộ sưu tập cá nhân',
    previewColor: '#DC2626',
    equipSlot: null,
    permanent: true,
    sortOrder: 94,
    showInMainShop: false,
  },
  {
    itemId: 'hat_non_la_truyen_thong',
    name: 'Nón lá truyền thống',
    category: 'CONICAL_HAT',
    priceCoins: 25,
    description: 'Nón lá chằm tay 16 vành thanh thoát, nhẹ nhàng che nắng xứ Huế.',
    culturalNote: 'Nón lá Huế nổi tiếng thanh mảnh, cân đối, gắn liền với đời sống và tà áo dài Cố đô.',
    previewColor: '#F4DFB0',
    avatarCosmeticId: 'acc_non_la',
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 100,
    showInMainShop: false,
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
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 101,
    showInMainShop: false,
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
    equipSlot: 'ACCESSORY',
    permanent: true,
    sortOrder: 102,
    showInMainShop: false,
  },
  {
    itemId: 'aodai_nu_truyen_thong',
    name: 'Áo dài truyền thống nữ',
    category: 'AO_DAI_RENTAL',
    priceCoins: 30,
    description: 'Áo dài nữ hai tà mềm mại, cổ đứng trang nhã phối quần dài thanh lịch.',
    culturalNote: 'Áo dài gồm thân áo liền mạch, hai tà trước – sau suông mềm và quần dài tạo dáng uyển chuyển.',
    previewColor: '#F9A8D4',
    avatarCosmeticId: 'outfit_ao_dai_white',
    equipSlot: 'OUTFIT',
    permanent: false,
    sortOrder: 110,
    showInMainShop: false,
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
    equipSlot: 'OUTFIT',
    permanent: false,
    sortOrder: 111,
    showInMainShop: false,
  },
  {
    itemId: 'aodai_tim_hue',
    name: 'Áo dài tím Huế',
    category: 'AO_DAI_RENTAL',
    priceCoins: 50,
    description: 'Sắc tím mộng mơ biểu tượng của xứ Huế, họa tiết hoa sen tinh tế.',
    culturalNote: 'Sắc tím Huế gợi vẻ đẹp dịu dàng, trầm mặc bên dòng sông Hương và Hoàng thành.',
    previewColor: '#7C3AED',
    avatarCosmeticId: 'outfit_ao_dai_hue',
    equipSlot: 'OUTFIT',
    permanent: false,
    sortOrder: 112,
    showInMainShop: false,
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
    equipSlot: 'OUTFIT',
    permanent: false,
    sortOrder: 113,
    showInMainShop: false,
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
    equipSlot: 'OUTFIT',
    permanent: false,
    sortOrder: 114,
    showInMainShop: false,
  },
  {
    itemId: 'aodai_do',
    name: 'Áo dài đỏ',
    category: 'AO_DAI_RENTAL',
    priceCoins: 50,
    description: 'Áo dài đỏ thắm họa tiết mây ngũ sắc, nổi bật khi chụp ảnh trước Ngọ Môn.',
    culturalNote: 'Trang phục lịch sự, kín đáo thể hiện sự tôn trọng không gian di sản văn hóa.',
    previewColor: '#DC2626',
    avatarCosmeticId: 'outfit_ao_dai_red',
    equipSlot: 'OUTFIT',
    permanent: false,
    sortOrder: 115,
    showInMainShop: false,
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
    equipSlot: 'OUTFIT',
    permanent: false,
    sortOrder: 116,
    showInMainShop: false,
  },
  {
    itemId: 'drink_nuoc_suoi',
    name: 'Nước suối tinh khiết',
    category: 'DRINK',
    priceCoins: 5,
    description: 'Chai nước suối mát lạnh giúp giữ năng lượng khi đi bộ tham quan.',
    culturalNote: 'Hãy bỏ vỏ chai đúng thùng rác phân loại để giữ gìn môi trường di sản xanh sạch!',
    previewColor: '#38BDF8',
    permanent: false,
    sortOrder: 120,
    showInMainShop: false,
  },
  {
    itemId: 'drink_nuoc_khoang',
    name: 'Nước khoáng thiên nhiên',
    category: 'DRINK',
    priceCoins: 10,
    description: 'Nước khoáng bổ sung khoáng chất cho hành trình khám phá Hoàng thành.',
    culturalNote: 'Mang nước cá nhân hoặc phân loại chai nhựa giúp bảo vệ cảnh quan Đại Nội.',
    previewColor: '#0EA5E9',
    permanent: false,
    sortOrder: 121,
    showInMainShop: false,
  },
  {
    itemId: 'drink_nuoc_trai_cay',
    name: 'Nước trái cây thanh mát',
    category: 'DRINK',
    priceCoins: 15,
    description: 'Nước ép trái cây tươi ngon tiếp sức cho nhà thám hiểm nhí.',
    culturalNote: 'Cân đối chi tiêu Xu Di sản hợp lý giữa đồ uống, trang phục và phương tiện nhé!',
    previewColor: '#FB923C',
    permanent: false,
    sortOrder: 122,
    showInMainShop: false,
  },
  {
    itemId: 'ticket_dai_noi_free',
    name: 'Vé học tập Đại Nội Huế',
    category: 'TICKET',
    priceCoins: 0,
    description: 'Vé tham quan học tập miễn phí trong game dành cho học sinh THCS.',
    culturalNote: 'Vé điện tử trong trò chơi phục vụ trải nghiệm giáo dục (không phải vé tham quan thực tế).',
    previewColor: '#164E3F',
    permanent: true,
    sortOrder: 130,
    showInMainShop: false,
  },
];

export interface SideQuestPrompt {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface EconomySideQuest {
  questId: string;
  title: string;
  locationScope: 'SCHOOL' | 'LIBRARY' | 'STATION';
  locationLabel: string;
  category: string;
  learningGoal: string;
  description: string;
  prompt: SideQuestPrompt;
  enabled: boolean;
  sortOrder: number;
}

export const DEFAULT_SIDE_QUESTS: readonly EconomySideQuest[] = [
  {
    questId: 'sq_library_books',
    title: 'Sắp xếp sách thư viện theo dòng lịch sử',
    locationScope: 'LIBRARY',
    locationLabel: 'Thư viện FPT School Huế',
    category: 'Kỹ năng tra cứu',
    learningGoal: 'Nhận biết thứ tự các thời kỳ lịch sử văn hóa trên vùng đất Huế.',
    description: 'Giúp cô thủ thư xếp lại 3 tập tài liệu Địa phương Huế đúng trình tự thời gian từ sớm đến muộn.',
    prompt: {
      question: 'Thứ tự thời gian nào sau đây là CHÍNH XÁC khi xếp sách lịch sử vùng đất Huế?',
      options: [
        'Văn hóa Champa (Tháp Phú Diên) → Đàng Trong (Chúa Nguyễn) → Kinh đô Triều Nguyễn (Đại Nội)',
        'Kinh đô Triều Nguyễn → Văn hóa Champa → Đàng Trong (Chúa Nguyễn)',
        'Đàng Trong (Chúa Nguyễn) → Văn hóa Champa → Kinh đô Triều Nguyễn',
        'Kinh đô Triều Nguyễn → Đàng Trong → Văn hóa Champa',
      ],
      correctIndex: 0,
      explanation: 'Tháp Phú Diên thuộc văn hóa Champa cổ đại, tiếp đến thời Chúa Nguyễn mở mang Đàng Trong và Triều Nguyễn định đô tại Huế.',
    },
    enabled: true,
    sortOrder: 1,
  },
  {
    questId: 'sq_artifact_match',
    title: 'Tìm hiện vật theo mô tả khảo cổ',
    locationScope: 'STATION',
    locationLabel: 'Trạm Di sản Huế',
    category: 'Quan sát hiện vật',
    learningGoal: 'Liên kết đặc điểm chất liệu và chức năng của hiện vật lịch sử.',
    description: 'Đọc mô tả ngắn của nhà khảo cổ và xác định đúng di tích/hiện vật tiêu biểu của Huế.',
    prompt: {
      question: 'Công trình tháp gạch Champa cổ được phát hiện dưới lớp cát ven biển ở xã Phú Diên là di tích nào?',
      options: [
        'Tháp Phước Duyên',
        'Tháp Phú Diên',
        'Lầu Ngũ Phụng',
        'Đàn Nam Giao',
      ],
      correctIndex: 1,
      explanation: 'Tháp Phú Diên (xã Phú Diên, huyện Phú Vang) là tháp gạch Champa cổ nổi tiếng được khai quật năm 2001.',
    },
    enabled: true,
    sortOrder: 2,
  },
  {
    questId: 'sq_heritage_riddle',
    title: 'Giải mã câu đố di sản Cố đô',
    locationScope: 'SCHOOL',
    locationLabel: 'Sảnh trường FPT School Huế',
    category: 'Tư duy lịch sử',
    learningGoal: 'Ghi nhớ biểu tượng kiến trúc và đặc trưng văn hóa Huế qua câu đố.',
    description: 'Giải câu đố dân gian gắn với công trình cổng chính nổi tiếng của Hoàng thành Huế.',
    prompt: {
      question: '“Năm cửa uy nghiêm hướng phía Nam / Lầu Ngũ Phụng rực mái lưu ly” là công trình nào ở Đại Nội Huế?',
      options: [
        'Hiển Lâm Các',
        'Ngọ Môn',
        'Cửa Thượng Tứ',
        'Cầu Trường Tiền',
      ],
      correctIndex: 1,
      explanation: 'Ngọ Môn có 5 lối đi (chính giữa dành cho vua) và phía trên là Lầu Ngũ Phụng lợp ngói lưu ly vàng – xanh.',
    },
    enabled: true,
    sortOrder: 3,
  },
  {
    questId: 'sq_observation_challenge',
    title: 'Thử thách quan sát kiến trúc sông Hương',
    locationScope: 'STATION',
    locationLabel: 'Tuyến Sông Hương – Thiên Mụ',
    category: 'Kỹ năng quan sát',
    learningGoal: 'Nhận diện đặc điểm hình khối của Tháp Phước Duyên và Cầu Trường Tiền.',
    description: 'Kiểm tra khả năng quan sát chi tiết kiến trúc biểu tượng dọc đôi bờ sông Hương.',
    prompt: {
      question: 'Tháp Phước Duyên tại Chùa Thiên Mụ có bao nhiêu tầng và hình dáng mặt bằng như thế nào?',
      options: [
        '5 tầng, hình vuông',
        '7 tầng, hình bát giác',
        '9 tầng, hình tròn',
        '6 tầng, hình lục giác',
      ],
      correctIndex: 1,
      explanation: 'Tháp Phước Duyên cao khoảng 21m, gồm 7 tầng hình bát giác — biểu tượng kiến trúc nổi tiếng bên sông Hương.',
    },
    enabled: true,
    sortOrder: 4,
  },
  {
    questId: 'sq_waste_sorting',
    title: 'Phân loại rác bảo vệ di sản xanh',
    locationScope: 'SCHOOL',
    locationLabel: 'Sân trường & Không gian Di sản',
    category: 'Giáo dục môi trường',
    learningGoal: 'Thực hành phân loại rác thải đúng quy định khi tham quan di tích.',
    description: 'Cùng đội thanh niên xung kích FPT School Huế phân loại rác thải sau giờ tham quan thực địa.',
    prompt: {
      question: 'Chai nước nhựa rỗng và tờ rơi giấy cũ sau chuyến tham quan nên bỏ vào nhóm thùng rác nào?',
      options: [
        'Rác tái chế (sau khi đổ sạch nước và làm gọn)',
        'Rác hữu cơ dễ phân hủy',
        'Rác thải nguy hại',
        'Để lại ngay cạnh chân tường di tích',
      ],
      correctIndex: 0,
      explanation: 'Chai nhựa sạch và giấy khô thuộc nhóm rác tái chế, giúp giảm thiểu rác thải nhựa bảo vệ cảnh quan Huế xanh.',
    },
    enabled: true,
    sortOrder: 5,
  },
  {
    questId: 'sq_artisan_tools',
    title: 'Giúp nghệ nhân tìm dụng cụ làng nghề',
    locationScope: 'STATION',
    locationLabel: 'Làng nghề truyền thống Huế',
    category: 'Nghề thủ công Huế',
    learningGoal: 'Hiểu quy trình và công cụ của nghề làm nón lá, tranh làng Sình và hoa giấy Thanh Tiên.',
    description: 'Nghệ nhân đang chuẩn bị làm nón bài thơ và tranh dân gian — hãy chọn đúng bộ nguyên liệu.',
    prompt: {
      question: 'Nguyên liệu chính tạo nên những ván khắc in tranh dân gian Làng Sình truyền thống là gì?',
      options: [
        'Bản khắc gỗ mít, giấy dó quét điệp và màu tự nhiên',
        'Khuôn nhựa đúc công nghiệp và sơn dầu tổng hợp',
        'Tấm kính thủy tinh và mực in laser',
        'Vải bố dày và bột đá vôi',
      ],
      correctIndex: 0,
      explanation: 'Tranh Làng Sình nổi tiếng với kỹ thuật in mộc bản gỗ mít trên giấy dó quét hồ điệp và tô màu tự nhiên.',
    },
    enabled: true,
    sortOrder: 6,
  },
  {
    questId: 'sq_museum_info',
    title: 'Khám phá thông tin bảo tàng & ứng xử di sản',
    locationScope: 'LIBRARY',
    locationLabel: 'Phòng Tư liệu & Bảo tàng Huế',
    category: 'Văn hóa tham quan',
    learningGoal: 'Nắm vững quy tắc ứng xử văn minh khi học tập tại bảo tàng và di tích.',
    description: 'Hoàn thành câu hỏi ngắn về quy tắc bảo tồn hiện vật trong không gian trưng bày.',
    prompt: {
      question: 'Hành động nào sau đây thể hiện thái độ văn minh khi tham quan bảo tàng và di tích Huế?',
      options: [
        'Chạm tay trực tiếp lên hiện vật cổ để kiểm tra độ cứng',
        'Giữ trật tự, quan sát theo khoảng cách quy định, không viết vẽ lên tường di tích',
        'Bật đèn flash mạnh sát tủ kính cổ vật dễ phai màu',
        'Trèo qua dây rào bảo vệ để chụp ảnh gần hơn',
      ],
      correctIndex: 1,
      explanation: 'Tôn trọng khoảng cách bảo vệ, giữ trật tự và không tác động vật lý giúp bảo tồn lâu dài các hiện vật quý.',
    },
    enabled: true,
    sortOrder: 7,
  },
];

export interface UserWalletSnapshot {
  userId: string;
  heritagePoints: number;
  heritageCoins: number;
  totalCoinsEarned: number;
  totalCoinsSpent: number;
  ownedItemIds: string[];
  stampCount: number;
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

/**
 * Atomic SQLite transaction wrapper (BEGIN IMMEDIATE ... COMMIT).
 * Safely nests if an outer transaction is already active.
 */
function runAtomicTransaction<T>(db: DatabaseSync, work: () => T): T {
  let started = false;
  try {
    db.exec('BEGIN IMMEDIATE');
    started = true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.toLowerCase().includes('within a transaction')) {
      throw err;
    }
  }

  try {
    const result = work();
    if (started) {
      db.exec('COMMIT');
    }
    return result;
  } catch (err) {
    if (started) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
    }
    throw err;
  }
}

export function ensureEconomySchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_wallets (
      user_id TEXT PRIMARY KEY,
      heritage_points INTEGER NOT NULL DEFAULT 0 CHECK (heritage_points >= 0),
      heritage_coins INTEGER NOT NULL DEFAULT 200 CHECK (heritage_coins >= 0),
      total_coins_earned INTEGER NOT NULL DEFAULT 200 CHECK (total_coins_earned >= 0),
      total_coins_spent INTEGER NOT NULL DEFAULT 0 CHECK (total_coins_spent >= 0),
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
    CREATE INDEX IF NOT EXISTS idx_wallet_tx_type_created ON wallet_transactions(tx_type, created_at DESC);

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

    CREATE TABLE IF NOT EXISTS economy_reward_config (
      event_type TEXT PRIMARY KEY,
      points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
      coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
      label TEXT NOT NULL,
      daily_cap INTEGER,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS economy_transport_fares (
      mode_key TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      coin_cost INTEGER NOT NULL DEFAULT 0 CHECK (coin_cost >= 0),
      route_scope TEXT NOT NULL DEFAULT 'ROAD',
      enabled INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS economy_shop_catalog (
      item_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      sub_type TEXT,
      price_coins INTEGER NOT NULL DEFAULT 0 CHECK (price_coins >= 0),
      description TEXT NOT NULL,
      cultural_note TEXT,
      preview_color TEXT NOT NULL DEFAULT '#D97706',
      icon_key TEXT,
      avatar_cosmetic_id TEXT,
      equip_slot TEXT,
      permanent INTEGER NOT NULL DEFAULT 1,
      station_id TEXT,
      enabled INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 50,
      show_in_main_shop INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS economy_side_quests (
      quest_id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      location_scope TEXT NOT NULL,
      location_label TEXT NOT NULL,
      category TEXT NOT NULL,
      learning_goal TEXT NOT NULL,
      description TEXT NOT NULL,
      prompt_json TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS economy_side_quest_completions (
      user_id TEXT NOT NULL,
      quest_id TEXT NOT NULL,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, quest_id)
    );
  `);

  const nowIso = new Date().toISOString();

  // Seed RewardConfig defaults (INSERT OR IGNORE preserves admin edits!)
  const insertReward = db.prepare(
    `INSERT OR IGNORE INTO economy_reward_config (event_type, points, coins, label, daily_cap, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  for (const [eventType, cfg] of Object.entries(DEFAULT_ECONOMY_REWARDS)) {
    insertReward.run(eventType, cfg.points, cfg.coins, cfg.label, cfg.dailyCap ?? null, nowIso);
  }

  // Seed Transport Fares
  const insertFare = db.prepare(
    `INSERT OR IGNORE INTO economy_transport_fares (mode_key, label, coin_cost, route_scope, enabled, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  for (const fare of DEFAULT_TRANSPORT_FARES) {
    insertFare.run(fare.modeKey, fare.label, fare.coinCost, fare.routeScope, fare.enabled ? 1 : 0, nowIso);
  }

  // Seed Shop Catalog
  const insertShop = db.prepare(
    `INSERT OR IGNORE INTO economy_shop_catalog
      (item_id, name, category, sub_type, price_coins, description, cultural_note, preview_color, icon_key, avatar_cosmetic_id, equip_slot, permanent, station_id, enabled, sort_order, show_in_main_shop, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
  );
  for (const item of HERITAGE_SHOP_CATALOG) {
    insertShop.run(
      item.itemId,
      item.name,
      item.category,
      item.subType ?? null,
      item.priceCoins,
      item.description,
      item.culturalNote ?? null,
      item.previewColor,
      item.iconKey ?? null,
      item.avatarCosmeticId ?? null,
      item.equipSlot ?? null,
      item.permanent === false ? 0 : 1,
      item.stationId ?? null,
      item.sortOrder ?? 50,
      item.showInMainShop === false ? 0 : 1,
      nowIso,
    );
  }

  // Seed Educational Side Quests
  const insertQuest = db.prepare(
    `INSERT OR IGNORE INTO economy_side_quests
      (quest_id, title, location_scope, location_label, category, learning_goal, description, prompt_json, enabled, sort_order, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const q of DEFAULT_SIDE_QUESTS) {
    insertQuest.run(
      q.questId,
      q.title,
      q.locationScope,
      q.locationLabel,
      q.category,
      q.learningGoal,
      q.description,
      JSON.stringify(q.prompt),
      q.enabled ? 1 : 0,
      q.sortOrder,
      nowIso,
    );
  }
}

export function getRewardConfigList(db: DatabaseSync): RewardConfigItem[] {
  ensureEconomySchema(db);
  const rows = db
    .prepare(`SELECT event_type, points, coins, label, daily_cap, updated_at FROM economy_reward_config`)
    .all() as Array<{
    event_type: EconomyRewardEventType;
    points: number;
    coins: number;
    label: string;
    daily_cap: number | null;
    updated_at: string;
  }>;
  return rows.map((r) => ({
    eventType: r.event_type,
    points: Number(r.points),
    coins: Number(r.coins),
    label: r.label,
    dailyCap: r.daily_cap === null ? null : Number(r.daily_cap),
    updatedAt: r.updated_at,
  }));
}

export function getRewardConfigForEvent(
  db: DatabaseSync,
  eventType: EconomyRewardEventType,
): { points: number; coins: number; label: string; dailyCap: number | null } {
  ensureEconomySchema(db);
  const row = db
    .prepare(`SELECT points, coins, label, daily_cap FROM economy_reward_config WHERE event_type = ?`)
    .get(eventType) as
    | { points: number; coins: number; label: string; daily_cap: number | null }
    | undefined;
  if (row) {
    return {
      points: Number(row.points),
      coins: Number(row.coins),
      label: row.label,
      dailyCap: row.daily_cap === null ? null : Number(row.daily_cap),
    };
  }
  const fallback = DEFAULT_ECONOMY_REWARDS[eventType];
  return {
    points: fallback.points,
    coins: fallback.coins,
    label: fallback.label,
    dailyCap: fallback.dailyCap ?? null,
  };
}

export function getTransportFareList(db: DatabaseSync): TransportFareConfig[] {
  ensureEconomySchema(db);
  const rows = db
    .prepare(`SELECT mode_key, label, coin_cost, route_scope, enabled, updated_at FROM economy_transport_fares ORDER BY coin_cost ASC, mode_key ASC`)
    .all() as Array<{
    mode_key: string;
    label: string;
    coin_cost: number;
    route_scope: 'ROAD_SHORT' | 'ROAD' | 'WATERWAY';
    enabled: number;
    updated_at: string;
  }>;
  return rows.map((r) => ({
    modeKey: r.mode_key,
    label: r.label,
    coinCost: Number(r.coin_cost),
    routeScope: r.route_scope,
    enabled: Boolean(r.enabled),
    updatedAt: r.updated_at,
  }));
}

export function getTransportCostMap(db: DatabaseSync): Record<string, number> {
  const fares = getTransportFareList(db);
  const map: Record<string, number> = {};
  for (const f of fares) {
    if (f.enabled) {
      map[f.modeKey] = f.coinCost;
    }
  }
  return map;
}

export function getShopCatalogFromDb(
  db: DatabaseSync,
  options: { includeHidden?: boolean; includeDisabled?: boolean } = {},
): HeritageShopItem[] {
  ensureEconomySchema(db);
  const clauses: string[] = [];
  if (!options.includeHidden) clauses.push('show_in_main_shop = 1');
  if (!options.includeDisabled) clauses.push('enabled = 1');
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT item_id, name, category, sub_type, price_coins, description, cultural_note, preview_color,
              icon_key, avatar_cosmetic_id, equip_slot, permanent, station_id, enabled, sort_order, show_in_main_shop
       FROM economy_shop_catalog ${where}
       ORDER BY sort_order ASC, price_coins ASC`,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    itemId: String(r.item_id),
    name: String(r.name),
    category: String(r.category) as ShopItemCategory,
    subType: r.sub_type ? String(r.sub_type) : undefined,
    priceCoins: Number(r.price_coins),
    description: String(r.description),
    culturalNote: r.cultural_note ? String(r.cultural_note) : undefined,
    previewColor: String(r.preview_color),
    iconKey: r.icon_key ? String(r.icon_key) : undefined,
    avatarCosmeticId: r.avatar_cosmetic_id ? String(r.avatar_cosmetic_id) : undefined,
    equipSlot: r.equip_slot ? (String(r.equip_slot) as 'OUTFIT' | 'ACCESSORY') : null,
    permanent: Boolean(r.permanent),
    stationId: r.station_id ? String(r.station_id) : null,
    enabled: Boolean(r.enabled),
    sortOrder: Number(r.sort_order),
    showInMainShop: Boolean(r.show_in_main_shop),
  }));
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
  runAtomicTransaction(db, () => {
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
  });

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
  const item = getShopCatalogFromDb(db, { includeHidden: true }).find(
    (i) => i.itemId === params.itemId && i.category === 'AO_DAI_RENTAL',
  );
  if (!item) {
    return { ok: false, status: 404, code: 'AODAI_NOT_FOUND', message: 'Không tìm thấy mẫu áo dài hợp lệ.' };
  }

  return runAtomicTransaction(db, () => {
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
       WHERE user_id = ? AND heritage_coins >= ?`,
    ).run(item.priceCoins, item.priceCoins, nowIso, params.userId, item.priceCoins);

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
  });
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
  const item = getShopCatalogFromDb(db, { includeHidden: true }).find(
    (i) => i.itemId === params.itemId && i.category === 'DRINK',
  );
  if (!item) {
    return { ok: false, status: 404, code: 'DRINK_NOT_FOUND', message: 'Không tìm thấy đồ uống trong máy bán nước.' };
  }

  return runAtomicTransaction(db, () => {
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
       WHERE user_id = ? AND heritage_coins >= ?`,
    ).run(item.priceCoins, item.priceCoins, nowIso, params.userId, item.priceCoins);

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
  });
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

/**
 * Ensures every account has a wallet with its one-time WELCOME_BONUS (200 xu default).
 * Never resets existing data and never double-grants the welcome bonus.
 */
export function ensureUserWallet(db: DatabaseSync, userId: string): void {
  ensureEconomySchema(db);
  const existing = db.prepare('SELECT user_id FROM user_wallets WHERE user_id = ?').get(userId);
  if (existing) return;

  runAtomicTransaction(db, () => {
    const doubleCheck = db.prepare('SELECT user_id FROM user_wallets WHERE user_id = ?').get(userId);
    if (doubleCheck) return;

    const welcome = getRewardConfigForEvent(db, 'WELCOME_BONUS');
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

    // Grant free starter uniform automatically so students always own it
    db.prepare(`INSERT OR IGNORE INTO user_inventory (user_id, item_id, purchased_at) VALUES (?, 'shop_uniform_default', ?)`).run(
      userId,
      nowIso,
    );
  });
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
       FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 60`,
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

  let stampCount = 0;
  try {
    const stampRow = db
      .prepare('SELECT COUNT(*) AS cnt FROM user_stamps WHERE user_id = ?')
      .get(userId) as { cnt: number } | undefined;
    stampCount = Number(stampRow?.cnt ?? 0);
  } catch {
    stampCount = 0;
  }

  return {
    userId: row.user_id,
    heritagePoints: Number(row.heritage_points),
    heritageCoins: Number(row.heritage_coins),
    totalCoinsEarned: Number(row.total_coins_earned),
    totalCoinsSpent: Number(row.total_coins_spent),
    ownedItemIds: invRows.map((r) => r.item_id),
    stampCount,
    transactions: txRows.map((t) => ({
      txId: t.tx_id,
      txType: t.tx_type,
      pointsDelta: Number(t.points_delta),
      coinsDelta: Number(t.coins_delta),
      balanceAfter: Number(t.balance_after),
      reason: t.reason,
      createdAt: t.created_at,
    })),
  };
}

/**
 * Idempotently grants a server-verified reward for a unique txId (never double-rewards!).
 * Enforces configured daily caps (e.g., Arena match rewards anti-farm).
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
): { ok: true; applied: boolean; capped?: boolean; wallet: UserWalletSnapshot } {
  ensureUserWallet(db, params.userId);
  if (params.eventType === 'WELCOME_BONUS') {
    return { ok: true, applied: false, wallet: getUserWalletSnapshot(db, params.userId) };
  }

  return runAtomicTransaction(db, () => {
    const dup = db
      .prepare('SELECT tx_id FROM wallet_transactions WHERE tx_id = ?')
      .get(params.txId);
    if (dup) {
      return { ok: true, applied: false, wallet: getUserWalletSnapshot(db, params.userId) };
    }

    const reward = getRewardConfigForEvent(db, params.eventType);

    // Enforce daily cap if configured (prevents infinite arena/tournament farming)
    if (reward.dailyCap !== null && reward.dailyCap > 0) {
      const todayPrefix = new Date().toISOString().slice(0, 10);
      const countRow = db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM wallet_transactions
           WHERE user_id = ? AND tx_type = ? AND created_at LIKE ?`,
        )
        .get(params.userId, params.eventType, `${todayPrefix}%`) as { cnt: number };
      if (Number(countRow?.cnt ?? 0) >= reward.dailyCap) {
        return {
          ok: true,
          applied: false,
          capped: true,
          wallet: getUserWalletSnapshot(db, params.userId),
        };
      }
    }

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
  });
}

/**
 * Atomically & idempotently charges Xu Di sản for a shop item or transport ticket.
 * - Never touches heritage_points.
 * - Rejects insufficient balance (never goes negative).
 * - Rejects duplicate permanent item purchases.
 * - Validates transport route compatibility when stationId is provided.
 */
export function spendHeritageCoins(
  db: DatabaseSync,
  params: {
    userId: string;
    txId: string;
    kind: 'SHOP_ITEM' | 'TRANSPORT_TICKET';
    itemId?: string;
    transportMode?: string;
    stationId?: string;
  },
): { ok: boolean; status: number; code?: string; message?: string; applied?: boolean; wallet?: UserWalletSnapshot } {
  ensureUserWallet(db, params.userId);

  return runAtomicTransaction(db, () => {
    const dup = db
      .prepare('SELECT tx_id FROM wallet_transactions WHERE tx_id = ?')
      .get(params.txId);
    if (dup) {
      return { ok: true, status: 200, applied: false, wallet: getUserWalletSnapshot(db, params.userId) };
    }

    let cost = 0;
    let reason = '';

    if (params.kind === 'SHOP_ITEM') {
      const item = getShopCatalogFromDb(db, { includeHidden: true, includeDisabled: false }).find(
        (i) => i.itemId === params.itemId,
      );
      if (!item) {
        return { ok: false, status: 404, code: 'ITEM_NOT_FOUND', message: 'Không tìm thấy vật phẩm trong cửa hàng hoặc vật phẩm đang tạm ẩn.' };
      }
      if (item.permanent !== false) {
        const owned = db
          .prepare('SELECT item_id FROM user_inventory WHERE user_id = ? AND item_id = ?')
          .get(params.userId, item.itemId);
        if (owned) {
          return { ok: false, status: 409, code: 'ALREADY_OWNED', message: 'Bạn đã sở hữu vật phẩm này.' };
        }
      }
      cost = item.priceCoins;
      reason = `Mua vật phẩm: ${item.name}`;
    } else {
      const modeKey = String(params.transportMode ?? '').toUpperCase();
      const fares = getTransportCostMap(db);
      if (!(modeKey in fares)) {
        return { ok: false, status: 400, code: 'INVALID_TRANSPORT', message: 'Phương tiện không hợp lệ hoặc đang tạm ngưng.' };
      }
      const routeCheck = isTransportModeValidForStation(modeKey, params.stationId);
      if (!routeCheck.valid) {
        return {
          ok: false,
          status: 400,
          code: 'ROUTE_VEHICLE_MISMATCH',
          message: routeCheck.reason ?? 'Phương tiện không phù hợp với tuyến đường này.',
        };
      }
      cost = fares[modeKey];
      const fareObj = getTransportFareList(db).find((f) => f.modeKey === modeKey);
      reason = params.stationId
        ? `Vé ${fareObj?.label ?? modeKey} đến ${params.stationId}`
        : `Vé di chuyển: ${modeKey}`;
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
    const updated = db
      .prepare(
        `UPDATE user_wallets
         SET heritage_coins = heritage_coins - ?,
             total_coins_spent = total_coins_spent + ?,
             updated_at = ?
         WHERE user_id = ? AND heritage_coins >= ?`,
      )
      .run(cost, cost, nowIso, params.userId, cost);

    if (updated.changes === 0) {
      return {
        ok: false,
        status: 400,
        code: 'INSUFFICIENT_COINS',
        message: 'Số dư Xu Di sản không đủ để hoàn tất giao dịch.',
      };
    }

    if (params.kind === 'SHOP_ITEM' && params.itemId) {
      db.prepare('INSERT OR IGNORE INTO user_inventory (user_id, item_id, purchased_at) VALUES (?, ?, ?)').run(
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
      JSON.stringify({ itemId: params.itemId, transportMode: params.transportMode, stationId: params.stationId }),
      nowIso,
    );

    return { ok: true, status: 200, applied: true, wallet: getUserWalletSnapshot(db, params.userId) };
  });
}

/**
 * Refunds a failed transport transaction strictly once (atomic).
 */
export function refundFailedTransportOnce(
  db: DatabaseSync,
  userId: string,
  originalTxId: string,
): { ok: boolean; refunded: boolean; wallet: UserWalletSnapshot } {
  ensureUserWallet(db, userId);

  return runAtomicTransaction(db, () => {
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
  });
}

/**
 * Equips or unequips an owned cosmetic shop item onto the student's persisted character.
 * Never auto-equips on purchase; only updates when explicitly called by the student.
 */
export function equipShopItemOnCharacter(
  db: DatabaseSync,
  params: { userId: string; itemId: string; equip: boolean },
): {
  ok: boolean;
  status: number;
  code?: string;
  message?: string;
  character?: SerializedCharacter | null;
  wallet?: UserWalletSnapshot;
} {
  ensureUserWallet(db, params.userId);
  const item = getShopCatalogFromDb(db, { includeHidden: true, includeDisabled: true }).find(
    (i) => i.itemId === params.itemId,
  );
  if (!item || !item.avatarCosmeticId || !item.equipSlot) {
    return {
      ok: false,
      status: 400,
      code: 'NOT_EQUIPPABLE',
      message: 'Vật phẩm này thuộc bộ sưu tập lưu niệm/phương tiện và không trang bị trực tiếp lên nhân vật.',
    };
  }

  const isFreeDefault = item.itemId === 'shop_uniform_default' || item.priceCoins === 0;
  if (!isFreeDefault) {
    const owned = db
      .prepare('SELECT item_id FROM user_inventory WHERE user_id = ? AND item_id = ?')
      .get(params.userId, item.itemId);
    if (!owned) {
      return {
        ok: false,
        status: 403,
        code: 'ITEM_NOT_OWNED',
        message: 'Em cần mua vật phẩm này trong Cửa hàng Di sản trước khi trang bị.',
      };
    }
  }

  const existingChar = getStudentCharacterByUserId(db, params.userId);
  if (!existingChar) {
    return {
      ok: false,
      status: 409,
      code: 'CHARACTER_REQUIRED',
      message: 'Hãy hoàn tất bước tạo nhân vật trước khi thay đổi trang phục.',
    };
  }

  const nowIso = new Date().toISOString();
  let nextOutfitId = existingChar.outfitId;
  let nextAccessories = [...existingChar.accessoryIds];

  if (item.equipSlot === 'OUTFIT') {
    if (params.equip) {
      if (!(ALLOWED_OUTFIT_IDS as readonly string[]).includes(item.avatarCosmeticId)) {
        return { ok: false, status: 400, code: 'INVALID_OUTFIT', message: 'Mã trang phục không hợp lệ.' };
      }
      nextOutfitId = item.avatarCosmeticId;
    } else {
      nextOutfitId = 'uniform_default';
    }
  } else if (item.equipSlot === 'ACCESSORY') {
    if (params.equip) {
      if (!(ALLOWED_ACCESSORY_IDS as readonly string[]).includes(item.avatarCosmeticId)) {
        return { ok: false, status: 400, code: 'INVALID_ACCESSORY', message: 'Mã phụ kiện không hợp lệ.' };
      }
      if (!nextAccessories.includes(item.avatarCosmeticId)) {
        nextAccessories.push(item.avatarCosmeticId);
      }
    } else {
      nextAccessories = nextAccessories.filter((id) => id !== item.avatarCosmeticId);
    }
  }

  runAtomicTransaction(db, () => {
    db.prepare(
      `UPDATE characters
       SET outfit_id = ?,
           accessory_ids_json = ?,
           version = version + 1,
           updated_at = ?
       WHERE user_id = ?`,
    ).run(nextOutfitId, JSON.stringify(nextAccessories), nowIso, params.userId);
  });

  return {
    ok: true,
    status: 200,
    character: getStudentCharacterByUserId(db, params.userId),
    wallet: getUserWalletSnapshot(db, params.userId),
  };
}

// ============================================================================
// EDUCATIONAL SIDE QUESTS (V12.0 §10)
// ============================================================================

export function getSideQuestsForUser(
  db: DatabaseSync,
  userId: string,
  includeDisabled = false,
): Array<
  Omit<EconomySideQuest, 'prompt'> & {
    completed: boolean;
    completedAt: string | null;
    rewardPoints: number;
    rewardCoins: number;
    prompt: { question: string; options: string[] };
  }
> {
  ensureEconomySchema(db);
  const reward = getRewardConfigForEvent(db, 'SIDE_QUEST_COMPLETE');
  const where = includeDisabled ? '' : 'WHERE q.enabled = 1';
  const rows = db
    .prepare(
      `SELECT q.quest_id, q.title, q.location_scope, q.location_label, q.category, q.learning_goal,
              q.description, q.prompt_json, q.enabled, q.sort_order, c.completed_at
       FROM economy_side_quests q
       LEFT JOIN economy_side_quest_completions c ON c.quest_id = q.quest_id AND c.user_id = ?
       ${where}
       ORDER BY q.sort_order ASC`,
    )
    .all(userId) as Array<Record<string, unknown>>;

  return rows.map((r) => {
    const parsed = JSON.parse(String(r.prompt_json || '{}')) as SideQuestPrompt;
    return {
      questId: String(r.quest_id),
      title: String(r.title),
      locationScope: String(r.location_scope) as 'SCHOOL' | 'LIBRARY' | 'STATION',
      locationLabel: String(r.location_label),
      category: String(r.category),
      learningGoal: String(r.learning_goal),
      description: String(r.description),
      enabled: Boolean(r.enabled),
      sortOrder: Number(r.sort_order),
      completed: Boolean(r.completed_at),
      completedAt: r.completed_at ? String(r.completed_at) : null,
      rewardPoints: reward.points,
      rewardCoins: reward.coins,
      // Never leak correctIndex before submission
      prompt: {
        question: parsed.question,
        options: parsed.options,
      },
    };
  });
}

export function submitSideQuestAnswer(
  db: DatabaseSync,
  params: { userId: string; questId: string; selectedIndex: number },
): {
  ok: boolean;
  status: number;
  correct?: boolean;
  alreadyCompleted?: boolean;
  rewardApplied?: boolean;
  explanation?: string;
  message?: string;
  wallet?: UserWalletSnapshot;
} {
  ensureUserWallet(db, params.userId);
  const row = db
    .prepare(`SELECT quest_id, title, prompt_json, enabled FROM economy_side_quests WHERE quest_id = ?`)
    .get(params.questId) as
    | { quest_id: string; title: string; prompt_json: string; enabled: number }
    | undefined;

  if (!row || !row.enabled) {
    return { ok: false, status: 404, message: 'Nhiệm vụ phụ không tồn tại hoặc đang được tạm tắt.' };
  }

  const prompt = JSON.parse(row.prompt_json) as SideQuestPrompt;
  if (!Number.isInteger(params.selectedIndex) || params.selectedIndex < 0 || params.selectedIndex >= prompt.options.length) {
    return { ok: false, status: 400, message: 'Lựa chọn trả lời không hợp lệ.' };
  }

  const isCorrect = params.selectedIndex === prompt.correctIndex;
  if (!isCorrect) {
    return {
      ok: true,
      status: 200,
      correct: false,
      alreadyCompleted: false,
      rewardApplied: false,
      message: 'Chưa chính xác. Hãy đọc kỹ mục tiêu học tập và thử lại nhé!',
      wallet: getUserWalletSnapshot(db, params.userId),
    };
  }

  return runAtomicTransaction(db, () => {
    const existing = db
      .prepare(`SELECT completed_at FROM economy_side_quest_completions WHERE user_id = ? AND quest_id = ?`)
      .get(params.userId, row.quest_id);

    const nowIso = new Date().toISOString();
    if (!existing) {
      db.prepare(
        `INSERT INTO economy_side_quest_completions (user_id, quest_id, completed_at) VALUES (?, ?, ?)`,
      ).run(params.userId, row.quest_id, nowIso);
    }

    const rewardResult = grantEconomyReward(db, {
      userId: params.userId,
      txId: `side_quest_${row.quest_id}_${params.userId}`,
      eventType: 'SIDE_QUEST_COMPLETE',
      customReason: `Nhiệm vụ phụ: ${row.title}`,
      metadata: { questId: row.quest_id },
    });

    return {
      ok: true,
      status: 200,
      correct: true,
      alreadyCompleted: Boolean(existing),
      rewardApplied: rewardResult.applied,
      explanation: prompt.explanation,
      message: rewardResult.applied
        ? 'Chính xác! Em đã nhận thưởng Điểm Di sản và Xu Di sản.'
        : 'Chính xác! Em đã ôn tập lại nhiệm vụ phụ này (phần thưởng chỉ cộng một lần đầu).',
      wallet: rewardResult.wallet,
    };
  });
}

// ============================================================================
// ADMIN ECONOMY MANAGEMENT & TEACHER READ-ONLY ANALYTICS (V12.0 §12)
// ============================================================================

export function updateRewardConfigEntry(
  db: DatabaseSync,
  params: { eventType: EconomyRewardEventType; points: number; coins: number; dailyCap?: number | null },
): RewardConfigItem {
  ensureEconomySchema(db);
  const points = Math.max(0, Math.min(5000, Math.round(params.points)));
  const coins = Math.max(0, Math.min(5000, Math.round(params.coins)));
  const dailyCap =
    params.dailyCap === undefined || params.dailyCap === null || params.dailyCap === 0
      ? null
      : Math.max(1, Math.min(50, Math.round(params.dailyCap)));
  const nowIso = new Date().toISOString();

  db.prepare(
    `UPDATE economy_reward_config
     SET points = ?, coins = ?, daily_cap = ?, updated_at = ?
     WHERE event_type = ?`,
  ).run(points, coins, dailyCap, nowIso, params.eventType);

  const cfg = getRewardConfigForEvent(db, params.eventType);
  return {
    eventType: params.eventType,
    points: cfg.points,
    coins: cfg.coins,
    label: cfg.label,
    dailyCap: cfg.dailyCap,
    updatedAt: nowIso,
  };
}

export function updateTransportFareEntry(
  db: DatabaseSync,
  params: { modeKey: string; coinCost: number; enabled?: boolean },
): TransportFareConfig | null {
  ensureEconomySchema(db);
  const key = params.modeKey.trim().toUpperCase();
  const existing = db
    .prepare(`SELECT mode_key, label, route_scope, enabled FROM economy_transport_fares WHERE mode_key = ?`)
    .get(key) as { mode_key: string; label: string; route_scope: 'ROAD_SHORT' | 'ROAD' | 'WATERWAY'; enabled: number } | undefined;
  if (!existing) return null;

  // Never allow disabling or charging for WALK / SCHOOL_SHUTTLE free educational access
  const safeCost = key === 'WALK' || key === 'SCHOOL_SHUTTLE' ? 0 : Math.max(0, Math.min(1000, Math.round(params.coinCost)));
  const safeEnabled = key === 'WALK' || key === 'SCHOOL_SHUTTLE' ? 1 : params.enabled === false ? 0 : 1;
  const nowIso = new Date().toISOString();

  db.prepare(
    `UPDATE economy_transport_fares SET coin_cost = ?, enabled = ?, updated_at = ? WHERE mode_key = ?`,
  ).run(safeCost, safeEnabled, nowIso, key);

  return {
    modeKey: key,
    label: existing.label,
    coinCost: safeCost,
    routeScope: existing.route_scope,
    enabled: Boolean(safeEnabled),
    updatedAt: nowIso,
  };
}

export function updateShopCatalogItem(
  db: DatabaseSync,
  itemId: string,
  patch: {
    name?: string;
    priceCoins?: number;
    description?: string;
    culturalNote?: string;
    enabled?: boolean;
  },
): HeritageShopItem | null {
  ensureEconomySchema(db);
  const existing = getShopCatalogFromDb(db, { includeHidden: true, includeDisabled: true }).find(
    (i) => i.itemId === itemId,
  );
  if (!existing) return null;

  const nextName = patch.name !== undefined ? String(patch.name).trim().slice(0, 80) || existing.name : existing.name;
  const nextPrice =
    patch.priceCoins !== undefined
      ? itemId === 'shop_uniform_default'
        ? 0
        : Math.max(0, Math.min(10000, Math.round(Number(patch.priceCoins))))
      : existing.priceCoins;
  const nextDesc =
    patch.description !== undefined ? String(patch.description).trim().slice(0, 260) : existing.description;
  const nextNote =
    patch.culturalNote !== undefined ? String(patch.culturalNote).trim().slice(0, 260) : existing.culturalNote ?? null;
  const nextEnabled = patch.enabled !== undefined ? (patch.enabled ? 1 : 0) : existing.enabled ? 1 : 0;
  const nowIso = new Date().toISOString();

  db.prepare(
    `UPDATE economy_shop_catalog
     SET name = ?, price_coins = ?, description = ?, cultural_note = ?, enabled = ?, updated_at = ?
     WHERE item_id = ?`,
  ).run(nextName, nextPrice, nextDesc, nextNote, nextEnabled, nowIso, itemId);

  return getShopCatalogFromDb(db, { includeHidden: true, includeDisabled: true }).find((i) => i.itemId === itemId) ?? null;
}

export function createShopCatalogItem(
  db: DatabaseSync,
  input: {
    itemId: string;
    name: string;
    category: 'OUTFIT' | 'ACCESSORY' | 'SOUVENIR' | 'VEHICLE';
    priceCoins: number;
    description: string;
    culturalNote?: string;
    previewColor?: string;
  },
): { ok: boolean; status: number; message?: string; item?: HeritageShopItem } {
  ensureEconomySchema(db);
  const cleanId = input.itemId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  const cleanName = input.name.trim().slice(0, 80);
  if (!cleanId || !cleanName) {
    return { ok: false, status: 400, message: 'Mã vật phẩm và tên vật phẩm không được để trống.' };
  }
  const exists = db.prepare(`SELECT item_id FROM economy_shop_catalog WHERE item_id = ?`).get(cleanId);
  if (exists) {
    return { ok: false, status: 409, message: 'Mã vật phẩm đã tồn tại trong danh mục.' };
  }
  const price = Math.max(0, Math.min(10000, Math.round(Number(input.priceCoins || 0))));
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO economy_shop_catalog
      (item_id, name, category, price_coins, description, cultural_note, preview_color, permanent, enabled, sort_order, show_in_main_shop, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, 60, 1, ?)`,
  ).run(
    cleanId,
    cleanName,
    input.category,
    price,
    input.description.trim().slice(0, 260) || 'Vật phẩm lưu niệm di sản Huế.',
    input.culturalNote?.trim().slice(0, 260) ?? null,
    input.previewColor?.trim().slice(0, 20) || '#D97706',
    nowIso,
  );
  const created = getShopCatalogFromDb(db, { includeHidden: true, includeDisabled: true }).find((i) => i.itemId === cleanId);
  return { ok: true, status: 201, item: created };
}

export function toggleSideQuestEnabled(db: DatabaseSync, questId: string, enabled: boolean): boolean {
  ensureEconomySchema(db);
  const result = db
    .prepare(`UPDATE economy_side_quests SET enabled = ?, updated_at = ? WHERE quest_id = ?`)
    .run(enabled ? 1 : 0, new Date().toISOString(), questId);
  return result.changes > 0;
}

export function adminAdjustUserBalance(
  db: DatabaseSync,
  params: {
    actorUserId: string;
    actorDisplayName: string;
    targetUserId: string;
    coinsDelta: number;
    reason: string;
    ipAddress?: string | null;
  },
): { ok: boolean; status: number; message?: string; wallet?: UserWalletSnapshot } {
  ensureEconomySchema(db);
  const reason = params.reason.trim();
  if (reason.length < 5) {
    return { ok: false, status: 400, message: 'Vui lòng nhập lý do điều chỉnh số dư tối thiểu 5 ký tự để lưu nhật ký kiểm toán.' };
  }
  const delta = Math.round(Number(params.coinsDelta));
  if (!Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 5000) {
    return { ok: false, status: 400, message: 'Mức điều chỉnh xu phải khác 0 và nằm trong phạm vi ±5.000 xu.' };
  }

  const targetUser = db
    .prepare(`SELECT id, login_identifier, display_name FROM users WHERE id = ?`)
    .get(params.targetUserId) as { id: string; login_identifier: string; display_name: string } | undefined;
  if (!targetUser) {
    return { ok: false, status: 404, message: 'Không tìm thấy tài khoản học sinh cần điều chỉnh.' };
  }

  ensureUserWallet(db, targetUser.id);

  return runAtomicTransaction(db, () => {
    const current = db
      .prepare(`SELECT heritage_coins FROM user_wallets WHERE user_id = ?`)
      .get(targetUser.id) as { heritage_coins: number };

    const nextBalance = current.heritage_coins + delta;
    if (nextBalance < 0) {
      return {
        ok: false,
        status: 400,
        message: `Không thể trừ vượt quá số dư hiện có (${current.heritage_coins} xu).`,
      };
    }

    const nowIso = new Date().toISOString();
    const earnedInc = delta > 0 ? delta : 0;
    const spentInc = delta < 0 ? Math.abs(delta) : 0;

    db.prepare(
      `UPDATE user_wallets
       SET heritage_coins = ?,
           total_coins_earned = total_coins_earned + ?,
           total_coins_spent = total_coins_spent + ?,
           updated_at = ?
       WHERE user_id = ?`,
    ).run(nextBalance, earnedInc, spentInc, nowIso, targetUser.id);

    const txId = `admin_adj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    db.prepare(
      `INSERT INTO wallet_transactions
        (tx_id, user_id, tx_type, points_delta, coins_delta, balance_after, reason, metadata_json, created_at)
       VALUES (?, ?, 'ADMIN_ADJUSTMENT', 0, ?, ?, ?, ?, ?)`,
    ).run(
      txId,
      targetUser.id,
      delta,
      nextBalance,
      `Điều chỉnh quản trị: ${reason}`,
      JSON.stringify({ actorUserId: params.actorUserId, actorDisplayName: params.actorDisplayName }),
      nowIso,
    );

    recordAdminAuditLog(db, {
      actorUserId: params.actorUserId,
      actorDisplayName: params.actorDisplayName,
      actionType: 'ECONOMY_BALANCE_ADJUSTED',
      targetUserId: targetUser.id,
      targetIdentifier: targetUser.login_identifier,
      summary: `Điều chỉnh ${delta > 0 ? '+' : ''}${delta} Xu Di sản cho ${targetUser.display_name}. Lý do: ${reason}`,
      details: { txId, delta, previousBalance: current.heritage_coins, nextBalance, reason },
      ipAddress: params.ipAddress ?? null,
    });

    return { ok: true, status: 200, wallet: getUserWalletSnapshot(db, targetUser.id) };
  });
}

export function getAdminEconomyOverview(db: DatabaseSync) {
  ensureEconomySchema(db);

  const totals = db
    .prepare(
      `SELECT
        COUNT(*) AS wallet_count,
        COALESCE(SUM(heritage_coins), 0) AS circulating_coins,
        COALESCE(SUM(total_coins_earned), 0) AS total_issued_coins,
        COALESCE(SUM(total_coins_spent), 0) AS total_spent_coins,
        COALESCE(SUM(heritage_points), 0) AS total_heritage_points
       FROM user_wallets`,
    )
    .get() as Record<string, number>;

  const txCountRow = db.prepare(`SELECT COUNT(*) AS cnt FROM wallet_transactions`).get() as { cnt: number };

  const recentTransactions = db
    .prepare(
      `SELECT t.tx_id, t.user_id, u.display_name, u.login_identifier, t.tx_type,
              t.points_delta, t.coins_delta, t.balance_after, t.reason, t.created_at
       FROM wallet_transactions t
       LEFT JOIN users u ON u.id = t.user_id
       ORDER BY t.created_at DESC
       LIMIT 60`,
    )
    .all() as Array<Record<string, unknown>>;

  // Anomaly detection: high-frequency bursts (>8 transactions in last hour) or large single-tx deltas (>= 400 xu)
  const highFreqUsers = db
    .prepare(
      `SELECT t.user_id, u.display_name, u.login_identifier, COUNT(*) AS tx_count, SUM(t.coins_delta) AS net_delta
       FROM wallet_transactions t
       LEFT JOIN users u ON u.id = t.user_id
       WHERE t.created_at >= datetime('now', '-1 hour') AND t.tx_type != 'WELCOME_BONUS'
       GROUP BY t.user_id
       HAVING COUNT(*) >= 12`,
    )
    .all() as Array<Record<string, unknown>>;

  const largeTx = db
    .prepare(
      `SELECT t.tx_id, t.user_id, u.display_name, t.tx_type, t.coins_delta, t.reason, t.created_at
       FROM wallet_transactions t
       LEFT JOIN users u ON u.id = t.user_id
       WHERE ABS(t.coins_delta) >= 400 AND t.tx_type NOT IN ('ALL_8_STATIONS_COMPLETE', 'ADMIN_ADJUSTMENT')
       ORDER BY t.created_at DESC
       LIMIT 20`,
    )
    .all() as Array<Record<string, unknown>>;

  const anomalies: Array<{
    id: string;
    severity: 'WARNING' | 'CRITICAL';
    type: string;
    userId: string;
    displayName: string;
    detail: string;
    detectedAt: string;
  }> = [
    ...highFreqUsers.map((r) => ({
      id: `burst_${String(r.user_id)}`,
      severity: 'WARNING' as const,
      type: 'HIGH_TX_VELOCITY',
      userId: String(r.user_id),
      displayName: String(r.display_name ?? r.user_id),
      detail: `${Number(r.tx_count)} giao dịch trong 60 phút gần nhất (biến động ròng ${Number(r.net_delta)} xu).`,
      detectedAt: new Date().toISOString(),
    })),
    ...largeTx.map((r) => ({
      id: `large_${String(r.tx_id)}`,
      severity: 'CRITICAL' as const,
      type: 'UNUSUAL_DELTA',
      userId: String(r.user_id),
      displayName: String(r.display_name ?? r.user_id),
      detail: `Giao dịch ${String(r.tx_type)} biến động ${Number(r.coins_delta)} xu (${String(r.reason)}).`,
      detectedAt: String(r.created_at),
    })),
  ];

  const studentWallets = db
    .prepare(
      `SELECT u.id AS user_id, u.display_name, u.login_identifier, u.class_code,
              COALESCE(w.heritage_points, 0) AS heritage_points,
              COALESCE(w.heritage_coins, 0) AS heritage_coins,
              COALESCE(w.total_coins_earned, 0) AS total_coins_earned,
              COALESCE(w.total_coins_spent, 0) AS total_coins_spent,
              (SELECT COUNT(*) FROM user_stamps s WHERE s.user_id = u.id) AS stamp_count,
              (SELECT COUNT(*) FROM user_inventory inv WHERE inv.user_id = u.id) AS owned_items_count
       FROM users u
       LEFT JOIN user_wallets w ON w.user_id = u.id
       WHERE u.role = 'STUDENT'
       ORDER BY COALESCE(w.heritage_points, 0) DESC, u.created_at DESC
       LIMIT 80`,
    )
    .all() as Array<Record<string, unknown>>;

  return {
    kpis: {
      walletCount: Number(totals.wallet_count ?? 0),
      totalIssuedCoins: Number(totals.total_issued_coins ?? 0),
      totalSpentCoins: Number(totals.total_spent_coins ?? 0),
      circulatingCoins: Number(totals.circulating_coins ?? 0),
      totalHeritagePoints: Number(totals.total_heritage_points ?? 0),
      totalTransactions: Number(txCountRow?.cnt ?? 0),
      anomalyCount: anomalies.length,
    },
    rewardConfig: getRewardConfigList(db),
    transportFares: getTransportFareList(db),
    shopCatalog: getShopCatalogFromDb(db, { includeHidden: false, includeDisabled: true }),
    sideQuests: getSideQuestsForUser(db, '__admin__', true),
    anomalies,
    studentWallets: studentWallets.map((w) => ({
      userId: String(w.user_id),
      displayName: String(w.display_name),
      loginIdentifier: String(w.login_identifier),
      classCode: w.class_code ? String(w.class_code) : null,
      heritagePoints: Number(w.heritage_points),
      heritageCoins: Number(w.heritage_coins),
      totalCoinsEarned: Number(w.total_coins_earned),
      totalCoinsSpent: Number(w.total_coins_spent),
      stampCount: Number(w.stamp_count),
      ownedItemsCount: Number(w.owned_items_count),
    })),
    recentTransactions: recentTransactions.map((t) => ({
      txId: String(t.tx_id),
      userId: String(t.user_id),
      displayName: String(t.display_name ?? t.user_id),
      loginIdentifier: String(t.login_identifier ?? ''),
      txType: String(t.tx_type),
      pointsDelta: Number(t.points_delta),
      coinsDelta: Number(t.coins_delta),
      balanceAfter: Number(t.balance_after),
      reason: String(t.reason),
      createdAt: String(t.created_at),
    })),
  };
}

export function getTeacherEconomyOverview(
  db: DatabaseSync,
  actor: { id: string; role: string },
) {
  ensureEconomySchema(db);
  const ownedClassCodes =
    actor.role === 'SUPER_ADMIN'
      ? null
      : (db
          .prepare(`SELECT join_code FROM teacher_classes WHERE teacher_user_id = ?`)
          .all(actor.id) as Array<{ join_code: string }>).map((r) => r.join_code.toUpperCase());

  const rows = db
    .prepare(
      `SELECT u.id AS user_id, u.display_name, u.class_code,
              COALESCE(w.heritage_points, 0) AS heritage_points,
              COALESCE(w.heritage_coins, 0) AS heritage_coins,
              COALESCE(w.total_coins_earned, 0) AS total_coins_earned,
              COALESCE(w.total_coins_spent, 0) AS total_coins_spent,
              (SELECT COUNT(*) FROM user_stamps s WHERE s.user_id = u.id) AS stamp_count,
              (SELECT COUNT(*) FROM economy_side_quest_completions sq WHERE sq.user_id = u.id) AS side_quests_completed
       FROM users u
       LEFT JOIN user_wallets w ON w.user_id = u.id
       WHERE u.role = 'STUDENT' AND u.account_status = 'ACTIVE'
       ORDER BY COALESCE(w.heritage_points, 0) DESC`,
    )
    .all() as Array<Record<string, unknown>>;

  const scoped = rows
    .filter((r) => {
      if (ownedClassCodes === null) return true;
      if (ownedClassCodes.length === 0) return false;
      const code = r.class_code ? String(r.class_code).toUpperCase() : '';
      return ownedClassCodes.includes(code);
    })
    .map((r) => ({
      userId: String(r.user_id),
      displayName: String(r.display_name),
      classCode: r.class_code ? String(r.class_code) : null,
      heritagePoints: Number(r.heritage_points),
      stampCount: Number(r.stamp_count),
      sideQuestsCompleted: Number(r.side_quests_completed),
      heritageCoins: Number(r.heritage_coins),
      totalCoinsEarned: Number(r.total_coins_earned),
      totalCoinsSpent: Number(r.total_coins_spent),
    }));

  return {
    policyNotice:
      'Xu Di sản và vật phẩm trang phục/lưu niệm chỉ phục vụ trải nghiệm động lực học tập — KHÔNG dùng để đánh giá hay chấm điểm học lực của học sinh.',
    totalStudents: scoped.length,
    totalHeritagePoints: scoped.reduce((sum, s) => sum + s.heritagePoints, 0),
    totalStampsEarned: scoped.reduce((sum, s) => sum + s.stampCount, 0),
    totalSideQuestsCompleted: scoped.reduce((sum, s) => sum + s.sideQuestsCompleted, 0),
    students: scoped,
  };
}