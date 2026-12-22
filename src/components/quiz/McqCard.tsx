import { CheckCircle2, XCircle } from 'lucide-react';
import { lazy, Suspense, useId } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';
import type { McqQuestion } from '@/types';

const MarkdownRenderer = lazy(() =>
  import('@/components/study/MarkdownRenderer').then((m) => ({ default: m.MarkdownRenderer })),
);

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export interface McqCardProps {
  question: McqQuestion;
  index: number;
  total: number;
  selectedIndex: number | null;
  submitted: boolean;
  timedOut?: boolean;
  onSelect: (optionIndex: number) => void;
  onSubmit: () => void;
  onNext: () => void;
}

export function McqCard({
  question,
  index,
  total,
  selectedIndex,
  submitted,
  timedOut = false,
  onSelect,
  onSubmit,
  onNext,
}: McqCardProps) {
  const groupName = useId();
  const isCorrect = submitted && selectedIndex === question.correctIndex;
  const isLast = index === total - 1;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
            Question {index + 1} of {total}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {submitted && <Badge variant="accent">{question.syllabusTopic}</Badge>}
            <Badge variant="neutral">{question.difficulty}</Badge>
          </div>
        </div>

        <fieldset className="space-y-4">
          <legend className="mb-3 w-full text-base font-semibold leading-relaxed text-fg">
            <Suspense fallback={<Skeleton className="h-8 w-full" />}>
              <MarkdownRenderer content={question.question} variant="ai" />
            </Suspense>
          </legend>

          <div className="space-y-2.5">
            {question.options.map((opt, optIdx) => {
              const chosen = selectedIndex === optIdx;
              const isAnswer = optIdx === question.correctIndex;

              let stateClass =
                'border-line bg-surface-2/40 hover:border-accent/40 hover:bg-surface-2';
              if (!submitted && chosen) {
                stateClass =
                  'border-accent bg-[color-mix(in_srgb,var(--hue-indigo)_12%,var(--surface))]';
              } else if (submitted && isAnswer) {
                stateClass =
                  'border-[color-mix(in_srgb,var(--hue-emerald)_55%,transparent)] bg-[color-mix(in_srgb,var(--hue-emerald)_12%,var(--surface))]';
              } else if (submitted && chosen && !isAnswer) {
                stateClass =
                  'border-[color-mix(in_srgb,var(--hue-rose)_55%,transparent)] bg-[color-mix(in_srgb,var(--hue-rose)_12%,var(--surface))]';
              } else if (submitted) {
                stateClass = 'border-line bg-surface-2/20 opacity-65';
              }

              return (
                <label
                  key={`${question.id}-${optIdx}`}
                  className={cn(
                    'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors',
                    submitted && 'cursor-default',
                    stateClass,
                  )}
                >
                  <input
                    type="radio"
                    name={groupName}
                    checked={chosen}
                    disabled={submitted}
                    onChange={() => onSelect(optIdx)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold',
                      submitted && isAnswer
                        ? 'border-[var(--hue-emerald)] bg-[var(--hue-emerald)] text-bg'
                        : submitted && chosen && !isAnswer
                          ? 'border-[var(--hue-rose)] bg-[var(--hue-rose)] text-bg'
                          : chosen
                            ? 'border-accent bg-accent-solid text-accent-on-solid'
                            : 'border-line bg-surface text-muted',
                    )}
                  >
                    {LETTERS[optIdx]}
                  </span>
                  <span className="min-w-0 flex-1 text-sm leading-snug text-fg">
                    <Suspense fallback={<span>{opt}</span>}>
                      <MarkdownRenderer content={opt} variant="ai" className="[&_p]:m-0" />
                    </Suspense>
                  </span>
                  {submitted && isAnswer && (
                    <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-success">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Correct answer</span>
                    </span>
                  )}
                  {submitted && chosen && !isAnswer && (
                    <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-danger">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Your answer</span>
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>

      {submitted && (
        <div
          role="status"
          aria-live="polite"
          className="space-y-2 rounded-2xl border border-line bg-surface p-4"
        >
          <p
            className={cn(
              'flex items-center gap-1.5 text-sm font-bold',
              isCorrect ? 'text-success' : 'text-danger',
            )}
          >
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {timedOut ? "Time's up · Correct" : 'Correct'}
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4" aria-hidden="true" />
                {timedOut && selectedIndex === null
                  ? `Time's up · No answer selected · Correct answer: ${LETTERS[question.correctIndex]}`
                  : timedOut
                    ? `Time's up · Incorrect · Correct answer: ${LETTERS[question.correctIndex]}`
                    : `Incorrect · Correct answer: ${LETTERS[question.correctIndex]}`}
              </>
            )}
          </p>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">Why</p>
          <Suspense fallback={<Skeleton className="h-10 w-full" />}>
            <MarkdownRenderer content={question.explanation} variant="ai" />
          </Suspense>
        </div>
      )}

      {!submitted ? (
        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={selectedIndex === null}
          onClick={onSubmit}
        >
          Submit answer
        </Button>
      ) : (
        <Button variant="primary" size="lg" fullWidth onClick={onNext}>
          {isLast ? 'See results' : 'Next question'}
        </Button>
      )}
    </div>
  );
}
