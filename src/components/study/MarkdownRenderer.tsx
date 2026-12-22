import 'katex/dist/katex.min.css';
import { ExternalLink } from 'lucide-react';
import { isValidElement, memo, useEffect, useMemo, useRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import rehypeSlug from 'rehype-slug';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import {
  remarkDirectivesToComponents,
  type CalloutType,
} from '@/lib/markdown/remarkDirectivesToComponents';
import { cn } from '@/lib/cn';
import { truncateText } from '@/lib/text';
import type { TocHeading } from '@/types';
import { Callout } from './Callout';
import { CodeBlock } from './CodeBlock';
import { MermaidBlock } from './MermaidBlock';
import { TableScroll } from './TableScroll';

const MAX_AI_CHARS = 20_000;
const CALLOUT_TYPES = new Set<CalloutType>(['formula', 'exam-tip', 'warning', 'definition']);

export interface MarkdownRendererProps {
  content: string;
  variant?: 'study' | 'ai';
  className?: string;
  onHeadings?: (headings: TocHeading[]) => void;
}

function extractTextFromChildren(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromChildren).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractTextFromChildren(node.props.children);
  }
  return '';
}

function extractCodeInfo(children: ReactNode): {
  rawCode: string;
  language?: string;
} {
  if (isValidElement<{ className?: string; children?: ReactNode }>(children)) {
    const className = children.props.className ?? '';
    const langMatch = /language-([^\s]+)/.exec(className);
    const rawCode = extractTextFromChildren(children.props.children).replace(/\n$/, '');
    return {
      rawCode,
      language: langMatch?.[1],
    };
  }
  return { rawCode: extractTextFromChildren(children).replace(/\n$/, '') };
}

function scrollAndFocusHeading(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  el.setAttribute('tabindex', '-1');
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.focus({ preventScroll: true });
}

function createComponents(variant: 'study' | 'ai'): Components {
  return {
    h1({ children }) {
      if (variant === 'study') {
        // ModulePage renders the canonical page H1 from curriculum.ts.
        return null;
      }
      return <h3 className="mt-4 mb-2 text-base font-bold text-fg">{children}</h3>;
    },
    h2({ id, children, ...props }) {
      return (
        <h2 id={id} {...props}>
          {children}
          {variant === 'study' && id && (
            <button
              type="button"
              onClick={() => scrollAndFocusHeading(id)}
              aria-label={`Jump to section ${extractTextFromChildren(children)}`}
              className="heading-anchor no-print"
            >
              #
            </button>
          )}
        </h2>
      );
    },
    h3({ id, children, ...props }) {
      return (
        <h3 id={id} {...props}>
          {children}
          {variant === 'study' && id && (
            <button
              type="button"
              onClick={() => scrollAndFocusHeading(id)}
              aria-label={`Jump to subsection ${extractTextFromChildren(children)}`}
              className="heading-anchor no-print"
            >
              #
            </button>
          )}
        </h3>
      );
    },
    aside(props: ComponentPropsWithoutRef<'aside'> & { 'data-callout'?: string; 'data-title'?: string }) {
      const calloutType = props['data-callout'];
      const title = props['data-title'];
      if (
        variant === 'study' &&
        typeof calloutType === 'string' &&
        CALLOUT_TYPES.has(calloutType as CalloutType)
      ) {
        return (
          <Callout type={calloutType as CalloutType} title={title}>
            {props.children}
          </Callout>
        );
      }
      return <aside {...props} />;
    },
    table({ children }) {
      return (
        <TableScroll label="Table">
          <table>{children}</table>
        </TableScroll>
      );
    },
    th({ children, ...props }) {
      return (
        <th scope="col" {...props}>
          {children}
        </th>
      );
    },
    a({ href, children, ...props }) {
      const isExternal = typeof href === 'string' && /^https?:\/\//i.test(href);
      if (isExternal) {
        return (
          <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
            {children}
            <ExternalLink
              className="ml-1 inline-block h-3.5 w-3.5 align-baseline"
              aria-hidden="true"
            />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        );
      }
      return (
        <a href={href} {...props}>
          {children}
        </a>
      );
    },
    img({ alt, ...props }) {
      return <img alt={alt ?? ''} loading="lazy" decoding="async" {...props} />;
    },
    input(props) {
      if (props.type === 'checkbox') {
        return (
          <input
            type="checkbox"
            checked={Boolean(props.checked)}
            disabled
            readOnly
            aria-label="Syllabus topic"
          />
        );
      }
      return <input {...props} />;
    },
    pre({ children }) {
      const { rawCode, language } = extractCodeInfo(children);
      if (language === 'mermaid' && variant === 'study') {
        return <MermaidBlock code={rawCode} />;
      }
      return (
        <CodeBlock rawCode={rawCode} language={language}>
          {children}
        </CodeBlock>
      );
    },
  };
}

function MarkdownRendererImpl({
  content,
  variant = 'study',
  className,
  onHeadings,
}: MarkdownRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const safeContent = useMemo(
    () => (variant === 'ai' ? truncateText(content, MAX_AI_CHARS) : content),
    [content, variant],
  );

  const remarkPlugins = useMemo(
    () =>
      variant === 'study'
        ? [remarkGfm, remarkMath, remarkDirective, remarkDirectivesToComponents]
        : [remarkGfm, remarkMath],
    [variant],
  );

  const rehypePlugins = useMemo(
    () =>
      variant === 'study'
        ? [rehypeSlug, [rehypeKatex, { throwOnError: false, strict: false }] as [typeof rehypeKatex, object]]
        : [[rehypeKatex, { throwOnError: false, strict: false }] as [typeof rehypeKatex, object]],
    [variant],
  );

  const components = useMemo(() => createComponents(variant), [variant]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Ensure scrollable display-math blocks are keyboard-focusable (WCAG 2.2 / axe).
    container.querySelectorAll<HTMLElement>('.katex-display').forEach((el) => {
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'region');
      if (!el.getAttribute('aria-label')) {
        el.setAttribute('aria-label', 'Formula');
      }
    });

    if (!onHeadings || variant !== 'study') return;
    const nodes = container.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id]');
    const list: TocHeading[] = [];
    nodes.forEach((node) => {
      if (node.closest('.exercise')) return;
      const level = node.tagName === 'H2' ? 2 : 3;
      const text = (node.textContent ?? '').replace(/#$/, '').trim();
      if (node.id && text) {
        list.push({ id: node.id, text, level });
      }
    });
    onHeadings(list);
  }, [safeContent, variant, onHeadings]);

  return (
    <div
      ref={containerRef}
      className={cn('prose-study', variant === 'ai' && 'prose-ai', className)}
    >
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={components}
      >
        {safeContent}
      </ReactMarkdown>
    </div>
  );
}

export const MarkdownRenderer = memo(MarkdownRendererImpl);
