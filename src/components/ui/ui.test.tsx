import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Dialog } from '@/components/ui/Dialog';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SettingsProvider } from '@/context/SettingsContext';

function DialogHarness() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open modal
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Confirm action">
        <p>Body copy</p>
        <button type="button" onClick={() => setOpen(false)}>
          Confirm
        </button>
      </Dialog>
    </div>
  );
}

describe('UI primitives and ThemeToggle', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.fontSize = '';
  });

  it('exposes progressbar semantics and text', () => {
    render(
      <ProgressBar
        value={3}
        max={5}
        label="E-Commerce progress"
        showText
        text="3 of 5 modules"
      />,
    );
    const bar = screen.getByRole('progressbar', { name: 'E-Commerce progress' });
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '5');
    expect(bar).toHaveAttribute('aria-valuenow', '3');
    expect(screen.getByText('3 of 5 modules')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
  });

  it('opens Dialog, traps focus, closes on Escape, and restores focus', async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);

    const trigger = screen.getByRole('button', { name: 'Open modal' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Confirm action' });
    expect(dialog).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    expect(trigger).toHaveFocus();
  });

  it('supports arrow-key navigation in SegmentedControl', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [val, setVal] = useState<'dark' | 'light' | 'system'>('dark');
      return (
        <SegmentedControl
          ariaLabel="Theme"
          value={val}
          onChange={setVal}
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
            { value: 'system', label: 'System' },
          ]}
        />
      );
    }
    render(<Harness />);
    const dark = screen.getByRole('radio', { name: 'Dark' });
    dark.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true');
  });

  it('toggles dark and light themes and updates data-theme attribute', async () => {
    const user = userEvent.setup();
    render(
      <SettingsProvider>
        <ThemeToggle />
      </SettingsProvider>,
    );

    const btn = screen.getByRole('button', { name: 'Switch to light theme' });
    await user.click(btn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });
});
