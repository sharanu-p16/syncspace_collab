# SyncSpace — Team Collaboration Platform

## 1. Project Overview

- **Project Title:** SyncSpace — Team Collaboration Platform
- **Problem Statement:** Distributed teams need a unified web application for communication, file sharing, and collaborative work.
- **Student:** Sharanabasappagouda (USN: `R25EJ137`)
- **Programme & Institution:** 2nd Year B.Tech CS&IT, REVA University, Bengaluru
- **Course & Faculty Guide:** Web Application Development — Asst. Prof. Kasi Viswanath J.

---

## 2. Architecture & Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend Framework** | React 18+ (Vite, JavaScript) | Fast single-page application (SPA) with component-driven UI |
| **Routing** | React Router DOM | Client-side navigation and protected route guards |
| **Styling & Icons** | Tailwind CSS v3, Lucide React, Inline SVG | Tessel Desk Editorial SaaS design tokens, hairline grids, and vector iconography |
| **Backend & Database** | Supabase (PostgreSQL + RLS) | Relational data storage with Row-Level Security policies |
| **Authentication** | Supabase Auth | Email/password sign-in, session management, and authorisation checks |
| **Real-Time & Storage** | Supabase Realtime & Storage | Live channel messaging updates and secure team file vault |
| **Deployment** | Vercel + GitHub | Continuous deployment with SPA rewrite rules |

---

## 3. UI Theme Specification (Tessel Desk Editorial SaaS)

SyncSpace uses the **Tessel Desk Editorial SaaS** design system across its landing surface, authentication views, and future workspace modules (Dashboard, Channels, Kanban Board, File Vault):

- **Background & Surface Tokens:**
  - **Outer Architectural Frame (`--td-frame`):** Vermilion (`#e5452b`) with responsive frame padding (`clamp(8px, 2.4vw, 34px)`)
  - **Page Surface (`--td-page`):** Warm Cream (`#f5f1e8`) — Dark mode: `#15120e`
  - **Card Surface (`--td-card`):** Ivory White (`#fffdf8`) — Dark mode: `#1f1a15`
  - **Announcement Strip (`--td-mint` / `--td-mint-ink`):** Soft Mint (`#c4ecd6`) with Forest Ink (`#1e5c3e`) — Dark mode: `#1c3a2b` / `#b8ecd0`
  - **CTA Atmospheric Glow (`--td-peach`):** Warm Peach (`#ffd2b5`) — Dark mode: `#5a2a1a`
  - **Preloader Cream Ink:** `#fff6ec`
- **Ink & Typography Tokens:**
  - **Primary Ink (`--td-ink`):** Deep Espresso Charcoal (`#17140f`) — Dark mode: `#f3ede1`
  - **Muted Ink (`--td-mute`):** Warm Umber Slate (`#6d665a`) — Dark mode: `#b0a797`
  - **Soft Ink (`--td-soft`):** Warm Stone (`#a39b8c`) — Dark mode: `#7a7265`
  - **Sans Stack:** `"Inter", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif`
  - **Mono Stack:** `ui-monospace, "JetBrains Mono", "SF Mono", Menlo, Consolas, monospace` (uppercase `11px`, `0.14em` tracking for labels and buttons)
- **Accent & Status Tokens:**
  - **Primary Accent (`--td-red` / `--td-red-ink`):** Vermilion (`#e5452b`) / Hover Vermilion (`#c9341c`) — Dark mode hover: `#ff6a4d`
  - **Secondary Dark Action (`--td-box` / `--td-box-ink`):** `#17140f` / `#ffffff` — Dark mode: `#f3ede1` / `#17140f`
  - **Live / Completed Accent (`--td-green`):** Emerald (`#2a9a63`) — Dark mode: `#4cc38a`
- **Borders, Radii & Motion:**
  - **Hairline Borders:** `1px solid var(--td-line)` (`rgba(23, 20, 15, 0.11)`) and `1px solid var(--td-line2)` (`rgba(23, 20, 15, 0.20)`)
  - **Radii:** Sharp architectural `0px` corners on containers, panels, and split CTA buttons; subtle `1.5px`–`14px` radii on icon marks, badges, and status indicators
  - **Base Theme Variables (`src/index.css`):** `--color-background`, `--color-foreground`, `--color-muted-foreground`, `--color-border`, `--color-primary`
  - **Motion Standard:** Easing `cubic-bezier(.22, .8, .24, 1)` (`--td-ease`), CSS keyframes (`td-draw`, `td-tile`, `td-rise`, `td-fade`, `td-drop`, `td-float`, `td-ping`, `td-blink`, `td-spin`, `td-slide`, `td-ring`, `td-chip`, `td-nudge`), `IntersectionObserver` reveals, damped `requestAnimationFrame` scroll/pointer motion, and full `prefers-reduced-motion: reduce` support.

