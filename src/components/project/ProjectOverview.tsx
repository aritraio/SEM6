import { ExternalLink, Plus, Trash2, Users, X } from 'lucide-react';
import { useId, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PROJECT_COURSE } from '@/data/curriculum';
import type { ProjectData } from '@/types';
import { isSafeHttpUrl } from './projectUtils';

function TagEditor({
  label,
  placeholder,
  items,
  maxItems,
  maxLen,
  onChange,
  onFlush,
}: {
  label: string;
  placeholder: string;
  items: readonly string[];
  maxItems: number;
  maxLen: number;
  onChange: (next: string[]) => void;
  onFlush: () => void;
}) {
  const inputId = useId();
  const [draft, setDraft] = useState('');

  const add = () => {
    const clean = draft.trim().slice(0, maxLen);
    if (!clean || items.length >= maxItems) return;
    if (items.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setDraft('');
      return;
    }
    onChange([...items, clean]);
    setDraft('');
    onFlush();
  };

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block text-sm font-semibold text-fg">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          type="text"
          value={draft}
          maxLength={maxLen}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70"
        />
        <Button variant="secondary" disabled={!draft.trim() || items.length >= maxItems} onClick={add}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </Button>
      </div>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-medium text-fg [overflow-wrap:anywhere]"
            >
              <span>{item}</span>
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => {
                  onChange(items.filter((t) => t !== item));
                  onFlush();
                }}
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-danger"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function SafeUrlPreview({ label, url }: { label: string; url: string }) {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed)) {
    return (
      <a
        href={trimmed}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex max-w-full items-center gap-1 text-xs font-semibold text-accent underline [overflow-wrap:anywhere]"
      >
        <span>Open {label}</span>
        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
      </a>
    );
  }
  return (
    <p className="text-xs text-warning [overflow-wrap:anywhere]">
      Shown as plain text (use http:// or https:// for a clickable link): {trimmed}
    </p>
  );
}

