import { z } from 'zod';
import {
  DEFAULT_MODEL_ID,
  MAX_ATTEMPTS,
  MAX_VIVA_SESSIONS,
  QUESTION_COUNT_OPTIONS,
} from '@/lib/constants';
import type { ProgressData, ProjectData, ProjectMilestone, SettingsData } from '@/types';

// Keep Zod strictly CSP-safe (no `new Function` eval probe under `script-src 'self'`).
z.config({ jitless: true });

export const ThemePrefSchema = z.enum(['dark', 'light', 'system']);
export const FontScaleSchema = z.union([z.literal(100), z.literal(110), z.literal(125)]);
export const QuizModeSchema = z.enum(['mcq', 'math', 'viva']);
export const MilestoneStatusSchema = z.enum(['todo', 'doing', 'done']);

export const SettingsSchema = z.object({
  schemaVersion: z.literal(1),
  theme: ThemePrefSchema,
  model: z.string().trim().min(1).max(120),
  fontScale: FontScaleSchema,
  installPromptDismissedAt: z.string().optional(),
});

export const QuizAttemptSchema = z.object({
  id: z.string().min(1).max(120),
  moduleId: z.string().min(1).max(64),
  mode: QuizModeSchema,
  score: z.number().finite().min(0).max(100),
  maxScore: z.number().finite().positive().max(100),
  weakTopics: z.array(z.string().max(120)).max(20).optional(),
  createdAt: z.string().min(1).max(64),
});

export const ProgressSchema = z.object({
  schemaVersion: z.literal(1),
  completed: z.record(z.string(), z.object({ at: z.string() })),
  attempts: z.array(QuizAttemptSchema).max(MAX_ATTEMPTS),
  lastVisited: z
    .object({
      moduleId: z.string().min(1).max(64),
      at: z.string().min(1).max(64),
    })
    .optional(),
});

export const ProjectMemberSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().max(120),
  role: z.string().max(120),
  contribution: z.string().max(500),
});

export const ProjectMilestoneSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(200),
  co: z.array(z.string().max(16)).max(8),
  due: z.string().max(32).optional(),
  status: MilestoneStatusSchema,
  notes: z.string().max(4000),
});

export const WorkLogEntrySchema = z.object({
  id: z.string().min(1).max(120),
  date: z.string().min(1).max(32),
  minutes: z.number().finite().nonnegative().max(10000).optional(),
  done: z.string().max(2000),
  blockers: z.string().max(1000),
  next: z.string().max(1000),
});

export const ExpenseEntrySchema = z.object({
  id: z.string().min(1).max(120),
  date: z.string().min(1).max(32),
  item: z.string().min(1).max(200),
  category: z.string().min(1).max(64),
  amount: z.number().finite().nonnegative().max(100_000_000),
});

export const VivaSessionEntrySchema = z.object({
  id: z.string().min(1).max(120),
  createdAt: z.string().min(1).max(64),
  round: z.string().min(1).max(80),
  score: z.number().finite().min(0).max(100).optional(),
  maxScore: z.number().finite().positive().max(100).optional(),
  question: z.string().max(4000),
  answer: z.string().max(6500).optional(),
  feedback: z.string().max(4000).optional(),
  modelAnswer: z.string().max(4000).optional(),
  missingPoints: z.array(z.string().max(240)).max(20).optional(),
  whatWentWell: z.array(z.string().max(240)).max(20).optional(),
});

export const ProjectSchema = z.object({
  schemaVersion: z.literal(1),
  title: z.string().max(200),
  problemStatement: z.string().max(4000),
  objectives: z.array(z.string().max(400)).max(30),
  techStack: z.array(z.string().max(80)).max(40),
  guide: z.string().max(160),
  members: z.array(ProjectMemberSchema).max(20),
  repoUrl: z.string().max(500),
  demoUrl: z.string().max(500),
  budget: z.number().finite().nonnegative().max(100_000_000).optional(),
  milestones: z.array(ProjectMilestoneSchema).max(100),
  workLog: z.array(WorkLogEntrySchema).max(500),
  expenses: z.array(ExpenseEntrySchema).max(500),
  vivaSessions: z.array(VivaSessionEntrySchema).max(MAX_VIVA_SESSIONS),
});

export const ExportBundleSchema = z.object({
  app: z.literal('bca6-portal'),
  exportedAt: z.string().min(1).max(64),
  settings: SettingsSchema,
  progress: ProgressSchema,
  project: ProjectSchema,
});

export function createDefaultSettings(): SettingsData {
  return {
    schemaVersion: 1,
    theme: 'dark',
    model: DEFAULT_MODEL_ID,
    fontScale: 100,
  };
}

export function createDefaultProgress(): ProgressData {
  return {
    schemaVersion: 1,
    completed: {},
    attempts: [],
  };
}

