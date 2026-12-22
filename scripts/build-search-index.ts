import fs from 'node:fs';
import path from 'node:path';
import { getSubject, THEORY_MODULES } from '../src/data/curriculum.ts';
import { extractHeadings } from '../src/lib/markdown/extractHeadings.ts';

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

export interface SearchIndexPayload {
  version: 1;
  generatedAt: string;
  docs: SearchDoc[];
}

const MAX_DOC_TEXT_CHARS = 9500;

function cleanMarkdownForSearch(raw: string): string {
  // Drop Section 0 (Syllabus Map checkboxes) since `topics` already indexes mustCover keywords.
  const withoutMap = raw.replace(/^## 0\. Syllabus Map[\s\S]*?(?=^## )/m, '');
  const cleaned = withoutMap
    .replace(/```mermaid[\s\S]*?```/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/^:::+[^\n]*$/gm, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#*_~`>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= MAX_DOC_TEXT_CHARS) return cleaned;
  const slice = cleaned.slice(0, MAX_DOC_TEXT_CHARS);
  const lastSpace = slice.lastIndexOf(' ');
  return lastSpace > MAX_DOC_TEXT_CHARS * 0.8 ? slice.slice(0, lastSpace) : slice;
}

export function buildSearchIndex(): SearchIndexPayload {
  const docs: SearchDoc[] = [];

  for (const mod of THEORY_MODULES) {
    const absPath = path.resolve(mod.contentFile);
    if (!fs.existsSync(absPath)) continue;

    const raw = fs.readFileSync(absPath, 'utf8');
    const subject = getSubject(mod.subjectCode);
    const headings = extractHeadings(raw).filter((h) => h.level === 2 || h.level === 3);

    docs.push({
      id: mod.id,
      subjectCode: mod.subjectCode,
      subjectName: subject?.name ?? mod.subjectCode,
      moduleNumber: mod.number,
      title: mod.title,
      headingAnchors: headings.map((h) => ({ id: h.id, text: h.text })),
      topics: [...mod.mustCover],
      text: cleanMarkdownForSearch(raw),
    });
  }

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    docs,
  };
}

function main(): void {
  const payload = buildSearchIndex();
  const outPath = path.resolve('public/search-index.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const json = JSON.stringify(payload);
  fs.writeFileSync(outPath, json, 'utf8');
  const kb = (Buffer.byteLength(json, 'utf8') / 1024).toFixed(1);
  console.log(`Built public/search-index.json with ${payload.docs.length} modules (${kb} KB).`);
}

main();
