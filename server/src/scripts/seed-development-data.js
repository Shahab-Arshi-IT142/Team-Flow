import bcrypt from 'bcryptjs'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { getEnvironment } from '../config/env.js'
import { ROLES } from '../constants/roles.js'
import { Project } from '../models/Project.js'
import { Task } from '../models/Task.js'
import { Team } from '../models/Team.js'
import { User } from '../models/User.js'
import {
  areAllTeamReviewsApproved,
  areAssigneesComplete,
  getTeamAssigneeIds,
} from '../services/taskWorkflow.js'
import {
  assertSafeSeedEnvironment,
  generatePassword,
  mergeCredentialRows,
  parseCredentialRows,
  renderCredentialTable,
  stableObjectId,
  writeCredentialsFile,
} from './seed-development-data-utils.js'

const credentialsPath = fileURLToPath(new URL('../../../docs/testing/test-accounts.local.md', import.meta.url))
const roles = {
  [ROLES.ADMINISTRATOR]: 'Global administration of users, roles, projects, and teams.',
  [ROLES.PROJECT_MANAGER]: 'Manage assigned projects, their teams, tasks, and final task reviews.',
  [ROLES.TEAM_MANAGER]: 'Manage assigned teams and perform team task start/review actions.',
  [ROLES.MEMBER]: 'Access assigned projects and tasks; report completion for assigned work.',
}

const accounts = [
  { key: 'admin', name: 'Emily Carter', email: 'admin@teamflow.example.test', role: ROLES.ADMINISTRATOR },
  { key: 'pm-grace', name: 'Grace Liu', email: 'grace.liu.pm@teamflow.example.test', role: ROLES.PROJECT_MANAGER },
  { key: 'pm-mateo', name: 'Mateo Ramirez', email: 'mateo.ramirez.pm@teamflow.example.test', role: ROLES.PROJECT_MANAGER },
  { key: 'tm-ava', name: 'Ava Patel', email: 'ava.patel.tm@teamflow.example.test', role: ROLES.TEAM_MANAGER },
  { key: 'tm-noah', name: 'Noah Chen', email: 'noah.chen.tm@teamflow.example.test', role: ROLES.TEAM_MANAGER },
  { key: 'member-sofia', name: 'Sofia Kim', email: 'sofia.kim@teamflow.example.test', role: ROLES.MEMBER },
  { key: 'member-ethan', name: 'Ethan Brooks', email: 'ethan.brooks@teamflow.example.test', role: ROLES.MEMBER },
  { key: 'member-priya', name: 'Priya Desai', email: 'priya.desai@teamflow.example.test', role: ROLES.MEMBER },
  { key: 'member-lucas', name: 'Lucas Morgan', email: 'lucas.morgan@teamflow.example.test', role: ROLES.MEMBER },
  { key: 'member-mia', name: 'Mia Thompson', email: 'mia.thompson@teamflow.example.test', role: ROLES.MEMBER },
]

const accountsByKey = new Map(accounts.map((account) => [account.key, account]))

