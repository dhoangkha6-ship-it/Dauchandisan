import type { Point2D, SceneSpatialMetadata } from '../heritage/core/scenes/WorldScaleSystem';
import { V21_STATION_ENVIRONMENTS } from './v21AssetPipeline';

/**
 * MASTER PROMPT V21.0 FINAL — Unified 2D First-Person Scene Catalog.
 * Defines true eye-level 2D walkable environments for:
 * - FPT School Huế (Lobby default spawn, Gamma 1.01 Library, Campus & Shuttle Pickup)
 * - HUE-03 Đại Nội Huế (Pre-Gate Service Street + Cửa Ngăn Archway → Post-Gate Ticket Queue → Ngọ Môn Plaza → Inner Courtyard)
 * - All remaining 7 Heritage Stations (HUE-01, HUE-02, HUE-04, HUE-05, HUE-06, HUE-07, HUE-08)
 *
 * Every backdrop & exhibit URL points strictly to verified V16.4 assets under `/dauchandisan/...`.
 */
export type FirstPersonEntityKind =
  | 'NPC'
  | 'PORTAL'
  | 'ARCHWAY'
  | 'KIOSK'
  | 'EXHIBIT'
  | 'MISSION_PEDESTAL'
  | 'QUEUE_NPC'
  | 'VEHICLE_STOP';

export interface FirstPersonWorldEntity {
  id: string;
  label: string;
  subtitle?: string;
  actionLabel?: string;
  kind: FirstPersonEntityKind;
  x: number; // 0..100 ground plane X
  y: number; // 0..100 ground plane Y (smaller = further ahead)
  interactionRadius: number;
  accentColor: string;
  secondaryColor?: string;
  photoUrl?: string;
  npcStyle?: 'TEACHER' | 'LIBRARIAN' | 'GUARD' | 'ROBOT_DAU' | 'GUIDE_IMPERIAL' | 'GUIDE_SCHOLAR' | 'GUIDE_ARTISAN' | 'GUIDE_ECOLOGIST' | 'GUIDE_PLANNER' | 'VISITOR';
  completed?: boolean;
  locked?: boolean;
  highlighted?: boolean;
  /** Optional target scene/zone id or missionId/tabId carried back to parent callback */
  payload?: string;
}

export interface FirstPersonSceneDefinition {
  sceneId: string;
  title: string;
  subtitle: string;
  objectiveHint: string;
  backdropUrl: string;
  secondaryBackdropUrl?: string;
  skyTopColor: string;
  skyBottomColor: string;
  floorNearColor: string;
  floorFarColor: string;
  floorLineColor: string;
  floorStyle: 'TILE_POLISHED' | 'WOOD_LIBRARY' | 'STONE_COURTYARD' | 'ASPHALT_STREET' | 'BRICK_CHAM' | 'WATERFRONT_BOARDWALK' | 'GARDEN_PATH';
  ambientTint?: string;
  defaultSpawn: { x: number; y: number; yawRad: number };
  spatial: SceneSpatialMetadata;
  archwayOcclusion?: {
    anchorX: number;
    anchorY: number;
    portalId: string;
    label: string;
    brickColor: string;
    trimColor: string;
  };
  entities: FirstPersonWorldEntity[];
}

function makeSpatial(
  sceneId: string,
  sceneName: string,
  walkableBox: { minX: number; maxX: number; minY: number; maxY: number },
  obstacles: ReadonlyArray<ReadonlyArray<Point2D>> = [],
  spawn: Point2D = { x: 50, y: 80 },
): SceneSpatialMetadata {
  return {
    sceneId,
    sceneName,
    backgroundAspectRatio: 16 / 9,
    walkablePolygons: [
      [
        { x: walkableBox.minX, y: walkableBox.minY },
        { x: walkableBox.maxX, y: walkableBox.minY },
        { x: walkableBox.maxX, y: walkableBox.maxY },
        { x: walkableBox.minX, y: walkableBox.maxY },
      ],
    ],
    collisionPolygons: obstacles.map((poly) => poly.map((p) => ({ ...p }))),
    perspective: {
      minY: walkableBox.minY,
      maxY: walkableBox.maxY,
      minHeightRatio: 0.16,
      maxHeightRatio: 0.3,
      farScale: 0.45,
      nearScale: 1.45,
      baseCharacterScale: 1,
    },
    spawnPoint: spawn,
  };
}

/**
 * FPT SCHOOL HUẾ — 3 Connected 2D First-Person Rooms (Default Spawn: Sảnh chính FPT School Huế).
 */
