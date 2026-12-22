import { Copy, Maximize2, TriangleAlert } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/context/ToastContext';
import { enqueueMermaidRender, getCachedMermaidSvg } from '@/lib/markdown/mermaidRuntime';
import { extractMermaidAccMeta, mountSafeSvg } from '@/lib/markdown/mermaidTheme';
import { DiagramModal } from './DiagramModal';

export interface MermaidBlockProps {
  code: string;
}

export function MermaidBlock({ code }: MermaidBlockProps) {
  const { resolvedTheme } = useSettings();
  const { showToast } = useToast();
  const rawId = useId();
  const safeId = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);
  const accMeta = useMemo(() => extractMermaidAccMeta(code), [code]);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const svgHostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [svg, setSvg] = useState<string | null>(() => getCachedMermaidSvg(code, resolvedTheme));
  const [error, setError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const label = accMeta.title || 'Diagram';

  useEffect(() => {
    if (visible) return;
    const node = wrapperRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      queueMicrotask(() => setVisible(true));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    enqueueMermaidRender(code, resolvedTheme, safeId)
      .then((renderedSvg) => {
        if (cancelled) return;
        setError(false);
        setSvg(renderedSvg);
      })
      .catch(() => {
        if (cancelled) return;
        setSvg(null);
        setError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [visible, code, resolvedTheme, safeId]);

  useEffect(() => {
    if (!svg || !svgHostRef.current) return;
    const ok = mountSafeSvg(svgHostRef.current, svg);
    if (!ok) {
      queueMicrotask(() => {
        setSvg(null);
        setError(true);
      });
    }
  }, [svg]);

  const handleCopySource = async () => {
    try {
      await navigator.clipboard.writeText(code);
      showToast({ message: 'Diagram source copied', variant: 'success', durationMs: 2000 });
    } catch {
      showToast({ message: 'Could not copy diagram source.', variant: 'error', durationMs: 3000 });
    }
  };

  if (error) {
    return (
      <div
        ref={wrapperRef}
        className="mermaid-error my-5 rounded-2xl border border-[color-mix(in_srgb,var(--hue-amber)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-amber)_10%,var(--surface))] p-4 text-fg"
      >
        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-warning">
          <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Diagram couldn&apos;t render</span>
        </div>
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer list-none rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-sm font-semibold text-fg">
            View diagram source
          </summary>
          <pre className="code-block mt-2">
            <code>{code}</code>
          </pre>
        </details>
        <div className="mt-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              void handleCopySource();
            }}
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            Copy source
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className="my-5 rounded-2xl border border-line bg-surface p-3 sm:p-4"
      data-rendered={svg ? 'true' : 'false'}
    >
      {!svg ? (
        <div className="flex min-h-[180px] items-center justify-center">
          <Skeleton className="h-40 w-full" />
          <span className="sr-only">Loading diagram…</span>
        </div>
      ) : (
        <>
          <div
            role="img"
            aria-label={accMeta.description ? `${label}: ${accMeta.description}` : label}
            className="overflow-x-auto py-1"
            tabIndex={0}
          >
            <div ref={svgHostRef} className="flex min-w-0 justify-center [&_svg]:max-w-full [&_svg]:h-auto" />
          </div>
          <div className="no-print mt-3 flex justify-center border-t border-line pt-2.5">
            <Button
              variant="secondary"
              size="sm"
              className="min-h-11 px-4"
              onClick={() => setModalOpen(true)}
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              Tap to expand
            </Button>
          </div>
          <DiagramModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title={label}
            description={accMeta.description}
            svg={svg}
            code={code}
          />
        </>
      )}
    </div>
  );
}