const projects = [
  {
    key: 'customer-portal',
    name: 'Customer Portal Modernization',
    description: 'Refresh account self-service, accessibility, and profile workflows.',
    status: 'active',
    startDaysAgo: 75,
    deadlineDaysFromNow: 35,
    projectManager: 'pm-grace',
    columns: [
      { key: 'intake', name: 'Backlog', stage: 'todo', order: 0 },
      { key: 'implementation', name: 'Implementation', stage: 'doing', order: 1 },
      { key: 'quality-review', name: 'Quality review', stage: 'review', order: 2 },
      { key: 'released', name: 'Released', stage: 'done', order: 3 },
    ],
    teams: [
      { key: 'customer-web', name: 'Customer Web', manager: 'tm-ava', members: ['member-sofia', 'member-lucas'] },
      { key: 'customer-qa', name: 'Customer Experience QA', manager: 'tm-noah', members: ['member-ethan', 'member-mia'] },
    ],
    tasks: [
      {
        key: 'profile-dashboard',
        title: 'Refresh the customer profile dashboard',
        description: 'Deliver a responsive account overview with clear billing and profile actions.',
        priority: 'high',
        stage: 'doing',
        teams: ['customer-web'],
        assignees: ['member-sofia', 'member-lucas'],
        completed: ['member-sofia'],
        dueDaysFromNow: 12,
      },
      {
        key: 'accessibility-audit',
        title: 'Complete the account-flow accessibility audit',
        description: 'Validate keyboard navigation, contrast, and screen-reader labels across account flows.',
        priority: 'medium',
        stage: 'review',
        teams: ['customer-qa'],
        assignees: ['member-ethan'],
        completed: ['member-ethan'],
        dueDaysFromNow: 4,
      },
      {
        key: 'profile-preferences',
        title: 'Add self-service profile preferences',
        description: 'Allow customers to manage contact preferences and notification settings.',
        priority: 'low',
        stage: 'todo',
        teams: ['customer-web'],
        assignees: ['member-sofia'],
        completed: [],
        dueDaysFromNow: 28,
      },
    ],
  },
  {
    key: 'field-operations',
    name: 'Mobile Field Operations',
    description: 'Improve offline work capture, technician check-in, and device compatibility.',
    status: 'active',
    startDaysAgo: 52,
    deadlineDaysFromNow: 63,
    projectManager: 'pm-grace',
    columns: [
      { key: 'queued', name: 'Queued', stage: 'todo', order: 0 },
      { key: 'field-build', name: 'Field build', stage: 'doing', order: 1 },
      { key: 'field-test', name: 'Field test', stage: 'review', order: 2 },
      { key: 'rolled-out', name: 'Rolled out', stage: 'done', order: 3 },
    ],
    teams: [
      { key: 'mobile-app', name: 'Mobile Product', manager: 'tm-noah', members: ['member-sofia', 'member-lucas'] },
      { key: 'mobile-qa', name: 'Mobile Device QA', manager: 'tm-ava', members: ['member-ethan', 'member-mia'] },
    ],
    tasks: [
      {
        key: 'offline-queue',
        title: 'Synchronize the offline work queue',
        description: 'Queue field updates locally and resolve synchronization conflicts on reconnect.',
        priority: 'critical',
        stage: 'doing',
        teams: ['mobile-app', 'mobile-qa'],
        assignees: ['member-sofia', 'member-ethan'],
        completed: ['member-sofia'],
        dueDaysFromNow: 9,
      },
      {
        key: 'technician-checkin',
        title: 'Ship location-aware technician check-in',
        description: 'Capture an auditable arrival event with a clear fallback when location is unavailable.',
        priority: 'high',
        stage: 'done',
        teams: ['mobile-app'],
        assignees: ['member-sofia'],
        completed: ['member-sofia'],
        dueDaysFromNow: -8,
      },
      {
        key: 'device-matrix',
        title: 'Build the supported-device compatibility matrix',
        description: 'Document operating-system coverage and validate the top field-device configurations.',
        priority: 'medium',
        stage: 'todo',
        teams: ['mobile-qa'],
        assignees: ['member-ethan'],
        completed: [],
        dueDaysFromNow: 48,
      },
    ],
  },
  {
    key: 'analytics-platform',
    name: 'Service Analytics and Forecasting',
    description: 'Establish trusted service metrics, data quality controls, and forecast alerts.',
    status: 'completed',
    startDaysAgo: 150,
    deadlineDaysFromNow: -18,
    projectManager: 'pm-mateo',
    columns: [
      { key: 'intake', name: 'Data intake', stage: 'todo', order: 0 },
      { key: 'pipeline', name: 'Pipeline delivery', stage: 'doing', order: 1 },
      { key: 'validation', name: 'Validation', stage: 'review', order: 2 },
      { key: 'published', name: 'Published', stage: 'done', order: 3 },
    ],
    teams: [
      { key: 'data-engineering', name: 'Data Engineering', manager: 'tm-ava', members: ['member-priya', 'member-sofia'] },
      { key: 'service-insights', name: 'Service Insights', manager: 'tm-noah', members: ['member-priya', 'member-ethan'] },
    ],
    tasks: [
      {
        key: 'ingestion-quality',
        title: 'Add ingestion quality gates',
        description: 'Reject malformed source batches and publish actionable validation summaries.',
        priority: 'high',
        stage: 'done',
        teams: ['data-engineering'],
        assignees: ['member-priya'],
        completed: ['member-priya'],
        dueDaysFromNow: -35,
      },
      {
        key: 'service-kpis',
        title: 'Publish the executive service KPI dashboard',
        description: 'Align operational definitions and deliver a reviewed service-performance dashboard.',
        priority: 'medium',
        stage: 'done',
        teams: ['service-insights'],
        assignees: ['member-priya', 'member-ethan'],
        completed: ['member-priya', 'member-ethan'],
        dueDaysFromNow: -24,
      },
      {
        key: 'forecast-alerts',
        title: 'Deliver forecast drift alerts',
        description: 'Flag forecast drift with a documented threshold and a traceable alert history.',
        priority: 'critical',
        stage: 'done',
        teams: ['data-engineering', 'service-insights'],
        assignees: ['member-priya'],
        completed: ['member-priya'],
        dueDaysFromNow: -20,
      },
    ],
  },
  {
    key: 'partner-onboarding',
    name: 'Partner Onboarding Platform',
    description: 'Plan a secure partner setup journey, credential exchange, and webhook lifecycle.',
    status: 'planning',
    startDaysAgo: 8,
    deadlineDaysFromNow: 112,
    projectManager: 'pm-mateo',
    columns: [
      { key: 'discovery', name: 'Discovery', stage: 'todo', order: 0 },
      { key: 'design-build', name: 'Design and build', stage: 'doing', order: 1 },
      { key: 'partner-review', name: 'Partner review', stage: 'review', order: 2 },
      { key: 'launched', name: 'Launched', stage: 'done', order: 3 },
    ],
    teams: [
      { key: 'partner-api', name: 'Partner API', manager: 'tm-noah', members: ['member-lucas', 'member-priya'] },
      { key: 'partner-experience', name: 'Partner Experience', manager: 'tm-ava', members: ['member-sofia', 'member-mia'] },
    ],
    tasks: [
      {
        key: 'credential-exchange',
        title: 'Design partner credential exchange',
        description: 'Specify the secure credential lifecycle and service-to-service handshake.',
        priority: 'high',
        stage: 'todo',
        teams: ['partner-api'],
        assignees: ['member-lucas'],
        completed: [],
        dueDaysFromNow: 64,
      },
      {
        key: 'setup-wizard',
        title: 'Map the guided partner setup wizard',
        description: 'Define onboarding steps, validation states, and support hand-offs.',
        priority: 'medium',
        stage: 'todo',
        teams: ['partner-experience'],
        assignees: ['member-sofia', 'member-mia'],
        completed: [],
        dueDaysFromNow: 82,
      },
      {
        key: 'webhook-lifecycle',
        title: 'Plan webhook retry and audit behavior',
        description: 'Document delivery retries, replay controls, and partner-visible audit events.',
        priority: 'low',
        stage: 'todo',
        teams: ['partner-api'],
        assignees: ['member-lucas', 'member-priya'],
        completed: [],
        dueDaysFromNow: 96,
      },
    ],
  },
  {
    key: 'workflow-automation',
    name: 'Internal Workflow Automation',
    description: 'Automate approvals and incident routing while validating operational safeguards.',
    status: 'on_hold',
    startDaysAgo: 66,
    deadlineDaysFromNow: 43,
    projectManager: 'pm-mateo',
    columns: [
      { key: 'intake', name: 'Automation backlog', stage: 'todo', order: 0 },
      { key: 'configuration', name: 'Configuration', stage: 'doing', order: 1 },
      { key: 'operations-review', name: 'Operations review', stage: 'review', order: 2 },
      { key: 'enabled', name: 'Enabled', stage: 'done', order: 3 },
    ],
    teams: [
      { key: 'workflow-automation', name: 'Workflow Automation', manager: 'tm-ava', members: ['member-priya', 'member-mia'] },
      { key: 'service-operations', name: 'Service Operations', manager: 'tm-noah', members: ['member-ethan', 'member-mia'] },
    ],
    tasks: [
      {
        key: 'scheduled-approvals',
        title: 'Configure approvals for scheduled workflows',
        description: 'Add auditable approval gates before high-impact scheduled jobs execute.',
        priority: 'high',
        stage: 'doing',
        teams: ['workflow-automation'],
        assignees: ['member-priya', 'member-mia'],
        completed: ['member-priya'],
        dueDaysFromNow: 15,
      },
      {
        key: 'incident-routing',
        title: 'Review automated incident routing',
        description: 'Validate service ownership rules and escalation paths for recurring incidents.',
        priority: 'critical',
        stage: 'review',
        teams: ['service-operations'],
        assignees: ['member-ethan', 'member-mia'],
        completed: ['member-ethan', 'member-mia'],
        dueDaysFromNow: 7,
      },
      {
        key: 'recovery-playbook',
        title: 'Document cross-system recovery steps',
        description: 'Define recoverable checkpoints and a safe manual fallback for stalled workflows.',
        priority: 'medium',
        stage: 'todo',
        teams: ['workflow-automation', 'service-operations'],
        assignees: ['member-priya', 'member-ethan', 'member-mia'],
        completed: [],
        dueDaysFromNow: 38,
      },
    ],
  },
]

