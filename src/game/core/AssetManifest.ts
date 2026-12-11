import {
  V21_DAI_NOI_SERVICE_PHOTOS,
  V21_FPT_SCHOOL_VIEWPOINTS,
  V21_MISSION_ASSET_PIPELINE,
  V21_STATION_ENVIRONMENTS,
  V21_STATION_VIEWPOINTS,
} from '../../world/v21AssetPipeline';

/**
 * MASTER PROMPT V24.0 §03 — Central AssetManifest & AssetRegistry.
 * Single source of truth indexing verified user-provided assets across all 7 official directories:
 *   00 ban do/
 *   01 truong fpt/
 *   03 boi canh 8 tram/
 *   04 hoc lieu 45 nhiem vu/
 *   05 dich vu tham quan/
 *   07 phuong tien/
 *   08 trang phuc phu kien/
 */

export type AssetCategory =
  | 'Reference'
  | 'Evidence'
  | 'Sprite'
  | 'Texture'
  | 'EnvironmentLayer'
  | 'Map'
  | 'UI'
  | 'Animation';

export interface AssetManifestEntry {
  id: string;
  path: string;
  folder:
    | '00 ban do'
    | '01 truong fpt'
    | '03 boi canh 8 tram'
    | '04 hoc lieu 45 nhiem vu'
    | '05 dich vu tham quan'
    | '07 phuong tien'
    | '08 trang phuc phu kien';
  category: AssetCategory;
  stationId: string | 'GLOBAL' | 'FPT_SCHOOL';
  missionId?: string;
  sourceCollection: string;
  role: string;
  implemented: boolean;
}

export const OFFICIAL_ASSET_FOLDERS = [
  '00 ban do',
  '01 truong fpt',
  '03 boi canh 8 tram',
  '04 hoc lieu 45 nhiem vu',
  '05 dich vu tham quan',
  '07 phuong tien',
  '08 trang phuc phu kien',
] as const;

const MAP_ASSETS: readonly AssetManifestEntry[] = [
  {
    id: 'map_vn_vector',
    path: '/dauchandisan/00 ban do/ban do viet nam/ban-do-viet-nam-vector-04.jpg',
    folder: '00 ban do',
    category: 'Map',
    stationId: 'GLOBAL',
    sourceCollection: '00 ban do/ban do viet nam/',
    role: 'Bản đồ Việt Nam chính thức (giữ nguyên Hoàng Sa & Trường Sa)',
    implemented: true,
  },
  {
    id: 'map_fpt_campus',
    path: '/dauchandisan/00 ban do/ban do fpt/images.jpg',
    folder: '00 ban do',
    category: 'Map',
    stationId: 'FPT_SCHOOL',
    sourceCollection: '00 ban do/ban do fpt/',
    role: 'Bản đồ khu vực FPT School Huế (An Vân Dương)',
    implemented: true,
  },
  {
    id: 'map_fpt_floor1',
    path: '/dauchandisan/00 ban do/so do fpt hue/so do tang 1.jpg',
    folder: '00 ban do',
    category: 'Map',
    stationId: 'FPT_SCHOOL',
    sourceCollection: '00 ban do/so do fpt hue/',
    role: 'Sơ đồ tầng 1 FPT School Huế (Sảnh chính & Thư viện Gamma 1.01)',
    implemented: true,
  },
  {
    id: 'map_hue_admin',
    path: '/dauchandisan/00 ban do/ban do hue/ban-do-hanh-chinh-tinh-thua-thien-hue.jpg',
    folder: '00 ban do',
    category: 'Map',
    stationId: 'GLOBAL',
    sourceCollection: '00 ban do/ban do hue/',
    role: 'Bản đồ hành chính Thừa Thiên Huế chính thức cho 8 trạm di sản',
    implemented: true,
  },
  {
    id: 'map_hue_2025',
    path: '/dauchandisan/00 ban do/ban do hue/639222381401071672_0a57185a-e89c-426e-8848-d284348e4d65.jpg',
    folder: '00 ban do',
    category: 'Map',
    stationId: 'GLOBAL',
    sourceCollection: '00 ban do/ban do hue/',
    role: 'Bản đồ hành chính Huế trực thuộc Trung ương',
    implemented: true,
  },
  {
    id: 'map_hue_history_thuanhoa',
    path: '/dauchandisan/00 ban do/ban do lich su/LS-bando_ThuanHoa.jpg',
    folder: '00 ban do',
    category: 'Map',
    stationId: 'HUE-02',
    sourceCollection: '00 ban do/ban do lich su/',
    role: 'Bản đồ lịch sử vùng đất Thuận Hóa (HUE-02)',
    implemented: true,
  },
];

