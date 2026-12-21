# Implementation Blueprint: BCA Semester-VI Study Portal

## 1. Project Overview & Agent Instructions
You are tasked with building a **mobile-first, Progressive Web App (PWA) Study Portal** for a BCA Semester-VI student. 

**Source of Truth:** A file named `syllabus.md` will be provided in the project root. You **MUST** read `syllabus.md` to extract the exact course codes, course names, course outcomes (COs), module titles, and syllabus topics. Do not invent topics outside of `syllabus.md`.

### Core Objectives
1. **Structured Learning:** Organize 5 theory subjects (`BCA60116` E-Commerce Technologies, `BCA60117` Cyber Security, `BCA60118` IT Enabled Services & Entrepreneurship, `BCA60119` Cloud Computing, `BCA60206` Big Data Analytics), each split into **5 distinct modules**, plus a dedicated **Project-II Hub** (`BCA68120`).
2. **Rich Study Content:** Every module must render clean explanations, step-by-step worked math examples (LaTeX/KaTeX), visual architecture/flow diagrams (Mermaid.js), and collapsible exercise questions.
3. **BYOK AI Quizzer:** A client-side quiz engine where the user inputs their own **Gemini API Key** (stored securely in `localStorage`) to generate syllabus-grounded MCQs, step-by-step math problems, and Viva/Long-answer grading.
4. **Mobile-First Smoothness:** Optimized primarily for smartphone usage—thumb-friendly navigation, zero horizontal page overflow, fast load times, and installable as a PWA.

---

## 2. Tech Stack & Dependencies
Use a lightweight, fast, client-side stack with zero backend required:

* **Framework:** React 18+ with Vite and TypeScript
* **Styling:** Tailwind CSS + `@tailwindcss/typography`
* **Routing:** `react-router-dom` (HashRouter or BrowserRouter)
* **Icons:** `lucide-react`
* **Markdown & Math Rendering:**
  * `react-markdown`
  * `remark-gfm` (tables, checklists)
  * `remark-math` + `rehype-katex` + `katex` (for crisp LaTeX math)
* **Diagrams:** `mermaid` (client-side diagram rendering)
* **PWA Support:** `vite-plugin-pwa` (for offline caching and "Add to Home Screen")

---

## 3. Selected Theme: "Midnight Scholar"
Design the UI with a **Dark Mode default** (ideal for OLED phone screens and late-night studying) plus a **Warm Paper Light Mode** toggle.

### Color Palette
* **Dark Mode (Default):**
  * Background: `#0B0F19` (Deep Midnight Slate)
  * Surface / Cards: `#131B2E` (Elevated Slate)
  * Borders: `#1E293B`
  * Primary Text: `#F1F5F9`
  * Secondary Text: `#94A3B8`
* **Light Mode (Warm Paper):**
  * Background: `#FAF9F6`
  * Surface / Cards: `#FFFFFF`
  * Borders: `#E2E8F0`
  * Primary Text: `#0F172A`
  * Secondary Text: `#475569`
* **Semantic Accents (Both Modes):**
  * Primary Accent: `#6366F1` (Electric Indigo — active tabs, primary buttons)
  * Success / Completed: `#10B981` (Emerald — completed modules, correct quiz answers)
  * Math / Formula Highlight: `#F59E0B` (Amber — math callout boxes, key formulas)
  * Warning / Error: `#F43F5E` (Rose — incorrect answers, API errors)

### Typography
* **UI & Body:** `Inter` or `Plus Jakarta Sans` (16px base font size on mobile, `1.7` line-height for effortless reading).
* **Code & Formulas:** `JetBrains Mono`.

---

## 4. Directory Structure
Scaffold the project using this exact structure so content remains cleanly separated from application logic:

