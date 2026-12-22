import { Check, FolderKanban } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { TopHeader } from '@/components/layout/TopHeader';
import { ExpenseTracker } from '@/components/project/ExpenseTracker';
import { MilestoneList } from '@/components/project/MilestoneList';
import { ProjectOverview } from '@/components/project/ProjectOverview';
import { VivaPrep } from '@/components/project/VivaPrep';
import { WorkLog } from '@/components/project/WorkLog';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { PROJECT_COURSE } from '@/data/curriculum';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useProject } from '@/hooks/useProject';
import { cn } from '@/lib/cn';
import { milestoneProgress } from '@/services/progressService';

type HubTab = 'overview' | 'milestones' | 'log' | 'expenses' | 'viva';

const TABS: readonly { id: HubTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'milestones', label: 'Milestones' },
  { id: 'log', label: 'Work Log' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'viva', label: 'Viva Prep' },
];

export default function ProjectHubPage() {
  usePageTitle('Project-II');
  const [params, setParams] = useSearchParams();
  const { project, saveStatus, updateProject, flush } = useProject();

  const rawTab = params.get('tab');
  const activeTab: HubTab = TABS.some((t) => t.id === rawTab) ? (rawTab as HubTab) : 'overview';
  const msStat = milestoneProgress(project);

  const selectTab = (tab: HubTab) => {
    flush();
    const next = new URLSearchParams(params);
    next.set('tab', tab);
    setParams(next, { replace: true });
  };

  return (
    <AppShell header={<TopHeader title="Project-II" hideOnDesktop />}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-[clamp(1.5rem,1.25rem+1vw,1.875rem)] font-bold leading-tight tracking-[-0.02em] text-fg">
            Project-II
          </h1>
          <p
            role="status"
            aria-live="polite"
            className="inline-flex min-h-5 items-center gap-1 text-xs font-medium text-muted"
          >
            {saveStatus === 'saving' && 'Saving…'}
            {saveStatus === 'saved' && (
              <>
                <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Saved
              </>
            )}
            {saveStatus === 'error' && (
              <span className="text-danger">Could not save locally</span>
            )}
          </p>
        </div>

        {/* Hub header card */}
        <Card className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="neutral">{PROJECT_COURSE.code}</Badge>
              <Badge variant="neutral">{PROJECT_COURSE.credits} credits</Badge>
              <Badge variant="accent">CO1–CO4</Badge>
            </div>
            <FolderKanban className="h-5 w-5 text-accent" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <label htmlFor="hub-project-title" className="sr-only">
              Project title
            </label>
            <input
              id="hub-project-title"
              type="text"
              maxLength={200}
              value={project.title}
              onChange={(e) => updateProject((prev) => ({ ...prev, title: e.target.value }))}
              onBlur={flush}
              placeholder="Untitled project"
              className="min-h-11 w-full rounded-xl border border-transparent bg-surface-2/60 px-3 py-1.5 text-lg font-bold text-fg placeholder:text-muted hover:border-line focus:border-accent"
            />
            {project.problemStatement.trim() && (
              <p className="line-clamp-2 px-1 text-sm text-muted [overflow-wrap:anywhere]">
                {project.problemStatement}
              </p>
            )}
          </div>

          <ProgressBar
            value={msStat.done}
            max={msStat.total}
            tone="emerald"
            label="Project milestone progress"
            showText
            text={`${msStat.done} of ${msStat.total} milestones`}
          />
        </Card>

        {/* Scrollable tabs */}
        <nav aria-label="Project workspace sections" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <div className="flex min-w-max gap-2 md:border-b md:border-line md:gap-4" role="tablist">
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => selectTab(tab.id)}
                  className={cn(
                    'min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors md:rounded-none md:border-x-0 md:border-t-0 md:border-b-2 md:bg-transparent md:px-1',
                    selected
                      ? 'border-accent bg-accent-solid text-accent-on-solid md:border-accent md:text-accent'
                      : 'border-line bg-surface text-muted hover:border-accent/40 hover:text-fg md:border-transparent',
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Tab panels */}
        <div role="tabpanel" aria-label={TABS.find((t) => t.id === activeTab)?.label}>
          {activeTab === 'overview' && (
            <ProjectOverview project={project} onUpdate={updateProject} onFlush={flush} />
          )}
          {activeTab === 'milestones' && (
            <MilestoneList
              milestones={project.milestones}
              onChange={(milestones) => updateProject((prev) => ({ ...prev, milestones }))}
              onFlush={flush}
            />
          )}
          {activeTab === 'log' && (
            <WorkLog
              entries={project.workLog}
              onChange={(workLog) => updateProject((prev) => ({ ...prev, workLog }))}
              onFlush={flush}
            />
          )}
          {activeTab === 'expenses' && (
            <ExpenseTracker
              expenses={project.expenses}
              budget={project.budget}
              onChange={(expenses) => updateProject((prev) => ({ ...prev, expenses }))}
              onFlush={flush}
            />
          )}
          {activeTab === 'viva' && (
            <VivaPrep project={project} onUpdate={updateProject} onFlush={flush} />
          )}
        </div>
      </div>
    </AppShell>
  );
}
