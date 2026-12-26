import { useState } from 'react'
import AvatarGroup from '../../components/ui/AvatarGroup.jsx'
import Button from '../../components/ui/Button.jsx'
import { teamMembers, taskColumns, teamMemberCount } from '../../data/demoBoard.js'
import { PlusIcon, UsersIcon } from '../../components/icons/index.js'
import KanbanColumn from './KanbanColumn.jsx'
import TaskCreateModal from './TaskCreateModal.jsx'
import TaskDetailsModal from './TaskDetailsModal.jsx'

function KanbanBoard({ copy, language }) {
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
    updateTask(taskId, {
      completionRequest: {
        status: 'pending',
        requestedBy: teamMembers[0],
        requestedAt: new Date().toISOString(),
      },
    })
  }

  function reviewTaskCompletion(taskId, status, destinationId) {
    const request = selectedTaskEntry?.task.completionRequest
    if (!request) return

    const completionRequest = {
      ...request,
      status,
      reviewedAt: new Date().toISOString(),
      ...(status === 'approved' ? { destinationId } : {}),
    }

    if (status === 'approved') {
      moveTask(taskId, destinationId, { completionRequest })
    } else {
      updateTask(taskId, { completionRequest })
    }
  }

  return (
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
        copy={copy}
        language={language}
        onClose={() => setSelectedTask(null)}
        onRequestCompletion={requestTaskCompletion}
        onReviewCompletionRequest={reviewTaskCompletion}
        onUpdateTask={updateTask}
        onMoveTask={moveTask}
      />
    </section>
  )
}

export default KanbanBoard
