import { HUE03_REFERENCE_ASSETS, type Hue03MissionId } from '../station.config';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface Hue03CameraKeyframe {
  id:
    | 'SCENE_01_PANORAMA'
    | 'SCENE_02_APPROACH'
    | 'SCENE_03_ENTRANCE_BRIDGE'
    | 'SCENE_04_LAU_NGU_PHUNG'
    | 'SCENE_05_INNER_AXIS'
    | 'SCENE_06_HANDOFF';
  title: string;
  caption: string;
  referenceImage: string;
  architecturalDetails: readonly string[];
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
  durationSec: number;
}

export type Hue03CameraMode = 'THIRD_PERSON' | 'ORBIT' | 'INSPECT';

export type Hue03InspectTargetId =
  | 'NGO_MON_BASTION'
  | 'LAU_NGU_PHUNG'
  | 'CAU_TRUNG_DAO'
  | 'DIEN_THAI_HOA';

export interface Hue03InspectPreset {
  id: Hue03InspectTargetId;
  label: string;
  summary: string;
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
}

export interface Hue03Hotspot3D {
  zoneId: string;
  label: string;
  shortLabel: string;
  description: string;
  position: Vec3Tuple;
  interactPoint: Vec3Tuple;
  interactRadius: number;
  missionId?: Hue03MissionId;
  isGuide?: boolean;
  accentColor: string;
}

export interface Aabb2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Architectural Reference Manifest for Station HUE-03 (Đại Nội Huế — Ngọ Môn & Lầu Ngũ Phụng).
 * Scope transparency: Reconstructed as multi-part procedural 3D architecture in Three.js
 * grounded in official Huế photographic references (not external photogrammetry .glb scans).
 */
export const HUE03_ARCHITECTURAL_MANIFEST = {
  stationId: 'HUE-03',
  reconstructionMode: 'PROCEDURAL_THREEJS_ARCHITECTURAL_3D' as const,
  coordinateConvention: 'Y_UP_METERS_SOUTH_PLUS_Z' as const,
  references: [
    {
      id: 'REF_NGO_MON_KY_DAI',
      assetPath: HUE03_REFERENCE_ASSETS.ngoMonKyDai,
      verificationStatus: 'VERIFIED_DISTINCT_PHOTO' as const,
      focus: 'Ngọ Môn South Façade, 5 Arched Portals & Lầu Ngũ Phụng Five-Phoenix Roof Silhouette',
    },
    {
      id: 'REF_DAI_NOI_OVERVIEW',
      assetPath: HUE03_REFERENCE_ASSETS.daiNoiOverview,
      verificationStatus: 'VERIFIED_DISTINCT_PHOTO' as const,
      focus: 'U-shaped Bastion Massing, Hoàng Lưu Ly Central Roof & Thanh Lưu Ly Side Wing Roofs',
    },
    {
      id: 'REF_DAI_NOI_TOPDOWN',
      assetPath: HUE03_REFERENCE_ASSETS.daiNoiTopdown,
      verificationStatus: 'DUPLICATE_PENDING_DISTINCT_PHOTO' as const,
      focus: 'Ceremonial North-South Axis: Ngọ Môn → Cầu Trung Đạo → Hồ Thái Dịch → Điện Thái Hòa (chờ bổ sung ảnh chụp trục đứng riêng biệt)',
    },
    {
      id: 'REF_KINH_THANH_AERIAL',
      assetPath: HUE03_REFERENCE_ASSETS.kinhThanhAerial,
      verificationStatus: 'DUPLICATE_PENDING_DISTINCT_PHOTO' as const,
      focus: 'Outer Kim Thủy Moat, Citadel Perimeter Walls & Royal Greenery Framing (chờ bổ sung ảnh toàn cảnh Kinh thành riêng biệt)',
    },
  ],
} as const;

export const HUE03_PLAYER_SPAWN_3D: Vec3Tuple = { x: 0, y: 0, z: 31.5 };

export const HUE03_WORLD_BOUNDS = {
  minX: -36,
  maxX: 36,
  minZ: -35,
  maxZ: 40,
} as const;

/**
 * 6-Scene Real 3D XYZ Cinematic Arrival Path approaching Ngọ Môn & Lầu Ngũ Phụng.
 */
