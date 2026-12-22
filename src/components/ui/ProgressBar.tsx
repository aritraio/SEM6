import { cn } from '@/lib/cn';

export interface ProgressBarProps {
  value: number;
  max: number;
  label: string;
  tone?: 'accent' | 'emerald';
  showText?: boolean;
  text?: string;
  className?: string;
}

export function ProgressBar({
  value,
  max,
  label,
  tone = 'accent',
  showText = false,
  text,
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.max(0, Math.min(value, safeMax));
  const pct = Math.round((clamped / safeMax) * 100);

  return (
    <div className={cn('w-full', className)}>
      {showText && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium text-muted">
          <span>{text ?? `${clamped} of ${safeMax}`}</span>
          <span>{pct}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clamped}
        className="h-2 w-full overflow-hidden rounded-full bg-surface-2"
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-150 ease-out',
            tone === 'emerald' || pct === 100 ? 'bg-[var(--hue-emerald)]' : 'bg-accent-solid',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
