# Design Specification — BCA Sem-6 Hub ("Midnight Scholar")

> Companion to `bca_sem_6_study_portal_implementation_plan.md`. This document describes **how the site looks and feels and how it behaves for the student** — visual language, layout, components, page-by-page anatomy, interaction flows, states, and accessibility. Implementation details (stack, schemas, phases, tests) live in the implementation plan.

---

## 1. Design Vision

**One-line feel:** *A calm, late-night study desk that fits in one thumb.*

| Principle | What it means in practice |
|---|---|
| **Reading first** | Notes are the hero. Navigation is compact, chrome fades while scrolling, prose sits at a comfortable measure (~68ch), and accents never compete with text. |
| **Thumb-first** | Primary actions live at the bottom. The 4-tab bottom bar, "Mark complete", quiz mode buttons, and quiz "Next" are all reachable with one hand on a 6-inch phone. |
| **Calm dark default** | Deep midnight slate surfaces, soft borders, restrained indigo accents. Amber is reserved for formulas, emerald for mastery, rose for mistakes. No gradients everywhere, no neon, no clutter. |
| **Honest and encouraging** | Clear progress, instant feedback, no fake urgency or gamified noise. Errors explain what happened and offer the exact next step. Offline is a first-class state, not an error. |
| **Fits any phone** | Works from 320px to desktop with zero sideways page scroll. Wide tables, formulas, and diagrams scroll inside their own boxes. |
| **Accessible by default** | Verified contrast, 44px touch targets, visible focus, keyboard-operable everything, reduced motion respected, status never conveyed by color alone. |

**Target devices:** Android/iPhone browsers 360–430px wide (primary); laptop/desktop browser ≥ 768px (secondary, for long reading and Project-II work).

---

## 2. Brand & Visual Identity

- **Product name:** BCA Sem-6 Hub (short name in PWA icon: **BCA6 Hub**)
- **Theme name:** Midnight Scholar
- **Logo/icon:** A simple rounded-square mark in indigo (`#4F46E5`) containing a white open-book glyph with a small six-dot/roman "VI" motif or a spark; must read clearly at 48px and inside a maskable icon safe zone. Adaptive icon background `#0B0F19` for dark, `#FAF9F6` optional for light-themed launchers.
- **Splash screen:** background `#0B0F19`, centered logo mark, no text spinner (the app shell skeleton appears immediately).
- **Voice & tone:** friendly senior-to-junior tutor. Short sentences, Indian English, exam-focused. Never childish, never alarmist. Example:
  - Good: "You're offline. Notes and diagrams still work — AI quizzes need internet."
  - Avoid: "Error 503: Network request failed."
- **Emoji use:** sparing and functional only (e.g., a single 🎉 on the 25/25 completion banner). Icons come from Lucide, not emoji.

---

## 3. Design Tokens

### 3.1 Color Tokens

Dark is the default (`:root`); Light is applied via `html[data-theme="light"]`. Components use **semantic tokens only**, never raw hex values.

| Token | Dark (default) | Light | Purpose |
|---|---|---|---|
| `--bg` | `#0B0F19` | `#FAF9F6` | App background |
| `--surface` | `#131B2E` | `#FFFFFF` | Cards, inputs, bottom nav, sheets |
| `--surface-2` | `#1A2338` | `#F3F1EB` | Nested surfaces, code blocks, secondary buttons |
| `--line` | `#263248` | `#E2E8F0` | Decorative borders, dividers |
| `--fg` | `#F1F5F9` | `#0F172A` | Primary text — always used for body copy, including inside tinted callouts |
| `--muted` | `#94A3B8` | `#475569` | Secondary text, captions, metadata, placeholders |
| `--accent` | `#818CF8` | `#4338CA` | Accent text, active icons, links, focus rings |
| `--accent-solid` | `#4F46E5` | `#4F46E5` | Filled primary buttons/pills (hover `#4338CA`, pressed `#3730A3`) |
| `--accent-on-solid` | `#FFFFFF` | `#FFFFFF` | Text/icons on filled accent |
| `--success` | `#6EE7B7` | `#047857` | Completed states, correct answers (text/icons) |
| `--warning` | `#FCD34D` | `#B45309` | Formula callouts, math emphasis |
| `--danger` | `#FDA4AF` | `#BE123C` | Error text/icons, incorrect states, destructive labels |
| `--ring` | `--accent` | `--accent` | 2px focus outline with 2px offset |

**Fixed accent hues** (both themes, for fills/borders/icons/tints only — never small body text): indigo `#6366F1` / `#4F46E5`, emerald `#10B981`, amber `#F59E0B`, rose `#F43F5E`.

**Tint recipes**
- Callout background: accent color at 10% alpha composited over `--surface` (dark and light).
- Callout border: 1px solid accent at 35% alpha; left accent bar 3px at full accent (optional visual anchor).
- Badges/chips: background accent at 12% alpha, text in the theme's text-safe accent (`--accent`, `--success`, `--warning`, `--danger`), 1px border at 20% alpha.
- Selected list item/radio: `--accent` border + accent 10% fill.
- Overlay/scrim: `rgb(0 0 0 / 0.6)` dark, `rgb(15 23 42 / 0.45)` light; optional `backdrop-blur(4px)`.

**Theme-color meta:** dark `#0B0F19`, light `#FAF9F6` for browser status bars.

**Status color rules:** never rely on color alone. Correct = ✓ icon + "Correct"; Incorrect = ✕ icon + "Incorrect"; Completed = check icon + "Completed"; Overdue = alert icon + "Overdue".

### 3.2 Typography

| Role | Family | Size / line-height | Weight | Notes |
|---|---|---|---|---|
| Page title (H1) | Plus Jakarta Sans Variable | `clamp(1.5rem, 1.25rem + 1vw, 1.875rem)` / 1.25 | 700 | Tracking −0.02em, `text-wrap: balance` |
| Section heading (H2) | Plus Jakarta Sans | `1.375rem` / 1.3 | 700 | `margin-top: 2.25rem`, `margin-bottom: 0.75rem`; subtle bottom divider optional |
| Subsection (H3) | Plus Jakarta Sans | `1.125rem` / 1.4 | 600 | `margin-top: 1.75rem` |
| Minor heading (H4) | Plus Jakarta Sans | `1rem` / 1.5 | 600 | |
| Reading body | Plus Jakarta Sans | `1.0625rem` (17px) / 1.75 | 400 | Max width 68ch; paragraphs `margin-bottom: 1rem` |
| UI body / buttons / inputs | Plus Jakarta Sans | `1rem` (16px) / 1.5 | 500–600 | Inputs ≥ 16px to prevent iOS zoom |
| Secondary UI / captions | Plus Jakarta Sans | `0.875rem` (14px) / 1.45 | 400–500 | Muted color |
| Overline / eyebrow | Plus Jakarta Sans | `0.75rem` (12px) / 1.3 | 600 | Uppercase, tracking 0.06em |
| Code & numeric tables | JetBrains Mono Variable | `0.9em` relative / 1.6 | 400–600 | Inline code on `--surface-2` chip with 4px radius; blocks padded 12–16px |
| Math | KaTeX fonts | inherits context | — | Inline matches prose; display centered or left-aligned with horizontal scroll |

Fonts are self-hosted (Latin variable WOFF2). Fallback stack: `"Plus Jakarta Sans Variable", ui-sans-serif, system-ui, sans-serif` and `"JetBrains Mono Variable", ui-monospace, monospace`. The in-app **Font scale** setting (100% / 110% / 125%) changes root `font-size`; all type scales in `rem` so everything grows proportionally.

### 3.3 Spacing, Radius, Elevation

- **Spacing unit:** 4px. Common steps: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- **Page gutters:** 16px mobile (`px-4`), 24px `sm+`; content column `max-w-3xl` (768px) centered.
- **Vertical rhythm:** 16px between cards, 24–32px between page sections, 36–44px between prose H2 sections.
- **Radius:** chips `9999px`; inputs/buttons `12px`; small controls `10px`; cards `16px`; large sheets/modals `20px` (mobile full-screen: 0); callouts `12px`; code blocks `12px`; icon buttons `12px`.
- **Borders:** 1px `--line` on all cards and inputs; no heavy shadows in dark mode (surface contrast + border does the work).
- **Elevation:**
  - Level 0 (page): flat.
  - Level 1 (cards): `--surface` + 1px border; no shadow.
  - Level 2 (popovers, toast, bottom nav): subtle shadow `0 8px 24px rgb(0 0 0 / 0.25)` + border.
  - Level 3 (dialog/sheet): `0 24px 64px rgb(0 0 0 / 0.45)` + scrim.
- **Fixed/sticky elements:** Top header (sticky, frosted surface `backdrop-blur` + 1px bottom border), reading progress bar (top edge of viewport, 3px, `--accent`), bottom nav (fixed), FAB (fixed above nav).

### 3.4 Motion

| Interaction | Animation | Duration | Easing |
|---|---|---|---|
| Button press | scale 0.98 / background tint | 100ms | ease-out |
| Sheet / dialog enter | fade scrim + translateY(12px)→0 (mobile full-screen: fade) | 200ms | cubic-bezier(0.2, 0, 0, 1) |
| Exercise answer | native `<details>` expand (no custom animation) or 180ms fade/slide | 180ms | ease-out |
| Toast | slide up 8px + fade | 180ms | ease-out |
| Theme switch | instant color swap (no cross-fade flicker) | 0ms | — |
| Mermaid appear | fade in SVG after render | 180ms | ease-out |
| Number changes (progress) | subtle count/width transition (150ms) | 150ms | ease-out |
| Route change | no page transition animation; content appears immediately | 0ms | — |

`prefers-reduced-motion: reduce` removes transforms/transitions and smooth scrolling; content and state changes remain instant and functional.

### 3.5 Breakpoints, Z-Index, Icon Sizes

