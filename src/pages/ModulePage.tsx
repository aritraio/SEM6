import { CheckCircle2, ChevronLeft, ChevronRight, Circle, List, Printer, Sparkles } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { TopHeader } from '@/components/layout/TopHeader';
import { ModeChooserSheet } from '@/components/study/ModeChooserSheet';
import { ReadingProgress } from '@/components/study/ReadingProgress';
import { TocSheet } from '@/components/study/TocSheet';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { loadModuleContent } from '@/contentRegistry';
import { useProgress } from '@/context/ProgressContext';
import { useToast } from '@/context/ToastContext';
import { getAdjacentModules, getModule, getSubject } from '@/data/curriculum';
import { usePageTitle } from '@/hooks/usePageTitle';
import { estimateReadingTimeMinutes } from '@/lib/text';
import { overallProgress } from '@/services/progressService';
import NotFoundPage from './NotFoundPage';
import type { TocHeading } from '@/types';

const MarkdownRenderer = lazy(() =>
  import('@/components/study/MarkdownRenderer').then((m) => ({ default: m.MarkdownRenderer })),
);

function ModuleSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading module notes">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-11/12" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="mt-4 h-44 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
    </div>
  );
}

export default function ModulePage() {
  const { code = '', n = '' } = useParams();
  const location = useLocation();
  const mod = getModule(code, n);
  const subject = getSubject(code);

  const [loadedState, setLoadedState] = useState<{
    key: string;
    content: string | null;
    error: string | null;
  }>({ key: '', content: null, error: null });
  const [headings, setHeadings] = useState<TocHeading[]>([]);
  const [tocOpen, setTocOpen] = useState(false);
  const [quizSheetOpen, setQuizSheetOpen] = useState(false);

  const { progress, isComplete, toggleComplete, setComplete, markVisited } = useProgress();
  const { showToast } = useToast();

  usePageTitle(mod ? `Module ${mod.number}: ${mod.title}` : 'Module not found');

  const contentKey = mod ? mod.id : '';
  const content = loadedState.key === contentKey ? loadedState.content : null;
  const loadError = loadedState.key === contentKey ? loadedState.error : null;

  useEffect(() => {
    if (!mod) return;
    let active = true;
    markVisited(mod.id);
    loadModuleContent(mod.subjectSlug, mod.number)
      .then((raw) => {
        if (!active) return;
        setLoadedState({ key: mod.id, content: raw, error: null });
      })
      .catch(() => {
        if (!active) return;
        setLoadedState({
          key: mod.id,
          content: null,
          error: 'Notes for this module are not available yet.',
        });
      });
    return () => {
      active = false;
    };
  }, [mod, markVisited]);

  // Support Search navigation scroll-to-heading via router state `{ headingId }`.
  useEffect(() => {
    if (!content) return;
    const state = location.state as { headingId?: string } | null;
    const headingId = state?.headingId;
    if (!headingId) return;

    const timer = window.setTimeout(() => {
      const el = document.getElementById(headingId);
      if (!el) return;
      el.setAttribute('tabindex', '-1');
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      el.focus({ preventScroll: true });
      el.classList.add('heading-search-highlight');
      window.setTimeout(() => el.classList.remove('heading-search-highlight'), 1800);
    }, 80);

    return () => window.clearTimeout(timer);
  }, [content, location.state]);

  const handleHeadings = useCallback((list: TocHeading[]) => {
    setHeadings(list);
  }, []);

  const handleSelectHeading = useCallback((id: string) => {
    window.setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.setAttribute('tabindex', '-1');
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      el.focus({ preventScroll: true });
    }, 30);
  }, []);

  if (!mod || !subject) {
    return <NotFoundPage />;
  }

  const completed = isComplete(mod.id);
  const { prev, next } = getAdjacentModules(mod.subjectCode, mod.number);
  const readingMins = content ? estimateReadingTimeMinutes(content) : null;

  const handleToggleComplete = () => {
    const nowDone = toggleComplete(mod.id);
    const updatedDone = overallProgress({
      ...progress,
      completed: nowDone
        ? { ...progress.completed, [mod.id]: { at: new Date().toISOString() } }
        : Object.fromEntries(Object.entries(progress.completed).filter(([k]) => k !== mod.id)),
    }).done;

    showToast({
      message: nowDone
        ? `Marked complete · ${updatedDone} of 25 modules`
        : 'Marked as not complete',
      variant: nowDone ? 'success' : 'info',
      action: nowDone
        ? {
            label: 'Undo',
            onClick: () => setComplete(mod.id, false),
          }
        : undefined,
    });
  };

  const handlePrint = () => {
    document.querySelectorAll<HTMLDetailsElement>('details.exercise-answer').forEach((d) => {
      d.open = true;
    });
    window.print();
  };

  return (
    <AppShell
      extraBottomPadding
      header={
        <>
          <ReadingProgress />
          <TopHeader
            title={`Module ${mod.number} of 5`}
            backTo={`/subject/${subject.code}`}
            backLabel={`Back to ${subject.name}`}
            actions={
              headings.length >= 2 ? (
                <IconButton label="Open contents" onClick={() => setTocOpen(true)}>
                  <List className="h-5 w-5" aria-hidden="true" />
                </IconButton>
              ) : undefined
            }
          />
        </>
      }
    >
      <article className="space-y-6">
        <header className="space-y-3 border-b border-line pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
            {subject.code} · Module {mod.number} of 5
          </p>
          <h1 className="text-[clamp(1.5rem,1.25rem+1vw,1.875rem)] font-bold leading-[1.25] tracking-[-0.02em] text-fg [text-wrap:balance]">
            {mod.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{mod.hours}H</Badge>
            {mod.cos.map((co) => (
              <Badge key={co} variant="accent">
                {co}
              </Badge>
            ))}
            <Badge variant="neutral">{mod.bloomLevels.join(' · ')}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant={completed ? 'success' : 'primary'}
              size="md"
              aria-pressed={completed}
              onClick={handleToggleComplete}
            >
              {completed ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Completed
                </>
              ) : (
                <>
                  <Circle className="h-4 w-4" aria-hidden="true" />
                  Mark complete
                </>
              )}
            </Button>
            {readingMins !== null && (
              <span className="text-sm text-muted">~{readingMins} min read</span>
            )}
          </div>
        </header>

        {loadError ? (
          <ErrorState
            title="Notes not ready"
            description={loadError}
            actions={
              <Link
                to={`/subject/${subject.code}`}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-surface-2 px-4 py-2 text-base font-semibold text-fg hover:border-accent/40"
              >
                Back to {subject.shortName}
              </Link>
            }
          />
        ) : content === null ? (
          <ModuleSkeleton />
        ) : (
          <Suspense fallback={<ModuleSkeleton />}>
            <MarkdownRenderer content={content} variant="study" onHeadings={handleHeadings} />
          </Suspense>
        )}

        {/* End-of-module CTA */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <Button
            variant={completed ? 'success' : 'primary'}
            size="md"
            aria-pressed={completed}
            onClick={handleToggleComplete}
          >
            {completed ? (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Completed
              </>
            ) : (
              <>
                <Circle className="h-4 w-4" aria-hidden="true" />
                Mark complete
              </>
            )}
          </Button>
          {content && (
            <Button variant="ghost" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print module
            </Button>
          )}
        </div>

        <nav aria-label="Module navigation" className="no-print grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link
              to={`/subject/${subject.code}/module/${prev.number}`}
              className="flex min-h-16 flex-col justify-center rounded-2xl border border-line bg-surface px-4 py-3 transition-colors hover:border-accent/40 hover:bg-surface-2/40"
            >
              <span className="flex items-center gap-1 text-xs font-semibold text-muted">
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </span>
              <span className="mt-0.5 line-clamp-1 text-sm font-semibold text-fg">
                M{prev.number} · {prev.title}
              </span>
            </Link>
          ) : (
            <div className="hidden sm:block" aria-hidden="true" />
          )}

          {next ? (
            <Link
              to={`/subject/${subject.code}/module/${next.number}`}
              className="flex min-h-16 flex-col items-end justify-center rounded-2xl border border-line bg-surface px-4 py-3 text-right transition-colors hover:border-accent/40 hover:bg-surface-2/40"
            >
              <span className="flex items-center gap-1 text-xs font-semibold text-muted">
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="mt-0.5 line-clamp-1 text-sm font-semibold text-fg">
                M{next.number} · {next.title}
              </span>
            </Link>
          ) : (
            <Link
              to={`/subject/${subject.code}`}
              className="flex min-h-16 flex-col items-end justify-center rounded-2xl border border-line bg-surface px-4 py-3 text-right transition-colors hover:border-accent/40 hover:bg-surface-2/40"
            >
              <span className="text-xs font-semibold text-muted">End of subject</span>
              <span className="mt-0.5 text-sm font-semibold text-accent">
                Back to {subject.shortName}
              </span>
            </Link>
          )}
        </nav>
      </article>

      {/* Quiz me extended FAB (hidden while any sheet is open) */}
      {!tocOpen && !quizSheetOpen && (
        <button
          type="button"
          onClick={() => setQuizSheetOpen(true)}
          aria-label="Quiz me on this module"
          className="no-print fixed right-[max(1rem,calc((100vw-48rem)/2+1rem))] bottom-[calc(4rem+env(safe-area-inset-bottom)+1rem)] z-30 inline-flex h-14 items-center gap-2 rounded-full bg-accent-solid px-5 text-sm font-semibold text-accent-on-solid shadow-[var(--elevation-2)] transition-[transform,background-color] duration-100 ease-out hover:bg-[var(--accent-hover)] active:scale-[0.97] md:right-6 md:bottom-6"
        >
          <Sparkles className="h-5 w-5" aria-hidden="true" />
          <span>Quiz me</span>
        </button>
      )}

      <TocSheet
        open={tocOpen}
        onClose={() => setTocOpen(false)}
        headings={headings}
        onSelect={handleSelectHeading}
      />
      <ModeChooserSheet
        open={quizSheetOpen}
        onClose={() => setQuizSheetOpen(false)}
        module={mod}
      />
    </AppShell>
  );
}
