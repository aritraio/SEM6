import type MiniSearch from 'minisearch';

export interface SearchDoc {
  id: string;
  subjectCode: string;
  subjectName: string;
  moduleNumber: number;
  title: string;
  headingAnchors: { id: string; text: string }[];
  topics: string[];
  text: string;
}

interface SearchIndexPayload {
  version: 1;
  generatedAt: string;
  docs: SearchDoc[];
}

export interface SearchHit {
  doc: SearchDoc;
  score: number;
  matchedHeading?: { id: string; text: string };
  snippet: string;
  terms: string[];
}

interface IndexedRecord extends SearchDoc {
  headingsText: string;
  topicsText: string;
}

let loadedPromise: Promise<{ engine: MiniSearch<IndexedRecord>; byId: Map<string, SearchDoc> }> | null =
  null;

export function normalizeQuery(raw: string): string {
  return raw.normalize('NFKC').trim().replace(/\s+/g, ' ');
}

export function extractQueryTerms(query: string): string[] {
  return Array.from(
    new Set(
      normalizeQuery(query)
        .toLowerCase()
        .split(/[^a-z0-9]+/i)
        .filter((t) => t.length >= 2),
    ),
  );
}

export function findBestHeadingAnchor(
  doc: SearchDoc,
  terms: readonly string[],
): { id: string; text: string } | undefined {
  if (terms.length === 0) return undefined;
  let best: { anchor: { id: string; text: string }; score: number } | null = null;
  for (const anchor of doc.headingAnchors) {
    const lower = anchor.text.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (lower.includes(term)) score += 1;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { anchor, score };
    }
  }
  return best?.anchor;
}

export function buildSnippet(text: string, terms: readonly string[], maxLen = 170): string {
  if (!text) return '';
  if (terms.length === 0) {
    return text.length > maxLen ? `${text.slice(0, maxLen).trim()}…` : text;
  }

  const lower = text.toLowerCase();
  let hitPos = -1;
  for (const term of terms) {
    const idx = lower.indexOf(term);
    if (idx !== -1 && (hitPos === -1 || idx < hitPos)) {
      hitPos = idx;
    }
  }

  if (hitPos === -1) {
    return text.length > maxLen ? `${text.slice(0, maxLen).trim()}…` : text;
  }

  const start = Math.max(0, hitPos - 48);
  const end = Math.min(text.length, start + maxLen);
  const slice = text.slice(start, end).trim();
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return `${prefix}${slice}${suffix}`;
}

export async function createEngineFromDocs(docs: readonly SearchDoc[]) {
  const { default: MiniSearchCtor } = await import('minisearch');
  const engine = new MiniSearchCtor<IndexedRecord>({
    fields: ['title', 'topicsText', 'headingsText', 'text', 'subjectCode', 'subjectName'],
    storeFields: ['id'],
    searchOptions: {
      boost: { title: 3, topicsText: 2, headingsText: 2, text: 1, subjectCode: 2 },
      prefix: true,
      fuzzy: 0.2,
    },
  });

  const byId = new Map<string, SearchDoc>();
  const records: IndexedRecord[] = docs.map((doc) => {
    byId.set(doc.id, doc);
    return {
      ...doc,
      headingsText: doc.headingAnchors.map((h) => h.text).join(' '),
      topicsText: doc.topics.join(' '),
    };
  });
  engine.addAll(records);
  return { engine, byId };
}

async function ensureLoaded() {
  if (!loadedPromise) {
    loadedPromise = (async () => {
      const res = await fetch('./search-index.json');
      if (!res.ok) {
        throw new Error(`Failed to load search index (${res.status})`);
      }
      const payload = (await res.json()) as SearchIndexPayload;
      return createEngineFromDocs(payload.docs ?? []);
    })().catch((err) => {
      loadedPromise = null;
      throw err;
    });
  }
  return loadedPromise;
}

export async function search(rawQuery: string): Promise<SearchHit[]> {
  const query = normalizeQuery(rawQuery);
  if (!query) return [];

  const { engine, byId } = await ensureLoaded();
  const terms = extractQueryTerms(query);
  const results = engine.search(query);

  const out: SearchHit[] = [];
  for (const hit of results) {
    const doc = byId.get(String(hit.id));
    if (!doc) continue;
    const matchedHeading = findBestHeadingAnchor(doc, terms);
    out.push({
      doc,
      score: hit.score,
      ...(matchedHeading ? { matchedHeading } : {}),
      snippet: buildSnippet(doc.text, terms),
      terms,
    });
  }
  return out;
}

export function resetSearchCacheForTests(): void {
  loadedPromise = null;
}