- **Breakpoints:** `sm` 640px (larger phones landscape/small tablets), `md` 768px (**shell switches to sidebar**), `lg` 1024px, `xl` 1280px.
- **Z-index ladder:** base 0 · sticky reading-progress 10 · top header 20 · FAB 30 · bottom nav 40 · scrim 50 · dialog/sheet 60 · toast 70 · route announcer visually hidden.
- **Icons (Lucide):** 16px inline with small text, 18px compact buttons, 20px standard buttons/inputs, 22–24px nav items and page headers; stroke-width 2 (1.75 for 24px+); always paired with text or an `aria-label`.

---

## 4. Layout & Responsive Shell

### 4.1 Mobile Shell (`< 768px`)

```text
┌─────────────────────────────────────┐
│ ▓▓▓▓▓▓▓░░░░░░░░░░░░  reading bar    │ 3px (module page only)
│ ←  Module 3 of 5        [⋯] [Aa?]  │ TopHeader, sticky, 56px + safe-top
├─────────────────────────────────────┤
│                                     │
│   Scrollable main content           │
│   max-w-3xl · px-4 · py-4           │
│                                     │
│                                     │
│                    ( [✦ Quiz me] )  │ FAB, 56px, bottom = nav + 1rem
│                                     │
├─────────────────────────────────────┤
│  Subjects   AI Quiz   Project  ⚙    │ BottomNav 64px + env(safe-area-bottom)
└─────────────────────────────────────┘
```

- **TopHeader (56px + top safe area):** back chevron (44×44) on sub-routes, title (single line, ellipsis; page title on Home = brand wordmark "BCA Sem-6 Hub"), contextual action icons on the right (theme toggle on Home; Contents `☰`/list icon on Module; none elsewhere). Background `--surface` at ~92% opacity with blur, 1px bottom border.
- **Main:** horizontal padding 16px; content `max-w-3xl` centered; bottom padding `calc(64px + env(safe-area-inset-bottom) + 24px)`; ModulePage adds ~72px extra for the FAB.
- **BottomNav (64px + bottom safe area):** fixed, 4 equal tabs, each ≥ 48px tall, icon 22px above an 11–12px label. Inactive: `--muted`; active: `--accent` icon + label + 2px top indicator pill or tinted pill background behind the icon (accent 12%). `aria-current="page"` on active. Background `--surface` (opaque or 96% + blur), 1px top border.
  - Tabs: **Subjects** (`BookOpen`, `/`), **AI Quiz** (`Sparkles`, `/quiz`), **Project-II** (`FolderKanban`, `/project`), **Settings** (`Settings`, `/settings`).
- **FAB "Quiz me" (Module page only):** pill-shaped extended FAB 56px tall, `--accent-solid` background, white icon `Sparkles` + "Quiz me" label, right-aligned within the content column (`right: max(16px, calc((100vw - 768px)/2 + 16px))`), positioned `calc(64px + env(safe-area-inset-bottom) + 16px)` from the bottom so it floats above the nav. Hidden when a dialog/sheet is open. Accessible name "Quiz me on this module".
- **Scroll behavior:** header and bottom nav remain fixed; pages scroll under them. Route changes reset scroll to top; focusing a TOC target offsets for the 56px header.
- **Dialogs on mobile:** full-screen sheets (`inset: 0`, `height: 100dvh`, `overflow-y: auto`, safe-area padding, sticky close button row at top). Examples: diagram expand, TOC, quiz mode chooser, confirmations (centered card allowed for short confirms).

### 4.2 Desktop Shell (`≥ 768px`)

```text
┌───────────────┬──────────────────────────────────────────────┐
│  ◈ BCA Sem-6  │  Top bar (sticky, 56px): page title / actions│
│               ├──────────────────────────────────────────────┤
│  ▸ Subjects   │                                              │
│    AI Quiz    │        Main column max-w-3xl (768px)         │
│    Project-II │        centered, generous margins            │
│    Settings   │                                              │
│               │                                              │
│  ─────────    │                                              │
│  [Dark ▾]     │                                              │
│  Offline ●    │                                              │
│  v1.0.0       │                                              │
└───────────────┴──────────────────────────────────────────────┘
  240px fixed sidebar
```

- **DesktopSidebar (240px, fixed left, full height):** brand mark + "BCA Sem-6 Hub" at top; 4 nav items with icon + label in a vertical list (active item = accent 12% pill + accent icon/label + left 3px accent bar); bottom cluster: theme toggle (segmented icon or cycle button), offline indicator when offline, app version. Sidebar background `--surface`, right border `--line`.
- **Main area:** `margin-left: 240px`; inner column `max-w-3xl mx-auto px-6 py-8`. Top header becomes a slim sticky bar with the page title and contextual actions (or is omitted on Home where content starts immediately).
- **BottomNav and mobile FAB are hidden.** On ModulePage, the "Quiz me" action appears as a sticky bottom-right pill within the content column (same look as mobile FAB) or as an inline primary button in the module header; pick one and keep it consistent (recommended: sticky pill within content column).
- **Grids on desktop:** Home subject cards use a 2-column grid at `md+` (cards remain comfortably wide); Subject page CO↔Module table can be a real table; Project Hub tabs become a horizontal top tab bar rather than scrollable chips.

### 4.3 Reading Measure & Overflow Rules

- Prose container: `max-w-3xl` with internal `max-width: 68ch` for paragraphs (tables/diagrams may use full column width).
- Tables, code blocks, KaTeX display math, and Mermaid diagrams scroll **inside their own bordered containers** — the page itself never scrolls horizontally at 320px.
- Images scale down (`max-width: 100%`), long URLs break with `overflow-wrap: anywhere`.
- Safe-area insets are respected by header, bottom nav, FAB, full-screen sheets, and toasts.

---
## 5. Component Library

Every interactive element has **default, hover (pointer devices only), focus-visible, active, disabled, and where relevant loading/selected/error** states. Focus-visible is always a 2px `--accent` outline with 2px offset. Minimum touch target is 44×44px.

### 5.1 Buttons

| Variant | Look | Use |
|---|---|---|
| **Primary** | Filled `--accent-solid`, text `--accent-on-solid`, radius 12px, weight 600, padding 12px 18px, min-height 44px | Start quiz, Mark complete (when not complete), Save key, Install app |
| **Secondary** | `--surface-2` fill, 1px `--line` border, `--fg` text | Retry, Next question, Outline actions |
| **Ghost** | Transparent, `--fg` text; hover 8% surface tint | Back/cancel, TOC rows, inline actions |
| **Danger** | Outlined or tinted rose: `--danger` text + rose border; solid rose (`#F43F5E`) only for final destructive confirm with white text and only if contrast passes | Reset progress, Delete milestone, Clear all data |
| **Success/Complete** | When a module is completed, the toggle switches to a tinted emerald button: ✓ icon + "Completed" in `--success`, emerald 12% fill, can be clicked again to undo | Module completion toggle |

- **Sizes:** sm 36px (dense lists), md 44px (default), lg 52px (quiz primary actions). Full-width (`w-full`) on mobile forms and quiz submit buttons.
- **Loading:** label replaced by "Generating…" / "Grading…" with a 16px spinner; button disabled + `aria-busy="true"`; width stays stable.
- **Disabled:** 45% opacity, not-allowed cursor on desktop, stays focusable? No — disabled native buttons are skipped by screen readers; for "Start quiz" with a reason, use `aria-disabled="true"` + adjacent visible reason text instead of hiding context.
- **Icon buttons:** 44×44 square (radius 12px), ghost style by default, 20px icon, mandatory `aria-label` and tooltip on desktop (`title`). Examples: back, theme toggle, show/hide key, copy code, close dialog.

### 5.2 Cards, Chips & Badges

- **Card:** `--surface`, 1px `--line`, radius 16px, padding 16px (mobile) / 20px (`sm+`). Non-interactive cards have no hover state. Interactive cards (subject cards, quiz options, recent attempt rows) get `border-color: --accent` at 40% + subtle background lift on hover/focus, and are either one `<Link>`/`<button>` wrapping the content or have a clearly labeled action — never nested interactive elements.
- **Subject card (Home):** top row = code chip + type badge (`Major` neutral / `Minor` indigo tint) + credits text; title (H3, 2 lines max); progress bar + "3 of 5 modules"; footer = next module title in muted with chevron. Whole card is a link to `/subject/:code`.
- **Badges/chips:** pill, 12px uppercase/medium label, optional leading icon (12–14px). Variants: neutral (`--surface-2`), accent, success, warning, danger. Used for course code (`BCA60116`), `Major`/`Minor`, CO tags (`CO3`), Bloom tags (`K2 · K6`), contact hours (`7L`/`7H`), statuses (`Completed`, `Overdue`, `In progress`), weak-topic tags.
- **Status pill (milestones):** `todo` = neutral circle + "To do"; `doing` = indigo half-circle/clock + "In progress"; `done` = emerald check + "Done". Clicking cycles status with a 44px hit area and announces the new status.

### 5.3 Segmented Control (Theme, Font scale, Quiz mode)

- Container: `--surface-2` pill/rounded 12px, 4px inner padding; equal-width options, each ≥ 44px tall.
- Selected option: `--surface` background (light) or `--surface` + accent border/tint (dark), weight 600, `--fg` text, subtle shadow.
- Unselected: `--muted` text.
- Implemented as a radio group (`role="radiogroup"`, arrow-key navigation) or real radio inputs visually styled; labels visible.
- Used for: Settings theme (Dark / Light / System), Font scale (100% / 110% / 125%), Quiz mode (MCQ / Math / Viva) in launcher and mode chooser sheet.

### 5.4 Form Controls

- **Label above input** (14px, weight 600, `--fg`); optional helper text below in `--muted` 13–14px; error text in `--danger` with alert icon and `aria-describedby` + `aria-invalid`.
- **Text input / textarea:** `--surface-2` fill, 1px `--line`, radius 12px, padding 12px 14px, min-height 44px (textarea 96–140px), 16px font. Focus: border `--accent` + 2px ring. Placeholder `--muted` at 70% opacity.
- **API key input:** `type="password"` with trailing 44px show/hide icon button inside the field (`aria-label="Show API key"`, `aria-pressed`), `autocomplete="off"`, `spellcheck=false`, `inputmode="text"`, monospace font for the key. No key values prefilled when a key is already saved.
- **Select:** native `<select>` styled like inputs with chevron (best mobile UX); used for subject/module/model selection where a list is long. For 5 modules or 3 modes, prefer cards/segmented control.
- **Checkbox & switch:** 44px touch row; custom 20px visual box/switch with visible label text; checked = `--accent-solid` fill with white check.
- **Tag input (tech stack / objectives):** text input + "Add" button; tags appear as removable chips (`×` button with `aria-label="Remove React"`); Enter adds; empty input ignored.

