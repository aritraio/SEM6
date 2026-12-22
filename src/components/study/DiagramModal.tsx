import { Code2, Copy, Minus, Plus, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/context/ToastContext';
import { mountSafeSvg } from '@/lib/markdown/mermaidTheme';

const ZOOM_STEPS = [100, 150, 200] as const;

export interface DiagramModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  svg: string;
  code: string;
}

export function DiagramModal({
  open,
  onClose,
  title,
  description,
  svg,
  code,
}: DiagramModalProps) {
  const [zoomIndex, setZoomIndex] = useState(0);
  const [showSource, setShowSource] = useState(false);
  const svgRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();

  const zoom = ZOOM_STEPS[zoomIndex] ?? 100;

  useEffect(() => {
    if (!open || showSource || !svg) return;
    const host = svgRef.current;
    if (!host) return;
    mountSafeSvg(host, svg);
    const svgEl = host.querySelector('svg');
    if (svgEl) {
      svgEl.style.maxWidth = 'none';
      svgEl.style.width = `${zoom}%`;
      svgEl.style.height = 'auto';
    }
  }, [open, showSource, svg, zoom]);

  const handleClose = () => {
    setZoomIndex(0);
    setShowSource(false);
    onClose();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      showToast({ message: 'Diagram source copied', variant: 'success', durationMs: 2000 });
    } catch {
      showToast({ message: 'Could not copy diagram source.', variant: 'error', durationMs: 3000 });
    }
  };

  return (
    <Sheet
      open={open}
      onClose={handleClose}
      title={title}
      subtitle={description}
      maxWidthClass="sm:max-w-4xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 p-2">
          <div className="flex items-center gap-1" role="group" aria-label="Zoom controls">
            <IconButton
              label="Zoom out"
              disabled={showSource || zoomIndex === 0}
              onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </IconButton>
            <span className="min-w-12 text-center text-sm font-semibold text-fg">{zoom}%</span>
            <IconButton
              label="Zoom in"
              disabled={showSource || zoomIndex === ZOOM_STEPS.length - 1}
              onClick={() => setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </IconButton>
            <IconButton
              label="Reset zoom"
              disabled={showSource || zoomIndex === 0}
              onClick={() => setZoomIndex(0)}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowSource((prev) => !prev)}
            >
              <Code2 className="h-4 w-4" aria-hidden="true" />
              {showSource ? 'View diagram' : 'View source'}
            </Button>
          </div>
        </div>

        {showSource ? (
          <div className="space-y-3">
            <pre className="code-block">
              <code>{code}</code>
            </pre>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void handleCopy();
              }}
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy source
            </Button>
          </div>
        ) : (
          <div
            role="img"
            aria-label={title}
            className="min-h-[260px] overflow-auto rounded-2xl border border-line bg-surface p-4"
          >
            <div ref={svgRef} className="flex justify-center" />
          </div>
        )}

        {description && <p className="text-center text-sm text-muted">{description}</p>}
      </div>
    </Sheet>
  );
}
