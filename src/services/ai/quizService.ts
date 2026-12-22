import { DEFAULT_QUESTION_COUNT } from '@/lib/constants';
import {
  createMcqQuizSchema,
  GradeResultSchema,
  MathProblemSchema,
  VivaQuestionSchema,
} from '@/lib/schema';
import type {
  GradeResult,
  MathProblem,
  McqQuestion,
  McqQuiz,
  ModuleMeta,
  VivaQuestion,
} from '@/types';
import { AiError, generateJson, testConnection, type ClientDeps } from './geminiClient';
import {
  buildMathGradePrompts,
  buildMathPrompts,
  buildMcqPrompts,
  buildVivaGradePrompts,
  buildVivaPrompts,
} from './prompts';

export const MCQ_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['questions'],
  properties: {
    questions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'syllabusTopic', 'difficulty'],
        properties: {
          id: { type: 'STRING' },
          question: { type: 'STRING' },
          options: { type: 'ARRAY', items: { type: 'STRING' } },
          correctIndex: { type: 'INTEGER' },
          explanation: { type: 'STRING' },
          syllabusTopic: { type: 'STRING' },
          difficulty: { type: 'STRING', enum: ['easy', 'medium', 'hard'] },
        },
      },
    },
  },
};

export const MATH_PROBLEM_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['problem', 'marks', 'hint', 'expectedSteps', 'finalAnswer', 'acceptedAnswers', 'tolerance', 'unit', 'solution'],
  properties: {
    problem: { type: 'STRING' },
    marks: { type: 'INTEGER' },
    hint: { type: 'STRING' },
    expectedSteps: { type: 'ARRAY', items: { type: 'STRING' } },
    finalAnswer: { type: 'STRING' },
    acceptedAnswers: { type: 'ARRAY', items: { type: 'STRING' } },
    tolerance: { type: 'NUMBER' },
    unit: { type: 'STRING' },
    solution: { type: 'STRING' },
  },
};

export const VIVA_QUESTION_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['question', 'marks', 'keyPoints', 'rubric', 'modelAnswer'],
  properties: {
    question: { type: 'STRING' },
    marks: { type: 'INTEGER' },
    keyPoints: { type: 'ARRAY', items: { type: 'STRING' } },
    rubric: { type: 'ARRAY', items: { type: 'STRING' } },
    modelAnswer: { type: 'STRING' },
    whyAsked: { type: 'STRING' },
    followUps: { type: 'ARRAY', items: { type: 'STRING' } },
  },
};

export const GRADE_RESULT_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['verdict', 'score', 'maxScore', 'feedback'],
  properties: {
    verdict: { type: 'STRING', enum: ['correct', 'partially_correct', 'incorrect'] },
    score: { type: 'NUMBER' },
    maxScore: { type: 'NUMBER' },
    feedback: { type: 'STRING' },
    whatWentWell: { type: 'ARRAY', items: { type: 'STRING' } },
    mistakes: { type: 'ARRAY', items: { type: 'STRING' } },
    missingKeywords: { type: 'ARRAY', items: { type: 'STRING' } },
    stepsReview: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['step', 'status', 'comment'],
        properties: {
          step: { type: 'STRING' },
          status: { type: 'STRING', enum: ['ok', 'partial', 'missing'] },
          comment: { type: 'STRING' },
        },
      },
    },
    modelAnswer: { type: 'STRING' },
    tips: { type: 'ARRAY', items: { type: 'STRING' } },
  },
};

/** Fisher-Yates shuffle that accurately remaps `correctIndex`. */
export function shuffleMcqOptions(
  question: McqQuestion,
  rng: () => number = Math.random,
): McqQuestion {
  const indexed = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.correctIndex,
  }));
  for (let i = indexed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = indexed[i]!;
    indexed[i] = indexed[j]!;
    indexed[j] = tmp;
  }
  const newCorrect = indexed.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
  return {
    ...question,
    options: [
      indexed[0]!.text,
      indexed[1]!.text,
      indexed[2]!.text,
      indexed[3]!.text,
    ],
    correctIndex: newCorrect,
  };
}

