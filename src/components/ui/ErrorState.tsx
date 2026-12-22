import { TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ErrorStateProps {
  title: string;
  description: string;
  actions?: ReactNode;
  className?: string;
}

export function ErrorState({ title, description, actions, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center rounded-2xl border border-[color-mix(in_srgb,var(--hue-rose)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-rose)_8%,var(--surface))] px-5 py-7 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--hue-rose)_15%,var(--surface))] text-danger">
        <TriangleAlert className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-fg">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-fg/90">{description}</p>
      {actions && <div className="mt-5 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}