function daysFromToday(offset) {
  const date = new Date()
  date.setUTCHours(12, 0, 0, 0)
  date.setUTCDate(date.getUTCDate() + offset)
  return date
}

function accountByKey(key) {
  const account = accountsByKey.get(key)
  if (!account) throw new Error(`Seed definition references unknown account ${key}.`)
  return account
}

function renderLocalCredentialsDocument(rows, projectRows, teamRows, accessRows) {
  const projectTable = [
    '| Project | Status | Start | Deadline | Project Manager | Teams |',
    '| --- | --- | --- | --- | --- | --- |',
    ...projectRows.map((project) => (
      `| ${project.name} | ${project.status} | ${project.startAt.toISOString().slice(0, 10)} | ${project.dueAt.toISOString().slice(0, 10)} | ${project.projectManagerName} | ${project.teamNames.join(', ')} |`
    )),
  ]
  const teamTable = [
    '| Project | Team | Team Manager | Members |',
    '| --- | --- | --- | --- |',
    ...teamRows.map((team) => (
      `| ${team.projectName} | ${team.name} | ${team.managerName} | ${team.memberNames.join(', ') || 'No additional members'} |`
    )),
  ]
  const accessTable = [
    '| Email | Projects accessible in the application |',
    '| --- | --- |',
    ...accessRows.map(({ email, projectNames }) => (
      `| ${email} | ${projectNames.join(', ') || 'None assigned'} |`
    )),
  ]

  return [
    '# Local Team-Flow test accounts',
    '',
    '> Generated for local development by `npm run seed:development`. This file is gitignored and contains generated passwords.',
    '',
    '- Frontend: http://127.0.0.1:5173/',
    '- Backend API: http://127.0.0.1:3001/api',
    '- Seed command: `npm run seed:development` from the repository root.',
    '',
    '## Global role descriptions',
    '',
    ...Object.entries(roles).map(([role, description]) => `- **${role}:** ${description}`),
    '',
    '## Login credentials',
    '',
    renderCredentialTable(rows),
    '',
    '## Seeded projects',
    '',
    ...projectTable,
    '',
    '## Teams and membership',
    '',
    ...teamTable,
    '',
    '## Project access by account',
    '',
    ...accessTable,
    '',
  ].join('\n')
}

