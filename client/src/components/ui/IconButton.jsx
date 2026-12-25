function IconButton({ label, className = '', children, ...props }) {
  return (
    <button
      className={`ui-icon-button ${className}`.trim()}
      type="button"
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  )
}

export default IconButton