export function normalizeAnswer(raw: string): string {
  return raw
    .normalize('NFKC')
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/\bINR\b/gi, '')
    .replace(/[₹$,]/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function parseNumericAnswer(raw: string): number | null {
  const norm = normalizeAnswer(raw).replace(/%$/, '');
  if (!/^-?\d+(?:\.\d+)?$/.test(norm)) return null;
  const val = Number(norm);
  return Number.isFinite(val) ? val : null;
}

/** Deterministic exact/tolerance check for math final answers (zero AI cost). */
export function checkMathAnswerDeterministically(
  problem: MathProblem,
  studentAnswer: string,
): boolean {
  const normStudent = normalizeAnswer(studentAnswer);
  if (!normStudent) return false;

  const candidates = [problem.finalAnswer, ...problem.acceptedAnswers];
  const normCandidates = candidates.map(normalizeAnswer).filter(Boolean);
  if (normCandidates.includes(normStudent)) {
    return true;
  }

  const sNum = parseNumericAnswer(studentAnswer);
  const eNum = parseNumericAnswer(problem.finalAnswer);
  if (sNum !== null && eNum !== null) {
    const allowed = Math.max(problem.tolerance, Math.abs(eNum) * 1e-6);
    if (Math.abs(sNum - eNum) <= allowed) {
      return true;
    }
  }

  return false;
}

export async function generateMcqQuiz(
  modules: ModuleMeta | readonly ModuleMeta[],
  contents: string | readonly string[],
  model: string,
  questionCount: number = DEFAULT_QUESTION_COUNT,
  signal?: AbortSignal,
  deps?: ClientDeps,
): Promise<McqQuiz> {
  const { systemInstruction, userPrompt } = buildMcqPrompts(modules, contents, questionCount);
  const schema = createMcqQuizSchema(questionCount);
  const maxOutputTokens = Math.min(16_384, Math.max(4096, questionCount * 600 + 2048));
  const timeoutMs = questionCount >= 15 ? 90_000 : questionCount >= 10 ? 60_000 : 45_000;
  let quiz: McqQuiz;
  try {
    quiz = await generateJson({
      model,
      systemInstruction,
      userPrompt,
      schema,
      responseSchema: MCQ_RESPONSE_SCHEMA,
      maxOutputTokens,
      timeoutMs,
      signal,
      deps,
    });
  } catch (err) {
    // Regenerate once automatically if schema validation failed.
    if (err instanceof AiError && err.code === 'BAD_RESPONSE') {
      quiz = await generateJson({
        model,
        systemInstruction,
        userPrompt,
        schema,
        responseSchema: MCQ_RESPONSE_SCHEMA,
        maxOutputTokens,
        timeoutMs,
        signal,
        deps,
      });
    } else {
      throw err;
    }
  }

  return {
    questions: quiz.questions.map((q, idx) =>
      shuffleMcqOptions({ ...q, id: `q${idx + 1}` }),
    ),
  };
}

export async function generateMathProblem(
  modules: ModuleMeta | readonly ModuleMeta[],
  contents: string | readonly string[],
  model: string,
  signal?: AbortSignal,
  deps?: ClientDeps,
): Promise<MathProblem> {
  const { systemInstruction, userPrompt } = buildMathPrompts(modules, contents);
  return generateJson({
    model,
    systemInstruction,
    userPrompt,
    schema: MathProblemSchema,
    responseSchema: MATH_PROBLEM_RESPONSE_SCHEMA,
    maxOutputTokens: 3072,
    signal,
    deps,
  });
}

export async function generateVivaQuestion(
  modules: ModuleMeta | readonly ModuleMeta[],
  contents: string | readonly string[],
  model: string,
  signal?: AbortSignal,
  deps?: ClientDeps,
): Promise<VivaQuestion> {
  const { systemInstruction, userPrompt } = buildVivaPrompts(modules, contents);
  return generateJson({
    model,
    systemInstruction,
    userPrompt,
    schema: VivaQuestionSchema,
    responseSchema: VIVA_QUESTION_RESPONSE_SCHEMA,
    maxOutputTokens: 3072,
    signal,
    deps,
  });
}

export async function gradeMathAnswer(
  modules: ModuleMeta | readonly ModuleMeta[],
  problem: MathProblem,
  studentAnswer: string,
  studentWorking: string,
  model: string,
  signal?: AbortSignal,
  deps?: ClientDeps,
): Promise<GradeResult> {
  const { systemInstruction, userPrompt } = buildMathGradePrompts(
    modules,
    problem,
    studentAnswer,
    studentWorking,
  );
  return generateJson({
    model,
    systemInstruction,
    userPrompt,
    schema: GradeResultSchema,
    responseSchema: GRADE_RESULT_RESPONSE_SCHEMA,
    maxOutputTokens: 3072,
    signal,
    deps,
  });
}

export async function gradeVivaAnswer(
  modules: ModuleMeta | readonly ModuleMeta[],
  question: VivaQuestion,
  studentAnswer: string,
  model: string,
  signal?: AbortSignal,
  deps?: ClientDeps,
): Promise<GradeResult> {
  const { systemInstruction, userPrompt } = buildVivaGradePrompts(modules, question, studentAnswer);
  return generateJson({
    model,
    systemInstruction,
    userPrompt,
    schema: GradeResultSchema,
    responseSchema: GRADE_RESULT_RESPONSE_SCHEMA,
    maxOutputTokens: 3072,
    signal,
    deps,
  });
}

export { testConnection };
