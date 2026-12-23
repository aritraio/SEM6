# Suggestions Feature — Detailed Specification & Change Plan

> **Status:** Design approved (from `/grill-me` interview on 2026-12-22) — **specification only, no code implemented yet.**  
> **Companion doc:** [`project-management.md`](project-management.md) (Project-II dedicated multi-team workspace).  
> **Shared foundation:** Both features share a single **Supabase Free Tier** project (Postgres + Google OAuth PKCE + Storage), described in §2 below.

---

## 1. Goals & Agreed Decisions

Add a **Suggestions** section to Study Hub where students can view, filter, preview, and download teacher-provided **exam suggestions** — including direct uploads of PDFs, Word docs, presentations, spreadsheets, and images without converting them first.

| Decision | Agreed Behavior |
|---|---|
| Feature purpose | Teacher-provided **exam suggestions** (not academic/bibliographic citations) |
| Backend stack | **Supabase Free Tier all-in-one**: Postgres DB (500 MB) + Auth (50k MAU) + Storage (**1 GB** free, 50 MB platform limit per file, zero credit card) |
| Known free-tier caveat | Supabase free projects pause after 7 days of zero traffic (one-click resume in dashboard) |
| Authentication | **Google Sign-In only** (no email/password, no email OTP — avoids Supabase's low free SMTP rate limit) |
| Reading / browsing | **Public** — anyone can view, filter, search, preview, and download without logging in |
| Uploading / creating | **Signed-in users** (Google login) can add new suggestions with text and/or multiple file attachments |
| Editing / deleting | **Author** can edit/delete **only their own** suggestions; **Admin** (separate Google login ID) can edit/delete **any** suggestion or attachment |
| Moderation workflow | **Publish immediately** after upload (no approval queue) |
| Subject field | **Required** — one of the 5 theory subjects (`BCA60116`, `BCA60117`, `BCA60118`, `BCA60119`, `BCA60206`) |
| Title field | **Required** — concise summary |
| Exam tag field | **Optional** — `Class Test 1`, `Class Test 2`, or `Semester Exam` |
| Teacher name field | **Optional** |
| Notes / text field | **Optional** (either text-only, files-only, or both) |
| Module picker | **Not included** (exam suggestions span tests/exams rather than single modules) |
| File formats | Direct upload with **no conversion**: PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, ODT/ODP/ODS, RTF, TXT/MD/CSV, PNG/JPG/JPEG/WEBP/GIF/HEIC/BMP, ZIP/7Z/RAR, etc. Dangerous executable/script types blocked for security (§6) |
| File size limit | **No hard app limit below Supabase's 50 MB/file platform limit.** Files **> 15 MB** are automatically flagged in the Admin view so the admin can download, compress, and replace them |
| Admin oversight | Separate Google login ID gets **Suggestions moderation** (edit/delete/replace any suggestion or attachment), **> 15 MB file alerts + total storage meter (of 1 GB)**, and a **read-only user directory** (`profiles` list). Admin has **zero** access to any team's Project-II workspace (see [`project-management.md`](project-management.md)) |

---

## 2. Shared Backend Foundation (Supabase + Google OAuth)

Because Study Hub is currently a **100% static client-side PWA** hosted on GitHub Pages with `HashRouter`, introducing Supabase requires a few targeted repo-wide changes shared by both Suggestions and Project-II.

### 2.1 Environment Variables & Graceful Degradation

Add `.env.example` (never commit real secrets; `.env.local` stays gitignored):

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-supabase-publishable-anon-key>
```

- **Build safety:** If either env var is missing (e.g. fresh local clone or unconfigured CI), the app **must still build and run**. Study Hub notes, search, AI Quiz, and Settings continue working offline; Suggestions, Sign-In, Admin, and Project-II display a clear `"Cloud backend not configured"` empty state instead of crashing.
- **Publishable key note:** Only the Supabase **anon / publishable** key belongs in frontend code. Never put `service_role` keys anywhere in the repo, `.env`, or GitHub Actions frontend build steps.
- **GitHub Pages CI:** Update [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) `Build` step to pass `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from repository Secrets.

### 2.2 Auth Flow & `HashRouter` Compatibility (Critical)

Study Hub uses `HashRouter` (`src/App.tsx`), so URLs look like `https://example.com/repo/#/suggestions`.

- Default Supabase implicit OAuth returns `#access_token=...`, which **collides with `HashRouter`** and breaks routing.
- **Required client config (`src/lib/supabase.ts`):**
  ```ts
  import { createClient } from '@supabase/supabase-js';

  export const supabase = isSupabaseConfigured
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          flowType: 'pkce',
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      })
    : null;
  ```
- PKCE returns `?code=...` in the query string, leaving the `#/...` hash route intact. After exchanging the code, clean `?code=` from the URL via `history.replaceState` and navigate back to the route the user started from (stored briefly in `sessionStorage`, defaulting to `/suggestions` or `/project`).
- **Offline safety:** Do not let `AuthContext` block initial render of Study Hub when offline or when Supabase is unreachable. Hydrate from cached session immediately and degrade gracefully with an offline notice for cloud actions.

### 2.3 CSP, Vite Config & Service Worker Updates

Currently [`vite.config.ts`](vite.config.ts) enforces:

```text
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self' data:;
connect-src 'self' https://generativelanguage.googleapis.com;
worker-src 'self'; manifest-src 'self'; base-uri 'self';
form-action 'self'; object-src 'none'; frame-src 'none'
```

Changes required in [`vite.config.ts`](vite.config.ts):

1. Derive `supabaseOrigin` (e.g. `https://<ref>.supabase.co`) and `supabaseWsOrigin` (`wss://<ref>.supabase.co`) from `process.env.VITE_SUPABASE_URL` at build time (no-op if unset).
2. Extend `PROD_CSP`:
   - `connect-src`: add `${supabaseOrigin} ${supabaseWsOrigin}` (for REST, Auth, Storage uploads/downloads, and Project-II Realtime).
   - `img-src`: add `${supabaseOrigin}` (for suggestion image previews and Google avatar URLs — or proxy/fallback avatar to initials to avoid adding `lh3.googleusercontent.com`).
   - `frame-src`: keep `'none'` if PDFs open via `blob:`/`<object>` or a new tab, **or** allow `blob: ${supabaseOrigin}` if embedding PDFs in an `<iframe>` preview modal. Preferred safest option: fetch/use signed or public URL into an `<object>` / `<iframe>` modal with fallback `"Open in new tab"` button.
   - Keep `script-src 'self'` strictly intact (zero `'unsafe-eval'`). Continue keeping `z.config({ jitless: true })` in [`src/lib/schema.ts`](src/lib/schema.ts).
3. **Workbox / PWA rules:**
   - Do **not** precache user uploads or cache Supabase API/Auth/Realtime responses with stale-while-revalidate. Add explicit `runtimeCaching` rule (`NetworkOnly`) for `https://*.supabase.co/*` (or match exact `supabaseOrigin`) so OAuth tokens, uploads, deletions, and team mutations are never served stale.
   - Ensure `navigateFallbackDenylist` does not interfere with `?code=` PKCE callbacks on `index.html`.
4. **Bundle budget:** Dynamically import `@supabase/supabase-js` or lazy-load cloud pages (`/suggestions`, `/admin`, `/project/*`) so the offline Study Hub entry chunk stays slim (currently `129.16 kB` gzip vs `150 kB` budget). Verify after install whether Supabase client sits inside a lazy chunk.

### 2.4 Admin Role Assignment (Never Client-Writable)

- Maintain a single `profiles.role` column (`'user' | 'admin'`, default `'user'`).
- Store the admin's Google email in a private, non-API-exposed Postgres table (`private.admin_allowlist` or locked `app_config` table with RLS enabled and zero public policies).
- A `SECURITY DEFINER` trigger on `auth.users` insert creates/updates `public.profiles`:
  - Checks if `lower(new.email)` matches the allowlist table → sets `role = 'admin'`, otherwise `'user'`.
  - Users can **only** update safe profile fields (e.g. `display_name`) — a `BEFORE UPDATE` trigger or column-level `GRANT` blocks any client attempt to modify `role` or `email`.
- Provide a helper SQL function `public.is_admin() returns boolean` (`SECURITY DEFINER`, `STABLE`, `search_path = ''`) used by all RLS policies.

---

## 3. Navigation & Route Changes

### 3.1 Study Hub Navigation

Current [`src/components/layout/navItems.ts`](src/components/layout/navItems.ts) has 4 tabs (`Subjects`, `AI Quiz`, `Project-II`, `Settings`), and [`src/components/layout/MobileBottomNav.tsx`](src/components/layout/MobileBottomNav.tsx) uses `grid-cols-4`.

Proposed update to **5 primary items**:

| Order | Route | Label | Icon (`lucide-react`) | Match rule |
|---:|---|---|---|---|
| 1 | `/` | `Subjects` | `BookOpen` | `/`, `/subject/*`, `/search` |
| 2 | `/suggestions` | `Suggestions` | `Lightbulb` or `FileText` | `/suggestions`, `/suggestions/*` |
| 3 | `/quiz` | `AI Quiz` | `Sparkles` | `/quiz`, `/quiz/*` |
| 4 | `/project` | `Project-II` | `FolderKanban` | `/project`, `/project/*` (switches into dedicated Workspace Mode) |
| 5 | `/settings` | `Settings` | `Settings` | `/settings` |

- **Mobile bottom bar:** Change `grid-cols-4` → `grid-cols-5` in [`MobileBottomNav.tsx`](src/components/layout/MobileBottomNav.tsx). Test carefully at **320 px** and **375 px** with **125% font scale** (short label like `"Suggest"` or `"Tips"` only if `"Suggestions"` truncates badly; prefer `Suggestions` with `text-[10px] sm:text-[11px]` and `truncate` check).
- **Desktop sidebar ([`DesktopSidebar.tsx`](src/components/layout/DesktopSidebar.tsx)):**
  - Shows all 5 primary links.
  - Adds a compact **Account section** in the footer above version/theme toggle:
    - Signed out: `"Sign in with Google"` button.
    - Signed in: Avatar/initials + short name + `"Admin"` badge if admin + `"Admin Console"` link (only rendered when `role === 'admin'`) + Sign out button.
- **Mobile account access:**
  - Account card at the top of `SettingsPage` (`Sign in with Google` / signed-in profile / `Admin Console` link when admin / `Sign out`).
  - Also a compact Sign-In button/avatar chip inside the `SuggestionsPage` header so students don't have to hunt in Settings to post.

### 3.2 New Routes in `src/App.tsx`

| Route | Component | Auth | Notes |
|---|---|---|---|
| `/suggestions` | `SuggestionsPage` (lazy) | Public read; login to post | Main feed, filters, search, inline preview/download, Add/Edit Sheet |
| `/suggestions/:id` | `SuggestionsPage` or `SuggestionDetailPage` (lazy) | Public read | Deep-linkable view for sharing on WhatsApp (e.g. `#/suggestions/<uuid>`) |
| `/admin` | `AdminPage` (lazy) | Admin only | Redirects/shows 403 state for signed-out or non-admin users |
| `/auth/callback` | Handled by `AuthProvider` (optional route fallback) | Any | Cleans PKCE `?code=` and navigates back cleanly |

---

## 4. Database Schema, Storage & RLS Policies

Put the complete SQL migration in `supabase/migrations/0001_init.sql` (covering both Suggestions and Project-II so the project initializes in one run).

### 4.1 Tables for Profiles & Suggestions

```sql
-- Role enum
create type public.user_role as enum ('user', 'admin');
create type public.exam_tag as enum ('ct1', 'ct2', 'ese');

-- Private schema for admin email allowlist (not exposed via PostgREST)
create schema if not exists private;

create table private.admin_emails (
  email text primary key -- store lowercase exact Gmail address
);

-- Seed later in dashboard SQL editor (example):
-- insert into private.admin_emails (email) values ('your-admin-email@gmail.com');

-- Public profiles (read-only directory for admin; self-read for users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default '',
  avatar_url text,
  role public.user_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper: is_admin()
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Trigger: auto-create profile on auth.users signup
-- Checks email_verified + private.admin_emails to assign role safely.

-- Suggestions table
create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  subject_code text not null check (
    subject_code in ('BCA60116', 'BCA60117', 'BCA60118', 'BCA60119', 'BCA60206')
  ),
  title text not null check (char_length(trim(title)) between 1 and 200),
  exam_tag public.exam_tag,               -- nullable (optional)
  teacher_name text check (teacher_name is null or char_length(teacher_name) <= 120),
  body text not null default '' check (char_length(body) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Suggestion attachments metadata
create table public.suggestion_attachments (
  id uuid primary key default gen_random_uuid(),
  suggestion_id uuid not null references public.suggestions(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,      -- e.g. '<author_id>/<suggestion_id>/<uuid>-<safe_filename>'
  file_name text not null check (char_length(trim(file_name)) between 1 and 255),
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 52428800), -- 50 MB Supabase free ceiling
  is_large boolean generated always as (size_bytes > 15728640) stored,        -- > 15 MiB admin reminder flag
  created_at timestamptz not null default now()
);
```

### 4.2 Indexes

- `suggestions(subject_code, created_at desc)` — fast subject filter + newest-first feed
- `suggestions(exam_tag)` — optional exam filter
- `suggestions(author_id)` — fast author lookups & count for Admin user directory
- `suggestion_attachments(suggestion_id)` — fetch attachments per post
- `suggestion_attachments(is_large) where is_large = true` — instant Admin `> 15 MB` alert query

### 4.3 Row Level Security (RLS)

| Table | `SELECT` | `INSERT` | `UPDATE` | `DELETE` |
|---|---|---|---|---|
| `profiles` | `auth.uid() = id OR public.is_admin()` (note: expose **public author display name** on suggestions via a safe SQL view `public.suggestions_feed` or restricted `author_profiles` view containing only `id, display_name` — **never** leak student emails publicly!) | Trigger only | Self (`display_name` only; `role`/`email` immutable via column grant/trigger) | None (cascade from `auth.users`) |
| `suggestions` | Public (`true` — `anon` + `authenticated`) | `auth.uid() = author_id` (`authenticated` only) | `auth.uid() = author_id OR public.is_admin()` (prevent changing `author_id`) | `auth.uid() = author_id OR public.is_admin()` |
| `suggestion_attachments` | Public (`true` — `anon` + `authenticated`) | `auth.uid() = uploaded_by` AND user owns parent suggestion **or** `public.is_admin()` (so admin can upload a compressed replacement!) | `public.is_admin()` (or delete + re-insert) | `auth.uid() = uploaded_by OR public.is_admin()` |

> **Privacy catch:** Because `suggestions` is publicly readable, joining directly to `profiles` would fail for signed-out visitors (or leak student emails if opened up). Solve this cleanly with a `public.suggestions_feed` view (or `SECURITY INVOKER` + tiny `author_display_name` snapshot/public view exposing **only** `display_name`, never `email` or `role`). That way students' Gmail addresses stay strictly visible only to themselves and the Admin directory.

### 4.4 Admin Storage & Directory RPCs

- `public.admin_storage_summary()` (`SECURITY DEFINER`, rejects non-admin): returns `total_bytes`, `file_count`, `large_file_count` (`> 15 MiB`), `quota_bytes` (`1073741824` = 1 GiB).
- `public.admin_user_directory()` (`SECURITY DEFINER`, rejects non-admin): returns `id`, `display_name`, `email`, `role`, `created_at`, `suggestion_count`, `attachment_count`, `total_upload_bytes` (zero Project-II columns!).
- **Storage cleanup:** When a suggestion or attachment is deleted, the client removes the Storage object(s) **first** (or alongside the DB row) so orphaned files don't silently eat the 1 GB quota. Add a small Admin `"Orphaned files check"` note or helper if needed.

### 4.5 Supabase Storage Bucket & Policies

- **Bucket name:** `suggestions`
- **Public read:** `true` (so unauthenticated visitors can view/download files directly via public URL without generating signed URLs on every page load).
- **Platform file-size limit:** `52428800` bytes (50 MB — Supabase free tier ceiling; no lower app-level block).
- **Path convention:** `<author_id>/<suggestion_id>/<uuid>-<sanitized-name>`
  - Keeps each user isolated in their own folder prefix for clean RLS!
  - Sanitize filename: strip directory separators, control characters, leading dots, truncate to ~100 chars while preserving extension.
- **Storage RLS (`storage.objects` where `bucket_id = 'suggestions'`):**
  - `SELECT`: public (`true`).
  - `INSERT`: `authenticated` AND `(storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()`.
  - `UPDATE`: `public.is_admin()` (for replacing a shrunk file) or author on their own path prefix.
  - `DELETE`: `(storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()`.

---

## 5. UI / UX Specification

Design must match Study Hub's existing **Midnight Scholar** dark-default / warm-paper light theme, Tailwind v4 tokens (`bg`, `surface`, `surface-2`, `line`, `fg`, `muted`, `accent`, `success`, `warning`, `danger`), existing UI primitives (`Card`, `Badge`, `Button`, `Sheet`, `Dialog`, `EmptyState`, `ErrorState`, `Skeleton`, `Toast`), 44px+ touch targets, and zero horizontal overflow at `320px` / `125%` font scale.

### 5.1 `SuggestionsPage` (`/suggestions`)

1. **Header bar**
   - Page title: `Suggestions`
   - Short subtitle: `Teacher-shared exam suggestions for BCA Semester VI`
   - Right actions: compact **Sign in** button (when signed out) or **Account chip** (when signed in) + primary **`+ Add suggestion`** button (if signed out, clicking it explains `"Sign in with Google to add a suggestion"` with a 1-tap sign-in CTA).
2. **Filter & search bar**
   - Search input (filters title, teacher name, notes body, and attachment file names client-side for instant feedback).
   - Subject filter pills: `All` + 5 subjects (`E-Commerce`, `Cyber Security`, `ITES`, `Cloud`, `Big Data` using `subject.shortName` from `src/data/curriculum.ts`).
   - Exam tag filter pills: `All exams`, `Class Test 1`, `Class Test 2`, `Semester Exam`.
   - Sort selector: `Newest first` (default) / `Oldest first`.
   - When signed in: `"My uploads"` toggle chip for quick editing/deleting of own posts.
   - When Admin: subtle banner/chip if any attachment is `> 15 MB`: `"X large file(s) > 15 MB — Review in Admin"`.
3. **Suggestion Card (`SuggestionCard.tsx`)**
   - Badges: Subject code (`BCA60117`), optional Exam tag (`Class Test 1` / `Class Test 2` / `Semester Exam`), `Edited` indicator if `updated_at > created_at + 1 min`.
   - Title + optional Teacher name + Author display name + relative date (`"2 days ago"` with full timestamp tooltip).
   - Expandable / clamped notes body (rendered safely as plain text with linkified `http(s)` URLs or `MarkdownRenderer` `variant="ai"` — zero raw HTML).
   - **Attachment chips / rows:** file-type icon, sanitized file name, formatted size (`2.4 MB`), and:
     - **Images (`png/jpg/jpeg/webp/gif`)**: thumbnail preview + tap to open full-screen lightbox (`AttachmentPreviewModal.tsx`).
     - **PDF (`application/pdf`)**: `"Preview"` button (opens modal viewer with `"Open in new tab"` + `"Download"` fallback for mobile browsers that don't render embedded PDFs nicely) + direct `"Download"` button.
     - **DOC/DOCX, PPT/PPTX, XLS/XLSX, ZIP, etc.**: clear format badge + 1-tap `"Download"` button (with a helpful note like `"Opens in Word / Docs / your device viewer"` — zero forced conversion!).
     - **Large file badge (Admin only):** amber badge `> 15 MB` on any oversized attachment.
   - Action row:
     - `"Copy link"` (copies `#/suggestions/<id>` for WhatsApp sharing).
     - `"Edit"` & `"Delete"` buttons — **visible only** when `user.id === suggestion.author_id || isAdmin`.
4. **Add / Edit Suggestion Sheet (`SuggestionFormSheet.tsx`)**
   - Mobile-first bottom sheet (`Sheet.tsx`) / centered modal on desktop.
   - Fields:
     - Subject dropdown (**required**; defaults to active filter if one subject is selected).
     - Title text input (**required**, max 200 chars).
     - Exam tag segmented/chip picker (**optional**, clearable: `Class Test 1`, `Class Test 2`, `Semester Exam`).
     - Teacher name input (**optional**, max 120 chars).
     - Notes / questions textarea (**optional**, max 10,000 chars).
     - **File uploader (drag-and-drop on desktop + native file picker on mobile, `multiple`):**
       - Shows each selected file with icon, size, remove button, and upload progress/status.
       - **Soft warning (NOT a block!)** when a file is `> 15 MB`: `"Heads up: this file is 22.4 MB. It will still upload, and the admin may compress it later to save free storage."`
       - **Hard error** only if `> 50 MB` (Supabase free-tier server limit) or if blocked executable/script extension.
       - Validation rule: must have **at least** non-empty notes **or** at least one file attachment.
   - On Edit: allows changing metadata, removing existing attachments, and adding new attachments.
   - On Delete: confirmation `Dialog` warning that the suggestion and all attached files will be permanently removed.

### 5.2 `AdminPage` (`/admin` — Admin Only)

Strictly gated by `profile?.role === 'admin'` (both UI route guard **and** database RLS). Non-admin visitors see a clean `"Access restricted"` screen with a link back to `/suggestions`.

Three tabs inside `/admin`:

1. **Storage & Large Files (`> 15 MB`)**
   - Storage meter card: `used MB / 1,024 MB (X%)`, total file count, count of files `> 15 MB`, warning tone at ≥ 75% and danger tone at ≥ 90%.
   - **Flagged Large Files table/list** (`size_bytes > 15 MiB`, largest first):
     - Shows file name, exact size, subject, suggestion title, uploader name/email, upload date.
     - Actions per file:
       - **`Download`** (grab original to compress locally with any PDF/image compressor).
       - **`Replace file`** (uploads compressed version to the same suggestion, updates `suggestion_attachments` row, deletes the old oversized storage object — **zero broken links** and keeps the suggestion intact!).
       - **`Delete file`** (confirm dialog).
       - **`Open post`** (jumps to `/suggestions/<id>`).
   - Also lists a toggle `"Show all files"` sorted largest-first so the admin can free space proactively anytime.
2. **Moderation (All Suggestions)**
   - Searchable/filterable view of all suggestions across all subjects with one-click Edit, Delete, and jump-to-post.
3. **Users Directory (Read-Only)**
   - Table/cards from `public.admin_user_directory()`: Display name, Gmail email, Role badge (`Admin` / `Student`), Joined date, Suggestions count, Attachments count, Total storage uploaded.
   - Explicit notice at the top: `"Project-II team data is strictly private and never accessible from the Admin account."`

---

## 6. Security & File-Upload Safety Rules

1. **Blocked file extensions (client check + helpful message):**  
   Reject `.html`, `.htm`, `.xhtml`, `.js`, `.mjs`, `.cjs`, `.ts`, `.exe`, `.msi`, `.bat`, `.cmd`, `.sh`, `.ps1`, `.apk`, `.dmg`, `.pkg`, `.app`, `.dll`, `.jar`, `.php`, `.py`, `.rb`, `.vbs`.
2. **Force-download (never inline preview) for:** `.svg`, `.xml`, and any unrecognized/binary MIME type — avoids stored XSS if someone uploads an SVG with embedded script.
3. **Safe filenames & downloads:** Pass explicit `download` filename attribute (and Supabase `contentDisposition: 'attachment'` for non-previewable files) and always sanitize storage object keys.
4. **No raw HTML rendering:** Notes body never uses `dangerouslySetInnerHTML` or `rehype-raw`.
5. **No email leakage:** Public feed queries never select `profiles.email` — only `display_name`.
6. **Upload atomicity:** Create the `suggestions` row first → upload files to Storage → insert `suggestion_attachments` rows. If a file upload fails, leave the already-uploaded ones linked (or retry failed file) and surface a per-file retry button rather than silently losing the user's post.
7. **Delete cleanup:** Delete Storage objects via `supabase.storage.from('suggestions').remove(paths)` before/after deleting DB rows; handle missing-object 404s idempotently.
8. **Offline state:** When `!online`, disable upload/edit/delete/sign-in actions with a clear offline notice; browsing already-loaded suggestions shows a friendly offline message if not cached.

---

## 7. Exact File-by-File Change Map

### New files
- `.env.example`
- `supabase/migrations/0001_init.sql` (shared tables, views, triggers, RLS, Storage bucket/policies, RPCs — includes Project-II schema from `project-management.md`)
- `src/lib/supabase.ts` (PKCE client + `isSupabaseConfigured` guard)
- `src/lib/fileUtils.ts` (format bytes, blocked extensions, safe filename sanitizer, preview vs download classifier, `LARGE_FILE_BYTES = 15 * 1024 * 1024`, `MAX_SUPABASE_FILE_BYTES = 50 * 1024 * 1024`)
- `src/context/AuthContext.tsx` (Google sign-in/out, PKCE cleanup, profile loading, `isAdmin`, `isConfigured`)
- `src/services/suggestionsService.ts` (CRUD, upload/replace/delete attachments, storage summary, user directory RPCs)
- `src/components/auth/AuthCard.tsx` (reusable sign-in prompt / signed-in profile control)
- `src/components/suggestions/SuggestionCard.tsx`
- `src/components/suggestions/SuggestionFormSheet.tsx`
- `src/components/suggestions/AttachmentPreviewModal.tsx` (image lightbox + PDF viewer + download fallback)
- `src/components/admin/AdminStoragePanel.tsx`
- `src/components/admin/AdminUsersPanel.tsx`
- `src/pages/SuggestionsPage.tsx`
- `src/pages/AdminPage.tsx`
- Unit & E2E tests: `src/lib/fileUtils.test.ts`, `src/services/suggestionsService.test.ts`, `e2e/suggestions.spec.ts`
- `docs/SUPABASE_SETUP.md` (concise step-by-step setup guide for Supabase, Google Cloud OAuth, seeding `private.admin_emails`, and GitHub Actions secrets)

### Modified existing files
- [`package.json`](package.json) — add `@supabase/supabase-js`
- [`vite.config.ts`](vite.config.ts) — extend `PROD_CSP` for Supabase origin/WS + add Workbox `NetworkOnly` runtime caching for Supabase requests
- [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) — inject `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` secrets into `npm run build`
- [`src/App.tsx`](src/App.tsx) — wrap with `AuthProvider`; add lazy routes `/suggestions`, `/suggestions/:id`, `/admin`
- [`src/components/layout/navItems.ts`](src/components/layout/navItems.ts) — add `Suggestions` tab
- [`src/components/layout/MobileBottomNav.tsx`](src/components/layout/MobileBottomNav.tsx) — `grid-cols-4` → `grid-cols-5` + mobile truncation checks
- [`src/components/layout/DesktopSidebar.tsx`](src/components/layout/DesktopSidebar.tsx) — footer Account section + admin-only `Admin Console` link
- [`src/pages/SettingsPage.tsx`](src/pages/SettingsPage.tsx) — add Account / Google Sign-In card + Admin link (when admin) + clarify that local JSON backups cover Study Hub offline progress/settings/AI quiz history
- [`e2e/shell.spec.ts`](e2e/shell.spec.ts) & [`e2e/a11y.spec.ts`](e2e/a11y.spec.ts) — cover 5-tab mobile nav at 320px/375px/125% scale and `/suggestions` accessibility

---

## 8. Verification & Test Plan

- **Unit tests (Vitest):**
  - `fileUtils`: extension blocking, SVG force-download, filename sanitization, byte formatting, `> 15 MB` flag vs `> 50 MB` limit.
  - `suggestionsService`: mocked Supabase calls for public read, upload error partial retry, author edit/delete, admin replace-file flow, missing env graceful fallback.
- **E2E tests (Playwright, mocked Supabase endpoints):**
  - Signed-out visitor browses, filters by subject & exam tag, previews an image/PDF, downloads a `.docx`, cannot see Edit/Delete/Admin controls.
  - Signed-in student adds a suggestion with text + `.docx` + image, sees soft warning for a `> 15 MB` mock file (upload NOT blocked), edits & deletes own post, cannot edit/delete someone else's post.
  - Admin sees `> 15 MB` banner, storage meter, replace-file flow, and read-only user directory; non-admin visiting `/admin` is blocked.
  - Zero CSP violations, zero horizontal overflow at `320px`, `375px`, and `1280px` (including 5-item bottom nav at `125%` font scale).
- **Manual checks after Supabase setup:**
  - Real Google OAuth login & PKCE redirect back to `#/suggestions` on GitHub Pages subpath.
  - Verify RLS directly in Supabase SQL Editor / two real browser sessions (anonymous, student A, student B, admin).
  - Verify real upload & download of `.pdf`, `.docx`, `.pptx`, `.jpg`, `.heic` from a phone.
  - Verify a real `16 MB` file triggers the Admin `> 15 MB` flag and **Replace file** deletes the old storage object cleanly.

---

## 9. One-Time Setup Steps You Will Do Later

*(Full copy-paste guide will live in `docs/SUPABASE_SETUP.md` when implemented.)*

1. Create a free Supabase project at supabase.com (no credit card).
2. Run `supabase/migrations/0001_init.sql` in the SQL Editor, then insert your separate admin Gmail into `private.admin_emails`.
3. Create a Google Cloud OAuth 2.0 Web Client ID with Supabase's callback URL (`https://<ref>.supabase.co/auth/v1/callback`).
4. Enable Google provider in Supabase Auth and paste the Client ID & Secret. Add your local dev URL and GitHub Pages URL (`https://<user>.github.io/<repo>/`) to Supabase Auth **Redirect URLs**.
5. Put `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` into local `.env.local` and GitHub repo **Settings → Secrets and variables → Actions**.
