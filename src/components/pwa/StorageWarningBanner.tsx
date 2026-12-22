import { TriangleAlert } from 'lucide-react';
import { useProgress } from '@/context/ProgressContext';
import { useSettings } from '@/context/SettingsContext';

export function StorageWarningBanner() {
  const { storageUnavailable: settingsBlocked } = useSettings();
  const { storageUnavailable: progressBlocked } = useProgress();

  if (!settingsBlocked && !progressBlocked) return null;

  return (
    <div
      role="alert"
      className="no-print border-b border-[color-mix(in_srgb,var(--hue-amber)_45%,transparent)] bg-[color-mix(in_srgb,var(--hue-amber)_14%,var(--surface))] px-4 py-2 text-xs text-fg md:pl-64"
    >
      <div className="mx-auto flex max-w-3xl items-center gap-2">
        <TriangleAlert className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
        <span>
          Browser storage is unavailable (private mode or blocked). Changes stay in memory for this
          tab only — export a backup in Settings if needed.
        </span>
      </div>
    </div>
  );
}