export const DEFAULT_MILESTONE_TEMPLATES: readonly Omit<ProjectMilestone, 'status' | 'notes'>[] = [
  { id: 'ms-team-charter', title: 'Team formation & role charter', co: ['CO3'] },
  { id: 'ms-problem-scope', title: 'Problem statement & scope freeze', co: ['CO1'] },
  { id: 'ms-synopsis', title: 'Synopsis / abstract submission', co: ['CO4'] },
  { id: 'ms-srs', title: 'Requirement analysis (SRS)', co: ['CO1'] },
  { id: 'ms-tech-stack', title: 'Tech stack selection & feasibility', co: ['CO1', 'CO2'] },
  { id: 'ms-er-arch', title: 'ER diagram & system architecture', co: ['CO1', 'CO4'] },
  { id: 'ms-wireframes', title: 'UI/UX wireframes', co: ['CO1'] },
  { id: 'ms-sprints', title: 'Implementation sprints', co: ['CO1', 'CO2'] },
  { id: 'ms-testing', title: 'Testing & QA', co: ['CO2', 'CO4'] },
  { id: 'ms-deploy', title: 'Deployment & demo preparation', co: ['CO1', 'CO2'] },
  { id: 'ms-report', title: 'Final report drafting', co: ['CO4'] },
  { id: 'ms-ppt-mock', title: 'Viva PPT & mock viva', co: ['CO4'] },
  { id: 'ms-final-viva', title: 'Final submission & viva', co: ['CO4'] },
];

export function createDefaultProject(): ProjectData {
  return {
    schemaVersion: 1,
    title: '',
    problemStatement: '',
    objectives: [],
    techStack: [],
    guide: '',
    members: [],
    repoUrl: '',
    demoUrl: '',
    milestones: DEFAULT_MILESTONE_TEMPLATES.map((tpl) => ({
      ...tpl,
      co: [...tpl.co],
      status: 'todo',
      notes: '',
    })),
    workLog: [],
    expenses: [],
    vivaSessions: [],
  };
}

// ---------------------------------------------------------------------------
// AI Quiz & Viva Schemas (Appendix A)
// ---------------------------------------------------------------------------

const BANNED_OPTION_PATTERN = /^(all|none|both)\s+of\s+the\s+above\.?$/i;

const trimmedCap = (max: number) => z.string().trim().min(1).max(max);

export const McqQuestionSchema = z
  .object({
    id: z.string().trim().min(1).max(64).default('q'),
    question: trimmedCap(2000),
    options: z.tuple([trimmedCap(600), trimmedCap(600), trimmedCap(600), trimmedCap(600)]),
    correctIndex: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
    explanation: trimmedCap(2000),
    syllabusTopic: trimmedCap(200),
    difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  })
  .superRefine((q, ctx) => {
    const normalized = q.options.map((o) => o.toLowerCase().replace(/\s+/g, ' ').trim());
    if (new Set(normalized).size !== 4) {
      ctx.addIssue({
        code: 'custom',
        message: 'MCQ options must be 4 unique non-empty strings.',
      });
    }
    if (q.options.some((o) => BANNED_OPTION_PATTERN.test(o))) {
      ctx.addIssue({
        code: 'custom',
        message: 'MCQ options must not use "all/none of the above".',
      });
    }
  });

const MAX_MCQ_COUNT = Math.max(...QUESTION_COUNT_OPTIONS);

export function createMcqQuizSchema(count: number) {
  return z.object({
    questions: z.array(McqQuestionSchema).length(count),
  });
}

export const McqQuizSchema = z.object({
  questions: z.array(McqQuestionSchema).min(1).max(MAX_MCQ_COUNT),
});

export const MathProblemSchema = z.object({
  problem: trimmedCap(3000),
  marks: z
    .number()
    .finite()
    .transform((n) => Math.min(10, Math.max(1, Math.round(n)))),
  hint: z.string().trim().max(1000).default(''),
  expectedSteps: z.array(z.string().trim().min(1).max(1000)).min(1).max(15),
  finalAnswer: trimmedCap(300),
  acceptedAnswers: z.array(z.string().trim().min(1).max(300)).max(10).default([]),
  tolerance: z
    .number()
    .finite()
    .transform((n) => Math.min(0.05, Math.max(0, n)))
    .default(0.01),
  unit: z.string().trim().max(40).default(''),
  solution: trimmedCap(4000),
});

export const VivaQuestionSchema = z.object({
  question: trimmedCap(2500),
  marks: z
    .number()
    .finite()
    .transform((n) => Math.min(10, Math.max(1, Math.round(n))))
    .default(5),
  keyPoints: z.array(z.string().trim().min(1).max(400)).min(1).max(12),
  rubric: z.array(z.string().trim().min(1).max(400)).max(10).default([]),
  modelAnswer: trimmedCap(4000),
  whyAsked: z.string().trim().max(1000).optional(),
  followUps: z.array(z.string().trim().min(1).max(400)).max(6).optional(),
});

export const GradeStepReviewSchema = z.object({
  step: trimmedCap(400),
  status: z.enum(['ok', 'partial', 'missing']),
  comment: z.string().trim().max(500).default(''),
});

export const GradeResultSchema = z.object({
  verdict: z.enum(['correct', 'partially_correct', 'incorrect']),
  score: z.number().finite().min(0).max(20),
  maxScore: z.number().finite().positive().max(20),
  feedback: trimmedCap(2500),
  whatWentWell: z.array(z.string().trim().min(1).max(400)).max(10).optional(),
  mistakes: z.array(z.string().trim().min(1).max(400)).max(10).optional(),
  missingKeywords: z.array(z.string().trim().min(1).max(200)).max(15).optional(),
  stepsReview: z.array(GradeStepReviewSchema).max(15).optional(),
  modelAnswer: z.string().trim().max(4000).optional(),
  tips: z.array(z.string().trim().min(1).max(400)).max(8).optional(),
}).transform((g) => ({
  ...g,
  score: Math.min(g.maxScore, Math.max(0, Math.round(g.score * 2) / 2)),
}));
