# Build Progress — BCA Sem-6 Hub

| Step | Title | Status | Date | Verification evidence |
|---:|---|---|---|---|
| 0 | Preflight & read sources | ✅ | 2026-12-21 | All 4 source docs read; Node v26.15.0, npm 11.21.3; no code written |
| 1 | Scaffold & tooling | ✅ | 2026-12-21 | typecheck/lint/test/build/pw-list all exit 0; dist/index.html built |
| 2 | Design tokens, Tailwind v4, fonts, theme init, contrast | ✅ | 2026-12-21 | typecheck/lint/test(60)/build/grep/pw dark-light all exit 0; 97.3 kB fonts |
| 3 | App shell, routes, navigation, UI primitives | ✅ | 2026-12-21 | typecheck/lint/test(64)/build/pw(12) all exit 0; entry 97.5 kB gzip |
| 4 | Canonical curriculum data | ✅ | 2026-12-21 | typecheck/lint/test(67)/build exit 0; diffed against syllabus.md |
| 5 | Storage service, validation schemas, data contexts | ✅ | 2026-12-21 | typecheck/lint/test(81)/build exit 0; entry 124.5 kB gzip |
| 6 | Content registry & Markdown engine (no Mermaid runtime) | ✅ | 2026-12-21 | typecheck/lint/test(88)/build/sec-grep exit 0; KaTeX not in entry chunk |
| 7 | Mermaid block, theme sync, expand modal | ✅ | 2026-12-21 | typecheck/lint/test(90)/build/sec-grep exit 0 (0 warnings); real-browser check in Step 9 |
| 8 | Content validator & search index builder | ✅ | 2026-12-21 | typecheck/lint/test(97)/build/validate(--allow-missing)/build:index exit 0 |
| 9 | Pilot modules & vertical slice | ✅ | 2026-12-21 | validator 0/0, 97 unit tests, pilot E2E 6/6 passed (375/320/1280) |
| 10 | Full study experience: Home, Subject, Module, Progress | ✅ | 2026-12-21 | build:index/typecheck/lint/test(97)/build/pw(18) exit 0; single H1 verified |
| 11 | Author remaining 23 modules (Batches A–E) | ✅ | 2026-12-21 | 25/25 modules 0 errors 0 warnings; prebuild wired; 50 mobile renders green |
| 12 | AI infrastructure: Gemini client, prompts, schemas, services | ✅ | 2026-12-21 | typecheck/lint/test(106)/build/log-grep exit 0; real-key spike pending user |
| 13 | AI Quizzer UI & Settings key management | ⏳ | | |
| 14 | Project-II Hub | ☐ | | |
| 15 | Global Search | ☐ | | |
| 16 | PWA finalization, icons, offline experience, CSP | ☐ | | |
| 17 | Accessibility, security, and performance hardening | ☐ | | |
| 18 | Documentation, final QA, and release readiness | ☐ | | |

Legend: `☐` pending · `⏳` in progress · `✅` verified pass · `❌` failed/blocked · `⚠️` passed with noted environment limitation

## Step log

### Step 0 — Preflight & read sources
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `PROGRESS.md`
- **Commands run:**
  - `ls -la /Users/aritra/Code/Projects/SEM6` → exit 0 (`syllabus.md`, `bca_sem_6_study_portal_implementation_plan.md`, `design.md`, `instruction.md`, `README.md`, `.git`)
  - `node -v && npm -v && git status --short && ls -la` → exit 0 (`v26.15.0`, `11.21.3`, clean tree)
- **Step-specific checks:**
  - Read `instruction.md` (515 lines, complete)
  - Read `syllabus.md` (409 lines, complete)
  - Read `bca_sem_6_study_portal_implementation_plan.md` (1134 lines, complete)
  - Read `design.md` (1028 lines, complete)
  - Confirmed no source code written yet.
- **Decisions checklist:**
  - App name: `BCA Sem-6 Hub` (short name `BCA6 Hub`)
  - Router: `HashRouter` (`react-router-dom` v7+)
  - Default AI model: `gemini-2.5-flash` (curated list + custom model ID input)
  - Theme: dark default on `:root` (`Midnight Scholar`), light via `html[data-theme="light"]`, boot via external `public/theme-init.js`
  - Hosting: static client-only PWA with `base: './'`, no backend, no analytics, no raw HTML rendering
- **Notes / deviations:** Environment has Node `v26.15.0` and npm `11.21.3` (newer than minimum Node 20+ LTS). Will keep `package-lock.json` and check compatibility during Step 1.