export const HUE03_CINEMATIC_KEYFRAMES: readonly Hue03CameraKeyframe[] = [
  {
    id: 'SCENE_01_PANORAMA',
    title: 'Toàn cảnh Hoàng thành Huế',
    caption: 'Từ trên cao nhìn xuống trục Thần Đạo: hào Kim Thủy, đài cổng Ngọ Môn, Cầu Trung Đạo và Điện Thái Hòa.',
    referenceImage: HUE03_REFERENCE_ASSETS.kinhThanhAerial,
    architecturalDetails: ['Hào Kim Thủy bao quanh', 'Tường thành chữ U cân xứng', 'Trục Nam–Bắc uy nghi'],
    position: { x: -25, y: 21, z: 45 },
    target: { x: 0, y: 5.5, z: -2 },
    fov: 46,
    durationSec: 2.2,
  },
  {
    id: 'SCENE_02_APPROACH',
    title: 'Tiến về Quảng trường Ngọ Môn',
    caption: 'Cửa chính phía Nam của Hoàng thành Huế nổi bật với đài đá cao và hai cánh thành chữ U vươn ra đón ánh nắng.',
    referenceImage: HUE03_REFERENCE_ASSETS.ngoMonKyDai,
    architecturalDetails: ['Đài cổng 5 cửa vòm', 'Cửa giữa Ngọ Môn dành cho Vua', 'Cầu đá vượt hào Kim Thủy'],
    position: { x: 0, y: 11.5, z: 43 },
    target: { x: 0, y: 6.2, z: 2 },
    fov: 45,
    durationSec: 2.0,
  },
  {
    id: 'SCENE_03_ENTRANCE_BRIDGE',
    title: 'Hào Kim Thủy & 5 Cửa Vòm',
    caption: 'Quan sát vòm cuốn gạch đá cổ kính và bậc thềm đá thanh dẫn vào trung tâm Hoàng thành.',
    referenceImage: HUE03_REFERENCE_ASSETS.ngoMonKyDai,
    architecturalDetails: ['Vòm cuốn đá thanh & gạch vồ', 'Tả Giáp Môn & Hữu Giáp Môn', 'Tả Dịch Môn & Hữu Dịch Môn'],
    position: { x: 11, y: 4.4, z: 22.5 },
    target: { x: 0, y: 4.5, z: 2.5 },
    fov: 44,
    durationSec: 2.0,
  },
  {
    id: 'SCENE_04_LAU_NGU_PHUNG',
    title: 'Chi tiết Lầu Ngũ Phụng',
    caption: 'Mái giữa lợp ngói Hoàng lưu ly vàng rực rỡ, hai mái cánh lợp ngói Thanh lưu ly xanh biếc cùng hệ cột gỗ sơn son.',
    referenceImage: HUE03_REFERENCE_ASSETS.daiNoiOverview,
    architecturalDetails: ['Ngói Hoàng lưu ly (mái giữa)', 'Ngói Thanh lưu ly (hai cánh)', 'Hệ cột gỗ lim sơn son'],
    position: { x: -13.5, y: 11.2, z: 16.5 },
    target: { x: 0, y: 9.0, z: 1.5 },
    fov: 42,
    durationSec: 2.1,
  },
  {
    id: 'SCENE_05_INNER_AXIS',
    title: 'Hồ Thái Dịch & Cầu Trung Đạo',
    caption: 'Bước qua Ngọ Môn là Cầu Trung Đạo bắc ngang Hồ Thái Dịch, mở thẳng tới Sân Đại Triều Nghi và Điện Thái Hòa.',
    referenceImage: HUE03_REFERENCE_ASSETS.daiNoiTopdown,
    architecturalDetails: ['Cầu Trung Đạo lan can đá', 'Hồ Thái Dịch thả sen', 'Điện Thái Hòa trùng thiềm điệp ốc'],
    position: { x: 14, y: 12.5, z: -5 },
    target: { x: 0, y: 4.2, z: -26 },
    fov: 46,
    durationSec: 2.0,
  },
  {
    id: 'SCENE_06_HANDOFF',
    title: 'Bắt đầu khám phá Đại Nội',
    caption: 'Đặt chân xuống Quảng trường Ngọ Môn — di chuyển tự do hoặc chọn các điểm nhiệm vụ 3D để giải mã Hoàng thành!',
    referenceImage: HUE03_REFERENCE_ASSETS.ngoMonKyDai,
    architecturalDetails: ['Tự do di chuyển WASD / chạm đất', 'Chuyển góc nhìn Quan sát kiến trúc', '6 điểm nhiệm vụ GDĐP 3D'],
    position: { x: 0, y: 6.8, z: 42.5 },
    target: { x: 0, y: 2.2, z: 27.5 },
    fov: 48,
    durationSec: 1.6,
  },
];

