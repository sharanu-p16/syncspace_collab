# SyncSpace — Team Collaboration Platform

SyncSpace is a full-stack web application built for distributed teams to organise real-time communication, collaborative task delivery, and access-controlled file sharing inside one workspace.

---

## Core Modules

- **Authentication & Protected Routes**
  - Email and password sign-up / sign-in backed by **Supabase Auth** with JWT session persistence across page refreshes.
  - Client-side route protection (`ProtectedRoute`) automatically redirects unauthenticated visitors to `/login`.
- **Workspace Hub (`/workspaces`)**
  - View all joined workspaces with role badges (`Owner`, `Admin`, `Member`), member counts, and one-click copyable invite codes.
  - Create new workspaces via the `create_workspace_with_defaults` PostgreSQL RPC or join existing workspaces using an invite code via `join_workspace_by_code`.
- **Real-Time Team Channels**
  - Topic channels (including `#general` and custom channels created by Owners/Admins) backed by PostgreSQL and **Supabase Realtime** `postgres_changes` subscriptions (`INSERT` and `DELETE` events).
  - Deduplicated live message delivery and role-scoped deletion (Members can delete their own messages; Owners and Admins can moderate any message).
- **Collaborative Kanban Task Board**
  - Three-column workflow (**To Do**, **In Progress**, **Done**) with `low`, `medium`, and `high` priority badges, member assignee selection, and instant status transitions.
  - Members can delete tasks they created; Owners and Admins can manage any task.
- **Private Cloud File Vault**
  - Private **Supabase Storage** bucket (`workspace-files`) enforcing workspace-scoped paths (`<workspaceId>/<timestamp>-<sanitisedFileName>`) and a `10 MB` client-side upload limit.
  - Secure previews and downloads generated via short-lived (`60s`) `createSignedUrl` links—never public URLs.
- **Role-Based Access Governance (RBAC + PostgreSQL RLS)**
  - **Workspace Owner:** Full workspace control, promote/demote Admins, remove Members or Admins, and delete the workspace.
  - **Workspace Admin:** Create or delete channels (except `#general`), copy invite codes, remove regular Members, and moderate messages, tasks, and files.
  - **Team Member:** Post messages, create and move Kanban tasks, upload/download files, and delete own content only.
  - **Guest (Unauthenticated Visitor):** Zero workspace data access—restricted to Landing (`/`), Login (`/login`), and Sign-Up (`/signup`), redirected to `/login` on protected routes, and blocked from all database rows and storage objects via PostgreSQL RLS.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite, JavaScript |
| **Routing** | React Router DOM (`react-router-dom`) |
| **Styling & Icons** | Tailwind CSS v3, Lucide React, Inline SVG |
| **Backend & Database** | Supabase (Auth, PostgreSQL + Row-Level Security, Realtime, Storage) |
| **Deployment** | Vercel (configured via `vercel.json` SPA rewrites) |

---

## Application Routes

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Product landing overview, architecture flow, RBAC breakdown, and FAQ |
| `/login` | Public | Email/password authentication (redirects to `/workspaces` if signed in) |
| `/signup` | Public | New user registration with validation and profile provisioning |
| `/workspaces` | Protected | Workspace directory with Create Workspace and Join by Invite Code modals |
| `/workspace/:workspaceId` | Protected | Collaborative workspace dashboard (Channels, Kanban Board, File Vault, Members) |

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
│   └── favicon.svg
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── components/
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

## Supabase Backend Requirements

Ensure your Supabase project provides the following before running locally or deploying:

- **Tables (with RLS enabled):**
  - `profiles` (`id`, `full_name`, `email`)
  - `workspaces` (`id`, `name`, `description`, `invite_code`, `created_by`, `created_at`)
  - `workspace_members` (`id`, `workspace_id`, `user_id`, `role`, `joined_at`)
  - `channels` (`id`, `workspace_id`, `name`, `description`, `created_by`, `created_at`)
  - `messages` (`id`, `channel_id`, `workspace_id`, `sender_id`, `content`, `created_at`)
  - `tasks` (`id`, `workspace_id`, `title`, `description`, `status`, `priority`, `assigned_to`, `created_by`, `created_at`)
  - `files` (`id`, `workspace_id`, `uploaded_by`, `file_name`, `file_size`, `mime_type`, `storage_path`, `created_at`)
- **Database RPC Functions:**
  - `create_workspace_with_defaults(ws_name, ws_desc)`
  - `join_workspace_by_code(code_input)`
- **Storage Bucket:**
  - Private bucket named `workspace-files` with Storage RLS policies scoped to the first path segment (`<workspaceId>/...`).
- **Realtime:**
  - Enabled on `public.messages` for `INSERT` and `DELETE` events.

---

## Local Development

1. **Clone the repository and install dependencies:**

   ```bash
   git clone https://github.com/sharanu-p16/syncspace_collab.git
   cd syncspace_collab
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env` (never commit `.env`):

   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Run the development server:**

   ```bash
   npm run dev
   ```

4. **Lint and build for production:**

   ```bash
   npm run lint
   npm run build
   ```

---

## Deployment (Vercel)

1. Import the GitHub repository into Vercel.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Environment Variables.
3. Deploy — client-side routes are handled automatically by `vercel.json`:

   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
