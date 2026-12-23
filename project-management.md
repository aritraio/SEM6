# Project-II Project Management — Detailed Specification & Change Plan

> **Status:** Design approved (from `/grill-me` interview on 2026-12-22) — **specification only, no code implemented yet.**  
> **Companion doc:** [`suggestions.md`](suggestions.md) (shared Supabase project, Google OAuth PKCE, CSP, `AuthContext`, `profiles`, `is_admin()`, and GitHub Pages env wiring).  
> **Course:** `BCA68120` — Project-II (Major, 2 credits, CIA 40 + ESE 60, CO1–CO4).

---

## 1. Goals & Agreed Decisions

Turn Project-II into a **dedicated, private, real-time team project management workspace** inside Study Hub — featuring a **Kanban board**, **To-Do list** (same unified tasks), and **overall Project Structure** (phases/modules tree + architecture Mermaid notes + folder tree blueprint), while keeping all existing Project-II tools (**Overview, Milestones, Work Log, Expenses, Viva Prep**).

| Decision | Agreed Behavior |
|---|---|
| Separation from Study Hub | **Dedicated Workspace Mode inside this app** — opening `/project` swaps the app shell/navigation to a project-management layout with a clear **`← Study Hub`** switcher |
| Backend & sync | **Supabase Postgres + Realtime** (shared project with [`suggestions.md`](suggestions.md)); live updates across teammates |
| Authentication | **Google Sign-In required** for Project-II (Study Hub notes, search, and AI Quiz stay usable offline without login) |
| Multi-team privacy | **Strictly isolated private teams** — Team A can never view or edit Team B's project, tasks, structure, logs, expenses, or viva sessions (enforced by Postgres RLS) |
| Admin account rule | Your **separate Admin Google login ID** **cannot create or join a team** and has **zero access** to any team's Project-II data (enforced by RLS + RPC guards). Admin only gets Suggestions moderation + read-only user directory |
| Teams per student | **One active Project-II team per normal student** (can leave and join another anytime) |
| Team invite flow | **Shareable invite code** (e.g. `PRJ-7X4K`) via `SECURITY DEFINER` RPCs — Leader can **copy**, **regenerate**, **lock/unlock** invites, **remove members**, and **transfer leadership** |
| Existing local data | When a signed-in normal user creates their first team and `bca6:v1:project` exists in `localStorage`, show a **one-time import prompt** to migrate existing overview, milestones, work log, expenses, and viva history |
| Task system | **Unified tasks** shared between **Kanban Board** and **To-Do List** — 5 columns: `Backlog`, `To Do`, `In Progress`, `Review`, `Done` |
| Task fields | Title, description/notes, status, position/order, priority (`Low`, `Medium`, `High`, `Urgent`), assignee (team member), due date, labels, checklist subtasks, optional phase link, optional milestone link, external links |
| Project Structure | Dedicated **Structure** tab with: (1) **Phases / Modules tree** linked to tasks with live completion bars, (2) **Architecture notes** (with safe Mermaid diagram rendering), (3) **Folder / File tree blueprint** |
| Existing tabs | **Keep all 5**: Overview, Milestones (13 default CO-tagged templates), Work Log, Expenses (INR), Viva Prep (offline kit + BYOK AI Viva Simulator) |
| File attachments | **Text & external links only** (GitHub, Figma, Google Drive, Notion, docs) — preserves Supabase's 1 GB free storage purely for exam Suggestions |

---

## 2. How Project-II Workspace Mode Feels Separate

Today [`src/pages/ProjectHubPage.tsx`](src/pages/ProjectHubPage.tsx) renders inside the normal Study Hub [`AppShell`](src/components/layout/AppShell.tsx) with a horizontal row of 5 tabs.

### Proposed Dedicated `ProjectShell` (`src/components/project/ProjectShell.tsx`)

Entering any `/project*` route swaps out the Study Hub sidebar/bottom bar for a dedicated project-management shell:

- **Visual identity:** Same Midnight Scholar / Light theme tokens and fonts (zero duplicated CSS), but clearly labeled **`Project-II Workspace`** with the team name, project code (`BCA68120`), and a subtle **emerald/indigo workspace accent**.
- **Desktop sidebar (`w-60`, collapsible on narrow screens):**
  - Top: **`← Back to Study Hub`** link (`/`)
  - Team switcher header: **Team Name** + project title + live sync dot (`Live` / `Reconnecting` / `Offline`)
  - Workspace nav links:
    1. `Overview` (`/project`)
    2. `Structure` (`/project/structure`)
    3. `Board` (`/project/board`) — Kanban 5-column board *(wider canvas: `max-w-7xl`!)*
    4. `Tasks` (`/project/tasks`) — Unified To-Do list view
    5. `Milestones` (`/project/milestones`)
    6. `Work Log` (`/project/log`)
    7. `Expenses` (`/project/expenses`)
    8. `Viva Prep` (`/project/viva`)
    9. `Team` (`/project/team`) — Invite code & members
  - Footer: signed-in user avatar, theme toggle, sign out.
