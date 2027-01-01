import bcrypt from 'bcryptjs'
import { Router } from 'express'
import { Project } from '../models/Project.js'
import { Task } from '../models/Task.js'
import { Team } from '../models/Team.js'
import { User } from '../models/User.js'
import { requireRoles } from '../middleware/authorize.js'
import { validateBody, validateObjectId } from '../middleware/validate.js'
import { adminUserCreateSchema, adminUserUpdateSchema } from '../utils/schemas.js'
import { AppError } from '../utils/AppError.js'
import { ROLES } from '../constants/roles.js'

export function createAdminRouter() {
  const router = Router()
  router.use(requireRoles(ROLES.ADMINISTRATOR))

  router.get('/users', async (_request, response) => {
    const users = await User.find()
      .select('name email role isActive createdAt updatedAt')
      .sort({ name: 1, email: 1 })
    response.json({ users })
  })

  router.post('/users', validateBody(adminUserCreateSchema), async (request, response) => {
    const passwordHash = await bcrypt.hash(request.body.initialPassword, 12)
    const user = await User.create({
      name: request.body.name,
      email: request.body.email,
      passwordHash,
      role: request.body.role,
    })
    response.status(201).json({ user })
  })

  router.patch(
    '/users/:id',
    validateObjectId(),
    validateBody(adminUserUpdateSchema),
    async (request, response) => {
      const user = await User.findById(request.params.id)
      if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User was not found.')

      const nextRole = request.body.role ?? user.role
      const nextIsActive = request.body.isActive ?? user.isActive
      if (nextRole !== user.role || nextIsActive !== user.isActive) {
        const [managedProjects, managedTeams] = await Promise.all([
          Project.exists({ projectManagerId: user._id }),
          Team.exists({ managerId: user._id }),
        ])
        if (managedProjects && nextRole !== ROLES.PROJECT_MANAGER) {
          throw new AppError(409, 'USER_HAS_PROJECT_ASSIGNMENTS', 'Reassign the user projects before changing their role.')
        }
        if (managedTeams && nextRole !== ROLES.TEAM_MANAGER) {
          throw new AppError(409, 'USER_HAS_TEAM_ASSIGNMENTS', 'Reassign the user teams before changing their role.')
        }
        if (!nextIsActive && (managedProjects || managedTeams)) {
          throw new AppError(409, 'USER_HAS_MANAGER_ASSIGNMENTS', 'Reassign managed projects and teams before deactivating this user.')
        }
        if (nextRole !== user.role && ![ROLES.MEMBER, ROLES.TEAM_MANAGER].includes(nextRole)) {
          const hasOpenTasks = await Task.exists({
            assigneeIds: user._id,
            stage: { $ne: 'done' },
          })
          if (hasOpenTasks) {
            throw new AppError(409, 'USER_HAS_OPEN_TASKS', 'Reassign the user open tasks before changing this role.')
          }
        }
        if (!nextIsActive) {
          const hasOpenTasks = await Task.exists({
            assigneeIds: user._id,
            stage: { $ne: 'done' },
          })
          if (hasOpenTasks) {
            throw new AppError(409, 'USER_HAS_OPEN_TASKS', 'Reassign the user open tasks before deactivating this account.')
          }
        }
      }

      const isRemovingAdministrator = user.role === ROLES.ADMINISTRATOR
        && user.isActive
        && (nextRole !== ROLES.ADMINISTRATOR || !nextIsActive)
      if (isRemovingAdministrator) {
        const activeAdministrators = await User.countDocuments({
          role: ROLES.ADMINISTRATOR,
          isActive: true,
        })
        if (activeAdministrators <= 1) {
          throw new AppError(409, 'LAST_ACTIVE_ADMINISTRATOR', 'The last active administrator cannot be deactivated or demoted.')
        }
      }

      Object.assign(user, request.body)
      await user.save()
      response.json({ user })
    },
  )

  return router
}
