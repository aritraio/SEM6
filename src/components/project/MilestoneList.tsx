import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  CircleDot,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { cn } from '@/lib/cn';
import type { MilestoneStatus, ProjectMilestone } from '@/types';
import { isMilestoneOverdue, localTodayIso } from './projectUtils';

const CO_OPTIONS = ['CO1', 'CO2', 'CO3', 'CO4'] as const;

const NEXT_STATUS: Record<MilestoneStatus, MilestoneStatus> = {
  todo: 'doing',
  doing: 'done',
  done: 'todo',
};

const STATUS_LABEL: Record<MilestoneStatus, string> = {
  todo: 'To do',
  doing: 'In progress',
  done: 'Done',
};

function formatDueDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(
    new Date(y, m - 1, d),
  );
}

export function MilestoneList({
  milestones,
  onChange,
  onFlush,
}: {
  milestones: readonly ProjectMilestone[];
  onChange: (next: ProjectMilestone[]) => void;
  onFlush: () => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ProjectMilestone | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCos, setNewCos] = useState<string[]>([]);
  const [newDue, setNewDue] = useState('');

  const today = localTodayIso();

  const toggleCo = (co: string) => {
    setNewCos((prev) => (prev.includes(co) ? prev.filter((c) => c !== co) : [...prev, co]));
  };

  const handleCycle = (ms: ProjectMilestone) => {
    const next = milestones.map((item) =>
      item.id === ms.id ? { ...item, status: NEXT_STATUS[item.status] } : item,
    );
    onChange(next);
    onFlush();
  };

  const handleAdd = () => {
    const title = newTitle.trim();
    if (!title) return;
    const item: ProjectMilestone = {
      id: `ms-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.slice(0, 200),
      co: newCos,
      due: newDue || undefined,
      status: 'todo',
      notes: '',
    };
    onChange([...milestones, item]);
    setNewTitle('');
    setNewCos([]);
    setNewDue('');
    setShowAdd(false);
    onFlush();
  };

  const handleRequestDelete = (ms: ProjectMilestone) => {
    if (ms.notes.trim().length > 0) {
      setConfirmDelete(ms);
    } else {
      onChange(milestones.filter((item) => item.id !== ms.id));
      onFlush();
    }
  };

  return (
    <div className="space-y-4">
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {milestones.map((ms) => {
          const overdue = isMilestoneOverdue(ms, today);
          const expanded = expandedId === ms.id;
          return (
            <div key={ms.id} className="px-3 py-2.5 sm:px-4">
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCycle(ms)}
                  aria-label={`${ms.title}: ${STATUS_LABEL[ms.status]}. Activate to mark ${STATUS_LABEL[NEXT_STATUS[ms.status]]}.`}
                  className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-surface-2"
                >
                  {ms.status === 'done' ? (
                    <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
                  ) : ms.status === 'doing' ? (
                    <CircleDot className="h-5 w-5 text-accent" aria-hidden="true" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted" aria-hidden="true" />
                  )}
                </button>

                <div className="min-w-0 flex-1 pt-2">
                  <p
                    className={cn(
                      'text-sm font-semibold leading-snug [overflow-wrap:anywhere]',
                      ms.status === 'done' ? 'text-muted line-through' : 'text-fg',
                    )}
                  >
                    {ms.title}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-medium text-muted">{STATUS_LABEL[ms.status]}</span>
                    {ms.co.map((co) => (
                      <Badge key={co} variant="neutral">
                        {co}
                      </Badge>
                    ))}
                    {ms.due && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold',
                          overdue
                            ? 'border-[color-mix(in_srgb,var(--hue-rose)_45%,transparent)] bg-[color-mix(in_srgb,var(--hue-rose)_12%,var(--surface))] text-danger'
                            : 'border-line bg-surface-2 text-muted',
                        )}
                      >
                        {overdue && <AlertCircle className="h-3 w-3" aria-hidden="true" />}
                        {overdue ? `Overdue · ${formatDueDate(ms.due)}` : `Due ${formatDueDate(ms.due)}`}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-label={expanded ? `Collapse notes for ${ms.title}` : `Expand notes for ${ms.title}`}
                  onClick={() => setExpandedId(expanded ? null : ms.id)}
                  className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-fg"
                >
                  {expanded ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {expanded && (
                <div className="mt-3 space-y-3 border-t border-line pt-3 sm:pl-13">
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="space-y-1">
                      <label htmlFor={`due-${ms.id}`} className="block text-xs font-semibold text-muted">
                        Due date
                      </label>
                      <input
                        id={`due-${ms.id}`}
                        type="date"
                        value={ms.due ?? ''}
                        onChange={(e) => {
                          onChange(
                            milestones.map((item) =>
                              item.id === ms.id ? { ...item, due: e.target.value || undefined } : item,
                            ),
                          );
                        }}
                        onBlur={onFlush}
                        className="min-h-11 rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-fg"
                      />
                    </div>
                    <Button variant="danger" size="sm" onClick={() => handleRequestDelete(ms)}>
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor={`notes-${ms.id}`} className="block text-xs font-semibold text-muted">
                      Notes
                    </label>
                    <textarea
                      id={`notes-${ms.id}`}
                      rows={3}
                      maxLength={4000}
                      value={ms.notes}
                      onChange={(e) => {
                        onChange(
                          milestones.map((item) =>
                            item.id === ms.id ? { ...item, notes: e.target.value } : item,
                          ),
                        );
                      }}
                      onBlur={onFlush}
                      placeholder="Links, supervisor feedback, or checklist notes…"
                      className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-fg placeholder:text-muted/70"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!showAdd ? (
        <Button variant="secondary" onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add milestone
        </Button>
      ) : (
        <Card className="space-y-3">
          <h3 className="text-sm font-bold text-fg">New milestone</h3>
          <div className="space-y-1.5">
            <label htmlFor="ms-new-title" className="block text-xs font-semibold text-muted">
              Title
            </label>
            <input
              id="ms-new-title"
              type="text"
              maxLength={200}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Deploy backend API on staging"
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">COs:</span>
            {CO_OPTIONS.map((co) => {
              const active = newCos.includes(co);
              return (
                <button
                  key={co}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleCo(co)}
                  className={cn(
                    'min-h-9 rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                    active
                      ? 'border-accent bg-accent-solid text-accent-on-solid'
                      : 'border-line bg-surface-2 text-fg hover:border-accent/40',
                  )}
                >
                  {co}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ms-new-due" className="block text-xs font-semibold text-muted">
              Due date (optional)
            </label>
            <input
              id="ms-new-due"
              type="date"
              value={newDue}
              onChange={(e) => setNewDue(e.target.value)}
              className="min-h-11 rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-fg"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="primary" disabled={!newTitle.trim()} onClick={handleAdd}>
              Save milestone
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setShowAdd(false);
                setNewTitle('');
                setNewCos([]);
                setNewDue('');
              }}
            >
              Cancel
            </Button>
          </div>
        </Card>
      )}

      <Dialog
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Delete milestone?"
        description={
          confirmDelete ? `This removes "${confirmDelete.title}" and its saved notes.` : undefined
        }
      >
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirmDelete(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (confirmDelete) {
                onChange(milestones.filter((item) => item.id !== confirmDelete.id));
                onFlush();
              }
              setConfirmDelete(null);
            }}
          >
            Delete milestone
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