```text
/
├── syllabus.md                 # User-provided syllabus (Source of Truth)
├── index.html
├── vite.config.ts              # Includes PWA plugin config
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css               # Tailwind imports + KaTeX CSS + custom scrollbars
    ├── types/
    │   └── index.ts            # Subject, Module, Quiz, Progress interfaces
    ├── data/
    │   └── subjects.ts         # Metadata for all 6 courses (codes, credits, COs, module list)
    ├── content/                # Markdown files loaded via Vite's ?raw or import.meta.glob
    │   ├── ecommerce/          # m1.md ... m5.md
    │   ├── cyber-security/     # m1.md ... m5.md
    │   ├── it-services/        # m1.md ... m5.md
    │   ├── cloud-computing/    # m1.md ... m5.md
    │   └── big-data/           # m1.md ... m5.md
    ├── components/
    │   ├── layout/
    │   │   ├── MobileBottomNav.tsx
    │   │   ├── TopHeader.tsx
    │   │   └── ThemeToggle.tsx
    │   ├── study/
    │   │   ├── MarkdownRenderer.tsx   # Handles KaTeX, Mermaid, Tables, & Callouts
    │   │   ├── MermaidBlock.tsx       # Renders diagram + tap-to-expand mobile modal
    │   │   └── ExerciseAccordion.tsx  # Collapsible Q&A for practice
    │   └── quiz/
    │       ├── QuizModal.tsx
    │       ├── ApiKeyBanner.tsx
    │       └── QuizResultCard.tsx
    ├── pages/
    │   ├── HomePage.tsx        # Subject grid + overall progress bar
    │   ├── SubjectPage.tsx     # 5-Module list + Course Outcomes (COs)
    │   ├── ModulePage.tsx      # Study view + "Mark Complete" + "Quiz Me" FAB
    │   ├── ProjectHubPage.tsx  # Dedicated BCA68120 Project-II tracker & Viva prep
    │   └── SettingsPage.tsx    # BYOK API Key management, model selector, theme, reset progress
    └── services/
        ├── geminiService.ts    # Direct fetch to Gemini REST API
        └── storageService.ts   # localStorage wrapper for API key & module progress
```

---

## 5. Core Features & Functional Specifications

### A. Mobile-First Navigation & Layout
* **Bottom Navigation Bar (Mobile):** Fixed at the bottom (`h-16`, `pb-safe`) with 4 thumb-friendly tabs (`min-w-[44px] min-h-[44px]`):
  1. **Subjects** (Home)
  2. **AI Quiz** (Quick launch quiz for any subject/module)
  3. **Project-II** (Quick access to `BCA68120`)
  4. **Settings** (API Key, Theme, Progress)
* **Desktop Responsiveness:** On screens `>= 768px`, convert the bottom nav into a clean left sidebar or top navigation bar, keeping reading width constrained to `max-w-3xl mx-auto` for readability.
* **No Horizontal Overflow:** Wrap all KaTeX display math blocks (`$$...$$`), Markdown tables, and Mermaid diagrams in `overflow-x-auto` containers so wide formulas or tables scroll smoothly inside their box without breaking the mobile screen width.

### B. Markdown, Math & Diagram Engine
* **KaTeX Integration:** Import `katex/dist/katex.min.css`. Support inline math (`$...$`) and block math (`$$...$$`).
* **Mermaid.js Integration:** Detect ` ```mermaid ` code blocks in Markdown and render them using a custom `MermaidBlock` component.
  * Sync Mermaid's theme (`dark` vs `default`) with the app's active theme.
  * **Mobile Enhancement:** Add a "Tap to Expand" button on every diagram that opens it in a full-screen, scrollable/zoomable modal so small text in architecture diagrams is easy to read on a phone.
* **Collapsible Exercises:** Support standard HTML `<details><summary>Show Answer</summary>...</details>` inside Markdown so the student can attempt exercise questions before revealing the solution.

### C. BYOK Gemini AI Quizzer (`geminiService.ts`)
* **API Key Storage:** Store the user's Gemini API key in `localStorage` under `bca6_gemini_key`. Never send it to any third-party server—call Google's Gemini REST endpoint directly from the browser (`https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={apiKey}`).
* **Model Selection:** Default to `gemini-2.5-flash` (fast and generous free tier), with a dropdown in Settings to switch models if needed.
* **Context-Grounded Prompting:** When the user clicks **"Quiz Me on This Module"**, pass the **raw Markdown text of the current module** into the prompt.
* **3 Quiz Modes:**
  1. **MCQ Mode:** Generates 5 syllabus-accurate multiple-choice questions in strict JSON format (`question`, `options[]`, `correctIndex`, `explanation`).
  2. **Math / Numerical Mode:** (Especially for Cyber Security M3 & Big Data M1) Generates a step-by-step numerical problem, lets the user type their final answer or steps, and uses Gemini to grade and explain any mistake.
  3. **Viva / Long-Answer Mode:** Gives a university-style 5-mark question. The user types an explanation in their own words, and Gemini grades it out of 5 with feedback on missing keywords.

### D. Project-II Hub (`BCA68120`)
Since Project-II has no modules, build a dedicated interactive page stored in `localStorage`:
* **Project Metadata:** Editable Title, Problem Statement, Tech Stack, and Team Members.
* **Milestone Checklist:** Pre-populated with standard BCA project phases (Synopsis, ER/Architecture Diagrams, Prototype, Testing, Final Report, Viva PPT) with ability to add/check off tasks.
* **AI Viva Simulator:** A button that uses the user's Project Title & Tech Stack + Gemini API to ask tough examiner viva questions.

---

## 6. Step-by-Step Implementation Process for the AI Agent

Execute these phases in order. Verify that the app builds cleanly (`npm run build`) after each phase.

### Phase 1: Project Initialization & PWA Setup
1. Initialize a Vite + React + TypeScript project.
2. Install Tailwind CSS, `@tailwindcss/typography`, `lucide-react`, `react-router-dom`, `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex`, `mermaid`, and `vite-plugin-pwa`.
3. Configure `vite-plugin-pwa` in `vite.config.ts` with app name `"BCA Sem-6 Hub"`, theme color `#0B0F19`, and standalone display mode.

