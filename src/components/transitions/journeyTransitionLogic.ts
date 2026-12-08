export type JourneyTransitionKind =
  | 'NONE'
  | 'REDUCED_FADE'
  | 'SOFT_FADE'
  | 'FAST_DISSOLVE'
  | 'SOFT_DISSOLVE'
  | 'CLOUD_REVEAL'
  | 'PASSPORT_PAGE_TURN'
  | 'FOOTPRINTS_ZOOM'
  | 'SCENE_REVEAL';

export interface JourneyTransitionSpec {
  kind: JourneyTransitionKind;
  durationMs: number;
  skippable: boolean;
  headline: string;
  subtitle: string;
  stationId?: string;
}

function normalizePath(raw: string): string {
  const clean = raw.split('?')[0].split('#')[0];
  return clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

const STATION_REVEAL_TITLES: Record<string, { title: string; subtitle: string }> = {
  'HUE-01': { title: 'Trạm 01 · Mật mã vùng đất cổ', subtitle: 'Khám phá tầng văn hóa Sa Huỳnh – Chăm Pa' },
  'HUE-02': { title: 'Trạm 02 · Theo dòng lịch sử', subtitle: 'Hành trình dựng xây vùng đất Thuận Hóa – Phú Xuân' },
  'HUE-03': { title: 'Trạm 03 · Giải mã Hoàng thành', subtitle: 'Tiến vào Ngọ Môn và không gian Hoàng thành Huế rực rỡ' },
  'HUE-04': { title: 'Trạm 04 · Danh nhân xứ Huế', subtitle: 'Gặp gỡ trí thức và dấu ấn văn hiến Cố đô' },
  'HUE-05': { title: 'Trạm 05 · Đôi tay giữ hồn di sản', subtitle: 'Ghé thăm làng nghề truyền thống xứ Huế' },
  'HUE-06': { title: 'Trạm 06 · Thanh âm xứ Huế', subtitle: 'Lắng nghe ca Huế, Nhã nhạc và nhịp sống nhà rường' },
  'HUE-07': { title: 'Trạm 07 · Huế – Bản hòa ca thiên nhiên', subtitle: 'Từ đỉnh Bạch Mã đến đầm phá Tam Giang' },
  'HUE-08': { title: 'Trạm 08 · Huế hôm nay – Huế ngày mai', subtitle: 'Kiến tạo đô thị di sản xanh và bền vững' },
};

/**
 * Pure route-aware transition selector for HeritageJourneyTransition.
 * Guarantees:
 * - Returning to Homepage (`/`) NEVER triggers any animation (`NONE`).
 * - Auth flows stay brisk (180–240ms) with zero heavy cinematics.
 * - Journey milestones use bright daylight Cream/Sky transitions (650–950ms max, skippable).
 * - `prefers-reduced-motion` reduces every active transition to a brief 100ms fade.
 */
export function resolveJourneyTransition(
  fromPathRaw: string | null,
  toPathRaw: string,
  reducedMotion = false,
): JourneyTransitionSpec {
  const toPath = normalizePath(toPathRaw);
  const fromPath = fromPathRaw ? normalizePath(fromPathRaw) : null;

  // Never animate initial page load, same-path navigation, or navigating to the static Homepage
  if (!fromPath || fromPath === toPath || toPath === '/') {
    return {
      kind: 'NONE',
      durationMs: 0,
      skippable: false,
      headline: '',
      subtitle: '',
    };
  }

  // Never block Teacher / Admin back-office tabs with cinematic overlays
  if (toPath.startsWith('/admin') || toPath.startsWith('/teacher')) {
    return {
      kind: 'NONE',
      durationMs: 0,
      skippable: false,
      headline: '',
      subtitle: '',
    };
  }

  let spec: JourneyTransitionSpec;

  // 1. Entering a Heritage Station (`/student/heritage/HUE-0X`)
  const stationMatch = toPath.match(/^\/student\/heritage\/(HUE-0[1-8])/i);
  if (stationMatch) {
    const stationId = stationMatch[1].toUpperCase();
    const meta = STATION_REVEAL_TITLES[stationId] ?? {
      title: `Trạm ${stationId}`,
      subtitle: 'Đang mở không gian khám phá di sản Huế',
    };
    spec = {
      kind: 'SCENE_REVEAL',
      durationMs: 950,
      skippable: true,
      headline: meta.title,
      subtitle: meta.subtitle,
      stationId,
    };
  } else if (toPath.startsWith('/student/mission')) {
    // 2. Station -> Mission: fast dissolve
    spec = {
      kind: 'FAST_DISSOLVE',
      durationMs: 260,
      skippable: false,
      headline: 'Bắt đầu thử thách',
      subtitle: 'Chuẩn bị không gian tương tác di sản',
    };
  } else if (toPath === '/student/map/hue') {
    // 3. Vietnam Map -> Hue Map: Journey Footprints
    spec = {
      kind: 'FOOTPRINTS_ZOOM',
      durationMs: 760,
      skippable: true,
      headline: 'Đặt chân đến Cố đô Huế',
      subtitle: 'Mở bản đồ 8 trạm di sản dọc dòng sông Hương',
    };
  } else if (toPath === '/student/map/vietnam') {
    // 4. Passport / Library -> Vietnam Map: Passport Page Turn
    spec = {
      kind: 'PASSPORT_PAGE_TURN',
      durationMs: 680,
      skippable: true,
      headline: 'Mở Hộ chiếu Di sản',
      subtitle: 'Lật trang bản đồ hành trình Việt Nam',
    };
  } else if (toPath === '/student/school' || toPath === '/student/library') {
    // 5. Character Creation / School -> FPT School Hue / Library: Cloud Reveal
    spec = {
      kind: 'CLOUD_REVEAL',
      durationMs: 740,
      skippable: true,
      headline: toPath === '/student/library' ? 'Thư viện FPT School Huế' : 'FPT School Huế',
      subtitle:
        toPath === '/student/library'
          ? 'Gặp cô thủ thư để nhận Hộ chiếu Di sản'
          : 'Khởi hành từ khuôn viên trường học thân yêu',
    };
  } else if (toPath === '/student/character') {
    // 6. Auth -> Character Creation: Soft Dissolve
    spec = {
      kind: 'SOFT_DISSOLVE',
      durationMs: 320,
      skippable: false,
      headline: 'Phòng tạo nhân vật',
      subtitle: 'Chuẩn bị diện mạo nhà thám hiểm nhỏ',
    };
  } else if (toPath === '/auth/student' || toPath === '/auth/teacher') {
    // 7. Role Selection -> Auth: Fast Dissolve (150-250ms, no cinematic)
    spec = {
      kind: 'FAST_DISSOLVE',
      durationMs: 180,
      skippable: false,
      headline: '',
      subtitle: '',
    };
  } else if (toPath === '/auth' || toPath === '/welcome') {
    // 8. Homepage -> Role Selection: Subtle Soft Fade (150-350ms)
    spec = {
      kind: 'SOFT_FADE',
      durationMs: 240,
      skippable: false,
      headline: '',
      subtitle: '',
    };
  } else {
    spec = {
      kind: 'NONE',
      durationMs: 0,
      skippable: false,
      headline: '',
      subtitle: '',
    };
  }

  if (reducedMotion && spec.kind !== 'NONE') {
    return {
      ...spec,
      kind: 'REDUCED_FADE',
      durationMs: 100,
      skippable: true,
    };
  }

  return spec;
}
