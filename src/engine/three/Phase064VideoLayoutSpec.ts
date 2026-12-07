/**
 * Phase 06.4 — Video-to-Interactive 3D Environment Spatial Specification,
 * 14-Frame Walkthrough Architectural Analysis, Natural Walk Speed Policy,
 * Collision-Safe Camera Pull-In Math, and Honest GLB/GLTF Asset Audit Manifest.
 *
 * Pure TypeScript data & math helpers — 100% unit-testable directly in Node (`node:test`).
 * Reference video (`Generating_3D_school_walkthrough_d9a48636_1080p_5ffe90a7.mp4`) is used
 * STRICTLY as architectural/lighting reference and is NEVER embedded or played as gameplay.
 */

import type { ObstacleAABB, Vec2XZ } from './CampusNavigation3D';

export const PHASE064_VIDEO_POLICY = {
  referenceVideoFile: 'Generating_3D_school_walkthrough_d9a48636_1080p_5ffe90a7.mp4',
  allowVideoAsGameplayBackground: false,
  allowTimelineScrubbing: false,
  allowForcedCameraTakeover: false,
  naturalWalkSpeedMetersPerSec: 1.35,
  minWalkSpeedMetersPerSec: 1.1,
  maxWalkSpeedMetersPerSec: 1.5,
  indoorCameraFovDeg: 50,
  indoorCameraDistanceMinMeters: 2.8,
  indoorCameraDistanceMaxMeters: 5.2,
  glassPartitionWallX: 6.2,
  libraryFrontGlassZ: -14.8,
} as const;

export interface VideoKeyframeReference {
  frameId: string;
  timestampSec: number;
  zone: 'courtyard' | 'lobby' | 'corridor' | 'library' | 'fstar_hallway';
  title: string;
  keyElements: readonly string[];
  adjacentVisibleZones: readonly string[];
  aiVideoArtifactCorrection?: string;
}

/**
 * Structured 14-second architectural breakdown of the FPT School Huế walkthrough video.
 * Locks spatial order, lighting palette, and explicitly corrects AI video wall-drift artifacts.
 */
