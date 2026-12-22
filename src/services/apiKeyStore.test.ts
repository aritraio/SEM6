import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '@/lib/constants';
import { getKey, getKeyStorageMode, getMaskedHint, hasKey, removeKey, saveKey } from './apiKeyStore';

describe('apiKeyStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    removeKey();
  });

  it('stores in localStorage when remember is true', () => {
    saveKey('AIzaSyTestLocalKey0000000000000000001234', true);
    expect(window.localStorage.getItem(STORAGE_KEYS.apiKeyLocal)).toBe(
      'AIzaSyTestLocalKey0000000000000000001234',
    );
    expect(window.sessionStorage.getItem(STORAGE_KEYS.apiKeySession)).toBeNull();
    expect(getKeyStorageMode()).toBe('local');
    expect(hasKey()).toBe(true);
    expect(getMaskedHint()).toBe('AIza…1234');
  });

  it('stores in sessionStorage when remember is false and clears local', () => {
    saveKey('AIzaSyOldLocalKey0000000000000000009999', true);
    saveKey('AIzaSySessionKey0000000000000000005678', false);
    expect(window.localStorage.getItem(STORAGE_KEYS.apiKeyLocal)).toBeNull();
    expect(window.sessionStorage.getItem(STORAGE_KEYS.apiKeySession)).toBe(
      'AIzaSySessionKey0000000000000000005678',
    );
    expect(getKeyStorageMode()).toBe('session');
    expect(getKey()).toBe('AIzaSySessionKey0000000000000000005678');
    expect(getMaskedHint()).toBe('AIza…5678');
  });

  it('removes key from both storages', () => {
    saveKey('AIzaSyTestLocalKey0000000000000000001234', true);
    removeKey();
    expect(hasKey()).toBe(false);
    expect(getKey()).toBeNull();
    expect(getMaskedHint()).toBeNull();
    expect(getKeyStorageMode()).toBe('none');
  });

  it('masks short keys safely', () => {
    expect(getMaskedHint('short')).toBe('••••');
  });
});