---

## 4. Core Modules

1. **Auth & Protected Routes**
   - User registration, login, and session persistence via Supabase Auth.
   - Route guards restricting workspace views to authenticated users and automatically redirecting unauthenticated visitors to `/login`.
2. **Real-Time Team Channels**
   - Organised workspace channels (e.g., `#general`, `#engineering`) powered by PostgreSQL and Supabase Realtime subscriptions.
   - Instant message delivery, sender attribution, and channel navigation.
3. **Collaborative Kanban Task Board**
   - Shared task tracking across three workflow stages: `todo` (`To Do`), `in_progress` (`In Progress`), and `done` (`Done`).
   - Assignees, priority flags, and real-time board synchronisation.
4. **Cloud File Vault**
   - Centralised repository for uploading, organising, previewing metadata, and downloading team documents via Supabase Storage + PostgreSQL metadata.
5. **Role-Based Access Governance (RBAC + PostgreSQL RLS)**
   - Strict workspace-level permissions across four tiers:
     - **Workspace Owner:** Full workspace control, promote/demote Admins, and delete workspace.
     - **Workspace Admin:** Create/delete channels, invite/remove Members, and moderate any message, task, or file.
     - **Team Member:** Send messages, create/move Kanban tasks, upload/download files, and delete own content only.
     - **Guest (Unauthenticated Visitor):** Zero workspace data access — can only view Landing, Login, and Sign-Up routes, automatically redirected to `/login` on protected URLs, and blocked from all database rows and storage files via PostgreSQL RLS.

---

## 5. Planned PostgreSQL Database Schema

All tables reside in the `public` schema with Supabase Row-Level Security (RLS) enabled:

1. **`profiles`** — Stores user profile metadata linked to `auth.users` (`id`, `full_name`, `avatar_url`, `updated_at`).
2. **`workspaces`** — Represents collaborative team spaces (`id`, `name`, `slug`, `owner_id`, `created_at`).
3. **`workspace_members`** — Maps users to workspaces with assigned governance roles (`id`, `workspace_id`, `user_id`, `role`, `joined_at`).
4. **`channels`** — Stores topic-based communication channels inside a workspace (`id`, `workspace_id`, `name`, `description`, `created_by`, `created_at`).
5. **`messages`** — Persists channel chat messages for real-time delivery (`id`, `channel_id`, `workspace_id`, `user_id`, `content`, `created_at`).
6. **`tasks`** — Tracks Kanban board items (`id`, `workspace_id`, `title`, `description`, `status` [`todo` | `in_progress` | `done`], `priority`, `assignee_id`, `created_by`, `created_at`).
7. **`files`** — Indexes uploaded file metadata backed by Supabase Storage (`id`, `workspace_id`, `uploader_id`, `file_name`, `file_path`, `file_size`, `mime_type`, `created_at`).

---

## 6. Folder Structure

```text
collaboration_platform_web/
├── .env.example
├── .gitignore
├── PROJECT_SPEC.md
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vercel.json
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── components/
    │   └── layout/
    │       └── AuthLayout.jsx
    ├── context/
    ├── lib/
    └── pages/
        ├── LandingPage.jsx
        ├── LoginPage.jsx
        └── SignupPage.jsx
```

---

## 7. Strict Engineering Constraints

- **Editorial SaaS UI Only:** Crisp Tessel Desk Editorial SaaS product interface — structured hairline grids, warm cream/ivory surfaces, and vermilion architectural framing.
- **No Next.js:** Pure React 18+ SPA bundled with Vite in JavaScript (no TypeScript).
- **No 3D / WebGL / Laggy Animations:** Fast, lightweight inline SVG and CSS transitions with `prefers-reduced-motion: reduce` support; zero heavy 3D canvases.
- **Environment Security:** `.env` and local secret files are strictly gitignored; only `.env.example` with placeholder keys is committed.
- **Language Standard:** Indian/British English spelling across all UI copy and product documentation (e.g., *Organise*, *Authorisation*, *Behaviour*, *Centred*, *Synchronised*).
