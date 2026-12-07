import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  PHASE064_GLB_ASSET_MANIFEST,
  type ExternalGlbAssetSlot,
} from './Phase064VideoLayoutSpec';

export interface LoadedGlbSlotResult {
  slotId: string;
  status: 'LOADED' | 'ASSET_REQUIRED' | 'LOAD_ERROR';
  scene: THREE.Group | null;
  animations: THREE.AnimationClip[];
  reason?: string;
}

const sharedGlbLoader = new GLTFLoader();

/**
 * Phase 06.4 §06 — External `.glb`/`.gltf` drop-in loader.
 * - Strictly honest: if a slot has `status === 'ASSET_REQUIRED'` and no override URL is provided,
 *   returns `{ status: 'ASSET_REQUIRED', scene: null }` WITHOUT triggering any 404 network fetch.
 * - Once external handcrafted `.glb` files are supplied under `/public/assets/models/`,
 *   loads and normalizes shadows automatically.
 */
export async function loadOptionalGlbSlot(
  slotId: string,
  overrideUrl?: string,
): Promise<LoadedGlbSlotResult> {
  const entry: ExternalGlbAssetSlot | undefined = PHASE064_GLB_ASSET_MANIFEST.find(
    (item) => item.slotId === slotId,
  );
  const url = overrideUrl ?? null;

  if (!url) {
    return {
      slotId,
      status: 'ASSET_REQUIRED',
      scene: null,
      animations: [],
      reason: entry
        ? `External .glb asset not present yet (${entry.expectedPublicPath}). Using ${entry.currentRuntimeFallback}.`
        : `Unknown GLB slot: ${slotId}`,
    };
  }

  try {
    const gltf = await sharedGlbLoader.loadAsync(url);
    gltf.scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return {
      slotId,
      status: 'LOADED',
      scene: gltf.scene,
      animations: gltf.animations,
    };
  } catch (err) {
    return {
      slotId,
      status: 'LOAD_ERROR',
      scene: null,
      animations: [],
      reason: err instanceof Error ? err.message : 'Failed to load external GLB model',
    };
  }
}
