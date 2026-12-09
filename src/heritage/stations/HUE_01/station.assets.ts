/**
 * Phase 10 §30–§31: Official Asset Manifest for Station 01 (HUE-01 / HUE_01).
 *
 * Every asset points to a verified local image file generated in cohesive
 * 2.5D hand-painted archaeological illustration style (zero people, zero text baked in).
 * Clearly distinguishes educational illustrations from archival photographs (§06).
 */
export const HUE01_ASSETS = {
  environments: {
    phuDienTowerIso: '/assets/verified/hue_phu_dien_tower_real.jpg',
  },
  artifacts: {
    primitiveArtifactsPlate: '/assets/verified/artifact_stone_tools_real.jpg',
    saHuynhJarBurial: '/assets/verified/artifact_sa_huynh_jar_real.jpg',
    saHuynhExcavationSite: '/assets/verified/artifact_sa_huynh_excavation.jpg',
    chamHeritageAlbumPlate: '/assets/heritage/hue_01/artifacts/cham_heritage_album_plate.jpg',
    phuDienTowerReal: '/assets/verified/hue_phu_dien_tower_real.jpg',
  },
  stamp: {
    nhaKhaoCoNhiSeal: '/assets/heritage/hue_01/stamp/nha_khao_co_nhi_seal.jpg',
  },
} as const;

export interface SpriteCropRect {
  /** Normalized 0..1 coordinates on the source plate */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * Exact normalized crop coordinates on `primitive_artifacts_plate.jpg` (4 horizontal artifacts).
 */
export const PRIMITIVE_ARTIFACT_CROPS: Record<'riu_da' | 'bon_da' | 'cuoc_da' | 'do_gom', SpriteCropRect> = {
  riu_da: { sx: 0.03, sy: 0.14, sw: 0.22, sh: 0.72 },
  bon_da: { sx: 0.26, sy: 0.14, sw: 0.22, sh: 0.72 },
  cuoc_da: { sx: 0.49, sy: 0.14, sw: 0.22, sh: 0.72 },
  do_gom: { sx: 0.70, sy: 0.22, sw: 0.27, sh: 0.56 },
};

/**
 * Exact normalized crop coordinates on `cham_heritage_album_plate.jpg` (2x2 framed documentary vignettes).
 */
export const CHAM_ALBUM_CROPS: Record<
  'thap_phu_dien' | 'thap_doi_lieu_coc' | 'thanh_loi' | 'be_tho_van_trach_hoa',
  SpriteCropRect
> = {
  thap_phu_dien: { sx: 0.06, sy: 0.05, sw: 0.40, sh: 0.42 },
  thap_doi_lieu_coc: { sx: 0.53, sy: 0.05, sw: 0.41, sh: 0.42 },
  thanh_loi: { sx: 0.06, sy: 0.53, sw: 0.40, sh: 0.41 },
  be_tho_van_trach_hoa: { sx: 0.53, sy: 0.53, sw: 0.41, sh: 0.41 },
};

const imageCache = new Map<string, HTMLImageElement>();

/**
 * Lazy-loads and caches an HTMLImageElement on demand (§32).
 * Never preloads other stations' assets.
 */
export function loadHue01Image(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Không thể tải tài nguyên đồ họa: ${src}`));
    img.src = src;
  });
}

export function getCachedHue01Image(src: string): HTMLImageElement | null {
  const img = imageCache.get(src);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

export const HUE01_ASSET_DISCLOSURE_LABEL =
  'Minh họa mỹ thuật giáo dục (phân biệt với ảnh chụp tư liệu thực tế)';