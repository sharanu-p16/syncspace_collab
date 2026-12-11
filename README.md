# SyncSpace — Team Collaboration Platform

> **Real-time team communication, Kanban task delivery, private cloud file sharing, and workspace analytics inside one unified platform.**

**Live Demo:** [https://syncspacecollab.vercel.app](https://syncspacecollab.vercel.app)

---

## Problem Statement & Market Research Summary

**Problem Statement:** Distributed teams need a web application for communication, file sharing, and collaborative work.

Across modern remote and hybrid engineering teams, daily collaboration often fragments across separate chat apps, standalone task trackers, and scattered cloud folders. Teams lose context switching tabs, duplicate status updates, and struggle with inconsistent access permissions when external collaborators or new hires join.

SyncSpace solves this gap by consolidating **real-time topic channels**, a **three-stage Kanban board**, a **private Cloud File Vault**, **workspace analytics & AI sprint co-pilot insights**, and **strict four-tier Role-Based Access Control (RBAC)** backed by PostgreSQL Row-Level Security (RLS) in one fast web application.

---

## Key Features Implemented

- **Real-Time Channels**
  - Organised channels (`#general` plus Owner/Admin-managed topic channels) powered by PostgreSQL and **Supabase Realtime** (`INSERT` and `DELETE` subscriptions).
  - Instant deduplicated message delivery, sender role attribution, and role-scoped moderation.
- **Collaborative Kanban Board**
  - Three-column workflow (**To Do**, **In Progress**, **Done**) with `high`, `medium`, and `low` priority badges, member assignees, quick stage transitions, and role-checked deletion.
- **Private Cloud Vault**
  - Private **Supabase Storage** bucket (`workspace-files`) enforcing workspace-scoped paths (`<workspaceId>/<timestamp>-<sanitisedFileName>`) and a `10 MB` client-side upload limit.
  - Short-lived (`60s`) signed URLs (`createSignedUrl`) for secure previews and file downloads—never public bucket URLs—with automatic orphan cleanup if metadata persistence fails.
- **4-Tier RBAC + PostgreSQL RLS**
  - **Workspace Owner:** Full workspace governance, promote/demote Admins, remove Admins/Members, and permanently delete the workspace.
  - **Workspace Admin:** Create/delete channels (except `#general`), share invite codes, remove regular Members, and moderate messages, tasks, and files.
  - **Team Member:** Post messages, create/move Kanban tasks, upload/download files, leave workspace, and delete own content only.
  - **Guest (Unauthenticated Visitor):** Zero workspace data access—restricted to Landing (`/`), Login (`/login`), and Sign-Up (`/signup`), redirected to `/login` on protected routes, and blocked from all database rows and storage files via PostgreSQL RLS.
- **Live Analytics & AI Co-Pilot**
  - Real-time KPIs (**Task Completion Rate**, **Active Tasks**, **Total Messages**, and **Cloud Storage Used / 10 MB**), workflow and priority bar breakdowns, and member activity metrics.
  - Interactive **SyncSpace AI Co-Pilot** featuring one-click **Generate Sprint Brief**, **Detect Bottlenecks**, and **AI Task Suggester & Auto-Add** (inserts tailored tasks directly into PostgreSQL `tasks`).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite, JavaScript |
| **Routing** | React Router DOM (`react-router-dom`) |
| **Styling & Icons** | Tailwind CSS v3, Lucide React, Inline SVG |
| **Backend & Database** | Supabase (Auth, PostgreSQL + Row-Level Security, Realtime, Private Storage) |
| **Hosting** | Vercel (with `vercel.json` SPA rewrites) |

---

## Project Structure

```text
collaboration_platform_web/
├── .env.example
├── .gitignore
├── PROJECT_SPEC.md
├── README.md
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vercel.json
├── vite.config.js
├── public/
│   ├── demo.gif
│   ├── demo.mp4
│   └── favicon.svg
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── components/
    │   ├── analytics/
    │   │   └── AnalyticsAIPanel.jsx
    │   ├── chat/
    │   │   └── ChatPanel.jsx
    │   ├── files/
    │   │   └── FileVault.jsx
    │   ├── layout/
    │   │   ├── AuthLayout.jsx
    │   │   └── ProtectedRoute.jsx
    │   ├── members/
    │   │   └── MembersPanel.jsx
    │   ├── tasks/
    │   │   └── TaskBoard.jsx
    │   └── ui/
    │       └── WorkspaceUI.jsx
    ├── context/
    │   └── AuthContext.jsx
    ├── lib/
    │   ├── supabaseClient.js
    │   └── workspaceHelpers.js
    └── pages/
        ├── LandingPage.jsx
        ├── LoginPage.jsx
        ├── SignupPage.jsx
        ├── WorkspaceDashboardPage.jsx
        └── WorkspaceHubPage.jsx
```

---

## Quick Local Setup

1. **Clone and install dependencies:**

   ```bash
   git clone https://github.com/sharanu-p16/syncspace_collab.git
   cd syncspace_collab
   npm install
   ```

2. **Configure `.env`:**

   Copy `.env.example` to `.env` (strictly gitignored—never commit `.env`):

   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Start locally or verify build:**

   ```bash
   npm run dev
   npm run lint
   npm run build
   ```

---

## How to Contribute

Contributions, improvements, and bug reports are welcome:

1. **Fork** this repository on GitHub (`https://github.com/sharanu-p16/syncspace_collab`).
2. **Create a feature branch** from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. **Commit** your changes clearly after running `npm run lint` and `npm run build`:
   ```bash
   git commit -m "Describe your improvement"
   ```
4. **Push** your branch and open a **Pull Request** against `main` with a clear summary of your changes.