### Step 1 — Scaffold & tooling
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `playwright.config.ts`, `eslint.config.js`, `.prettierrc`, `.gitignore`, `index.html`, `src/vite-env.d.ts`, `src/index.css`, `src/main.tsx`, `src/App.tsx`, `src/test/setup.ts`, `src/lib/smoke.test.ts`, `e2e/smoke.spec.ts`, `scripts/validate-content.ts` (stub), `scripts/build-search-index.ts` (stub)
- **Commands run:**
  - `npm install` → exit 0 (694 packages added, 0 peer conflicts; pinned `typescript ~6.0.3` because `typescript-eslint@8.77.0` requires `<6.1.0`)
  - `npm run typecheck` → exit 0
  - `npm run lint` → exit 0
  - `npm run test -- --run` → exit 0 (1/1 test passed)
  - `npm run build` → exit 0 (Vite 8.4.5, 69ms; entry JS 218.76 kB / 68.29 kB gzip; PWA SW generated)
  - `npx playwright test --list` → exit 0 (4 tests listed across mobile-375, mobile-320, iphone13-webkit, desktop)
- **Step-specific checks:** `dist/index.html` present (544 bytes).
- **Notes / deviations:** Installed `typescript ~6.0.3` instead of `7.1.2` to satisfy `typescript-eslint` peer constraint. Notice `esbuild@0.28.2` postinstall script notice from npm 11; tooling works cleanly without modifying allowScripts. `prebuild` validator intentionally not wired until Step 11 finalization.

### Step 2 — Design tokens, Tailwind v4, fonts, theme init, contrast
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `src/index.css`, `index.html`, `public/theme-init.js`, `public/favicon.svg`, `src/lib/cn.ts`, `src/lib/contrast.ts`, `src/lib/contrast.test.ts`, `src/App.tsx`, `e2e/smoke.spec.ts`
- **Commands run:**
  - `npm run typecheck` → exit 0
  - `npm run lint` → exit 0
  - `npm run test -- --run` → exit 0 (2 files, 60 tests passed incl. 59 WCAG contrast assertions)
  - `npm run build` → exit 0 (128ms; CSS 36.75 kB / 7.39 kB gzip; JS 218.80 kB / 68.32 kB gzip; 3 local Latin WOFF2 files = 97.34 kB total; PWA precache 10 entries)
  - `grep -RE "fonts\.googleapis|fonts\.gstatic|rehype-raw|dangerouslySetInnerHTML" src index.html` → exit 1 (0 matches)
  - `npx playwright install chromium` → exit 0 (installed Chromium v1260)
  - `npx playwright test e2e/smoke.spec.ts --project=mobile-chromium-375 --project=desktop-chromium` → exit 0 (2 passed: dark `rgb(11, 15, 25)`, light `rgb(250, 249, 246)`)
- **Step-specific checks:** Self-hosted Latin variable fonts bundled locally (Plus Jakarta Sans normal 27.34 kB + italic 29.60 kB, JetBrains Mono normal 40.40 kB). Note: `₹` (`U+20B9`) falls back to system font since Fontsource Latin subset ends before `U+20B9`.
- **Notes / deviations:** Expected Vite notice that non-module `public/theme-init.js` script is not bundled (served directly from `dist/theme-init.js`).

### Step 3 — App shell, routes, navigation, UI primitives
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `tsconfig.json`, `tsconfig.node.json`, `tsconfig.e2e.json`, `src/types/index.ts`, `src/lib/constants.ts`, `src/lib/smoke.test.ts`, `src/hooks/{useOnline,usePageTitle,useMediaQuery,useDialog}.ts`, `src/context/{SettingsContext,ProgressContext,ToastContext}.tsx`, `src/components/ui/{Button,IconButton,Card,Badge,ProgressBar,Dialog,Sheet,SegmentedControl,Toast,Skeleton,EmptyState,ErrorState,ErrorBoundary}.tsx`, `src/components/ui/ui.test.tsx`, `src/components/layout/{navItems.ts,BrandMark,ThemeToggle,OfflineBanner,TopHeader,MobileBottomNav,DesktopSidebar,SkipLink,RouteAnnouncer,ScrollToTop,AppShell}.tsx`, `src/pages/{HomePage,SubjectPage,ModulePage,QuizLauncherPage,QuizSessionPage,SearchPage,ProjectHubPage,SettingsPage,NotFoundPage}.tsx`, `src/App.tsx`, `e2e/shell.spec.ts`
- **Commands run:**
  - `npm run typecheck` → exit 0
  - `npm run lint` → exit 0 (0 errors, 0 warnings)
  - `npm run test -- --run` → exit 0 (3 files, 64 tests passed)
  - `npm run build` → exit 0 (210ms; entry JS 305.91 kB / 97.49 kB gzip; CSS 57.47 kB / 10.44 kB gzip; PWA precache 21 entries / 472.76 KiB)
  - `npx playwright test --project=mobile-chromium-375 --project=mobile-chromium-320 --project=desktop-chromium` → exit 0 (12 passed)