export const HUE03_INSPECT_PRESETS: readonly Hue03InspectPreset[] = [
  {
    id: 'NGO_MON_BASTION',
    label: 'Đài cổng Ngọ Môn',
    summary: 'Khối đài chữ U bằng gạch vồ và đá thanh cao hơn 5m với 5 cửa vòm cuốn đặc trưng thời Nguyễn.',
    position: { x: 10.5, y: 5.5, z: 21.5 },
    target: { x: 0, y: 4.5, z: 2.5 },
    fov: 44,
  },
  {
    id: 'LAU_NGU_PHUNG',
    label: 'Lầu Ngũ Phụng',
    summary: 'Lầu 2 tầng gồm 9 bộ mái uốn cong: mái trung tâm lợp ngói Hoàng lưu ly vàng, hai cánh lợp ngói Thanh lưu ly xanh.',
    position: { x: -13.5, y: 11.4, z: 16.5 },
    target: { x: 0, y: 9.2, z: 1.5 },
    fov: 40,
  },
  {
    id: 'CAU_TRUNG_DAO',
    label: 'Cầu Trung Đạo & Hồ Thái Dịch',
    summary: 'Cầu đá bắc qua hồ sen Thái Dịch nối trực tiếp cửa giữa Ngọ Môn với Sân Đại Triều Nghi.',
    position: { x: 12.5, y: 6.2, z: -7.5 },
    target: { x: 0, y: 1.4, z: -16.5 },
    fov: 45,
  },
  {
    id: 'DIEN_THAI_HOA',
    label: 'Điện Thái Hòa',
    summary: 'Ngôi điện quan trọng nhất Hoàng thành nơi cử hành lễ Đại Triều, nổi bật với mái vàng trùng thiềm và sân chầu rộng.',
    position: { x: -13.5, y: 8.8, z: -21.5 },
    target: { x: 0, y: 5.2, z: -40.5 },
    fov: 44,
  },
];

/**
 * 7 Grounded 3D Interactive Hotspots (1 Heritage Guide + 6 Official Missions H03_M01..H03_M06).
 */
export const HUE03_HOTSPOTS_3D: readonly Hue03Hotspot3D[] = [
  {
    zoneId: 'Z_GUIDE',
    label: 'Quảng trường Ngọ Môn · Hướng dẫn viên di sản',
    shortLabel: 'Hướng dẫn viên di sản',
    description: 'Trước cửa chính phía Nam Hoàng thành Huế, nơi Hướng dẫn viên đón chào đoàn học sinh.',
    position: { x: 3.0, y: 0, z: 26.5 },
    interactPoint: { x: 1.6, y: 0, z: 28.5 },
    interactRadius: 4.5,
    isGuide: true,
    accentColor: '#9c2824',
  },
  {
    zoneId: 'Z_M01',
    label: 'Sa bàn 3 vòng thành · H03_M01',
    shortLabel: 'M01 · Kiến trúc sư kinh đô',
    description: 'Sa bàn học tập 3 vòng Kinh thành – Hoàng thành – Tử Cấm Thành (Lớp 7 chính khóa).',
    position: { x: -12.5, y: 0, z: 24.5 },
    interactPoint: { x: -10.5, y: 0, z: 26.8 },
    interactRadius: 5.0,
    missionId: 'H03_M01',
    accentColor: '#b45309',
  },
  {
    zoneId: 'Z_M02',
    label: 'Gian Hoa văn cung đình · H03_M02',
    shortLabel: 'M02 · Truy tìm hoa văn',
    description: 'Khu quan sát 4 nhóm hình tượng Rồng, Phụng, Hoa–lá–quả và Tượng quan (Lớp 7 chính khóa).',
    position: { x: -14.5, y: 0, z: -6.8 },
    interactPoint: { x: -11.5, y: 0, z: -6.8 },
    interactRadius: 5.0,
    missionId: 'H03_M02',
    accentColor: '#9c2824',
  },
  {
    zoneId: 'Z_M03',
    label: 'Nhà trưng bày Hiện vật · H03_M03',
    shortLabel: 'M03 · Giám định hiện vật',
    description: 'Phòng trưng bày 5 hồ sơ hiện vật Cố đô Huế có nhãn xuất xứ minh bạch (Lớp 7 chính khóa).',
    position: { x: 14.5, y: 0, z: -6.8 },
    interactPoint: { x: 11.5, y: 0, z: -6.8 },
    interactRadius: 5.0,
    missionId: 'H03_M03',
    accentColor: '#0f766e',
  },
  {
    zoneId: 'Z_M04',
    label: 'Bàn Thư tịch Triều đình · H03_M04',
    shortLabel: 'M04 · Bộ máy triều đình',
    description: 'Bàn thư tịch sắp xếp Vua, Lục bộ, Quốc sử quán, Quốc Tử Giám & mốc 1802–1832 (Lớp 8 chính khóa).',
    position: { x: 12.5, y: 0, z: 24.5 },
    interactPoint: { x: 10.5, y: 0, z: 26.8 },
    interactRadius: 5.0,
    missionId: 'H03_M04',
    accentColor: '#1d4ed8',
  },
  {
    zoneId: 'Z_M05',
    label: 'Sân khấu Nhã nhạc · H03_M05',
    shortLabel: 'M05 · Người nhạc công',
    description: 'Không gian phân biệt dàn Đại nhạc và Tiểu nhạc với 8 nhạc cụ truyền thống (Lớp 6 chính khóa).',
    position: { x: -13.0, y: 0, z: -28.0 },
    interactPoint: { x: -10.0, y: 0, z: -26.5 },
    interactRadius: 5.2,
    missionId: 'H03_M05',
    accentColor: '#7c2d12',
  },
  {
    zoneId: 'Z_M06',
    label: 'Sân Đại Triều Nghi · H03_M06',
    shortLabel: 'M06 · Bảo vệ di sản',
    description: '4 tình huống ứng xử thực tế cùng NPC và lời cam kết gìn giữ Cố đô (Lớp 6, 7, 8 chính khóa).',
    position: { x: 13.0, y: 0, z: -28.0 },
    interactPoint: { x: 10.0, y: 0, z: -26.5 },
    interactRadius: 5.2,
    missionId: 'H03_M06',
    accentColor: '#15803d',
  },
];

