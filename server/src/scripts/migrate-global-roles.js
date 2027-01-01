import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { getEnvironment } from '../config/env.js'
import { Project } from '../models/Project.js'
import { Team } from '../models/Team.js'
import { User } from '../models/User.js'
import { ROLES } from '../constants/roles.js'

const applyMigration = process.argv.includes('--apply')
const unknownArguments = process.argv.slice(2).filter((argument) => argument !== '--apply')
if (unknownArguments.length) {
  throw new Error(`Unknown arguments: ${unknownArguments.join(', ')}`)
}

try {
  const environment = getEnvironment()
  await connectDatabase(environment.MONGODB_URI)

  const [teams, projects] = await Promise.all([
    Team.find().select('managerId'),
    Project.find().select('projectManagerId'),
  ])
  const teamManagerIds = new Set(teams.map((team) => team.managerId.toString()))
  const projectManagerIds = new Set(projects.map((project) => project.projectManagerId.toString()))
  const userIds = [...new Set([...teamManagerIds, ...projectManagerIds])]
  const users = await User.find({ _id: { $in: userIds } }).select('name email role')
  const usersById = new Map(users.map((user) => [user.id, user]))
  const conflicts = []

  for (const id of teamManagerIds) {
    const user = usersById.get(id)
    if (!user) {
      conflicts.push(`Team manager reference ${id} has no user account.`)
    } else if (projectManagerIds.has(id)) {
      conflicts.push(`${user.email} is assigned as both team and project manager.`)
    } else if (![ROLES.MEMBER, ROLES.TEAM_MANAGER].includes(user.role)) {
      conflicts.push(`${user.email} is a team manager but has the incompatible role "${user.role}".`)
    }
  }

  for (const id of projectManagerIds) {
    const user = usersById.get(id)
    if (!user) {
      conflicts.push(`Project manager reference ${id} has no user account.`)
    } else if (user.role !== ROLES.PROJECT_MANAGER) {
      conflicts.push(`${user.email} owns a project but has the incompatible role "${user.role}".`)
    }
  }

  if (conflicts.length) {
    throw new Error(`Resolve role-assignment conflicts before migration:\n- ${conflicts.join('\n- ')}`)
  }

  const memberManagerIds = [...teamManagerIds]
    .filter((id) => usersById.get(id)?.role === ROLES.MEMBER)
  console.log(`Found ${memberManagerIds.length} team manager account(s) to promote from member to team_manager.`)

  if (!applyMigration) {
    console.log('Dry run only. Review the result, then rerun with --apply to update roles.')
  } else if (memberManagerIds.length) {
    const result = await User.updateMany(
      { _id: { $in: memberManagerIds }, role: ROLES.MEMBER },
      { $set: { role: ROLES.TEAM_MANAGER } },
    )
    console.log(`Updated ${result.modifiedCount} account(s).`)
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await disconnectDatabase()
}
