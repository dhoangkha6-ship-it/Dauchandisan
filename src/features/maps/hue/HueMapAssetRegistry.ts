/**
 * Phase 08 §28 Map Asset Registry.
 * Tracks every real 3D procedural layer currently built in Three.js
 * and honestly flags external artist `.glb`/`.gltf` hero landmark assets as ASSET_REQUIRED.
 * Zero fake URLs, zero unhosted file references.
 */

export type HueMapAssetSource = 'PROCEDURAL_THREE_PBR' | 'ASSET_REQUIRED';

export interface HueMapAssetEntry {
  assetId: string;
  layer: string;
  label: string;
  source: HueMapAssetSource;
  expectedPath: string | null;
  note: string;
}

export const HUE_MAP_ASSET_REGISTRY: readonly HueMapAssetEntry[] = [
  {
    assetId: 'hue_sky_atmosphere_3d',
    layer: 'Layer 01 – Sky & Atmosphere',
    label: 'Bầu trời sáng tự nhiên Huế, ánh nắng dịu & cụm mây 3D trôi chậm',
    source: 'PROCEDURAL_THREE_PBR',
    expectedPath: null,
    note: 'Sunlit morning sky dome + warm directional sunlight + cool sky fill + volumetric 3D cloud clusters.',
  },
  {
    assetId: 'hue_terrain_relief_3d',
    layer: 'Layer 02 – Geographic Terrain',
    label: 'Địa hình nổi 3D Huế (Đồi thông Tây Nam, đồng bằng trung tâm, bờ sông, phá Đông)',
    source: 'PROCEDURAL_THREE_PBR',
    expectedPath: null,
    note: 'Continuous displaced BufferGeometry heightfield with slope/elevation vertex colors & micro-relief texture. Educational stylized relief, not survey GIS.',
  },
  {
    assetId: 'hue_perfume_river_water_3d',
    layer: 'Layer 03 – Rivers & Water',
    label: 'Sông Hương xanh ngọc & mặt nước đầm phá Tam Giang',
    source: 'PROCEDURAL_THREE_PBR',
    expectedPath: null,
    note: 'Calm jade-teal PBR water surface with gentle animated normal shimmer and river reflections (no ocean waves).',
  },
  {
    assetId: 'hue_bridges_roads_3d',
    layer: 'Layer 04 – Roads & Infrastructure',
    label: 'Cầu vòm bắc qua sông Hương & tuyến đường ven sông',
    source: 'PROCEDURAL_THREE_PBR',
    expectedPath: null,
    note: 'Multi-arch bridge spanning Sông Hương + curved riverside embankments; no artificial straight paths connecting all 8 stations.',
  },
  {
    assetId: 'hue_vegetation_instanced_3d',
    layer: 'Layer 05 – Trees & Vegetation',
    label: 'Hệ thống thông đồi, cây tán ven sông & thảm xanh',
    source: 'PROCEDURAL_THREE_PBR',
    expectedPath: null,
    note: 'Multi-part InstancedMesh pine and tropical canopy clusters (tapered trunks + layered canopies, zero bare spheres).',
  },
  {
    assetId: 'hue_urban_architecture_3d',
    layer: 'Layer 06 – Urban Architecture',
    label: 'Kiến trúc đô thị Huế mái ngói đỏ son & tường vàng kem',
    source: 'PROCEDURAL_THREE_PBR',
    expectedPath: null,
    note: 'Composite miniature low-rise Hue houses and garden pavilions placed organically along both riverbanks.',
  },
  {
    assetId: 'hue_cultural_landmarks_3d',
    layer: 'Layer 07 – Cultural Heritage Landmarks',
    label: 'Cảnh quan kiến trúc cố đô (tường thành, cổng lầu, chùa ven sông)',
    source: 'PROCEDURAL_THREE_PBR',
    expectedPath: null,
    note: 'Unlabeled composite 3D miniature heritage architecture harmonized with Hue palette; external bespoke GLB models flagged below.',
  },
  {
    assetId: 'hue_fpt_school_miniature_3d',
    layer: 'Layer 09 – Starting Point (FPT School Huế)',
    label: 'Mô hình 3D thu nhỏ FPT School Huế (Điểm xuất phát)',
    source: 'PROCEDURAL_THREE_PBR',
    expectedPath: null,
    note: 'White-louver multi-wing campus with sky-blue glass, orange FPT gate accent & landscaped courtyard inspired by official FPT School Huế references.',
  },
  {
    assetId: 'hue_station_medallions_3d',
    layer: 'Layer 10 – Eight Heritage Station Markers',
    label: '8 con dấu thông hành 3D đánh số 01–08',
    source: 'PROCEDURAL_THREE_PBR',
    expectedPath: null,
    note: 'Sculpted golden-rimmed jade imperial seal medallions with slender tether pins & crisp CanvasTexture numerals 01..08.',
  },
  {
    assetId: 'external_glb_hue_landmarks',
    layer: 'External 3D Hero Models (Optional Upgrade)',
    label: 'Mô hình .glb/.gltf kiến trúc di sản Huế chi tiết cao',
    source: 'ASSET_REQUIRED',
    expectedPath: '/assets/models/hue/landmarks/',
    note: 'ASSET REQUIRED — Chưa có file .glb/.gltf chuyên biệt từ nghệ sĩ 3D; hệ thống hiện dùng mô hình 3D đa chi tiết dựng bằng Three.js PBR và sẵn sàng nạp .glb khi được cung cấp.',
  },
  {
    assetId: 'external_station_preview_images',
    layer: 'Station Destination Preview Cards',
    label: 'Ảnh minh họa chuyên biệt cho từng trong 8 trạm di sản',
    source: 'ASSET_REQUIRED',
    expectedPath: '/assets/maps/hue/stations/',
    note: 'ASSET REQUIRED — Chưa cung cấp bộ ảnh chính thức của 8 trạm; thẻ chọn trạm sử dụng khung thông hành chuẩn mà không tự ghép ảnh mạng.',
  },
] as const;
