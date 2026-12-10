import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface OverlayRootProps {
  children: ReactNode;
  layer?: 'dialogue' | 'mission' | 'modal';
  testId?: string;
  label?: string;
}

const Z_BY_LAYER: Record<NonNullable<OverlayRootProps['layer']>, string> = {
  dialogue: 'z-[85]',
  modal: 'z-[92]',
  mission: 'z-[100]',
};

/**
 * V13.4 — Isolated OverlayRoot Portal Layer.
 *
 * Mounts DialogueModal, MissionStage, PassportModal, and InventoryModal directly onto
 * `document.body` inside an independent stacking context completely separated from `GameWorld`.
 * Guarantees world sprites, NPCs, or world canvas elements can NEVER bleed over overlays.
 */
export function OverlayRoot({
  children,
  layer = 'dialogue',
  testId = 'overlay-root',
  label,
}: OverlayRootProps) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-testid={testId}
      data-layer="overlay-root"
      data-overlay-kind={layer}
      aria-label={label}
      className={`pointer-events-none fixed inset-0 isolate ${Z_BY_LAYER[layer]}`}
    >
      {children}
    </div>,
    document.body,
  );
}
