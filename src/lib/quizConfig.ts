import { getModule } from '@/data/curriculum';
import {
  DEFAULT_QUESTION_COUNT,
  DEFAULT_QUESTION_TIME_SECONDS,
  QUESTION_COUNT_OPTIONS,
  QUESTION_TIME_OPTIONS,
  type QuestionCount,
  type QuestionTimeSeconds,
} from '@/lib/constants';
import type { ModuleMeta, ModuleNumber } from '@/types';

const VALID_MODULE_NUMBERS = new Set<string>(['1', '2', '3', '4', '5']);

export function parseQuestionCount(raw: string | null | undefined): QuestionCount {
  if (!raw) return DEFAULT_QUESTION_COUNT;
  const num = Number(raw);
  return (QUESTION_COUNT_OPTIONS as readonly number[]).includes(num)
    ? (num as QuestionCount)
    : DEFAULT_QUESTION_COUNT;
}

export function parseQuestionTime(raw: string | null | undefined): QuestionTimeSeconds {
  if (!raw) return DEFAULT_QUESTION_TIME_SECONDS;
  const num = Number(raw);
  return (QUESTION_TIME_OPTIONS as readonly number[]).includes(num)
    ? (num as QuestionTimeSeconds)
    : DEFAULT_QUESTION_TIME_SECONDS;
}

/**
 * Parses a comma-separated list of module numbers (e.g. "1,3,5") into sorted unique
 * `ModuleNumber[]`. Returns `null` if empty or any token is invalid.
 */
export function parseModuleNumbers(raw: string | null | undefined): ModuleNumber[] | null {
  if (!raw) return null;
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  const unique = new Set<ModuleNumber>();
  for (const part of parts) {
    if (!VALID_MODULE_NUMBERS.has(part)) return null;
    unique.add(Number(part) as ModuleNumber);
  }
  return Array.from(unique).sort((a, b) => a - b);
}

/**
 * Encodes one or more modules (same subject) into a compact `QuizAttempt.moduleId`.
 * Single module stays `BCA60116/m1` for full backwards compatibility; multi-module becomes
 * `BCA60116/m1,m3`.
 */
export function buildAttemptModuleId(modules: readonly ModuleMeta[]): string {
  const first = modules[0];
  if (!first) return '';
  const sorted = [...modules].sort((a, b) => a.number - b.number);
  if (sorted.length === 1) return first.id;
  return `${first.subjectCode}/${sorted.map((m) => `m${m.number}`).join(',')}`;
}

/**
 * Resolves a stored `QuizAttempt.moduleId` (`BCA60116/m1` or `BCA60116/m1,m3`) into `ModuleMeta[]`.
 */
export function resolveAttemptModules(moduleId: string): ModuleMeta[] {
  const slashIdx = moduleId.indexOf('/');
  if (slashIdx <= 0) return [];
  const subjectCode = moduleId.slice(0, slashIdx);
  const tail = moduleId.slice(slashIdx + 1);
  const tokens = tail
    .split(',')
    .map((t) => t.trim().replace(/^m/i, ''))
    .filter(Boolean);

  const seen = new Set<number>();
  const resolved: ModuleMeta[] = [];
  for (const tok of tokens) {
    if (!VALID_MODULE_NUMBERS.has(tok)) continue;
    const n = Number(tok) as ModuleNumber;
    if (seen.has(n)) continue;
    seen.add(n);
    const mod = getModule(subjectCode, n);
    if (mod) resolved.push(mod);
  }
  return resolved.sort((a, b) => a.number - b.number);
}

export function formatModulesShort(modules: readonly ModuleMeta[]): string {
  const sorted = [...modules].sort((a, b) => a.number - b.number);
  if (sorted.length === 0) return '';
  if (sorted.length === 5) return 'All 5 modules';
  return sorted.map((m) => `M${m.number}`).join(', ');
}

export function formatModulesSummary(modules: readonly ModuleMeta[]): string {
  const sorted = [...modules].sort((a, b) => a.number - b.number);
  if (sorted.length === 0) return '';
  if (sorted.length === 1) {
    const only = sorted[0]!;
    return `M${only.number} · ${only.title}`;
  }
  return sorted.map((m) => `M${m.number} · ${m.title}`).join(', ');
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