const SCHOOL_ASSETS: readonly AssetManifestEntry[] = [
  ...V21_FPT_SCHOOL_VIEWPOINTS.fpt_lobby,
  ...V21_FPT_SCHOOL_VIEWPOINTS.fpt_library,
  ...V21_FPT_SCHOOL_VIEWPOINTS.fpt_campus,
].map((vp) => ({
  id: `school_${vp.id}`,
  path: vp.imageUrl,
  folder: vp.imageUrl.includes('/07 phuong tien/')
    ? ('07 phuong tien' as const)
    : ('01 truong fpt' as const),
  category: 'Reference' as const,
  stationId: 'FPT_SCHOOL' as const,
  sourceCollection: vp.imageUrl.includes('/07 phuong tien/') ? '07 phuong tien/' : '01 truong fpt/',
  role: `${vp.label} — tư liệu bối cảnh thực tế cho không gian Canvas 2D trường FPT`,
  implemented: true,
}));

const STATION_ENV_ASSETS: readonly AssetManifestEntry[] = [
  ...V21_STATION_ENVIRONMENTS.map((env) => ({
    id: `env_${env.stationId.toLowerCase()}`,
    path: env.primaryBackdropUrl,
    folder: '03 boi canh 8 tram' as const,
    category: 'EnvironmentLayer' as const,
    stationId: env.stationId,
    sourceCollection: `${env.folderName}/`,
    role: `Bối cảnh di tích thực tế ${env.landmarkName}`,
    implemented: true,
  })),
  ...Object.entries(V21_STATION_VIEWPOINTS).flatMap(([stationId, list]) =>
    list.map((vp) => ({
      id: `vp_${stationId.toLowerCase()}_${vp.id}`,
      path: vp.imageUrl,
      folder: '03 boi canh 8 tram' as const,
      category: 'Reference' as const,
      stationId,
      sourceCollection: '03 boi canh 8 tram/',
      role: `Góc nhìn tư liệu ${vp.label}`,
      implemented: true,
    })),
  ),
];

const MISSION_EVIDENCE_ASSETS: readonly AssetManifestEntry[] = V21_MISSION_ASSET_PIPELINE.map((m) => ({
  id: m.assetId,
  path: m.sourceAssetPath,
  folder: m.sourceAssetPath.includes('/04 hoc lieu 45 nhiem vu/')
    ? ('04 hoc lieu 45 nhiem vu' as const)
    : ('03 boi canh 8 tram' as const),
  category: 'Evidence' as const,
  stationId: m.stationId,
  missionId: m.missionId,
  sourceCollection: m.sourceAssetPath.includes('/04 hoc lieu 45 nhiem vu/')
    ? '04 hoc lieu 45 nhiem vu/'
    : '03 boi canh 8 tram/',
  role: `Học liệu tương tác Canvas 2D cho ${m.missionId} (${m.interactionType})`,
  implemented: true,
}));

