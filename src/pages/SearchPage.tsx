import { ChevronRight, Hash, Search, X } from 'lucide-react';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { TopHeader } from '@/components/layout/TopHeader';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { SUBJECTS } from '@/data/curriculum';
import { usePageTitle } from '@/hooks/usePageTitle';
import { normalizeQuery, search, type SearchHit } from '@/services/searchService';

const SUGGESTED_CHIPS = [
  { label: 'RSA & Cryptography', code: 'BCA60117', module: 3 },
  { label: 'IT Act 2000', code: 'BCA60116', module: 3 },
  { label: 'Cloud SLA & SaaS', code: 'BCA60119', module: 2 },
] as const;

function highlightText(text: string, terms: readonly string[]): ReactNode {
  if (!text || terms.length === 0) return text;
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={`${idx}-${part}`}
        className="rounded-sm bg-[color-mix(in_srgb,var(--hue-amber)_28%,transparent)] px-0.5 text-fg"
      >
        {part}
      </mark>
    ) : (
      <Fragment key={`${idx}-${part}`}>{part}</Fragment>
    ),
  );
}

export default function SearchPage() {
  usePageTitle('Search');
  const [params, setParams] = useSearchParams();
  const initialQuery = params.get('q') ?? '';

  const [input, setInput] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(() => normalizeQuery(initialQuery));
  const [state, setState] = useState<{
    query: string;
    hits: SearchHit[];
    error: string | null;
  }>({ query: '', hits: [], error: null });

  const hits = debouncedQuery && state.query === debouncedQuery ? state.hits : [];
  const error = debouncedQuery && state.query === debouncedQuery ? state.error : null;
  const loading = Boolean(debouncedQuery && state.query !== debouncedQuery);

  // Sync debounce + URL ?q=
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const clean = normalizeQuery(input);
      setDebouncedQuery(clean);
      const next = new URLSearchParams(params);
      if (clean) {
        next.set('q', clean);
      } else {
        next.delete('q');
      }
      if (next.toString() !== params.toString()) {
        setParams(next, { replace: true });
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [input, params, setParams]);

  // Execute search when debounced query changes
  useEffect(() => {
    if (!debouncedQuery) return;
    let active = true;

    search(debouncedQuery)
      .then((results) => {
        if (!active) return;
        setState({ query: debouncedQuery, hits: results, error: null });
      })
      .catch(() => {
        if (!active) return;
        setState({
          query: debouncedQuery,
          hits: [],
          error: 'Could not load the offline search index. Reload and try again.',
        });
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  return (
    <AppShell header={<TopHeader title="Search" backTo="/" backLabel="Back to subjects" />}>
      <div className="space-y-5">
        <h1 className="text-[clamp(1.5rem,1.25rem+1vw,1.875rem)] font-bold leading-tight tracking-[-0.02em] text-fg">
          Search
        </h1>

        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setDebouncedQuery(normalizeQuery(input));
          }}
          className="relative flex items-center"
        >
          <Search
            className="pointer-events-none absolute left-3.5 h-5 w-5 text-muted"
            aria-hidden="true"
          />
          <label htmlFor="global-search-input" className="sr-only">
            Search modules and topics
          </label>
          <input
            id="global-search-input"
            type="search"
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search modules, formulas, and topics…"
            className="min-h-12 w-full rounded-2xl border border-line bg-surface pr-12 pl-11 text-base text-fg placeholder:text-muted/70 focus:border-accent"
          />
          {input && (
            <IconButton
              label="Clear search"
              onClick={() => {
                setInput('');
                setDebouncedQuery('');
              }}
              className="absolute right-1"
            >
              <X className="h-4 w-4 text-muted" aria-hidden="true" />
            </IconButton>
          )}
        </form>

        {debouncedQuery && (
          <p role="status" aria-live="polite" className="text-xs font-semibold text-muted">
            {loading
              ? 'Searching…'
              : `${hits.length} ${hits.length === 1 ? 'result' : 'results'} for "${debouncedQuery}"`}
          </p>
        )}

        {error && <ErrorState title="Search unavailable" description={error} />}

        {loading && (
          <div className="space-y-3" aria-label="Loading search results">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        )}

        {!loading && !error && debouncedQuery && hits.length === 0 && (
          <div className="space-y-4">
            <EmptyState
              icon={<Search className="h-6 w-6" aria-hidden="true" />}
              title={`No matches for "${debouncedQuery}"`}
              description="Try a shorter keyword like RSA, HDFS, SLA, IT Act, or jump to one of these popular modules."
            />
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTED_CHIPS.map((chip) => (
                <Link
                  key={chip.label}
                  to={`/subject/${chip.code}/module/${chip.module}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-semibold text-accent hover:border-accent/50"
                >
                  {chip.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        {!loading && !error && debouncedQuery && hits.length > 0 && (
          <ul className="space-y-3">
            {hits.map((hit) => (
              <li key={hit.doc.id}>
                <Link
                  to={`/subject/${hit.doc.subjectCode}/module/${hit.doc.moduleNumber}`}
                  state={hit.matchedHeading ? { headingId: hit.matchedHeading.id } : undefined}
                  className="group block rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-accent/40 hover:bg-surface-2/40"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">
                      {hit.doc.subjectCode} · Module {hit.doc.moduleNumber}
                    </Badge>
                    <span className="text-xs text-muted">{hit.doc.subjectName}</span>
                  </div>
                  <h2 className="mt-2 text-base font-bold text-fg group-hover:text-accent">
                    {highlightText(hit.doc.title, hit.terms)}
                  </h2>
                  {hit.snippet && (
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {highlightText(hit.snippet, hit.terms)}
                    </p>
                  )}
                  {hit.matchedHeading && (
                    <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                      <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{hit.matchedHeading.text}</span>
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {!debouncedQuery && (
          <section aria-labelledby="browse-all-heading" className="space-y-4">
            <h2
              id="browse-all-heading"
              className="text-xs font-semibold uppercase tracking-[0.06em] text-muted"
            >
              Browse all modules
            </h2>
            <div className="space-y-4">
              {SUBJECTS.map((subj) => (
                <div
                  key={subj.code}
                  className="overflow-hidden rounded-2xl border border-line bg-surface"
                >
                  <div className="border-b border-line bg-surface-2/50 px-4 py-2.5">
                    <p className="text-xs font-bold text-fg">
                      {subj.code} · {subj.name}
                    </p>
                  </div>
                  <ul className="divide-y divide-line">
                    {subj.modules.map((mod) => (
                      <li key={mod.id}>
                        <Link
                          to={`/subject/${subj.code}/module/${mod.number}`}
                          className="flex min-h-12 items-center justify-between gap-2 px-4 py-2.5 text-sm text-fg hover:bg-surface-2/40"
                        >
                          <span className="min-w-0 truncate">
                            <span className="mr-2 font-semibold text-muted">M{mod.number}</span>
                            {mod.title}
                          </span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
