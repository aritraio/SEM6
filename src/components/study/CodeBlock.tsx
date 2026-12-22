import { Check, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useToast } from '@/context/ToastContext';

export function CodeBlock({
  rawCode,
  language,
  children,
}: {
  rawCode: string;
  language?: string;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      showToast({ message: 'Copied', variant: 'success', durationMs: 2000 });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast({ message: 'Could not copy code.', variant: 'error', durationMs: 3000 });
    }
  };

  return (
    <div className="code-block-wrap">
      {rawCode.trim().length > 0 && (
        <button
          type="button"
          onClick={() => {
            void handleCopy();
          }}
          aria-label="Copy code"
          className="no-print absolute top-2 right-2 flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface/90 text-muted transition-colors hover:bg-surface hover:text-fg"
        >
          {copied ? (
            <Check className="h-4 w-4 text-success" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      )}
      <pre
        className="code-block pr-12"
        tabIndex={0}
        role="region"
        aria-label={language ? `${language} code` : 'Code block'}
        data-language={language || undefined}
      >
        {children}
      </pre>
    </div>
  );
}
