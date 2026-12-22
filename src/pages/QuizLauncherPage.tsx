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
import {
  QUESTION_COUNT_OPTIONS,
  QUESTION_TIME_OPTIONS,
  type QuestionCount,
  type QuestionTimeSeconds,
} from '@/lib/constants';
import {
  formatModulesSummary,
  parseModuleNumbers,
  parseQuestionCount,
  parseQuestionTime,
} from '@/lib/quizConfig';
import { hasKey } from '@/services/apiKeyStore';
import { nextModule, subjectProgress } from '@/services/progressService';
import type { ModuleMeta, ModuleNumber, QuizMode, SubjectCode } from '@/types';

const MODE_OPTIONS = [
  { value: 'mcq' as const, label: 'MCQ' },
  { value: 'math' as const, label: 'Math' },
  { value: 'viva' as const, label: 'Viva' },
];

const COUNT_OPTIONS = QUESTION_COUNT_OPTIONS.map((value) => ({
  value,
  label: String(value),
}));

const TIME_OPTIONS = QUESTION_TIME_OPTIONS.map((value) => ({
  value,
  label: `${value}s`,
}));

export default function QuizLauncherPage() {
  usePageTitle('AI Quiz');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { progress, isComplete, clearAttempts } = useProgress();
  const online = useOnline();

  const defaultMod = nextModule(progress);
  const paramSubj = getSubject(params.get('subject') ?? undefined);
  const initialSubject = paramSubj ?? getSubject(defaultMod.subjectCode) ?? SUBJECTS[0]!;
  const paramMods =
    parseModuleNumbers(params.get('modules')) ?? parseModuleNumbers(params.get('module'));
  const validParamMods = paramMods?.filter((num) => Boolean(getModule(initialSubject.code, num)));
  const paramMode = params.get('mode');
  const initialMode: QuizMode =
    paramMode === 'math' || paramMode === 'viva' ? paramMode : 'mcq';

  const [subjectCode, setSubjectCode] = useState<SubjectCode>(initialSubject.code);
  const [selectedModuleNumbers, setSelectedModuleNumbers] = useState<ModuleNumber[]>(
    validParamMods && validParamMods.length > 0 ? validParamMods : [defaultMod.number],
  );
  const [mode, setMode] = useState<QuizMode>(initialMode);
  const [questionCount, setQuestionCount] = useState<QuestionCount>(() =>
    parseQuestionCount(params.get('count')),
  );
  const [questionTime, setQuestionTime] = useState<QuestionTimeSeconds>(() =>
    parseQuestionTime(params.get('time')),
  );

  const selectedSubject = getSubject(subjectCode) ?? SUBJECTS[0]!;
  const selectedModules: ModuleMeta[] = selectedModuleNumbers
    .map((num) => getModule(selectedSubject.code, num))
    .filter((m): m is ModuleMeta => Boolean(m));
  const activeModules = selectedModules.length > 0 ? selectedModules : [selectedSubject.modules[0]!];
  const allSelected = activeModules.length === selectedSubject.modules.length;
  const keySaved = hasKey();
  const canStart = keySaved && online;

  const modeDescription =
    mode === 'mcq'
      ? `${questionCount} multiple-choice questions with instant explanations (${questionTime}s each).`
      : mode === 'math'
        ? `One worked numerical problem with hint and step-by-step grading (${questionTime}s timer).`
        : `One 5-mark structured viva question graded against syllabus points (${questionTime}s timer).`;

  const disabledReason = !online
    ? "You're offline. AI quizzes need internet — notes and diagrams still work."
    : !keySaved
      ? 'Add an API key in Settings to start.'
      : null;

  const handleToggleModule = (num: ModuleNumber) => {
    setSelectedModuleNumbers((prev) => {
      if (prev.includes(num)) {
        return prev.length > 1 ? prev.filter((item) => item !== num) : prev;
      }
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const handleSelectAllToggle = () => {
    if (allSelected) {
      setSelectedModuleNumbers([selectedSubject.modules[0]!.number]);
    } else {
      setSelectedModuleNumbers(selectedSubject.modules.map((m) => m.number));
    }
  };

  const handleStart = () => {
    if (!canStart) return;
    const modParam = activeModules.map((m) => m.number).join(',');
    const search = new URLSearchParams({
      mode,
      time: String(questionTime),
    });
    if (mode === 'mcq') {
      search.set('count', String(questionCount));
    }
    navigate(`/quiz/${selectedSubject.code}/${modParam}?${search.toString()}`);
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
                    setSelectedModuleNumbers([1]);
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

        {/* Step 2: Modules (multi-select) */}
        <section aria-labelledby="pick-module" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="pick-module"
              className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
            >
              2 · Modules <span className="font-normal normal-case tracking-normal">(select one or more)</span>
            </h2>
            <button
              type="button"
              onClick={handleSelectAllToggle}
              className="min-h-9 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-surface-2"
            >
              {allSelected ? 'Only M1' : 'Select all'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="pick-module">
            {selectedSubject.modules.map((m) => {
              const selected = activeModules.some((item) => item.number === m.number);
              const done = isComplete(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleToggleModule(m.number)}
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
            Selected{activeModules.length > 1 ? ` (${activeModules.length})` : ''}:{' '}
            <span className="font-semibold text-fg">
              {allSelected
                ? `All ${activeModules.length} modules (M1–M${activeModules[activeModules.length - 1]!.number})`
                : formatModulesSummary(activeModules)}
            </span>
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
          <p className="text-sm text-muted">{modeDescription}</p>
        </section>

        {/* Step 4: Number of questions */}
        <section aria-labelledby="pick-count" className="space-y-3">
          <h2
            id="pick-count"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
          >
            4 · Questions
          </h2>
          {mode === 'mcq' ? (
            <SegmentedControl<QuestionCount>
              ariaLabel="Number of questions"
              options={COUNT_OPTIONS}
              value={questionCount}
              onChange={setQuestionCount}
            />
          ) : (
            <p className="text-sm text-muted">
              {mode === 'math'
                ? 'Math mode generates 1 worked numerical problem per session.'
                : 'Viva mode generates 1 5-mark structured question per session.'}
            </p>
          )}
        </section>

        {/* Step 5: Time per question */}
        <section aria-labelledby="pick-time" className="space-y-3">
          <h2
            id="pick-time"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
          >
            5 · Time per question
          </h2>
          <SegmentedControl<QuestionTimeSeconds>
            ariaLabel="Time per question"
            options={TIME_OPTIONS}
            value={questionTime}
            onChange={setQuestionTime}
          />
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
