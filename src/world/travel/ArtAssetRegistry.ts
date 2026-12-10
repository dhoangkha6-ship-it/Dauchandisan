import type { IsometricVehicleKind, TravelSceneId } from './travelTypes';

export type ArtAssetCategory = 'SCENE_ISOMETRIC' | 'VEHICLE_ISOMETRIC' | 'NPC_PORTRAIT';

export type ArtAssetVerificationStatus = 'VERIFIED_PILOT' | 'VERIFIED_PORTRAIT' | 'PENDING_PHASE_3';

export interface ArtAssetRecord {
  assetId: string;
  category: ArtAssetCategory;
  landmark: string;
  sceneId: TravelSceneId | string;
  filename: string | null;
  referenceSource: string;
  cameraAngle: string;
  dimensions: { width: number; height: number };
  groundAnchor: { x: number; y: number };
  collisionGeometry: string;
  resolution: string;
  verificationStatus: ArtAssetVerificationStatus;
}

export interface IsometricVehicleAssetSpec {
  kind: IsometricVehicleKind;
  displayName: string;
  lengthUnits: number;
  widthUnits: number;
  heightUnits: number;
  /** Relative local anchor offsets (in vehicle isometric space) for unified AvatarRenderer */
  seatAnchor: { x: number; y: number };
  handAnchor: { x: number; y: number };
  footAnchor: { x: number; y: number };
  hasOcclusionGlass: boolean;
}

/**
 * V13.3 Phase 1 & Phase 2 — Unified ArtAssetRegistry.
 * Tracks every verified pilot isometric scene, 3/4 isometric vehicle spec, and V13.4 NPC portrait.
 */
export const ART_ASSET_REGISTRY: readonly ArtAssetRecord[] = [
  {
    assetId: 'scene_t03_vo_chi_cong_isometric_v133',
    category: 'SCENE_ISOMETRIC',
    landmark: 'Đại lộ Võ Chí Công (QL49) — Phân cảnh Pilot V13.3',
    sceneId: 'T03',
    filename: 'vo_chi_cong_isometric_v133_1796831020249.jpg',
    referenceSource: 'Video hành trình chủ dự án (00:05–00:09): đại lộ chia đôi, dải phân cách trồng cọ cảnh + đèn đôi, nhà thấp tầng 1–2 tầng thưa, đồng cỏ thoáng',
    cameraAngle: '3/4 elevated isometric top-down (~34° SE boulevard diagonal)',
    dimensions: { width: 1600, height: 900 },
    groundAnchor: { x: 492, y: 632 },
    collisionGeometry: 'T03.worldGeometry.obstaclePolygons (median_palm_strip + near_sidewalk_trees + far_field_houses)',
    resolution: '16:9 HiDPI (2K-ready)',
    verificationStatus: 'VERIFIED_PILOT',
  },
  {
    assetId: 'npc_portrait_co_minh_khue_v134',
    category: 'NPC_PORTRAIT',
    landmark: 'Trạm 03 · Đại Nội Huế — Cô Minh Khuê',
    sceneId: 'HUE-03',
    filename: 'npc_portrait_co_minh_khue_v134_1796831019850.jpg',
    referenceSource: 'V13.4 NPCRegistry — Hướng dẫn viên nữ trưởng thành mặc áo dài tím Huế',
    cameraAngle: '3:4 bust portrait',
    dimensions: { width: 768, height: 1024 },
    groundAnchor: { x: 0.5, y: 1.0 },
    collisionGeometry: 'UI_OVERLAY_ONLY',
    resolution: '3:4 HiDPI portrait',
    verificationStatus: 'VERIFIED_PORTRAIT',
  },
  {
    assetId: 'npc_portrait_librarian_v134',
    category: 'NPC_PORTRAIT',
    landmark: 'FPT School Huế · Thư viện Gamma 1.01 — Cô Thủ thư',
    sceneId: 'fpt_library',
    filename: 'npc_portrait_librarian_v134_1796831020724.jpg',
    referenceSource: 'V13.4 NPCRegistry — Quản thủ thư viện nữ áo dài xanh ngọc',
    cameraAngle: '3:4 bust portrait',
    dimensions: { width: 768, height: 1024 },
    groundAnchor: { x: 0.5, y: 1.0 },
    collisionGeometry: 'UI_OVERLAY_ONLY',
    resolution: '3:4 HiDPI portrait',
    verificationStatus: 'VERIFIED_PORTRAIT',
  },
  {
    assetId: 'npc_portrait_archaeologist_v134',
    category: 'NPC_PORTRAIT',
    landmark: 'Trạm 01 · Tháp Phú Diên — Nhà khảo cổ học',
    sceneId: 'HUE-01',
    filename: 'npc_portrait_archaeologist_v134_1796831022447.jpg',
    referenceSource: 'V13.4 NPCRegistry — Nhà khảo cổ nam trang phục dã ngoại',
    cameraAngle: '3:4 bust portrait',
    dimensions: { width: 768, height: 1024 },
    groundAnchor: { x: 0.5, y: 1.0 },
    collisionGeometry: 'UI_OVERLAY_ONLY',
    resolution: '3:4 HiDPI portrait',
    verificationStatus: 'VERIFIED_PORTRAIT',
  },
  {
    assetId: 'npc_portrait_historian_v134',
    category: 'NPC_PORTRAIT',
    landmark: 'Trạm 02 · Trung tâm Văn hóa Huyền Trân — Người giữ sử liệu',
    sceneId: 'HUE-02',
    filename: 'npc_portrait_historian_v134_1796831023661.jpg',
    referenceSource: 'V13.4 NPCRegistry — Nhà nghiên cứu lịch sử nữ áo dài lục bảo',
    cameraAngle: '3:4 bust portrait',
    dimensions: { width: 768, height: 1024 },
    groundAnchor: { x: 0.5, y: 1.0 },
    collisionGeometry: 'UI_OVERLAY_ONLY',
    resolution: '3:4 HiDPI portrait',
    verificationStatus: 'VERIFIED_PORTRAIT',
  },
];

