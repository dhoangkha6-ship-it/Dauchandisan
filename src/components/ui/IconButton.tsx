import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  label: string;
  variant?: 'default' | 'subtle' | 'danger' | 'glass';
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_STYLES = {
  default: 'bg-white/90 text-heritage-green border border-[#dcd2bc] hover:bg-parchment/80',
  subtle: 'bg-transparent text-[#44524b] border border-transparent hover:bg-parchment/60',
  danger: 'bg-vermilion/10 text-vermilion border border-vermilion/25 hover:bg-vermilion/20',
  glass:
    'bg-[#182923]/75 text-[#f3e9d2] border border-[#cfa968]/35 hover:bg-[#243d33]/90 hover:border-[#cfa968]/70 backdrop-blur-xs',
};

const SIZE_STYLES = {
  sm: 'h-8 w-8 rounded-md',
  md: 'h-9 w-9 rounded-lg',
  lg: 'h-11 w-11 rounded-lg',
};

export function IconButton({
  icon,
  label,
  variant = 'default',
  size = 'md',
  className = '',
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={[
        'inline-flex items-center justify-center transition-colors cursor-pointer',
        'disabled:opacity-45 disabled:cursor-not-allowed',
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
