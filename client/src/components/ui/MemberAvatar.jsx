import { UserIcon } from '../icons/index.js'

function MemberAvatar({ member, language, size = 'md' }) {
  const sizeClass = size === 'sm' ? 'person-avatar-sm' : ''

  return (
    <div
      className={`person-avatar ${sizeClass} ${member.color}`}
      role="img"
      aria-label={member.label[language]}
      title={member.label[language]}
    >
      <UserIcon
        className="animated-icon-root"
        size={size === 'sm' ? 16 : 18}
        aria-hidden="true"
      />
    </div>
  )
}

export default MemberAvatar
