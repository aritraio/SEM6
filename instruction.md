# Build Instructions for the AI Agent — BCA Sem-6 Hub

> **Read this file completely before writing any code.** Then execute the steps **strictly in order**, one step at a time. After every step you MUST run that step's verification commands, confirm they pass, and record the result in `PROGRESS.md` before moving to the next step. If verification fails, fix the problem and re-run verification until it passes. **Never skip a step, never skip verification, and never claim a step passed without command evidence.**

---

## 1. Your Role & Objective

You are the implementation agent for the **BCA Sem-6 Hub**: a mobile-first, offline-capable React + TypeScript PWA study portal for Brainware University BCA Semester VI, including 25 syllabus-grounded module notes, KaTeX math, Mermaid diagrams, a BYOK (bring-your-own-key) Gemini AI quizzer, and a Project-II workspace.

**Completion definition:** all 19 steps (Step 0 – Step 18) are complete, every step's verification passed, and the final release checklist is satisfied.

### Authority order (highest first)
1. `syllabus.md` — the only source of curriculum facts (codes, names, credits, hours, COs, module titles, topics, books). **Never invent curriculum data.** If anything conflicts with `syllabus.md`, `syllabus.md` wins.
2. `bca_sem_6_study_portal_implementation_plan.md` — architecture, curriculum manifest (Section 2), schemas, security rules, performance budgets, phases, release checklist.
3. `design.md` — **normative** for how the UI looks and behaves: tokens, typography, layout, components, wireframes, interaction states, microcopy.
4. This `instruction.md` — execution sequence and verification protocol.
5. Existing code conventions once established.

Read all four files before Step 0 ends.

---

## 2. Non-Negotiable Rules (apply to every step)

1. **No backend, no accounts, no analytics, no third-party runtime scripts/CDNs.** The app is static and client-only.
2. **No raw HTML in content rendering:** do NOT install/use `rehype-raw`, do NOT use `dangerouslySetInnerHTML`, and do NOT render AI output as HTML, Mermaid, or directives. Callouts/exercises use the `remark-directive` pipeline defined in the plan (Section 5.2, Appendix B.1). AI text renders through `MarkdownRenderer variant="ai"` (GFM + KaTeX only, Zod-validated, length-capped).
3. **API key handling:** key lives only in `localStorage["bca6:geminiKey"]` (remember ON) or `sessionStorage["bca6:geminiKey:session"]` (remember OFF). Send it ONLY in the `x-goog-api-key` header to `https://generativelanguage.googleapis.com`. Never put it in URLs, logs, error messages, DOM text, or exported JSON. Never prefill the key input with a saved key. Never call storage "secure".
4. **Stack rules:** Tailwind CSS v4 CSS-first (`@import "tailwindcss"`, `@tailwindcss/vite`, `@theme inline`, `@plugin "@tailwindcss/typography"`); do NOT add a v3-style `tailwind.config.js` or `darkMode: 'class'`. Use semantic token utilities (from `design.md` §3.1) — no raw hex values in components. Dark is default via `:root`; light via `html[data-theme="light"]`.
5. **Performance rules:** Mermaid MUST be lazy-loaded (`import('mermaid')` only inside `MermaidBlock` when near viewport) and MUST NOT appear in the initial shell or module initial chunks. Markdown files load lazily via `import.meta.glob(..., { query: '?raw', import: 'default' })`. Fonts self-hosted (Fontsource), no Google Fonts/network fonts.
6. **Content rules:** 25 modules at exact paths `src/content/<slug>/m<N>.md`; exact module titles from the plan's Section 2.3; every `mustCover` keyword covered in prose; template sections §0–§7; ≥1 Mermaid diagram; 3–5 exercises with answers; mandatory worked examples (plan §2.4); use `₹`/`INR` or `\$` for currency, never bare `$` before digits. No `TODO`/lorem/placeholder text.
7. **Accessibility rules:** semantic HTML, 44×44px touch targets, visible focus rings, dialogs trap/restore focus + Escape + scroll lock, status = icon + text + color, `prefers-reduced-motion` respected, inputs ≥16px, pinch-zoom enabled, contrast tokens only. Any component you add must meet `design.md` §5–§10.
8. **No secrets** in the repo or bundle. Automated tests MUST use mocked Gemini responses (`page.route` / mocked `fetch`); never commit a real key.
9. **Git:** do NOT commit, amend, push, or rewrite history unless the user explicitly asks. Leave changes in the working tree.
10. **Do not edit `syllabus.md`.** Only update the plan/design docs if you discover a genuine inconsistency, and report it.
11. **No unverified claims.** A step is done only when its verification commands were actually run and passed. If a command cannot run in this environment, record that clearly and stop instead of pretending it passed.
12. **Do not expand scope beyond the docs.** Items marked Must/Should in the plan are in scope; "Could"/"Won't" items are not unless the user asks later.

---

## 3. The Step Loop (follow for every step)

```
┌─ For Step N (N = 0 … 18):
│  1. READ   — re-read the relevant plan/design sections for this step.
│  2. PLAN   — list files to create/change in 3–8 bullets (brief, no long essays).
│  3. BUILD  — implement the step's tasks completely (no half-stubs left behind).
│  4. VERIFY — run the Standard Verification Block plus the step-specific checks.
│  5. FIX    — if anything fails: diagnose, fix root cause, go to 4. Repeat until green.
│  6. RECORD — update PROGRESS.md (status, date, files, commands + exit codes, notes).
│  7. REPORT — give the user a short status: what was built, verification evidence,
│              anything notable, and the next step. Then continue to Step N+1.
└─ Never start Step N+1 while Step N is failing or unverified.
```

### Standard Verification Block (`VERIFY`)
Run from the repo root after **every** step (from Step 1 onward, all five commands must exist):

```bash
npm run typecheck
npm run lint
npm run test -- --run
npm run build
# From Step 8 until Step 11's finalization (before all 25 modules exist):
npm run validate:content -- --allow-missing
# From Step 11 finalization onward (and in prebuild/CI):
npm run validate:content
```

Record each command's exit code in `PROGRESS.md`. A non-zero exit code = step NOT done.

### Additional verification tools you must wire up
- **Playwright** (mobile projects: 375×812 and 320×640 Chromium + iPhone 13 WebKit; desktop 1280×800). Run `npm run test:e2e` when the step calls for browser checks. If WebKit browsers aren't installed in the environment, run Chromium projects and note it; install with `npx playwright install chromium` (add `webkit`/`firefox` only if available).
- **Content validator:** `npm run validate:content` (Step 8+).
- **Contrast test:** `src/lib/contrast.test.ts` (runs inside `npm test`).
- If a step's custom verification fails, do not move on.

### PROGRESS.md template (create in Step 0 and update after every step)

```md
# Build Progress — BCA Sem-6 Hub

| Step | Title | Status | Date | Verification evidence |
|---:|---|---|---|---|
| 0 | Preflight & read sources | ☐ | | |
| 1 | Scaffold & tooling | ☐ | | |
... (all 19 steps) ...

## Step log

### Step N — <title>
- **Status:** PASS / FAIL / BLOCKED
- **Files created/changed:** ...
- **Commands run:**
  - `npm run typecheck` → exit 0
  - `npm run lint` → exit 0
  - ...
- **Step-specific checks:** ...
- **Notes / deviations:** ...
```

