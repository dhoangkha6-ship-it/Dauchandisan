import { useEffect, type RefObject } from 'react';
import { WELCOME_CONFIG } from '../config/welcome.config';

export interface ParallaxControllerOptions {
  containerRef: RefObject<HTMLElement | null>;
  disabled: boolean;
}

/**
 * Pure parallax offset math (decoupled for fast unit testing).
 * Normalizes pointer position inside container to [-1, 1] and maps to pixel shift.
 */
export function computeParallaxShift(
  pointerX: number,
  pointerY: number,
  width: number,
  height: number,
  maxShiftPx: number,
): { x: number; y: number } {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const nx = Math.max(-1, Math.min(1, (pointerX / safeW) * 2 - 1));
  const ny = Math.max(-1, Math.min(1, (pointerY / safeH) * 2 - 1));
  const x = Math.round(-nx * maxShiftPx * 100) / 100;
  const y = Math.round(-ny * (maxShiftPx * 0.55) * 100) / 100;
  return {
    x: x === 0 ? 0 : x,
    y: y === 0 ? 0 : y,
  };
}

/**
 * Smooth RAF-damped 2.5D depth parallax controller.
 * Mutates CSS custom properties (--px, --py) directly on the root DOM node (0 React re-renders at 60Hz).
 * Automatically turns off on coarse touch pointers, reduced motion, or hidden tabs.
 */
export function useParallaxController({ containerRef, disabled }: ParallaxControllerOptions): void {
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (disabled) {
      el.style.setProperty('--px', '0px');
      el.style.setProperty('--py', '0px');
      return;
    }

    const isCoarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;

    if (isCoarsePointer) {
      el.style.setProperty('--px', '0px');
      el.style.setProperty('--py', '0px');
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId: number | null = null;
    const maxShift = WELCOME_CONFIG.motion.maxParallaxShiftPx;

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      el.style.setProperty('--px', `${currentX.toFixed(2)}px`);
      el.style.setProperty('--py', `${currentY.toFixed(2)}px`);

      if (Math.abs(targetX - currentX) > 0.08 || Math.abs(targetY - currentY) > 0.08) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const shift = computeParallaxShift(
        event.clientX - rect.left,
        event.clientY - rect.top,
        rect.width,
        rect.height,
        maxShift,
      );
      targetX = shift.x;
      targetY = shift.y;
      schedule();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      el.style.setProperty('--px', '0px');
      el.style.setProperty('--py', '0px');
    };
  }, [containerRef, disabled]);
}
