import type { ReactNode } from 'react';

export function TableScroll({
  label = 'Table',
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={label}>
      {children}
    </div>
  );
}
