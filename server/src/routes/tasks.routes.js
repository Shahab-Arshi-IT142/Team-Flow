import { Router } from 'express'
import { Project } from '../models/Project.js'
import { Task } from '../models/Task.js'
import { Team } from '../models/Team.js'
import { User } from '../models/User.js'
import { validateBody, validateObjectId } from '../middleware/validate.js'
import {
  completionSchema,
  projectReviewSchema,
  taskCreateSchema,
  taskUpdateSchema,
  teamReviewSchema,
} from '../utils/schemas.js'
import { AppError } from '../utils/AppError.js'
import { appendTaskHistory, assertProjectManager, findProject, findTask, stageColumnKey } from '../services/access.js'
import { ROLES } from '../constants/roles.js'
import { requireRoles } from '../middleware/authorize.js'
import {
  areAllTeamReviewsApproved,
  areAssigneesComplete,
  getDefaultAssigneeIds,
  getTeamAssigneeIds,
} from '../services/taskWorkflow.js'

const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 }

async function presentTask(task) {
  await task.populate([
    { path: 'projectId', select: 'name columns projectManagerId' },
    { path: 'teamIds', select: 'name managerId memberIds' },
    { path: 'assigneeIds', select: 'name email role' },
    { path: 'createdById', select: 'name email role' },
    { path: 'teamReviews.teamId', select: 'name managerId' },
    { path: 'teamReviews.reviewedBy', select: 'name email role' },
    { path: 'history.actorId', select: 'name email role' },
    { path: 'history.teamId', select: 'name' },
  ])
  return task
}

function sortByPriorityAndDue(tasks) {
  return tasks.sort((first, second) => {
    const priorityDifference = priorityOrder[first.priority] - priorityOrder[second.priority]
    if (priorityDifference) return priorityDifference
    return (first.dueAt?.getTime() ?? Number.MAX_SAFE_INTEGER)
      - (second.dueAt?.getTime() ?? Number.MAX_SAFE_INTEGER)
  })
}

