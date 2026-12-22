import fs from 'node:fs';
import path from 'node:path';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { PROJECT_COURSE, SUBJECTS, TOTAL_CREDITS } from '../src/data/curriculum.ts';
import type { ModuleMeta } from '../src/types/index.ts';
import { SYLLABUS_SYNONYMS } from './syllabus-synonyms.ts';

export interface ValidationIssue {
  level: 'error' | 'warning';
  code: string;
  message: string;
}

export interface ModuleValidationResult {
  moduleId: string;
  contentFile: string;
  words: number;
  readingMinutes: number;
  diagrams: number;
  exercises: number;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export const REQUIRED_H2_SECTIONS = [
  '0. Syllabus Map',
  '1. Simple Overview',
  '2. Core Concepts',
  '3. Diagrams',
  '4. Formulas & Worked Examples',
  '5. Exam Focus',
  '6. Quick Revision',
  '7. Practice Questions',
] as const;

const OPTIONAL_H2_SECTION = '8. Enrichment';

const MATH_HEAVY_IDS = new Set<string>([
  'BCA60117/m3',
  'BCA60206/m1',
  'BCA60119/m2',
  'BCA60119/m3',
  'BCA60118/m1',
]);

function normalizeForMatch(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/[-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function keywordCovered(proseOutsideSection0: string, keyword: string): boolean {
  const haystack = ` ${normalizeForMatch(proseOutsideSection0)} `;
  const candidates = [keyword, ...(SYLLABUS_SYNONYMS[keyword.toLowerCase()] ?? [])];
  for (const candidate of candidates) {
    const needle = normalizeForMatch(candidate);
    if (!needle) continue;
    if (haystack.includes(` ${needle} `)) return true;
    // Allow simple plural suffix match on last word.
    if (haystack.includes(` ${needle}s `)) return true;
    if (needle.endsWith('s') && haystack.includes(` ${needle.slice(0, -1)} `)) return true;
  }
  return false;
}

interface ParsedFences {
  proseWithoutCode: string;
  mermaidBlocks: { code: string; startLine: number; nextNonEmptyLine: string }[];
  unbalancedCodeFence: boolean;
}

function parseCodeFences(markdown: string): ParsedFences {
  const lines = markdown.split(/\r?\n/);
  const proseLines: string[] = [];
  const mermaidBlocks: ParsedFences['mermaidBlocks'] = [];

  let inFence = false;
  let fenceLen = 0;
  let fenceLang = '';
  let fenceStart = 0;
  let buffer: string[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    if (!inFence) {
      const openMatch = /^\s*(`{3,})(.*)$/.exec(line);
      if (openMatch) {
        inFence = true;
        fenceLen = openMatch[1]!.length;
        fenceLang = openMatch[2]!.trim().toLowerCase();
        fenceStart = i + 1;
        buffer = [];
        continue;
      }
      proseLines.push(line);
    } else {
      const closeMatch = /^\s*(`{3,})\s*$/.exec(line);
      if (closeMatch && closeMatch[1]!.length >= fenceLen) {
        if (fenceLang === 'mermaid') {
          let nextNonEmptyLine = '';
          for (let j = i + 1; j < lines.length; j += 1) {
            const candidate = lines[j]!.trim();
            if (candidate) {
              nextNonEmptyLine = candidate;
              break;
            }
          }
          mermaidBlocks.push({
            code: buffer.join('\n'),
            startLine: fenceStart,
            nextNonEmptyLine,
          });
        }
        inFence = false;
        fenceLen = 0;
        fenceLang = '';
        buffer = [];
        continue;
      }
      buffer.push(line);
    }
  }

  return {
    proseWithoutCode: proseLines.join('\n'),
    mermaidBlocks,
    unbalancedCodeFence: inFence,
  };
}

export function findUnescapedCurrencyDollars(proseWithoutCode: string): string[] {
  const hits: string[] = [];
  const processor = unified().use(remarkParse).use(remarkMath);
  const tree = processor.parse(proseWithoutCode);

  visit(tree, (node: unknown) => {
    const n = node as {
      type?: string;
      value?: string;
      position?: { start?: { line?: number } };
    };
    const line = n.position?.start?.line ?? 0;

    if (n.type === 'text' && typeof n.value === 'string') {
      const startOff = (n.position as { start?: { offset?: number } } | undefined)?.start?.offset;
      const endOff = (n.position as { end?: { offset?: number } } | undefined)?.end?.offset;
      const sourceText =
        typeof startOff === 'number' && typeof endOff === 'number'
          ? proseWithoutCode.slice(startOff, endOff)
          : n.value;
      const matches = Array.from(sourceText.matchAll(/(?<!\\)\$(\d[\d,.]*)/g));
      for (const match of matches) {
        hits.push(`Line ${line}: "${match[0]}" (use ₹, INR, or \\$)`);
      }
      return;
    }

    // Catch paired currency like "$100 to $200" that remark-math parses as inlineMath.
    if (n.type === 'inlineMath' && typeof n.value === 'string') {
      if (
        /^\d[\d,.]*\s+(?:to|and|or|per|for|in|is|was|are|from|a|an|the|worth|approx|each|about|more|less)\b/i.test(
          n.value.trim(),
        )
      ) {
        hits.push(`Line ${line}: "$${n.value}$" looks like unescaped currency (use ₹, INR, or \\$)`);
      }
    }
  });

  return hits;
}

function countProseWords(proseWithoutCode: string): number {
  const cleaned = proseWithoutCode
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/^:::+[^\n]*$/gm, ' ')
    .replace(/^\s*#+\s*/gm, ' ')
    .replace(/^\s*[-*]\s+\[[ xX]\]\s+/gm, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~`|#>]/g, ' ');
  return cleaned.trim().split(/\s+/).filter((token) => /[a-zA-Z0-9]/.test(token)).length;
}

interface ExerciseBlock {
  title: string;
  body: string;
  answers: string[];
}

function parseExercises(proseWithoutCode: string): {
  exercises: ExerciseBlock[];
  unbalancedDirectives: boolean;
} {
  const lines = proseWithoutCode.split(/\r?\n/);
  const exercises: ExerciseBlock[] = [];
  let inExercise = false;
  let exFence = 0;
  let exTitle = '';
  let exLines: string[] = [];
  let inAnswer = false;
  let ansFence = 0;
  let ansLines: string[] = [];
  let currentAnswers: string[] = [];
  const otherStack: number[] = [];

  for (const line of lines) {
    const openMatch = /^\s*(:{3,})([a-z-]+)?(?:\{([^}]*)\})?\s*$/.exec(line);
    if (!inExercise) {
      if (openMatch) {
        const len = openMatch[1]!.length;
        const name = openMatch[2];
        if (name === 'exercise') {
          inExercise = true;
          exFence = len;
          const attr = openMatch[3] ?? '';
          const titleMatch = /title="([^"]*)"/.exec(attr);
          exTitle = titleMatch?.[1] ?? 'Practice question';
          exLines = [];
          currentAnswers = [];
        } else if (name) {
          otherStack.push(len);
        } else if (otherStack.length > 0 && len >= otherStack[otherStack.length - 1]!) {
          otherStack.pop();
        }
      }
      continue;
    }

    // Inside exercise
    if (inAnswer) {
      if (openMatch && !openMatch[2] && openMatch[1]!.length >= ansFence) {
        currentAnswers.push(ansLines.join('\n').trim());
        inAnswer = false;
        ansLines = [];
        continue;
      }
      ansLines.push(line);
      continue;
    }

    if (openMatch && openMatch[2] === 'answer') {
      inAnswer = true;
      ansFence = openMatch[1]!.length;
      ansLines = [];
      continue;
    }

    if (openMatch && !openMatch[2] && openMatch[1]!.length >= exFence) {
      exercises.push({
        title: exTitle,
        body: exLines.join('\n').trim(),
        answers: currentAnswers,
      });
      inExercise = false;
      exTitle = '';
      exLines = [];
      currentAnswers = [];
      continue;
    }

    exLines.push(line);
  }

  return {
    exercises,
    unbalancedDirectives: inExercise || inAnswer || otherStack.length > 0,
  };
}

function findRawHtmlTags(proseWithoutCode: string): string[] {
  const withoutMath = proseWithoutCode
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/`[^`]*`/g, ' ');
  const matches = Array.from(withoutMath.matchAll(/<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g));
  return matches.map((m) => m[0]);
}

function findBrokenRelativeLinks(proseWithoutCode: string, contentFile: string): string[] {
  const baseDir = path.dirname(path.resolve(contentFile));
  const broken: string[] = [];
  const regex = /\[[^\]]+\]\((\.\.?\/[^)#\s]+)(?:#[^)]*)?\)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(proseWithoutCode)) !== null) {
    const rel = match[1]!;
    if (!fs.existsSync(path.resolve(baseDir, rel))) {
      broken.push(rel);
    }
  }
  return broken;
}

function compileMathStrict(markdown: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  try {
    const processor = unified()
      .use(remarkParse)
      .use(remarkMath)
      .use(remarkRehype)
      .use(rehypeKatex, { throwOnError: true, strict: false });
    const tree = processor.parse(markdown);
    const out = processor.runSync(tree);
    visit(out, 'element', (node: unknown) => {
      const el = node as {
        properties?: { className?: unknown; title?: unknown };
        position?: { start?: { line?: number } };
      };
      const classes = el.properties?.className;
      if (Array.isArray(classes) && classes.includes('katex-error')) {
        const line = el.position?.start?.line;
        const title = typeof el.properties?.title === 'string' ? el.properties.title : 'KaTeX parse error';
        issues.push({
          level: 'error',
          code: 'MATH_COMPILE',
          message: line ? `Line ${line}: ${title}` : title,
        });
      }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    issues.push({
      level: 'error',
      code: 'MATH_COMPILE',
      message: `KaTeX strict compile failed: ${message}`,
    });
  }
  return issues;
}

export function validateManifest(): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (SUBJECTS.length !== 5) {
    issues.push({
      level: 'error',
      code: 'MANIFEST_SUBJECTS',
      message: `Expected 5 theory subjects, found ${SUBJECTS.length}.`,
    });
  }
  if (PROJECT_COURSE.code !== 'BCA68120') {
    issues.push({
      level: 'error',
      code: 'MANIFEST_PROJECT',
      message: 'Project-II course code must be BCA68120.',
    });
  }
  if (TOTAL_CREDITS !== 20) {
    issues.push({
      level: 'error',
      code: 'MANIFEST_CREDITS',
      message: `Expected 20 total credits, found ${TOTAL_CREDITS}.`,
    });
  }
  for (const subject of SUBJECTS) {
    if (subject.modules.length !== 5) {
      issues.push({
        level: 'error',
        code: 'MANIFEST_MODULES',
        message: `${subject.code} must have 5 modules, found ${subject.modules.length}.`,
      });
    }
    for (const mod of subject.modules) {
      const expected = `src/content/${subject.slug}/m${mod.number}.md`;
      if (mod.contentFile !== expected) {
        issues.push({
          level: 'error',
          code: 'MANIFEST_PATH',
          message: `${mod.id} contentFile "${mod.contentFile}" !== "${expected}".`,
        });
      }
      if (mod.title.trim().endsWith(':')) {
        issues.push({
          level: 'error',
          code: 'MANIFEST_TITLE',
          message: `${mod.id} title has trailing colon: "${mod.title}".`,
        });
      }
    }
  }
  return issues;
}

export function validateModuleMarkdown(
  mod: ModuleMeta,
  rawMarkdown: string,
  options?: { checkRelativeLinks?: boolean },
): ModuleValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const fences = parseCodeFences(rawMarkdown);
  if (fences.unbalancedCodeFence) {
    errors.push({
      level: 'error',
      code: 'UNBALANCED_FENCE',
      message: 'Unbalanced Markdown code fence (```).',
    });
  }

  const proseLines = fences.proseWithoutCode.split(/\r?\n/);

  // 1. Exact leading H1
  const firstNonEmpty = proseLines.find((l) => l.trim().length > 0) ?? '';
  const expectedH1 = `# Module ${mod.number}: ${mod.title}`;
  if (firstNonEmpty.trim() !== expectedH1) {
    errors.push({
      level: 'error',
      code: 'H1_MISMATCH',
      message: `Expected leading H1 "${expectedH1}", found "${firstNonEmpty.trim()}".`,
    });
  }

  // 2. Headings order & hierarchy
  const h2Titles: string[] = [];
  let prevLevel = 1;
  for (let i = 0; i < proseLines.length; i += 1) {
    const m = /^(#{1,6})\s+(.+?)\s*$/.exec(proseLines[i]!);
    if (!m) continue;
    const level = m[1]!.length;
    const text = m[2]!.trim();
    if (level === 2) h2Titles.push(text);
    if (level > prevLevel + 1) {
      errors.push({
        level: 'error',
        code: 'HEADING_SKIP',
        message: `Heading level skipped from H${prevLevel} to H${level} at "${text}".`,
      });
    }
    prevLevel = level;
  }

  const allowedExtras = new Set<string>([OPTIONAL_H2_SECTION]);
  const filteredH2 = h2Titles.filter((t) => !allowedExtras.has(t));
  for (const t of h2Titles) {
    if (
      !(REQUIRED_H2_SECTIONS as readonly string[]).includes(t) &&
      !allowedExtras.has(t)
    ) {
      errors.push({
        level: 'error',
        code: 'UNKNOWN_H2',
        message: `Unexpected H2 section "## ${t}". Use required §0–§7 (optional "## 8. Enrichment").`,
      });
    }
  }
  const missingSections = REQUIRED_H2_SECTIONS.filter((req) => !filteredH2.includes(req));
  if (missingSections.length > 0) {
    errors.push({
      level: 'error',
      code: 'MISSING_H2',
      message: `Missing required H2 section(s): ${missingSections.join(', ')}.`,
    });
  } else {
    const orderMatches = REQUIRED_H2_SECTIONS.every((req, idx) => filteredH2[idx] === req);
    if (!orderMatches) {
      errors.push({
        level: 'error',
        code: 'H2_ORDER',
        message: `H2 sections must appear in order §0–§7. Found: ${h2Titles.join(' | ')}.`,
      });
    }
  }

  // 3. Keyword coverage outside ## 0. Syllabus Map
  const sec0Removed = fences.proseWithoutCode.replace(
    /##\s+0\.\s+Syllabus Map[\s\S]*?(?=##\s+1\.\s+Simple Overview|$)/,
    '',
  );
  const missingKeywords = mod.mustCover.filter((kw) => !keywordCovered(sec0Removed, kw));
  if (missingKeywords.length > 0) {
    errors.push({
      level: 'error',
      code: 'MISSING_KEYWORDS',
      message: `Missing syllabus keyword(s) outside §0: ${missingKeywords.join('; ')}.`,
    });
  }

  // 4. Word count thresholds
  const words = countProseWords(fences.proseWithoutCode);
  const isMathHeavy = MATH_HEAVY_IDS.has(mod.id);
  const minErr = isMathHeavy ? 1500 : 1200;
  const minWarn = isMathHeavy ? 2200 : 1800;
  const maxWarn = isMathHeavy ? 4000 : 3500;
  const maxErr = isMathHeavy ? 5500 : 5000;
  const readingMinutes = Math.max(1, Math.round(words / 200));
  if (words < minErr || words > maxErr) {
    errors.push({
      level: 'error',
      code: 'WORD_COUNT',
      message: `Word count ${words} is outside allowed range ${minErr}–${maxErr}.`,
    });
  } else if (words < minWarn || words > maxWarn) {
    warnings.push({
      level: 'warning',
      code: 'WORD_COUNT_TARGET',
      message: `Word count ${words} is outside ideal target ${minWarn}–${maxWarn}.`,
    });
  }

  // 5. Diagrams
  if (fences.mermaidBlocks.length < 1) {
    errors.push({
      level: 'error',
      code: 'MISSING_DIAGRAM',
      message: 'Module must include at least 1 ```mermaid diagram.',
    });
  }
  fences.mermaidBlocks.forEach((block, idx) => {
    const hasAcc = /^\s*accTitle\s*:/m.test(block.code) || /^\s*accDescr\s*:/m.test(block.code);
    const hasCaption = /^\*\*Figure\b/i.test(block.nextNonEmptyLine);
    if (!hasAcc && !hasCaption) {
      warnings.push({
        level: 'warning',
        code: 'DIAGRAM_A11Y',
        message: `Mermaid diagram #${idx + 1} (line ${block.startLine}) lacks accTitle/accDescr and **Figure caption.`,
      });
    } else if (!hasAcc) {
      warnings.push({
        level: 'warning',
        code: 'DIAGRAM_ACC_META',
        message: `Mermaid diagram #${idx + 1} (line ${block.startLine}) lacks accTitle/accDescr metadata.`,
      });
    }
    if (/^\s*click\s+/im.test(block.code)) {
      errors.push({
        level: 'error',
        code: 'MERMAID_CLICK',
        message: `Mermaid diagram #${idx + 1} contains disallowed click directive.`,
      });
    }
    if (/https?:\/\//i.test(block.code)) {
      errors.push({
        level: 'error',
        code: 'MERMAID_EXTERNAL_URL',
        message: `Mermaid diagram #${idx + 1} contains disallowed external URL.`,
      });
    }
  });

  // 6. Math strict compile + currency check
  errors.push(...compileMathStrict(fences.proseWithoutCode));
  const currencyHits = findUnescapedCurrencyDollars(fences.proseWithoutCode);
  for (const hit of currencyHits) {
    errors.push({
      level: 'error',
      code: 'UNESCAPED_CURRENCY',
      message: `Unescaped currency dollar sign — ${hit}`,
    });
  }

  // 7. Exercises
  const { exercises, unbalancedDirectives } = parseExercises(fences.proseWithoutCode);
  if (unbalancedDirectives) {
    errors.push({
      level: 'error',
      code: 'UNBALANCED_DIRECTIVE',
      message: 'Unbalanced ::: directive fence detected.',
    });
  }
  if (exercises.length < 3 || exercises.length > 5) {
    errors.push({
      level: 'error',
      code: 'EXERCISE_COUNT',
      message: `Expected 3–5 ::::exercise directives, found ${exercises.length}.`,
    });
  }
  for (const ex of exercises) {
    if (ex.answers.length !== 1) {
      errors.push({
        level: 'error',
        code: 'EXERCISE_ANSWER_COUNT',
        message: `Exercise "${ex.title}" must have exactly 1 :::answer block, found ${ex.answers.length}.`,
      });
      continue;
    }
    const ans = ex.answers[0]!;
    if (ans.length === 0) {
      errors.push({
        level: 'error',
        code: 'EXERCISE_EMPTY_ANSWER',
        message: `Exercise "${ex.title}" has an empty :::answer block.`,
      });
    } else if (ans.length < ex.body.length) {
      warnings.push({
        level: 'warning',
        code: 'EXERCISE_SHORT_ANSWER',
        message: `Exercise "${ex.title}" answer (${ans.length} chars) is shorter than question (${ex.body.length} chars).`,
      });
    }
  }

  // 8. Hygiene
  const rawHtml = findRawHtmlTags(fences.proseWithoutCode);
  if (rawHtml.length > 0) {
    errors.push({
      level: 'error',
      code: 'RAW_HTML',
      message: `Raw HTML tag(s) disallowed in content: ${rawHtml.slice(0, 5).join(', ')}.`,
    });
  }

  const placeholderRegex = /\b(TODO|TBD|lorem|placeholder)\b/gi;
  const placeholderHits = Array.from(fences.proseWithoutCode.matchAll(placeholderRegex)).map(
    (m) => m[0],
  );
  if (placeholderHits.length > 0) {
    errors.push({
      level: 'error',
      code: 'PLACEHOLDER_TEXT',
      message: `Placeholder marker(s) found: ${Array.from(new Set(placeholderHits)).join(', ')}.`,
    });
  }

  if (options?.checkRelativeLinks !== false) {
    const brokenLinks = findBrokenRelativeLinks(fences.proseWithoutCode, mod.contentFile);
    for (const rel of brokenLinks) {
      errors.push({
        level: 'error',
        code: 'BROKEN_LINK',
        message: `Broken relative link target: ${rel}`,
      });
    }
  }

  return {
    moduleId: mod.id,
    contentFile: mod.contentFile,
    words,
    readingMinutes,
    diagrams: fences.mermaidBlocks.length,
    exercises: exercises.length,
    errors,
    warnings,
  };
}
