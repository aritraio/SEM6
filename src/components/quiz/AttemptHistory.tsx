import { Calculator, History, ListChecks, MessageSquareText, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatModulesShort, resolveAttemptModules } from '@/lib/quizConfig';
import type { QuizAttempt, QuizMode } from '@/types';

const MODE_META: Record<QuizMode, { label: string; icon: typeof ListChecks }> = {
  mcq: { label: 'MCQ', icon: ListChecks },
  math: { label: 'Math', icon: Calculator },
  viva: { label: 'Viva', icon: MessageSquareText },
};

function formatRelativeDate(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return iso;
  const diffSec = Math.round((ts - Date.now()) / 1000);
  const absSec = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat('en-IN', { numeric: 'auto' });

  if (absSec < 60) return 'Just now';
  if (absSec < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
  if (absSec < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
  if (absSec < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), 'day');
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(ts));
}

export function AttemptHistory({
  attempts,
  onClear,
}: {
  attempts: readonly QuizAttempt[];
  onClear: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const latest = attempts.slice(0, 10);

  return (
    <section aria-labelledby="history-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="history-heading"
          className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
        >
          Recent attempts
        </h2>
        {latest.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </Button>
        )}
      </div>

      {latest.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" aria-hidden="true" />}
          title="No practice attempts yet"
          description="Pick one or more modules above and try an MCQ quiz, a worked numerical, or a 5-mark viva."
        />
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {latest.map((attempt) => {
            const meta = MODE_META[attempt.mode];
            const Icon = meta.icon;
            const mods = resolveAttemptModules(attempt.moduleId);
            const title =
              mods.length === 1
                ? `${mods[0]!.subjectCode} · M${mods[0]!.number} ${mods[0]!.title}`
                : mods.length > 1
                  ? `${mods[0]!.subjectCode} · ${formatModulesShort(mods)}`
                  : attempt.moduleId;
            return (
              <div key={attempt.id} className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-accent">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-fg">{title}</p>
                  <p className="text-xs text-muted">
                    {meta.label} · {formatRelativeDate(attempt.createdAt)}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-sm font-bold text-fg">
                  {attempt.score}/{attempt.maxScore}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Clear quiz history?"
        description="This removes your saved practice attempts. Completed modules stay."
      >
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onClear();
              setConfirmOpen(false);
            }}
          >
            Clear history
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
