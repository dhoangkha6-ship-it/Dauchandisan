export type EnvironmentAssetId =
  | 'ENV_01'
  | 'ENV_02'
  | 'ENV_03'
  | 'ENV_04'
  | 'ENV_05'
  | 'ENV_06'
  | 'ENV_07'
  | 'ENV_08';

export type Campus25DZoneId =
  | 'courtyard'
  | 'lobby'
  | 'fstar_corner'
  | 'library_glass_view'
  | 'library_entrance'
  | 'library'
  | 'library_bookshelves';

export interface EnvironmentAssetSpec {
  id: EnvironmentAssetId;
  fileName: string;
  publicPath: string;
  /** Direct lossless official PNG supplied by user for razor-sharp full-viewport rendering */
  officialPngPath: string;
  title: string;
  spaceDescription: string;
  role: 'PLAYABLE_ZONE' | 'CLOSEUP_CAMERA';
  zoneId?: Campus25DZoneId;
  adjacentAssets: EnvironmentAssetId[];
  objectPosition: string;
  hasPaintedBackgroundFigures: boolean;
  paintedFigureNote: string;
}

export const ENVIRONMENT_ASSET_REGISTRY: Record<EnvironmentAssetId, EnvironmentAssetSpec> = {
  ENV_01: {
    id: 'ENV_01',
    fileName: 'school-entrance.webp',
    publicPath: '/assets/environments/fpt-school-hue/school-entrance.webp',
    officialPngPath: '/assets/aistudio/S_nh_v_o_FPT_Schools_hi_n___i_86f6212c.png',
    title: 'Mặt tiền & Cửa chính FPT School Huế',
    spaceDescription: 'Cổng chính FPT Schools với bậc thềm ngũ sắc và cửa kính trượt tự động vào sảnh.',
    role: 'PLAYABLE_ZONE',
    zoneId: 'courtyard',
    adjacentAssets: ['ENV_02'],
    objectPosition: '50% 72%',
    hasPaintedBackgroundFigures: true,
    paintedFigureNote: 'Có học sinh vẽ sẵn ở bậc thềm bên trái và gần cửa phải; đặt NPC ở khoảng trống giữa.',
  },
  ENV_02: {
    id: 'ENV_02',
    fileName: 'school-lobby.webp',
    publicPath: '/assets/environments/fpt-school-hue/school-lobby.webp',
    officialPngPath: '/assets/aistudio/S_nh_tr__ng_r_c_r__c_ng_g_c_20_11_e682da58.png',
    title: 'Sảnh lớn FPT School Huế',
    spaceDescription: 'Không gian sảnh chính rộng với tiểu cảnh 20/11, bàn cờ vua, đàn piano và lối sang F-STAR CORNER & Thư viện.',
    role: 'PLAYABLE_ZONE',
    zoneId: 'lobby',
    adjacentAssets: ['ENV_01', 'ENV_03', 'ENV_08', 'ENV_04', 'ENV_05'],
    objectPosition: '50% 56%',
    hasPaintedBackgroundFigures: true,
    paintedFigureNote: 'Có giáo viên cầm bảng vẽ sẵn ở cạnh phải bàn cờ (~x:70%, y:55%); không đặt NPC chồng lên.',
  },
  ENV_03: {
    id: 'ENV_03',
    fileName: 'fstar-corner.webp',
    publicPath: '/assets/environments/fpt-school-hue/fstar-corner.webp',
    officialPngPath: '/assets/aistudio/G_c_F-Star_gi_a_d_i_ng_n_h__b2e10552.png',
    title: 'Khu vực F-STAR CORNER',
    spaceDescription: 'Góc vinh danh F-STAR giữa dải ngân hà, kệ cúp xanh-đỏ-xanh lá, chứng nhận Oxford Quality và tường ảnh hoạt động.',
    role: 'PLAYABLE_ZONE',
    zoneId: 'fstar_corner',
    adjacentAssets: ['ENV_02'],
    objectPosition: '50% 54%',
    hasPaintedBackgroundFigures: false,
    paintedFigureNote: 'Mặt sàn sạch hoàn toàn, không có nhân vật vẽ sẵn.',
  },
  ENV_04: {
    id: 'ENV_04',
    fileName: 'library-entrance.webp',
    publicPath: '/assets/environments/fpt-school-hue/library-entrance.webp',
    officialPngPath: '/assets/aistudio/S_nh_th__vi_n___n_n_ng_9bbe7e88.png',
    title: 'Hành lang & Cửa kính Phòng Đọc GAMMA 1.01',
    spaceDescription: 'Vách kính trong suốt nhìn thẳng vào phòng đọc thư viện với cửa kính đôi trung tâm và hàng cây xanh.',
    role: 'PLAYABLE_ZONE',
    zoneId: 'library_entrance',
    adjacentAssets: ['ENV_02', 'ENV_08', 'ENV_05'],
    objectPosition: '50% 52%',
    hasPaintedBackgroundFigures: false,
    paintedFigureNote: 'Hành lang sạch, lối đi tập trung vào tay nắm cửa kính đôi ở giữa.',
  },
  ENV_05: {
    id: 'ENV_05',
    fileName: 'library-main.webp',
    publicPath: '/assets/environments/fpt-school-hue/library-main.webp',
    officialPngPath: '/assets/aistudio/Th__vi_n_FPT_Hu__s_ng___ng_8493dbf6.png',
    title: 'Thư viện FPT School Huế',
    spaceDescription: 'Toàn cảnh phòng đọc hiện đại với quầy INFORMATION cam-trắng, đèn trần vòng màu sắc, 3 góc đọc nhà gỗ và hệ giá sách.',
    role: 'PLAYABLE_ZONE',
    zoneId: 'library',
    adjacentAssets: ['ENV_04', 'ENV_06', 'ENV_07'],
    objectPosition: '50% 54%',
    hasPaintedBackgroundFigures: true,
    paintedFigureNote: 'Có thủ thư sau quầy INFORMATION bên trái và 1 bạn đọc trong hốc gỗ giữa; đặt vùng đứng phía trước quầy.',
  },
  ENV_06: {
    id: 'ENV_06',
    fileName: 'library-information-desk.webp',
    publicPath: '/assets/environments/fpt-school-hue/library-information-desk.webp',
    officialPngPath: '/assets/aistudio/Qu_y_th__vi_n_FPT__m__p_e1e4beb0.png',
    title: 'Quầy thủ thư INFORMATION (Cận cảnh)',
    spaceDescription: 'Góc máy cận cảnh ấm áp tại quầy tiếp đón thư viện FPT Schools trong lúc hội thoại và trao Hộ chiếu di sản.',
    role: 'CLOSEUP_CAMERA',
    adjacentAssets: ['ENV_05'],
    objectPosition: '55% 48%',
    hasPaintedBackgroundFigures: true,
    paintedFigureNote: 'Góc máy cận cảnh thủ thư FPT sau quầy khi trao nhiệm vụ và Hộ chiếu di sản.',
  },
  ENV_07: {
    id: 'ENV_07',
    fileName: 'library-bookshelves.webp',
    publicPath: '/assets/environments/fpt-school-hue/library-bookshelves.webp',
    officialPngPath: '/assets/aistudio/Th__vi_n_k__s__2_v__1_280a8f74.png',
    title: 'Khu giá sách số 1 & số 2',
    spaceDescription: 'Lối đi ngập nắng giữa dãy kệ sách trắng viền cam đánh số 2 và 1, nơi lưu giữ tài liệu Lịch sử & Di sản Việt Nam.',
    role: 'PLAYABLE_ZONE',
    zoneId: 'library_bookshelves',
    adjacentAssets: ['ENV_05'],
    objectPosition: '50% 54%',
    hasPaintedBackgroundFigures: false,
    paintedFigureNote: 'Lối đi sàn gạch bên trái sạch, giá sách số 2 và số 1 chiếm khu vực trung tâm – bên phải.',
  },
  ENV_08: {
    id: 'ENV_08',
    fileName: 'library-glass-view.webp',
    publicPath: '/assets/environments/fpt-school-hue/library-glass-view.webp',
    officialPngPath: '/assets/aistudio/Th__vi_n_qua_v_ch_k_nh_r_c_r__16d2aa24.png',
    title: 'Hành lang Vách kính Thư viện Thân Thiện',
    spaceDescription: 'Góc hành lang nhìn xuyên qua vách kính có poster Thư viện Thân Thiện và dải màu 5 Giá trị – 1 Thông điệp – 3 Khác biệt.',
    role: 'PLAYABLE_ZONE',
    zoneId: 'library_glass_view',
    adjacentAssets: ['ENV_02', 'ENV_04', 'ENV_05'],
    objectPosition: '50% 54%',
    hasPaintedBackgroundFigures: false,
    paintedFigureNote: 'Vách kính chắn toàn bộ phần trên; hành lang đi dọc theo mặt sàn phía trước.',
  },
};

