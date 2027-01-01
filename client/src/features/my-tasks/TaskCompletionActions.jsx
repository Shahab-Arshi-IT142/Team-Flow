function TaskCompletionActions({
  task,
  currentUser,
  copy,
  language,
  onToggleCompletion,
  onRequestCompletion,
}) {
  const requestStatus = task.completionRequest?.status
  const assigned = task.assignees.some((member) => member.id === currentUser.id)
  const completedAssigneeIds = task.completionProgress ?? []
  const currentUserCompleted = completedAssigneeIds.includes(currentUser.id)
  const allAssigneesCompleted = task.assignees.length > 0
    && task.assignees.every((member) => completedAssigneeIds.includes(member.id))
  const rejectionReason = task.completionRequest?.rejectionReason?.[language]
    ?? Object.values(task.completionRequest?.rejectionReason ?? {})[0]

  if (requestStatus === 'pending') {
    return (
      <p className="alert alert-info mt-4 py-3 text-sm" role="status">
        {copy.requestPending}
      </p>
    )
  }

  if (requestStatus === 'approved') {
    return (
      <p className="alert alert-success mt-4 py-3 text-sm" role="status">
        {copy.requestApproved}
      </p>
    )
  }

  if (!assigned) {
    return <p className="mt-4 text-sm text-base-content/60">{copy.onlyAssigneesCanMark}</p>
  }

  return (
    <div className="mt-4 space-y-3">
      {requestStatus === 'rejected' && (
        <div className="rounded-box bg-error/10 p-3 text-sm text-error" role="status">
          <p className="font-semibold">{copy.taskReturnedForChanges}</p>
          {rejectionReason && <p className="mt-1">{rejectionReason}</p>}
        </div>
      )}
      <p className="text-sm text-base-content/65">
        {copy.assigneesProgress}: {completedAssigneeIds.length}/{task.assignees.length}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`btn btn-sm task-action-button ${currentUserCompleted ? 'btn-ghost' : 'btn-outline btn-primary'}`}
          onClick={() => onToggleCompletion(task.id)}
        >
          {currentUserCompleted ? copy.undoMyWorkDone : copy.markMyWorkDone}
        </button>
        {allAssigneesCompleted ? (
          <button
            type="button"
            className="btn btn-sm task-action-button btn-primary"
            onClick={() => onRequestCompletion(task.id)}
          >
            {copy.submitForReview}
          </button>
        ) : (
          <span className="self-center text-xs text-base-content/55">
            {copy.waitingForAssignees}
          </span>
        )}
      </div>
      {currentUserCompleted && (
        <p className="text-xs text-success" role="status">{copy.workMarkedDone}</p>
      )}
    </div>
  )
}

export default TaskCompletionActions
