import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  surface?: 'parchment' | 'paper' | 'teacher';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  header?: ReactNode;
  footer?: ReactNode;
}

const SURFACE_CLASSES = {
  parchment:
    'bg-gradient-to-b from-[#fdf9ee] to-[#f6eed9] border border-[#dcccb0] shadow-[0_6px_20px_rgba(120,92,46,0.08)]',
  paper:
    'bg-[#fffdf8] border border-[#dfd4bc] shadow-[0_4px_16px_rgba(31,41,36,0.06)]',
  teacher:
    'bg-white border border-[#d6dde3] shadow-[0_2px_10px_rgba(31,41,36,0.05)]',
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
        'rounded-2xl overflow-hidden transition-shadow duration-200',
        SURFACE_CLASSES[surface],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {header ? (
        <div className="px-6 py-4 border-b border-black/8 bg-black/[0.015]">{header}</div>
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
