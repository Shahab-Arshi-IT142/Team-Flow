import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CalendarDaysIcon } from '../../components/icons/index.js'
import 'cally'

function formatDate(date, language) {
  return new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', {
    dateStyle: 'medium',
  }).format(new Date(`${date}T12:00:00`))
}

function createEmptyDraft() {
  return {
    title: '',
    description: '',
    category: '',
    priority: 'medium',
    due: '',
    assigneeIds: [],
    columnId: 'todo',
  }
}

function TaskCreateModal({ isOpen, columns, members, copy, language, onClose, onCreateTask }) {
  const dialogRef = useRef(null)
  const dateButtonRef = useRef(null)
  const datePopoverRef = useRef(null)
  const [draft, setDraft] = useState(createEmptyDraft)
  const [dateError, setDateError] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  function closeDialog() {
    dialogRef.current?.close()
  }

  function handleDialogClose() {
    setDraft(createEmptyDraft())
    setDateError(false)
    onClose()
  }

  function handleDialogClick(event) {
    if (event.target === dialogRef.current) closeDialog()
  }

  function handleDateChange(event) {
    const due = event.currentTarget.value
    setDraft((currentDraft) => ({ ...currentDraft, due }))
    setDateError(false)
    datePopoverRef.current?.hidePopover()
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!draft.due) {
      setDateError(true)
      dateButtonRef.current?.focus()
      return
    }

    const valueByLanguage = (value) => ({ fa: value, en: value })
    onCreateTask({
      id: crypto.randomUUID(),
      title: valueByLanguage(draft.title.trim()),
      description: valueByLanguage(draft.description.trim()),
      tag: valueByLanguage(draft.category.trim()),
      priority: draft.priority,
      due: {
        fa: formatDate(draft.due, 'fa'),
        en: formatDate(draft.due, 'en'),
      },
      dueAt: draft.due,
      createdAt: new Date().toISOString(),
      assignees: members.filter((member) => draft.assigneeIds.includes(member.id)),
    }, draft.columnId)
    closeDialog()
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal modal-bottom sm:modal-middle"
      aria-labelledby="task-create-heading"
      onClose={handleDialogClose}
      onClick={handleDialogClick}
    >
      <div className="modal-box max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold text-base-content/55">{copy.board}</p>
            <h2 id="task-create-heading" className="text-xl font-bold">{copy.createTaskHeading}</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-square btn-sm shrink-0"
            aria-label={copy.closeTaskCreate}
            onClick={closeDialog}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <fieldset className="fieldset rounded-box border border-base-300 bg-base-200 p-4">
            <legend className="fieldset-legend">{copy.createTaskHeading}</legend>

            <label className="label" htmlFor="new-task-title">{copy.taskTitle}</label>
            <input
              id="new-task-title"
              className="input input-bordered w-full"
              autoFocus
              required
              maxLength={120}
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />

            <label className="label mt-2" htmlFor="new-task-description">{copy.taskDescription}</label>
            <textarea
              id="new-task-description"
              className="textarea textarea-bordered min-h-24 w-full"
              required
              maxLength={1000}
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
            />

            <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="fieldset">
                <span className="label">{copy.taskCategory}</span>
                <input
                  className="input input-bordered w-full"
                  required
                  maxLength={60}
                  value={draft.category}
                  onChange={(event) => setDraft({ ...draft, category: event.target.value })}
                />
              </label>

              <label className="fieldset">
                <span className="label">{copy.taskPriority}</span>
                <select
                  className="select select-bordered w-full"
                  value={draft.priority}
                  onChange={(event) => setDraft({ ...draft, priority: event.target.value })}
                >
                  {['critical', 'high', 'medium', 'low'].map((priority) => (
                    <option value={priority} key={priority}>{copy[priority]}</option>
                  ))}
                </select>
              </label>

              <label className="fieldset">
                <span className="label">{copy.taskStatus}</span>
                <select
                  className="select select-bordered w-full"
                  value={draft.columnId}
                  onChange={(event) => setDraft({ ...draft, columnId: event.target.value })}
                >
                  {columns.map((column) => (
                    <option value={column.id} key={column.id}>{column.title[language]}</option>
                  ))}
                </select>
              </label>

              <div className="fieldset">
                <span className="label">{copy.taskDue}</span>
                <button
                  ref={dateButtonRef}
                  type="button"
                  className={`input input-bordered w-full justify-between text-start font-normal ${dateError ? 'input-error' : ''}`}
                  popoverTarget="new-task-date-popover"
                  style={{ anchorName: '--new-task-date' }}
                  aria-label={draft.due ? formatDate(draft.due, language) : copy.selectDueDate}
                  aria-invalid={dateError}
                  aria-describedby={dateError ? 'new-task-date-error' : undefined}
                >
                  <span>{draft.due ? formatDate(draft.due, language) : copy.selectDueDate}</span>
                  <CalendarDaysIcon className="animated-icon-root" size={18} aria-hidden="true" />
                </button>
                {dateError && (
                  <span id="new-task-date-error" className="label text-error" role="alert">
                    {copy.selectDueDate}
                  </span>
                )}
                <div
                  ref={datePopoverRef}
                  id="new-task-date-popover"
                  popover="auto"
                  className="dropdown task-date-popover rounded-box bg-base-100 p-2 shadow-lg"
                  style={{ positionAnchor: '--new-task-date' }}
                >
                  <calendar-date
                    className="task-date-calendar"
                    value={draft.due}
                    locale={language === 'fa' ? 'fa-IR' : 'en-US'}
                    firstDayOfWeek={language === 'fa' ? 6 : 0}
                    onChange={handleDateChange}
                  >
                    <svg aria-label={copy.previousMonth} className="size-4 fill-current" slot="previous" viewBox="0 0 24 24">
                      <path d="M15.75 19.5 8.25 12l7.5-7.5" />
                    </svg>
                    <svg aria-label={copy.nextMonth} className="size-4 fill-current" slot="next" viewBox="0 0 24 24">
                      <path d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                    <calendar-month />
                  </calendar-date>
                </div>
              </div>
            </div>

            <fieldset className="fieldset mt-4">
              <legend className="label">{copy.taskAssignees}</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {members.map((member) => (
                  <label className="flex cursor-pointer items-center gap-3 rounded-box px-2 py-1" key={member.id}>
                    <input
                      type="checkbox"
                      className="checkbox checkbox-primary checkbox-sm"
                      checked={draft.assigneeIds.includes(member.id)}
                      onChange={(event) => {
                        const assigneeIds = event.target.checked
                          ? [...draft.assigneeIds, member.id]
                          : draft.assigneeIds.filter((id) => id !== member.id)
                        setDraft({ ...draft, assigneeIds })
                      }}
                    />
                    <span className="text-sm">{member.label[language]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </fieldset>

          <div className="modal-action mt-5">
            <button type="button" className="btn btn-ghost" onClick={closeDialog}>
              {copy.cancel}
            </button>
            <button type="submit" className="btn btn-primary">
              {copy.createTaskSubmit}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}

export default TaskCreateModal
