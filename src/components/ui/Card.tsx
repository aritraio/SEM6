import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  padding?: 'sm' | 'md' | 'none';
  children: ReactNode;
}

export function Card({
  interactive = false,
  padding = 'md',
  className,
  children,
  ...props
}: CardProps) {
  const padClass = padding === 'none' ? '' : padding === 'sm' ? 'p-3.5 sm:p-4' : 'p-4 sm:p-5';

  return (
    <div
      className={cn(
        'rounded-2xl border border-line bg-surface text-fg',
        interactive &&
          'transition-[border-color,background-color] duration-150 ease-out hover:border-accent/40 hover:bg-surface-2/40',
        padClass,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
