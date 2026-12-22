import { AlertCircle, CheckCircle2, CircleDot, XCircle } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';
import type { GradeResult } from '@/types';

const MarkdownRenderer = lazy(() =>
  import('@/components/study/MarkdownRenderer').then((m) => ({ default: m.MarkdownRenderer })),
);

function AiProse({ text }: { text: string }) {
  return (
    <Suspense fallback={<Skeleton className="h-10 w-full" />}>
      <MarkdownRenderer content={text} variant="ai" />
    </Suspense>
  );
}

const VERDICT_META = {
  correct: {
    label: 'Correct',
    icon: CheckCircle2,
    classes:
      'border-[color-mix(in_srgb,var(--hue-emerald)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-emerald)_10%,var(--surface))] text-success',
  },
  partially_correct: {
    label: 'Partially correct',
    icon: CircleDot,
    classes:
      'border-[color-mix(in_srgb,var(--hue-amber)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-amber)_10%,var(--surface))] text-warning',
  },
  incorrect: {
    label: 'Incorrect',
    icon: XCircle,
    classes:
      'border-[color-mix(in_srgb,var(--hue-rose)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-rose)_10%,var(--surface))] text-danger',
  },
} as const;

export function GradingResult({ result }: { result: GradeResult }) {
  const verdict = VERDICT_META[result.verdict];
  const VerdictIcon = verdict.icon;

  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <div className={cn('flex items-center justify-between gap-3 rounded-2xl border p-4', verdict.classes)}>
        <div className="flex items-center gap-2.5">
          <VerdictIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span className="text-base font-bold">{verdict.label}</span>
        </div>
        <span className="text-lg font-bold text-fg">
          {result.score}/{result.maxScore}
        </span>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">Feedback</p>
        <AiProse text={result.feedback} />
      </div>

      {result.whatWentWell && result.whatWentWell.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-success">
            What went well
          </p>
          <ul className="space-y-1.5 text-sm text-fg">
            {result.whatWentWell.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.missingKeywords && result.missingKeywords.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-danger">
            Missing points
          </p>
          <div className="flex flex-wrap gap-2">
            {result.missingKeywords.map((kw) => (
              <Badge key={kw} variant="danger">
                {kw}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {result.mistakes && result.mistakes.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-danger">
            Where it slipped
          </p>
          <ul className="space-y-1.5 text-sm text-fg">
            {result.mistakes.map((m) => (
              <li key={m} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.stepsReview && result.stepsReview.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface p-4 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
            Step review
          </p>
          <ul className="space-y-2">
            {result.stepsReview.map((s) => (
              <li key={s.step} className="flex items-start gap-2.5 text-sm">
                {s.status === 'ok' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-label="Correct step" />
                ) : s.status === 'partial' ? (
                  <CircleDot className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-label="Partial step" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-label="Missing step" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-fg">{s.step}</p>
                  {s.comment && <p className="text-muted">{s.comment}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.tips && result.tips.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface-2 p-4 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-accent">
            Exam tips
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-fg">
            {result.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {result.modelAnswer && (
        <details className="exercise-answer rounded-2xl border border-line bg-surface p-4">
          <summary>Model solution / answer</summary>
          <div className="exercise-answer-body">
            <AiProse text={result.modelAnswer} />
          </div>
        </details>
      )}
    </div>
  );
}
