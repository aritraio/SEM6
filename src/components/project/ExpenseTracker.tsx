import { IndianRupee, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import type { ExpenseEntry } from '@/types';
import { formatInr, localTodayIso } from './projectUtils';

const CATEGORIES = [
  'Hosting & API',
  'Hardware',
  'Printing & Binding',
  'Software & Domain',
  'Travel & Misc',
] as const;

export function ExpenseTracker({
  expenses,
  budget,
  onChange,
  onFlush,
}: {
  expenses: readonly ExpenseEntry[];
  budget?: number;
  onChange: (next: ExpenseEntry[]) => void;
  onFlush: () => void;
}) {
  const [date, setDate] = useState(() => localTodayIso());
  const [item, setItem] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [amount, setAmount] = useState('');

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses],
  );
  const remaining = budget !== undefined ? budget - totalSpent : null;

  const sorted = useMemo(
    () =>
      [...expenses].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.id.localeCompare(a.id);
      }),
    [expenses],
  );

  const handleAdd = () => {
    const cleanItem = item.trim();
    const numAmount = Number(amount);
    if (!cleanItem || !Number.isFinite(numAmount) || numAmount < 0) return;

    const entry: ExpenseEntry = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: date || localTodayIso(),
      item: cleanItem.slice(0, 200),
      category,
      amount: Math.min(100_000_000, Math.round(numAmount)),
    };
    onChange([entry, ...expenses]);
    setItem('');
    setAmount('');
    onFlush();
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
            Total spent
          </p>
          <p className="mt-1 text-2xl font-bold text-fg">{formatInr(totalSpent)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
            Budget remaining
          </p>
          <p
            className={cn(
              'mt-1 text-2xl font-bold',
              remaining === null ? 'text-muted' : remaining < 0 ? 'text-danger' : 'text-success',
            )}
          >
            {remaining === null ? 'Not set' : formatInr(remaining)}
          </p>
        </Card>
      </div>

      <Card className="space-y-3">
        <h3 className="text-sm font-bold text-fg">Add expense</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="exp-date" className="block text-xs font-semibold text-muted">
              Date
            </label>
            <input
              id="exp-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-fg"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="exp-cat" className="block text-xs font-semibold text-muted">
              Category
            </label>
            <select
              id="exp-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-fg"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="exp-item" className="block text-xs font-semibold text-muted">
              Item
            </label>
            <input
              id="exp-item"
              type="text"
              maxLength={200}
              value={item}
              onChange={(e) => setItem(e.target.value)}
              placeholder="e.g. Spiral binding for final report"
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="exp-amount" className="block text-xs font-semibold text-muted">
              Amount (INR)
            </label>
            <input
              id="exp-amount"
              type="number"
              min={0}
              max={100_000_000}
              step={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 350"
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70"
            />
          </div>
        </div>
        <Button
          variant="primary"
          disabled={!item.trim() || amount.trim() === '' || Number(amount) < 0}
          onClick={handleAdd}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add expense
        </Button>
      </Card>

      {sorted.length === 0 ? (
        <EmptyState
          icon={<IndianRupee className="h-6 w-6" aria-hidden="true" />}
          title="No expenses recorded"
          description="Track hosting, hardware, printing, and domain costs in INR."
        />
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {sorted.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <p className="text-sm font-semibold text-fg">{entry.item}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span>{entry.date}</span>
                  <Badge variant="neutral">{entry.category}</Badge>
                </div>
              </div>
              <span className="shrink-0 text-sm font-bold text-fg">
                {formatInr(entry.amount)}
              </span>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete expense ${entry.item}`}
                onClick={() => {
                  onChange(expenses.filter((i) => i.id !== entry.id));
                  onFlush();
                }}
              >
                <Trash2 className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
