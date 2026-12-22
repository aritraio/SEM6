import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-accent-solid text-accent-on-solid hover:bg-[var(--accent-hover)] active:bg-[var(--accent-pressed)] border border-transparent',
  secondary: 'bg-surface-2 text-fg border border-line hover:border-accent/40 active:bg-surface',
  ghost: 'bg-transparent text-fg border border-transparent hover:bg-surface-2/70',
  danger: 'bg-[color-mix(in_srgb,var(--hue-rose)_12%,var(--surface))] text-danger border border-[color-mix(in_srgb,var(--hue-rose)_35%,transparent)] hover:bg-[color-mix(in_srgb,var(--hue-rose)_20%,var(--surface))]',
  success:
    'bg-[color-mix(in_srgb,var(--hue-emerald)_12%,var(--surface))] text-success border border-[color-mix(in_srgb,var(--hue-emerald)_35%,transparent)] hover:bg-[color-mix(in_srgb,var(--hue-emerald)_20%,var(--surface))]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 py-1.5 text-sm rounded-[10px]',
  md: 'min-h-11 px-[18px] py-2.5 text-base rounded-xl',
  lg: 'min-h-[52px] px-5 py-3 text-base rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold transition-[transform,background-color,border-color,opacity] duration-100 ease-out active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-45',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
