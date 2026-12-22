import { X } from 'lucide-react';
import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialog } from '@/hooks/useDialog';
import { cn } from '@/lib/cn';
import { IconButton } from './IconButton';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
  className?: string;
}

/** Full-screen sheet on mobile (100dvh), centered dialog on sm+. */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'sm:max-w-lg',
  className,
}: SheetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useDialog({ open, onClose, containerRef });

  if (!open) return null;

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[60] flex items-stretch justify-center sm:items-center sm:p-4"
      role="presentation"
    >
      <div
        className="fixed inset-0 bg-[var(--scrim)] backdrop-blur-[4px]"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex h-dvh w-full flex-col bg-surface text-fg outline-none sm:h-auto sm:max-h-[88dvh] sm:rounded-[20px] sm:border sm:border-line sm:shadow-[var(--elevation-3)]',
          maxWidthClass,
          className,
        )}
      >
        <div className="pt-safe sticky top-0 z-10 flex shrink-0 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 py-2 backdrop-blur sm:rounded-t-[20px] sm:px-5 sm:py-3">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="truncate text-lg font-bold text-fg">
              {title}
            </h2>
            {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-1">
            <X className="h-5 w-5" aria-hidden="true" />
          </IconButton>
        </div>
        <div className="pb-safe min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
