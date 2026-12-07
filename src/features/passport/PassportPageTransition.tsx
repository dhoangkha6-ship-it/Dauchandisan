import type { ReactNode } from 'react';

export interface PassportPageTransitionProps {
  pageKey: string | number;
  reducedMotion?: boolean;
  children: ReactNode;
  className?: string;
}

/**
 * Lightweight, non-distorting page transition wrapper for Heritage Passport spreads.
 * Uses GPU-only opacity/translate animation and immediately disables motion under Reduced Motion.
 */
export function PassportPageTransition({
  pageKey,
  reducedMotion = false,
  children,
  className = '',
}: PassportPageTransitionProps) {
  return (
    <div
      key={pageKey}
      className={`${reducedMotion ? '' : 'passport-page-enter'} ${className}`}
    >
      {children}
    </div>
  );
}
