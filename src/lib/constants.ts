export const APP_NAME = 'BCA Sem-6 Hub';
export const APP_SHORT_NAME = 'BCA6 Hub';
export const APP_VERSION = __APP_VERSION__;
export const DEFAULT_MODEL_ID = 'gemini-2.5-flash';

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
