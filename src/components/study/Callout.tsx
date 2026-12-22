import { BookMarked, Lightbulb, Sigma, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  CALLOUT_DEFAULT_TITLES,
  type CalloutType,
} from '@/lib/markdown/remarkDirectivesToComponents';
import { cn } from '@/lib/cn';

const ICONS: Record<CalloutType, typeof Sigma> = {
  formula: Sigma,
  'exam-tip': Lightbulb,
  warning: TriangleAlert,
  definition: BookMarked,
};

export interface CalloutProps {
  type: CalloutType;
  title?: string;
  children: ReactNode;
}

export function Callout({ type, title, children }: CalloutProps) {
  const Icon = ICONS[type];
  const resolvedTitle = title?.trim() || CALLOUT_DEFAULT_TITLES[type];

  return (
    <aside className={cn('callout', `callout-${type}`)} aria-label={resolvedTitle}>
      <div className="callout-title">
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{resolvedTitle}</span>
      </div>
      <div className="callout-body">{children}</div>
    </aside>
  );
}
