import { Download, Share, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { useSettings } from '@/context/SettingsContext';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { APP_NAME } from '@/lib/constants';

export function InstallCard({ variant = 'card' }: { variant?: 'card' | 'row' }) {
  const { settings, dismissInstallPrompt } = useSettings();
  const { installed, canPrompt, isIosSafari, promptInstall } = useInstallPrompt();

  if (installed) {
    if (variant === 'row') {
      return (
        <p className="text-sm text-success">Installed on this device — ready offline.</p>
      );
    }
    return null;
  }

  if (variant === 'card' && settings.installPromptDismissedAt) {
    return null;
  }

  if (variant === 'card' && !canPrompt && !isIosSafari) {
    return null;
  }

  if (variant === 'row') {
    return (
      <div className="space-y-2">
        {canPrompt ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              void promptInstall();
            }}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Install app
          </Button>
        ) : isIosSafari ? (
          <p className="flex items-start gap-2 text-sm text-muted">
            <Share className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>
              On iPhone/iPad Safari: tap <strong className="text-fg">Share</strong> →{' '}
              <strong className="text-fg">Add to Home Screen</strong> to install for offline study.
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted">
            Open your browser menu and choose &ldquo;Install app&rdquo; or &ldquo;Add to Home
            screen&rdquo; to use offline like a native app.
          </p>
        )}
      </div>
    );
  }

  return (
    <Card className="flex items-start gap-3 border-[color-mix(in_srgb,var(--hue-indigo)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-indigo)_8%,var(--surface))]">
      <Download className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm font-bold text-fg">Install {APP_NAME}</p>
        {canPrompt ? (
          <>
            <p className="text-xs text-muted">
              Add it to your home screen for fast, full-screen offline study.
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                void promptInstall();
              }}
            >
              Install app
            </Button>
          </>
        ) : (
          <p className="text-xs text-muted">
            In Safari, tap <strong className="text-fg">Share</strong> →{' '}
            <strong className="text-fg">Add to Home Screen</strong> for full-screen offline study.
          </p>
        )}
      </div>
      <IconButton label="Dismiss install prompt" onClick={dismissInstallPrompt}>
        <X className="h-4 w-4 text-muted" aria-hidden="true" />
      </IconButton>
    </Card>
  );
}
