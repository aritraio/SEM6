import { BookOpen, Sparkles } from 'lucide-react';
import { useRef, useState } from 'react';
import { ApiKeyBanner } from '@/components/quiz/ApiKeyBanner';
import { VivaCard } from '@/components/quiz/VivaCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { useSettings } from '@/context/SettingsContext';
import { useOnline } from '@/hooks/useOnline';
import { cn } from '@/lib/cn';
import { MAX_VIVA_SESSIONS } from '@/lib/constants';
import { AI_ERROR_MESSAGES, AiError, type AiErrorCode } from '@/services/ai/geminiClient';
import {
  generateProjectVivaQuestion,
  gradeProjectVivaAnswer,
} from '@/services/ai/vivaService';
import { hasKey } from '@/services/apiKeyStore';
import type { GradeResult, ProjectData, VivaQuestion, VivaSessionEntry } from '@/types';

const ROUNDS = [
  'Synopsis',
  'Architecture',
  'Implementation',
  'Testing & QA',
  'External Viva',
] as const;

const STATIC_VIVA_KIT = [
  {
    q: 'Why did you choose this problem statement, and who benefits from it?',
    tip: 'Lead with the concrete gap in existing manual/legacy workflows, name the target users, and quantify expected impact in 2 sentences.',
  },
  {
    q: 'Walk us through your system architecture and database schema.',
    tip: 'State each layer (client, API/service, database), explain primary/foreign keys and normalization (1NF–3NF), and mention why you picked SQL vs NoSQL.',
  },
  {
    q: 'Why did you pick this tech stack over alternatives?',
    tip: 'Compare at least one alternative honestly (e.g., REST vs GraphQL, React vs plain JS) using team familiarity, performance, and deployment ease.',
  },
  {
    q: 'What was the hardest bug or technical challenge, and how did you fix it?',
    tip: 'Use STAR: Situation → Task → Debugging steps/root cause → Verified fix. Examiners love real debugging stories.',
  },
  {
    q: 'How did you test the project? What edge cases did you cover?',
    tip: 'Distinguish unit, integration, and manual/E2E tests. Mention invalid input, empty states, offline/network errors, and boundary values.',
  },
  {
    q: 'What security and privacy risks apply to your application?',
    tip: 'Cover input validation, injection/XSS prevention, auth/session handling, HTTPS, secrets management, and least-privilege data storage.',
  },
  {
    q: 'What was your individual contribution to the team?',
    tip: 'Name specific modules, commits, diagrams, or test suites you owned — avoid saying "we did everything together".',
  },
  {
    q: 'What are the current limitations and realistic future enhancements?',
    tip: 'Own 2 real limitations honestly (e.g., scale limits, missing role) and pair each with a practical next milestone.',
  },
] as const;

