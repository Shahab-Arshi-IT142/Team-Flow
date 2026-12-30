import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { getEnvironment } from '../config/env.js'
import { Project } from '../models/Project.js'
import { Task } from '../models/Task.js'
import { Team } from '../models/Team.js'
import { User } from '../models/User.js'

const testAccounts = [
  {
    name: 'Demo Project Manager',
    email: 'demo.project.manager@example.test',
    role: 'project_manager',
  },
  {
    name: 'Demo Team Manager',
    email: 'demo.team.manager@example.test',
    role: 'member',
  },
  {
    name: 'Demo Team Member',
    email: 'demo.member@example.test',
    role: 'member',
  },
]

function assertLocalTestDatabase(uri) {
  const database = new URL(uri)
  const isLocalhost = ['127.0.0.1', 'localhost', '[::1]'].includes(database.hostname)
  if (!isLocalhost || database.pathname !== '/teamflow') {
    throw new Error('Test accounts may only be seeded into the local teamflow database.')
  }
}

async function upsertTestUser(account, password) {
  const passwordHash = await bcrypt.hash(password, 12)
  return User.findOneAndUpdate(
    { email: account.email },
    {
      $set: {
        name: account.name,
        passwordHash,
        role: account.role,
        isActive: true,
      },
    },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true },
  )
}

const environment = getEnvironment()
assertLocalTestDatabase(environment.MONGODB_URI)

const credentials = testAccounts.map((account) => ({
  ...account,
  password: randomBytes(18).toString('base64url'),
}))

try {
  await connectDatabase(environment.MONGODB_URI)
  const users = await Promise.all(
    credentials.map(({ password, ...account }) => upsertTestUser(account, password)),
  )
  const [projectManager, teamManager, teamMember] = users

  const project = await Project.findOneAndUpdate(
    { name: 'TeamFlow Test Project', projectManagerId: projectManager._id },
    {
      $setOnInsert: {
        name: 'TeamFlow Test Project',
        description: 'Local-only project for testing TeamFlow roles and task review.',
        projectManagerId: projectManager._id,
      },
    },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true },
  )
  const team = await Team.findOneAndUpdate(
    { name: 'TeamFlow Test Team', projectId: project._id },
    {
      $set: {
        managerId: teamManager._id,
        memberIds: [teamMember._id],
      },
      $setOnInsert: {
        name: 'TeamFlow Test Team',
        projectId: project._id,
      },
    },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true },
  )

  await Task.findOneAndUpdate(
    { title: 'TeamFlow test: review a task', projectId: project._id },
    {
      $setOnInsert: {
        projectId: project._id,
        teamIds: [team._id],
        assigneeIds: [teamMember._id],
        createdById: projectManager._id,
        title: 'TeamFlow test: review a task',
        description: 'Start this task, report completion as the team member, then review it as the team manager.',
        priority: 'medium',
        stage: 'todo',
        columnKey: 'todo',
        teamReviews: [{ teamId: team._id, status: 'waiting' }],
        history: [{
          action: 'created',
          actorId: projectManager._id,
          toStage: 'todo',
          createdAt: new Date(),
        }],
      },
    },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true },
  )

  console.log('Local test accounts (passwords are regenerated each run):')
  for (const account of credentials) {
    const role = account.email === 'demo.team.manager@example.test'
      ? 'member; manager of TeamFlow Test Team'
      : account.role
    console.log(`\n${account.name}\n  Email: ${account.email}\n  Password: ${account.password}\n  Role: ${role}`)
  }
  console.log('\nCreated or verified TeamFlow Test Project, TeamFlow Test Team, and a Todo test task.')
} finally {
  await disconnectDatabase()
}