/**
 * Unified 3/4 Isometric Vehicle Catalog supporting all 5 Hue vehicle archetypes
 * with synchronized seatAnchor / handAnchor / footAnchor / glass occlusion metadata.
 */
export const ISOMETRIC_VEHICLE_SPECS: Readonly<Record<IsometricVehicleKind, IsometricVehicleAssetSpec>> = {
  BICYCLE: {
    kind: 'BICYCLE',
    displayName: 'Xe đạp học sinh',
    lengthUnits: 64,
    widthUnits: 22,
    heightUnits: 44,
    seatAnchor: { x: -6, y: -24 },
    handAnchor: { x: 18, y: -32 },
    footAnchor: { x: 2, y: 4 },
    hasOcclusionGlass: false,
  },
  CYCLO: {
    kind: 'CYCLO',
    displayName: 'Xích lô Huế',
    lengthUnits: 92,
    widthUnits: 44,
    heightUnits: 54,
    seatAnchor: { x: 16, y: -20 },
    handAnchor: { x: 24, y: -16 },
    footAnchor: { x: 30, y: -4 },
    hasOcclusionGlass: false,
  },
  SCHOOL_SHUTTLE: {
    kind: 'SCHOOL_SHUTTLE',
    displayName: 'Xe đưa đón FPT School Huế',
    lengthUnits: 196,
    widthUnits: 66,
    heightUnits: 74,
    seatAnchor: { x: 14, y: -36 },
    handAnchor: { x: 24, y: -30 },
    footAnchor: { x: 18, y: -12 },
    hasOcclusionGlass: true,
  },
  BUS: {
    kind: 'BUS',
    displayName: 'Xe buýt xanh TP. Huế',
    lengthUnits: 204,
    widthUnits: 68,
    heightUnits: 76,
    seatAnchor: { x: 16, y: -36 },
    handAnchor: { x: 26, y: -30 },
    footAnchor: { x: 20, y: -12 },
    hasOcclusionGlass: true,
  },
  ELECTRIC_CAR: {
    kind: 'ELECTRIC_CAR',
    displayName: 'Xe điện du lịch Huế',
    lengthUnits: 146,
    widthUnits: 58,
    heightUnits: 58,
    seatAnchor: { x: -6, y: -26 },
    handAnchor: { x: 8, y: -22 },
    footAnchor: { x: 10, y: -8 },
    hasOcclusionGlass: true,
  },
  TAXI: {
    kind: 'TAXI',
    displayName: 'Taxi Huế',
    lengthUnits: 140,
    widthUnits: 56,
    heightUnits: 52,
    seatAnchor: { x: -8, y: -26 },
    handAnchor: { x: 6, y: -22 },
    footAnchor: { x: 8, y: -8 },
    hasOcclusionGlass: true,
  },
  DRAGON_BOAT: {
    kind: 'DRAGON_BOAT',
    displayName: 'Thuyền rồng Sông Hương',
    lengthUnits: 210,
    widthUnits: 64,
    heightUnits: 66,
    seatAnchor: { x: 6, y: -24 },
    handAnchor: { x: 16, y: -18 },
    footAnchor: { x: 14, y: -6 },
    hasOcclusionGlass: false,
  },
};

export function getArtAssetBySceneId(sceneId: string): ArtAssetRecord | undefined {
  return ART_ASSET_REGISTRY.find((r) => r.sceneId === sceneId);
}
