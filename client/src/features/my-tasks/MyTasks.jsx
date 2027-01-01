import { useState } from 'react'
import MyTaskCard from './MyTaskCard.jsx'

const PRIORITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 }

function formatTimestamp(timestamp, language) {
  return new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp))
}

function MyTasks({
  columns,
  currentUser,
  copy,
  language,
  onOpenTask,
  onToggleCompletion,
  onRequestCompletion,
}) {
  const [historyFilter, setHistoryFilter] = useState('pending')
  const tasks = columns.flatMap((column) =>
    column.tasks.map((task) => ({ task, column })),
  )
  const assignedTasks = tasks
    .filter(({ task }) => task.assignees.some((member) => member.id === currentUser.id))
    .sort((first, second) => {
      const priorityDifference =
        (PRIORITY_ORDER[first.task.priority] ?? Number.MAX_SAFE_INTEGER)
        - (PRIORITY_ORDER[second.task.priority] ?? Number.MAX_SAFE_INTEGER)
      if (priorityDifference !== 0) return priorityDifference

      const firstDue = first.task.dueAt ? new Date(first.task.dueAt).getTime() : Number.MAX_SAFE_INTEGER
      const secondDue = second.task.dueAt ? new Date(second.task.dueAt).getTime() : Number.MAX_SAFE_INTEGER
      return firstDue - secondDue
    })
  const activeTasks = assignedTasks.filter(({ task }) =>
    !['pending', 'approved'].includes(task.completionRequest?.status),
  )
  const historyItems = assignedTasks.flatMap(({ task }) => {
    const requestStatus = task.completionRequest?.status
    const events = requestStatus === 'pending'
      ? (task.completionHistory ?? []).filter((event) => event.status === 'pending').slice(-1)
      : (task.completionHistory ?? []).filter((event) =>
        ['approved', 'rejected'].includes(event.status),
      )

    return events.map((event) => ({ task, event }))
  })
  const visibleHistory = historyItems
    .filter(({ event }) => event.status === historyFilter)
    .sort((first, second) => new Date(second.event.at) - new Date(first.event.at))
  const historyLabels = {
    pending: copy.awaitingApproval,
    approved: copy.approvedTasks,
    rejected: copy.rejectedTasks,
  }
  const historyEventLabels = {
    pending: copy.historyRequested,
    approved: copy.historyApproved,
    rejected: copy.historyRejected,
  }

  return (
    <section id="my-tasks" className="mx-auto max-w-5xl px-5 py-8 md:px-8 md:py-10">
      <header className="mb-8">
        <p className="mb-2 text-sm text-base-content/55">{copy.projectCaption}</p>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{copy.myTasksHeading}</h1>
        <p className="mt-2 max-w-2xl text-sm text-base-content/65">{copy.myTasksIntro}</p>
      </header>

      <section aria-labelledby="assigned-tasks-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="assigned-tasks-heading" className="text-lg font-bold">{copy.activeTasks}</h2>
          <span className="badge badge-ghost">{activeTasks.length}</span>
        </div>
        {activeTasks.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {activeTasks.map(({ task, column }) => (
              <MyTaskCard
                key={task.id}
                task={task}
                column={column}
                currentUser={currentUser}
                copy={copy}
                language={language}
                onOpenTask={onOpenTask}
                onToggleCompletion={onToggleCompletion}
                onRequestCompletion={onRequestCompletion}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-box border border-dashed border-base-300 bg-base-100 p-6 text-sm text-base-content/60">
            {copy.noAssignedTasks}
          </p>
        )}
      </section>

      <section className="mt-10" aria-labelledby="completion-history-heading">
        <h2 id="completion-history-heading" className="mb-4 text-lg font-bold">
          {copy.completionHistory}
        </h2>
        <div role="tablist" className="tabs tabs-boxed my-tasks-tabs mb-4 w-fit max-w-full flex-wrap">
          {Object.entries(historyLabels).map(([status, label]) => {
            const count = historyItems.filter(({ event }) => event.status === status).length
            return (
              <button
                type="button"
                role="tab"
                aria-selected={historyFilter === status}
                className={`tab my-tasks-tab gap-2 ${historyFilter === status ? 'tab-active' : ''}`}
                key={status}
                onClick={() => setHistoryFilter(status)}
              >
                {label}
                <span className="badge badge-sm">{count}</span>
              </button>
            )
          })}
        </div>

        {visibleHistory.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {visibleHistory.map(({ task, event }, index) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 rounded-box border border-base-300 bg-base-100 p-4"
                key={`${task.id}-${event.status}-${event.at}-${index}`}
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    className="text-start font-semibold hover:text-primary"
                    onClick={() => onOpenTask(task.id)}
                  >
                    {task.title[language]}
                  </button>
                  <p className="mt-1 text-sm text-base-content/60">
                    {historyEventLabels[event.status]}
                    {event.actor ? ` · ${event.actor.label[language]}` : ''}
                  </p>
                  {(event.rejectionReason?.[language] ?? Object.values(event.rejectionReason ?? {})[0]) && (
                    <p className="mt-2 text-sm text-error">
                      {copy.rejectionReason}: {
                        event.rejectionReason[language] ?? Object.values(event.rejectionReason)[0]
                      }
                    </p>
                  )}
                </div>
                <time className="text-xs text-base-content/55" dateTime={event.at}>
                  {formatTimestamp(event.at, language)}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-box border border-dashed border-base-300 bg-base-100 p-6 text-sm text-base-content/60">
            {copy.noHistory}
          </p>
        )}
      </section>
    </section>
  )
}

export default MyTasks