export const FPT_SCHOOL_FP_SCENES: Record<'fpt_lobby' | 'fpt_library' | 'fpt_campus', FirstPersonSceneDefinition> = {
  fpt_lobby: {
    sceneId: 'fpt_lobby',
    title: 'Sảnh chính FPT School Huế',
    subtitle: 'Tầng 1 · Góc F-Star, Piano, Bàn cờ & Cửa kính Thư viện Gamma 1.01',
    objectiveHint: 'Gặp Cô giáo hướng dẫn hoặc bước qua cửa kính bên trái vào Thư viện Gamma 1.01 nhận Hộ chiếu Di sản.',
    backdropUrl: '/dauchandisan/01 truong fpt/Sảnh vào FPT Schools hiện đại.png',
    secondaryBackdropUrl: '/dauchandisan/01 truong fpt/Sảnh trường rực rỡ cùng góc 20_11.png',
    skyTopColor: '#F3EEE4',
    skyBottomColor: '#E5DCC9',
    floorNearColor: '#E9E1D2',
    floorFarColor: '#CFC5B4',
    floorLineColor: 'rgba(130, 114, 92, 0.24)',
    floorStyle: 'TILE_POLISHED',
    defaultSpawn: { x: 50, y: 80, yawRad: -Math.PI / 2 },
    spatial: makeSpatial(
      'fpt_lobby',
      'Sảnh chính FPT School Huế',
      { minX: 12, maxX: 88, minY: 22, maxY: 90 },
      [
        // Piano obstacle footprint
        [{ x: 73, y: 40 }, { x: 85, y: 40 }, { x: 85, y: 52 }, { x: 73, y: 52 }],
        // Chess table obstacle footprint
        [{ x: 15, y: 52 }, { x: 25, y: 52 }, { x: 25, y: 62 }, { x: 15, y: 62 }],
      ],
      { x: 50, y: 80 },
    ),
    entities: [
      {
        id: 'portal_to_library',
        label: 'Cửa kính Thư viện Gamma 1.01',
        subtitle: 'Bước vào Thư viện nhận Hộ chiếu Di sản',
        actionLabel: 'Vào Thư viện Gamma 1.01',
        kind: 'PORTAL',
        x: 24,
        y: 30,
        interactionRadius: 19,
        accentColor: '#164E3F',
        secondaryColor: '#F5C451',
        photoUrl: '/dauchandisan/01 truong fpt/Thư viện qua vách kính rực rỡ.png',
        payload: 'fpt_library',
      },
      {
        id: 'npc_teacher',
        label: 'Cô giáo hướng dẫn',
        subtitle: 'Đón học sinh tại Sảnh chính',
        actionLabel: 'Trò chuyện với Cô giáo',
        kind: 'NPC',
        npcStyle: 'TEACHER',
        x: 47,
        y: 44,
        interactionRadius: 20,
        accentColor: '#D97706',
        secondaryColor: '#FFF7ED',
      },
      {
        id: 'npc_dau_robot',
        label: 'Robot DẤU',
        subtitle: 'Trợ lý đồng hành di sản',
        actionLabel: 'Hỏi Robot DẤU',
        kind: 'NPC',
        npcStyle: 'ROBOT_DAU',
        x: 59,
        y: 48,
        interactionRadius: 18,
        accentColor: '#F26F1D',
        secondaryColor: '#FFF3E6',
      },
      {
        id: 'landmark_fstar',
        label: 'Góc F-Star giữa dải ngân hà',
        subtitle: 'Không gian vinh danh học sinh FPT Huế',
        actionLabel: 'Ngắm góc F-Star',
        kind: 'EXHIBIT',
        x: 68,
        y: 29,
        interactionRadius: 19,
        accentColor: '#1D4ED8',
        photoUrl: '/dauchandisan/01 truong fpt/Góc F-Star giữa dải ngân hà.png',
      },
      {
        id: 'landmark_piano',
        label: 'Đàn Piano Sảnh FPT',
        subtitle: 'Góc âm nhạc sinh hoạt học đường',
        actionLabel: 'Quan sát đàn Piano',
        kind: 'EXHIBIT',
        x: 79,
        y: 46,
        interactionRadius: 18,
        accentColor: '#7C2D12',
        photoUrl: '/dauchandisan/01 truong fpt/Sảnh trường rực rỡ cùng góc 20_11.png',
      },
      {
        id: 'landmark_chess',
        label: 'Bàn cờ & Tiểu cảnh 20/11',
        subtitle: 'Góc giao lưu trí tuệ học sinh THCS',
        actionLabel: 'Xem tiểu cảnh sảnh',
        kind: 'EXHIBIT',
        x: 20,
        y: 57,
        interactionRadius: 18,
        accentColor: '#B45309',
        photoUrl: '/dauchandisan/01 truong fpt/Sảnh trường rực rỡ cùng góc 20_11.png',
      },
      {
        id: 'portal_to_campus',
        label: 'Cửa chính ra Khuôn viên & Điểm đón xe',
        subtitle: 'Ra sân trường đón xe đi Đại Nội Huế',
        actionLabel: 'Ra Khuôn viên trường',
        kind: 'PORTAL',
        x: 50,
        y: 24,
        interactionRadius: 18,
        accentColor: '#F26F1D',
        secondaryColor: '#FFF8EB',
        photoUrl: '/dauchandisan/01 truong fpt/truong-fpt-school-hue.webp',
        payload: 'fpt_campus',
      },
    ],
  },

  fpt_library: {
    sceneId: 'fpt_library',
    title: 'Thư viện Gamma 1.01 — FPT School Huế',
    subtitle: 'Quầy INFORMATION · Kệ sách 1 & 2 · Bảng Vinh danh & Hộ chiếu Di sản',
    objectiveHint: 'Tiến tới Quầy Thủ thư INFORMATION để trò chuyện và nhận Hộ chiếu Di sản.',
    backdropUrl: '/dauchandisan/01 truong fpt/Quầy thư viện FPT ấm áp.png',
    secondaryBackdropUrl: '/dauchandisan/01 truong fpt/Thư viện FPT Huế sống động.png',
    skyTopColor: '#F6EEDF',
    skyBottomColor: '#E5D2B5',
    floorNearColor: '#CFA87B',
    floorFarColor: '#A88055',
    floorLineColor: 'rgba(92, 58, 28, 0.28)',
    floorStyle: 'WOOD_LIBRARY',
    defaultSpawn: { x: 50, y: 82, yawRad: -Math.PI / 2 },
    spatial: makeSpatial(
      'fpt_library',
      'Thư viện Gamma 1.01',
      { minX: 14, maxX: 86, minY: 24, maxY: 90 },
      [
        // Reading desk obstacle
        [{ x: 68, y: 54 }, { x: 82, y: 54 }, { x: 82, y: 66 }, { x: 68, y: 66 }],
      ],
      { x: 50, y: 82 },
    ),
    entities: [
      {
        id: 'npc_librarian',
        label: 'Cô Thủ thư · Quầy INFORMATION',
        subtitle: 'Cấp phát Hộ chiếu Di sản & đóng dấu khởi hành',
        actionLabel: 'Gặp Cô Thủ thư',
        kind: 'NPC',
        npcStyle: 'LIBRARIAN',
        x: 50,
        y: 34,
        interactionRadius: 24,
        accentColor: '#F26F1D',
        secondaryColor: '#FFF7ED',
        photoUrl: '/dauchandisan/01 truong fpt/Quầy thư viện FPT ấm áp.png',
      },
      {
        id: 'landmark_bookshelf',
        label: 'Kệ sách Địa phương Huế (Kệ 1 & 2)',
        subtitle: 'Kho tư liệu Giáo dục Địa phương THCS',
        actionLabel: 'Xem Kệ sách',
        kind: 'EXHIBIT',
        x: 24,
        y: 44,
        interactionRadius: 19,
        accentColor: '#164E3F',
        photoUrl: '/dauchandisan/01 truong fpt/Thư viện kệ số 2 và 1.png',
      },
      {
        id: 'landmark_honor_board',
        label: 'Bảng Vinh danh & Góc đọc nắng',
        subtitle: 'Khu vực tự học và tổng kết hành trình',
        actionLabel: 'Xem Góc đọc sách',
        kind: 'EXHIBIT',
        x: 75,
        y: 42,
        interactionRadius: 19,
        accentColor: '#B45309',
        photoUrl: '/dauchandisan/01 truong fpt/Sảnh thư viện đón nắng.png',
      },
      {
        id: 'portal_back_lobby',
        label: 'Cửa kính quay lại Sảnh chính',
        subtitle: 'Trở về Tầng 1 FPT School Huế',
        actionLabel: 'Ra Sảnh chính',
        kind: 'PORTAL',
        x: 22,
        y: 74,
        interactionRadius: 19,
        accentColor: '#164E3F',
        secondaryColor: '#F5C451',
        photoUrl: '/dauchandisan/01 truong fpt/Sảnh vào FPT Schools hiện đại.png',
        payload: 'fpt_lobby',
      },
    ],
  },

  fpt_campus: {
    sceneId: 'fpt_campus',
    title: 'Khuôn viên & Cổng FPT School Huế',
    subtitle: 'Sân trường · Nhà bảo vệ · Điểm đón Xe đưa đón FPT & Xe đạp học sinh',
    objectiveHint: 'Bước tới Điểm đón xe FPT trước cổng trường để chọn phương tiện khởi hành đi Đại Nội Huế.',
    backdropUrl: '/dauchandisan/01 truong fpt/truong-fpt-school-hue.webp',
    skyTopColor: '#7DC3E8',
    skyBottomColor: '#E8F5F9',
    floorNearColor: '#CFD6D2',
    floorFarColor: '#AAB5AF',
    floorLineColor: 'rgba(65, 84, 78, 0.24)',
    floorStyle: 'ASPHALT_STREET',
    defaultSpawn: { x: 50, y: 82, yawRad: -Math.PI / 2 },
    spatial: makeSpatial(
      'fpt_campus',
      'Khuôn viên FPT School Huế',
      { minX: 12, maxX: 88, minY: 22, maxY: 90 },
      [],
      { x: 50, y: 82 },
    ),
    entities: [
      {
        id: 'pickup_zone',
        label: 'Điểm đón xe FPT School Huế',
        subtitle: 'Xe đạp 10 xu · Xe buýt · Xe đưa đón FPT · Taxi',
        actionLabel: 'Chọn phương tiện khởi hành',
        kind: 'VEHICLE_STOP',
        x: 52,
        y: 34,
        interactionRadius: 24,
        accentColor: '#F26F1D',
        secondaryColor: '#FFF7ED',
        photoUrl: '/dauchandisan/07 phuong tien/xe dua don fpt.png',
      },
      {
        id: 'npc_guard',
        label: 'Chú Bảo vệ Cổng trường',
        subtitle: 'Hướng dẫn điểm đón xe an toàn',
        actionLabel: 'Hỏi Chú Bảo vệ',
        kind: 'NPC',
        npcStyle: 'GUARD',
        x: 26,
        y: 44,
        interactionRadius: 20,
        accentColor: '#1E40AF',
        secondaryColor: '#EFF6FF',
      },
      {
        id: 'portal_enter_lobby',
        label: 'Cửa chính vào Sảnh FPT School Huế',
        subtitle: 'Trở vào Tầng 1 & Thư viện Gamma 1.01',
        actionLabel: 'Vào Sảnh chính',
        kind: 'PORTAL',
        x: 78,
        y: 66,
        interactionRadius: 20,
        accentColor: '#164E3F',
        secondaryColor: '#F5C451',
        photoUrl: '/dauchandisan/01 truong fpt/Sảnh vào FPT Schools hiện đại.png',
        payload: 'fpt_lobby',
      },
    ],
  },
};

