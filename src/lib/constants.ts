export const APP_NAME = 'Study Hub';
export const APP_SHORT_NAME = 'Study Hub';
export const APP_VERSION = __APP_VERSION__;
export const DEFAULT_MODEL_ID = 'gemini-3.8-flash';

export const LEGACY_MODEL_MIGRATIONS: Readonly<Record<string, string>> = {
  'gemini-2.5-flash': 'gemini-3.8-flash',
  'gemini-2.5-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-2.5-pro': 'gemini-3.1-pro-preview',
};

export const QUESTION_COUNT_OPTIONS = [5, 10, 15, 20] as const;
export type QuestionCount = (typeof QUESTION_COUNT_OPTIONS)[number];
export const DEFAULT_QUESTION_COUNT: QuestionCount = 10;

export const QUESTION_TIME_OPTIONS = [60, 90, 120] as const;
export type QuestionTimeSeconds = (typeof QUESTION_TIME_OPTIONS)[number];
export const DEFAULT_QUESTION_TIME_SECONDS: QuestionTimeSeconds = 90;

export const STORAGE_KEYS = {
  settings: 'bca6:v1:settings',
  progress: 'bca6:v1:progress',
  project: 'bca6:v1:project',
  apiKeyLocal: 'bca6:geminiKey',
  apiKeySession: 'bca6:geminiKey:session',
  corruptPrefix: 'bca6:corrupt:',
} as const;

export const MAX_ATTEMPTS = 200;
export const MAX_VIVA_SESSIONS = 100;
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