export const PHASE064_VIDEO_KEYFRAMES: readonly VideoKeyframeReference[] = [
  {
    frameId: 'VF_01',
    timestampSec: 0,
    zone: 'courtyard',
    title: 'Mặt tiền & Sảnh đón FPT SCHOOLS',
    keyElements: ['Biển Welcome to FPT SCHOOLS', 'Bậc thềm 5 Giá trị nhiều màu', 'Cửa kính trượt đôi chính'],
    adjacentVisibleZones: ['lobby'],
  },
  {
    frameId: 'VF_02',
    timestampSec: 1,
    zone: 'courtyard',
    title: 'Cận cảnh Cổng kính chính',
    keyElements: ['Khung nhôm xám đậm', 'Kính trong suốt nhìn xuyên vào Sảnh 20/11', 'Chậu cây hai bên cửa'],
    adjacentVisibleZones: ['lobby'],
  },
  {
    frameId: 'VF_03',
    timestampSec: 2,
    zone: 'lobby',
    title: 'Bước vào Sảnh chính & Bàn cờ khổng lồ',
    keyElements: ['Sàn gạch bàn cờ lớn', 'Tiểu cảnh hoa 20/11 trung tâm', 'Lam trần cam–trắng–xám'],
    adjacentVisibleZones: ['courtyard', 'corridor'],
  },
  {
    frameId: 'VF_04',
    timestampSec: 3,
    zone: 'lobby',
    title: 'Góc Âm nhạc (Trái) & Sảnh thông thoáng',
    keyElements: ['Đàn Piano đứng nâu gỗ', 'Bảng Let’s Music', 'Ánh sáng tự nhiên chiếu xiên từ mặt tiền'],
    adjacentVisibleZones: ['corridor'],
  },
  {
    frameId: 'VF_05',
    timestampSec: 4,
    zone: 'corridor',
    title: 'Hành lang kết nối 5 Giá trị & Lối vào Thư viện',
    keyElements: ['Bảng 5 Giá trị xanh lá', 'Biển EXIT xanh trên cửa kính đôi Thư viện', 'Dải màu xanh–lá–đỏ trên kính'],
    adjacentVisibleZones: ['lobby', 'library', 'fstar_hallway'],
  },
  {
    frameId: 'VF_06',
    timestampSec: 5,
    zone: 'library',
    title: 'Qua Cửa kính đôi chính bước vào Thư viện',
    keyElements: ['Quầy cong INFORMATION trắng–cam BÊN TRÁI', 'Kệ sách thấp #2 & #1 BÊN PHẢI', 'Hệ đèn vòng tròn đa sắc trên trần'],
    adjacentVisibleZones: ['corridor', 'fstar_hallway'],
  },
  {
    frameId: 'VF_07',
    timestampSec: 6,
    zone: 'library',
    title: 'Khu Quầy Quản thủ INFORMATION (Bên trái)',
    keyElements: ['Logo FPT Education / FPT SCHOOLS / Trải Nghiệm Để Trưởng Thành', 'Kệ tạp chí gỗ nghiêng', 'Chậu trầu bà lớn & Tranh TỰ LẬP'],
    adjacentVisibleZones: ['fstar_hallway'],
  },
  {
    frameId: 'VF_08',
    timestampSec: 7,
    zone: 'library',
    title: 'Dãy Cửa sổ nắng & Bàn tròn đọc sách (Trái–giữa)',
    keyElements: ['Rèm cuốn xanh dương dịu nắng', 'Bàn tròn trắng + ghế xanh da trời & trắng', 'Vệt nắng ấm xiên trên sàn gạch sáng'],
    adjacentVisibleZones: ['fstar_hallway'],
  },
  {
    frameId: 'VF_09',
    timestampSec: 8,
    zone: 'library',
    title: 'Kệ sách #2, #1 & Kệ đôi trung tâm (Bên phải)',
    keyElements: ['Kệ sách trắng bo viền cam đánh số 2 và 1', 'Kệ đôi trung tâm chứa sách đa màu', 'Vách kính trong suốt chạy dọc phía phải'],
    adjacentVisibleZones: ['fstar_hallway'],
  },
  {
    frameId: 'VF_10',
    timestampSec: 9,
    zone: 'library',
    title: 'Ba Hốc đọc sách Nhà gỗ mái nhọn (Cuối thư viện)',
    keyElements: ['3 nhà gỗ mái tam giác màu sồi sáng', 'Đèn thả chụp đen trong từng hốc', 'Ghế sofa cam góc trái sau'],
    adjacentVisibleZones: ['fstar_hallway'],
  },
  {
    frameId: 'VF_11',
    timestampSec: 10,
    zone: 'library',
    title: 'Góc nhìn xuyên Vách kính Thư viện Thân Thiện',
    keyElements: ['Vách kính cường lực không khung tại x = +6.2m', 'Poster Thư viện Thân Thiện', 'Nhìn trực tiếp sang F-STAR CORNER & hành lang ngoài'],
    adjacentVisibleZones: ['fstar_hallway'],
  },
  {
    frameId: 'VF_12',
    timestampSec: 12,
    zone: 'fstar_hallway',
    title: 'Hành lang ngoài đối diện vách kính Thư viện',
    keyElements: ['Hành lang sáng chạy song song vách kính phải', 'Xe đẩy sách inox', 'Lối rẽ từ Cửa chính Thư viện vòng ra'],
    adjacentVisibleZones: ['library', 'corridor'],
    aiVideoArtifactCorrection:
      'Video AI gốc bị trôi camera xuyên qua vách kính ở giây 00:12. Môi trường 3D tương tác KHÓA va chạm vật lý rắn tại vách kính x = +6.2m: không được đi xuyên kính, bắt buộc ra qua Cửa kính chính Thư viện (z = -14.8m) rồi vòng sang hành lang ngoài.',
  },
  {
    frameId: 'VF_13',
    timestampSec: 13,
    zone: 'fstar_hallway',
    title: 'F-STAR CORNER & Bảng Vinh Danh đối diện vách kính',
    keyElements: ['Tường dải ngân hà F-STAR CORNER & sao vàng', '3 kệ trưng bày cúp nghiêng Xanh dương–Đỏ–Xanh lá', 'Biển OXFORD QUALITY FPT & kệ gỗ sồi phải'],
    adjacentVisibleZones: ['library'],
  },
  {
    frameId: 'VF_14',
    timestampSec: 14,
    zone: 'fstar_hallway',
    title: 'Toàn cảnh Hành lang Vinh danh & Tương tác xuyên kính',
    keyElements: ['Khung ảnh hoạt động học sinh hai tường bên', 'Học sinh & Thủ thư bên trong thư viện vẫn hiển thị sống động qua lớp kính trong suốt'],
    adjacentVisibleZones: ['library', 'corridor'],
  },
] as const;

