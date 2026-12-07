import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-b from-[#2f5d4d] to-[#214437] text-parchment-light hover:brightness-110 border border-[#1a372c] shadow-sm',
  secondary:
    'bg-gradient-to-b from-[#405c70] to-[#2f4554] text-white hover:brightness-110 border border-[#243643] shadow-sm',
  outline:
    'bg-[#fffdf8]/90 text-heritage-green border border-[#c8b896] hover:bg-parchment/80 hover:border-[#b89f70] shadow-2xs',
  ghost:
    'bg-transparent text-[#44524b] hover:bg-parchment/70 hover:text-heritage-green border border-transparent',
  danger:
    'bg-gradient-to-b from-[#ad5245] to-[#8f3f34] text-white hover:brightness-105 border border-[#7a362c] shadow-sm',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5 rounded-lg',
  md: 'px-4 py-2 text-sm gap-2 rounded-xl',
  lg: 'px-5.5 py-2.5 text-base gap-2.5 rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  fullWidth = false,
  className = '',
  disabled,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center font-semibold transition-all duration-150 cursor-pointer active:scale-[0.985]',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {leftIcon ? <span className="shrink-0" aria-hidden="true">{leftIcon}</span> : null}
      <span>{children}</span>
      {rightIcon ? <span className="shrink-0" aria-hidden="true">{rightIcon}</span> : null}
    </button>
  );
}
