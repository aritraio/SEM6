import { Calculator, ChevronRight, KeyRound, ListChecks, MessageSquareText } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Sheet } from '@/components/ui/Sheet';
import { hasKey } from '@/services/apiKeyStore';
import type { ModuleMeta, QuizMode } from '@/types';

const MODE_OPTIONS: readonly {
  mode: QuizMode;
  title: string;
  description: string;
  icon: typeof ListChecks;
}[] = [
  {
    mode: 'mcq',
    title: 'MCQ',
    description: '10 questions · instant explanations',
    icon: ListChecks,
  },
  {
    mode: 'math',
    title: 'Numerical',
    description: 'Worked problem · step-by-step grading',
    icon: Calculator,
  },
  {
    mode: 'viva',
    title: 'Viva',
    description: '5-mark written answer · rubric feedback',
    icon: MessageSquareText,
  },
];

export interface ModeChooserSheetProps {
  open: boolean;
  onClose: () => void;
  module: ModuleMeta;
}

export function ModeChooserSheet({ open, onClose, module }: ModeChooserSheetProps) {
  const navigate = useNavigate();
  const keySaved = hasKey();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Practice this module"
      subtitle={`AI-generated from M${module.number}: ${module.title}`}
    >
      <div className="space-y-3">
        <p className="text-sm text-muted">
          Questions are generated strictly from this module&apos;s notes using your Gemini API key.
        </p>

        <div className="space-y-2.5">
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => {
                  onClose();
                  navigate(`/quiz/${module.subjectCode}/${module.number}?mode=${opt.mode}`);
                }}
                className="flex min-h-16 w-full items-center gap-3.5 rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-left transition-colors hover:border-accent/40 hover:bg-surface-2"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--hue-indigo)_14%,var(--surface))] text-accent">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold text-fg">{opt.title}</span>
                  <span className="block text-sm text-muted">{opt.description}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {!keySaved && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-sm text-muted">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <p className="min-w-0 flex-1">
              No API key yet — you can add one in{' '}
              <Link to="/settings" onClick={onClose} className="font-semibold text-accent underline">
                Settings
              </Link>
              .
            </p>
          </div>
        )}
      </div>
    </Sheet>
  );
}
