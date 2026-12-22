# BCA Sem-6 Hub

A mobile-first, offline-capable **Progressive Web App (PWA)** study portal for **Brainware University BCA Semester VI (2024 scheme)** — 25 syllabus-grounded module notes, KaTeX math, Mermaid diagrams, collapsible exam practice, a bring-your-own-key (BYOK) Gemini AI quizzer, and a Project-II workspace.

> **Current status:** 📝 **Documentation & blueprint complete — app implementation not started yet.**
> The repository currently contains the syllabus source of truth and the full implementation/design/agent instructions. Follow [`instruction.md`](instruction.md) to build the app step by step.

---

## 📚 What's in this repository

| File | Purpose |
|---|---|
| [`syllabus.md`](syllabus.md) | Official Semester VI syllabus — **source of truth** for codes, credits, COs, modules, topics, and books. Do not edit. |
| [`bca_sem_6_study_portal_implementation_plan.md`](bca_sem_6_study_portal_implementation_plan.md) | Technical blueprint: canonical curriculum manifest, stack, architecture, storage schemas, AI/security design, performance budgets, phased plan, testing, risks, JSON schemas. |
| [`design.md`](design.md) | Visual & interaction specification ("Midnight Scholar" theme): tokens, typography, layout, components, wireframes, page-by-page behavior, microcopy, accessibility, PWA UX, design QA checklist. |
| [`instruction.md`](instruction.md) | Step-by-step execution runbook for the AI coding agent (Steps 0–18) with mandatory verification gates and `PROGRESS.md` tracking. |
| [`README.md`](README.md) | This overview. |

---

## 🎯 Curriculum covered

**5 theory subjects (25 modules)** + **Project-II** — 20 credits total, CIA 40 + ESE 60 per course.

| Code | Course | Type | Credits | Contact hrs | Modules |
|---|---|---|---:|---:|---|
| `BCA60116` | E-Commerce Technologies | Major | 4 | 60L | 5 × 12H |
| `BCA60117` | Cyber Security | Major | 2 | 30L | 7/6/7/5/5H |
| `BCA60118` | IT Enabled Services and Entrepreneurship | Major | 4 | 60L | 5 × 12H |
| `BCA60119` | Cloud Computing | Major | 4 | 60L | 8/20/10/10/12H |
| `BCA60206` | Big Data Analytics | Minor | 4 | 60L | 5 × 12H |
| `BCA68120` | Project-II | Major | 2 | NA | Workspace hub (no listed modules) |

Module titles, hours, CO ↔ module ↔ Bloom mappings, must-cover keywords, mandatory worked examples, and textbook lists are in the implementation plan (§2).

---

## ✨ Planned features

- **25 complete module notes** — every syllabus topic covered, with definitions, comparison tables, exam tips, worked math steps (RSA, Diffie–Hellman, DLP, statistics/Bayes, SLA/HDFS math), Mermaid diagrams, quick revision, and 3–5 collapsible practice questions with model answers.
- **Mobile-first PWA** — installable, full offline reading (text, KaTeX math, diagrams, fonts), dark default + warm-paper light theme + system option, 100/110/125% font scaling, zero horizontal page overflow at 320px+.
- **Study tools** — Home progress ring, subject pages with COs and books, module table of contents, prev/next navigation, mark complete, reading progress, "Continue studying", global search (MiniSearch).
- **BYOK Gemini AI Quizzer** — three modes grounded strictly in the selected module's notes:
  - **MCQ** (5 questions, shuffled options, instant local grading + explanations)
  - **Math / Numerical** (hint, deterministic + rubric-based grading, step review, model solution)
  - **Viva / Long-answer** (graded out of 5 with missing-keyword feedback and model answer)
- **Project-II Hub** — project details, CO-tagged milestone checklist, work log, expense tracker (INR), static viva question bank, AI viva simulator, all persisted locally with export/import.
- **Privacy & safety** — no backend, accounts, analytics, tracking, or third-party runtime scripts. API key stays in your browser and is sent only to Google's Gemini API in a request header; exports never include the key.

