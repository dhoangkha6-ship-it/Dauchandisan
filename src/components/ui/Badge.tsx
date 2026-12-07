import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'green' | 'gold' | 'vermilion' | 'blue' | 'pending';

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[#edf0ee] text-[#44524b] border-[#d3dbd6]',
  green: 'bg-[#e7f4ec] text-[#294b3d] border-[#bfd8c9]',
  gold: 'bg-[#f7f0e2] text-[#7c5c26] border-[#e2cea3]',
  vermilion: 'bg-[#faeae8] text-[#9c493d] border-[#e4beb8]',
  blue: 'bg-[#eaf1f6] text-[#374f60] border-[#c5d6e2]',
  pending: 'bg-[#f0eef7] text-[#5e548e] border-[#d4cee9]',
};

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold tracking-wide rounded-md border',
        TONE_CLASSES[tone],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  );
}
