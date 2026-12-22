# Study Hub

A mobile-first, offline-capable **Progressive Web App (PWA)** study portal for **Brainware University BCA Semester VI (2024 scheme)** — featuring **25 complete, validated syllabus module notes**, KaTeX math, lazy Mermaid diagrams, collapsible practice exercises, a bring-your-own-key (BYOK) Gemini AI quizzer, global offline search, and a local **Project-II (`BCA68120`)** workspace.

> **Status:** Complete through Step 18 (verified across TypeScript, ESLint, Vitest, content validation, production build, and Playwright Chromium suites). See [`PROGRESS.md`](PROGRESS.md) for exact command evidence and pending manual/device gates.

---

## Features

- **25 syllabus-grounded modules (5 theory subjects)** — 1,804–2,895 words each, 57 themed Mermaid diagrams, 101 collapsible practice exercises with answers, independently verified numeric worked examples (RSA, RSA signatures, Diffie–Hellman, DLP, descriptive stats/IQR/z-score/Pearson/Bayes, HDFS block math, Support/Confidence/Lift, SLA series/parallel, Amdahl's Law, gateway fees + GST, Excel formulas, BEP, LTV:CAC).
- **Mobile-first offline PWA** — full offline precache (`~4.74 MB`), self-hosted Latin variable fonts (Plus Jakarta Sans, JetBrains Mono), Midnight Scholar dark theme (default), warm-paper light theme, live System theme option, 100%/110%/125% text scaling, install prompt + iOS Add-to-Home-Screen guide, prompt-based SW update toast, and zero horizontal overflow at 320px/125% scale.
- **Study tools** — Home progress ring, subject pages (COs, bloom levels, books), module TOC sheet, reading progress bar, mark complete with undo toast, prev/next links, print-friendly module view, and **MiniSearch** global offline search (`Ctrl/Cmd+K` or `/`) with heading-anchor jump and highlight.
- **BYOK Gemini AI Quizzer** — grounded strictly in the selected module's notes, supporting:
  - **MCQ** (5, 10, 15, or 20 questions — default 10 — across one or more modules, per-question timer of 60s/90s/120s, client-side Fisher–Yates shuffle, instant local grading + explanations)
  - **Math / Numerical** (hint toggle, deterministic exact/tolerance check skipping the grader call when no working is given, or step-by-step rubric grading)
  - **Viva / Long-answer** (20-char min guard, rubric grading out of 5, missing-keyword chips, model answer)
- **Project-II Hub (`BCA68120`)** — editable overview/objectives/tech stack/team roles, safe `http(s)` URL preview, CO-tagged milestones with overdue chips & status cycling, work log with total duration, INR expense tracker & budget remaining, offline static BCA viva kit, and AI Viva Simulator (strips personal contact details).
- **Strict privacy & client-side security** — no backend, no accounts, no analytics, no cookies, no third-party runtime scripts, production CSP (`script-src 'self'`, zero `'unsafe-eval'` via Zod `jitless` mode), zero `rehype-raw` / `dangerouslySetInnerHTML`, and backups that never include your API key.

---

## Curriculum covered

20 credits total · CIA 40 + ESE 60 per course (sourced verbatim from [`syllabus.md`](syllabus.md)).

| Code | Course | Type | Credits | Contact hrs | Modules |
|---|---|---|---:|---:|---|
| `BCA60116` | E-Commerce Technologies | Major | 4 | 60L | 5 × 12H |
| `BCA60117` | Cyber Security | Major | 2 | 30L | 7/6/7/5/5H |
| `BCA60118` | IT Enabled Services and Entrepreneurship | Major | 4 | 60L | 5 × 12H |
| `BCA60119` | Cloud Computing | Major | 4 | 60L | 8/20/10/10/12H |
| `BCA60206` | Big Data Analytics | Minor | 4 | 60L | 5 × 12H |
| `BCA68120` | Project-II | Major | 2 | NA | Workspace hub |

---

## Quickstart

Requires **Node.js ≥ 20** (tested on `v26.15.0`).

```bash
npm ci               # install locked dependencies
npm run dev          # start Vite dev server
```

### Available scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite development server (SW disabled in dev) |
| `npm run typecheck` | Run strict TypeScript checks (`tsc -b --noEmit`) |
| `npm run lint` | Run ESLint (incl. React Compiler / Hooks rules) |
| `npm run test -- --run` | Run Vitest unit & component tests |
| `npm run validate:content` | Validate syllabus keywords, headings, KaTeX, currency `$`, callouts, exercises, Mermaid safety |
| `npm run build:index` | Rebuild `public/search-index.json` (`~276 KB` raw) |
| `npm run build` | Runs `prebuild` (`validate:content`), `tsc -b`, and Vite production build into `dist/` |
| `npm run preview` | Serve `dist/` locally (required for service worker, offline, and CSP testing) |
| `npm run test:e2e` | Run Playwright E2E suites (use `--project=...` for installed browsers) |

---

## Deployment (Static Hosting)

This app uses `base: './'` and `HashRouter`, so the built `dist/` folder deploys with zero server configuration and zero environment variables to:
- **GitHub Pages** — publish `dist/` (works cleanly on subpath URLs like `/repo-name/`).
- **Netlify / Cloudflare Pages / Vercel** — build command `npm run build`, publish directory `dist`.

> **HTTPS requirement for PWA & phones:** Service workers and home-screen install require **HTTPS** (or `localhost`). Plain LAN HTTP (`http://192.168.x.x`) will not register the service worker. Deploy to an HTTPS host or use an HTTPS tunnel when testing on Android Chrome or iOS Safari.

---

## Bring Your Own Gemini API Key (Optional)

All notes, KaTeX math, Mermaid diagrams, search, and Project-II tools work completely offline without any key.

1. Open [Google AI Studio](https://aistudio.google.com/apikey) and create a dedicated API key.
2. **Restrict the key:** limit it to the **Generative Language API** and (for deployed sites) restrict HTTP referrers to your site origin. Enable billing/quota budget alerts in Google Cloud Console.
3. In the app, go to **Settings → AI Quizzer**, paste the key, choose **Remember on this device** (`localStorage`) or leave it unchecked (`sessionStorage`, cleared when the tab closes), click **Save key**, and run **Test connection**.
4. **Revoking / removing:** delete or rotate the key anytime in Google AI Studio, or tap **Remove** in Settings.

> **Security note:** Browser storage is **not encrypted**. Do not save keys on shared or public computers. Your key is sent only in the `x-goog-api-key` request header directly to `https://generativelanguage.googleapis.com` — never in URLs, logs, errors, DOM text, or JSON backups.

---

## Privacy Summary

- **Stored locally only:** theme/font scale/model settings, module completion, quiz history (capped 200), Project-II workspace (viva history capped 100), and optional API key.
- **Leaves your device:** only when you start an AI quiz or AI viva request — the selected module notes (or non-personal project metadata), your typed answer, and prompts are sent directly to Google's Gemini API using your own key.
- **Not collected:** no accounts, emails, phone numbers, analytics, crash telemetry, or tracking cookies.

---

## Offline & Content Authoring

- **Offline behavior:** after the first online visit and service worker activation, reloading offline works across Home, all 25 modules (notes, KaTeX, Mermaid diagrams, exercises), Search, Project-II, and Settings. AI quiz actions show an explicit offline message.
- **Authoring / updating modules:** edit files in `src/content/<slug>/m<N>.md`, keep sections `§0–§7` in template order with `:::formula` / `:::exam-tip` / `:::warning` / `:::definition` / `::::exercise` directives, use `₹`/`INR` or `\$` for currency, then run:
  ```bash
  npm run validate:content
  npm run build:index
  npm run build
  ```

---

## Disclaimer

This is an **unofficial study aid** for BCA Semester VI and is **not affiliated with, endorsed by, or connected to Brainware University**. Notes and AI-generated quizzes can contain errors — always verify with [`syllabus.md`](syllabus.md), your prescribed textbooks, and your instructor.
