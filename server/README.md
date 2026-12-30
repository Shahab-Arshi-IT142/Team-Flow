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
4. Create the first project manager with `npm run bootstrap:manager`. This
   one-time local CLI prompts for the manager identity and reads the password
   without echoing it in an interactive terminal.
5. Run `npm run dev:server`; the API listens at `http://127.0.0.1:3001`.
   `GET /api/health` reports whether MongoDB is connected.

For local UI and workflow testing, run `npm run seed:test-users` from the
repository root. It creates a demo project manager, a team manager, a team
member, their test project/team, and one Todo task. Each run generates new
passwords for these reserved `@example.test` accounts, resets their passwords,
and prints the credentials; the passwords are never stored in the repository.
The script refuses to run against a non-local MongoDB URI or a database other
than `teamflow`.

Public registration always creates a regular member account. A project manager
can promote another registered account through the role-management API. Team
manager privileges are assigned to a team, not encoded as a mutually exclusive
global role, so a team manager can also be an assignee.

## Workflow

- A project has one owner/manager; a manager can own multiple projects.
- Each project board must retain at least one column for each workflow stage.
  Managers can add custom columns or remove empty ones; columns containing
  tasks cannot be removed until those tasks are moved within their current stage.
- Teams belong to one project and have one manager plus regular members.
- New tasks default to the project's `todo` column and must belong to one or
  more teams. If no individual assignees are provided, every selected team's
  members are assigned by default (or that team's manager if it has no members).
  A project manager can select another valid initial column.
- Any manager of an assigned team can start a task from `todo` to `doing`.
- Every assignee on a task, including an assigned team manager, reports their
  own completion. Each assigned team manager then approves their team's work.
- The task enters `review` only after every assigned team has approved.
- Only the project manager can approve a task to `done`. A rejection requires
  feedback and at least one task edit, then returns the task to `doing` and
  resets member/team approvals.
- Team rejection also returns the task to active work, clears completion
  reports, and requires every team to review it again.
- Task history is stored on the task document. Optimistic concurrency returns
  HTTP 409 when overlapping updates need a reload and retry.

## API

All endpoints except registration, login, and health require
`Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API and MongoDB readiness |
| `POST` | `/api/auth/register` | Register as a regular member |
| `POST` | `/api/auth/login` | Sign in and receive a JWT |
| `GET` | `/api/auth/me` | Current account |
| `GET`, `POST` | `/api/projects` | List accessible projects; create a project |
| `GET`, `PATCH` | `/api/projects/:id` | Read or update a project and its board |
| `GET`, `POST` | `/api/projects/:id/teams` | List or create project teams |
| `GET` | `/api/projects/:id/users` | List active member accounts for assignment |
| `GET`, `PATCH` | `/api/teams` and `/api/teams/:id` | List or manage teams |
| `GET` | `/api/tasks` | List accessible tasks; supports `projectId` and `stage` filters |
| `POST` | `/api/projects/:projectId/tasks` | Create a task |
| `GET`, `PATCH` | `/api/tasks/:id` | Read or edit a task |
| `POST` | `/api/tasks/:id/start` | A relevant team manager starts work |
| `POST` | `/api/tasks/:id/completion` | Assignee reports or withdraws completion |
| `POST` | `/api/tasks/:id/team-review/:teamId` | Team manager approves or returns team work |
| `POST` | `/api/tasks/:id/project-review` | Project manager approves or edits and rejects |
| `POST` | `/api/users/:id/promote-to-project-manager` | Project manager promotes a member |

Task list priority order is `critical`, `high`, `medium`, `low`, then nearest
due date. Server-side authorization is checked against project ownership,
team management, and task assignment on every protected operation.
