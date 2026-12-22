import { DEFAULT_QUESTION_COUNT } from '@/lib/constants';
import type { MathProblem, ModuleMeta, ProjectData, VivaQuestion } from '@/types';

const MAX_SINGLE_CONTEXT_CHARS = 30_000;
const MAX_TOTAL_CONTEXT_CHARS = 100_000;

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

function truncateContent(cleaned: string, maxChars: number): {
  content: string;
  truncated: boolean;
} {
  if (cleaned.length <= maxChars) {
    return { content: cleaned, truncated: false };
  }
  const slice = cleaned.slice(0, maxChars);
  const lastHeading = slice.lastIndexOf('\n## ');
  const cutAt = lastHeading > maxChars * 0.5 ? lastHeading : slice.lastIndexOf('\n');
  return {
    content:
      (cutAt > 0 ? slice.slice(0, cutAt) : slice) +
      '\n\n[Note: Remaining content truncated to stay within context limits.]',
    truncated: true,
  };
}

function toModuleArray(modOrMods: ModuleMeta | readonly ModuleMeta[]): readonly ModuleMeta[] {
  return Array.isArray(modOrMods) ? modOrMods : [modOrMods as ModuleMeta];
}

function toContentArray(contentOrContents: string | readonly string[]): readonly string[] {
  return Array.isArray(contentOrContents) ? contentOrContents : [contentOrContents as string];
}

function courseLabelForModules(modules: readonly ModuleMeta[]): string {
  const first = modules[0]!;
  if (modules.length === 1) {
    return `${first.subjectCode}, Module ${first.number}: ${first.title}`;
  }
  const nums = modules.map((m) => `M${m.number}`).join(', ');
  return `${first.subjectCode}, Modules ${nums}`;
}

