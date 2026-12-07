export interface CharacterShadowRendererProps {
  /** Perspective scale multiplier (e.g. 0.6 far courtyard .. 1.05 near foreground) */
  scale?: number;
  /** Subtle squeeze/expansion when character steps during WALK */
  isWalking?: boolean;
  className?: string;
}

/**
 * Reusable directional ground shadow anchored strictly beneath character feet.
 * Keeps characters grounded on sunlit school stone and heritage surfaces.
 */
export function CharacterShadowRenderer({
  scale = 1,
  isWalking = false,
  className = '',
}: CharacterShadowRendererProps) {
  const widthPct = Math.round(58 * Math.max(0.7, Math.min(1.2, scale)));
  return (
    <div
      aria-hidden="true"
      data-testid="character-ground-shadow"
      className={`pointer-events-none absolute left-1/2 bottom-[-2%] -translate-x-1/2 rounded-[100%] transition-transform duration-150 ${
        isWalking ? 'scale-x-105 opacity-80' : 'scale-x-100 opacity-90'
      } ${className}`}
      style={{
        width: `${widthPct}%`,
        height: '9%',
        background:
          'radial-gradient(ellipse at 54% 50%, rgba(45, 29, 12, 0.44) 0%, rgba(45, 29, 12, 0.20) 54%, rgba(45, 29, 12, 0) 78%)',
        transform: 'translate(-46%, 10%) skewX(-12deg)',
      }}
    />
  );
}
