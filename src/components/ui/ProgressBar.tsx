export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showPercentage?: boolean;
  tone?: 'green' | 'gold' | 'blue';
  className?: string;
}

const BAR_COLORS = {
  green: 'bg-heritage-green',
  gold: 'bg-heritage-gold',
  blue: 'bg-deep-blue',
};

export function ProgressBar({
  value,
  max = 100,
  label,
  showPercentage = false,
  tone = 'green',
  className = '',
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div className={['w-full', className].filter(Boolean).join(' ')}>
      {label || showPercentage ? (
        <div className="flex items-center justify-between text-xs text-[#44524b] mb-1.5">
          <span>{label ?? ''}</span>
          {showPercentage ? <span className="font-mono font-medium">{clamped}%</span> : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Tiến độ'}
        className="w-full h-2 rounded-full bg-[#e6dfd0] overflow-hidden"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${BAR_COLORS[tone]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
