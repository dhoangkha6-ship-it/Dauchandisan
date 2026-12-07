import * as THREE from 'three';
import type { Character3DAnimationState } from '../../config/characterConfig';
import {
  CharacterAnimationController,
  type AnimationControllerStatus,
} from '../../systems/character/AnimationController';
import type { LoadedCharacterAsset } from '../../systems/character/CharacterLoader';

/**
 * Manages the active 3D GLB character instance inside a Three.js Scene.
 * Enforces single-instance hygiene (never leaves duplicate characters in scene)
 * and complete GPU geometry/material/texture disposal on swap or unmount.
 */
export class CharacterModelHandle {
  private readonly scene: THREE.Scene;
  private asset: LoadedCharacterAsset | null = null;
  private animator: CharacterAnimationController | null = null;
  private skeletonHelper: THREE.SkeletonHelper | null = null;
  private showSkeleton = false;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  mount(asset: LoadedCharacterAsset): AnimationControllerStatus {
    this.unmount();

    this.asset = asset;
    this.scene.add(asset.root);

    this.animator = new CharacterAnimationController(asset.modelScene, asset.rig, asset.clips);
    if (this.animator.hasClipForState('idle')) {
      this.animator.playState('idle', 0);
    }

    if (this.showSkeleton && asset.isRigged) {
      this.attachSkeletonHelper();
    }

    return this.animator.getStatus();
  }

  addClips(clips: THREE.AnimationClip[]): AnimationControllerStatus | null {
    if (!this.animator) return null;
    this.animator.registerClips(clips);
    return this.animator.getStatus();
  }

  playState(state: Character3DAnimationState, speed = 0): boolean {
    if (!this.animator) return false;
    return this.animator.playState(state, speed);
  }

  setPointerLook(normX: number, normY: number): void {
    this.animator?.setLookTarget(normX, normY);
  }

  setShowSkeleton(visible: boolean): void {
    this.showSkeleton = visible;
    if (visible && this.asset?.isRigged) {
      this.attachSkeletonHelper();
    } else {
      this.detachSkeletonHelper();
    }
  }

  getAsset(): LoadedCharacterAsset | null {
    return this.asset;
  }

  getAnimationStatus(): AnimationControllerStatus | null {
    return this.animator?.getStatus() ?? null;
  }

  update(deltaSec: number): void {
    this.animator?.update(deltaSec);
  }

  private attachSkeletonHelper(): void {
    this.detachSkeletonHelper();
    if (!this.asset) return;
    const helper = new THREE.SkeletonHelper(this.asset.root);
    this.scene.add(helper);
    this.skeletonHelper = helper;
  }

  private detachSkeletonHelper(): void {
    if (!this.skeletonHelper) return;
    this.scene.remove(this.skeletonHelper);
    this.skeletonHelper.geometry.dispose();
    if (Array.isArray(this.skeletonHelper.material)) {
      this.skeletonHelper.material.forEach((m) => m.dispose());
    } else {
      this.skeletonHelper.material.dispose();
    }
    this.skeletonHelper = null;
  }

  unmount(): void {
    this.detachSkeletonHelper();

    if (this.animator) {
      this.animator.dispose();
      this.animator = null;
    }

    if (this.asset) {
      this.scene.remove(this.asset.root);
      this.asset.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            if (!mat) continue;
            const std = mat as THREE.MeshStandardMaterial;
            std.map?.dispose();
            std.normalMap?.dispose();
            std.roughnessMap?.dispose();
            std.metalnessMap?.dispose();
            std.aoMap?.dispose();
            std.emissiveMap?.dispose();
            mat.dispose();
          }
        }
      });
      this.asset = null;
    }
  }
}
