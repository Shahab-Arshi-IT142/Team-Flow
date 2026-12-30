import AvatarGroup from '../../components/ui/AvatarGroup.jsx'
import TaskCompletionActions from './TaskCompletionActions.jsx'

function MyTaskCard({
  task,
  column,
  currentUser,
  copy,
  language,
  onOpenTask,
  onToggleCompletion,
  onRequestCompletion,
}) {
  return (
    <article className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            type="button"
            className="text-start font-semibold hover:text-primary"
            onClick={() => onOpenTask(task.id)}
          >
            {task.title[language]}
          </button>
          <p className="mt-1 text-sm text-base-content/65">{task.description[language]}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`priority-badge priority-${task.priority}`}>
            <span className="priority-dot" aria-hidden="true" />
            <span>{copy[task.priority]}</span>
          </span>
          <span className="badge badge-ghost">{column.title[language]}</span>
          {task.completionRequest?.status === 'rejected' && (
            <span className="badge badge-error badge-outline">{copy.rejectedTasks}</span>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-base-200 pt-3">
        <div className="flex items-center gap-3 text-xs text-base-content/60">
          <span>{copy.due}: {task.due[language]}</span>
          <AvatarGroup
            members={task.assignees}
            language={language}
            label={copy.taskAssignees}
            size="sm"
          />
        </div>
      </div>
      <TaskCompletionActions
        task={task}
        currentUser={currentUser}
        copy={copy}
        language={language}
        onToggleCompletion={onToggleCompletion}
        onRequestCompletion={onRequestCompletion}
      />
    </article>
  )
}

export default MyTaskCard