### Phase 2: Theme, Layout & Mobile Navigation Shell
1. Configure Tailwind dark mode (`class` strategy) and set up the "Midnight Scholar" CSS variables in `index.css`.
2. Build `TopHeader.tsx`, `MobileBottomNav.tsx`, and `ThemeToggle.tsx`.
3. Create `storageService.ts` to persist theme preference, completed modules, and the API key.

### Phase 3: Syllabus Data & Markdown Rendering Engine
1. Read `syllabus.md` and populate `src/data/subjects.ts` with all 6 courses, exact course codes, credits, Course Outcomes (COs), and the 5 module titles for each theory subject.
2. Build `MarkdownRenderer.tsx` and `MermaidBlock.tsx` (with the mobile full-screen expand modal).
3. Test rendering with a sample Markdown file containing a LaTeX equation, a Mermaid flowchart, a table, and a `<details>` exercise block.

### Phase 4: Content Generation (Grounded in `syllabus.md`)
Generate the 25 Markdown module files (`src/content/{subject}/m1.md` through `m5.md`) using `syllabus.md` as the strict guide. **Every module file MUST follow this exact template:**
1. **Simple Overview:** Plain-English explanation of what the module is about and why it matters.
2. **Core Concepts:** Well-structured headings breaking down every single topic listed in `syllabus.md` for that module.
3. **Visual Diagrams:** At least 1–2 `mermaid` diagrams per module (e.g., E-Commerce Architecture, CIA Triad, RSA flow, Cloud Deployment/Virtualization, HDFS/MapReduce Job Run).
4. **Detailed Math & Worked Examples:** Mandatory for math-heavy modules—especially **Cyber Security Module 3** (RSA encryption/decryption, Digital Signatures, Diffie-Hellman Key Exchange, Discrete Log) and **Big Data Module 1** (Mean, Median, Mode, Variance, Standard Deviation, Skewness, Correlation, Bayesian Model). Show every step clearly using LaTeX.
5. **Exam-Style Exercise Questions:** 3–5 practice questions (mix of short, long, and numerical where applicable) with collapsible `<details>` answers.

*Note to Agent: Generate content subject-by-subject (5 modules at a time) to maintain high quality and avoid truncation.*

### Phase 5: BYOK Gemini Quiz Engine
1. Build `SettingsPage.tsx` with a password-masked input for the Gemini API key, a "Test Connection" button, and a clear privacy note explaining that the key stays in the user's browser `localStorage`.
2. Build `geminiService.ts` with clean error handling (invalid key, rate limit, network offline) and JSON parsing safeguards (stripping markdown code fences if returned by the model).
3. Build `QuizModal.tsx` supporting MCQ, Math/Numerical, and Viva modes, accessible from a floating action button on every `ModulePage`.

### Phase 6: Project-II Hub & Progress Tracking
1. Build `ProjectHubPage.tsx` with persistent `localStorage` state for project details, milestones, and the AI Viva Simulator.
2. Add "Mark Module Complete" toggles on `ModulePage.tsx` and display visual progress bars on `HomePage.tsx` and `SubjectPage.tsx`.

### Phase 7: Mobile Optimization & Verification Checklist
Before finishing, verify all of the following on a `375px` mobile viewport:
* [ ] Zero horizontal page scrolling (`document.documentElement.scrollWidth <= window.innerWidth`).
* [ ] Long LaTeX formulas and tables scroll smoothly inside their own containers.
* [ ] Mermaid diagrams render cleanly in both Dark and Light modes and expand on tap.
* [ ] Bottom navigation bar does not overlap the bottom of page content (add `pb-24` to main containers).
* [ ] Gemini API quizzer works end-to-end with a valid key and shows a friendly prompt to add a key when missing.
* [ ] `npm run build` succeeds with zero TypeScript or bundling errors.