### 5.5 Progress Indicators

- **Linear progress bar:** 8px track `--surface-2`, radius full, fill `--accent-solid` (completed/project can use `#10B981` emerald), animated width 150ms. Always paired with visible text ("3 of 5 modules") and `role="progressbar"` with `aria-valuemin/max/now`.
- **Progress ring (Home hero):** 96–112px SVG ring, 10px stroke, track `--surface-2`, fill `--accent-solid` (turns emerald at 100%); center shows `8/25` (H2) and "modules" (caption); beside it "Overall progress · 32%" and Continue button. On 320px the ring and text stack vertically.
- **Reading progress bar (Module):** 3px fixed at very top of viewport, `--accent-solid` fill, updates on scroll via `requestAnimationFrame`/passive listener; decorative (`aria-hidden`), no interaction.
- **Milestone progress:** same linear bar in emerald on Project Hub header and Home's Project-II card.

### 5.6 Dialogs, Sheets & Confirmations

- **Shared behavior:** scrim fades in; dialog focused on open; focus trapped inside; Escape closes; close (×) button 44px top-right; title in H2/H3 with `aria-labelledby`; body scroll locked; focus returns to the triggering element on close.
- **Mobile presentation:** full-screen sheet from bottom/slide with rounded top corners only on tablets; on phones, full viewport with sticky top bar (`Close/Back` + title) and scrollable body. Bottom action buttons (if any) sit above the safe area.
- **Desktop presentation:** centered card max-width 480–640px (diagram modal may use up to 90vw × 90vh), radius 20px, max-height 85dvh with internal scrolling.
- **Confirmation dialogs:** concise title as a question ("Quit quiz?"), one-sentence explanation, two side-by-side buttons (Cancel = secondary/ghost, Confirm = primary or danger), focus starts on Cancel for destructive actions. Never use browser `alert`/`confirm`.
- **Mode chooser sheet (from "Quiz me" FAB):** title "Practice this module", subtitle "AI-generated from this module's notes — needs your Gemini key", three large stacked option cards (MCQ · 5 questions · instant feedback; Numerical · step-by-step grading; Viva · 5-mark written answer), each ≥ 64px tall with icon + title + one-line description + chevron; tapping navigates to `/quiz/:code/:n?mode=…`. If no API key is saved, a muted info row appears below: "No API key yet — you can add one in Settings" with link.

### 5.7 Toasts, Banners & Overlays

- **Toast:** bottom-center above the nav (mobile) / bottom-right (desktop), `--surface` Level-2 card, radius 12px, max-width 360px, icon + message + optional action ("Undo" / "View"), auto-dismiss 4s (errors 6s), `role="status"` / `aria-live="polite"`; pauses on hover/focus; stack max 2.
- **OfflineBanner:** full-width slim strip directly under the header (mobile) or at top of main (desktop): `--warning` tint background, amber dot/icon + "You're offline — notes and diagrams still work." + dismiss ×? Keep persistent while offline (no dismiss; disappears automatically when online with a brief "Back online" toast).
- **UpdateToast (PWA):** persistent bottom toast/banner: "A new version is ready." + primary "Update" button + "Later" ghost button. If a quiz session is active, pressing Update asks "Update now? Your current quiz progress will be lost." before reloading.
- **InstallCard:** dismissible card on Home (and Settings row): app icon + "Install BCA Sem-6 Hub" + "Add to your home screen for offline study." + primary "Install" button (Chromium) or a 3-step iOS instruction (Share icon → Add to Home Screen → Add). Dismiss stores timestamp; hidden entirely in standalone mode.
- **ApiKeyBanner:** card at top of Quiz pages with three states: (a) no key → indigo-tint info card "Add your Gemini API key to start practicing." + "Open Settings" button; (b) key saved → subtle row with shield/key icon, masked hint `AIza…4f2c`, "Remembered on this device" or "This session only", "Manage" link; (c) key invalid/error handled inline in session, not as banner spam.

### 5.8 Skeletons, Empty & Error States

- **Skeletons:** rounded blocks matching final layout dimensions, `--surface-2` base with subtle pulse animation (disabled for reduced motion → static). Module loading skeleton mirrors header chips + title + 3 paragraph blocks + a diagram placeholder; quiz generating shows a centered animated orb/spinner + status text sequence ("Reading module notes…", "Writing questions…", "Almost ready…").
- **Empty states:** icon in a tinted circle, short title, one sentence, optional action button. Examples: no quiz attempts yet → "No practice attempts yet. Pick a module and try 5 quick MCQs." + Start; no project milestones → shouldn't occur (defaults) but offer "Add milestone"; no search results → "No matches for 'xyz'. Try a module title or topic." + suggested modules.
- **Error states (inline cards):** rose-tinted icon circle, title (e.g., "That API key was rejected"), one-line explanation, and action buttons in priority order (e.g., "Open Settings" primary, "Retry" secondary). Errors never use full-page takeovers inside content unless the entire route failed to load; then a centered ErrorState with "Go home" and "Reload".
- **NotFound page:** friendly 404 card with compass icon, "We couldn't find that page", buttons "Go to Subjects" and "Open AI Quiz".

### 5.9 Study Content Components

#### Callouts (`aside.callout`)
```text
┌───────────────────────────────────────┐
│ ▌ ✦ Formula            RSA keygen     │  ← icon + small overline title (amber), optional title
│ ▌                                     │
│ ▌ $$ n = p × q,  φ(n) = (p−1)(q−1) $$ │  ← body in --fg; math/code allowed
└───────────────────────────────────────┘
```
- 3px left accent bar + tinted background (10%) + 1px 35% border, radius 12px, padding 12–16px; title row 14px weight 700 in accent color with 16px icon (`Sigma` formula, `Lightbulb` exam-tip, `TriangleAlert` warning, `BookMarked` definition); body inherits prose typography in `--fg`.
- Types: **Formula** (amber), **Exam tip** (indigo), **Warning** (rose), **Definition** (neutral `--surface-2`, border `--line`, title `--muted`).
- Long formulas inside callouts scroll horizontally inside the callout (never widen the page).

#### Exercises (`section.exercise` + native `<details>`)
```text
┌───────────────────────────────────────┐
│ Q1 · RSA encryption (5 marks)         │  ← H4-style title from directive
│ Encrypt the message m = 65 using …    │  ← question prose
│                                       │
│ ┌───────────────────────────────────┐ │
│ │ ▸ Show answer                     │ │  ← native <summary> styled as secondary button/tinted row
│ └───────────────────────────────────┘ │     (rotates chevron when open; label is static "Show answer")
└───────────────────────────────────────┘
```
- Card: `--surface`, 1px `--line`, radius 16px, padding 16px; collapses to a vertical stack with 16px gap between exercises.
- `<summary>` is a full-width 48px row with `--surface-2` fill, 1px border, radius 12px, chevron `ChevronRight` rotating 90° on `[open]`; `cursor: pointer`; focus ring; keyboard Space/Enter toggles natively. When open, answer body appears below with a subtle top divider and "Answer" overline in `--success` or `--muted`; math/tables/diagrams supported.
- Print mode: "Print module" button opens all `<details>` before calling `window.print()`.

#### Tables
- Wrapper: `div.table-scroll` with horizontal scroll, `tabindex="0"`, `role="region"`, `aria-label="Table"`; subtle right-edge fade gradient as overflow hint; visible bottom scrollbar on desktop.
- Table style: `min-width: 100%` (not fixed), 1px `--line` borders, header row `--surface-2` background with `--fg` 600-weight labels, cell padding 10px 12px, 14–15px text, zebra optional (skip for calm look), rounded outer corners 12px. First column can be sticky? No — keep simple.
- On mobile, tables wider than the column scroll inside the wrapper (this is expected and allowed); avoid 5+ column tables in authored content (guide splits them).

#### Code Blocks
- `--surface-2` background, 1px `--line`, radius 12px, JetBrains Mono 14px, padding 12–16px, horizontal scroll, optional top-right "Copy" icon button with 44px hit area and toast "Copied". Inline code: `--surface-2` chip, 0.9em mono, padding 0.1em 0.35em, radius 6px.

#### Mermaid Diagrams (`MermaidBlock`)
```text
┌───────────────────────────────────────┐
│  [ Mermaid SVG diagram rendered ]     │  ← lazy rendered when near viewport
│                                       │
│  ┌───────────────────────────────┐    │
│  │  ⤢  Tap to expand             │    │  ← overlay/below button, 44px
│  └───────────────────────────────┘    │
└───────────────────────────────────────┘
**Figure 1. RSA signing flow.** Caption below.
```
- Rendered inside a bordered `--surface` card (padding 12px, radius 16px) with horizontal scrolling if the diagram is wider than the column; centered when it fits.
- Before render: skeleton placeholder with minimum height (≈180px) to prevent layout shift. If render fails: fallback box with warning icon "Diagram couldn't render", original code in a collapsible `<pre>`, and a "Copy source" button.
- **"Tap to expand" / expand icon button:** opens `DiagramModal` — full-screen on mobile with sticky top bar ("Diagram" + close ×), scrollable/zoomable canvas (zoom controls: − / 100% / + / Reset; 100→150→200%), source toggle ("View diagram source"), caption shown, and pinch-zoom allowed natively. Background `--surface`; SVG themes match the active app theme.
- Diagram colors follow `mermaidTheme.ts`: dark mode uses slate node fills `#1A2338`, borders indigo `#4F46E5`, light text `#F1F5F9`, muted lines `#94A3B8`; light mode uses warm `#F3F1EB` fills, same indigo borders, dark text `#0F172A`. No dark-on-dark or light-on-light nodes.

