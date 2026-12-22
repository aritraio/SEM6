import { describe, expect, it } from 'vitest';
import { THEORY_MODULES } from '@/data/curriculum';
import { createDefaultProgress, createDefaultProject } from '@/lib/schema';
import {
  completedCount,
  milestoneProgress,
  nextModule,
  nextModuleInSubject,
  overallProgress,
  subjectProgress,
} from './progressService';

describe('progressService', () => {
  it('computes empty progress and picks first module as next', () => {
    const p = createDefaultProgress();
    expect(completedCount(p)).toBe(0);
    expect(overallProgress(p)).toEqual({ done: 0, total: 25, percent: 0 });
    expect(subjectProgress(p, 'BCA60116')).toEqual({ done: 0, total: 5, percent: 0 });
    expect(nextModule(p).id).toBe('BCA60116/m1');
  });

  it('picks first incomplete module even if lastVisited is different', () => {
    const p = createDefaultProgress();
    p.completed['BCA60116/m1'] = { at: '2026-12-21T00:00:00.000Z' };
    p.lastVisited = { moduleId: 'BCA60119/m4', at: '2026-12-21T00:00:00.000Z' };
    expect(nextModule(p).id).toBe('BCA60116/m2');
    expect(nextModuleInSubject(p, 'BCA60116')?.id).toBe('BCA60116/m2');
  });

  it('falls back to lastVisited when all 25 modules are complete', () => {
    const p = createDefaultProgress();
    for (const m of THEORY_MODULES) {
      p.completed[m.id] = { at: '2026-12-21T00:00:00.000Z' };
    }
    p.lastVisited = { moduleId: 'BCA60206/m5', at: '2026-12-21T00:00:00.000Z' };
    expect(overallProgress(p)).toEqual({ done: 25, total: 25, percent: 100 });
    expect(nextModule(p).id).toBe('BCA60206/m5');
    expect(nextModuleInSubject(p, 'BCA60117')).toBeUndefined();
  });

  it('computes Project-II milestone progress independently', () => {
    const project = createDefaultProject();
    expect(milestoneProgress(project)).toEqual({ done: 0, total: 13, percent: 0 });
    project.milestones[0]!.status = 'done';
    project.milestones[1]!.status = 'done';
    expect(milestoneProgress(project).done).toBe(2);
  });
});