export const ENVIRONMENT_ASSET_LIST: readonly EnvironmentAssetSpec[] = Object.values(
  ENVIRONMENT_ASSET_REGISTRY,
);

export const ZONE_TO_ENVIRONMENT_ASSET: Record<Campus25DZoneId, EnvironmentAssetId> = {
  courtyard: 'ENV_01',
  lobby: 'ENV_02',
  fstar_corner: 'ENV_03',
  library_glass_view: 'ENV_08',
  library_entrance: 'ENV_04',
  library: 'ENV_05',
  library_bookshelves: 'ENV_07',
};

const preloadedImageCache = new Set<string>();

export function getEnvironmentAssetForZone(zoneId: Campus25DZoneId): EnvironmentAssetSpec {
  const assetId = ZONE_TO_ENVIRONMENT_ASSET[zoneId];
  return ENVIRONMENT_ASSET_REGISTRY[assetId];
}

export function preloadEnvironmentAsset(assetId: EnvironmentAssetId): void {
  if (typeof window === 'undefined') return;
  const spec = ENVIRONMENT_ASSET_REGISTRY[assetId];
  const targetUrl = spec?.officialPngPath || spec?.publicPath;
  if (!spec || !targetUrl || preloadedImageCache.has(targetUrl)) return;
  preloadedImageCache.add(targetUrl);
  const img = new window.Image();
  img.decoding = 'async';
  img.src = targetUrl;
}

export function preloadAdjacentEnvironments(zoneId: Campus25DZoneId): void {
  const current = getEnvironmentAssetForZone(zoneId);
  preloadEnvironmentAsset(current.id);
  for (const adjId of current.adjacentAssets) {
    preloadEnvironmentAsset(adjId);
  }
}