export function VivaPrep({
  project,
  onUpdate,
  onFlush,
}: {
  project: ProjectData;
  onUpdate: (updater: (prev: ProjectData) => ProjectData) => void;
  onFlush: () => void;
}) {
  const { model } = useSettings();
  const online = useOnline();

  const [round, setRound] = useState<string>(ROUNDS[0]);
  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [errorCode, setErrorCode] = useState<AiErrorCode | null>(null);
  const [question, setQuestion] = useState<VivaQuestion | null>(null);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const keySaved = hasKey();
  const canGenerate = keySaved && online && !generating && !grading;

  const handleGenerate = async () => {
    if (!canGenerate) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorCode(null);
    setQuestion(null);
    setGrade(null);
    setGenerating(true);

    try {
      const q = await generateProjectVivaQuestion(project, round, model, controller.signal);
      if (controller.signal.aborted) return;
      setQuestion(q);
    } catch (err) {
      if (controller.signal.aborted) return;
      setErrorCode(err instanceof AiError ? err.code : 'BAD_RESPONSE');
    } finally {
      if (!controller.signal.aborted) setGenerating(false);
    }
  };

  const handleSubmitAnswer = async (answer: string) => {
    if (!question || !online) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorCode(null);
    setGrading(true);
    try {
      const graded = await gradeProjectVivaAnswer(
        project,
        round,
        question,
        answer,
        model,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setGrade(graded);

      const entry: VivaSessionEntry = {
        id: `viva-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        round,
        score: graded.score,
        maxScore: graded.maxScore,
        question: question.question,
        answer,
        feedback: graded.feedback,
        modelAnswer: graded.modelAnswer,
        missingPoints: graded.missingKeywords,
        whatWentWell: graded.whatWentWell,
      };
      onUpdate((prev) => ({
        ...prev,
        vivaSessions: [entry, ...prev.vivaSessions].slice(0, MAX_VIVA_SESSIONS),
      }));
      onFlush();
    } catch (err) {
      if (controller.signal.aborted) return;
      setErrorCode(err instanceof AiError ? err.code : 'BAD_RESPONSE');
    } finally {
      if (!controller.signal.aborted) setGrading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Static offline kit */}
      <section aria-labelledby="static-viva-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
          <h2 id="static-viva-heading" className="text-base font-bold text-fg">
            Offline BCA Viva Kit
          </h2>
          <Badge variant="success">Always available</Badge>
        </div>
        <div className="space-y-2">
          {STATIC_VIVA_KIT.map((item, idx) => (
            <details
              key={item.q}
              className="rounded-2xl border border-line bg-surface px-4 py-3"
            >
              <summary className="min-h-11 cursor-pointer list-none flex items-center text-sm font-semibold text-fg">
                <span>
                  {idx + 1}. {item.q}
                </span>
              </summary>
              <p className="mt-2 border-t border-line pt-2.5 text-sm leading-relaxed text-muted">
                {item.tip}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* AI Viva Simulator */}
      <section aria-labelledby="ai-viva-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-accent" aria-hidden="true" />
          <h2 id="ai-viva-heading" className="text-base font-bold text-fg">
            AI Viva Simulator
          </h2>
        </div>

        <ApiKeyBanner />

        <Card className="space-y-4">
          <p className="text-xs text-muted">
            Only your project title, problem statement, objectives, tech stack, and team roles are
            sent to Gemini — never personal contact details.
          </p>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Viva round">
            {ROUNDS.map((r) => {
              const active = round === r;
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRound(r)}
                  className={cn(
                    'min-h-10 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'border-accent bg-accent-solid text-accent-on-solid'
                      : 'border-line bg-surface-2 text-fg hover:border-accent/40',
                  )}
                >
                  {r}
                </button>
              );
            })}
          </div>

          <Button
            variant="primary"
            loading={generating}
            disabled={!canGenerate}
            onClick={() => {
              void handleGenerate();
            }}
          >
            {generating ? 'Generating question…' : question ? 'New question' : 'Ask viva question'}
          </Button>

          {!online && (
            <p className="text-xs text-warning">
              You&apos;re offline — use the Offline BCA Viva Kit above while disconnected.
            </p>
          )}
        </Card>

        {errorCode && (
          <ErrorState
            title="Could not run viva simulator"
            description={AI_ERROR_MESSAGES[errorCode] || 'Please try again.'}
            actions={
              <Button
                variant="secondary"
                disabled={!canGenerate}
                onClick={() => {
                  void handleGenerate();
                }}
              >
                Retry
              </Button>
            }
          />
        )}

        {question && (
          <VivaCard
            key={question.question}
            question={question}
            grading={grading}
            result={grade}
            online={online}
            finishLabel="Next question"
            onSubmit={(ans) => {
              void handleSubmitAnswer(ans);
            }}
            onFinish={() => {
              void handleGenerate();
            }}
          />
        )}

        {project.vivaSessions.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
              Saved viva practice ({project.vivaSessions.length})
            </h3>
            {project.vivaSessions.map((entry) => (
              <details
                key={entry.id}
                className="rounded-2xl border border-line bg-surface px-4 py-3"
              >
                <summary className="min-h-11 cursor-pointer list-none flex items-center justify-between gap-2 text-sm font-semibold text-fg">
                  <span className="min-w-0 truncate">{entry.question}</span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge variant="neutral">{entry.round}</Badge>
                    {entry.score !== undefined && entry.maxScore !== undefined && (
                      <Badge variant="accent">
                        {entry.score}/{entry.maxScore}
                      </Badge>
                    )}
                  </div>
                </summary>
                <div className="mt-2.5 space-y-2 border-t border-line pt-2.5 text-sm [overflow-wrap:anywhere]">
                  {entry.answer && (
                    <p className="text-muted">
                      <span className="font-semibold text-fg">Your answer:</span> {entry.answer}
                    </p>
                  )}
                  {entry.feedback && (
                    <p className="text-fg">
                      <span className="font-semibold">Feedback:</span> {entry.feedback}
                    </p>
                  )}
                  {entry.missingPoints && entry.missingPoints.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {entry.missingPoints.map((pt) => (
                        <Badge key={pt} variant="danger">
                          {pt}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {entry.modelAnswer && (
                    <p className="text-muted">
                      <span className="font-semibold text-fg">Model answer:</span>{' '}
                      {entry.modelAnswer}
                    </p>
                  )}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
