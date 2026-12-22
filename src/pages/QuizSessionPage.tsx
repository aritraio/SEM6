import { Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { MathCard } from '@/components/quiz/MathCard';
import { McqCard } from '@/components/quiz/McqCard';
import { ResultsScreen, type ReviewItem } from '@/components/quiz/ResultsScreen';
import { VivaCard } from '@/components/quiz/VivaCard';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { loadModuleContent } from '@/contentRegistry';
import { useProgress } from '@/context/ProgressContext';
import { useSettings } from '@/context/SettingsContext';
import { getModule, getSubject } from '@/data/curriculum';
import { useOnline } from '@/hooks/useOnline';
import { usePageTitle } from '@/hooks/usePageTitle';
import { AI_ERROR_MESSAGES, AiError, type AiErrorCode } from '@/services/ai/geminiClient';
import {
  checkMathAnswerDeterministically,
  generateMathProblem,
  generateMcqQuiz,
  generateVivaQuestion,
  gradeMathAnswer,
  gradeVivaAnswer,
} from '@/services/ai/quizService';
import { hasKey } from '@/services/apiKeyStore';
import type { GradeResult, MathProblem, McqQuiz, QuizMode, VivaQuestion } from '@/types';
import NotFoundPage from './NotFoundPage';

type SessionPhase = 'generating' | 'active' | 'grading' | 'results' | 'error';

const GEN_MESSAGES = [
  'Reading module notes…',
  'Writing questions…',
  'Checking answers…',
] as const;

const MODE_LABELS: Record<QuizMode, string> = {
  mcq: 'MCQ',
  math: 'Math',
  viva: 'Viva',
};

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export default function QuizSessionPage() {
  const { code = '', n = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { model } = useSettings();
  const { recordAttempt } = useProgress();
  const online = useOnline();

  const mod = getModule(code, n);
  const subject = getSubject(code);
  const rawMode = params.get('mode');
  const mode: QuizMode = rawMode === 'math' || rawMode === 'viva' ? rawMode : 'mcq';

  usePageTitle(mod ? `${MODE_LABELS[mode]} Quiz · ${mod.subjectCode} M${mod.number}` : 'Quiz');

  const [phase, setPhase] = useState<SessionPhase>('generating');
  const [errorCode, setErrorCode] = useState<AiErrorCode | null>(null);
  const [genLineIdx, setGenLineIdx] = useState(0);
  const [quitOpen, setQuitOpen] = useState(false);

  // Mode payloads
  const [mcqQuiz, setMcqQuiz] = useState<McqQuiz | null>(null);
  const [mcqIdx, setMcqIdx] = useState(0);
  const [mcqSelected, setMcqSelected] = useState<(number | null)[]>([null, null, null, null, null]);
  const [mcqSubmitted, setMcqSubmitted] = useState<boolean[]>([false, false, false, false, false]);

  const [mathProblem, setMathProblem] = useState<MathProblem | null>(null);
  const [vivaQuestion, setVivaQuestion] = useState<VivaQuestion | null>(null);
  const [gradeResult, setGradeResult] = useState<GradeResult | null>(null);
  const [lastStudentAnswer, setLastStudentAnswer] = useState('');

  const abortRef = useRef<AbortController | null>(null);
  const recordedRef = useRef(false);
  const runIdRef = useRef(0);

  const startGeneration = useCallback(() => {
    if (!mod) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    runIdRef.current += 1;
    const currentRun = runIdRef.current;

    recordedRef.current = false;
    setErrorCode(null);
    setMcqQuiz(null);
    setMcqIdx(0);
    setMcqSelected([null, null, null, null, null]);
    setMcqSubmitted([false, false, false, false, false]);
    setMathProblem(null);
    setVivaQuestion(null);
    setGradeResult(null);
    setLastStudentAnswer('');

    if (!hasKey()) {
      setErrorCode('NO_KEY');
      setPhase('error');
      return;
    }
    if (!navigator.onLine) {
      setErrorCode('OFFLINE');
      setPhase('error');
      return;
    }

    setPhase('generating');

    (async () => {
      try {
        const content = await loadModuleContent(mod.subjectSlug, mod.number);
        if (controller.signal.aborted || runIdRef.current !== currentRun) return;

        if (mode === 'mcq') {
          const quiz = await generateMcqQuiz(mod, content, model, controller.signal);
          if (controller.signal.aborted || runIdRef.current !== currentRun) return;
          setMcqQuiz(quiz);
        } else if (mode === 'math') {
          const prob = await generateMathProblem(mod, content, model, controller.signal);
          if (controller.signal.aborted || runIdRef.current !== currentRun) return;
          setMathProblem(prob);
        } else {
          const q = await generateVivaQuestion(mod, content, model, controller.signal);
          if (controller.signal.aborted || runIdRef.current !== currentRun) return;
          setVivaQuestion(q);
        }
        setPhase('active');
      } catch (err) {
        if (controller.signal.aborted || runIdRef.current !== currentRun) return;
        if (err instanceof AiError) {
          if (err.code === 'ABORTED') return;
          setErrorCode(err.code);
        } else {
          setErrorCode('BAD_RESPONSE');
        }
        setPhase('error');
      }
    })();
  }, [mod, mode, model]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      startGeneration();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [startGeneration]);

  // Rotate friendly generating status lines.
  useEffect(() => {
    if (phase !== 'generating') return;
    const id = window.setInterval(() => {
      setGenLineIdx((i) => (i + 1) % GEN_MESSAGES.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [phase]);

  // Persist completed attempt exactly once when Results mounts.
  useEffect(() => {
    if (phase !== 'results' || !mod || recordedRef.current) return;
    recordedRef.current = true;

    let score = 0;
    let maxScore = 5;
    let weakTopics: string[] = [];

    if (mode === 'mcq' && mcqQuiz) {
      maxScore = mcqQuiz.questions.length;
      score = mcqQuiz.questions.reduce(
        (sum, q, idx) => sum + (mcqSelected[idx] === q.correctIndex ? 1 : 0),
        0,
      );
      weakTopics = Array.from(
        new Set(
          mcqQuiz.questions
            .filter((q, idx) => mcqSelected[idx] !== q.correctIndex)
            .map((q) => q.syllabusTopic),
        ),
      );
    } else if (gradeResult) {
      score = gradeResult.score;
      maxScore = gradeResult.maxScore;
      weakTopics = gradeResult.missingKeywords ?? [];
    }

    recordAttempt({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      moduleId: mod.id,
      mode,
      score,
      maxScore,
      weakTopics: weakTopics.length > 0 ? weakTopics : undefined,
      createdAt: new Date().toISOString(),
    });
  }, [phase, mod, mode, mcqQuiz, mcqSelected, gradeResult, recordAttempt]);

  if (!mod || !subject) {
    return <NotFoundPage />;
  }

  const handleRequestExit = () => {
    if (phase === 'generating' || phase === 'active' || phase === 'grading') {
      setQuitOpen(true);
      return;
    }
    navigate('/quiz');
  };

  const handleConfirmQuit = () => {
    abortRef.current?.abort();
    setQuitOpen(false);
    navigate(`/subject/${mod.subjectCode}/module/${mod.number}`);
  };

  const handleMathSubmit = async (finalAnswer: string, working: string) => {
    if (!mathProblem) return;
    setLastStudentAnswer(finalAnswer);

    // Deterministic exact/tolerance check skips grader call when no working needs review.
    const matchesLocally = checkMathAnswerDeterministically(mathProblem, finalAnswer);
    if (matchesLocally && working.trim().length === 0) {
      setGradeResult({
        verdict: 'correct',
        score: mathProblem.marks,
        maxScore: mathProblem.marks,
        feedback: 'Exact match with the verified answer. Nice work!',
        stepsReview: mathProblem.expectedSteps.map((step) => ({
          step,
          status: 'ok',
          comment: '',
        })),
        modelAnswer: mathProblem.solution,
      });
      return;
    }

    if (!online) {
      if (matchesLocally) {
        setGradeResult({
          verdict: 'correct',
          score: mathProblem.marks,
          maxScore: mathProblem.marks,
          feedback: 'Final answer matches locally (offline — skipped AI working review).',
          modelAnswer: mathProblem.solution,
        });
        return;
      }
      setErrorCode('OFFLINE');
      setPhase('error');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase('grading');
    try {
      const graded = await gradeMathAnswer(
        mod,
        mathProblem,
        finalAnswer,
        working,
        model,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setGradeResult(graded);
      setPhase('active');
    } catch (err) {
      if (controller.signal.aborted) return;
      setErrorCode(err instanceof AiError ? err.code : 'BAD_RESPONSE');
      setPhase('error');
    }
  };

  const handleVivaSubmit = async (answer: string) => {
    if (!vivaQuestion) return;
    if (!online) {
      setErrorCode('OFFLINE');
      setPhase('error');
      return;
    }
    setLastStudentAnswer(answer);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase('grading');
    try {
      const graded = await gradeVivaAnswer(mod, vivaQuestion, answer, model, controller.signal);
      if (controller.signal.aborted) return;
      setGradeResult(graded);
      setPhase('active');
    } catch (err) {
      if (controller.signal.aborted) return;
      setErrorCode(err instanceof AiError ? err.code : 'BAD_RESPONSE');
      setPhase('error');
    }
  };

  const mcqTotal = mcqQuiz?.questions.length ?? 5;
  const headerProgress =
    phase === 'results'
      ? 100
      : mode === 'mcq'
        ? Math.round(((mcqIdx + (mcqSubmitted[mcqIdx] ? 1 : 0)) / mcqTotal) * 100)
        : gradeResult
          ? 100
          : 50;

  let resultScore = 0;
  let resultMax = 5;
  let weakTopics: string[] = [];
  let reviewItems: ReviewItem[] = [];

  if (mode === 'mcq' && mcqQuiz) {
    resultMax = mcqQuiz.questions.length;
    resultScore = mcqQuiz.questions.reduce(
      (sum, q, idx) => sum + (mcqSelected[idx] === q.correctIndex ? 1 : 0),
      0,
    );
    weakTopics = Array.from(
      new Set(
        mcqQuiz.questions
          .filter((q, idx) => mcqSelected[idx] !== q.correctIndex)
          .map((q) => q.syllabusTopic),
      ),
    );
    reviewItems = mcqQuiz.questions.map((q, idx) => {
      const chosen = mcqSelected[idx];
      const ok = chosen === q.correctIndex;
      return {
        label: `Q${idx + 1}`,
        correct: ok,
        questionPreview: q.question,
        yourAnswer: chosen !== null && chosen !== undefined ? `${LETTERS[chosen]}. ${q.options[chosen]}` : 'Skipped',
        correctAnswer: `${LETTERS[q.correctIndex]}. ${q.options[q.correctIndex]}`,
        explanation: q.explanation,
      };
    });
  } else if (gradeResult) {
    resultScore = gradeResult.score;
    resultMax = gradeResult.maxScore;
    weakTopics = gradeResult.missingKeywords ?? [];
    reviewItems = [
      {
        label: MODE_LABELS[mode],
        correct: gradeResult.verdict === 'correct',
        questionPreview: (mode === 'math' ? mathProblem?.problem : vivaQuestion?.question) ?? '',
        yourAnswer: lastStudentAnswer,
        explanation: gradeResult.feedback,
      },
    ];
  }

  const keyOrModelError = errorCode === 'NO_KEY' || errorCode === 'INVALID_KEY' || errorCode === 'MODEL_NOT_FOUND';

  return (
    <AppShell
      hideBottomNav
      header={
        <header className="no-print pt-safe sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-3 sm:px-6">
            <IconButton label="Quit quiz" onClick={handleRequestExit}>
              <X className="h-5 w-5" aria-hidden="true" />
            </IconButton>
            <div className="min-w-0 flex-1 text-center">
              <p className="truncate text-sm font-bold text-fg">
                {phase === 'results'
                  ? 'Quiz complete'
                  : mode === 'mcq'
                    ? `MCQ · Question ${mcqIdx + 1} of ${mcqTotal}`
                    : `${MODE_LABELS[mode]} · M${mod.number}`}
              </p>
            </div>
            <div className="hidden sm:block">
              <Button variant="ghost" size="sm" onClick={handleRequestExit}>
                Quit
              </Button>
            </div>
          </div>
          <div className="mx-auto max-w-2xl px-4 pb-2 sm:px-6">
            <ProgressBar
              value={headerProgress}
              max={100}
              label="Quiz progress"
              tone={phase === 'results' ? 'emerald' : 'accent'}
            />
          </div>
        </header>
      }
    >
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="truncate text-xs font-semibold text-muted">
            {subject.shortName} · M{mod.number} · {mod.title}
          </p>
        </div>

        <h1 className="sr-only">
          {MODE_LABELS[mode]} quiz for {mod.title}
        </h1>

        {phase === 'generating' && (
          <div className="flex min-h-[45dvh] flex-col items-center justify-center gap-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--hue-indigo)_16%,var(--surface))] text-accent">
              <Sparkles className="h-8 w-8 animate-pulse" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-lg font-bold text-fg">Building your quiz…</p>
              <p role="status" aria-live="polite" className="text-sm text-muted">
                {GEN_MESSAGES[genLineIdx]}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={handleConfirmQuit}>
              Cancel
            </Button>
          </div>
        )}

        {phase === 'error' && errorCode && (
          <ErrorState
            title="Could not run quiz"
            description={AI_ERROR_MESSAGES[errorCode] || 'Something went wrong. Please retry.'}
            actions={
              <>
                {keyOrModelError ? (
                  <Link
                    to="/settings"
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent-solid px-5 py-2.5 text-base font-semibold text-accent-on-solid hover:bg-[var(--accent-hover)]"
                  >
                    Open Settings
                  </Link>
                ) : (
                  <Button variant="primary" disabled={!online && errorCode === 'OFFLINE'} onClick={startGeneration}>
                    Retry
                  </Button>
                )}
                <Link
                  to={`/subject/${mod.subjectCode}/module/${mod.number}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-surface-2 px-4 py-2 text-base font-semibold text-fg hover:border-accent/40"
                >
                  Back to module
                </Link>
              </>
            }
          />
        )}

        {(phase === 'active' || phase === 'grading') && mode === 'mcq' && mcqQuiz && mcqQuiz.questions[mcqIdx] && (
          <McqCard
            question={mcqQuiz.questions[mcqIdx]!}
            index={mcqIdx}
            total={mcqTotal}
            selectedIndex={mcqSelected[mcqIdx] ?? null}
            submitted={Boolean(mcqSubmitted[mcqIdx])}
            onSelect={(optIdx) => {
              setMcqSelected((prev) => prev.map((v, i) => (i === mcqIdx ? optIdx : v)));
            }}
            onSubmit={() => {
              setMcqSubmitted((prev) => prev.map((v, i) => (i === mcqIdx ? true : v)));
            }}
            onNext={() => {
              if (mcqIdx < mcqTotal - 1) {
                setMcqIdx((i) => i + 1);
              } else {
                setPhase('results');
              }
            }}
          />
        )}

        {(phase === 'active' || phase === 'grading') && mode === 'math' && mathProblem && (
          <MathCard
            problem={mathProblem}
            grading={phase === 'grading'}
            result={gradeResult}
            online={online}
            onSubmit={(ans, wrk) => {
              void handleMathSubmit(ans, wrk);
            }}
            onFinish={() => setPhase('results')}
          />
        )}

        {(phase === 'active' || phase === 'grading') && mode === 'viva' && vivaQuestion && (
          <VivaCard
            question={vivaQuestion}
            grading={phase === 'grading'}
            result={gradeResult}
            online={online}
            onSubmit={(ans) => {
              void handleVivaSubmit(ans);
            }}
            onFinish={() => setPhase('results')}
          />
        )}

        {phase === 'results' && (
          <ResultsScreen
            module={mod}
            score={resultScore}
            maxScore={resultMax}
            weakTopics={weakTopics}
            reviewItems={reviewItems}
            onTryAgain={startGeneration}
          />
        )}
      </div>

      <Dialog
        open={quitOpen}
        onClose={() => setQuitOpen(false)}
        title="Quit this quiz?"
        description="Your current answers won't be saved."
      >
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setQuitOpen(false)}>
            Keep studying
          </Button>
          <Button variant="danger" onClick={handleConfirmQuit}>
            Quit quiz
          </Button>
        </div>
      </Dialog>
    </AppShell>
  );
}
