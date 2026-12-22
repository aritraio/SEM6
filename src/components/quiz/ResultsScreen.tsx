import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatModulesShort } from '@/lib/quizConfig';
import type { ModuleMeta } from '@/types';

const MarkdownRenderer = lazy(() =>
  import('@/components/study/MarkdownRenderer').then((m) => ({ default: m.MarkdownRenderer })),
);

export interface ReviewItem {
  label: string;
  correct: boolean;
  questionPreview: string;
  yourAnswer: string;
  correctAnswer?: string;
  explanation?: string;
}

export interface ResultsScreenProps {
  module: ModuleMeta;
  modules?: readonly ModuleMeta[];
  score: number;
  maxScore: number;
  weakTopics: readonly string[];
  reviewItems: readonly ReviewItem[];
  onTryAgain: () => void;
}

export function ResultsScreen({
  module,
  modules,
  score,
  maxScore,
  weakTopics,
  reviewItems,
  onTryAgain,
}: ResultsScreenProps) {
  const effectiveModules = modules && modules.length > 0 ? modules : [module];
  const isMultiModule = effectiveModules.length > 1;
  const scopeLabel = isMultiModule
    ? `${module.subjectCode} · ${formatModulesShort(effectiveModules)}`
    : `${module.subjectCode} · Module ${module.number}: ${module.title}`;
  const backHref = isMultiModule
    ? `/subject/${module.subjectCode}`
    : `/subject/${module.subjectCode}/module/${module.number}`;
  const backLabel = isMultiModule ? 'Back to subject' : 'Back to module';
  const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const headline = pct >= 80 ? 'Nice work!' : pct >= 50 ? 'Almost there' : 'Keep practising';
  const strokeColor =
    pct >= 80 ? 'var(--hue-emerald)' : pct >= 50 ? 'var(--accent-solid)' : 'var(--hue-rose)';

  const size = 112;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - Math.min(1, Math.max(0, pct / 100)));

  return (
    <div className="space-y-6">
      <Card className="flex flex-col items-center gap-4 px-5 py-7 text-center">
        <div
          className="relative flex h-[112px] w-[112px] items-center justify-center"
          role="img"
          aria-label={`Score ${score} out of ${maxScore}, ${pct} percent`}
        >
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={strokeColor}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-fg">
              {score}/{maxScore}
            </span>
            <span className="text-xs font-medium text-muted">{pct}%</span>
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-fg">{headline}</h2>
          <p className="text-sm text-muted">{scopeLabel}</p>
        </div>

        {weakTopics.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
              Revise next
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {weakTopics.map((topic) => (
                <Badge key={topic} variant="warning">
                  {topic}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </Card>

      {reviewItems.length > 0 && (
        <section aria-labelledby="review-heading" className="space-y-3">
          <h3
            id="review-heading"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
          >
            Review
          </h3>
          <div className="space-y-2.5">
            {reviewItems.map((item) => (
              <details
                key={item.label}
                className="rounded-2xl border border-line bg-surface px-4 py-3"
              >
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 text-sm font-semibold text-fg">
                  {item.correct ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-label="Correct" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-danger" aria-label="Incorrect" />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    {item.label} · {item.questionPreview}
                  </span>
                </summary>
                <div className="mt-3 space-y-2 border-t border-line pt-3 text-sm">
                  <p className="text-muted">
                    <span className="font-semibold text-fg">Your answer:</span> {item.yourAnswer}
                  </p>
                  {item.correctAnswer && !item.correct && (
                    <p className="text-success">
                      <span className="font-semibold">Correct answer:</span> {item.correctAnswer}
                    </p>
                  )}
                  {item.explanation && (
                    <Suspense fallback={<Skeleton className="h-8 w-full" />}>
                      <MarkdownRenderer content={item.explanation} variant="ai" />
                    </Suspense>
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="primary" size="md" onClick={onTryAgain}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
        <Link
          to={backHref}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-surface-2 px-4 py-2 text-base font-semibold text-fg hover:border-accent/40"
        >
          {backLabel}
        </Link>
        <Link
          to="/quiz"
          className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-base font-semibold text-fg hover:bg-surface-2"
        >
          New quiz
        </Link>
      </div>

      <p className="text-center text-xs text-muted">
        AI-generated practice — verify with your notes/textbook.
      </p>
    </div>
  );
}