export function createTasksRouter() {
  const router = Router()

  router.get('/tasks', async (request, response) => {
    const projectFilter = request.query.projectId
      ? { projectId: request.query.projectId }
      : {}
    const stageFilter = request.query.stage
      ? { stage: request.query.stage }
      : {}
    if (
      request.query.stage
      && !['todo', 'doing', 'review', 'done'].includes(request.query.stage)
    ) {
      throw new AppError(400, 'INVALID_STAGE', 'The requested task stage is invalid.')
    }
    if (request.query.projectId && !/^[a-f\d]{24}$/i.test(request.query.projectId)) {
      throw new AppError(400, 'INVALID_ID', 'The requested project ID is invalid.')
    }

    let tasks
    if (request.user.role === ROLES.ADMINISTRATOR) {
      tasks = await Task.find({ ...projectFilter, ...stageFilter })
    } else {
      const projects = request.user.role === ROLES.PROJECT_MANAGER
        ? await Project.find({ projectManagerId: request.user._id }).select('_id')
        : []
      const managedTeams = request.user.role === ROLES.TEAM_MANAGER
        ? await Team.find({ managerId: request.user._id }).select('_id')
        : []
      tasks = await Task.find({
        ...projectFilter,
        ...stageFilter,
        $or: [
          { assigneeIds: request.user._id },
          { projectId: { $in: projects.map((project) => project._id) } },
          { teamIds: { $in: managedTeams.map((team) => team._id) } },
        ],
      })
    }
    const orderedTasks = sortByPriorityAndDue(tasks)
    await Promise.all(orderedTasks.map(presentTask))
    response.json({ tasks: orderedTasks })
  })

  router.post(
    '/projects/:projectId/tasks',
    requireRoles(ROLES.PROJECT_MANAGER, ROLES.ADMINISTRATOR),
    validateObjectId('projectId'),
    validateBody(taskCreateSchema),
    async (request, response) => {
      const project = await findProject(request.params.projectId)
      assertProjectManager(project, request.user)
      const teams = await Team.find({
        _id: { $in: request.body.teamIds },
        projectId: project._id,
      })
      if (teams.length !== request.body.teamIds.length) {
        throw new AppError(400, 'INVALID_TASK_TEAM', 'Every selected team must belong to this project.')
      }

      const assigneeIds = request.body.assigneeIds.length
        ? request.body.assigneeIds
        : getDefaultAssigneeIds(teams)
      const participantIds = new Set()
      for (const team of teams) {
        const teamAssignees = getTeamAssigneeIds(team, assigneeIds)
        if (teamAssignees.length === 0) {
          throw new AppError(
            400,
            'TEAM_WITHOUT_ASSIGNEE',
            'Each selected team must have at least one assigned team member.',
          )
        }
        teamAssignees.forEach((assigneeId) => participantIds.add(assigneeId))
      }

      if (assigneeIds.some((assigneeId) => !participantIds.has(assigneeId))) {
        throw new AppError(400, 'INVALID_ASSIGNEE', 'Every assignee must belong to a selected team.')
      }
      const activeAssignees = await User.countDocuments({
        _id: { $in: assigneeIds },
        isActive: true,
        role: { $in: [ROLES.MEMBER, ROLES.TEAM_MANAGER] },
      })
      if (activeAssignees !== assigneeIds.length) {
        throw new AppError(400, 'INVALID_ASSIGNEE', 'Every assignee must be an active user.')
      }

      const initialColumn = request.body.columnKey
        ? project.columns.find((column) => column.key === request.body.columnKey)
        : project.columns
          .filter((column) => column.stage === 'todo')
          .sort((first, second) => first.order - second.order)[0]
      if (!initialColumn) {
        throw new AppError(400, 'INVALID_COLUMN', 'The selected initial board column does not exist.')
      }

      const task = new Task({
        ...request.body,
        assigneeIds,
        projectId: project._id,
        createdById: request.user._id,
        teamIds: teams.map((team) => team._id),
        stage: initialColumn.stage,
        columnKey: initialColumn.key,
        teamReviews: teams.map((team) => ({ teamId: team._id, status: 'waiting' })),
        history: [{
          action: 'created',
          actorId: request.user._id,
          toStage: initialColumn.stage,
          createdAt: new Date(),
        }],
      })
      await task.save()
      response.status(201).json({ task: await presentTask(task) })
    },
  )

  router.get('/tasks/:id', validateObjectId(), async (request, response) => {
    const { task } = await findTask(request.params.id, request.user)
    response.json({ task: await presentTask(task) })
  })

  router.patch(
    '/tasks/:id',
    validateObjectId(),
    validateBody(taskUpdateSchema),
    async (request, response) => {
      const { task, project, isProjectManager } = await findTask(request.params.id, request.user)
      if (!isProjectManager && request.user.role !== ROLES.ADMINISTRATOR) {
        throw new AppError(403, 'PROJECT_MANAGER_REQUIRED', 'Only the project manager can edit task details.')
      }
      const { columnKey, ...updates } = request.body
      if (columnKey) {
        const column = project.columns.find((item) => item.key === columnKey)
        if (!column) throw new AppError(400, 'INVALID_COLUMN', 'The selected board column does not exist.')
        if (column.stage !== task.stage) {
          throw new AppError(
            409,
            'WORKFLOW_TRANSITION_REQUIRED',
            'Use the task workflow actions to move a task to another stage.',
          )
        }
        task.columnKey = column.key
      }
      Object.assign(task, updates)
      appendTaskHistory(task, {
        action: 'edited',
        actorId: request.user._id,
        toStage: task.stage,
      })
      await task.save()
      response.json({ task: await presentTask(task) })
    },
  )

  router.post(
    '/tasks/:id/start',
    requireRoles(ROLES.TEAM_MANAGER, ROLES.ADMINISTRATOR),
    validateObjectId(),
    async (request, response) => {
      const { task, project } = await findTask(request.params.id, request.user)
      if (task.stage !== 'todo') {
        throw new AppError(409, 'INVALID_TASK_STAGE', 'Only tasks in Todo can be started.')
      }
      const managedTeam = await Team.findOne({
        _id: { $in: task.teamIds },
        managerId: request.user._id,
      })
      const isAdministrator = request.user.role === ROLES.ADMINISTRATOR
      if (!isAdministrator && (request.user.role !== ROLES.TEAM_MANAGER || !managedTeam)) {
        throw new AppError(403, 'TEAM_MANAGER_REQUIRED', 'A manager of one of the assigned teams must start this task.')
      }
      task.stage = 'doing'
      task.columnKey = stageColumnKey(project, 'doing')
      appendTaskHistory(task, {
        action: 'started',
        actorId: request.user._id,
        fromStage: 'todo',
        toStage: 'doing',
        ...(managedTeam ? { teamId: managedTeam._id } : {}),
      })
      await task.save()
      response.json({ task: await presentTask(task) })
    },
  )

  router.post(
    '/tasks/:id/completion',
    requireRoles(ROLES.MEMBER, ROLES.TEAM_MANAGER),
    validateObjectId(),
    validateBody(completionSchema),
    async (request, response) => {
      const { task } = await findTask(request.params.id, request.user)
      if (task.stage !== 'doing') {
        throw new AppError(409, 'INVALID_TASK_STAGE', 'Only tasks in progress can be marked complete.')
      }
      if (!task.assigneeIds.some((id) => id.toString() === request.user.id)) {
        throw new AppError(403, 'ASSIGNEE_REQUIRED', 'Only an assignee can report their work.')
      }
      if (![ROLES.MEMBER, ROLES.TEAM_MANAGER].includes(request.user.role)) {
        throw new AppError(403, 'ASSIGNEE_ROLE_REQUIRED', 'Only an assigned member or team manager can report completion.')
      }

      const alreadyCompleted = task.completedByIds.some((id) => id.toString() === request.user.id)
      if (!request.body.completed && alreadyCompleted) {
        const approvedTeamIds = task.teamReviews
          .filter((review) => review.status === 'approved')
          .map((review) => review.teamId.toString())
        const userHasApprovedTeam = await Team.exists({
          _id: { $in: approvedTeamIds },
          $or: [{ managerId: request.user._id }, { memberIds: request.user._id }],
        })
        if (userHasApprovedTeam) {
          throw new AppError(
            409,
            'TEAM_ALREADY_APPROVED',
            'Completion cannot be withdrawn after the team manager has approved the team.',
          )
        }
      }
      if (request.body.completed && !alreadyCompleted) {
        task.completedByIds.push(request.user._id)
      } else if (!request.body.completed && alreadyCompleted) {
        task.completedByIds = task.completedByIds.filter((id) => id.toString() !== request.user.id)
      } else {
        return response.json({ task: await presentTask(task) })
      }

      appendTaskHistory(task, {
        action: request.body.completed ? 'member_completed' : 'member_uncompleted',
        actorId: request.user._id,
      })
      await task.save()
      response.json({ task: await presentTask(task) })
    },
  )

  router.post(
    '/tasks/:id/team-review/:teamId',
    requireRoles(ROLES.TEAM_MANAGER, ROLES.ADMINISTRATOR),
    validateObjectId(),
    validateObjectId('teamId'),
    validateBody(teamReviewSchema),
    async (request, response) => {
      const { task, project } = await findTask(request.params.id, request.user)
      const isAdministrator = request.user.role === ROLES.ADMINISTRATOR
      const team = await Team.findOne({
        _id: request.params.teamId,
        projectId: project._id,
        ...(isAdministrator ? {} : { managerId: request.user._id }),
      })
      if (
        !team
        || !task.teamIds.some((teamId) => teamId.toString() === team.id)
        || (!isAdministrator && request.user.role !== ROLES.TEAM_MANAGER)
      ) {
        throw new AppError(403, 'TEAM_MANAGER_REQUIRED', 'Only a manager of an assigned team can review this team.')
      }
      if (task.stage !== 'doing') {
        throw new AppError(409, 'INVALID_TASK_STAGE', 'Team review is available only while a task is in progress.')
      }

      const teamAssignees = getTeamAssigneeIds(team, task.assigneeIds)
      const allTeamAssigneesCompleted = areAssigneesComplete(teamAssignees, task.completedByIds)
      if (!allTeamAssigneesCompleted) {
        throw new AppError(
          409,
          'TEAM_WORK_INCOMPLETE',
          'Every assignee from this team must report completion before team review.',
        )
      }

      if (request.body.decision === 'rejected') {
        task.completedByIds = []
        task.teamReviews = task.teamIds.map((teamId) => ({ teamId, status: 'waiting' }))
        appendTaskHistory(task, {
          action: 'team_rejected',
          actorId: request.user._id,
          teamId: team._id,
          fromStage: 'doing',
          toStage: 'doing',
          note: request.body.feedback,
        })
      } else {
        const teamReview = task.teamReviews.find((review) => review.teamId.toString() === team.id)
        if (!teamReview) {
          throw new AppError(409, 'TEAM_REVIEW_MISSING', 'This team is not included in the task review.')
        }
        if (teamReview.status === 'approved') {
          throw new AppError(409, 'TEAM_ALREADY_REVIEWED', 'This team has already approved the task.')
        }
        teamReview.status = 'approved'
        teamReview.reviewedBy = request.user._id
        teamReview.reviewedAt = new Date()
        teamReview.feedback = request.body.feedback
        const allTeamsApproved = areAllTeamReviewsApproved(task.teamReviews)
        const previousStage = task.stage
        if (allTeamsApproved) {
          task.stage = 'review'
          task.columnKey = stageColumnKey(project, 'review')
        }
        appendTaskHistory(task, {
          action: 'team_approved',
          actorId: request.user._id,
          teamId: team._id,
          fromStage: previousStage,
          toStage: task.stage,
          note: request.body.feedback,
        })
      }

      await task.save()
      response.json({ task: await presentTask(task) })
    },
  )

  router.post(
    '/tasks/:id/project-review',
    requireRoles(ROLES.PROJECT_MANAGER, ROLES.ADMINISTRATOR),
    validateObjectId(),
    validateBody(projectReviewSchema),
    async (request, response) => {
      const { task, project, isProjectManager } = await findTask(request.params.id, request.user)
      if (!isProjectManager && request.user.role !== ROLES.ADMINISTRATOR) {
        throw new AppError(403, 'PROJECT_MANAGER_REQUIRED', 'Only the project manager can perform final review.')
      }
      if (task.stage !== 'review') {
        throw new AppError(409, 'INVALID_TASK_STAGE', 'Only tasks in Review can receive a final decision.')
      }

      const previousStage = task.stage
      if (request.body.decision === 'approved') {
        task.stage = 'done'
        task.columnKey = stageColumnKey(project, 'done')
        appendTaskHistory(task, {
          action: 'project_approved',
          actorId: request.user._id,
          fromStage: previousStage,
          toStage: 'done',
        })
      } else {
        Object.assign(task, request.body.updates)
        task.stage = 'doing'
        task.columnKey = stageColumnKey(project, 'doing')
        task.completedByIds = []
        task.teamReviews = task.teamIds.map((teamId) => ({ teamId, status: 'waiting' }))
        appendTaskHistory(task, {
          action: 'project_rejected',
          actorId: request.user._id,
          fromStage: previousStage,
          toStage: 'doing',
          note: request.body.feedback,
        })
      }

      await task.save()
      response.json({ task: await presentTask(task) })
    },
  )

  return router
}
