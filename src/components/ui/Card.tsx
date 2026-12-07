import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  surface?: 'parchment' | 'paper' | 'teacher';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  header?: ReactNode;
  footer?: ReactNode;
}

const SURFACE_CLASSES = {
  parchment: 'bg-parchment-light border border-[#dcd2bc] shadow-xs',
  paper: 'bg-[#fffdf8] border border-[#dcd2bc] shadow-xs',
  teacher: 'bg-white border border-[#d6dde3] shadow-xs',
};

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export function Card({
  surface = 'paper',
  padding = 'md',
  header,
  footer,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'rounded-xl overflow-hidden',
        SURFACE_CLASSES[surface],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {header ? (
        <div className="px-6 py-4 border-b border-black/8">{header}</div>
      ) : null}
      <div className={PADDING_CLASSES[padding]}>{children}</div>
      {footer ? (
        <div className="px-6 py-3.5 border-t border-black/8 bg-black/[0.02]">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
