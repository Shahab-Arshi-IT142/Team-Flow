import { Router } from 'express'
import { Project } from '../models/Project.js'
import { Team } from '../models/Team.js'
import { User } from '../models/User.js'
import { validateBody, validateObjectId } from '../middleware/validate.js'
import { teamUpdateSchema } from '../utils/schemas.js'
import { AppError } from '../utils/AppError.js'
import { assertProjectManager, findProject } from '../services/access.js'

export function createTeamsRouter() {
  const router = Router()

  router.get('/', async (request, response) => {
    const projects = await Project.find({ projectManagerId: request.user._id }).select('_id')
    const projectIds = projects.map((project) => project._id)
    const teams = await Team.find({
      $or: [
        { projectId: { $in: projectIds } },
        { managerId: request.user._id },
        { memberIds: request.user._id },
      ],
    })
      .populate('projectId', 'name')
      .populate('managerId', 'name email role')
      .populate('memberIds', 'name email role')
      .sort({ name: 1 })
    response.json({ teams })
  })

  router.patch(
    '/:id',
    validateObjectId(),
    validateBody(teamUpdateSchema),
    async (request, response) => {
      const team = await Team.findById(request.params.id)
      if (!team) throw new AppError(404, 'TEAM_NOT_FOUND', 'Team was not found.')
      const project = await findProject(team.projectId)
      assertProjectManager(project, request.user)

      const managerId = request.body.managerId ?? team.managerId.toString()
      const memberIds = request.body.memberIds ?? team.memberIds.map(String)
      const uniqueMemberIds = [...new Set(memberIds)].filter((id) => id !== managerId)
      const participantIds = new Set([managerId, ...uniqueMemberIds])
      const users = await User.find({
        _id: { $in: [...participantIds] },
        isActive: true,
        role: 'member',
      }).select('_id')
      if (users.length !== participantIds.size) {
        throw new AppError(400, 'INVALID_TEAM_MEMBER', 'Every team participant must be an active user.')
      }

      Object.assign(team, request.body, {
        ...(request.body.managerId ? { managerId: request.body.managerId } : {}),
        ...(request.body.memberIds ? { memberIds: uniqueMemberIds } : {}),
      })
      await team.save()
      await team.populate([
        { path: 'managerId', select: 'name email role' },
        { path: 'memberIds', select: 'name email role' },
      ])
      response.json({ team })
    },
  )

  return router
}
