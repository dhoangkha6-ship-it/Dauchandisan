import type { TravelRouteDefinition, TravelSceneId } from './travelTypes';

interface CachedTravelImage {
  img: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
}

const travelAssetCache = new Map<TravelSceneId, CachedTravelImage>();

/**
 * Exact mapping of each V13.1 Travel Scene ID (T01..T09) to its hand-painted 2D RPG panorama plate.
 * Uses `new URL(..., import.meta.url).href` so Vite bundles all images cleanly AND Node `tsx` tests stay safe.
 */
export const TRAVEL_SCENE_ASSET_FILENAMES: Record<TravelSceneId, string> = {
  T01: 'fpt_campus_facade_v12_1796805427542.jpg',
  T02: 'hue_journey_t02_hoang_quoc_viet_1796828713887.jpg',
  T03: 'vo_chi_cong_isometric_v133_1796831020249.jpg',
  T04: 'hue_journey_t03_vo_chi_cong_1796828714452.jpg',
  T05: 'hue_journey_t05_urban_streets_1796828716403.jpg',
  T06: 'hue_journey_t06_hung_vuong_hanoi_1796828716168.jpg',
  T07: 'hue_journey_t07_phu_xuan_bridge_1796828718319.jpg',
  T08: 'hue_journey_t08_cua_ngan_gate_1796828717836.jpg',
  T09: 'dai_noi_ngomon_v12_1796805420091.jpg',
};

export function resolveTravelSceneAssetUrl(sceneId: TravelSceneId): string {
  switch (sceneId) {
    case 'T01':
      return new URL('../../assets/images/fpt_campus_facade_v12_1796805427542.jpg', import.meta.url).href;
    case 'T02':
      return new URL('../../assets/images/hue_journey_t02_hoang_quoc_viet_1796828713887.jpg', import.meta.url).href;
    case 'T03':
      return new URL('../../assets/images/vo_chi_cong_isometric_v133_1796831020249.jpg', import.meta.url).href;
    case 'T04':
      return new URL('../../assets/images/hue_journey_t03_vo_chi_cong_1796828714452.jpg', import.meta.url).href;
    case 'T05':
      return new URL('../../assets/images/hue_journey_t05_urban_streets_1796828716403.jpg', import.meta.url).href;
    case 'T06':
      return new URL('../../assets/images/hue_journey_t06_hung_vuong_hanoi_1796828716168.jpg', import.meta.url).href;
    case 'T07':
      return new URL('../../assets/images/hue_journey_t07_phu_xuan_bridge_1796828718319.jpg', import.meta.url).href;
    case 'T08':
      return new URL('../../assets/images/hue_journey_t08_cua_ngan_gate_1796828717836.jpg', import.meta.url).href;
    case 'T09':
      return new URL('../../assets/images/dai_noi_ngomon_v12_1796805420091.jpg', import.meta.url).href;
  }
}

/**
 * Requests and caches a single travel scene image on demand.
 * Returns the HTMLImageElement once decoded, or null while loading / in Node test runtime.
 */
export function getTravelSceneImage(sceneId: TravelSceneId): HTMLImageElement | null {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  let entry = travelAssetCache.get(sceneId);
  if (!entry) {
    const img = new Image();
    img.decoding = 'async';
    entry = { img, loaded: false, failed: false };
    img.onload = () => {
      if (entry) entry.loaded = true;
    };
    img.onerror = () => {
      if (entry) entry.failed = true;
    };
    img.src = resolveTravelSceneAssetUrl(sceneId);
    travelAssetCache.set(sceneId, entry);
  }

  if (entry.loaded && !entry.failed && entry.img.naturalWidth > 0) {
    return entry.img;
  }
  return null;
}

/**
 * Look-ahead preloader: always warms up the current scene plus the next 2 scenes
 * so scene transitions never stall or flash white waiting on network decoding.
 */
export function preloadUpcomingTravelScenes(
  route: TravelRouteDefinition,
  currentSceneIndex: number,
  lookAheadCount = 2,
): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  const maxIdx = Math.min(route.scenes.length - 1, currentSceneIndex + lookAheadCount);
  for (let i = Math.max(0, currentSceneIndex); i <= maxIdx; i += 1) {
    const sc = route.scenes[i];
    if (sc) {
      getTravelSceneImage(sc.sceneId);
    }
  }
}