function accountRegex(email) {
  const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^${escapedEmail}$`, 'i')
}

async function preflightAccounts(existingCredentialRows) {
  const credentialsByEmail = new Map(
    existingCredentialRows.map((row) => [row.email.toLowerCase(), row]),
  )
  const existingUsers = await User.find({
    email: { $in: accounts.map(({ email }) => accountRegex(email)) },
  }).select('+passwordHash')
  const usersByEmail = new Map()
  for (const user of existingUsers) {
    const email = user.email.toLowerCase()
    if (usersByEmail.has(email)) {
      throw new Error(`Multiple database accounts match the reserved seed email ${email}.`)
    }
    usersByEmail.set(email, user)
  }

  const knownPasswords = new Set(
    existingCredentialRows.map((row) => row.password).filter(Boolean),
  )
  const states = []
  for (const account of accounts) {
    const email = account.email.toLowerCase()
    const existingUser = usersByEmail.get(email)
    const credentialRow = credentialsByEmail.get(email)
    if (existingUser && !credentialRow?.password) {
      throw new Error(`Seed account ${email} exists but its local password is unavailable; refusing to reset it.`)
    }

    const password = credentialRow?.password || generatePassword(knownPasswords)
    if (existingUser && !(await bcrypt.compare(password, existingUser.passwordHash))) {
      throw new Error(`Stored local credentials do not match the existing password hash for ${email}; refusing to reset it.`)
    }

    states.push({
      account,
      existingUser,
      password,
      userId: existingUser?._id ?? stableObjectId(`user:${email}`),
    })
  }
  return states
}

async function preflightProjectCollisions() {
  for (const project of projects) {
    const projectId = stableObjectId(`project:${project.key}`)
    const existingProject = await Project.findById(projectId)
    if (existingProject) continue
    if (await Project.exists({ name: project.name })) {
      throw new Error(`A non-seed project already uses the reserved seed name "${project.name}".`)
    }
  }

  for (const project of projects) {
    const projectId = stableObjectId(`project:${project.key}`)
    for (const team of project.teams) {
      const teamId = stableObjectId(`team:${team.key}`)
      const existingTeam = await Team.findById(teamId)
      if (existingTeam) continue
      if (await Team.exists({ projectId, name: team.name })) {
        throw new Error(`A non-seed team already uses the reserved seed name "${team.name}".`)
      }
    }
  }

  for (const project of projects) {
    const projectId = stableObjectId(`project:${project.key}`)
    for (const task of project.tasks) {
      const taskId = stableObjectId(`task:${task.key}`)
      const existingTask = await Task.findById(taskId)
      if (existingTask) continue
      if (await Task.exists({ projectId, title: task.title })) {
        throw new Error(`A non-seed task already uses the reserved seed title "${task.title}".`)
      }
    }
  }
}

async function saveUsers(accountStates) {
  const userIdsByKey = new Map()
  for (const state of accountStates) {
    const { account, existingUser, password, userId } = state
    let user = existingUser
    if (user) {
      user.name = account.name
      user.email = account.email
      user.role = account.role
      user.isActive = true
    } else {
      user = new User({
        _id: userId,
        name: account.name,
        email: account.email,
        passwordHash: await bcrypt.hash(password, 12),
        role: account.role,
        isActive: true,
      })
    }
    await user.save()
    state.userId = user._id
    userIdsByKey.set(account.key, user._id)
  }
  return userIdsByKey
}

async function saveProjects(userIdsByKey) {
  const projectDocsByKey = new Map()
  for (const definition of projects) {
    const project = await Project.findById(stableObjectId(`project:${definition.key}`))
      ?? new Project({ _id: stableObjectId(`project:${definition.key}`) })
    project.name = definition.name
    project.description = definition.description
    project.status = definition.status
    project.startAt = daysFromToday(-definition.startDaysAgo)
    project.dueAt = daysFromToday(definition.deadlineDaysFromNow)
    project.projectManagerId = userIdsByKey.get(definition.projectManager)
    project.columns = definition.columns
    await project.save()
    projectDocsByKey.set(definition.key, project)
  }
  return projectDocsByKey
}

async function saveTeams(userIdsByKey, projectDocsByKey) {
  const teamDocsByKey = new Map()
  for (const projectDefinition of projects) {
    const project = projectDocsByKey.get(projectDefinition.key)
    for (const definition of projectDefinition.teams) {
      const team = await Team.findById(stableObjectId(`team:${definition.key}`))
        ?? new Team({ _id: stableObjectId(`team:${definition.key}`) })
      team.name = definition.name
      team.projectId = project._id
      team.managerId = userIdsByKey.get(definition.manager)
      team.memberIds = definition.members.map((key) => userIdsByKey.get(key))
      await team.save()
      teamDocsByKey.set(definition.key, team)
    }
  }
  return teamDocsByKey
}

function taskHistory(definition, project, teams, userIdsByKey, createdAt) {
  const history = [{
    action: 'created',
    actorId: project.projectManagerId,
    toStage: 'todo',
    createdAt,
  }]
  if (definition.stage !== 'todo') {
    history.push({
      action: 'started',
      actorId: teams[0].managerId,
      teamId: teams[0]._id,
      fromStage: 'todo',
      toStage: 'doing',
      createdAt: new Date(createdAt.getTime() + 60 * 60 * 1000),
    })
  }
  for (const [index, key] of definition.completed.entries()) {
    history.push({
      action: 'member_completed',
      actorId: userIdsByKey.get(key),
      createdAt: new Date(createdAt.getTime() + (index + 2) * 60 * 60 * 1000),
    })
  }
  if (['review', 'done'].includes(definition.stage)) {
    for (const [index, team] of teams.entries()) {
      history.push({
        action: 'team_approved',
        actorId: team.managerId,
        teamId: team._id,
        fromStage: 'doing',
        toStage: index === teams.length - 1 ? 'review' : 'doing',
        note: 'Seeded approved team review.',
        createdAt: new Date(createdAt.getTime() + (index + 4) * 60 * 60 * 1000),
      })
    }
  }
  if (definition.stage === 'done') {
    history.push({
      action: 'project_approved',
      actorId: project.projectManagerId,
      fromStage: 'review',
      toStage: 'done',
      createdAt: new Date(createdAt.getTime() + (teams.length + 5) * 60 * 60 * 1000),
    })
  }
  return history
}

async function saveTasks(userIdsByKey, projectDocsByKey, teamDocsByKey) {
  let count = 0
  for (const projectDefinition of projects) {
    const project = projectDocsByKey.get(projectDefinition.key)
    for (const definition of projectDefinition.tasks) {
      const teams = definition.teams.map((key) => teamDocsByKey.get(key))
      const assigneeIds = definition.assignees.map((key) => userIdsByKey.get(key))
      const completedByIds = definition.completed.map((key) => userIdsByKey.get(key))
      const stageColumn = project.columns.find((column) => column.stage === definition.stage)
      const createdAt = daysFromToday(-Math.max(1, projectDefinition.startDaysAgo - count - 3))
      const reviewStatus = ['review', 'done'].includes(definition.stage) ? 'approved' : 'waiting'
      const teamReviews = teams.map((team, index) => ({
        teamId: team._id,
        status: reviewStatus,
        ...(reviewStatus === 'approved'
          ? {
              reviewedBy: team.managerId,
              reviewedAt: new Date(createdAt.getTime() + (index + 4) * 60 * 60 * 1000),
              feedback: 'Seeded approved team review.',
            }
          : {}),
      }))
      const task = await Task.findById(stableObjectId(`task:${definition.key}`))
        ?? new Task({ _id: stableObjectId(`task:${definition.key}`) })
      task.projectId = project._id
      task.teamIds = teams.map((team) => team._id)
      task.assigneeIds = assigneeIds
      task.createdById = project.projectManagerId
      task.title = definition.title
      task.description = definition.description
      task.priority = definition.priority
      task.dueAt = daysFromToday(definition.dueDaysFromNow)
      task.stage = definition.stage
      task.columnKey = stageColumn.key
      task.completedByIds = completedByIds
      task.teamReviews = teamReviews
      task.history = taskHistory(definition, project, teams, userIdsByKey, createdAt)
      if (!task.createdAt) task.createdAt = createdAt
      await task.save()
      count += 1
    }
  }
  return count
}

async function verifySeedData(accountStates, userIdsByKey, projectDocsByKey, teamDocsByKey) {
  for (const { account, password } of accountStates) {
    const user = await User.findById(userIdsByKey.get(account.key)).select('+passwordHash')
    if (!user || !user.isActive || user.role !== account.role) {
      throw new Error(`Seed account verification failed for ${account.email}.`)
    }
    if (!(await bcrypt.compare(password, user.passwordHash))) {
      throw new Error(`Seed password-hash verification failed for ${account.email}.`)
    }
  }

  for (const projectDefinition of projects) {
    const project = projectDocsByKey.get(projectDefinition.key)
    const manager = await User.findById(project.projectManagerId)
    if (!manager || !manager.isActive || manager.role !== ROLES.PROJECT_MANAGER) {
      throw new Error(`Project manager relationship is invalid for ${project.name}.`)
    }
    if (project.dueAt < project.startAt) {
      throw new Error(`Project dates are invalid for ${project.name}.`)
    }

    for (const teamDefinition of projectDefinition.teams) {
      const team = teamDocsByKey.get(teamDefinition.key)
      const teamManager = await User.findById(team.managerId)
      if (!teamManager || !teamManager.isActive || teamManager.role !== ROLES.TEAM_MANAGER) {
        throw new Error(`Team manager relationship is invalid for ${team.name}.`)
      }
      const members = await User.find({ _id: { $in: team.memberIds } })
      if (members.length !== team.memberIds.length
        || members.some((member) => !member.isActive || ![ROLES.MEMBER, ROLES.TEAM_MANAGER].includes(member.role))) {
        throw new Error(`Team member relationship is invalid for ${team.name}.`)
      }
    }

    for (const taskDefinition of projectDefinition.tasks) {
      const task = await Task.findById(stableObjectId(`task:${taskDefinition.key}`))
      if (!task || task.projectId.toString() !== project._id.toString()) {
        throw new Error(`Project relationship is invalid for task "${taskDefinition.title}".`)
      }
      const taskTeams = await Team.find({ _id: { $in: task.teamIds }, projectId: project._id })
      if (taskTeams.length !== task.teamIds.length) {
        throw new Error(`Team relationship is invalid for task "${task.title}".`)
      }
      const assignees = await User.find({ _id: { $in: task.assigneeIds }, isActive: true })
      if (assignees.length !== task.assigneeIds.length) {
        throw new Error(`Assignee relationship is invalid for task "${task.title}".`)
      }
      for (const team of taskTeams) {
        if (!getTeamAssigneeIds(team, task.assigneeIds).length) {
          throw new Error(`Task "${task.title}" has no assignee from team "${team.name}".`)
        }
      }
      if (['review', 'done'].includes(task.stage)) {
        if (!areAssigneesComplete(task.assigneeIds, task.completedByIds)
          || !areAllTeamReviewsApproved(task.teamReviews)) {
          throw new Error(`Review state is invalid for task "${task.title}".`)
        }
      }
      if (task.stage === 'done' && !areAllTeamReviewsApproved(task.teamReviews)) {
        throw new Error(`Completed task "${task.title}" lacks approved team reviews.`)
      }
    }
  }
}

async function seedDevelopmentData() {
  const environment = getEnvironment()
  const expectedDatabase = assertSafeSeedEnvironment(environment)
  const database = await connectDatabase(environment.MONGODB_URI)
  assertSafeSeedEnvironment(environment, database.db.databaseName)
  if (database.db.databaseName !== expectedDatabase) {
    throw new Error('Refusing to seed: connected database does not match the verified local database.')
  }

  const existingCredentialRows = existsSync(credentialsPath)
    ? parseCredentialRows(readFileSync(credentialsPath, 'utf8'))
    : []
  const accountStates = await preflightAccounts(existingCredentialRows)
  await preflightProjectCollisions()

  const generatedCredentialRows = accountStates.map(({ account, password }) => ({
    role: account.role,
    fullName: account.name,
    email: account.email,
    password,
  }))
  const credentialRows = mergeCredentialRows(existingCredentialRows, generatedCredentialRows)

  const projectRows = projects.map((project) => ({
    name: project.name,
    status: project.status,
    startAt: daysFromToday(-project.startDaysAgo),
    dueAt: daysFromToday(project.deadlineDaysFromNow),
    projectManagerName: accountByKey(project.projectManager).name,
    teamNames: project.teams.map((team) => team.name),
  }))
  const teamRows = projects.flatMap((project) => (
    project.teams.map((team) => ({
      projectName: project.name,
      name: team.name,
      managerName: accountByKey(team.manager).name,
      memberNames: team.members.map((key) => accountByKey(key).name),
    }))
  ))
  const accessRows = accounts.map((account) => {
    const projectNames = projects.filter((project) => (
      account.role === ROLES.ADMINISTRATOR
      || (account.role === ROLES.PROJECT_MANAGER && project.projectManager === account.key)
      || project.teams.some((team) => team.manager === account.key || team.members.includes(account.key))
    )).map((project) => project.name)
    return { email: account.email, projectNames }
  })
  const document = [
    renderLocalCredentialsDocument(credentialRows, projectRows, teamRows, accessRows),
    '',
  ].join('')
  writeCredentialsFile(credentialsPath, document)

  const userIdsByKey = await saveUsers(accountStates)
  const projectDocsByKey = await saveProjects(userIdsByKey)
  const teamDocsByKey = await saveTeams(userIdsByKey, projectDocsByKey)
  const taskCount = await saveTasks(userIdsByKey, projectDocsByKey, teamDocsByKey)
  await verifySeedData(accountStates, userIdsByKey, projectDocsByKey, teamDocsByKey)

  console.log(`Verified ${accounts.length} local test accounts, ${projects.length} projects, ${projects.reduce((sum, project) => sum + project.teams.length, 0)} teams, and ${taskCount} tasks.`)
  console.log(`Local credentials saved to ${credentialsPath}. Passwords are not printed.`)
}

try {
  await seedDevelopmentData()
} catch (error) {
  console.error(`Development seed failed: ${error.message}`)
  process.exitCode = 1
} finally {
  await disconnectDatabase()
}
