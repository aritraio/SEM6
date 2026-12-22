import type { MathProblem, ModuleMeta, ProjectData, VivaQuestion } from '@/types';

const MAX_CONTEXT_CHARS = 30_000;

/**
 * Strips directive wrapper lines (`:::formula{...}`, `::::exercise{...}`, `:::`)
 * while preserving readable study content, headings, math, tables, and diagrams as text.
 */
export function cleanModuleContent(raw: string): string {
  return raw
    .split(/\r?\n/)
    .filter((line) => !/^\s*:{3,}[a-z-]*(\{[^}]*\})?\s*$/.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildQuizContext(mod: ModuleMeta, rawContent: string): {
  metadata: string;
  content: string;
  truncated: boolean;
} {
  const cleaned = cleanModuleContent(rawContent);
  let content = cleaned;
  let truncated = false;

  if (cleaned.length > MAX_CONTEXT_CHARS) {
    truncated = true;
    const slice = cleaned.slice(0, MAX_CONTEXT_CHARS);
    const lastHeading = slice.lastIndexOf('\n## ');
    const cutAt = lastHeading > MAX_CONTEXT_CHARS * 0.5 ? lastHeading : slice.lastIndexOf('\n');
    content =
      (cutAt > 0 ? slice.slice(0, cutAt) : slice) +
      '\n\n[Note: Remaining content truncated to stay within context limits.]';
  }

  const metadata = [
    `Course Code: ${mod.subjectCode}`,
    `Module ${mod.number}: ${mod.title}`,
    `Contact Hours: ${mod.hours}H`,
    `Course Outcomes: ${mod.cos.join(', ')}`,
    `Bloom Levels: ${mod.bloomLevels.join(', ')}`,
    `Syllabus Keywords: ${mod.mustCover.join('; ')}`,
  ].join('\n');

  return { metadata, content, truncated };
}

function sharedSystemInstruction(courseLabel: string): string {
  return [
    `You are an examiner for Brainware University BCA Semester VI (${courseLabel}).`,
    'Write questions and grading strictly from the supplied content.',
    'Do not introduce outside facts, tools, or examples absent from the supplied content.',
    'Use clear Indian English at undergraduate exam level.',
    'Use LaTeX $...$ for inline math and $$...$$ for display math when helpful.',
    'Output strictly valid JSON matching the requested schema. No HTML. No Markdown code fences around JSON.',
    'If content is insufficient for a specific detail, choose the closest well-supported concept from the supplied content rather than inventing facts.',
  ].join(' ');
}

export function buildMcqPrompts(mod: ModuleMeta, rawContent: string) {
  const ctx = buildQuizContext(mod, rawContent);
  return {
    systemInstruction:
      sharedSystemInstruction(`${mod.subjectCode}, Module ${mod.number}: ${mod.title}`) +
      ' Create exactly 5 MCQs with 4 unique, plausible options each and 1 unambiguous correct answer. Never use "All of the above" or "None of the above".',
    userPrompt: [
      ctx.metadata,
      '',
      '<module_content>',
      ctx.content,
      '</module_content>',
      '',
      'Generate exactly 5 syllabus-grounded MCQs mixing easy, medium, and hard difficulty.',
      'Return JSON: { "questions": [{ "id": "q1", "question": "...", "options": ["...","...","...","..."], "correctIndex": 0, "explanation": "...", "syllabusTopic": "...", "difficulty": "easy|medium|hard" }] }',
    ].join('\n'),
  };
}

export function buildMathPrompts(mod: ModuleMeta, rawContent: string) {
  const ctx = buildQuizContext(mod, rawContent);
  return {
    systemInstruction:
      sharedSystemInstruction(`${mod.subjectCode}, Module ${mod.number}: ${mod.title}`) +
      ' Create 1 self-contained numerical or calculation problem grounded in the module formulas/examples, with clean solvable numbers and stated rounding.',
    userPrompt: [
      ctx.metadata,
      '',
      '<module_content>',
      ctx.content,
      '</module_content>',
      '',
      'Generate 1 numerical/worked problem (5 marks) with hint, expectedSteps, exact finalAnswer, acceptedAnswers, numeric tolerance (0..0.05), unit, and complete step-by-step solution.',
      'Return JSON matching MathProblem schema.',
    ].join('\n'),
  };
}

export function buildVivaPrompts(mod: ModuleMeta, rawContent: string) {
  const ctx = buildQuizContext(mod, rawContent);
  return {
    systemInstruction:
      sharedSystemInstruction(`${mod.subjectCode}, Module ${mod.number}: ${mod.title}`) +
      ' Write 1 university-style 5-mark viva / structured short-answer question requiring clear concepts and keywords.',
    userPrompt: [
      ctx.metadata,
      '',
      '<module_content>',
      ctx.content,
      '</module_content>',
      '',
      'Generate 1 viva question (5 marks) with keyPoints, rubric points, and a concise modelAnswer.',
      'Return JSON matching VivaQuestion schema.',
    ].join('\n'),
  };
}

export function buildMathGradePrompts(
  mod: ModuleMeta,
  problem: MathProblem,
  studentAnswer: string,
  studentWorking: string,
) {
  return {
    systemInstruction:
      sharedSystemInstruction(`${mod.subjectCode}, Module ${mod.number}: ${mod.title}`) +
      ' Grade fairly using university step-marking. Award partial credit for sound method even if arithmetic slips. Keep feedback concise (<= 150 words).',
    userPrompt: [
      `Problem (${problem.marks} marks): ${problem.problem}`,
      `Expected steps: ${problem.expectedSteps.join(' | ')}`,
      `Final answer: ${problem.finalAnswer}${problem.unit ? ` ${problem.unit}` : ''}`,
      `Model solution: ${problem.solution}`,
      '',
      `<student_working>${studentWorking.trim() || '(none provided)'}</student_working>`,
      `<student_answer>${studentAnswer.trim()}</student_answer>`,
      '',
      `Return GradeResult JSON with maxScore=${problem.marks}, verdict ("correct"|"partially_correct"|"incorrect"), score, feedback, stepsReview[], mistakes[], modelAnswer, and tips[].`,
    ].join('\n'),
  };
}

export function buildVivaGradePrompts(
  mod: ModuleMeta,
  question: VivaQuestion,
  studentAnswer: string,
) {
  return {
    systemInstruction:
      sharedSystemInstruction(`${mod.subjectCode}, Module ${mod.number}: ${mod.title}`) +
      ' Grade fairly on a university rubric. List what went well, missing keywords/points, concise feedback (<= 150 words), tips, and the model answer.',
    userPrompt: [
      `Question (${question.marks} marks): ${question.question}`,
      `Key points: ${question.keyPoints.join('; ')}`,
      `Rubric: ${question.rubric.join('; ')}`,
      `Model answer: ${question.modelAnswer}`,
      '',
      `<student_answer>${studentAnswer.trim()}</student_answer>`,
      '',
      `Return GradeResult JSON with maxScore=${question.marks}, verdict, score, feedback, whatWentWell[], missingKeywords[], modelAnswer, and tips[].`,
    ].join('\n'),
  };
}

/**
 * Strips contact details / private notes — sends ONLY non-personal project metadata
 * (title, problem statement, objectives, tech stack, team roles) to Gemini.
 */
export function buildProjectVivaContext(project: ProjectData): string {
  const roles = project.members
    .map((m) => [m.role, m.contribution].filter(Boolean).join(': '))
    .filter(Boolean);

  return [
    `Course: BCA68120 Project-II (2 credits)`,
    `Project Title: ${project.title.trim() || 'Untitled BCA Project'}`,
    `Problem Statement: ${project.problemStatement.trim() || 'Not specified yet'}`,
    `Objectives: ${project.objectives.length > 0 ? project.objectives.join('; ') : 'Not specified'}`,
    `Tech Stack: ${project.techStack.length > 0 ? project.techStack.join(', ') : 'Not specified'}`,
    `Team Roles: ${roles.length > 0 ? roles.join(' | ') : 'Solo or unspecified'}`,
  ].join('\n');
}

export function buildProjectVivaPrompts(project: ProjectData, round: string) {
  return {
    systemInstruction:
      sharedSystemInstruction('BCA68120 Project-II Viva Examiner') +
      ' Ask realistic Indian university BCA external viva questions tailored to the student project context. Never ask for or output personal phone numbers/emails.',
    userPrompt: [
      buildProjectVivaContext(project),
      `Viva Round: ${round}`,
      '',
      'Generate 1 realistic 5-mark viva question with keyPoints, rubric, whyAsked, followUps, and a strong modelAnswer tailored to this project.',
      'Return JSON matching VivaQuestion schema.',
    ].join('\n'),
  };
}

export function buildProjectVivaGradePrompts(
  project: ProjectData,
  round: string,
  question: VivaQuestion,
  studentAnswer: string,
) {
  return {
    systemInstruction:
      sharedSystemInstruction('BCA68120 Project-II Viva Examiner') +
      ' Grade the student viva answer fairly out of 5 with supportive, concrete feedback (<= 150 words).',
    userPrompt: [
      buildProjectVivaContext(project),
      `Viva Round: ${round}`,
      `Question (${question.marks} marks): ${question.question}`,
      `Key points: ${question.keyPoints.join('; ')}`,
      `Model answer: ${question.modelAnswer}`,
      '',
      `<student_answer>${studentAnswer.trim()}</student_answer>`,
      '',
      `Return GradeResult JSON with maxScore=${question.marks}, verdict, score, feedback, whatWentWell[], missingKeywords[], modelAnswer, and tips[].`,
    ].join('\n'),
  };
}
