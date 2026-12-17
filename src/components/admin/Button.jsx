import { Link } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'

const variants = {
  primary: 'bg-brand text-white shadow-sm hover:bg-brand-hover',
  secondary: 'border border-border-strong bg-surface text-ink hover:bg-surface-raised',
  outline: 'border border-brand text-brand hover:bg-brand-soft',
  danger: 'bg-danger text-white hover:brightness-95',
  ghost: 'text-ink-muted hover:bg-surface-raised hover:text-ink',
}

const sizes = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-4 text-sm gap-2',
}

// Renders a <Link> when `to` is given, an <a> when `href` is given, otherwise a <button>.
export default function Button({ variant = 'primary', size = 'md', to, loading, icon: Icon, className = '', children, ...props }) {
  const classes = `inline-flex shrink-0 items-center justify-center rounded-xl font-semibold transition disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`
  const content = (
    <>
      {loading ? <LoaderCircle className="size-4 animate-spin" /> : Icon && <Icon className="size-4" aria-hidden="true" />}
      {children}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    )
  }
  // A plain link, e.g. to open the shop in a new tab.
  if (props.href) {
    return (
      <a className={classes} {...props}>
        {content}
      </a>
    )
  }

  return (
    <button type="button" className={classes} {...props} disabled={loading || props.disabled}>
      {content}
    </button>
  )
}
