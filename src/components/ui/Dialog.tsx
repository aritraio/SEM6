import { X } from 'lucide-react';
import { useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useDialog } from '@/hooks/useDialog';
import { cn } from '@/lib/cn';
import { IconButton } from './IconButton';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  initialFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
  showCloseButton?: boolean;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  initialFocusRef,
  className,
  showCloseButton = true,
}: DialogProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  useDialog({ open, onClose, containerRef, initialFocusRef });

  if (!open) return null;

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[60] flex items-center justify-center p-4"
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
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          'relative z-10 max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-[20px] border border-line bg-surface p-5 text-fg shadow-[var(--elevation-3)] outline-none sm:p-6',
          className,
        )}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-bold leading-snug text-fg">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-sm leading-relaxed text-muted">
                {description}
              </p>
            )}
          </div>
          {showCloseButton && (
            <IconButton label="Close dialog" onClick={onClose} className="-mt-1 -mr-2">
              <X className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          )}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