/**
 * Solid architectural & water colliders in 3D world space (XZ plane).
 * Leaves walkable corridors cleanly open:
 * - Outer Kim Thủy Bridge: X ∈ [-4.4, 4.4], Z ∈ [13.5, 19.5]
 * - Ngọ Môn Central Arch Tunnel: X ∈ [-2.1, 2.1], Z ∈ [-3.8, 4.8]
 * - Cầu Trung Đạo Bridge: X ∈ [-3.8, 3.8], Z ∈ [-22.5, -10.0]
 */
export const HUE03_3D_COLLIDERS: readonly Aabb2D[] = [
  // Outer Kim Thủy Moat Left & Right basins (bridge open at X ∈ [-4.4, 4.4])
  { id: 'KIM_THUY_MOAT_W', minX: -52, maxX: -4.4, minZ: 13.4, maxZ: 19.6 },
  { id: 'KIM_THUY_MOAT_E', minX: 4.4, maxX: 52, minZ: 13.4, maxZ: 19.6 },
  // Ngọ Môn Main Bastion Left & Right masses (central royal tunnel open at X ∈ [-2.1, 2.1])
  { id: 'NGO_MON_BASTION_W', minX: -24.5, maxX: -2.1, minZ: -3.8, maxZ: 4.8 },
  { id: 'NGO_MON_BASTION_E', minX: 2.1, maxX: 24.5, minZ: -3.8, maxZ: 4.8 },
  // Ngọ Môn U-shape forward protruding south wings
  { id: 'NGO_MON_WING_W', minX: -24.5, maxX: -14.8, minZ: 4.5, maxZ: 11.4 },
  { id: 'NGO_MON_WING_E', minX: 14.8, maxX: 24.5, minZ: 4.5, maxZ: 11.4 },
  // Hồ Thái Dịch Left & Right lotus ponds (Cầu Trung Đạo open at X ∈ [-3.8, 3.8])
  { id: 'THAI_DICH_LAKE_W', minX: -40, maxX: -3.8, minZ: -22.2, maxZ: -10.4 },
  { id: 'THAI_DICH_LAKE_E', minX: 3.8, maxX: 40, minZ: -22.2, maxZ: -10.4 },
  // Điện Thái Hòa foundation terrace
  { id: 'DIEN_THAI_HOA_PLINTH', minX: -17.5, maxX: 17.5, minZ: -47, maxZ: -34.5 },
];

