import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import AvatarGroup from '../../components/ui/AvatarGroup.jsx'
import TaskCompletionActions from '../my-tasks/TaskCompletionActions.jsx'

function formatTimestamp(timestamp, language) {
  return new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp))
}

function createDraft(task, language) {
  return {
    title: task.title[language],
    description: task.description[language],
    priority: task.priority,
    tag: task.tag[language],
    due: task.dueAt ?? '',
    assigneeIds: task.assignees.map((member) => member.id),
  }
}

function TaskDetailsModal({
  task,
  column,
  columns,
  members,
  currentUser,
  copy,
  language,
  onClose,
  onToggleCompletion,
  onRequestCompletion,
  onReviewCompletionRequest,
  onUpdateTask,
  onMoveTask,
}) {
  const dialogRef = useRef(null)
  const [storedDraft, setStoredDraft] = useState(null)
  const [approvalChoice, setApprovalChoice] = useState(null)
  const [moveChoice, setMoveChoice] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const draft = task
    ? storedDraft?.taskId === task.id && storedDraft.language === language
      ? storedDraft.values
      : createDraft(task, language)
    : null
  const defaultApprovalTarget = columns.find((item) => item.id === 'done')?.id ?? column?.id
  const approvalTarget = approvalChoice && approvalChoice.taskId === task?.id
    ? approvalChoice.columnId
    : defaultApprovalTarget
  const moveTarget = moveChoice
    && moveChoice.taskId === task?.id
    && moveChoice.sourceColumnId === column?.id
    ? moveChoice.columnId
    : column?.id

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (task && !dialog.open) dialog.showModal()
    if (!task && dialog.open) dialog.close()

    if (!task) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        dialog.close()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [task])

  function closeDialog() {
    dialogRef.current?.close()
  }

  function handleDialogClose() {
    setStoredDraft(null)
    setApprovalChoice(null)
    setMoveChoice(null)
    setRejectionReason('')
    onClose()
  }

  function handleDialogClick(event) {
    if (event.target === dialogRef.current) closeDialog()
  }

  function updateDraft(field, value) {
    setStoredDraft({
      taskId: task.id,
      language,
      values: { ...draft, [field]: value },
    })
  }

  function handleSaveTask(event) {
    event.preventDefault()
    if (!draft || !task) return

    const dueDate = draft.due ? new Date(`${draft.due}T12:00:00`) : null
    const formattedDueDate = dueDate
      ? {
        fa: new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(dueDate),
        en: new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(dueDate),
      }
      : task.due
    onUpdateTask(task.id, {
      title: { ...task.title, [language]: draft.title.trim() },
      description: { ...task.description, [language]: draft.description.trim() },
      priority: draft.priority,
      tag: { ...task.tag, [language]: draft.tag.trim() },
      due: formattedDueDate,
      dueAt: draft.due,
      assignees: members.filter((member) => draft.assigneeIds.includes(member.id)),
    })
    setStoredDraft(null)
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={task ? `task-details-${task.id}` : undefined}
      onClose={handleDialogClose}
      onClick={handleDialogClick}
    >
      {task && column && draft && (
        <div className="modal-box max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="mb-2 text-sm font-semibold text-base-content/55">{copy.taskDetails}</p>
              <h2 id={`task-details-${task.id}`} className="text-xl font-bold">
                {task.title[language]}
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-square btn-sm shrink-0"
              aria-label={copy.closeTaskDetails}
              onClick={closeDialog}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <p className="mt-5 text-sm leading-7 text-base-content/75">
            {task.description[language]}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className={`priority-badge priority-${task.priority}`}>
              <span className="priority-dot" aria-hidden="true" />
              <span>{copy[task.priority]}</span>
            </span>
            <span className="badge badge-ghost">{task.tag[language]}</span>
            <span className="badge badge-outline">{column.title[language]}</span>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-box bg-base-200 p-4">
              <dt className="text-xs text-base-content/55">{copy.taskDue}</dt>
              <dd className="mt-1 font-semibold">{task.due[language]}</dd>
            </div>
            <div className="rounded-box bg-base-200 p-4">
              <dt className="text-xs text-base-content/55">{copy.taskCreatedAt}</dt>
              <dd className="mt-1 font-semibold">{formatTimestamp(task.createdAt, language)}</dd>
            </div>
          </dl>

          <div className="mt-5">
            <h3 className="mb-3 text-sm font-semibold">{copy.taskAssignees}</h3>
            <AvatarGroup
              members={task.assignees}
              language={language}
              label={copy.taskAssignees}
              size="sm"
            />
          </div>

          {task.completionRequest?.status === 'pending' ? (
            <section className="mt-6 rounded-box border border-base-300 p-4" aria-live="polite">
              <div>
                <h3 className="font-semibold">{copy.completionReview}</h3>
                <p className="mt-2 text-sm text-base-content/70">{copy.requestPending}</p>
                <p className="mt-2 text-sm">
                  {copy.requestedBy}: {task.completionRequest.requestedBy.label[language]}
                </p>
                <p className="mt-1 text-xs text-base-content/55">
                  {copy.requestedAt}: {formatTimestamp(task.completionRequest.requestedAt, language)}
                </p>
                <label className="mt-4 block space-y-1">
                  <span className="text-sm font-medium">{copy.moveToColumn}</span>
                  <select
                    className="select select-bordered w-full"
                    value={approvalTarget}
                    onChange={(event) => {
                      setApprovalChoice({ taskId: task.id, columnId: event.target.value })
                    }}
                  >
                    {columns.map((item) => (
                      <option value={item.id} key={item.id}>{item.title[language]}</option>
                    ))}
                  </select>
                </label>
                <label className="mt-4 block space-y-1">
                  <span className="text-sm font-medium">{copy.rejectionReasonLabel}</span>
                  <textarea
                    className="textarea textarea-bordered w-full"
                    rows="2"
                    maxLength={500}
                    placeholder={copy.rejectionReasonPlaceholder}
                    value={rejectionReason}
                    onChange={(event) => setRejectionReason(event.target.value)}
                  />
                </label>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn task-action-button btn-primary"
                    onClick={() => onReviewCompletionRequest(task.id, 'approved', approvalTarget)}
                  >
                    {copy.approveCompletion}
                  </button>
                  <button
                    type="button"
                    className="btn task-action-button btn-outline btn-error"
                    onClick={() => onReviewCompletionRequest(
                      task.id,
                      'rejected',
                      undefined,
                      rejectionReason.trim(),
                    )}
                  >
                    {copy.rejectCompletion}
                  </button>
                </div>
              </div>
            </section>
          ) : task.completionRequest?.status !== 'approved' ? (
            <section className="mt-6 rounded-box border border-base-300 p-4" aria-live="polite">
              <TaskCompletionActions
                task={task}
                currentUser={currentUser}
                copy={copy}
                language={language}
                onToggleCompletion={onToggleCompletion}
                onRequestCompletion={onRequestCompletion}
              />
            </section>
          ) : null}

          <details className="mt-6 rounded-box border border-base-300">
            <summary className="cursor-pointer px-4 py-3 font-semibold">
              {copy.managerTools}
            </summary>
            <div className="space-y-5 border-t border-base-300 px-4 py-4">
              <p className="text-xs text-base-content/55">{copy.managerDemoHint}</p>
              <form className="space-y-4" onSubmit={handleSaveTask}>
                <label className="block space-y-1">
                  <span className="text-sm font-medium">{copy.taskTitle}</span>
                  <input
                    className="input input-bordered w-full"
                    required
                    value={draft.title}
                    onChange={(event) => updateDraft('title', event.target.value)}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium">{copy.taskDescription}</span>
                  <textarea
                    className="textarea textarea-bordered w-full"
                    rows="3"
                    required
                    value={draft.description}
                    onChange={(event) => updateDraft('description', event.target.value)}
                  />
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block space-y-1">
                    <span className="text-sm font-medium">{copy.taskPriority}</span>
                    <select
                      className="select select-bordered w-full"
                      value={draft.priority}
                      onChange={(event) => updateDraft('priority', event.target.value)}
                    >
                      {['critical', 'high', 'medium', 'low'].map((priority) => (
                        <option value={priority} key={priority}>{copy[priority]}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-sm font-medium">{copy.taskCategory}</span>
                    <input
                      className="input input-bordered w-full"
                      required
                      value={draft.tag}
                      onChange={(event) => updateDraft('tag', event.target.value)}
                    />
                  </label>
                  <label className="block space-y-1 sm:col-span-2">
                    <span className="text-sm font-medium">{copy.taskDue}</span>
                    <input
                      className="input input-bordered w-full"
                      type="date"
                      required
                      value={draft.due}
                      onChange={(event) => updateDraft('due', event.target.value)}
                    />
                  </label>
                </div>
                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm font-medium">{copy.taskAssignees}</legend>
                  {members.map((member) => (
                    <label className="flex cursor-pointer items-center gap-3" key={member.id}>
                      <input
                        type="checkbox"
                        className="checkbox checkbox-primary checkbox-sm"
                        checked={draft.assigneeIds.includes(member.id)}
                        onChange={(event) => {
                          const nextIds = event.target.checked
                            ? [...draft.assigneeIds, member.id]
                            : draft.assigneeIds.filter((id) => id !== member.id)
                          updateDraft('assigneeIds', nextIds)
                        }}
                      />
                      <span className="text-sm">{member.label[language]}</span>
                    </label>
                  ))}
                </fieldset>
                <button type="submit" className="btn btn-primary">{copy.saveTask}</button>
              </form>

              <div className="space-y-3 border-t border-base-300 pt-4">
                <p className="text-sm text-base-content/60">{copy.dragTaskHint}</p>
                <label className="block space-y-1">
                  <span className="text-sm font-medium">{copy.moveToColumn}</span>
                  <select
                    className="select select-bordered w-full"
                    value={moveTarget}
                    onChange={(event) => {
                      setMoveChoice({
                        taskId: task.id,
                        sourceColumnId: column.id,
                        columnId: event.target.value,
                      })
                    }}
                  >
                    {columns.map((item) => (
                      <option value={item.id} key={item.id}>{item.title[language]}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => onMoveTask(task.id, moveTarget)}
                >
                  {copy.moveTask}
                </button>
              </div>
            </div>
          </details>
        </div>
      )}
    </dialog>
  )
}

export default TaskDetailsModal
