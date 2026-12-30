import { Router } from 'express'
import { User } from '../models/User.js'
import { Task } from '../models/Task.js'
import { Team } from '../models/Team.js'
import { validateBody, validateObjectId } from '../middleware/validate.js'
import { AppError } from '../utils/AppError.js'
import { z } from 'zod'

const promoteSchema = z.object({}).strict()

export function createUsersRouter() {
  const router = Router()

  router.patch(
    '/:id/promote-to-project-manager',
    validateObjectId(),
    validateBody(promoteSchema),
    async (request, response) => {
      if (request.user.role !== 'project_manager') {
        throw new AppError(403, 'PROJECT_MANAGER_REQUIRED', 'Only a project manager can change account roles.')
      }
      const user = await User.findById(request.params.id)
      if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User was not found.')
      const isInTeam = await Team.exists({
        $or: [{ managerId: user._id }, { memberIds: user._id }],
      })
      if (isInTeam) {
        throw new AppError(
          409,
          'USER_STILL_IN_TEAM',
          'Remove the user from team membership and management before promoting them.',
        )
      }
      const hasOpenTasks = await Task.exists({
        assigneeIds: user._id,
        stage: { $ne: 'done' },
      })
      if (hasOpenTasks) {
        throw new AppError(
          409,
          'USER_HAS_OPEN_TASKS',
          "Reassign the user's open tasks before promoting them.",
        )
      }

      user.role = 'project_manager'
      await user.save()
      response.json({ user })
    },
  )

  return router
}
