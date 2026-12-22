import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_IMPORT_BYTES, STORAGE_KEYS } from '@/lib/constants';
import {
  createDefaultProgress,
  createDefaultProject,
  createDefaultSettings,
} from '@/lib/schema';
import { saveKey } from './apiKeyStore';
import {
  applyImportBundle,
  clearAllAppData,
  clearQuizHistoryStorage,
  exportDataJson,
  loadProgress,
  loadProject,
  loadSettings,
  parseImportData,
  resetProgressStorage,
  resetStorageProbeCache,
  saveProgress,
  saveProject,
  saveSettings,
} from './storageService';

describe('storageService', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetStorageProbeCache();
  });

  it('round-trips settings, progress, and project data', () => {
    const s = { ...createDefaultSettings(), theme: 'light' as const, fontScale: 110 as const };
    saveSettings(s);
    expect(loadSettings().data).toEqual(s);

    const p = {
      ...createDefaultProgress(),
      completed: { 'BCA60117/m3': { at: '2026-12-21T00:00:00.000Z' } },
    };
    saveProgress(p);
    expect(loadProgress().data.completed['BCA60117/m3']).toBeDefined();

    const proj = { ...createDefaultProject(), title: 'Smart Campus' };
    saveProject(proj);
    expect(loadProject().data.title).toBe('Smart Campus');
  });

  it('recovers from corrupt JSON and keeps a backup copy', () => {
    window.localStorage.setItem(STORAGE_KEYS.settings, '{not-json');
    const result = loadSettings();
    expect(result.corrupted).toBe(true);
    expect(result.data.schemaVersion).toBe(1);
    expect(result.data.theme).toBe('dark');
    expect(
      window.localStorage.getItem(`${STORAGE_KEYS.corruptPrefix}${STORAGE_KEYS.settings}`),
    ).toBe('{not-json');
  });

  it('falls back to defaults on unknown schemaVersion', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ schemaVersion: 99, theme: 'light', model: 'x', fontScale: 100 }),
    );
    const result = loadSettings();
    expect(result.corrupted).toBe(true);
    expect(result.data.schemaVersion).toBe(1);
  });

  it('exports JSON excluding any stored API key', () => {
    saveKey('AIzaSyFakeSecretKey1234567890123456789', true);
    const exported = exportDataJson();
    expect(exported).not.toContain('AIza');
    expect(exported).not.toContain('FakeSecretKey');
    const parsed = parseImportData(exported);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.summary.milestones).toBe(13);
    }
  });

  it('rejects invalid JSON, wrong schema, and oversize imports', () => {
    expect(parseImportData('{bad').ok).toBe(false);
    expect(parseImportData(JSON.stringify({ app: 'other' })).ok).toBe(false);
    const huge = 'x'.repeat(MAX_IMPORT_BYTES + 10);
    expect(parseImportData(huge).ok).toBe(false);
  });

  it('applies valid imports and supports resets and clearAllAppData', () => {
    const bundle = parseImportData(
      exportDataJson({
        progress: {
          schemaVersion: 1,
          completed: { 'BCA60116/m1': { at: '2026-12-21T00:00:00.000Z' } },
          attempts: [
            {
              id: 'a1',
              moduleId: 'BCA60116/m1',
              mode: 'mcq',
              score: 4,
              maxScore: 5,
              createdAt: '2026-12-21T00:00:00.000Z',
            },
          ],
        },
      }),
    );
    expect(bundle.ok).toBe(true);
    if (bundle.ok) {
      applyImportBundle(bundle.bundle);
    }
    expect(loadProgress().data.attempts).toHaveLength(1);

    clearQuizHistoryStorage();
    expect(loadProgress().data.attempts).toHaveLength(0);
    expect(loadProgress().data.completed['BCA60116/m1']).toBeDefined();

    resetProgressStorage();
    expect(Object.keys(loadProgress().data.completed)).toHaveLength(0);

    saveKey('AIzaSyFakeSecretKey1234567890123456789', true);
    clearAllAppData();
    expect(window.localStorage.getItem(STORAGE_KEYS.apiKeyLocal)).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.settings)).toBeNull();
  });

  it('migrates deprecated Gemini 2.5 preset models to active Gemini 3 equivalents', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ schemaVersion: 1, theme: 'dark', model: 'gemini-2.5-flash', fontScale: 100 }),
    );
    expect(loadSettings().data.model).toBe('gemini-3.8-flash');

    window.localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({
        schemaVersion: 1,
        theme: 'dark',
        model: 'gemini-2.5-flash-lite',
        fontScale: 100,
      }),
    );
    expect(loadSettings().data.model).toBe('gemini-3.5-flash-lite');

    window.localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ schemaVersion: 1, theme: 'dark', model: 'custom-model-id', fontScale: 100 }),
    );
    expect(loadSettings().data.model).toBe('custom-model-id');
  });
});