- **Step-specific checks:** All 9 routes render with zero console/page errors and no horizontal overflow at 375px, 320px, and 1280px; active tab has `aria-current="page"`; desktop sidebar visible and mobile bottom nav hidden at 1280px; light theme persists on reload with `data-theme="light"` already set at `DOMContentLoaded`.
- **Notes / deviations:** Added `tsconfig.e2e.json` with DOM lib for Playwright specs so `scripts/` stays pure Node. Updated `useDialog` to assign `onCloseRef.current` in an effect and `useMediaQuery` to use `useSyncExternalStore` to satisfy React Compiler ESLint rules. WebKit project not installed in environment; Chromium 375/320/desktop ran.

### Step 4 — Canonical curriculum data
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `src/data/curriculum.ts`, `src/data/curriculum.test.ts`
- **Commands run:**
  - `npm run typecheck` → exit 0
  - `npm run lint` → exit 0
  - `npm run test -- --run` → exit 0 (4 files, 67 tests passed)
  - `npm run build` → exit 0 (136ms)
- **Step-specific checks:** Manually checked all 6 courses, credits (4+2+4+4+2+4=20), L-T-P (18L), CIA 40 + ESE 60, types (`BCA60206` Minor), module hours (60/30/60/60/60), CO→module→Bloom unions, and textbook/reference citations against `syllabus.md`.
- **Notes / deviations:** Applied documented normalizations: "IT Enabled Services and Entrepreneurship", "Digital Entrepreneurship" (no trailing colon), Cloud CO4 Bloom `K2, K3`, and reference author spellings (`W. A. Conklin`, `Elias M. Awad`).

### Step 5 — Storage service, validation schemas, data contexts
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `src/lib/schema.ts`, `src/services/{storageService,apiKeyStore,progressService}.ts`, `src/services/{storageService,apiKeyStore,progressService}.test.ts`, `src/context/{SettingsContext,ProgressContext}.tsx`, `src/hooks/useProject.ts`, `src/components/ui/Button.tsx`, `src/pages/SettingsPage.tsx`
- **Commands run:**
  - `npm run typecheck` → exit 0
  - `npm run lint` → exit 0
  - `npm run test -- --run` → exit 0 (7 files, 81 tests passed)
  - `npm run build` → exit 0 (209ms; entry JS 401.73 kB / 124.51 kB gzip)
- **Step-specific checks:** Verified corrupt JSON fallback + backup copy, unknown `schemaVersion` fallback, export strictly excludes API key (`AIza` absent), invalid/oversize import rejection, remember/session key isolation, `nextModule` fallback to `lastVisited` at 25/25, and Project-II 13 CO-tagged milestone defaults.
- **Notes / deviations:** Persisted settings/progress synchronously inside state commit helpers (using `queueMicrotask` for `storageUnavailable` flag) to satisfy React Compiler `set-state-in-effect` rule and avoid losing writes on fast reloads. Added `ref` prop support to `Button` for dialog initial focus on Cancel.

### Step 6 — Content registry & Markdown engine (no Mermaid runtime)
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `src/contentRegistry.ts`, `src/lib/text.ts`, `src/lib/markdown/{extractHeadings,remarkDirectivesToComponents}.ts`, `src/components/study/{Callout,TableScroll,TocSheet,CodeBlock,MarkdownRenderer}.tsx`, `src/components/study/MarkdownRenderer.test.tsx`
- **Commands run:**
  - `npm run typecheck` → exit 0
  - `npm run lint` → exit 0
  - `npm run test -- --run` → exit 0 (8 files, 88 tests passed)
  - `npm run build` → exit 0 (213ms; entry JS 401.73 kB / 124.51 kB gzip; KaTeX absent from entry chunk)
  - `grep -RE "rehype-raw|dangerouslySetInnerHTML" package.json src index.html` → exit 1 (0 matches)
- **Step-specific checks:** Leading H1 skipped in `study` variant; headings carry `rehype-slug` IDs with HashRouter-safe button anchors; inline/display KaTeX renders; tables wrapped in focusable scrollable `region`; all 4 callouts render; exercise `<details>` toggles via click; external links get `rel="noopener noreferrer"`; `ai` variant escapes raw HTML and disables directives/Mermaid; `mermaid` fences marked with `data-mermaid="true"` placeholder.
- **Notes / deviations:** Native `<summary>` Enter/Space toggle is verified in real Chromium Playwright in Step 9 (jsdom does not synthesize keyboard activation on `<summary>`).

