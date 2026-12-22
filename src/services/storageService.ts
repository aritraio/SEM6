import type { z } from 'zod';
import { LEGACY_MODEL_MIGRATIONS, MAX_IMPORT_BYTES, STORAGE_KEYS } from '@/lib/constants';
import {
  createDefaultProgress,
  createDefaultProject,
  createDefaultSettings,
  ExportBundleSchema,
  ProgressSchema,
  ProjectSchema,
  SettingsSchema,
} from '@/lib/schema';
import type { ExportBundle, ProgressData, ProjectData, SettingsData } from '@/types';
import { removeKey } from './apiKeyStore';

const memoryFallback = new Map<string, string>();
let storageAvailableCache: boolean | null = null;

export interface ReadResult<T> {
  data: T;
  corrupted: boolean;
  storageUnavailable: boolean;
}

export interface WriteResult {
  ok: boolean;
  storageUnavailable: boolean;
  quotaExceeded: boolean;
}

export interface ImportSummary {
  completedModules: number;
  quizAttempts: number;
  milestones: number;
  workLogs: number;
  expenses: number;
  vivaSessions: number;
  hasProjectTitle: boolean;
}

export type ParseImportResult =
  | { ok: true; bundle: ExportBundle; summary: ImportSummary }
  | { ok: false; error: string };

function getLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probeKey = 'bca6:__probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    storageAvailableCache = true;
    return window.localStorage;
  } catch {
    storageAvailableCache = false;
    return null;
  }
}

export function isStorageAvailable(): boolean {
  if (storageAvailableCache !== null) {
    // Re-check lazily if previously unavailable? Keep probe cheap.
    return storageAvailableCache;
  }
  return getLocalStorage() !== null;
}

/** Reset cached probe state (useful in tests). */
export function resetStorageProbeCache(): void {
  storageAvailableCache = null;
}

function backupCorruptRaw(storage: Storage, key: string, raw: string): void {
  try {
    storage.setItem(`${STORAGE_KEYS.corruptPrefix}${key}`, raw.slice(0, 50_000));
  } catch {
    // Best-effort backup only.
  }
}

/** Schema version migration hook. Unknown versions return null to trigger safe fallback. */
function migrateToV1<T>(raw: unknown): T | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as { schemaVersion?: unknown };
  if (candidate.schemaVersion === 1) {
    return raw as T;
  }
  return null;
}

function readRecord<T>(key: string, schema: z.ZodType<T>, fallback: () => T): ReadResult<T> {
  const storage = getLocalStorage();
  const raw = storage ? safeGetItem(storage, key) : (memoryFallback.get(key) ?? null);
  if (raw === null) {
    return { data: fallback(), corrupted: false, storageUnavailable: storage === null };
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    const migrated = migrateToV1(parsed);
    const result = schema.safeParse(migrated);
    if (result.success) {
      return { data: result.data, corrupted: false, storageUnavailable: storage === null };
    }
  } catch {
    // Falls through to corrupt backup + default.
  }

  if (storage) {
    backupCorruptRaw(storage, key, raw);
  }
  return { data: fallback(), corrupted: true, storageUnavailable: storage === null };
}

function safeGetItem(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as { name?: string }).name;
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
}

function writeRecord<T>(key: string, value: T): WriteResult {
  const serialized = JSON.stringify(value);
  const storage = getLocalStorage();
  if (!storage) {
    memoryFallback.set(key, serialized);
    return { ok: true, storageUnavailable: true, quotaExceeded: false };
  }

  try {
    storage.setItem(key, serialized);
    return { ok: true, storageUnavailable: false, quotaExceeded: false };
  } catch (err) {
    memoryFallback.set(key, serialized);
    return {
      ok: false,
      storageUnavailable: false,
      quotaExceeded: isQuotaError(err),
    };
  }
}

function migrateSettingsModel(settings: SettingsData): SettingsData {
  const replacement = LEGACY_MODEL_MIGRATIONS[settings.model];
  return replacement ? { ...settings, model: replacement } : settings;
}

export function loadSettings(): ReadResult<SettingsData> {
  const res = readRecord(STORAGE_KEYS.settings, SettingsSchema, createDefaultSettings);
  return { ...res, data: migrateSettingsModel(res.data) };
}

