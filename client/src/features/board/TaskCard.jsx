import { MoreHorizontal } from 'lucide-react'
import AvatarGroup from '../../components/ui/AvatarGroup.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import { CalendarDaysIcon } from '../../components/icons/index.js'

function TaskCard({ task, copy, language }) {
  return (
    <article className="task-card">
      <div className="task-card-body">
        <div className="flex items-start justify-between gap-3">
          <h4 className="text-sm font-bold">{task.title[language]}</h4>
          <IconButton label={copy.taskOptions} className="ui-icon-button-small shrink-0">
            <MoreHorizontal size={17} aria-hidden="true" />
          </IconButton>
        </div>
        <p className="text-xs text-base-content/60">{task.description[language]}</p>
        <div className="flex flex-wrap items-center gap-2">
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
    </article>
  )
}

export default TaskCard
