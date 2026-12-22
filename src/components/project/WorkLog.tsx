import { Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import type { WorkLogEntry } from '@/types';
import { localTodayIso } from './projectUtils';

function formatDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0 min';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function WorkLog({
  entries,
  onChange,
  onFlush,
}: {
  entries: readonly WorkLogEntry[];
  onChange: (next: WorkLogEntry[]) => void;
  onFlush: () => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(() => localTodayIso());
  const [minutes, setMinutes] = useState('');
  const [done, setDone] = useState('');
  const [blockers, setBlockers] = useState('');
  const [nextStep, setNextStep] = useState('');

  const sorted = useMemo(
    () =>
      [...entries].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.id.localeCompare(a.id);
      }),
    [entries],
  );

  const totalMinutes = useMemo(
    () => entries.reduce((sum, e) => sum + (e.minutes ?? 0), 0),
    [entries],
  );

  const resetForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setDate(localTodayIso());
    setMinutes('');
    setDone('');
    setBlockers('');
    setNextStep('');
  };

  const openEdit = (entry: WorkLogEntry) => {
    setEditingId(entry.id);
    setDate(entry.date);
    setMinutes(entry.minutes !== undefined ? String(entry.minutes) : '');
    setDone(entry.done);
    setBlockers(entry.blockers);
    setNextStep(entry.next);
    setFormOpen(true);
  };

  const handleSave = () => {
    if (!done.trim() && !nextStep.trim() && !blockers.trim()) return;
    const parsedMin = minutes.trim() === '' ? undefined : Math.max(0, Math.min(10000, Math.round(Number(minutes) || 0)));
    if (editingId) {
      onChange(
        entries.map((item) =>
          item.id === editingId
            ? {
                ...item,
                date: date || localTodayIso(),
                minutes: parsedMin,
                done: done.trim().slice(0, 2000),
                blockers: blockers.trim().slice(0, 1000),
                next: nextStep.trim().slice(0, 1000),
              }
            : item,
        ),
      );
    } else {
      const entry: WorkLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: date || localTodayIso(),
        minutes: parsedMin,
        done: done.trim().slice(0, 2000),
        blockers: blockers.trim().slice(0, 1000),
        next: nextStep.trim().slice(0, 1000),
      };
      onChange([entry, ...entries]);
    }
    resetForm();
    onFlush();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'} · Total:{' '}
            <strong className="text-fg">{formatDuration(totalMinutes)}</strong>
          </span>
        </div>
        {!formOpen && (
          <Button variant="secondary" size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add entry
          </Button>
        )}
      </div>

      {formOpen && (
        <Card className="space-y-3">
          <h3 className="text-sm font-bold text-fg">
            {editingId ? 'Edit work log entry' : 'New work log entry'}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="log-date" className="block text-xs font-semibold text-muted">
                Date
              </label>
              <input
                id="log-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-fg"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="log-min" className="block text-xs font-semibold text-muted">
                Minutes (optional)
              </label>
              <input
                id="log-min"
                type="number"
                min={0}
                max={10000}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                placeholder="e.g. 90"
                className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-base text-fg placeholder:text-muted/70"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="log-done" className="block text-xs font-semibold text-muted">
              Done
            </label>
            <textarea
              id="log-done"
              rows={2}
              maxLength={2000}
              value={done}
              onChange={(e) => setDone(e.target.value)}
              placeholder="What did you build, write, or test?"
              className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-sm text-fg placeholder:text-muted/70"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="log-blockers" className="block text-xs font-semibold text-muted">
              Blockers (optional)
            </label>
            <input
              id="log-blockers"
              type="text"
              maxLength={1000}
              value={blockers}
              onChange={(e) => setBlockers(e.target.value)}
              placeholder="Anything slowing you down?"
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-sm text-fg placeholder:text-muted/70"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="log-next" className="block text-xs font-semibold text-muted">
              Next step (optional)
            </label>
            <input
              id="log-next"
              type="text"
              maxLength={1000}
              value={nextStep}
              onChange={(e) => setNextStep(e.target.value)}
              placeholder="What's next?"
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-sm text-fg placeholder:text-muted/70"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={!done.trim() && !nextStep.trim() && !blockers.trim()}
              onClick={handleSave}
            >
              {editingId ? 'Save changes' : 'Save entry'}
            </Button>
            <Button variant="ghost" onClick={resetForm}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {sorted.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-6 w-6" aria-hidden="true" />}
          title="No work log entries yet"
          description="Record progress, blockers, and next steps — great evidence for your project report and viva."
        />
      ) : (
        <div className="space-y-3">
          {sorted.map((entry) => (
            <Card key={entry.id} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-muted">
                  {entry.date}
                  {entry.minutes !== undefined && entry.minutes > 0
                    ? ` · ${formatDuration(entry.minutes)}`
                    : ''}
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit entry from ${entry.date}`}
                    onClick={() => openEdit(entry)}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete entry from ${entry.date}`}
                    onClick={() => {
                      onChange(entries.filter((item) => item.id !== entry.id));
                      onFlush();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
                  </Button>
                </div>
              </div>
              {entry.done && (
                <p className="text-sm text-fg [overflow-wrap:anywhere]">
                  <span className="font-semibold">Done:</span> {entry.done}
                </p>
              )}
              {entry.blockers && (
                <p className="text-sm text-warning [overflow-wrap:anywhere]">
                  <span className="font-semibold">Blockers:</span> {entry.blockers}
                </p>
              )}
              {entry.next && (
                <p className="text-sm text-muted [overflow-wrap:anywhere]">
                  <span className="font-semibold text-fg">Next:</span> {entry.next}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