#### Module TOC (`TocSheet`)
- Trigger: "Contents" icon button in the module top header (visible when ≥ 2 headings).
- Full-screen sheet on mobile (max-w-md side sheet/dialog on desktop): title "On this page", scrollable list of H2 (weight 600) with indented H3 (muted, 14px), each row ≥ 44px; clicking scrolls to heading, closes sheet, and moves focus to heading. Active section not required (Could); optional highlight based on scroll position.
- Empty TOC → button hidden.

### 5.10 Quiz Components

- **Launcher step cards:** subject card picker (5 cards with code + name + progress) → module picker (5 rows with completion ticks) → mode segmented control with description text below (changes per mode) → big primary **Start quiz** button; disabled reason text appears directly under it when blocked (offline/no key/missing selection).
- **Session header:** back icon (opens quit confirm), center "MCQ · 5 questions" + module short title, right empty or "Quit" text button (desktop). Below: 6px progress segments or bar + "Question 2 of 5".
- **MCQ question card:** question number overline + topic chip; question prose (AI Markdown variant); 4 options as full-width radio cards (min-height 56px, letter badge A–D, text, 12px radius, 1px border). Selected: indigo border + tint. After Submit: correct option turns emerald tint with ✓ "Correct answer"; chosen wrong turns rose tint with ✕ "Your answer"; other options dim; explanation card appears below with "Why" overline + explanation Markdown + syllabus topic tag; primary button changes to "Next question" (or "See results" on last).
- **Math card:** problem card + "Hint" ghost button (reveals `:::formula`-like tinted hint box); "Your working (optional)" textarea; "Final answer" single-line input with optional unit suffix shown beside it; Submit button; after grading shows verdict banner (✓ Correct / ◐ Partially correct / ✕ Incorrect + score `4/5`), feedback, step review list (ok/partial/missing icons), and collapsible "Model solution".
- **Viva card:** question card with marks chip (`5 marks`); textarea with counter `0/6000` (min 20 chars before Submit enables); Submit; result shows score ring/number `4/5`, verdict, "What went well" list (emerald checks), "Missing points" chips (rose), structure tips, and "Model answer" collapsible section.
- **Grading loading state:** Submit button becomes "Grading…" spinner; answer fields disabled but visible; cancel not needed (short).
- **Results screen:** large score ring (e.g., `4/5`), headline ("Nice work!" / "Keep practising" / "Almost there" based on percentage; neutral and supportive), percentage, weak-topic chips, per-question review list (question preview, your answer vs correct, explanation), primary "Try again" (new questions) + secondary "Back to module" + ghost "New quiz". Disclaimer line: "AI-generated practice — verify with your notes/textbook."
- **Recent attempts list (launcher):** rows with mode icon (MCQ/Math/Viva), module title, score `4/5`, relative date ("2 days ago"); tap opens attempt summary? (no stored details in v1 — non-interactive row; optional delete/clear history button at section header).

### 5.11 Project-II Components

- **Hub header card:** eyebrow `BCA68120 · Project-II · 2 credits`, editable project title inline (placeholder "Untitled project"), subtitle problem statement (line-clamped 2 lines or empty hint "Add your problem statement in Overview"), milestone progress bar + `4 of 13 milestones`, CO reference collapsible ("Course outcomes CO1–CO4").
- **Tab bar:** Overview · Milestones · Work Log · Expenses · Viva Prep. Mobile: horizontally scrollable pill tabs (44px tall, active pill accent tint) or 2-row grid; desktop: underline tabs. Persisted via `?tab=`.
- **Overview:** card sections with labels above inputs; team member rows (name, role, contribution) with remove icon; "Add member" secondary button; tag inputs for objectives and tech stack; link fields for repo/demo with URL validation hint; budget field (₹ prefix).
- **Milestone row:** checkbox-style status control (cycles todo→doing→done with icon+label), title (strikethrough when done, muted), CO chips, due date chip (rose "Overdue · 12 Dec" when past), expand chevron revealing notes textarea + delete (ghost danger) ; add-milestone inline form at bottom (title, CO chips multi-select, optional due date).
- **Work log / expenses:** list of compact cards with date, summary, optional duration/amount right-aligned; add forms at top or bottom; totals row ("Total logged: 14 h 30 m · Total spent: ₹2,450 of ₹5,000 budget"). Currency formatted Indian style (`₹2,450`).
- **Viva Prep:** mode cards — "Question bank" (static offline kit with expandable answers/tips) and "AI Viva Simulator" (needs key). Simulator: round selector chips (Overview / Tech Deep-Dive / Design & Methodology / Testing / Future Scope / CO-based), "Ask me a question" primary button → question card with "Why examiners ask this" hidden until answer submitted? (show after answering) → textarea → "Submit answer" → graded feedback (score /5, what went well, missing points, model answer, follow-up tip) → "Next question". History list below with date, round, score, question preview.

### 5.12 Settings & Global Components

- **Settings layout:** single column of section cards with H2 section titles and short descriptions; each row is either full-width or label-left/control-right on `sm+`. Sections: AI Quizzer, Model, Appearance, Data & backups, App, About & disclaimers. No nested tabs.
- **Key management card states:** empty (input + show/hide + remember checkbox + Save + Test connection disabled until text) → saved (masked hint row + "Replace key" secondary + "Remove" ghost danger + "Test connection" secondary + status inline success "✓ Connected to gemini-2.5-flash" or mapped error) → testing (button loading).
- **Data rows:** Export data (secondary button), Import data (file input styled as secondary button + selected file name), Reset progress / Clear quiz history / Clear Project-II data / Clear all app data (danger text buttons opening confirm dialogs). Export/import helper text explains the API key is never exported.
- **ThemeToggle:** icon button cycling or opening small menu (Dark / Light / System) — recommended a simple 3-choice segmented control in Settings and a single icon button in the header/sidebar that toggles dark↔light (long-press/menu not needed; System lives in Settings). Icon: `Moon` in dark (aria-label "Switch to light theme"), `Sun` in light.
- **Version/about block:** app version, build date, "Unofficial study aid — not affiliated with Brainware University", "Content generated against the 2024 syllabus; verify with official syllabus and textbooks", privacy summary link/section.

---
## 6. Page-by-Page Design

### 6.1 Home (`/`)

```text
┌─────────────────────────────────────┐
│ BCA Sem-6 Hub                  [☾]  │  TopHeader (brand title + theme toggle)
├─────────────────────────────────────┤
│ ┌─────────────────────────────────┐ │
│ │   ◯ 8/25    Overall progress    │ │  Hero progress card
│ │   modules   32%                 │ │
│ │   [▸ Continue studying]      ]  │ │  → first incomplete module / last visited
│ │   [ Practice quiz ]  [ Project ]│ │  Secondary quick-action pills/buttons
│ └─────────────────────────────────┘ │
│                                     │
│ ┌ Install card (dismissible) ─────┐ │  only when installable & not dismissed
│ │ [icon] Install BCA Sem-6 Hub    │ │
│ │ Add to home screen for offline. │ │
│ │            [Install]  [Not now] │ │
│ └─────────────────────────────────┘ │
│                                     │
│ SUBJECTS · 5                        │  Overline (muted)
│ ┌─────────────────────────────────┐ │
│ │ [BCA60116] [Major]       4 cr   │ │
│ │ E-Commerce Technologies         │ │
│ │ ▓▓▓▓▓▓░░░░  3 of 5 modules      │ │
│ │ Next: M4 Mobile Commerce     ›  │ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │ [BCA60117] [Major]       2 cr   │ │
│ │ Cyber Security                  │ │
│ │ ▓▓░░░░░░░░  1 of 5 modules      │ │
│ │ Next: M2 Operational & …     ›  │ │
│ └─────────────────────────────────┘ │
│  … BCA60118, BCA60119, BCA60206 …   │
│                                     │
│ PROJECT-II                          │
│ ┌─────────────────────────────────┐ │
│ │ [BCA68120] [Major]       2 cr   │ │
│ │ Project-II workspace            │ │
│ │ ▓▓▓░░░░░░░  4 of 13 milestones  │ │
│ │ Open Project Hub             ›  │ │
│ └─────────────────────────────────┘ │
├─────────────────────────────────────┤
│  Subjects   AI Quiz   Project  ⚙   │
└─────────────────────────────────────┘
```

- **Behavior:** "Continue studying" picks the first incomplete module in curriculum order, or the last visited module when all 25 are complete. Quick action "Practice quiz" → `/quiz`; "Project" → `/project`.
- **All complete:** hero ring turns emerald, label "25/25 modules complete", subtle banner "You've covered every module 🎉 — keep it sharp with a quiz." Continue becomes "Revise a module".
- **Order:** curriculum order for the 5 theory subjects, Project-II card separate at the bottom.
- **Desktop (`md+`):** hero spans full content width; subject cards in a 2-column grid; Project card full width; sidebar replaces bottom nav/header brand.
- **Motion:** progress ring fills once on mount (unless reduced motion); no other animation.

### 6.2 Subject (`/subject/:code`)

```text
┌─────────────────────────────────────┐
│ ←  BCA60116                         │
├─────────────────────────────────────┤
│ [BCA60116] [Major] · 4 credits      │
│ E-Commerce Technologies             │  H1
│ 60 contact hours · CIA 40 + ESE 60  │  metadata row (muted)
│                                     │
│ ┌ Course outcomes (COs)        ▾ ┐ │  collapsible, open by default? collapsed on mobile
│ │ CO1 — Define … (K1, K2, K3)    │ │
│ │ CO2 — …                        │ │
│ └─────────────────────────────────┘ │
│                                     │
│ MODULES · 3/5 complete              │
│ ┌─────────────────────────────────┐ │
│ │ 1  Introduction to E-Commerce   │ │
│ │    12H · CO1 · K1–K3   [✓ Done] │ │
│ ├─────────────────────────────────┤ │
│ │ 2  E-Commerce Technologies …    │ │
│ │    12H · CO1 CO2   [○ Read]  ›  │ │
│ ├─────────────────────────────────┤ │
│ │ 3  E-Security   [✓ Completed]   │ │
│ │  …                              │ │
│ └─────────────────────────────────┘ │
│                                     │
│ CO ↔ MODULE MAPPING                 │
│ ┌─────────────────────────────────┐ │
│ │ CO1  M1, M2          K1 K2 K3   │ │  table on sm+, stacked cards on phone
│ │ CO2  M2              K2 K6      │ │
│ └─────────────────────────────────┘ │
│                                     │
│ ┌ Text & reference books       ▸ ┐ │  collapsible, closed by default
│ └─────────────────────────────────┘ │
├─────────────────────────────────────┤
│  Subjects   AI Quiz   Project  ⚙   │
└─────────────────────────────────────┘
```