const SERVICE_AND_EQUIPMENT_ASSETS: readonly AssetManifestEntry[] = [
  {
    id: 'svc_non_la',
    path: V21_DAI_NOI_SERVICE_PHOTOS.hatShop,
    folder: '05 dich vu tham quan',
    category: 'Reference',
    stationId: 'HUE-03',
    sourceCollection: '05 dich vu tham quan/',
    role: 'Cửa hàng nón lá trước Cửa Ngăn',
    implemented: true,
  },
  {
    id: 'svc_ao_dai',
    path: V21_DAI_NOI_SERVICE_PHOTOS.aoDaiShop,
    folder: '05 dich vu tham quan',
    category: 'Reference',
    stationId: 'HUE-03',
    sourceCollection: '05 dich vu tham quan/',
    role: 'Cửa hàng thuê áo dài Huế',
    implemented: true,
  },
  {
    id: 'svc_vending',
    path: V21_DAI_NOI_SERVICE_PHOTOS.vendingMachine,
    folder: '05 dich vu tham quan',
    category: 'Reference',
    stationId: 'HUE-03',
    sourceCollection: '05 dich vu tham quan/',
    role: 'Máy bán nước tự động phố dịch vụ',
    implemented: true,
  },
  {
    id: 'svc_ticket_booth',
    path: V21_DAI_NOI_SERVICE_PHOTOS.ticketBooth,
    folder: '05 dich vu tham quan',
    category: 'Reference',
    stationId: 'HUE-03',
    sourceCollection: '05 dich vu tham quan/',
    role: 'Quầy vé Đại Nội sau Cửa Ngăn',
    implemented: true,
  },
  {
    id: 'veh_fpt_shuttle',
    path: '/dauchandisan/07 phuong tien/dich-vu-xe-tuyen-6.webp',
    folder: '07 phuong tien',
    category: 'Reference',
    stationId: 'GLOBAL',
    sourceCollection: '07 phuong tien/',
    role: 'Mẫu thực tế Xe đưa đón FPT School',
    implemented: true,
  },
  {
    id: 'veh_hue_bus',
    path: '/dauchandisan/07 phuong tien/cac-tuyen-xe-buyt-noi-tinh-tren-dia-ban-tinh-thua-thien-hue.jpg',
    folder: '07 phuong tien',
    category: 'Reference',
    stationId: 'GLOBAL',
    sourceCollection: '07 phuong tien/',
    role: 'Mẫu thực tế Xe buýt nội tỉnh Thừa Thiên Huế',
    implemented: true,
  },
  {
    id: 'veh_bicycle',
    path: '/dauchandisan/07 phuong tien/xdtn-new24-kem.webp',
    folder: '07 phuong tien',
    category: 'Reference',
    stationId: 'GLOBAL',
    sourceCollection: '07 phuong tien/',
    role: 'Mẫu thực tế Xe đạp học sinh Huế',
    implemented: true,
  },
  {
    id: 'veh_taxi_vinfast',
    path: '/dauchandisan/07 phuong tien/tong-dai-taxi-vinfast-thumb.jpg',
    folder: '07 phuong tien',
    category: 'Reference',
    stationId: 'GLOBAL',
    sourceCollection: '07 phuong tien/',
    role: 'Mẫu thực tế Taxi điện VinFast Huế',
    implemented: true,
  },
  {
    id: 'veh_fpt_boarding',
    path: '/dauchandisan/07 phuong tien/Hoc-sinh-xuong-xe-tuyen-an-toan-tai-FPT-School-Bac-Giang.webp',
    folder: '07 phuong tien',
    category: 'Reference',
    stationId: 'FPT_SCHOOL',
    sourceCollection: '07 phuong tien/',
    role: 'Mẫu thực tế học sinh lên/xuống xe tuyến FPT an toàn',
    implemented: true,
  },
  {
    id: 'cosmetic_fpt_uniform',
    path: '/dauchandisan/08 trang phuc phu kien/fsccg-dong-phuc-hoc-sinh-cover-scaled.webp',
    folder: '08 trang phuc phu kien',
    category: 'Sprite',
    stationId: 'FPT_SCHOOL',
    sourceCollection: '08 trang phuc phu kien/',
    role: 'Tư liệu mẫu Đồng phục học sinh FPT Schools',
    implemented: true,
  },
  {
    id: 'cosmetic_aodai_trang',
    path: '/dauchandisan/08 trang phuc phu kien/nhung-mau-ao-dai-trang-dep-nhat__10__f041b28c4156446fa989f2433d6a2eb0.webp',
    folder: '08 trang phuc phu kien',
    category: 'Sprite',
    stationId: 'HUE-03',
    sourceCollection: '08 trang phuc phu kien/',
    role: 'Tư liệu mẫu Áo dài truyền thống cho AvatarRenderer',
    implemented: true,
  },
  {
    id: 'cosmetic_aodai_nam',
    path: '/dauchandisan/08 trang phuc phu kien/ao-dai-nam-truyen-thong-ngu-than-lich-lam-cho-tuoi-trung-nien-5-1280.jpg',
    folder: '08 trang phuc phu kien',
    category: 'Sprite',
    stationId: 'HUE-03',
    sourceCollection: '08 trang phuc phu kien/',
    role: 'Tư liệu mẫu Áo dài ngũ thân nam truyền thống',
    implemented: true,
  },
  {
    id: 'cosmetic_explorer_hat',
    path: '/dauchandisan/08 trang phuc phu kien/pngtree-classic-orange-pith-helmet-safari-explorer-hat-with-chin-strap-and-png-image_17814822.webp',
    folder: '08 trang phuc phu kien',
    category: 'Sprite',
    stationId: 'GLOBAL',
    sourceCollection: '08 trang phuc phu kien/',
    role: 'Tư liệu mẫu Mũ thám hiểm di sản',
    implemented: true,
  },
];

// Deduplicate by ID while preserving insertion order
const seenIds = new Set<string>();
export const V24_ASSET_MANIFEST: readonly AssetManifestEntry[] = [
  ...MAP_ASSETS,
  ...SCHOOL_ASSETS,
  ...STATION_ENV_ASSETS,
  ...MISSION_EVIDENCE_ASSETS,
  ...SERVICE_AND_EQUIPMENT_ASSETS,
].filter((entry) => {
  if (seenIds.has(entry.id)) return false;
  seenIds.add(entry.id);
  return true;
});

export function getAssetsByStation(stationId: string): readonly AssetManifestEntry[] {
  return V24_ASSET_MANIFEST.filter((a) => a.stationId === stationId);
}

export function getAssetsByFolder(folder: AssetManifestEntry['folder']): readonly AssetManifestEntry[] {
  return V24_ASSET_MANIFEST.filter((a) => a.folder === folder);
}

export function getAssetManifestSummary(): {
  totalAssets: number;
  implementedAssets: number;
  coveredFolders: readonly string[];
  missingNotes: readonly string[];
} {
  const folderSet = new Set(V24_ASSET_MANIFEST.map((a) => a.folder));
  return {
    totalAssets: V24_ASSET_MANIFEST.length,
    implementedAssets: V24_ASSET_MANIFEST.filter((a) => a.implemented).length,
    coveredFolders: Array.from(folderSet),
    missingNotes: [
      '04 hoc lieu 45 nhiem vu/tram 8/ chưa có trong kho gốc; các nhiệm vụ HUE-08 sử dụng tư liệu thực tế từ 03 boi canh 8 tram/cong vien thuong bac/.',
    ],
  };
}
