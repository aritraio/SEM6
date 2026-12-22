import { Lightbulb } from 'lucide-react';
import { lazy, Suspense, useId, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import type { GradeResult, MathProblem } from '@/types';
import { GradingResult } from './GradingResult';

const MarkdownRenderer = lazy(() =>
  import('@/components/study/MarkdownRenderer').then((m) => ({ default: m.MarkdownRenderer })),
);

export interface MathCardProps {
  problem: MathProblem;
  grading: boolean;
  result: GradeResult | null;
  online: boolean;
  timedOut?: boolean;
  onSubmit: (finalAnswer: string, working: string) => void;
  onFinish: () => void;
}

export function MathCard({
  problem,
  grading,
  result,
  online,
  timedOut = false,
  onSubmit,
  onFinish,
}: MathCardProps) {
  const [showHint, setShowHint] = useState(false);
  const [working, setWorking] = useState('');
  const [finalAnswer, setFinalAnswer] = useState('');
  const workingId = useId();
  const answerId = useId();

  const canSubmit = finalAnswer.trim().length > 0 && !grading;

  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
            Numerical problem
          </span>
          <Badge variant="warning">{problem.marks} marks</Badge>
        </div>

        <Suspense fallback={<Skeleton className="h-16 w-full" />}>
          <MarkdownRenderer content={problem.problem} variant="ai" />
        </Suspense>

        {problem.hint && (
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={showHint}
              onClick={() => setShowHint((prev) => !prev)}
            >
              <Lightbulb className="h-4 w-4 text-warning" aria-hidden="true" />
              {showHint ? 'Hide hint' : 'Show hint'}
            </Button>
            {showHint && (
              <div className="rounded-xl border border-[color-mix(in_srgb,var(--hue-amber)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-amber)_10%,var(--surface))] px-3.5 py-2.5 text-sm text-fg">
                <Suspense fallback={<span>{problem.hint}</span>}>
                  <MarkdownRenderer content={problem.hint} variant="ai" />
                </Suspense>
              </div>
            )}
          </div>
        )}
      </div>

      {!result ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) onSubmit(finalAnswer, working);
          }}
        >
          <div className="space-y-1.5">
            <label htmlFor={workingId} className="block text-sm font-semibold text-fg">
              Your working <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id={workingId}
              value={working}
              disabled={grading}
              onChange={(e) => setWorking(e.target.value)}
              rows={4}
              maxLength={4000}
              placeholder="Write your intermediate steps for partial-credit feedback…"
              className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-base text-fg placeholder:text-muted/70 disabled:opacity-60"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={answerId} className="block text-sm font-semibold text-fg">
              Final answer
            </label>
            <div className="flex items-center gap-2">
              <input
                id={answerId}
                type="text"
                value={finalAnswer}
                disabled={grading}
                onChange={(e) => setFinalAnswer(e.target.value)}
                maxLength={200}
                placeholder="Enter your numeric or exact answer"
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 disabled:opacity-60"
              />
              {problem.unit && (
                <span className="shrink-0 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm font-semibold text-muted">
                  {problem.unit}
                </span>
              )}
            </div>
          </div>

          {timedOut && (
            <p
              role="status"
              className="rounded-xl border border-[color-mix(in_srgb,var(--hue-amber)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-amber)_10%,var(--surface))] px-3.5 py-2.5 text-xs font-medium text-warning"
            >
              Time&apos;s up — your work is preserved. Finish up and submit when ready.
            </p>
          )}

          {!online && (
            <p className="text-xs text-warning">
              You&apos;re offline — exact answers still check locally; AI step grading needs internet.
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" fullWidth loading={grading} disabled={!canSubmit}>
            {grading ? 'Grading your answer…' : 'Submit answer'}
          </Button>
        </form>
      ) : (
        <>
          <GradingResult result={result} />
          <Button variant="primary" size="lg" fullWidth onClick={onFinish}>
            See summary
          </Button>
        </>
      )}
    </div>
  );
}
