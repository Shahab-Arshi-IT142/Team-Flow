import MemberAvatar from './MemberAvatar.jsx'

function AvatarGroup({ members, language, label, className = '', size = 'md' }) {
  return (
    <div className={`avatar-stack ${className}`.trim()} role="group" aria-label={label}>
      {members.map((member) => (
        <MemberAvatar key={member.id} member={member} language={language} size={size} />
      ))}
    </div>
  )
}

export default AvatarGroup
