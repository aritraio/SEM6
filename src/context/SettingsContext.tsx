import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS } from '@/lib/constants';
import { createDefaultSettings } from '@/lib/schema';
import { loadSettings, saveSettings } from '@/services/storageService';
import type { FontScale, ResolvedTheme, SettingsData, ThemePref } from '@/types';

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export interface SettingsContextValue {
  settings: SettingsData;
  theme: ThemePref;
  resolvedTheme: ResolvedTheme;
  model: string;
  fontScale: FontScale;
  storageUnavailable: boolean;
  dataCorrupted: boolean;
  setTheme: (theme: ThemePref) => void;
  toggleDarkLight: () => void;
  setModel: (model: string) => void;
  setFontScale: (scale: FontScale) => void;
  dismissInstallPrompt: () => void;
  replaceSettings: (next: SettingsData) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => loadSettings());
  const [settings, setSettings] = useState<SettingsData>(initial.data);
  const [storageUnavailable, setStorageUnavailable] = useState<boolean>(initial.storageUnavailable);
  const [dataCorrupted] = useState<boolean>(initial.corrupted);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);

  const resolvedTheme: ResolvedTheme =
    settings.theme === 'system' ? systemTheme : settings.theme;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'light' : 'dark');
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'light') {
      root.setAttribute('data-theme', 'light');
    } else {
      root.removeAttribute('data-theme');
    }
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.style.fontSize =
      settings.fontScale === 100 ? '' : `${settings.fontScale}%`;
  }, [settings.fontScale]);

  // Cross-tab sync (Should)
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEYS.settings) return;
      const loaded = loadSettings();
      setSettings(loaded.data);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const commit = useCallback((updater: (prev: SettingsData) => SettingsData) => {
    setSettings((prev) => {
      const next = updater(prev);
      const result = saveSettings(next);
      if (result.storageUnavailable) {
        queueMicrotask(() => setStorageUnavailable(true));
      }
      return next;
    });
  }, []);

  const setTheme = useCallback(
    (theme: ThemePref) => {
      commit((prev) => ({ ...prev, theme }));
    },
    [commit],
  );

  const toggleDarkLight = useCallback(() => {
    commit((prev) => {
      const current = prev.theme === 'system' ? getSystemTheme() : prev.theme;
      return { ...prev, theme: current === 'dark' ? 'light' : 'dark' };
    });
  }, [commit]);

  const setModel = useCallback(
    (model: string) => {
      const clean = model.trim();
      if (!clean) return;
      commit((prev) => ({ ...prev, model: clean }));
    },
    [commit],
  );

  const setFontScale = useCallback(
    (fontScale: FontScale) => {
      commit((prev) => ({ ...prev, fontScale }));
    },
    [commit],
  );

  const dismissInstallPrompt = useCallback(() => {
    commit((prev) => ({ ...prev, installPromptDismissedAt: new Date().toISOString() }));
  }, [commit]);

  const replaceSettings = useCallback(
    (next: SettingsData) => {
      commit(() => next);
    },
    [commit],
  );

  const resetSettings = useCallback(() => {
    commit(() => createDefaultSettings());
  }, [commit]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      theme: settings.theme,
      resolvedTheme,
      model: settings.model,
      fontScale: settings.fontScale,
      storageUnavailable,
      dataCorrupted,
      setTheme,
      toggleDarkLight,
      setModel,
      setFontScale,
      dismissInstallPrompt,
      replaceSettings,
      resetSettings,
    }),
    [
      settings,
      resolvedTheme,
      storageUnavailable,
      dataCorrupted,
      setTheme,
      toggleDarkLight,
      setModel,
      setFontScale,
      dismissInstallPrompt,
      replaceSettings,
      resetSettings,
    ],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
