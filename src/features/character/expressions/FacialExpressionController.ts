import { useEffect, useState } from 'react';

export type BlinkPhase = 'OPEN' | 'HALF' | 'CLOSED';
export type FacialExpressionMode = 'NEUTRAL' | 'HAPPY' | 'TALK' | 'THINK';

export const BLINK_TIMING_BOUNDS = {
  minIntervalMs: 3000,
  maxIntervalMs: 6800,
  halfPhaseMs: 48,
  closedPhaseMs: 92,
} as const;

/**
 * Computes a natural randomized blink interval between 3.0s and 6.8s so characters
 * never blink like robotic metronomes.
 */
export function sampleNextBlinkDelayMs(rng: () => number = Math.random): number {
  const clamped = Math.max(0, Math.min(1, rng()));
  return Math.round(
    BLINK_TIMING_BOUNDS.minIntervalMs +
      clamped * (BLINK_TIMING_BOUNDS.maxIntervalMs - BLINK_TIMING_BOUNDS.minIntervalMs),
  );
}

/**
 * Total single-blink duration (open -> half -> closed -> half -> open) is ~188ms,
 * squarely within the 120–250ms natural human blink envelope.
 */
export function getBlinkCycleDurationMs(): number {
  return BLINK_TIMING_BOUNDS.halfPhaseMs * 2 + BLINK_TIMING_BOUNDS.closedPhaseMs;
}

/**
 * React hook powering the independent Facial Expression Blink layer.
 * Runs orthogonally to body animations (IDLE, WALK, WAVE, TALK) and respects reducedMotion.
 */
export function useFacialBlink(enabled: boolean, reducedMotion: boolean): BlinkPhase {
  const [phase, setPhase] = useState<BlinkPhase>('OPEN');

  useEffect(() => {
    if (!enabled || reducedMotion) {
      setPhase('OPEN');
      return;
    }

    let cancelled = false;
    const timers: number[] = [];

    const scheduleNext = (initialDelayMs?: number) => {
      if (cancelled) return;
      const delay = initialDelayMs ?? sampleNextBlinkDelayMs();
      const tStart = window.setTimeout(() => {
        if (cancelled) return;
        setPhase('HALF');
        const tClose = window.setTimeout(() => {
          if (cancelled) return;
          setPhase('CLOSED');
          const tReopen = window.setTimeout(() => {
            if (cancelled) return;
            setPhase('HALF');
            const tFinish = window.setTimeout(() => {
              if (cancelled) return;
              setPhase('OPEN');
              scheduleNext();
            }, BLINK_TIMING_BOUNDS.halfPhaseMs);
            timers.push(tFinish);
          }, BLINK_TIMING_BOUNDS.closedPhaseMs);
          timers.push(tReopen);
        }, BLINK_TIMING_BOUNDS.halfPhaseMs);
        timers.push(tClose);
      }, delay);
      timers.push(tStart);
    };

    // First blink slightly sooner (1.8–3.2s) so players immediately perceive life
    scheduleNext(Math.round(1800 + Math.random() * 1400));

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [enabled, reducedMotion]);

  return phase;
}

export function resolveFacialExpression(
  animationState: string,
  faceId?: string,
  isTalking?: boolean,
): FacialExpressionMode {
  if (isTalking || animationState === 'TALK') return 'TALK';
  if (animationState === 'CELEBRATE' || animationState === 'WAVE') return 'HAPPY';
  if (animationState === 'THINK' || faceId === 'face_curious') return 'THINK';
  return 'NEUTRAL';
}
