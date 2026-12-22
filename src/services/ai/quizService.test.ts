import { describe, expect, it } from 'vitest';
import { getModule } from '@/data/curriculum';
import {
  buildAttemptModuleId,
  formatCountdown,
  formatModulesShort,
  parseModuleNumbers,
  parseQuestionCount,
  parseQuestionTime,
  resolveAttemptModules,
} from '@/lib/quizConfig';
import type { MathProblem, McqQuestion } from '@/types';
import { buildMcqPrompts, cleanModuleContent } from './prompts';
import { checkMathAnswerDeterministically, normalizeAnswer, shuffleMcqOptions } from './quizService';

describe('prompts and quizService helpers', () => {
  const mod = getModule('BCA60117', 3)!;
  const mod1 = getModule('BCA60117', 1)!;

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
    expect(built.systemInstruction).toContain('exactly 10 MCQs');
  });

  it('builds multi-module MCQ prompts with balanced distribution and custom count', () => {
    const built = buildMcqPrompts(
      [mod1, mod],
      ['Intro to cyber security content.', 'RSA cryptography content.'],
      15,
    );
    expect(built.systemInstruction).toContain('exactly 15 MCQs');
    expect(built.systemInstruction).toContain('evenly across all selected modules (M1, M3)');
    expect(built.userPrompt).toContain('<modules>');
    expect(built.userPrompt).toContain('<module number="1"');
    expect(built.userPrompt).toContain('<module number="3"');
    expect(built.userPrompt).toContain('Intro to cyber security content.');
    expect(built.userPrompt).toContain('RSA cryptography content.');
  });

  it('parses quiz config query parameters and formats multi-module IDs', () => {
    expect(parseQuestionCount(null)).toBe(10);
    expect(parseQuestionCount('5')).toBe(5);
    expect(parseQuestionCount('15')).toBe(15);
    expect(parseQuestionCount('20')).toBe(20);
    expect(parseQuestionCount('25')).toBe(10);

    expect(parseQuestionTime(null)).toBe(90);
    expect(parseQuestionTime('60')).toBe(60);
    expect(parseQuestionTime('120')).toBe(120);
    expect(parseQuestionTime('45')).toBe(90);

    expect(parseModuleNumbers('3,1,3')).toEqual([1, 3]);
    expect(parseModuleNumbers('1,9')).toBeNull();
    expect(parseModuleNumbers('')).toBeNull();

    expect(buildAttemptModuleId([mod])).toBe('BCA60117/m3');
    expect(buildAttemptModuleId([mod, mod1])).toBe('BCA60117/m1,m3');
    expect(resolveAttemptModules('BCA60117/m1,m3').map((m) => m.number)).toEqual([1, 3]);
    expect(formatModulesShort([mod1, mod])).toBe('M1, M3');
    expect(formatCountdown(90)).toBe('1:30');
    expect(formatCountdown(9)).toBe('0:09');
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
