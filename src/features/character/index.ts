export { CharacterCreationPage } from './pages/CharacterCreationPage';
export { CharacterRenderer } from './components/CharacterRenderer';
export { CharacterPreview } from './components/CharacterPreview';
export { CustomizationPanel } from './components/CustomizationPanel';
export {
  CHARACTER_ANIMATION_STATES,
  getAnimationCapability,
  getPhase04PlayableAnimations,
} from './components/AnimationController';
export {
  ACCESSORY_CATALOG,
  BASE_CHARACTER_CATALOG,
  FACE_EXPRESSION_CATALOG,
  HAIR_COLOR_CATALOG,
  OUTFIT_CATALOG,
  SKIN_TONE_CATALOG,
  createDefaultCharacterDraft,
  getBaseSpritePath,
  isAccessoryAllowedInPhase04,
  isOutfitAllowedInPhase04,
  validateCharacterDisplayNameClient,
} from './config/characterCatalog';
export { characterService, hydrateCharacterStoreFromServer } from './services/character.service';
export type {
  CharacterAnimationState,
  CharacterAssetOption,
  CharacterConfigModel,
  CharacterLayerSlot,
  CharacterSaveResponse,
} from './types/character.types';