export function saveSettings(settings: SettingsData): WriteResult {
  return writeRecord(STORAGE_KEYS.settings, SettingsSchema.parse(settings));
}

export function loadProgress(): ReadResult<ProgressData> {
  return readRecord(STORAGE_KEYS.progress, ProgressSchema, createDefaultProgress);
}

export function saveProgress(progress: ProgressData): WriteResult {
  return writeRecord(STORAGE_KEYS.progress, ProgressSchema.parse(progress));
}

export function loadProject(): ReadResult<ProjectData> {
  return readRecord(STORAGE_KEYS.project, ProjectSchema, createDefaultProject);
}

export function saveProject(project: ProjectData): WriteResult {
  return writeRecord(STORAGE_KEYS.project, ProjectSchema.parse(project));
}

/** Build a sanitized export bundle. API keys are structurally excluded. */
export function buildExportBundle(overrides?: {
  settings?: SettingsData;
  progress?: ProgressData;
  project?: ProjectData;
}): ExportBundle {
  const settings = SettingsSchema.parse(overrides?.settings ?? loadSettings().data);
  const progress = ProgressSchema.parse(overrides?.progress ?? loadProgress().data);
  const project = ProjectSchema.parse(overrides?.project ?? loadProject().data);

  return {
    app: 'bca6-portal',
    exportedAt: new Date().toISOString(),
    settings,
    progress,
    project,
  };
}

export function exportDataJson(overrides?: {
  settings?: SettingsData;
  progress?: ProgressData;
  project?: ProjectData;
}): string {
  return JSON.stringify(buildExportBundle(overrides), null, 2);
}

export function getImportSummary(bundle: ExportBundle): ImportSummary {
  return {
    completedModules: Object.keys(bundle.progress.completed).length,
    quizAttempts: bundle.progress.attempts.length,
    milestones: bundle.project.milestones.length,
    workLogs: bundle.project.workLog.length,
    expenses: bundle.project.expenses.length,
    vivaSessions: bundle.project.vivaSessions.length,
    hasProjectTitle: bundle.project.title.trim().length > 0,
  };
}

export function parseImportData(jsonText: string): ParseImportResult {
  const byteLength = new TextEncoder().encode(jsonText).byteLength;
  if (byteLength > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'Backup file is too large (maximum 2 MB).' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText) as unknown;
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }

  const result = ExportBundleSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false,
      error: 'This file does not match the Study Hub backup format.',
    };
  }

  const migratedBundle: ExportBundle = {
    ...result.data,
    settings: migrateSettingsModel(result.data.settings),
  };

  return {
    ok: true,
    bundle: migratedBundle,
    summary: getImportSummary(migratedBundle),
  };
}

export function applyImportBundle(bundle: ExportBundle): void {
  saveSettings(bundle.settings);
  saveProgress(bundle.progress);
  saveProject(bundle.project);
}

export function resetProgressStorage(): ProgressData {
  const next = createDefaultProgress();
  saveProgress(next);
  return next;
}

export function clearQuizHistoryStorage(): ProgressData {
  const current = loadProgress().data;
  const next: ProgressData = {
    schemaVersion: 1,
    completed: current.completed,
    attempts: [],
    ...(current.lastVisited ? { lastVisited: current.lastVisited } : {}),
  };
  saveProgress(next);
  return next;
}

export function resetProjectStorage(): ProjectData {
  const next = createDefaultProject();
  saveProject(next);
  return next;
}

export function clearAllAppData(): void {
  removeKey();
  memoryFallback.clear();
  const storage = getLocalStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEYS.settings);
      storage.removeItem(STORAGE_KEYS.progress);
      storage.removeItem(STORAGE_KEYS.project);
      storage.removeItem(`${STORAGE_KEYS.corruptPrefix}${STORAGE_KEYS.settings}`);
      storage.removeItem(`${STORAGE_KEYS.corruptPrefix}${STORAGE_KEYS.progress}`);
      storage.removeItem(`${STORAGE_KEYS.corruptPrefix}${STORAGE_KEYS.project}`);
    } catch {
      // Ignore removal errors on restricted browsers.
    }
  }
}

export function formatBackupFilename(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `bca6-backup-${y}-${m}-${d}.json`;
}
