import { Router } from 'express'
import { Project } from '../models/Project.js'
import { Team } from '../models/Team.js'
import { validateBody, validateObjectId } from '../middleware/validate.js'
import { teamUpdateSchema } from '../utils/schemas.js'
import { AppError } from '../utils/AppError.js'
import { findProject } from '../services/access.js'
import { assertValidTeamParticipants } from '../services/teamParticipants.js'
import { ROLES } from '../constants/roles.js'
import { requireRoles } from '../middleware/authorize.js'

export function createTeamsRouter() {
  const router = Router()

  router.get('/', async (request, response) => {
    if (request.user.role === ROLES.ADMINISTRATOR) {
      const teams = await Team.find()
        .populate('projectId', 'name')
        .populate('managerId', 'name email role')
        .populate('memberIds', 'name email role')
        .sort({ name: 1 })
      response.json({ teams })
      return
    }
    const projects = request.user.role === ROLES.PROJECT_MANAGER
      ? await Project.find({ projectManagerId: request.user._id }).select('_id')
      : []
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
    requireRoles(ROLES.ADMINISTRATOR, ROLES.PROJECT_MANAGER, ROLES.TEAM_MANAGER),
    validateObjectId(),
    validateBody(teamUpdateSchema),
    async (request, response) => {
      const team = await Team.findById(request.params.id)
      if (!team) throw new AppError(404, 'TEAM_NOT_FOUND', 'Team was not found.')
      const project = await findProject(team.projectId)
      const isAdministrator = request.user.role === ROLES.ADMINISTRATOR
      const isProjectManager = request.user.role === ROLES.PROJECT_MANAGER
        && project.projectManagerId.toString() === request.user.id
      const isTeamManager = request.user.role === ROLES.TEAM_MANAGER
        && team.managerId.toString() === request.user.id
      if (!isAdministrator && !isProjectManager && !isTeamManager) {
        throw new AppError(403, 'TEAM_MANAGEMENT_REQUIRED', 'Only this team manager, project manager, or an administrator can manage the team.')
      }
      if (isTeamManager && request.body.managerId) {
        throw new AppError(403, 'ADMINISTRATOR_REQUIRED', 'Only a project manager or administrator can reassign a team manager.')
      }

      const managerId = request.body.managerId ?? team.managerId.toString()
      const memberIds = request.body.memberIds ?? team.memberIds.map(String)
      const uniqueMemberIds = await assertValidTeamParticipants(managerId, memberIds)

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
