import type { TocHeading } from '../../types/index.ts';
import { slugifyHeading } from '../text.ts';

/**
 * Extracts H2/H3 headings from raw Markdown while ignoring fenced code blocks
 * and duplicate slugs are disambiguated using GitHub-style `-1`, `-2` suffixes.
 */
export function extractHeadings(markdown: string): TocHeading[] {
  const headings: TocHeading[] = [];
  const counts = new Map<string, number>();
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  let fenceMarker = '';

  for (const line of lines) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1]![0]!;
      if (!inFence) {
        inFence = true;
        fenceMarker = marker;
      } else if (marker === fenceMarker) {
        inFence = false;
        fenceMarker = '';
      }
      continue;
    }
    if (inFence) continue;

    const headingMatch = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!headingMatch) continue;
    const level = headingMatch[1]!.length as 2 | 3;
    const rawText = headingMatch[2]!.replace(/[`*_]/g, '').trim();
    const base = slugifyHeading(rawText);
    if (!base) continue;

    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    const id = seen === 0 ? base : `${base}-${seen}`;

    headings.push({ id, text: rawText, level });
  }

  return headings;
}
