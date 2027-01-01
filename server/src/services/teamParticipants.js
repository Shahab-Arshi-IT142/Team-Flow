import { User } from '../models/User.js'
import { AppError } from '../utils/AppError.js'
import { ROLES } from '../constants/roles.js'

export async function assertValidTeamParticipants(managerId, memberIds) {
  const uniqueMemberIds = [...new Set(memberIds.map(String))]
    .filter((memberId) => memberId !== String(managerId))
  const participantIds = new Set([String(managerId), ...uniqueMemberIds])
  const manager = await User.findOne({
    _id: managerId,
    isActive: true,
    role: ROLES.TEAM_MANAGER,
  }).select('_id')
  const members = await User.find({
    _id: { $in: uniqueMemberIds },
    isActive: true,
    role: { $in: [ROLES.MEMBER, ROLES.TEAM_MANAGER] },
  }).select('_id')

  if (!manager || members.length !== uniqueMemberIds.length
    || participantIds.size !== uniqueMemberIds.length + 1) {
    throw new AppError(
      400,
      'INVALID_TEAM_PARTICIPANT',
      'The team manager must be an active team_manager; team members must be active members or team managers.',
    )
  }

  return uniqueMemberIds
}