- **Mobile navigation (`< md`):**
  - Sticky `TopHeader` with **`← Study Hub`** icon button, current view title, and a **Workspace menu drawer (`Sheet`)** / overflow button containing all 9 views.
  - Compact bottom bar with the **5 highest-frequency project views**: `Overview`, `Board`, `Tasks`, `Structure`, `More` (opens Sheet with `Milestones`, `Work Log`, `Expenses`, `Viva Prep`, `Team`, `← Study Hub`).
- **Adaptive width:**
  - `/project/board` uses `max-w-7xl` so all 5 Kanban columns fit comfortably on desktop without cramping.
  - Forms/lists/text views (`Overview`, `Tasks`, `Milestones`, `Work Log`, `Expenses`, `Viva Prep`, `Team`) keep a comfortable reading width (`max-w-4xl` or `max-w-3xl`).

### Entry Gate States (Before Showing Workspace)

When visiting `/project*`:

1. **Backend not configured:** Friendly card noting Supabase env vars are missing (plus link back to Study Hub).
2. **Signed out:** Clean landing card explaining Project-II's private team workspace (Kanban board, To-Do list, Project Structure, Milestones, Work Log, Expenses, Viva Prep) with a **`Sign in with Google`** button and note that Study Hub notes/search/quizzes work offline without login.
3. **Signed in as `admin`:** Clear restriction card:
   > *"Admin accounts cannot create or join Project-II teams. Team workspaces are strictly private. Use your separate normal Google account for your own Project-II team."*  
   With quick links to **`Open Admin Console`** (`/admin`) and **`Back to Study Hub`** (`/`).
4. **Signed in as normal user, no team yet (`TeamOnboarding.tsx`):**
   - Two side-by-side cards:
     - **Create a Team** — enter Team name (required) + optional Project title. If existing local `bca6:v1:project` data is detected (non-empty title, problem statement, edited milestones, work logs, expenses, or viva history), display a checked-by-default checkbox: **`Import my existing local Project-II data into this team`**.
     - **Join a Team** — enter shareable invite code (e.g. `PRJ-7X4K`, case-insensitive, auto-trimmed). Shows clear errors for invalid code, locked invites, or already being in a team.
5. **Signed in as normal user, active team found:** Render `ProjectShell` and load team project data + Realtime subscription.

---

## 3. Database Schema, RLS, Triggers & RPCs

Appended to `supabase/migrations/0001_init.sql` (same migration as [`suggestions.md`](suggestions.md)).

### 3.1 Enums & Tables

