import { CheckCircle2, ChevronDown, ChevronRight, Circle, Play } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { TopHeader } from '@/components/layout/TopHeader';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useProgress } from '@/context/ProgressContext';
import { getSubject } from '@/data/curriculum';
import { usePageTitle } from '@/hooks/usePageTitle';
import { cn } from '@/lib/cn';
import { nextModuleInSubject, subjectProgress } from '@/services/progressService';
import NotFoundPage from './NotFoundPage';

export default function SubjectPage() {
  const { code = '' } = useParams();
  const subject = getSubject(code);
  const { progress, isComplete } = useProgress();

  usePageTitle(subject ? `${subject.code} · ${subject.name}` : 'Subject not found');

  if (!subject) {
    return <NotFoundPage />;
  }

  const stat = subjectProgress(progress, subject.code);
  const next = nextModuleInSubject(progress, subject.code) ?? subject.modules[0]!;
  const textbooks = subject.books.filter((b) => b.kind === 'textbook');
  const references = subject.books.filter((b) => b.kind === 'reference');

  return (
    <AppShell header={<TopHeader title={subject.code} backTo="/" backLabel="Back to subjects" />}>
      <div className="space-y-6">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{subject.code}</Badge>
            <Badge variant={subject.type === 'Minor' ? 'accent' : 'neutral'}>{subject.type}</Badge>
            <Badge variant="neutral">{subject.credits} credits</Badge>
          </div>
          <h1 className="text-[clamp(1.5rem,1.25rem+1vw,1.875rem)] font-bold leading-tight tracking-[-0.02em] text-fg [text-wrap:balance]">
            {subject.name}
          </h1>
          <p className="text-sm text-muted">
            {subject.totalHours} contact hours ({subject.weeklyHours}) · CIA {subject.cia} + ESE{' '}
            {subject.ese} = {subject.totalMarks}
          </p>
        </header>

        <Card className="space-y-3">
          <ProgressBar
            value={stat.done}
            max={stat.total}
            label={`${subject.name} completion`}
            showText
            text={`${stat.done} of ${stat.total} modules complete`}
          />
          <Link
            to={`/subject/${subject.code}/module/${next.number}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent-solid px-4 py-2 text-sm font-semibold text-accent-on-solid hover:bg-[var(--accent-hover)]"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {stat.done === stat.total ? 'Revise M1' : `Next up: M${next.number} ${next.title}`}
          </Link>
        </Card>

        {/* Course outcomes */}
        <details className="group rounded-2xl border border-line bg-surface">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-base font-bold text-fg sm:px-5">
            <span>Course outcomes (COs)</span>
            <ChevronDown
              className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="space-y-3 border-t border-line px-4 py-4 sm:px-5">
            {subject.cos.map((co) => (
              <div key={co.id} className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent">{co.id}</Badge>
                  <span className="text-xs font-medium text-muted">
                    {co.bloomLevels.join(', ')}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-fg">{co.text}</p>
              </div>
            ))}
          </div>
        </details>

        {/* Modules list */}
        <section aria-labelledby="modules-heading" className="space-y-3">
          <h2
            id="modules-heading"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
          >
            Modules · {stat.done}/{stat.total} complete
          </h2>
          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {subject.modules.map((mod) => {
              const done = isComplete(mod.id);
              return (
                <Link
                  key={mod.id}
                  to={`/subject/${subject.code}/module/${mod.number}`}
                  className="flex min-h-16 items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-surface-2/50 sm:px-5"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold',
                      done
                        ? 'bg-[color-mix(in_srgb,var(--hue-emerald)_14%,var(--surface))] text-success'
                        : 'bg-surface-2 text-fg',
                    )}
                  >
                    {done ? <CheckCircle2 className="h-5 w-5" /> : mod.number}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="line-clamp-2 text-base font-semibold leading-snug text-fg">
                      {mod.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral">{mod.hours}H</Badge>
                      {mod.cos.map((co) => (
                        <Badge key={co} variant="accent">
                          {co}
                        </Badge>
                      ))}
                      <Badge variant="neutral">{mod.bloomLevels.join(' · ')}</Badge>
                      <Badge variant={done ? 'success' : 'neutral'}>
                        {done ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Completed
                          </>
                        ) : (
                          <>
                            <Circle className="h-3 w-3" aria-hidden="true" />
                            Read
                          </>
                        )}
                      </Badge>
                    </div>
                  </div>

                  <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </section>

        {/* CO <-> Module mapping */}
        <section aria-labelledby="mapping-heading" className="space-y-3">
          <h2
            id="mapping-heading"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
          >
            CO ↔ Module mapping
          </h2>

          {/* Desktop/tablet table */}
          <div className="hidden sm:block">
            <div className="table-scroll m-0" tabIndex={0} role="region" aria-label="CO to module mapping">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Course outcome</th>
                    <th scope="col">Mapped module(s)</th>
                    <th scope="col">Bloom levels</th>
                  </tr>
                </thead>
                <tbody>
                  {subject.cos.map((co) => (
                    <tr key={co.id}>
                      <td className="font-semibold text-fg">{co.id}</td>
                      <td className="text-fg">
                        {(co.mappedModules ?? []).map((m) => `M${m}`).join(', ')}
                      </td>
                      <td className="text-muted">{co.bloomLevels.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile stacked cards */}
          <div className="space-y-2 sm:hidden">
            {subject.cos.map((co) => (
              <div
                key={co.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="accent">{co.id}</Badge>
                  <span className="font-medium text-fg">
                    {(co.mappedModules ?? []).map((m) => `M${m}`).join(', ')}
                  </span>
                </div>
                <span className="text-xs text-muted">{co.bloomLevels.join(', ')}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Books */}
        <details className="group rounded-2xl border border-line bg-surface">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-base font-bold text-fg sm:px-5">
            <span>Text &amp; reference books</span>
            <ChevronDown
              className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="space-y-4 border-t border-line px-4 py-4 text-sm sm:px-5">
            {textbooks.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                  Textbooks
                </h3>
                <ul className="space-y-2">
                  {textbooks.map((book) => (
                    <li key={book.title} className="leading-relaxed text-fg">
                      <span className="font-semibold italic">{book.title}</span> — {book.authors}
                      {[book.publisher, book.edition, book.year].filter(Boolean).length > 0 && (
                        <span className="text-muted">
                          {' '}
                          ({[book.publisher, book.edition, book.year].filter(Boolean).join(', ')})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {references.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                  Reference books
                </h3>
                <ul className="space-y-2">
                  {references.map((book) => (
                    <li key={book.title} className="leading-relaxed text-fg">
                      <span className="font-semibold italic">{book.title}</span> — {book.authors}
                      {[book.publisher, book.edition, book.year].filter(Boolean).length > 0 && (
                        <span className="text-muted">
                          {' '}
                          ({[book.publisher, book.edition, book.year].filter(Boolean).join(', ')})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </details>
      </div>
    </AppShell>
  );
}
