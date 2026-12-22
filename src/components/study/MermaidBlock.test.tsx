import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsProvider } from '@/context/SettingsContext';
import { ToastProvider } from '@/context/ToastContext';
import { resetMermaidCacheForTests } from '@/lib/markdown/mermaidRuntime';
import { MermaidBlock } from './MermaidBlock';

const mockInitialize = vi.fn();
const mockRender = vi.fn();

vi.mock('mermaid', () => ({
  default: {
    initialize: (...args: unknown[]) => mockInitialize(...args),
    render: (...args: unknown[]) => mockRender(...args),
  },
}));

function renderBlock(code: string) {
  return render(
    <SettingsProvider>
      <ToastProvider>
        <MermaidBlock code={code} />
      </ToastProvider>
    </SettingsProvider>,
  );
}

describe('MermaidBlock', () => {
  beforeEach(() => {
    resetMermaidCacheForTests();
    mockInitialize.mockReset();
    mockRender.mockReset();
    // Ensure IntersectionObserver triggers immediately in jsdom (not present by default).
    vi.stubGlobal('IntersectionObserver', undefined);
  });

  it('renders diagram SVG, exposes accessible name, and opens expand modal with zoom & source toggle', async () => {
    const user = userEvent.setup();
    mockRender.mockResolvedValue({
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect width="100" height="60"/></svg>',
    });

    const code = `---\naccTitle: RSA flow\naccDescr: Encrypt then decrypt\n---\nflowchart TD\nA-->B`;
    const { container } = renderBlock(code);

    await waitFor(() => {
      expect(container.querySelector('[data-rendered="true"]')).toBeInTheDocument();
    });
    expect(mockInitialize).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('img', { name: 'RSA flow: Encrypt then decrypt' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tap to expand' }));
    const dialog = screen.getByRole('dialog', { name: 'RSA flow' });
    expect(dialog).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByText('150%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'View source' }));
    expect(dialog.querySelector('pre code')?.textContent).toContain('flowchart TD');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders safe error fallback with source and copy button on broken diagram', async () => {
    mockRender.mockRejectedValue(new Error('Parse error'));
    const { container } = renderBlock('flowchart TD\nA -->');

    await waitFor(() => {
      expect(container.querySelector('.mermaid-error')).toBeInTheDocument();
    });
    expect(screen.getByText("Diagram couldn't render")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy source' })).toBeInTheDocument();
  });
});