Use `☐` = pending, `⏳` = in progress, `✅` = verified pass, `❌` = failed/blocked, `⚠️` = passed with noted environment limitation.

### Environment & version policy
- Check `node -v` (use current LTS, Node 20+), `npm -v`, `git status`.
- Verify current stable versions before installing (`npm view <pkg> version`); do not guess versions. Commit/keep `package-lock.json` (from Step 1 onward). Baseline architecture assumes: current stable React (19+), Vite, TypeScript strict, Tailwind CSS v4, `react-router-dom` v7, `vite-plugin-pwa`, `react-markdown` v10-style components API, `remark-math`/`rehype-katex`/`remark-directive`, `mermaid` v11, `zod`, `minisearch`.
- If a package's current major version has a breaking change versus this plan, adapt code to the installed version and note it in `PROGRESS.md`; do not silently downgrade core choices.

---

## 4. Step-by-Step Instructions

### Step 0 — Preflight & Source Review (no code)
**Goal:** Understand the full scope and confirm environment readiness.

**Do:**
1. Confirm `syllabus.md`, `bca_sem_6_study_portal_implementation_plan.md`, and `design.md` exist in the repo root. Read all of them (plan Sections 1–3, 5–12 especially; design Sections 3–8, 12).
2. Check `node -v`, `npm -v`, `git status --short`, `ls -la`. Confirm you are in `/Users/aritra/Code/Projects/SEM6` (or the current repo root containing `syllabus.md`).
3. Create `PROGRESS.md` from the template with all 19 steps listed as `☐`.
4. Write a short internal checklist (3–5 bullets in PROGRESS Step 0 notes) of decisions: app name `BCA Sem-6 Hub`, HashRouter, default model `gemini-2.5-flash`, dark default, static hosting `base: './'`.

**Verify:**
- All three source docs read; `PROGRESS.md` exists with the full step table; Node LTS available; no code written yet.
- **Gate:** if any source doc is missing, stop and ask the user. Do not guess the syllabus.

---

### Step 1 — Scaffold Project, Tooling, and Scripts
**Goal:** A clean Vite + React + TypeScript project with linting, formatting, unit tests, E2E harness, and all required npm scripts.

