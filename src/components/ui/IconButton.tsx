import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'ghost' | 'secondary' | 'surface';
  children: ReactNode;
}

export function IconButton({
  label,
  variant = 'ghost',
  className,
  children,
  type = 'button',
  ...props
}: IconButtonProps) {
  const variantClass =
    variant === 'secondary'
      ? 'bg-surface-2 border border-line text-fg hover:border-accent/40'
      : variant === 'surface'
        ? 'bg-surface border border-line text-fg hover:border-accent/40'
        : 'bg-transparent text-fg hover:bg-surface-2/80';

  return (
    <button
      type={type}
      aria-label={label}
      title={props.title ?? label}
      className={cn(
        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-[transform,background-color,border-color] duration-100 ease-out active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45',
        variantClass,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
