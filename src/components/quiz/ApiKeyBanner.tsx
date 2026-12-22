import { KeyRound, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getKeyStorageMode, getMaskedHint } from '@/services/apiKeyStore';

export function ApiKeyBanner() {
  const mode = getKeyStorageMode();
  const hint = getMaskedHint();

  if (mode === 'none' || !hint) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--hue-indigo)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-indigo)_10%,var(--surface))] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-fg">
              Add your Gemini API key to start practicing.
            </p>
            <p className="mt-0.5 text-xs text-muted">
              It stays in this browser and is sent only to Google&apos;s Gemini API.
            </p>
          </div>
        </div>
        <Link
          to="/settings"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-accent-solid px-4 py-2 text-sm font-semibold text-accent-on-solid hover:bg-[var(--accent-hover)]"
        >
          Open Settings
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
      <div className="flex min-w-0 items-center gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
        <p className="truncate text-fg">
          <span className="font-semibold">Key saved</span> ·{' '}
          <span className="text-muted">
            {mode === 'local' ? 'remembered on this device' : 'this session only'}
          </span>{' '}
          · <code className="font-mono text-xs text-fg">{hint}</code>
        </p>
      </div>
      <Link to="/settings" className="min-h-9 inline-flex items-center text-sm font-semibold text-accent hover:underline">
        Manage
      </Link>
    </div>
  );
}