/**
 * HUE-03 ĐẠI NỘI HUẾ — 4 Linked 2D First-Person Zones enforcing §15–§17:
 * 1. `hue03_pre_gate`: Drop-off/parking BEFORE Cửa Ngăn + 3 walk-up shops (Nón lá, Áo dài, Vending) + axial view into Cửa Ngăn archway!
 * 2. `hue03_post_gate`: Walked straight through Cửa Ngăn archway → Animated NPC queue + Ticket Counter + Gate to Ngọ Môn!
 * 3. `hue03_ngo_mon`: Ngọ Môn & Lầu Ngũ Phụng Plaza + Cô Minh Khuê + Missions H03_M01, H03_M02, H03_M06 + Portal to Inner Courtyard.
 * 4. `hue03_inner_courtyard`: Cầu Trung Đạo & Điện Thái Hòa + Missions H03_M03, H03_M04, H03_M05.
 */
export type Hue03ZoneId = 'hue03_pre_gate' | 'hue03_post_gate' | 'hue03_ngo_mon' | 'hue03_inner_courtyard';

export function buildHue03FirstPersonScene(
  zoneId: Hue03ZoneId,
  opts: {
    ticketClaimed: boolean;
    activeMissionId?: string | null;
    completedMissions?: Record<string, boolean>;
  },
): FirstPersonSceneDefinition {
  const done = opts.completedMissions ?? {};

  if (zoneId === 'hue03_pre_gate') {
    return {
      sceneId: 'hue03_pre_gate',
      title: 'Phố dịch vụ TRƯỚC Cửa Ngăn — Kinh thành Huế',
      subtitle: 'Điểm dừng xe · Cửa hàng Nón lá · Tiệm Áo dài · Máy bán nước · Lối đi thẳng qua Cửa Ngăn',
      objectiveHint: 'Ghé các cửa hàng dịch vụ (nếu muốn) rồi đi thẳng qua vòm Cửa Ngăn để tới Quầy bán vé.',
      backdropUrl: '/dauchandisan/03 boi canh 8 tram/dai noi hue/kinh-thanh-hue-di-san-hon-100-nam-cua-trieu-nguyen-orNy.jpg',
      skyTopColor: '#76BEE3',
      skyBottomColor: '#F6E8CC',
      floorNearColor: '#D6C8AF',
      floorFarColor: '#B8A68A',
      floorLineColor: 'rgba(104, 83, 56, 0.25)',
      floorStyle: 'STONE_COURTYARD',
      defaultSpawn: { x: 50, y: 84, yawRad: -Math.PI / 2 },
      spatial: makeSpatial(
        'hue03_pre_gate',
        'Phố dịch vụ trước Cửa Ngăn',
        { minX: 12, maxX: 88, minY: 16, maxY: 92 },
        [],
        { x: 50, y: 84 },
      ),
      archwayOcclusion: {
        anchorX: 50,
        anchorY: 22,
        portalId: 'archway_cua_ngan',
        label: 'Cửa Ngăn (Quảng Đức Môn)',
        brickColor: '#8B5A42',
        trimColor: '#D4B584',
      },
      entities: [
        {
          id: 'archway_cua_ngan',
          label: 'Vòm cổng Cửa Ngăn → Khu bán vé',
          subtitle: 'Đi thẳng qua cổng thành vào bên trong Kinh thành',
          actionLabel: 'Bước qua Cửa Ngăn',
          kind: 'ARCHWAY',
          x: 50,
          y: 22,
          interactionRadius: 21,
          accentColor: '#9C2824',
          secondaryColor: '#F5C451',
          payload: 'hue03_post_gate',
        },
        {
          id: 'shop_03b_hats',
          label: 'Cửa hàng Nón lá Huế',
          subtitle: 'Nón bài thơ · Nón lá sen (25–50 xu)',
          actionLabel: 'Ghé tiệm Nón lá',
          kind: 'KIOSK',
          x: 20,
          y: 52,
          interactionRadius: 20,
          accentColor: '#B45309',
          secondaryColor: '#FEF3C7',
          photoUrl: '/dauchandisan/05 dich vu tham quan/cua hang non la/Ảnh chụp màn hình 2026-12-10 140021.png',
          payload: '03B_HATS',
        },
        {
          id: 'shop_03c_aodai',
          label: 'Tiệm thuê Áo dài Huế',
          subtitle: '7 mẫu áo dài truyền thống & gương thử đồ',
          actionLabel: 'Vào tiệm Áo dài',
          kind: 'KIOSK',
          x: 24,
          y: 34,
          interactionRadius: 20,
          accentColor: '#7E22CE',
          secondaryColor: '#F3E8FF',
          photoUrl: '/dauchandisan/05 dich vu tham quan/cua hang ao dai/Ảnh chụp màn hình 2026-12-10 140034.png',
          payload: '03C_AODAI',
        },
        {
          id: 'shop_03f_vending',
          label: 'Máy bán nước tự động Huế',
          subtitle: 'Nước suối · Trà sen · Nước cam (5–15 xu)',
          actionLabel: 'Mua nước giải khát',
          kind: 'KIOSK',
          x: 80,
          y: 48,
          interactionRadius: 20,
          accentColor: '#0369A1',
          secondaryColor: '#E0F2FE',
          photoUrl: '/dauchandisan/05 dich vu tham quan/may ban nuoc/BAN-GIAO-MAY-HUE-03-1024x683.jpg',
          payload: '03F_VENDING',
        },
      ],
    };
  }

  if (zoneId === 'hue03_post_gate') {
    return {
      sceneId: 'hue03_post_gate',
      title: 'Khu xếp hàng & Quầy bán vé SAU Cửa Ngăn',
      subtitle: 'Đã đi qua Cửa Ngăn · Quầy vé học sinh miễn phí · Hướng thẳng tới Quảng trường Ngọ Môn',
      objectiveHint: opts.ticketClaimed
        ? 'Em đã có vé tham quan! Hãy đi thẳng qua cổng soát vé tiến vào Quảng trường Ngọ Môn.'
        : 'Tiến lại Quầy bán vé Đại Nội (xếp hàng văn minh) để nhận vé học sinh miễn phí (0 xu).',
      backdropUrl: '/dauchandisan/05 dich vu tham quan/quay ban ve/Ảnh chụp màn hình 2026-12-10 140243.png',
      skyTopColor: '#7EC3E6',
      skyBottomColor: '#F5E7CE',
      floorNearColor: '#DDD1BC',
      floorFarColor: '#BFA98A',
      floorLineColor: 'rgba(98, 79, 52, 0.22)',
      floorStyle: 'STONE_COURTYARD',
      defaultSpawn: { x: 50, y: 82, yawRad: -Math.PI / 2 },
      spatial: makeSpatial(
        'hue03_post_gate',
        'Khu xếp hàng & Quầy vé sau Cửa Ngăn',
        { minX: 14, maxX: 86, minY: 18, maxY: 92 },
        [],
        { x: 50, y: 82 },
      ),
      entities: [
        {
          id: 'shop_03e_ticket',
          label: 'Quầy bán vé Đại Nội Huế',
          subtitle: opts.ticketClaimed ? 'Đã có vé tham quan hợp lệ' : 'Vé học sinh miễn phí (0 xu)',
          actionLabel: opts.ticketClaimed ? 'Xem lại vé Đại Nội' : 'Xếp hàng nhận vé (0 xu)',
          kind: 'KIOSK',
          x: 68,
          y: 44,
          interactionRadius: 23,
          accentColor: '#164E3F',
          secondaryColor: '#DCFCE7',
          photoUrl: '/dauchandisan/05 dich vu tham quan/quay ban ve/Ảnh chụp màn hình 2026-12-10 140254.png',
          payload: '03E_TICKET',
          highlighted: !opts.ticketClaimed,
        },
        // Non-overlapping animated queue visitors standing calmly in line
        {
          id: 'queue_visitor_1',
          label: 'Khách tham quan xếp hàng',
          kind: 'QUEUE_NPC',
          npcStyle: 'VISITOR',
          x: 60,
          y: 52,
          interactionRadius: 0,
          accentColor: '#3B82F6',
        },
        {
          id: 'queue_visitor_2',
          label: 'Học sinh xếp hàng mua vé',
          kind: 'QUEUE_NPC',
          npcStyle: 'VISITOR',
          x: 56,
          y: 62,
          interactionRadius: 0,
          accentColor: '#F26F1D',
        },
        {
          id: 'portal_to_ngo_mon',
          label: 'Cổng soát vé → Quảng trường Ngọ Môn',
          subtitle: opts.ticketClaimed ? 'Vào Ngọ Môn & gặp Cô Minh Khuê' : 'Nhận vé ở Quầy vé bên phải trước nhé',
          actionLabel: 'Bước vào Quảng trường Ngọ Môn',
          kind: 'PORTAL',
          x: 42,
          y: 24,
          interactionRadius: 22,
          accentColor: '#9C2824',
          secondaryColor: '#F8CC65',
          photoUrl: '/dauchandisan/03 boi canh 8 tram/dai noi hue/47ae3a0750d87acb7592d2ff9aaa0da8.jpg',
          payload: 'hue03_ngo_mon',
          highlighted: opts.ticketClaimed,
        },
        {
          id: 'portal_back_pre_gate',
          label: 'Quay lại Phố dịch vụ trước Cửa Ngăn',
          subtitle: 'Ghé Nón lá, Áo dài hoặc Máy bán nước',
          actionLabel: 'Ra trước Cửa Ngăn',
          kind: 'PORTAL',
          x: 20,
          y: 72,
          interactionRadius: 19,
          accentColor: '#7C2D12',
          secondaryColor: '#FFF7ED',
          payload: 'hue03_pre_gate',
        },
      ],
    };
  }

  if (zoneId === 'hue03_inner_courtyard') {
    return {
      sceneId: 'hue03_inner_courtyard',
      title: 'Sân Đại Triều Nghi — Cầu Trung Đạo & Điện Thái Hòa',
      subtitle: 'Hoàng thành Huế · Khu giám định hiện vật, thư tịch & sân khấu Nhã nhạc',
      objectiveHint: 'Tiến tới các bàn trải nghiệm trong sân Đại Triều Nghi để hoàn thành nhiệm vụ.',
      backdropUrl: '/dauchandisan/03 boi canh 8 tram/dai noi hue/dien-thai-hoa-long-lay.jpg',
      skyTopColor: '#78C0E4',
      skyBottomColor: '#F9ECCF',
      floorNearColor: '#DECBA8',
      floorFarColor: '#B89E74',
      floorLineColor: 'rgba(116, 86, 48, 0.28)',
      floorStyle: 'STONE_COURTYARD',
      defaultSpawn: { x: 50, y: 82, yawRad: -Math.PI / 2 },
      spatial: makeSpatial(
        'hue03_inner_courtyard',
        'Sân trong Điện Thái Hòa',
        { minX: 12, maxX: 88, minY: 20, maxY: 92 },
        [],
        { x: 50, y: 82 },
      ),
      entities: [
        {
          id: 'mission_H03_M03',
          label: 'Bàn Giám định Hiện vật Cố đô',
          subtitle: 'Nhiệm vụ 3 · Quan sát Cửu Đỉnh & ấn kiếm',
          actionLabel: 'Mở Giám định Hiện vật',
          kind: 'MISSION_PEDESTAL',
          x: 26,
          y: 44,
          interactionRadius: 21,
          accentColor: '#B45309',
          completed: Boolean(done.H03_M03),
          highlighted: opts.activeMissionId === 'H03_M03',
          payload: 'H03_M03',
        },
        {
          id: 'mission_H03_M04',
          label: 'Bàn Thư tịch Triều Nguyễn',
          subtitle: 'Nhiệm vụ 4 · Tổ chức triều đình 1802–1832',
          actionLabel: 'Mở Bàn Thư tịch',
          kind: 'MISSION_PEDESTAL',
          x: 74,
          y: 44,
          interactionRadius: 21,
          accentColor: '#9C2824',
          completed: Boolean(done.H03_M04),
          highlighted: opts.activeMissionId === 'H03_M04',
          payload: 'H03_M04',
        },
        {
          id: 'mission_H03_M05',
          label: 'Sân khấu Nhã nhạc Cung đình',
          subtitle: 'Nhiệm vụ 5 · Phân loại Đại nhạc – Tiểu nhạc',
          actionLabel: 'Mở Sân khấu Nhã nhạc',
          kind: 'MISSION_PEDESTAL',
          x: 50,
          y: 30,
          interactionRadius: 21,
          accentColor: '#7E22CE',
          completed: Boolean(done.H03_M05),
          highlighted: opts.activeMissionId === 'H03_M05',
          payload: 'H03_M05',
        },
        {
          id: 'portal_back_ngo_mon',
          label: 'Quay lại Quảng trường Ngọ Môn',
          subtitle: 'Trở ra gặp Cô Minh Khuê & các trạm phía trước',
          actionLabel: 'Ra Quảng trường Ngọ Môn',
          kind: 'PORTAL',
          x: 20,
          y: 74,
          interactionRadius: 20,
          accentColor: '#164E3F',
          secondaryColor: '#F5C451',
          payload: 'hue03_ngo_mon',
        },
      ],
    };
  }

  // Default: `hue03_ngo_mon`
  return {
    sceneId: 'hue03_ngo_mon',
    title: 'Quảng trường Ngọ Môn & Lầu Ngũ Phụng — Đại Nội Huế',
    subtitle: 'Trạm 03 · Trung tâm Hoàng thành Huế · Hào nước & 5 cửa Ngọ Môn',
    objectiveHint: 'Tiến lại gặp Cô Minh Khuê hoặc chạm vào bàn nhiệm vụ đang sáng đèn vàng.',
    backdropUrl: '/dauchandisan/03 boi canh 8 tram/dai noi hue/47ae3a0750d87acb7592d2ff9aaa0da8.jpg',
    skyTopColor: '#74BBE0',
    skyBottomColor: '#F5E7CC',
    floorNearColor: '#D8C7A8',
    floorFarColor: '#B59E7C',
    floorLineColor: 'rgba(110, 86, 52, 0.25)',
    floorStyle: 'STONE_COURTYARD',
    defaultSpawn: { x: 50, y: 82, yawRad: -Math.PI / 2 },
    spatial: makeSpatial(
      'hue03_ngo_mon',
      'Quảng trường Ngọ Môn',
      { minX: 12, maxX: 88, minY: 20, maxY: 92 },
      [],
      { x: 50, y: 82 },
    ),
    entities: [
      {
        id: 'npc_minh_khue',
        label: 'Cô Minh Khuê',
        subtitle: 'Hướng dẫn viên Hoàng thành Huế',
        actionLabel: 'Gặp Cô Minh Khuê',
        kind: 'NPC',
        npcStyle: 'GUIDE_IMPERIAL',
        x: 50,
        y: 44,
        interactionRadius: 22,
        accentColor: '#7E22CE',
        secondaryColor: '#F3E8FF',
      },
      {
        id: 'mission_H03_M01',
        label: 'Sa bàn 3 vòng thành Huế',
        subtitle: 'Nhiệm vụ 1 · Kinh thành – Hoàng thành – Tử Cấm Thành',
        actionLabel: 'Mở Sa bàn 3 vòng thành',
        kind: 'MISSION_PEDESTAL',
        x: 24,
        y: 50,
        interactionRadius: 21,
        accentColor: '#164E3F',
        completed: Boolean(done.H03_M01),
        highlighted: opts.activeMissionId === 'H03_M01',
        payload: 'H03_M01',
      },
      {
        id: 'mission_H03_M02',
        label: 'Góc quan sát Hoa văn Cung đình',
        subtitle: 'Nhiệm vụ 2 · Kính lúp Rồng, Phụng & Ngói Lưu Ly',
        actionLabel: 'Mở Góc Hoa văn',
        kind: 'MISSION_PEDESTAL',
        x: 76,
        y: 50,
        interactionRadius: 21,
        accentColor: '#B45309',
        completed: Boolean(done.H03_M02),
        highlighted: opts.activeMissionId === 'H03_M02',
        payload: 'H03_M02',
      },
      {
        id: 'mission_H03_M06',
        label: 'Trạm Người gìn giữ di sản',
        subtitle: 'Nhiệm vụ 6 · Ứng xử & cam kết bảo vệ Cố đô',
        actionLabel: 'Mở Trạm Bảo tồn',
        kind: 'MISSION_PEDESTAL',
        x: 68,
        y: 66,
        interactionRadius: 20,
        accentColor: '#9C2824',
        completed: Boolean(done.H03_M06),
        highlighted: opts.activeMissionId === 'H03_M06',
        payload: 'H03_M06',
      },
      {
        id: 'portal_to_inner_courtyard',
        label: 'Bước qua Ngọ Môn → Điện Thái Hòa',
        subtitle: 'Vào Sân Đại Triều Nghi làm nhiệm vụ 3, 4, 5',
        actionLabel: 'Vào Sân trong Đại Nội',
        kind: 'PORTAL',
        x: 50,
        y: 24,
        interactionRadius: 20,
        accentColor: '#9C2824',
        secondaryColor: '#F5C451',
        photoUrl: '/dauchandisan/03 boi canh 8 tram/dai noi hue/dien-thai-hoa-long-lay.jpg',
        payload: 'hue03_inner_courtyard',
      },
      {
        id: 'portal_back_ticket',
        label: 'Quay lại Quầy vé & Phố dịch vụ',
        subtitle: 'Ghé Nón lá, Áo dài, Máy bán nước trước Cửa Ngăn',
        actionLabel: 'Ra Khu Quầy vé',
        kind: 'PORTAL',
        x: 18,
        y: 74,
        interactionRadius: 19,
        accentColor: '#164E3F',
        secondaryColor: '#F5C451',
        payload: 'hue03_post_gate',
      },
    ],
  };
}

