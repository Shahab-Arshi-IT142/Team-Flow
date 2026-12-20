function Button({ variant, className = '', children, ...props }) {
  const variantClass = variant ? `ui-button-${variant}` : ''

  return (
    <button
      type="button"
      className={`ui-button ${variantClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  )
}

export default Button
