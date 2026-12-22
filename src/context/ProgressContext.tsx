import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { MAX_ATTEMPTS, STORAGE_KEYS } from '@/lib/constants';
import { createDefaultProgress } from '@/lib/schema';
import { loadProgress, saveProgress } from '@/services/storageService';
import type { ProgressData, QuizAttempt } from '@/types';

export interface ProgressContextValue {
  progress: ProgressData;
  storageUnavailable: boolean;
  dataCorrupted: boolean;
  isComplete: (moduleId: string) => boolean;
  toggleComplete: (moduleId: string) => boolean;
  setComplete: (moduleId: string, complete: boolean) => void;
  recordAttempt: (attempt: QuizAttempt) => void;
  markVisited: (moduleId: string) => void;
  clearAttempts: () => void;
  resetProgress: () => void;
  replaceProgress: (next: ProgressData) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => loadProgress());
  const [progress, setProgress] = useState<ProgressData>(initial.data);
  const [storageUnavailable, setStorageUnavailable] = useState<boolean>(initial.storageUnavailable);
  const [dataCorrupted] = useState<boolean>(initial.corrupted);

  // Cross-tab sync (Should)
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEYS.progress) return;
      const loaded = loadProgress();
      setProgress(loaded.data);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const commit = useCallback((updater: (prev: ProgressData) => ProgressData) => {
    setProgress((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      const result = saveProgress(next);
      if (result.storageUnavailable) {
        queueMicrotask(() => setStorageUnavailable(true));
      }
      return next;
    });
  }, []);

  const isComplete = useCallback(
    (moduleId: string) => Boolean(progress.completed[moduleId]),
    [progress.completed],
  );

  const setComplete = useCallback(
    (moduleId: string, complete: boolean) => {
      commit((prev) => {
        const nextCompleted = { ...prev.completed };
        if (complete) {
          nextCompleted[moduleId] = { at: new Date().toISOString() };
        } else {
          delete nextCompleted[moduleId];
        }
        return { ...prev, completed: nextCompleted };
      });
    },
    [commit],
  );

  const toggleComplete = useCallback(
    (moduleId: string): boolean => {
      const wasComplete = Boolean(progress.completed[moduleId]);
      const nowComplete = !wasComplete;
      commit((prev) => {
        const nextCompleted = { ...prev.completed };
        if (nowComplete) {
          nextCompleted[moduleId] = { at: new Date().toISOString() };
        } else {
          delete nextCompleted[moduleId];
        }
        return { ...prev, completed: nextCompleted };
      });
      return nowComplete;
    },
    [commit, progress.completed],
  );

  const recordAttempt = useCallback(
    (attempt: QuizAttempt) => {
      commit((prev) => ({
        ...prev,
        attempts: [attempt, ...prev.attempts].slice(0, MAX_ATTEMPTS),
      }));
    },
    [commit],
  );

  const markVisited = useCallback(
    (moduleId: string) => {
      commit((prev) => {
        if (prev.lastVisited?.moduleId === moduleId) {
          return prev;
        }
        return {
          ...prev,
          lastVisited: { moduleId, at: new Date().toISOString() },
        };
      });
    },
    [commit],
  );

  const clearAttempts = useCallback(() => {
    commit((prev) => ({ ...prev, attempts: [] }));
  }, [commit]);

  const resetProgress = useCallback(() => {
    commit(() => createDefaultProgress());
  }, [commit]);

  const replaceProgress = useCallback(
    (next: ProgressData) => {
      commit(() => next);
    },
    [commit],
  );

  const value = useMemo<ProgressContextValue>(
    () => ({
      progress,
      storageUnavailable,
      dataCorrupted,
      isComplete,
      toggleComplete,
      setComplete,
      recordAttempt,
      markVisited,
      clearAttempts,
      resetProgress,
      replaceProgress,
    }),
    [
      progress,
      storageUnavailable,
      dataCorrupted,
      isComplete,
      toggleComplete,
      setComplete,
      recordAttempt,
      markVisited,
      clearAttempts,
      resetProgress,
      replaceProgress,
    ],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used inside ProgressProvider');
  }
  return ctx;
}