**Do:**
1. Initialize the project in the repo root (keep `syllabus.md`, plan, design, instruction, `PROGRESS.md`, `.git`). Use the Vite React-TS template (`npm create vite@latest . -- --template react-ts` or equivalent current command; avoid overwriting existing docs).
2. Enable TypeScript strictness (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`); configure path alias `@/` → `src/` in `tsconfig` + `vite.config.ts`.
3. Install runtime deps (plan §3.2): `react`, `react-dom`, `react-router-dom`, `react-markdown`, `remark-gfm`, `remark-math`, `remark-directive`, `rehype-katex`, `rehype-slug`, `unist-util-visit`, `katex`, `mermaid`, `lucide-react`, `zod`, `@fontsource-variable/plus-jakarta-sans`, `@fontsource-variable/jetbrains-mono`, `minisearch`, `clsx`, `tailwind-merge`.
4. Install dev deps: `tailwindcss`, `@tailwindcss/vite`, `@tailwindcss/typography`, `vite-plugin-pwa`, `eslint` + TS/React hooks/refresh plugins, `prettier`, `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `@playwright/test`, `@axe-core/playwright`, `tsx`.
5. Configure `vite.config.ts`: `base: './'`, React plugin, Tailwind Vite plugin, path alias, and a minimal `VitePWA` placeholder config (full PWA config comes later; build must not fail). Include Vitest config (jsdom, setup file with `@testing-library/jest-dom`, globals or explicit imports).
6. Add `playwright.config.ts` with the projects listed in §3; add `e2e/` directory and a trivial smoke spec that will be expanded later (or mark e2e script ready).
7. Add `eslint.config.js` (flat config, TypeScript + React), `.prettierrc`, `.gitignore` (node_modules, dist, dev-dist, test-results, playwright-report, coverage, .DS_Store), `index.html` placeholder, `src/main.tsx`, `src/App.tsx` minimal placeholder, `src/index.css` with Tailwind import.
8. Add npm scripts: `dev`, `build` (`tsc -b && vite build`), `preview`, `lint`, `typecheck` (`tsc -b --noEmit` or `tsc --noEmit` matching config), `test` (`vitest`), `test:e2e` (`playwright test`), `validate:content` (`tsx scripts/validate-content.ts` — file may be a stub exiting 0 until Step 8, clearly marked), `build:index` (stub until search step), `format`. Add `prebuild` to run `validate:content` only after Step 8 (do not wire it to a failing stub earlier).
9. Create `src/test/setup.ts` and a first tiny test (e.g., `src/lib/smoke.test.ts` asserting app constants) so Vitest has something to run.

**Verify:**
- `VERIFY` block passes (`validate:content` excepted until Step 8).
- `npx playwright test --list` lists at least one test.
- `npm run build` emits `dist/index.html`.

**Record & report, then continue.**

---

### Step 2 — Design Tokens, Tailwind v4, Fonts, Theme Init, Contrast Tests
**Goal:** The "Midnight Scholar" design system foundations match `design.md` §3–§4 and §9 exactly.

**Do:**
1. `src/index.css`: Tailwind v4 imports + typography plugin + `@theme inline` semantic mappings; define dark tokens on `:root` and light tokens on `html[data-theme="light"]` exactly as in `design.md` §3.1 (bg `#0B0F19`, surface `#131B2E`, surface-2 `#1A2338`, line `#263248`, fg `#F1F5F9`, muted `#94A3B8`, accent `#818CF8`, accent-solid `#4F46E5`, accent-on-solid `#FFFFFF`, success `#6EE7B7`, warning `#FCD34D`, danger `#FDA4AF`; light equivalents). Add `color-scheme` per theme.
2. Add `@utility pt-safe` / `pb-safe` (env safe-area insets); use built-in `min-h-dvh`; base `html` font 100%, body font Plus Jakarta Sans, `antialiased`, bg/fg tokens; focus-visible ring global rule; `prefers-reduced-motion` global disable; KaTeX display overflow rule; `.table-scroll`, `.code-block`, prose/callout/exercise base styles per `design.md` §5.9.
3. Import Fontsource Latin variable CSS for Plus Jakarta Sans and JetBrains Mono (in `main.tsx` or `index.css`); check bundled output contains WOFF2 files; remove any other font links.
4. Create `public/theme-init.js` (external, no inline script): reads `bca6:v1:settings` from localStorage, applies `data-theme="light"` for `light` or resolved `system`, leaves default dark otherwise; wrap in try/catch. Load it synchronously in `index.html` `<head>`. Add `lang="en-IN"`, viewport meta (`width=device-width, initial-scale=1, viewport-fit=cover`), theme-color metas (dark/light), title "BCA Sem-6 Hub", favicon placeholder.
5. Create `src/lib/contrast.ts` exporting token pairs used in UI (dark + light) and `src/lib/contrast.test.ts` computing WCAG contrast (text ≥ 4.5:1, UI/focus ≥ 3:1) and asserting all pairs pass.
6. Add `src/lib/cn.ts` (`clsx` + `tailwind-merge`).
7. Add `@font-face`-free verification: no `fonts.googleapis.com`/`fonts.gstatic.com` references anywhere.

**Verify:**
- `VERIFY` passes; contrast test included and green.
- `grep -R "fonts.googleapis\|fonts.gstatic\|rehype-raw\|dangerouslySetInnerHTML" src index.html` → no matches.
- Inspect `dist/assets` after build: fonts emitted locally; CSS contains token utilities.
- Playwright/manual preview: default page renders dark; setting `html[data-theme="light"]` shows light colors.

---

### Step 3 — App Shell, Routes, Navigation, UI Primitives
**Goal:** All routes and the responsive shell work with placeholders; navigation and theme toggle match `design.md` §4, §5, §6.9.

**Do:**
1. Create `src/types/index.ts` foundational types (Subject, ModuleMeta, CO, Textbook, SettingsData, ProgressData, ProjectData, Quiz types per plan §3.6).
2. `src/App.tsx`: `HashRouter` + routes: `/` Home, `/subject/:code`, `/subject/:code/module/:n`, `/quiz`, `/quiz/:code/:n` (`?mode=`), `/search`, `/project`, `/settings`, `*` NotFound. Providers: `SettingsProvider`, `ProgressProvider`, `ToastProvider`. Route-level lazy loading + `Suspense` skeletons + `ErrorBoundary`. `ScrollToTop`, `RouteAnnouncer`, `SkipLink`.
3. Pages as temporary placeholders (real content in later steps) with correct page titles via a `usePageTitle` hook.
4. Layout components per design: `AppShell`, `TopHeader` (back on subroutes, title, contextual actions), `MobileBottomNav` (4 tabs with icons/labels, `aria-current`, fixed + safe area), `DesktopSidebar` (`md+`, brand, tabs, theme toggle, version), `ThemeToggle` (dark↔light icon button), `OfflineBanner` (via `useOnline` hook), `NotFoundPage`.
5. Build UI primitives in `src/components/ui/`: `Button`, `IconButton`, `Card`, `Badge`, `ProgressBar`, `Dialog` (focus trap/Escape/restore focus/scroll lock), `Sheet` (full-screen mobile), `SegmentedControl`, `Toast`/`ToastContext` (max 2, aria-live), `Skeleton`, `EmptyState`, `ErrorState`. Match `design.md` §5.
6. Settings placeholder page with working Theme control (Dark/Light/System) and Font scale control (100/110/125) wired to `SettingsContext` + storage stub; `public/theme-init.js` keys must match storage keys.
7. `SettingsContext` and `ProgressContext` initial implementations using a temporary safe storage helper (full `storageService` comes in Step 5, but keys must be final: `bca6:v1:settings`, `bca6:v1:progress`).

**Verify:**
- `VERIFY` passes.
- Playwright (or manual browser) shell check: all placeholder routes render without console errors; active tab has `aria-current="page"`; ⌘/Ctrl not needed; at 375px no horizontal overflow (`scrollWidth <= innerWidth`); desktop (1280px) shows sidebar and hides bottom nav.
- Theme toggle changes `data-theme`, persists after reload, and no wrong-theme flash is observed on reload.
- Unit/component tests: ThemeToggle + ProgressBar a11y + Dialog focus/Escape.

---

### Step 4 — Canonical Curriculum Data (`src/data/curriculum.ts`)
**Goal:** Transcribe `syllabus.md` (as distilled in plan §2) into typed, validated code.

**Do:**
1. Create `src/data/curriculum.ts` with exact data for all 6 courses: code, slug, official name, type (Major/Minor), credits (4,2,4,4,2,4 = 20), weekly/contact hours (`4L`/60L etc.), CIA 40 / ESE 60, COs with text + Bloom, modules (number, exact title, hours, derived COs + Bloom, `mustCover` keyword arrays from plan §2.3, `contentFile`), textbooks/reference books, `project` entry for BCA68120 (COs, no modules/books).
2. Include helpers: `SUBJECTS`, `getSubject(code)`, `getModule(code, n)`, `ALL_MODULES`, `THEORY_MODULES` (25), `TOTAL_CREDITS`, `ModuleId` template type.
3. Write `src/data/curriculum.test.ts`: 5 theory subjects + Project-II; 25 modules; credits total 20; modules numbered 1–5 per theory subject; every module has ≥1 CO, Bloom tags, hours, ≥5 keywords; every content path matches `src/content/<slug>/m<N>.md`; exact titles/hours spot-asserted against plan tables (e.g., BCA60119 M2=20H, BCA60117 M3=7H, BCA60206 is Minor).
4. Double-check normalization rules: "IT Enabled Services and Entrepreneurship", "Digital Entrepreneurship", Cloud CO4 Bloom `K2, K3`.

**Verify:**
- `VERIFY` passes including curriculum tests.
- Manually diff every code/title/credit/hour/CO against `syllabus.md` (note the check in PROGRESS.md).

---

### Step 5 — Storage Service, Validation Schemas, Data Contexts
**Goal:** Durable, versioned, corruption-safe local data with export/import (no key included) per plan §3.6.

**Do:**
1. Add Zod schemas in `src/lib/schema.ts`: `SettingsSchema`, `ProgressSchema` (with `QuizAttempt`), `ProjectSchema`, `ExportBundleSchema`; defaults + `schemaVersion: 1`.
2. `src/services/storageService.ts`: safe get/set (try/catch), JSON parse + Zod validation, corrupt data fallback (`bca6:corrupt:<key>` best effort), storage-unavailable detection (private mode) with in-memory fallback, quota error catching, `exportData()` (settings minus key/secret, progress, project; `{ app:'bca6-portal', exportedAt }`), `importData(json)` (2 MB cap, schema validation, returns summary for confirm), reset helpers (progress / quiz history / project / all).
3. API key store separate (`src/services/apiKeyStore.ts`): `saveKey(key, remember)`, `getKey()`, `hasKey()`, `getMaskedHint()`, `removeKey()`; remember ON → localStorage `bca6:geminiKey`; OFF → sessionStorage `bca6:geminiKey:session`; remove clears both; no logging; key not in SettingsData/export.
4. Wire `SettingsContext` and `ProgressContext` to real storage + migration function placeholder (`migrate(raw)` handles version 1; unknown → fallback) + cross-tab `storage` listener (Should).
5. `src/services/progressService.ts`: `completedCount`, `subjectProgress(code)`, `overallProgress`, `nextModule`, `lastVisited`; pure functions + tests.
6. Update Settings page Data section: Export data (Blob download filename `bca6-backup-YYYY-MM-DD.json`), Import data (file input → validate → confirm dialog summary → replace), Reset progress, Clear quiz history, Clear Project-II data, Clear all app data (typing/checkbox confirm; clears keys + reloads). Use `design.md` §6.8 wording.
7. Build `useProject` hook + `bca6:v1:project` persistence (debounced save) ready for Step 14.

**Verify:**
- `VERIFY` passes.
- Unit tests cover: corrupt JSON fallback, round-trip, schema version, export excludes any stored key (`AIza` absent), import rejects invalid/oversize JSON, resets, key store remember/session behavior (mock Storage), progress selectors incl. next-module logic, cross-tab update if implemented.
- E2E or component test: save theme/font scale → reload persists; export JSON contains no key.

---

### Step 6 — Content Registry & Markdown Rendering Engine (no Mermaid runtime yet)
**Goal:** Render authored study Markdown with GFM, KaTeX, callouts, exercises, tables, code, TOC extraction — safely, with no raw HTML.

**Do:**
1. `src/contentRegistry.ts`: lazy `import.meta.glob('./content/**/*.md', { query: '?raw', import: 'default' })`; `loadModuleContent(slug, n)` returns loader promise; throws typed error if missing.
2. Create `src/lib/markdown/remarkDirectivesToComponents.ts` (run after `remark-directive`, using `unist-util-visit`) implementing plan Appendix B.1:
   - callouts (`formula|exam-tip|warning|definition`) → `aside.callout.callout-<name>` with `data-callout`, `data-title` (default titles); children stay normal Markdown.
   - exercises: split single `answer` child; section title from `title` attr (default "Practice question"); question children before; `<details class="exercise-answer">` with `<summary>Show answer</summary>` + answer children. Do not throw at runtime on malformed directives; render visible content + console.warn.
3. `src/components/study/MarkdownRenderer.tsx`: `react-markdown` with `remarkGfm`, `remarkMath`, `remarkDirective`, custom plugin; `rehypeSlug`, `[rehypeKatex, { throwOnError:false, strict:false }]`; `variant: 'study' | 'ai'`. Components: headings (H2/H3 with ids; **skip leading H1**), `aside` → `Callout`, `details`/`summary` styled (native), `table` → `.table-scroll` wrapper (`tabIndex=0`, `role="region"`, `aria-label`), `a` external handling (`target="_blank" rel="noopener noreferrer"`), `code`/`pre` (mermaid placeholder for now: render as code block with `data-mermaid` + render `<MermaidBlock/>` in Step 7), `img` lazy. In `variant="ai"`: disallow directives/mermaid (mermaid fences as plain code), same math/GFM, cap string length.
4. `src/components/study/Callout.tsx` (icon + title + body; icons: Sigma, Lightbulb, TriangleAlert, BookMarked), `TableScroll`, `TocSheet` + heading extraction helper (`extractHeadings(text)`), `Exercise` styling in CSS.
5. Import `katex/dist/katex.min.css` co-located with the lazy renderer chunk; ensure display math scrolls inside its own box.
6. Component/unit tests: render sample markdown with KaTeX inline/display, table wrapper, all 4 callouts, exercise toggle (native details open/close via click + keyboard), leading H1 skipped, AI variant escapes HTML and disables directives/mermaid, external link attributes.

**Verify:**
- `VERIFY` passes (tests green).
- Bundle check after `npm run build`: `katex`/Markdown code is in a lazy chunk (not in entry chunk); no `rehype-raw` dependency in `package.json`.
- Static security grep: no `dangerouslySetInnerHTML`.

---

### Step 7 — Mermaid Block, Theme Sync, Expand Modal
**Goal:** Diagrams render lazily, look correct in both themes, never crash the page, and expand/zoom on mobile.

**Do:**
1. `src/lib/markdown/mermaidTheme.ts`: dark/light `themeVariables` mapped to palette (design/plan Appendix B.2) with `theme: 'base'`, `securityLevel: 'strict'`, font family, `flowchart.useMaxWidth`.
2. `src/components/study/MermaidBlock.tsx`:
   - Dynamic `import('mermaid')` only when block enters viewport (`IntersectionObserver`, rootMargin ~300px); skeleton placeholder with min-height.
   - Module-level promise init per resolved theme + serialized render queue; unique id via `useId`; render SVG; set container `data-rendered="true"`, wrapper `role="img"`, `aria-label` from diagram `accTitle`/caption fallback; re-render on theme change (read resolved theme from SettingsContext).
   - Error fallback: warning box "Diagram couldn't render", collapsible source `<pre>`, "Copy source" button (copy to clipboard + toast); add class `mermaid-error` for tests.
   - Horizontal scroll wrapper; "Tap to expand" button (44px) opening `DiagramModal`.
3. `DiagramModal`: full-screen sheet on mobile / large centered dialog desktop; sticky top bar with title + close; zoom controls (−, 100%, +, Reset) scaling SVG (100/150/200%); "View source" toggle; caption; Escape/close/focus trap/restore focus; scrollable canvas; pinch zoom allowed.
4. Integrate in `MarkdownRenderer` `pre`/`code` handling: mermaid fences render `<MermaidBlock code={…}/>` (not inside `<pre>`); in `variant="ai"` render as plain code block.
5. Tests: mock `mermaid` module in Vitest; component tests for loading/rendered/error/fallback/modal open-close/zoom; no eager mermaid import from `MermaidBlock` module top-level (verify built chunks: mermaid vendor chunk is separate and not referenced by entry/module chunk statically).

**Verify:**
- `VERIFY` passes.
- Rendered test fixture (temporary route or test page) shows Mermaid in dark + light themes; expand modal works at 375px; a deliberately broken diagram shows fallback without crashing.
- Build output check: Mermaid chunk lazy (inspect `dist/assets` imports / `vite build` output; entry chunk does not include mermaid).

---

### Step 8 — Content Validator & Search Index Builder
**Goal:** Automated enforcement of content quality and generation of the search index (search UI comes in Step 15).

**Do:**
1. `scripts/syllabus-synonyms.ts` + `scripts/validate-content.ts` implementing every check in plan §5.7:
   - all 25 files exist; leading H1 exact `Module N: <title>`;
   - required H2 sections §0–§7 in order (reject unknown H2 except optional `## 8. Enrichment`), heading hierarchy sane;
   - keyword coverage: every `mustCover` term matched case-insensitively with normalization/synonyms, counted only outside `## 0. Syllabus Map`; report missing terms;
   - word count thresholds (plan §5.6) + reading time; diagrams ≥1 mermaid with caption/accTitle/accDescr (warning if missing) and no `click`/external URLs; no raw HTML outside code/math except Mermaid `<br/>`;
   - math compile through unified (`remark-parse`, `remark-math`, `remark-rehype`, `rehype-katex` with `throwOnError: true`); flag unescaped `$` before digits outside math/code (currency rule);
   - 3–5 `exercise` directives each with exactly one non-empty `answer`; answer length sanity;
   - hygiene: `TODO|TBD|lorem|placeholder`, unbalanced fences/directives, broken relative links;
   - manifest cross-check counts (5×5 + Project-II, credits 20, every file mapped).
   - CLI supports `--file <path>` (or positional file paths) and default all modules; grouped errors/warnings + summary table; non-zero exit on errors. In Step 8, allow missing files with a clear "missing (expected until Step 9/11)" message? Better: make missing files an error normally, but add `--allow-missing` flag for pilot use in Step 9; default (final, used in prebuild/CI) requires all 25.
2. Add `validate:content` script (real now) and wire `"prebuild": "npm run validate:content"` ONLY after all 25 files exist (Step 11 end). Do not wire it during Steps 9–10 if it would break `npm run build`; instead call it explicitly in verification. (Add it at Step 11 completion and note in PROGRESS.)
3. `scripts/build-search-index.ts`: read curriculum + markdown, strip directives/math noise, emit `public/search-index.json` with one doc per module `{ id, subjectCode, subjectName, title, headings[], topics[], text }` (≤ ~400 KB); `build:index` script; run it at end of this step (it will produce an index over whatever pilot files exist or an empty doc list if none — make it tolerate missing files gracefully).
4. Unit tests for validator helpers (keyword matcher, currency detection, H1/section parsing) and/or a self-test using temporary fixtures: valid fixture passes, missing keyword fails, bad TeX fails, unescaped `$` fails, missing answer fails.

**Verify:**
- `VERIFY` passes (using `validate:content -- --allow-missing`), reporting the expected 23 missing modules and zero errors in existing content/fixtures; document the exact exit behavior in PROGRESS.
- Fixture tests prove each rule catches its defect.
- `public/search-index.json` generated.

---

### Step 9 — Pilot Modules & Vertical Slice (Module Page Minimal)
**Goal:** Prove the whole content pipeline on two realistic modules before mass authoring.

**Do:**
1. Author **pilot 1:** `src/content/cyber-security/m3.md` (Cryptography — math/diagram heavy) and **pilot 2:** `src/content/ecommerce/m1.md` (theory) following plan §5.5 template, §5.6 quality bar, §2.4 worked examples/diagrams. Cyber M3 must include worked RSA (keygen/encrypt/decrypt), RSA signature, Diffie–Hellman small-number example, DLP toy example, symmetric/asymmetric comparison, hashing, quantum cryptography, ≥2 Mermaid diagrams, 4–5 exercises. Independently recompute all numbers with a small Node/Python snippet (not committed or kept as a script) and note verification in PROGRESS.
2. Implement a basic `ModulePage` (header meta from curriculum, single H1 title, loading skeleton, `MarkdownRenderer` content, TOC button, completion toggle placeholder wired to ProgressContext, prev/next links) enough to render pilots readably; full styling/polish happens in Step 10 but must already follow design tokens.
3. Write Playwright test `e2e/pilot.spec.ts`: for both pilots at 375×812 and 320×640 — open module, wait for math + Mermaid SVG (`data-rendered="true"` / SVG present), expand all `<details>` answers, assert `document.documentElement.scrollWidth <= window.innerWidth`, no `.mermaid-error`, no page errors; tap "Tap to expand" opens dialog and Escape closes it.
4. Run validator on pilots: `npm run validate:content -- --file src/content/cyber-security/m3.md --file src/content/ecommerce/m1.md` (or positional). Fix until zero errors/warnings that matter.
5. Check content size/bundle: module chunk is lazy and Mermaid separate.

**Verify:**
- `VERIFY` passes (prebuild validation not yet wired).
- Pilot validator: 0 errors, 0 warnings (or documented warning).
- Playwright pilot spec passes both viewports; take a quick manual look at dark/light if possible.
- **Gate:** do NOT start Step 11 (mass authoring) until this vertical slice is green.

---

### Step 10 — Full Study Experience: Home, Subject, Module, Progress
**Goal:** Complete the primary reading loop with polished UI matching `design.md` §6.1–§6.3, §5.9.

**Do:**
1. `HomePage`: hero progress card (ring + overall/25 + %, Continue studying, Practice quiz, Project link), subject cards in syllabus order (code chip, Major/Minor badge, credits, title, progress bar, next incomplete module, whole-card link), Project-II card with milestone progress (0 defaults until Step 14), install card slot (hidden until PWA step), 25/25 completion banner. Desktop 2-col subject grid.
2. `SubjectPage`: header (code, exact name, type, credits, contact hours, CIA/ESE row), COs collapsible card, module list (number/status icon+text, title, hours, CO/Bloom chips, completion state, ≥64px rows), progress summary + next CTA, CO↔Module mapping (table/cards), books collapsible. Unknown code → NotFound.
3. `ModulePage` complete: back to subject, header title/overline/chips, completion toggle (instant persistence + toast "Marked complete · X of 25 modules", pressed state, undo), reading progress bar, meta/reading time, lazy content skeleton, TOC sheet (focus target on click), leading H1 suppressed, prev/next cards (boundaries handled), end-of-module completion CTA, FAB "Quiz me" above bottom nav (opens mode chooser sheet → navigates to `/quiz/:code/:n?mode=…`; quiz routes placeholder until Step 13), Print button (Should: expands details + print CSS + `window.print()`), `lastVisited` update, document title.
4. `progressService` selectors fully used; progress updates without reload across Home/Subject/Module; "Continue studying" rule (first incomplete in curriculum order, else last visited).
5. Update `public/search-index.json` via `npm run build:index`.
6. E2E: `e2e/study.spec.ts` — navigation flow Home→Subject→Module→complete→feedback→Next; progress persistence after reload; Continue target; TOC open/scroll/focus; FAB opens chooser and routes to placeholder/real quiz; overflow check across the two pilot modules expanded.

**Verify:**
- `VERIFY` passes; unit tests for new selectors/components; study E2E passes in Chromium mobile 375 + desktop.
- Manual/automated dark+light screenshots reviewed against design (record in PROGRESS).

---

### Step 11 — Author the Remaining 23 Modules (Subject-by-Subject Batches)
**Goal:** All 25 modules complete, validated, and rendering cleanly.

**Protocol for every content unit (repeat carefully; never rush):**
1. Re-read the canonical row for the module in plan §2.3–§2.4 (title, hours, COs/Bloom, mustCover keywords, required worked examples/diagrams) and the template/quality bar in plan §5.5–§5.6.
2. Draft the entire file in the template order (§0 Syllabus Map → §7 Practice Questions). If output length is a concern, write the file in two sequential parts (append §0–§4 then §5–§7) rather than truncating. Never leave stubs.
3. Run `npm run validate:content -- --file <path>` → fix **all errors** and meaningful warnings.
4. Recompute every numeric example independently (Node/Python one-liner) and confirm the numbers in the file. Check RSA/DH/DLP, statistics (mean/median/mode/variance/SD/skewness/correlation/Bayes), SLA math, HDFS block math, Excel examples.
5. Verify visual rendering at 375px and 320px: run `/e2e/content-smoke.spec.ts` (write a reusable spec that opens a given module route, waits for math + Mermaid, expands answers, asserts no overflow, no `.mermaid-error`, no errors). At minimum run it on the batch at the end.
6. Update `PROGRESS.md` with the module name, word count, diagrams, exercises, validator result, and numeric-check note.

**Batches in order (pilot modules already done):**
- **Batch A — Cyber Security:** `M1`, `M2`, `M4`, `M5` (→ subject complete).
- **Batch B — Big Data Analytics:** `M1`, `M2`, `M3`, `M4`, `M5` (M1 is math-critical: full worked stats + Bayes + correlation + skewness; M3 includes HDFS block math + MapReduce walkthrough).
- **Batch C — Cloud Computing:** `M1`–`M5` (M2 is the 20H heavyweight: all deployment models, IaaS/PaaS/SaaS, SOA/service middleware, scalability/elasticity/load balancing/cloud bursting, SLA math, platforms/systems; M3 virtualization diagrams; M5 cloud security layers/threat agents/mobile & media cloud).
- **Batch D — E-Commerce Technologies:** `M2`, `M3` (IT Act 2000 verified), `M4`, `M5` (digital signature/CA, payment flows, India online financial services).
- **Batch E — IT Enabled Services and Entrepreneurship:** `M1`–`M5` (M1 practical Office/Excel examples; M4 IPR statutes/TRIPS/WIPO verified and accurate).

**Batch verification (after each batch):**
- `npm run validate:content -- --file <batch files...>` → 0 errors.
- Content smoke Playwright spec on every module in the batch at 375px (and 320px where wide diagrams exist).
- Update PROGRESS with a small table.

**Step-level finalization (after Batch E):**
- Run `npm run validate:content` (no flags) → all 25 modules, 0 errors, summary table captured.
- Wire `"prebuild": "npm run validate:content"` in `package.json` and confirm `npm run build` runs the validator.
- Run `npm run build:index` so search index covers all modules.
- Run full 25-module overflow/diagram smoke spec at 375px and 320px.

**Verify:**
- `VERIFY` passes with `prebuild` validator enabled; all 25 modules pass; all content smoke tests pass; no `.mermaid-error` anywhere; grep for raw HTML in `src/content` returns only allowed Mermaid `<br/>` inside fences (per validator).

---

### Step 12 — AI Infrastructure: Gemini Client, Prompts, Schemas, Services
**Goal:** A fully tested AI layer with no UI yet, plus a manual CORS/header spike.

**Do:**
1. `src/data/models.ts`: default `gemini-2.5-flash`; curated list (e.g., `gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-2.5-pro`) + allow custom ID; labels and short notes. Verify real availability IDs when testing (Phase 6 note).
2. `src/lib/schema.ts` additions: Zod schemas for `McqQuiz` (exactly 5 questions, 4 unique non-empty options, correctIndex 0–3, explanation, syllabusTopic, difficulty), `MathProblem`, `VivaQuestion`, `GradeResult` (plan Appendix A) + string/array length caps and marks/tolerance clamping helpers.
3. `src/services/ai/geminiClient.ts`: endpoint `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`; headers `Content-Type: application/json`, `x-goog-api-key`; body with `systemInstruction`, `contents`, `generationConfig` (temperature 0.35, topP 0.95, maxOutputTokens, `responseMimeType: 'application/json'`, `responseSchema`/`responseJsonSchema` per current API at implementation time — verify docs quickly if unsure). Combine caller signal + 45s timeout; retries only for network/429/5xx max 2 with backoff + Retry-After (cap 10s); parse candidates parts, safety/finishReason handling, strip json fences, `JSON.parse` + Zod, typed `AiError` codes from plan §6.6 (`NO_KEY`, `INVALID_KEY`, `MODEL_NOT_FOUND`, `RATE_LIMITED`, `OFFLINE`, `TIMEOUT`, `SERVER`, `SAFETY_BLOCKED`, `TRUNCATED`, `BAD_RESPONSE`, `ABORTED`). `testConnection(model)` → `GET /v1beta/models/{model}` with header (no key in URL). Never include key in errors/logs. Injectable `fetchImpl` for tests. `getKey()` from `apiKeyStore`.
4. `src/services/ai/prompts.ts`: `cleanModuleContent(raw)` (strip directive wrapper lines, keep content/headings), `buildQuizContext(module, content)` (30k char cap with boundary note), system/user prompt builders for MCQ, Math, Viva generation and grading, per plan §6.6/Appendix A; include strict grounding + Indian English + LaTeX `$...$` + no HTML + JSON-only instructions.
5. `src/services/ai/quizService.ts`: `generateMcqQuiz`, `generateMathProblem`, `generateVivaQuestion`, `gradeMathAnswer`, `gradeVivaAnswer`; post-validation (MCQ regeneration once on invalid), shuffle utility + correctIndex remap, answer normalization + deterministic numeric check (tolerance rules), `testConnection`.
6. Spike (manual, optional if network available): verify direct browser-style request with `x-goog-api-key` works (CORS). Do not commit any key; if no key/network, document that real-key verification is pending user and rely on mocks — do not block building UI on it. If a real key is available in env or user supplies one later, test it without echoing it.
7. Unit tests (mocked fetch): every error code mapping, timeout/abort, retry counts (429 then success; no retry on 400), safety block, truncated, malformed JSON → BAD_RESPONSE, fence-stripped JSON, Zod rejection, no key in error messages/URL, MCQ shuffle/remap, normalized math check, prompt contains module title + content snippet, testConnection success/failure.
8. Run `npm run build:index` if needed; keep bundle check: AI services only imported by quiz/project lazy routes (should not bloat Home).

**Verify:**
- `VERIFY` passes; all AI unit tests green; `grep -R "console.log" src/services/ai src/services/apiKeyStore.ts` returns no logging of requests/keys.
- Built entry chunk does not include AI client code.

---

### Step 13 — AI Quizzer UI & Settings Key Management
**Goal:** Complete the BYOK quiz experience per `design.md` §5.7, §5.10, §6.4, §6.5, §6.8 and plan §6.6.

**Do:**
1. Extend `SettingsPage`: AI Quizzer section (empty state: password input + show/hide + Remember checkbox default on + Save + Test connection; saved state: masked hint + Remember status + Replace + Remove with confirm + Test connection with inline busy/success/error), privacy note + restricted-key guidance, model select + custom model ID. Never prefill saved key; no key in toasts/logs. Ensure key survives reload per remember mode.
2. Build `ApiKeyBanner`, `QuizLauncherPage` (`/quiz` + query params), `QuizSessionPage` (`/quiz/:code/:n?mode=…`) with state machine: generating (skeleton + status lines + Cancel), active, grading, results, error; quit confirm on back/close during active/generating/grading (abort in-flight); offline guards at Start/Submit/Retry; hide bottom nav during session.
3. Components: `McqCard` (one question at a time, option cards radio semantics, Submit disabled until selected, post-submit correct/incorrect icon+text+color, explanation card, Next/See results), `MathCard` (problem, Hint toggle, working textarea optional, final answer input + unit, deterministic check → local correct + model steps, otherwise grader call → verdict banner, score, feedback, step review, model solution), `VivaCard` (question + marks, textarea counter, min 20 chars, Submit → score, verdict, whatWentWell, missingPoints chips, tips, model answer), `GradingResult`, `ResultsScreen` (score ring, supportive headline bands, weak topics, expandable per-question review, Try again/Back to module/New quiz, disclaimer), `AttemptHistory` (latest 10, clear with confirm), `ModeChooserSheet` from Module FAB → routes to quiz session with mode.
4. Persist attempts exactly once on Results mount (mode, moduleId, score, maxScore, weakTopics, createdAt) capped 200; MCQ weak topics from wrong answers; Math/Viva from feedback if available.
5. Render AI text through `MarkdownRenderer variant="ai"` only (math supported, no HTML/mermaid/directives).
6. E2E (`e2e/quiz.spec.ts`) using `page.route('**/generativelanguage.googleapis.com/**')` fixtures:
   - missing key → banner + disabled Start + Settings link; save key via Settings (verify masked after reload, input not prefilled, key stored in expected storage per checkbox), export has no key.
   - MCQ happy path (verify request body contains module title/content + header present, URL has no key; 5 questions; feedback; results; history row saved).
   - Math happy path with wrong answer + working → grader fixture → score/feedback/solution; determinism path (correct exact) no grader call.
   - Viva happy path → grader fixture → score/missing points/model answer.
   - Error paths: 400 invalid key, 404 model, 429 retry, malformed JSON, safety block, offline start disabled, quit confirm; no attempt recorded on abort/error.
7. Component/unit tests for cards/validators and launcher states.

**Verify:**
- `VERIFY` passes; quiz E2E green in Chromium mobile 375 + desktop.
- Manual real-key smoke test performed if user provides key; otherwise document "pending user real-key smoke" in PROGRESS (do not fake it).

---

### Step 14 — Project-II Hub
**Goal:** Complete the Project-II workspace per `design.md` §5.11, §6.7 and plan §6.7.

**Do:**
1. `ProjectHubPage` with header card (BCA68120, 2 credits, CO reference, editable title, problem statement preview, milestone progress bar), tab bar via `?tab=`: Overview, Milestones, Work Log, Expenses, Viva Prep; auto-save caption ("Saving…"/"Saved ✓"), debounced persistence via `useProject` (flush on blur/unmount).
2. Overview: title, problem statement, objectives tag input, tech stack tag input, guide, team members (name/role/contribution, add/remove), repo/demo URLs (validate `https?://` for link rendering, render as text if invalid), optional budget INR.
3. Milestones: default CO-tagged template from plan §6.7 on first load; each row with status cycle control (todo/doing/done with icons + labels, 44px), due date chip + overdue detection (text + rose icon), notes expand, delete (confirm if notes), add custom milestone form (title, CO multi-select, due date). Progress shown on Hub header + Home card.
4. Work Log: add/edit/delete entries (date, minutes optional, done, blockers, next), newest first, total time.
5. Expenses: add/delete entries (date, item, category select, amount INR), totals + budget remaining using `Intl.NumberFormat('en-IN', { style:'currency', currency:'INR' })`.
6. Viva Prep: static offline question bank accordion (universal BCA viva questions + tips); AI Viva Simulator card (round selector chips, generate question, answer textarea, grade → score/feedback/missing points/model answer, Next question, history list capped 100, error/offline states, ApiKeyBanner when key missing) reusing `geminiClient`/`vivaService`; never send contact info (only title/problem/objectives/tech stack/roles + answer).
7. E2E (`e2e/project.spec.ts`): edit metadata + add member/milestone/expense/worklog → reload persists; status cycle updates progress; overdue chip logic with fixture date (use fixed system time via `page.clock` if available or mock stored due date in past); add custom milestone + delete; export includes project; mocked AI viva flow + static kit offline; long text overflow check at 375/320.

**Verify:**
- `VERIFY` passes; project E2E + component/unit tests green; no console errors.

---

### Step 15 — Global Search
**Goal:** Search across modules and headings per `design.md` §6.6, plan §6.5.

**Do:**
1. Rerun `npm run build:index` to include final content (index generated in Step 8; update script if needed for heading anchors).
2. `src/services/searchService.ts`: lazy-load `minisearch` + fetch/precache `search-index.json`, configure fields/boosts/prefix/fuzzy as plan; expose `search(query)`.
3. `SearchPage` (`/search?q=`): labelled `role="search"` input, debounce 150ms, result count live region, results list (subject code + module, title, matched heading/snippet with `<mark>` highlight styled subtly, link), empty query → browse all modules, no results → EmptyState + suggested chips; result navigates to module with heading scroll (router state `{ headingId }` handled in ModulePage; HashRouter-safe) and brief heading highlight (reduced-motion aware).
4. Entry points: search icon in Home header; optional `Ctrl/Cmd+K` shortcut; route in App.
5. Tests: unit for index building/query normalization; E2E search query finds module → navigates & scrolls to heading; offline search works after precache (validated in Step 16).

**Verify:**
- `VERIFY` passes; search E2E passes; `public/search-index.json` size within budget (~≤400 KB raw); no console errors.

---

### Step 16 — PWA Finalization, Icons, Offline Experience, CSP
**Goal:** Installable, fully offline study app with update UX and production CSP per design §11, plan §6.9, §7.2.

**Do:**
1. Create icons in `public/icons/`: `icon-192.png`, `icon-512.png`, `maskable-512.png` (safe zone), `apple-touch-icon.png` (180). Use a simple branded mark (indigo `#4F46E5` rounded square + white book/VI glyph; background `#0B0F19` for maskable) — generate programmatically (e.g., SVG → PNG via Playwright/sharp/canvas) and commit the PNGs.
2. `vite.config.ts` full `VitePWA`: manifest per plan §6.9 (`name: "BCA Sem-6 Hub"`, `short_name: "BCA6 Hub"`, `start_url: "./"`, `scope: "./"`, `display: "standalone"`, `background_color: "#0B0F19"`, `theme_color: "#0B0F19"`, `lang: "en-IN"`, icons with purposes, categories education, description); `registerType: 'prompt'`; Workbox precache glob including js/css/html/json/woff2/png/svg/ico and `maximumFileSizeToCacheInBytes` explicit if Mermaid chunk needs it (measure and document total precache size); `navigateFallback: 'index.html'`. Do not cache Gemini API responses.
3. Add `useRegisterSW` (`virtual:pwa-register/react`) + `UpdateToast` ("A new version is ready." Update/Later; confirm if quiz in progress) and `offlineReady` toast "Ready to study offline". Add `/// <reference types="vite-plugin-pwa/client" />`.
4. Apple meta tags + `apple-touch-icon` link + `color-scheme` meta + theme-color media metas; `InstallCard` on Home + Settings row implementing `beforeinstallprompt`, dismissal timestamp in settings, standalone detection, iOS "Share → Add to Home Screen" instructions.
5. Production CSP injection per plan §7.2: meta tag only in production build (small Vite `transformIndexHtml` plugin or conditional meta); keep dev HMR working. Verify no CSP violations in preview console for Home/Module/Quiz mocked/Project/Settings.
6. Storage-unavailable warning card (if storage blocked, in-memory fallback banner).
7. E2E `e2e/pwa-offline.spec.ts` (run against `vite preview` build): load online, wait for SW ready (`navigator.serviceWorker.ready`), verify manifest link; simulate new SW? (optional manual); go offline (`context.setOffline(true)`), reload, assert Home works; visit **all 25 modules** offline → content renders, KaTeX fonts load (computed font check or no failed font requests), Mermaid diagrams render (`data-rendered="true"`, no `.mermaid-error`), exercise answers expand; Project/Settings/Search work offline; AI Start shows offline reason.
8. Measure build output: document initial JS gzip, module route, Mermaid chunk size, total precache size in PROGRESS. Adjust `maximumFileSizeToCacheInBytes` accordingly (expected need >2 MB default).

**Verify:**
- `VERIFY` passes; `npm run preview` + PWA offline E2E green; Lighthouse/manual installability check passes (manifest + SW controlling page + icons); CSP no violations; budgets met or deviations documented with plan.

---

### Step 17 — Accessibility, Security, and Performance Hardening
**Goal:** Meet every measurable quality gate in plan §1.6, §8, §10 and design §10, §13.

**Do:**
1. Add `@axe-core/playwright` scan in E2E for Home, Subject, Module (all answers expanded), Quiz results (mocked), Project, Settings in dark + light: assert zero serious/critical violations; fix issues.
2. Keyboard-only verification (Playwright `keyboard` or manual scripted): skip link → nav → module → exercise toggle → TOC sheet → FAB → quiz launcher (mock) → settings forms/dialogs; visible focus outline; Escape closes dialogs; focus restoration verified.
3. Check reduced motion (`emulateMedia({ reducedMotion: 'reduce' })`), 200% zoom/reflow at 320px, text resize, form labels/errors (`aria-invalid`, `aria-describedby`), quiz radio fieldsets + live announcements.
4. Security checks: production CSP active; external links `rel="noopener noreferrer"`; grep for `dangerouslySetInnerHTML`, `rehype-raw`, `eval(`, `innerHTML`, hardcoded `AIza` keys → none; export excludes key test passes; AI text variant test passes; `npm audit --omit=dev` reviewed (not necessarily zero).
5. Performance: run production preview Lighthouse (mobile preset; use Lighthouse CLI/Chrome if available — if not available, run bundle size + Playwright checks and mark Lighthouse as environment-limited in PROGRESS, instruct user to run). Targets: Performance ≥90, Accessibility ≥95, Best Practices ≥95, PWA installable, LCP ≤2.5s, CLS <0.1. Optimize if below target: ensure Mermaid lazy, content chunks lazy, font preload, no unused JS, images sized. Verify initial shell JS ≤150 KB gzip (measure gzip sizes of entry chunks; note actual).
6. Cross-browser: run Playwright WebKit/Firefox projects if browsers installed; fix engine-specific issues; otherwise document pending.

**Verify:**
- `VERIFY` passes; full Playwright suite green (all projects installed); axe zero serious/critical; bundle/perf report recorded; security greps clean.
- If Lighthouse unavailable locally, explicitly mark that gate "pending manual Lighthouse run" in PROGRESS and report to user.

---

### Step 18 — Documentation, Final QA, and Release Readiness
**Goal:** Complete documentation, final full verification, and a clean deliverable.

**Do:**
1. Update `README.md`: project overview, features, screenshots optional, quickstart (`npm install`, `npm run dev`, `npm run build`, `npm run preview`), scripts table, deployment instructions for static hosts (GitHub Pages/Netlify/Cloudflare Pages/Vercel with HTTPS requirement), BYOK setup (Google AI Studio, restrict key to Generative Language API + HTTP referrer, budget alerts, revoke instructions), privacy summary, disclaimers (unofficial, not affiliated, AI may err), offline notes, content authoring/validation commands.
2. Update `PROGRESS.md` all steps ✅ with final evidence summary; link final verification results.
3. Run the complete final verification (cold):
   - `npm ci` (or `npm install` if no lock — ensure lock exists) → `npm run typecheck` → `npm run lint` → `npm run test -- --run` → `npm run validate:content` → `npm run build` → `npm run test:e2e`.
   - Check `git status` for unintended files; ensure no `dist/`, `test-results/`, `playwright-report/`, keys, or secrets are staged/added (gitignore covers them); `git grep -n "AIza"` → none.
   - Run `dist` preview and confirm offline E2E one last time.
4. Walk through the release checklist in plan §10 and design §13; mark any item that cannot be verified in this environment as pending with explicit reason.
5. Produce a final report to the user: what was built, files/commands, verification evidence, how to run locally, how to deploy, how to test on a phone (HTTPS requirement), how to add a Gemini key, known limitations/pending manual gates (e.g., real-key smoke test, Lighthouse if unavailable, real-device iOS check). Do NOT deploy or push unless the user explicitly asks.

**Verify:**
- Entire final verification chain green (or clearly documented environment-limited items only).
- README + PROGRESS complete; release checklist reviewed.

---

## 5. Quick Reference

**Key paths**
- Docs: `syllabus.md`, `bca_sem_6_study_portal_implementation_plan.md`, `design.md`, `instruction.md`, `PROGRESS.md`, `README.md`.
- Core: `src/data/curriculum.ts`, `src/services/storageService.ts`, `src/services/apiKeyStore.ts`, `src/services/ai/*`, `src/services/searchService.ts`, `src/lib/schema.ts`, `src/lib/contrast.ts`, `src/lib/markdown/*`, `src/content/<slug>/m<N>.md` (25 files), `scripts/validate-content.ts`, `scripts/build-search-index.ts`.
- Storage keys: `bca6:v1:settings`, `bca6:v1:progress`, `bca6:v1:project`, `bca6:geminiKey` (local), `bca6:geminiKey:session` (session; keys must match `public/theme-init.js` settings key).

**Do-not list**
- No `rehype-raw`, no `dangerouslySetInnerHTML`, no `eval`, no key in URL/logs/export/DOM, no backend/analytics/CDN fonts, no injected curriculum facts, no fabricated math, no skipping verification, no unverified PASS claims.

**Commands cheat-sheet**
```bash
npm run dev
npm run typecheck
npm run lint
npm run test -- --run
npm run validate:content            # add --file <path> for single-module checks
npm run build:index                 # regenerate public/search-index.json
npm run build                       # includes prebuild validation from Step 11 end
npm run preview                     # service worker/PWA testing requires preview (not dev)
npm run test:e2e                    # Playwright
```

**Environment limitations to record honestly if encountered:** missing Playwright browsers (install Chromium at minimum), no network access for npm/Gemini, no real API key for manual smoke tests, no Chrome/Lighthouse available. Never convert an unrun check into a PASS.

---

*Follow the steps in order, verify after each one, fix before moving on, and keep `PROGRESS.md` truthful. Begin with Step 0 now.*