- Module rows: full-row links ≥ 64px tall; number in a 32px rounded square (completed = emerald check icon; incomplete = neutral surface with number); title 2 lines max; chips row; right chevron. Completed rows keep full contrast and remain tappable; status is icon + text.
- **Behavior:** tapping module → `/subject/:code/module/:n`. CO card uses native `<details>` styled as a card. Books list shows title, author, publisher/edition; collapsed by default to reduce scroll.
- **Desktop:** module list + right-side "At a glance" summary? Keep single column `max-w-3xl` for consistency; CO table displays as real table with 3 columns (CO, Modules, Bloom).
- Unknown code → NotFound page.

### 6.3 Module Study Page (`/subject/:code/module/:n`)

```text
┌─────────────────────────────────────┐
│ ▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ 3px reading progress (fixed top)
│ ←  Module 3 of 5               [≡]  │ TopHeader: back / title / Contents
├─────────────────────────────────────┤
│ BCA60117 · Module 3 of 5            │ overline (muted)
│ Cryptography                        │ H1 (from curriculum; markdown H1 skipped)
│ [7H] [CO3] [K2 · K6]   [3/5]        │ meta chips row (wrap)
│ [ ✓ Mark complete ]   ~12 min read  │ completion toggle + estimate
│                                     │
│ ── rendered Markdown content ──    │
│                                     │
│ ## 0. Syllabus Map                  │
│  ☐ Historical perspectives …        │
│  ☐ Hash functions …                 │
│                                     │
│ ## 1. Simple Overview               │
│ Paragraph text at 17px/1.75 …       │
│                                     │
│ ┌ ▌ Σ Formula ──────── RSA keys ─┐ │ callout
│ │ $$ n = p × q … $$               │ │
│ └─────────────────────────────────┘ │
│                                     │
│ ## 3. Diagrams                      │
│ ┌─────────────────────────────────┐ │
│ │        [ Mermaid SVG ]          │ │
│ │      [⤢ Tap to expand]          │ │
│ └─────────────────────────────────┘ │
│ **Figure 1. RSA signing flow.**     │
│                                     │
│ ### Worked Example 4.1              │
│ **Step 1.** … math …                │
│                                     │
│ ┌ Q1 · RSA encryption (5 marks) ─┐ │ exercise card
│ │ Encrypt m = 65 …                │ │
│ │ [▸ Show answer]                 │ │  native details
│ └─────────────────────────────────┘ │
│                                     │
│ … §5 Exam Focus, §6 Quick Revision, │
│   §7 Practice Questions …           │
│                                     │
│ ┌ Previous ← M2 │ Next → M4 ┐       │ prev/next card links
│ [ ✓ Mark complete ]                 │ inline end-of-module CTA
│                                     │
│                      ( ✦ Quiz me )  │ FAB above bottom nav
├─────────────────────────────────────┤
│  Subjects   AI Quiz   Project  ⚙   │
└─────────────────────────────────────┘
```

- **Loading state:** header metadata (from curriculum) renders instantly; content area shows skeleton (3 text blocks + diagram placeholder). No full-page spinner.
- **Top header:** title is "Module N of 5"; right icon opens TOC sheet (hidden if < 2 headings). Back goes to subject page (or history back). Page title in browser tab: `Module 3: Cryptography · BCA Sem-6 Hub`.
- **Completion:** pressing "Mark complete" → button morphs to emerald tinted "✓ Completed", toast "Marked complete · 8 of 25", progress updates on Home/Subject. Press again → confirm-free toggle back to "Mark complete" + toast "Marked as not complete". At end of module, a completion CTA appears above prev/next.
- **Prev/next:** two equal cards side by side on `sm+`, stacked on mobile; disabled/hidden at boundaries (first module: only Next; last module: Previous + "Back to subject").
- **FAB:** as described in 4.1; opens mode chooser sheet → navigates to quiz session. Hidden while a dialog is open.
- **Print (Should):** top-right overflow not needed; a small ghost "Print" text button near end CTA opens all answers and prints clean light layout.

### 6.4 AI Quiz Launcher (`/quiz`)

```text
┌─────────────────────────────────────┐
│ AI Quiz                             │
├─────────────────────────────────────┤
│ ┌ ApiKeyBanner ───────────────────┐ │
│ │ 🔑 Key saved (AIza…4f2c)  Manage│ │  or "Add your Gemini API key…" + Open Settings
│ └─────────────────────────────────┘ │
│                                     │
│ 1 · SUBJECT                         │
│ ┌───────────────┐ ┌───────────────┐ │
│ │[BCA60116]     │ │[BCA60117]     │ │  selectable cards (2-col grid)
│ │E-Commerce     │ │Cyber Security │ │  selected = indigo border + tint
│ │3/5 modules    │ │1/5 modules    │ │
│ └───────────────┘ └───────────────┘ │
│ … remaining subjects …              │
│                                     │
│ 2 · MODULE                          │
│ [M1] [M2] [M3 ✓] [M4] [M5]          │  pill/chip picker with titles in helper line
│ Selected: M3 · Cryptography         │
│                                     │
│ 3 · MODE                            │
│ [  MCQ  |  Math  |  Viva  ]         │  segmented control
│ Five multiple-choice questions with │
│ instant explanations.               │  one-line description changes with mode
│                                     │
│ [        Start quiz →        ]      │  primary, full width
│ (Add an API key to start.)          │  visible reason when disabled
│                                     │
│ RECENT ATTEMPTS            Clear    │
│ ┌─────────────────────────────────┐ │
│ │ MCQ · Cyber Security M3   4/5   │ │
│ │ 2 days ago                      │ │
│ └─────────────────────────────────┘ │
│ … empty state if none …             │
├─────────────────────────────────────┤
│  Subjects   AI Quiz   Project  ⚙   │
└─────────────────────────────────────┘
```

- **Behavior:** preselects last visited or first incomplete module when navigated from a module (query params `/quiz?subject=BCA60117&module=3&mode=mcq`); "Start quiz" → `/quiz/BCA60117/3?mode=mcq`.
- If offline: key banner stays, Start button shows disabled reason "You're offline — AI quizzes need internet." Subject/module/mode selection remains interactive.
- If no key: Start shows "Add an API key in Settings to start." with inline link; static module exercises remain available from Module page (mention in helper text).
- **Desktop:** subject picker 3 columns; launcher constrained to `max-w-3xl`; recent attempts table-like rows.

### 6.5 Quiz Session (`/quiz/:code/:n?mode=…`)

```text
┌─────────────────────────────────────┐
│ ✕  MCQ · Question 2 of 5            │  session top bar (back = quit confirm)
│ ▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ progress bar
├─────────────────────────────────────┤
│ [Cyber Security · M3 · Cryptography]│ context chip (muted)
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ QUESTION 2 · RSA encryption     │ │ overline + topic chip (after grading)
│ │                                 │ │
│ │ Which key is used to decrypt a  │ │ question (AI Markdown/KaTeX)
│ │ message encrypted with RSA?     │ │
│ │                                 │ │
│ │ ┌ (A) Sender's public key    ┐  │ │ option card
│ │ └────────────────────────────┘  │ │
│ │ ┌ (B) Receiver's private key ┐  │ │ ← selected: indigo border+tint
│ │ └────────────────────────────┘  │ │
│ │ ┌ (C) Sender's private key   ┐  │ │
│ │ └────────────────────────────┘  │ │
│ │ ┌ (D) Receiver's public key  ┐  │ │
│ │ └────────────────────────────┘  │ │
│ └─────────────────────────────────┘ │
│                                     │
│ [        Submit answer        ]     │  primary, full width, disabled until selection
├─────────────────────────────────────┤
│  (no bottom nav during quiz)        │  bottom nav hidden in quiz session
└─────────────────────────────────────┘
```

**After submitting an MCQ:**
- Correct option: emerald tint + ✓ "Correct answer"; if the student's choice was wrong: rose tint + ✕ "Your answer"; others fade to 65% opacity.
- Explanation card slides/fades in below the options: "Why" overline, explanation (AI Markdown), topic chip.
- Primary button becomes "Next question →" (or "See results").
- Result region announced politely to screen readers.

**Generating state:** centered content: pulsing indigo orb/spinner (static under reduced motion), title "Building your quiz…", rotating status lines ("Reading module notes…", "Writing questions…", "Checking answers…"), ghost "Cancel" button. Full-screen, no layout jump when content arrives.

**Grading state (Math/Viva):** fields disabled, primary button shows spinner "Grading your answer…".

**Error state:** centered error card with icon, mapped message (see 12.2), Retry primary + Back to module secondary + Settings link for key/model errors.

**Results state:**

```text
┌─────────────────────────────────────┐
│ ✓  Quiz complete                    │
├─────────────────────────────────────┤
│              ╭─────╮                │
│              │ 4/5 │   80%          │ score ring (emerald/accent/rose by band)
│              ╰─────╯                │
│        "Nice work!"                 │
│  [weak topics: RSA keygen] [DLP]    │
│                                     │
│ REVIEW                              │
│ ✓ Q1 correct · preview …      [▾]   │
│ ✕ Q2 incorrect · preview …    [▾]   │  expandable review with explanation
│ ✓ Q3 …                              │
│                                     │
│ [ Try again ]   [ Back to module ]  │
│ AI-generated practice — verify with │
│ your notes/textbook.                │
└─────────────────────────────────────┘
```

