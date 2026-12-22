export type SubjectCode =
  | 'BCA60116'
  | 'BCA60117'
  | 'BCA60118'
  | 'BCA60119'
  | 'BCA60206';

export type ProjectCode = 'BCA68120';
export type CourseCode = SubjectCode | ProjectCode;

export type SubjectSlug =
  | 'ecommerce'
  | 'cyber-security'
  | 'ites'
  | 'cloud-computing'
  | 'big-data';

export type ModuleNumber = 1 | 2 | 3 | 4 | 5;
export type ModuleId = `${SubjectCode}/m${ModuleNumber}`;

export type CourseType = 'Major' | 'Minor';
export type BloomLevel = 'K1' | 'K2' | 'K3' | 'K4' | 'K5' | 'K6';

export interface CourseOutcome {
  id: string;
  text: string;
  mappedModules?: ModuleNumber[];
  bloomLevels: BloomLevel[];
}

export interface Book {
  title: string;
  authors: string;
  publisher?: string;
  edition?: string;
  year?: string;
  kind: 'textbook' | 'reference';
}

export interface ModuleMeta {
  id: ModuleId;
  subjectCode: SubjectCode;
  subjectSlug: SubjectSlug;
  number: ModuleNumber;
  title: string;
  hours: number;
  cos: string[];
  bloomLevels: BloomLevel[];
  mustCover: string[];
  contentFile: string;
}

export interface Subject {
  code: SubjectCode;
  slug: SubjectSlug;
  name: string;
  shortName: string;
  type: CourseType;
  credits: number;
  weeklyHours: string;
  totalHours: number;
  l: number;
  t: number;
  p: number;
  cia: number;
  ese: number;
  totalMarks: number;
  objective: string;
  prerequisites: string;
  cos: CourseOutcome[];
  modules: ModuleMeta[];
  books: Book[];
}

export interface ProjectInfo {
  code: ProjectCode;
  name: string;
  type: CourseType;
  credits: number;
  cia: number;
  ese: number;
  totalMarks: number;
  objective: string;
  prerequisites: string;
  cos: Omit<CourseOutcome, 'mappedModules' | 'bloomLevels'>[];
}

export type ThemePref = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';
export type FontScale = 100 | 110 | 125;
export type QuizMode = 'mcq' | 'math' | 'viva';

export interface SettingsData {
  schemaVersion: 1;
  theme: ThemePref;
  model: string;
  fontScale: FontScale;
  installPromptDismissedAt?: string;
}

export interface QuizAttempt {
  id: string;
  moduleId: string;
  mode: QuizMode;
  score: number;
  maxScore: number;
  weakTopics?: string[];
  createdAt: string;
}

export interface ProgressData {
  schemaVersion: 1;
  completed: Record<string, { at: string }>;
  attempts: QuizAttempt[];
  lastVisited?: { moduleId: string; at: string };
}

export type MilestoneStatus = 'todo' | 'doing' | 'done';

export interface ProjectMember {
  id: string;
  name: string;
  role: string;
  contribution: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  co: string[];
  due?: string;
  status: MilestoneStatus;
  notes: string;
}

export interface WorkLogEntry {
  id: string;
  date: string;
  minutes?: number;
  done: string;
  blockers: string;
  next: string;
}

export interface ExpenseEntry {
  id: string;
  date: string;
  item: string;
  category: string;
  amount: number;
}

export interface VivaSessionEntry {
  id: string;
  createdAt: string;
  round: string;
  score?: number;
  maxScore?: number;
  question: string;
  answer?: string;
  feedback?: string;
  modelAnswer?: string;
  missingPoints?: string[];
  whatWentWell?: string[];
}

export interface ProjectData {
  schemaVersion: 1;
  title: string;
  problemStatement: string;
  objectives: string[];
  techStack: string[];
  guide: string;
  members: ProjectMember[];
  repoUrl: string;
  demoUrl: string;
  budget?: number;
  milestones: ProjectMilestone[];
  workLog: WorkLogEntry[];
  expenses: ExpenseEntry[];
  vivaSessions: VivaSessionEntry[];
}

export interface ExportBundle {
  app: 'bca6-portal';
  exportedAt: string;
  settings: SettingsData;
  progress: ProgressData;
  project: ProjectData;
}

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface McqQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  syllabusTopic: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface McqQuiz {
  questions: McqQuestion[];
}

export interface MathProblem {
  problem: string;
  marks: number;
  hint: string;
  expectedSteps: string[];
  finalAnswer: string;
  acceptedAnswers: string[];
  tolerance: number;
  unit: string;
  solution: string;
}

export interface VivaQuestion {
  question: string;
  marks: number;
  keyPoints: string[];
  rubric: string[];
  modelAnswer: string;
  whyAsked?: string;
  followUps?: string[];
}

export interface GradeStepReview {
  step: string;
  status: 'ok' | 'partial' | 'missing';
  comment: string;
}

export interface GradeResult {
  verdict: 'correct' | 'partially_correct' | 'incorrect';
  score: number;
  maxScore: number;
  feedback: string;
  whatWentWell?: string[];
  mistakes?: string[];
  missingKeywords?: string[];
  stepsReview?: GradeStepReview[];
  modelAnswer?: string;
  tips?: string[];
}
