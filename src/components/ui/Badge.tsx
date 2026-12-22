import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: ReactNode;
}

const badgeClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-2 text-muted border border-line',
  accent:
    'bg-[color-mix(in_srgb,var(--hue-indigo)_12%,var(--surface))] text-accent border border-[color-mix(in_srgb,var(--hue-indigo)_25%,transparent)]',
  success:
    'bg-[color-mix(in_srgb,var(--hue-emerald)_12%,var(--surface))] text-success border border-[color-mix(in_srgb,var(--hue-emerald)_25%,transparent)]',
  warning:
    'bg-[color-mix(in_srgb,var(--hue-amber)_12%,var(--surface))] text-warning border border-[color-mix(in_srgb,var(--hue-amber)_25%,transparent)]',
  danger:
    'bg-[color-mix(in_srgb,var(--hue-rose)_12%,var(--surface))] text-danger border border-[color-mix(in_srgb,var(--hue-rose)_25%,transparent)]',
};

export function Badge({ variant = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap',
        badgeClasses[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