export function buildQuizContext(mod: ModuleMeta, rawContent: string): {
  metadata: string;
  content: string;
  truncated: boolean;
} {
  const cleaned = cleanModuleContent(rawContent);
  const { content, truncated } = truncateContent(cleaned, MAX_SINGLE_CONTEXT_CHARS);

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

export function buildMultiModuleQuizContext(
  modules: readonly ModuleMeta[],
  rawContents: readonly string[],
): {
  metadata: string;
  contentBlock: string;
  truncated: boolean;
} {
  if (modules.length === 1) {
    const single = buildQuizContext(modules[0]!, rawContents[0] ?? '');
    return {
      metadata: single.metadata,
      contentBlock: ['<module_content>', single.content, '</module_content>'].join('\n'),
      truncated: single.truncated,
    };
  }

  const perModuleLimit = Math.min(
    MAX_SINGLE_CONTEXT_CHARS,
    Math.floor(MAX_TOTAL_CONTEXT_CHARS / modules.length),
  );
  let anyTruncated = false;

  const sections = modules.map((mod, idx) => {
    const cleaned = cleanModuleContent(rawContents[idx] ?? '');
    const { content, truncated } = truncateContent(cleaned, perModuleLimit);
    if (truncated) anyTruncated = true;
    return [
      `<module number="${mod.number}" title="${mod.title}">`,
      content,
      '</module>',
    ].join('\n');
  });

  const totalHours = modules.reduce((sum, m) => sum + m.hours, 0);
  const uniqueCos = Array.from(new Set(modules.flatMap((m) => m.cos)));
  const uniqueBloom = Array.from(new Set(modules.flatMap((m) => m.bloomLevels)));
  const keywords = Array.from(new Set(modules.flatMap((m) => m.mustCover)));

  const metadata = [
    `Course Code: ${modules[0]!.subjectCode}`,
    `Selected Modules (${modules.length}): ${modules.map((m) => `M${m.number} (${m.title})`).join('; ')}`,
    `Combined Contact Hours: ${totalHours}H`,
    `Course Outcomes: ${uniqueCos.join(', ')}`,
    `Bloom Levels: ${uniqueBloom.join(', ')}`,
    `Syllabus Keywords: ${keywords.join('; ')}`,
  ].join('\n');

  return {
    metadata,
    contentBlock: ['<modules>', ...sections, '</modules>'].join('\n'),
    truncated: anyTruncated,
  };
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

export function buildMcqPrompts(
  modOrMods: ModuleMeta | readonly ModuleMeta[],
  contentOrContents: string | readonly string[],
  questionCount: number = DEFAULT_QUESTION_COUNT,
) {
  const modules = toModuleArray(modOrMods);
  const contents = toContentArray(contentOrContents);
  const ctx = buildMultiModuleQuizContext(modules, contents);
  const multiNote =
    modules.length > 1
      ? ` Distribute the ${questionCount} questions evenly across all selected modules (${modules.map((m) => `M${m.number}`).join(', ')}) and include the module tag (e.g. "M${modules[0]!.number}: ...") in each syllabusTopic.`
      : '';

  return {
    systemInstruction:
      sharedSystemInstruction(courseLabelForModules(modules)) +
      ` Create exactly ${questionCount} MCQs with 4 unique, plausible options each and 1 unambiguous correct answer. Never use "All of the above" or "None of the above". Keep each explanation concise (1-2 sentences).${multiNote}`,
    userPrompt: [
      ctx.metadata,
      '',
      ctx.contentBlock,
      '',
      `Generate exactly ${questionCount} syllabus-grounded MCQs mixing easy, medium, and hard difficulty.`,
      'Return JSON: { "questions": [{ "id": "q1", "question": "...", "options": ["...","...","...","..."], "correctIndex": 0, "explanation": "...", "syllabusTopic": "...", "difficulty": "easy|medium|hard" }] }',
    ].join('\n'),
  };
}

export function buildMathPrompts(
  modOrMods: ModuleMeta | readonly ModuleMeta[],
  contentOrContents: string | readonly string[],
) {
  const modules = toModuleArray(modOrMods);
  const contents = toContentArray(contentOrContents);
  const ctx = buildMultiModuleQuizContext(modules, contents);
  const multiNote =
    modules.length > 1
      ? ' Draw from the selected modules (you may combine concepts across modules if natural).'
      : '';

  return {
    systemInstruction:
      sharedSystemInstruction(courseLabelForModules(modules)) +
      ` Create 1 self-contained numerical or calculation problem grounded in the module formulas/examples, with clean solvable numbers and stated rounding.${multiNote}`,
    userPrompt: [
      ctx.metadata,
      '',
      ctx.contentBlock,
      '',
      'Generate 1 numerical/worked problem (5 marks) with hint, expectedSteps, exact finalAnswer, acceptedAnswers, numeric tolerance (0..0.05), unit, and complete step-by-step solution.',
      'Return JSON matching MathProblem schema.',
    ].join('\n'),
  };
}

export function buildVivaPrompts(
  modOrMods: ModuleMeta | readonly ModuleMeta[],
  contentOrContents: string | readonly string[],
) {
  const modules = toModuleArray(modOrMods);
  const contents = toContentArray(contentOrContents);
  const ctx = buildMultiModuleQuizContext(modules, contents);
  const multiNote =
    modules.length > 1
      ? ' Synthesize or pick a high-value exam question covering the selected modules.'
      : '';

  return {
    systemInstruction:
      sharedSystemInstruction(courseLabelForModules(modules)) +
      ` Write 1 university-style 5-mark viva / structured short-answer question requiring clear concepts and keywords.${multiNote}`,
    userPrompt: [
      ctx.metadata,
      '',
      ctx.contentBlock,
      '',
      'Generate 1 viva question (5 marks) with keyPoints, rubric points, and a concise modelAnswer.',
      'Return JSON matching VivaQuestion schema.',
    ].join('\n'),
  };
}

export function buildMathGradePrompts(
  modOrMods: ModuleMeta | readonly ModuleMeta[],
  problem: MathProblem,
  studentAnswer: string,
  studentWorking: string,
) {
  const modules = toModuleArray(modOrMods);
  return {
    systemInstruction:
      sharedSystemInstruction(courseLabelForModules(modules)) +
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
  modOrMods: ModuleMeta | readonly ModuleMeta[],
  question: VivaQuestion,
  studentAnswer: string,
) {
  const modules = toModuleArray(modOrMods);
  return {
    systemInstruction:
      sharedSystemInstruction(courseLabelForModules(modules)) +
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
