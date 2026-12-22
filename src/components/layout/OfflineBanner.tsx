import { WifiOff } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useToast } from '@/context/ToastContext';
import { useOnline } from '@/hooks/useOnline';

export function OfflineBanner() {
  const online = useOnline();
  const { showToast } = useToast();
  const prevOnlineRef = useRef(online);

  useEffect(() => {
    if (!prevOnlineRef.current && online) {
      showToast({ message: 'Back online', variant: 'success', durationMs: 3000 });
    }
    prevOnlineRef.current = online;
  }, [online, showToast]);

  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print border-b border-[color-mix(in_srgb,var(--hue-amber)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-amber)_12%,var(--surface))] px-4 py-2 text-sm text-fg"
    >
      <div className="mx-auto flex max-w-3xl items-center gap-2">
        <WifiOff className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
        <span>You&apos;re offline — notes and diagrams still work.</span>
      </div>
    </div>
  );
}
