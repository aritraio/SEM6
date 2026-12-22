import { getModuleById, getSubject, THEORY_MODULES } from '@/data/curriculum';
import type { ModuleMeta, ProgressData, ProjectData, SubjectCode } from '@/types';

export interface ProgressSummary {
  done: number;
  total: number;
  percent: number;
}

export function completedCount(progress: ProgressData): number {
  let count = 0;
  for (const mod of THEORY_MODULES) {
    if (progress.completed[mod.id]) count += 1;
  }
  return count;
}

export function overallProgress(progress: ProgressData): ProgressSummary {
  const total = THEORY_MODULES.length;
  const done = completedCount(progress);
  return {
    done,
    total,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}

export function subjectProgress(progress: ProgressData, code: SubjectCode): ProgressSummary {
  const subject = getSubject(code);
  if (!subject) return { done: 0, total: 0, percent: 0 };
  const total = subject.modules.length;
  const done = subject.modules.filter((m) => Boolean(progress.completed[m.id])).length;
  return {
    done,
    total,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}

export function nextIncompleteModule(progress: ProgressData): ModuleMeta | undefined {
  return THEORY_MODULES.find((m) => !progress.completed[m.id]);
}

export function nextModuleInSubject(
  progress: ProgressData,
  code: SubjectCode,
): ModuleMeta | undefined {
  const subject = getSubject(code);
  if (!subject) return undefined;
  return subject.modules.find((m) => !progress.completed[m.id]);
}

export function lastVisitedModule(progress: ProgressData): ModuleMeta | undefined {
  return getModuleById(progress.lastVisited?.moduleId);
}

/**
 * "Continue studying" rule:
 * First incomplete module in curriculum order, else last visited module, else first module.
 */
export function nextModule(progress: ProgressData): ModuleMeta {
  return (
    nextIncompleteModule(progress) ??
    lastVisitedModule(progress) ??
    THEORY_MODULES[0]!
  );
}

export function milestoneProgress(project: ProjectData): ProgressSummary {
  const total = project.milestones.length;
  const done = project.milestones.filter((m) => m.status === 'done').length;
  return {
    done,
    total,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}
