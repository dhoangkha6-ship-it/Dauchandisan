import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinnedScene } from 'three/addons/utils/SkeletonUtils.js';
import {
  MALE_CHARACTER_3D_CONFIG,
  type Character3DAnimationState,
} from '../../config/characterConfig';
import {
  CHIBI_CHARACTER_3D_REGISTRY,
  type CanonicalChibiCharacterId,
} from '../../config/chibiCharacter3dConfig';
import { inspectCharacterRig, type CharacterRigBindings } from './CharacterRig';

export type GlbAvailabilityStatus = 'AVAILABLE' | 'MISSING' | 'INVALID';

export interface ChibiAssetProbeResult {
  characterId: CanonicalChibiCharacterId;
  primaryUrl: string;
  primaryStatus: GlbAvailabilityStatus;
  resolvedModelUrl: string | null;
  anyModelAvailable: boolean;
}

export interface CanonicalAssetProbeResult {
  riggedGlb: GlbAvailabilityStatus;
  staticGlb: GlbAvailabilityStatus;
  walkGlb: GlbAvailabilityStatus;
  runGlb: GlbAvailabilityStatus;
  anyModelAvailable: boolean;
  primaryModelUrl: string | null;
}

export interface LoadedCharacterAsset {
  sourceLabel: string;
  sourceUrl: string | null;
  root: THREE.Group;
  modelScene: THREE.Object3D;
  clips: THREE.AnimationClip[];
  rig: CharacterRigBindings;
  scaleApplied: number;
  isRigged: boolean;
}

/** Binary glTF 2.0 magic header: ASCII "glTF" (0x46546C67 little-endian) */
const GLB_MAGIC_BYTES = [0x67, 0x6c, 0x54, 0x46] as const;

/**
 * Strictly validates that an ArrayBuffer begins with a real glTF 2.0 binary header ("glTF")
 * or valid JSON glTF structure, rejecting Vite SPA HTML fallback pages!
 */
export function isValidGlbOrGltfBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const bytes = new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 32));
  const isGlb =
    bytes[0] === GLB_MAGIC_BYTES[0] &&
    bytes[1] === GLB_MAGIC_BYTES[1] &&
    bytes[2] === GLB_MAGIC_BYTES[2] &&
    bytes[3] === GLB_MAGIC_BYTES[3];
  if (isGlb) return true;

  // Check JSON .gltf header ("{" followed eventually by "asset")
  const headText = new TextDecoder('utf-8', { fatal: false }).decode(bytes).trimStart();
  return headText.startsWith('{');
}

function normalizeCharacterMaterials(scene: THREE.Object3D, maxAnisotropy = 4): void {
  scene.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      if (mat instanceof THREE.MeshStandardMaterial) {
        if (mat.map) {
          mat.map.colorSpace = THREE.SRGBColorSpace;
          mat.map.anisotropy = maxAnisotropy;
        }
        // Prevent plastic sheen on cloth/skin if generator exported overly glossy defaults
        if (mat.roughness < 0.35 && mat.metalness < 0.2) {
          mat.roughness = Math.max(mat.roughness, 0.52);
        }
        mat.envMapIntensity = 0.85;
        mat.needsUpdate = true;
      }
    }
  });
}

function groundAndScaleCharacter(
  modelScene: THREE.Object3D,
  targetHeightMeters: number,
): { root: THREE.Group; scaleApplied: number } {
  const root = new THREE.Group();
  root.name = 'CharacterNormalizedRoot';
  modelScene.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(modelScene);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  if (size.y <= 0.0001 || !Number.isFinite(size.y)) {
    throw new Error('Mô hình 3D không có kích thước hình học hợp lệ (height <= 0).');
  }

  const scale = targetHeightMeters / size.y;
  modelScene.scale.multiplyScalar(scale);
  modelScene.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  root.add(modelScene);
  root.updateMatrixWorld(true);

  return { root, scaleApplied: scale };
}

/**
 * Singleton GLTF/GLB Character Loader with in-memory caching, strict GLB magic validation,
 * SkeletonUtils.clone() instancing, and optional local File/ArrayBuffer preview support.
 */
class CharacterLoaderService {
  private readonly loader: GLTFLoader;
  private readonly gltfCache = new Map<string, Promise<GLTF>>();
  private probePromise: Promise<CanonicalAssetProbeResult> | null = null;
  private readonly chibiProbeCache = new Map<CanonicalChibiCharacterId, Promise<ChibiAssetProbeResult>>();

  constructor() {
    THREE.Cache.enabled = true;
    this.loader = new GLTFLoader();
  }