export interface ExternalGlbAssetSlot {
  slotId: string;
  displayName: string;
  targetZone: 'courtyard' | 'lobby' | 'library' | 'fstar_hallway' | 'characters';
  expectedPublicPath: string;
  currentRuntimeFallback: 'COMPOSITE_PBR_3D';
  status: 'ASSET_REQUIRED';
  notes: string;
}

/**
 * Honest GLB/GLTF External Model Audit (Phase 06.4 §06 & §27).
 * No external `.glb` files currently exist under `/public`; all slots below
 * cleanly use high-craft composite Three.js PBR groups until supplied.
 */
export const PHASE064_GLB_ASSET_MANIFEST: readonly ExternalGlbAssetSlot[] = [
  {
    slotId: 'ARCH_LIBRARY_SHELL',
    displayName: 'Mô hình kiến trúc Thư viện & Vách kính FPT Huế (.glb)',
    targetZone: 'library',
    expectedPublicPath: '/assets/models/fpt_hue_library_shell.glb',
    currentRuntimeFallback: 'COMPOSITE_PBR_3D',
    status: 'ASSET_REQUIRED',
    notes: 'Đang dùng hình học 3D PBR thực ghép nhiều phần chuẩn tỷ lệ mét.',
  },
  {
    slotId: 'PROP_INFO_COUNTER',
    displayName: 'Quầy cong INFORMATION trắng–cam chuẩn CAD (.glb)',
    targetZone: 'library',
    expectedPublicPath: '/assets/models/library_info_counter.glb',
    currentRuntimeFallback: 'COMPOSITE_PBR_3D',
    status: 'ASSET_REQUIRED',
    notes: 'Đang dùng ExtrudeGeometry bo vòm cam + mặt bàn + máy in + laptop PBR.',
  },
  {
    slotId: 'PROP_BOOKSHELVES_1_2',
    displayName: 'Hệ kệ sách trắng viền cam số 1, 2 & kệ đôi (.glb)',
    targetZone: 'library',
    expectedPublicPath: '/assets/models/library_bookshelves_1_2.glb',
    currentRuntimeFallback: 'COMPOSITE_PBR_3D',
    status: 'ASSET_REQUIRED',
    notes: 'Đang dùng tổ hợp kệ bo góc viền cam với từng dãy sách đa sắc PBR.',
  },
  {
    slotId: 'PROP_READING_BOOTHS',
    displayName: 'Bộ 3 Hốc đọc sách Nhà gỗ mái nhọn (.glb)',
    targetZone: 'library',
    expectedPublicPath: '/assets/models/library_house_booths.glb',
    currentRuntimeFallback: 'COMPOSITE_PBR_3D',
    status: 'ASSET_REQUIRED',
    notes: 'Đang dùng 3 khung nhà mái tam giác gỗ sồi, đệm ngồi và đèn thả đen.',
  },
  {
    slotId: 'PROP_RING_PENDANTS',
    displayName: 'Hệ đèn vòng tròn thả trần đa sắc (.glb)',
    targetZone: 'library',
    expectedPublicPath: '/assets/models/library_ring_lights.glb',
    currentRuntimeFallback: 'COMPOSITE_PBR_3D',
    status: 'ASSET_REQUIRED',
    notes: 'Đang dùng vòng Torus/Extrude sơn đỏ, vàng, xanh, hồng, trắng + panel LED.',
  },
  {
    slotId: 'PROP_FSTAR_CORNER',
    displayName: 'Khu vực F-STAR CORNER & Kệ cúp nghiêng (.glb)',
    targetZone: 'fstar_hallway',
    expectedPublicPath: '/assets/models/fstar_corner_honor_wall.glb',
    currentRuntimeFallback: 'COMPOSITE_PBR_3D',
    status: 'ASSET_REQUIRED',
    notes: 'Đang dùng tường ngân hà F-STAR + 3 kệ nghiêng xanh/đỏ/lá + biển Oxford Quality.',
  },
  {
    slotId: 'CHAR_STUDENT_EXPLORER',
    displayName: 'Nhân vật Học sinh 3D Rigged chuẩn ảnh mẫu (.glb)',
    targetZone: 'characters',
    expectedPublicPath: '/assets/models/student_explorer_rigged.glb',
    currentRuntimeFallback: 'COMPOSITE_PBR_3D',
    status: 'ASSET_REQUIRED',
    notes: 'Đang dùng CharacterRig3D có khớp xương đi/ngồi/cầm sách/trò chuyện chuẩn đồng phục FPT.',
  },
  {
    slotId: 'CHAR_LIBRARIAN_NPC',
    displayName: 'Nhân vật Cô quản thủ Thư viện 3D Rigged (.glb)',
    targetZone: 'characters',
    expectedPublicPath: '/assets/models/librarian_npc_rigged.glb',
    currentRuntimeFallback: 'COMPOSITE_PBR_3D',
    status: 'ASSET_REQUIRED',
    notes: 'Đang dùng CharacterRig3D áo polo cam FPT, kính cận, hoạt ảnh đối thoại.',
  },
] as const;

