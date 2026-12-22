import { GradeResultSchema, VivaQuestionSchema } from '@/lib/schema';
import type { GradeResult, ProjectData, VivaQuestion } from '@/types';
import { generateJson, type ClientDeps } from './geminiClient';
import { buildProjectVivaGradePrompts, buildProjectVivaPrompts } from './prompts';
import { GRADE_RESULT_RESPONSE_SCHEMA, VIVA_QUESTION_RESPONSE_SCHEMA } from './quizService';

export async function generateProjectVivaQuestion(
  project: ProjectData,
  round: string,
  model: string,
  signal?: AbortSignal,
  deps?: ClientDeps,
): Promise<VivaQuestion> {
  const { systemInstruction, userPrompt } = buildProjectVivaPrompts(project, round);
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

export async function gradeProjectVivaAnswer(
  project: ProjectData,
  round: string,
  question: VivaQuestion,
  studentAnswer: string,
  model: string,
  signal?: AbortSignal,
  deps?: ClientDeps,
): Promise<GradeResult> {
  const { systemInstruction, userPrompt } = buildProjectVivaGradePrompts(
    project,
    round,
    question,
    studentAnswer,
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