- **Leaving mid-quiz:** back button or browser back triggers a confirm dialog: "Quit this quiz? Your current answers won't be saved." Confirm → abort request + leave; Cancel → stay.
- **Bottom nav hidden** during session to avoid accidental exits; results screen has explicit navigation.
- **Math/Viva session** reuse the same header/progress; cards described in 5.10. Math shows both step review and model solution after grading; Viva shows score + missing points + model answer.
- **Desktop:** content column `max-w-2xl` centered; top bar shows "Quit" text button on the right; bottom action stays within the column (not full viewport width).

### 6.6 Search (`/search?q=`)

```text
┌─────────────────────────────────────┐
│ ←  Search                           │
├─────────────────────────────────────┤
│ ┌ 🔍 Search modules and topics    ┐ │  labelled search input (role=search)
│ └─────────────────────────────────┘ │
│ 4 results                           │  aria-live count
│ ┌─────────────────────────────────┐ │
│ │ BCA60117 · Module 3             │ │
│ │ Cryptography                    │ │
│ │ …RSA uses a public key to …     │ │  snippet with match highlighted (subtle amber mark)
│ │ #RSA-Cryptosystem               │ │  matched heading
│ └─────────────────────────────────┘ │
├─────────────────────────────────────┤
│  Subjects   AI Quiz   Project  ⚙   │
└─────────────────────────────────────┘
```

- Entry: search icon button in Home header; `Ctrl/Cmd+K` focuses search on desktop.
- Empty query shows "Browse all modules" (compact list grouped by subject). No results shows empty state with 3 suggested module links (chips).
- Selecting a result opens the module and scrolls to the matched heading (brief highlight flash of the heading, respecting reduced motion), or top of module if no heading.
- Works offline after first load (index precached).

### 6.7 Project-II Hub (`/project`)

```text
┌─────────────────────────────────────┐
│ Project-II                          │
├─────────────────────────────────────┤
│ ┌ Hub header card ────────────────┐ │
│ │ BCA68120 · 2 credits · CO1–CO4  │ │
│ │ [ My Project Title        ✎ ]   │ │ editable inline title input
│ │ Problem statement preview…      │ │
│ │ ▓▓▓░░░░░░░  4 of 13 milestones  │ │
│ └─────────────────────────────────┘ │
│ [Overview] [Milestones] [Work Log]  │ horizontally scrollable pill tabs
│ [Expenses]  [Viva Prep]             │
│                                     │
│  ── tab content ──                  │
│                                     │
│ MILESTONES                          │
│ ┌─────────────────────────────────┐ │
│ │ ✓  Team formation & role charter│ │ done: check emerald, title muted
│ │    CO3 · due 12 Feb             │ │
│ ├─────────────────────────────────┤ │
│ │ ◐  Problem statement & scope    │ │ doing: indigo half-circle
│ │    CO1 · [Overdue · 10 Feb]     │ │ due chip rose when overdue
│ ├─────────────────────────────────┤ │
│ │ ○  Synopsis submission          │ │ todo: neutral circle
│ │    CO4 · due 20 Feb         ▾   │ │ expand → notes textarea + delete
│ └─────────────────────────────────┘ │
│ [+ Add milestone]                   │
├─────────────────────────────────────┤
│  Subjects   AI Quiz   Project  ⚙   │
└─────────────────────────────────────┘
```

- **Saving:** debounced auto-save; tiny "Saving…" → "Saved ✓" caption near the hub header (aria-live polite, not noisy) or only a toast on failure. Text edits survive reload.
- **Empty project:** placeholder title "Untitled project" (muted, editable), hint card in Overview: "Start with your title and problem statement — everything stays on this device."
- **Milestones:** defaults pre-populated on first visit; status cycles todo → doing → done (checkbox-like button with 44px hit area); notes expand/collapse; add form inline card with title, CO chips (multi-select, optional), due date native date picker. Delete asks confirm only if notes exist (or always confirm lightweight).
- **Work Log:** "Add entry" opens inline form card (date defaults today, optional minutes, Done, Blockers, Next); list newest first; edit/delete icons.
- **Expenses:** summary row (Total spent, Budget remaining), add form (date, item, category select, amount ₹), rows grouped or flat newest first; delete.
- **Viva Prep:** static question bank accordion + AI Viva Simulator card as in 5.11. If no key → simulator card shows muted lock/info state with "Add key in Settings" link; question bank remains fully usable offline.
- **Desktop:** tabs become underline tabs across the top; Overview two-column field layout where natural; lists same width.

### 6.8 Settings (`/settings`)

```text
┌─────────────────────────────────────┐
│ Settings                            │
├─────────────────────────────────────┤
│ AI QUIZZER · GEMINI API KEY         │
│ ┌─────────────────────────────────┐ │
│ │ Saved key: AIza…4f2c  [Replace] │ │  or empty state input
│ │ ● Remembered on this device     │ │
│ │ [ Test connection ]  [ Remove ] │ │
│ │ ✓ Connected to gemini-2.5-flash │ │
│ │                                 │ │
│ │ Your key stays in this browser  │ │  privacy note (surface-2 box, shield icon)
│ │ and is sent only to Google's    │ │
│ │ Gemini API. It is not encrypted │ │
│ │ — don't use it on shared devices│ │
│ │ Create/restrict key ↗           │ │
│ └─────────────────────────────────┘ │
│                                     │
│ MODEL                               │
│ [ gemini-2.5-flash            ▾ ]   │
│ Custom model ID (optional): [    ]  │
│                                     │
│ APPEARANCE                          │
│ Theme   [ Dark | Light | System ]   │
│ Text    [ 100% | 110% | 125% ]      │
│                                     │
│ DATA & BACKUPS                      │
│ [ Export data ]  [ Import data ]    │
│ Reset progress                      │  danger text row
│ Clear quiz history                  │
│ Clear Project-II data               │
│ Clear all app data                  │  danger text row
│ API key is never included in exports│
│                                     │
│ APP                                 │
│ Install app / iOS instructions      │
│ Offline: all notes work offline     │
│ Version 1.0.0 · build date          │
│                                     │
│ ABOUT & DISCLAIMERS                 │
│ Unofficial study aid … full text    │
├─────────────────────────────────────┤
│  Subjects   AI Quiz   Project  ⚙   │
└─────────────────────────────────────┘
```

- **Key entry (empty):** password input with eye toggle, "Remember on this device" checkbox (default on, helper: "Unchecked: kept only until you close this tab"), primary Save, secondary Test connection. Helper below: "Stored only in this browser. Never sent to any server except Google's Gemini API."
- **Saved key:** never displays the full key or prefills the field; masked hint + Replace reveals the entry form; Remove opens confirm dialog ("Remove API key? AI quizzes won't work until you add one again.").
- **Test connection:** button busy "Testing…" → inline result row: emerald ✓ "Connected · gemini-2.5-flash" or rose error with mapped message; no toast needed.
- **Destructive actions:** confirmation dialog with explicit verb button ("Reset progress", "Clear all data"); clear-all requires typing/checking? Simple two-step: dialog warns export is recommended + checkbox "I understand this deletes my local progress, project data, and API key" before enabling the danger button.
- **System theme option:** resolves live with `prefers-color-scheme` and updates without reload.
- **Desktop:** still a single readable column (`max-w-2xl`), section cards with comfortable spacing.

### 6.9 NotFound (`*`)

Centered card on `--bg`: compass/route icon in tinted circle, H1 "Page not found", one-liner "That link doesn't match any subject or module.", primary "Go to Subjects", ghost "Open AI Quiz". Header/back hidden; bottom nav stays so users can leave.

---
## 7. Content Presentation Style Guide

How authored module Markdown should look when rendered (reference for content authors and the renderer):

```text
┌───────────────────────────────────────────────────────────┐
│ BCA60117 · CO3 · 7H · K2 K6            [✓ Mark complete]  │  page header (from curriculum)
│                                                           │
│ Cryptography                                              │  H1 30px/700
│                                                           │
│ ## 0. Syllabus Map                                        │  H2 22px/700, top rule space
│  ☐ Historical perspectives and cryptography in practice   │  read-only checkboxes, muted
│  ☐ Hashing functions, symmetric and asymmetric encryption │
│                                                           │
│ ## 1. Simple Overview                                     │
│ Cryptography is the practice of protecting information…   │  body 17px/1.75, --fg
│                                                           │
│ ### 2.1 Symmetric Encryption                              │  H3 18px/600
│ Definition callout, paragraphs, bullet lists, comparison  │
│ tables with header rows, all inside the 68ch measure.     │
│                                                           │
│ ┌ ▌ Σ Formula ─────────── RSA key generation ──────────┐  │  amber callout
│ │ n = p × q, φ(n) = (p−1)(q−1), e·d ≡ 1 (mod φ(n))      │  │
│ └──────────────────────────────────────────────────────┘  │
│                                                           │
│ ┌──────────────────────────────────────────────────────┐  │
│ │               [ Mermaid diagram, themed ]            │  │  card, scrollable, expandable
│ │                 [⤢ Tap to expand]                    │  │
│ └──────────────────────────────────────────────────────┘  │
│ **Figure 2. RSA digital signature flow.** Signing uses the│  caption 14px muted, centered
│ sender's private key; verification uses the public key.   │
│                                                           │
│ ┌ Q1 · RSA encryption (5 marks) ───────────────────────┐  │
│ │ Encrypt m = 65 using p = 61, q = 53, e = 17.          │  │  exercise card
│ │ [ ▸ Show answer ]                                     │  │
│ └──────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────┘
```

