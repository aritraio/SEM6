import { describe, expect, it } from 'vitest';
import {
  ALL_MODULES,
  getAdjacentModules,
  getModule,
  getSubject,
  PROJECT_COURSE,
  SUBJECTS,
  THEORY_MODULES,
  TOTAL_CREDITS,
} from '@/data/curriculum';

describe('canonical curriculum data', () => {
  it('contains 5 theory subjects plus Project-II totaling 20 credits', () => {
    expect(SUBJECTS).toHaveLength(5);
    expect(PROJECT_COURSE.code).toBe('BCA68120');
    expect(PROJECT_COURSE.credits).toBe(2);
    expect(TOTAL_CREDITS).toBe(20);
    expect(THEORY_MODULES).toHaveLength(25);
    expect(ALL_MODULES).toHaveLength(25);
  });

  it('numbers modules 1..5 per subject with valid paths, COs, Bloom tags, and >=5 keywords', () => {
    for (const subject of SUBJECTS) {
      expect(subject.modules.map((m) => m.number)).toEqual([1, 2, 3, 4, 5]);
      const sumHours = subject.modules.reduce((acc, m) => acc + m.hours, 0);
      expect(sumHours).toBe(subject.totalHours);
      expect(subject.cia).toBe(40);
      expect(subject.ese).toBe(60);
      expect(subject.totalMarks).toBe(100);
      expect(subject.books.length).toBeGreaterThanOrEqual(1);

      for (const mod of subject.modules) {
        expect(mod.id).toBe(`${subject.code}/m${mod.number}`);
        expect(mod.contentFile).toBe(`src/content/${subject.slug}/m${mod.number}.md`);
        expect(mod.hours).toBeGreaterThan(0);
        expect(mod.cos.length).toBeGreaterThanOrEqual(1);
        expect(mod.bloomLevels.length).toBeGreaterThanOrEqual(1);
        expect(mod.mustCover.length).toBeGreaterThanOrEqual(5);
        expect(mod.title.endsWith(':')).toBe(false);
      }
    }
  });

  it('matches key normalized titles, hours, and types from syllabus.md', () => {
    expect(getSubject('BCA60118')?.name).toBe('IT Enabled Services and Entrepreneurship');
    expect(getModule('BCA60118', 5)?.title).toBe('Digital Entrepreneurship');
    expect(getModule('BCA60119', 2)?.hours).toBe(20);
    expect(getModule('BCA60117', 3)?.hours).toBe(7);
    expect(getSubject('BCA60206')?.type).toBe('Minor');
    expect(getSubject('BCA60119')?.cos.find((c) => c.id === 'CO4')?.bloomLevels).toEqual([
      'K2',
      'K3',
    ]);
    expect(getSubject('BCA60116')?.modules[0]?.title).toBe('Introduction to E-Commerce');
    expect(getModule('BCA60116', 9)).toBeUndefined();
    expect(getModule('UNKNOWN', 1)).toBeUndefined();
    expect(getAdjacentModules('BCA60117', 1).prev).toBeUndefined();
    expect(getAdjacentModules('BCA60117', 1).next?.number).toBe(2);
    expect(getAdjacentModules('BCA60117', 5).next).toBeUndefined();
  });
});
