import { CharacterGender } from '../../../domain/types/enums';
import type { CharacterAnimationState, CharacterConfigModel } from '../types/character.types';
import {
  resolveCompatibleAccessories,
  type CharacterRoleArchetype,
} from '../utils/characterKinematics';
import {
  StylizedCharacter25D,
  type CharacterFramingMode,
} from './StylizedCharacter25D';

export interface CharacterRendererProps {
  config: Pick<
    CharacterConfigModel,
    'gender' | 'skinToneId' | 'hairColorId' | 'faceId' | 'accessoryIds' | 'displayName'
  > & {
    hairStyleId?: string;
    outfitId?: string;
  };
  /** Optional role override for Teacher or Librarian archetypes */
  rigOverride?: 'boy' | 'girl' | 'teacher' | 'librarian';
  animationState?: CharacterAnimationState;
  facing?: 'left' | 'right';
  enableBlink?: boolean;
  forceBlink?: boolean;
  isTalking?: boolean;
  showShadow?: boolean;
  showAura?: boolean;
  reducedMotion?: boolean;
  interactiveRotate?: boolean;
  showPedestal?: boolean;
  yaw?: number;
  onYawChange?: (yaw: number) => void;
  framing?: CharacterFramingMode;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'fill';
  className?: string;
}

/**
 * Unified Visual Upgrade V2.0 Character Renderer.
 * Uses the calibrated 5.6–6.3 head StylizedCharacter25D articulated rig everywhere:
 * Character Studio, Role Selection Portals, Passport, and Admin tables.
 */
export function CharacterRenderer({
  config,
  rigOverride,
  animationState = 'IDLE',
  facing = 'right',
  enableBlink = true,
  forceBlink = false,
  isTalking = false,
  showShadow = true,
  reducedMotion = false,
  interactiveRotate = false,
  showPedestal = false,
  yaw,
  onYawChange,
  framing = 'full',
  size = 'lg',
  className = '',
}: CharacterRendererProps) {
  const roleArchetype: CharacterRoleArchetype =
    rigOverride === 'teacher'
      ? 'TEACHER'
      : rigOverride === 'librarian'
        ? 'LIBRARIAN'
        : 'STUDENT';

  const resolvedGender: 'MALE' | 'FEMALE' =
    rigOverride === 'girl' || rigOverride === 'teacher' || rigOverride === 'librarian'
      ? 'FEMALE'
      : rigOverride === 'boy'
        ? 'MALE'
        : config.gender === CharacterGender.FEMALE
          ? 'FEMALE'
          : 'MALE';

  const outfitId = config.outfitId ?? 'uniform_default';
  const { active: activeAccessories } = resolveCompatibleAccessories(
    config.accessoryIds ?? [],
    outfitId,
  );

  const sizeClass =
    size === 'fill'
      ? 'w-full h-full'
      : size === 'xs'
        ? 'w-12 h-14'
        : size === 'sm'
          ? 'w-20 h-24'
          : size === 'md'
            ? 'w-44 h-60'
            : 'w-[280px] h-[360px] sm:w-[340px] sm:h-[420px] lg:w-[380px] lg:h-[460px]';

  const effectiveFraming: CharacterFramingMode = size === 'xs' || size === 'sm' ? 'bust' : framing;

  return (
    <div
      data-testid="character-renderer"
      data-render-tech="2.5D_ARTICULATED_SVG_RIG"
      data-rig={roleArchetype.toLowerCase()}
      data-gender={resolvedGender}
      data-animation={animationState}
      data-outfit={outfitId}
      data-accessories={activeAccessories.join(',')}
      className={`relative select-none ${sizeClass} ${className}`}
    >
      <StylizedCharacter25D
        gender={resolvedGender}
        roleArchetype={roleArchetype}
        skinToneId={config.skinToneId}
        hairColorId={config.hairColorId}
        faceId={config.faceId}
        outfitId={outfitId}
        accessoryIds={config.accessoryIds}
        animationState={animationState}
        facing={facing}
        yaw={yaw}
        onYawChange={onYawChange}
        interactiveRotate={interactiveRotate}
        showPedestal={showPedestal}
        showShadow={showShadow && effectiveFraming === 'full'}
        enableBlink={enableBlink}
        forceBlink={forceBlink}
        isTalking={isTalking}
        reducedMotion={reducedMotion}
        framing={effectiveFraming}
      />
    </div>
  );
}
