import AvatarGroup from '../../components/ui/AvatarGroup.jsx'
import Button from '../../components/ui/Button.jsx'
import { teamMembers, taskColumns, teamMemberCount } from '../../data/demoBoard.js'
import { PlusIcon, UsersIcon } from '../../components/icons/index.js'
import KanbanColumn from './KanbanColumn.jsx'

function KanbanBoard({ copy, language }) {
  const isPersian = language === 'fa'
  const numberFormatter = new Intl.NumberFormat(isPersian ? 'fa-IR' : 'en-US')
  const taskCount = taskColumns.reduce((count, column) => count + column.tasks.length, 0)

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
        <Button variant="primary" className="self-start sm:self-auto">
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
        {taskColumns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            copy={copy}
            language={language}
            numberFormatter={numberFormatter}
          />
        ))}
      </div>
    </section>
  )
}

export default KanbanBoard
