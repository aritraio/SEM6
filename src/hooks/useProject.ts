import { useCallback, useEffect, useRef, useState } from 'react';
import { createDefaultProject } from '@/lib/schema';
import { loadProject, saveProject } from '@/services/storageService';
import type { ProjectData } from '@/types';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useProject(debounceMs = 400) {
  const [initial] = useState(() => loadProject());
  const [project, setProjectState] = useState<ProjectData>(initial.data);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const latestRef = useRef<ProjectData>(initial.data);
  const dirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const flush = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    const result = saveProject(latestRef.current);
    setSaveStatus(result.ok ? 'saved' : 'error');
  }, []);

  const updateProject = useCallback(
    (updater: (prev: ProjectData) => ProjectData) => {
      setProjectState((prev) => {
        const next = updater(prev);
        latestRef.current = next;
        dirtyRef.current = true;
        return next;
      });
      setSaveStatus('saving');
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (!dirtyRef.current) return;
        dirtyRef.current = false;
        const result = saveProject(latestRef.current);
        setSaveStatus(result.ok ? 'saved' : 'error');
      }, debounceMs);
    },
    [debounceMs],
  );

  const replaceProject = useCallback((next: ProjectData) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    latestRef.current = next;
    dirtyRef.current = false;
    setProjectState(next);
    const result = saveProject(next);
    setSaveStatus(result.ok ? 'saved' : 'error');
  }, []);

  const resetProject = useCallback(() => {
    replaceProject(createDefaultProject());
  }, [replaceProject]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      if (dirtyRef.current) {
        saveProject(latestRef.current);
        dirtyRef.current = false;
      }
    };
  }, []);

  return {
    project,
    saveStatus,
    updateProject,
    replaceProject,
    resetProject,
    flush,
  };
}
