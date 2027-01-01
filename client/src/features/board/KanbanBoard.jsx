import { useState } from 'react'
import AvatarGroup from '../../components/ui/AvatarGroup.jsx'
import Button from '../../components/ui/Button.jsx'
import { currentUser, projectManager, teamMembers, taskColumns, teamMemberCount } from '../../data/demoBoard.js'
import { PlusIcon, UsersIcon } from '../../components/icons/index.js'
import KanbanColumn from './KanbanColumn.jsx'
import MyTasks from '../my-tasks/MyTasks.jsx'
import TaskCreateModal from './TaskCreateModal.jsx'
import TaskDetailsModal from './TaskDetailsModal.jsx'

function KanbanBoard({ copy, language, view }) {
  const [selectedTask, setSelectedTask] = useState(null)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [columns, setColumns] = useState(taskColumns)
  const isPersian = language === 'fa'
  const numberFormatter = new Intl.NumberFormat(isPersian ? 'fa-IR' : 'en-US')
  const taskCount = columns.reduce((count, column) => count + column.tasks.length, 0)
  const selectedTaskEntry = columns
    .flatMap((column) => column.tasks.map((task) => ({ task, column })))
    .find(({ task }) => task.id === selectedTask)

  function updateTask(taskId, updates) {
    setColumns((currentColumns) =>
      currentColumns.map((column) => ({
        ...column,
        tasks: column.tasks.map((task) =>
          task.id === taskId ? { ...task, ...updates } : task,
        ),
      })),
    )
  }

  function createTask(task, columnId) {
    setColumns((currentColumns) =>
      currentColumns.map((column) =>
        column.id === columnId
          ? { ...column, tasks: [...column.tasks, task] }
          : column,
      ),
    )
  }

  function moveTask(taskId, destinationId, updates = {}) {
    setColumns((currentColumns) => {
      const source = currentColumns.find((column) =>
        column.tasks.some((task) => task.id === taskId),
      )
      const destination = currentColumns.find((column) => column.id === destinationId)
      if (!source || !destination) return currentColumns

      const task = source.tasks.find((item) => item.id === taskId)
      const updatedTask = { ...task, ...updates }

      if (source.id === destinationId) {
        if (Object.keys(updates).length === 0) return currentColumns
        return currentColumns.map((column) => ({
          ...column,
          tasks: column.tasks.map((item) => (item.id === taskId ? updatedTask : item)),
        }))
      }

      return currentColumns.map((column) => {
        if (column.id === source.id) {
          return { ...column, tasks: column.tasks.filter((item) => item.id !== taskId) }
        }
        if (column.id === destinationId) {
          return { ...column, tasks: [...column.tasks, updatedTask] }
        }
        return column
      })
    })
  }

  function requestTaskCompletion(taskId) {
    const task = columns
      .flatMap((column) => column.tasks)
      .find((item) => item.id === taskId)
    const allAssigneesCompleted = task?.assignees.length > 0
      && task.assignees.every((member) => task.completionProgress?.includes(member.id))
    if (!task || !allAssigneesCompleted) return

    const requestedAt = new Date().toISOString()
    updateTask(taskId, {
      completionRequest: {
        status: 'pending',
        requestedBy: currentUser,
        requestedAt,
      },
      completionHistory: [
        ...(task.completionHistory ?? []),
        { status: 'pending', actor: currentUser, at: requestedAt },
      ],
    })
  }

  function toggleTaskCompletion(taskId) {
    const task = columns
      .flatMap((column) => column.tasks)
      .find((item) => item.id === taskId)
    if (!task || !task.assignees.some((member) => member.id === currentUser.id)) return
    if (['pending', 'approved'].includes(task.completionRequest?.status)) return

    const completionProgress = task.completionProgress ?? []
    const updatedProgress = completionProgress.includes(currentUser.id)
      ? completionProgress.filter((memberId) => memberId !== currentUser.id)
      : [...completionProgress, currentUser.id]
    updateTask(taskId, { completionProgress: updatedProgress })
  }

  function reviewTaskCompletion(taskId, status, destinationId, reason = '') {
    const task = columns
      .flatMap((column) => column.tasks)
      .find((item) => item.id === taskId)
    const request = task?.completionRequest
    if (!request) return

    const reviewedAt = new Date().toISOString()
    const rejectionReason = status === 'rejected' && reason
      ? { [language]: reason }
      : undefined
    const completionRequest = {
      ...request,
      status,
      reviewedAt,
      ...(status === 'approved' ? { destinationId } : {}),
      ...(rejectionReason ? { rejectionReason } : {}),
    }
    const completionHistory = [
      ...(task.completionHistory ?? []),
      {
        status,
        actor: projectManager,
        at: reviewedAt,
        ...(status === 'approved' ? { destinationId } : {}),
        ...(rejectionReason ? { rejectionReason } : {}),
      },
    ]

    if (status === 'approved') {
      moveTask(taskId, destinationId, { completionRequest, completionHistory })
    } else {
      updateTask(taskId, {
        completionRequest,
        completionHistory,
        completionProgress: [],
      })
    }
  }

  return (
    <>
      {view === 'myTasks' ? (
        <MyTasks
          columns={columns}
          currentUser={currentUser}
          copy={copy}
          language={language}
          onOpenTask={setSelectedTask}
          onToggleCompletion={toggleTaskCompletion}
          onRequestCompletion={requestTaskCompletion}
        />
      ) : (
        <section id="tasks" className="mx-auto max-w-[1600px] px-5 py-8 md:px-8 md:py-10">
          <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-sm text-base-content/55">{copy.projectCaption}</p>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{copy.projectName}</h1>
              <div className="mt-4 flex items-center gap-2 text-sm text-base-content/55">
                <UsersIcon className="animated-icon-root" size={16} aria-hidden="true" />
                <span>{numberFormatter.format(teamMemberCount)} {copy.members}</span>
                <span aria-hidden="true">·</span>
                <span>{numberFormatter.format(taskCount)} {copy.tasks}</span>
              </div>
            </div>
            <Button
              variant="primary"
              className="self-start sm:self-auto"
              onClick={() => setIsCreateModalOpen(true)}
            >
              <span className="button-content">
                <PlusIcon className="animated-icon-root" size={18} aria-hidden="true" />
                <span className="button-label">{copy.addTask}</span>
              </span>
            </Button>
          </div>

          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold">{copy.board}</h2>
            <AvatarGroup
              members={teamMembers}
              language={language}
              label={copy.team}
              className="avatar-stack-team"
            />
          </div>

          <div className="kanban-board">
            {columns.map((column) => (
              <KanbanColumn
                key={column.id}
                column={column}
                copy={copy}
                language={language}
                numberFormatter={numberFormatter}
                onOpenTask={(task) => setSelectedTask(task.id)}
                onMoveTask={moveTask}
              />
            ))}
          </div>
        </section>
      )}

      <TaskCreateModal
        isOpen={isCreateModalOpen}
        columns={columns}
        members={teamMembers}
        copy={copy}
        language={language}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateTask={createTask}
      />

      <TaskDetailsModal
        task={selectedTaskEntry?.task}
        column={selectedTaskEntry?.column}
        columns={columns}
        members={teamMembers}
        currentUser={currentUser}
        copy={copy}
        language={language}
        onClose={() => setSelectedTask(null)}
        onToggleCompletion={toggleTaskCompletion}
        onRequestCompletion={requestTaskCompletion}
        onReviewCompletionRequest={reviewTaskCompletion}
        onUpdateTask={updateTask}
        onMoveTask={moveTask}
      />
    </>
  )
}

export default KanbanBoard
