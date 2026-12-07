import { useCallback, useEffect, useRef, useState } from 'react';
import { WELCOME_CONFIG } from '../config/welcome.config';
import type { WelcomeAnimationStage } from '../types/welcome.types';

export interface UseWelcomeAnimationOptions {
  reducedMotion: boolean;
  onExitComplete: (targetRoute: string) => void;
}

export interface UseWelcomeAnimationResult {
  stage: WelcomeAnimationStage;
  isTransitioning: boolean;
  isTabHidden: boolean;
  triggerNavigationTransition: (targetRoute: string) => void;
}

let hasVisitedWelcomeOnce = false;

export function resolveInitialStage(reducedMotion: boolean): WelcomeAnimationStage {
  return reducedMotion || hasVisitedWelcomeOnce ? 'READY' : 'ENTERING';
}

/**
 * Coordinates the 1.8s opening camera reveal (fast on revisit, instant on reduced-motion),
 * tab visibility pause, and double-click-safe scene exit without blocking immediate interaction.
 */
export function useWelcomeAnimation({
  reducedMotion,
  onExitComplete,
}: UseWelcomeAnimationOptions): UseWelcomeAnimationResult {
  const [stage, setStage] = useState<WelcomeAnimationStage>(() =>
    resolveInitialStage(reducedMotion),
  );
  const [isTabHidden, setIsTabHidden] = useState<boolean>(
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const transitionLockedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    clearAllTimers();
    if (reducedMotion || hasVisitedWelcomeOnce) {
      hasVisitedWelcomeOnce = true;
      setStage((prev) => (prev === 'TRANSITIONING' ? prev : 'READY'));
      return;
    }

    const timer = window.setTimeout(() => {
      hasVisitedWelcomeOnce = true;
      setStage((prev) => (prev === 'ENTERING' ? 'READY' : prev));
    }, 120);
    timersRef.current.push(timer);

    return clearAllTimers;
  }, [reducedMotion, clearAllTimers]);

  const triggerNavigationTransition = useCallback(
    (targetRoute: string) => {
      if (transitionLockedRef.current) return;
      transitionLockedRef.current = true;
      setStage('TRANSITIONING');

      const delay = reducedMotion
        ? WELCOME_CONFIG.motion.reducedExitTransitionMs
        : WELCOME_CONFIG.motion.exitTransitionMs;

      const timer = window.setTimeout(() => {
        onExitComplete(targetRoute);
      }, delay);
      timersRef.current.push(timer);
    },
    [reducedMotion, onExitComplete],
  );

  return {
    stage,
    isTransitioning: stage === 'TRANSITIONING',
    isTabHidden,
    triggerNavigationTransition,
  };
}
