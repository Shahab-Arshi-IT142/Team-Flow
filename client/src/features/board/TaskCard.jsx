import AvatarGroup from '../../components/ui/AvatarGroup.jsx'
import { CalendarDaysIcon } from '../../components/icons/index.js'

function TaskCard({ task, copy, language, onOpenTask }) {
  return (
    <article
      className="task-card"
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', task.id)
        event.dataTransfer.effectAllowed = 'move'
      }}
    >
      <button
        type="button"
        className="task-card-open"
        aria-haspopup="dialog"
        aria-label={`${copy.taskDetails}: ${task.title[language]}`}
        onClick={() => onOpenTask(task)}
      >
        <div className="task-card-body">
          <h4 className="task-card-title text-start text-sm font-bold">{task.title[language]}</h4>
          <p className="task-card-description text-start text-xs text-base-content/60">{task.description[language]}</p>
          <div className="task-card-tags flex flex-wrap items-center gap-2">
            <span className={`priority-badge priority-${task.priority}`}>
              <span className="priority-dot" aria-hidden="true" />
              <span className="priority-text">{copy[task.priority]}</span>
            </span>
            <span className="task-tag">{task.tag[language]}</span>
          </div>
          <div className="task-card-meta">
            <div className="task-due text-xs text-base-content/55">
              <span className="task-due-content">
                <CalendarDaysIcon className="animated-icon-root" size={16} aria-hidden="true" />
                <span className="task-due-label">{copy.due}: {task.due[language]}</span>
              </span>
            </div>
            <AvatarGroup
              members={task.assignees}
              language={language}
              label={copy.taskAssignees}
              size="sm"
            />
          </div>
        </div>
      </button>
    </article>
  )
}

export default TaskCard