**Rules that affect the look:**
- Exactly one H1 per page (page header). The leading `# Module …` line in Markdown files is validated but **not re-rendered** (the renderer strips the leading H1 on ModulePage).
- H2 sections always start with generous top spacing; authored H2s match §0–§7 in the plan.
- Bold is used for key terms and step labels ("**Step 1 — Modulus.**"), not whole paragraphs. Links are `--accent` with underline on hover.
- Lists: comfortable 0.5rem gap between items; nested lists indent 1.25rem; checklists render as non-interactive boxes (Syllabus Map only).
- Every Mermaid diagram is followed by a visible caption; every diagram has an accessible name. No diagram renders unthemed.
- Comparisons use tables with header rows; wide tables scroll inside their card.
- Worked examples use numbered bold steps with display math on its own line; final answers are visually clear (bold or `\boxed{}`), followed by a short interpretation.
- Quick Revision section uses compact bullets inside a subtle `--surface` card? Keep standard prose + one formula callout; no special wrapper required.
- Enrichment boxes use indigo `exam-tip` callouts; warnings/mistakes use rose `warning` callouts.

---

## 8. Interaction & State Behavior

### 8.1 First-Time Experience
1. Open app → dark Home shell (no onboarding carousel, no login wall). Progress ring 0/25, subject cards ready.
2. Content is immediately usable offline after load; no API key needed.
3. Optional cues: Install card on Home (dismissible) and ApiKeyBanner on `/quiz`.
4. First visit to Settings → About shows disclaimers; first AI action without key shows friendly banner + "Open Settings" button.
5. After saving a key, Test connection is encouraged but optional; Start quiz remains enabled with a saved key (errors surface in session).

### 8.2 Core Study Flow
`Home → Subject → Module → read → expand answer → mark complete → Next module`.
- Marking complete gives immediate visual + toast feedback and updates all progress indicators (Home ring, subject bar, sidebar? no sidebar progress) without reload.
- "Continue studying" always resolves to: first incomplete module in curriculum order (theory subjects only), else last visited module (any).
- `lastVisited` updates on module open (debounced); it never overrides the completion-based "next module" logic until all are complete.
- Back navigation returns to the subject scrolled position if browser restores it; route change to a new page starts at top.

### 8.3 Quiz State Machine

```text
Launcher ──Start──▶ [validate: key? online?] ──no──▶ inline reason (stays)
                         │ yes
                         ▼
                   Generating ──Cancel/Back──▶ Launcher (abort, confirm if needed)
                         │ success                 │ error
                         ▼                         ▼
                      Active ◀──Next──┐         Error card ──Retry──▶ Generating
                         │            │
                   Submit (MCQ) ──────┘ (show feedback → Next)
                   Submit (Math/Viva) ─▶ Grading ──▶ Feedback/Result ──▶ Results
                                                                          │
                                                    Try again ─▶ Generating│
                                                    Back to module ─▶ Module│
```

- **MCQ:** Submit disabled until an option is selected; after submit, option changes are locked; Next advances; final Next → Results. No network calls after generation.
- **Math:** Final answer required; working optional; Hint toggles locally (no network); Submit → deterministic check; if exact/normalized match or numeric within tolerance and no working provided? → local "Correct" + model steps (zero grader call). Otherwise → Grader call → feedback + model solution.
- **Viva:** Textarea requires ≥ 20 non-whitespace characters; counter shows `n/6000`; Submit → Grader call → feedback + model answer.
- **Quit confirmation:** any back/close while state ∈ {Generating, Active, Grading} asks "Quit this quiz?"; on confirm: abort in-flight request, discard session, navigate back; no attempt recorded.
- **Attempt recording:** exactly once when Results mounts for completed quizzes (not on retries/errors).
- **Retry semantics:** Retry after error repeats the failed step with same parameters; "Try again" from Results starts a brand-new generation (new questions) and resets progress.
- **Double-submit protection:** primary action disables while request in flight; Enter key in inputs submits only when valid and not busy.

### 8.4 Settings & Data Flows
- **Save key:** validates non-empty + basic format; writes to storage per Remember checkbox; clear input from state; switch card to saved view with masked hint; toast "API key saved".
- **Replace key:** reveals empty password field + Save/Cancel; old key stays active until Save succeeds.
- **Test connection:** uses currently saved key (or typed key in the entry form) + selected model; inline loading → success/error; never logs the key.
- **Theme:** applies instantly via `data-theme`; dark/light header toggle switches between dark and light (choosing System only in Settings); persistence across reloads with no flash.
- **Font scale:** applies instantly via root font-size; layout reflows; values persist.
- **Export:** immediately downloads `bca6-backup-YYYY-MM-DD.json`; toast "Backup downloaded"; key excluded.
- **Import:** pick file → parse/validate → dialog summarizing counts (e.g., "3 modules complete · 2 quiz attempts · 1 project") → Replace (danger-ish primary) / Cancel; success toast; failure shows inline error, existing data untouched.
- **Reset actions:** confirm dialog → execute → toast + UI reflects defaults immediately. "Clear all app data" returns to first-run state (dark theme, no key, 0/25) and reloads.

### 8.5 Project-II Interactions
- Every text field saves on blur/debounce (400ms); status caption near header shows "Saving…" → "Saved".
- Milestone status toggle is one tap (44px), cycles states, updates progress on Hub header and Home card; due dates compare against local today; overdue chip appears live on load.
- Add/edit/delete rows operate inline without page reload; delete shows undo toast where feasible (milestones/expense/log rows) or confirm for larger blocks.
- Viva simulator follows the same generate → answer → grade → next loop as quiz; each completed item appended to history; history row expands to show feedback.
- Leaving `/project` never loses data (debounce flushed on blur/route change).

### 8.6 Keyboard, Gesture & Shortcut Behavior
- **Keyboard:** all controls reachable in DOM order; logical focus order (skip link → header → main → nav/sidebar); Enter/Space activate; radio/segmented controls support arrow keys; native `<details>` toggled with Enter/Space; Escape closes dialogs/sheets and restores focus; focus visible everywhere.
- **Shortcuts (desktop, optional):** `Ctrl/Cmd+K` → Search; `/` focuses search when not typing; no single-letter shortcuts in inputs or quiz.
- **Touch:** no swipe-only actions; horizontal scrolling regions scroll natively; pinch-zoom allowed; no pull-to-refresh hijacking; long-press context menus not required.
- **Scroll locking:** dialogs/sheets/full-screen quiz generation lock body scroll; unlock on close; iOS-safe.
- **Avoid accidental exits:** quiz session hides bottom nav and confirms quit; unsaved changes don't exist elsewhere due to auto-save.

### 8.7 Online/Offline Transitions
- Online → offline: OfflineBanner appears under header; AI Start/Submit/Retry show offline reason; content/Project/Settings unaffected.
- Offline → online: banner disappears; toast "Back online"; retry buttons re-enable automatically (no auto-resend of failed AI calls).
- App update available: UpdateToast appears; dismissed stays until next session; Update reloads to new version (confirm if quiz in progress).

---

## 9. Theming

| Setting | Behavior |
|---|---|
| **Dark (default)** | Applied when no preference exists; `:root` tokens dark; `color-scheme: dark`; Mermaid dark theme. |
| **Light** | `html[data-theme="light"]`; warm paper background with white cards; `color-scheme: light`; Mermaid light theme. |
| **System** | Resolves via `prefers-color-scheme`, listens for live OS changes, stores `system`, updates `data-theme` accordingly without reload. |

- **No flash:** an external `/theme-init.js` runs synchronously in `<head>` before first paint, reading the stored theme and setting `data-theme="light"` only when needed; default markup renders dark immediately.
- **Instant switch:** color tokens change immediately; Mermaid diagrams re-render with matching theme variables (skeleton/previous SVG shown briefly or fade-in); KaTeX unaffected.
- **Status bar/browser chrome:** `<meta name="theme-color">` values follow the active theme (`#0B0F19` dark, `#FAF9F6` light), including `media` variants for system mode.
- **Persisted:** theme and font scale stored with settings; cross-tab sync applies changes live (Should).
- **Images/icons:** all UI icons are currentColor SVGs so they adapt automatically; PNG PWA icons use the fixed indigo brand mark.

---
## 10. Accessibility & Inclusive Design

- **Target:** WCAG 2.2 AA. Accessibility is part of the visual design, not an add-on.
- **Perceivable:** verified contrast tokens (text ≥ 4.5:1, UI/focus ≥ 3:1); status always has icon + text + color; diagrams have accessible names/descriptions and captions; tables have header rows; decorative elements are `aria-hidden`.
- **Operable:** every interactive element ≥ 44×44px with visible focus ring; full keyboard operation; no keyboard traps; dialogs trap focus intentionally and restore on close; skip-to-content link; no time limits on quizzes; pinch-zoom and 200% text zoom supported; reduced-motion honored.
- **Understandable:** plain-language labels and errors; destructive actions confirm with explicit verbs; consistent navigation and placement; errors describe how to fix; inputs have persistent labels, hints, and error associations (`aria-describedby`, `aria-invalid`); page titles update per route.
- **Robust:** semantic HTML first (header/nav/main/section/aside/details/summary/fieldset/legend/button/a), ARIA only where needed (`aria-current`, `aria-expanded`, `aria-live`, `role="progressbar"`, `role="radiogroup"`); route changes announced via polite live region; quiz feedback and save status announced without stealing focus.
- **Screen reader flow examples:**
  - Module completion button: "Mark complete, button, not pressed" → press → "Completed, button, pressed" + live "Marked complete. 8 of 25 modules." Progress bar updates with aria-valuenow.
  - MCQ: fieldset legend reads the question, radios announce options, after submit a polite live region reads "Correct. [explanation]." and focus moves to the feedback heading or Next button.
  - Diagram: wrapper announces "Diagram: RSA signing flow. Button: Tap to expand."; modal announces "Diagram: RSA signing flow, dialog."
- **Cognitive load:** one primary action per view; consistent button placement; optional hints in quizzes; explanations always available; auto-save removes "did I save?" anxiety; no timers/streaks guilt.
- **Font scale & reflow:** 100/110/125% in-app scaling plus 200% browser zoom and 320px width reflow with no loss of function (wide tables/diagrams/code scroll inside labeled regions).

---

## 11. PWA, Install & Offline Experience

