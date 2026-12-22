import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProgressProvider } from '@/context/ProgressContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { ToastProvider } from '@/context/ToastContext';
import { getModule } from '@/data/curriculum';
import { removeKey, saveKey } from '@/services/apiKeyStore';
import type { GradeResult, MathProblem, McqQuestion, VivaQuestion } from '@/types';
import { MathCard } from './MathCard';
import { McqCard } from './McqCard';
import { ResultsScreen } from './ResultsScreen';
import { VivaCard } from './VivaCard';
import QuizLauncherPage from '@/pages/QuizLauncherPage';

const sampleMcq: McqQuestion = {
  id: 'q1',
  question: 'Which property ensures data is not altered in transit?',
  options: ['Confidentiality', 'Integrity', 'Availability', 'Non-repudiation'],
  correctIndex: 1,
  explanation: 'Integrity ensures data remains unaltered during transmission or storage.',
  syllabusTopic: 'CIA triad',
  difficulty: 'easy',
};

const sampleMath: MathProblem = {
  problem: 'Compute $3^2 \\bmod 7$.',
  marks: 4,
  hint: 'Square 3 first, then divide by 7.',
  expectedSteps: ['Compute 3 squared = 9', 'Take remainder mod 7 = 2'],
  finalAnswer: '2',
  acceptedAnswers: ['2'],
  tolerance: 0,
  unit: '',
  solution: '$$3^2 = 9 \\equiv 2 \\pmod{7}$$',
};

const sampleViva: VivaQuestion = {
  question: 'Explain the role of the IT Act, 2000 in Indian e-commerce.',
  marks: 5,
  keyPoints: ['Legal recognition of electronic records', 'Digital signatures'],
  rubric: ['3 marks legal framework', '2 marks digital signatures'],
  modelAnswer: 'The IT Act, 2000 gives legal validity to electronic contracts and digital signatures.',
};

const sampleGrade: GradeResult = {
  verdict: 'partially_correct',
  score: 3,
  maxScore: 5,
  feedback: 'Good start on electronic records; add digital signatures.',
  whatWentWell: ['Mentioned electronic records'],
  missingKeywords: ['Digital signatures'],
  modelAnswer: sampleViva.modelAnswer,
  tips: ['Cite Section 4 and Section 5.'],
};

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <MemoryRouter>
      <SettingsProvider>
        <ProgressProvider>
          <ToastProvider>{ui}</ToastProvider>
        </ProgressProvider>
      </SettingsProvider>
    </MemoryRouter>,
  );
}

