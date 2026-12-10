import type { Vec2, WorldSceneDefinition, WorldSceneId } from './types';

export type CameraViewMode = 'EXPLORE' | 'OVERVIEW';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetZoom: number;
  mode: CameraViewMode;
}

export interface SceneCameraPreset {
  sceneId: WorldSceneId;
  /** Human-scale exploration zoom where rooms/courtyards feel life-sized instead of miniature */
  exploreZoom: number;
  /** Full-scene overview zoom so students can inspect the entire hall/campus at once */
  overviewZoom: number;
  minZoom: number;
  maxZoom: number;
  /** Calibrated walking speed (world px/sec) matched to scene architectural scale */
  walkSpeed: number;
  /** Calibrated jogging speed (world px/sec) matched to scene architectural scale */
  jogSpeed: number;
  /** Calibrated feet collision radius (world px) */
  collisionRadius: number;
  /** Spring follow damping rate */
  followStiffness: number;
}

/**
 * Per-scene WorldScale & Camera calibration (Master Prompt V13.0 Phase A §1–§3).
 * Prevents interior halls and campus yards from shrinking into miniature dollhouse frames:
 * - Default EXPLORE mode zooms into human architectural scale and follows the student smoothly.
 * - OVERVIEW mode zooms out to 1.0x for full-space orientation on demand.
 */
export const SCENE_CAMERA_PRESETS: Record<WorldSceneId, SceneCameraPreset> = {
  fpt_library: {
    sceneId: 'fpt_library',
    exploreZoom: 1.36,
    overviewZoom: 1.0,
    minZoom: 0.92,
    maxZoom: 1.85,
    walkSpeed: 205,
    jogSpeed: 285,
    collisionRadius: 11,
    followStiffness: 7.5,
  },
  fpt_lobby: {
    sceneId: 'fpt_lobby',
    exploreZoom: 1.32,
    overviewZoom: 1.0,
    minZoom: 0.92,
    maxZoom: 1.85,
    walkSpeed: 220,
    jogSpeed: 310,
    collisionRadius: 12,
    followStiffness: 7.5,
  },
  fpt_campus: {
    sceneId: 'fpt_campus',
    exploreZoom: 1.28,
    overviewZoom: 1.0,
    minZoom: 0.9,
    maxZoom: 1.8,
    walkSpeed: 235,
    jogSpeed: 330,
    collisionRadius: 12,
    followStiffness: 7.5,
  },
  dai_noi_forecourt: {
    sceneId: 'dai_noi_forecourt',
    exploreZoom: 1.28,
    overviewZoom: 1.0,
    minZoom: 0.9,
    maxZoom: 1.8,
    walkSpeed: 230,
    jogSpeed: 320,
    collisionRadius: 12,
    followStiffness: 7.5,
  },
};

export function getSceneCameraPreset(sceneId: WorldSceneId): SceneCameraPreset {
  return SCENE_CAMERA_PRESETS[sceneId] ?? SCENE_CAMERA_PRESETS.fpt_library;
}

/**
 * Shared CameraController for playable 2D RPG scenes.
 * Handles smooth spring-damped target tracking, scene-boundary clamping,
 * human-scale Explore vs. Overview zoom presets, and zoom-safe coordinate stability.
 */
export class CameraController {
  public readonly state: CameraState;
  private activePreset: SceneCameraPreset;

  constructor(initialPos: Vec2, initialSceneId: WorldSceneId = 'fpt_library') {
    this.activePreset = getSceneCameraPreset(initialSceneId);
    this.state = {
      x: initialPos.x,
      y: initialPos.y,
      zoom: this.activePreset.exploreZoom,
      targetZoom: this.activePreset.exploreZoom,
      mode: 'EXPLORE',
    };
  }

  public getPreset(): SceneCameraPreset {
    return this.activePreset;
  }

  /**
   * Configures camera bounds & zoom immediately when entering a new playable scene.
   */
  public configureForScene(
    scene: WorldSceneDefinition,
    focusPos: Vec2,
    mode: CameraViewMode = 'EXPLORE',
  ): CameraState {
    this.activePreset = getSceneCameraPreset(scene.id);
    const zoom =
      mode === 'OVERVIEW' ? this.activePreset.overviewZoom : this.activePreset.exploreZoom;
    this.state.mode = mode;
    this.state.zoom = zoom;
    this.state.targetZoom = zoom;
    const clamped = this.clampFocusToScene(focusPos, scene, zoom);
    this.state.x = clamped.x;
    this.state.y = clamped.y;
    return this.state;
  }

  public snapToTarget(focusPos: Vec2, scene?: WorldSceneDefinition): void {
    if (scene) {
      const clamped = this.clampFocusToScene(focusPos, scene, this.state.zoom);
      this.state.x = clamped.x;
      this.state.y = clamped.y;
      return;
    }
    this.state.x = focusPos.x;
    this.state.y = focusPos.y;
  }

  public setZoom(zoom: number): number {
    const clampedZoom = Number(
      Math.max(this.activePreset.minZoom, Math.min(this.activePreset.maxZoom, zoom)).toFixed(2),
    );
    this.state.targetZoom = clampedZoom;
    this.state.mode = clampedZoom <= this.activePreset.overviewZoom + 0.04 ? 'OVERVIEW' : 'EXPLORE';
    return clampedZoom;
  }

  public setMode(mode: CameraViewMode): number {
    this.state.mode = mode;
    const nextZoom =
      mode === 'OVERVIEW' ? this.activePreset.overviewZoom : this.activePreset.exploreZoom;
    this.state.targetZoom = nextZoom;
    return nextZoom;
  }

  public toggleOverview(): { mode: CameraViewMode; targetZoom: number } {
    const nextMode: CameraViewMode = this.state.mode === 'OVERVIEW' ? 'EXPLORE' : 'OVERVIEW';
    const targetZoom = this.setMode(nextMode);
    return { mode: nextMode, targetZoom };
  }

  public clampFocusToScene(
    focusPos: Vec2,
    scene: WorldSceneDefinition,
    zoom: number,
    viewportWidth?: number,
    viewportHeight?: number,
  ): Vec2 {
    const safeZoom = Math.max(0.5, zoom);
    const vw = viewportWidth ?? scene.worldWidth;
    const vh = viewportHeight ?? scene.worldHeight;
    const halfVisibleW = vw / (2 * safeZoom);
    const halfVisibleH = vh / (2 * safeZoom);

    const minCamX = Math.min(scene.worldWidth * 0.5, halfVisibleW);
    const maxCamX = Math.max(scene.worldWidth * 0.5, scene.worldWidth - halfVisibleW);
    const minCamY = Math.min(scene.worldHeight * 0.5, halfVisibleH);
    const maxCamY = Math.max(scene.worldHeight * 0.5, scene.worldHeight - halfVisibleH);

    return {
      x: Math.max(minCamX, Math.min(maxCamX, focusPos.x)),
      y: Math.max(minCamY, Math.min(maxCamY, focusPos.y)),
    };
  }

  public update(
    dt: number,
    focusPos: Vec2,
    scene: WorldSceneDefinition,
    viewportWidth?: number,
    viewportHeight?: number,
  ): CameraState {
    const smooth = 1 - Math.exp(-this.activePreset.followStiffness * dt);
    this.state.zoom += (this.state.targetZoom - this.state.zoom) * smooth;

    const clamped = this.clampFocusToScene(
      focusPos,
      scene,
      this.state.zoom,
      viewportWidth,
      viewportHeight,
    );
    this.state.x += (clamped.x - this.state.x) * smooth;
    this.state.y += (clamped.y - this.state.y) * smooth;
    return this.state;
  }
}
