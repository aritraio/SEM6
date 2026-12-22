import { ChevronRight, FolderKanban, Play, Search, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { TopHeader } from '@/components/layout/TopHeader';
import { InstallCard } from '@/components/pwa/InstallCard';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useProgress } from '@/context/ProgressContext';
import { PROJECT_COURSE, SUBJECTS } from '@/data/curriculum';
import { usePageTitle } from '@/hooks/usePageTitle';
import { APP_NAME } from '@/lib/constants';
import {
  milestoneProgress,
  nextModule,
  nextModuleInSubject,
  overallProgress,
  subjectProgress,
} from '@/services/progressService';
import { loadProject } from '@/services/storageService';

function ProgressRing({ done, total }: { done: number; total: number }) {
  const size = 104;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, Math.max(0, done / total)) : 0;
  const dashOffset = circumference * (1 - ratio);
  const allDone = total > 0 && done >= total;

  return (
    <div
      className="relative flex h-[104px] w-[104px] shrink-0 items-center justify-center"
      role="progressbar"
      aria-label="Overall course progress"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={allDone ? 'var(--hue-emerald)' : 'var(--accent-solid)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-bold leading-none text-fg">
          {done}/{total}
        </span>
        <span className="mt-1 text-xs font-medium text-muted">modules</span>
      </div>
    </div>
  );
}

export default function HomePage() {
  usePageTitle('Subjects');
  const { progress } = useProgress();

  const overall = overallProgress(progress);
  const continueTarget = nextModule(progress);
  const allDone = overall.done === overall.total;

  const projectSummary = useMemo(() => {
    const project = loadProject().data;
    return milestoneProgress(project);
  }, []);

  return (
    <AppShell
      header={
        <TopHeader
          title={APP_NAME}
          showBrand
          hideOnDesktop
          actions={
            <>
              <Link
                to="/search"
                aria-label="Search modules and topics"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-fg hover:bg-surface-2/80"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
              </Link>
              <ThemeToggle />
            </>
          }
        />
      }
    >
      <div className="space-y-7">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="sr-only md:not-sr-only md:text-[clamp(1.5rem,1.25rem+1vw,1.875rem)] md:font-bold md:leading-tight md:tracking-[-0.02em] md:text-fg">
              {APP_NAME}
            </h1>
            <p className="mt-1 hidden text-sm text-muted md:block">
              Brainware University · BCA Semester VI · 20 credits
            </p>
          </div>
          <Link
            to="/search"
            className="hidden min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted transition-colors hover:border-accent/40 hover:text-fg md:inline-flex"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Search notes
          </Link>
        </div>

        {/* Hero progress card */}
        <Card className="space-y-4">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            <ProgressRing done={overall.done} total={overall.total} />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                Overall progress · {overall.percent}%
              </p>
              <h2 className="text-lg font-bold leading-snug text-fg">
                {allDone
                  ? 'All 25 modules complete 🎉'
                  : `Up next: ${continueTarget.subjectCode} · M${continueTarget.number}`}
              </h2>
              <p className="text-sm text-muted">
                {allDone
                  ? 'Keep it sharp with a practice quiz or revise any module.'
                  : continueTarget.title}
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  to={`/subject/${continueTarget.subjectCode}/module/${continueTarget.number}`}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-accent-on-solid hover:bg-[var(--accent-hover)]"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  {allDone ? 'Revise a module' : 'Continue studying'}
                </Link>
                <Link
                  to="/quiz"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-2.5 text-sm font-semibold text-fg hover:border-accent/40"
                >
                  <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
                  Practice quiz
                </Link>
                <Link
                  to="/project"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-2.5 text-sm font-semibold text-fg hover:border-accent/40"
                >
                  <FolderKanban className="h-4 w-4 text-muted" aria-hidden="true" />
                  Project
                </Link>
              </div>
            </div>
          </div>

          {allDone && (
            <div className="rounded-xl border border-[color-mix(in_srgb,var(--hue-emerald)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-emerald)_10%,var(--surface))] px-4 py-3 text-sm font-medium text-fg">
              You&apos;ve covered all 25 modules 🎉 — keep it sharp with a quiz.
            </div>
          )}
        </Card>

        <InstallCard variant="card" />

        {/* Subject cards */}
        <section aria-labelledby="subjects-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="subjects-heading"
              className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
            >
              Subjects · {SUBJECTS.length}
            </h2>
          </div>

          <div className="grid gap-3.5 md:grid-cols-2">
            {SUBJECTS.map((subject) => {
              const stat = subjectProgress(progress, subject.code);
              const next = nextModuleInSubject(progress, subject.code);
              return (
                <Link
                  key={subject.code}
                  to={`/subject/${subject.code}`}
                  className="group flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 text-fg transition-[border-color,background-color] duration-150 ease-out hover:border-accent/40 hover:bg-surface-2/40 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral">{subject.code}</Badge>
                      <Badge variant={subject.type === 'Minor' ? 'accent' : 'neutral'}>
                        {subject.type}
                      </Badge>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-muted">
                      {subject.credits} cr
                    </span>
                  </div>

                  <h3 className="mt-3 line-clamp-2 text-base font-bold leading-snug text-fg">
                    {subject.name}
                  </h3>

                  <div className="mt-4">
                    <ProgressBar
                      value={stat.done}
                      max={stat.total}
                      label={`${subject.name} progress`}
                      showText
                      text={`${stat.done} of ${stat.total} modules`}
                    />
                  </div>

                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line/70 pt-3 text-xs text-muted">
                    <span className="truncate">
                      {next ? `Next: M${next.number} ${next.title}` : 'All 5 modules complete'}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Project-II card */}
        <section aria-labelledby="project-heading" className="space-y-3">
          <h2
            id="project-heading"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
          >
            Project-II
          </h2>
          <Link
            to="/project"
            className="group flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 text-fg transition-[border-color,background-color] duration-150 ease-out hover:border-accent/40 hover:bg-surface-2/40 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="neutral">{PROJECT_COURSE.code}</Badge>
                <Badge variant="neutral">{PROJECT_COURSE.type}</Badge>
              </div>
              <span className="text-xs font-medium text-muted">{PROJECT_COURSE.credits} cr</span>
            </div>
            <h3 className="mt-3 text-base font-bold text-fg">Project-II workspace</h3>
            <p className="mt-1 text-sm text-muted">
              Track milestones, work log, expenses, and practice viva questions offline or with AI.
            </p>
            <div className="mt-4">
              <ProgressBar
                value={projectSummary.done}
                max={projectSummary.total}
                tone="emerald"
                label="Project-II milestone progress"
                showText
                text={`${projectSummary.done} of ${projectSummary.total} milestones`}
              />
            </div>
            <div className="mt-3.5 flex items-center justify-between border-t border-line/70 pt-3 text-xs font-semibold text-accent">
              <span>Open Project Hub</span>
              <ChevronRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
