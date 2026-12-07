/**
 * Phase 06.3 — Real 3D Environment Reconstruction Configuration,
 * Metric Scale Specification, Graphics Quality Tiers, Camera Modes,
 * and Honest GLB/GLTF Asset Audit Registry.
 * Pure TypeScript (unit-testable directly in Node via `node:test`).
 */

export type GraphicsQualityTier = 'HIGH' | 'MEDIUM' | 'LOW';

export type CameraViewMode = 'FOLLOW' | 'PANORAMIC' | 'DIALOGUE';

export interface GraphicsQualityProfile {
  tier: GraphicsQualityTier;
  label: string;
  maxActiveNpcs: number;
  maxPixelRatio: number;
  enableSunbeams: boolean;
  shadowMapSize: number;
  npcRemoteThrottleHz: number;
}

export const GRAPHICS_QUALITY_PROFILES: Record<GraphicsQualityTier, GraphicsQualityProfile> = {
  HIGH: {
    tier: 'HIGH',
    label: 'Cao',
    maxActiveNpcs: 20,
    maxPixelRatio: 2,
    enableSunbeams: true,
    shadowMapSize: 2048,
    npcRemoteThrottleHz: 60,
  },
  MEDIUM: {
    tier: 'MEDIUM',
    label: 'Trung bình',
    maxActiveNpcs: 14,
    maxPixelRatio: 1.5,
    enableSunbeams: true,
    shadowMapSize: 1024,
    npcRemoteThrottleHz: 30,
  },
  LOW: {
    tier: 'LOW',
    label: 'Nhẹ',
    maxActiveNpcs: 8,
    maxPixelRatio: 1,
    enableSunbeams: false,
    shadowMapSize: 512,
    npcRemoteThrottleHz: 20,
  },
};

/**
 * Unified 1 World Unit = 1 Meter architectural & character scale table (Phase 06.3 §08).
 */
export const METRIC_SCALE_SPEC_3D = {
  studentHeightMeters: { min: 1.4, max: 1.7, default: 1.54 },
  teacherHeightMeters: { min: 1.55, max: 1.8, default: 1.66 },
  librarianHeightMeters: { min: 1.5, max: 1.7, default: 1.62 },
  doorHeightMeters: { min: 2.1, max: 3.3, mainDoor: 3.2, libraryDoor: 3.2 },
  readingTableHeightMeters: 0.74,
  chairSeatHeightMeters: 0.44,
  lowBookshelfHeightMeters: 1.24,
  tallBookshelfHeightMeters: 2.08,
  infoCounterHeightMeters: 1.04,
  cameraFovDeg: 48,
  followCameraDistanceMeters: { min: 3.5, max: 9.5, defaultOutdoor: 5.8, defaultIndoor: 4.8 },
  panoramicCameraDistanceMeters: { outdoor: 16.5, indoor: 11.5 },
} as const;

export interface ReconstructedSpaceSpec {
  sceneCode: string;
  referenceAssetId: string;
  name: string;
  zone: 'courtyard' | 'lobby' | 'corridor' | 'library';
  bakedHumansRemoved: string[];
  procedural3DStatus: 'BUILT_REAL_3D';
  externalGlbStatus: 'ASSET_REQUIRED';
}