/**
 * Builds a dedicated 2D First-Person Heritage Station World for ANY of the other 7 stations
 * (`HUE-01`, `HUE-02`, `HUE-04`, `HUE-05`, `HUE-06`, `HUE-07`, `HUE-08`) using its real
 * verified `03 boi canh 8 tram/` asset and bespoke atmosphere/floor/NPC/mission pedestals!
 */
export function buildStationFirstPersonScene(params: {
  stationId: string;
  stationTitle: string;
  stationSubtitle: string;
  npcName: string;
  npcRole: string;
  missions: ReadonlyArray<{
    missionId: string;
    label: string;
    subtitle?: string;
    completed?: boolean;
    locked?: boolean;
    active?: boolean;
  }>;
}): FirstPersonSceneDefinition {
  const env = V21_STATION_ENVIRONMENTS.find((s) => s.stationId === params.stationId);
  const backdropUrl =
    env?.primaryBackdropUrl ??
    '/dauchandisan/03 boi canh 8 tram/dai noi hue/47ae3a0750d87acb7592d2ff9aaa0da8.jpg';

  const presets: Record<
    string,
    {
      skyTop: string;
      skyBot: string;
      floorNear: string;
      floorFar: string;
      line: string;
      style: FirstPersonSceneDefinition['floorStyle'];
      npcStyle: FirstPersonWorldEntity['npcStyle'];
      accent: string;
    }
  > = {
    'HUE-01': {
      skyTop: '#76BEE3',
      skyBot: '#F7E7C6',
      floorNear: '#DFC59C',
      floorFar: '#BFA074',
      line: 'rgba(138, 72, 34, 0.25)',
      style: 'BRICK_CHAM',
      npcStyle: 'GUIDE_SCHOLAR',
      accent: '#B45309',
    },
    'HUE-02': {
      skyTop: '#78B9DE',
      skyBot: '#EFE3CD',
      floorNear: '#D7C9AF',
      floorFar: '#B6A58A',
      line: 'rgba(90, 74, 52, 0.24)',
      style: 'STONE_COURTYARD',
      npcStyle: 'GUIDE_IMPERIAL',
      accent: '#9C2824',
    },
    'HUE-04': {
      skyTop: '#EFE4CE',
      skyBot: '#DFD2B8',
      floorNear: '#E3D7C2',
      floorFar: '#C3B49A',
      line: 'rgba(102, 85, 62, 0.24)',
      style: 'TILE_POLISHED',
      npcStyle: 'GUIDE_SCHOLAR',
      accent: '#9C2824',
    },
    'HUE-05': {
      skyTop: '#8BC9E8',
      skyBot: '#F8ECD4',
      floorNear: '#D6B78D',
      floorFar: '#B49164',
      line: 'rgba(116, 68, 34, 0.26)',
      style: 'WOOD_LIBRARY',
      npcStyle: 'GUIDE_ARTISAN',
      accent: '#B45309',
    },
    'HUE-06': {
      skyTop: '#6DB6DF',
      skyBot: '#E8E3F2',
      floorNear: '#C9B191',
      floorFar: '#9D8468',
      line: 'rgba(72, 56, 98, 0.25)',
      style: 'WATERFRONT_BOARDWALK',
      npcStyle: 'GUIDE_IMPERIAL',
      accent: '#6D28D9',
    },
    'HUE-07': {
      skyTop: '#6BC2E3',
      skyBot: '#DCF3EC',
      floorNear: '#B8CFAF',
      floorFar: '#86AA84',
      line: 'rgba(26, 92, 68, 0.25)',
      style: 'WATERFRONT_BOARDWALK',
      npcStyle: 'GUIDE_ECOLOGIST',
      accent: '#15803D',
    },
    'HUE-08': {
      skyTop: '#6CC0E5',
      skyBot: '#E4F5F1',
      floorNear: '#D2DBD4',
      floorFar: '#A9BDB4',
      line: 'rgba(22, 78, 63, 0.24)',
      style: 'GARDEN_PATH',
      npcStyle: 'GUIDE_PLANNER',
      accent: '#0F766E',
    },
  };

  const p = presets[params.stationId] ?? presets['HUE-08'];

  // Place mission pedestals neatly along a wide eye-level semi-circle so zero overlap occurs
  const missionCoords: ReadonlyArray<{ x: number; y: number }> = [
    { x: 22, y: 54 },
    { x: 34, y: 36 },
    { x: 66, y: 36 },
    { x: 78, y: 54 },
    { x: 28, y: 68 },
    { x: 72, y: 68 },
  ];

  const entities: FirstPersonWorldEntity[] = [
    {
      id: 'station_guide_npc',
      label: params.npcName,
      subtitle: params.npcRole,
      actionLabel: `Gặp ${params.npcName}`,
      kind: 'NPC',
      npcStyle: p.npcStyle,
      x: 50,
      y: 42,
      interactionRadius: 23,
      accentColor: p.accent,
      secondaryColor: '#FFF9EC',
    },
    ...params.missions.slice(0, 6).map((m, idx) => {
      const pt = missionCoords[idx] ?? { x: 50, y: 56 };
      return {
        id: `mission_${m.missionId}`,
        label: m.label,
        subtitle: m.subtitle,
        actionLabel: m.completed ? 'Xem lại nhiệm vụ' : `Bắt đầu: ${m.label}`,
        kind: 'MISSION_PEDESTAL' as const,
        x: pt.x,
        y: pt.y,
        interactionRadius: 21,
        accentColor: p.accent,
        completed: Boolean(m.completed),
        locked: Boolean(m.locked),
        highlighted: Boolean(m.active),
        payload: m.missionId,
      };
    }),
  ];

  return {
    sceneId: params.stationId,
    title: params.stationTitle,
    subtitle: `${env?.landmarkName ?? params.stationTitle} · ${params.stationSubtitle}`,
    objectiveHint: `Di chuyển bằng WASD / Kéo chuột nhìn quanh và gặp ${params.npcName} hoặc chạm trụ nhiệm vụ sáng đèn.`,
    backdropUrl,
    skyTopColor: p.skyTop,
    skyBottomColor: p.skyBot,
    floorNearColor: p.floorNear,
    floorFarColor: p.floorFar,
    floorLineColor: p.line,
    floorStyle: p.style,
    defaultSpawn: { x: 50, y: 84, yawRad: -Math.PI / 2 },
    spatial: makeSpatial(
      params.stationId,
      params.stationTitle,
      { minX: 12, maxX: 88, minY: 22, maxY: 92 },
      [],
      { x: 50, y: 84 },
    ),
    entities,
  };
}