export function hitsHue033DCollider(x: number, z: number, radius = 0.55): boolean {
  return HUE03_3D_COLLIDERS.some(
    (box) =>
      x + radius > box.minX &&
      x - radius < box.maxX &&
      z + radius > box.minZ &&
      z - radius < box.maxZ,
  );
}

/**
 * Pure collision-safe player movement clamping in 3D XZ ground space.
 * Supports smooth wall sliding on X/Z axes independently so player never snags or enters water/walls.
 */
export function clampHue033DPosition(
  from: { x: number; z: number },
  to: { x: number; z: number },
  radius = 0.55,
): { x: number; z: number } {
  const cx = Math.max(HUE03_WORLD_BOUNDS.minX, Math.min(HUE03_WORLD_BOUNDS.maxX, to.x));
  const cz = Math.max(HUE03_WORLD_BOUNDS.minZ, Math.min(HUE03_WORLD_BOUNDS.maxZ, to.z));

  if (!hitsHue033DCollider(cx, cz, radius)) {
    return { x: cx, z: cz };
  }
  if (!hitsHue033DCollider(cx, from.z, radius)) {
    return { x: cx, z: from.z };
  }
  if (!hitsHue033DCollider(from.x, cz, radius)) {
    return { x: from.x, z: cz };
  }
  return { x: from.x, z: from.z };
}

/**
 * Pure camera clamping to guarantee the camera never clips beneath ground level
 * or inside Ngọ Môn bastion masonry.
 */
export function clampHue03CameraPosition(pos: Vec3Tuple): Vec3Tuple {
  let x = Math.max(-54, Math.min(54, pos.x));
  let y = Math.max(1.6, Math.min(36, pos.y));
  let z = Math.max(-52, Math.min(56, pos.z));

  // Prevent camera from sinking inside the solid Ngọ Môn bastion block (Y < 6.0)
  const insideBastionX = Math.abs(x) < 25 && Math.abs(x) > 1.8;
  const insideBastionZ = z > -4.4 && z < 5.4;
  if (insideBastionX && insideBastionZ && y < 6.2) {
    y = 6.2;
  }

  return { x, y, z };
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Evaluates exact 3D XYZ camera pose along the 6-scene cinematic arrival timeline.
 */
export function evaluateHue03CinematicPose(
  elapsedSec: number,
  shortRevisit = false,
): {
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
  sceneIndex: number;
  scene: Hue03CameraKeyframe;
  progress: number;
  finished: boolean;
} {
  const speed = shortRevisit ? 2.1 : 1.0;
  const scaled = Math.max(0, elapsedSec * speed);
  const frames = HUE03_CINEMATIC_KEYFRAMES;
  const totalDuration = frames.reduce((acc, f) => acc + f.durationSec, 0);

  if (scaled >= totalDuration) {
    const last = frames[frames.length - 1];
    return {
      position: { ...last.position },
      target: { ...last.target },
      fov: last.fov,
      sceneIndex: frames.length - 1,
      scene: last,
      progress: 1,
      finished: true,
    };
  }

  let cursor = 0;
  for (let i = 0; i < frames.length; i += 1) {
    const curr = frames[i];
    const next = frames[Math.min(i + 1, frames.length - 1)];
    if (scaled <= cursor + curr.durationSec) {
      const localT = smoothstep((scaled - cursor) / Math.max(0.001, curr.durationSec));
      return {
        position: {
          x: curr.position.x + (next.position.x - curr.position.x) * localT,
          y: curr.position.y + (next.position.y - curr.position.y) * localT,
          z: curr.position.z + (next.position.z - curr.position.z) * localT,
        },
        target: {
          x: curr.target.x + (next.target.x - curr.target.x) * localT,
          y: curr.target.y + (next.target.y - curr.target.y) * localT,
          z: curr.target.z + (next.target.z - curr.target.z) * localT,
        },
        fov: curr.fov + (next.fov - curr.fov) * localT,
        sceneIndex: i,
        scene: curr,
        progress: scaled / totalDuration,
        finished: false,
      };
    }
    cursor += curr.durationSec;
  }

  const fallback = frames[frames.length - 1];
  return {
    position: { ...fallback.position },
    target: { ...fallback.target },
    fov: fallback.fov,
    sceneIndex: frames.length - 1,
    scene: fallback,
    progress: 1,
    finished: true,
  };
}
