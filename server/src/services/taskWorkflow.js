function idString(value) {
  return value?.toString()
}

export function getTeamAssigneeIds(team, taskAssigneeIds) {
  const teamParticipantIds = new Set([
    idString(team.managerId),
    ...team.memberIds.map(idString),
  ])
  return taskAssigneeIds.filter((assigneeId) => teamParticipantIds.has(idString(assigneeId)))
}

export function getDefaultAssigneeIds(teams) {
  return [...new Set(teams.flatMap((team) => {
    const memberIds = team.memberIds.map(idString)
    return memberIds.length ? memberIds : [idString(team.managerId)]
  }))]
}

export function areAssigneesComplete(assigneeIds, completedByIds) {
  const completedIds = new Set(completedByIds.map(idString))
  return assigneeIds.length > 0
    && assigneeIds.every((assigneeId) => completedIds.has(idString(assigneeId)))
}

export function areAllTeamReviewsApproved(teamReviews) {
  return teamReviews.length > 0
    && teamReviews.every((teamReview) => teamReview.status === 'approved')
}
