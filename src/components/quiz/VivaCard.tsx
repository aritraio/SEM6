import { lazy, Suspense, useId, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import type { GradeResult, VivaQuestion } from '@/types';
import { GradingResult } from './GradingResult';

const MarkdownRenderer = lazy(() =>
  import('@/components/study/MarkdownRenderer').then((m) => ({ default: m.MarkdownRenderer })),
);

const MIN_CHARS = 20;
const MAX_CHARS = 6000;

export interface VivaCardProps {
  question: VivaQuestion;
  grading: boolean;
  result: GradeResult | null;
  online: boolean;
  timedOut?: boolean;
  onSubmit: (answer: string) => void;
  onFinish: () => void;
  finishLabel?: string;
}

export function VivaCard({
  question,
  grading,
  result,
  online,
  timedOut = false,
  onSubmit,
  onFinish,
  finishLabel = 'See summary',
}: VivaCardProps) {
  const [answer, setAnswer] = useState('');
  const answerId = useId();
  const helperId = useId();

  const nonWsLen = answer.trim().length;
  const tooShort = nonWsLen < MIN_CHARS;
  const canSubmit = !tooShort && !grading && online;

  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
            Viva / structured answer
          </span>
          <Badge variant="accent">{question.marks} marks</Badge>
        </div>
        <Suspense fallback={<Skeleton className="h-14 w-full" />}>
          <MarkdownRenderer content={question.question} variant="ai" />
        </Suspense>
      </div>

      {!result ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) onSubmit(answer);
          }}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={answerId} className="text-sm font-semibold text-fg">
                Your answer
              </label>
              <span className="text-xs text-muted">
                {answer.length}/{MAX_CHARS}
              </span>
            </div>
            <textarea
              id={answerId}
              aria-describedby={helperId}
              value={answer}
              disabled={grading}
              onChange={(e) => setAnswer(e.target.value)}
              rows={6}
              maxLength={MAX_CHARS}
              placeholder="Write your structured answer covering key terms, steps, or examples…"
              className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-base text-fg placeholder:text-muted/70 disabled:opacity-60"
            />
            <p id={helperId} className="text-xs text-muted">
              {tooShort
                ? `Write at least ${MIN_CHARS} characters before submitting (${MIN_CHARS - nonWsLen} more).`
                : 'Ready to submit for rubric grading.'}
            </p>
          </div>

          {timedOut && (
            <p
              role="status"
              className="rounded-xl border border-[color-mix(in_srgb,var(--hue-amber)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-amber)_10%,var(--surface))] px-3.5 py-2.5 text-xs font-medium text-warning"
            >
              Time&apos;s up — your answer is preserved. Finish up and submit when ready.
            </p>
          )}

          {!online && (
            <p className="text-xs text-warning">
              You&apos;re offline — reconnect to submit your answer for AI grading.
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={grading}
            disabled={!canSubmit}
          >
            {grading ? 'Grading your answer…' : 'Submit answer'}
          </Button>
        </form>
      ) : (
        <>
          <GradingResult result={result} />
          <Button variant="primary" size="lg" fullWidth onClick={onFinish}>
            {finishLabel}
          </Button>
        </>
      )}
    </div>
  );
}
