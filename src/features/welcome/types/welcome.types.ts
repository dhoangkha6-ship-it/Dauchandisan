import type { PassportStatus, UserRole } from '../../../domain/types/enums';
import type { SessionAuthStatus } from '../../../stores/sessionStore';

export type WelcomeAnimationStage = 'ENTERING' | 'READY' | 'TRANSITIONING';

export type SceneLayerAnimationProfile =
  | 'NONE'
  | 'CLOUD_DRIFT_SLOW'
  | 'CLOUD_DRIFT_MID'
  | 'WATER_SHIMMER'
  | 'BOAT_GLIDE'
  | 'CHARACTER_IDLE'
  | 'FOLIAGE_SWAY_LEFT'
  | 'FOLIAGE_SWAY_RIGHT'
  | 'SUNLIGHT_PULSE';

export type SceneLayerLoadingPriority = 'eager' | 'lazy';

export interface SceneLayerConfig {
  id: string;
  layerOrder: number;
  label: string;
  assetId: string;
  filePath: string | null;
  status: 'AVAILABLE' | 'PROCEDURAL' | 'ASSET_REQUIRED';
  position: {
    left?: string;
    right?: string;
    top?: string;
    bottom?: string;
  };
  width?: string;
  height?: string;
  anchor: string;
  zIndex: number;
  parallaxFactor: number;
  animationProfile: SceneLayerAnimationProfile;
  responsiveBehavior: 'FULL_BLEED' | 'ANCHOR_BOTTOM_LEFT' | 'ANCHOR_BOTTOM_RIGHT' | 'ANCHOR_TOP_LEFT' | 'RIVER_CHANNEL' | 'UI_LOCKED';
  visible: boolean;
  loadingPriority: SceneLayerLoadingPriority;
}

export type WelcomeNavItemId = 'home' | 'explore' | 'materials' | 'leaderboard';

export interface WelcomeNavItem {
  id: WelcomeNavItemId;
  label: string;
  targetRoute: string | null;
  kind: 'HOME' | 'EXPLORE' | 'MODAL_PENDING';
  pendingMessage?: string;
}

export interface WelcomeConfig {
  mode: 'LAYERED_2_5D_ENVIRONMENT';
  brandName: string;
  englishName: string;
  subtitleBanner: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  loginCtaLabel: string;
  referenceArtworkPath: string;
  cleanLandscapePath: string;
  defaultAuthDestination: string;
  aboutDestination: string;
  audioAssets: {
    ambientTrackPath: string | null;
    uiClickPath: string | null;
  };
  motion: {
    openingSequenceMs: number;
    exitTransitionMs: number;
    reducedExitTransitionMs: number;
    maxParallaxShiftPx: number;
  };
}

export interface ExploreContextSnapshot {
  authStatus: SessionAuthStatus;
  role: UserRole | null;
  characterInitialized: boolean;
  passportStatus: PassportStatus;
  lastVisitedRoute: string | null;
}

export interface FrameDimensions {
  width: number;
  height: number;
  scale: number;
}
