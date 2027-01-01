# TeamFlow API

Express 5 API backed by MongoDB and Mongoose. Runtime dependencies are declared
in the repository-root `package.json`, so client and server use the shared
root `node_modules` and `package-lock.json`.

## Local setup

1. Start MongoDB Community Server. Compass is a GUI; it does not replace the
   MongoDB server process.
2. Copy the root `.env.example` to `.env` and set a private random
   `JWT_SECRET` of at least 32 characters. The default URI targets the local
   MongoDB database `teamflow`.
3. From the repository root, run `npm install`.
4. On a fresh database with no user accounts, run `npm run bootstrap:admin`.
   This one-time operator bootstrap prompts for the first administrator's
   name, email, and password; password input is not echoed. Do not run it on a
   database that already has users.
5. Before using an existing database, inspect legacy manager assignments with
   `npm run migrate:global-roles --workspace=server`. Resolve any reported
   role conflicts, then explicitly apply the migration with
   `npm run migrate:global-roles --workspace=server -- --apply`.
6. For a local role/workflow dataset, set `NODE_ENV=development` and use the
   local `teamflow` MongoDB database, then run `npm run seed:development`.
   The script refuses remote or unverified databases and stores generated
   passwords in the gitignored `docs/testing/test-accounts.local.md`.
7. Run `npm run dev:server`; the API listens at `http://127.0.0.1:3001`.
   `GET /api/health` reports whether MongoDB is connected.

Public self-registration is disabled. After the first administrator is
bootstrapped, every account must be created by an authenticated administrator
through the application. Public users can sign in but cannot create accounts
or assign roles. Administrator account creation requires a name, email,
initial password, and primary global role.

## Roles and assignments

Every user has exactly one global role: `member`, `team_manager`,
`project_manager`, or `administrator`. Role is independent from resource
assignments. A team manager may manage multiple teams; a project manager may
manage multiple projects. Each team has one manager, and each project has one
project manager. Administrators can manage users, roles, projects, teams, and
these assignments globally.

## Workflow

- Each project board must retain at least one column for each workflow stage.
  Project managers can add custom columns or remove empty ones; columns with
  tasks cannot be removed until those tasks are moved within their current stage.
- Teams belong to one project and have one active `team_manager` plus members.
- New tasks default to the project's `todo` column and must belong to one or
  more teams. If individual assignees are omitted, selected team members are
  assigned by default, or the team manager if the team has no members.
- A manager of an assigned team starts a task from `todo` to `doing`.
- Every assignee, including a team manager assigned to the task, reports their
  own completion. Each assigned team manager approves their team's work.
- The task enters `review` only after every assigned team has approved.
- The project manager (or an administrator) makes the final decision. Approval
  moves the task to `done`; rejection requires feedback and an edit, then
  returns the task to `doing` and resets completion/team approvals.
- Team rejection also returns the task to active work, clears completion
  reports, and requires every team to review it again.
- Task history is stored on the task document. Optimistic concurrency returns
  HTTP 409 when overlapping updates need a reload and retry.

## API

Only health and login are unauthenticated. All other endpoints require
`Authorization: Bearer <token>`. Administrator routes additionally require the
administrator global role.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API and MongoDB readiness |
| `POST` | `/api/auth/login` | Sign in and receive a JWT |
| `GET` | `/api/auth/me` | Current account |
| `GET`, `POST` | `/api/admin/users` | List accounts; create an account with name, email, initial password, and role |
| `PATCH` | `/api/admin/users/:id` | Update account details, active state, or primary role |
| `GET`, `POST` | `/api/projects` | List accessible projects; project managers create their own and administrators assign a manager |
| `GET`, `PATCH` | `/api/projects/:id` | Read/update project and board; administrators can reassign the project manager |
| `GET`, `POST` | `/api/projects/:id/teams` | List or create project teams |
| `GET` | `/api/projects/:id/users` | List active team members and team managers available for assignment |
| `GET`, `PATCH` | `/api/teams` and `/api/teams/:id` | List/manage teams; assigned team managers manage team information and members |
| `GET` | `/api/tasks` | List accessible tasks; supports `projectId` and `stage` filters |
| `POST` | `/api/projects/:projectId/tasks` | Create a task |
| `GET`, `PATCH` | `/api/tasks/:id` | Read or edit a task |
| `POST` | `/api/tasks/:id/start` | Assigned team manager starts work; administrator has global access |
| `POST` | `/api/tasks/:id/completion` | Assignee reports or withdraws completion |
| `POST` | `/api/tasks/:id/team-review/:teamId` | Assigned team manager approves or returns team work |
| `POST` | `/api/tasks/:id/project-review` | Project manager or administrator makes the final decision |

Task lists are ordered by priority (`critical`, `high`, `medium`, `low`) and
then nearest due date. Backend authorization checks role and resource scope;
frontend visibility is not a security boundary.
