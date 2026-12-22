import { STORAGE_KEYS } from '@/lib/constants';

export type KeyStorageMode = 'local' | 'session' | 'none';

let memoryKey: { value: string; mode: Exclude<KeyStorageMode, 'none'> } | null = null;

function safeLocal(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function safeSession(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function safeGet(storage: Storage | null, key: string): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storage: Storage | null, key: string, value: string): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(storage: Storage | null, key: string): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage removal errors.
  }
}

/** Save Gemini key to localStorage (remember=true) or sessionStorage (remember=false). */
export function saveKey(rawKey: string, remember: boolean): void {
  const clean = rawKey.trim();
  if (!clean) {
    removeKey();
    return;
  }

  const local = safeLocal();
  const session = safeSession();

  // Clear opposite slot first so only one copy ever exists.
  safeRemove(local, STORAGE_KEYS.apiKeyLocal);
  safeRemove(session, STORAGE_KEYS.apiKeySession);

  if (remember) {
    const wrote = safeSet(local, STORAGE_KEYS.apiKeyLocal, clean);
    memoryKey = wrote ? null : { value: clean, mode: 'local' };
  } else {
    const wrote = safeSet(session, STORAGE_KEYS.apiKeySession, clean);
    memoryKey = wrote ? null : { value: clean, mode: 'session' };
  }
}

export function getKey(): string | null {
  const sessionVal = safeGet(safeSession(), STORAGE_KEYS.apiKeySession);
  if (sessionVal && sessionVal.trim()) return sessionVal.trim();

  const localVal = safeGet(safeLocal(), STORAGE_KEYS.apiKeyLocal);
  if (localVal && localVal.trim()) return localVal.trim();

  return memoryKey?.value ?? null;
}

export function getKeyStorageMode(): KeyStorageMode {
  const sessionVal = safeGet(safeSession(), STORAGE_KEYS.apiKeySession);
  if (sessionVal && sessionVal.trim()) return 'session';

  const localVal = safeGet(safeLocal(), STORAGE_KEYS.apiKeyLocal);
  if (localVal && localVal.trim()) return 'local';

  return memoryKey ? memoryKey.mode : 'none';
}

export function hasKey(): boolean {
  return getKey() !== null;
}

/** Returns a safe masked preview like `AIza…4f2c` without exposing the key body. */
export function getMaskedHint(overrideKey?: string): string | null {
  const key = (overrideKey ?? getKey())?.trim();
  if (!key) return null;
  if (key.length <= 8) return '••••';
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

export function removeKey(): void {
  memoryKey = null;
  safeRemove(safeLocal(), STORAGE_KEYS.apiKeyLocal);
  safeRemove(safeSession(), STORAGE_KEYS.apiKeySession);
}
