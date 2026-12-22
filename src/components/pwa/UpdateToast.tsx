import { RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/context/ToastContext';

export function UpdateToast() {
  const { pathname } = useLocation();
  const { showToast } = useToast();
  const [confirmQuizUpdate, setConfirmQuizUpdate] = useState(false);
  const offlineNotifiedRef = useRef(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (offlineReady && !offlineNotifiedRef.current) {
      offlineNotifiedRef.current = true;
      showToast({ message: 'Ready to study offline', variant: 'success' });
      setOfflineReady(false);
    }
  }, [offlineReady, setOfflineReady, showToast]);

  const inQuizSession = /^\/quiz\/[^/]+\/\d+/.test(pathname);

  const handleUpdate = () => {
    if (inQuizSession) {
      setConfirmQuizUpdate(true);
      return;
    }
    void updateServiceWorker(true);
  };

  if (!needRefresh) return null;

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        className="no-print fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--hue-indigo)_45%,transparent)] bg-surface-2 px-4 py-3 text-fg shadow-lg md:right-6 md:bottom-6 md:left-auto"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <RefreshCw className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <p className="text-sm font-semibold">A new version is ready.</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button variant="primary" size="sm" onClick={handleUpdate}>
            Update
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setNeedRefresh(false)}>
            Later
          </Button>
        </div>
      </div>

      <Dialog
        open={confirmQuizUpdate}
        onClose={() => setConfirmQuizUpdate(false)}
        title="Reload to update?"
        description="Updating now reloads the page and discards your current quiz session."
      >
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirmQuizUpdate(false)}>
            Stay in quiz
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setConfirmQuizUpdate(false);
              void updateServiceWorker(true);
            }}
          >
            Update now
          </Button>
        </div>
      </Dialog>
    </>
  );
}
