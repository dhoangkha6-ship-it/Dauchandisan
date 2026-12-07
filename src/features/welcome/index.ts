export { WelcomeScene } from './components/WelcomeScene';
export { SceneLayer } from './components/SceneLayer';
export { EnvironmentRenderer } from './components/EnvironmentRenderer';
export { CharacterIllustration } from './components/CharacterIllustration';
export { AtmosphericEffects } from './components/AtmosphericEffects';
export { BrandTitle } from './components/BrandTitle';
export { NavigationBar } from './components/NavigationBar';
export { WelcomeCTA } from './components/WelcomeCTA';
export { useParallaxController, computeParallaxShift } from './components/ParallaxController';
export { AccessibilityControls } from './components/AccessibilityControls';
export { useWelcomeAudioController } from './components/WelcomeAudioController';
export {
  WELCOME_CONFIG,
  WELCOME_SCENE_LAYERS,
  WELCOME_NAV_ITEMS,
  hasApprovedAudioAssets,
  getAvailableGraphicLayerAssets,
} from './config/welcome.config';
export {
  resolveExploreDestination,
  computeContainedFrameDimensions,
} from './utils/welcomeNavigation';
export type {
  SceneLayerConfig,
  SceneLayerAnimationProfile,
  WelcomeNavItem,
  WelcomeNavItemId,
  WelcomeConfig,
  WelcomeAnimationStage,
} from './types/welcome.types';
