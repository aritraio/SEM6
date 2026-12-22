import { describe, expect, it } from 'vitest';
import { getModule } from '@/data/curriculum';
import type { MathProblem, McqQuestion } from '@/types';
import { buildMcqPrompts, cleanModuleContent } from './prompts';
import { checkMathAnswerDeterministically, normalizeAnswer, shuffleMcqOptions } from './quizService';

describe('prompts and quizService helpers', () => {
  const mod = getModule('BCA60117', 3)!;

  it('strips directive wrapper lines while preserving study content and metadata', () => {
    const raw = `# Module 3: Cryptography\n\n:::formula{title="RSA"}\n$$n = pq$$\n:::\n\nBody text.`;
    const cleaned = cleanModuleContent(raw);
    expect(cleaned).not.toContain(':::formula');
    expect(cleaned).toContain('$$n = pq$$');
    expect(cleaned).toContain('Body text.');

    const built = buildMcqPrompts(mod, raw);
    expect(built.userPrompt).toContain('Module 3: Cryptography');
    expect(built.userPrompt).toContain('Body text.');
    expect(built.systemInstruction).toContain('BCA60117');
  });

  it('shuffles MCQ options and remaps correctIndex accurately', () => {
    const q: McqQuestion = {
      id: 'q1',
      question: 'Which key signs?',
      options: ['Sender private key', 'Sender public key', 'Receiver public key', 'Random hash'],
      correctIndex: 0,
      explanation: 'Private key signs.',
      syllabusTopic: 'RSA signature',
      difficulty: 'easy',
    };
    const shuffled = shuffleMcqOptions(q, () => 0.5);
    expect(shuffled.options[shuffled.correctIndex]).toBe('Sender private key');
    expect(new Set(shuffled.options).size).toBe(4);
  });

  it('normalizes answers and checks numeric tolerance deterministically', () => {
    expect(normalizeAnswer(' INR 1,200 ')).toBe('1200');
    expect(normalizeAnswer('−18')).toBe('-18');

    const problem: MathProblem = {
      problem: 'Find n',
      marks: 5,
      hint: 'Multiply primes',
      expectedSteps: ['n = 61 * 53'],
      finalAnswer: '3233',
      acceptedAnswers: ['n=3233'],
      tolerance: 0.01,
      unit: '',
      solution: 'n = 3233',
    };
    expect(checkMathAnswerDeterministically(problem, '3,233')).toBe(true);
    expect(checkMathAnswerDeterministically(problem, 'n = 3233')).toBe(true);
    expect(checkMathAnswerDeterministically(problem, '3233.005')).toBe(true);
    expect(checkMathAnswerDeterministically(problem, '3200')).toBe(false);
    expect(checkMathAnswerDeterministically(problem, '')).toBe(false);
  });
});