export const PHASE063_RECONSTRUCTED_SPACES: readonly ReconstructedSpaceSpec[] = [
  {
    sceneCode: 'SCENE_01',
    referenceAssetId: 'ENV_01',
    name: 'Mặt tiền & Cổng chính FPT School Huế',
    zone: 'courtyard',
    bakedHumansRemoved: ['Học sinh bậc thềm trái', 'Học sinh đứng gần cửa phải'],
    procedural3DStatus: 'BUILT_REAL_3D',
    externalGlbStatus: 'ASSET_REQUIRED',
  },
  {
    sceneCode: 'SCENE_02',
    referenceAssetId: 'ENV_02',
    name: 'Sảnh chính, Tiểu cảnh 20/11 & Đàn Piano',
    zone: 'lobby',
    bakedHumansRemoved: ['Giáo viên cầm bảng đứng cạnh bàn cờ sảnh'],
    procedural3DStatus: 'BUILT_REAL_3D',
    externalGlbStatus: 'ASSET_REQUIRED',
  },
  {
    sceneCode: 'SCENE_03',
    referenceAssetId: 'ENV_03',
    name: 'Khu vực F-STAR CORNER',
    zone: 'lobby',
    bakedHumansRemoved: ['Không có nhân vật vẽ sẵn (giữ nguyên khung ảnh tường)'],
    procedural3DStatus: 'BUILT_REAL_3D',
    externalGlbStatus: 'ASSET_REQUIRED',
  },
  {
    sceneCode: 'SCENE_04',
    referenceAssetId: 'ENV_04',
    name: 'Hành lang & Cửa kính Thư viện GAMMA 1.01',
    zone: 'corridor',
    bakedHumansRemoved: ['Hình người mờ phía sau vách kính'],
    procedural3DStatus: 'BUILT_REAL_3D',
    externalGlbStatus: 'ASSET_REQUIRED',
  },
  {
    sceneCode: 'SCENE_05',
    referenceAssetId: 'ENV_05',
    name: 'Không gian Thư viện chính FPT School Huế',
    zone: 'library',
    bakedHumansRemoved: ['Thủ thư vẽ sẵn sau quầy', 'Bạn đọc ngồi hốc nhà gỗ giữa'],
    procedural3DStatus: 'BUILT_REAL_3D',
    externalGlbStatus: 'ASSET_REQUIRED',
  },
  {
    sceneCode: 'SCENE_06',
    referenceAssetId: 'ENV_06',
    name: 'Quầy quản thủ INFORMATION',
    zone: 'library',
    bakedHumansRemoved: ['Nhân viên thư viện trong ảnh cận cảnh quầy'],
    procedural3DStatus: 'BUILT_REAL_3D',
    externalGlbStatus: 'ASSET_REQUIRED',
  },
  {
    sceneCode: 'SCENE_07',
    referenceAssetId: 'ENV_07',
    name: 'Khu vực Kệ sách số 1 & số 2',
    zone: 'library',
    bakedHumansRemoved: ['Không có nhân vật vẽ sẵn'],
    procedural3DStatus: 'BUILT_REAL_3D',
    externalGlbStatus: 'ASSET_REQUIRED',
  },
  {
    sceneCode: 'SCENE_08',
    referenceAssetId: 'ENV_08',
    name: 'Góc nhìn Thư viện xuyên Vách kính',
    zone: 'corridor',
    bakedHumansRemoved: ['Nhân vật phản chiếu / sau kính'],
    procedural3DStatus: 'BUILT_REAL_3D',
    externalGlbStatus: 'ASSET_REQUIRED',
  },
] as const;

export interface Vec2XZLike {
  x: number;
  z: number;
}

/**
 * Pure pairwise local avoidance steering for living school NPCs (Phase 06.3 §15).
 * Returns a gentle separation displacement vector so NPCs never clip through
 * each other or push into the player.
 */
export function computeLocalAvoidanceVector(
  selfPos: Vec2XZLike,
  otherPositions: readonly Vec2XZLike[],
  minSpacingMeters = 1.05,
): Vec2XZLike {
  let pushX = 0;
  let pushZ = 0;

  for (const other of otherPositions) {
    const dx = selfPos.x - other.x;
    const dz = selfPos.z - other.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.001 && dist < minSpacingMeters) {
      const strength = (minSpacingMeters - dist) / minSpacingMeters;
      pushX += (dx / dist) * strength;
      pushZ += (dz / dist) * strength;
    }
  }

  const mag = Math.hypot(pushX, pushZ);
  if (mag > 1) {
    return { x: pushX / mag, z: pushZ / mag };
  }
  return { x: pushX, z: pushZ };
}