export function ProjectOverview({
  project,
  onUpdate,
  onFlush,
}: {
  project: ProjectData;
  onUpdate: (updater: (prev: ProjectData) => ProjectData) => void;
  onFlush: () => void;
}) {
  const isEmpty = !project.title.trim() && !project.problemStatement.trim();
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('');
  const [memberContrib, setMemberContrib] = useState('');

  const addMember = () => {
    const name = memberName.trim();
    if (!name || project.members.length >= 20) return;
    onUpdate((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        {
          id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: name.slice(0, 120),
          role: memberRole.trim().slice(0, 120),
          contribution: memberContrib.trim().slice(0, 500),
        },
      ],
    }));
    setMemberName('');
    setMemberRole('');
    setMemberContrib('');
    onFlush();
  };

  return (
    <div className="space-y-5">
      {isEmpty && (
        <div className="rounded-2xl border border-[color-mix(in_srgb,var(--hue-indigo)_35%,transparent)] bg-[color-mix(in_srgb,var(--hue-indigo)_10%,var(--surface))] px-4 py-3 text-sm text-fg">
          Start with your title and problem statement — everything stays on this device.
        </div>
      )}

      <Card className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="proj-problem" className="block text-sm font-semibold text-fg">
              Problem statement
            </label>
            <textarea
              id="proj-problem"
              rows={3}
              maxLength={4000}
              value={project.problemStatement}
              onChange={(e) =>
                onUpdate((prev) => ({ ...prev, problemStatement: e.target.value }))
              }
              onBlur={onFlush}
              placeholder="What real-world problem does your project solve, and for whom?"
              className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-guide" className="block text-sm font-semibold text-fg">
              Project guide
            </label>
            <input
              id="proj-guide"
              type="text"
              maxLength={160}
              value={project.guide}
              onChange={(e) => onUpdate((prev) => ({ ...prev, guide: e.target.value }))}
              onBlur={onFlush}
              placeholder="Faculty supervisor name"
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-budget" className="block text-sm font-semibold text-fg">
              Budget (INR, optional)
            </label>
            <input
              id="proj-budget"
              type="number"
              min={0}
              max={100_000_000}
              step={1}
              value={project.budget ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                onUpdate((prev) => ({
                  ...prev,
                  budget: raw === '' ? undefined : Math.max(0, Number(raw) || 0),
                }));
              }}
              onBlur={onFlush}
              placeholder="e.g. 5000"
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-repo" className="block text-sm font-semibold text-fg">
              Repository URL
            </label>
            <input
              id="proj-repo"
              type="url"
              maxLength={500}
              value={project.repoUrl}
              onChange={(e) => onUpdate((prev) => ({ ...prev, repoUrl: e.target.value }))}
              onBlur={onFlush}
              placeholder="https://github.com/..."
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70"
            />
            <SafeUrlPreview label="repository" url={project.repoUrl} />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-demo" className="block text-sm font-semibold text-fg">
              Live demo URL
            </label>
            <input
              id="proj-demo"
              type="url"
              maxLength={500}
              value={project.demoUrl}
              onChange={(e) => onUpdate((prev) => ({ ...prev, demoUrl: e.target.value }))}
              onBlur={onFlush}
              placeholder="https://..."
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70"
            />
            <SafeUrlPreview label="demo" url={project.demoUrl} />
          </div>
        </div>

        <TagEditor
          label="Objectives"
          placeholder="Add an objective and press Enter"
          items={project.objectives}
          maxItems={30}
          maxLen={400}
          onChange={(objectives) => onUpdate((prev) => ({ ...prev, objectives }))}
          onFlush={onFlush}
        />

        <TagEditor
          label="Tech stack"
          placeholder="e.g. React, Node.js, PostgreSQL"
          items={project.techStack}
          maxItems={40}
          maxLen={80}
          onChange={(techStack) => onUpdate((prev) => ({ ...prev, techStack }))}
          onFlush={onFlush}
        />
      </Card>

      {/* Team members */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-accent" aria-hidden="true" />
          <h2 className="text-base font-bold text-fg">Team members</h2>
        </div>

        {project.members.length > 0 && (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface-2/40">
            {project.members.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-3 px-3.5 py-3">
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <p className="text-sm font-semibold text-fg">
                    {m.name}
                    {m.role && <span className="ml-2 font-normal text-muted">· {m.role}</span>}
                  </p>
                  {m.contribution && <p className="mt-0.5 text-xs text-muted">{m.contribution}</p>}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${m.name}`}
                  onClick={() => {
                    onUpdate((prev) => ({
                      ...prev,
                      members: prev.members.filter((item) => item.id !== m.id),
                    }));
                    onFlush();
                  }}
                >
                  <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="grid gap-2.5 sm:grid-cols-2">
          <input
            type="text"
            aria-label="Member name"
            maxLength={120}
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            placeholder="Member name"
            className="min-h-11 rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70"
          />
          <input
            type="text"
            aria-label="Member role"
            maxLength={120}
            value={memberRole}
            onChange={(e) => setMemberRole(e.target.value)}
            placeholder="Role (e.g. Backend, UI)"
            className="min-h-11 rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70"
          />
          <input
            type="text"
            aria-label="Member contribution"
            maxLength={500}
            value={memberContrib}
            onChange={(e) => setMemberContrib(e.target.value)}
            placeholder="Contribution summary (optional)"
            className="min-h-11 rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-base text-fg placeholder:text-muted/70 sm:col-span-2"
          />
        </div>
        <Button variant="secondary" disabled={!memberName.trim()} onClick={addMember}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add member
        </Button>
      </Card>

      {/* Collapsible CO reference */}
      <details className="rounded-2xl border border-line bg-surface p-4">
        <summary className="min-h-11 cursor-pointer list-none flex items-center justify-between text-sm font-bold text-fg">
          <span>BCA68120 Course Outcomes (CO1–CO4)</span>
          <Badge variant="neutral">CIA {PROJECT_COURSE.cia} / ESE {PROJECT_COURSE.ese}</Badge>
        </summary>
        <div className="mt-3 space-y-2.5 border-t border-line pt-3 text-sm">
          <p className="text-muted">{PROJECT_COURSE.objective}</p>
          <ul className="space-y-2">
            {PROJECT_COURSE.cos.map((co) => (
              <li key={co.id} className="flex items-start gap-2.5">
                <Badge variant="accent" className="mt-0.5 shrink-0">
                  {co.id}
                </Badge>
                <span className="text-fg">{co.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </div>
  );
}