```sql
create type public.team_role as enum ('leader', 'member');
create type public.task_status as enum ('backlog', 'todo', 'in_progress', 'review', 'done');
create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');

-- 1. Teams (NO direct public SELECT of invite_code; read via member-only policy + RPCs)
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 100),
  invite_code text not null unique,        -- uppercase e.g. 'PRJ-7X4K', generated server-side
  invites_locked boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 2. Team Members (UNIQUE(user_id) enforces 1 active team per student!)
create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  team_role public.team_role not null default 'member',
  project_role_label text not null default '' check (char_length(project_role_label) <= 120),
  contribution text not null default '' check (char_length(contribution) <= 500),
  joined_at timestamptz not null default now()
);

-- 3. Projects (1:1 with team)
create table public.projects (
  team_id uuid primary key references public.teams(id) on delete cascade,
  title text not null default '' check (char_length(title) <= 200),
  problem_statement text not null default '' check (char_length(problem_statement) <= 4000),
  objectives jsonb not null default '[]'::jsonb,     -- string[] (max 30, <= 400 chars each)
  tech_stack jsonb not null default '[]'::jsonb,     -- string[] (max 40, <= 80 chars each)
  guide text not null default '' check (char_length(guide) <= 160),
  repo_url text not null default '' check (char_length(repo_url) <= 500),
  demo_url text not null default '' check (char_length(demo_url) <= 500),
  budget numeric(12, 2) check (budget is null or budget >= 0),
  architecture_md text not null default '' check (char_length(architecture_md) <= 20000),
  folder_tree text not null default '' check (char_length(folder_tree) <= 15000),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

-- 4. Project Phases / Modules (for Structure tab tree)
create table public.project_phases (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  parent_id uuid references public.project_phases(id) on delete set null, -- optional 2-level tree
  title text not null check (char_length(trim(title)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  external_links jsonb not null default '[]'::jsonb, -- [{ label, url }] http(s) only
  position integer not null default 0,
  created_at timestamptz not null default now()
);

-- 5. Milestones (seeded with the 13 default BCA68120 templates on team creation)
create table public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  template_key text,                                 -- e.g. 'ms-srs'
  title text not null check (char_length(trim(title)) between 1 and 200),
  co text[] not null default '{}',
  due date,
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  notes text not null default '' check (char_length(notes) <= 4000),
  position integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 6. Unified Tasks (shared by Kanban Board AND To-Do List)
create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  status public.task_status not null default 'todo',
  position double precision not null default 1000,   -- fractional ordering for smooth DnD
  priority public.task_priority not null default 'medium',
  assignee_id uuid references public.profiles(id) on delete set null,
  due date,
  labels text[] not null default '{}',
  phase_id uuid references public.project_phases(id) on delete set null,
  milestone_id uuid references public.project_milestones(id) on delete set null,
  external_links jsonb not null default '[]'::jsonb, -- [{ label, url }] http(s) only
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Task Checklist Subtasks
create table public.project_task_checklists (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  task_id uuid not null references public.project_tasks(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 240),
  is_done boolean not null default false,
  position integer not null default 0
);

-- 8. Work Log
create table public.project_work_logs (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  log_date date not null,
  minutes integer check (minutes is null or (minutes >= 0 and minutes <= 10000)),
  done text not null default '' check (char_length(done) <= 2000),
  blockers text not null default '' check (char_length(blockers) <= 1000),
  next_step text not null default '' check (char_length(next_step) <= 1000),
  created_at timestamptz not null default now()
);

-- 9. Expenses (INR)
create table public.project_expenses (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  added_by uuid references public.profiles(id) on delete set null,
  expense_date date not null,
  item text not null check (char_length(trim(item)) between 1 and 200),
  category text not null check (char_length(trim(category)) between 1 and 64),
  amount numeric(12, 2) not null check (amount >= 0 and amount <= 100000000),
  created_at timestamptz not null default now()
);

-- 10. Viva Practice Sessions (capped at latest 100 per team in app logic / cleanup)
create table public.project_viva_sessions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  practiced_by uuid references public.profiles(id) on delete set null,
  round text not null check (char_length(round) between 1 and 80),
  score numeric(5, 2),
  max_score numeric(5, 2),
  question text not null check (char_length(question) <= 4000),
  answer text,
  feedback text,
  model_answer text,
  missing_points text[] not null default '{}',
  what_went_well text[] not null default '{}',
  created_at timestamptz not null default now()
);
```

### 3.2 Critical Cross-Table Integrity & Helper Functions

```sql
-- Strict membership check — EXPLICITLY excludes admin role too!
create or replace function public.is_team_member(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.team_members tm
    join public.profiles p on p.id = tm.user_id
    where tm.team_id = p_team_id
      and tm.user_id = auth.uid()
      and p.role = 'user'
  );
$$;

create or replace function public.is_team_leader(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.team_members tm
    join public.profiles p on p.id = tm.user_id
    where tm.team_id = p_team_id
      and tm.user_id = auth.uid()
      and tm.team_role = 'leader'
      and p.role = 'user'
  );
$$;
```

- **Same-team foreign-key guard trigger** on `project_tasks`, `project_phases`, and `project_task_checklists`: ensures a task in Team A can **never** reference a `phase_id`, `milestone_id`, `task_id`, or `assignee_id` belonging to Team B!
- **Admin exclusion trigger** on `team_members`: `BEFORE INSERT OR UPDATE` raises an exception if the target profile has `role = 'admin'`.

### 3.3 Row Level Security (RLS) Summary

**Zero admin bypass on any team/project table.**

