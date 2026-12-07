import type { CharacterAnimationState } from '../types/character.types';

export interface CharacterAnimationCapability {
  state: CharacterAnimationState;
  label: string;
  availableInPhase04: boolean;
  availableInEngine: boolean;
  description: string;
  cssClass: string;
}

/**
 * Shared Character Animation Controller Registry (Phase 06.1 Unified 3D Skeletal Rig).
 * Covers all 11 primary skeletal animation states + autonomous blinking.
 */
export const CHARACTER_ANIMATION_STATES: readonly CharacterAnimationCapability[] = [
  {
    state: 'IDLE',
    label: 'Đứng',
    availableInPhase04: true,
    availableInEngine: true,
    description: 'Nhịp thở tự nhiên, chuyển trọng tâm nhẹ và chớp mắt ngẫu nhiên.',
    cssClass: 'rig-anim-idle',
  },
  {
    state: 'WALK',
    label: 'Đi bộ',
    availableInPhase04: true,
    availableInEngine: true,
    description: 'Bước chân đồng bộ vận tốc không trượt, đánh tay đối xứng và tà áo chuyển động.',
    cssClass: 'rig-anim-walk',
  },
  {
    state: 'WAVE',
    label: 'Vẫy tay',
    availableInPhase04: true,
    availableInEngine: true,
    description: 'Nâng khớp vai, gập khuỷu tay và vẫy chào tự nhiên không tách rời.',
    cssClass: 'rig-anim-wave',
  },
  {
    state: 'HOLD_BOOK',
    label: 'Cầm sách',
    availableInPhase04: true,
    availableInEngine: true,
    description: 'Hai tay nâng cuốn sách di sản chắc chắn tại khớp cổ tay.',
    cssClass: 'rig-anim-idle',
  },
  {
    state: 'RECEIVE',
    label: 'Nhận hộ chiếu',
    availableInPhase04: true,
    availableInEngine: true,
    description: 'Đưa tay đón nhận Hộ chiếu Di sản trang trọng từ quản thủ thư viện.',
    cssClass: 'rig-anim-idle',
  },
  {
    state: 'CELEBRATE',
    label: 'Vui mừng',
    availableInPhase04: true,
    availableInEngine: true,
    description: 'Nâng hai tay hào hứng khi hoàn thành nhiệm vụ.',
    cssClass: 'rig-anim-celebrate',
  },
  {
    state: 'TALK',
    label: 'Trò chuyện',
    availableInPhase04: false,
    availableInEngine: true,
    description: 'Cử chỉ tay nhẹ và chuyển động đầu tự nhiên khi giao tiếp.',
    cssClass: 'rig-anim-talk',
  },
  {
    state: 'LISTEN',
    label: 'Lắng nghe',
    availableInPhase04: false,
    availableInEngine: true,
    description: 'Nghiêng người và gật nhẹ khi lắng nghe hướng dẫn.',
    cssClass: 'rig-anim-idle',
  },
  {
    state: 'POINT',
    label: 'Chỉ hướng',
    availableInPhase04: false,
    availableInEngine: true,
    description: 'Cử chỉ chỉ tay tự nhiên về phía sảnh chính hoặc mục tiêu.',
    cssClass: 'rig-anim-idle',
  },
  {
    state: 'TURN',
    label: 'Quay người',
    availableInPhase04: false,
    availableInEngine: true,
    description: 'Chuyển hướng mượt mà với độ nghiêng thân theo tốc độ xoay.',
    cssClass: 'rig-anim-walk',
  },
  {
    state: 'STOP',
    label: 'Dừng lại',
    availableInPhase04: false,
    availableInEngine: true,
    description: 'Giảm tốc tự nhiên khi chuyển từ đi bộ về đứng yên.',
    cssClass: 'rig-anim-idle',
  },
] as const;

export function getAnimationCapability(
  state: CharacterAnimationState,
): CharacterAnimationCapability {
  return (
    CHARACTER_ANIMATION_STATES.find((item) => item.state === state) ??
    CHARACTER_ANIMATION_STATES[0]
  );
}

export function getPhase04PlayableAnimations(): CharacterAnimationCapability[] {
  return CHARACTER_ANIMATION_STATES.filter((item) => item.availableInPhase04);
}

export function getEngineSupportedAnimations(): CharacterAnimationCapability[] {
  return CHARACTER_ANIMATION_STATES.filter((item) => item.availableInEngine);
}