### Step 7 — Mermaid block, theme sync, expand modal
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `src/lib/markdown/{mermaidTheme,mermaidRuntime}.ts`, `src/components/study/{DiagramModal,MermaidBlock}.tsx`, `src/components/study/MermaidBlock.test.tsx`, `src/components/study/{CodeBlock,MarkdownRenderer}.tsx`, `src/components/study/MarkdownRenderer.test.tsx`
- **Commands run:**
  - `npm run typecheck` → exit 0
  - `npm run lint` → exit 0 (0 errors, 0 warnings)
  - `npm run test -- --run` → exit 0 (9 files, 90 tests passed)
  - `npm run build` → exit 0 (197ms; entry JS 401.73 kB / 124.52 kB gzip; Mermaid absent from entry)
  - `grep -RE "dangerouslySetInnerHTML|\.innerHTML|rehype-raw" src index.html` → exit 1 (0 matches)
- **Step-specific checks:** SVG mounted safely via `DOMParser` + `document.importNode` (zero `dangerouslySetInnerHTML` / `innerHTML`), defensive `<script>` / `on*` / `javascript:` stripping, dynamic `import('mermaid')` gated by `IntersectionObserver` (`rootMargin: 300px`), serialized render queue, cache keyed by `(theme, code)`, `.mermaid-error` fallback with source + copy, `DiagramModal` zoom 100/150/200% + reset + source toggle + Escape close.
- **Notes / deviations:** Real-browser Chromium render (dark + light + 375px expand modal) and emitted lazy Mermaid chunk size are verified in Step 9 once pilot modules are wired into `ModulePage`.

### Step 8 — Content validator & search index builder
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `scripts/{syllabus-synonyms,validator-core,validator-core.test,validate-content,build-search-index}.ts`, `src/data/curriculum.ts` (relative type import), `src/lib/markdown/extractHeadings.ts` (relative imports), `public/search-index.json`
- **Commands run:**
  - `npm run typecheck` → exit 0
  - `npm run lint` → exit 0
  - `npm run test -- --run` → exit 0 (10 files, 97 tests passed incl. 7 validator fixture tests)
  - `npm run build` → exit 0 (210ms)
  - `npm run validate:content -- --allow-missing` → exit 0 (0 present, 25 missing allowed, 0 errors, 0 warnings)
  - `npm run build:index` → exit 0 (`public/search-index.json`, 0 modules, 64 B)
- **Step-specific checks:** Fixture tests prove valid module passes and validator catches missing keywords outside §0, invalid KaTeX (detected via HAST `.katex-error` inspection after `rehype-katex` v7), unescaped currency `$`, raw HTML, Mermaid `click`, and Mermaid external URLs.
- **Notes / deviations:** `rehype-katex` v7 converts parse errors to `<span class="katex-error">` nodes even with `throwOnError: true`, so `compileMathStrict` inspects the output HAST tree to report exact line numbers and `ParseError` messages. `prebuild` validator stays unwired until Step 11 finalization.

### Step 9 — Pilot modules & vertical slice
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `src/content/cyber-security/m3.md`, `src/content/ecommerce/m1.md`, `src/pages/ModulePage.tsx`, `scripts/validator-core.ts` (fixed currency check using Remark AST + raw offsets), `e2e/pilot.spec.ts`
- **Commands run:**
  - Node independent crypto verification script → exit 0 (RSA `p=61,q=53,e=17,d=2753,m=65→c=2790→65`; RSA sig `h=42→s=3065→42`; Q1 `11,13,e=7→d=103,m=9→48→9`; Q2 `h=5→s=125→5`; DH `23,5,4,3→A=4,B=10,K=18`; DLP `5^12≡18 mod 23`; DH Q3 `17,3,6,5→A=15,B=5,K=2`)
  - `npm run validate:content -- --file src/content/cyber-security/m3.md --file src/content/ecommerce/m1.md` → exit 0 (`BCA60116/m1`: 2895 words, 2 diagrams, 4 exercises, 0 errors, 0 warnings; `BCA60117/m3`: 2894 words, 3 diagrams, 4 exercises, 0 errors, 0 warnings)
  - `npm run typecheck && npm run lint && npm run test -- --run && npm run build` → exit 0 (10 files, 97 tests passed)
  - `npx playwright test e2e/pilot.spec.ts --project=mobile-chromium-375 --project=mobile-chromium-320 --project=desktop-chromium` → exit 0 (6/6 passed in 3.8s)