/**
 * Pure 2D segment-vs-AABB camera collision pull-in helper (Phase 06.4 §11).
 * Marches from player anchor (ax, az) toward desired camera (cx, cz) and clamps
 * before any solid wall/glass/counter obstacle so the camera never clips outside the room.
 */
export function resolveCameraWallPullIn(
  anchor: Vec2XZ,
  desiredCam: Vec2XZ,
  obstacles: readonly ObstacleAABB[],
  wallMargin = 0.36,
): Vec2XZ {
  const dx = desiredCam.x - anchor.x;
  const dz = desiredCam.z - anchor.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.05) return desiredCam;

  const steps = Math.max(8, Math.ceil(dist / 0.2));
  let safeT = 1.0;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = anchor.x + dx * t;
    const pz = anchor.z + dz * t;
    let blocked = false;
    for (const box of obstacles) {
      // Only pull in for tall walls, glass partitions, or major facade dividers
      if (
        !box.id.includes('wall') &&
        !box.id.includes('glass') &&
        !box.id.includes('facade') &&
        !box.id.includes('wing')
      ) {
        continue;
      }
      if (
        px + wallMargin > box.minX &&
        px - wallMargin < box.maxX &&
        pz + wallMargin > box.minZ &&
        pz - wallMargin < box.maxZ
      ) {
        blocked = true;
        break;
      }
    }
    if (blocked) {
      safeT = Math.max(0.28, (i - 1) / steps);
      break;
    }
  }

  return {
    x: anchor.x + dx * safeT,
    z: anchor.z + dz * safeT,
  };
}
