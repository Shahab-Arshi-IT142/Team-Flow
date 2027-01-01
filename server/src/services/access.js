import { Project } from '../models/Project.js'
import { Task } from '../models/Task.js'
import { Team } from '../models/Team.js'
import { AppError } from '../utils/AppError.js'

export async function findProject(projectId) {
  const project = await Project.findById(projectId)
  if (!project) throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  return project
}

export function assertProjectManager(project, user) {
  if (project.projectManagerId.toString() !== user.id) {
    throw new AppError(403, 'PROJECT_MANAGER_REQUIRED', 'Only this project manager can perform this action.')
  }
}

export async function findTask(taskId, user) {
  const task = await Task.findById(taskId)
  if (!task) throw new AppError(404, 'TASK_NOT_FOUND', 'Task was not found.')

  const project = await findProject(task.projectId)
  const isProjectManager = project.projectManagerId.toString() === user.id
  const isAssignee = task.assigneeIds.some((id) => id.toString() === user.id)
  const isTeamManager = await Team.exists({
    _id: { $in: task.teamIds },
    managerId: user._id,
  })

  if (!isProjectManager && !isAssignee && !isTeamManager) {
    throw new AppError(403, 'TASK_ACCESS_DENIED', 'You do not have access to this task.')
  }

  return { task, project, isProjectManager }
}

export function stageColumnKey(project, stage) {
  const column = project.columns
    .filter((item) => item.stage === stage)
    .sort((first, second) => first.order - second.order)[0]
  if (!column) throw new AppError(409, 'WORKFLOW_COLUMN_MISSING', 'A required workflow column is missing.')
  return column.key
}

export function appendTaskHistory(task, entry) {
  task.history.push({ ...entry, createdAt: new Date() })
}