---

## 🛠️ Planned tech stack

- **Build:** Vite + React + TypeScript (strict)
- **Styling:** Tailwind CSS v4 (CSS-first tokens) + `@tailwindcss/typography`, self-hosted Fontsource variable fonts (Plus Jakarta Sans, JetBrains Mono)
- **Routing:** `react-router-dom` (HashRouter for zero-config static hosting)
- **Content:** `react-markdown`, `remark-gfm`, `remark-math`, `remark-directive` (custom callouts/exercises), `rehype-katex`, `rehype-slug`, lazy-loaded `mermaid`
- **PWA:** `vite-plugin-pwa` (prompt-based updates, full offline precache)
- **Validation/State:** `zod`, React Context + typed localStorage service
- **Search:** `minisearch`
- **Testing:** Vitest + Testing Library, Playwright (mobile + desktop, offline, mocked Gemini, axe), content validation script

No backend, no database, no environment variables, no secrets.

---

## 🚀 Getting started

### Today (docs only)
1. Read [`syllabus.md`](syllabus.md) for the curriculum.
2. Review the plan, design, and instruction documents.
3. To start the build (human or AI agent), follow [`instruction.md`](instruction.md) from Step 0, verifying after each step.

### Once the app is implemented (planned commands)

```bash
npm install          # install dependencies
npm run dev          # start Vite dev server
npm run typecheck    # TypeScript check
npm run lint         # ESLint
npm run test -- --run        # Vitest unit/component tests
npm run validate:content     # syllabus coverage, structure, TeX, exercises
npm run build:index          # rebuild public/search-index.json
npm run build                # typecheck + content validation + production build → dist/
npm run preview              # serve production build (required for PWA/offline testing)
npm run test:e2e             # Playwright E2E (mobile/desktop, mocked AI, offline)
```

> **PWA note:** service workers require **HTTPS or localhost**. Phone install/offline testing needs a deployed HTTPS site (GitHub Pages, Netlify, Cloudflare Pages, Vercel) or an HTTPS tunnel — plain LAN `http://192.168.x.x` will not register the service worker. Deploy the `dist/` folder (no environment variables needed).

### Adding your Gemini API key (planned)
1. Create a key in Google AI Studio and restrict it to the **Generative Language API** (optionally an HTTP-referrer restriction for your deployed site).
2. Open **Settings → AI Quizzer** in the app, paste the key, choose whether to remember it on this device, and press **Test connection**.
3. The key is stored only in your browser (`localStorage` when remembered, `sessionStorage` otherwise). It is **not encrypted** — avoid shared devices; revoke/rotate anytime from Google AI Studio or remove it in Settings.

---

## 🗂️ Planned project structure (once built)

```text
/
├── syllabus.md
├── bca_sem_6_study_portal_implementation_plan.md
├── design.md
├── instruction.md
├── PROGRESS.md                  # agent-maintained step-by-step verification log
├── scripts/                     # validate-content.ts, build-search-index.ts, synonyms
├── e2e/                         # Playwright mobile/desktop/offline/mocked-AI specs
├── public/                      # theme-init.js, icons/, search-index.json
└── src/
    ├── data/curriculum.ts       # canonical syllabus data
    ├── content/                 # 25 Markdown modules (ecommerce, cyber-security, ites,
    │                            #   cloud-computing, big-data × m1–m5.md)
    ├── components/              # ui, layout, study, quiz, project
    ├── pages/                   # Home, Subject, Module, Quiz, Search, Project-II, Settings
    ├── services/                # storage, progress, search, ai/ (gemini client, prompts)
    ├── context/, hooks/, lib/, types/
    └── test/
```

---

## ⚠️ Disclaimer

This is an **unofficial personal study aid** and is **not affiliated with, endorsed by, or connected to Brainware University**. Notes and AI-generated quizzes can contain mistakes — always verify with the official syllabus, your prescribed textbooks, and your instructor. Textbook names and references belong to their respective authors and publishers and are listed only for study guidance.
