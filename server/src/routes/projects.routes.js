import { Router } from 'express'
import { Project } from '../models/Project.js'
import { Task } from '../models/Task.js'
import { Team } from '../models/Team.js'
import { User } from '../models/User.js'
import { validateBody, validateObjectId } from '../middleware/validate.js'
import { projectCreateSchema, projectUpdateSchema, teamCreateSchema } from '../utils/schemas.js'
import { AppError } from '../utils/AppError.js'
import { assertProjectManager, findProject } from '../services/access.js'

export function createProjectsRouter() {
  const router = Router()

  router.get('/', async (request, response) => {
    const managedProjects = await Project.find({ projectManagerId: request.user._id })
    const managedTeams = await Team.find({
      $or: [{ managerId: request.user._id }, { memberIds: request.user._id }],
    }).select('projectId')
    const projectIds = new Set([
      ...managedProjects.map((project) => project.id),
      ...managedTeams.map((team) => team.projectId.toString()),
    ])
    const projects = await Project.find({ _id: { $in: [...projectIds] } }).sort({ name: 1 })
    response.json({ projects })
  })

  router.post('/', validateBody(projectCreateSchema), async (request, response) => {
    if (request.user.role !== 'project_manager') {
      throw new AppError(403, 'PROJECT_MANAGER_REQUIRED', 'Only a project manager can create projects.')
    }
    const project = await Project.create({
      ...request.body,
      projectManagerId: request.user._id,
    })
    response.status(201).json({ project })
  })

  router.get('/:id', validateObjectId(), async (request, response) => {
    const project = await findProject(request.params.id)
    const isManager = project.projectManagerId.toString() === request.user.id
    const isTeamMember = await Team.exists({
      projectId: project._id,
      $or: [{ managerId: request.user._id }, { memberIds: request.user._id }],
    })
    if (!isManager && !isTeamMember) {
      throw new AppError(403, 'PROJECT_ACCESS_DENIED', 'You do not have access to this project.')
    }

    const teams = await Team.find({ projectId: project._id })
      .populate('managerId', 'name email role')
      .populate('memberIds', 'name email role')
      .sort({ name: 1 })
    response.json({ project, teams })
  })

  router.patch(
    '/:id',
    validateObjectId(),
    validateBody(projectUpdateSchema),
    async (request, response) => {
      const project = await findProject(request.params.id)
      assertProjectManager(project, request.user)
      if (request.body.columns) {
        const nextColumnsByKey = new Map(request.body.columns.map((column) => [column.key, column]))
        const existingColumnsByKey = new Map(project.columns.map((column) => [column.key, column]))
        for (const [key, column] of nextColumnsByKey) {
          const existingColumn = existingColumnsByKey.get(key)
          if (existingColumn && existingColumn.stage !== column.stage) {
            throw new AppError(400, 'COLUMN_STAGE_IMMUTABLE', 'An existing board column cannot change its workflow stage.')
          }
        }
        const removedKeys = [...existingColumnsByKey.keys()]
          .filter((key) => !nextColumnsByKey.has(key))
        if (removedKeys.length) {
          const occupiedColumn = await Task.exists({
            projectId: project._id,
            columnKey: { $in: removedKeys },
          })
          if (occupiedColumn) {
            throw new AppError(
              409,
              'COLUMN_NOT_EMPTY',
              'Move all tasks out of a column before removing it.',
            )
          }
        }
      }
      Object.assign(project, request.body)
      await project.save()
      response.json({ project })
    },
  )

  router.get('/:id/users', validateObjectId(), async (request, response) => {
    const project = await findProject(request.params.id)
    assertProjectManager(project, request.user)
    const users = await User.find({ isActive: true, role: 'member' })
      .select('name email role')
      .sort({ name: 1 })
    response.json({ users })
  })

  router.get('/:id/teams', validateObjectId(), async (request, response) => {
    const project = await findProject(request.params.id)
    const isManager = project.projectManagerId.toString() === request.user.id
    const isTeamMember = await Team.exists({
      projectId: project._id,
      $or: [{ managerId: request.user._id }, { memberIds: request.user._id }],
    })
    if (!isManager && !isTeamMember) {
      throw new AppError(403, 'PROJECT_ACCESS_DENIED', 'You do not have access to this project.')
    }
    const teams = await Team.find({ projectId: project._id })
      .populate('managerId', 'name email role')
      .populate('memberIds', 'name email role')
      .sort({ name: 1 })
    response.json({ teams })
  })

  router.post(
    '/:id/teams',
    validateObjectId(),
    validateBody(teamCreateSchema),
    async (request, response) => {
      const project = await findProject(request.params.id)
      assertProjectManager(project, request.user)
      const memberIds = [...new Set(request.body.memberIds)]
        .filter((memberId) => memberId !== request.body.managerId)
      const participantIds = new Set([...memberIds, request.body.managerId])
      const users = await User.find({
        _id: { $in: [...participantIds] },
        isActive: true,
        role: 'member',
      }).select('_id')
      if (users.length !== participantIds.size) {
        throw new AppError(400, 'INVALID_TEAM_MEMBER', 'Every team participant must be an active user.')
      }

      const team = await Team.create({
        name: request.body.name,
        projectId: project._id,
        managerId: request.body.managerId,
        memberIds,
      })
      response.status(201).json({ team })
    },
  )

  return router
}