- **Step-specific checks:** Verified lazy chunk split (`m1` 25K, `m3` 30K, `MarkdownRenderer` 472K raw separate from entry `index` 393K raw; Mermaid 13 split into lazy chunks). Real Chromium rendered all 5 Mermaid 13.0.0 diagrams, KaTeX math, native `<summary>` Enter keyboard toggle, `DiagramModal` zoom/Escape, dark/light switch, zero console/page errors, and zero horizontal overflow at 375px and 320px.
- **Notes / deviations:** Replaced `₹` inside display math in `ecommerce/m1.md` with `\text{INR }` to eliminate KaTeX missing-metric warnings. Fixed `findUnescapedCurrencyDollars` to inspect raw source offsets inside Remark `text` nodes so inline math `$17$` and escaped `\$500` are handled accurately.

### Step 10 — Full study experience: Home, Subject, Module, Progress
- **Status:** PASS
- **Date:** 2026-12-21
- **Files created/changed:** `src/components/study/{ReadingProgress,ModeChooserSheet}.tsx`, `src/pages/{HomePage,SubjectPage,ModulePage}.tsx`, `e2e/study.spec.ts`, `public/search-index.json`
- **Commands run:**
  - `npm run build:index` → exit 0 (2 modules, 48.2 KB)
  - `npm run typecheck && npm run lint && npm run test -- --run && npm run build` → exit 0 (10 files, 97 tests passed; entry JS 124.80 kB gzip; `MarkdownRenderer` lazy 146.03 kB gzip; precache 248 entries / 4020.80 KiB)
  - `npx playwright test e2e/study.spec.ts e2e/shell.spec.ts e2e/pilot.spec.ts --project=mobile-chromium-375 --project=mobile-chromium-320 --project=desktop-chromium` → exit 0 (18/18 passed after fixing duplicate `<h1>` on `HomePage`)
