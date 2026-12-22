import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ProjectMilestone } from '@/types';
import { ExpenseTracker } from './ExpenseTracker';
import { MilestoneList } from './MilestoneList';
import { formatInr, isMilestoneOverdue, isSafeHttpUrl } from './projectUtils';

describe('Project-II helpers and components', () => {
  it('validates safe http/https URLs only', () => {
    expect(isSafeHttpUrl('https://github.com/example/repo')).toBe(true);
    expect(isSafeHttpUrl('http://localhost:3000')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>')).toBe(false);
    expect(isSafeHttpUrl('not a url')).toBe(false);
  });

  it('detects overdue milestones accurately', () => {
    const base: ProjectMilestone = {
      id: 'm1',
      title: 'Synopsis',
      co: ['CO4'],
      due: '2026-01-10',
      status: 'todo',
      notes: '',
    };
    expect(isMilestoneOverdue(base, '2026-01-11')).toBe(true);
    expect(isMilestoneOverdue({ ...base, status: 'doing' }, '2026-01-11')).toBe(true);
    expect(isMilestoneOverdue({ ...base, status: 'done' }, '2026-01-11')).toBe(false);
    expect(isMilestoneOverdue(base, '2026-01-10')).toBe(false);
    expect(isMilestoneOverdue({ ...base, due: undefined }, '2026-01-11')).toBe(false);
  });

  it('formats INR with Indian digit grouping', () => {
    expect(formatInr(125000)).toBe('₹1,25,000');
  });

  it('cycles milestone status, adds custom milestone, and confirms delete when notes exist', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onFlush = vi.fn();
    const initial: ProjectMilestone[] = [
      { id: 'ms-1', title: 'Draft SRS', co: ['CO1'], status: 'todo', notes: 'Important note' },
    ];

    render(<MilestoneList milestones={initial} onChange={onChange} onFlush={onFlush} />);

    await user.click(screen.getByRole('button', { name: /Draft SRS: To do/ }));
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'ms-1', status: 'doing' }),
    ]);

    await user.click(screen.getByRole('button', { name: /Expand notes for Draft SRS/ }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('dialog', { name: 'Delete milestone?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete milestone' }));
    expect(onChange).toHaveBeenLastCalledWith([]);

    await user.click(screen.getByRole('button', { name: 'Add milestone' }));
    await user.type(screen.getByLabelText('Title'), 'Deploy demo');
    await user.click(screen.getByRole('button', { name: 'CO2' }));
    await user.click(screen.getByRole('button', { name: 'Save milestone' }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ title: 'Deploy demo', co: ['CO2'], status: 'todo' }),
      ]),
    );
  });

  it('computes total spent and remaining budget including over-budget state', () => {
    render(
      <ExpenseTracker
        budget={1000}
        expenses={[
          { id: 'e1', date: '2026-02-01', item: 'Domain', category: 'Software & Domain', amount: 800 },
          { id: 'e2', date: '2026-02-02', item: 'Printing', category: 'Printing & Binding', amount: 450 },
        ]}
        onChange={vi.fn()}
        onFlush={vi.fn()}
      />,
    );
    expect(screen.getByText('₹1,250')).toBeInTheDocument();
    expect(screen.getByText('-₹250')).toBeInTheDocument();
  });
});
