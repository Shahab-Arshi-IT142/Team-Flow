import { Router } from 'express'
import { Project } from '../models/Project.js'
import { Task } from '../models/Task.js'
import { Team } from '../models/Team.js'
import { User } from '../models/User.js'
import { validateBody, validateObjectId } from '../middleware/validate.js'
import { projectCreateSchema, projectUpdateSchema, teamCreateSchema } from '../utils/schemas.js'
import { AppError } from '../utils/AppError.js'
import { assertProjectManager, findProject } from '../services/access.js'
import { assertValidTeamParticipants } from '../services/teamParticipants.js'
import { ROLES } from '../constants/roles.js'
import { requireRoles } from '../middleware/authorize.js'

function visibleTeamsQuery(project, user) {
  return {
    projectId: project._id,
    ...(
      [ROLES.ADMINISTRATOR, ROLES.PROJECT_MANAGER].includes(user.role)
        ? {}
        : { $or: [{ managerId: user._id }, { memberIds: user._id }] }
    ),
  }
}

export function createProjectsRouter() {
  const router = Router()

  router.get('/', async (request, response) => {
    let projects
    if (request.user.role === ROLES.ADMINISTRATOR) {
      projects = await Project.find().sort({ name: 1 })
    } else {
      const managedProjects = request.user.role === ROLES.PROJECT_MANAGER
        ? await Project.find({ projectManagerId: request.user._id }).select('_id')
        : []
      const participatingTeams = await Team.find({
        $or: [{ managerId: request.user._id }, { memberIds: request.user._id }],
      }).select('projectId')
      const projectIds = new Set([
        ...managedProjects.map((project) => project.id),
        ...participatingTeams.map((team) => team.projectId.toString()),
      ])
      projects = await Project.find({ _id: { $in: [...projectIds] } }).sort({ name: 1 })
    }
    response.json({ projects })
  })

  router.post(
    '/',
    requireRoles(ROLES.PROJECT_MANAGER, ROLES.ADMINISTRATOR),
    validateBody(projectCreateSchema),
    async (request, response) => {
      const isAdministrator = request.user.role === ROLES.ADMINISTRATOR
      if (!isAdministrator && request.body.projectManagerId) {
        throw new AppError(403, 'ADMINISTRATOR_REQUIRED', 'Only an administrator can assign a project manager.')
      }
      const projectManagerId = isAdministrator
        ? request.body.projectManagerId
        : request.user._id
      if (!projectManagerId) {
        throw new AppError(400, 'PROJECT_MANAGER_REQUIRED', 'Choose a project manager for this project.')
      }
      const projectManager = await User.findOne({
        _id: projectManagerId,
        isActive: true,
        role: ROLES.PROJECT_MANAGER,
      }).select('_id')
      if (!projectManager) {
        throw new AppError(400, 'INVALID_PROJECT_MANAGER', 'The project manager must be an active project_manager account.')
      }
      const project = await Project.create({
        ...request.body,
        projectManagerId,
      })
      response.status(201).json({ project })
    },
  )

  router.get('/:id', validateObjectId(), async (request, response) => {
    const project = await findProject(request.params.id)
    const isAdministrator = request.user.role === ROLES.ADMINISTRATOR
    const isManager = request.user.role === ROLES.PROJECT_MANAGER
      && project.projectManagerId.toString() === request.user.id
    const isTeamMember = await Team.exists({
      projectId: project._id,
      $or: [{ managerId: request.user._id }, { memberIds: request.user._id }],
    })
    if (!isAdministrator && !isManager && !isTeamMember) {
      throw new AppError(403, 'PROJECT_ACCESS_DENIED', 'You do not have access to this project.')
    }

    const teams = await Team.find(visibleTeamsQuery(project, request.user))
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
      if (request.body.projectManagerId) {
        if (request.user.role !== ROLES.ADMINISTRATOR) {
          throw new AppError(403, 'ADMINISTRATOR_REQUIRED', 'Only an administrator can reassign a project manager.')
        }
        const projectManager = await User.findOne({
          _id: request.body.projectManagerId,
          isActive: true,
          role: ROLES.PROJECT_MANAGER,
        }).select('_id')
        if (!projectManager) {
          throw new AppError(400, 'INVALID_PROJECT_MANAGER', 'The project manager must be an active project_manager account.')
        }
      }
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
    const users = await User.find({
      isActive: true,
      role: { $in: [ROLES.MEMBER, ROLES.TEAM_MANAGER] },
    })
      .select('name email role')
      .sort({ name: 1 })
    response.json({ users })
  })

  router.get('/:id/teams', validateObjectId(), async (request, response) => {
    const project = await findProject(request.params.id)
    const isAdministrator = request.user.role === ROLES.ADMINISTRATOR
    const isManager = request.user.role === ROLES.PROJECT_MANAGER
      && project.projectManagerId.toString() === request.user.id
    const isTeamMember = await Team.exists({
      projectId: project._id,
      $or: [{ managerId: request.user._id }, { memberIds: request.user._id }],
    })
    if (!isAdministrator && !isManager && !isTeamMember) {
      throw new AppError(403, 'PROJECT_ACCESS_DENIED', 'You do not have access to this project.')
    }
    const teams = await Team.find(visibleTeamsQuery(project, request.user))
      .populate('managerId', 'name email role')
      .populate('memberIds', 'name email role')
      .sort({ name: 1 })
    response.json({ teams })
  })

  router.post(
    '/:id/teams',
    requireRoles(ROLES.PROJECT_MANAGER, ROLES.ADMINISTRATOR),
    validateObjectId(),
    validateBody(teamCreateSchema),
    async (request, response) => {
      const project = await findProject(request.params.id)
      assertProjectManager(project, request.user)
      const memberIds = await assertValidTeamParticipants(
        request.body.managerId,
        request.body.memberIds,
      )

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
