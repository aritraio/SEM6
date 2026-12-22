import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { TopHeader } from '@/components/layout/TopHeader';
import { ApiKeyBanner } from '@/components/quiz/ApiKeyBanner';
import { AttemptHistory } from '@/components/quiz/AttemptHistory';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useProgress } from '@/context/ProgressContext';
import { getModule, getSubject, SUBJECTS } from '@/data/curriculum';
import { useOnline } from '@/hooks/useOnline';
import { usePageTitle } from '@/hooks/usePageTitle';
import { cn } from '@/lib/cn';
import { hasKey } from '@/services/apiKeyStore';
import { nextModule, subjectProgress } from '@/services/progressService';
import type { ModuleNumber, QuizMode, SubjectCode } from '@/types';

const MODE_OPTIONS = [
  { value: 'mcq' as const, label: 'MCQ' },
  { value: 'math' as const, label: 'Math' },
  { value: 'viva' as const, label: 'Viva' },
];

const MODE_DESCRIPTIONS: Record<QuizMode, string> = {
  mcq: 'Five multiple-choice questions with instant explanations.',
  math: 'One worked numerical problem with hint and step-by-step grading.',
  viva: 'One 5-mark structured viva question graded against syllabus points.',
};

export default function QuizLauncherPage() {
  usePageTitle('AI Quiz');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { progress, isComplete, clearAttempts } = useProgress();
  const online = useOnline();

  const defaultMod = nextModule(progress);
  const paramSubj = getSubject(params.get('subject') ?? undefined);
  const paramMod = paramSubj ? getModule(paramSubj.code, params.get('module') ?? undefined) : undefined;
  const paramMode = params.get('mode');
  const initialMode: QuizMode =
    paramMode === 'math' || paramMode === 'viva' ? paramMode : 'mcq';

  const [subjectCode, setSubjectCode] = useState<SubjectCode>(
    paramSubj?.code ?? defaultMod.subjectCode,
  );
  const [moduleNumber, setModuleNumber] = useState<ModuleNumber>(
    paramMod?.number ?? defaultMod.number,
  );
  const [mode, setMode] = useState<QuizMode>(initialMode);

  const selectedSubject = getSubject(subjectCode) ?? SUBJECTS[0]!;
  const selectedModule = getModule(selectedSubject.code, moduleNumber) ?? selectedSubject.modules[0]!;
  const keySaved = hasKey();
  const canStart = keySaved && online;

  const disabledReason = !online
    ? "You're offline. AI quizzes need internet — notes and diagrams still work."
    : !keySaved
      ? 'Add an API key in Settings to start.'
      : null;

  const handleStart = () => {
    if (!canStart) return;
    navigate(`/quiz/${selectedSubject.code}/${selectedModule.number}?mode=${mode}`);
  };

  return (
    <AppShell header={<TopHeader title="AI Quiz" hideOnDesktop />}>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-[clamp(1.5rem,1.25rem+1vw,1.875rem)] font-bold leading-tight tracking-[-0.02em] text-fg">
            AI Quiz
          </h1>
          <p className="text-sm text-muted">
            Practice MCQs, worked numericals, and viva answers grounded in your syllabus notes.
          </p>
        </div>

        <ApiKeyBanner />

        {/* Step 1: Subject */}
        <section aria-labelledby="pick-subject" className="space-y-3">
          <h2
            id="pick-subject"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
          >
            1 · Subject
          </h2>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
            {SUBJECTS.map((subj) => {
              const selected = subj.code === selectedSubject.code;
              const stat = subjectProgress(progress, subj.code);
              return (
                <button
                  key={subj.code}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setSubjectCode(subj.code);
                    setModuleNumber(1);
                  }}
                  className={cn(
                    'flex min-h-24 min-w-0 flex-col items-start rounded-2xl border p-3.5 text-left transition-colors',
                    selected
                      ? 'border-accent bg-[color-mix(in_srgb,var(--hue-indigo)_12%,var(--surface))]'
                      : 'border-line bg-surface hover:border-accent/40 hover:bg-surface-2/40',
                  )}
                >
                  <Badge variant={selected ? 'accent' : 'neutral'}>{subj.code}</Badge>
                  <span className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-fg">
                    {subj.shortName}
                  </span>
                  <span className="mt-auto pt-1.5 text-xs text-muted">
                    {stat.done}/{stat.total} modules
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Module */}
        <section aria-labelledby="pick-module" className="space-y-3">
          <h2
            id="pick-module"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
          >
            2 · Module
          </h2>
          <div className="flex flex-wrap gap-2">
            {selectedSubject.modules.map((m) => {
              const selected = m.number === selectedModule.number;
              const done = isComplete(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setModuleNumber(m.number)}
                  className={cn(
                    'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
                    selected
                      ? 'border-accent bg-accent-solid text-accent-on-solid'
                      : 'border-line bg-surface text-fg hover:border-accent/40',
                  )}
                >
                  <span>M{m.number}</span>
                  {done && <CheckCircle2 className="h-3.5 w-3.5" aria-label="completed" />}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-muted">
            Selected: <span className="font-semibold text-fg">M{selectedModule.number} · {selectedModule.title}</span>
          </p>
        </section>

        {/* Step 3: Mode */}
        <section aria-labelledby="pick-mode" className="space-y-3">
          <h2
            id="pick-mode"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
          >
            3 · Mode
          </h2>
          <SegmentedControl<QuizMode>
            ariaLabel="Quiz mode"
            options={MODE_OPTIONS}
            value={mode}
            onChange={setMode}
          />
          <p className="text-sm text-muted">{MODE_DESCRIPTIONS[mode]}</p>
        </section>

        <div className="space-y-2">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            aria-disabled={!canStart}
            onClick={handleStart}
            className={!canStart ? 'cursor-not-allowed opacity-50' : ''}
          >
            Start quiz
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          {disabledReason && (
            <p className="text-center text-sm text-muted">
              {disabledReason}{' '}
              {!keySaved && online && (
                <Link to="/settings" className="font-semibold text-accent underline">
                  Open Settings
                </Link>
              )}
            </p>
          )}
        </div>

        <AttemptHistory attempts={progress.attempts} onClear={clearAttempts} />
      </div>
    </AppShell>
  );
}
