import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsProvider } from '@/context/SettingsContext';
import { ToastProvider } from '@/context/ToastContext';
import { resetMermaidCacheForTests } from '@/lib/markdown/mermaidRuntime';
import { MarkdownRenderer } from './MarkdownRenderer';

vi.mock('mermaid', () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn().mockResolvedValue({
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 40"><rect width="80" height="40"/></svg>',
    }),
  },
}));

function renderMd(content: string, variant: 'study' | 'ai' = 'study') {
  return render(
    <SettingsProvider>
      <ToastProvider>
        <MarkdownRenderer content={content} variant={variant} />
      </ToastProvider>
    </SettingsProvider>,
  );
}

describe('MarkdownRenderer', () => {
  beforeEach(() => {
    resetMermaidCacheForTests();
    vi.stubGlobal('IntersectionObserver', undefined);
  });

  it('skips leading H1 in study variant and renders headings with IDs', () => {
    renderMd(`# Module 3: Cryptography\n\n## 1. Simple Overview\n\nHello world.\n\n### Subtopic\n\nMore.`);
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /1\. Simple Overview/ })).toHaveAttribute(
      'id',
      '1-simple-overview',
    );
    expect(screen.getByRole('heading', { level: 3, name: /Subtopic/ })).toHaveAttribute(
      'id',
      'subtopic',
    );
  });

  it('renders inline and display KaTeX math and wraps tables in scrollable region', () => {
    const { container } = renderMd(
      `Inline $a^2 + b^2 = c^2$ here.\n\n$$\nn = p \\times q\n$$\n\n| Col A | Col B |\n| --- | --- |\n| 1 | 2 |`,
    );
    expect(container.querySelectorAll('.katex').length).toBeGreaterThanOrEqual(2);
    expect(container.querySelector('.katex-display')).toBeInTheDocument();
    const region = screen.getByRole('region', { name: 'Table' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region.querySelector('th[scope="col"]')).toBeInTheDocument();
  });

  it('renders all four callout directives with titles and body copy', () => {
    renderMd(
      `:::formula{title="RSA keys"}\n$$n=pq$$\n:::\n\n:::exam-tip{title="Tip"}\nRemember mod.\n:::\n\n:::warning{title="Mistake"}\nDo not skip.\n:::\n\n:::definition{title="Ciphertext"}\nEncrypted text.\n:::`,
    );
    expect(screen.getByRole('complementary', { name: 'RSA keys' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Tip' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Mistake' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Ciphertext' })).toBeInTheDocument();
  });

  it('renders exercise directive with native details toggled by click', async () => {
    const user = userEvent.setup();
    renderMd(
      `::::exercise{title="Q1 · RSA"}\nFind $n$ for $p=3, q=5$.\n:::answer\n$n = 15$.\n:::\n::::`,
    );
    const section = screen.getByRole('region', { name: 'Q1 · RSA' });
    const details = section.querySelector('details');
    expect(details).not.toBeNull();
    expect(details?.open).toBe(false);

    const summary = screen.getByText('Show answer');
    expect(summary.tagName).toBe('SUMMARY');
    await user.click(summary);
    expect(details?.open).toBe(true);

    summary.focus();
    expect(summary).toHaveFocus();
    await user.click(summary);
    expect(details?.open).toBe(false);
  });

  it('adds safe external link attributes', () => {
    renderMd('Read [Example](https://example.com).');
    const link = screen.getByRole('link', { name: /Example/ });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('escapes raw HTML and disables directives and mermaid in ai variant', () => {
    const { container } = renderMd(
      `<script>alert(1)</script>\n\n:::formula{title="Nope"}\nSecret\n:::\n\n\`\`\`mermaid\nflowchart TD\nA-->B\n\`\`\``,
      'ai',
    );
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument();
    expect(container.querySelector('aside.callout')).toBeNull();
    expect(container.querySelector('[data-rendered]')).toBeNull();
  });

  it('renders MermaidBlock for mermaid fences in study variant', async () => {
    const { container } = renderMd('```mermaid\nflowchart TD\nA-->B\n```', 'study');
    await waitFor(() => {
      expect(container.querySelector('[data-rendered="true"]')).toBeInTheDocument();
    });
  });
});