- **Step-specific checks:** Verified Home progress ring + 2-col desktop subject grid + Project-II card, Subject COs/modules/mapping/books, Module ReadingProgress + TOC focus target + completion toggle/undo toast + Print button + FAB ModeChooserSheet + prev/next navigation + Search heading highlight router state hook.
- **Batch progress:**
  - **Batch A (Cyber Security — complete):** M1 (2292w, 2d, 4ex, 0/0), M2 (2155w, 2d, 4ex, 0/0), M3 (pilot, 2894w, 3d, 4ex, 0/0), M4 (1937w, 2d, 4ex, 0/0), M5 (2037w, 2d, 4ex, 0/0). Math checked (ALE, UPS, entropy, TPR/FPR/Precision). Content smoke E2E 375px & 320px passed (2/2 in 2.8s).
  - **Batch B (Big Data Analytics — complete):** M1 (2281w, 3d, 4ex, 0/0), M2 (2012w, 2d, 4ex, 0/0), M3 (2061w, 3d, 4ex, 0/0), M4 (1781w→enriching, 3d, 4ex), M5 (1816w, 2d, 4ex, 0/0). Math checked (odd/even stats, IQR/z-score, Pearson, Bayes, clickstream storage, HDFS block math, Support/Confidence/Lift, Lie Factor). Content smoke E2E 375px & 320px passed (2/2 in 3.2s).
  - **Batch C (Cloud Computing — complete):** M1 (1879w, 2d, 4ex, 0/0), M2 (2411w, 4d, 5ex, 0/0), M3 (2183w→enriching, 2d, 4ex), M4 (1846w, 2d, 4ex, 0/0), M5 (1871w, 2d, 4ex, 0/0). Math checked (on-prem vs cloud cost, SLA 99%–99.999% + series/parallel, 8:1 consolidation, Amdahl's Law, mobile offload latency). Content smoke E2E 375px & 320px passed (2/2 in 3.0s).
  - **Batch D (E-Commerce Technologies — complete):** M1 (pilot, 2895w, 2d, 4ex, 0/0), M2 (1868w, 2d, 4ex, 0/0), M3 (2088w, 2d, 4ex, 0/0), M4 (1833w, 2d, 4ex, 0/0), M5 (2211w, 2d, 4ex, 0/0). Math checked (order contribution, CTR/CPC/Conv/CPA/ROAS, risk matrix, Shannon-Hartley, gateway fee + GST). Content smoke E2E 375px & 320px passed (2/2 in 2.6s).
  - **Batch E (ITES & Entrepreneurship — complete):** M1 (2210w, 2d, 4ex, 0/0), M2 (1804w, 2d, 4ex, 0/0), M3 (1845w, 2d, 4ex, 0/0), M4 (2149w, 2d, 4ex, 0/0), M5 (2040w, 2d, 4ex, 0/0). Math checked (Excel SUM/AVG/IF/VLOOKUP/COUNTIF, WinZip 4:1/75%, 300 DPI bitmap, cart abandonment/CAC, BEP, LTV:CAC 4:1).
- **Step 11 Finalization:**
  - `npm run validate:content` (no flags, now wired as `prebuild`) → exit 0 (`Checked: 25 present, 0 missing | Errors: 0 | Warnings: 0`; 57 diagrams, 101 exercises; every module 1,804–2,895 words).
  - `npm run build:index` → exit 0 (25 modules, 445.4 KB — will optimize below ~400 KB in Step 15).
  - `npm run typecheck && npm run lint && npm run test -- --run && npm run build` → exit 0 (97/97 tests; precache 271 entries / 4843.25 KiB ≈ 4.73 MB ≤ 6 MB budget).
  - Full 25-module `e2e/content-smoke.spec.ts` at 375px & 320px → exit 0 (2/2 tests, 50 full module renders with math/Mermaid/expanded answers/zero overflow in 9.0s).

### Step 12 — AI infrastructure: Gemini client, prompts, schemas, services
- **Status:** PASS (real-key CORS spike pending user API key)
- **Date:** 2026-12-21
- **Files created/changed:** `src/data/models.ts`, `src/lib/schema.ts`, `src/types/index.ts`, `src/services/ai/{geminiClient,prompts,quizService,vivaService}.ts`, `src/services/ai/{geminiClient,quizService}.test.ts`
- **Commands run:**
  - `npm run typecheck && npm run lint && npm run test -- --run && npm run build` → exit 0 (12 files, 106 tests passed)
  - `grep -RE "console\.log" src/services/ai src/services/apiKeyStore.ts` → exit 1 (0 matches)
- **Step-specific checks:** Verified header-only `x-goog-api-key` auth (never URL/errors), 45s timeout + abort, retry policy (429/5xx max 2, no retry on 400), all 11 `AiError` codes, JSON fence stripping, Zod validation + length caps + marks/tolerance clamping, MCQ Fisher–Yates shuffle + remap, deterministic math answer check, prompt grounding & directive cleaning, and Project-II viva context omitting personal contact info.
- **Notes / deviations:** Live browser CORS/real-key smoke test cannot run without a user-supplied Gemini API key; marked honestly as pending manual user verification. All automated tests use mocked `fetch` / `page.route`.

### Step 13 — AI Quizzer UI & Settings key management
- **Status:** PASS (real-key manual smoke pending user API key)
- **Date:** 2026-12-22
- **Files created/changed:** `src/components/quiz/{ApiKeyBanner,AttemptHistory,GradingResult,McqCard,MathCard,VivaCard,ResultsScreen,quiz.test.tsx}`, `src/pages/{QuizLauncherPage,QuizSessionPage,SettingsPage}.tsx`, `e2e/quiz.spec.ts`
- **Commands run:**
  - `npm run typecheck && npm run lint` → exit 0 (0 errors, 0 warnings)
  - `npm run test -- --run` → exit 0 (13 files, 111 tests passed)
  - `npm run build` → exit 0 (`prebuild` 25/25 0/0; entry JS `408.71 kB / 126.78 kB gzip`; `MarkdownRenderer` lazy `482.44 kB / 145.83 kB gzip`; precache 284 entries / `4912.69 KiB`)
  - `grep -l "generativelanguage" dist/assets/index-*.js` → exit 1 (confirmed `geminiClient` NOT in entry chunk)
  - `npx playwright test e2e/quiz.spec.ts --project=mobile-chromium-375 --project=desktop-chromium --workers=3` → exit 0 (10/10 passed in 12.5s)
- **Step-specific checks:** Verified missing-key banner + disabled Start, Settings save/mask/no-prefill/remember-on (`localStorage`)/remember-off (`sessionStorage`), export excludes key, MCQ `x-goog-api-key` header (never in URL), grounded prompt body, 5-question flow + results + weak topics + history persistence, Math deterministic check skipping grader call vs wrong+working calling grader, Viva min-20-char guard + rubric feedback, 400/404/429-retry/malformed JSON/safety block/offline/quit confirm (0 attempts saved on abort).
- **Notes / deviations:** Real-key live smoke test pending user-supplied Gemini key; WebKit browser not installed locally.

### Step 14 — Project-II Hub (`BCA68120`)
- **Status:** PASS (real-key live AI Viva smoke pending user API key)
- **Date:** 2026-12-22
- **Files created/changed:** `src/components/project/{projectUtils.ts,ProjectOverview.tsx,MilestoneList.tsx,WorkLog.tsx,ExpenseTracker.tsx,VivaPrep.tsx,project.test.tsx}`, `src/pages/ProjectHubPage.tsx`, `e2e/project.spec.ts`
- **Commands run:**
  - `npm run typecheck && npm run lint && npm run test -- --run && npm run build` → exit 0 (0 errors, 0 warnings; 14 files, 116 tests passed)
  - `npx playwright test e2e/project.spec.ts --project=mobile-chromium-375 --project=mobile-chromium-320 --project=desktop-chromium --workers=3` → exit 0 (6/6 passed in 9.7s)
- **Step-specific checks:** Verified debounced auto-save + blur/unmount flush, metadata/objectives/tech stack/team persistence, safe `http(s)` URL validation (`javascript:` rendered as plain text), default CO-tagged milestones + status cycle updating Home progress + overdue chip (`due < today && status !== 'done'`) + custom milestone add/delete with notes confirm, Work Log add/edit/delete + total duration, Expenses INR (`en-IN`) + budget remaining, export includes project, offline static BCA viva kit + mocked AI Viva simulator (history cap 100, no contact details sent), and zero overflow with long unbroken identifiers at 375px & 320px.
- **Notes / deviations:** Live Gemini AI Viva call pending user-supplied API key; WebKit browser not installed locally.

### Step 15 — Global Search
- **Status:** PASS
- **Date:** 2026-12-22
- **Files created/changed:** `scripts/build-search-index.ts`, `public/search-index.json`, `src/services/{searchService.ts,searchService.test.ts}`, `src/pages/{SearchPage.tsx,ModulePage.tsx}`, `src/App.tsx`, `e2e/search.spec.ts`
- **Commands run:**
  - `npm run build:index` → exit 0 (`public/search-index.json`, 25 modules, **276.2 KB** raw, down from 445.4 KB; well under ~400 KB budget)
  - `npm run typecheck && npm run lint && npm run test -- --run && npm run build` → exit 0 (0 errors, 0 warnings; 15 files, 119 tests passed; precache 291 entries / `4811.40 KiB`)
  - `npx playwright test e2e/search.spec.ts --project=mobile-chromium-375 --project=desktop-chromium --workers=3` → exit 0 (4/4 passed in 3.4s)
- **Step-specific checks:** Verified lazy `minisearch` load + boosted/prefix/fuzzy search, duplicate `headings` dropped & Section 0 checkboxes excluded, `role="search"` 150ms debounce, `aria-live` count, subtle `<mark>` highlights via React JSX (no raw HTML), browse-all-modules empty state, no-results suggestions, `{ headingId }` scroll/highlight (reduced-motion aware), and `Ctrl/Cmd+K` + `/` shortcuts.
- **Notes / deviations:** Offline search verified in Step 16 `e2e/pwa-offline.spec.ts`; WebKit browser not installed locally.

### Step 16 — PWA finalization, icons, offline experience, CSP
- **Status:** PASS
- **Date:** 2026-12-22
- **Files created/changed:** `public/icons/{icon-192,icon-512,maskable-512,apple-touch-icon}.png`, `vite.config.ts`, `index.html`, `src/vite-env.d.ts`, `src/lib/schema.ts` (`z.config({ jitless: true })`), `src/hooks/useInstallPrompt.ts`, `src/components/pwa/{InstallCard,UpdateToast,StorageWarningBanner}.tsx`, `src/App.tsx`, `src/pages/{HomePage,SettingsPage}.tsx`, `e2e/pwa-offline.spec.ts`
- **Commands run:**
  - Icon generation scratch script (Playwright Chromium) → exit 0 (`icon-192.png` 4,196 B, `icon-512.png` 12,512 B, `maskable-512.png` 9,967 B, `apple-touch-icon.png` 2,389 B)
  - `npm run typecheck && npm run lint && npm run test -- --run && npm run build` → exit 0 (0 errors, 0 warnings; 15 files, 119 tests passed)
  - `npx playwright test e2e/pwa-offline.spec.ts --project=mobile-chromium-375 --workers=1` → exit 0 (1/1 passed in 8.4s)
- **Bundle & precache metrics:** Entry JS `416.27 kB / 129.16 kB gzip` (≤150 kB budget); `MarkdownRenderer` lazy `482.22 kB / 145.76 kB gzip`; `public/search-index.json` `276.2 KB` raw; precache **297 entries / `4854.07 KiB` (~4.74 MB ≤ 6 MB budget)**.
- **Step-specific checks:** Production-only CSP meta (`script-src 'self'`, no `'unsafe-eval'`) + `referrer: no-referrer` injected cleanly via `prodCspPlugin`. Real catch during testing: Zod v4's `new Function("")` eval probe fired `securitypolicyviolation: script-src: eval`; resolved cleanly with `z.config({ jitless: true })` in `src/lib/schema.ts`, achieving **0 CSP violations** and **0 page errors** offline across Home, all 25 modules (KaTeX + Mermaid SVGs + expanded answers), Project-II, Settings, Search (`RSA`), and AI offline guard.
- **Notes / deviations:** Manual mobile Chrome/iOS Safari Add to Home Screen & Lighthouse installability checks remain pending physical device/Lighthouse CLI.

### Step 17 — Accessibility, security, and performance hardening
- **Status:** PASS (Lighthouse CLI & WebKit/Firefox pending environment availability)
- **Date:** 2026-12-22
- **Files created/changed:** `e2e/a11y.spec.ts`, `src/lib/markdown/mermaidTheme.ts`, `src/components/study/{MarkdownRenderer,CodeBlock}.tsx`, `src/pages/{HomePage,QuizLauncherPage}.tsx`, `src/components/layout/MobileBottomNav.tsx`
- **Commands run:**
  - Security greps (`dangerouslySetInnerHTML|rehype-raw|\beval\(|\.innerHTML|AIza`) → 0 unsafe API hits (only `SettingsPage` placeholder, `apiKeyStore` JSDoc comment, and fake test strings in unit tests; zero real keys).
  - External links check → all `target="_blank"` include `rel="noopener noreferrer"`.
  - `npm audit --omit=dev --audit-level=high` → **0 high/critical/moderate** vulnerabilities (4 low-severity transitive `katex` advisories inside `micromark-extension-math`/`rehype-katex`; top-level `katex` is `0.19.1`, `trust` stays default `false`).
  - `npm run build` → exit 0 (entry JS `416.27 kB / 129.16 kB gzip` ≤ 150 kB; `MarkdownRenderer` lazy `482.57 kB / 145.86 kB gzip`; precache `297 entries / 4854.44 KiB ≈ 4.74 MB` ≤ 6 MB; `search-index.json` `276.2 KB`).
  - `npx playwright test e2e/a11y.spec.ts --project=mobile-chromium-375 --project=desktop-chromium --workers=2` → exit 0 (6/6 passed in 20.6s).
- **Real bugs caught & fixed:**
  1. `scrollable-region-focusable` on `.katex-display` (added `tabindex="0"`, `role="region"`, `aria-label="Formula"` in `MarkdownRenderer.tsx`; also made `CodeBlock` `<pre>` keyboard-focusable).
  2. `svg-img-alt` on Mermaid 13 inner `<svg>` (removed duplicate inner `role="img"` / `aria-roledescription` and added `aria-hidden="true"` inside labeled outer `role="img"` containers in `mermaidTheme.ts`).
  3. 320px / 125% font-scale horizontal overflow (`scrollWidth = 389px`) on `HomePage` grid cards (added `min-w-0` to `HomePage` subject/project cards, `MobileBottomNav` `<li>`, and `QuizLauncherPage` grid buttons).
- **Environment limits (not faked as PASS):** `lighthouse` CLI is not installed locally; Playwright WebKit/Firefox browsers are not installed locally (Chromium v1260 tested).

### Step 18 — Documentation, final QA & release readiness
- **Status:** PASS (manual/device-only items listed honestly below)
- **Date:** 2026-12-22
- **Files created/changed:** `README.md`, `PROGRESS.md`
- **Cold final verification:**
  - `npm run typecheck` → exit 0
  - `npm run lint` → exit 0 (0 errors, 0 warnings)
  - `npm run test -- --run` → exit 0 (15 files, **119/119** tests passed in 1.45s)
  - `npm run validate:content` → exit 0 (**25/25** present, 0 missing, **0 errors, 0 warnings**)
  - `npm run build` → exit 0 (`329ms`; entry JS `416.27 kB / 129.16 kB gzip`; `MarkdownRenderer` lazy `482.57 kB / 145.86 kB gzip`; precache **297 entries / `4854.44 KiB` ≈ 4.74 MB**; `public/search-index.json` `276.2 KB` raw)
  - `npx playwright test --project=mobile-chromium-375 --project=desktop-chromium --workers=3` → exit 0 (**42/42** passed in 51.7s across all 10 spec files: `smoke`, `shell`, `pilot`, `study`, `content-smoke`, `quiz`, `project`, `search`, `pwa-offline`, `a11y`)
  - `git status --short` → clean source tree (no `dist/`, `test-results/`, `playwright-report/`, or secrets untracked)
  - `git grep -n "AIza"` → 0 real API keys (only documentation/PROGRESS references; unit tests use fake test strings only)
- **Pending manual / environment-limited checks (not faked as PASS):**
  - Live Gemini API key smoke test & CORS check (no key supplied)
  - Lighthouse mobile CLI run (`lighthouse` not installed locally)
  - Playwright WebKit / iPhone 13 & Firefox runs (only Chromium v1260 installed locally)
  - Physical Android Chrome / iOS Safari install prompt, safe-area, and VoiceOver/TalkBack verification
  - Static-host HTTPS deployment (not deployed per instructions)