- **Install:** Install card on Home/Settings (Chromium native prompt) or iOS Share → Add to Home Screen instructions. In standalone mode the app fills the screen with safe-area padding, brand splash (`#0B0F19`), and no browser chrome. Install card is hidden once installed.
- **Offline ready:** after first load and service-worker activation, show a one-time toast "Ready to study offline". From then on, airplane mode still allows: Home, subjects, all 25 modules (notes, KaTeX math, Mermaid diagrams, fonts), TOC, exercises, search, Project Hub, Settings, export. Only AI features require network and show an explicit offline state with retry instructions.
- **Offline banner:** persistent slim amber strip under header while offline; disappears automatically on reconnect with "Back online" toast.
- **Update experience:** when a new deployment is cached, a persistent toast says "A new version is ready" with primary **Update** and ghost **Later**. Update reloads into the new version; if a quiz is in progress, a confirm warns that the quiz will be lost. No silent reload mid-quiz.
- **Storage resilience:** if the browser blocks storage/private mode or quota fails, show a dismissible warning card ("Progress won't be saved in this browser mode") rather than failing silently; encourage Export in Settings. No visible behavior change otherwise.
- **No network chrome beyond PWA:** no cookies prompt, no analytics banner, no account screens.

---

## 12. Copy & Microcopy Guidelines

### 12.1 Voice Checklist
- Short, concrete, respectful; second person ("you"); no blame ("Your answer is incorrect", not "You failed").
- Explain what happened + what to do next in one line each.
- Use `₹` / `INR` for money, `·` as a subtle separator, sentence case for headings/buttons (Title Case only for proper nouns), Indian English spelling ("organisational", "recognise" or keep consistent per glossary).
- Avoid jargon in UI copy; academic terms belong in content and are defined there.

### 12.2 Key Messages

| Context | Copy |
|---|---|
| No API key banner | "Add your Gemini API key to start practicing. It stays in this browser." Button: "Open Settings" |
| Key saved (remembered) | "Key saved · remembered on this device · AIza…4f2c" |
| Key saved (session) | "Key saved · this session only · AIza…4f2c" |
| Test success | "✓ Connected to gemini-2.5-flash" |
| Test failure | Mapped message (e.g., "That API key was rejected. Check the key in Settings and try again.") |
| Offline banner | "You're offline — notes and diagrams still work." |
| Back online toast | "Back online" |
| Offline quiz start | "You're offline. AI quizzes need internet — notes and diagrams still work." |
| Marked complete | "Marked complete · 8 of 25 modules" |
| Unmarked | "Marked as not complete" |
| Quiz quit confirm | Title: "Quit this quiz?" · Body: "Your current answers won't be saved." · Buttons: "Keep studying" / "Quit quiz" |
| Quiz generating | "Building your quiz…" / "Reading module notes…" / "Writing questions…" / "Checking answers…" |
| MCQ correct | "✓ Correct" + explanation + topic chip |
| MCQ incorrect | "✕ Incorrect · Correct answer: B" + explanation |
| Math verdict | "✓ Correct · 5/5" / "◐ Partially correct · 3/5" / "✕ Incorrect · 1/5" |
| Viva score | "4 out of 5" + "What went well" / "Missing points" / "Model answer" |
| Results headline | ≥ 80%: "Nice work!" · 50–79%: "Almost there" · < 50%: "Keep practising" |
| AI disclaimer | "AI-generated practice — verify with your notes/textbook." |
| Empty quiz history | "No practice attempts yet. Pick a module and try 5 quick MCQs." |
| No search results | "No matches for “xyz”. Try a module title or topic." |
| Export toast | "Backup downloaded. Your API key was not included." |
| Import summary | "This backup has 3 completed modules, 2 quiz attempts and a Project-II workspace. Replace your current data?" |
| Reset progress confirm | Title: "Reset progress?" · Body: "This clears completed modules and quiz history. Project-II data stays." · Buttons: "Cancel" / "Reset progress" |
| Clear all confirm | Title: "Clear all app data?" · Body: "This removes progress, quiz history, Project-II data, settings and your API key from this browser. Export a backup first." + checkbox confirmation |
| Storage unavailable | "Progress won't be saved in this browser mode. Export a backup from Settings." |
| Update toast | "A new version is ready." Buttons: "Update" / "Later" |
| Completion banner | "You've covered all 25 modules 🎉 — keep it sharp with a quiz." |
| About disclaimer | "Unofficial study aid for BCA Semester VI. Not affiliated with Brainware University. Notes and AI quizzes can make mistakes — always verify with the official syllabus, your textbooks and your instructor." |

### 12.3 AI Error Messages (user-facing)

| Code | Message | Primary action |
|---|---|---|
| `NO_KEY` | "Add your Gemini API key to start practicing." | Open Settings |
| `INVALID_KEY` | "That API key was rejected. Check it in Settings and try again." | Open Settings |
| `MODEL_NOT_FOUND` | "That model isn't available for your key. Pick another model in Settings." | Open Settings |
| `RATE_LIMITED` | "Rate limit reached. Wait a moment, then retry." | Retry |
| `OFFLINE` | "You're offline. AI quizzes need internet — your notes still work." | Retry (disabled until online) |
| `TIMEOUT` | "The request timed out. Check your connection and retry." | Retry |
| `SERVER` | "Gemini is busy right now. Try again in a moment." | Retry |
| `SAFETY_BLOCKED` | "The response was blocked. Try again or switch mode." | Retry |
| `TRUNCATED` | "The response was cut off. Retry to get a complete result." | Retry |
| `BAD_RESPONSE` | "The AI returned an unexpected format. Retry to regenerate." | Retry |

### 12.4 Formatting Conventions
- **Dates & times:** relative for recent ("2 days ago", "Today") via `Intl.RelativeTimeFormat`; absolute short dates (`12 Feb 2026`) for due dates and history details; all via `Intl` with `en-IN`.
- **Numbers/currency:** Indian grouping (`1,20,000`), `₹` prefix with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })` for expenses; scores shown as `4/5`.
- **Module IDs in UI:** subject code chip (`BCA60117`) + "Module N of 5"; never raw slugs like `cyber-security/m3` in visible copy.
- **Truncation:** titles clamp 2 lines with ellipsis; never truncate error text or button labels.

---

## 13. Design QA Checklist (Visual & Interaction Sign-off)

**Visual system**
- [ ] Dark default renders with exact tokens: `#0B0F19` bg, `#131B2E` surfaces, `#F1F5F9` text, `#818CF8` accent text, `#4F46E5` filled buttons; light overrides match warm paper palette.
- [ ] Only semantic tokens used; no raw hex in components; accent hues never used as small body text; callout body text is `--fg`.
- [ ] Plus Jakarta Sans and JetBrains Mono render offline (no fallback flash, no network font requests); KaTeX fonts loaded.
- [ ] Type scale, radii, spacing, and card borders match this document; no inconsistent one-off styles.
- [ ] Every status uses icon + text + color (completed, correct/incorrect, overdue, offline, selected).

**Layout**
- [ ] 320px and 375px: no horizontal page scrolling on every screen with answers expanded, tables, formulas, diagrams; diagram modal and TOC usable.
- [ ] Bottom nav 4 tabs visible, active state clear, `aria-current`, not overlapping last content or FAB; safe-area padding applied.
- [ ] `md+`: sidebar layout replaces bottom nav; reading column max-w-3xl; FAB/quiz action doesn't overlap content.
- [ ] Full-screen sheets use 100dvh and scroll correctly with the keyboard open.
- [ ] Home subject grid (1-col mobile, 2-col desktop), subject cards show code/type/credits/progress/next module.

**Components & states**
- [ ] Buttons show hover/focus/active/disabled/loading states; touch targets ≥ 44px.
- [ ] Dialogs trap focus, lock scroll, close on Escape, restore focus; confirm dialogs use explicit verbs.
- [ ] Skeletons match final layouts; empty states have helpful actions; error cards offer recovery actions.
- [ ] Toasts don't cover primary actions; banners don't stack chaotically; max 2 toasts.
- [ ] Exercise summary toggles via keyboard; callouts, tables, code blocks, Mermaid fallback, DiagramModal zoom/reset/source all work.
- [ ] Segmented controls, inputs, key show/hide, tag inputs, status pills behave as specified.

**Flows**
- [ ] First visit → Home → Subject → Module → expand answer → mark complete → Next → progress updates on Home/Subject.
- [ ] No key → Quiz launcher banner → Settings → save key → Test connection → Start quiz → MCQ → Results → history row.
- [ ] Math: hint → wrong answer → grading → score/steps/model solution. Viva: min-length guard → score/missing points/model answer.
- [ ] Quit mid-quiz confirm; browser back handled; no attempt recorded on abort.
- [ ] Project-II: edit title/problem → reload persists; milestone status cycle updates progress; add/delete rows; AI viva mocked flow; static kit offline.
- [ ] Search finds topic → opens module at heading; offline works.
- [ ] Export excludes key; import validates + confirms; reset flows show correct result and toasts.
- [ ] Theme switch dark/light/system instant, persists, no FOUC; font scale 100/110/125 applies and persists.
- [ ] Offline mode: banner appears, all 25 modules + diagrams + fonts render after offline reload; AI actions show offline state; back-online toast.

**Accessibility**
- [ ] Keyboard-only pass across every page and dialog; visible focus everywhere.
- [ ] Screen reader spot-check: nav landmarks, progress announcements, MCQ feedback, exercise toggles, dialog titles.
- [ ] Reduced motion disables transitions/smooth scroll; 200% zoom usable; contrast test passes; axe zero serious/critical in both themes.
- [ ] Route changes update title and move/announce focus; skip link works.

**PWA**
- [ ] Installable on Android Chrome (prompt/Install card) and guided on iOS; standalone look respects safe areas.
- [ ] Update toast appears on new deployment and reloads safely (with quiz warning).
- [ ] Manifest names/colors/icons (192, 512, maskable, apple-touch) correct; theme-color meta follows theme.

---

*End of design specification. Visual values, routes, component names, and copy in this document are normative for the UI; technical implementation details are defined in `bca_sem_6_study_portal_implementation_plan.md`.*