  async probeUrl(url: string): Promise<GlbAvailabilityStatus> {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Range: 'bytes=0-31' },
        cache: 'no-cache',
      });
      if (!response.ok) return 'MISSING';
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) return 'MISSING';
      const buf = await response.arrayBuffer();
      return isValidGlbOrGltfBuffer(buf) ? 'AVAILABLE' : 'INVALID';
    } catch {
      return 'MISSING';
    }
  }

  async probeCanonicalMaleAssets(forceRefresh = false): Promise<CanonicalAssetProbeResult> {
    if (!forceRefresh && this.probePromise) {
      return this.probePromise;
    }

    const { riggedGlbUrl, staticGlbUrl, walkGlbUrl, runGlbUrl } = MALE_CHARACTER_3D_CONFIG.assets;
    this.probePromise = Promise.all([
      this.probeUrl(riggedGlbUrl),
      this.probeUrl(staticGlbUrl),
      this.probeUrl(walkGlbUrl),
      this.probeUrl(runGlbUrl),
    ]).then(([riggedGlb, staticGlb, walkGlb, runGlb]) => {
      const primaryModelUrl =
        riggedGlb === 'AVAILABLE'
          ? riggedGlbUrl
          : staticGlb === 'AVAILABLE'
            ? staticGlbUrl
            : null;
      return {
        riggedGlb,
        staticGlb,
        walkGlb,
        runGlb,
        anyModelAvailable: primaryModelUrl !== null,
        primaryModelUrl,
      };
    });

    return this.probePromise;
  }

  private async fetchAndParseGlbUrl(url: string): Promise<GLTF> {
    if (this.gltfCache.has(url)) {
      return this.gltfCache.get(url)!;
    }

    const promise = (async () => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Không tìm thấy tệp mô hình 3D (${response.status}): ${url}`);
      }
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) {
        throw new Error(`Tệp GLB chưa tồn tại tại ${url} (máy chủ trả về HTML).`);
      }
      const buffer = await response.arrayBuffer();
      if (!isValidGlbOrGltfBuffer(buffer)) {
        throw new Error(`Dữ liệu tại ${url} không phải định dạng GLB/GLTF 2.0 hợp lệ.`);
      }
      return this.parseArrayBuffer(buffer);
    })();

    promise.catch(() => {
      this.gltfCache.delete(url);
    });
    this.gltfCache.set(url, promise);
    return promise;
  }

  parseArrayBuffer(buffer: ArrayBuffer): Promise<GLTF> {
    if (!isValidGlbOrGltfBuffer(buffer)) {
      return Promise.reject(
        new Error('Tệp không có header GLB/GLTF 2.0 hợp lệ. Vui lòng chọn đúng tệp .glb hoặc .gltf.'),
      );
    }
    return new Promise((resolve, reject) => {
      this.loader.parse(buffer, '', resolve, (err) => {
        reject(err instanceof Error ? err : new Error(String(err)));
      });
    });
  }

  async probeChibiCharacterAssets(
    characterId: CanonicalChibiCharacterId,
    forceRefresh = false,
  ): Promise<ChibiAssetProbeResult> {
    if (!forceRefresh && this.chibiProbeCache.has(characterId)) {
      return this.chibiProbeCache.get(characterId)!;
    }

    const spec = CHIBI_CHARACTER_3D_REGISTRY[characterId];
    const promise = (async (): Promise<ChibiAssetProbeResult> => {
      const primaryStatus = await this.probeUrl(spec.primaryGlbUrl);
      if (primaryStatus === 'AVAILABLE') {
        return {
          characterId,
          primaryUrl: spec.primaryGlbUrl,
          primaryStatus,
          resolvedModelUrl: spec.primaryGlbUrl,
          anyModelAvailable: true,
        };
      }

      for (const fallbackUrl of spec.fallbackGlbUrls) {
        const status = await this.probeUrl(fallbackUrl);
        if (status === 'AVAILABLE') {
          return {
            characterId,
            primaryUrl: spec.primaryGlbUrl,
            primaryStatus,
            resolvedModelUrl: fallbackUrl,
            anyModelAvailable: true,
          };
        }
      }

      return {
        characterId,
        primaryUrl: spec.primaryGlbUrl,
        primaryStatus,
        resolvedModelUrl: null,
        anyModelAvailable: false,
      };
    })();

    this.chibiProbeCache.set(characterId, promise);
    return promise;
  }

  async loadChibiCharacterAsset(
    characterId: CanonicalChibiCharacterId,
    maxAnisotropy = 4,
  ): Promise<LoadedCharacterAsset> {
    const spec = CHIBI_CHARACTER_3D_REGISTRY[characterId];
    const probe = await this.probeChibiCharacterAssets(characterId);
    if (!probe.resolvedModelUrl) {
      throw new Error(
        `Chưa có tệp mô hình 3D GLB cho ${spec.shortLabel} tại ${spec.primaryGlbUrl}.`,
      );
    }

    const baseGltf = await this.fetchAndParseGlbUrl(probe.resolvedModelUrl);
    const clonedScene = cloneSkinnedScene(baseGltf.scene);
    normalizeCharacterMaterials(clonedScene, maxAnisotropy);
    const { root, scaleApplied } = groundAndScaleCharacter(clonedScene, spec.targetHeightMeters);
    const clips = baseGltf.animations.map((c) => c.clone());
    const rig = inspectCharacterRig(root);

    return {
      sourceLabel: probe.resolvedModelUrl.split('/').pop() || `${characterId}.glb`,
      sourceUrl: probe.resolvedModelUrl,
      root,
      modelScene: clonedScene,
      clips,
      rig,
      scaleApplied,
      isRigged: rig.report.hasSkinnedMesh && rig.report.totalBones > 0,
    };
  }

  /**
   * Loads the canonical male 3D character from public/assets/characters/male/models/
   * and attaches any available companion locomotion/animation clip GLBs.
   */
  async loadCanonicalMaleCharacter(maxAnisotropy = 4): Promise<LoadedCharacterAsset> {
    const probe = await this.probeCanonicalMaleAssets();
    if (!probe.primaryModelUrl) {
      throw new Error(
        `Chưa tìm thấy mô hình GLB tại ${MALE_CHARACTER_3D_CONFIG.assets.riggedGlbUrl} hoặc ${MALE_CHARACTER_3D_CONFIG.assets.staticGlbUrl}.`,
      );
    }

    const baseGltf = await this.fetchAndParseGlbUrl(probe.primaryModelUrl);
    const clonedScene = cloneSkinnedScene(baseGltf.scene);
    normalizeCharacterMaterials(clonedScene, maxAnisotropy);
    const { root, scaleApplied } = groundAndScaleCharacter(
      clonedScene,
      MALE_CHARACTER_3D_CONFIG.targetHeightMeters,
    );

    const clips: THREE.AnimationClip[] = baseGltf.animations.map((c) => c.clone());

    // Load companion animation GLBs if available (walk, run, etc.)
    const companionClipSources: Array<{ state: Character3DAnimationState; url: string }> = [];
    if (probe.walkGlb === 'AVAILABLE') {
      companionClipSources.push({ state: 'walk', url: MALE_CHARACTER_3D_CONFIG.assets.walkGlbUrl });
    }
    if (probe.runGlb === 'AVAILABLE') {
      companionClipSources.push({ state: 'run', url: MALE_CHARACTER_3D_CONFIG.assets.runGlbUrl });
    }

    await Promise.all(
      companionClipSources.map(async ({ state, url }) => {
        try {
          const animGltf = await this.fetchAndParseGlbUrl(url);
          for (const clip of animGltf.animations) {
            const tagged = clip.clone();
            if (!tagged.name.toLowerCase().includes(state)) {
              tagged.name = `${state}_${tagged.name || 'clip'}`;
            }
            clips.push(tagged);
          }
        } catch {
          // Non-fatal: missing optional clip is reported honestly by AnimationController
        }
      }),
    );

    const rig = inspectCharacterRig(root);

    return {
      sourceLabel: probe.primaryModelUrl.split('/').pop() || 'student-male.glb',
      sourceUrl: probe.primaryModelUrl,
      root,
      modelScene: clonedScene,
      clips,
      rig,
      scaleApplied,
      isRigged: rig.report.hasSkinnedMesh && rig.report.totalBones > 0,
    };
  }

  /**
   * Parses a user-supplied local .glb File (drag-and-drop or file input in Character Test Scene)
   * without uploading it anywhere, validating mesh/UV/rig/clips directly in WebGL.
   */
  async loadFromLocalFile(file: File, maxAnisotropy = 4): Promise<LoadedCharacterAsset> {
    const buffer = await file.arrayBuffer();
    const gltf = await this.parseArrayBuffer(buffer);
    const modelScene = gltf.scene;
    normalizeCharacterMaterials(modelScene, maxAnisotropy);
    const { root, scaleApplied } = groundAndScaleCharacter(
      modelScene,
      MALE_CHARACTER_3D_CONFIG.targetHeightMeters,
    );
    const clips = gltf.animations.map((c) => c.clone());
    const rig = inspectCharacterRig(root);

    return {
      sourceLabel: file.name,
      sourceUrl: null,
      root,
      modelScene,
      clips,
      rig,
      scaleApplied,
      isRigged: rig.report.hasSkinnedMesh && rig.report.totalBones > 0,
    };
  }

  /**
   * Loads extra animation clips from a local .glb file (e.g., student-male-walk.glb)
   * to test blending onto an already-loaded rigged character.
   */
  async loadAnimationClipsFromFile(
    file: File,
    tagPrefix?: Character3DAnimationState,
  ): Promise<THREE.AnimationClip[]> {
    const buffer = await file.arrayBuffer();
    const gltf = await this.parseArrayBuffer(buffer);
    return gltf.animations.map((clip) => {
      const cloned = clip.clone();
      if (tagPrefix && !cloned.name.toLowerCase().includes(tagPrefix)) {
        cloned.name = `${tagPrefix}_${cloned.name || 'clip'}`;
      }
      return cloned;
    });
  }

  clearCache(): void {
    this.gltfCache.clear();
    this.probePromise = null;
    this.chibiProbeCache.clear();
  }
}

export const characterLoader = new CharacterLoaderService();