| Table | `SELECT` | `INSERT` | `UPDATE` | `DELETE` |
|---|---|---|---|---|
| `teams` | `is_team_member(id)` (via `team_summary` / column view: only Leader sees `invite_code`? Actually all members can see team name; Leader manages `invite_code` via RPC) | RPC only | RPC only (Leader) | RPC only (Leader) |
| `team_members` | `is_team_member(team_id)` (join display name & avatar only, NOT raw other emails if undesired — or show team members' name + role + email since they chose to collaborate) | RPC only | Self updates own `project_role_label`/`contribution`; Leader updates roles via RPC | RPC only (`leave_team` / `remove_team_member`) |
| `projects` | `is_team_member(team_id)` | RPC only | `is_team_member(team_id)` | Cascade with team |
| `project_phases` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` |
| `project_milestones` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` |
| `project_tasks` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` |
| `project_task_checklists` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` |
| `project_work_logs` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` |
| `project_expenses` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` |
| `project_viva_sessions` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` | `is_team_member(team_id)` |

> **Wait — Invite code privacy:** Even teammates don't need unrestricted table updates on `teams`. Create `REVOKE SELECT (invite_code)` or return `invite_code` only from `get_my_team()` / `rotate_invite_code()` when caller is `leader` (or allow all team members to view & copy? Keeping `invite_code` visible only to the **Leader** prevents accidental leaks; Leader clicks Copy / Regenerate / Lock inside the **Team** tab).

### 3.4 `SECURITY DEFINER` RPCs for Team Lifecycle

Every RPC checks `auth.uid() is not null`, rejects `public.is_admin()`, validates inputs, and uses `set search_path = ''`:

1. `create_team(p_name text, p_project_title text default '')` — rejects if user already in a team or is admin; generates unique `PRJ-XXXX` code using `gen_random_bytes`; inserts `teams`, `team_members` (`leader`), `projects`, and seeds the **13 default `DEFAULT_MILESTONE_TEMPLATES`** from [`src/lib/schema.ts`](src/lib/schema.ts).
2. `join_team_by_code(p_code text)` — rejects admin or already-in-a-team user; case-insensitive lookup; checks `invites_locked = false`; inserts `team_members` (`member`). Returns generic `"Invalid or locked invite code"` on mismatch (prevents enumeration of valid vs locked codes).
3. `rotate_invite_code(p_team_id uuid)` — Leader only; replaces `invite_code` with a fresh random code immediately invalidating the old one.
4. `set_invites_locked(p_team_id uuid, p_locked boolean)` — Leader only; toggles lock.
5. `remove_team_member(p_team_id uuid, p_user_id uuid)` — Leader only (cannot remove self; use `leave_team`). Unassigns (`assignee_id = null`) that member's tasks cleanly.
6. `transfer_team_leadership(p_team_id uuid, p_new_leader_id uuid)` — Leader only; atomically swaps `leader` ↔ `member`.
7. `leave_team(p_team_id uuid)` — Any member. If caller is the **only** member, deletes the team (with UI confirmation). If caller is **Leader** with other members remaining, requires transferring leadership first (clear error message + link in UI).
8. `delete_team(p_team_id uuid)` — Leader only; permanently deletes team and cascades all project data (requires typing team name in confirm dialog).
9. `get_team_members_safe(p_team_id uuid)` — Member only; returns `user_id, display_name, avatar_url, team_role, project_role_label, contribution, joined_at` (no unnecessary exposure of other users' private profile metadata beyond team context).

### 3.5 Supabase Realtime Publication

Enable Postgres Realtime (`supabase_realtime` publication) on:
- `project_tasks`, `project_task_checklists`, `project_phases`, `project_milestones`, `project_work_logs`, `project_expenses`, `projects`, `team_members`, `project_viva_sessions`.
- Supabase Realtime enforces RLS automatically on `postgres_changes` subscriptions, so clients only receive events for their own `team_id`!
- Scope every channel filter to `team_id=eq.${teamId}` and cleanly unsubscribe on unmount/sign-out/team-leave.

---

## 4. Detailed Feature Spec for Each Project-II View

### 4.1 Overview (`/project`)
- **Project hero summary card:** editable title, `BCA68120 · 2 cr · CO1–CO4`, overall **Task progress bar** (`done / total tasks`), **Milestone progress bar** (`done / total milestones`), **Overdue tasks count**, and quick links (`Open Board`, `Add Task`, `Invite Team`).
- **Metadata editor** (evolves [`src/components/project/ProjectOverview.tsx`](src/components/project/ProjectOverview.tsx)): Problem statement, Guide, Budget (INR), Repository URL & Live Demo URL (safe `http(s)` preview via existing `isSafeHttpUrl`), Objectives tag editor, Tech Stack tag editor.
- **Debounced auto-save + live status pill** (`Saving…` / `Saved` / `Offline — retry`). Avoid clobbering a teammate's concurrent edits on another field by patching only the changed column(s) rather than rewriting the whole row!
- Collapsible `BCA68120` Course Outcomes (CO1–CO4) reference.

### 4.2 Structure (`/project/structure`) — **NEW**
The overall project blueprint, organized into 3 clean sections:

1. **Phases & Modules Tree**
   - Add/edit/reorder top-level **Phases** (e.g. `1. Research & Planning`, `2. Auth & Database`, `3. Frontend UI`, `4. Testing & Report`) and optional nested **Sub-modules** (2-level hierarchy: `Phase → Module`).
   - Quick-start template button: **`Load BCA Project-II starter structure`** (populates Planning, Design & Architecture, Backend/DB, Frontend, Testing & QA, Documentation & Viva — only offered when empty).
   - Each phase/module card shows:
     - Title, short description, external links (`http(s)` only: Figma, ERD, API docs, GitHub folder).
     - **Live rollup progress bar** computed from linked `project_tasks` (`X of Y tasks done`).
     - **`+ Add task`** quick button (opens Task Sheet pre-linked to that phase/module).
     - Expandable list of linked tasks (clicking opens Task Detail Sheet).
2. **Architecture & System Diagram (Markdown + Mermaid)**
   - Edit/Preview toggle for `projects.architecture_md`.
   - Safely renders Markdown + KaTeX + **Mermaid diagrams** using Study Hub's existing [`MarkdownRenderer.tsx`](src/components/study/MarkdownRenderer.tsx) (add a `'project'` variant or reuse `variant="study"` with Mermaid enabled and H1 rendered as normal heading, preserving **zero `rehype-raw` / zero `dangerouslySetInnerHTML`**!).
   - Starter Mermaid snippet button (e.g. `Client → API → Database` flowchart) so teams can sketch architecture fast.
3. **Folder / File Tree Blueprint**
   - Monospace editor & preview (`JetBrains Mono`) for `projects.folder_tree` (e.g. `src/`, `components/`, `api/`, `docs/`) with a **Copy** button for putting directly into the project report or README.

### 4.3 Kanban Board (`/project/board`) — **NEW**
- **5 columns** (same tasks as `/project/tasks`):
  1. `Backlog`
  2. `To Do`
  3. `In Progress`
  4. `Review`
  5. `Done`
- **Desktop interaction:**
  - Native HTML5 drag-and-drop (zero heavy DnD library needed; clean keyboard fallback!) between columns and reordering within a column via fractional `position` (average of neighbor positions; re-normalize if gap `< 0.0001`).
  - Optimistic UI update on drop → persist to Supabase → revert with toast on error.
- **Mobile & keyboard accessibility:**
  - Horizontal snap-scrolling columns (`snap-x snap-mandatory`) **plus** column-pill switcher bar at top so switching between columns is 1 tap on 320px/375px phones!
  - Every card has an accessible **`Move to…`** action (inside card menu / detail sheet) so moving tasks works effortlessly via touch, keyboard, and screen readers without dragging.
- **Task Card (`TaskCard.tsx`):**
  - Priority bar/badge (`Low`, `Medium`, `High`, `Urgent`), concise title, optional label chips, phase badge, due date chip (red `Overdue` chip when `due < today && status !== 'done'`), checklist counter (`2/5`), assignee avatar/initials.
- **Board Filters bar:**
  - Search title/description, Filter by Assignee (`All`, `Unassigned`, `Me`, teammate…), Priority, Label, Phase, Milestone.
  - **`+ Quick add`** inline input at the bottom of any column + full **`+ New task`** button.

### 4.4 To-Do List (`/project/tasks`) — **NEW**
- **Same `project_tasks` rows as Kanban** — instant sync between Board and List!
- **Grouping toggle:** `By Status` (default) · `By Phase` · `By Due Date` (`Overdue`, `Today`, `Upcoming`, `No due date`, `Done`).
- **Quick-add bar** at top: enter title + optional due date/priority/assignee → creates in `To Do` (Enter to submit fast).
- **One-tap completion checkbox:** toggles task directly between `done` and `todo` (remembers previous status in toast `"Undo"`).
- **Inline controls:** status dropdown pill, priority badge, due date, phase chip, assignee avatar, checklist counter. Clicking a row opens the shared **`TaskDetailSheet.tsx`**.
- **Hide completed** toggle (`Show Done`) to keep the active to-do list focused.

### 4.5 Shared Task Detail Sheet (`TaskDetailSheet.tsx`)
Used by **Board**, **Tasks**, and **Structure**:
- Title, Status (`Backlog`–`Done`), Priority (`Low`–`Urgent`), Assignee dropdown (current team members + `Unassigned`), Due date.
- Links: Phase/Module dropdown, Milestone dropdown.
- Labels tag editor (free-form chips like `frontend`, `backend`, `report`, `bug`, `viva`).
- Description textarea (notes, acceptance criteria).
- **Checklist subtasks:** add, check/uncheck, delete, inline progress bar.
- **External links:** add/remove `http(s)` links (`label` + `url`, validated via `isSafeHttpUrl` — `javascript:` rendered as plain text or rejected).
- Delete task with confirmation dialog if it has description/checklist items.
- Footer shows created time, last updated time, and quick `"Move to…"` column buttons.

### 4.6 Milestones (`/project/milestones`)
- Evolves [`src/components/project/MilestoneList.tsx`](src/components/project/MilestoneList.tsx) to read/write `project_milestones` in Supabase.
- Team creation seeds the 13 `DEFAULT_MILESTONE_TEMPLATES` (`CO1–CO4` tagged).
- Adds a compact badge showing **`X linked tasks`** (clicking jumps to `/project/tasks?milestone=<id>`).
- Keeps status cycle (`todo` → `doing` → `done`), overdue chip, due date, notes, add custom milestone, delete with notes confirmation.

### 4.7 Work Log (`/project/log`)
- Evolves [`src/components/project/WorkLog.tsx`](src/components/project/WorkLog.tsx) to Supabase.
- Adds **author attribution** (shows which teammate logged each entry + filter `"All"` / `"Mine"`).
- Keeps date, optional duration in minutes + total duration summary, Done / Blockers / Next step, add/edit/delete.

### 4.8 Expenses (`/project/expenses`)
- Evolves [`src/components/project/ExpenseTracker.tsx`](src/components/project/ExpenseTracker.tsx) to Supabase.
- Shows **who added each expense** alongside Date, Category, Item, and INR amount (`formatInr` from `projectUtils.ts`).
- Keeps Total Spent and Budget Remaining cards (budget edited in Overview).

### 4.9 Viva Prep (`/project/viva`)
- Evolves [`src/components/project/VivaPrep.tsx`](src/components/project/VivaPrep.tsx) to Supabase for `project_viva_sessions` history (capped at latest 100 per team).
- **Offline BCA Viva Kit** stays statically bundled and usable even if offline.
- **AI Viva Simulator** keeps the existing BYOK Gemini flow (`apiKeyStore` stays strictly local on each user's device; never synced to Supabase!). Only sends non-personal project metadata (`title`, `problemStatement`, `objectives`, `techStack`, team roles — **no emails, names, or invite codes**).

### 4.10 Team & Invite Management (`/project/team`) — **NEW**
- **Team name** (Leader can rename).
- **Invite Card (Leader view):**
  - Displays current invite code (`PRJ-7X4K`) in monospace.
  - **`Copy code`** button.
  - **`Copy join link`** button (copies `#/project?join=PRJ-7X4K` — auto-fills the code in `TeamOnboarding`!).
  - **`Regenerate code`** button (confirm dialog noting old code stops working immediately).
  - **`Lock / Unlock invites`** toggle (blocks new joins while keeping current members).
- **Members list:**
  - Avatar/initials, display name, `Leader` / `Member` badge, editable **own** project role label (e.g. `Backend`, `UI`) & contribution summary (used in Overview + Viva Prep).
  - Leader actions per other member: **`Make leader`** (transfer leadership with confirm), **`Remove`** (confirm dialog; unassigns member's tasks).
- **Danger Zone:**
  - **`Leave team`** (for members; or solo leader deletes team).
  - **`Delete team`** (Leader only; requires typing exact team name).

---

## 5. One-Time Local Data Import (`bca6:v1:project`)

Existing users may already have Project-II data stored locally in `localStorage` under `bca6:v1:project` (loaded by [`src/services/storageService.ts`](src/services/storageService.ts)).

- Detect meaningful local data (`hasMeaningfulLocalProject(local)`): title, problem statement, objectives, tech stack, guide, repo/demo URL, budget, work logs, expenses, viva sessions, custom milestones, or any non-default milestone status/notes/due date.
- When a normal user creates their **first team**, show the optional checkbox: **`Import my existing local Project-II data`**.
- Also offer a one-time **`Import local backup`** option inside Overview/Settings if they already created a team before importing.
- Mapping during import:
  - Copy scalar overview fields (`title`, `problemStatement`, `objectives`, `techStack`, `guide`, `repoUrl`, `demoUrl`, `budget`).
  - Match existing `milestones` by `template_key` (`ms-team-charter` etc.) to update status/due/notes, and insert any custom milestones.
  - Insert `workLog`, `expenses`, and `vivaSessions`.
  - Keep `bca6:v1:project` untouched in `localStorage` as a safety fallback until the user clears it in Settings (mark a local flag `bca6:projectImportedTeamId` so the prompt never nags repeatedly).
- Keep Study Hub's existing `ExportBundle` JSON backup in `SettingsPage.tsx` working cleanly with a clear label noting that **shared team workspaces live in Supabase** (and add an optional **"Export team JSON"** button inside Project-II Overview/Team so leaders can download a snapshot anytime!).

---

## 6. Real-Time Sync, Optimistic Updates & Offline Behavior

- **Live collaboration:** Subscribe to `postgres_changes` filtered to `team_id=eq.${teamId}` for the active team. Reconcile inserts/updates/deletes cleanly by `id` (deduplicating against the client's own optimistic writes).
- **Connection pill:** Show subtle header status (`Live` green dot, `Syncing…`, `Reconnecting…`, or `Offline`).
- **Offline fallback:** Project-II requires login and connectivity to create/sync shared updates. If a signed-in user temporarily loses connection while viewing their workspace:
  - Keep the currently loaded state readable on screen.
  - Disable write actions (or show a clear `"You're offline — reconnect to save changes"` banner) rather than risking silent lost conflicts across teammates.
  - Study Hub notes, search, and the static Offline BCA Viva Kit continue working 100% offline.

---

## 7. Security & Privacy Guarantees

1. **Zero cross-team leakage:** Every `project_*` table uses `public.is_team_member(team_id)`. Same-team FK triggers prevent attaching another team's `phase_id`, `milestone_id`, `task_id`, or `assignee_id`.
2. **Zero admin access to team data:** Both `is_team_member()` and `is_team_leader()` explicitly require `p.role = 'user'`, and `team_members` rejects inserts where `role = 'admin'`. All team RPCs reject `public.is_admin()`.
3. **No invite-code scraping:** `teams` has no public `SELECT`; invite codes are random cryptographic tokens (`PRJ-` + 4–6 unambiguous chars excluding `0/O/1/I`) managed strictly via RPCs, with a lock toggle and instant regeneration.
4. **Safe URLs & Markdown:** Every external link (`repoUrl`, `demoUrl`, phase/task links) is validated through [`isSafeHttpUrl`](src/components/project/projectUtils.ts) (`http:` / `https:` only) and rendered with `rel="noopener noreferrer"`. Architecture Markdown/Mermaid uses zero `rehype-raw` and zero `dangerouslySetInnerHTML`.
5. **No API key syncing:** Users' BYOK Gemini API keys remain strictly local in `localStorage`/`sessionStorage` (`src/services/apiKeyStore.ts`) — never stored in Supabase or shared with teammates.
6. **Personal info minimization:** AI Viva Simulator continues sending only project metadata + roles — never teammate emails or invite codes.

---

## 8. Exact File-by-File Change Map

### New files
- `src/services/projectWorkspaceService.ts` (typed CRUD + RPC wrappers for teams, projects, phases, tasks, checklists, milestones, work logs, expenses, viva sessions, JSON snapshot export)
- `src/hooks/useProjectWorkspace.ts` (loads current team, manages Realtime subscription, connection status, optimistic task moves, debounced patch saves)
- `src/components/project/ProjectShell.tsx` (dedicated Workspace Mode sidebar, mobile header, 5-item bottom bar + `More` Sheet, `← Study Hub` switcher)
- `src/components/project/TeamOnboarding.tsx` (Create Team w/ optional local import + Join Team w/ `?join=` auto-fill)
- `src/components/project/TeamSettings.tsx` (invite code copy/link/rotate/lock, members, role labels, transfer/remove/leave/delete)
- `src/components/project/KanbanBoard.tsx` (5-column board, HTML5 DnD + mobile snap columns + column pills + accessible `Move to…`)
- `src/components/project/TaskListView.tsx` (To-Do list sharing `project_tasks`, group by status/phase/due, quick-add, complete toggle + undo)
- `src/components/project/TaskCard.tsx`
- `src/components/project/TaskDetailSheet.tsx` (shared editor for Board, Tasks, Structure)
- `src/components/project/ProjectStructure.tsx` (phases/modules tree with task rollups, architecture Mermaid Markdown editor/preview, folder tree blueprint)
- `src/components/project/projectImport.ts` (detect meaningful `bca6:v1:project` data + one-time import helper)
- `src/components/project/projectWorkspace.test.ts` (unit tests for fractional ordering, rollup stats, local import mapping, `isSafeHttpUrl` links)
- `e2e/project-workspace.spec.ts` (auth-gated mocked Supabase E2E tests across mobile & desktop)

### Modified existing files
- `supabase/migrations/0001_init.sql` (shared migration — add Project-II tables, triggers, RLS, Realtime publication, and team lifecycle RPCs)
- [`src/types/index.ts`](src/types/index.ts) — add `TeamInfo`, `TeamMemberInfo`, `ProjectRecord`, `ProjectPhase`, `ProjectTask`, `TaskChecklistItem`, `TaskStatus`, `TaskPriority`, `ExternalLink`
- [`src/App.tsx`](src/App.tsx) — route `/project` and `/project/:section` (`structure`, `board`, `tasks`, `milestones`, `log`, `expenses`, `viva`, `team`) to `ProjectHubPage`
- [`src/pages/ProjectHubPage.tsx`](src/pages/ProjectHubPage.tsx) — replace single-user `useProject()` + `AppShell` with auth/admin/team gate + `ProjectShell` + sub-routes
- [`src/components/project/ProjectOverview.tsx`](src/components/project/ProjectOverview.tsx) — switch to field-level `onPatch` updates (prevents concurrent teammate overwrites), add task/milestone summary cards, remove local inline team-members editor (moved to `/project/team`)
- [`src/components/project/MilestoneList.tsx`](src/components/project/MilestoneList.tsx) — Supabase IDs + linked-tasks count badge
- [`src/components/project/WorkLog.tsx`](src/components/project/WorkLog.tsx) — author attribution + `All` / `Mine` filter
- [`src/components/project/ExpenseTracker.tsx`](src/components/project/ExpenseTracker.tsx) — show who added each expense
- [`src/components/project/VivaPrep.tsx`](src/components/project/VivaPrep.tsx) — persist team viva history in Supabase (local BYOK Gemini key untouched)
- [`src/components/study/MarkdownRenderer.tsx`](src/components/study/MarkdownRenderer.tsx) — add `'project'` variant (enables Mermaid diagrams & headings cleanly while keeping zero raw HTML)
- [`src/pages/HomePage.tsx`](src/pages/HomePage.tsx) — update Project-II card copy so it reflects the dedicated Team Workspace (without breaking offline rendering or calling Supabase on Home load)
- [`e2e/project.spec.ts`](e2e/project.spec.ts) & [`src/components/project/project.test.tsx`](src/components/project/project.test.tsx) — update for the dedicated workspace & auth gate

---

## 9. Verification & Test Plan

- **Unit tests (Vitest):**
  - Fractional Kanban ordering + gap re-normalization.
  - Phase/module task rollup counts & overdue calculation.
  - One-time local `bca6:v1:project` import mapper (default untouched milestones skipped cleanly; custom milestones & logs preserved).
  - External link safety (`javascript:` blocked/plain-text).
  - Component tests for `TaskDetailSheet`, `KanbanBoard` keyboard `Move to…`, and `TaskListView` quick-add/undo.
- **E2E tests (Playwright, mocked Supabase endpoints):**
  - Signed-out `/project` shows Google sign-in gate.
  - Admin account on `/project` is blocked with link to `/admin` and cannot see Create/Join Team.
  - Normal user creates team with local data import, opens Workspace Mode, confirms Study Hub nav is replaced & `← Study Hub` returns cleanly.
  - Adding a task in `/project/tasks` appears in `/project/board`; moving it to `Done` updates `/project/tasks`, `/project/structure` phase progress, and `/project` overview bars.
  - Mobile `320px` and `375px` layouts: zero horizontal overflow on Board (horizontal column snap + pill switcher), Tasks, Structure, Team, and bottom bar.
- **Manual checks after Supabase setup (2 normal accounts + 1 admin account):**
  - Verify **Team A vs Team B isolation**: Team B cannot read or mutate any Team A row or join with a rotated/locked code.
  - Verify **Admin isolation**: Admin calling `create_team`, `join_team_by_code`, or querying `projects`/`project_tasks` gets denied/empty results.
  - Verify **real-time sync** between two browser windows logged in as teammates (moving a Kanban card updates the other screen live).
  - Verify **Mermaid diagram rendering** in `/project/structure` in both dark and light themes.
