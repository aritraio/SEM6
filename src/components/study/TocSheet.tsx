import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/lib/cn';
import type { TocHeading } from '@/types';

export interface TocSheetProps {
  open: boolean;
  onClose: () => void;
  headings: readonly TocHeading[];
  onSelect: (id: string) => void;
}

export function TocSheet({ open, onClose, headings, onSelect }: TocSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="On this page" maxWidthClass="sm:max-w-md">
      <nav aria-label="Table of contents">
        <ul className="space-y-1">
          {headings.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelect(h.id);
                }}
                className={cn(
                  'flex min-h-11 w-full items-center rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface-2 hover:text-fg',
                  h.level === 2 ? 'text-sm font-semibold text-fg' : 'pl-6 text-sm text-muted',
                )}
              >
                <span className="line-clamp-2">{h.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </Sheet>
  );
}