describe('Quiz UI components', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    removeKey();
  });

  it('McqCard enforces radio selection before submit and shows explanation after submit', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onSubmit = vi.fn();
    const onNext = vi.fn();

    const { rerender } = render(
      <McqCard
        question={sampleMcq}
        index={0}
        total={5}
        selectedIndex={null}
        submitted={false}
        onSelect={onSelect}
        onSubmit={onSubmit}
        onNext={onNext}
      />,
    );

    const submit = screen.getByRole('button', { name: 'Submit answer' });
    expect(submit).toBeDisabled();

    await user.click(screen.getByRole('radio', { name: /Integrity/ }));
    expect(onSelect).toHaveBeenCalledWith(1);

    rerender(
      <McqCard
        question={sampleMcq}
        index={0}
        total={5}
        selectedIndex={1}
        submitted={false}
        onSelect={onSelect}
        onSubmit={onSubmit}
        onNext={onNext}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Submit answer' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);

    rerender(
      <McqCard
        question={sampleMcq}
        index={4}
        total={5}
        selectedIndex={1}
        submitted
        onSelect={onSelect}
        onSubmit={onSubmit}
        onNext={onNext}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText(/Integrity ensures data remains unaltered/)).toBeInTheDocument();
    });
    expect(screen.getByText('Correct')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'See results' }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('MathCard toggles hint, requires final answer, and submits working', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onFinish = vi.fn();

    render(
      <MathCard
        problem={sampleMath}
        grading={false}
        result={null}
        online
        onSubmit={onSubmit}
        onFinish={onFinish}
      />,
    );

    const submit = screen.getByRole('button', { name: 'Submit answer' });
    expect(submit).toBeDisabled();

    const hintBtn = screen.getByRole('button', { name: 'Show hint' });
    expect(hintBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(hintBtn);
    expect(hintBtn).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => {
      expect(screen.getByText(/Square 3 first/)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Your working/), '3*3 = 9');
    await user.type(screen.getByLabelText(/Final answer/), '2');
    expect(submit).toBeEnabled();

    await user.click(submit);
    expect(onSubmit).toHaveBeenCalledWith('2', '3*3 = 9');
  });

  it('VivaCard blocks submit below 20 non-whitespace chars and renders GradingResult', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onFinish = vi.fn();

    const { rerender } = render(
      <VivaCard
        question={sampleViva}
        grading={false}
        result={null}
        online
        onSubmit={onSubmit}
        onFinish={onFinish}
      />,
    );

    const submit = screen.getByRole('button', { name: 'Submit answer' });
    const textarea = screen.getByLabelText('Your answer');
    expect(submit).toBeDisabled();

    await user.type(textarea, 'Too short answer');
    expect(submit).toBeDisabled();
    expect(screen.getByText(/4 more/)).toBeInTheDocument();

    await user.type(textarea, ' with extra syllabus details.');
    expect(submit).toBeEnabled();
    await user.click(submit);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    rerender(
      <VivaCard
        question={sampleViva}
        grading={false}
        result={sampleGrade}
        online
        onSubmit={onSubmit}
        onFinish={onFinish}
      />,
    );

    expect(screen.getByText('Partially correct')).toBeInTheDocument();
    expect(screen.getByText('3/5')).toBeInTheDocument();
    expect(screen.getByText('Digital signatures')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'See summary' }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('ResultsScreen shows headline bands, weak topics, and AI disclaimer', () => {
    const mod = getModule('BCA60117', 3)!;
    const { rerender } = renderWithProviders(
      <ResultsScreen
        module={mod}
        score={4}
        maxScore={5}
        weakTopics={['RSA']}
        reviewItems={[]}
        onTryAgain={vi.fn()}
      />,
    );
    expect(screen.getByText('Nice work!')).toBeInTheDocument();
    expect(screen.getByText('RSA')).toBeInTheDocument();
    expect(screen.getByText(/AI-generated practice/)).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <SettingsProvider>
          <ProgressProvider>
            <ToastProvider>
              <ResultsScreen
                module={mod}
                score={3}
                maxScore={5}
                weakTopics={[]}
                reviewItems={[]}
                onTryAgain={vi.fn()}
              />
            </ToastProvider>
          </ProgressProvider>
        </SettingsProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText('Almost there')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <SettingsProvider>
          <ProgressProvider>
            <ToastProvider>
              <ResultsScreen
                module={mod}
                score={1}
                maxScore={5}
                weakTopics={[]}
                reviewItems={[]}
                onTryAgain={vi.fn()}
              />
            </ToastProvider>
          </ProgressProvider>
        </SettingsProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText('Keep practising')).toBeInTheDocument();
  });

  it('QuizLauncherPage disables Start and shows Settings banner without key, enables with key', () => {
    const { unmount } = renderWithProviders(<QuizLauncherPage />);
    expect(screen.getByText(/Add your Gemini API key to start practicing/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start quiz/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    unmount();

    saveKey('test-fake-gemini-key-0123456789', true);
    renderWithProviders(<QuizLauncherPage />);
    expect(screen.getByText(/Key saved/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start quiz/ })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });

  it('QuizLauncherPage supports multi-module toggle, Select all, question count (5/10/15/20), and timer (60/90/120)', async () => {
    const user = userEvent.setup();
    saveKey('test-fake-gemini-key-0123456789', true);
    renderWithProviders(<QuizLauncherPage />);

    // Default count = 10 and default timer = 90s
    expect(screen.getByRole('radio', { name: '10' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: '90s' })).toHaveAttribute('aria-checked', 'true');

    // All 4 count options and 3 timer options exist
    for (const label of ['5', '10', '15', '20', '60s', '90s', '120s']) {
      expect(screen.getByRole('radio', { name: label })).toBeInTheDocument();
    }

    // Cannot deselect the last remaining module (M1 starts selected)
    const m1 = screen.getByRole('button', { name: /^M1/ });
    const m3 = screen.getByRole('button', { name: /^M3/ });
    expect(m1).toHaveAttribute('aria-pressed', 'true');
    await user.click(m1);
    expect(m1).toHaveAttribute('aria-pressed', 'true');

    // Toggle multiple modules on and off
    await user.click(m3);
    expect(m3).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Selected \(2\):/)).toBeInTheDocument();

    // Select all then reset to Only M1
    await user.click(screen.getByRole('button', { name: 'Select all' }));
    expect(screen.getByText(/All 5 modules/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Only M1' }));
    expect(screen.getByRole('button', { name: /^M1/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /^M3/ })).toHaveAttribute('aria-pressed', 'false');

    // Select 20 questions and 60s timer
    await user.click(screen.getByRole('radio', { name: '20' }));
    await user.click(screen.getByRole('radio', { name: '60s' }));
    expect(
      screen.getByText('20 multiple-choice questions with instant explanations (60s each).'),
    ).toBeInTheDocument();
  });

  it('McqCard shows timeout feedback when unanswered', () => {
    render(
      <McqCard
        question={sampleMcq}
        index={0}
        total={10}
        selectedIndex={null}
        submitted
        timedOut
        onSelect={vi.fn()}
        onSubmit={vi.fn()}
        onNext={vi.fn()}
      />,
    );
    expect(screen.getByText(/Time's up · No answer selected/)).toBeInTheDocument();
  });

  it('ResultsScreen shows combined scope and subject link for multi-module sessions', () => {
    const mod1 = getModule('BCA60117', 1)!;
    const mod3 = getModule('BCA60117', 3)!;
    renderWithProviders(
      <ResultsScreen
        module={mod1}
        modules={[mod1, mod3]}
        score={8}
        maxScore={10}
        weakTopics={[]}
        reviewItems={[]}
        onTryAgain={vi.fn()}
      />,
    );
    expect(screen.getByText('BCA60117 · M1, M3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to subject' })).toHaveAttribute(
      'href',
      '/subject/BCA60117',
    );
  });
});
