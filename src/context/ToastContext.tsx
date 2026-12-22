import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ToastViewport, type ToastItem, type ToastOptions } from '@/components/ui/Toast';

export interface ToastContextValue {
  showToast: (options: ToastOptions) => string;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const MAX_TOASTS = 2;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());
  const counterRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (options: ToastOptions): string => {
      counterRef.current += 1;
      const id = `toast-${counterRef.current}`;
      const duration = options.durationMs ?? (options.variant === 'error' ? 6000 : 4000);
      const item: ToastItem = {
        ...options,
        id,
        variant: options.variant ?? 'info',
      };

      setToasts((prev) => {
        const next = [...prev, item];
        while (next.length > MAX_TOASTS) {
          const evicted = next.shift();
          if (evicted) {
            const evictedTimer = timersRef.current.get(evicted.id);
            if (evictedTimer !== undefined) {
              window.clearTimeout(evictedTimer);
              timersRef.current.delete(evicted.id);
            }
          }
        }
        return next;
      });

      if (duration > 0) {
        const handle = window.setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, handle);
      }
      return id;
    },
    [dismissToast],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}
