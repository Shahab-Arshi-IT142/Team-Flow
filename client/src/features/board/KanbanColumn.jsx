import TaskCard from './TaskCard.jsx'

function KanbanColumn({ column, copy, language, numberFormatter, onOpenTask, onMoveTask }) {
  const ColumnIcon = column.icon

  return (
    <section
      className="kanban-column"
      aria-labelledby={`${column.id}-heading`}
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
      }}
      onDrop={(event) => {
        event.preventDefault()
        const taskId = event.dataTransfer.getData('text/plain')
        if (taskId) onMoveTask(taskId, column.id)
      }}
    >
      <div className="column-heading flex items-center justify-between bg-base-100 px-4 py-3 shadow-sm">
        <h3 id={`${column.id}-heading`} className="flex items-center gap-2 text-sm font-semibold">
          <ColumnIcon
            className="animated-icon-root text-primary"
            size={20}
            aria-hidden="true"
          />
          {column.title[language]}
        </h3>
        <span
          className="task-count"
          aria-label={`${column.title[language]}: ${numberFormatter.format(column.tasks.length)} ${copy.tasks}`}
        >
          {numberFormatter.format(column.tasks.length)}
        </span>
      </div>
      <div className="task-list">
        {column.tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            copy={copy}
            language={language}
            onOpenTask={onOpenTask}
          />
        ))}
      </div>
    </section>
  )
}

export default KanbanColumn
