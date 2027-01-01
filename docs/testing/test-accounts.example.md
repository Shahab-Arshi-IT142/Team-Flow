# Local Team-Flow test accounts

This is a committed template only. Run `npm run seed:development` to create
test accounts and generate the ignored `test-accounts.local.md` file with
random passwords.

- Frontend: http://127.0.0.1:5173/
- Backend API: http://127.0.0.1:3001/api
- Seed command: `npm run seed:development` from the repository root.

## Global role descriptions

- **administrator:** Global administration of users, roles, projects, and teams.
- **project_manager:** Manage assigned projects, their teams, tasks, and final task reviews.
- **team_manager:** Manage assigned teams and perform team task start/review actions.
- **member:** Access assigned projects and tasks; report completion for assigned work.

## Login credentials

| Role | Full Name | Email | Password |
| --- | --- | --- | --- |
| administrator | Generated locally | Generated locally | Stored only in ignored local file |
| project_manager | Generated locally | Generated locally | Stored only in ignored local file |
| team_manager | Generated locally | Generated locally | Stored only in ignored local file |
| member | Generated locally | Generated locally | Stored only in ignored local file |

## Seeded projects

| Project | Status | Start | Deadline | Project Manager | Teams |
| --- | --- | --- | --- | --- | --- |
| Generated locally | Generated locally | Generated locally | Generated locally | Generated locally | Generated locally |

## Teams and membership

| Project | Team | Team Manager | Members |
| --- | --- | --- | --- |
| Generated locally | Generated locally | Generated locally | Generated locally |

## Project access by account

| Email | Projects accessible in the application |
| --- | --- |
| Generated locally | Calculated from role and team/project assignments |
